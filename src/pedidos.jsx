// Entrada sem cadastro: a pessoa pede, o dono aceita ou recusa
import { sair } from './avisos'
import { useEffect, useRef, useState } from 'react'
import { UserPlus } from 'lucide-react'
import { DEMO, falha, hBR, dBR, iso, hoje, ir, num, ok, PLANO, PRONTA, sb, zap } from './lib'
import { vibra } from './nativo'
import { Acao, Botao, Campo, Card, Ctx, Form, Logo, Modal, useApp } from './ui'
import { Biblioteca } from './comum'
import { som } from './aluno'

// ---------- Lado de quem pede ----------
export function Pedir({ user, recarregar }) {
  const { toast } = useApp(), [p, setP] = useState(undefined), [dono, setDono] = useState(false), sai = <Botao tipo="texto" onClick={sair}>Sair</Botao>
  const le = () => ok(sb.from('pedidos').select('nome,telefone,recusado').eq('user_id', user.id).maybeSingle()).then(setP, () => setP(x => x ?? null))
  useEffect(() => { le() }, [])
  // Enquanto espera, confere sozinho se a academia já respondeu
  useEffect(() => { if (!p || p.recusado) return; const f = async () => { if (document.hidden) return; const { data } = await sb.rpc('entrar'); if (data) recarregar(); else le() }, i = setInterval(f, 8000); document.addEventListener('visibilitychange', f); return () => { clearInterval(i); document.removeEventListener('visibilitychange', f) } }, [p?.recusado, !p])
  if (p === undefined) return null
  if (dono) return <Folha><h1 className="mb-2">Cadastrar academia</h1><p className="mb-4 text-sub">Você será o dono, com acesso a tudo.</p><Form key="academia" ini={{ a: 'Revolution Fit' }} botao="Criar academia" salvar={async v => { if (!v.a?.trim() || !v.n?.trim()) throw falha('Preencha os dois campos.'); await ok(sb.rpc('criar_academia', { p_academia: v.a, p_nome: v.n })); await recarregar() }}>{c => <><Campo r="Nome da academia" className="col-span-2" {...c('a')} /><Campo r="Seu nome" className="col-span-2" {...c('n')} /></>}</Form>{sai}</Folha>
  if (p?.recusado) return <Folha><h1 className="mb-3">Pedido não aceito</h1><p className="text-sub">A academia não aceitou o pedido de {user.email}. Se foi engano, fale com a recepção.</p><div className="mt-5">{sai}</div></Folha>
  if (p) return <Folha largo><Card className="border-l-4 border-lar"><h1 className="text-3xl!">Pedido enviado</h1><p className="mt-1" role="status">A academia já recebeu, {p.nome.split(' ')[0]}. Quando aceitarem, seu aplicativo abre sozinho.</p><div className="mt-2 -ml-2 flex flex-wrap">{sai}<Acao tipo="texto" confirma="Tocar de novo para apagar" faz={async () => { await ok(sb.rpc('excluir_minha_conta')); await sb.auth.signOut({ scope: 'local' }) }}>Cancelar e apagar minha conta</Acao></div></Card>
    <p className="pt-4 text-sub">Enquanto espera, veja como fazer cada exercício:</p><Ctx.Provider value={{ eu: { papel: 'aluno' }, toast }}><Biblioteca /></Ctx.Provider></Folha>
  const m = user.user_metadata || {}
  return <Folha><h1 className="mb-2">Quase lá</h1><p className="mb-5 text-sub">Confira seus dados. A academia recebe na hora e libera o seu acesso.</p><Form ini={{ nome: m.full_name || m.name || '', telefone: '' }} botao="Pedir para entrar" className="[&_button[type=submit]]:min-h-14 [&_button[type=submit]]:w-full [&_button[type=submit]]:text-lg" salvar={async v => { if ((v.nome || '').trim().length < 2) throw falha('Escreva seu nome completo.'); if (!zap(v.telefone)) throw falha('Escreva o telefone com DDD.'); await ok(sb.rpc('enviar_pedido', { p_nome: v.nome, p_telefone: v.telefone })); await le() }}>{c => <><Campo r="Nome completo" className="col-span-2" {...c('nome', { autoComplete: 'name', maxLength: 120 })} /><Campo r="Telefone com DDD (WhatsApp)" type="tel" className="col-span-2" {...c('telefone', { autoComplete: 'tel', inputMode: 'tel', maxLength: 30, placeholder: '(11) 91234-5678' })} /></>}</Form>
    <p className="mt-5 text-sm text-sub">Você entrou como {user.email}. Se a academia cadastrou outro e-mail, saia e entre com ele.</p><div className="mt-2 -ml-2 flex flex-wrap">{sai}{!PRONTA && <Botao tipo="texto" onClick={() => setDono(true)}>Sou dono de academia</Botao>}</div></Folha>
}
const Folha = ({ children, largo }) => <main className={(largo ? 'max-w-5xl space-y-4' : 'max-w-md') + ' mx-auto p-5 pt-[max(32px,calc(env(safe-area-inset-top)+20px))] pb-[max(32px,env(safe-area-inset-bottom))]'}><div className={largo ? '' : 'mb-8'}><Logo t={48} /></div>{children}</main>

