# Faz os ícones e as telas de abertura do iPhone a partir de uma imagem quadrada. uso: icone.py imagem.png
import sys
from PIL import Image
o = Image.open(sys.argv[1]).convert('RGB'); L = min(o.size); o = o.crop(((o.width - L) // 2, (o.height - L) // 2, (o.width + L) // 2, (o.height + L) // 2))
for t, n in ((512, 'icone-512'), (192, 'icone-192'), (180, 'icone-180'), (64, 'icone-64')): o.resize((t, t), Image.LANCZOS).save(f'public/{n}.png')
TELAS = [(750, 1334, 2), (828, 1792, 2), (1125, 2436, 3), (1170, 2532, 3), (1179, 2556, 3), (1206, 2622, 3), (1242, 2688, 3), (1260, 2736, 3), (1284, 2778, 3), (1290, 2796, 3), (1320, 2868, 3)]
import os; os.makedirs('public/abertura', exist_ok=True)
from PIL import ImageDraw
for w, h, d in TELAS:
    s = Image.new('RGB', (w, h), (11, 11, 11)); t = 112 * d; m = Image.new('L', (t * 2, t * 2), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, t * 2 - 1, t * 2 - 1), t * .45, fill=255)
    s.paste(o.resize((t, t), Image.LANCZOS), ((w - t) // 2, (h - t) // 2), m.resize((t, t), Image.LANCZOS)); s.save(f'public/abertura/{w}x{h}.png', optimize=True)
tags = ''.join(f'<link rel="apple-touch-startup-image" media="(device-width:{w//d}px) and (device-height:{h//d}px) and (-webkit-device-pixel-ratio:{d}) and (orientation:portrait)" href="./abertura/{w}x{h}.png">\n' for w, h, d in TELAS)
p = 'index.html'; h = open(p).read(); a, b = '<!-- abertura -->\n', '<!-- fim abertura -->\n'
h = h[:h.index(a) + len(a)] + tags + h[h.index(b):] if a in h else h.replace('<script src="./config.js">', a + tags + b + '<script src="./config.js">'); open(p, 'w').write(h)
