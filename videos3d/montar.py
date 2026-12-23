# Desenha as poses com o corpo humano (mova.py), põe a seta do movimento e grava o vídeo. uso: montar.py <exercício> <tamanho> <pasta> [-2]
import sys, json, math, subprocess, os, numpy as np, cairocffi as C
from PIL import Image, ImageFilter
def seta(c, T, P, k, volta, alfa):
    """P: caminho 0..1; k: quanto já andou (0 a 1) no sentido atual"""
    Q = [(x * T, y * T) for x, y in (P[::-1] if volta else P)]; L = [0]
    for a, b in zip(Q, Q[1:]): L.append(L[-1] + math.dist(a, b))
    def em(d):
        for i in range(1, len(Q)):
            if L[i] >= d or i == len(Q) - 1:
                f = (d - L[i - 1]) / max(1e-6, L[i] - L[i - 1]); return tuple(Q[i - 1][j] + (Q[i][j] - Q[i - 1][j]) * f for j in (0, 1))
    c.set_line_cap(C.LINE_CAP_ROUND); c.set_line_join(C.LINE_JOIN_ROUND); u = T / 840
    c.set_source_rgba(1, 1, 1, .20); c.set_line_width(7 * u); c.move_to(*Q[0]); [c.line_to(*q) for q in Q[1:]]; c.stroke()
    if alfa <= 0: return
    d = max(k * L[-1], 1e-3); p = em(d); a = em(max(0, d - 26 * u)) if d > 6 * u else None
    c.set_source_rgba(1, 1, 1, .95 * alfa); c.set_line_width(7 * u); c.move_to(*Q[0]); [c.line_to(*Q[i]) for i in range(1, len(Q)) if L[i] < d]; c.line_to(*p); c.stroke()
    g = math.atan2(p[1] - a[1], p[0] - a[0]) if a else math.atan2(Q[2][1] - Q[0][1], Q[2][0] - Q[0][0])
    c.save(); c.translate(*p); c.rotate(g); c.move_to(20 * u, 0); c.line_to(-9 * u, 15 * u); c.line_to(-9 * u, -15 * u); c.close_path(); c.fill(); c.restore()
def livre(S, M):
    """Leva cada seta para o espaço vazio mais perto. M: máscaras (altura, largura) de onde há corpo ou aparelho.
    Sem lugar para o tamanho inteiro, a seta encolhe; se nem assim uma das duas couber, fica só a outra."""
    if not S: return S
    n = 168; W = np.zeros((n, n), np.float32)
    for m in M: W = np.maximum(W, np.asarray(Image.fromarray(m * 255).resize((n, n), Image.BOX), np.float32) / 255)
    W = np.asarray(Image.fromarray((W > .1).astype(np.uint8) * 255).filter(ImageFilter.MaxFilter(9)), np.float32) / 255; g = np.arange(-.44, .441, .01)
    def acha(S, e): # e: tamanho da seta
        C, R = [], []
        for P in S:
            P = np.array(P); P = P.mean(0) + (P - P.mean(0)) * e; d = P[-1] - P[-2]
            Q = np.concatenate([P[:1]] + [P[i] + (P[i + 1] - P[i]) * np.array([[1], [2], [3]]) / 3 for i in range(len(P) - 1)] + [P[-1:] + d / (np.hypot(*d) or 1) * .03])
            X = Q[:, 0][:, None, None] + g[None, None, :]; Y = Q[:, 1][:, None, None] + g[None, :, None]
            borda = np.clip(.045 - X, 0, 1) + np.clip(X - .955, 0, 1) + np.clip(.045 - Y, 0, 1) + np.clip(Y - .955, 0, 1)
            X, Y = np.broadcast_arrays(X, Y); w = W[np.clip((Y * n).astype(int), 0, n - 1), np.clip((X * n).astype(int), 0, n - 1)].mean(0)
            C.append(w * 4 + (borda.max(0) > 0) * 9 + borda.max(0) * 50 + np.hypot(g[None, :], g[:, None]) + (np.maximum(0, np.abs(g[None, :]) - .1) * 12 if len(S) > 1 else 0)); R.append((P, w))
        i = int(np.argmin(sum(c.min(1) for c in C))); fora, custo, tapa = [], 0, 0 # duas setas ficam na mesma altura
        for (P, w), c in zip(R, C): j = int(np.argmin(c[i])); fora.append((P + [g[j], g[i]]).tolist()); custo += c[i, j] / len(S); tapa = max(tapa, float(w[i, j]))
        return custo + (1 - e) * .5, tapa, fora
    T = [1, .8, .62, .48]; m = min((acha(S, e) for e in T), key=lambda r: r[0])
    if len(S) > 1 and m[1] > .06: m = min((acha([P], e) for P in S for e in T), key=lambda r: r[0])
    livre.tapa = m[1]; return m[2]
def com_seta(buf, T, S, k, volta, alfa):
    if not S: return buf
    a = np.empty((T, T, 4), np.uint8); a[..., 0:3] = np.frombuffer(buf, np.uint8).reshape(T, T, 3)[..., ::-1]; a[..., 3] = 255
    s = C.ImageSurface.create_for_data(memoryview(a.reshape(-1)), C.FORMAT_RGB24, T, T); c = C.Context(s)
    for P in S: seta(c, T, P, k, volta, alfa)
    s.flush(); return a[..., 2::-1].tobytes()
if __name__ == '__main__':
    s, T, pasta = sys.argv[1], int(sys.argv[2]), sys.argv[3]; suf = sys.argv[4] if len(sys.argv) > 4 else ''; n = T * T * 3; I = json.load(open(f'{pasta}/{s}.json'))
    import mova; co = mova.Corpo(); Q = mova.ler(f'{pasta}/{s}'); mova.prepara(co, Q, s); F = []; Ms = []
    for x in Q: a, b = mova.desenha(co, x, s, T); F.append(a.tobytes()); Ms.append(b)
    O = I['ordem']; q = [I['poses'][i] for i in O]; N = len(O); saida = f'public/exercicios/{mova.SAI}{s}{suf}.mp4'
    f = subprocess.Popen(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{T}x{T}', '-r', '25', '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:v', 'libx264', '-preset', 'slow', '-crf', os.environ.get('CRF', '23'), '-pix_fmt', 'yuv420p', '-movflags', '+faststart', saida], stdin=subprocess.PIPE)
    m = np.stack(Ms); I['setas'] = livre(I['setas'], m[[0, len(m) // 4, len(m) // 2, 3 * len(m) // 4, -1]])
    alfa = 0
    volta = False
    for i in range(N):
        d = (q[i] - q[i - 1]) if i else (q[1] - q[0]); d = d or 0
        if d > 0: volta = False
        elif d < 0: volta = True
        alfa = min(1, alfa + .34) if d else max(0, alfa - .2)
        f.stdin.write(com_seta(F[O[i]], T, I['setas'], (1 - q[i]) if volta else q[i], volta, alfa))
    f.stdin.close(); f.wait()
    if not suf:
        o = Image.new('RGB', (840, 420))
        for k, b in enumerate((F[0], F[I['fim']])): o.paste(Image.frombytes('RGB', (T, T), b).resize((420, 420), Image.LANCZOS), (420 * k, 0))
        o.save(f'public/exercicios/{mova.SAI}{s}.webp', quality=82, method=6)
    print(s, N, os.path.getsize(saida) // 1024, 'KB', flush=True)
