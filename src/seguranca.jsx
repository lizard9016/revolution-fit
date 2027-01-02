// Verificação em duas etapas, aparelhos conectados, termos de uso e registro do que foi feito
import { useEffect, useRef, useState } from 'react'
import { dBR, DEMO, falha, guardar, hBR, ler, ok, sb, useDados } from './lib'
import { Acao, Botao, Campo, Card, Centro, Dobra, Elo, Espera, Form, Item, Lista, Modal, PAG, Tag, useApp, Vazio } from './ui'
import { trocaSenha } from './senha'
import { sair } from './avisos'

const so6 = v => { const n = (v || '').replace(/\D/g, ''); if (n.length !== 6) throw falha('O código tem 6 números.'); return n }
const errado = e => { throw /invalid totp|mfa_verification_failed/i.test(e.message + e.code) ? falha('Código errado ou vencido. Espere aparecer o próximo e tente de novo.') : e }
const CampoCodigo = ({ c }) => <Campo r="Código de 6 números" className="col-span-2" {...c('codigo', { inputMode: 'numeric', autoComplete: 'one-time-code', maxLength: 7 })} />
const fatores = async () => (await ok(sb.auth.mfa.listFactors())).all.filter(f => f.factor_type === 'totp')

// Depois da senha, para quem ligou a verificação
export function Codigo({ recarregar }) {
  return <Centro><h1 className="mb-2">Digite o código</h1><p className="mb-5 text-sub">Abra o aplicativo de códigos no seu celular (como o Google Authenticator) e digite os 6 números do Revolution Fit.</p>
    <Form ini={{}} botao="Entrar" salvar={async v => { const code = so6(v.codigo), f = (await fatores()).find(x => x.status === 'verified'); if (!f) return recarregar(); await ok(sb.auth.mfa.challengeAndVerify({ factorId: f.id, code })).catch(errado); await recarregar() }}>{c => <CampoCodigo c={c} />}</Form>
    <p className="mt-5 text-sub">Perdeu o celular dos códigos? Peça para outro dono da academia tirar a sua verificação em Usuários.</p><Botao tipo="texto" className="mt-2" onClick={sair}>Sair</Botao></Centro>
}
function DuasEtapas() {
  const { toast } = useApp(), q = useDados(async () => (await fatores()).some(f => f.status === 'verified')), [nov, setNov] = useState(null)
  const comeca = async () => { if (DEMO) throw falha('Na versão de teste não dá para ligar.'); for (const f of await fatores()) if (f.status !== 'verified') await sb.auth.mfa.unenroll({ factorId: f.id }); setNov(await ok(sb.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'Aplicativo de códigos', issuer: 'Revolution Fit' }))) }
  return <div><h3>Verificação em duas etapas</h3><p className="mt-1 mb-3 text-sub">Além da senha ou do Google, pede um código que só aparece no seu celular. Quem descobrir a sua senha não entra.</p>
    <Espera q={q}>{on => on ? <div className="flex flex-wrap items-center gap-3"><Tag cor="lar">Ligada</Tag><Acao confirma="Tocar de novo para desligar" feito="Verificação desligada" faz={async () => { for (const f of await fatores()) await ok(sb.auth.mfa.unenroll({ factorId: f.id })); await sb.auth.refreshSession(); await q.recarregar() }}>Desligar</Acao></div> : <Acao faz={comeca}>Ligar</Acao>}</Espera>
    {nov && <Modal titulo="Ligar a verificação" fechar={() => setNov(null)}><ol className="list-decimal space-y-4 pl-5"><li>Instale no celular um aplicativo de códigos, como o <b>Google Authenticator</b>.</li><li>Nele, adicione uma conta. Se estiver em outro aparelho, aponte a câmera para este desenho:<img src={nov.totp.qr_code} alt="Código QR para o aplicativo de códigos" className="mt-3 size-44 rounded-xl bg-white p-2" /><div className="mt-3 flex flex-wrap gap-2"><Elo href={nov.totp.uri} target="_self">Abrir neste celular</Elo><Acao feito="Chave copiada" faz={() => navigator.clipboard.writeText(nov.totp.secret)}>Copiar a chave</Acao></div></li><li>Digite aqui os 6 números que aparecerem:</li></ol>
      <Form ini={{}} botao="Ligar" className="mt-3" salvar={async v => { await ok(sb.auth.mfa.challengeAndVerify({ factorId: nov.id, code: so6(v.codigo) })).catch(errado); setNov(null); toast('Verificação ligada'); await q.recarregar() }}>{c => <CampoCodigo c={c} />}</Form></Modal>}</div>
}
const qual = u => (/Revolution/i.test(u) ? 'Aplicativo ' : '') + (/iPhone|iPad/.test(u) ? 'iPhone' : /Android/.test(u) ? 'Celular Android' : /Windows/.test(u) ? 'Computador Windows' : /Macintosh/.test(u) ? 'Mac' : 'Outro aparelho')
export function Seguranca() {
  const { eu, toast } = useApp(), q = useDados(() => DEMO ? { senha: true, acessos: [] } : ok(sb.rpc('meus_acessos')))
  return <Dobra t="Segurança" s={eu.papel === 'aluno' ? 'Senha e aparelhos conectados' : 'Senha, duas etapas e aparelhos conectados'}><Espera q={q}>{({ senha, acessos }) => <div className="space-y-6">
    <div><h3 className="mb-2">{senha ? 'Trocar senha' : 'Criar uma senha'}</h3>{!senha && <p className="mb-3 text-sub">Você entra pelo Google. Se quiser, crie também uma senha.</p>}<Form key={senha} ini={{}} botao={senha ? 'Trocar senha' : 'Criar senha'} salvar={async (v, set) => { await trocaSenha(eu.email, v.s, senha ? v.atual || '' : null); set({}); toast(senha ? 'Senha trocada. Os outros aparelhos saíram da conta' : 'Senha criada'); await q.recarregar() }}>{c => <>{senha && <Campo r="Senha atual" type="password" className="col-span-2" {...c('atual', { autoComplete: 'current-password' })} />}<Campo r="Senha nova (8 ou mais, com letras e números)" type="password" className="col-span-2" {...c('s', { autoComplete: 'new-password' })} /></>}</Form></div>
    {eu.papel !== 'aluno' && <DuasEtapas />}
    {acessos.length > 0 && <div><h3>Aparelhos conectados</h3><Lista>{acessos.map((a, i) => <Item key={i} t={qual(a.aparelho)} s={a.este ? 'Este aparelho' : `Usado em ${dBR(a.quando)} às ${hBR(a.quando)}`} />)}</Lista>{acessos.length > 1 && <Acao className="mt-2" confirma="Tocar de novo para sair" feito="Os outros aparelhos saíram da conta" faz={async () => { await ok(sb.auth.signOut({ scope: 'others' })); await q.recarregar() }}>Sair dos outros aparelhos</Acao>}</div>}</div>}</Espera></Dobra>
}

