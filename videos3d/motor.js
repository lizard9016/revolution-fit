// Desenha o boneco sem rosto. Cada exercício tem a posição inicial (a) e a final (b);
// o motor calcula cotovelos e joelhos e desenha qualquer instante entre as duas.
const L = { tr: 58, br: 32, an: 32, co: 44, ca: 44, pe: 15 }
const R = Math.PI / 180
const pol = (p, g, d) => [p[0] + Math.cos(g * R) * d, p[1] + Math.sin(g * R) * d]
const n1 = v => Math.round(v * 10) / 10

export function dobra(p, q, l1, l2, s) {
  const dx = q[0] - p[0], dy = q[1] - p[1]
  const d = Math.min(Math.max(Math.hypot(dx, dy), 1), l1 + l2 - 0.2)
  const base = Math.atan2(dy, dx) / R
  const c = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)
  const j = pol(p, base + s * (Math.acos(Math.min(1, Math.max(-1, c))) / R), l1)
  return [j, pol(p, base, d)]
}
const mix = (a, b, t) =>
  Array.isArray(a) ? a.map((v, i) => mix(v, b[i], t)) : typeof a === 'number' ? a + (b - a) * t : a
export function pose(s, t) {
  if (s.fn) return s.fn(t)
  const a = s.a, b = { ...s.a, ...s.b }, o = {}
  for (const k in a) o[k] = mix(a[k], b[k], t)
  return o
}

const PELE = '#d9d9d9', LONGE = '#8a8a8a', AÇO = '#707070', ESTOFADO = '#3b3b3b', COR = '#ff6a00'
const osso = (p, q, r1, r2, c, borda) => {
  const g = Math.atan2(q[1] - p[1], q[0] - p[0]) / R
  const A = pol(p, g - 90, r1), B = pol(q, g - 90, r2), C = pol(q, g + 90, r2), D = pol(p, g + 90, r1)
  const f = x => n1(x[0]) + ' ' + n1(x[1])
  return `<path d="M${f(A)}L${f(B)}A${r2} ${r2} 0 0 1 ${f(C)}L${f(D)}A${r1} ${r1} 0 0 1 ${f(A)}Z" fill="${c}"${borda ? ' stroke="#191919" stroke-width="1.6"' : ''}/>`
}
const bola = (p, r, c, x = '') => `<circle cx="${n1(p[0])}" cy="${n1(p[1])}" r="${r}" fill="${c}" ${x}/>`
const linha = (p, q, w, c, cap = 'round') =>
  `<line x1="${n1(p[0])}" y1="${n1(p[1])}" x2="${n1(q[0])}" y2="${n1(q[1])}" stroke="${c}" stroke-width="${w}" stroke-linecap="${cap}"/>`
// músculo: elipse deitada sobre o segmento, deslocada para um dos lados
const musc = (p, q, f, lado, comp, larg) => {
  const g = Math.atan2(q[1] - p[1], q[0] - p[0]) / R
  const m = pol([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f], g + 90, lado)
  return `<ellipse cx="${n1(m[0])}" cy="${n1(m[1])}" rx="${comp}" ry="${larg}" fill="${COR}" transform="rotate(${n1(g)} ${n1(m[0])} ${n1(m[1])})"/>`
}
const haltere = (p, g) => {
  const a = pol(p, g, 9), b = pol(p, g, -9)
  return linha(a, b, 4, '#9a9a9a') + linha(pol(p, g, 7), pol(p, g, 12), 13, AÇO, 'butt') + linha(pol(p, g, -7), pol(p, g, -12), 13, AÇO, 'butt')
}
const anilha = p => bola(p, 17, AÇO, 'stroke="#777" stroke-width="2"') + bola(p, 4, '#bbb')
const fixos = s => (s.s || []).map(x =>
  x.pad ? linha(x.pad.slice(0, 2), x.pad.slice(2), 11, ESTOFADO) : linha(x.fer.slice(0, 2), x.fer.slice(2), x.w || 5, AÇO)).join('')

