# Prepara o corpo humano (MakeHuman, domínio livre CC0): forma, ossos, pele, roupa e mapa dos músculos. Gera /tmp/v4/corpo.npz (homem) ou corpo-f.npz (mulher)
# uso: python3 molde.py <pasta data do makehuman> [f]   (o homem primeiro: a mulher usa o mapa de músculos dele, ponto por ponto)
import json, sys, os, numpy as np, scipy.sparse as sp
D = sys.argv[1] + '/'; FE = sys.argv[2:] == ['f']; SU = '-f' if FE else ''; V = []; F = []; g = None
for l in open(D + '3dobjs/base.obj'):
    if l.startswith('v '): V.append([float(x) for x in l.split()[1:4]])
    elif l.startswith('g '): g = l.split()[1]
    elif l.startswith('f ') and g == 'body': F.append([int(x.split('/')[0]) - 1 for x in l.split()[1:]])
V = np.array(V); F = np.array(F)
def alvo(n, k):
    p = D + 'targets/macrodetails/' + n + '.target'
    if os.path.exists(p):
        for l in open(p):
            if l[0] != '#' and l.strip(): i, x, y, z = l.split(); V[int(i)] += k * np.array([float(x), float(y), float(z)])
if FE: alvo('caucasian-female-young', 1); alvo('universal-female-young-averagemuscle-averageweight', .30); alvo('universal-female-young-maxmuscle-averageweight', .40); alvo('universal-female-young-maxmuscle-minweight', .30); alvo('proportions/female-young-maxmuscle-averageweight-idealproportions', .9)
else: alvo('caucasian-male-young', 1); alvo('universal-male-young-maxmuscle-averageweight', .72); alvo('universal-male-young-averagemuscle-averageweight', .16); alvo('universal-male-young-maxmuscle-minweight', .12); alvo('proportions/male-young-maxmuscle-averageweight-idealproportions', .8)
P = np.stack([V[:, 2], V[:, 1], -V[:, 0]], 1) * 10.5 # frente = x, cima = y, direita dele = z, em cm
S = json.load(open(D + 'rigs/default.mhskel')); J = {k: P[v].mean(0) for k, v in S['joints'].items()}; W = json.load(open(D + 'rigs/default_weights.mhw'))['weights']
oss = lambda n, e='head': J[S['bones'][n][e]]
us = np.unique(F); mp = -np.ones(len(P), int); mp[us] = np.arange(len(us)); F = mp[F]; P = P[us]; n = len(P); chao = P[:, 1].min()
BO = list(W); We = np.zeros((n, len(BO)))
for j, b in enumerate(BO):
    a = np.array([[mp[int(i)], w] for i, w in W[b] if mp[int(i)] >= 0]); 
    if len(a): We[a[:, 0].astype(int), j] = a[:, 1]
We /= We.sum(1, keepdims=True) + 1e-9
peso = lambda f: We[:, [i for i, b in enumerate(BO) if f(b)]].sum(1)
# vizinhança para alisar
E = np.unique(np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 3]], F[:, [3, 0]]]), 1), axis=0); A = sp.coo_matrix((np.ones(len(E) * 2), (np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]])), (n, n)).tocsr(); L = sp.diags(1 / np.asarray(A.sum(1)).ravel()) @ A
def normais(P, F):
    N = np.zeros_like(P); f = np.cross(P[F[:, 2]] - P[F[:, 0]], P[F[:, 3]] - P[F[:, 1]]); [np.add.at(N, F[:, i], f) for i in range(4)]; return N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-9)
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def alisa(P, m, k, f=.6):
    for _ in range(k): P = P + (L @ P - P) * (m * f)[:, None]
    return P
