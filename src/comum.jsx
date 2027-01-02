import { useEffect, useRef, useState } from 'react'
import { Apple, CalendarDays, Check as Check2, ChevronRight, CirclePlay, HeartPulse, ImagePlus, Megaphone, Send, Trash2 } from 'lucide-react'
import { contato, dBR, DEMO, DETALHES, DIAS, HOSP, INSTALADO, LOJAS, NATIVO, erroPT, falha, GRUPOS, guardar, hBR, hoje, iso, ir, ler, limpaCopias, ok, PERGUNTAS, reduzir, sb, sem, sexoDe, subir, useDados, useUrl } from './lib'
import { Mensalidade } from './aluno'
import { AjusteAvisos, Alertas, lembrar, sair } from './avisos'
import { OndePega, temMapa } from './corpo'
import { Aceitar } from './pedidos'
import { MeuGmail } from './acesso'
import { Seguranca } from './seguranca'
import { Abas, Acao, Botao, Busca, Campo, Card, Check, cx, Dobra, Espera, Form, Foto, Item, Lista, Modal, Movimento, Parado, Privacidade, Retrato, EscolheSexo, useApp, Vazio } from './ui'

export const Enviar = ({ aceita, faz, children, feito, tipo = 'cinza' }) => {
  const { toast } = useApp(), [r, setR] = useState(false), ref = useRef()
  return <><input ref={ref} type="file" accept={aceita} className="hidden" onChange={async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; setR(true); try { await faz(f); feito && toast(feito) } catch (x) { console.error(x); toast(erroPT(x), 1) } finally { setR(false) } }} /><Botao tipo={tipo} disabled={r} onClick={() => ref.current.click()}>{r ? 'Enviando' : children}</Botao></>
}
const apagar = (b, p) => p && sb.storage.from(b).remove([p]).then(({ error }) => error && console.error(error))

// ---------- Exercícios ----------
export function Demonstracao({ ex, semFotos, solto, baixo }) {
  const im = useUrl('videos', ex.imagem_path)
  return <div className="space-y-3">{ex.animacao ? <Movimento slug={ex.animacao} nome={ex.nome} solto={solto} baixo={baixo} /> : !ex.imagem_path && <Vazio>Este exercício ainda não tem vídeo nem imagem.</Vazio>}
    {im && <img src={im} alt={'Imagem de referência de ' + ex.nome} className="w-full rounded-xl" />}{!im && ex.animacao && !semFotos && <div className="grid grid-cols-2 gap-3 text-center text-sm text-sub">{[['Início', 0], ['Final', 1]].map(([t, k]) => <figure key={t} className="overflow-hidden rounded-xl border border-card2"><Parado slug={ex.animacao} t={k} className="w-full" /><figcaption className="py-1.5">{t}</figcaption></figure>)}</div>}</div>
}
export const ComoFazer = ({ ex, semMusculo }) => <div className="space-y-4">
  {!semMusculo && (temMapa(ex.animacao) && !ex.academia_id ? <OndePega slug={ex.animacao} /> : <p><b className="font-semibold text-lar">Onde pega:</b> {ex.musculos || ex.grupo}</p>)}{ex.equipamento && <p><b className="font-semibold">Equipamento:</b> {ex.equipamento}</p>}
  {ex.instrucoes?.length > 0 && <div><h3>Como fazer</h3><ol className="mt-1 list-decimal space-y-1 pl-5">{ex.instrucoes.map((x, i) => <li key={i}>{x}</li>)}</ol></div>}
  {ex.cuidados?.length > 0 && <div><h3>Cuidados</h3><ul className="mt-1 list-disc space-y-1 pl-5">{ex.cuidados.map((x, i) => <li key={i}>{x}</li>)}</ul></div>}</div>
export const Mini = ({ ex, t = 'w-16' }) => <span className={cx('grid shrink-0 place-items-center overflow-hidden rounded-lg bg-card2', t)} style={{ aspectRatio: '1' }}>{ex.animacao ? <Retrato slug={ex.animacao} className="w-full" /> : <span className="text-sm text-sub">{ex.grupo}</span>}</span>
const linhas = s => (s || '').split('\n').map(x => x.trim()).filter(Boolean)

