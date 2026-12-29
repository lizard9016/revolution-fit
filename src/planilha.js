// Planilha com tudo da academia: um arquivo de Excel (.xlsx) com uma aba para cada assunto, montado no próprio aparelho.
// Não entram conversas, fotos, anotações do personal nem respostas de saúde: no aplicativo o dono também não vê isso.
import { contato, dBR, DIA, ESFORCO, hoje, iso, maisDias, maisMeses, mes1, mesBR, ok, p2, sb, situacao, todos } from './lib'
import { extras } from './serie'
import { idade } from './calculo'

// ---------- O .xlsx é um .zip com páginas XML dentro
const TAB = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n })
const crc = b => { let c = -1; for (let i = 0; i < b.length; i++) c = TAB[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0 }
const aperta = async b => typeof CompressionStream === 'undefined' ? null : new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer())
// campos: [valor, quantos bytes], do menor para o maior
const bytes = L => { const v = new DataView(new ArrayBuffer(L.reduce((s, x) => s + x[1], 0))); let p = 0; for (const [n, t] of L) { t === 4 ? v.setUint32(p, n, true) : v.setUint16(p, n, true); p += t } return new Uint8Array(v.buffer) }
async function zip(arqs) {
  const enc = new TextEncoder(), corpo = [], indice = [], d = new Date(); let pos = 0, tam = 0
  const quando = [[d.getHours() << 11 | d.getMinutes() << 5 | d.getSeconds() >> 1, 2], [(d.getFullYear() - 1980) << 9 | (d.getMonth() + 1) << 5 | d.getDate(), 2]]
  for (const [nome, texto] of arqs) {
    const n = enc.encode(nome), cru = enc.encode(texto), ap = await aperta(cru), c = ap || cru
    const comum = [[20, 2], [0x0800, 2], [ap ? 8 : 0, 2], ...quando, [crc(cru), 4], [c.length, 4], [cru.length, 4], [n.length, 2], [0, 2]], topo = bytes([[0x04034b50, 4], ...comum])
    corpo.push(topo, n, c); indice.push(bytes([[0x02014b50, 4], [20, 2], ...comum, [0, 2], [0, 2], [0, 2], [0, 4], [pos, 4]]), n)
    pos += topo.length + n.length + c.length; tam += 46 + n.length
  }
  return new Blob([...corpo, ...indice, bytes([[0x06054b50, 4], [0, 2], [0, 2], [arqs.length, 2], [arqs.length, 2], [tam, 4], [pos, 4], [0, 2]])], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
}

// ---------- Páginas da planilha
const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', NS = 'http://schemas.openxmlformats.org/', M = NS + 'spreadsheetml/2006/main', R = NS + 'officeDocument/2006/relationships', PK = NS + 'package/2006/'
const TROCA = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }
const esc = s => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '').replace(/[&<>"]/g, c => TROCA[c])
const letra = n => { let s = ''; for (n++; n; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + (n - 1) % 26) + s; return s }
const serial = s => { const [a, m, d] = s.slice(0, 10).split('-').map(Number); return Date.UTC(a, m - 1, d) / 864e5 + 25569 }
// Estilos, na ordem do arquivo: texto, título (esquerda, meio, direita), data, dinheiro, número e texto longo
const ESTILO = { data: 4, real: 5, num: 6, misto: 6, longo: 7 }, TITULO = { data: 2, num: 2, misto: 2, real: 3 }
// abas: [{ nome, cab: [[título, largura, tipo]], linhas: [[valores]] }]; tipo: data, real, num, misto (número ou texto, como "10 min"), longo ou nada (texto)
export async function xlsx(abas) {
  const S = new Map(), txt = s => { s = String(s).slice(0, 32000); let i = S.get(s); if (i === undefined) S.set(s, i = S.size); return i }
  const cel = (v, ref, t) => {
    if (v == null || v === '') return ''
    if (t === 'data') return `<c r="${ref}" s="4"><v>${serial(v)}</v></c>`
    if ((t === 'real' || t === 'num' || t === 'misto') && Number.isFinite(+v)) return `<c r="${ref}" s="${ESTILO[t]}"><v>${+v}</v></c>`
    return `<c r="${ref}" s="${ESTILO[t] || 0}" t="s"><v>${txt(v)}</v></c>`
  }
  const folhas = abas.map(({ cab, linhas }, k) => {
    const L = cab.map((_, j) => letra(j)), P = [`${XML}<worksheet xmlns="${M}"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView${k ? '' : ' tabSelected="1"'} workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols>${cab.map((c, j) => `<col min="${j + 1}" max="${j + 1}" width="${c[1]}" customWidth="1"/>`).join('')}</cols><sheetData><row r="1" ht="22" customHeight="1">${cab.map((c, j) => `<c r="${L[j]}1" s="${TITULO[c[2]] || 1}" t="s"><v>${txt(c[0])}</v></c>`).join('')}</row>`]
    linhas.forEach((l, i) => { let s = `<row r="${i + 2}">`; for (let j = 0; j < cab.length; j++) s += cel(l[j], L[j] + (i + 2), cab[j][2]); P.push(s + '</row>') })
    P.push(`</sheetData>${linhas.length ? `<autoFilter ref="A1:${L[L.length - 1]}${linhas.length + 1}"/>` : ''}<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="landscape" fitToHeight="0"/></worksheet>`)
    return P.join('')
  })
  const estilos = `${XML}<styleSheet xmlns="${M}"><numFmts count="2"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/><numFmt numFmtId="165" formatCode="&quot;R$&quot;\\ #,##0.00"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF141414"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="8">${[[0, 0, 0, 'vertical="top"'], [0, 1, 2, 'vertical="center"'], [0, 1, 2, 'horizontal="center" vertical="center"'], [0, 1, 2, 'horizontal="right" vertical="center" indent="1"'], [164, 0, 0, 'horizontal="center" vertical="top"'], [165, 0, 0, 'horizontal="right" vertical="top" indent="1"'], [0, 0, 0, 'horizontal="center" vertical="top"'], [0, 0, 0, 'vertical="top" wrapText="1"']].map(([n, f, c, al]) => `<xf numFmtId="${n}" fontId="${f}" fillId="${c}" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyAlignment="1"><alignment ${al}/></xf>`).join('')}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`
  const rel = L => `${XML}<Relationships xmlns="${PK}relationships">${L.map(([t, para], i) => `<Relationship Id="rId${i + 1}" Type="${R}/${t}" Target="${para}"/>`).join('')}</Relationships>`, tipo = 'application/vnd.openxmlformats-officedocument.spreadsheetml.'
  return zip([
    ['[Content_Types].xml', `${XML}<Types xmlns="${PK}content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${tipo}sheet.main+xml"/>${abas.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${tipo}worksheet+xml"/>`).join('')}<Override PartName="/xl/styles.xml" ContentType="${tipo}styles+xml"/><Override PartName="/xl/sharedStrings.xml" ContentType="${tipo}sharedStrings+xml"/></Types>`],
    ['_rels/.rels', rel([['officeDocument', 'xl/workbook.xml']])],
    ['xl/workbook.xml', `${XML}<workbook xmlns="${M}" xmlns:r="${R}"><sheets>${abas.map((a, i) => `<sheet name="${esc(a.nome)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets><definedNames>${abas.map((a, i) => `<definedName name="_xlnm.Print_Titles" localSheetId="${i}">'${esc(a.nome)}'!$1:$1</definedName>`).join('')}</definedNames></workbook>`],
    ['xl/_rels/workbook.xml.rels', rel([...abas.map((_, i) => ['worksheet', `worksheets/sheet${i + 1}.xml`]), ['styles', 'styles.xml'], ['sharedStrings', 'sharedStrings.xml']])],
    ['xl/styles.xml', estilos],
    ...folhas.map((f, i) => [`xl/worksheets/sheet${i + 1}.xml`, f]),
    ['xl/sharedStrings.xml', `${XML}<sst xmlns="${M}" uniqueCount="${S.size}">${[...S.keys()].map(s => `<si><t${/^\s|\s$|\n/.test(s) ? ' xml:space="preserve"' : ''}>${esc(s)}</t></si>`).join('')}</sst>`],
  ])
}

// ---------- O que vai em cada aba
const FORA = 'Conversas, fotos, anotações do personal e respostas de saúde não entram, porque são particulares do aluno.'
// Os treinos vêm mês a mês, três meses por vez: a academia cheia passa de 40 mil treinos por ano
async function treinos() {
  const um = await ok(sb.from('treinos').select('data').order('data').limit(1)); if (!um.length) return []
  const M = []; for (let m = mes1(um[0].data); m <= hoje(); m = maisMeses(m, 1)) M.push(m)
  const L = Array(M.length); let i = 0; const pega = async () => { while (i < M.length) { const k = i++; L[k] = await ok(sb.rpc('planilha_treinos', { p_de: M[k], p_ate: maisDias(maisMeses(M[k], 1), -1) })) } }
  await Promise.all([pega(), pega(), pega()]); return L.flat()
}
export async function montaPlanilha(eu) {
  const [U, A, C, P, D, F, T, G, V] = await Promise.all([
    todos(() => sb.from('perfis').select('*').order('nome').order('id')), todos(() => sb.from('alunos').select('*').order('id')), ok(sb.from('personais').select('*')),
    todos(() => sb.from('pagamentos').select('*').order('data').order('id')), todos(() => sb.from('despesas').select('*').order('data').order('id')),
    todos(() => sb.from('fichas').select('*, ficha_exercicios(*, exercicios(nome))').order('id'), 500), treinos(), ok(sb.rpc('planilha_cargas')),
    todos(() => sb.from('avaliacoes').select('*').order('data').order('id'))])
  const p = new Map(U.map(u => [u.id, u])), nome = id => p.get(id)?.nome || '', a = new Map(A.map(x => [x.id, x])), c = new Map(C.map(x => [x.id, x])), sit = x => x ? 'Ativo' : 'Inativo'
  const conta = {}; for (const [data, id] of T) { const k = conta[id] ??= { n: 0 }; k.n++; k.u = data } // os treinos já vêm em ordem de data
  const pagos = {}; for (const x of P) (pagos[x.aluno_id] ??= []).push(x)
  const porNome = (x, y) => nome(x.aluno_id).localeCompare(nome(y.aluno_id))
  const alunos = U.filter(u => u.papel === 'aluno').map(u => { const x = a.get(u.id) || {}, s = x.id ? situacao({ ...x, ativo: u.ativo }, pagos[u.id] || []) : {}, k = conta[u.id] || { n: 0 }
    return [u.nome, sit(u.ativo), u.telefone, u.email, u.endereco, x.nascimento, x.nascimento && idade(x.nascimento), x.objetivo, nome(x.personal_id), x.plano, +x.valor || null, +x.valor ? x.dia_vencimento : null, s.t || '', s.v || null, x.entrou_em, k.u, k.n] })
  const abas = [
    { nome: 'Alunos', cab: [['Nome', 30], ['Situação', 10], ['Telefone', 17], ['E-mail', 30], ['Endereço', 34], ['Nascimento', 12, 'data'], ['Idade', 7, 'num'], ['Objetivo', 24], ['Personal', 24], ['Plano', 11], ['Valor', 12, 'real'], ['Vence dia', 10, 'num'], ['Mensalidade', 18], ['Em aberto', 12, 'real'], ['Entrou em', 12, 'data'], ['Último treino', 13, 'data'], ['Treinos feitos', 14, 'num']], linhas: alunos },
    { nome: 'Pagamentos', cab: [['Data', 12, 'data'], ['Aluno', 30], ['Mês pago', 20], ['Meses', 8, 'num'], ['Forma', 14], ['Valor', 13, 'real']], linhas: P.map(x => [x.data, x.nome, mesBR(x.mes), x.meses, x.forma, x.valor]) },
    { nome: 'Despesas', cab: [['Data', 12, 'data'], ['Descrição', 40], ['Valor', 13, 'real']], linhas: D.map(x => [x.data, x.descricao, x.valor]) },
    { nome: 'Fichas', cab: [['Aluno', 30], ['Treino', 22], ['Dias', 18], ['Em uso', 8], ['Início', 12, 'data'], ['Revisão', 12, 'data'], ['Ordem', 7, 'num'], ['Exercício', 34], ['Séries', 7, 'num'], ['Repetições', 11, 'misto'], ['Carga (kg)', 10, 'num'], ['Descanso (s)', 12, 'num'], ['Observações', 40, 'longo']],
      linhas: F.sort((x, y) => porNome(x, y) || y.ativa - x.ativa || x.nome.localeCompare(y.nome)).flatMap(f => { const L = [...f.ficha_exercicios].sort((x, y) => x.ordem - y.ordem), ini = [nome(f.aluno_id), f.nome, f.dias.map(d => DIA[d]).join(', '), f.ativa ? 'Sim' : 'Não', f.inicio, f.revisao]; return L.length ? L.map((e, i) => [...ini, i + 1, e.exercicios?.nome, e.series, e.repeticoes, e.carga, e.descanso, [...extras(e.extra), e.observacao].filter(Boolean).join('. ')]) : [ini] }) },
    { nome: 'Treinos', cab: [['Data', 12, 'data'], ['Aluno', 30], ['Treino', 22], ['Minutos', 9, 'num'], ['Esforço', 14], ['O que fez', 90, 'longo'], ['Comentário do aluno', 40, 'longo']], linhas: T.map(([data, id, treino, min, esf, fez, com]) => [data, nome(id), treino, min, ESFORCO[esf - 1], fez, com]) },
    { nome: 'Cargas', cab: [['Aluno', 30], ['Exercício', 34], ['Vezes', 8, 'num'], ['Primeira (kg)', 13, 'num'], ['Última (kg)', 12, 'num'], ['Maior (kg)', 12, 'num'], ['Última vez', 12, 'data']], linhas: G.map(([id, ...l]) => [nome(id), ...l]).sort((x, y) => x[0].localeCompare(y[0]) || x[1].localeCompare(y[1])) },
    { nome: 'Avaliações', cab: [['Data', 12, 'data'], ['Aluno', 30], ['Peso (kg)', 10, 'num'], ['Altura (m)', 10, 'num'], ['Gordura (%)', 11, 'num'], ['Cintura (cm)', 12, 'num'], ['Quadril (cm)', 12, 'num'], ['Braço (cm)', 11, 'num'], ['Coxa (cm)', 10, 'num'], ['Observações', 44, 'longo']], linhas: V.map(v => [v.data, nome(v.aluno_id), v.peso, v.altura, v.gordura, v.cintura, v.quadril, v.braco, v.coxa, v.texto]) },
    { nome: 'Equipe', cab: [['Nome', 30], ['Função', 12], ['Situação', 10], ['Telefone', 17], ['E-mail ou usuário', 30], ['CREF', 16], ['Especialidade', 28]], linhas: U.filter(u => u.papel !== 'aluno').map(u => [u.nome, u.papel === 'dono' ? 'Dono' : 'Personal', sit(u.ativo), u.telefone, contato(u), c.get(u.id)?.cref, c.get(u.id)?.especialidade]) },
  ]
  const agora = new Date(), total = { alunos: alunos.length, pagamentos: P.length, treinos: T.length }
  abas.push({ nome: 'Sobre', cab: [['Sobre esta cópia', 30], ['', 70, 'longo']], linhas: [['Academia', eu.academia.nome], ['Feita em', `${dBR(iso(agora))} às ${p2(agora.getHours())}:${p2(agora.getMinutes())}`], ['Baixada por', eu.nome], ['Alunos', total.alunos], ['Pagamentos', P.length], ['Despesas', D.length], ['Treinos feitos', total.treinos], ['O que não entra', FORA]] })
  return { blob: await xlsx(abas), nome: `Revolution_Fit_${iso(agora)}.xlsx`, total }
}
