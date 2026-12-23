import { useEffect, useState } from 'react'
import { BellRing } from 'lucide-react'
import { AVISOS, DEMO, erroPT, falha, guardar, INSTALADO, ir, ler, limpaCopias, NATIVO, ok, sb } from './lib'
import { lembretes } from './nativo'
import { Acao, Botao, Campo, Card, Dobra, Modal, useApp } from './ui'

// Avisos com o aplicativo fechado. No iPhone só existem depois de instalar na Tela de Início.
const RESP = 'rf-avisos-resposta-', LEMB = 'rf-lembrete-' // a resposta é de cada pessoa neste aparelho: sim, nao ou a hora de perguntar de novo
export const temAviso = () => AVISOS && !NATIVO && !DEMO && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
const iphone = () => /iphone|ipad|ipod/i.test(navigator.userAgent), de64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))
const espera = (p, ms, m) => Promise.race([p, new Promise((_, x) => setTimeout(() => x(falha(m)), ms))])
const guarda = () => espera(navigator.serviceWorker.ready, 8000, 'Feche e abra o aplicativo e tente de novo.')
const LIG = 'rf-avisos-ligados'; let ligado = temAviso() && Notification.permission === 'granted' && !!ler(LIG)
export const avisoLigado = () => ligado
const muda = v => { ligado = v; guardar(LIG, v || null); dispatchEvent(new Event('rf-avisos')) }

async function assina(id) {
  const [w, chave] = await Promise.all([guarda(), ok(sb.rpc('chave_avisos'))]); if (!chave) throw falha('Os avisos ainda não foram ligados pela academia.')
  const k = de64(chave); let s = await w.pushManager.getSubscription(); const velha = s?.options?.applicationServerKey
  if (velha && String(new Uint8Array(velha)) !== String(k)) { await s.unsubscribe(); s = null }
  s ||= await espera(w.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: k }), 15000, 'O celular não respondeu. Tente de novo.')
  const j = s.toJSON(); await ok(sb.rpc('ligar_avisos', { p_endereco: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth })); guardar(RESP + id, 'sim'); muda(true)
}
// O pedido de permissão tem de ser a primeira coisa depois do toque, senão o iPhone ignora
async function liga(id) { const p = await Notification.requestPermission(); if (p !== 'granted') { dispatchEvent(new Event('rf-avisos')); throw falha(p === 'denied' ? 'Os avisos estão bloqueados neste aparelho.' : 'Os avisos não foram liberados.') } await assina(id) }
async function tira() { if (!temAviso()) return; const w = await navigator.serviceWorker.getRegistration(), s = await w?.pushManager.getSubscription(); if (s) await ok(sb.rpc('desligar_avisos', { p_endereco: s.endpoint })); muda(false) }
// A cada abertura, confirma que este aparelho está ligado à conta que entrou
export const conferirAvisos = eu => { if (NATIVO) return ler(LEMB + eu.id) && lembrar(eu, ler(LEMB + eu.id)).catch(() => {}); if (temAviso() && Notification.permission === 'granted' && ler(RESP + eu.id) === 'sim' && navigator.onLine) assina(eu.id).catch(e => console.warn('avisos', e)) }
// Android: o próprio celular lembra nos dias da ficha
export async function lembrar(eu, h) { const F = h ? await ok(sb.from('fichas').select('dias').eq('aluno_id', eu.id).eq('ativa', true)) : [], deu = await lembretes([...new Set(F.flatMap(f => f.dias))], h); guardar(LEMB + eu.id, deu && h || null); return deu }
// Sai só deste aparelho: os outros continuam na conta
export async function sair() { try { await espera(tira(), 3000, '') } catch { /* sem internet: segue */ } navigator.clearAppBadge?.().catch(() => {}); limpaCopias(); const { error } = await sb.auth.signOut({ scope: 'local' }); if (error) { localStorage.removeItem(sb.auth.storageKey); location.reload() } }
if (typeof navigator !== 'undefined') navigator.serviceWorker?.addEventListener('message', e => e.data?.ir != null && ir(e.data.ir))

