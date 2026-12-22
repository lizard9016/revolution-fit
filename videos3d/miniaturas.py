# Miniaturas das listas: a pose mais clara de cada exercício, bem de perto. Gera public/exercicios/nome-m.webp
import json, subprocess, sys, numpy as np, os
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageFilter
T = 900; os.makedirs('/tmp/mini', exist_ok=True)
y, x = np.mgrid[0:360, 0:360] / 359.; d = np.hypot(x - .5, y - .42); f = np.clip(1 - d / .75, 0, 1)[..., None]
FUNDO = Image.fromarray((np.array([30, 30, 30]) + f * np.array([44, 43, 42])).astype(np.uint8))
def faz(s):
    b = subprocess.run(['/tmp/render', str(T), str(T), '/tmp/mini/' + s, f'/tmp/mini/{s}.m'], stdout=subprocess.PIPE).stdout; n = T * T * 3
    a = np.frombuffer(b[-n:], np.uint8).reshape(T, T, 3); m = np.fromfile(f'/tmp/mini/{s}.m', np.uint8)[-T * T:].reshape(T, T)
    a = np.clip((a / 255.) ** .86 * 1.06 * 255, 0, 255).astype(np.uint8); c = json.load(open(f'/tmp/mini/{s}.json'))['corpo']
    Y, X = np.where(m); P = np.array(c) * T; x0, x1 = max(X.min(), P[:, 0].min() - 75), min(X.max(), P[:, 0].max() + 75); y0, y1 = max(Y.min(), P[:, 1].min() - 75), min(Y.max(), P[:, 1].max() + 75)
    L = int(max(x1 - x0, y1 - y0) * 1.1); cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; cx0, cy0 = int(cx - L / 2), int(cy - L / 2); K = (cx0, cy0, cx0 + L, cy0 + L)
    M = Image.fromarray(m * 255).filter(ImageFilter.GaussianBlur(1)).point(lambda v: max(0, min(255, int((v - 100) * 2.4)))).crop(K).resize((360, 360), Image.LANCZOS); o = FUNDO.copy(); o.paste(Image.fromarray(a).crop(K).resize((360, 360), Image.LANCZOS), (0, 0), M)
    o.save(f'public/exercicios/{s}-m.webp', quality=84, method=6); return s
S = sorted(f for f in os.listdir('/tmp/mini') if '.' not in f)
with ThreadPoolExecutor(2) as e: print(len(list(e.map(faz, S))), 'miniaturas')
