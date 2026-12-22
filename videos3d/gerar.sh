# Gera public/exercicios/: nome.mp4 (vídeo), nome-2.mp4 (outro ângulo) e nome.webp (início e final lado a lado).
# Precisa de gcc, node, ffmpeg e python3 com Pillow, numpy e cairocffi. Leva cerca de uma hora em 2 núcleos.
cd "$(dirname "$0")/.."; mkdir -p public/exercicios; R="gcc -O3 -march=native -ffast-math -o /tmp/render videos3d/render.c -lm"
$R
node videos3d/cena.mjs video; ANGULO=2 node videos3d/cena.mjs video
ls /tmp/v3 | grep -v json | xargs -P2 -I{} python3 videos3d/montar.py {} ${T1:-768} /tmp/v3
ls /tmp/v3b | grep -v json | xargs -P2 -I{} python3 videos3d/montar.py {} ${T2:-544} /tmp/v3b -2