export function Biblioteca({ escolher, na = [] }) {
  const { eu, pers, setPers } = useApp(), gere = eu.papel !== 'aluno', [g, setG] = useState('Todos'), [b, setB] = useState(''), [ab, setAb] = useState(null), [novo, setNovo] = useState(null)
  const q = useDados(() => ok(sb.from('exercicios').select('*').eq('arquivado', false).order('nome')))
  return <Espera q={q}>{ex => {
    const L = ex.filter(e => (g === 'Todos' || e.grupo === g) && sem(e.nome + ' ' + e.musculos + ' ' + e.equipamento).includes(sem(b.trim()))), a = ab && ex.find(e => e.id === ab)
    return <>{!escolher && <div className="flex flex-wrap items-center justify-between gap-3"><h1>{gere ? 'Exercícios' : 'Vídeos dos exercícios'}</h1>{gere && <Botao tipo="lar" onClick={() => setNovo({ grupo: 'Peito' })}>Criar exercício</Botao>}</div>}
      <Busca r="Buscar exercício" v={b} set={setB} />
      {gere && !escolher && <EscolheSexo v={pers} set={setPers} />}
      <Abas itens={['Todos', ...GRUPOS].map(x => [x, x])} v={g} set={setG} />
      {L.length ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{L.map(e => <button key={e.id} onClick={() => escolher ? escolher(e) : setAb(e.id)} aria-pressed={escolher ? na.includes(e.id) : undefined} className={cx('relative flex flex-col overflow-hidden rounded-2xl text-left transition-colors', escolher ? 'bg-card2' : 'bg-card hover:bg-card2', na.includes(e.id) && 'outline-3 outline-lar')}>{na.includes(e.id) && <span className="absolute top-2 right-2 z-10 grid size-8 place-items-center rounded-full bg-lar text-black"><Check2 size={18} strokeWidth={3} /></span>}<Mini ex={e} t="w-full rounded-none bg-card" /><span className="block px-3 pb-3"><b className="block leading-snug font-semibold">{e.nome}</b><span className="text-sm text-sub">{e.grupo}</span></span></button>)}</div> : <Vazio>Nenhum exercício encontrado.</Vazio>}
      {a && <Modal titulo={a.nome} fechar={() => setAb(null)}><div className="space-y-4"><Demonstracao ex={a} /><ComoFazer ex={a} />
        {gere && a.academia_id && <div className="flex flex-wrap gap-2 border-t border-card2 pt-4"><Enviar aceita="image/*" feito="Imagem salva" faz={async f => { const p = await subir('videos', eu.academia_id, await reduzir(f)); await ok(sb.from('exercicios').update({ imagem_path: p }).eq('id', a.id)); apagar('videos', a.imagem_path); await q.recarregar() }}>Enviar imagem</Enviar><Botao onClick={() => { setNovo({ ...a, instrucoes: a.instrucoes.join('\n'), cuidados: a.cuidados.join('\n') }); setAb(null) }}>Editar</Botao><Acao confirma="Tocar de novo para arquivar" feito="Exercício arquivado" faz={async () => { await ok(sb.from('exercicios').update({ arquivado: true }).eq('id', a.id)); setAb(null); await q.recarregar() }}>Arquivar</Acao></div>}</div></Modal>}
      {novo && <Modal titulo={novo.id ? 'Editar exercício' : 'Criar exercício'} fechar={() => setNovo(null)}><Form ini={novo} feito="Exercício salvo" salvar={async x => { if (!x.nome?.trim()) throw falha('Escreva o nome do exercício.'); const d = { nome: x.nome.trim(), grupo: x.grupo, equipamento: x.equipamento || '', musculos: x.musculos || '', instrucoes: linhas(x.instrucoes), cuidados: linhas(x.cuidados), animacao: x.animacao || null, academia_id: eu.academia_id }; const r = await ok(x.id ? sb.from('exercicios').update(d).eq('id', x.id).select() : sb.from('exercicios').insert(d).select()); await q.recarregar(); setNovo(null); setAb(r[0].id) }}>{c => <><Campo r="Nome" className="col-span-2" {...c('nome')} /><Campo r="Grupo muscular" {...c('grupo')}>{GRUPOS.map(x => <option key={x}>{x}</option>)}</Campo><Campo r="Equipamento" {...c('equipamento')} /><Campo r="Músculos trabalhados" className="col-span-2" {...c('musculos')} /><Campo r="Animação parecida (opcional)" className="col-span-2" {...c('animacao')}><option value="">Nenhuma</option>{ex.filter(e => !e.academia_id).map(e => <option key={e.id} value={e.animacao}>{e.nome}</option>)}</Campo><Campo r="Como fazer (um passo por linha)" area className="col-span-2" {...c('instrucoes')} /><Campo r="Cuidados (um por linha)" area className="col-span-2" {...c('cuidados')} /></>}</Form></Modal>}</>
  }}</Espera>
}

