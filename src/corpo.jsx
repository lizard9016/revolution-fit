// Mapa do corpo: homem ou mulher de frente e de costas, com cada músculo em uma camada que acende.
import { useContext, useState } from 'react'
import M from './musculos.json'
import { cx, Modal, Sexo } from './ui'
import { hoje, maisDias } from './lib'
export const NOME = { peito: 'Peito', costas: 'Costas', lombar: 'Lombar', trapezio: 'Trapézio', abdomen: 'Abdômen', ombro: 'Ombros', biceps: 'Bíceps', triceps: 'Tríceps', quadriceps: 'Coxa, parte da frente', posterior: 'Coxa, parte de trás', gluteo: 'Glúteos', panturrilha: 'Panturrilhas', abdutor: 'Lateral do quadril', adutor: 'Parte interna da coxa' }
const TRAS = ['costas', 'lombar', 'trapezio', 'triceps', 'posterior', 'gluteo', 'panturrilha', 'abdutor'], AJUDA = .5
export const temMapa = slug => !!M.ex[slug]
// { músculo: força de 0 a 1 } de um exercício ou da soma de vários
export const forca = slug => { const [a, b] = M.ex[slug] || [[], []]; return Object.fromEntries([...b.map(k => [k, AJUDA]), ...a.map(k => [k, 1])]) }
export const soma = L => { const r = {}; for (const s of L) for (const [k, v] of Object.entries(forca(s))) r[k] = Math.max(r[k] || 0, v); return r }
export const lados = w => { const p = Object.keys(w).filter(k => w[k] > .8), t = p.filter(k => TRAS.includes(k)).length; return !p.length ? ['f'] : t === p.length ? ['c'] : t ? ['f', 'c'] : ['f'] }
export const lugar = sx => './corpo/' + (sx === 'f' ? 'mulher/' : '')
export const camadas = (w, l, sx) => Object.entries(w).filter(([k, v]) => v > .04 && M.camadas.includes(k + '-' + l) && !(sx === 'f' && k + l === 'costasf')).sort((a, b) => a[1] - b[1]).map(([k, v]) => [`${lugar(sx)}${k}-${l}.webp`, Math.min(1, v)])
export function Corpo({ w, l, className }) {
  const sx = useContext(Sexo)
  return <span aria-hidden className={cx('relative block aspect-[320/620]', className)}><img src={`${lugar(sx)}${l}.webp`} alt="" className="absolute inset-0 size-full" />{camadas(w, l, sx).map(([s, o]) => <img key={s} src={s} alt="" className="absolute inset-0 size-full transition-opacity duration-500" style={{ opacity: o }} />)}</span>
}
const lista = L => L.map(k => NOME[k]).join(', ')
export function OndePega({ slug }) { // os dois lados, com a legenda
  if (!temMapa(slug)) return null; const w = forca(slug), [a, b] = M.ex[slug]
  return <div className="flex items-center gap-4 rounded-2xl bg-black p-4"><span className="flex shrink-0 gap-1"><Corpo w={w} l="f" className="h-48" /><Corpo w={w} l="c" className="h-48" /></span><dl className="min-w-0 space-y-3">{[['Onde mais pega', a, 'bg-lar'], ['Também ajuda', b, 'bg-lar/50']].map(([t, L, c]) => L.length > 0 && <div key={t}><dt className="flex items-center gap-2 text-sm text-sub"><span className={cx('size-2.5 shrink-0 rounded-full', c)} />{t}</dt><dd className="font-semibold leading-snug">{lista(L)}</dd></div>)}</dl></div>
}
export function MiniCorpo({ slug, nome }) { // na tela do exercício: toque para ver grande
  const [ab, setAb] = useState(false); if (!temMapa(slug)) return null; const w = forca(slug)
  return <><button onClick={() => setAb(true)} aria-label="Ver onde pega no corpo" className="flex shrink-0 gap-0.5 rounded-xl bg-black px-2 py-1.5 active:opacity-60">{lados(w).map(l => <Corpo key={l} w={w} l={l} className="h-22" />)}</button>{ab && <Modal titulo="Onde pega" sub={nome} fechar={() => setAb(false)}><OndePega slug={slug} /></Modal>}</>
}
// Músculos treinados nos últimos dias: quanto mais séries, mais aceso
export function CorpoTreinado({ T }) {
  const [d, setD] = useState(7), de = maisDias(hoje(), -d), s = {}; for (const t of T) if (t.data > de) for (const e of t.treino_exercicios) for (const [k, v] of Object.entries(forca(e.exercicios?.animacao))) s[k] = (s[k] || 0) + e.series * v
  const meta = d / 7 * 10, w = Object.fromEntries(Object.entries(s).map(([k, v]) => [k, .25 + .75 * Math.min(1, v / meta)])), falta = Object.keys(NOME).filter(k => !s[k] && !['abdutor', 'adutor', 'lombar', 'trapezio'].includes(k)), algum = Object.keys(s).length > 0
  return <><div className="flex flex-wrap items-center justify-between gap-2"><h2>Músculos treinados</h2><div className="flex gap-1" role="group" aria-label="Período">{[[7, '7 dias'], [30, '30 dias']].map(([n, t]) => <button key={n} aria-pressed={d === n} onClick={() => setD(n)} className={cx('min-h-11 rounded-full px-3.5 text-sm font-semibold', d === n ? 'bg-white text-black' : 'bg-card2')}>{t}</button>)}</div></div>
    <div className="mt-3 flex justify-center gap-6 rounded-2xl bg-black py-5"><Corpo w={w} l="f" className="h-64" /><Corpo w={w} l="c" className="h-64" /></div>
    <p className="mt-3 text-sub">{!algum ? 'Nenhum treino neste período. Os músculos acendem conforme você treina.' : falta.length ? 'Ainda não treinou: ' + falta.map(k => NOME[k].toLowerCase()).join('; ') + '.' : 'Você treinou o corpo todo. Muito bem!'}</p></>
}
