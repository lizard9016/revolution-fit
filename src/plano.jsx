// Meu plano: formulário de corpo e objetivo, IMC, calorias, exemplo de cardápio e a sugestão de treino
import { useState } from 'react'
import { Apple, ChevronLeft, ChevronRight, Dumbbell, Flame, RefreshCw } from 'lucide-react'
import { dBR, dec, DIA, falha, guardar, hoje, ir, ler, num, ok, pl, sb, sexoDe, useDados } from './lib'
import { cardapio, COMIDA, conta, FOCO, idade, NAO, NIVEL, OBJ, ROTINA, sugere } from './calculo'
import { Autorizo } from './comum'
import { Acao, Botao, Campo, Card, cx, Dobra, EscolheSexo, Espera, Item, Lista, Rodape, Tag, useApp } from './ui'

const mil = n => Math.round(n).toLocaleString('pt-BR')
const busca = id => ok(sb.from('formularios').select('*').eq('aluno_id', id).maybeSingle())
export function Plano({ r }) {
  const { eu } = useApp(), q = useDados(async () => {
    const [f, F, E, A] = await Promise.all([busca(eu.id), ok(sb.from('fichas').select('id').eq('aluno_id', eu.id).eq('ativa', true)), ok(sb.from('evolucao').select('peso,data').eq('aluno_id', eu.id).not('peso', 'is', null).order('data', { ascending: false }).limit(1)), ok(sb.from('avaliacoes').select('altura,data').eq('aluno_id', eu.id).order('data', { ascending: false }).limit(5))])
    return { f, tem: F.length > 0, peso: E[0]?.peso, altura: A.find(a => a.altura)?.altura }
  }, [r[0]])
  return <Espera q={q}>{d => r[0] === 'editar' ? <Perguntas d={d} /> : d.f ? <Resultado d={d} /> : <><h1>Meu plano</h1><Card><p className="text-lg leading-snug">Responda 5 passos curtos e receba:</p><ul className="mt-4 space-y-3.5">{[[Flame, 'Calorias por dia', 'Quanto comer para o seu objetivo, com o seu IMC'], [Apple, 'Exemplo de cardápio', 'Do jeito que você come no dia a dia'], [Dumbbell, 'Sugestão de treino', 'O personal revisa antes de valer']].map(([I, t, d]) => <li key={t} className="flex items-center gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-lar/12 text-lar"><I size={20} /></span><span className="leading-snug"><b className="block font-semibold">{t}</b><span className="text-sm text-sub">{d}</span></span></li>)}</ul><Botao tipo="lar" className="mt-5 min-h-14! w-full text-lg" onClick={() => ir('plano/editar')}>Começar</Botao></Card></>}</Espera>
}

