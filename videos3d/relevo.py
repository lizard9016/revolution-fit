# Segunda camada de detalhe do corpo: divide a malha mais uma vez e esculpe músculos, tendões, rosto suave, dobras do tecido e as medidas do tênis.
# Gera /tmp/v4/det.npz (homem) e det-f.npz (mulher). uso: SEXO=m|f python3 relevo.py   (depois de molde.py)
import numpy as np, scipy.sparse as sp, os, mova
from mova import nm, orto
FE = os.environ.get('SEXO') == 'f'; co = mova.Corpo(det=False); K1 = .92 if not FE else .36 # na mulher o músculo aparece mais suave
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); ga = lambda x, c, s: np.exp(-((x - c) / s) ** 2); fx = lambda v, a, b, m: ss(a - m, a + m, v) * (1 - ss(b - m, b + m, v))
def divide(T4, n): # quadrados em quadrados, com as regras de Catmull-Clark
    a = T4; nf = len(a); E = np.sort(np.concatenate([a[:, [0, 1]], a[:, [1, 2]], a[:, [2, 3]], a[:, [3, 0]]]), 1); u, inv, cnt = np.unique(E, axis=0, return_inverse=True, return_counts=True); inv = inv.ravel(); ne = len(u); ei = inv.reshape(4, nf).T
    cen = sp.coo_matrix((np.full(4 * nf, .25), (np.repeat(np.arange(nf), 4), a.ravel())), (nf, n)).tocsr(); mei = sp.coo_matrix((np.full(2 * ne, .5), (np.repeat(np.arange(ne), 2), u.ravel())), (ne, n)).tocsr()
    fe = sp.coo_matrix((np.ones(4 * nf), (inv, np.tile(np.arange(nf), 4))), (ne, nf)).tocsr(); dois = cnt == 2; ar = sp.diags(np.where(dois, .5, 1.)) @ mei + sp.diags(np.where(dois, .25, 0.)) @ (fe @ cen)
    vf = sp.coo_matrix((np.ones(4 * nf), (a.ravel(), np.repeat(np.arange(nf), 4))), (n, nf)).tocsr(); ve = sp.coo_matrix((np.ones(2 * ne), (u.ravel(), np.repeat(np.arange(ne), 2))), (n, ne)).tocsr(); kf = np.asarray(vf.sum(1)).ravel(); ke = np.asarray(ve.sum(1)).ravel(); bo = np.asarray((ve @ sp.diags((cnt == 1) * 1.)).sum(1)).ravel()
    m = np.maximum(ke, 1); dentro = (bo == 0) & (kf > 0); vi = sp.diags(np.where(dentro, 1 / m / np.maximum(kf, 1), 0)) @ (vf @ cen) + sp.diags(np.where(dentro, 2 / m / m, 0)) @ (ve @ mei) + sp.diags(np.where(dentro, (m - 3) / m, 1.)) # borda: fica no lugar
    return sp.vstack([vi, cen, ar]).tocsr(), np.stack([np.stack([a[:, q], ei[:, q] + n + nf, np.arange(nf) + n, ei[:, q - 1] + n + nf], 1) for q in range(4)], 1).reshape(-1, 4)
