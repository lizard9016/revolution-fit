// Contas do formulário: homem ou mulher pelo nome, IMC, calorias, cardápio de exemplo e sugestão de treino. Tudo roda no aparelho, sem custo.
const semAc = s => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

// ---------- Homem ou mulher pelo primeiro nome. É só um palpite: a pessoa confirma ----------
const ELAS = new Set('alice aline alicia arlete beatriz berenice carmen carol caroline charlotte clarice cleide cleonice conceicao cristal dagmar daiane deise denise dolores doris dulce edileide edilene eliane elis elisabete elizabeth elizabete ellen elke emily ester esther eunice evelin evelyn eveline fatima francielle gabriele gabrielle gabrieli geisy gisele giselle gleice graziele helen heloise hellen iasmin ingrid iris irene isabel isabele isabelle isis ivone ivete jaqueline janete jane janaine jasmin jennifer jenifer jessica josiane joyce judite judith julie juliane karen karine karol kamile kamily kelly keli ketlyn lais lauren leide leonor lilian liliane lis lizandre lourdes luane luciene luiziane lurdes mabel madalene maite margarete margareth marilene mariane marlene marli marly mercedes meire michele michelle michelli milene miriam mirian monique nadir nataly natalie natali nicole nicolly noemi odete penelope priscile rachel raquel rayane regiane rejane rosane rose roseli rosemary rosilene rosimeire rute ruth samile sara sarah simone sirlei sirlene solange sophie stefany stephanie stephany sueli suely suelen suellen tais tatiane thais thayane valdirene vanusa viviane vivian yasmin yasmim yohane zuleide'.split(' '))
const ELES = new Set('luca noa jonata juca joshua nikita akira elia josua costa garcia batista ubirata jose felipe filipe andre alexandre henrique jorge vicente guilherme wallace dante davi jaime joaquim valdemar oscar cesar igor edgar gaspar itamar osmar gilmar omar neimar junior rui luiz luis lucas mateus matheus thomas tomas marcos vinicius moises douglas carlos domingos elias isaias jonas josias messias nicolas zacarias silas arthur artur heitor vitor victor'.split(' '))
const NINGUEM = new Set('ariel alex alexis darci darcy iraci juraci juracy jaci jacy valdeci cris duda gabi rafa sam kim noah ali eli nair lindomar jo dani lu mica andrea zeli eloi sasha yuri remy sidnei claudenir jucimar rosimar edimar'.split(' '))
export function adivinha(nome) { // 'f', 'm' ou '' quando o nome serve para os dois
  const n = semAc(nome).trim().split(/[\s-]+/)[0].replace(/[^a-z]/g, ''); if (!n) return ''
  if (n === 'yuri' || n === 'iuri' || n === 'sidnei' || n === 'eloi' || n === 'noah') return 'm'
  if (NINGUEM.has(n)) return ''; if (/ã$/i.test(nome.trim().split(/\s+/)[0].normalize('NFC')) || ELES.has(n)) return 'm'; if (ELAS.has(n)) return 'f'
  if (/a$/.test(n) || /(iane|ielle|iely|ielly|elly|ele|elle|ene|ine|yne|ice|ete|eth|lyn|ise|ayne|any|nes)$/.test(n)) return 'f'
  return /(o|os|on|or|ar|er|ir|us|as|el|il|ul|al|im|ao|an|en|in|son|ton|ei|i|ck|ph|d|z|u|r|l|s|n|m|t|e|y)$/.test(n) ? 'm' : ''
}