function useAviso() { const [, f] = useState(0); useEffect(() => { const g = () => f(x => x + 1); addEventListener('rf-avisos', g); return () => removeEventListener('rf-avisos', g) }, []); return { tem: temAviso(), on: ligado, negado: temAviso() && Notification.permission === 'denied' } }
const Bloqueado = () => <p className="text-sub">{iphone() ? 'Estão bloqueados. No iPhone, abra Ajustes, Notificações, Revolution Fit e ligue Permitir Notificações. Depois volte aqui.' : 'Estão bloqueados. Libere as notificações deste site nas configurações do navegador e volte aqui.'}</p>
// Pergunta de Sim e Não na primeira vez que cada pessoa entra neste aparelho
const PARA = { aluno: 'Avisamos no dia de treino, quando o personal mandar mensagem ou mudar sua ficha e perto do vencimento da mensalidade.', personal: 'Avisamos quando um aluno mandar mensagem ou comentar o treino.', dono: 'Avisamos quando alguém pedir para entrar na academia e quando uma mensalidade vencer.' }
export function Pergunta() {
  const { eu, toast } = useApp(), k = RESP + eu.id, r = ler(k), aluno = eu.papel === 'aluno', [vai, setVai] = useState(() => (NATIVO ? aluno && !DEMO && !ler(LEMB + eu.id) : temAviso() && Notification.permission !== 'denied') && r !== 'sim' && r !== 'nao' && !(r > Date.now()))
  if (!vai) return null
  const fim = v => { guardar(k, v); setVai(false) }
  return <Modal titulo="Quer receber notificações?" fechar={() => fim(Date.now() + 864e5)}><div className="flex items-start gap-3"><span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-lar/12 text-lar"><BellRing size={24} /></span><p className="leading-snug">{NATIVO ? 'Avisamos às 8h nos dias de treino e quando o descanso entre as séries acabar.' : PARA[eu.papel]} Chega mesmo com o aplicativo fechado.</p></div>
    <div className="mt-5 grid grid-cols-2 gap-3"><Botao className="min-h-14! text-lg" onClick={() => { fim('nao'); toast('Tudo bem. Dá para ligar depois no Perfil') }}>Não</Botao>
      <Acao tipo="lar" className="min-h-14! text-lg" feito="Notificações ligadas" faz={async () => { try { if (NATIVO) { if (!await lembrar(eu, '08:00')) throw falha('Libere as notificações nos ajustes do celular.') } else await liga(eu.id); fim('sim') } catch (e) { fim(temAviso() && Notification.permission === 'denied' ? 'nao' : Date.now() + 864e5); throw e } }}>Sim</Acao></div></Modal>
}
// Quem disse não ainda acha o convite na tela de notificações
export function Alertas() {
  const { eu } = useApp(), { tem, on, negado } = useAviso(); if (!tem || on || negado) return null
  return <Card className="flex flex-wrap items-center justify-between gap-3"><span className="flex items-center gap-3"><BellRing size={20} className="text-lar" />Receber no celular, mesmo com o aplicativo fechado?</span><Acao tipo="lar" feito="Notificações ligadas" faz={() => liga(eu.id)}>Ligar</Acao></Card>
}
// Ajuste no Perfil
export function AjusteAvisos() {
  const { eu, toast, recarregar } = useApp(), { tem, on, negado } = useAviso(), h = eu.aluno?.lembrete_hora, [v, setV] = useState(h ?? '')
  if (!tem) return AVISOS && iphone() && !INSTALADO && !DEMO ? <Dobra t="Avisos neste aparelho" s="Instale o aplicativo para ligar"><p className="text-sub">No iPhone, os avisos só chegam depois de colocar o aplicativo na Tela de Início.</p></Dobra> : null
  const hora = async x => { const a = v; setV(x); try { await ok(sb.from('alunos').update({ lembrete_hora: x === '' ? null : +x }).eq('id', eu.id)); await recarregar(); toast(x === '' ? 'Lembrete desligado' : 'Lembrete às ' + x + 'h') } catch (e) { setV(a); toast(erroPT(e), 1) } }
  return <Dobra t="Avisos neste aparelho" s={on ? 'Ligados' : negado ? 'Bloqueados' : 'Desligados'}>{negado ? <Bloqueado /> : on ? <>
    {eu.papel === 'aluno' && <Campo r="Lembrete nos dias de treino" value={v} onChange={e => hora(e.target.value)}><option value="">Desligado</option>{Array.from({ length: 18 }, (_, i) => i + 5).map(i => <option key={i} value={i}>{i}h</option>)}</Campo>}
    <div className="mt-3 flex flex-wrap gap-2"><Acao feito="Aviso enviado. Chega em alguns segundos" faz={() => ok(sb.rpc('testar_aviso'))}>Mandar um teste</Acao><Acao tipo="texto" feito="Avisos desligados" faz={async () => { await tira(); guardar(RESP + eu.id, 'nao') }}>Desligar</Acao></div></>
    : <><p className="mb-3 text-sub">Chegam mesmo com o aplicativo fechado.</p><Acao tipo="lar" feito="Avisos ligados" faz={() => liga(eu.id)}>Ligar avisos</Acao></>}</Dobra>
}