// ---------- Mensagens ----------
export function Chat({ alunoId, personalId, titulo, sub }) {
  const { eu, toast } = useApp(), [t, setT] = useState(''), [env, setEnv] = useState(false), fim = useRef(), n = useRef(0)
  const q = useDados(async () => {
    const m = (await ok(sb.from('mensagens').select('*').eq('aluno_id', alunoId).eq('personal_id', personalId).order('criado_em', { ascending: false }).limit(200))).reverse()
    const nl = m.filter(x => !x.lida && x.remetente_id !== eu.id).map(x => x.id); if (nl.length && !document.hidden) { await sb.from('mensagens').update({ lida: true }).in('id', nl); await sb.from('notificacoes').update({ lida: true }).eq('tipo', 'mensagem').eq('lida', false).eq('destino', eu.papel === 'aluno' ? 'mensagens' : 'mensagens:' + alunoId) }
    return m
  }, [alunoId])
  useEffect(() => { const f = () => document.hidden || q.recarregar(), i = setInterval(f, 15000), c = sb.channel('m-' + alunoId).on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'mensagens', filter: 'aluno_id=eq.' + alunoId }, f).subscribe(); return () => { clearInterval(i); sb.removeChannel(c) } }, [alunoId])
  useEffect(() => { if (q.d && q.d.length !== n.current) { n.current = q.d.length; fim.current?.scrollIntoView({ block: 'end' }) } }, [q.d])
  return <div><h1 className="mb-1">{titulo}</h1>{sub && <p className="mb-3 text-sub">{sub}</p>}<Espera q={q}>{m => <div className="space-y-2">{m.length === 0 && <Vazio>Nenhuma mensagem ainda. Escreva a primeira.</Vazio>}{m.map((x, i) => { const eu1 = x.remetente_id === eu.id, d = iso(new Date(x.criado_em)); return <div key={x.id}>{(!i || iso(new Date(m[i - 1].criado_em)) !== d) && <p className="py-3 text-center text-sm text-sub">{d === hoje() ? 'Hoje' : dBR(d)}</p>}<div className={cx('w-fit max-w-[85%] rounded-2xl px-4 py-2 whitespace-pre-wrap wrap-anywhere', eu1 ? 'ml-auto bg-lar text-black' : 'bg-card2')}>{x.texto}<span className={cx('block text-right text-[13px]', eu1 ? 'text-black/75' : 'text-sub')}>{hBR(x.criado_em)}{eu1 && x.lida ? ', lida' : ''}</span></div></div> })}<div ref={fim} className="h-20" /></div>}</Espera>
    <form className="fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+62px)] z-10 bg-fundo p-3 md:bottom-0 md:left-[230px]" onSubmit={async e => { e.preventDefault(); const x = t.trim(); if (!x || env) return; setEnv(true); try { await ok(sb.from('mensagens').insert({ aluno_id: alunoId, personal_id: personalId, remetente_id: eu.id, texto: x })); setT(''); await q.recarregar() } catch (y) { toast(erroPT(y), 1) } finally { setEnv(false) } }}><div className="mx-auto flex max-w-5xl gap-2"><input aria-label="Mensagem" value={t} maxLength={2000} onChange={e => setT(e.target.value)} placeholder="Escreva uma mensagem" autoComplete="off" /><Botao tipo="lar" type="submit" aria-label="Enviar" disabled={env}><Send size={20} /></Botao></div></form></div>
}

