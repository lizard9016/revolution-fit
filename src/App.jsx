import { Component, useCallback, useEffect, useRef, useState } from 'react'
import { ArrowLeftRight, Bell, CalendarDays, ChevronLeft, ChartColumn, CircleUser, Dumbbell, House, Library, Megaphone, Menu, MessageCircle, Settings, Users, Wallet, TrendingUp } from 'lucide-react'
import { DEMO, erroPT, falha, guardar, ir, ler, limpaCopias, ok, sb, semRede, useRota, INSTALADO, LOJAS, PRONTA, rotaAtual, SITE, SO_DONO } from './lib'
import { botaoVoltar } from './nativo'
import { Acao, Botao, Campo, Card, Ctx, cx, Foto, Form, Logo, Movimento, Privacidade } from './ui'
import * as Al from './aluno'
import * as Pe from './personal'
import * as Do from './dono'
import * as Co from './comum'

const casa = () => SITE
const senhaOk = v => { if ((v.senha || '').length < 8) throw falha('A senha precisa de pelo menos 8 caracteres.') }

const linkRuim = /[#&]error(_code)?=/.test(location.hash); if (linkRuim) history.replaceState(null, '', location.pathname)
function Entrada() {
  const [m, setM] = useState('entrar'), [msg, setMsg] = useState(''), [pend, setPend] = useState('')
  const vai = x => { setM(x); setMsg(''); setPend('') }
  const T = { entrar: 'Entrar', criar: 'Criar conta', senha: 'Recuperar senha' }
  const faz = async v => {
    const email = (v.email || '').trim().toLowerCase(); if (!/^\S+@\S+\.\S+$/.test(email)) throw falha('Escreva um e-mail válido.')
    if (m === 'senha') { await ok(sb.auth.resetPasswordForEmail(email, { redirectTo: casa() })); return setMsg('Se este e-mail tiver conta, o link para criar uma senha nova chega em alguns minutos.') }
    if (m === 'criar') { senhaOk(v); const d = await ok(sb.auth.signUp({ email, password: v.senha, options: { emailRedirectTo: casa() } })); if (d.user && !d.session && d.user.identities?.length === 0) throw falha('Este e-mail já tem conta. Entre ou recupere a senha.'); if (!d.session) { setPend(email); setMsg('Enviamos um link para ' + email + '. Abra o e-mail e confirme para entrar. Se não achar, olhe no spam.') } return }
    await ok(sb.auth.signInWithPassword({ email, password: v.senha || '' }))
  }
  return <main className="grid min-h-dvh md:grid-cols-2"><div className="hidden place-items-center bg-lar p-10 md:grid"><div className="w-full max-w-lg overflow-hidden rounded-3xl bg-card"><Movimento solto simples slug="agachamento" nome="Agachamento" /></div></div>
    <div className="mx-auto w-full max-w-md self-center p-5 pt-[max(20px,calc(env(safe-area-inset-top)+8px))]"><Logo t={52} /><div className="-mx-5 my-4 md:hidden"><Movimento solto simples slug="agachamento" nome="Agachamento" /></div>{linkRuim && !msg && <Card className="mb-3"><p>O link do e-mail venceu ou já foi usado. Entre com sua senha ou peça um link novo em Esqueci a senha.</p></Card>}<h1 className="mt-2 mb-4 md:mt-8">{T[m]}</h1>
      {msg ? <Card><p role="status">{msg}</p><div className="mt-4 flex flex-wrap gap-2"><Botao tipo="lar" onClick={() => vai('entrar')}>Já confirmei, entrar</Botao>{pend && <Acao feito="E-mail reenviado" faz={() => ok(sb.auth.resend({ type: 'signup', email: pend, options: { emailRedirectTo: casa() } }))}>Reenviar e-mail</Acao>}</div></Card> : <>
        {m === 'criar' && <p className="mb-4 text-sub">Use o mesmo e-mail que a academia cadastrou. Seu acesso de aluno ou personal é reconhecido por ele.</p>}
        <Form key={m} ini={{}} salvar={faz} botao={m === 'senha' ? 'Enviar link' : T[m]}>{c => <><Campo r="E-mail" type="email" className="col-span-2" {...c('email', { autoComplete: 'email', inputMode: 'email' })} />{m !== 'senha' && <Campo r="Senha" type="password" className="col-span-2" {...c('senha', { autoComplete: m === 'criar' ? 'new-password' : 'current-password' })} />}</>}</Form>
        <div className="mt-5 flex flex-wrap gap-2">{m !== 'entrar' && <Botao tipo="texto" onClick={() => vai('entrar')}>Já tenho conta</Botao>}{m !== 'criar' && <Botao tipo="texto" onClick={() => vai('criar')}>Criar conta</Botao>}{m !== 'senha' && <Botao tipo="texto" onClick={() => vai('senha')}>Esqueci a senha</Botao>}<Privacidade /></div></>}
      <div className="mt-5"><Co.Instalar />{!INSTALADO && CEL && !IOS && LOJAS.android && <Card><h2>Baixe o aplicativo</h2><a href={LOJAS.android} className="mt-3 inline-flex min-h-12 items-center rounded-xl bg-card2 px-4 font-semibold">Baixar para Android</a></Card>}</div></div></main>
}
function Escolha() {
  const P = sb.auth.pessoas(), entra = p => { ir(''); sb.auth.signInWithPassword({ email: p.email }) }, B = [['dono', 'Dono da academia', 'Alunos, personais, financeiro e relatórios'], ['personal', 'Personal', 'Fichas, metas e acompanhamento'], ['aluno', 'Aluno', 'Treino do dia, animações e progresso']], pri = B.map(b => P.find(p => p.papel === b[0]))
  return <main className="mx-auto max-w-md p-5 pt-[max(20px,calc(env(safe-area-inset-top)+8px))] pb-[max(24px,env(safe-area-inset-bottom))]"><Logo t={48} /><div className="-mx-5 my-4"><Movimento solto simples slug="agachamento" nome="Agachamento" /></div><div className="flex items-center justify-between"><h1>Testar como</h1><claude-share></claude-share></div><p className="mt-1 mb-4 text-sub">Versão de teste com pessoas e valores inventados. O que você mudar fica só neste aparelho.</p>
    <div className="space-y-3">{B.map(([k, t, s], i) => <button key={k} onClick={() => entra(pri[i])} className={cx('block w-full rounded-2xl p-4 text-left', i ? 'bg-card' : 'bg-lar text-black')}><b className="font-tit text-2xl font-extrabold">{t}</b><span className="block">{s}</span></button>)}</div>
    <details className="mt-4"><summary className="min-h-11 cursor-pointer py-2 text-sub">Entrar como outra pessoa</summary>{P.filter(p => !pri.includes(p)).map(p => <button key={p.id} onClick={() => entra(p)} className="flex min-h-11 w-full items-center justify-between border-b border-card2 text-left"><span>{p.nome}</span><span className="text-sub">{p.papel}</span></button>)}</details><Botao tipo="texto" className="mt-3" onClick={() => sb.auth.recomecar()}>Apagar o que mudei e recomeçar</Botao><Co.Instalar /></main>
}
const Centro = ({ children }) => <main className="mx-auto max-w-md p-5 pt-[max(48px,calc(env(safe-area-inset-top)+20px))]"><Logo t={48} /><div className="mt-8">{children}</div></main>
const NovaSenha = ({ pronto }) => <Centro><h1 className="mb-4">Criar senha nova</h1><Form ini={{}} feito="Senha trocada" salvar={async v => { senhaOk(v); await ok(sb.auth.updateUser({ password: v.senha })); pronto() }}>{c => <Campo r="Senha nova" type="password" className="col-span-2" {...c('senha', { autoComplete: 'new-password' })} />}</Form></Centro>
function SemCadastro({ email, recarregar }) {
  const [dono, setDono] = useState(false)
  return <Centro>{dono ? <><h1 className="mb-2">Cadastrar academia</h1><p className="mb-4 text-sub">Você será o dono, com acesso a tudo.</p><Form ini={{ a: 'Revolution Fit' }} botao="Criar academia" salvar={async v => { if (!v.a?.trim() || !v.n?.trim()) throw falha('Preencha os dois campos.'); await ok(sb.rpc('criar_academia', { p_academia: v.a, p_nome: v.n })); await recarregar() }}>{c => <><Campo r="Nome da academia" className="col-span-2" {...c('a')} /><Campo r="Seu nome" className="col-span-2" {...c('n')} /></>}</Form></> :
    <><h1 className="mb-3">Seu e-mail ainda não está na academia</h1><p className="text-sub">Você entrou como {email}. Peça para a academia cadastrar este e-mail e toque em verificar.</p><div className="mt-5 flex flex-wrap gap-2"><Botao tipo="lar" onClick={recarregar}>Verificar de novo</Botao>{!PRONTA && <Botao onClick={() => setDono(true)}>Sou dono de academia</Botao>}</div></>}<Botao tipo="texto" className="mt-6" onClick={() => sb.auth.signOut()}>Sair</Botao></Centro>
}

const MENU = {
  aluno: [['', 'Início', House, Al.Inicio], ['treino', 'Treino', Dumbbell, Al.Treino], ['progresso', 'Progresso', TrendingUp, Al.Progresso], ['mensagens', 'Mensagens', MessageCircle, Al.Conversa], ['calendario', 'Calendário', CalendarDays, Al.Calendario], ['exercicios', 'Vídeos', Library, Co.Biblioteca], ['avisos', 'Avisos', Megaphone, Co.Avisos], ['perfil', 'Perfil', CircleUser, Co.Perfil]],
  personal: [['', 'Início', House, Pe.Inicio], ['alunos', 'Alunos', Users, Pe.Alunos], ['exercicios', 'Exercícios', Library, Co.Biblioteca], ['mensagens', 'Mensagens', MessageCircle, Pe.Conversas], ['avisos', 'Avisos', Megaphone, Co.Avisos], ['perfil', 'Perfil', CircleUser, Co.Perfil]],
  dono: [['', 'Painel', House, Do.Painel], ['usuarios', 'Usuários', Users, Do.Usuarios], ['financeiro', 'Financeiro', Wallet, Do.Financeiro], ['relatorios', 'Relatórios', ChartColumn, Do.Relatorios], ['avisos', 'Avisos', Megaphone, Co.Avisos], ['exercicios', 'Exercícios', Library, Co.Biblioteca], ['academia', 'Academia', Settings, Do.Academia], ['perfil', 'Perfil', CircleUser, Co.Perfil]],
}
function Casca({ eu }) {
  const [r0 = '', ...r] = useRota(), itens = MENU[eu.papel], [mais, setMais] = useState(false), [nl, setNl] = useState(0), visto = useRef(null)
  const conta = useCallback(async () => {
    const { data } = await sb.from('notificacoes').select('id,titulo,texto,criado_em').eq('lida', false).order('criado_em', { ascending: false }).limit(50); if (!data) return
    setNl(data.length)
    if (visto.current != null && data[0] && data[0].criado_em > visto.current && window.Notification?.permission === 'granted') navigator.serviceWorker?.getRegistration().then(w => w?.showNotification(data[0].titulo, { body: data[0].texto, icon: './icone-192.png' }))
    visto.current = data[0]?.criado_em ?? visto.current ?? ''
  }, [])
  useEffect(() => { conta(); const t = setInterval(() => document.hidden || conta(), 30000); const c = sb.channel('n-' + eu.id).on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notificacoes', filter: 'perfil_id=eq.' + eu.id }, conta).subscribe(); return () => { clearInterval(t); sb.removeChannel(c) } }, [eu.id])
  useEffect(() => { setMais(false) }, [r0])
  const [rede, setRede] = useState(navigator.onLine)
  useEffect(() => { const f = () => setRede(navigator.onLine); addEventListener('online', f); addEventListener('offline', f); return () => { removeEventListener('online', f); removeEventListener('offline', f) } }, [])
  let Tela = itens.find(i => i[0] === r0)?.[3]
  if (r0 === 'aluno' && eu.papel !== 'aluno') Tela = r[1] === 'ficha' ? Pe.EditorFicha : Pe.Aluno
  if (r0 === 'notificacoes') Tela = Co.Notificacoes
  Tela ||= itens[0][3]
  const atual = r0 === 'aluno' ? (eu.papel === 'dono' ? 'usuarios' : 'alunos') : r0, al = eu.papel === 'aluno', pe = al ? [...itens.slice(0, 4), itens[7]] : itens.slice(0, 4), resto = al ? itens.slice(4, 7) : itens.slice(4) // o aluno acha calendário, vídeos e avisos dentro de Perfil
  const foco = (r0 === 'treino' && r[0]) || r[1] === 'ficha' // telas de foco: sem barra de abas
  const pai = r0 === 'aluno' ? (r[1] ? 'aluno/' + r[0] : atual) : (r0 === 'treino' || r0 === 'mensagens') && r[0] ? r0 : pe.some(i => i[0] === r0) || !r0 ? null : al && r0 !== 'notificacoes' ? 'perfil' : ''
  const nome = r[1] === 'ficha' ? 'Treino' : r0 === 'aluno' ? 'Aluno' : r0 === 'notificacoes' ? 'Notificações' : itens.find(i => i[0] === r0)?.[1]
  const L = ({ i: [k, t, I], lado }) => <a href={'#/' + k} aria-current={k === atual ? 'page' : undefined} className={cx('flex items-center font-semibold', lado ? 'min-h-11 gap-3 rounded-lg px-3' : 'min-h-15.5 flex-1 flex-col justify-center gap-1 text-[13px] active:opacity-60', k === atual ? lado ? 'bg-lar text-black' : 'text-white' : lado ? 'hover:bg-card2' : 'text-sub')}>{lado ? <I size={20} /> : <span className={cx('grid h-7 w-14 place-items-center rounded-full transition-colors', k === atual && 'bg-lar text-black')}><I size={21} /></span>}{t}</a>
  return <div className="md:grid md:grid-cols-[230px_minmax(0,1fr)]">
    <aside className="sticky top-0 hidden h-dvh flex-col gap-1 border-r border-card2 bg-black p-4 md:flex"><div className="mb-5"><Logo a={eu.academia} /></div>{itens.map(i => <L key={i[0]} i={i} lado />)}</aside>
    <div className="min-w-0"><header className="sticky top-0 z-20 flex min-h-16 items-center justify-between gap-3 bg-black px-4 pt-[env(safe-area-inset-top)] md:bg-fundo/95">{pai != null ? <a href={'#/' + pai} className="-ml-2 flex min-h-11 min-w-0 items-center gap-1 pr-3 active:opacity-60 md:hidden" aria-label={'Voltar de ' + nome}><ChevronLeft size={26} /><b className="truncate font-tit text-2xl font-extrabold">{nome}</b></a> : <a href="#/" className="min-w-0 md:hidden"><Logo a={eu.academia} /></a>}<span className="hidden md:block" />
      <div className="flex items-center gap-2">{DEMO && <button onClick={() => sb.auth.signOut()} aria-label="Trocar painel" className="flex min-h-11 items-center gap-1.5 rounded-full border border-linha px-3 text-sm font-semibold"><ArrowLeftRight size={16} />Trocar</button>}<a href="#/notificacoes" aria-label={`Notificações, ${nl} não lidas`} className="relative grid size-11 place-items-center rounded-full bg-card2"><Bell size={20} />{nl > 0 && <span className="absolute -top-0.5 -right-0.5 min-w-5 rounded-full bg-lar px-1 text-center text-[13px] font-semibold text-black">{nl > 49 ? '49+' : nl}</span>}</a><a href="#/perfil" aria-label="Perfil" className={DEMO ? 'hidden md:block' : ''}><Foto path={eu.foto_path} nome={eu.nome} /></a></div></header>
      {!rede && <p role="status" className="bg-white px-4 py-2 text-center text-sm font-semibold text-black">{eu.papel === 'aluno' ? 'Sem internet. Dá para treinar normalmente.' : 'Sem internet. Os dados podem estar desatualizados.'}</p>}
      <main key={[r0, ...r].join('/')} className={'entra mx-auto max-w-5xl space-y-4 px-4 ' + 'pt-3' + ' pb-40 md:pb-16'}><Tela r={r} conta={conta} /></main></div>
    {mais && <div className="fixed inset-0 z-30 bg-black/70 md:hidden" onClick={() => setMais(false)}><div className="sobe absolute inset-x-0 bottom-0 grid gap-1 rounded-t-3xl bg-card p-3 pb-[calc(env(safe-area-inset-bottom)+76px)]">{resto.map(i => <L key={i[0]} i={i} lado />)}</div></div>}
    {!foco && <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t border-card2 bg-black pb-[env(safe-area-inset-bottom)] md:hidden">{pe.map(i => <L key={i[0]} i={i} />)}{!al && <button onClick={() => setMais(!mais)} aria-expanded={mais} className={cx('flex min-h-15.5 flex-1 flex-col items-center justify-center gap-1 text-[13px] font-semibold active:opacity-60', mais || resto.some(i => i[0] === atual) ? 'text-white' : 'text-sub')}><span className={cx('grid h-7 w-14 place-items-center rounded-full', (mais || resto.some(i => i[0] === atual)) && 'bg-lar text-black')}><Menu size={21} /></span>Mais</button>}</nav>}
  </div>
}

export default function App() {
  const [s, setS] = useState(undefined), [eu, setEu] = useState(undefined), [rec, setRec] = useState(false), [tst, setT] = useState(null), [err, setErr] = useState('')
  const toast = useCallback((t, ruim) => setT({ t, ruim, k: Math.random() }), [])
  useEffect(() => { if (!tst) return; const x = setTimeout(() => setT(null), tst.ruim ? 6000 : 3000); return () => clearTimeout(x) }, [tst])
  useEffect(() => { if (!sb) return; const { data } = sb.auth.onAuthStateChange((e, x) => { if (e === 'PASSWORD_RECOVERY') setRec(true); if (e === 'SIGNED_OUT' && navigator.onLine) limpaCopias(); const c = !x && e !== 'SIGNED_OUT' && !navigator.onLine && ler('rf-eu'); setS(c ? { user: { id: c.user_id, email: c.email } } : x) }); return () => data.subscription.unsubscribe() }, [])
  useEffect(() => botaoVoltar(() => { if (DEMO) { const r = rotaAtual(); if (!r.length) return false; ir(r.length > 1 ? r.slice(0, -1).join('/') : ''); return true } if (!location.hash.slice(2)) return false; history.back(); return true }), [])
  const uid = s?.user.id
  const recarregar = useCallback(async () => { try { setErr(''); const p = (!navigator.onLine && ler('rf-eu')) || await ok(sb.rpc('entrar')).catch(e => { const c = semRede(e) && ler('rf-eu'); if (c) return c; throw e }); if (p?.id) guardar('rf-eu', p); if (p?.academia?.logo_path) p.academia.logo = sb.storage.from('logos').getPublicUrl(p.academia.logo_path).data.publicUrl; setEu(p) } catch (e) { console.error(e); setErr(erroPT(e)) } }, [])
  useEffect(() => { if (s === undefined) return; setEu(undefined); if (uid) recarregar(); else if (DEMO || location.hash.startsWith('#/')) ir('') }, [uid, s === undefined])
  // Volta ao aplicativo: confere de novo se a conta segue ativa e o que mudou nela
  useEffect(() => { if (!uid) return; let saiu = 0; const v = () => { if (document.hidden) saiu = Date.now(); else if (saiu && Date.now() - saiu > 120000) recarregar() }; document.addEventListener('visibilitychange', v); addEventListener('online', recarregar); return () => { document.removeEventListener('visibilitychange', v); removeEventListener('online', recarregar) } }, [uid])
  let t
  if (!sb) t = <Centro><h1 className="mb-3">O aplicativo ainda não foi ligado</h1><p className="text-sub">Falta ligar o banco de dados da academia, volte daqui a pouco.</p><p className="mt-8 text-sm text-sub">Para quem cuida do site: cole a URL e a chave pública do Supabase em config.js.</p></Centro>
  else if (rec && s) t = <NovaSenha pronto={() => setRec(false)} />
  else if (s === null) t = DEMO ? <Escolha /> : <Entrada />
  else if (err && !eu) t = <Centro><p>{err}</p><Botao className="mt-4" onClick={recarregar}>Tentar de novo</Botao></Centro>
  else if (s === undefined || eu === undefined) t = <Centro><p className="text-sub" role="status">Carregando</p></Centro>
  else if (!eu) t = <SemCadastro email={s.user.email} recarregar={recarregar} />
  else if (eu.inativo) t = <Centro><h1 className="mb-3">Conta desativada</h1><p className="text-sub">Fale com a academia para voltar a usar o aplicativo.</p><Botao className="mt-5" onClick={() => sb.auth.signOut()}>Sair</Botao></Centro>
  else if (SO_DONO && eu.papel !== 'dono') t = <UseApp eu={eu} />
  else t = <Barreira><Casca eu={eu} /></Barreira>
  return <Ctx.Provider value={{ eu, toast, recarregar }}>{t}{tst && <Aviso key={tst.k} {...tst} />}</Ctx.Provider>
}
// O site é só do dono. Quem confirma o e-mail ou troca a senha pelo link cai aqui e segue para o aplicativo
const IOS = /iphone|ipad|ipod/i.test(navigator.userAgent), CEL = IOS || /android/i.test(navigator.userAgent)
const UseApp = ({ eu }) => <Centro><h1 className="mb-3">Conta pronta, {eu.nome.split(' ')[0]}</h1><p className="text-sub">{CEL ? `Agora instale o aplicativo ${eu.academia.nome} e entre com ${eu.email} e a sua senha.` : `Agora pegue o celular: no Android, baixe o aplicativo; no iPhone, abra ${SITE} no Safari e adicione à Tela de Início. Entre com ${eu.email} e a sua senha.`}</p>
  {(LOJAS.android && !IOS || LOJAS.iphone) && <div className="mt-5 flex flex-wrap gap-2">{[['iphone', 'Baixar para iPhone', !CEL || IOS], ['android', 'Baixar para Android', !IOS]].map(([k, n, v]) => v && LOJAS[k] && <a key={k} href={LOJAS[k]} className="inline-flex min-h-12 items-center rounded-xl bg-lar px-4 font-semibold text-black">{n}</a>)}</div>}{IOS && !LOJAS.iphone && <div className="mt-5"><Co.Instalar /></div>}<Botao className="mt-6" onClick={() => sb.auth.signOut()}>Sair</Botao></Centro>
// Se uma tela quebrar, mostra uma saída em vez de tela preta
class Barreira extends Component {
  state = { e: null }
  static getDerivedStateFromError(e) { return { e } }
  componentDidCatch(e) { console.error(e) }
  render() { return this.state.e ? <Centro><h1 className="mb-3">Esta tela travou</h1><p className="text-sub">Seus dados estão salvos. Toque para abrir de novo.</p><Botao tipo="lar" className="mt-5" onClick={() => { ir(''); this.setState({ e: null }) }}>Voltar ao início</Botao></Centro> : this.props.children }
}
function Aviso({ t, ruim }) { const r = useRef(); useEffect(() => { try { r.current.showPopover() } catch { /* navegador antigo */ } }, []); return <div ref={r} popover="manual" role="status" className={cx('entra pointer-events-none fixed inset-auto top-[calc(env(safe-area-inset-top)+72px)] left-1/2 m-0 w-max max-w-[calc(100vw-32px)] -translate-x-1/2 rounded-xl px-4 py-3 font-semibold text-black', ruim ? 'bg-lar' : 'bg-white')}>{t}</div> }
