# Põe o corpo humano nas poses de cena.mjs e desenha. Usado por montar.py, miniaturas.py e pela prova.
import numpy as np, ctypes, json, scipy.sparse as sp, os
L_ = ctypes.CDLL(os.environ.get('LUZ', '/tmp/luz.so')); fp = lambda a: a.ctypes.data_as(ctypes.c_void_p)
nm = lambda a: a / (np.linalg.norm(a) + 1e-9); orto = lambda a, e: a - e * (a @ e); ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
MUS = ['peito', 'costas', 'lombar', 'trapezio', 'abdomen', 'ombro', 'biceps', 'triceps', 'quadriceps', 'posterior', 'gluteo', 'panturrilha', 'abdutor', 'adutor']
SAI = 'mulher/' if os.environ.get('SEXO') == 'f' else ''
def base(a, f): a = nm(a); f = nm(orto(f, a)); return np.stack([a, f, np.cross(a, f)], 1) # colunas: eixo, frente, lado
def gira(e, g): e = nm(e); K = np.array([[0, -e[2], e[1]], [e[2], 0, -e[0]], [-e[1], e[0], 0]]); return np.eye(3) + np.sin(g) * K + (1 - np.cos(g)) * K @ K
def meio(R, k): # fração de uma rotação
    c = np.clip((np.trace(R) - 1) / 2, -1, 1); g = np.arccos(c)
    if g < 1e-4: return np.eye(3)
    e = np.array([R[2, 1] - R[1, 2], R[0, 2] - R[2, 0], R[1, 0] - R[0, 1]])
    if np.linalg.norm(e) < 1e-5: w, v = np.linalg.eigh((R + R.T) / 2); e = v[:, -1]
    return gira(e, g * k)
def leva(a, b): # menor giro que leva a em b
    a, b = nm(a), nm(b); e = np.cross(a, b); s = np.linalg.norm(e); return np.eye(3) if s < 1e-6 else gira(e, np.arctan2(s, a @ b))
