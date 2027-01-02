// Senhas: o banco conta as tentativas e devolve a senha misturada com a chave do cofre. A senha digitada nunca é a da conta.
import { createClient } from '@supabase/supabase-js'
import { DEMO, falha, ok, sb } from './lib'

export const senhaOk = s => { if ((s || '').length < 8) throw falha('A senha precisa de pelo menos 8 caracteres.'); if (!/\p{L}/u.test(s) || !/\d/.test(s)) throw falha('Misture letras e números na senha.') }
const tempera = async (c, conta, senha, nova) => { const r = await ok(c.rpc('temperar', { p_conta: conta, p_senha: senha, p_nova: !!nova })); if (r.erro) throw falha(r.erro); return r }
// A senha já apareceu em algum vazamento da internet? Só vão 5 letras do resumo dela, nunca a senha. Sem resposta, segue.
async function vazada(s) {
  try {
    const h = [...new Uint8Array(await crypto.subtle.digest('SHA-1', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase()
    const r = await fetch('https://api.pwnedpasswords.com/range/' + h.slice(0, 5), { signal: AbortSignal.timeout(4000) })
    return r.ok && (await r.text()).includes(h.slice(5) + ':')
  } catch { return false }
}
export async function confereForte(s) { senhaOk(s); if (await vazada(s)) throw falha('Esta senha já apareceu em um vazamento da internet. Escolha outra.') }
// Senha nova, pronta para gravar na conta
export async function senhaNova(conta, s) { await confereForte(s); return (await tempera(sb, conta, s, true)).s }

export async function entraSenha(email, senha, c = sb) {
  if (!senha) throw falha('Escreva a senha.')
  const { s, restam } = await tempera(c, email, senha), entra = password => c.auth.signInWithPassword({ email, password })
  const a = await entra(s); if (!a.error) return
  if (!/invalid login/i.test(a.error.message)) throw a.error
  const b = await entra(senha) // conta de antes do limite de senhas: entra com a senha antiga e já fica protegida
  if (b.error) throw /invalid login/i.test(b.error.message) && restam < 3 ? falha(restam > 0 ? `E-mail, usuário ou senha incorretos. Você ainda pode tentar ${restam === 1 ? 'mais 1 vez' : `mais ${restam} vezes`}.` : 'E-mail, usuário ou senha incorretos. Espere 15 minutos para tentar de novo.') : b.error
  if (c === sb) await c.auth.updateUser({ password: s }).then(({ error }) => error && console.warn(error.message))
}
// Confere a senha atual sem mexer na conta que está aberta
async function confereAtual(email, senha) {
  const { url, chave } = window.RF_CONFIG, c = createClient(url.trim().replace(/\/+$/, ''), chave.trim(), { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'rf-confere' } })
  try { await entraSenha(email, senha, c) } catch (e) { throw /invalid login/i.test(e.message) ? falha('A senha atual está errada.') : e } finally { await c.auth.signOut({ scope: 'local' }).catch(() => {}) }
}
// Troca a senha e tira a conta dos outros aparelhos
export async function trocaSenha(email, nova, atual) {
  if (DEMO) throw falha('Na versão de teste não dá para trocar a senha.')
  senhaOk(nova); if (atual != null) await confereAtual(email, atual)
  await ok(sb.auth.updateUser({ password: await senhaNova(email, nova) })); await sb.auth.signOut({ scope: 'others' }).catch(() => {})
}
// Senha provisória sorteada, sem letras que se confundem
export const sorteia = () => { const L = 'abcdefghjkmnpqrstuvwxyz', N = '23456789', r = crypto.getRandomValues(new Uint32Array(10)); return [...r].map((x, i) => (i < 6 ? L : N)[x % (i < 6 ? L.length : N.length)]).join('') }