// ---------- Avisos e notificações ----------
export function Avisos() {
  const { eu } = useApp(), [novo, setNovo] = useState(false), q = useDados(() => ok(sb.from('avisos').select('*').order('criado_em', { ascending: false }).limit(100)))
  const pode = eu.papel === 'dono' || (eu.papel === 'personal' && eu.personal?.pode_avisar)
  return <><div className="flex flex-wrap items-center justify-between gap-3"><h1>Avisos</h1>{pode && <Botao tipo="lar" onClick={() => setNovo(true)}>Publicar aviso</Botao>}</div>
    <Espera q={q}>{d => d.length ? d.map(a => <Card key={a.id}><div className="flex items-start justify-between gap-3"><h2>{a.titulo}</h2>{(eu.papel === 'dono' || a.autor_id === eu.id) && <Acao tipo="texto" confirma="Confirmar" faz={async () => { await ok(sb.from('avisos').delete().eq('id', a.id)); await q.recarregar() }}>Excluir</Acao>}</div><p className="mt-1 whitespace-pre-wrap wrap-anywhere">{a.texto}</p><p className="mt-2 text-sm text-sub">{dBR(a.criado_em)}, {a.personal_id ? 'do personal' : 'da academia'}</p></Card>) : <Vazio>Nenhum aviso publicado.</Vazio>}</Espera>
    {novo && <Modal titulo="Publicar aviso" fechar={() => setNovo(false)}><p className="mb-3 text-sub">{eu.papel === 'dono' ? 'Todos os alunos e personais recebem.' : 'Seus alunos recebem.'}</p><Form ini={{}} botao="Publicar" feito="Aviso publicado" salvar={async v => { if (!v.titulo?.trim()) throw falha('Escreva o título.'); await ok(sb.from('avisos').insert({ academia_id: eu.academia_id, autor_id: eu.id, personal_id: eu.papel === 'dono' ? null : eu.id, titulo: v.titulo.trim(), texto: (v.texto || '').trim() })); setNovo(false); await q.recarregar() }}>{c => <><Campo r="Título" className="col-span-2" {...c('titulo', { maxLength: 120 })} /><Campo r="Texto" area className="col-span-2" {...c('texto')} /></>}</Form></Modal>}</>
}
export function Notificacoes({ conta }) {
  const { eu, toast } = useApp(), [ac, setAc] = useState(null), pend = n => n.tipo === 'pedido' && P.d?.find(p => n.texto.startsWith(p.nome)), P = useDados(async () => eu.papel === 'dono' ? ok(sb.from('pedidos').select('*').eq('recusado', false).order('criado_em')) : [])
  const q = useDados(async () => { const d = await ok(sb.from('notificacoes').select('*').order('criado_em', { ascending: false }).limit(80)); if (d.some(x => !x.lida)) { await sb.from('notificacoes').update({ lida: true }).eq('lida', false); conta() } return d })
  const abre = n => { const [k, id] = n.destino.split(':'); ir(k === 'mensagens' && id ? 'mensagens/' + id : k) }
  return <><h1>Notificações</h1><Alertas />
    <Espera q={q}>{d => d.length ? <Card><Lista>{d.map(n => <Item key={n.id} t={n.titulo} s={[n.texto, dBR(n.criado_em) + ' às ' + hBR(n.criado_em)].filter(Boolean).join(', ')} onClick={() => pend(n) ? setAc(pend(n)) : abre(n)} dir={pend(n) ? <span className="inline-flex min-h-11 items-center rounded-xl bg-lar px-4 font-semibold text-black">Responder</span> : n.tipo === 'pedido' ? <span className="text-sm text-sub">Respondido</span> : !n.lida && <span className="size-2.5 rounded-full bg-lar" aria-label="Nova" />} />)}</Lista></Card> : <Vazio>Nenhuma notificação por enquanto.</Vazio>}</Espera>
    {ac && <Aceitar p={ac} fechar={() => setAc(null)} recusou={async () => { setAc(null); await P.recarregar() }} feito={async id => { setAc(null); toast(ac.nome.split(' ')[0] + ' entrou na academia'); ir('aluno/' + id) }} />}</>
}