class Corpo:
    def __init__(o, arq=None, det=True):
        o.fe = os.environ.get('SEXO') == 'f'; arq = arq or f"/tmp/v4/corpo{'-f' if o.fe else ''}.npz"
        z = np.load(arq, allow_pickle=True); o.P = z['P'].astype(float); o.F = z['F']; o.We = z['We']; o.BO = [str(b) for b in z['BO']]; o.J = {k: np.array(v) for k, v in json.loads(str(z['J'])).items()}; o.z = {k: z[k] for k in ('ber', 'fai', 'ten', 'cab')}; o.chao = float(z['chao']); o.mus = z['mus']; o.fib = z['fib']; o.HC = z['HC']; o.pegas = {}
        for k in o.J: o.J[k] = o.J[k] - [0, o.chao, 0]
        o.P[:, 1] -= o.chao; n = len(o.P); F = o.F; o.prep_sub()
        E = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 3]], F[:, [3, 0]]]); E = E[E[:, 0] != E[:, 1]]; E = np.unique(np.sort(E, 1), axis=0); A = sp.coo_matrix((np.ones(len(E) * 2), (np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]])), (n, n)).tocsr()
        o.L = (sp.diags(.5 / np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A + sp.eye(n) * .5).tocsr(); o.nal = 12
        # o alisamento só entra perto das juntas; mãos, cabeça e pés ficam como são
        o.rig = ss(.5, .95, o.We[:, [i for i, b in enumerate(o.BO) if b.startswith(('finger', 'metacarpal', 'wrist', 'head', 'foot', 'toe', 'special', 'orbic', 'oculi', 'levator', 'jaw', 'tongue', 'eye', 'risor', 'temporal', 'oris'))]].sum(1))
        b = o.P
        for _ in range(o.nal): b = o.L @ b
        o.T0 = o.quadro(b); o.del0 = np.einsum('nji,nj->ni', o.T0, o.P - b); o.repouso(); o.M2 = o.SB; o.T2 = o.T; o.D = None
        d = f"/tmp/v4/{{}}{'-f' if o.fe else ''}.npz" # detalhe fino de relevo.py
        if det and os.path.exists(d.format('det')): z = np.load(d.format('det')); o.M2 = sp.load_npz(d.format('sub')).tocsr(); o.T2 = z['T']; o.D = z['D'].astype(float); o.ex = np.stack([z['sl'], z['ll'], z['cor'], z['vei']], 1).astype(float); R = o.M2 @ o.P; o.fl = {(m, s): (o.M2 @ np.clip(o.mus[:, MUS.index(m)], 0, 1)) * (R[:, 2] * (1 if s == 0 else -1) > 0) for m in ('biceps', 'triceps', 'quadriceps', 'posterior', 'panturrilha') for s in (0, 1)}
    def quadro(o, P): # eixos locais de cada ponto da malha alisada
        F = o.F; f = np.cross(P[F[:, 2]] - P[F[:, 0]], P[F[:, 3]] - P[F[:, 1]]); N = np.stack([np.bincount(F.T.ravel(), np.tile(f[:, i], 4), len(P)) for i in range(3)], 1); N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9
        if not hasattr(o, 'viz'): o.viz = np.zeros(len(P), int); o.viz[F[:, 0]] = F[:, 1]; o.viz[F[:, 1]] = F[:, 2]; o.viz[F[:, 2]] = F[:, 3]; m = F[:, 3] != F[:, 0]; o.viz[F[m, 3]] = F[m, 0]
        t = P[o.viz] - P; t -= N * (t * N).sum(1, keepdims=True); t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-9; return np.stack([N, t, np.cross(N, t)], 2)
    def prep_sub(o): # divide cada quadrado em 4 (Catmull-Clark) por uma matriz pronta
        F = o.F; n = len(o.P); tri = F[:, 2] == F[:, 3]; nf = len(F); e = {}; ef = []
        FL = [list(f[:3]) if t else list(f) for f, t in zip(F, tri)]
        for i, f in enumerate(FL):
            for a, b in zip(f, f[1:] + f[:1]):
                k = (min(a, b), max(a, b)); j = e.setdefault(k, len(e)); 
                if j == len(ef): ef.append([])
                ef[j].append(i)
        ne = len(e); r, c, v = [], [], []
        def p(i, j, x): r.append(i); c.append(j); v.append(x)
        for i, f in enumerate(FL): [p(n + i, a, 1 / len(f)) for a in f]
        ek = list(e); val = np.zeros(n); bord = [[] for _ in range(n)]; vf = [[] for _ in range(n)]; ve = [[] for _ in range(n)]
        for i, f in enumerate(FL): [vf[a].append(i) for a in f]
        for j, (a, b) in enumerate(ek):
            ve[a].append(b); ve[b].append(a)
            if len(ef[j]) == 2:
                p(n + nf + j, a, .25); p(n + nf + j, b, .25); [p(n + nf + j, x, .25 / len(FL[i])) for i in ef[j] for x in FL[i]]
            else: p(n + nf + j, a, .5); p(n + nf + j, b, .5); bord[a].append(b); bord[b].append(a)
        for a in range(n):
            k = len(vf[a])
            if not k: p(a, a, 1); continue
            if len(bord[a]) >= 2: p(a, a, .75); [p(a, b, .25 / len(bord[a])) for b in bord[a]]; continue
            m = len(ve[a]); p(a, a, (m - 3) / m if m > 3 else 0); [(p(a, a, 1 / m / m), p(a, b, 1 / m / m)) for b in ve[a]]; [p(a, x, 1 / (m * k) / len(FL[i])) for i in vf[a] for x in FL[i]]
        o.SB = sp.coo_matrix((v, (r, c)), (n + nf + ne, n)).tocsr(); o.SB = sp.diags(1 / np.asarray(o.SB.sum(1)).ravel()) @ o.SB; o.SB = o.SB.tocsr(); Q = []
        for i, f in enumerate(FL):
            m = len(f); ed = [e[(min(f[q], f[(q + 1) % m]), max(f[q], f[(q + 1) % m]))] + n + nf for q in range(m)]; Q += [[f[q], ed[q], n + i, ed[q - 1]] for q in range(m)]
        Q = np.array(Q); o.T = np.concatenate([Q[:, [0, 1, 2]], Q[:, [0, 2, 3]]]).astype('i4')
    def repouso(o):
        J = o.J; h = lambda b: J[b + '.h']; o.r = {}; r = o.r; r['q'] = (h('upperleg01.R') + h('upperleg01.L')) / 2
        for s, g in ((0, 'R'), (1, 'L')):
            S, E, W = h('upperarm01.' + g), h('lowerarm01.' + g), h('wrist.' + g); M = h('finger3-1.' + g); d = nm(M - W); fd = nm(J[f'finger3-3.{g}.t'] - M); n = nm(orto(fd, d)); x = nm(h('finger5-1.' + g) - h('finger2-1.' + g))
            Q, K, A = h('upperleg01.' + g), h('lowerleg01.' + g), h('foot.' + g); t = J[f'toe2-3.{g}.t'] - A; t[1] = 0
            r[s] = dict(C=h('clavicle.' + g), S=S, E=E, W=W, a=nm(E - S), af=nm(orto(nm(W - E), nm(E - S))), b=nm(W - E), d=d, n=n, x=nm(orto(orto(x, d), n)), sg=np.sign(np.cross(d, n) @ x), Q=Q, K=K, A=A, t=nm(K - Q), lf=nm(orto(np.array([1., 0, 0]), nm(K - Q))), c=nm(A - K), fd=nm(t), g=g, palma=(M - W))
        o.km = np.linalg.norm(r[0]['palma']) / 11.904; r['HC'] = o.HC - [0, o.chao, 0]; r['pesc'] = h('neck01')
    def pega(o, s, raio): # fecha cada dedo até encostar na barra: ângulos dos dedos e pontos do polegar, no eixo da mão (d, n, x)
        k = (s, round(raio, 2))
        if k in o.pegas: return o.pegas[k]
        q = o.r[s]; g = q['g']; B = np.stack([q['d'], q['n'], q['x']]); W = q['W']; loc = lambda b, e='h': B @ (o.J[f'{b}.{g}.{e}'] - W); km = o.km; C = np.array([9.3 * km, raio + 1.55 * km]); F = {}
        for j in range(2, 6):
            P = [loc(f'finger{j}-{i + 1}') for i in range(3)] + [loc(f'finger{j}-3', 't')]; p = P[0][:2].copy(); a = 0; L = []
            for i in range(3):
                v = (P[i + 1] - P[i])[:2]; R = raio + [.85, .78, .66][i] * km; best = 0
                for t in range(0, [92, 112, 76][i]):
                    th = np.radians(a + t); w = np.array([v[0] * np.cos(th) - v[1] * np.sin(th), v[0] * np.sin(th) + v[1] * np.cos(th)]); u = np.clip((C - p) @ w / (w @ w), .12 if i else .3, 1); d = np.linalg.norm(p + w * u - C)
                    if d < R: break
                    best = t
                L.append(best); a += best; th = np.radians(a); p = p + np.array([v[0] * np.cos(th) - v[1] * np.sin(th), v[0] * np.sin(th) + v[1] * np.cos(th)])
            F[j] = L
        x2 = loc('finger2-1')[2]; x3 = loc('finger3-1')[2]; c3 = lambda a, R, x: np.array([C[0] - R * np.cos(np.radians(a)), C[1] + R * np.sin(np.radians(a)), x]); al = [c3(-18, raio + 1.5 * km, x2 - (x3 - x2) * .55), c3(42, raio + 1.25 * km, x2 - (x3 - x2) * .1), c3(108, raio + 1.75 * km, x2 + (x3 - x2) * .75)]
        P = [loc('finger1-1'), loc('finger1-2'), loc('finger1-3'), loc('finger1-3', 't')]; ls = [np.linalg.norm(P[i + 1] - P[i]) for i in range(3)]; pt = P[0]; T = []
        for i in range(3): v = nm(al[i] - pt); T.append(v @ B); pt = pt + v * ls[i]
        o.pegas[k] = (F, T, C); return o.pegas[k]
    def pose(o, c, plana, slug, t, maos=None, raio=1.4):
        """c: 29 pontos de cena.mjs. Devolve os pontos do corpo já na pose."""
        maos = maos or ((1, 1) if plana else (0, 0)) # 0 pegada, 1 aberta no chão, 2 solta, 3 palma embaixo do halter
        r = o.r; P, u, f, hc, hu = c[:5]; z = nm(np.cross(f, u)); z = z if z[2] > 0 or abs(z[2]) < .5 else -z; M = {}
        R = np.stack([f, u, np.cross(f, u)], 1) # frente, cima, direita (x, y, z do repouso)
        if np.linalg.det(R) < 0: R[:, 2] *= -1
        q1 = P + u * 2; esc = np.linalg.norm((c[5] + c[6]) / 2 - u * 3.2 - q1) / (r[0]['S'][1] - r['q'][1]); X0 = R @ np.diag([1, esc, 1]); tr = lambda A, a, b: (A, b - A @ a)
        Rp = R; 
        if slug in ('abdominal', 'abdominal_bicicleta'): # a bacia fica no chão e a coluna enrola
            Rp = gira(R[:, 2], np.radians(-24 * (t if slug == 'abdominal' else .8))) @ R
            if (Rp[:, 1] @ [0, 1, 0]) > (R[:, 1] @ [0, 1, 0]): Rp = gira(R[:, 2], np.radians(24 * (t if slug == 'abdominal' else .8))) @ R
        Xp = Rp @ np.diag([1, esc, 1]); col = {'root': 0, 'pelvis.L': 0, 'pelvis.R': 0, 'spine05': .15, 'spine04': .4, 'spine03': .65, 'spine02': .9, 'spine01': 1, 'breast.L': 1, 'breast.R': 1}
        A0, A1 = tr(Xp, r['q'], q1), tr(X0, r['q'], q1)
        for b, k in col.items(): M[b] = ((1 - k) * A0[0] + k * A1[0], (1 - k) * A0[1] + k * A1[1])
        pe = lambda A, p: A[0] @ p + A[1]
        hf = nm(orto(f, hu)); hf = hf if np.linalg.norm(orto(f, hu)) > .15 else nm(orto(-u, hu)); Rh = np.stack([hf, hu, np.cross(hf, hu)], 1); Hd = tr(Rh, r['HC'], hc + hu * .5)
        for b in o.BO:
            if b.startswith('neck'): k = {'neck01': .25, 'neck02': .5, 'neck03': .8}[b]; M[b] = ((1 - k) * A1[0] + k * Hd[0], (1 - k) * A1[1] + k * Hd[1])
        for s in (0, 1):
            q = r[s]; g = q['g']; S, E, H, af, gx, gn, gd = (c[i + s] for i in (5, 7, 9, 11, 23, 25, 27)); a = nm(E - S); b0 = nm(H - E); sobe = max(0, a @ u)
            Sj = S - u * 3.2 * (1 - sobe) + a * 1.5 * sobe - (nm(S - c[6 - s]) * 1.6 if o.fe else 0); Ej = E - a * 2.2; d = nm(gd); n = nm(orto(gn, d)); mm = int(maos[s]); aberta = mm == 1; PG = o.pega(s, raio) if mm == 0 else None
            Wj = H + np.array([0, 2.2, 0]) - d * 1 if aberta and not slug.startswith('abdominal') else H - d * PG[2][0] - n * PG[2][1] if mm == 0 else H - d * o.km * 8 - n * o.km * (2.5 if mm == 3 else .4)
            if slug.startswith('abdominal'): Wj = H - d * 5 - n * 1.5
            a, b = nm(Ej - Sj), nm(Wj - Ej); af = nm(orto(af, a)); C = pe(A1, q['C']); s0 = pe(A1, q['S']) - C; s1 = Sj - C; Rc = leva(s0, s1) @ X0; k = np.linalg.norm(s1) / np.linalg.norm(Rc @ (q['S'] - q['C'])); M['clavicle.' + g] = M['shoulder01.' + g] = tr(Rc * k, q['C'], C)
            def osso(p0, p1, a0, f0, q0, q1, f1): # leva um osso inteiro, com o comprimento certo
                B0, B1 = base(a0, f0), base(q1 - q0, f1); k = np.linalg.norm(q1 - q0) / np.linalg.norm(p1 - p0); return B1 @ np.diag([k, 1, 1]) @ B0.T, B1 @ B0.T
            U, Ru = osso(q['S'], q['E'], q['a'], q['af'], Sj, Ej, af); Rs = leva(Rc / k @ q['a'] if 0 else R @ q['a'], a) @ R; dif = Ru @ Rs.T; Rm = meio(dif, .45) @ Rs; ku = np.linalg.norm(Ej - Sj) / np.linalg.norm(q['E'] - q['S']); B0 = base(q['a'], q['af']); Um = Rm @ B0 @ np.diag([ku, 1, 1]) @ B0.T
            M['upperarm02.' + g] = tr(U, q['S'], Sj); M['upperarm01.' + g] = tr(Um, q['S'], Sj)
            hi0 = np.cross(q['a'], q['af']); hi1 = np.cross(a, af); F, Rf = osso(q['E'], q['W'], q['b'], np.cross(hi0, q['b']), Ej, Wj, np.cross(hi1, b))
            x = np.cross(d, n) * q['sg']; Hm = np.stack([d, n, x], 1) @ np.stack([q['d'], q['n'], q['x']], 1).T; Hl = leva(Hm @ q['b'], b) @ Hm; tw = Hl @ Rf.T; kf = np.linalg.norm(Wj - Ej) / np.linalg.norm(q['W'] - q['E']); Bf = base(q['b'], np.cross(hi0, q['b'])); mk = lambda k: meio(tw, k) @ Rf @ Bf @ np.diag([kf, 1, 1]) @ Bf.T
            M['lowerarm01.' + g] = tr(mk(.2), q['E'], Ej); M['lowerarm02.' + g] = tr(mk(.65), q['W'], Wj)
            HA = tr(Hm, q['W'], Wj); M['wrist.' + g] = HA
            for k2 in range(1, 5): M[f'metacarpal{k2}.{g}'] = HA
            for j in range(1, 6): # dedos: fecham em volta da pegada ou ficam abertos
                ang = [0, 0, 0] if aberta or j == 1 else PG[0][j] if mm == 0 else [6, 10, 8] if mm == 3 else [10 + 4 * j, 14 + 4 * j, 10 + 2 * j]; v0 = o.J[f'finger{j}-2.{g}.h'] - o.J[f'finger{j}-1.{g}.h']; Rk = leva(orto(v0, q['n']), orto(orto(v0, q['n']), q['x']) + orto(v0, q['n']) * (.0 if mm == 0 else .5)) if j > 1 and mm != 1 else np.eye(3); pt = o.J[f'finger{j}-1.{g}.h']; ant = pt
                for i in range(3):
                    p0 = o.J[f'finger{j}-{i + 1}.{g}.h']; pt = pt + Rk @ (p0 - ant); ant = p0
                    ex = np.cross(q['d'], q['n']) if j > 1 else np.cross(q['d'], q['n']) * .5 + q['d'] * q['sg'] * -1
                    if j == 1:
                        if mm == 0: v0 = (o.J[f'finger1-{i + 2}.{g}.h'] if i < 2 else o.J[f'finger1-3.{g}.t']) - p0; Rk = leva(v0, PG[1][i])
                    else: Rk = gira(ex, np.radians(ang[i])) @ Rk
                    M[f'finger{j}-{i + 1}.{g}'] = (Hm @ Rk, HA[1] + Hm @ (pt - Rk @ p0))
            Q, K, A, T, lf = (c[i + s] for i in (13, 15, 17, 19, 21)); Qj = Q + u * 3 + (Q - P - u * ((Q - P) @ u)) * .3; tt = nm(K - Qj); lf = nm(orto(lf, tt)); fd = nm(T - A); dn = nm(orto(A - K, fd)) if abs(nm(A - K) @ fd) < .93 else nm(orto(np.array([0, -1., 0]), fd)); 
            if dn[1] > .3 and A[1] < 16: fd = nm(np.array([fd[0], 0, fd[2]])); fd = nm(fd - np.array([0, .30, 0])); dn = nm(orto(np.array([0, 1., 0]), fd)) # peito do pé no chão
            if slug == 'bulgaro' and s: dn = nm(orto(np.array([0, 1., 0]), fd)) # peito do pé no banco do começo ao fim
            if slug in ('gluteo_coice', 'cadeira_extensora', 'cadeira_flexora'): dn = nm(np.cross(fd, orto(np.cross(tt, lf), fd))) # a sola segue o joelho, sem virar quando a perna estica
            fd = nm(fd - dn * np.tan(np.radians(5.5))); dn = nm(orto(dn, fd)); Aj = A - dn * 1.4
            TH, Rt = osso(q['Q'], q['K'], q['t'], q['lf'], Qj, K, lf); Rq = leva(Rp @ q['t'], tt) @ Rp; kt = np.linalg.norm(K - Qj) / np.linalg.norm(q['K'] - q['Q']); Bt = base(q['t'], q['lf']); M['upperleg01.' + g] = tr(meio(Rt @ Rq.T, .5) @ Rq @ Bt @ np.diag([kt, 1, 1]) @ Bt.T, q['Q'], Qj); M['upperleg02.' + g] = tr(TH, q['Q'], Qj)
            k0, k1 = np.cross(q['t'], q['lf']), np.cross(tt, lf); SH, _ = osso(q['K'], q['A'], q['c'], np.cross(k0, q['c']), K, Aj, np.cross(k1, nm(Aj - K))); M['lowerleg01.' + g] = M['lowerleg02.' + g] = tr(SH, q['K'], K)
            FO = np.stack([fd, dn], 1); f0 = np.stack([q['fd'], [0, -1., 0]], 1); Rfo = np.stack([fd, dn, np.cross(fd, dn)], 1) @ np.stack([q['fd'], np.array([0, -1., 0]), np.cross(q['fd'], [0, -1., 0])], 1).T; M['foot.' + g] = tr(Rfo, q['A'], Aj)
            tj = o.J[f'toe2-1.{g}.h']; Rto = Rfo
            if fd[1] < -.25 and T[1] < 6: Rto = leva(fd, orto(fd, np.array([0, 1., 0]))) @ Rfo # na ponta do pé os dedos ficam no chão
            for i in range(1, 6):
                for k2 in range(1, 4): M[f'toe{i}-{k2}.{g}'] = tr(Rto, tj, Rfo @ (tj - q['A']) + Aj)
        X = np.zeros_like(o.P); 
        for j, bo in enumerate(o.BO):
            w = o.We[:, j]; m = w > 1e-4
            if m.any(): A = M.get(bo, Hd); X[m] += w[m, None] * (o.P[m] @ A[0].T + A[1])
        o.M = M; s = X
        for _ in range(o.nal): s = o.L @ s
        Y = s + np.einsum('nij,nj->ni', o.quadro(s), o.del0); X = Y * (1 - o.rig)[:, None] + X * o.rig[:, None]; 
        if slug in ('infra', 'abdominal_bicicleta'): X[:, 1] -= X[o.We[:, o.BO.index('spine05')] > .3, 1].min() - 1.0 # a lombar apoiada no colchonete
        X[:, 1] = np.maximum(X[:, 1], 1.5 if plana else .05); return X
def normais(P, T):
    f = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); N = np.stack([np.bincount(T.T.ravel(), np.tile(f[:, i], 3), len(P)) for i in range(3)], 1); return N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-9)