// ---------- Corpo e calorias ----------
export const OBJ = { massa: 'Ganhar massa', emagrecer: 'Perder peso', recomp: 'Perder gordura e ganhar massa', manter: 'Manter o peso e a saúde' }
export const NIVEL = { ini: 'Estou começando', med: 'Treino há mais de 6 meses', av: 'Treino há mais de 2 anos' }
export const ROTINA = { sentado: 'Passo o dia sentado', pe: 'Fico em pé ou ando bastante', pesado: 'Faço trabalho pesado' }
export const FOCO = { nenhum: 'Corpo todo por igual', pernas: 'Pernas e glúteos', peito: 'Peito', costas: 'Costas', bracos: 'Braços', abdomen: 'Abdômen' }
export const COMIDA = { tudo: 'Como de tudo', ovolacto: 'Não como carne', vegano: 'Nada de origem animal' }
export const NAO = { leite: 'Leite', gluten: 'Glúten', ovo: 'Ovo', peixe: 'Peixe', amendoim: 'Amendoim' }
export const idade = (n, h = new Date()) => { if (!n) return null; const [a, m, d] = n.slice(0, 10).split('-').map(Number); return h.getFullYear() - a - (h.getMonth() + 1 < m || (h.getMonth() + 1 === m && h.getDate() < d) ? 1 : 0) }
export const imc = (peso, alt) => peso / alt / alt
const FAIXAS = [[18.5, 'Abaixo do peso'], [25, 'Peso adequado'], [30, 'Sobrepeso'], [35, 'Obesidade grau 1'], [40, 'Obesidade grau 2'], [999, 'Obesidade grau 3']]
const IDOSO = [[22, 'Abaixo do peso'], [27.0001, 'Peso adequado'], [999, 'Acima do peso']] // a partir dos 60 anos a faixa usada no Brasil é outra
export const faixaImc = (v, id = 30) => (id >= 60 ? IDOSO : FAIXAS).find(f => v < f[0])[1]
// Fórmula de Mifflin-St Jeor. Devolve { imc, faixa, kcal, ... } ou { imc, motivo } quando a conta não deve ser feita pelo aplicativo
export function conta({ sexo, nascimento, altura, peso, objetivo, rotina, dias, cuidado }) {
  const id = idade(nascimento), i = imc(peso, altura), r = { imc: i, faixa: id >= 20 ? faixaImc(i, id) : null, idade: id }
  if (id == null || id < 18) return { ...r, motivo: 'menor' }
  if (cuidado) return { ...r, motivo: 'cuidado' }
  if (i < 18.5) return { ...r, motivo: 'baixo' }
  const base = 10 * peso + 625 * altura - 5 * id + (sexo === 'f' ? -161 : 5), fator = Math.min(1.9, (dias >= 6 ? 1.6 : dias >= 4 ? 1.5 : 1.4) + { sentado: 0, pe: .12, pesado: .25 }[rotina]), gasto = base * fator
  let obj = objetivo, aviso = ''; if (i < (id >= 60 ? 23 : 20) && (obj === 'emagrecer' || obj === 'recomp')) { obj = 'manter'; aviso = 'limite' }
  const alvo = { massa: gasto * 1.1, emagrecer: gasto - Math.min(500, gasto * .2), recomp: gasto * .9, manter: gasto }[obj], piso = Math.max(base, sexo === 'f' ? 1200 : 1500), kcal = Math.round(Math.max(alvo, piso) / 50) * 50
  const pr = Math.min(peso, 25 * altura * altura), prot = Math.round(pr * { massa: 2, emagrecer: 2, recomp: 2, manter: 1.6 }[obj] / 5) * 5, gord = Math.round(kcal * .28 / 9 / 5) * 5, carb = Math.round((kcal - prot * 4 - gord * 9) / 4 / 5) * 5
  return { ...r, base: Math.round(base), gasto: Math.round(gasto / 50) * 50, kcal, prot, gord, carb, agua: Math.round(peso * 35 / 250) / 4, aviso }
}

