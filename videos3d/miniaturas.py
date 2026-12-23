# Miniaturas das listas (nome-m.webp) e as camadas do mapa do corpo (public/corpo).
# uso: python3 miniaturas.py mini <exercícios...> | mapa   (antes: node cena.mjs mini; TS=.13 node cena.mjs prova e copiar para /tmp/mapa)
import sys, json, numpy as np, ctypes, mova
from PIL import Image
co = mova.Corpo(); S = '/tmp/mini/'
def mini(s):
    T = 1000; q = mova.ler(S + s); mova.prepara(co, q, s); a, m = mova.desenha(co, q[0], s, T); c = json.load(open(S + s + '.json'))['corpo']; Y, X = np.where(m); P = np.array(c) * T
    x0, x1, y0, y1 = max(X.min(), P[:, 0].min() - 90), min(X.max(), P[:, 0].max() + 90), max(Y.min(), P[:, 1].min() - 90), min(Y.max(), P[:, 1].max() + 90); L = max(x1 - x0, y1 - y0) * 1.06; cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; L = min(L, T); cx, cy = np.clip([cx, cy], L / 2, T - L / 2)
    Image.fromarray(a).crop((int(cx - L / 2), int(cy - L / 2), int(cx + L / 2), int(cy + L / 2))).resize((420, 420), Image.LANCZOS).save(f'public/exercicios/{mova.SAI}{s}-m.webp', quality=86, method=6)
def mapa(): # corpo recortado de frente (f) e de costas (c), e cada músculo aceso em uma camada separada, para o aplicativo combinar
    import os; D = 'public/corpo/' + mova.SAI; os.makedirs(D, exist_ok=True); q = [x for x in mova.ler('/tmp/mapa/elevacao_lateral')][0]; X = co.pose(q[1], 0, 'elevacao_lateral', 0); P = co.SB @ X; N = mova.normais(P, co.T); B = np.zeros((len(P), 10)); B[:, :3] = co.SB @ co.P
    for i, k in enumerate(('ber', 'ten', 'cab', 'fai')): B[:, 6 + i] = co.SB @ co.z[k]
    W, H = 640, 1240; al = np.array([(P[:, 0].min() + P[:, 0].max()) / 2, (P[:, 1].min() + P[:, 1].max()) / 2 - 1, 0])
    def tira(A, az):
        a, e = np.radians([az, 2]); d = np.array([np.cos(a) * np.cos(e), np.sin(e), np.sin(a) * np.cos(e)]); fw = -d; ri = mova.nm(np.cross(fw, [0, 1, 0])); cam = np.array([*(al + d * 1000), *fw, *ri, *np.cross(ri, fw), 10.45], 'f4'); pp = [x.astype('f4').copy() for x in (P, N, A)]; T = co.T.copy(); M = np.zeros(len(T), 'u1'); o = np.zeros((H, W, 3), 'u1'); m = np.zeros((H, W), 'u1'); mova.L_.desenha(W, H, mova.fp(cam), len(P), *[mova.fp(x) for x in pp], len(T), mova.fp(T), mova.fp(M), len(T), ctypes.c_float(.75), mova.fp(mova.PELE), mova.fp(o), mova.fp(m)); return o.astype(float), m.astype(float)
    meia = lambda a: np.asarray(Image.fromarray(np.clip(a, 0, 255).astype('u1')).resize((W // 2, H // 2), Image.LANCZOS))
    for l, az in (('f', 10), ('c', 190)):
        b, m = tira(B, az); co_ = m[..., None]; pre = lambda im: meia(im); am = meia(m * 255); bb = np.where(m[..., None] > 0, b, 0); num = meia(bb).astype(float); den = np.maximum(am, 1)[..., None] / 255; cor = np.clip(num / den, 0, 255); Image.fromarray(np.dstack([cor, am]).astype('u1')).save(f'{D}/{l}.webp', quality=88, method=6)
        for k, n in enumerate(mova.MUS):
            A = B.copy(); w = co.SB @ co.mus[:, k]; A[:, 3] = w; A[:, 5] = co.SB @ co.fib[:, k]; o, _ = tira(A, az); C = B.copy(); C[:, 3] = 0
            d = np.abs(o - b).sum(2); a = np.clip(d / 70, 0, 1) * m
            if a.sum() < 500: continue
            aa = meia(a * 255); aa = np.minimum(aa, am); cc = np.clip(meia(o * (m[..., None] > 0)).astype(float) / den, 0, 255); Image.fromarray(np.dstack([cc, aa]).astype('u1')).save(f'{D}/{n}-{l}.webp', quality=82, method=6)
if __name__ == '__main__':
    if sys.argv[1] == 'mapa': mapa()
    else: [mini(s) for s in sys.argv[2:]]