# ---------- aparelhos: peças simples viram malha ----------
def torno(a, b, perfil, seg): # gira (posição no eixo, raio) em volta de a->b
    d = nm(b - a); e = nm(np.cross(d, [0, 1, 0] if abs(d[1]) < .9 else [1, 0, 0])); g = np.cross(d, e); t = np.arange(seg) * 2 * np.pi / seg; Q = np.array(perfil); k = len(Q); V = (a + d * Q[:, 0][:, None])[None] + Q[:, 1][None, :, None] * (np.cos(t)[:, None, None] * e + np.sin(t)[:, None, None] * g); V = V.reshape(-1, 3); i = np.arange(seg)[:, None] * k + np.arange(k - 1); j = ((np.arange(seg) + 1) % seg)[:, None] * k + np.arange(k - 1); return V, np.concatenate([np.stack([i, i + 1, j + 1], -1).reshape(-1, 3), np.stack([i, j + 1, j], -1).reshape(-1, 3)])
def dobra_perfil(p, r=.35): # quina vira chanfro, para a luz pegar a borda
    q = [p[0]]
    for a, b, c in zip(p, p[1:], p[2:]):
        a, b, c = map(np.array, (a, b, c)); l1, l2 = np.linalg.norm(a - b), np.linalg.norm(c - b); k = min(r, l1 * .4, l2 * .4)
        if k < .02: q.append(tuple(b)); continue
        x, y = b + (a - b) / l1 * k, b + (c - b) / l2 * k; q += [tuple(x + (b - x) * .02), tuple((x + y) / 2 * .5 + b * .5), tuple(y)]
    return q + [p[-1]]
