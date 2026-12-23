// Modelos de treino: os do aplicativo e os que o personal guarda do jeito dele
import { useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react'
import { DIA, falha, GRUPOS, guardar, hoje, ir, ler, maisDias, num, ok, pl, sb, sexoDoAluno, useDados } from './lib'
import { Abas, Acao, Botao, Campo, Card, Check, cx, Dobra, Espera, Item, Lista, Modal, Rodape, Sexo, useApp, Vazio } from './ui'
import { Biblioteca, Mini } from './comum'
import { sugere } from './calculo'
import { extras, TEC } from './serie'

const MODELOS = { 'Peito e tríceps': [['supino_reto', 3, '12'], ['supino_inclinado', 3, '10'], ['crucifixo', 3, '12'], ['triceps_polia', 3, '12']], 'Costas e bíceps': [['puxada_frente', 3, '12'], ['remada_curvada', 3, '10'], ['remada_baixa', 3, '12'], ['rosca_direta', 3, '12']], 'Pernas e glúteos': [['agachamento', 4, '10'], ['leg_press', 3, '12'], ['cadeira_extensora', 3, '12'], ['mesa_flexora', 3, '12'], ['panturrilha', 4, '15']], 'Ombros e abdômen': [['desenvolvimento', 3, '10'], ['elevacao_lateral', 3, '12'], ['encolhimento', 3, '12'], ['abdominal', 3, '15'], ['prancha', 3, '30 s']], 'Corpo todo': [['leg_press', 3, '12'], ['crucifixo', 3, '12'], ['puxada_frente', 3, '12'], ['elevacao_lateral', 3, '12'], ['abdominal', 3, '15']] }
// Semanas prontas: criam todas as fichas de uma vez, para o personal ajustar depois
const d = (...L) => L.map(x => { const [s, n, r, p] = x.split(' '); return [s, +n, r.replace('_', ' '), +(p || 60)] })
const SEMANAS = {
  'Iniciante, 3 dias de corpo todo': [['Treino A', 'Pernas, Peito, Costas', [0], d('leg_press 3 12', 'crucifixo 3 12', 'puxada_frente 3 12', 'elevacao_lateral 3 12', 'triceps_polia 2 12', 'abdominal 3 15 45')], ['Treino B', 'Pernas, Costas, Ombros', [2], d('cadeira_extensora 3 12', 'mesa_flexora 3 12', 'remada_baixa 3 12', 'desenvolvimento 3 12', 'rosca_direta 2 12', 'prancha 3 30_s 45')], ['Treino C', 'Glúteos, Peito, Costas', [4], d('agachamento_sumo 3 12', 'cadeira_abdutora 3 15', 'supino_halteres 3 12', 'remada_unilateral 3 12', 'panturrilha 3 15 45', 'infra 3 12 45')]],
  'ABC, 3 ou 6 dias': [['Treino A', 'Peito, Ombros, Tríceps', [0, 3], d('supino_reto 4 10 90', 'supino_inclinado 3 10 75', 'crossover 3 12', 'elevacao_lateral 3 12', 'triceps_polia 3 12', 'triceps_testa 3 10')], ['Treino B', 'Costas, Bíceps', [1, 4], d('puxada_frente 4 10 90', 'remada_curvada 3 10 75', 'remada_baixa 3 12', 'face_pull 3 15', 'rosca_direta 3 10', 'rosca_martelo 3 12')], ['Treino C', 'Pernas, Glúteos, Abdômen', [2, 5], d('agachamento 4 10 120', 'leg_press 3 12 90', 'mesa_flexora 3 12', 'elevacao_pelvica 3 12 75', 'panturrilha 4 15 45', 'prancha 3 40_s 45')]],
  'ABCDE, 5 dias': [['Treino A', 'Peito', [0], d('supino_reto 4 10 90', 'supino_inclinado 4 10 75', 'crucifixo 3 12', 'crossover 3 12', 'abdominal 3 15 45')], ['Treino B', 'Costas', [1], d('puxada_frente 4 10 90', 'remada_curvada 4 10 90', 'remada_unilateral 3 12', 'pulldown 3 12', 'lombar 3 12')], ['Treino C', 'Pernas', [2], d('agachamento 4 10 120', 'leg_press 4 12 90', 'cadeira_extensora 3 12', 'mesa_flexora 3 12', 'panturrilha 4 15 45')], ['Treino D', 'Ombros, Abdômen', [3], d('desenvolvimento 4 10 90', 'elevacao_lateral 4 12', 'crucifixo_inverso 3 12', 'encolhimento 3 12', 'prancha 3 40_s 45')], ['Treino E', 'Bíceps, Tríceps, Glúteos', [4], d('rosca_direta 3 10', 'rosca_scott 3 10', 'triceps_polia 3 12', 'triceps_frances 3 10', 'elevacao_pelvica 4 10 90', 'cadeira_abdutora 3 15')]],
}

const troca = L => L.map(([animacao, series, repeticoes, descanso = 60]) => ({ animacao, series, repeticoes, descanso }))
export const SOLTOS = Object.entries(MODELOS).map(([nome, L]) => ({ nome, grupos: '', dias: [], exercicios: troca(L) }))
export const PRONTOS = Object.entries(SEMANAS).map(([nome, L], i) => ({ id: 'p' + i, nome, treinos: L.map(([n, grupos, dias, ex]) => ({ nome: n, grupos, dias, exercicios: troca(ex) })) }))
export const buscaModelos = async () => { const [M, E] = await Promise.all([ok(sb.from('modelos').select('*').order('nome')), ok(sb.from('exercicios').select('*').eq('arquivado', false))]); return { M, E } }
export const acha = (k, { M }) => PRONTOS.find(m => m.id === k) || M.find(m => m.id === k)
export const acheTreino = (k, M) => { const [m, i] = k.split(':'); return m === 's' ? SOLTOS[i] : M.find(x => x.id === m).treinos[i] }
export const resumoTreino = t => `${t.nome}: ${[t.grupos || pl(t.exercicios.length, 'exercício'), t.dias.length && `(${[...t.dias].sort().map(d => DIA[d]).join(', ')})`].filter(Boolean).join(' ')}`

let kk = 0
export const linha = (ex, o = {}) => ({ ex, series: 3, repeticoes: '12', descanso: 60, carga: '', observacao: '', extra: {}, ...o, k: ++kk })
// Exercício que a academia arquivou depois fica de fora
export const linhasDe = (t, E) => t.exercicios.map(({ animacao, exercicio_id, ...o }) => { const ex = E.find(e => animacao ? e.animacao === animacao && !e.academia_id : e.id === exercicio_id); return ex && linha(ex, o) }).filter(Boolean)
const confereExtra = (e, n, fim) => { const r = {}; if (e?.aq) { const s = +e.aq.s, t = String(e.aq.r).trim(); if (!(Number.isInteger(s) && s >= 1 && s <= 5)) throw falha(`${n}: o aquecimento vai de 1 a 5 séries.`); if (!t) throw falha(`${n}: preencha as repetições do aquecimento.`); r.aq = { s, r: t, c: (e.aq.c || '').trim() } } if (TEC[e?.tec]) r.tec = e.tec; if (e?.junto && !fim) r.junto = true; return r }
export const confere = (X, onde = '') => X.map((x, i) => { const s = +x.series, d = +x.descanso, g = num(x.carga), n = onde + x.ex.nome; if (!(Number.isInteger(s) && s >= 1 && s <= 20)) throw falha(`${n}: séries vão de 1 a 20.`); if (!String(x.repeticoes).trim()) throw falha(`${n}: preencha as repetições.`); if (!(Number.isInteger(d) && d >= 0 && d <= 900)) throw falha(`${n}: o descanso vai de 0 a 900 segundos.`); if (Number.isNaN(g)) throw falha(`${n}: confira a carga.`); return { exercicio_id: x.ex.id, series: s, repeticoes: String(x.repeticoes).trim(), descanso: d, carga: g, observacao: x.observacao, extra: confereExtra(x.extra, n, i === X.length - 1) } })
export async function criaSemana(aluno_id, treinos, E, arquiva) {
  const ids = []; for (const t of treinos) ids.push(await ok(sb.rpc('salvar_ficha', { p: { id: null, aluno_id, nome: t.nome, grupos: t.grupos, dias: t.dias, inicio: hoje(), revisao: maisDias(hoje(), 45), observacoes: '', exercicios: t.X || confere(linhasDe(t, E)) } })))
  if (arquiva) await ok(sb.from('fichas').update({ ativa: false }).eq('aluno_id', aluno_id).eq('ativa', true).not('id', 'in', `(${ids.join(',')})`))
}

export function DiasGrupos({ v, set }) {
  const grupos = [...new Set((v.grupos || '').split(', ').filter(Boolean))], tg = g => set(o => ({ ...o, grupos: (grupos.includes(g) ? grupos.filter(x => x !== g) : [...grupos, g]).join(', ') }))
  return <><fieldset className="col-span-2"><legend className="mb-1 text-sm text-sub">Dias da semana</legend><div className="grid grid-cols-7 gap-1.5">{DIA.map((d, i) => <button key={d} aria-pressed={v.dias.includes(i)} onClick={() => set(o => ({ ...o, dias: o.dias.includes(i) ? o.dias.filter(x => x !== i) : [...o.dias, i] }))} className={cx('min-h-11 rounded-lg text-[15px] font-semibold', v.dias.includes(i) ? 'bg-lar text-black' : 'bg-card2')}>{d}</button>)}</div></fieldset>
    <fieldset className="col-span-2"><legend className="mb-1 text-sm text-sub">Grupos musculares</legend><div className="flex flex-wrap gap-1.5">{GRUPOS.map(g => <button key={g} aria-pressed={grupos.includes(g)} onClick={() => tg(g)} className={cx('min-h-11 rounded-full px-3.5 font-semibold', grupos.includes(g) ? 'bg-white text-black' : 'bg-card2')}>{g}</button>)}</div></fieldset></>
}
// Lista de exercícios do treino, com o botão de adicionar
export function Exercicios({ X, setX, esc, setEsc, modelo }) {
  const mx = (k, o) => setX(x => x.map(y => y.k === k ? { ...y, ...o } : y)), me = (x, o) => mx(x.k, { extra: { ...x.extra, ...o } }), mv = (i, d) => setX(x => { const n = [...x];[n[i], n[i + d]] = [n[i + d], n[i]]; return n })
  return <>{X.map((x, i) => <Card key={x.k}><div className="mb-3 flex items-center gap-3"><Mini ex={x.ex} /><h3 className="flex-1">{x.ex.nome}</h3></div><div className={cx('grid gap-2', modelo ? 'grid-cols-3' : 'grid-cols-4')}><Campo r="Séries" type="number" inputMode="numeric" value={x.series} onChange={e => mx(x.k, { series: e.target.value })} /><Campo r="Repet." maxLength={20} value={x.repeticoes} onChange={e => mx(x.k, { repeticoes: e.target.value })} /><Campo r="Desc. (s)" type="number" inputMode="numeric" value={x.descanso} onChange={e => mx(x.k, { descanso: e.target.value })} />{!modelo && <Campo r="Carga kg" inputMode="decimal" value={x.carga} onChange={e => mx(x.k, { carga: e.target.value })} />}<Campo r="Orientação para o aluno" className="col-span-full" maxLength={500} value={x.observacao} onChange={e => mx(x.k, { observacao: e.target.value })} /></div>
    <div className="mt-2 border-t border-card2"><Dobra solta t="Personalizar" s={[...extras(x.extra), x.extra?.junto && i < X.length - 1 && 'Combinado com ' + X[i + 1].ex.nome].filter(Boolean).join('. ') || 'Aquecimento, drop-set e combinados'}>
      <Check r="Aquecimento antes" checked={!!x.extra?.aq} onChange={e => me(x, { aq: e.target.checked ? { s: 2, r: '15', c: 'sem peso' } : undefined })} />{x.extra?.aq && <div className="mt-1 mb-3 grid grid-cols-[1fr_1fr_2fr] gap-2"><Campo r="Séries" type="number" inputMode="numeric" value={x.extra.aq.s} onChange={e => me(x, { aq: { ...x.extra.aq, s: e.target.value } })} aria-label="Séries do aquecimento" /><Campo r="Repet." maxLength={20} value={x.extra.aq.r} onChange={e => me(x, { aq: { ...x.extra.aq, r: e.target.value } })} aria-label="Repetições do aquecimento" /><Campo r="Peso" maxLength={40} placeholder="sem peso" value={x.extra.aq.c} onChange={e => me(x, { aq: { ...x.extra.aq, c: e.target.value } })} aria-label="Peso do aquecimento" /></div>}
      <Campo r="Tipo de série" value={x.extra?.tec || ''} onChange={e => me(x, { tec: e.target.value || undefined })}><option value="">Normal</option>{Object.entries(TEC).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</Campo>
      <div className="mt-2">{i < X.length - 1 ? <Check r={'Combinar com ' + X[i + 1].ex.nome} dica="Uma série de cada, sem descanso entre eles" checked={!!x.extra?.junto} onChange={e => me(x, { junto: e.target.checked || undefined })} /> : <p className="text-sm text-sub">Para combinar, adicione outro exercício depois deste.</p>}</div></Dobra></div><div className="mt-3 flex gap-2"><Botao aria-label={'Subir ' + x.ex.nome} disabled={!i} onClick={() => mv(i, -1)}><ArrowUp size={18} /></Botao><Botao aria-label={'Descer ' + x.ex.nome} disabled={i === X.length - 1} onClick={() => mv(i, 1)}><ArrowDown size={18} /></Botao><Botao aria-label={'Remover ' + x.ex.nome} className="ml-auto" onClick={() => setX(y => y.filter(z => z.k !== x.k))}><Trash2 size={18} /></Botao></div></Card>)}
    <Botao className="w-full" onClick={() => setEsc(true)}>Adicionar exercício</Botao>
    {esc && <Modal largo titulo="Escolher exercícios" fechar={() => setEsc(false)} rodape={<Botao tipo="lar" className="w-full" onClick={() => setEsc(false)}>{X.length ? `Pronto, ${pl(X.length, 'exercício')} na ficha` : 'Fechar'}</Botao>}><div className="space-y-3"><Biblioteca na={X.map(x => x.ex.id)} escolher={e => X.some(x => x.ex.id === e.id) ? setX(L => L.filter(x => x.ex.id !== e.id)) : setX(L => [...L, linha(e)])} /></div></Modal>}</>
}

// ---------- Lista de modelos ----------
export function Modelos({ r }) {
  const { eu } = useApp(), q = useDados(buscaModelos)
  if (r[0]) return <EditorSemana r={[null, null, r[0]]} />
  return <><div className="flex flex-wrap items-center justify-between gap-3"><h1>Treinos prontos</h1><Botao tipo="lar" onClick={() => ir('modelos/novo')}>Criar modelo</Botao></div><p className="text-sub">Monte uma vez e use com qualquer aluno. Mudar um modelo não mexe nas fichas que já foram criadas.</p>
    <Espera q={q}>{({ M }) => <><Card><h2>Meus modelos</h2>{M.length ? <Lista>{M.map(m => <Item key={m.id} t={m.nome} s={[pl(m.treinos.length, 'treino'), m.autor_id !== eu.id && 'da academia'].filter(Boolean).join(', ')} onClick={() => ir('modelos/' + m.id)} dir={<ChevronRight className="text-sub" />} acao={(m.autor_id === eu.id || eu.papel === 'dono') && <Acao tipo="texto" confirma="Confirmar" feito="Modelo excluído" faz={async () => { await ok(sb.from('modelos').delete().eq('id', m.id)); await q.recarregar() }}>Excluir</Acao>} />)}</Lista> : <Vazio>Você ainda não guardou nenhum. Crie do zero ou mude um dos modelos abaixo.</Vazio>}</Card>
      <Card><h2>Modelos do aplicativo</h2><p className="text-sm text-sub">Toque para mudar do seu jeito. O original continua aqui.</p><Lista>{PRONTOS.map(m => <Item key={m.id} t={m.nome} s={pl(m.treinos.length, 'treino')} onClick={() => ir('modelos/' + m.id)} dir={<ChevronRight className="text-sub" />} />)}</Lista></Card></>}</Espera></>
}

// ---------- Semana personalizada: para um aluno (aluno/id/semana/x) ou só como modelo (modelos/x) ----------
export function EditorSemana({ r }) {
  const [id, , k] = r, q = useDados(async () => { const [d, F] = await Promise.all([buscaModelos(), id ? ok(sb.from('fichas').select('id').eq('aluno_id', id).eq('ativa', true)) : []]), f = k === 'sug' && id ? await ok(sb.from('formularios').select('*').eq('aluno_id', id).maybeSingle()) : null; return { ...d, tem: F.length, sx: id && await sexoDoAluno(id), sug: f && { id: 'sug', academia_id: null, nome: 'Sugestão', treinos: sugere(f) } } }, [id, k])
  return <Espera q={q}>{d => k === 'sug' && !d.sug ? <Vazio>O aluno ainda não respondeu o formulário.</Vazio> : k !== 'novo' && k !== 'sug' && !acha(k, d) ? <Vazio>Modelo não encontrado.</Vazio> : <ComSexo v={d.sx}><Semana2 {...d} id={id} k={k} /></ComSexo>}</Espera>
}
export const ComSexo = ({ v, children }) => v ? <Sexo.Provider value={v}>{children}</Sexo.Provider> : children
const LETRA = 'ABCDEFG'
function Semana2({ E, M, tem, id, k, sug }) {
  const { eu, toast } = useApp(), m = k === 'novo' ? null : k === 'sug' ? sug : acha(k, { M }), meu = !!m && !!m.academia_id && (m.autor_id === eu.id || eu.papel === 'dono')
  const [nome, setNome] = useState(!m ? '' : m.academia_id ? m.nome : m.nome + ' (meu)'), [T, setT] = useState(() => m ? m.treinos.map(t => ({ nome: t.nome, grupos: t.grupos, dias: t.dias, X: linhasDe(t, E) })) : [{ nome: 'Treino A', grupos: '', dias: [], X: [] }]), [i, setI] = useState(0), [esc, setEsc] = useState(false), [guardaM, setGuardaM] = useState(false), [arq, setArq] = useState(true)
  const KR = `rf-rascunho-semana-${id || 'm'}-${k}`, [rasc, setRasc] = useState(() => ler(KR)), mexeu = useRef(false)
  useEffect(() => { if (!mexeu.current) { mexeu.current = true; return } if (!rasc) guardar(KR, { nome, T }) }, [nome, T])
  const t = T[i], mt = f => setT(L => L.map((x, j) => j === i ? { ...x, ...(typeof f === 'function' ? f(x) : f) } : x))
  const mais = () => { if (T.length >= 7) return toast('Cabem até 7 treinos na semana.', 1); const l = [...LETRA].find(c => !T.some(x => x.nome.trim() === 'Treino ' + c)); setT([...T, { nome: 'Treino ' + l, grupos: '', dias: [], X: [] }]); setI(T.length) }
  const salvar = async () => {
    const L = T.map((x, j) => { const n = x.nome.trim(); if (!n) { setI(j); throw falha('Dê um nome para cada treino.') } if (!x.X.length) { setI(j); throw falha(n + ': adicione pelo menos um exercício.') } try { return { nome: n, grupos: x.grupos, dias: x.dias, X: confere(x.X, T.length > 1 ? n + ', ' : '') } } catch (e) { setI(j); throw e } })
    const N = nome.trim(); if ((!id || guardaM) && !N) throw falha('Dê um nome para o modelo.')
    const d = { nome: N, treinos: L.map(({ X, ...x }) => ({ ...x, exercicios: X.map(({ carga, ...e }) => e) })) }, sobre = !id && meu
    if (id) await criaSemana(id, L, E, arq && tem > 0)
    if (!id || guardaM) await ok(sobre ? sb.from('modelos').update(d).eq('id', m.id) : sb.from('modelos').insert({ ...d, academia_id: eu.academia_id, autor_id: eu.id }))
    guardar(KR, null); toast(id ? 'Semana criada. O aluno foi avisado.' : 'Modelo salvo'); ir(id ? 'aluno/' + id : 'modelos')
  }
  return <><a href={id ? '#/aluno/' + id : '#/modelos'} className="hidden min-h-11 items-center gap-1 text-sub md:inline-flex"><ChevronLeft size={18} />Voltar sem salvar</a><h1>{k === 'sug' ? 'Sugestão de treino' : id ? 'Montar semana' : m ? 'Mudar modelo' : 'Criar modelo'}</h1>
    {k === 'sug' && <p className="text-sub">Montada pelas respostas do aluno: objetivo, experiência, dias e foco. Mude o que quiser, coloque as cargas depois e toque em criar. O aluno só recebe quando você criar.</p>}
    {rasc && <Card><h2>Você tem um rascunho</h2><p className="mt-1 text-sub">{pl(rasc.T.length, 'treino')}, {pl(rasc.T.reduce((a, x) => a + x.X.length, 0), 'exercício')}</p><div className="mt-3 flex gap-2"><Botao tipo="lar" onClick={() => { setNome(rasc.nome); setT(rasc.T.map(x => ({ ...x, X: x.X.map(y => linha(y.ex, y)) }))); setI(0); setRasc(null) }}>Continuar rascunho</Botao><Botao onClick={() => { guardar(KR, null); setRasc(null) }}>Descartar</Botao></div></Card>}
    {!id && <Card><Campo r="Nome do modelo" placeholder="Meu ABC" maxLength={80} value={nome} onChange={e => setNome(e.target.value)} /></Card>}
    <div className="flex items-center gap-2"><div className="min-w-0 flex-1"><Abas itens={T.map((x, j) => [j, x.nome.trim() || 'Sem nome'])} v={i} set={setI} /></div><button onClick={mais} aria-label="Adicionar treino" className="grid size-11 shrink-0 place-items-center rounded-full bg-lar text-black"><Plus size={22} /></button></div>
    <Card className="grid grid-cols-2 gap-3"><Campo r="Nome do treino" className="col-span-2" maxLength={80} value={t.nome} onChange={e => mt({ nome: e.target.value })} /><DiasGrupos v={t} set={mt} />{T.length > 1 && <Acao tipo="texto" className="col-span-2 justify-self-start" confirma="Tocar de novo para tirar" faz={async () => { setT(T.filter((_, j) => j !== i)); setI(Math.max(0, i - 1)) }}>Tirar este treino da semana</Acao>}</Card>
    <Exercicios key={i} modelo X={t.X} setX={f => mt(x => ({ X: f(x.X) }))} esc={esc} setEsc={setEsc} />
    {id && <Card>{tem > 0 && <Check r={tem === 1 ? 'Arquivar a ficha atual do aluno' : `Arquivar as ${tem} fichas atuais do aluno`} checked={arq} onChange={e => setArq(e.target.checked)} />}<Check r="Guardar esta semana nos meus modelos" checked={guardaM} onChange={e => setGuardaM(e.target.checked)} />{guardaM && <Campo r="Nome do modelo" className="mt-2" placeholder="Meu ABC" maxLength={80} value={nome} onChange={e => setNome(e.target.value)} />}</Card>}
    <div className="h-8" /><Rodape><Acao tipo="lar" className="min-h-14! w-full text-lg" faz={salvar}>{id ? (T.length === 1 ? 'Criar ficha' : `Criar ${T.length} fichas`) : 'Salvar modelo'}</Acao></Rodape></>
}