function lado(s, o) {
  const m = new Set(s.m), q = o.h, om = pol(q, o.t, L.tr), cab = pol(om, o.cb ?? o.t, 24)
  const braco = (arm, hand, hs, e) => {
    if (hs) hand = [om[0] + hs[0], om[1] + hs[1]]
    if (arm) { const c = pol(om, arm[0], L.br); return [c, pol(c, arm[1], L.an)] }
    return dobra(om, hand, L.br, L.an, e ?? 1)
  }
  const perna = (leg, foot, k) => {
    if (leg) { const j = pol(q, leg[0], L.co); return [j, pol(j, leg[1], L.ca)] }
    return dobra(q, foot, L.co, L.ca, k ?? -1)
  }
  const [c1, m1] = braco(o.arm, o.hand, o.hs, o.e)
  const [c2, m2] = o.arm2 || o.hand2 ? braco(o.arm2, o.hand2, null, o.e2 ?? o.e) : [c1, m1]
  const [j1, t1] = perna(o.leg, o.foot, o.k)
  const [j2, t2] = o.leg2 || o.foot2 ? perna(o.leg2, o.foot2, o.k2 ?? o.k) : [j1, t1]
  const p1 = pol(t1, o.ft ?? 5, L.pe), p2 = pol(t2, o.ft2 ?? o.ft ?? 5, L.pe)
  const desl = p => [p[0] + 4, p[1] - 2]
  let x = fixos(s)
  const tem = k => s.p?.find(z => z.t === k)
  const cabo = tem('cabo')
  if (cabo) x += linha(cabo.de, m1, 2, '#9a9a9a')
  // lado de lá
  x += osso(desl(q), desl(j2), 10, 7.5, LONGE) + osso(desl(j2), desl(t2), 7, 4.5, LONGE) + osso(desl(t2), desl(p2), 4.5, 3.5, LONGE)
  x += osso(desl(om), desl(c2), 7, 5.5, LONGE) + osso(desl(c2), desl(m2), 5.5, 4, LONGE)
  if (tem('db') && (o.arm2 || o.hand2) && !tem('db').so1) x += haltere(desl(m2), tem('db').g ?? 0)
  // tronco e cabeça
  x += osso(om, pol(om, o.cb ?? o.t, 14), 5.5, 5, PELE) + bola(cab, 12, PELE)
  x += osso(q, om, 12, 13.5, PELE)
  if (m.has('gluteo')) x += musc(q, om, -0.02, -6, 9, 6.5)
  if (m.has('lombar')) x += musc(q, om, 0.27, -8, 11, 4)
  if (m.has('abdomen')) x += musc(q, om, 0.36, 7, 17, 4.5)
  if (m.has('costas')) x += musc(q, om, 0.68, -7.5, 17, 5.5)
  if (m.has('trapezio')) x += musc(q, om, 1.02, -7, 9, 4.5)
  if (m.has('peito')) x += musc(q, om, 0.82, 8, 12, 5.5)
  // perna de cá
  x += osso(q, j1, 11, 8, PELE) + osso(j1, t1, 7.5, 4.5, PELE) + osso(t1, p1, 4.5, 3.5, PELE)
  if (m.has('quadriceps')) x += musc(q, j1, 0.52, -4.5, 17, 4.8)
  if (m.has('posterior')) x += musc(q, j1, 0.55, 4.5, 17, 4.8)
  if (m.has('panturrilha')) x += musc(j1, t1, 0.34, 3, 12, 4)
  if (tem('nuca')) x += anilha(pol(om, o.t - 90, 8))
  if (tem('quadril')) x += anilha(pol(q, o.t + 90, 18))
  if (tem('rolo')) x += bola(pol(t1, tem('rolo').g, 11), 8, ESTOFADO, 'stroke="#666" stroke-width="2"')
  if (tem('plataforma')) { const c = pol(t1, -45, 7); x += linha(pol(c, 45, 26), pol(c, -135, 34), 8, AÇO) }
  if (tem('cabo')?.barra) x += linha(pol(m1, 0, -4), pol(m1, 0, 4), 9, '#9a9a9a')
  if (tem('bar')) x += anilha(m1)
  if (tem('db')) x += haltere(m1, tem('db').g ?? 0)
  // braço de cá
  x += osso(om, c1, 8, 6, PELE, 1) + osso(c1, m1, 6, 4.2, PELE, 1) + bola(c1, 5.2, PELE) + bola(m1, 5, PELE)
  if (m.has('ombro')) x += musc(om, c1, 0.1, 0, 9, 6.5)
  if (m.has('biceps')) x += musc(om, c1, 0.58, -2.8, 11, 3.6)
  if (m.has('triceps')) x += musc(om, c1, 0.56, 2.8, 12, 3.6)
  return x
}