def caixa(c, X, Y, h, r):
    Z = np.cross(X, Y); n = 5; g = np.linspace(-1, 1, n); V = []; T = []; r = min(r, min(h) * .9)
    for ax in range(3):
        for sg in (-1, 1):
            a, b = np.meshgrid(np.linspace(-1, 1, 9), np.linspace(-1, 1, 9), indexing='ij'); q = np.zeros((81, 3)); q[:, ax] = sg; q[:, (ax + 1) % 3] = a.ravel(); q[:, (ax + 2) % 3] = b.ravel(); hh = np.array(h)
            # aperta as linhas nas bordas para o arredondado ficar redondo
            for k in range(3):
                if k != ax: u = q[:, k]; lv = np.array([-1, -1 + .3 * r / hh[k], -1 + r / hh[k], -.4 if r / hh[k] < .5 else -.1, 0, .4 if r / hh[k] < .5 else .1, 1 - r / hh[k], 1 - .3 * r / hh[k], 1]); q[:, k] = lv[np.rint((u + 1) * 4).astype(int)]
            p = q * hh; i = np.clip(p, -(hh - r), hh - r); d = p - i; d = i + d / (np.linalg.norm(d, axis=1, keepdims=True) + 1e-9) * r; b0 = sum(len(v) for v in V); V.append(c + d @ np.stack([X, Y, Z])); m = np.arange(81).reshape(9, 9); A, B, C, D = m[:-1, :-1].ravel(), m[1:, :-1].ravel(), m[1:, 1:].ravel(), m[:-1, 1:].ravel(); t = np.concatenate([np.stack([A, B, C], 1), np.stack([A, C, D], 1)]); T.append((t if sg > 0 else t[:, ::-1]) + b0)
    return np.concatenate(V), np.concatenate(T)