// ---------- Instalar no celular ----------
let convite = null; const ouve = new Set()
addEventListener('beforeinstallprompt', e => { e.preventDefault(); convite = e; ouve.forEach(f => f()) })
export function Instalar({ fechavel }) {
  const [, f] = useState(0), [fora, setFora] = useState(() => fechavel && ler('rf-instalar'))
  useEffect(() => { const g = () => f(x => x + 1); ouve.add(g); return () => ouve.delete(g) }, [])
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent), cel = ios || /android/i.test(navigator.userAgent)
  if (INSTALADO || (DEMO && !HOSP) || fora || !cel || (!ios && LOJAS.android)) return null
  return <Card><h2>Instale no celular</h2>{convite ? <p className="mt-1 text-sub">Fica com ícone na tela inicial e abre em tela cheia.</p> : <ol className="mt-2 list-decimal space-y-1 pl-5 text-sub">{(ios ? ['No Safari, toque em Compartilhar. Se não aparecer, toque antes nos três pontos', 'Escolha Adicionar à Tela de Início', 'Deixe Abrir como app web ligado, se aparecer, e toque em Adicionar'] : ['Abra o menu do navegador', 'Toque em Instalar aplicativo ou Adicionar à tela inicial']).map(x => <li key={x}>{x}</li>)}</ol>}<div className="mt-3 flex gap-2 empty:hidden">{convite && <Botao tipo="lar" onClick={async () => { await convite.prompt(); convite = null; f(x => x + 1) }}>Instalar</Botao>}{fechavel && <Botao tipo="texto" onClick={() => { guardar('rf-instalar', 1); setFora(true) }}>Agora não</Botao>}</div></Card>
}