function frente(s, o) {
  const m = new Set(s.m), [cx, qy] = o.h, su = o.su || 0, oy = qy - L.tr - su
  const esp = p => [2 * cx - p[0], p[1]]
  const om = [cx + 22, oy], qd = [cx + 9, qy]
  let c, mao, j, tz
  if (o.arm) { c = pol(om, o.arm[0], L.br); mao = pol(c, o.arm[1], L.an) } else[c, mao] = dobra(om, o.hand, L.br, L.an, o.e ?? 1)
  if (o.leg) { j = pol(qd, o.leg[0], L.co * (o.ts ?? 1)); tz = pol(j, o.leg[1], L.ca * (o.cs ?? 1)) } else[j, tz] = dobra(qd, o.foot, L.co, L.ca, -1)
  const pe = [tz[0] + 5, tz[1] + 5]
  const dois = f => f(p => p) + f(esp)
  const tem = k => s.p?.find(z => z.t === k)
  let x = fixos(s)
  if (tem('cabos')) x += dois(e => linha(e(tem('cabos').de), e(mao), 2, '#9a9a9a'))
  if (tem('cabo')) x += linha(tem('cabo').de, [cx, mao[1]], 2, '#9a9a9a')
  if (tem('puxador')) x += linha([mao[0] + 12, mao[1] + 4], mao, 4, '#9a9a9a') + linha(esp([mao[0] + 12, mao[1] + 4]), esp(mao), 4, '#9a9a9a') + linha(mao, esp(mao), 4, '#9a9a9a')
  const pernas = () => dois(e => osso(e(qd), e(j), 10, 8, PELE) + osso(e(j), e(tz), 7.5, 4.5, PELE) + osso(e(tz), e(pe), 4.5, 4, PELE)
    + (m.has('quadriceps') ? musc(e(qd), e(j), 0.5, 0, 16, 5) : '')
    + (m.has('adutor') ? osso(e([qd[0] - 3, qd[1] + 3]), e([j[0] - 4, j[1] - 2]), 4.5, 3, COR) : ''))
  x += pernas()
  x += osso([cx, oy - 4], [cx, oy - 14], 6, 5.5, PELE) + bola([cx, qy - L.tr - su * 0.25 - 24], 12, PELE)
  x += `<path d="M${cx - 24} ${n1(oy - 5)}Q${cx} ${n1(oy - 13)} ${cx + 24} ${n1(oy - 5)}L${cx + 20} ${n1(oy + 22)}L${cx + 14} ${qy - 18}L${cx + 18} ${qy + 3}Q${cx} ${qy + 12} ${cx - 18} ${qy + 3}L${cx - 14} ${qy - 18}L${cx - 20} ${n1(oy + 22)}Z" fill="${PELE}" stroke="${PELE}" stroke-width="3" stroke-linejoin="round"/>`
  const el = (dx, dy, rx, ry, g = 0) => dois(e => { const p = e([cx + dx, oy + dy]); const s = p[0] < cx ? -1 : 1; return `<ellipse cx="${n1(p[0])}" cy="${n1(p[1])}" rx="${rx}" ry="${ry}" fill="${COR}" transform="rotate(${g * s} ${n1(p[0])} ${n1(p[1])})"/>` })
  if (m.has('abdutor')) x += el(13, L.tr + su - 2, 5.5, 9, -14)
  if (m.has('peito')) x += el(9.5, 11, 8.6, 7, -8)
  if (m.has('costas')) x += el(10, 20, 6.5, 15, 12)
  if (m.has('trapezio')) x += el(8, 0, 11, 5, 18)
  if (m.has('abdomen')) x += el(4.5, 33, 4, 13)
  x += dois(e => osso(e(om), e(c), 8, 6, PELE, 1) + osso(e(c), e(mao), 6, 4.2, PELE, 1) + bola(e(c), 5.2, PELE)
    + (m.has('ombro') ? musc(e(om), e(c), 0.12, 0, 9.5, 7) : '')
    + (m.has('biceps') || m.has('triceps') ? musc(e(om), e(c), 0.6, 0, 10, 4) : '')
    + (tem('db') ? haltere(e(mao), tem('db').g ?? 0) : '') + bola(e(mao), 5, PELE))
  if (tem('rolos')) x += dois(e => { const p = e([j[0] + tem('rolos').d, j[1] + 6]); return osso([p[0], p[1] - 8], [p[0], p[1] + 8], 5, 5, ESTOFADO) })
  return x
}

export function quadro(s, t) {
  return `<line x1="14" y1="213" x2="306" y2="213" stroke="#444" stroke-width="2"/>` + (s.v === 'f' ? frente : lado)(s, pose(s, t))
}
export const suave = f => (1 - Math.cos(f * 2 * Math.PI)) / 2