// ---------- Cardápio de exemplo ----------
// alimento: [nome, kcal, proteína, carboidrato, gordura em 100 g, o que contém, unidade, gramas da unidade]
const A = {
  arroz: ['Arroz', 128, 2.5, 28.1, .2, '', 'colher de servir', 45], feijao: ['Feijão', 76, 4.8, 13.6, .5, '', 'concha', 100], lentilha: ['Lentilha', 93, 6.3, 16.3, .5, '', 'concha', 100], grao: ['Grão-de-bico cozido', 164, 8.9, 27, 2.6, '', 'colher de servir', 40],
  frango: ['Peito de frango grelhado', 159, 32, 0, 2.5, 'carne'], carne: ['Patinho moído ou grelhado', 219, 35.9, 0, 7.3, 'carne'], peixe: ['Tilápia grelhada', 128, 26, 0, 2.7, 'carne peixe'], atum: ['Atum em água', 116, 26, 0, 1, 'carne peixe'], ovo: ['Ovo', 146, 13.3, .6, 9.5, 'ovo animal', 'ovo', 50],
  tofu: ['Tofu firme', 120, 13, 3, 7, ''], soja: ['Proteína de soja (peso seco)', 336, 50, 30, 1.5, ''], batata: ['Batata-doce cozida', 77, .6, 18.4, .1, ''], mandioca: ['Mandioca cozida', 125, .6, 30.1, .3, ''], macarrao: ['Macarrão cozido', 140, 5, 28, .9, 'gluten', 'pegador', 60],
  pao: ['Pão francês', 300, 8, 58.6, 3.1, 'gluten', 'pão', 50], tapioca: ['Goma de tapioca', 240, 0, 60, 0, '', 'colher de sopa', 20], cuscuz: ['Cuscuz de milho', 113, 2.2, 25.3, .7, '', 'fatia', 100], aveia: ['Aveia', 394, 13.9, 66.6, 8.5, 'gluten', 'colher de sopa', 15],
  banana: ['Banana', 98, 1.3, 26, .1, '', 'banana', 75], maca: ['Maçã', 56, .3, 15.2, 0, '', 'maçã', 130], leite: ['Leite semidesnatado', 47, 3.3, 4.9, 1.6, 'leite animal', 'copo', 200], iogurte: ['Iogurte natural', 51, 4.1, 5, 1.9, 'leite animal', 'pote', 170], queijo: ['Queijo minas', 264, 17.4, 3.2, 20.2, 'leite animal', 'fatia', 30], bsoja: ['Bebida de soja', 45, 3.2, 3.5, 1.8, '', 'copo', 200],
  pasta: ['Pasta de amendoim', 590, 25, 20, 50, 'amendoim', 'colher de sopa', 15], salada: ['Salada e legumes à vontade', 25, 1.3, 5, .2, ''], azeite: ['Azeite', 884, 0, 0, 100, '', 'colher de sopa', 8],
}
const NOMES = { colher: 'colheres', 'colher de servir': 'colheres de servir', 'colher de sopa': 'colheres de sopa', concha: 'conchas', pegador: 'pegadores', ovo: 'ovos', pão: 'pães', fatia: 'fatias', banana: 'bananas', maçã: 'maçãs', copo: 'copos', pote: 'potes' }
// p = ajusta a proteína, c = ajusta a energia, número = quantidade fixa em gramas
const R = {
  cafe: [['Pão com ovo e fruta', 'pao c', 'ovo p', 'banana 75', 'leite 200'], ['Iogurte com aveia e banana', 'iogurte p', 'aveia c', 'banana 75'], ['Cuscuz com ovo', 'cuscuz c', 'ovo p', 'maca 130'], ['Tapioca com queijo', 'tapioca c', 'queijo p', 'banana 75'], ['Tapioca com frango', 'tapioca c', 'frango p', 'maca 130'], ['Aveia com pasta de amendoim', 'aveia c', 'bsoja p', 'banana 75', 'pasta 15'], ['Pão com tofu mexido', 'pao c', 'tofu p', 'maca 130'], ['Cuscuz com tofu', 'cuscuz c', 'tofu p', 'banana 75']],
  almoco: [['Arroz, feijão e frango', 'arroz c', 'feijao 100', 'frango p', 'salada 100', 'azeite 8'], ['Batata-doce com carne', 'batata c', 'feijao 100', 'carne p', 'salada 100', 'azeite 4'], ['Macarrão com carne moída', 'macarrao c', 'carne p', 'salada 100', 'azeite 8'], ['Arroz, lentilha e peixe', 'arroz c', 'lentilha 100', 'peixe p', 'salada 100', 'azeite 8'], ['Mandioca com frango', 'mandioca c', 'feijao 100', 'frango p', 'salada 100', 'azeite 8'], ['Arroz, feijão e omelete', 'arroz c', 'feijao 150', 'ovo p', 'salada 100'], ['Arroz, feijão e tofu', 'arroz c', 'feijao 150', 'tofu p', 'salada 100'], ['Arroz, grão-de-bico e soja', 'arroz c', 'grao 80', 'soja p', 'salada 100', 'azeite 8'], ['Macarrão com soja ao molho', 'macarrao c', 'soja p', 'salada 100', 'azeite 8']],
  lanche: [['Sanduíche de frango', 'pao c', 'frango p', 'salada 50'], ['Iogurte, aveia e fruta', 'iogurte p', 'aveia c', 'maca 130'], ['Tapioca com ovo', 'tapioca c', 'ovo p'], ['Sanduíche de atum', 'pao c', 'atum p', 'salada 50'], ['Vitamina de banana com aveia', 'leite p', 'aveia c', 'banana 75'], ['Vitamina de soja com aveia', 'bsoja p', 'aveia c', 'banana 75'], ['Banana com pasta de amendoim', 'banana c', 'bsoja p', 'pasta 15'], ['Tapioca com tofu', 'tapioca c', 'tofu p', 'maca 130']],
}
const REF = [['cafe', 'Café da manhã', .25], ['almoco', 'Almoço', .32], ['lanche', 'Lanche da tarde', .15], ['almoco', 'Jantar', .28]], REF5 = [['cafe', 'Café da manhã', .22], ['almoco', 'Almoço', .27], ['lanche', 'Lanche da tarde', .15], ['almoco', 'Jantar', .24], ['lanche', 'Ceia', .12]]
const TETO = { ovo: 200, pao: 200, iogurte: 510, leite: 400, bsoja: 500, queijo: 90, banana: 225, aveia: 120, tapioca: 160, cuscuz: 400, frango: 250, carne: 220, peixe: 280, atum: 200, tofu: 300, soja: 80, arroz: 540, batata: 600, mandioca: 450, macarrao: 480 }, PASSO = { ovo: 50, pao: 25, banana: 75, iogurte: 85, leite: 100, bsoja: 100, queijo: 15, tapioca: 20, aveia: 15 }
const soma4 = (I, k) => I.reduce((s, x) => s + A[x.a][k] * x.g / 100, 0)
function porcoes([nome, ...I], kcal, prot) {
  I = I.map(x => { const [a, t] = x.split(' '); return { a, t: isNaN(t) ? t : 'f', g: isNaN(t) ? 0 : +t } }); const p = I.find(x => x.t === 'p'), c = I.find(x => x.t === 'c'), fx = I.filter(x => x.t === 'f'), K = kcal - soma4(fx, 1), Q = prot - soma4(fx, 2), [, kp, pp] = A[p.a], [, kc, pc] = A[c.a]
  const cab = (x, v) => { const s = PASSO[x.a] || 10; return Math.min(TETO[x.a], Math.max(s === 10 ? 20 : s, Math.round(v / s) * s)) }, det = (pp * kc - pc * kp) / 100
  p.g = cab(p, (Q * kc - pc * K) / det); c.g = cab(c, (K - kp * p.g / 100) / kc * 100); const f2 = K - kp * p.g / 100 - kc * c.g / 100; if (Math.abs(f2) > 40) p.g = cab(p, p.g + Math.max(-p.g * .35, Math.min(p.g * .35, f2 / kp * 100)))
  return { nome, itens: I.map(x => ({ nome: A[x.a][0], g: x.g, med: medida(x) })), kcal: Math.round(soma4(I, 1)), prot: Math.round(soma4(I, 2)), carb: Math.round(soma4(I, 3)), gord: Math.round(soma4(I, 4)) }
}
const medida = ({ a, g }) => { const [, , , , , , u, gu] = A[a]; if (a === 'salada') return ''; const liq = /leite|bsoja/.test(a) ? ' ml' : ' g'; if (!u) return g + liq; const n = Math.round(g / gu * 2) / 2 || .5, i = Math.floor(n), fem = /^(colher|concha|fatia|banana|maçã)/.test(u), meio = fem ? 'meia' : 'meio'; return `${n === .5 ? `${meio} ${u}` : `${i} ${i >= 2 ? NOMES[u] : u}${n % 1 ? ' e ' + meio : ''}`}${a === 'ovo' || a === 'banana' || a === 'maca' ? '' : ` (${g}${liq})`}` }
export const opcoes = (t, comida, nao = []) => R[t].filter(r => r.slice(1).every(x => { const c = A[x.split(' ')[0]][5].split(' '); return !(comida !== 'tudo' && c.includes('carne')) && !(comida === 'vegano' && c.includes('animal')) && !nao.some(n => c.includes(n)) }))
// Um dia de exemplo para a faixa de energia. `vez` muda a opção de cada refeição
export function cardapio({ kcal, prot }, comida, nao, vez = []) {
  const L = (kcal > 2600 ? REF5 : REF).map(([t, nome, f], i) => { const O = opcoes(t, comida, nao); if (!O.length) return { nome, n: 0 }; const ini = i === 3 && O.length > 3 ? 2 : i === 4 ? 1 : 0; return { nome, n: O.length, ...{ prato: porcoes(O[(ini + (vez[i] || 0)) % O.length], kcal * f, prot * f) } } })
  const S = k => L.reduce((s, r) => s + (r.prato?.[k] || 0), 0); return { refeicoes: L, kcal: S('kcal'), prot: S('prot'), carb: S('carb'), gord: S('gord') }
}

