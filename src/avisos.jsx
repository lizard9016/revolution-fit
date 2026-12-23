import { useEffect, useState } from 'react'
import { BellRing } from 'lucide-react'
import { AVISOS, DEMO, erroPT, falha, guardar, INSTALADO, ir, ler, limpaCopias, NATIVO, ok, sb } from './lib'
import { Acao, Botao, Campo, Card, Dobra, useApp } from './ui'

// Avisos com o aplicativo fechado. No iPhone só existem depois de instalar na Tela de Início.
const DESL = 'rf-avisos-desligados', DEPOIS = 'rf-avisos-depois'
export const temAviso = () => AVISOS && !NATIVO && !DEMO && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
const iphone = () => /iphone|ipad|ipod/i.test(navigator.userAgent), de64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))
const espera = (p, ms, m) => Promise.race([p, new Promise((_, x) => setTimeout(() => x(falha(m)), ms))])
const guarda = () => espera(navigator.serviceWorker.ready, 8000, 'Feche e abra o aplicativo e tente de novo.')
const LIG = 'rf-avisos-ligados'; let ligado = temAviso() && Notification.permission === 'granted' && !!ler(LIG)
export const avisoLigado = () => ligado
const muda = v => { ligado = v; guardar(LIG, v || null); dispatchEvent(new Event('rf-avisos')) }

async function assina() {
  const [w, chave] = await Promise.all([guarda(), ok(sb.rpc('chave_avisos'))]); if (!chave) throw falha('Os avisos ainda não foram ligados pela academia.')
  const k = de64(chave); let s = await w.pushManager.getSubscription(); const velha = s?.options?.applicationServerKey
  if (velha && String(new Uint8Array(velha)) !== String(k)) { await s.unsubscribe(); s = null }
  s ||= await espera(w.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: k }), 15000, 'O celular não respondeu. Tente de novo.')
  const j = s.toJSON(); await ok(sb.rpc('ligar_avisos', { p_endereco: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth })); guardar(DESL, null); muda(true)
}
// O pedido de permissão tem de ser a primeira coisa depois do toque, senão o iPhone ignora
async function liga() { const p = await Notification.requestPermission(); if (p !== 'granted') { dispatchEvent(new Event('rf-avisos')); throw falha(p === 'denied' ? 'Os avisos estão bloqueados neste aparelho.' : 'Os avisos não foram liberados.') } await assina() }
async function tira() { if (!temAviso()) return; const w = await navigator.serviceWorker.getRegistration(), s = await w?.pushManager.getSubscription(); if (s) await ok(sb.rpc('desligar_avisos', { p_endereco: s.endpoint })); muda(false) }
// A cada abertura, confirma que este aparelho está ligado à conta que entrou
export const conferirAvisos = () => { if (temAviso() && Notification.permission === 'granted' && !ler(DESL) && navigator.onLine) assina().catch(e => console.warn('avisos', e)) }
// Sai só deste aparelho: os outros continuam na conta
export async function sair() { try { await espera(tira(), 3000, '') } catch { /* sem internet: segue */ } navigator.clearAppBadge?.().catch(() => {}); limpaCopias(); const { error } = await sb.auth.signOut({ scope: 'local' }); if (error) { localStorage.removeItem(sb.auth.storageKey); location.reload() } }
if (typeof navigator !== 'undefined') navigator.serviceWorker?.addEventListener('message', e => e.data?.ir != null && ir(e.data.ir))

function useAviso() { const [, f] = useState(0); useEffect(() => { const g = () => f(x => x + 1); addEventListener('rf-avisos', g); return () => removeEventListener('rf-avisos', g) }, []); return { tem: temAviso(), on: ligado, negado: temAviso() && Notification.permission === 'denied' } }
const Bloqueado = () => <p className="text-sub">{iphone() ? 'Estão bloqueados. No iPhone, abra Ajustes, Notificações, Revolution Fit e ligue Permitir Notificações. Depois volte aqui.' : 'Estão bloqueados. Libere as notificações deste site nas configurações do navegador e volte aqui.'}</p>
// Convite nas telas iniciais
export function Alertas() {
  const { eu } = useApp(), { tem, on, negado } = useAviso(), [fora, setFora] = useState(() => (ler(DEPOIS) || 0) > Date.now() || ler(DESL))
  if (!tem || on || negado || fora || Notification.permission === 'granted') return null
  return <Card><div className="flex items-start gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-lar/12 text-lar"><BellRing size={20} /></span><div><h2>Receba avisos neste aparelho</h2><p className="mt-0.5 leading-snug text-sub">{eu.papel === 'aluno' ? 'Dia de treino, mensagens do personal e mensalidade, mesmo com o aplicativo fechado.' : eu.papel === 'dono' ? 'Pedidos de entrada e mensalidades vencidas, mesmo com o aplicativo fechado.' : 'Mensagens e comentários dos seus alunos, mesmo com o aplicativo fechado.'}</p></div></div>
    <div className="mt-3 flex gap-2"><Acao tipo="lar" className="flex-1" feito="Avisos ligados" faz={liga}>Ligar avisos</Acao><Botao tipo="texto" onClick={() => { guardar(DEPOIS, Date.now() + 14 * 864e5); setFora(true) }}>Agora não</Botao></div></Card>
}
// Ajuste no Perfil
export function AjusteAvisos() {
  const { eu, toast, recarregar } = useApp(), { tem, on, negado } = useAviso(), h = eu.aluno?.lembrete_hora, [v, setV] = useState(h ?? '')
  if (!tem) return AVISOS && iphone() && !INSTALADO && !DEMO ? <Dobra t="Avisos neste aparelho" s="Instale o aplicativo para ligar"><p className="text-sub">No iPhone, os avisos só chegam depois de colocar o aplicativo na Tela de Início.</p></Dobra> : null
  const hora = async x => { const a = v; setV(x); try { await ok(sb.from('alunos').update({ lembrete_hora: x === '' ? null : +x }).eq('id', eu.id)); await recarregar(); toast(x === '' ? 'Lembrete desligado' : 'Lembrete às ' + x + 'h') } catch (e) { setV(a); toast(erroPT(e), 1) } }
  return <Dobra t="Avisos neste aparelho" s={on ? 'Ligados' : negado ? 'Bloqueados' : 'Desligados'}>{negado ? <Bloqueado /> : on ? <>
    {eu.papel === 'aluno' && <Campo r="Lembrete nos dias de treino" value={v} onChange={e => hora(e.target.value)}><option value="">Desligado</option>{Array.from({ length: 18 }, (_, i) => i + 5).map(i => <option key={i} value={i}>{i}h</option>)}</Campo>}
    <div className="mt-3 flex flex-wrap gap-2"><Acao feito="Aviso enviado. Chega em alguns segundos" faz={() => ok(sb.rpc('testar_aviso'))}>Mandar um teste</Acao><Acao tipo="texto" feito="Avisos desligados" faz={async () => { await tira(); guardar(DESL, 1) }}>Desligar</Acao></div></>
    : <><p className="mb-3 text-sub">Chegam mesmo com o aplicativo fechado.</p><Acao tipo="lar" feito="Avisos ligados" faz={liga}>Ligar avisos</Acao></>}</Dobra>
}