TAM = (9, 14, 17) # raio das anilhas, para a etiqueta de peso
def pecas(E, fase=0, com=False):
    V, N, T, M, G = [], [], [], [], []; nb = 0
    def poe(v, t, m, ei=None, ge=None):
        nonlocal nb; nn = normais(v, t); c0 = v.mean(0) if ei is None else ei[0] + np.outer((v - ei[0]) @ ei[1], ei[1])
        if ((v - c0) * nn).sum() < 0: t = t[:, ::-1]; nn = -nn
        V.append(v); N.append(nn); T.append(t + nb); M.append(np.full(len(t), m)); G.append(np.zeros((len(v), 5)) if ge is None else ge); nb += len(v)
    for e in E:
        t, m, a, b, c, d = int(e[0]), int(e[1]), e[2:5], e[5:8], e[8:11], e[11:14]
        if t == 0:
            r = d[0]; L = np.linalg.norm(b - a)
            if L < 1e-3: continue
            g = np.linspace(0, np.pi / 2, 6); p = [(-r * np.cos(x), max(r * np.sin(x), 1e-3)) for x in g] + [(L + r * np.sin(x), max(r * np.cos(x), 1e-3)) for x in g]; seg = 14 if r < 1 else 28; mm = 6 if m == 0 and r > 1.75 else m; poe(*torno(a, b, p, seg), mm, (a, nm(b - a)))
        elif t == 3: r = d[0]; g = np.linspace(0, np.pi, 26); poe(*torno(a, a + np.array([0, 1., 0]), [(-r * np.cos(x), max(r * np.sin(x), 1e-3)) for x in g], 44), m)
        elif t == 1:
            L = np.linalg.norm(b - a); r = d[0]
            if r > 8 and m in (1, 3): # anilha: aro alto, miolo rebaixado e furo de metal
                h = L; p = [(0, 2.6), (0, r * .42), (.35, r * .45), (h * .22, r * .5), (h * .22, r * .82), (0, r * .87), (0, r * .97), (h * .12, r), (h * .88, r), (h, r * .97), (h, r * .87), (h * .78, r * .82), (h * .78, r * .5), (h - .35, r * .45), (h, r * .42), (h, 2.6)]; v_, t_ = torno(a, b, dobra_perfil(p, .3), 72); D = nm(b - a); q = v_ - a; k = q @ D; q = q - np.outer(k, D); cima = nm(orto(np.array([0, 1., 0]) if abs(D[1]) < .9 else np.array([1., 0, 0]), D)); poe(v_, t_, m, ge=np.stack([q @ np.cross(cima, D) * np.where(k > L / 2, 1, -1) / r, q @ cima / r, np.zeros(len(q)), np.zeros(len(q)), np.full(len(q), 1. + int(np.argmin([abs(r - x) for x in TAM])) if L < 5.6 else 0.)], 1)); poe(*torno(a - D * .15, b + D * .15, dobra_perfil([(0, 1.4), (0, 3.1), (L + .3, 3.1), (L + .3, 1.4)], .15), 32), 0)
            else: q = 1.4 if m == 2 else .5; poe(*torno(a, b, dobra_perfil([(0, 1e-3), (0, r), (L, r), (L, 1e-3)], q), 48), m)
        else:
            if m == 4:
                poe(*caixa(a, b, c, d, 1.2), 4); n = nm(c); 
                for k in range(-6, 7): # riscos da esteira, para ver que ela anda
                    x = ((k / 6.5 + fase * 2 / 6.5 * 1) % 2 - 1) * (d[0] - 2); poe(*caixa(a + b * -x + n * (d[1] - .05), b, c, np.array([.7, .12, d[2] - 4]), .1), 6)
            else:
                v_, t_ = caixa(a, b, c, d, 2.2 if m == 2 else .7); k = 0 if d[0] < d[1] and d[0] < d[2] else 1; ex = [b, c, np.cross(b, c)]; ou = [j for j in range(3) if j != k]
                poe(v_, t_, m, ge=np.stack([(v_ - a) @ ex[ou[0]], (v_ - a) @ ex[ou[1]], np.full(len(v_), d[ou[0]]), np.full(len(v_), d[ou[1]]), np.full(len(v_), 10.)], 1) if m == 2 else None)
    if not V: V, N, T, M, G = [np.zeros((0, 3))], [np.zeros((0, 3))], [np.zeros((0, 3), int)], [np.zeros(0)], [np.zeros((0, 5))]
    r = np.concatenate(V), np.concatenate(N), np.concatenate(T), np.concatenate(M); return (*r, np.concatenate(G)) if com else r