// ---------- Sugestão de treino ----------
const V = { quad: ['leg_press', 'agachamento'], quad2: ['cadeira_extensora', 'leg_press'], quad3: ['cadeira_extensora', 'cadeira_extensora'], post: ['mesa_flexora', 'stiff'], post2: ['cadeira_flexora', 'mesa_flexora'], glut: ['cadeira_abdutora', 'elevacao_pelvica'], glut2: ['gluteo_coice', 'bulgaro'], adu: ['cadeira_adutora', 'cadeira_adutora'], pant: ['panturrilha', 'panturrilha'], peito: ['supino_halteres', 'supino_reto'], peito2: ['crucifixo', 'supino_inclinado'], peito3: ['crucifixo', 'crossover'], costas: ['puxada_frente', 'puxada_frente'], costas2: ['remada_baixa', 'remada_curvada'], costas3: ['pulldown', 'remada_unilateral'], face: ['face_pull', 'face_pull'], ombro: ['elevacao_lateral', 'desenvolvimento'], ombro2: ['desenvolvimento', 'elevacao_lateral'], bi: ['rosca_direta', 'rosca_direta'], bi2: ['rosca_martelo', 'rosca_martelo'], tri: ['triceps_polia', 'triceps_polia'], tri2: ['triceps_frances', 'triceps_testa'], abd: ['abdominal', 'abdominal'], abd2: ['prancha', 'prancha'], abd3: ['infra', 'infra'] }
const D = { fa: ['Pernas, Peito, Costas', 'quad peito costas ombro tri abd'], fb: ['Pernas, Costas, Peito', 'post costas2 peito2 glut bi abd2'], fc: ['Pernas, Ombros, Costas', 'quad2 ombro2 costas3 glut2 pant abd3'], su1: ['Peito, Costas, Ombros', 'peito costas ombro bi tri'], in1: ['Pernas, Glúteos, Abdômen', 'quad post glut pant abd'], su2: ['Costas, Peito, Braços', 'costas2 peito2 ombro2 bi2 tri2'], in2: ['Pernas, Glúteos, Abdômen', 'quad2 post2 glut2 adu abd2'], emp: ['Peito, Ombros, Tríceps', 'peito peito2 ombro ombro2 tri'], pux: ['Costas, Bíceps', 'costas costas2 costas3 face bi bi2'], per: ['Pernas, Glúteos, Abdômen', 'quad quad3 post glut pant abd2'] }
const FOCOS = { pernas: ['glut', 'glut2', 'quad3', 'post2'], peito: ['peito3', 'peito2'], costas: ['costas3', 'costas2'], bracos: ['bi2', 'tri2'], abdomen: ['abd3', 'abd2'] }, COMBINA = { pernas: /^(f|in|per)/, peito: /^(f|su|emp)/, costas: /^(f|su|pux)/, bracos: /^(f|su|emp|pux)/, abdomen: /./ }
const COMPOSTO = ['leg_press', 'agachamento', 'stiff', 'elevacao_pelvica', 'bulgaro', 'supino_halteres', 'supino_reto', 'supino_inclinado', 'supino_inclinado_smith', 'puxada_frente', 'remada_baixa', 'remada_curvada', 'desenvolvimento'], BARRA = ['agachamento', 'supino_reto', 'stiff', 'remada_curvada', 'elevacao_pelvica']
export function sugere({ objetivo, nivel, dias, foco }) {
  const ini = nivel === 'ini', n = ini ? Math.min(dias, 4) : dias, S = { 2: ['fa', 'fb'], 3: ini || objetivo !== 'massa' ? ['fa', 'fb', 'fc'] : ['emp', 'pux', 'per'], 4: ['su1', 'in1', 'su2', 'in2'], 5: ['emp', 'pux', 'per', 'su2', 'in2'], 6: ['emp', 'pux', 'per', 'su1', 'in2', 'su2'] }[n], W = { 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 3, 4], 6: [0, 1, 2, 3, 4, 5] }[n]
  const [s0, r0, d0] = { massa: [ini ? 3 : 4, '10', 90], emagrecer: [3, '15', 45], recomp: [3, '12', 60], manter: [3, '12', 60] }[objetivo], cardio = { emagrecer: 20, recomp: 15, manter: 10 }[objetivo]
  return S.map((k, i) => {
    const L = D[k][1].split(' '); if (FOCOS[foco] && COMBINA[foco].test(k)) { const x = FOCOS[foco].filter(y => !L.includes(y)).slice(0, n <= 3 ? 1 : 2); if (L.length + x.length > 7) L.splice(-1, 1); L.splice(foco === 'abdomen' ? L.length : 1, 0, ...x) }
    const ex = [...new Set(L.map(x => V[x][ini ? 0 : 1]))].map((a, j) => { const comp = COMPOSTO.includes(a), ab = /abdominal|infra|panturrilha/.test(a); return { animacao: a, series: comp ? s0 : 3, repeticoes: a === 'prancha' ? (ini ? '20 s' : '40 s') : ab ? '15' : r0, descanso: ab || a === 'prancha' ? 45 : comp ? d0 : Math.min(d0, 60), extra: j === 0 ? { aq: { s: 2, r: '15', c: BARRA.includes(a) ? 'só a barra' : 'bem leve' } } : {} } })
    if (cardio) ex.push({ animacao: ['esteira', 'bicicleta', 'eliptico'][i % 3], series: 1, repeticoes: cardio + ' min', descanso: 0, extra: {} })
    return { nome: 'Treino ' + 'ABCDEF'[i], grupos: D[k][0].replace('Braços', 'Bíceps, Tríceps'), dias: [W[i]], exercicios: ex }
  })
}