# --- músculos mais marcados: realça o relevo do corpo (menos cabeça, mãos e pés)
ca = peso(lambda b: b == 'head' or b in ('jaw', 'neck03') or any(k in b for k in ['orbic', 'levat', 'ocul', 'risor', 'temporal', 'tongue', 'special', 'oris', 'eye'])); mao = peso(lambda b: b.startswith(('wrist', 'finger', 'metacarpal'))); pe = peso(lambda b: b.startswith(('foot', 'toe')))
liso = alisa(P, np.ones(n), 14, .5); liv = 1 - np.clip(ca + mao + pe, 0, 1); N = normais(P, F); rel = np.clip(((P - liso) * N).sum(1), -1, 1); lar = alisa(P, np.ones(n), 60, .6); r2 = np.clip(((liso - lar) * N).sum(1), -1.2, 1.2); P = P + N * ((L @ rel * (.8 if FE else 1.25) + r2 * (.12 if FE else .35)) * liv)[:, None]
HC = np.array([5., 88.5, 0]); HR = np.array([1.5, 81.5, 0]); kc = 1
if FE: Pm = np.load('/tmp/v4/base.npz')['P']; cc = ca > .5; a, b = P[cc], Pm[cc]; kc = float((a.std(0) / b.std(0)).mean()); HC, HR = [(p - b.mean(0)) * kc + a.mean(0) for p in (HC, HR)]; print('cabeça da mulher', kc)
topo = P[:, 1].max(); print('cabeça', HC, 'topo', topo, 'chão', chao)
if not FE: np.savez('/tmp/v4/base.npz', P=P, F=F)
# --- rosto: sem olhos, boca nem nariz marcados
q = P - HR; R = np.linalg.norm(q, axis=1); d = q / R[:, None]; eixo = np.array([np.cos(np.radians(-4)), -np.sin(np.radians(-4)), 0]); ang = np.degrees(np.arccos(np.clip(d @ eixo, -1, 1))); cb = (ca > .12) & (ang < 95); dc, Rc = d[cb], R[cb]
KS = 72; lim = lambda ct: 62 - 10 * np.maximum(0, -ct) ** 1.4; anel = np.linspace(0, 1.1, 23); lat = np.array([0, 0, 1.]); sob = np.cross(lat, eixo); D2 = np.concatenate([[eixo]] + [(lambda b: np.cos(b)[:, None] * eixo + np.sin(b)[:, None] * (np.cos(t)[:, None] * sob + np.sin(t)[:, None] * lat))(np.radians(a * lim(np.cos(t)))) for a in anel[1:] for t in [np.arange(KS) * 2 * np.pi / KS]])
co = np.clip(D2 @ dc.T, -1, 1); fora = np.array([Rc[c >= min(np.cos(np.radians(4.5)), np.partition(c, -4)[-4])].max() for c in co]); g2 = np.exp((np.clip(D2 @ D2.T, -1, 1) - 1) / (np.radians(12) ** 2)); g2 /= g2.sum(1, keepdims=True); Rm = g2 @ fora - .25
gb = np.exp((co - 1) / (np.radians(2.5) ** 2)); gb /= gb.sum(1, keepdims=True); borda = ss(.72, 1.0, np.r_[0, np.repeat(anel[1:], KS)]); Rm = Rm * (1 - borda) + (gb @ Rc - .06) * borda
F = F[~((ca[F] > .12) & (ang[F] < lim(((d @ sob) / (np.sin(np.radians(np.maximum(ang, 1)))))[F]))).all(1)]; b0 = len(P); P = np.vstack([P, HR + D2 * Rm[:, None]]); We = np.vstack([We, np.tile(We[np.argmax(ca * (ang < 20))], (len(D2), 1))]); We[b0:] = 0; We[b0:, BO.index('head')] = 1
Fn = [[b0, b0 + 1 + k, b0 + 1 + (k + 1) % KS, b0 + 1 + (k + 1) % KS] for k in range(KS)] + [[b0 + 1 + a * KS + k, b0 + 1 + (a + 1) * KS + k, b0 + 1 + (a + 1) * KS + (k + 1) % KS, b0 + 1 + a * KS + (k + 1) % KS] for a in range(len(anel) - 2) for k in range(KS)]
F = np.vstack([F, np.array(Fn)[:, ::-1]]) if np.cross(P[Fn[80][1]] - P[Fn[80][0]], P[Fn[80][2]] - P[Fn[80][0]]) @ (P[Fn[80][0]] - HR) < 0 else np.vstack([F, Fn])
n = len(P); E = np.unique(np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 3]], F[:, [3, 0]]]), 1), axis=0); E = E[E[:, 0] != E[:, 1]]; A = sp.coo_matrix((np.ones(len(E) * 2), (np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]])), (n, n)).tocsr(); L = sp.diags(1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A
ca = np.r_[ca, np.ones(len(D2))]; pe = peso(lambda b: b.startswith(('foot', 'toe')))
# --- tênis e meia: tira o pé descalço e põe um calçado
chao -= .9; h = P[:, 1] - chao; F = F[~((pe[F] > .3) & (h[F] < 9.2)).all(1)]; Vt, Ft, Wt, tt_ = [], [], [], []; NU, NF = 34, 28; nb = len(P)
for g, sg in (('R', 1), ('L', -1)):
    A0 = oss('foot.' + g); td = oss('toe2-3.' + g, 'tail') - A0; td[1] = 0; td /= np.linalg.norm(td); ld = np.array([-td[2], 0, td[0]]) * sg; u = .5 - .5 * np.cos(np.linspace(.03, .985, NU) * np.pi); U = np.interp
    ks = .93 if FE else 1; w = ks * U(u, [0, .02, .06, .15, .32, .45, .62, .76, .88, .95, .985, 1], [.6, 1.9, 2.8, 3.55, 3.45, 3.7, 4.55, 4.85, 4.35, 3.3, 2.1, .7]); ht = U(u, [0, .02, .06, .14, .24, .33, .42, .55, .70, .84, .94, .985, 1], [3, 6.2, 9.2, 10.9, 10.6, 10.5, 9.6, 7.7, 6.0, 5.1, 4.1, 3.1, 2.0]); de = U(u, [0, .4, .7, 1], [.2, 0, -.35, -.9]); so = U(u, [0, .75, 1], [0, 0, 1.0]); f = np.arange(NF) * 2 * np.pi / NF
    for a in range(NU):
        cs, sn = np.cos(f), np.sin(f); yy = np.where(sn > 0, np.abs(sn) ** .85, -np.abs(sn) ** .38); xx = np.sign(cs) * np.abs(cs) ** np.where(sn > 0, .72, .42); y_ = 2.1 + np.where(yy > 0, yy * (ht[a] - 2.1), yy * 2.1); lar_ = w[a] * np.where(y_ < 2.3, 1.05, 1.0) * np.where(y_ > 6, 1 - .055 * (y_ - 6), 1); Vt.append(A0 * [1, 0, 1] + [0, chao, 0] + td * (u[a] * 28.6 - 5.9) * ks + ld * (xx * lar_ + de[a])[:, None] * 1 + np.outer(y_ + so[a] * (1 - .3 * (y_ / 6)), [0, 1, 0])); k = np.zeros((NF, len(BO))); q_ = ss(.66, .80, u[a]); k[:, BO.index('foot.' + g)] = 1 - q_; k[:, BO.index('toe2-1.' + g)] = q_; Wt.append(k); tt_.append(np.interp(y_, [0, 1.9, 2.05, 2.75, 2.9, 12], [2.2, 1.62, 1.44, 1.32, 1.1, .9]) - 0)
    for a in range(NU - 1): Ft += [[nb + a * NF + k, nb + a * NF + (k + 1) % NF, nb + (a + 1) * NF + (k + 1) % NF, nb + (a + 1) * NF + k][::-sg] for k in range(NF)]
    for a, inv in ((0, -1), (NU - 1, 1)): Ft += [[nb + a * NF + k, nb + a * NF + (k + 1) % NF, nb + a * NF + (NF - 2 - k), nb + a * NF + (NF - 1 - k)][::-sg * inv] for k in range(NF // 2 - 1)]
    nb += NU * NF
h = P[:, 1] - chao; ten = np.where(peso(lambda b: b.startswith(('foot', 'toe', 'lowerleg02'))) > .3, np.interp(h, [0, 13.6, 14.4, 16], [1, .6, -.1, -.4]), -.4); n0 = len(P)
P = np.vstack([P] + Vt); We = np.vstack([We] + Wt); F = np.vstack([F, Ft]); ten = np.r_[ten, np.concatenate(tt_)]; ca = np.r_[ca, np.zeros(len(P) - n0)]; n = len(P)
E = np.unique(np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 3]], F[:, [3, 0]]]), 1), axis=0); E = E[E[:, 0] != E[:, 1]]; A = sp.coo_matrix((np.ones(len(E) * 2), (np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]])), (n, n)).tocsr(); L = sp.diags(1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A
# --- bermuda
hr = oss('upperleg01.R'); kn = oss('lowerleg01.R'); pern = peso(lambda b: b.startswith(('upperleg', 'pelvis', 'root', 'spine05', 'spine04', 'spine03')))
cin = hr[1] + (13.5 if FE else 9.5); tq = (hr[1] - P[:, 1]) / (hr[1] - kn[1]); compr = .44 if FE else .50; ber = np.minimum(cin - P[:, 1] - .10 * np.abs(P[:, 0]) * (P[:, 0] > 0), (compr - tq) * (hr[1] - kn[1])); ber = np.where(peso(lambda b: b.startswith(('upperarm', 'lowerarm', 'wrist', 'finger', 'metacarpal', 'clavicle', 'shoulder', 'lowerleg02', 'foot'))) > .3, -5, ber)
if FE: # top: a altura sai do corpo do homem, que tem os mesmos pontos
    H = np.load('/tmp/v4/corpo.npz'); Hm = H['P']; A_ = np.stack([Hm[:, 0], Hm[:, 1], np.abs(Hm[:, 2])], 1)
    for _ in range(8): A_ = L @ A_
    xa, ya, za = A_.T; br = peso(lambda b: b.startswith(('upperarm', 'lowerarm', 'wrist', 'finger', 'metacarpal', 'head', 'jaw'))) + (ca > .3)
    lim_ = np.where(xa > 0, np.interp(za, [0, 5, 8, 9.2, 12.6, 14.2, 17, 24], [55.5, 56.5, 61, 90, 90, 57, 53, 51]), np.interp(za, [0, 5, 8.4, 9.2, 12.6, 14.2, 17, 24], [58, 59, 62, 90, 90, 57, 53, 51])); top = np.where(br > .35, -5, np.minimum(ya - 40.5, lim_ - ya) * .9); ber = np.maximum(ber, L @ (L @ top)); mt = ss(-.4, 1.2, top); P = alisa(P, mt * .9, 8, .5)
    for r0, r1, b0_, b1_ in ((3.0, 5.6, 2.4, 4.6), (4.2, 7.0, 3.0, 6.2), (4.2, 7.0, 3.0, 6.2)):
        for sg in (1, -1): # tecido esticado: o peito vira uma curva só, sem marcas
            m_ = (top > 1) & (P[:, 2] * sg > 3) & (P[:, 0] > 0); bi = P[np.where(m_)[0][np.argmax(P[m_, 0])]]; q = P - bi; dd = np.hypot(q[:, 1], q[:, 2]); q2 = lambda v: np.stack([np.ones(len(v)), v[:, 1], v[:, 2], v[:, 1] ** 2, v[:, 2] ** 2, v[:, 1] * v[:, 2]], 1)
            fr = q[:, 0] > -9; an = fr & (dd > r0) & (dd < r1) & (P[:, 2] * sg > 1); co_ = np.linalg.lstsq(q2(q[an]), q[an, 0], rcond=None)[0]; P[:, 0] += np.where(fr, (1 - ss(b0_, b1_, dd)) * (q2(q) @ co_ - q[:, 0]), 0)
mb = ss(-.4, 1.2, ber); P = alisa(P, mb * .9, 10, .5); N = normais(P, F); P = P + N * (mb * (.45 if FE else (.55 + .55 * ss(.05, .5, tq))))[:, None]
fai = np.where(np.abs(P[:, 2]) > np.abs(hr[2]), 1.25 - np.abs(P[:, 0] - (hr[0] + (kn[0] - hr[0]) * np.clip(tq, 0, 1)) - .6), -1); fai = np.where(tq > .03, fai, -1)
if FE: fai = np.maximum(fai, np.where(top > -1, 1.6 - np.abs(ya - 42.1), -1))
# --- cabelo curto
q = (P - HC) / kc; linha = np.interp(q[:, 0], [-10, -5, -2, 1, 2.2, 5, 9, 11], [-7.5, -6, -3, -2.4, 2.2, 3.4, 5.6, 6.2]); cab = np.where(ca > .5, (q[:, 1] - linha) * .8, -1.5); P = P + normais(P, F) * (ss(-.2, 1.6, cab) * .5)[:, None]
# --- onde fica cada músculo (0 a 1 em cada ponto) e para onde correm as fibras
MUS = ['peito', 'costas', 'lombar', 'trapezio', 'abdomen', 'ombro', 'biceps', 'triceps', 'quadriceps', 'posterior', 'gluteo', 'panturrilha', 'abdutor', 'adutor']; mus = np.zeros((n, 14)); fib = np.zeros((n, 14)); N = normais(P, F); az = np.abs(P[:, 2]); x, y = P[:, 0], P[:, 1]; Pz = P * [1, 1, 0] + np.outer(az, [0, 0, 1])
nor = lambda v: v / np.linalg.norm(v); ort = lambda a, e: nor(a - e * (a @ e)); faixa = lambda v, a, b, m: ss(a - m, a + m, v) * (1 - ss(b - m, b + m, v)); K = 4.6
def membro(a, b, frente, fora): d = nor(b - a); q = Pz - a; t = q @ d / np.linalg.norm(b - a); f = ort(frente, d); l = ort(fora - f * (fora @ f), d); return t, np.degrees(np.arctan2(q @ l, q @ f))
jan = lambda g, c, w, m=9: 1 - ss(-m, m, np.abs((g - c + 180) % 360 - 180) - w)
def poe(k, w, f): j = MUS.index(k); mus[:, j] = np.clip(w, 0, 1); fib[:, j] = f
braco = peso(lambda b: b.startswith(('upperarm', 'lowerarm', 'wrist', 'finger', 'metacarpal'))); perna_ = peso(lambda b: b.startswith(('upperleg', 'lowerleg', 'foot', 'toe'))); tron = 1 - ss(.45, .75, braco)
Q0, K0, A0, S0, E0, W0 = [oss(b) for b in ('upperleg01.R', 'lowerleg01.R', 'foot.R', 'upperarm01.R', 'lowerarm01.R', 'wrist.R')]; semb = 1 - ss(.3, .6, braco)
t, g = membro(Q0, K0, np.array([1., 0, 0]), np.array([0, 0, 1.])); rad = np.pi / 180
poe('quadriceps', jan(g, 14, np.interp(t, [0, .2, .8, .95], [60, 84, 80, 60])) * faixa(t, .07, .90, .05) * semb, g * rad * 7.5 * K * .8)
g2_ = (g + 360) % 360 - 180
poe('posterior', jan(g, 180, np.interp(t, [0, .3, .9], [55, 66, 58])) * faixa(t, .14, .93, .05) * semb, g2_ * rad * 7 * K * .8)
poe('adutor', jan(g, -92, np.interp(t, [0, .15, .55], [48, 44, 16])) * faixa(t, -.05, .55, .06) * semb, g * rad * 6 * K)
poe('gluteo', ss(.05, .45, -N[:, 0]) * faixa(y, Q0[1] - 9.5, Q0[1] + 11.5, 1.6) * ss(.4, 1.6, az) * (1 - ss(15.5, 18, az)) * semb, (y * .75 + az * .65) * K)
poe('abdutor', faixa(y, Q0[1] - 8, Q0[1] + 7.5, 2) * ss(.35, .7, N[:, 2] * np.sign(P[:, 2])) * ss(11, 14, az) * semb, (x + (y - Q0[1]) * .25) * K)
t, g = membro(K0, A0, np.array([1., 0, 0]), np.array([0, 0, 1.])); poe('panturrilha', jan(g, 180, np.interp(t, [0, .2, .45, .62], [62, 88, 78, 30])) * faixa(t, .05, .60, .05), ((g + 360) % 360 - 180) * rad * 5.5 * K)
af = ort(W0 - E0, nor(E0 - S0)); t, g = membro(S0, E0, af, np.array([0, .6, .8])); bz = ss(.35, .7, braco)
poe('biceps', jan(g, -4, np.interp(t, [.2, .5, .95], [34, 60, 44])) * faixa(t, .27, .95, .06) * bz, g * rad * 4.6 * K); poe('triceps', jan(g, 186, np.interp(t, [.1, .4, .95], [50, 80, 52])) * faixa(t, .16, .93, .06) * bz, ((g + 354) % 360 - 180) * rad * 4.6 * K)
dS = np.linalg.norm(Pz - (S0 + [0, 0, 1.5]), axis=1); poe('ombro', jan(g, 88, np.interp(t, [0, .15, .34, .5], [128, 112, 58, 8]), 12) * (1 - ss(.40, .52, t)) * ss(15.5, 18.5, az) * (1 - ss(12.5, 15, dS)) * ss(-9, -4, (Pz - S0) @ np.array([0, .75, .66]) + 3), g * rad * 7 * K)
ins = np.array([4., 53, 21]); ang = np.arctan2(y - ins[1], ins[2] - az)
baixo = 44.0 + np.clip(az - 9, 0, 99) ** 2 * .055; cimaP = 63.5 - np.clip(az - 4, 0, 99) * .22; poe('peito', ss(.0, .35, N[:, 0]) * ss(-1, 1.2, y - baixo) * (1 - ss(-1.2, 1, y - cimaP)) * ss(.5, 1.5, az) * (1 - ss(19, 22, az)) * (1 - ss(.5, .85, braco)), ang * 15 * K * .7)
dentro = np.interp(y, [20, 30, 45, 56], [1.2, 1.6, 3.5, 9]); topo_ = 45 + az * .62; base_ = 25.5 + np.clip(az - 4, 0, 99) * .8; poe('costas', (1 - ss(.05, .5, N[:, 0])) * ss(-1, 1, az - dentro) * (1 - ss(-1.5, 1.5, y - topo_)) * ss(-1.5, 1.5, y - base_) * (1 - ss(2, 6, x)) * tron, np.arctan2(y - 55, 20 - az) * 17 * K * .7)
lt = np.interp(y, [36, 46, 56, 61, 64, 67, 72, 77], [.2, 3.5, 8.5, 17, 16.5, 11, 7, 4.5]); poe('trapezio', (1 - ss(-.05, .5, N[:, 0])) * (1 - ss(-1.2, 1.2, az - lt)) * faixa(y, 37, 75, 1.5) * (1 - ss(4, 8, x)) * tron, (y - az * np.interp(y, [40, 56, 72], [.9, .1, -.9])) * K)
poe('lombar', ss(.05, .4, -N[:, 0]) * faixa(az, .8, 6.2, .8) * faixa(y, 15, 38, 2.5), az * K)
poe('abdomen', ss(.05, .4, N[:, 0]) * (1 - ss(-1, 1, az - np.interp(y, [12, 24, 42], [5.5, 8.2, 8.6]))) * faixa(y, 11, 43.5, 1.2) * ss(.2, .8, az), az * K); obl = ss(-.5, 0, N[:, 0] + .1) * ss(-1, 1, az - np.interp(y, [12, 24, 42], [6.5, 9.2, 9.6])) * faixa(y, 21 , 40, 2) * tron * semb; mus[:, 4] = np.maximum(mus[:, 4], obl * .6); fib[:, 4] = np.where(obl * .6 > mus[:, 4] - 1e-6, (y - x * .8) * K, fib[:, 4])
mus = np.clip(L @ mus, 0, 1)
if FE: # músculos nos mesmos pontos do homem, e o coque
    mus, fib = H['mus'], H['fib']; nu, nv = 20, 12; b0 = len(P); C0 = HC + np.array([-5.6, 9.6, 0]) * kc; ex = nor(np.array([-.55, .84, 0])); l1 = np.array([0, 0, 1.]); l2 = np.cross(ex, l1); a = np.linspace(.12, np.pi - .02, nv); t = np.arange(nu) * 2 * np.pi / nu
    prf = [(-3.4, 1.9), (-2.6, 1.75)] + [(-np.cos(z) * 3.5 + .9, np.sin(z) * 4.1) for z in a[1:]]; Vc = np.concatenate([C0 + ex * z + r_ * (np.cos(t)[:, None] * l1 + np.sin(t)[:, None] * l2) for z, r_ in prf]); k = len(prf)
    Fc = [[b0 + i * nu + j, b0 + i * nu + (j + 1) % nu, b0 + (i + 1) * nu + (j + 1) % nu, b0 + (i + 1) * nu + j] for i in range(k - 1) for j in range(nu)] + [[b0 + (k - 1) * nu + j, b0 + (k - 1) * nu + j + 1, b0 + (k - 1) * nu + nu - 2 - j, b0 + (k - 1) * nu + nu - 1 - j] for j in range(nu // 2 - 1)]
    f0 = Fc[nu * 5]; vt = np.vstack([P, Vc]); Fc = np.array(Fc); Fc = Fc if np.cross(vt[f0[1]] - vt[f0[0]], vt[f0[3]] - vt[f0[0]]) @ (vt[f0[0]] - C0) > 0 else Fc[:, ::-1]
    m_ = len(Vc); w_ = np.zeros((m_, len(BO))); w_[:, BO.index('head')] = 1; P = vt; F = np.vstack([F, Fc]); We = np.vstack([We, w_]); ber, fai, ten = np.r_[ber, -5 * np.ones(m_)], np.r_[fai, -np.ones(m_)], np.r_[ten, -.4 * np.ones(m_)]; cab = np.r_[cab, 3 * np.ones(m_)]; mus = np.vstack([mus, np.zeros((m_, 14))]); fib = np.vstack([fib, np.zeros((m_, 14))]); n = len(P)
np.savez(f'/tmp/v4/corpo{SU}.npz', P=P, F=F, We=We, BO=np.array(BO), ber=ber, fai=fai, ten=ten, cab=cab, mus=mus, fib=fib, HC=HC, chao=chao, J=np.array(json.dumps({**{f'{b}.h': oss(b).tolist() for b in S['bones']}, **{f'{b}.t': oss(b, 'tail').tolist() for b in S['bones']}})))
print('ok', n)
