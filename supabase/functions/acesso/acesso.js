// Acesso com usuário e senha provisória. Quem decide se pode é o banco, com a identidade de quem pediu;
// aqui só se cria a conta ou se troca a senha, porque isso pede a chave do servidor.
// Só o site da academia e o aplicativo instalado conseguem chamar pelo navegador
const DAQUI = ['https://lizard9016.github.io', 'https://localhost', 'capacitor://localhost']
const CORS = { Vary: 'Origin', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' }
const falha = (m, status = 400) => Object.assign(new Error(m), { meu: 1, status })
const le = async r => { const t = await r.text(); try { return t ? JSON.parse(t) : null } catch { return { message: t } } }

export async function trata(q, { url, chaves }) {
  const de = q.headers.get('origin'), cab = { ...CORS, 'Access-Control-Allow-Origin': DAQUI.includes(de) ? de : DAQUI[0] }
  const J = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...cab } })
  if (q.method === 'OPTIONS') return new Response('ok', { headers: cab })
  if (q.method !== 'POST' || +(q.headers.get('content-length') || 0) > 4000) return J({ erro: 'Pedido desconhecido.' }, 400)
  const apikey = q.headers.get('apikey') || '', pede = (caminho, metodo, cab, corpo) => fetch(url + caminho, { method: metodo, headers: { 'Content-Type': 'application/json', ...cab }, body: corpo && JSON.stringify(corpo) })
  const comoEle = async (f, b = {}) => { const r = await pede('/rest/v1/rpc/' + f, 'POST', { apikey, Authorization: q.headers.get('Authorization') || '' }, b), d = await le(r); if (!r.ok) throw d?.code === 'P0001' ? falha(d.message) : falha('Saia da conta, entre de novo e tente outra vez.', 401); return d }
  const servidor = async (caminho, metodo, corpo) => { let r; for (const c of chaves) { r = await pede(caminho, metodo, c, corpo); if (r.status !== 401 && r.status !== 403) break } return { ok: r.ok, status: r.status, d: await le(r) } }
  // A senha da conta é a digitada misturada com a chave do cofre (src/senha.js faz o mesmo ao entrar)
  const tempera = async (email, senha, nova) => { const d = certo(await servidor('/rest/v1/rpc/temperar_servidor', 'POST', { p_conta: email, p_senha: senha, p_nova: nova }), 'temperar'); if (d.erro) throw falha(d.erro); return d.s }
  const certo = (r, oque) => { if (r.ok) return r.d; if (r.d?.error_code === 'weak_password') throw falha('Use uma senha mais forte, com letras e números.'); throw new Error(`${oque}: ${r.status} ${r.d?.error_code || r.d?.code || ''} ${r.d?.msg || r.d?.message || ''}`) }
  try {
    const { op, perfil, usuario, senha } = await q.json().catch(() => ({}))
    if (op !== 'criar' && op !== 'minha') throw falha('Pedido desconhecido.')
    if (typeof senha !== 'string' || senha.length < 8) throw falha('A senha precisa de pelo menos 8 caracteres.')
    if (senha.length > 200) throw falha('Use uma senha mais curta.')
    if (op === 'criar') { // o dono dá um usuário e uma senha provisória para alguém da equipe
      const p = await comoEle('preparar_acesso', { p_id: perfil, p_usuario: usuario })
      const s = await tempera(p.email, senha, false), u = certo(p.conta ? await servidor('/auth/v1/admin/users/' + p.conta, 'PUT', { password: s, email_confirm: true }) : await servidor('/auth/v1/admin/users', 'POST', { email: p.email, password: s, email_confirm: true }), 'conta')
      certo(await servidor('/rest/v1/rpc/ligar_acesso', 'POST', { p_id: perfil, p_usuario: p.usuario, p_conta: u.id }), 'ligar')
      return J({ usuario: p.usuario })
    }
    const c = await comoEle('conta_provisoria') // a própria pessoa troca a provisória pela senha dela
    const s = await tempera(c.email, senha, true)
    for (const password of [s, senha]) if ((await pede('/auth/v1/token?grant_type=password', 'POST', { apikey }, { email: c.email, password })).ok) throw falha('Escolha uma senha diferente da provisória.')
    certo(await servidor('/auth/v1/admin/users/' + c.conta, 'PUT', { password: s }), 'senha')
    certo(await servidor('/rest/v1/rpc/senha_propria', 'POST', { p_conta: c.conta }), 'liberar')
    return J({ email: c.email })
  } catch (e) { if (!e.meu) console.error(e.message); return J({ erro: e.meu ? e.message : 'Não deu certo agora. Tente de novo.' }, e.status || 500) }
}
