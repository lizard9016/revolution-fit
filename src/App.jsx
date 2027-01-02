import { Component, useCallback, useEffect, useRef, useState } from 'react'
import { Apple, ArrowLeftRight, Bell, CalendarDays, ChevronLeft, ChartColumn, CircleUser, ClipboardList, Dumbbell, House, Library, Megaphone, Menu, MessageCircle, Settings, Users, Wallet, TrendingUp } from 'lucide-react'
import { contaGuardada, DEMO, erroPT, falha, guardar, ir, ler, limpaCopias, ok, sb, semRede, useRota, INSTALADO, LOJAS, NATIVO, rede as rd, rotaAtual, SITE, SO_DONO, sexoDe } from './lib'
import { botaoVoltar } from './nativo'
import { avisoLigado, conferirAvisos, Pergunta, sair } from './avisos'
import { Acao, Botao, Campo, Card, Centro, Ctx, cx, Elo, Foto, Form, Logo, Movimento, Privacidade, Sexo } from './ui'
import { CEL, Entrada, IOS } from './entrada'
import { trocaSenha } from './senha'
import { Aceite, Codigo, esqueceUso, faltaAceitar, useParado } from './seguranca'
import { googleVoltou } from './google'
import { esqueceTroca, PrimeiraVez, terminaTroca } from './acesso'
import * as Al from './aluno'
import * as Pe from './personal'
import * as Mo from './modelos'
import { Pedidos, Pedir } from './pedidos'
import * as Do from './dono'
import { Plano } from './plano'
import * as Co from './comum'