Q = np.concatenate([co.T[:len(co.T) // 2], co.T[len(co.T) // 2:][:, 2:]], 1); SB2, Q2 = divide(Q, co.SB.shape[0]); M = (SB2 @ co.SB).tocsr(); M = sp.diags(1 / np.asarray(M.sum(1)).ravel()) @ M; M = M.tocsr(); M.data[np.abs(M.data) < 1e-5] = 0; M.eliminate_zeros()
T = np.concatenate([Q2[:, [0, 1, 2]], Q2[:, [0, 2, 3]]]).astype('i4'); R = M @ co.P; N = mova.normais(R, T)
# as medidas saem sempre do corpo do homem: a mulher tem os mesmos pontos
if FE: z = np.load('/tmp/v4/corpo.npz', allow_pickle=True); Pm = z['P'].copy(); Pm[:, 1] -= float(z['chao']); n0 = len(Pm); Ph = np.vstack([Pm, np.tile(Pm[co.z['cab'][:n0].argmax()], (len(co.P) - n0, 1))]); os.environ['SEXO'] = 'm'; hm = mova.Corpo(det=False); J = hm.J; H = M @ Ph
else: J = co.J; H = R
os.environ['SEXO'] = 'f' if FE else 'm'; at = {k: M @ v for k, v in co.z.items()}; mus = np.clip(M @ co.mus, 0, 1); MU = {k: mus[:, i] for i, k in enumerate(mova.MUS)}; x, y, az = H[:, 0], H[:, 1], np.abs(H[:, 2]); Hz = np.stack([x, y, az], 1)
peso = lambda *p: M @ co.We[:, [i for i, b in enumerate(co.BO) if b.startswith(p)]].sum(1)
bra = peso('upperarm', 'lowerarm', 'wrist', 'finger', 'metacarpal'); mao = peso('wrist', 'finger', 'metacarpal'); per = peso('upperleg', 'lowerleg'); pe = peso('foot', 'toe'); cab = peso('head', 'jaw', 'orbic', 'levat', 'ocul', 'risor', 'temporal', 'tongue', 'special', 'oris', 'eye'); tro = 1 - np.clip(bra + per + pe + cab, 0, 1)
h0 = 86.8 # do quadril até o chão, na altura usada em molde.py
Y = y - h0; D = np.zeros(len(H))
def membro(a, b, frente, fora):
    d = nm(b - a); q = Hz - a; f = nm(orto(frente, d)); l = nm(orto(fora - f * (fora @ f), d)); return q @ d / np.linalg.norm(b - a), np.degrees(np.arctan2(q @ l, q @ f))
Aj = lambda b: J[b + '.R.h']
Q0, K0, A0, S0, E0, W0 = [Aj(b) for b in ('upperleg01', 'lowerleg01', 'foot', 'upperarm01', 'lowerarm01', 'wrist')]
dif = lambda g, c: (g - c + 180) % 360 - 180
# volume de cada músculo e o sulco entre eles
for k, v, s in (('peito', .42, .22), ('ombro', .36, .30), ('biceps', .40, .26), ('triceps', .38, .24), ('quadriceps', .34, .20), ('posterior', .26, .16), ('panturrilha', .40, .22), ('costas', .34, .20), ('trapezio', .18, .14), ('gluteo', .22, .16), ('adutor', .10, .08)): D += v * ss(.15, .95, MU[k]) - s * ga(MU[k], .42, .24) * (MU[k] > .02)
t, g = membro(Q0, K0, np.array([1., 0, 0]), np.array([0, 0, 1.])); p_ = ss(.4, .8, per) * (y > K0[1] - 3)
D += p_ * (-.30 * ga(dif(g, 24), 0, 9) * fx(t, .22, .80, .08) - .30 * ga(dif(g, -20), 0, 9) * fx(t, .36, .84, .07) + .55 * ga(t, .84, .085) * ga(dif(g, -44), 0, 20) + .28 * ga(t, .52, .24) * ga(dif(g, 58), 0, 26) + .24 * ga(t, .74, .10) * ga(dif(g, 40), 0, 17) - .22 * ga(dif(g, 100), 0, 10) * fx(t, .2, .85, .08) - .22 * ga(dif(g, 180), 0, 9) * fx(t, .35, .95, .08) - .20 * ga(dif(g, 6), 0, 7) * fx(t, .80, .90, .03))
rot = K0 + np.array([5.2, 1.0, -.3]); dr = np.linalg.norm((Hz - rot) * [.5, .92, 1.05], axis=1); D += (x > K0[0]) * p_ * (.34 * (1 - ss(2.0, 3.0, dr)) - .24 * ga(dr, 3.7, .8)) # patela
t, g = membro(K0, A0, np.array([1., 0, 0]), np.array([0, 0, 1.])); b_ = ss(.4, .8, per) * (y < K0[1] - 1)
D += b_ * (-.34 * ga(dif(g, 180), 0, 8) * fx(t, .10, .46, .06) + .30 * ga(t, .26, .11) * ga(dif(g, -128), 0, 26) + .22 * ga(t, .24, .11) * ga(dif(g, 138), 0, 24) - .26 * ga(dif(g, 92), 0, 10) * fx(t, .08, .60, .08) + .20 * ga(dif(g, -14), 0, 11) * fx(t, .12, .80, .1) - .16 * ga(dif(g, 14), 0, 8) * fx(t, .12, .75, .1) + .26 * ga(dif(g, 180), 0, 14) * fx(t, .66, 1.0, .08) - .22 * (ga(dif(g, 146), 0, 11) + ga(dif(g, -146), 0, 11)) * fx(t, .62, 1.0, .08))
af = nm(orto(W0 - E0, nm(E0 - S0))); t, g = membro(S0, E0, af, np.array([0, .6, .8])); bz = ss(.4, .75, bra) * (1 - ss(.92, 1.04, t))
D += bz * (-.20 * ga(dif(g, 60), 0, 11) * fx(t, .34, .92, .07) - .18 * ga(dif(g, -66), 0, 11) * fx(t, .34, .92, .07) - .24 * ga(dif(g, 186), 0, 12) * fx(t, .50, .92, .08) + .20 * ga(t, .42, .13) * ga(dif(g, 150), 0, 22) + .22 * ga(t, .58, .16) * ga(dif(g, -4), 0, 24)) + (1 - ss(.45, .6, t)) * ss(.2, .6, MU['ombro']) * (-.15 * ga(dif(g, 48), 0, 9) - .13 * ga(dif(g, 128), 0, 9))
t, g = membro(E0, W0, af, np.array([0, .6, .8])); an = ss(.5, .9, bra) * (1 - ss(.2, .6, mao)) * ss(-.02, .06, t)
D += an * (.26 * ga(t, .22, .16) * ga(dif(g, 50), 0, 30) - .20 * ga(dif(g, 14), 0, 9) * fx(t, .10, .62, .08) - .17 * ga(dif(g, 96), 0, 9) * fx(t, .12, .80, .08) - .16 * ga(dif(g, 170), 0, 10) * fx(t, .08, .85, .08) + .13 * ga(dif(g, -4), 0, 6) * fx(t, .74, .98, .04) + .13 * ga(dif(g, -28), 0, 6) * fx(t, .74, .98, .04)); ol = np.linalg.norm(Hz - (E0 - af * 3.0), axis=1); D += .22 * (1 - ss(.8, 2.2, ol))
# tronco
fr = ss(-.05, .45, N[:, 0]) * ss(.3, .7, tro); co_ = ss(-.05, .45, -N[:, 0]) * ss(.3, .7, tro); abd = fr * fx(Y, 9, 45, 2) * (1 - ss(8.2, 10.2, az))
D += abd * (.20 - .34 * ga(az, 0, 1.1) * fx(Y, 13, 46, 2) - sum(k * ga(Y, c + az * .10, .95) * ss(.2, 1.2, az) for c, k in ((22.5, .22), (29.6, .34), (36.4, .36), (42.6, .24)))) - fr * .34 * ga(az, np.interp(Y, [10, 22, 34, 44], [5.6, 8.0, 9.0, 9.4]), 1.15) * fx(Y, 14, 43, 3)
um = np.hypot(Y - 20.0, az); D -= fr * .42 * ga(um, 0, .8)
D -= fr * .30 * ga(az, 0, 1.0) * fx(Y, 45, 60, 2)
for c in (31.5, 35.5, 39.5): D += ss(.3, .7, tro) * .20 * ga(Y - (az - 12.5) * .75, c, .95) * fx(az, 11.6, 15.8, .7) * ss(-.3, .2, N[:, 0]) # serrátil
D += co_ * (-.55 * ga(az, 0, 1.25) * fx(Y, 13, 62, 3) + .34 * ga(az, 3.6, 1.7) * fx(Y, 13, 44, 4) - .20 * ga(az, 6.6, 1.1) * fx(Y, 15, 36, 3)); esc = (Hz - np.array([-9, h0 + 50, 11.5])) @ nm(np.array([0, .30, -1.])); D += co_ * .24 * ga(esc, 0, 1.2) * fx(Y, 42, 57, 2) - co_ * .20 * ga(esc, 2.4, 1.2) * fx(Y, 42, 57, 2)
D -= co_ * .30 * (ga(az, 4.6, 1.0) * ga(Y, 14.2, 1.1)) # covinhas da lombar
def seg(a, b, r): v = b - a; s = np.clip((Hz - a) @ v / (v @ v), 0, 1); return ga(np.linalg.norm(Hz - a - s[:, None] * v, axis=1), 0, r)
H0 = np.array([0, h0, 0]); cl = seg(H0 + [6.6, 63.6, 2.6], H0 + [6.0, 66.4, 14.5], 2.2); D += cl * .26 * (1 - bra); D -= seg(H0 + [7.0, 60.9, 5.5], H0 + [6.6, 63.4, 14.5], 2.0) * .20 * (1 - bra); D += seg(H0 + [7.6, 64.5, 1.6], H0 + [1.8, 80.0, 7.0], 2.0) * .34 * (Y > 62); D -= .30 * ga(np.linalg.norm(Hz - (H0 + [7.6, 63.4, 0]), axis=1), 0, 2.0)
D *= K1
# rosto: só o volume da testa, do nariz e do queixo, sem olhos nem boca
q = R - (co.r['HC'] + np.array([-3.5, -7.0, 0]) * (co.r['HC'][1] / (88.5 + h0))); rr = np.linalg.norm(q, axis=1); d = q / rr[:, None]; el = np.degrees(np.arcsin(np.clip(d[:, 1], -1, 1))); lo = np.degrees(np.arctan2(d[:, 2], d[:, 0])); ro = ss(.6, .95, cab) * (np.abs(lo) < 80) * (1 - ss(-1.2, .3, at['cab']))
rosto = ro * (.20 * ga(lo, 0, 30) * ga(el, 13, 7) - .22 * ga(np.abs(lo), 20, 11) * ga(el, 1, 8) + .24 * ga(np.abs(lo), 38, 13) * ga(el, -8, 10) + .20 * ga(lo, 0, 18) * ga(el, -46, 9)); D += rosto * (.8 if FE else 1)
# tecido: cola no corpo, com dobras no quadril e na barra
def ruido(p, s=0):
    i = np.floor(p).astype(np.int64); f = p - i; f = f * f * (3 - 2 * f); r = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): h = (i[:, 0] + a) * 374761393 + (i[:, 1] + b) * 668265263 + (i[:, 2] + c) * 2147483647 + s * 7919; h = (h ^ (h >> 13)) * 1274126177 & 0xffffffff; r = r + ((h ^ (h >> 16)) & 0xffff) / 65535. * (f[:, 0] if a else 1 - f[:, 0]) * (f[:, 1] if b else 1 - f[:, 1]) * (f[:, 2] if c else 1 - f[:, 2])
    return r
be = at['ber']; rou = ss(-.3, .8, be); q = np.stack([x * .16, (Y + az * .45) * .42, np.sign(H[:, 2]) * 9 + az * .13], 1); w = ruido(q) - .5 + .5 * (ruido(q * 2.1, 5) - .5); vir = 1 - np.abs(ruido(np.stack([x * .12, (Y - az * .7) * .34, H[:, 2] * .12], 1), 3) * 2 - 1); hip = ga(Y, 12, 9)
D = D * (1 - rou * (.55 if not FE else .4)) + rou * ((.34 * w + .30 * (vir ** 4 - .2)) * (.35 + .8 * hip) + .10 * ga(be, .55, .35) - .09 * ga(be, 1.35, .28))
D *= 1 - np.clip(ss(.3, .7, mao) + pe * 1.2 + (at['ten'] > .5) * 1., 0, 1); D[at['cab'] > .2] = 0
# para a luz: onde a pele é mais corada, onde há veias e as medidas do tênis
cor = np.zeros(len(H))
for c, r, k in ((K0 + [4, 0, 0], 6, .8), (E0 - af * 2.5, 4.5, .8), (Aj('finger3-1'), 4, .7), (H0 + [6, 60, 4], 10, .25), (S0 + [0, 3, 2], 7, .3)): cor = np.maximum(cor, k * ga(np.linalg.norm(Hz - c, axis=1), 0, r))
cor = np.maximum(cor, ss(.4, .9, cab) * .22 + ss(.4, .9, mao) * .30); vei = np.clip(an * (1 - ss(.8, 1, t)) + bz * .55 * ga(dif(g, 0), 0, 50) + ss(.3, .7, mao) * .5, 0, 1) * (1 if not FE else .25)
A0r = co.J['foot.R.h']; tn = {}; sl = np.zeros(len(R)); ll = np.zeros(len(R))
for s in 'RL': a = co.J[f'foot.{s}.h']; d = co.J[f'toe2-3.{s}.t'] - a; d[1] = 0; d = nm(d); l = np.array([-d[2], 0, d[0]]); m = (R[:, 2] > 0) == (s == 'R'); sl[m] = ((R - a) @ d)[m] + 5.9 * (.93 if FE else 1); ll[m] = ((R - a) @ l)[m] * (1 if s == 'R' else -1)
sp.save_npz(f"/tmp/v4/sub{'-f' if FE else ''}.npz", M); np.savez(f"/tmp/v4/det{'-f' if FE else ''}.npz", T=T, D=D.astype('f4'), cor=cor.astype('f4'), vei=vei.astype('f4'), sl=sl.astype('f4'), ll=ll.astype('f4')); print('ok', M.shape, M.nnz, len(T), 'relevo', D.min().round(2), D.max().round(2))