// ---------- Formulário em passos curtos ----------
const Escolhas = ({ itens, v, set, varios }) => <div className="grid gap-2">{itens.map(([k, t]) => { const on = varios ? v.includes(k) : v === k; return <button type="button" key={k} aria-pressed={on} onClick={() => set(varios ? (on ? v.filter(x => x !== k) : [...v, k]) : k)} className={cx('min-h-14 rounded-2xl px-4 py-2 text-left font-semibold', on ? 'bg-white text-black' : 'bg-card')}>{t}</button> })}</div>
const metro = s => { const n = num(s); return n > 3 ? n / 100 : n }
function Perguntas({ d }) {
  const { eu, toast, recarregar } = useApp(), [p, setP] = useState(0), [v, set] = useState(() => d.f ? { ...d.f, altura: dec(d.f.altura), peso: dec(d.f.peso) } : { sexo: sexoDe(eu.aluno.sexo, eu.nome), nascimento: eu.aluno.nascimento || '', altura: dec(d.altura), peso: dec(d.peso), objetivo: '', nivel: '', rotina: '', dias: 3, foco: 'nenhum', comida: 'tudo', nao: [], cuidado: null })
  const s = (k, x) => set(o => ({ ...o, [k]: x })), c = k => ({ value: v[k] ?? '', onChange: e => s(k, e.target.value) })
  const T = [
    ['Sobre você', <><EscolheSexo v={v.sexo} set={x => s('sexo', x)} r="Homem ou mulher" /><p className="text-sm text-sub">Muda a conta das calorias e quem aparece nos vídeos.</p><Card className="grid grid-cols-2 gap-3"><Campo r="Nascimento" type="date" className="col-span-2" max={hoje()} {...c('nascimento')} /><Campo r="Altura (m)" inputMode="decimal" placeholder="1,70" {...c('altura')} /><Campo r="Peso (kg)" inputMode="decimal" placeholder="70" {...c('peso')} /></Card></>, () => { const a = metro(v.altura), k = num(v.peso), i = idade(v.nascimento); if (!v.nascimento || !(i >= 10 && i <= 100)) throw falha('Confira a data de nascimento.'); if (!(a >= 1.2 && a <= 2.3)) throw falha('Confira a altura. Exemplo: 1,70.'); if (!(k >= 30 && k <= 300)) throw falha('Confira o peso. Exemplo: 70,5.') }],
    ['O que você quer?', <Escolhas itens={Object.entries(OBJ)} v={v.objetivo} set={x => s('objetivo', x)} />, () => { if (!v.objetivo) throw falha('Escolha uma opção.') }],
    ['Seu treino', <><h3>Experiência</h3><Escolhas itens={Object.entries(NIVEL)} v={v.nivel} set={x => s('nivel', x)} /><h3 className="pt-2">Quantos dias por semana?</h3><div className="grid grid-cols-5 gap-2">{[2, 3, 4, 5, 6].map(n => <button type="button" key={n} aria-label={n + ' dias'} aria-pressed={v.dias === n} onClick={() => s('dias', n)} className={cx('min-h-14 rounded-2xl font-tit text-2xl font-extrabold', v.dias === n ? 'bg-white text-black' : 'bg-card')}>{n}</button>)}</div><h3 className="pt-2">Quer dar mais atenção a</h3><Card><Campo r="Parte do corpo" {...c('foco')}>{Object.entries(FOCO).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</Campo></Card></>, () => { if (!v.nivel) throw falha('Escolha sua experiência.') }],
    ['Seu dia a dia', <><h3>Fora da academia</h3><Escolhas itens={Object.entries(ROTINA)} v={v.rotina} set={x => s('rotina', x)} /><h3 className="pt-2">Alimentação</h3><Escolhas itens={Object.entries(COMIDA)} v={v.comida} set={x => s('comida', x)} /><h3 className="pt-2">Tem algo que você não come?</h3><div className="flex flex-wrap gap-2">{Object.entries(NAO).map(([k, t]) => <button type="button" key={k} aria-pressed={v.nao.includes(k)} onClick={() => s('nao', v.nao.includes(k) ? v.nao.filter(x => x !== k) : [...v.nao, k])} className={cx('min-h-11 rounded-full px-4 font-semibold', v.nao.includes(k) ? 'bg-white text-black' : 'bg-card')}>{t}</button>)}</div></>, () => { if (!v.rotina) throw falha('Escolha como é o seu dia.') }],
    ['Para terminar', <><p>Algum destes vale para você?</p><Card><ul className="list-disc space-y-1 pl-5"><li>Diabetes, doença nos rins ou no fígado</li><li>Gravidez ou amamentação</li><li>Já tive ou tenho transtorno alimentar</li><li>Sigo uma dieta passada por médico ou nutricionista</li></ul></Card><Escolhas itens={[[false, 'Não'], [true, 'Sim, algum deles']]} v={v.cuidado} set={x => s('cuidado', x)} /><p className="text-sm text-sub">Não precisa dizer qual. Nesse caso o aplicativo não calcula calorias, porque a alimentação precisa ser vista por um profissional.</p><Card><Autorizo checked={!!v.consentiu_em} onChange={e => s('consentiu_em', e.target.checked ? new Date().toISOString() : null)} /></Card></>, () => { if (v.cuidado == null) throw falha('Escolha sim ou não.'); if (!v.consentiu_em) throw falha('Marque a autorização para ver o plano.') }],
  ]
  const vai = async () => {
    T[p][2](); if (p < T.length - 1) { setP(p + 1); return scrollTo(0, 0) }
    const { sexo, nascimento, objetivo, nivel, rotina, dias, foco, comida, nao, cuidado, consentiu_em } = v
    await ok(sb.from('formularios').upsert({ aluno_id: eu.id, sexo, nascimento, altura: Math.round(metro(v.altura) * 100) / 100, peso: Math.round(num(v.peso) * 10) / 10, objetivo, nivel, rotina, dias, foco, comida, nao, cuidado, consentiu_em, atualizado_em: new Date().toISOString() }, { onConflict: 'aluno_id' }))
    await ok(sb.from('alunos').update({ sexo, nascimento }).eq('id', eu.id)); await recarregar(); toast('Respostas salvas'); scrollTo(0, 0); ir('plano')
  }
  return <><div><p className="text-sub">Passo {p + 1} de {T.length}</p><div className="mt-2 grid grid-cols-5 gap-1.5" aria-hidden>{T.map((_, i) => <span key={i} className={cx('h-1.5 rounded-full', i <= p ? 'bg-lar' : 'bg-card2')} />)}</div></div>
    <h1>{T[p][0]}</h1><div key={p} className="entra space-y-3">{T[p][1]}</div><div className="h-10" />
    <Rodape><div className="flex gap-2">{p > 0 && <Botao aria-label="Passo anterior" className="px-3!" onClick={() => { setP(p - 1); scrollTo(0, 0) }}><ChevronLeft size={22} /></Botao>}<Acao tipo="lar" className="min-h-14! flex-1 text-lg" faz={vai}>{p < T.length - 1 ? 'Continuar' : 'Ver meu plano'}</Acao></div></Rodape></>
}

// ---------- Resultado ----------
const PORQUE = {
  menor: ['Alimentação', 'Antes dos 18 anos o corpo ainda está crescendo, e a conta de adulto não serve. Converse com um pediatra ou nutricionista. O treino segue normal, com o seu personal.'],
  cuidado: ['Alimentação', 'Pelo que você marcou, o melhor é montar a alimentação com um nutricionista ou médico, que vê o seu caso de perto. Aqui a gente cuida do treino.'],
  baixo: ['Alimentação', 'Seu peso está abaixo da faixa indicada para a sua altura. Por isso o aplicativo não calcula calorias: procure um médico ou nutricionista, que ajuda você a cuidar disso do jeito certo.'],
}
export function Imc({ c }) {
  const x = Math.min(100, Math.max(0, (c.imc - 15) / 25 * 100))
  return <div><div className="flex items-end justify-between gap-3"><p><span className="block text-sub">Seu IMC</span><b className="font-tit text-6xl leading-none font-extrabold">{c.imc.toFixed(1).replace('.', ',')}</b></p>{c.faixa && <Tag cor={c.faixa === 'Peso adequado' ? 'branco' : 'lar'}>{c.faixa}</Tag>}</div>
    {c.faixa && <><div aria-hidden className="relative mt-4 h-2.5 rounded-full bg-card2">{c.idade < 60 && <span className="absolute inset-y-0 rounded-full bg-lar/70" style={{ left: '14%', width: '26%' }} />}<span className="absolute -top-1 size-4.5 -translate-x-1/2 rounded-full border-3 border-black bg-white" style={{ left: x + '%' }} /></div>{c.idade < 60 && <p className="mt-2 text-sm text-sub">Em laranja, a faixa indicada: de 18,5 a 24,9.</p>}</>}</div>
}
function Resultado({ d: { f, tem } }) {
  const { eu } = useApp(), c = conta(f), K = 'rf-cardapio-' + eu.id, [vez, setVez] = useState(() => ler(K) || []), troca = i => { const n = [0, 1, 2, 3, 4].map(j => (vez[j] || 0) + (j === i ? 1 : 0)); setVez(n); guardar(K, n) }
  return <><h1>Meu plano</h1>
    <section className="relative overflow-hidden rounded-2xl bg-black p-5"><div aria-hidden className="absolute inset-0 bg-[radial-gradient(circle_at_85%_10%,#4a2408,transparent_60%)]" /><div className="relative"><Imc c={c} /></div></section>
    {c.motivo ? <Card><h2>{PORQUE[c.motivo][0]}</h2><p className="mt-1">{PORQUE[c.motivo][1]}</p></Card> : <Comer c={c} f={f} vez={vez} troca={troca} />}
    <Card><h2>Treino</h2>{tem ? <><p className="mt-1 text-sub">Seu personal já montou sua ficha. Suas respostas ajudam nos próximos ajustes.</p><Botao className="mt-3" onClick={() => ir('treino')}>Abrir minha ficha</Botao></> : <><p className="mt-1 text-sub">{eu.meu_personal ? `Esta sugestão foi para ${eu.meu_personal.nome.split(' ')[0]}, seu personal.` : 'Esta sugestão foi para a academia.'} Depois de revisada, ela aparece em Treino.</p><Lista>{sugere(f).map(t => <Item key={t.nome} t={`${t.nome}, ${DIA[t.dias[0]].toLowerCase()}`} s={t.grupos} dir={<span className="shrink-0 text-sm text-sub">{pl(t.exercicios.length, 'exercício')}</span>} />)}</Lista></>}</Card>
    <Dobra t="Suas respostas" s={`Respondido em ${dBR(f.atualizado_em)}`}><Respostas f={f} /></Dobra>
    <Botao className="w-full" onClick={() => ir('plano/editar')}>Mudar respostas ou peso</Botao></>
}
const FRASE = { massa: 'para ganhar massa aos poucos', emagrecer: 'para perder peso aos poucos', recomp: 'para perder gordura e ganhar massa', manter: 'para manter o peso' }
function Comer({ c, f, vez, troca }) {
  const m = cardapio(c, f.comida, f.nao, vez)
  return <><section className="rounded-2xl bg-lar p-5 text-black"><p className="font-semibold">Calorias por dia</p><p className="font-tit text-6xl leading-none font-extrabold">{mil(c.kcal)}</p><p className="mt-1">{c.aviso ? 'para manter o peso' : FRASE[f.objetivo]}. Você gasta perto de {mil(c.gasto)} por dia.</p>
      <dl className="mt-4 grid grid-cols-4 gap-2">{[['proteína', c.prot + ' g'], ['carboidrato', c.carb + ' g'], ['gordura', c.gord + ' g'], ['água', dec(c.agua) + ' L']].map(([k, v]) => <div key={k}><dd className="font-tit text-2xl leading-none font-extrabold whitespace-nowrap">{v}</dd><dt className="mt-1 text-[13px]">{k}</dt></div>)}</dl></section>
    {c.aviso && <Card><p>Seu peso já está perto do limite de baixo para a sua altura. Por isso a conta é para manter, não para perder. Se quiser perder mais, fale antes com um nutricionista ou médico.</p></Card>}
    <Card><h2>Exemplo de um dia</h2><p className="text-sm text-sub">Soma perto de {mil(Math.round(m.kcal / 10) * 10)} calorias e {m.prot} g de proteína. Toque em trocar para ver outra opção.</p>
      <div className="mt-2 divide-y divide-card2">{m.refeicoes.map((r, i) => <div key={i} className="py-3"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="text-sm text-sub">{r.nome}{r.prato && `, ${mil(r.prato.kcal)} kcal`}</p><h3>{r.prato?.nome || 'Sem opção com o que você marcou'}</h3></div>{r.n > 1 && <button onClick={() => troca(i)} aria-label={'Trocar ' + r.nome.toLowerCase()} className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-card2 px-3.5 text-sm font-semibold active:opacity-60"><RefreshCw size={15} />Trocar</button>}</div>
        {r.prato && <ul className="mt-1 space-y-0.5">{r.prato.itens.map(x => <li key={x.nome} className="flex justify-between gap-3"><span>{x.nome}</span><span className="shrink-0 text-sub">{x.med}</span></li>)}</ul>}</div>)}</div></Card>
    <p className="px-1 text-sm text-sub">São contas de referência e exemplos gerais, não uma dieta receitada. Para um plano feito para você, procure um nutricionista. Se tiver alergia, confira os rótulos.</p></>
}
const Respostas = ({ f }) => <dl className="grid grid-cols-2 gap-3">{[['Objetivo', OBJ[f.objetivo]], ['Experiência', NIVEL[f.nivel]], ['Dias por semana', f.dias], ['Atenção a', FOCO[f.foco]], ['Altura', dec(f.altura) + ' m'], ['Peso', dec(f.peso) + ' kg'], ['Rotina', ROTINA[f.rotina]], ['Alimentação', [COMIDA[f.comida], f.nao.length && 'sem ' + f.nao.map(k => NAO[k].toLowerCase()).join(', ')].filter(Boolean).join(', ')]].map(([k, v]) => <div key={k}><dt className="text-sm text-sub">{k}</dt><dd className="font-semibold">{v}</dd></div>)}</dl>

// ---------- Para o personal, na página do aluno ----------
export function Formulario({ a }) {
  const q = useDados(() => busca(a.id), [a.id]), f = q.d; if (!f) return null
  const c = conta(f)
  return <Card><h2>Formulário respondido</h2><p className="mt-1">{OBJ[f.objetivo]}, {f.dias} dias por semana. {NIVEL[f.nivel]}.</p><p className="text-sub">IMC {c.imc.toFixed(1).replace('.', ',')}{c.faixa && `, ${c.faixa.toLowerCase()}`}{c.kcal ? `. Perto de ${mil(c.kcal)} calorias por dia` : ''}</p>
    {f.cuidado && <p className="mt-2 rounded-xl bg-card2 p-3">Marcou uma condição que pede cuidado (diabetes, rins, gravidez, transtorno alimentar ou dieta médica). O aplicativo não calculou calorias. Converse antes de montar o treino.</p>}
    <Botao tipo="lar" className="mt-3 w-full" onClick={() => ir(`aluno/${a.id}/semana/sug`)}>Ver sugestão de treino<ChevronRight size={19} /></Botao>
    <div className="mt-2"><Dobra solta t="Ver respostas" s={`De ${dBR(f.atualizado_em)}`}><Respostas f={f} /></Dobra></div></Card>
}