function Escolha() {
  const P = sb.auth.pessoas(), entra = p => { ir(''); sb.auth.signInWithPassword({ email: p.email }) }, B = [['dono', 'Dono da academia', 'Alunos, personais, financeiro e relatórios'], ['personal', 'Personal', 'Fichas, metas e acompanhamento'], ['aluno', 'Aluno', 'Treino do dia, animações e progresso']], pri = B.map(b => P.find(p => p.papel === b[0]))
  return <main className="mx-auto max-w-md p-5 pt-[max(20px,calc(env(safe-area-inset-top)+8px))] pb-[max(24px,env(safe-area-inset-bottom))]"><Logo t={48} /><div className="-mx-5 my-4"><Movimento solto simples slug="agachamento" nome="Agachamento" /></div><div className="flex items-center justify-between"><h1>Testar como</h1><claude-share></claude-share></div><p className="mt-1 mb-4 text-sub">Versão de teste com pessoas e valores inventados. O que você mudar fica só neste aparelho.</p>
    <div className="space-y-3">{B.map(([k, t, s], i) => <button key={k} onClick={() => entra(pri[i])} className={cx('block w-full rounded-2xl p-4 text-left', i ? 'bg-card' : 'bg-lar text-black')}><b className="font-tit text-2xl font-extrabold">{t}</b><span className="block">{s}</span></button>)}</div>
    <details className="mt-4"><summary className="min-h-11 cursor-pointer py-2 text-sub">Entrar como outra pessoa</summary>{P.filter(p => !pri.includes(p)).map(p => <button key={p.id} onClick={() => entra(p)} className="flex min-h-11 w-full items-center justify-between border-b border-card2 text-left"><span>{p.nome}</span><span className="text-sub">{p.papel}</span></button>)}</details><Botao tipo="texto" className="mt-3" onClick={() => sb.auth.recomecar()}>Apagar o que mudei e recomeçar</Botao><Co.Instalar /></main>
}
const NovaSenha = ({ email, pronto }) => <Centro><h1 className="mb-4">Criar senha nova</h1><Form ini={{}} feito="Senha trocada" salvar={async v => { await trocaSenha(email, v.senha || ''); pronto() }}>{c => <Campo r="Senha nova (8 ou mais, com letras e números)" type="password" className="col-span-2" {...c('senha', { autoComplete: 'new-password' })} />}</Form></Centro>
const MENU = {
  aluno: [['', 'Início', House, Al.Inicio], ['treino', 'Treino', Dumbbell, Al.Treino], ['progresso', 'Progresso', TrendingUp, Al.Progresso], ['mensagens', 'Mensagens', MessageCircle, Al.Conversa], ['plano', 'Meu plano', Apple, Plano], ['calendario', 'Calendário', CalendarDays, Al.Calendario], ['exercicios', 'Vídeos', Library, Co.Biblioteca], ['avisos', 'Avisos', Megaphone, Co.Avisos], ['perfil', 'Perfil', CircleUser, Co.Perfil]],
  personal: [['', 'Início', House, Pe.Inicio], ['alunos', 'Alunos', Users, Pe.Alunos], ['exercicios', 'Exercícios', Library, Co.Biblioteca], ['mensagens', 'Mensagens', MessageCircle, Pe.Conversas], ['modelos', 'Treinos prontos', ClipboardList, Mo.Modelos], ['avisos', 'Avisos', Megaphone, Co.Avisos], ['perfil', 'Perfil', CircleUser, Co.Perfil]],
  dono: [['', 'Painel', House, Do.Painel], ['usuarios', 'Usuários', Users, Do.Usuarios], ['financeiro', 'Financeiro', Wallet, Do.Financeiro], ['relatorios', 'Relatórios', ChartColumn, Do.Relatorios], ['avisos', 'Avisos', Megaphone, Co.Avisos], ['exercicios', 'Exercícios', Library, Co.Biblioteca], ['modelos', 'Treinos prontos', ClipboardList, Mo.Modelos], ['academia', 'Academia', Settings, Do.Academia], ['perfil', 'Perfil', CircleUser, Co.Perfil]],
}
// Página aberta há muito tempo: troca sozinha quando está em segundo plano, ou oferece o botão
function Versao({ foco }) {
  const [nova, setNova] = useState(false), f0 = useRef(foco); f0.current = foco
  useEffect(() => {
    if (DEMO || NATIVO) return; const minha = document.querySelector('script[type=module][src*="index-"]')?.src.match(/index-[^/]+\.js/)?.[0]; if (!minha) return
    const ve = async () => { try { const t = await (await fetch('./?v=' + Date.now(), { cache: 'no-store' })).text(), m = t.match(/index-[^/"]+\.js/)?.[0]; if (!m || m === minha) return; if (document.hidden && !f0.current && !document.querySelector('dialog[open]')) location.reload(); else setNova(true) } catch { /* sem internet */ } }
    const i = setInterval(ve, 3e5), v = () => document.hidden || ve(); document.addEventListener('visibilitychange', v); return () => { clearInterval(i); document.removeEventListener('visibilitychange', v) }
  }, [])
  return nova && !foco && <button onClick={() => location.reload()} className="flex min-h-12 w-full items-center justify-center gap-2 bg-white px-4 font-semibold text-black">Tem versão nova. Toque para atualizar.</button>
}
function Casca({ eu }) {
  const [r0 = '', ...r] = useRota(), itens = MENU[eu.papel], [mais, setMais] = useState(false), [nl, setNl] = useState(0), visto = useRef(null)
  const conta = useCallback(async () => {
    const { data } = await sb.from('notificacoes').select('id,titulo,texto,criado_em').eq('lida', false).order('criado_em', { ascending: false }).limit(50); if (!data) return
    setNl(data.length)
    navigator.setAppBadge?.(data.length).catch(() => {})
    if (!avisoLigado() && visto.current != null && data[0] && data[0].criado_em > visto.current && window.Notification?.permission === 'granted') navigator.serviceWorker?.getRegistration().then(w => w?.showNotification(data[0].titulo, { body: data[0].texto, icon: './icone-192.png' }))
    visto.current = data[0]?.criado_em ?? visto.current ?? ''
  }, [])
  useEffect(() => { conta(); const t = setInterval(() => (document.hidden && eu.papel !== 'dono') || conta(), 30000); const c = sb.channel('n-' + eu.id).on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notificacoes', filter: 'perfil_id=eq.' + eu.id }, conta).subscribe(); return () => { clearInterval(t); sb.removeChannel(c) } }, [eu.id])
  useEffect(() => { setMais(false) }, [r0])
  const [rede, setRede] = useState(navigator.onLine)
  useEffect(() => { const f = () => setRede(navigator.onLine); addEventListener('online', f); addEventListener('offline', f); return () => { removeEventListener('online', f); removeEventListener('offline', f) } }, [])
  let Tela = itens.find(i => i[0] === r0)?.[3]
  if (r0 === 'aluno' && eu.papel !== 'aluno') Tela = r[1] === 'ficha' ? Pe.EditorFicha : r[1] === 'semana' ? Mo.EditorSemana : Pe.Aluno
  if (r0 === 'notificacoes') Tela = Co.Notificacoes
  Tela ||= itens[0][3]
  const atual = r0 === 'aluno' ? (eu.papel === 'dono' ? 'usuarios' : 'alunos') : r0, al = eu.papel === 'aluno', pe = al ? [...itens.slice(0, 4), itens.at(-1)] : itens.slice(0, 4), resto = al ? itens.slice(4, -1) : itens.slice(4) // o aluno acha calendário, vídeos e avisos dentro de Perfil
  const foco = (r0 === 'treino' && r[0]) || (r0 === 'modelos' && r[0]) || (r0 === 'plano' && r[0]) || r[1] === 'ficha' || r[1] === 'semana' // telas de foco: sem barra de abas
  const pai = r0 === 'aluno' ? (r[1] ? 'aluno/' + r[0] : atual) : (r0 === 'treino' || r0 === 'mensagens' || r0 === 'modelos' || r0 === 'plano') && r[0] ? r0 : pe.some(i => i[0] === r0) || !r0 ? null : al && r0 !== 'notificacoes' ? 'perfil' : ''
  const nome = r[1] === 'ficha' ? 'Treino' : r[1] === 'semana' ? 'Semana' : r0 === 'aluno' ? 'Aluno' : r0 === 'notificacoes' ? 'Notificações' : itens.find(i => i[0] === r0)?.[1]
  const L = ({ i: [k, t, I], lado }) => <a href={'#/' + k} aria-current={k === atual ? 'page' : undefined} className={cx('flex items-center font-semibold', lado ? 'min-h-11 gap-3 rounded-lg px-3' : 'min-h-15.5 flex-1 flex-col justify-center gap-1 text-[13px] active:opacity-60', k === atual ? lado ? 'bt-lar text-black' : 'text-white' : lado ? 'hover:bg-card2' : 'text-sub')}>{lado ? <I size={20} /> : <span className={cx('grid h-7 w-14 place-items-center rounded-full transition-colors', k === atual && 'bg-lar text-black')}><I size={21} /></span>}{t}</a>
  return <div className="md:grid md:grid-cols-[230px_minmax(0,1fr)]">
    <aside className="sticky top-0 hidden h-dvh flex-col gap-1 border-r border-card2 bg-black p-4 md:flex"><div className="mb-5"><Logo a={eu.academia} /></div>{itens.map(i => <L key={i[0]} i={i} lado />)}</aside>
    <div className="min-w-0"><header className="sticky top-0 z-20 flex min-h-16 items-center justify-between gap-3 bg-black/85 backdrop-blur-xl px-4 pt-[env(safe-area-inset-top)] md:bg-transparent">{pai != null ? <a href={'#/' + pai} className="-ml-2 flex min-h-11 min-w-0 items-center gap-1 pr-3 active:opacity-60 md:hidden" aria-label={'Voltar de ' + nome}><ChevronLeft size={26} /><b className="truncate font-tit text-2xl font-extrabold">{nome}</b></a> : <a href="#/" className="min-w-0 md:hidden"><Logo a={eu.academia} /></a>}<span className="hidden md:block" />
      <div className="flex items-center gap-2">{DEMO && <button onClick={() => sb.auth.signOut()} aria-label="Trocar painel" className="flex min-h-11 items-center gap-1.5 rounded-full border border-linha px-3 text-sm font-semibold"><ArrowLeftRight size={16} />Trocar</button>}<a href="#/notificacoes" aria-label={`Notificações, ${nl} não lidas`} className="relative grid size-11 place-items-center rounded-full bt-cinza"><Bell size={20} />{nl > 0 && <span className="absolute -top-0.5 -right-0.5 min-w-5 rounded-full bg-lar px-1 text-center text-[13px] font-semibold text-black">{nl > 49 ? '49+' : nl}</span>}</a><a href="#/perfil" aria-label="Perfil" className={DEMO ? 'hidden md:block' : ''}><Foto path={eu.foto_path} nome={eu.nome} /></a></div></header>
      {!r0 && <Pergunta key={eu.id} />}<Versao foco={foco} />{!rede && <p role="status" className="bg-white px-4 py-2 text-center text-sm font-semibold text-black">{eu.papel === 'aluno' ? 'Sem internet. Dá para treinar normalmente.' : 'Sem internet. Os dados podem estar desatualizados.'}</p>}
      {eu.papel === 'dono' && <div className="mx-auto max-w-5xl px-4 pt-3 empty:hidden"><Pedidos aqui={!itens.some(i => i[0] && i[0] === r0) && r0 !== 'aluno'} /></div>}
      <main key={[r0, ...r].join('/')} className={'entra mx-auto max-w-5xl space-y-4 px-4 ' + 'pt-3' + ' pb-40 md:pb-16'}><Tela r={r} conta={conta} /></main></div>
    {mais && <div className="fixed inset-0 z-30 bg-black/70 md:hidden" onClick={() => setMais(false)}><div className="sobe absolute inset-x-0 bottom-0 grid gap-1 rounded-t-3xl bg-card p-3 pb-[calc(env(safe-area-inset-bottom)+76px)]">{resto.map(i => <L key={i[0]} i={i} lado />)}</div></div>}
    {!foco && <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t border-white/8 bg-black pb-[env(safe-area-inset-bottom)] md:hidden">{pe.map(i => <L key={i[0]} i={i} />)}{!al && <button onClick={() => setMais(!mais)} aria-expanded={mais} className={cx('flex min-h-15.5 flex-1 flex-col items-center justify-center gap-1 text-[13px] font-semibold active:opacity-60', mais || resto.some(i => i[0] === atual) ? 'text-white' : 'text-sub')}><span className={cx('grid h-7 w-14 place-items-center rounded-full', (mais || resto.some(i => i[0] === atual)) && 'bg-lar text-black')}><Menu size={21} /></span>Mais</button>}</nav>}
  </div>
}

export default function App() {
  const [s, setS] = useState(undefined), [eu, setEu] = useState(undefined), [rec, setRec] = useState(false), [tst, setT] = useState(null), [err, setErr] = useState(''), [pers, setPers] = useState(() => ler('rf-personagem') || 'm') // dono e personal escolhem qual personagem ver
  const toast = useCallback((t, ruim) => setT({ t, ruim, k: Math.random() }), [])
  useEffect(() => { if (!tst) return; const x = setTimeout(() => setT(null), tst.ruim ? 6000 : 3000); return () => clearTimeout(x) }, [tst])
  useEffect(() => {
    if (!sb) return
    // Internet fora ou lenta: abre com o que está guardado e continua tentando, em vez de pedir a senha de novo
    let rel; const tenta = () => { clearTimeout(rel); rel = setTimeout(async () => { if (navigator.onLine) await sb.auth.getSession().catch(() => {}); if (rd.presa) tenta() }, 4000) }
    const segura = () => { if (!contaGuardada()) return false; rd.presa = true; const c = ler('rf-eu'); if (c) setS(v => v === undefined ? { user: { id: c.user_id, email: c.email } } : v); tenta(); return true }
    const t = setTimeout(segura, navigator.onLine ? 3500 : 300)
    const { data } = sb.auth.onAuthStateChange((e, x) => {
      clearTimeout(t); if (e === 'PASSWORD_RECOVERY') setRec(true); if (e === 'SIGNED_OUT' && navigator.onLine) limpaCopias()
      if (!x && e !== 'SIGNED_OUT' && segura()) return
      const voltou = rd.presa; rd.presa = false; clearTimeout(rel); setS(x); if (voltou && x) dispatchEvent(new Event('online'))
    })
    return () => { clearTimeout(t); clearTimeout(rel); data.subscription.unsubscribe() }
  }, [])
  useEffect(() => botaoVoltar(() => { if (DEMO) { const r = rotaAtual(); if (!r.length) return false; ir(r.length > 1 ? r.slice(0, -1).join('/') : ''); return true } if (!location.hash.slice(2)) return false; history.back(); return true }), [])
  useEffect(() => googleVoltou(e => toast(erroPT(e), 1)), [])
  const uid = s?.user.id
  const recarregar = useCallback(async () => { try { await terminaTroca(uid) } catch (e) { if (semRede(e)) return setErr(erroPT(e)); toast(erroPT(e), 1); return sair() } try { setErr(''); const p = ((!navigator.onLine || rd.presa) && ler('rf-eu')) || await ok(sb.rpc('entrar')).catch(e => { const c = semRede(e) && ler('rf-eu'); if (c) return c; throw e }); if (p?.id) guardar('rf-eu', p); if (p?.id && !rd.presa) conferirAvisos(p); if (p?.academia?.logo_path) p.academia.logo = sb.storage.from('logos').getPublicUrl(p.academia.logo_path).data.publicUrl; setEu(p) } catch (e) { console.error(e); setErr(erroPT(e)) } }, [uid])
  useEffect(() => { if (s === undefined) return; setEu(undefined); if (uid) recarregar(); else { esqueceTroca(); esqueceUso(); if (DEMO || location.hash.startsWith('#/')) ir('') } }, [uid, s === undefined])
  // Volta ao aplicativo: confere de novo se a conta segue ativa e o que mudou nela
  useEffect(() => { if (!uid) return; let saiu = 0; const v = () => { if (document.hidden) saiu = Date.now(); else if (saiu && Date.now() - saiu > 120000) recarregar() }; document.addEventListener('visibilitychange', v); addEventListener('online', recarregar); return () => { document.removeEventListener('visibilitychange', v); removeEventListener('online', recarregar) } }, [uid])
  useParado(SO_DONO && !CEL && eu?.papel === 'dono')
  let t
  if (!sb) t = <Centro><h1 className="mb-3">O aplicativo ainda não foi ligado</h1><p className="text-sub">Falta ligar o banco de dados da academia, volte daqui a pouco.</p><p className="mt-8 text-sm text-sub">Para quem cuida do site: cole a URL e a chave pública do Supabase em config.js.</p></Centro>
  else if (s && eu?.codigo) t = <Codigo recarregar={recarregar} />
  else if (rec && s && eu !== undefined) t = <NovaSenha email={s.user.email} pronto={() => setRec(false)} />
  else if (s === null) t = DEMO ? <Escolha /> : <Entrada />
  else if (err && !eu) t = <Centro><p>{err}</p><Botao className="mt-4" onClick={recarregar}>Tentar de novo</Botao></Centro>
  else if (s === undefined || eu === undefined) t = <Centro><p className="text-sub" role="status">Carregando</p></Centro>
  else if (!eu) t = <Pedir key={uid} user={s.user} recarregar={recarregar} />
  else if (eu.provisoria) t = <PrimeiraVez key={uid} d={eu} uid={uid} recarregar={recarregar} />
  else if (eu.inativo) t = <Centro><h1 className="mb-3">Conta desativada</h1><p className="text-sub">Fale com a academia para voltar a usar o aplicativo.</p><Botao className="mt-5" onClick={sair}>Sair</Botao></Centro>
  else if (SO_DONO && eu.papel !== 'dono') t = <UseApp eu={eu} />
  else if (faltaAceitar(eu)) t = <Aceite eu={eu} recarregar={recarregar} />
  else t = <Barreira><Casca eu={eu} /></Barreira>
  return <Ctx.Provider value={{ eu, toast, recarregar, pers, setPers: v => { guardar('rf-personagem', v); setPers(v) } }}><Sexo.Provider value={eu?.aluno ? sexoDe(eu.aluno.sexo, eu.nome) : pers}>{t}</Sexo.Provider>{tst && <Aviso key={tst.k} {...tst} />}</Ctx.Provider>
}
// O site é só do dono. Quem confirma o e-mail ou troca a senha pelo link cai aqui e segue para o aplicativo
const UseApp = ({ eu, quem = eu.usuario ? 'o usuário ' + eu.usuario : eu.email }) => <Centro><h1 className="mb-3">Conta pronta, {eu.nome.split(' ')[0]}</h1><p className="text-sub">{CEL ? `Agora instale o aplicativo ${eu.academia.nome} e entre com ${quem}.` : `Agora pegue o celular: no Android, baixe o aplicativo; no iPhone, abra ${SITE} no Safari e adicione à Tela de Início. Entre com ${quem}.`}</p>
  {(LOJAS.android && !IOS || LOJAS.iphone) && <div className="mt-5 flex flex-wrap gap-2">{[['iphone', 'Baixar para iPhone', !CEL || IOS], ['android', 'Baixar para Android', !IOS]].map(([k, n, v]) => v && LOJAS[k] && <Elo key={k} tipo="lar" href={LOJAS[k]}>{n}</Elo>)}</div>}{IOS && !LOJAS.iphone && <div className="mt-5"><Co.Instalar /></div>}<Botao className="mt-6" onClick={sair}>Sair</Botao><Ctx.Provider value={{ eu }}><Co.ExcluirConta /></Ctx.Provider></Centro>
// Se uma tela quebrar, mostra uma saída em vez de tela preta
class Barreira extends Component {
  state = { e: null }
  static getDerivedStateFromError(e) { return { e } }
  componentDidCatch(e) { console.error(e) }
  render() { return this.state.e ? <Centro><h1 className="mb-3">Esta tela travou</h1><p className="text-sub">Seus dados estão salvos. Toque para abrir de novo.</p><Botao tipo="lar" className="mt-5" onClick={() => { ir(''); this.setState({ e: null }) }}>Voltar ao início</Botao></Centro> : this.props.children }
}
function Aviso({ t, ruim }) { const r = useRef(); useEffect(() => { try { r.current.showPopover() } catch { /* navegador antigo */ } }, []); return <div ref={r} popover="manual" role="status" className={cx('entra pointer-events-none fixed inset-auto top-[calc(env(safe-area-inset-top)+72px)] left-1/2 m-0 w-max max-w-[calc(100vw-32px)] -translate-x-1/2 rounded-xl px-4 py-3 font-semibold text-black', ruim ? 'bg-lar' : 'bg-white')}>{t}</div> }
