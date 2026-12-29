import { createClient } from '@supabase/supabase-js'
import { useCallback, useEffect, useRef, useState } from 'react'
export const DEMO = import.meta.env.MODE === 'demo'
export const HOSP = !!import.meta.env.VITE_HOSP // versão de teste publicada junto do site, em /teste
export { NATIVO } from './nativo'
import { guardaArquivo, NATIVO } from './nativo'
import { adivinha } from './calculo'
export const EX = HOSP ? '../exercicios' : './exercicios'
const c0 = (typeof window !== 'undefined' && window.RF_CONFIG) || {}
// Endereço do site: é para lá que vão os links dos e-mails, mesmo quando a pessoa está no aplicativo
export const SITE = DEMO ? 'https://endereco-do-seu-site' : NATIVO ? c0.site : location.origin + location.pathname
// Instalado na tela inicial (iPhone enquanto não há App Store) conta como aplicativo
export const INSTALADO = NATIVO || (typeof matchMedia === 'function' && matchMedia('(display-mode: standalone)').matches) || !!navigator.standalone
export const SO_DONO = !DEMO && !INSTALADO && !!c0.soDono // o site no navegador atende só o dono; aluno e personal usam o aplicativo
export const PRONTA = !!c0.academiaPronta
export const LOJAS = c0.lojas || {}
export const AVISOS = !!c0.avisos // liga depois que o banco e a função "avisar" estiverem prontos
const c = DEMO ? { url: 'https://demo', chave: 'demo' } : c0
export const configurado = /^https?:\/\//.test(c.url || '') && !/COLE/.test(c.chave || 'COLE')
export const sb = configurado ? createClient(c.url.trim().replace(/\/+$/, ''), c.chave.trim(), { auth: { flowType: 'implicit' } }) : null

const PT = [[/invalid login/i, 'E-mail, usuário ou senha incorretos.'], [/failed to send a request/i, 'Sem conexão. Confira a internet e tente de novo.'], [/not confirmed/i, 'Confirme seu e-mail antes de entrar. O link chegou na sua caixa de entrada.'], [/already registered/i, 'Este e-mail já tem conta. Entre ou recupere a senha.'],
[/password should|weak/i, 'Use uma senha mais forte, com pelo menos 8 caracteres.'], [/email rate limit/i, 'Muita gente criou conta agora há pouco. Tente de novo daqui a uma hora.'], [/rate limit|security purposes/i, 'Muitas tentativas. Espere alguns minutos.'], [/sending confirmation|sending recovery|not authorized|email address.*invalid/i, 'Não consegui enviar o e-mail. Confira o endereço ou avise a academia.'], [/could not find the function|schema cache|PGRST202/i, 'O banco de dados ainda não foi instalado. Rode o arquivo 1-banco.sql no Supabase.'], [/jwt expired|invalid jwt/i, 'Sua sessão venceu. Saia e entre de novo.'], [/failed to fetch|network|load failed/i, 'Sem conexão. Confira a internet e tente de novo.'],
[/duplicate key.*pagamentos/i, 'Este mês já está pago.'], [/duplicate key/i, 'Este cadastro já existe.'], [/check constraint/i, 'Confira os valores preenchidos.'], [/row-level security|permission denied/i, 'Você não tem permissão para isso.'], [/exceeded the maximum|too large/i, 'O arquivo é grande demais.'], [/different from the old/i, 'A senha nova precisa ser diferente da antiga.']]
export const erroPT = e => { const m = e?.message || String(e); if (e?.meu || e?.code === 'P0001') return m; for (const [r, t] of PT) if (r.test(m)) return t; return 'Algo deu errado. Tente de novo.' }
// Erro com mensagem nossa, mostrada como está
export const falha = m => Object.assign(new Error(m), { meu: 1 })
export const ok = async p => { const { data, error } = await p; if (error) throw error; return data }