PELE = np.array([.37, .192, .115], 'f4'); NA = 14
def etiquetas(n=512): # o nome da academia e o peso em volta das anilhas
    import cairocffi as C; r = []
    for kg in ('5 KG', '15 KG', '20 KG'):
        b = bytearray(n * n * 4); s = C.ImageSurface.create_for_data(b, C.FORMAT_ARGB32, n, n); c = C.Context(s); c.select_font_face('Barlow Condensed', C.FONT_SLANT_NORMAL, C.FONT_WEIGHT_BOLD); c.set_source_rgba(1, 1, 1, 1)
        for txt, meio_, tam, baixo in (('REVOLUTION FIT', -90, 50, 0), (kg, 90, 58, 1)):
            c.set_font_size(tam); R = n / 2 * (.665 if not baixo else .69); L = [c.text_extents(x)[4] + 5 for x in txt]; a = np.radians(meio_) - (-1 if baixo else 1) * sum(L) / 2 / R
            for x, l in zip(txt, L):
                k = l / 2 / R * (-1 if baixo else 1); a += k; c.save(); c.translate(n / 2 + np.cos(a) * R, n / 2 + np.sin(a) * R); c.rotate(a + (np.pi / 2 if not baixo else -np.pi / 2)); c.move_to(-(l - 5) / 2, tam * .34); c.show_text(x); c.restore(); a += k
        s.flush(); r.append(np.frombuffer(bytes(b), 'u1').reshape(n, n, 4)[..., 3])
    return np.ascontiguousarray(np.stack(r))