// ---------- Perfil ----------
function Saude({ aberto }) {
  const { eu } = useApp(), q = useDados(() => ok(sb.rpc('ler_saude', { p_aluno: eu.id })).then(d => d || { vazio: true })), [ab, setAb] = useState(aberto)
  return <Espera q={q}>{d => <><button onClick={() => setAb(true)} className="flex min-h-14 w-full items-center gap-3 rounded-2xl placa px-4 py-3 text-left active:opacity-60"><HeartPulse size={20} className="self-start text-lar mt-0.5" /><span className="flex-1"><b className="block font-semibold">Questionário de saúde</b><span className="text-sm text-sub">{d.vazio ? 'Falta responder' : !eu.meu_personal && !d.dono_ve ? 'Ninguém da academia vê ainda. Abra e salve de novo para o dono ver' : `Respondido em ${dBR(d.atualizado_em)}`}</span>{d.alerta && <span className="mt-1 block font-semibold text-lar">{PERGUNTAS.some(([k]) => d.respostas[k] && !DETALHES[k]) ? 'Você marcou um sinal de atenção. Fale com um médico antes de treinar e avise seu personal.' : 'Converse com seu personal antes de treinar. Se a cirurgia é recente ou a dor é forte, treine só com a liberação do médico.'}</span>}</span><ChevronRight size={20} className="text-sub" /></button>
    {ab && <Modal titulo="Questionário de saúde" fechar={() => setAb(false)}><Form ini={{ ...d.respostas, lesoes: d.lesoes, remedios: d.remedios, emergencia: d.emergencia, autorizo: !!d.consentiu_em }} feito="Respostas salvas" salvar={async v => { const respostas = Object.fromEntries(PERGUNTAS.map(([k]) => [k, !!v[k]])), alerta = Object.values(respostas).some(Boolean); for (const k in DETALHES) if (v[k]) for (const [d] of DETALHES[k]) if ((v[d] || '').trim()) respostas[d] = v[d].trim(); if (v.operou && !(respostas.operou_onde && respostas.operou_tempo)) throw falha('Conte qual foi a cirurgia e há quanto tempo.'); if (!v.autorizo) throw falha('Marque a autorização no final para salvar.'); await ok(sb.from('saude').upsert({ aluno_id: eu.id, respostas, dono_ve: !eu.meu_personal, alerta, lesoes: v.lesoes || '', remedios: v.remedios || '', emergencia: v.emergencia || '', atualizado_em: new Date().toISOString(), consentiu_em: d.consentiu_em || new Date().toISOString() })); setAb(false); await q.recarregar() }}>{(c, ck, v) => <><p className="col-span-2 text-sub">{eu.meu_personal ? 'Só você e seu personal veem.' : 'Só você e o dono da academia veem, porque você ainda não tem personal.'} Marque o que vale para você. Se nada valer, é só salvar.</p><div className="col-span-2 space-y-1">{PERGUNTAS.map(([k, t]) => <div key={k}><Check r={t} {...ck(k)} />{v[k] && DETALHES[k] && <div className="entra mt-1 mb-3 space-y-2 border-l-2 border-lar pl-3">{DETALHES[k].map(([d, r, e]) => <Campo key={d} r={r} placeholder={e} maxLength={300} {...c(d)} />)}</div>}</div>)}</div><Campo r="Outras lesões ou dores" area maxLength={1000} className="col-span-2" {...c('lesoes')} /><Campo r="Remédios de uso contínuo" maxLength={1000} className="col-span-2" {...c('remedios')} /><Campo r="Contato de emergência (nome e telefone)" maxLength={200} className="col-span-2" {...c('emergencia')} /><div className="col-span-2"><Autorizo {...ck('autorizo')} /></div></>}</Form></Modal>}</>}</Espera>
}
// Dado de saúde pede uma autorização só dele (LGPD)
export const Autorizo = p => <Check {...p} r="Autorizo a academia a usar estas respostas para cuidar do meu treino" dica="Ficam guardadas com criptografia. Você pode mudar ou apagar quando quiser." />
// Aviso do próprio celular nos dias da ficha
function Lembrete() {
  const { eu, toast } = useApp(), K = 'rf-lembrete-' + eu.id, [h, setH] = useState(ler(K) || '')
  const muda = async v => { setH(v); const deu = await lembrar(eu, v).catch(() => false); if (!deu) { setH(''); return toast('Libere as notificações nos ajustes do celular', 1) } toast(v ? 'Lembrete ligado' : 'Lembrete desligado') }
  return <Dobra t="Lembrete de treino" s={h ? `Às ${h}, nos dias da sua ficha` : 'Desligado'}><Campo r="Horário" type="time" value={h} onChange={e => e.target.value && muda(e.target.value)} />{h && <Botao className="mt-3" onClick={() => muda('')}>Desligar</Botao>}</Dobra>
}
export function ExcluirConta() {
  const { eu } = useApp(), [ab, setAb] = useState(false)
  return <><Botao tipo="texto" className="mt-2 block" onClick={() => setAb(true)}>Excluir minha conta</Botao>{ab && <Modal titulo="Excluir minha conta" fechar={() => setAb(false)}><p>{eu.papel === 'aluno' ? 'Apaga para sempre suas fichas, treinos, medidas, mensagens, sua foto e o seu acesso.' : 'Apaga para sempre seu cadastro, suas conversas e o seu acesso. Seus alunos ficam sem personal até a academia escolher outro.'} Não dá para desfazer.</p><p className="mt-2 text-sub">Isso não cancela seu plano na academia. Os pagamentos já registrados continuam no financeiro dela.</p>
    <Form ini={{}} botao="Excluir para sempre" className="mt-4" salvar={async v => { if ((v.c || '').trim().toUpperCase() !== 'EXCLUIR') throw falha('Escreva EXCLUIR para confirmar.'); if (eu.foto_path) await sb.storage.from('fotos').remove([eu.foto_path]); await ok(sb.rpc('excluir_minha_conta')); limpaCopias(); await sb.auth.signOut({ scope: 'local' }) }}>{c => <Campo r="Escreva EXCLUIR para confirmar" className="col-span-2" {...c('c', { autoCapitalize: 'characters' })} />}</Form></Modal>}</>
}
function MinhaMensalidade() { const { eu } = useApp(), q = useDados(() => ok(sb.from('pagamentos').select('aluno_id,mes,meses').eq('aluno_id', eu.id))); return q.d ? <Mensalidade P={q.d} sempre /> : null }
export function Perfil({ r = [] }) {
  const { eu, recarregar, toast } = useApp(), a = eu.aluno, q = useDados(async () => a ? (await sb.from('treinos').select('id', { count: 'exact', head: true }).eq('aluno_id', eu.id)).count : 0)
  const cab = <Card className="flex items-center gap-4"><Foto path={eu.foto_path} nome={eu.nome} t={72} /><div className="min-w-0"><h2>{eu.nome}</h2><p className="text-sub wrap-anywhere">{contato(eu)}</p></div></Card>
  const foto1 = <div className="mb-4 flex flex-wrap gap-2"><Enviar aceita="image/*" feito="Foto trocada" faz={async f => { const p = await subir('fotos', `${eu.academia_id}/${eu.id}/perfil`, await reduzir(f, 400)); await ok(sb.from('perfis').update({ foto_path: p }).eq('id', eu.id)); apagar('fotos', eu.foto_path); await recarregar() }}><ImagePlus size={18} />Trocar foto</Enviar>{eu.foto_path && <Acao aria-label="Remover foto" confirma="Confirmar" faz={async () => { await ok(sb.from('perfis').update({ foto_path: null }).eq('id', eu.id)); apagar('fotos', eu.foto_path); await recarregar() }}><Trash2 size={18} /></Acao>}</div>
  const liga = (k, t, I) => <a href={'#/' + k} className="flex min-h-14 items-center gap-3 px-4 font-semibold active:opacity-60"><I size={20} className="text-lar" /><span className="flex-1">{t}</span><ChevronRight size={20} className="text-sub" /></a>
  return <><h1>Perfil</h1><Instalar />{cab}
    {a && <><div className="divide-y divide-card2 rounded-2xl placa">{liga('plano', 'Meu plano: calorias, alimentação e treino', Apple)}{liga('calendario', 'Calendário', CalendarDays)}{liga('exercicios', 'Vídeos dos exercícios', CirclePlay)}{liga('avisos', 'Avisos', Megaphone)}</div><MinhaMensalidade /><Saude aberto={r[0] === 'saude'} />
      <Dobra t="Meu treino" s={eu.meu_personal ? 'Personal: ' + eu.meu_personal.nome : 'Sem personal definido'}><dl className="grid gap-3 sm:grid-cols-2">{[['Objetivo', a.objetivo || 'Ainda não definido'], ['Na academia desde', dBR(a.entrou_em)], ['Treinos concluídos', q.d ?? '']].map(([k, v]) => <div key={k}><dt className="text-sm text-sub">{k}</dt><dd className="font-semibold wrap-anywhere">{v}</dd></div>)}</dl></Dobra></>}
    {eu.papel !== 'dono' && <Dobra t="Endereço e horários" s={eu.academia.nome}><p className="text-sub">{[eu.academia.endereco, eu.academia.telefone].filter(Boolean).join(', ')}</p>{Object.keys(eu.academia.horarios).length > 0 && <ul className="mt-3 space-y-2">{DIAS.map((d, i) => <li key={d} className="flex justify-between gap-3"><span>{d}</span><span className="text-sub">{eu.academia.horarios[i]?.join(' às ') || 'Fechado'}</span></li>)}</ul>}</Dobra>}
    {a && <Dobra t="Personagem dos vídeos" s={sexoDe(a.sexo, eu.nome) === 'f' ? 'Mulher' : 'Homem'}><EscolheSexo v={sexoDe(a.sexo, eu.nome)} set={async v => { try { await ok(sb.from('alunos').update({ sexo: v }).eq('id', eu.id)); await recarregar(); toast('Personagem trocado') } catch (x) { toast(erroPT(x), 1) } }} /></Dobra>}
    <AjusteAvisos />{a && NATIVO && <Lembrete />}
    <Dobra t="Meus dados" s="Foto, nome, telefone e endereço">{foto1}<Form ini={eu} feito="Dados salvos" salvar={async v => { if (!v.nome?.trim()) throw falha('Escreva seu nome.'); await ok(sb.from('perfis').update({ nome: v.nome.trim(), telefone: v.telefone, endereco: v.endereco }).eq('id', eu.id)); await recarregar() }}>{c => <><Campo r="Nome" className="col-span-2" {...c('nome')} /><Campo r="Telefone" type="tel" className="col-span-2" {...c('telefone')} /><Campo r="Endereço" className="col-span-2" {...c('endereco')} /></>}</Form></Dobra>
    {eu.usuario && <Dobra t="Colocar meu Gmail" s={'Hoje você entra com ' + eu.usuario}><MeuGmail /></Dobra>}
    <Seguranca />
    <Botao onClick={sair}>Sair da conta</Botao><Privacidade className="ml-2" />{eu.papel !== 'dono' && <ExcluirConta />}</>
}
