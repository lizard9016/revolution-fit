// Leva as poses para 3D. O corpo olha para +x, y é para cima, z é a direita dele.
// uso: node cena.mjs <exercício> <arquivo> [quadros: lista de instantes]
import fs from 'fs'
import { ANIM } from './animacoes.js'
import { pose, dobra } from './motor.js'
const G = Math.PI / 180, ad = (a, b) => a.map((x, i) => x + b[i]), su = (a, b) => a.map((x, i) => x - b[i]), mu = (a, s) => a.map(x => x * s), dt = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0), ln = a => Math.hypot(...a), nm = a => mu(a, 1 / (ln(a) + 1e-9)), cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], orto = (a, e) => su(a, mu(e, dt(a, e)))
const MUS = ['peito', 'costas', 'lombar', 'trapezio', 'abdomen', 'ombro', 'biceps', 'triceps', 'quadriceps', 'posterior', 'gluteo', 'panturrilha', 'abdutor', 'adutor']
const pol = (p, g, d) => [p[0] + Math.cos(g * G) * d, p[1] + Math.sin(g * G) * d]
const M3 = (p, z = 0) => [p[0] - 160, 213 - p[1], z]
// h3: mãos [frente, altura, lado] · az: ângulo da câmera (0 = de frente, 90 = de lado, 180 = de costas) · gz: abertura das mãos · fl: cotovelo para fora · st: abertura dos pés
const sent = { h: [150, 146], t: -90, foot: [190, 206], st: 12 }
const X3 = {
  supino_reto: { az: 38, el: 20, gz: 27, fl: 34 }, supino_inclinado: { az: 42, el: 14, gz: 20, fl: 26, dbz: 1 },
  crucifixo: { az: 20, v: { a: { ...sent, h3: [22, 118, 74] }, b: { h3: [60, 114, 7] } }, fl: 30, eq: 'voador' },
  crossover: { az: 24, v: { a: { h: [152, 119], t: -82, foot: [168, 206], foot2: [140, 203], ft2: 22, h3: [14, 164, 72] }, b: { h3: [40, 102, 8] } }, fl: 34, eq: 'cross' },
  flexao: { az: 34, gz: 26, fl: 30, el: 5 }, triceps_polia: { az: 62, gz: 8, fl: 4 }, triceps_testa: { az: 55, gz: 12, el: 18, fl: 4, mini: 1 }, triceps_frances: { az: 118, gz: 4, fl: 14 },
  puxada_frente: { az: 152, v: { a: { ...sent, h3: [4, 186.5, 40] }, b: { t: -98, h3: [6, 132, 40] } }, fl: 26, pd: 1, eq: 'puxador' },
  barra_fixa: { az: 154, v: { a: { h: [160, 148.5], t: -88, leg: [68, 166], h3: [2, 188, 34] }, b: { h: [157, 106], t: -94 } }, fl: 24, pd: 1, eq: 'barra' },
  remada_curvada: { az: 122, gz: 21, fl: 12, el: 16 }, remada_baixa: { az: 128, gz: 5, fl: 5, el: 16 }, remada_unilateral: { az: 112, fl: 3, gz: 20, el: 18 },
  desenvolvimento: { az: 26, v: { a: { ...sent, h3: [4, 134, 45] }, b: { h3: [2, 191.5, 20] } }, fl: 40, pd: 1, dbz: 1, eq: 'cadeira' },
  elevacao_lateral: { az: 24, v: { a: { h: [160, 118], t: -89, foot: [160, 206], h3: [6, 92, 25] }, b: { h3: [8, 152, 79] } }, fl: 6 },
  elevacao_frontal: { az: 40, gz: 16 },
  crucifixo_inverso: { az: 146, v: { a: { ...sent, h3: [52, 122, 10] }, b: { h3: [-6, 124, 74] } }, fl: 26, eq: 'inverso' },
  encolhimento: { az: 150, v: { a: { h: [160, 118], t: -89, foot: [160, 206], h3: [2, 91, 25], su: 0 }, b: { h3: [2, 100, 25], su: 9 } } },
  rosca_direta: { az: 68, gz: 21, mini: 1, el: 3 }, rosca_martelo: { az: 66, gz: 20, dbp: 1 }, rosca_scott: { az: 72, gz: 17, mini: 1, el: 6 },
  agachamento: { az: 48, gz: 30, st: 15, fl: 12, hz: 1 }, leg_press: { az: 84, st: 13, gz: 20, el: 13 }, cadeira_extensora: { az: 48, gz: 19 }, mesa_flexora: { az: 118, gz: 16, el: 18 }, stiff: { az: 122, gz: 20 }, levantamento_terra: { az: 116, gz: 21, st: 10 },
  afundo: { az: 52, gz: 21, st: 8 }, bulgaro: { az: 52, gz: 21, st: 8 }, elevacao_pelvica: { az: 70, gz: 24, st: 13, el: 10 },
  cadeira_abdutora: { az: 30, v: { a: { ...sent, st: 9, kz: 9, h3: [-6, 71, 23] }, b: { st: 38, kz: 33 } }, eq: 'cadeira', rol: 1 }, cadeira_adutora: { az: 8, el: 24, v: { a: { ...sent, st: 38, kz: 33, h3: [-6, 71, 23] }, b: { st: 9, kz: 9 } }, eq: 'cadeira', rol: -1 },
  panturrilha: { az: 132, gz: 21 }, abdominal: { az: 58, cab: 1, el: 20 }, infra: { az: 58, gz: 19, el: 18 }, prancha: { az: 66, gz: 15, el: 4 }, esteira: { az: 48, gz: 20 }, bicicleta: { az: 50, gz: 15 },
  supino_halteres: { az: 38, el: 20, gz: 22, fl: 32, dbz: 1 }, pullover: { az: 60, el: 16, gz: 4, fl: 10 }, paralelas: { az: 48, gz: 25, fl: 4, eq: 'paralelas' }, triceps_coice: { az: 104, gz: 19, el: 14 }, pulldown: { az: 120, gz: 18 },
  face_pull: { az: 138, v: { a: { h: [150, 119], t: -92, foot: [150, 206], h3: [52, 158, 7] }, b: { t: -95, h3: [8, 166, 27] } }, fl: 60, pu: 1, eq: 'corda' },
  remada_alta: { az: 26, v: { a: { h: [160, 118], t: -89, foot: [160, 206], h3: [14, 92, 9] }, b: { h3: [13, 143, 9] } }, fl: 50, pu: 1, mini: 1 },
  agachamento_sumo: { az: 24, st: 31, gz: 4, ps: 1 }, cadeira_flexora: { az: 60, gz: 19, el: 2 }, panturrilha_sentado: { az: 52, gz: 9, eq2: 'joelho' }, gluteo_coice: { az: 66, gz: 16, el: 14, st: 8 }, lombar: { az: 116, peito: 1, st: 9 },
  abdominal_bicicleta: { az: 56, cab: 1, el: 20 }, escalador: { az: 62, gz: 19, el: 8 }, eliptico: { az: 50, gz: 21, eq2: 'eliptico', n: 40 },
  polichinelo: { az: 14, n: 40, v: { fn: t => { const g = (-82 + 166 * t) * Math.PI / 180, p = Math.sin(t * Math.PI) * 5; return { h: [160, 118 - p + 4 * t], t: -89, foot: [160, 206 - p], st: 8 + 24 * t, h3: [3, 150 + p - 4 * t + Math.sin(g) * 61, 17 + Math.cos(g) * 58 - 6 * t] } } }, fl: 10 },
}
const UNI = ['triceps_frances', 'agachamento_sumo', 'pullover'], PLANA = ['flexao', 'prancha', 'abdominal', 'infra', 'gluteo_coice', 'escalador', 'abdominal_bicicleta']
function ik(a, b, l1, l2, polo) { let d = su(b, a), L = ln(d); const mx = l1 + l2 - .15; if (L > mx) { b = ad(a, mu(d, mx / L)); d = su(b, a); L = mx } const e = mu(d, 1 / L), c = (l1 * l1 + L * L - l2 * l2) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - c * c)); return [ad(ad(a, mu(e, c)), mu(nm(orto(polo, e)), h)), b] }
const frenteDe = (d, u, f, z) => nm(orto(ad(ad(mu(f, -dt(d, u) + Math.abs(dt(d, z))), mu(u, dt(d, f))), mu(f, .05)), d))
export function quadro3(slug, t, tc) {
  const s = ANIM[slug], x = X3[slug], o = x.v ? x.v.fn ? x.v.fn(t) : pose(x.v, t) : pose(s, s.fn ? tc : t), z = [0, 0, 1]
  const P = M3(o.h), u = [Math.cos(o.t * G), -Math.sin(o.t * G), 0], f = [u[1], -u[0], 0], S0 = pol(o.h, o.t, 58), cbg = o.cb ?? o.t, hu0 = [Math.cos(cbg * G), -Math.sin(cbg * G), 0], hu = nm(ad(hu0, [0, o.cb == null && u[1] > .3 ? .55 * (1 - u[1]) + .02 : ['remada_unilateral', 'flexao', 'prancha', 'stiff'].includes(slug) ? .28 : 0, 0])), hc = ad(ad(M3(S0), mu(hu, 21)), mu(f, 1.5))
  const S = [1, -1].map(g => ad(ad(P, mu(u, 55.5 + (o.su || 0))), [0, 0, g * 17.5]))
  const plana = PLANA.includes(slug)
  const ar = [0, 1].map(k => {
    const g = k ? -1 : 1, arm = k && o.arm2 || o.arm, hand = k && o.hand2 || o.hand; let e2, m2, gz = x.gz ?? 18
    if (x.peito) return ik(S[k], ad(ad(S0.concat(0).length && [S0[0] - 160, 213 - S0[1], 0], mu(f, 13)), ad(mu(u, -9), [0, 0, -g * 7])), 32, 32, ad(mu(u, -20), [0, 0, g * 14]))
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
  const tem = k => s.p?.find(q => q.t === k)
  if (!x.eq) for (const q of s.s || []) {
    const [a, b, c, d] = q.pad || q.fer, A = M3([a, b]), B = M3([c, d]), dir = nm(su(B, A)), L = ln(su(B, A))
    if (q.pad) box(ad(mu(ad(A, B), .5), slug === 'rosca_scott' && b < 120 ? [-4.5, -4.5, 0] : [0, 0, 0]), dir, [-dir[1], dir[0], 0], [L / 2 + 5, 4.6, slug === 'rosca_scott' && b < 120 ? 24 : 13], 2)
    else if (slug === 'triceps_polia' || slug === 'remada_baixa' && a === 280) cap(A, B, 2.6)
    else if (slug === 'esteira' && q.w === 9) box(mu(ad(A, B), .5), dir, [0, 1, 0], [L / 2 + 4, 3.4, 23], 4)
    else if (slug === 'esteira' && q.w === 8) box(mu(ad(A, B), .5), dir, [-dir[1], dir[0], 0], [L / 2 + 2, 3, 17], 2)
    else if (slug === 'bicicleta' && q.w === 7) box(mu(ad(A, B), .5), dir, [0, 1, 0], [L / 2, 2, 5], 1)
    else if (slug === 'bicicleta' && q.w === 4) { for (const g of [1, -1]) cap([18, 33, g * 4], pe[g > 0 ? 0 : 1].A.map((v, i) => i === 1 ? v - 6 : i === 2 ? g * 11 : v), 1.6); cil([18, 33, -4], [18, 33, 4], 11, 1) }
    else if (slug === 'bicicleta') cap(A, B, 3)
    else for (const g of [1, -1]) cap([A[0], A[1], g * (slug === 'esteira' ? 21 : slug === 'leg_press' && q.w ? 19 : 9)], [B[0], B[1], g * (slug === 'esteira' ? 21 : slug === 'leg_press' && q.w ? 19 : 9)], 1.8)
  }
  const cad = enc => { box([-10, 60, 0], [1, 0, 0], [0, 1, 0], [18, 4, 15]); cap([-10, 56, 0], [-10, 2, 0], 3); box([-10, 2, 0], [1, 0, 0], [0, 1, 0], [17, 2, 13], 1); if (enc) box([-25, 98, 0], [1, 0, 0], [0, 1, 0], [4, 34, 14]) }
  if (x.eq === 'cadeira') cad(1)
  if (x.eq === 'voador' || x.eq === 'inverso') { cad(x.eq === 'voador'); if (x.eq === 'inverso') { box([4.5, 112, 0], [1, 0, 0], [0, 1, 0], [4, 20, 9]); cap([8, 95, 0], [22, 2, 0], 2.4) } const tx = x.eq === 'voador' ? 38 : 32; for (const h of H) { cap([h[0], h[1] + 9, h[2]], [h[0], h[1] - 9, h[2]], 2.2, 1); cap([h[0], h[1] + 9, h[2]], [tx, 178, Math.sign(h[2]) * 42], 1.7) } cap([tx, 178, -42], [tx, 178, 42], 3); if (x.eq === 'voador') cap([-31, 2, 0], [-31, 178, 0], 3), cap([-31, 178, 0], [tx, 178, 0], 3); else cap([22, 2, 0], [30, 178, 0], 3), cap([30, 178, 0], [tx, 178, 0], 3) }
  if (x.eq === 'cross') for (const [k, g] of [[0, 1], [1, -1]]) { cap([-4, 0, g * 108], [-4, 196, g * 108], 3); cap([-4, 190, g * 106], H[k], .7); cap(ad(H[k], [-4, 0, 0]), ad(H[k], [4, 0, 0]), 1.7, 1) }
  if (x.eq === 'puxador') { cad(0); box([16, 71, 0], [1, 0, 0], [0, 1, 0], [5, 4, 18], 2); cap(ad(H[0], [0, 0, 12]), ad(H[1], [0, 0, -12]), 1.5); cap(mid, [mid[0], 214, 0], .7); cap([-0, 214, 0], [44, 214, 0], 3); cap([44, 214, 0], [44, 0, 0], 3.4); cap([16, 71, 0], [44, 60, 0], 2.4) }
  if (x.eq === 'paralelas') for (const g of [1, -1]) { cap([-34, 95, g * 25], [34, 95, g * 25], 1.8); cap([-28, 95, g * 25], [-32, 2, g * 30], 2.2); cap([28, 95, g * 25], [32, 2, g * 30], 2.2) }
  if (x.eq === 'corda') { cap([92, 0, 0], [92, 200, 0], 3.2); cap([88, 168, 0], [mid[0] + 10, mid[1], 0], .7); for (const h of H) cap([mid[0] + 10, mid[1], 0], ad(h, [-3, -1, 0]), 1.3, 1) }
  if (x.eq2 === 'joelho') { const c = mu(ad(pe[0].K, pe[1].K), .5); box([c[0] - 3, c[1] + 10, 0], [1, 0, 0], [0, 1, 0], [8, 4, 19]); for (const g of [1, -1]) cil([c[0] - 3, c[1] + 16, g * 22], [c[0] - 3, c[1] + 16, g * 27], 13); cap([c[0] - 3, c[1] + 16, -28], [c[0] - 3, c[1] + 16, 28], 1.4) }
  if (x.eq2 === 'eliptico') { box([4, 3, 0], [1, 0, 0], [0, 1, 0], [66, 3, 13], 1); cil([52, 26, -5], [52, 26, 5], 19, 1); cap([52, 26, 0], [58, 118, 0], 2.8); box([58, 122, 0], [1, .5, 0], [-.5, 1, 0], [7, 2.4, 11], 1); pe.forEach((q, i) => { const g = i ? -1 : 1, a = [q.A[0] + 5, q.A[1] - 8, g * 10]; box(a, [1, 0, 0], [0, 1, 0], [13, 1.8, 6], 1); cap([a[0] + 10, a[1] - 1, g * 10], [52, 26, g * 7], 1.8); cap(ad(H[i], [0, 8, 0]), [H[i][0] * .4 + 32, 34, g * 16], 1.7) }) }
  if (x.eq === 'barra') { cap([H[0][0], 188, -62], [H[0][0], 188, 62], 1.7); for (const g of [1, -1]) cap([2, 0, g * 62], [2, 188, g * 62], 2.8) }
  if (x.rol) pe.forEach((q, i) => { const g = i ? -1 : 1, c = ad(q.K, [-3, 0, g * x.rol * 9.5]); cil(ad(c, [-6, 0, 0]), ad(c, [6, 0, 0]), 5.5, 2); cap(c, [c[0] - 4, 56, c[2] * .5], 1.6) })
  if (tem('cabo') && !x.eq) { const de = M3(tem('cabo').de); cap(de, mid, .7); cap(ad(H[0], [0, 0, 6]), ad(H[1], [0, 0, -6]), 1.6) }
  if (tem('bar')) barra(mid, x.mini ? 46 : 62, x.mini ? 9 : 17); if (tem('nuca')) barra(ad(mid, [0, 0, 0]), 62, 17); if (tem('quadril')) { barra(ad(ad(P, mu(f, 13.5)), mu(u, 3)), 62, 10) }
  if (slug === 'bicicleta') { cap(ad(H[0], [0, 0, 4]), ad(H[1], [0, 0, -4]), 1.6, 1); cap(mid, [mid[0] - 6, mid[1] - 12, 0], 1.8) }
  if (tem('rolo')) { const c = mu(ad(pe[0].A, pe[1].A), .5), d = nm(su(pe[0].T, pe[0].A)), sh = nm(su(pe[0].A, pe[0].K)), n = nm(orto(d, sh)), q = ad(c, mu(slug.includes('flexora') ? mu(n, -1) : n, 9)); cil(ad(q, [0, 0, -19]), ad(q, [0, 0, 19]), 5.2, 2); const j = pe[0].K; for (const g of [1, -1]) cap(ad(q, [0, 0, g * 21]), [j[0], j[1] - 3, g * 21], 1.8) }
  if (tem('plataforma')) { const c = mu(ad(pe[0].A, pe[1].A), .5), n = nm([1, 1, 0]); box(ad(ad(c, mu(n, 8.5)), mu([-1, 1, 0], 5)), [1, 1, 0], [-1, 1, 0], [2.4, 27, 25], 0); for (const g of [1, -1]) cil(ad(ad(c, mu(n, 24)), [0, 0, g * 20]), ad(ad(c, mu(n, 24)), [0, 0, g * 27]), 13); for (const g of [1, -1]) cap(ad(c, mu(n, 10)), ad(ad(c, mu(n, 24)), [0, 0, g * 20]), 1.8) }
  if (tem('db')) { if (UNI.includes(slug)) { const d = nm(su(mid, mu(ad(ar[0][0], ar[1][0]), .5))); hal(ad(mid, mu(d, 5)), d) } else H.forEach((h, k) => { if (tem('db').so1 && k) return; hal(h, x.dbz ? [.15, 0, 1] : x.dbp ? orto([.2, 1, 0], nm(su(h, ar[k][0]))) : [1, 0, 0]) }) }
  if (PLANA.includes(slug)) box([0, .6, 0], [1, 0, 0], [0, 1, 0], [98, 1.2, 27], 1)
  const c = [P, u, f, hc, hu, ...S, ar[0][0], ar[1][0], ...H, ...ar.map((a, k) => { const d = nm(su(a[0], S[k])), b = su(a[1], a[0]); return nm(orto(ad(mu(orto(b, d), 1 / 16), mu(frenteDe(d, u, f, z), .8)), d)) }), pe[0].Q, pe[1].Q, pe[0].K, pe[1].K, pe[0].A, pe[1].A, pe[0].T, pe[1].T, ...pe.map(q => { const d = nm(su(q.K, q.Q)); return nm(orto(ad(mu(orto(su(q.A, q.K), d), -1 / 16), mu(frenteDe(d, u, f, z), .8)), d)) })]
  // mãos: fechadas em volta da barra ou halter, ou abertas no chão
  const gx = [], gn = [], gd = []
  ar.forEach((a, k) => { const g = k ? -1 : 1, b = nm(su(a[1], a[0])), ua = nm(su(a[0], S[k])), front = cr(cr(ua, c[11 + k]), b); let X, N, D = b
    if (plana) { if (slug.startsWith('abdominal')) { N = nm(orto(su(hc, a[1]), b)); X = nm(cr(N, b)) } else { D = slug === 'infra' ? nm([b[0], 0, b[2]]) : [1, 0, 0]; N = [0, -1, 0]; X = [0, 0, -g] } }
    else { const neutro = (tem('db') && !x.dbz && !UNI.includes(slug)) || (!(s.p || []).length && !x.eq), lado = neutro || x.dbp || ['voador', 'inverso', 'cross', 'corda', 'paralelas'].includes(x.eq) || UNI.includes(slug); X = nm(orto(x.dbp ? [.2, 1, 0] : neutro || x.eq === 'cross' || x.eq === 'corda' || UNI.includes(slug) ? [1, 0, 0] : x.eq === 'voador' || x.eq === 'inverso' ? [0, 1, 0] : [0, 0, g], b)); N = nm(cr(X, b)); if (lado) { if (N[2] * g > 0) N = mu(N, -1) } else if (dt(N, front) * (['rosca_direta', 'rosca_scott', 'remada_baixa'].includes(slug) ? 1 : -1) < 0) N = mu(N, -1) }
    gx.push(X); gn.push(N); gd.push(D) })
  c.push(...gx, ...gn, ...gd)
  return { c, E, t, plana }
}
// a -> b é a descida (mais lenta) nestes; nos outros é a força (mais rápida)
const DESCE = ['supino_reto', 'supino_inclinado', 'flexao', 'triceps_testa', 'triceps_frances', 'agachamento', 'leg_press', 'supino_halteres', 'agachamento_sumo', 'paralelas', 'pullover', 'stiff', 'afundo', 'bulgaro']
export const sv = x => x * x * x * (x * (6 * x - 15) + 10) * .45 + (1 - Math.cos(Math.PI * x)) / 2 * .55
// Uma repetição tem 90 quadros: 48 na volta lenta (2 s), 24 na força (1 s) e pausas. Só 49 poses diferentes são desenhadas.
export const POSES = Array.from({ length: 49 }, (_, i) => sv(i / 48))
export function ordem(slug) { const q = [], n = (k, v) => { for (let i = 0; i < k; i++) q.push(v) }; if (DESCE.includes(slug)) { for (let i = 0; i < 48; i++) q.push(i); n(6, 48); for (let i = 46; i >= 0; i -= 2) q.push(i); n(12, 0) } else { for (let i = 0; i < 48; i += 2) q.push(i); n(8, 48); for (let i = 47; i >= 0; i--) q.push(i); n(10, 0) } return q }
// segundo ângulo: quase sempre o lado oposto; nestes, de lado, para o banco não esconder o movimento
const AZ2 = { rosca_direta: 20, rosca_martelo: 20, rosca_scott: 24, encolhimento: 102, crossover: 66, panturrilha: 92, remada_baixa: 84, pulldown: 84, remada_curvada: 164, stiff: 80, levantamento_terra: 78, triceps_testa: 90, desenvolvimento: 80, face_pull: 94, gluteo_coice: 112, infra: 102, elevacao_frontal: 92, triceps_polia: 118, remada_alta: 100, supino_reto: 96, supino_halteres: 96, supino_inclinado: 92, pullover: 98, flexao: 88, leg_press: 112, prancha: 100, abdominal: 92, abdominal_bicicleta: 92, escalador: 92, lombar: 86, cadeira_extensora: 92, cadeira_flexora: 92, mesa_flexora: 86, elevacao_pelvica: 98, remada_unilateral: 84, triceps_coice: 82, crucifixo: 62, panturrilha_sentado: 98, cadeira_abdutora: 4, cadeira_adutora: 40 }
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
  const pts = []; for (const q of todos) { q.c.forEach((p, i) => { if ([0, 3].includes(i) || (i >= 5 && i <= 10) || (i >= 13 && i <= 20)) for (const d of [[10, 0, 0], [-10, 0, 0], [0, i === 3 ? 13 : 7, 0], [0, -6, 0], [0, 0, 9], [0, 0, -9]]) pts.push(ad(p, d)) }); for (const e of q.E) if (!(e[0] === 0 && (e[11] > 2.5 || e[11] < 1))) { const a = e.slice(2, 5); if (e[0] === 2) pts.push(a); else for (const q of [a, e.slice(5, 8)]) { pts.push(q); if (e[0] === 1) for (const d of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]]) pts.push(ad(q, mu(d, e[11]))) } } }
  const fw = mu(dir, -1), ri = nm(cr(fw, [0, 1, 0])), up = cr(ri, fw), asp = 1; let ta = mu(pts.reduce(ad), 1 / pts.length), D = 900
  for (let k = 0; k < 40; k++) { const co = ad(ta, mu(dir, D)); let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const p of pts) { const q = su(p, co), w = dt(q, fw), X = dt(q, ri) / w * F, Y = dt(q, up) / w * F; a = Math.min(a, X); b = Math.max(b, X); c = Math.min(c, Y); d = Math.max(d, Y) } ta = ad(ta, ad(mu(ri, (a + b) / 2 * D / F), mu(up, (c + d) / 2 * D / F))); D *= Math.max((b - a) / (2 * asp * .95), (d - c) / (2 * .95)) }
  const co = ad(ta, mu(dir, D)), bits = M => M.reduce((s, m) => s | 1 << MUS.indexOf(m), 0), mask = bits(ANIM[slug].m), maux = bits(ANIM[slug].m.slice(DUPLO[slug] || 1)), out = []
  if (info) { const co = ad(ta, mu(dir, D * 1.02)); info.corpo = quadro3(slug, ts[0], ts[0]).c.filter((_, i) => i === 0 || i === 3 || (i >= 5 && i <= 10) || (i >= 13 && i <= 20)).map(p => { const q = su(p, co), w = dt(q, fw); return [.5 + dt(q, ri) / w * F / 2, .5 - dt(q, up) / w * F / 2] }) }
  if (info) Object.assign(info, { setas: setas(slug, ad(ta, mu(dir, D * 1.02)), fw, ri, up, F) })
  ts.forEach((t, i) => { const q = quadro3(slug, t, t), co = ad(ta, mu(dir, D * 1.02)); out.push(...co, ...ta, F, cic ? .5 : t, mask, q.E.length, t, q.plana ? 1 : 0, 0, maux, 0, 0, ...q.c.flat(), ...q.E.flat()) })
  return Buffer.from(new Float32Array(out).buffer)
}
if (process.argv[2] === 'prova') { fs.mkdirSync('/tmp/p3', { recursive: true }); for (const s of process.argv.slice(3).length ? process.argv.slice(3) : Object.keys(X3)) fs.writeFileSync('/tmp/p3/' + s, (() => { const i = {}, b = cena(s, process.env.TS ? process.env.TS.split(',').map(Number) : ANIM[s].ciclo ? [0, .3] : [0, 1], i); fs.writeFileSync('/tmp/p3/' + s + '.json', JSON.stringify(i)); return b })()) }
// Quadros do vídeo: as poses diferentes vão para o desenho; a ordem e a seta vão para o .json, usado na montagem
if (process.argv[2] === 'video') { const V3 = process.env.ANGULO === '2' ? '/tmp/v3b' : '/tmp/v3'; fs.rmSync(V3, { recursive: true, force: true }); fs.mkdirSync(V3, { recursive: true }); for (const s of Object.keys(X3)) { const c = ANIM[s].ciclo, n = X3[s].n || 32, cic = c || X3[s].n, q = Array.from({ length: cic ? n : 0 }, (_, i) => i / n), info = {}, ts = c ? q : cic ? q.slice(0, n / 2 + 1).map(x => (1 - Math.cos(x * 2 * Math.PI)) / 2) : POSES, b = cena(s, ts, info), o = c ? q.map((_, i) => i) : cic ? q.map((_, i) => i <= n / 2 ? i : n - i) : ordem(s); fs.writeFileSync(V3 + '/' + s, b); fs.writeFileSync(V3 + '/' + s + '.json', JSON.stringify({ ordem: o, poses: ts, fim: c ? Math.round(n * .3) : ts.length - 1, desce: DESCE.includes(s), setas: info.setas })) } }
// Uma pose por exercício para as miniaturas (miniaturas.py), com a posição do corpo na tela
if (process.argv[2] === 'mini') { const D = '/tmp/mini'; fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true }); const INI = ['supino_reto', 'supino_halteres', 'supino_inclinado', 'flexao', 'elevacao_pelvica']; for (const s of Object.keys(X3)) { const i = {}, b = cena(s, [ANIM[s].ciclo ? .3 : INI.includes(s) ? .55 : s.startsWith('rosca') ? .6 : 1], i); fs.writeFileSync(D + '/' + s, b); fs.writeFileSync(D + '/' + s + '.json', JSON.stringify({ corpo: i.corpo })) } }