// ---------- Lado do dono: aparece em qualquer tela, com som ----------
export function Pedidos({ aqui }) {
  const { eu, toast } = useApp(), [L, setL] = useState([]), [ac, setAc] = useState(null), visto = useRef(null)
  const le = async () => { const { data } = await sb.from('pedidos').select('*').eq('recusado', false).order('criado_em'); if (!data) return; const n = data.filter(x => visto.current && !visto.current.has(x.id)); visto.current = new Set(data.map(x => x.id)); setL(data); if (n.length) { som(1); vibra(1); toast(n[0].nome + ' quer entrar na academia') } }
  // Continua olhando mesmo com a aba em segundo plano: o dono deixa aberto no computador
  useEffect(() => { le(); const i = setInterval(le, 20000), v = () => document.hidden || le(), c = sb.channel('p-' + eu.id).on('postgres_changes', { event: '*', schema: 'public', table: 'pedidos', filter: 'academia_id=eq.' + eu.academia_id }, le).subscribe(); document.addEventListener('visibilitychange', v); return () => { clearInterval(i); document.removeEventListener('visibilitychange', v); sb.removeChannel(c) } }, [])
  useEffect(() => { if (DEMO) return; document.title = L.length ? `(${L.length}) Pedido de entrada` : 'Revolution Fit'; return () => { document.title = 'Revolution Fit' } }, [L.length])
  if (!L.length) return null
  return <>{aqui ? <section aria-label="Pedidos de entrada" className="rounded-2xl bg-lar p-4 text-black"><h2>{L.length === 1 ? 'Uma pessoa quer entrar' : `${L.length} pessoas querem entrar`}</h2><ul className="mt-3 space-y-2">{L.map(p => { const d = new Date(p.criado_em); return <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-black p-4 text-white"><div className="min-w-0"><b className="block text-lg leading-tight font-semibold wrap-anywhere">{p.nome}</b>{zap(p.telefone) ? <a className="inline-block py-1 underline underline-offset-4" href={zap(p.telefone)} target="_blank" rel="noopener">{p.telefone}</a> : <span className="block">{p.telefone}</span>}<span className="block text-sm text-sub wrap-anywhere">{p.email}, {iso(d) === hoje() ? 'hoje' : dBR(p.criado_em)} às {hBR(p.criado_em)}</span></div><div className="flex gap-2"><Acao confirma="Recusar mesmo?" feito="Pedido recusado" faz={async () => { await ok(sb.rpc('responder_pedido', { p_id: p.id, p_aceita: false })); await le() }}>Recusar</Acao><Botao tipo="lar" onClick={() => setAc(p)}>Aceitar</Botao></div></li> })}</ul></section>
    : <button onClick={() => ir('')} className="sticky top-[calc(env(safe-area-inset-top)+68px)] z-10 flex min-h-12 w-full items-center gap-3 rounded-xl bg-lar px-4 text-left font-semibold text-black"><UserPlus size={20} className="shrink-0" /><span className="min-w-0 flex-1 truncate">{L.length === 1 ? L[0].nome + ' quer entrar' : `${L.length} pessoas querem entrar`}</span><span className="underline underline-offset-4">Ver</span></button>}
    {ac && <Aceitar p={ac} fechar={() => setAc(null)} feito={async id => { setAc(null); await le(); toast(ac.nome.split(' ')[0] + ' entrou na academia'); ir('aluno/' + id) }} />}</>
}
// Recusar também fica aqui dentro quando o pedido é aberto pelo aviso
export function Aceitar({ p, fechar, feito, recusou }) {
  const [P, setP] = useState(null)
  useEffect(() => { ok(sb.from('perfis').select('id,nome').eq('papel', 'personal').eq('ativo', true).order('nome')).then(setP, () => setP([])) }, [])
  return <Modal titulo={'Aceitar ' + p.nome} fechar={fechar}><p className="wrap-anywhere">{p.telefone}, {p.email}</p><p className="mt-1 mb-4 text-sub">Dá para mudar tudo isto depois, na ficha do aluno.</p>{P && <Form ini={{ personal_id: P.length === 1 ? P[0].id : '', plano: 'Mensal', valor: '', dia_vencimento: 5 }} botao="Aceitar aluno" extra={recusou && <Acao confirma="Recusar mesmo?" feito="Pedido recusado" faz={async () => { await ok(sb.rpc('responder_pedido', { p_id: p.id, p_aceita: false })); await recusou() }}>Recusar</Acao>} salvar={async v => {
    const valor = num(v.valor) ?? 0, dia = +v.dia_vencimento; if (Number.isNaN(valor) || valor < 0) throw falha('Confira o valor do plano.'); if (!(Number.isInteger(dia) && dia >= 1 && dia <= 31)) throw falha('O dia do vencimento vai de 1 a 31.')
    await feito(await ok(sb.rpc('responder_pedido', { p_id: p.id, p_aceita: true, p: { personal_id: v.personal_id, plano: v.plano, valor, dia_vencimento: dia } }))) }}>{c => <><Campo r="Personal responsável" className="col-span-2" {...c('personal_id')}><option value="">Sem personal</option>{P.map(x => <option key={x.id} value={x.id}>{x.nome}</option>)}</Campo><Campo r="Plano" className="col-span-2" {...c('plano')}>{Object.keys(PLANO).map(x => <option key={x}>{x}</option>)}</Campo><Campo r="Valor do plano (R$)" inputMode="decimal" placeholder="99,90" {...c('valor')} /><Campo r="Dia do vencimento" type="number" min="1" max="31" {...c('dia_vencimento')} /></>}</Form>}</Modal>
}