ETI = etiquetas(); L_.textura(fp(ETI), 512)
def encosta(co, E, X, slug): # leva os estofados até o corpo, para ninguém flutuar nem afundar. X: a pose, ou várias (vale a que mais encosta)
    if not hasattr(co, 'folga') or co.folga[0] != slug:
        co.folga = (slug, {}); PN = []
        for x, F in X if isinstance(X, list) else [(X, E)]: P = co.SB @ x; PN.append((P, normais(P, co.T), F))
        for i, e in enumerate(E):
            if e[0] == 2 and e[1] == 2 and slug not in ('esteira',):
                a, b, c, d = e[2:5], e[5:8], e[8:11], e[11:14]; z = np.cross(b, c); k = 0 if d[0] < d[1] and d[0] < d[2] else 1; ex = [b, c, z]; n = ex[k]; ou = [j for j in range(3) if j != k]; G = []; lado = 0
                for P, N, F in PN:
                    q = P - F[i, 2:5]; m = (np.abs(q @ ex[ou[0]]) < d[ou[0]] * .92) & (np.abs(q @ ex[ou[1]]) < d[ou[1]] * .92); h = q @ n
                    if slug == 'rosca_scott' and d[2] > 20: m &= (np.abs(P[:, 2]) > 12) & (q @ b > -4) # aqui quem apoia é o braço, não o peito
                    if (m & (np.abs(h) < d[k] + 12)).sum() < 40: continue
                    lado = lado or (1 if np.median(h[m & (np.abs(h) < d[k] + 12)]) > 0 else -1); v = m & (N @ n * lado < -.3) & (h * lado > -d[k] - 9) # só a pele virada para o estofado
                    if v.sum() > 20: G.append(np.partition(h[v] * lado, 6)[6] - d[k])
                if G and -15 < min(G) < 14: co.folga[1][i] = n * lado * (min(G) + 1.1)
    E = E.copy(); mov = [(E[i].copy(), v) for i, v in co.folga[1].items()]
    for i, v in co.folga[1].items(): E[i, 2:5] += v
    for e in E:
        if e[0] == 0:
            for j in (2, 5):
                for w, v in mov:
                    q = e[j:j + 3] - w[2:5]; z = np.cross(w[5:8], w[8:11])
                    if abs(q @ w[5:8]) < w[11] + 1 and abs(q @ w[8:11]) < w[12] + 1.5 and abs(q @ z) < w[13] + 1: e[j:j + 3] += v; break
    return E