// Termos de uso e privacidade: aparece uma vez, e de novo quando a versão mudar
export const TERMOS = 1
export const faltaAceitar = eu => !DEMO && navigator.onLine && !!eu?.id && (eu.termos || 0) < TERMOS
export function Aceite({ eu, recarregar }) {
  return <Centro><h1 className="mb-2">Antes de começar</h1><p className="text-sub">Oi, {eu.nome.split(' ')[0]}. Leia e aceite para usar o aplicativo.</p>
    <Card className="mt-5"><ul className="list-disc space-y-2 pl-5"><li>Seus dados servem só para o seu treino e para o seu cadastro na academia. Não vendemos nada a ninguém.</li><li>Respostas de saúde são opcionais, e só o seu personal vê. Se você não tiver personal, o dono vê.</li><li>Você pode apagar a sua conta quando quiser, no Perfil.</li><li>O aplicativo não substitui o médico. Sentiu dor ou mal-estar, pare e avise.</li></ul><div className="mt-4 flex flex-wrap gap-2"><Elo href={PAG + 'termos.html'}>Termos de uso</Elo><Elo href={PAG + 'privacidade.html'}>Política de privacidade</Elo></div></Card>
    <p className="mt-4 text-sm text-sub">Menor de 18 anos: peça para o seu pai, a sua mãe ou o responsável ler e aceitar com você.</p>
    <Acao tipo="lar" className="mt-4 min-h-14! w-full text-lg" faz={async () => { await ok(sb.rpc('aceitar_termos', { p_versao: TERMOS })); await recarregar() }}>Li e aceito</Acao><Botao tipo="texto" className="mt-2" onClick={sair}>Sair</Botao></Centro>
}

// Computador da recepção esquecido aberto: sai sozinho depois de 1 hora sem ninguém mexer
const USO = 'rf-uso', HORA = 36e5
export const esqueceUso = () => guardar(USO, null) // saiu da conta: a próxima entrada começa do zero
export function useParado(vale) {
  const { current: g } = useRef({ t: 0 })
  useEffect(() => {
    if (!vale) return
    const marca = () => { if (Date.now() - g.t > 2e4) { g.t = Date.now(); guardar(USO, g.t) } }, ve = () => { const u = ler(USO); if (u && Date.now() - u > HORA) { if (!g.saindo) { g.saindo = 1; guardar('rf-parado', 1); sair().finally(() => { g.saindo = 0 }) } return true } }
    if (ve()) return; marca()
    const E = ['pointerdown', 'keydown', 'wheel', 'pointermove'], usa = () => ve() || marca(); E.forEach(e => addEventListener(e, usa, { passive: true })); const i = setInterval(ve, 3e4)
    return () => { clearInterval(i); E.forEach(e => removeEventListener(e, usa)) }
  }, [vale])
}
export const saiuParado = () => { const x = ler('rf-parado'); if (x) guardar('rf-parado', null); return !!x }

export function Registro() {
  const q = useDados(() => ok(sb.from('registros').select('*').order('criado_em', { ascending: false }).limit(100)))
  return <Dobra t="Registro de segurança" s="Quem mexeu em pagamentos, cadastros e acessos"><Espera q={q}>{L => L.length ? <Lista>{L.map(x => <Item key={x.id} t={x.alvo ? `${x.acao}: ${x.alvo}` : x.acao} s={`${dBR(x.criado_em)} às ${hBR(x.criado_em)}${x.autor ? ', por ' + x.autor : ''}`} />)}</Lista> : <Vazio>Nada registrado ainda.</Vazio>}</Espera><p className="mt-3 text-sm text-sub">Só os donos veem. Ninguém consegue mudar nem apagar, e cada registro fica guardado por 1 ano.</p></Dobra>
}
