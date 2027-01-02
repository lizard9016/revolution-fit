import { createContext, useContext, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { ChevronDown, ChevronRight, Play, Search, Rotate3d, X } from 'lucide-react'
import { fase } from './fases'
import { DEMO, erroPT, EX, NATIVO, SITE, useUrl } from './lib'

export const Ctx = createContext(null)
export const useApp = () => useContext(Ctx)
export const Sexo = createContext('m') // personagem dos vídeos: 'm' homem, 'f' mulher
export const pasta = sx => EX + (sx === 'f' ? '/mulher' : '')
export const cx = (...a) => a.filter(Boolean).join(' ')

export function Botao({ tipo = 'cinza', className, ...p }) {
  return <button type="button" {...p} className={cx(jeito(tipo), className)} />
}
const jeito = tipo => cx('min-h-12 rounded-xl px-4 py-2 font-semibold transition active:scale-[.97] inline-flex items-center justify-center gap-2', { lar: 'bt-lar text-black', cinza: 'bt-cinza text-white', claro: 'bg-white text-black', texto: 'text-sub underline underline-offset-4 px-2!' }[tipo])
// Link com cara de botão (WhatsApp, lojas): sempre abre fora do aplicativo
export const Elo = ({ tipo = 'cinza', className, ...p }) => <a target="_blank" rel="noopener" {...p} className={cx(jeito(tipo), 'shrink-0', className)} />
// Botão que faz algo no servidor: trava enquanto roda e mostra o erro
export function Acao({ faz, feito, confirma, children, ...p }) {
  const { toast } = useApp(), [r, setR] = useState(false), [c, setC] = useState(false)
  useEffect(() => { if (!c) return; const t = setTimeout(() => setC(false), 4000); return () => clearTimeout(t) }, [c])
  const clique = async () => { if (confirma && !c) return setC(true); setC(false); setR(true); try { await faz(); feito && toast(feito) } catch (e) { e.meu || console.error(e); toast(erroPT(e), 1) } finally { setR(false) } }
  return <Botao {...p} disabled={r || p.disabled} onClick={clique}>{c ? confirma : children}</Botao>
}
export const Card = ({ className, ...p }) => <section {...p} className={cx('rounded-2xl placa p-4', className)} />
// Seção que abre no toque: deixa a tela curta
export const Dobra = ({ t, s, dir, aberta, solta, children }) => <details open={aberta} className={cx('group', !solta && 'rounded-2xl placa')}><summary className={cx('flex min-h-14 cursor-pointer list-none items-center gap-3 [&::-webkit-details-marker]:hidden', !solta && 'px-4')}><span className="min-w-0 flex-1"><b className="block font-semibold">{t}</b>{s && <span className="block text-sm text-sub">{s}</span>}</span>{dir}<ChevronDown size={20} className="text-sub transition-transform group-open:rotate-180" /></summary><div className={solta ? 'pt-1 pb-3' : 'px-4 pt-1 pb-4'}>{children}</div></details>
export const Tag = ({ cor, children }) => <span className={cx('shrink-0 rounded-md px-2.5 py-0.5 text-sm font-semibold', cor === 'lar' ? 'bg-lar text-black' : cor === 'branco' ? 'bg-white text-black' : 'bg-card2')}>{children}</span>
export const Vazio = ({ children, acao }) => <div className="py-6 text-sub"><p className="max-w-prose">{children}</p>{acao && <div className="mt-3">{acao}</div>}</div>
export const Num = ({ v, t, I, sobe, onClick }) => { const T = onClick ? 'button' : 'div'; return <T onClick={onClick} className={cx('relative rounded-2xl placa p-4 text-left', onClick && 'transition active:scale-[.98]')}>{I && String(v).length < 7 && <span className="absolute top-3 right-3 grid size-8 place-items-center rounded-lg bg-lar/12 text-lar"><I size={17} /></span>}<span className="block font-tit text-[clamp(25px,8.4vw,36px)] font-extrabold leading-none">{v}</span><span className="mt-1 block text-sm leading-snug text-sub">{t}</span>{sobe && <span className="mt-0.5 block text-sm font-semibold text-lar">{sobe}</span>}</T> }
export const Busca = ({ r, v, set }) => <label className="relative block"><Search size={18} className="absolute top-3.5 left-3.5 text-sub" /><input aria-label={r} placeholder={r} value={v} onChange={e => set(e.target.value)} className="pl-10.5!" /></label>
// Linha de toque com ícone: os caminhos secundários
export const Passo = ({ I, t, s, onClick, href }) => { const T = href ? 'a' : 'button'; return <T href={href} onClick={onClick} className="flex min-h-16 w-full items-center gap-3 rounded-2xl placa px-4 py-3 text-left transition active:scale-[.985]"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-lar/12 text-lar"><I size={20} /></span><span className="min-w-0 flex-1"><b className="block font-semibold leading-snug">{t}</b>{s && <span className="block text-sm leading-snug text-sub">{s}</span>}</span><ChevronRight size={20} className="text-sub" /></T> }
export const Nums = ({ children }) => <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{children}</div>
export function Espera({ q, children }) {
  if (q.d == null) return q.erro ? <Vazio acao={<Botao onClick={q.recarregar}>Tentar de novo</Botao>}>{q.erro}</Vazio> : <div role="status" className="space-y-3"><span className="sr-only">Carregando</span>{[28, 20, 20].map((h, i) => <div key={i} className="animate-pulse rounded-2xl placa" style={{ height: h * 4 }} />)}</div>
  return children(q.d)
}
export function Campo({ r, dica, children, className, area, ...p }) {
  const id = useId(), T = area ? 'textarea' : children ? 'select' : 'input'
  return <label htmlFor={id} className={cx('block text-sm text-sub', className)}>{r}<T id={id} rows={area ? 3 : undefined} autoComplete="off" {...p} className="mt-1">{children}</T>{dica && <span className="mt-1 block">{dica}</span>}</label>
}
export const Check = ({ r, dica, ...p }) => <label className="flex min-h-11 items-center gap-3"><input type="checkbox" {...p} /><span>{r}{dica && <span className="block text-sm text-sub">{dica}</span>}</span></label>
// Formulário: recebe os valores iniciais e devolve pelo salvar(v)
export function Form({ ini, salvar, botao = 'Salvar', feito, extra, children, className }) {
  const { toast } = useApp(), [v, set] = useState(ini), [e, setE] = useState(''), [r, setR] = useState(false)
  const c = (k, m) => ({ value: v[k] ?? '', onChange: x => set(o => ({ ...o, [k]: x.target.value })), name: k, ...m }), ck = k => ({ checked: !!v[k], name: k, onChange: x => set(o => ({ ...o, [k]: x.target.checked })) })
  return <form noValidate className={className} onSubmit={async x => { x.preventDefault(); if (r) return; setE(''); setR(true); try { await salvar(v, set); feito && toast(feito) } catch (y) { y.meu || console.error(y); setE(erroPT(y)) } finally { setR(false) } }}>
    <div className="grid grid-cols-2 gap-3">{children(c, ck, v, set)}</div>
    {e && <p role="alert" className="mt-3 font-semibold text-[#ffa566]">{e}</p>}
    <div className="mt-4 flex flex-wrap items-center justify-end gap-2">{extra}<Botao tipo="lar" type="submit" disabled={r}>{r ? 'Aguarde' : botao}</Botao></div></form>
}
// Folha que sobe de baixo no celular: fecha no X, no botão voltar do Android ou arrastando para baixo
export function Modal({ titulo, sub, fechar, children, largo, cheio, rodape }) {
  const ref = useRef(), y0 = useRef(null), topo = useRef()
  useEffect(() => { const d = ref.current; if (!d.open) { d.showModal(); d.focus({ preventScroll: true }) } document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = '' } }, [])
  useEffect(() => { ref.current.scrollTop = 0 }, [titulo])
  const mexe = y => { ref.current.style.transform = y > 0 ? `translateY(${y}px)` : '' }
  const gesto = { onTouchStart: e => { y0.current = e.touches[0].clientY; ref.current.style.transition = 'none' }, onTouchMove: e => mexe(e.touches[0].clientY - y0.current), onTouchEnd: e => { const y = e.changedTouches[0].clientY - y0.current; ref.current.style.transition = 'transform .2s'; if (y > 110) fechar(); else mexe(0) } }
  return <dialog ref={ref} tabIndex={-1} onCancel={e => { e.preventDefault(); fechar() }} onClose={fechar} aria-label={titulo} className={cx('sobe outline-none! m-auto mb-0 w-full max-w-full overflow-y-auto overscroll-contain bg-card text-white backdrop:bg-black/80 sm:mb-auto sm:max-h-[94dvh] sm:rounded-2xl', cheio ? 'h-dvh max-h-dvh sm:h-auto lg:max-w-5xl!' : 'max-h-[92dvh] rounded-t-3xl', largo ? 'sm:max-w-3xl' : 'sm:max-w-xl')}>
    <div ref={topo} {...gesto} className={cx('sticky top-0 z-10 touch-none bg-card px-4 pb-3 sm:pt-4', cheio ? 'pt-[max(12px,env(safe-area-inset-top))]' : 'pt-2')}>{!cheio && <span className="mx-auto mb-2 block h-1.5 w-11 rounded-full bg-linha sm:hidden" />}<div className="flex items-center justify-between gap-3"><div>{sub && <p className="text-sm leading-tight text-sub">{sub}</p>}<h2>{titulo}</h2></div><button onClick={fechar} aria-label="Fechar" className="grid size-11 shrink-0 place-items-center rounded-full bg-card2"><X size={20} /></button></div></div>
    <div className={cx('px-4', rodape ? 'pb-4' : 'pb-[max(24px,env(safe-area-inset-bottom))]')}>{children}</div>{rodape && <div className="sticky bottom-0 z-10 border-t border-card2 bg-card px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))]">{rodape}</div>}</dialog>
}
export const Abas = ({ itens, v, set }) => <div className="sem-barra -mx-4 flex gap-2 overflow-x-auto px-4 py-1" role="tablist">{itens.map(([k, t]) => <button key={k} role="tab" aria-selected={k === v} onClick={() => set(k)} className={cx('min-h-11 shrink-0 rounded-full px-4 font-semibold', k === v ? 'bg-white text-black' : 'bt-cinza')}>{t}</button>)}</div>
export const Lista = ({ children }) => <ul className="divide-y divide-card2">{children}</ul>
export const Item = ({ t, s, dir, onClick, esq, acao }) => { const T = onClick ? 'button' : 'div'; return <li className={acao ? 'flex items-center gap-2' : undefined}><T onClick={onClick} className={cx('flex min-h-14 w-full items-center gap-3 py-3 text-left', onClick && 'active:opacity-60')}>{esq}<span className="min-w-0 flex-1"><b className="block font-semibold wrap-anywhere">{t}</b>{s && <span className="block text-sm text-sub wrap-anywhere">{s}</span>}</span>{dir}</T>{acao}</li> }
export function Foto({ path, nome, t = 44 }) {
  const u = useUrl('fotos', path), n = (nome || '?').trim().split(/\s+/)
  return u ? <img src={u} alt="" width={t} height={t} className="shrink-0 rounded-full object-cover" style={{ width: t, height: t }} /> :
    <span aria-hidden className="grid shrink-0 place-items-center rounded-full bg-card2 font-tit font-extrabold" style={{ width: t, height: t, fontSize: t * .42 }}>{(n[0][0] + (n.length > 1 ? n[n.length - 1][0] : '')).toUpperCase()}</span>
}
// Gráficos
export function Barras({ d, alt, h = 150 }) {
  const mx = Math.max(...d.map(x => x.n), 1), muitos = d.length > 14
  return <figure role="img" aria-label={alt + ': ' + d.map(x => (x.nome || x.t) + ' ' + x.n).join(', ')} className="mt-3"><div className={cx('flex items-end', muitos ? 'gap-0.5' : 'gap-2')} style={{ height: h }}>{d.map((x, i) => <div key={i} title={(x.nome || x.t) + ': ' + x.n} className="flex h-full min-w-0 flex-1 flex-col justify-end text-center text-sm font-semibold">{!muitos && x.n > 0 && x.n}<div className={cx('w-full', muitos ? 'rounded-t-sm' : 'rounded-t-md', x.on === false ? 'bg-[#57575b]' : 'bg-linear-to-t from-[#d94e00] to-[#ff7d1f]')} style={{ height: x.n ? `${Math.max(3, x.n / mx * 82)}%` : 2, opacity: x.n ? 1 : .35 }} /></div>)}</div>
    {muitos ? <div className="mt-1 flex justify-between text-sm text-sub"><span>{d[0].t}</span><span>{d[d.length - 1].t}</span></div> : <div className={cx('mt-1 flex text-sub', d.length > 7 ? 'gap-0.5 text-[12px] tracking-tight' : 'gap-2 text-sm')}>{d.map((x, i) => <span key={i} className="min-w-0 flex-1 text-center whitespace-nowrap">{x.t}</span>)}</div>}</figure>
}
export function Curva({ d, un, alt }) {
  if (d.length < 2) return <Vazio>{d.length ? `Primeiro registro: ${d[0].n.toLocaleString('pt-BR')} ${un}. O gráfico aparece a partir do segundo.` : 'Ainda não há registros.'}</Vazio>
  const v = d.map(x => x.n), a = Math.min(...v), b = Math.max(...v), f = b - a || 1, X = i => 16 + i / (d.length - 1) * 288, Y = n => 26 + (b - n) / f * 74, u = d.length - 1, fm = n => n.toLocaleString('pt-BR') + ' ' + un
  return <svg viewBox="0 0 320 130" className="mt-2 w-full" role="img" aria-label={alt + ': de ' + fm(v[0]) + ' para ' + fm(v[u])}>
    <polyline fill="none" stroke="#ff6a00" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" points={d.map((x, i) => X(i) + ',' + Y(x.n)).join(' ')} />
    {d.map((x, i) => <circle key={i} cx={X(i)} cy={Y(x.n)} r={i === u ? 5 : 3} fill={i === u ? '#fff' : '#ff6a00'}><title>{x.t}: {fm(x.n)}</title></circle>)}
    <g fill="#fff" fontSize="13" fontWeight="600"><text x="8" y={Y(v[0]) - 11}>{fm(v[0])}</text><text x="312" y={Y(v[u]) - 11} textAnchor="end">{fm(v[u])}</text></g><g fill="#b9b9b9" fontSize="12"><text x="8" y="126">{d[0].t}</text><text x="312" y="126" textAnchor="end">{d[u].t}</text></g></svg>
}
export const Progresso = ({ v, t }) => <div className="h-2.5 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuenow={Math.round(v * 100)} aria-valuemin={0} aria-valuemax={100} aria-label={t}><div className="h-full rounded-full bg-linear-to-r from-[#ff8b3a] to-[#ff5c00] transition-[width] duration-300" style={{ width: Math.min(100, v * 100) + '%' }} /></div>
// Vídeo do exercício (corpo 3D). O .webp guarda a posição inicial e a final lado a lado.
const arq = (s, e, sx) => `${pasta(sx)}/${s}.${e}`, slugOk = s => /^[a-z_]+$/.test(s || '')
const meio = (slug, t, sx) => ({ backgroundImage: `url(${arq(slug, 'webp', sx)})`, backgroundSize: '200% 100%', backgroundPosition: t < .5 ? '0 0' : '100% 0', backgroundColor: '#0b0b0b' })
// Na versão de teste o vídeo é baixado inteiro antes: alguns iPhones não tocam direto dessa hospedagem
function useVideo(nome, liga) {
  const sx = useContext(Sexo), [src, setSrc] = useState(!DEMO && liga ? arq(nome, 'mp4', sx) : null)
  useEffect(() => { if (!liga) return; const f = arq(nome, 'mp4', sx); if (!DEMO) return setSrc(f); let u, vivo = true; fetch(f).then(r => r.blob()).then(b => { if (vivo) setSrc(u = URL.createObjectURL(new Blob([b], { type: 'video/mp4' }))) }).catch(() => vivo && setSrc(f)); return () => { vivo = false; if (u) URL.revokeObjectURL(u) } }, [nome, liga])
  return src
}
export const Movimento = p => { const sx = useContext(Sexo); return slugOk(p.slug) ? <Mov key={sx + p.slug} {...p} /> : null }
// Os dois lados ficam carregados, um por cima do outro. Na troca, o que está na tela só sai quando o outro já está no mesmo ponto do movimento.
function Mov({ slug, nome, solto, simples, baixo }) {
  const sx = useContext(Sexo), A = useRef(), B = useRef(), at = useRef(null), vez = useRef(0), atraso = useRef(.12), [on, setOn] = useState(false), [len, setLen] = useState(false), [viu, setViu] = useState(false), [lado, setLado] = useState(0), [quer, setQuer] = useState(0), [semB, setSemB] = useState(false)
  const sA = useVideo(slug, true), sB = useVideo(slug + '-2', viu && !simples)
  useEffect(() => { const v = A.current; at.current ||= v; v.muted = true; if (sA && !matchMedia('(prefers-reduced-motion:reduce)').matches) v.play().catch(() => {}) }, [sA])
  useEffect(() => { for (const v of [A.current, B.current]) if (v) { v.muted = true; v.defaultPlaybackRate = v.playbackRate = len ? .5 : 1 } }, [len, viu, sA, sB])
  useLayoutEffect(() => { (lado ? A : B).current?.pause() }, [lado]) // só para o que já saiu da tela
  const alterna = () => { const v = at.current; v.paused ? v.play().catch(() => {}) : v.pause() }
  const troca = () => {
    const n = quer ? 0 : 1, de = at.current, pa = n ? B.current : A.current, k = ++vez.current; setQuer(n); if (!pa) return
    if (pa === de) { (n ? A : B).current?.pause(); return } // desistiu antes de a troca terminar
    // O outro lado leva um instante para ficar pronto: começa um pouco à frente e espera a hora certa, para o movimento não pular
    const dif = () => { const D = de.duration || 1; return ((de.currentTime - pa.currentTime + 1.5 * D) % D) - D / 2 }
    const mostra = () => { if (vez.current !== k) return; const x = de.paused ? 0 : dif(); if (x < -.05 && !pa.dataset.espera) { pa.dataset.espera = 1; pa.pause(); return setTimeout(() => pa.play().then(mostra, mostra), -x * 1000 / de.playbackRate) } if (!de.paused) atraso.current = Math.min(.8, Math.max(.05, atraso.current + x)); at.current = pa; setLado(n) }
    const vai = () => {
      if (vez.current !== k) return; const parado = de.paused; delete pa.dataset.espera; pa.currentTime = parado ? de.currentTime : (de.currentTime + atraso.current * de.playbackRate) % (de.duration || 1)
      const pronto = () => { if (vez.current !== k) return; if (parado) return mostra(); pa.play().then(() => pa.requestVideoFrameCallback ? pa.requestVideoFrameCallback(mostra) : setTimeout(mostra, 60), mostra) }
      if (pa.seeking) pa.addEventListener('seeked', pronto, { once: true }); else pronto()
    }
    if (pa.readyState >= 1) vai(); else pa.addEventListener('loadedmetadata', vai, { once: true })
  }
  const video = (r, src, k, o) => <video ref={r} src={src || undefined} loop muted playsInline preload="auto" onPlaying={e => { e.target.playbackRate = len ? .5 : 1; if (e.target === at.current) { setOn(true); setViu(true) } }} onPause={e => e.target === at.current && setOn(false)} {...o} className={cx('absolute inset-0 size-full object-contain', (!viu || lado !== k) && 'pointer-events-none opacity-0')} />
  return <div><div className="bg-[#0b0b0b]"><div className={cx('lados relative mx-auto aspect-square overflow-hidden bg-cover', simples ? 'w-[min(100%,34dvh)] md:w-full' : baixo ? 'w-[min(100%,40dvh)] lg:w-full' : 'w-[min(100%,45dvh)]')} style={viu ? undefined : meio(slug, 0, sx)}>
    {video(A, sA, 0, { 'aria-label': 'Vídeo do exercício ' + nome + '. Toque para pausar', onClick: alterna })}
    {!simples && viu && video(B, sB, 1, { 'aria-label': 'Vídeo do exercício ' + nome + ', outro lado. Toque para pausar', onClick: alterna, onError: () => { vez.current++; setQuer(0); setSemB(true) } })}
    {viu && !on && <span aria-hidden className="pointer-events-none absolute inset-0 grid place-items-center"><span className="grid size-16 place-items-center rounded-full bg-black/60"><Play size={28} fill="currentColor" /></span></span>}</div></div>
    {!simples && <div className={cx('flex min-h-14 items-center gap-2', solto ? 'px-4 lg:px-0' : 'pt-2')}><Frase v={at} slug={slug} />{!semB && <button aria-pressed={!!quer} aria-label="Outro ângulo" disabled={!viu} onClick={troca} className={cx('grid size-11 place-items-center rounded-full', quer ? 'bg-white text-black' : 'bt-cinza')}><Rotate3d size={20} /></button>}<button aria-pressed={len} onClick={() => setLen(!len)} className={cx('min-h-11 rounded-full px-3.5 text-sm font-semibold', len ? 'bg-white text-black' : 'bt-cinza')}>Devagar</button></div>}</div>
}
// O que fazer agora, junto com o vídeo
function Frase({ v, slug }) {
  const [f, setF] = useState(() => fase(slug, 0))
  useEffect(() => { let id, u = ''; const g = () => { id = requestAnimationFrame(g); const x = fase(slug, v.current?.currentTime || 0); if (x && x.t !== u) { u = x.t; setF(x) } }; if (fase(slug, 0)) g(); return () => cancelAnimationFrame(id) }, [slug])
  return <p aria-hidden className="flex-1 leading-tight">{f && <><b className="block font-tit text-[22px] leading-none font-extrabold">{f.t}</b>{f.ar && <span className="text-sm text-sub">{f.ar}</span>}</>}</p>
}
// Miniatura das listas: a pose mais clara, bem de perto
export const Retrato = ({ slug, className }) => { const sx = useContext(Sexo); return slugOk(slug) ? <img src={arq(slug + '-m', 'webp', sx)} alt="" loading="lazy" decoding="async" width="360" height="360" className={cx('aspect-square bg-card2 object-cover', className)} /> : null }
export const Parado = ({ slug, t = 0, className }) => { const sx = useContext(Sexo); return slugOk(slug) ? <div aria-hidden className={cx('aspect-square', className)} style={meio(slug, t, sx)} /> : null }
export const Centro = ({ children }) => <main className="mx-auto max-w-md p-5 pt-[max(48px,calc(env(safe-area-inset-top)+20px))]"><Logo t={48} /><div className="mt-8">{children}</div></main>
export function Logo({ a, t = 36 }) {
  return <span className="flex min-w-0 items-center gap-2.5"><img src={a?.logo || './icone-192.png'} alt="" className="shrink-0 rounded-lg object-contain" style={{ width: t, height: t }} /><b className="truncate font-tit text-2xl leading-none font-extrabold">{a?.nome || 'Revolution Fit'}</b></span>
}
export const PAG = NATIVO ? SITE : './' // páginas de termos e privacidade
const PRIV = [['O que fica guardado', 'Nome, e-mail, telefone, endereço, data de nascimento, fichas, treinos feitos, cargas, avaliações, mensagens, mensalidades e, se você preencher, altura, peso, objetivo, alimentação, foto de perfil e respostas de saúde.'], ['Quem vê', 'Você vê tudo o que é seu. Seu personal vê seus treinos, avaliações, mensagens, respostas de saúde e do formulário de objetivo. Se você não tiver personal, o dono vê esse formulário e o questionário de saúde, para montar seu treino. O dono da academia vê cadastro, treinos, avaliações e pagamentos, mas não vê suas mensagens.'], ['Proteção', 'Tudo viaja com criptografia e fica em servidores em São Paulo. As respostas de saúde são guardadas embaralhadas. Não há propaganda, rastreador nem venda de dados.'], ['Neste aparelho', 'Uma cópia da sua ficha fica no celular para funcionar sem internet. Ela é apagada quando você sai da conta.'], ['Seus direitos', 'Você pode ver, corrigir e apagar seus dados. Para apagar, abra Perfil e toque em Excluir minha conta. Registros de pagamento podem ser mantidos por obrigação legal.']]
export function Privacidade({ className }) { const [ab, setAb] = useState(false); return <><Botao tipo="texto" className={className} onClick={() => setAb(true)}>Privacidade</Botao>{ab && <Modal titulo="Privacidade" fechar={() => setAb(false)}><div className="space-y-4">{PRIV.map(([t, x]) => <div key={t}><h3>{t}</h3><p className="mt-1">{x}</p></div>)}<div className="flex flex-wrap gap-2 pt-1"><Elo href={PAG + 'privacidade.html'}>Ler a política completa</Elo><Elo href={PAG + 'termos.html'}>Termos de uso</Elo></div></div></Modal>}</> }
// Escolha entre homem e mulher
export const EscolheSexo = ({ v, set, r = 'Personagem dos vídeos' }) => <div role="group" aria-label={r} className="grid grid-cols-2 gap-2">{[['f', 'Mulher'], ['m', 'Homem']].map(([k, t]) => <button type="button" key={k} aria-pressed={v === k} onClick={() => set(k)} className={cx('min-h-12 rounded-xl px-4 font-semibold', v === k ? 'bg-white text-black' : 'bg-card2')}>{t}</button>)}</div>
// Botão principal preso embaixo no celular
export const Rodape = ({ children }) => <div className="fixed inset-x-0 bottom-0 z-20 border-t border-white/8 bg-fundo/97 px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] md:sticky md:rounded-2xl md:border md:pb-3"><div className="mx-auto max-w-5xl">{children}</div></div>