export function useDados(fn, deps = []) {
  const [s, set] = useState({ d: null, erro: null }), f = useRef(fn), n = useRef(0)
  f.current = fn
  const recarregar = useCallback(async () => { const k = ++n.current; try { const d = await f.current(); if (k === n.current) set({ d, erro: null }) } catch (e) { console.error(e); if (k === n.current) set(x => ({ d: x.d, erro: erroPT(e) })) } }, [])
  useEffect(() => { recarregar() }, deps)
  // Ao voltar para o aplicativo depois de um tempo, busca os dados de novo
  useEffect(() => { let saiu = 0; const v = () => { if (document.hidden) saiu = Date.now(); else if (saiu && Date.now() - saiu > 30000) recarregar() }; document.addEventListener('visibilitychange', v); addEventListener('online', recarregar); return () => { document.removeEventListener('visibilitychange', v); removeEventListener('online', recarregar) } }, [])
  return { ...s, recarregar }
}
// Na versão de teste a rota fica só na memória
let rotaDemo = []
if (DEMO) addEventListener('click', e => { const a = e.target.closest?.('a[href^="#/"]'); if (a) { e.preventDefault(); ir(a.getAttribute('href').slice(2)) } })
// O Supabase devolve no máximo 1000 linhas por vez: busca todas as páginas
export async function todos(q, n = 1000) { const L = []; for (let i = 0; ; i += n) { const d = await ok(q().range(i, i + n - 1)); L.push(...d); if (d.length < n) return L } }
export function useRota() {
  const ler = () => DEMO ? rotaDemo : location.hash.startsWith('#/') ? location.hash.slice(2).split('/').filter(Boolean) : []
  const [r, set] = useState(ler)
  useEffect(() => { const f = () => { set(ler()); scrollTo(0, 0) }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  return r
}
export const rotaAtual = () => DEMO ? rotaDemo : location.hash.slice(2).split('/').filter(Boolean)
export const ir = p => { if (DEMO) { rotaDemo = p.split('/').filter(Boolean); dispatchEvent(new Event('hashchange')) } else location.hash = '#/' + p }
export const p2 = n => String(n).padStart(2, '0')
export const iso = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate())
export const hoje = () => iso(new Date())
export const dt = s => { const [a, m, d] = s.slice(0, 10).split('-').map(Number); return new Date(a, m - 1, d) }
export const maisDias = (s, n) => { const d = dt(s); d.setDate(d.getDate() + n); return iso(d) }
export const maisMeses = (s, n) => { const d = dt(s); return iso(new Date(d.getFullYear(), d.getMonth() + n, 1)) }
export const mes1 = (s = hoje()) => s.slice(0, 8) + '01'
export const diaSem = (d = new Date()) => (d.getDay() + 6) % 7
export const dBR = s => s ? (s.length > 10 ? iso(new Date(s)) : s).split('-').reverse().join('/') : ''
export const hBR = s => new Date(s).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
export const MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
export const mesBR = s => { const m = MES[+s.slice(5, 7) - 1]; return m[0].toUpperCase() + m.slice(1) + ' de ' + s.slice(0, 4) }
export const DIA = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'], DIAS = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo']
export const brl = v => (+v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
export const dec = v => v == null || v === '' ? '' : Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 2, useGrouping: false })
export const num = s => { s = String(s ?? '').trim(); if (!s) return null; if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.'); else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, ''); const n = Number(s.replace(/[^\d.]/g, '') || NaN); return n }
export const pl = (n, s, p) => n + ' ' + (n === 1 ? s : p || s + 's')
export const sem = s => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
export const dias = s => s ? Math.round((dt(hoje()) - dt(s)) / 864e5) : null
export const haDias = s => { const n = dias(s); return n == null ? 'nunca treinou' : n <= 0 ? 'treinou hoje' : n === 1 ? 'treinou ontem' : `treinou há ${n} dias` }
// Quem entra com usuário tem, por baixo, um endereço que não existe (as regras estão no banco, em perfis.usuario)
const semEmail = '@usuario.invalid', usuarioDe = x => sem(x).trim().replace(/\s+/g, '.')
export const emailDe = x => /@/.test(x) ? x.trim().toLowerCase() : x?.trim() ? usuarioDe(x) + semEmail : ''
export const sugere = nome => { const p = usuarioDe(nome).split('.').map(x => x.replace(/[^a-z0-9]/g, '')).filter(Boolean); return p.length > 1 ? p[0] + '.' + p.at(-1) : p[0] || '' }
export const contato = p => p.usuario ? 'Usuário: ' + p.usuario : p.email
export const zap = t => { const n = (t || '').replace(/\D/g, ''); return n.length > 9 ? 'https://wa.me/' + (n.length < 12 ? '55' : '') + n : null }
// Treino em andamento: vale no mesmo dia, ou por 6 horas se passou da meia-noite
export const sessao = id => { const x = ler('rf-sessao-' + id); return x && (x.data === hoje() || (x.iniciado_em && Date.now() - new Date(x.iniciado_em) < 216e5)) ? x : null }
export const guardar = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)) } catch { /* sem armazenamento */ } }
export const ler = k => { try { return JSON.parse(localStorage.getItem(k)) } catch { return null } }