def prepara(co, Q, slug): # acerta os estofados pelas poses do começo, do meio e do fim
    encosta(co, Q[0][2], [(co.pose(ate_barra(q[1], q[2], slug), int(q[0][11]), slug, q[0][10], (q[0][14], q[0][15]), q[0][12] or 1.4), q[2]) for q in (Q[0], Q[len(Q) // 2], Q[-1])], slug)
def ler(arq): # quadros de cena.mjs
    b = np.fromfile(arq, 'f4').astype(float); i = 0; Q = []
    while i < len(b): h = b[i:i + 16]; c = b[i + 16:i + 103].reshape(29, 3); ne = int(h[9]); E = b[i + 103:i + 103 + 14 * ne].reshape(ne, 14); Q.append((h, c, E)); i += 103 + 14 * ne
    return Q
def ate_barra(c, E, slug): # na barra fixa a mão vai até a barra
    if slug != 'barra_fixa': return c
    c = c.copy()
    for i in (9, 10):
        L = []
        for e in E:
            if e[0] == 0 and e[11] < 2 and abs(e[3] - e[6]) < 5: d = e[5:8] - e[2:5]; L.append(e[2:5] + d * np.clip((c[i] - e[2:5]) @ d / (d @ d), 0, 1) - c[i])
        v = min(L, key=np.linalg.norm); c[i] += v; c[i - 2] += v * .5
    return c
def superficie(co, X, c): # a pele fina, com os músculos esculpidos
    P = co.M2 @ X; N = normais(P, co.T2)
    if co.D is not None: # relevo esculpido, e o músculo que incha quando a junta dobra
        D = co.D.copy(); ang = lambda a, b, d: np.degrees(np.arccos(np.clip(nm(c[b] - c[a]) @ nm(c[d] - c[b]), -1, 1))); k = .55 if co.fe else 1
        for l in (0, 1):
            cot = ss(20, 115, ang(5 + l, 7 + l, 9 + l)); joe = ss(15, 100, ang(13 + l, 15 + l, 17 + l))
            for m, v in (('biceps', .62 * cot), ('triceps', .34 * (1 - cot)), ('quadriceps', .30 * (1 - joe)), ('posterior', .40 * joe), ('panturrilha', .26 * joe)): D += co.fl[m, l] * v * k
        P = P + N * D[:, None]; N = normais(P, co.T2)
    return P, N
def fixo(co): # o que não muda com a pose: posição de repouso, roupa, tênis, cabelo
    if not hasattr(co, 'fixo'): co.fixo = np.concatenate([co.M2 @ co.P, np.zeros((co.M2.shape[0], 3)), np.stack([co.M2 @ co.z[k] * (2.2 if co.fe and k == 'cab' else 1) for k in ('ber', 'ten', 'cab', 'fai')], 1), co.ex if co.D is not None else np.zeros((co.M2.shape[0], 4))], 1)
    return co.fixo
def desenha(co, q, slug, T, cam=None, tempo=None):
    h, c, E = q; c = ate_barra(c, E, slug); X = co.pose(c, int(h[11]), slug, h[10] if tempo is None else tempo, (h[14], h[15]), h[12] or 1.4); E = encosta(co, E, X, slug)
    mk, au = int(h[8]), int(h[13]); pr = np.zeros(len(X)); se = np.zeros(len(X)); fi = np.zeros(len(X))
    for k in range(14):
        if mk >> k & 1:
            w = co.mus[:, k]; m = w > np.maximum(pr, se); fi[m] = co.fib[m, k]
            if au >> k & 1: se = np.maximum(se, w)
            else: pr = np.maximum(pr, w)
    P, N = superficie(co, X, c)
    A = np.zeros((len(P), NA))
    fixo(co); A[:] = co.fixo; A[:, 3] = co.M2 @ pr; A[:, 4] = co.M2 @ se; A[:, 5] = co.M2 @ fi
    pul = h[7]; V, NN, TT, MM, GG = pecas(E, h[10], True); n = len(P); Pt = np.concatenate([P, V]).astype('f4'); Nt = np.concatenate([N, NN]).astype('f4'); Tt = np.concatenate([co.T2, TT + n]).astype('i4').copy(); Mt = np.concatenate([np.zeros(len(co.T2)), MM]).astype('u1'); Ae = np.zeros((len(V), NA)); Ae[:, :4] = GG[:, :4]; Ae[:, 10] = GG[:, 4]; At = np.concatenate([A, Ae]).astype('f4')
    if cam is None:
        o, a = h[:3], h[3:6]; fw = nm(a - o); ri = nm(np.cross(fw, [0, 1, 0])); cam = [*o, *fw, *ri, *np.cross(ri, fw), h[6]]
    cam = np.array(cam, 'f4'); ou = np.zeros((T, T, 3), 'u1'); ma = np.zeros((T, T), 'u1'); L_.desenha(T, T, fp(cam), len(Pt), fp(Pt), fp(Nt), fp(At), len(Tt), fp(Tt), fp(Mt), len(co.T2), ctypes.c_float(pul), fp(PELE), fp(ou), fp(ma)); return ou, ma
