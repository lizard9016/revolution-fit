// Leva as poses para 3D. O corpo olha para +x, y é para cima, z é a direita dele.
// uso: node cena.mjs <exercício> <arquivo> [quadros: lista de instantes]
import fs from 'fs'
import { ANIM } from './animacoes.js'
import { pose, dobra } from './motor.js'
const G = Math.PI / 180, ad = (a, b) => a.map((x, i) => x + b[i]), su = (a, b) => a.map((x, i) => x - b[i]), mu = (a, s) => a.map(x => x * s), dt = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0), ln = a => Math.hypot(...a), nm = a => mu(a, 1 / (ln(a) + 1e-9)), cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], orto = (a, e) => su(a, mu(e, dt(a, e)))
const MUS = ['peito', 'costas', 'lombar', 'trapezio', 'abdomen', 'ombro', 'biceps', 'triceps', 'quadriceps', 'posterior', 'gluteo', 'panturrilha', 'abdutor', 'adutor']
const ROLO = { cadeira_extensora: [13, 14.8], cadeira_flexora: [9, 9.8], mesa_flexora: [11, 12.4] } // rolo: quanto acima do tornozelo e distância da canela
const pol = (p, g, d) => [p[0] + Math.cos(g * G) * d, p[1] + Math.sin(g * G) * d]
const M3 = (p, z = 0) => [p[0] - 160, 213 - p[1], z]
// h3: mãos [frente, altura, lado] · az: ângulo da câmera (0 = de frente, 90 = de lado, 180 = de costas) · gz: abertura das mãos · fl: cotovelo para fora · st: abertura dos pés
const sent = { h: [150, 146], t: -90, foot: [190, 206], st: 12 }
// gz pode ser [início, fim] · eq: aparelho · mao: 'aberta', 'solta' ou 'palma' (palmas embaixo do halter)
const X3 = {
  supino_reto: { az: 38, el: 20, gz: 31, fl: 40, st: 21 }, supino_inclinado: { az: 42, el: 14, gz: [19, 33], fl: 34, dbz: 1, st: 20 }, supino_inclinado_smith: { az: 36, el: 13, gz: 32, fl: 38, st: 20, eq2: 'smith' },
  crucifixo: { az: 20, v: { a: { ...sent, h3: [20, 116, 72] }, b: { h3: [59, 114, 6] } }, fl: 30, eq: 'voador' },
  crossover: { az: 24, v: { a: { h: [152, 119], t: -82, foot: [168, 206], foot2: [140, 203], ft2: 22, h3: [12, 158, 70] }, b: { h3: [44, 104, 8] } }, fl: 34, eq: 'cross' },
  flexao: { az: 34, gz: 26, fl: 30, el: 5 }, triceps_polia: { az: 62, gz: 10, fl: 4, eq: 'polia' }, triceps_testa: { az: 55, gz: 13, el: 18, fl: 4, mini: 1, st: 21 }, triceps_frances: { az: 118, gz: 5, fl: 14, mao: 'palma' },
  puxada_frente: { az: 152, v: { a: { ...sent, h3: [4, 186.5, 40] }, b: { t: -98, h3: [8, 134, 40] } }, fl: 26, pd: 1, eq: 'puxador' },
  barra_fixa: { az: 154, v: { a: { h: [160, 148.5], t: -88, leg: [68, 166], h3: [2, 188, 34] }, b: { h: [154, 106], t: -94 } }, fl: 24, pd: 1, eq: 'barra' },
  remada_curvada: { az: 122, gz: 24, fl: 14, el: 16 }, remada_baixa: { az: 128, gz: 6.5, fl: 5, el: 14, eq: 'remada' }, remada_unilateral: { az: 112, fl: 3, gz: 22, el: 18, bz: -13, st: 12 },
  remada_cavalinho: { az: 118, gz: 21, fl: 9, el: 14, st: 10, eq: 'cavalinho' }, rosca_inclinada: { az: 52, gz: [27, 30], fl: 3, el: 8, dbz: 1, st: 20 }, pullover_polia: { az: 116, gz: [8, 20], fl: 6, el: 8, eq: 'corda', alto: 200, bx: 118 },
  desenvolvimento: { az: 26, v: { a: { ...sent, h3: [4, 136, 43] }, b: { h3: [2, 191.5, 20] } }, fl: 40, pd: 1, dbz: 1, eq: 'cadeira' },
  elevacao_lateral: { az: 24, v: { a: { h: [160, 118], t: -89, foot: [160, 206], h3: [6, 92, 27] }, b: { h3: [7, 150, 78] } }, fl: 6 },
  elevacao_frontal: { az: 40, gz: 15, dbz: 1 },
  crucifixo_inverso: { az: 146, v: { a: { ...sent, h3: [54, 120, 9] }, b: { h3: [-4, 122, 73] } }, fl: 26, eq: 'inverso' },
  encolhimento: { az: 150, v: { a: { h: [160, 118], t: -89, foot: [160, 206], h3: [2, 90, 27], su: 0 }, b: { h3: [2, 99, 27], su: 9 } } },
  rosca_direta: { az: 68, gz: 21, mini: 1, el: 3 }, rosca_martelo: { az: 66, gz: 22, dbp: 1 }, rosca_scott: { az: 72, gz: 17, mini: 1, el: 6 },
  agachamento: { az: 48, gz: 34, st: 15, fl: 12, hz: 1 }, leg_press: { az: 84, st: 13, gz: 20, el: 13 }, cadeira_extensora: { az: 48, gz: 21 }, mesa_flexora: { az: 118, gz: 16, el: 18 }, stiff: { az: 122, gz: 23 }, levantamento_terra: { az: 116, gz: 24, st: 10 },
  afundo: { az: 52, gz: 26, st: 8 }, bulgaro: { az: 52, gz: 26, st: 8 }, elevacao_pelvica: { az: 70, gz: 27, st: 13, el: 10, fl: 14 },
  cadeira_abdutora: { az: 30, v: { a: { ...sent, st: 9, kz: 9, h3: [-6, 69, 24] }, b: { st: 38, kz: 33 } }, eq: 'cadeira', rol: 1 }, cadeira_adutora: { az: 18, el: 20, v: { a: { ...sent, st: 38, kz: 33, h3: [-6, 69, 24] }, b: { st: 9, kz: 9 } }, eq: 'cadeira', rol: -1 },
  panturrilha: { az: 132, gz: 24 }, abdominal: { az: 58, cab: 1, el: 20 }, infra: { az: 58, gz: 19, el: 18 }, prancha: { az: 66, gz: 15, el: 4 }, esteira: { az: 48, gz: 20 }, bicicleta: { az: 50, gz: 17 },
  supino_halteres: { az: 38, el: 20, gz: [20, 35], fl: 40, dbz: 1, st: 21 }, pullover: { az: 60, el: 16, gz: 5, fl: 10, mao: 'palma', st: 21 }, paralelas: { az: 48, gz: 25, fl: 4, eq: 'paralelas' }, triceps_coice: { az: 104, gz: 21, el: 14, dbn: 1 }, pulldown: { az: 120, gz: 19, eq: 'polia' },
  face_pull: { az: 138, v: { a: { h: [150, 119], t: -92, foot: [150, 206], h3: [50, 158, 6] }, b: { t: -95, h3: [12, 164, 25] } }, fl: 60, pu: 1, eq: 'corda' },
  remada_alta: { az: 26, v: { a: { h: [160, 118], t: -89, foot: [160, 206], h3: [16, 92, 15] }, b: { h3: [18.6, 137, 21] } }, fl: 50, pu: 1, mini: 1 },
  agachamento_sumo: { az: 24, st: 31, gz: 4.6, ps: 1 }, cadeira_flexora: { az: 60, gz: 21, el: 2 }, panturrilha_sentado: { az: 52, gz: 14, eq2: 'joelho' }, gluteo_coice: { az: 66, gz: 16, el: 14, st: 8 }, lombar: { az: 116, peito: 1, st: 9, mao: 'solta' },
  abdominal_bicicleta: { az: 56, cab: 1, el: 20 }, escalador: { az: 62, gz: 19, el: 8 }, eliptico: { az: 50, gz: 21, eq2: 'eliptico', n: 40 },
  polichinelo: { az: 14, n: 40, mao: 'solta', v: { fn: t => { const g = (-82 + 166 * t) * Math.PI / 180, p = Math.sin(t * Math.PI) * 5; return { h: [160, 118 - p + 4 * t], t: -89, foot: [160, 206 - p], st: 8 + 24 * t, h3: [3, 150 + p - 4 * t + Math.sin(g) * 61, 17 + Math.cos(g) * 58 - 6 * t] } } }, fl: 10 },
}
const UNI = ['triceps_frances', 'pullover'], PLANA = ['flexao', 'prancha', 'abdominal', 'infra', 'gluteo_coice', 'escalador', 'abdominal_bicicleta']
function ik(a, b, l1, l2, polo) { let d = su(b, a), L = ln(d); const mx = l1 + l2 - .15; if (L > mx) { b = ad(a, mu(d, mx / L)); d = su(b, a); L = mx } const e = mu(d, 1 / L), c = (l1 * l1 + L * L - l2 * l2) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - c * c)); return [ad(ad(a, mu(e, c)), mu(nm(orto(polo, e)), h)), b] }
const frenteDe = (d, u, f, z) => nm(orto(ad(ad(mu(f, -dt(d, u) + Math.abs(dt(d, z))), mu(u, dt(d, f))), mu(f, .05)), d))
const pesoD = (mid, ar) => nm(ad(mu(nm(su(mid, mu(ad(ar[0][0], ar[1][0]), .5))), .5), [0, .6, 0])) // o halter pende das palmas
const sua = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x) }, SINAL = {}, REFT = { crossover: 1 } // o lado da palma é decidido uma vez por exercício, para a mão não virar no meio
const eixoX = (S, a, g) => { const u = nm(su(a[0], S)), b = nm(su(a[1], a[0])), n = nm(mu(orto(u, b), -1)), w = cr(b, n), p = 50 * G; return nm(ad(mu(n, Math.cos(p)), mu(w, -g * Math.sin(p)))) } // pegador do crossover: acompanha o antebraço, para o punho não torcer
const eixoN = b => nm([-b[1], b[0], 0]), eixoC = b => nm(ad(mu(nm(orto([.15, 1, 0], b)), .75), [.04, .25, 0]))
const PIVO = [-100, 14, 0] // onde o braço da remada cavalinho gira
export function quadro3(slug, t, tc, cru) {
  if (!cru && !SINAL[slug]) { const r = REFT[slug] ?? 0, q = quadro3(slug, r, r, 1).c; SINAL[slug] = [0, 1].map(k => dt(cr(q[23 + k], q[27 + k]), q[25 + k]) < 0 ? -1 : 1) }
  const s = ANIM[slug], x = X3[slug], o = x.v ? x.v.fn ? x.v.fn(t) : pose(x.v, t) : pose(s, s.fn ? tc : t), z = [0, 0, 1]
  const P = M3(o.h), u = [Math.cos(o.t * G), -Math.sin(o.t * G), 0], f = [u[1], -u[0], 0], S0 = pol(o.h, o.t, 58), cbg = o.cb ?? o.t, hu0 = [Math.cos(cbg * G), -Math.sin(cbg * G), 0], hu = nm(ad(hu0, [0, o.cb == null ? (.55 * (1 - u[1]) + .02) * sua((u[1] - .1) / .5) + (['remada_unilateral', 'flexao', 'prancha', 'stiff'].includes(slug) ? .28 * (1 - sua((u[1] - .1) / .5)) : 0) : 0, 0])), hc = ad(ad(M3(S0), mu(hu, 21)), mu(f, 1.5))
  const S = [1, -1].map(g => ad(ad(P, mu(u, 55.5 + (o.su || 0))), [0, 0, g * 17.5]))
  const plana = PLANA.includes(slug)
  const ar = [0, 1].map(k => {
    const g = k ? -1 : 1, arm = k && o.arm2 || o.arm, hand = k && o.hand2 || o.hand; let e2, m2, gz = Array.isArray(x.gz) ? x.gz[0] + (x.gz[1] - x.gz[0]) * t : x.gz ?? 18
    if (x.peito) return ik(S[k], ad(ad(S0.concat(0).length && [S0[0] - 160, 213 - S0[1], 0], mu(f, 13)), ad(mu(u, -9), [0, 0, -g * 7])), 32, 32, ad(mu(u, -20), [0, 0, g * 14]))
    if (slug === 'elevacao_pelvica') return ik(S[k], ad(ad(ad(P, mu(f, 15.6)), mu(u, 3)), [0, 0, g * gz]), 32, 32, ad(mu(f, -6), [0, 0, g * 20]))
    if (x.cab) return ik(S[k], ad(ad(hc, mu(f, -5)), [0, 0, g * 9.5]), 32, 32, ad(mu(f, 9), [0, 0, g * 40]))
    if (o.h3) { const H = [o.h3[0], o.h3[1], g * o.h3[2]]; return ik(S[k], H, 32, 32, ad([-.6, x.pu ? 1 : x.pd ? -1 : -.45, 0], [0, 0, g * (x.fl || 0) / 30])) }
    if (o.hs && !x.hz) { m2 = [S0[0] + o.hs[0], S0[1] + o.hs[1]];[e2, m2] = dobra(S0, m2, 32, 32, o.e ?? 1) } else if (x.hz) { m2 = pol(S0, o.t - 90, 9); e2 = pol(S0, o.t + 180, 25) } else if (arm) { e2 = pol(S0, arm[0], 32); m2 = pol(e2, arm[1], 32) } else[e2, m2] = dobra(S0, hand, 32, 32, (k ? o.e2 : null) ?? o.e ?? 1)
    if (k && o.hand2) gz = 14
    const mid = mu(ad(S0.concat(0), m2.concat(0)), .5), pl = [e2[0] - mid[0], -(e2[1] - mid[1]), g * (x.fl || 0)]; if (ln(pl) < 2) pl[0] -= 2
    return ik(S[k], M3(m2, g * gz), 32, 32, pl)
  })
  // a escápula acompanha o braço: sobe quando ele sobe, avança quando ele empurra
  ar.forEach((a, k) => { const d = nm(su(a[1], S[k])), m = ad(mu(u, 4.2 * Math.max(0, dt(d, u))), mu(f, slug.startsWith('remada') || x.eq === 'inverso' ? 3.4 * dt(d, f) - 1 : 1.6 * dt(d, f))), n = ad(S[k], m), p = su(a[0], mu(ad(S[k], a[1]), .5)); S[k] = n; const r = ik(n, a[1], 32, 32, ln(p) > 1.2 ? p : ad(p, [-1.5, 0, 0])); a[0] = r[0]; a[1] = r[1] })
  const st = o.st ?? x.st ?? 10
  const pe = [0, 1].map(k => {
    const g = k ? -1 : 1, leg = k && o.leg2 || o.leg, foot = k && o.foot2 || o.foot, Q = ad(ad(P, mu(u, -1)), [0, 0, g * 8.2]); let j, a
    if (leg) { j = pol(o.h, leg[0], 44); a = pol(j, leg[1], 44) } else[j, a] = dobra(o.h, foot, 44, 44, -1)
    const mid = mu(ad(o.h.concat(0), a.concat(0)), .5), pl = [j[0] - mid[0], -(j[1] - mid[1]), g * (o.kz != null ? o.kz * .9 : (st - 9) * .9)]; if (ln(pl) < 3) pl[0] += 3
    const [K, A] = ik(Q, M3(a, g * st), 44, 44, pl), fg = (k && o.ft2 != null ? o.ft2 : o.ft ?? 5) + 0, T = ad(A, [Math.cos(fg * G) * 15, -Math.sin(fg * G) * 15, g * Math.min(4, st * .2)])
    return { Q, K, A, T }
  })
  const E = [], cap = (a, b, r, m = 0) => E.push([0, m, ...a, ...b, 0, 0, 0, r, 0, 0]), cil = (a, b, r, m = 1) => E.push([1, m, ...a, ...b, 0, 0, 0, r, 0, 0]), box = (c, X, Y, h, m = 2) => E.push([2, m, ...c, ...nm(X), ...nm(Y), ...h]), H = ar.map(a => a[1]), mid = mu(ad(H[0], H[1]), .5)
  const barra = (c, L, r) => { cap([c[0], c[1], -L], [c[0], c[1], L], 1.3); for (const g of [1, -1]) { cil([c[0], c[1], g * (L - 9)], [c[0], c[1], g * (L - 4.5)], r); cil([c[0], c[1], g * (L - 4)], [c[0], c[1], g * (L - .5)], r * .72, 3) } }
  const hal = (p, d) => { d = nm(d); cap(ad(p, mu(d, -7)), ad(p, mu(d, 7)), 1.5); for (const g of [1, -1]) cil(ad(p, mu(d, g * 6)), ad(p, mu(d, g * 12)), 5.6) }
  const tem = k => s.p?.find(q => q.t === k), foco = [], CZ = [0, 1, 0]
  // Pilha de pesos: moldura, guias e placas. As de cima sobem junto com o movimento (k de 0 a 1). n: para onde ela olha
  const pilha = (p, n, k, curso = 34, h = 148) => {
    n = nm(n); const w = [n[2], 0, -n[0]], em = (a, y, c) => [p[0] + n[0] * a + w[0] * c, y, p[2] + n[2] * a + w[2] * c], N = 12, SEL = 5, L = 2.5 + curso * k
    for (const c of [-19, 19]) box(em(0, h / 2, c), n, CZ, [4, h / 2, 2.2], 6); box(em(0, h, 0), n, CZ, [4.4, 3.2, 21.4], 6); box(em(0, 2.4, 0), n, CZ, [12, 2.4, 22], 1)
    for (const c of [-9, 9]) cap(em(0, 5, c), em(0, h - 3, c), .85)
    for (let i = 0; i < N; i++) { const sobe = i >= N - SEL, y = 7 + i * 4.3 + (sobe ? L : 0); box(em(0, y, 0), n, CZ, [6.6, 1.95, 14.5], 1); box(em(6.7, y, 0), n, CZ, [.25, .55, 5], sobe ? 3 : 5) }
    const t0 = 7 + 11 * 4.3 + L; cap(em(6, 7 + (N - SEL) * 4.3 + L, 9.5), em(10.5, 7 + (N - SEL) * 4.3 + L, 9.5), .95, 3); cap(em(0, t0, 0), em(0, h - 3, 0), .55)
    for (const c of [-22, 22]) foco.push(em(6, 2, c), em(0, h + 3, c)); return { topo: em(0, h, 0), em }
  }
  const polia = (p, e) => { cil(ad(p, mu(e, -1.3)), ad(p, mu(e, 1.3)), 4.6, 6); cil(ad(p, mu(e, -1.7)), ad(p, mu(e, 1.7)), 1.3, 0) }, viga = (a, b, r = 3, m = 6) => { const d = su(b, a), L = ln(d); box(mu(ad(a, b), .5), d, Math.abs(d[2]) < .7 * L ? orto(z, nm(d)) : orto(CZ, nm(d)), [L / 2, r, r], m) }
  const punho = (c, X, r = 1.9, L = 7) => cap(ad(c, mu(nm(X), -L)), ad(c, mu(nm(X), L)), r, 1)
  if (!x.eq) for (const q of s.s || []) {
    const [a, b, c, d] = q.pad || q.fer, A = M3([a, b]), B = M3([c, d]), dir = nm(su(B, A)), L = ln(su(B, A))
    if (q.pad) box(ad(mu(ad(A, B), .5), slug === 'rosca_scott' && b < 125 ? [-4.5, -4.5, 0] : [0, 0, x.bz || 0]), dir, [-dir[1], dir[0], 0], [L / 2 + 5, 4.6, slug === 'rosca_scott' && b < 125 ? 24 : x.bz ? 12 : 14], 2)
    else if (slug === 'esteira' && q.w === 9) box(mu(ad(A, B), .5), dir, [0, 1, 0], [L / 2 + 4, 3.4, 23], 4)
    else if (slug === 'esteira' && q.w === 8) box(mu(ad(A, B), .5), dir, [-dir[1], dir[0], 0], [L / 2 + 2, 3, 22], 1)
    else if (slug === 'bicicleta' && q.w === 7) box(mu(ad(A, B), .5), dir, [0, 1, 0], [L / 2, 5, 5], 1)
    else if (slug === 'bicicleta' && q.w === 4) { for (const g of [1, -1]) { const a = pe[g > 0 ? 0 : 1].A; cap([18, 33, g * 4], [a[0] + 4, a[1] - 8.6, g * 4], 1.5); cap([a[0] + 4, a[1] - 8.6, g * 4], [a[0] + 4, a[1] - 8.6, g * 9], 1); box([a[0] + 4, a[1] - 8.6, g * 11], [1, 0, 0], [0, 1, 0], [5, 1.1, 4], 1) } cil([18, 33, -9], [18, 33, 9], 2.4, 0); cil([18, 33, -3], [18, 33, 3], 15, 1); cil([56, 30, -4], [56, 30, 4], 23, 1); viga([18, 33, 0], [56, 30, 0], 3) }
    else if (slug === 'bicicleta') cap(A, B, 3)
    else for (const g of [1, -1]) { const z = slug === 'esteira' ? 21 : slug === 'leg_press' && q.w ? 22 : slug === 'lombar' && b > 205 ? 2.4 : slug === 'rosca_scott' && a > 160 ? 3 : 9; cap([A[0], A[1], g * z + (x.bz || 0)], [B[0], B[1], g * z + (x.bz || 0)], slug === 'leg_press' && q.w ? 2.4 : 1.9) }
  }
  if (!x.eq && s.s?.some(q => q.pad) && s.s.some(q => q.fer && q.fer[3] >= 211) && !['bicicleta', 'leg_press'].includes(slug)) for (const q of s.s) if (q.fer && q.fer[3] >= 211 && q.fer[1] < 205) cap([q.fer[2] - 160, 2, -15 + (x.bz || 0)], [q.fer[2] - 160, 2, 15 + (x.bz || 0)], 2.2) // pé do banco
  if (slug === 'rosca_inclinada') foco.push([-56, 110, 0]) // a ponta do encosto entra no quadro
  if (slug === 'supino_reto') for (const g of [1, -1]) { viga([-74, 0, g * 42], [-74, 94, g * 42], 2.4); cap([-74, 84, g * 42], [-64, 84, g * 42], 1.6, 6); cap([-64, 84, g * 42], [-63, 90, g * 42], 1.6, 6); viga([-90, 2.4, g * 42], [-56, 2.4, g * 42], 2.4) }
  if (slug === 'supino_reto') { viga([-74, 2.4, -42], [-74, 2.4, 42], 2.4); viga([-74, 2.4, 0], [24, 2.4, 0], 2.4) }
  if (slug === 'esteira') { for (const g of [1, -1]) { cap([76, 100, g * 21], [44, 96, g * 21], 1.8, 1); box([0, 7, g * 25], [1, 0, 0], CZ, [82, 3, 2.4], 6) } box([80, 114, 0], [-1, .55, 0], [.55, 1, 0], [1.6, 11, 17], 1); box([78.4, 115, 0], [-1, .55, 0], [.55, 1, 0], [.5, 7, 12], 3) }
  const cad = (enc, L = 15) => { box([-10, 60, 0], [1, 0, 0], [0, 1, 0], [18, 4, L]); viga([-10, 56, 0], [-10, 2, 0], 3); box([-10, 2, 0], [1, 0, 0], [0, 1, 0], [20, 2, 16], 6); if (enc) { box([-25, 98, 0], [1, 0, 0], [0, 1, 0], [4, 34, 14]); viga([-31, 128, 0], [-31, 52, 0], 2); for (const y of [80, 116]) cap([-25, y, 0], [-31, y, 0], 2, 6); viga([-31, 53, 0], [-10, 53, 0], 2) } }
  const longe = [-22, 0, -78] // pilha do lado de lá, para o corpo não esconder
  if (x.eq === 'cadeira') { cad(1); if (x.rol) { const q = pilha([-26, 0, -66], [1, 0, .25], t); viga([-10, 12, 0], [-26, 12, -44], 2.4); for (const g of [1, -1]) { const h = H[g > 0 ? 0 : 1]; punho(h, [1, 0, 0]); viga([h[0] - 6, h[1], h[2]], [h[0] - 6, 57, g * 14], 1.3) } } else viga([-10, 4, 0], [-34, 4, 0], 2.4) }
  if (x.eq === 'voador' || x.eq === 'inverso') {
    const inv = x.eq === 'inverso', px = inv ? 6 : -4, cx = inv ? 40 : -40; cad(!inv); if (inv) { box([14.5, 112, 0], [1, 0, 0], [0, 1, 0], [4, 20, 10]); viga([18, 106, 0], [cx, 106, 0], 2.4); cap([13, 106, 0], [26, 106, 0], 1.9, 6) }
    viga([cx, 2, 0], [cx, 186, 0], 4); viga([cx, 186, 0], [px, 186, 0], 4); box([px, 186, 0], [1, 0, 0], CZ, [4.5, 4, 25], 6); viga([cx, 3, 0], [-10, 3, 0], 3)
    for (const h of H) { const g = Math.sign(h[2]) || 1, p0 = [px, 186, g * 20], q0 = [h[0], 180, h[2]]; cil([px, 173, g * 20], [px, 183, g * 20], 5, 0); viga([px, 180 - 2, g * 20], [q0[0], 178, q0[2]], 2.5, 0); cap([q0[0], 178, q0[2]], [h[0], h[1] + 10, h[2]], 2.1, 0); punho(h, [0, 1, 0], 2.1, 10) }
    const q = pilha(inv ? [34, 0, -78] : [-24, 0, -78], inv ? [-.5, 0, 1] : [1, 0, .5], t, 40, 160); viga([cx, 157, 0], q.em(0, 157, 0), 2.6); if (!inv) viga([cx, 3, 0], q.em(0, 3, 0), 2.6)
  }
  if (x.eq === 'cross') for (const [k, g] of [[0, 1], [1, -1]]) { const q = pilha([-26, 0, g * 112], [1, 0, -g * .35], t, 52, 196), a = [-16, 180, g * 98], h = H[k], c = nm(su(a, h)), X = eixoX(S[k], ar[k], g), fb = nm(su(ar[k][0], h)), j = ad(ad(h, mu(fb, 13)), mu(nm(orto([-.2, .7, g * .5], fb)), 6.2)); polia(a, [1, 0, 0]); viga([-24, 192, g * 108], [-16, 186, g * 98], 1.8); cap(a, j, .6); punho(h, X, 1.6, 5.5); for (const s2 of [1, -1]) cap(ad(h, mu(X, s2 * 5.5)), j, .6, 1); 0 }
  if (x.eq === 'puxador') { cad(0); box([16, 71, 0], [1, 0, 0], [0, 1, 0], [5, 4.4, 19], 2); cap([16, 71, 0], [16, 58, 0], 1.2, 6); viga([16, 58, 0], [50, 58, 0], 2); viga([50, 2, 0], [50, 218, 0], 4); viga([54, 218, 0], [2, 218, 0], 3.6); polia([mid[0], 212, 0], [0, 0, 1]); polia([46, 212, 0], [0, 0, 1]); viga([-10, 3, 0], [50, 3, 0], 3)
    cap(ad(H[0], [0, 0, 2]), ad(H[1], [0, 0, -2]), 1.45); for (const g of [1, -1]) cap(ad(H[g > 0 ? 0 : 1], [0, 0, g * 2]), ad(H[g > 0 ? 0 : 1], [0, 0, g * 15]), 1.45, 1); cap(mid, [mid[0], 207, 0], .6)
    const q = pilha([44, 0, -80], [-.35, 0, 1], t, 46, 176); viga([50, 174, 0], q.em(0, 174, 0), 2.6) }
  if (x.eq === 'polia') { const pd = slug === 'pulldown', bx = pd ? 116 : 76, q = pilha([bx, 0, 0], [0, 0, 1], t, 44, 212), a = [bx - 28, 200, 0]; viga([bx - 18, 208, 0], [bx - 26, 206, 0], 2); polia(a, [0, 0, 1]); cap(a, mid, .6); const L = H[0][2] + 8; cap([mid[0], mid[1], -L], [mid[0], mid[1], L], 1.45); cil([mid[0], mid[1], -1.6], [mid[0], mid[1], 1.6], 2.4, 1) }
  if (x.eq === 'remada') { const bx = 116, q = pilha([bx, 0, 0], [0, 0, 1], t, 40, 120), a = [bx - 26, 74, 0], j = [mid[0] + 15, mid[1] + (a[1] - mid[1]) * .15, 0]; viga([bx - 18, 74, 0], [bx - 26, 74, 0], 2); polia(a, [0, 0, 1]); cap(a, j, .6); for (const h of H) { punho(h, [.12, 1, 0], 1.6, 6); for (const s2 of [1, -1]) cap(ad(h, [s2 * .7, s2 * 5.4, 0]), j, .8, 0) }
    box([-44, 33, 0], [1, 0, 0], CZ, [30, 4.6, 15], 2); viga([-44, 40, 0], [-44, 2, 0], 3); viga([-66, 3, 0], [bx - 20, 3, 0], 3); for (const g of [1, -1]) box([pe[0].A[0] + 10.4, pe[0].A[1] + 8, g * 10], [1, .15, 0], [-.15, 1, 0], [1.6, 15, 8], 1); viga([pe[0].A[0] + 10, pe[0].A[1] + 6, 0], [pe[0].A[0] + 16, 4, 0], 2.4); cap([pe[0].A[0] + 9, pe[0].A[1] + 6, -14], [pe[0].A[0] + 9, pe[0].A[1] + 6, 14], 1.8, 6) }
  if (x.eq === 'corda') { const bx = x.bx ?? 104, ay = x.alto ?? 172, q = pilha([bx, 0, 0], [0, 0, 1], t, 38, ay > 180 ? 212 : 200), a = [bx - 26, ay, 0], j = x.alto ? ad(mid, mu(nm(su(a, mid)), 14)) : [mid[0] + 13, mid[1] + 1, 0]; viga([bx - 18, ay + (x.alto ? 7 : 2), 0], [bx - 26, ay + (x.alto ? 5 : 0), 0], 2); polia(a, [0, 0, 1]); cap(a, j, .6); cil(ad(j, [-1, 0, 0]), ad(j, [2, 0, 0]), 1.8, 0); H.forEach((h, k) => { const e = eixoC(nm(su(h, ar[k][0]))); cap(j, ad(h, mu(e, 5)), 1.35, 1); cap(ad(h, mu(e, 5)), ad(h, mu(e, -6)), 1.35, 1); cap(ad(h, mu(e, -6)), ad(h, mu(e, -8.5)), 2.4, 1) }) }
  if (x.eq === 'cavalinho') { // máquina: peito apoiado, dois braços que giram atrás dos pés, pegadores ao lado do apoio e anilhas na ponta
    const c = PIVO, d = nm(su([mid[0], mid[1], 0], c)), v = [-d[1], d[0], 0], em = (k, a = 0, l = 0) => ad(ad(ad(c, mu(d, k)), mu(v, a)), [0, 0, l]), L = ln(su([mid[0], mid[1], 0], c)), W = 28
    box(ad(ad(P, mu(u, 41)), mu(f, 15.5)), u, f, [21, 4.6, 12], 2); const ap = ad(ad(P, mu(u, 38)), mu(f, 20.5)); viga([-12, 3, 0], ap, 3); box(ap, u, f, [11, 1.2, 7], 6); viga([-12, 3, 0], ad(ad(P, mu(u, 50)), mu(f, 21)), 1.8)
    for (const g of [1, -1]) {
      const h = H[g > 0 ? 0 : 1], z = g * W; punho(h, d, 1.7, 7.5); for (const s2 of [-1, 1]) cap(ad(h, mu(d, s2 * 7.5)), em(L + s2 * 8.5, -9, z), 1.3, 0)
      viga(em(0, 0, z), em(24, -9, z), 2.3); viga(em(23, -9, z), em(L + 13, -9, z), 2.3); viga(em(L + 12, -8, z), em(L + 19, -28, z), 2.1); cil([c[0], c[1], z - g * 4], [c[0], c[1], z + g * 4], 3.8, 0)
      viga([c[0], 2, z], [c[0], c[1] + 3, z + g * .01], 2.6); viga([c[0] - 8, 2.4, z], [44, 2.4, z], 2.6); viga([24, 2, z], [24, 46, z], 2.2); box([24, 47.5, z], [1, 0, 0], CZ, [3.6, 1.6, 3.4], 2)
    }
    viga(em(L + 19, -28, -W - 2), em(L + 19, -28, W + 2), 2.3); cap(em(L + 19, -28), em(L + 44, -28), 1.9, 0); cil(em(L + 22, -28), em(L + 24, -28), 4.4, 0); cil(em(L + 24.5, -28), em(L + 29, -28), 14, 1); cil(em(L + 29.6, -28), em(L + 34, -28), 14, 3); cil(em(L + 34.6, -28), em(L + 37, -28), 3.2, 0)
    for (const a of [c[0] - 6, -12, 42]) viga([a, 2.4, -W], [a, 2.4, W], 2.6); box([pe[0].A[0] + 5, 2.6, 0], [1, 0, 0], CZ, [17, 1.6, 25], 1)
  }
  if (x.eq === 'paralelas') for (const g of [1, -1]) { cap([-34, 95, g * 25], [34, 95, g * 25], 1.8, 1); viga([-28, 95, g * 27], [-32, 2, g * 32], 2.2); viga([28, 95, g * 27], [32, 2, g * 32], 2.2); viga([-44, 2, g * 32], [44, 2, g * 32], 2.4) }
  if (x.eq === 'paralelas') viga([-40, 2, -32], [-40, 2, 32], 2.4)
  if (x.eq2 === 'joelho') { const c = mu(ad(pe[0].K, pe[1].K), .5), py = c[1] + 14.4; box([c[0] - 4, py, 0], [1, 0, 0], [0, 1, 0], [8, 4, 20]); punho([mid[0], mid[1], 0], [0, 0, 1], 1.5, 22); for (const g of [1, -1]) { cap([mid[0], mid[1], g * 22], [c[0] - 4, py - 2, g * 22], 1.5, 6); viga([c[0] - 4, py - 2, g * 22], [68, 40, g * 22], 2) ; cap([68, 40, g * 22], [68, 40, g * 25], 1.8, 0) } viga([68, 40, -22], [68, 40, 22], 2.4); viga([68, 42, 0], [68, 2, 0], 3.4); viga([68, 3, 0], [-24, 3, 0], 3); const ya = py - 2 + (42 - py) * (48 - c[0]) / (72 - c[0]); for (const g of [1, -1]) viga([44, ya, g * 22], [44, py + 10 + (40 - py) * .55, g * 22], 1.7); cap([44, py + 10 + (40 - py) * .55, -23], [44, py + 10 + (40 - py) * .55, 23], 1.6); for (const g of [1, -1]) cil([44, py + 10 + (40 - py) * .55, g * 9], [44, py + 10 + (40 - py) * .55, g * 14], 14, g > 0 ? 3 : 1) }
  if (x.eq2 === 'eliptico') { box([4, 3, 0], [1, 0, 0], [0, 1, 0], [66, 3, 13], 1); cil([52, 28, -6], [52, 28, 6], 23, 1); cil([52, 28, -7], [52, 28, 7], 6, 3); cap([52, 28, -18], [52, 28, 18], 2, 0); viga([56, 30, 0], [60, 118, 0], 3); box([60, 124, 0], [-1, .5, 0], [.5, 1, 0], [1.6, 9, 13], 1); box([58.6, 125, 0], [-1, .5, 0], [.5, 1, 0], [.4, 5.5, 9], 3); pe.forEach((q, i) => { const g = i ? -1 : 1, a = [q.A[0] + 5, q.A[1] - 8.9, g * 10]; box(a, [1, 0, 0], [0, 1, 0], [14, 1.8, 6.5], 1); viga([a[0] - 4, a[1] - .5, g * 17], [52, 28, g * 17], 1.4); const h = H[i], b = [H[i][0] * .4 + 34, 34, g * 18], d = nm(su(b, h)); punho(h, d, 1.7, 8); cap(ad(h, mu(d, 7)), b, 1.6, 0) }) }
  if (x.eq2 === 'smith') { // barra guiada: só sobe e desce, presa em dois trilhos, com ganchos e travas de segurança
    const bx = mid[0], by = mid[1], W = 56; cap([bx, by, -84], [bx, by, 84], 1.45)
    for (const g of [1, -1]) {
      cap([bx, 7, g * W], [bx, 183, g * W], 1.25); viga([bx - 9, 0, g * W], [bx - 9, 190, g * W], 3.2); for (const y of [9, 181]) box([bx - 4, y, g * W], [1, 0, 0], CZ, [6.5, 2.2, 3.4], 0)
      for (let y = 34; y < 172; y += 13) cap([bx - 9, y, g * W], [bx - 9, y, g * (W - 5.4)], .8) // pinos onde a barra trava
      box([bx, by, g * W], [1, 0, 0], CZ, [2.7, 7, 2.9], 1); cap([bx, by, g * (W - 5)], [bx, by, g * (W + 5)], 2.5, 0); cap([bx, by, g * (W - 5.2)], [bx - 5.5, by + 4.5, g * (W - 5.2)], .8, 0); cap([bx - 5.5, by + 4.5, g * (W - 5.2)], [bx - 7.4, by + 1.6, g * (W - 5.2)], .8, 0)
      box([bx + .4, 80, g * W], [1, 0, 0], CZ, [3.4, 3, 3.6], 3); cap([bx, 83, g * W], [bx, 86, g * W], 2.4, 1) // trava de segurança
      viga([bx - 58, 2.6, g * W], [bx + 40, 2.6, g * W], 2.8); viga([bx - 54, 3, g * W], [bx - 11, 70, g * W], 2)
      cil([bx, by, g * 64], [bx, by, g * 68.5], 17); cil([bx, by, g * 69], [bx, by, g * 72.5], 12.5, 3); cil([bx, by, g * 72.6], [bx, by, g * 74.6], 2.8, 0)
    }
    viga([bx - 9, 188, -W], [bx - 9, 188, W], 3); viga([bx - 56, 2.6, -W], [bx - 56, 2.6, W], 2.6)
  }
  if (x.eq === 'barra') { cap([H[0][0], 188, -62], [H[0][0], 188, 62], 1.6); for (const g of [1, -1]) { viga([2, 2, g * 64], [2, 191, g * 64], 3); viga([-34, 2, g * 64], [38, 2, g * 64], 3) } }
  if (x.rol) pe.forEach((q, i) => { const g = i ? -1 : 1, c = ad(q.K, [-5, 1, g * x.rol * 9.5]), n = nm([0, 0, g]); box(c, n, [0, 1, 0], [2.6, 7.5, 10], 2); cap(c, ad(c, [-9, -7, g * x.rol * 2.6]), 1.7, 6); cap(ad(c, [-9, -7, g * x.rol * 2.6]), [-6, 48, g * 6], 1.7, 6); cap([q.A[0] + 6, q.A[1] - 9.5, q.A[2] - g * 5], [q.A[0] + 6, q.A[1] - 9.5, q.A[2] + g * 6], 1.8, 1); cap([q.A[0] + 6, q.A[1] - 9.5, q.A[2] - g * 5], [-4, 48, g * 5], 1.4, 6) })
  if (tem('bar')) barra(mid, x.mini ? 46 : 62, x.mini ? 9 : 17); if (tem('nuca')) barra(ad(mid, [0, 0, 0]), 62, 17); if (tem('quadril')) { barra(mid, 62, 14); cap([mid[0], mid[1], -13], [mid[0], mid[1], 13], 3.6, 1) }
  if (slug === 'bicicleta') { cap(ad(H[0], [0, 0, 6]), ad(H[1], [0, 0, -6]), 1.6, 1); cap(mid, [54, 103, 0], 2); box([60, 116, 0], [-1, .5, 0], [.5, 1, 0], [1.2, 6, 9], 1); box([59, 116.6, 0], [-1, .5, 0], [.5, 1, 0], [.3, 3.6, 6], 3); viga([54, 103, 0], [59, 111, 0], 1.6) }
  if (tem('rolo')) { // almofada da perna, braço da máquina e pilha
    const c = mu(ad(pe[0].A, pe[1].A), .5), d = nm(su(pe[0].T, pe[0].A)), sh = nm(su(pe[0].A, pe[0].K)), n = nm(orto(d, sh)), q = ad(ad([c[0], c[1], 0], mu(sh, -ROLO[slug][0])), mu(slug.includes('flexora') ? mu(n, -1) : n, ROLO[slug][1])); cil(ad(q, [0, 0, -19]), ad(q, [0, 0, 19]), 5.2, 2); cap(ad(q, [0, 0, -21]), ad(q, [0, 0, 21]), 1.6, 6); const j = pe[0].K, mf = slug === 'mesa_flexora', px = mf ? -44 : -9, py = mf ? 49 : 57
    for (const g of [1, -1]) { viga(ad(q, [0, 0, g * 22]), [j[0], j[1], g * 22.6], 1.5, 6); cil(ad(q, [0, 0, g * 20]), ad(q, [0, 0, g * 24.2]), 3, 6); cil([j[0], j[1], g * 19.8], [j[0], j[1], g * 24.6], 4.4, 6); cap([j[0], j[1], g * 22], [px, py, g * 22], 1.8, 6) } cap([px, py, -22], [px, py, 22], 1.8, 6)
    if (slug === 'mesa_flexora') { const p = pilha([112, 0, 0], [0, 0, 1], t, 34, 120); viga([92, 3, 0], [-20, 3, 0], 3); punho([mid[0], mid[1], 0], [0, 0, 1], 1.6, 24); viga([mid[0], mid[1], 0], [mid[0], 3, 0], 2) }
    else { const p = pilha([-84, 0, 0], [0, 0, 1], t, 34, 150); viga([-64, 3, 0], [-28, 3, 0], 3); viga([-66, 55, 0], [-9, 55, 0], 2.4); viga([-46, 55, 0], [-52, 92, 0], 2); for (const h of H) { punho(h, [1, 0, 0], 1.7, 7); viga([h[0] - 5, h[1], h[2]], [h[0] - 5, 58, Math.sign(h[2]) * 12], 1.3) } if (slug === 'cadeira_flexora') { const m2 = ad(mu(ad(pe[0].Q, pe[1].K), .5), [6, 12.5, 0]); box([m2[0], m2[1], 0], [1, 0, 0], CZ, [6, 3.4, 21], 2); for (const g of [1, -1]) { cap([m2[0], m2[1], g * 20], [m2[0] - 6, 57, g * 20], 1.6, 6) } cap([m2[0] - 6, 57, -20], [m2[0] - 6, 57, 20], 1.6, 6) } }
  }
  if (tem('plataforma')) { const c = mu(ad(pe[0].A, pe[1].A), .5), n = nm([1, 1, 0]), v = nm([-1, 1, 0]), q = ad(ad(c, mu(n, 8.8)), mu(v, 5)); box(q, n, v, [1.8, 25, 25], 6); const b0 = ad(ad(c, mu(n, 24)), [0, 0, 0]); for (const g of [1, -1]) { viga(ad(ad(q, mu(v, -22)), [0, 0, g * 22]), ad(ad(q, mu(v, -22)), ad(mu(n, 30), [0, 0, g * 22])), 2.2, 6); viga(ad(ad(q, mu(v, 16)), [0, 0, g * 16]), ad(ad(q, mu(v, -20)), ad(mu(n, 28), [0, 0, g * 20])), 2, 6); const tr = 27.6 / Math.SQRT2 - dt(q, v); for (const s2 of [3, 26]) { const w = ad(ad(q, mu(n, s2)), [0, 0, g * 22]); viga(ad(w, mu(v, -20)), ad(w, mu(v, tr + 4)), 2.2, 6); cil(ad(ad(w, mu(v, tr + 5)), [0, 0, -2.6]), ad(ad(w, mu(v, tr + 5)), [0, 0, 2.6]), 3.6, 0) } const e = ad(ad(q, mu(n, 18)), mu(v, -6)); cap(ad(e, [0, 0, g * 14]), ad(e, [0, 0, g * 40]), 2, 0); cil(ad(e, [0, 0, g * 27]), ad(e, [0, 0, g * 31.5]), 17, 1); cil(ad(e, [0, 0, g * 32]), ad(e, [0, 0, g * 36]), 17, 3) } cap(ad(ad(q, mu(n, 18)), mu(v, -6)).map((w, i) => i === 2 ? -14 : w), ad(ad(q, mu(n, 18)), mu(v, -6)).map((w, i) => i === 2 ? 14 : w), 2, 0)
    for (const h of H) { punho(h, [.25, 1, 0], 1.7, 7); cap(ad(h, [-1.4, -6, 0]), [h[0] - 2, 24, Math.sign(h[2]) * 13], 1.4, 6) } for (const g of [1, -1]) viga([108, 135, g * 22], [108, 2, g * 22], 2.4); viga([108, 2, -22], [108, 2, 22], 2.4); viga([-76, 3, 0], [108, 3, 0], 3); viga([-70, 3, 0], [-76, 46, 0], 2.6) }
  if (slug === 'agachamento_sumo') { const b = ad(mid, [0, -17, 0]); cap(ad(mid, [0, 0, -7]), ad(mid, [0, 0, 7]), 1.5, 1); for (const g of [1, -1]) { cap(ad(mid, [0, 0, g * 7]), ad(mid, [0, -5, g * 8.2]), 1.5, 1); cap(ad(mid, [0, -5, g * 8.2]), ad(b, [0, 5, g * 6]), 1.5, 1) } E.push([3, 1, ...b, 0, 0, 0, 0, 0, 0, 10.5, 0, 0]); cil(ad(b, [9.2, 0, 0]), ad(b, [10.9, 0, 0]), 4.4, 3) }
  if (tem('db')) { if (UNI.includes(slug)) { const d = pesoD(mid, ar); hal(ad(mid, mu(d, -4.6)), d) } else H.forEach((h, k) => { if (tem('db').so1 && k) return; if (slug !== 'agachamento_sumo') hal(h, x.dbz ? [0, 0, 1] : x.dbp ? orto([.2, 1, 0], nm(su(h, ar[k][0]))) : x.dbn ? eixoN(nm(su(h, ar[k][0]))) : slug === 'elevacao_lateral' ? orto([1, 0, 0], nm(su(h, ar[k][0]))) : [1, 0, 0]) }) }
  if (PLANA.includes(slug)) box([0, .6, 0], [1, 0, 0], [0, 1, 0], [98, 1.2, 27], 1)
  const c = [P, u, f, hc, hu, ...S, ar[0][0], ar[1][0], ...H, ...ar.map((a, k) => { const d = nm(su(a[0], S[k])), b = su(a[1], a[0]); return nm(orto(ad(mu(orto(b, d), 1 / 16), mu(frenteDe(d, u, f, z), .8)), d)) }), pe[0].Q, pe[1].Q, pe[0].K, pe[1].K, pe[0].A, pe[1].A, pe[0].T, pe[1].T, ...pe.map(q => { const d = nm(su(q.K, q.Q)); return nm(orto(ad(mu(orto(su(q.A, q.K), d), -1 / 16), mu(frenteDe(d, u, f, z), .8)), d)) })]
  // mãos: fechadas em volta da barra ou halter, ou abertas no chão
  const gx = [], gn = [], gd = [], modo = []
  ar.forEach((a, k) => { const g = k ? -1 : 1, b = nm(su(a[1], a[0])), ua = nm(su(a[0], S[k])), front = cr(cr(ua, c[11 + k]), b), dentro = [.7, -.25, -g]; let X, N, D = b, m = 0
    const vira = (n, ref) => dt(n, ref) < 0 ? mu(n, -1) : n, segura = (X0, ref) => { X = nm(X0); D = nm(orto(b, X)); N = vira(nm(cr(X, D)), ref) }
    if (plana) { m = 1; if (slug.startsWith('abdominal')) { N = nm(orto(su(hc, a[1]), b)); X = nm(cr(N, b)) } else { D = slug === 'infra' ? nm([b[0], 0, b[2]]) : [1, 0, 0]; N = [0, -1, 0]; X = [0, 0, -g] } }
    else if (slug === 'remada_unilateral' && k) { m = 1; D = [1, 0, 0]; N = [0, -1, 0]; X = [0, 0, -g] }
    else if (x.mao === 'solta') { m = 2; N = slug === 'lombar' ? nm(orto(mu(f, -1), b)) : nm(orto([.5, 0, -g], b)); X = nm(cr(N, b)) }
    else if (x.mao === 'palma') { m = 3; const d = pesoD(mid, ar), tras = mu(nm(cr(d, z)), -1); N = d; D = nm(ad(mu(tras, .75), [0, 0, -g * .66])); X = nm(cr(N, D)) }
    else if (x.eq === 'paralelas') { X = [1, 0, 0]; D = nm([0, -.72, g * .69]); N = nm([0, -.69, -g * .72]) }
    else if (x.eq === 'cross') segura(eixoX(S[k], a, g), mu(dentro, -1))
    else if (x.eq === 'voador' || x.eq === 'inverso' || x.eq === 'remada') segura([x.eq === 'remada' ? .12 : 0, 1, 0], x.eq === 'remada' ? [0, 0, -g] : [1, 0, -g])
    else if (x.eq === 'cavalinho') segura(su([mid[0], mid[1], 0], PIVO), [0, 0, -g])
    else if (x.eq === 'corda') segura(eixoC(b), [.2, 0, -g])
    else if (slug === 'eliptico') segura(su([a[1][0] * .4 + 34, 34, g * 18], a[1]), [.2, 0, -g])
    else if (slug === 'leg_press') segura([.25, 1, 0], [0, 0, -g])
    else if (x.dbn) segura(eixoN(b), dentro)
    else if (x.dbp) segura(orto([.2, 1, 0], b), dentro)
    else if (slug === 'esteira') segura(orto([.1, 1, 0], b), [0, 0, -g])
    else if (tem('db') && !x.dbz && slug !== 'agachamento_sumo' || x.rol || slug.startsWith('cadeira')) segura(slug === 'elevacao_lateral' ? orto([1, 0, 0], b) : [1, 0, 0], [0, -.2, -g])
    else { segura([0, 0, g], front); if (dt(N, front) * (['rosca_direta', 'rosca_scott', 'rosca_inclinada'].includes(slug) ? 1 : -1) < 0) N = mu(N, -1) }
    if (!cru && m === 0 && x.eq !== 'paralelas') N = mu(nm(cr(X, D)), SINAL[slug][k])
    gx.push(X); gn.push(N); gd.push(D); modo.push(m) })
  c.push(...gx, ...gn, ...gd)
  const RAIO = { voador: 2.1, inverso: 2.1 }; return { c, E, t, plana, foco, modo, raio: RAIO[x.eq] ?? (tem('rolo') || x.rol || slug === 'leg_press' ? 1.8 : 1.5) }
}
// a -> b é a descida (mais lenta) nestes; nos outros é a força (mais rápida)
const DESCE = ['supino_reto', 'supino_inclinado', 'supino_inclinado_smith', 'flexao', 'triceps_testa', 'triceps_frances', 'agachamento', 'leg_press', 'supino_halteres', 'agachamento_sumo', 'paralelas', 'pullover', 'stiff', 'afundo', 'bulgaro']
export const sv = x => x * x * x * (x * (6 * x - 15) + 10) * .45 + (1 - Math.cos(Math.PI * x)) / 2 * .55
// Uma repetição tem 90 quadros: 48 na volta lenta (2 s), 24 na força (1 s) e pausas. Só 49 poses diferentes são desenhadas.
export const POSES = Array.from({ length: 49 }, (_, i) => sv(i / 48))
export function ordem(slug) { const q = [], n = (k, v) => { for (let i = 0; i < k; i++) q.push(v) }; if (DESCE.includes(slug)) { for (let i = 0; i < 48; i++) q.push(i); n(6, 48); for (let i = 46; i >= 0; i -= 2) q.push(i); n(12, 0) } else { for (let i = 0; i < 48; i += 2) q.push(i); n(8, 48); for (let i = 47; i >= 0; i--) q.push(i); n(10, 0) } return q }
// segundo ângulo: quase sempre o lado oposto; nestes, de lado, para o banco não esconder o movimento
const AZ2 = { remada_cavalinho: 62, rosca_inclinada: 92, pullover_polia: 82, rosca_direta: 20, rosca_martelo: 20, rosca_scott: 24, encolhimento: 102, crossover: 66, panturrilha: 92, remada_baixa: 84, pulldown: 84, remada_curvada: 164, stiff: 80, levantamento_terra: 78, triceps_testa: 90, desenvolvimento: 80, face_pull: 94, gluteo_coice: 112, infra: 102, elevacao_frontal: 92, triceps_polia: 118, remada_alta: 100, supino_reto: 96, supino_halteres: 96, supino_inclinado: 92, supino_inclinado_smith: 6, pullover: 98, flexao: 88, leg_press: 112, prancha: 100, abdominal: 92, abdominal_bicicleta: 92, escalador: 92, lombar: 86, cadeira_extensora: 92, cadeira_flexora: 92, mesa_flexora: 86, elevacao_pelvica: 98, remada_unilateral: 84, triceps_coice: 82, crucifixo: 62, panturrilha_sentado: 98, cadeira_abdutora: 4, cadeira_adutora: 40 }
// quantos músculos da lista são os principais (os outros aparecem mais claros); sem nada aqui, só o primeiro
const DUPLO = { agachamento: 2, leg_press: 2, afundo: 2, bulgaro: 2, stiff: 2, levantamento_terra: 2, agachamento_sumo: 3, crucifixo_inverso: 2, face_pull: 2, remada_alta: 2, esteira: 2, bicicleta: 2, eliptico: 2, polichinelo: 3, escalador: 2 }
// Seta do movimento: segue a mão, o pé, o joelho... do lado de fora do corpo. r: folga em volta da peça
const SEGUE = { cab: ['agachamento', 'agachamento_sumo', 'afundo', 'bulgaro', 'paralelas', 'barra_fixa', 'flexao', 'abdominal', 'lombar'], pe: ['cadeira_extensora', 'mesa_flexora', 'cadeira_flexora', 'infra', 'gluteo_coice', 'leg_press'], calc: ['panturrilha'], joe: ['panturrilha_sentado'], quad: ['elevacao_pelvica'], omb: ['encolhimento'], joes: ['cadeira_abdutora', 'cadeira_adutora'], maos: ['crucifixo', 'crossover', 'elevacao_lateral', 'crucifixo_inverso', 'desenvolvimento', 'supino_inclinado', 'supino_halteres'], nada: ['prancha'] }
function setas(slug, co, fw, ri, up, F) {
  if (ANIM[slug].ciclo || X3[slug].n || SEGUE.nada.includes(slug)) return []
  const pr = p => { const q = su(p, co), w = dt(q, fw); return [.5 + dt(q, ri) / w * F / 2, .5 - dt(q, up) / w * F / 2] }, k = Object.keys(SEGUE).find(k => SEGUE[k].includes(slug)) || 'mao'
  const T = Array.from({ length: 13 }, (_, i) => quadro3(slug, i / 12, i / 12)), perto = (c, a) => ln(su(c[a], co)) < ln(su(c[a + 1], co)) ? 0 : 1, c0 = T[6].c
  const I = { cab: [3], pe: [19 + perto(c0, 19)], calc: [17 + perto(c0, 17)], joe: [15 + perto(c0, 15)], quad: [0], omb: [5, 6], joes: [15, 16], maos: [9, 10], mao: [9 + perto(c0, 9)] }[k]
  const L2 = I.map(j => {
    let P = T.map(q => pr(q.c[j])); const A = P[0], B = P[12], L = ln(su(B, A)), meio = mu(ad(A, B), .5)
    const min = .13; if (L < min) P = P.map(p => ad(meio, mu(su(p, meio), min / Math.max(L, .01))))
    return P.map(p => p.map(v => +v.toFixed(4))) // o lugar livre ao lado do corpo é escolhido em montar.py
  }), cx = P => (P[0][0] + P[12][0]) / 2
  return L2.length > 1 && (Math.abs(cx(L2[0]) - cx(L2[1])) < .16 || process.env.ANGULO === '2' && slug.startsWith('crucifixo')) ? [L2[perto(c0, I[0])]] : L2 // de lado, as duas se cruzariam: fica só a mais perto
}
export function cena(slug, ts, info) {
  const x = X3[slug], ang2 = process.env.ANGULO === '2', cic = ANIM[slug].ciclo, todos = [0, .25, .5, .75, 1].map(t => quadro3(slug, t, t)), az = (ang2 ? AZ2[slug] ?? (x.az < 90 ? x.az + (x.az < 35 ? 145 : 100) : x.az - 95) : x.az) * G, el = (x.el ?? 9) * G, dir = [Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)], F = 4.2
  const pts = [...todos[0].foco]; for (const q of todos) { q.c.forEach((p, i) => { if ([0, 3].includes(i) || (i >= 5 && i <= 10) || (i >= 13 && i <= 20)) for (const d of [[10, 0, 0], [-10, 0, 0], [0, i === 3 ? 13 : 7, 0], [0, -6, 0], [0, 0, 9], [0, 0, -9]]) pts.push(ad(p, d)) }); for (const e of q.E) if (!(e[0] === 0 && (e[11] > 2.5 || e[11] < 1))) { const a = e.slice(2, 5); if (e[0] === 2) pts.push(a); else for (const q of [a, e.slice(5, 8)]) { pts.push(q); if (e[0] === 1) for (const d of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]]) pts.push(ad(q, mu(d, e[11]))) } } }
  const fw = mu(dir, -1), ri = nm(cr(fw, [0, 1, 0])), up = cr(ri, fw), asp = 1; let ta = mu(pts.reduce(ad), 1 / pts.length), D = 900
  for (let k = 0; k < 40; k++) { const co = ad(ta, mu(dir, D)); let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const p of pts) { const q = su(p, co), w = dt(q, fw), X = dt(q, ri) / w * F, Y = dt(q, up) / w * F; a = Math.min(a, X); b = Math.max(b, X); c = Math.min(c, Y); d = Math.max(d, Y) } ta = ad(ta, ad(mu(ri, (a + b) / 2 * D / F), mu(up, (c + d) / 2 * D / F))); D *= Math.max((b - a) / (2 * asp * .95), (d - c) / (2 * .95)) }
  const co = ad(ta, mu(dir, D)), bits = M => M.reduce((s, m) => s | 1 << MUS.indexOf(m), 0), mask = bits(ANIM[slug].m), maux = bits(ANIM[slug].m.slice(DUPLO[slug] || 1)), out = []
  if (info) { const co = ad(ta, mu(dir, D * 1.02)); info.corpo = quadro3(slug, ts[0], ts[0]).c.filter((_, i) => i === 0 || i === 3 || (i >= 5 && i <= 10) || (i >= 13 && i <= 20)).map(p => { const q = su(p, co), w = dt(q, fw); return [.5 + dt(q, ri) / w * F / 2, .5 - dt(q, up) / w * F / 2] }) }
  if (info) Object.assign(info, { setas: setas(slug, ad(ta, mu(dir, D * 1.02)), fw, ri, up, F) })
  ts.forEach((t, i) => { const q = quadro3(slug, t, t), co = ad(ta, mu(dir, D * 1.02)); out.push(...co, ...ta, F, cic ? .5 : t, mask, q.E.length, t, q.plana ? 1 : 0, q.raio, maux, ...q.modo, ...q.c.flat(), ...q.E.flat()) })
  return Buffer.from(new Float32Array(out).buffer)
}
if (process.argv[2] === 'prova') { fs.mkdirSync('/tmp/p3', { recursive: true }); for (const s of process.argv.slice(3).length ? process.argv.slice(3) : Object.keys(X3)) fs.writeFileSync('/tmp/p3/' + s, (() => { const i = {}, b = cena(s, process.env.TS ? process.env.TS.split(',').map(Number) : ANIM[s].ciclo ? [0, .3] : [0, 1], i); fs.writeFileSync('/tmp/p3/' + s + '.json', JSON.stringify(i)); return b })()) }
// Quadros do vídeo: as poses diferentes vão para o desenho; a ordem e a seta vão para o .json, usado na montagem
if (process.argv[2] === 'video') { const V3 = process.env.ANGULO === '2' ? '/tmp/v3b' : '/tmp/v3'; fs.rmSync(V3, { recursive: true, force: true }); fs.mkdirSync(V3, { recursive: true }); for (const s of Object.keys(X3)) { const c = ANIM[s].ciclo, n = X3[s].n || 32, cic = c || X3[s].n, q = Array.from({ length: cic ? n : 0 }, (_, i) => i / n), info = {}, ts = c ? q : cic ? q.slice(0, n / 2 + 1).map(x => (1 - Math.cos(x * 2 * Math.PI)) / 2) : POSES, b = cena(s, ts, info), o = c ? q.map((_, i) => i) : cic ? q.map((_, i) => i <= n / 2 ? i : n - i) : ordem(s); fs.writeFileSync(V3 + '/' + s, b); fs.writeFileSync(V3 + '/' + s + '.json', JSON.stringify({ ordem: o, poses: ts, fim: c ? Math.round(n * .3) : ts.length - 1, desce: DESCE.includes(s), setas: info.setas })) } }
// Uma pose por exercício para as miniaturas (miniaturas.py), com a posição do corpo na tela
if (process.argv[2] === 'mini') { const D = '/tmp/mini'; fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true }); const INI = ['supino_reto', 'supino_halteres', 'supino_inclinado', 'supino_inclinado_smith', 'flexao', 'elevacao_pelvica']; for (const s of Object.keys(X3)) { const i = {}, b = cena(s, [ANIM[s].ciclo ? .3 : INI.includes(s) ? .55 : s.startsWith('rosca') ? .6 : 1], i); fs.writeFileSync(D + '/' + s, b); fs.writeFileSync(D + '/' + s + '.json', JSON.stringify({ corpo: i.corpo })) } }