const cache = new Map()
export function useUrl(balde, path) {
  const [u, set] = useState(null)
  useEffect(() => {
    let vivo = true; set(null); if (!path) return
    const k = balde + path, x = cache.get(k)
    if (x && x.ate > Date.now()) { set(x.u); return }
    sb.storage.from(balde).createSignedUrl(path, 3600).then(({ data }) => { if (data) { cache.set(k, { u: data.signedUrl, ate: Date.now() + 3e6 }); if (vivo) set(data.signedUrl) } })
    return () => { vivo = false }
  }, [balde, path])
  return u
}
export async function reduzir(arq, lado = 1280) {
  const url = URL.createObjectURL(arq)
  try {
    const im = await new Promise((r, x) => { const i = new Image(); i.onload = () => r(i); i.onerror = () => x(falha('Não consegui abrir esta imagem. Use JPG ou PNG.')); i.src = url })
    const f = Math.min(1, lado / Math.max(im.width, im.height)), cv = document.createElement('canvas')
    cv.width = Math.round(im.width * f); cv.height = Math.round(im.height * f); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height)
    return await new Promise(r => cv.toBlob(r, 'image/webp', .85)).then(b => b?.type === 'image/webp' ? b : new Promise(r => cv.toBlob(r, 'image/jpeg', .85)))
  } finally { URL.revokeObjectURL(url) }
}
export async function subir(balde, pasta, blob) {
  const path = `${pasta}/${crypto.randomUUID()}.${blob.type.split('/')[1].replace('jpeg', 'jpg').replace('quicktime', 'mov')}`
  await ok(sb.storage.from(balde).upload(path, blob, { contentType: blob.type })); return path
}
export async function csv(nome, linhas) {
  if (DEMO && !NATIVO) throw falha('Na versão de teste o download não funciona. No site ele baixa a planilha.')
  const t = '\ufeff' + linhas.map(l => l.map(c => { c = String(c ?? ''); if (/^[=+\-@]/.test(c) && !/^-?[\d.,]+$/.test(c)) c = "'" + c; return '"' + c.replace(/"/g, '""') + '"' }).join(';')).join('\r\n')
  if (NATIVO) return guardaArquivo(nome + '.csv', t)
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'text/csv' })); a.download = nome + '.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}
export const PLANO = { Mensal: 1, Trimestral: 3, Semestral: 6, Anual: 12 }
// Personagem dos vídeos para um aluno: o que ele confirmou ou, até lá, o palpite pelo nome
export const sexoDe = (sexo, nome) => sexo || adivinha(nome) || 'm'
export const sexoDoAluno = async id => { const a = await ok(sb.from('alunos').select('sexo, perfis(nome)').eq('id', id).maybeSingle()); return sexoDe(a?.sexo, a?.perfis?.nome) }
export const GRUPOS = ['Peito', 'Costas', 'Ombros', 'Bíceps', 'Tríceps', 'Pernas', 'Glúteos', 'Abdômen', 'Cardio']

// Mensalidade: em que situação o aluno está
export function situacao(a, P) {
  const c = mes1(), cobre = m => P.some(p => p.aluno_id === a.id && p.mes <= m && m < maisMeses(p.mes, p.meses)); if (!a.ativo || !+a.valor) return { k: 'fora', v: 0 }
  const lim = Math.min(a.dia_vencimento, dt(maisDias(maisMeses(c, 1), -1)).getDate()), dv = [], tarde = mes1(a.entrou_em) === c && +a.entrou_em.slice(8) > lim // entrou depois do vencimento deste mês
  for (let m = [mes1(a.entrou_em), a.cobrar_desde].sort()[1]; m <= c; m = maisMeses(m, 1)) if (!cobre(m) && (m < c || (new Date().getDate() > lim && !tarde))) dv.push(m)
  if (dv.length) return { k: 'atrasado', t: 'Atrasado' + (dv.length > 1 ? ` ${dv.length} meses` : ''), v: Math.ceil(dv.length / PLANO[a.plano]) * a.valor, m: dv[0] }
  if (mes1(a.entrou_em) > c) return { k: 'fora', v: 0 }
  return cobre(c) ? { k: 'pago', t: 'Pago', v: 0, m: maisMeses(c, 1) } : { k: 'aberto', t: tarde ? 'Primeira mensalidade' : 'Vence dia ' + lim, v: +a.valor, m: c, falta: tarde ? 0 : lim - new Date().getDate() }
}
export const zapCom = (tel, texto) => { const u = zap(tel); return u && u + '?text=' + encodeURIComponent(texto) }
// ---------- Sem internet
// A conta está guardada no aparelho, mas a internet ainda não respondeu para confirmar
export const rede = { presa: false }
export const contaGuardada = () => { try { return !!localStorage.getItem(sb.auth.storageKey) } catch { return false } }
export const semRede = e => !navigator.onLine || rede.presa || /failed to fetch|network|load failed/i.test(e?.message || '')
// Busca e guarda uma cópia no aparelho; sem internet, devolve a cópia
export async function comCopia(k, fn) { if (!navigator.onLine || rede.presa) { const c = ler('rf-copia-' + k); if (c) return c } try { const d = await fn(); guardar('rf-copia-' + k, d); return d } catch (e) { const c = semRede(e) && ler('rf-copia-' + k); if (c) return c; throw e } }
export const limpaCopias = () => { try { Object.keys(localStorage).filter(k => /^rf-(copia|eu)/.test(k)).forEach(k => localStorage.removeItem(k)) } catch { /* sem armazenamento */ } }
// Treinos feitos sem internet esperam aqui e sobem sozinhos depois (o banco não aceita o mesmo treino duas vezes)
export const fila = id => ler('rf-fila-' + id) || []
export async function enviaFila(id) {
  let n = 0; for (const p of fila(id)) { try { await ok(sb.rpc('finalizar_treino', { p })) } catch (e) { if (semRede(e)) break; console.error('treino recusado', e) } guardar('rf-fila-' + id, fila(id).filter(x => x.iniciado_em !== p.iniciado_em)); n++ } return n
}
// ---------- Conquistas
export function semanasSeguidas(T) { const S = new Set(T.map(t => maisDias(t.data, -diaSem(dt(t.data))))); let s = maisDias(hoje(), -diaSem()), n = 0; if (!S.has(s)) s = maisDias(s, -7); while (S.has(s)) { n++; s = maisDias(s, -7) } return n }
export function recordes(T) { const m = {}; for (const t of T) for (const e of t.treino_exercicios) if (e.carga > 0 && (!m[e.nome] || +e.carga > m[e.nome].c)) m[e.nome] = { c: +e.carga, d: t.data }; return m }
export const minutos = f => Math.round(f.ficha_exercicios.reduce((s, e) => s + e.series * (45 + (e.extra?.junto ? 0 : e.descanso)) + (/min/.test(e.repeticoes) ? parseInt(e.repeticoes) * 60 : 0) + (e.extra?.aq?.s || 0) * 60, 0) / 60 / 5) * 5 || 5
export const PERGUNTAS = [['coracao', 'Um médico já disse que você tem problema no coração?'], ['peito', 'Você sente dor no peito quando se exercita?'], ['repouso', 'Teve dor no peito parado, no último mês?'], ['tontura', 'Já desmaiou ou perde o equilíbrio por tontura?'], ['ossos', 'Sente dor ou desconforto em alguma articulação (joelho, ombro, coluna)?'], ['operou', 'Já fez alguma cirurgia?'], ['pressao', 'Toma remédio para pressão ou coração?'], ['gravidez', 'Está grávida ou teve bebê há menos de 6 meses?'], ['outro', 'Conhece outro motivo para não se exercitar agora?']]
// Quando marca, abre o campo para contar: [campo, pergunta, exemplo]
export const DETALHES = { ossos: [['ossos_onde', 'Em qual lugar e quando dói?', 'Joelho direito, ao agachar']], operou: [['operou_onde', 'Qual cirurgia e em que lugar?', 'Menisco do joelho esquerdo'], ['operou_tempo', 'Há quanto tempo?', '2 anos']] }
export const ESFORCO = ['Muito leve', 'Leve', 'No ponto', 'Pesado', 'Pesado demais']
