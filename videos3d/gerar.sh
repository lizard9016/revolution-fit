# Gera public/exercicios/: nome.mp4 (vídeo), nome-2.mp4 (outro ângulo), nome.webp (início e final) e nome-m.webp (miniatura); e public/corpo/: o mapa do corpo com cada músculo em uma camada.
# Precisa de gcc, node, ffmpeg e python3 com Pillow, numpy, scipy e cairocffi, e da pasta data do MakeHuman (domínio livre, CC0):
#   git clone --depth 1 https://github.com/makehumancommunity/makehuman.git ; MH=.../makehuman/makehuman/data bash videos3d/gerar.sh
# Homem e mulher (pasta mulher), cerca de 80 minutos em 2 núcleos.
cd "$(dirname "$0")/.."; export PYTHONPATH=videos3d OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 CRF=${CRF:-26}; mkdir -p public/exercicios /tmp/v4
gcc -O3 -march=native -ffast-math -shared -fPIC -o /tmp/luz.so videos3d/luz.c -lm; [ -n "$MH" ] && python3 videos3d/molde.py "$MH" && python3 videos3d/molde.py "$MH" f; mkdir -p public/exercicios/mulher public/corpo/mulher
node videos3d/cena.mjs video; ANGULO=2 node videos3d/cena.mjs video; node videos3d/cena.mjs mini; L=$(ls /tmp/v3 | grep -v json)
TS=.13 node videos3d/cena.mjs prova; mkdir -p /tmp/mapa; cp /tmp/p3/elevacao_lateral /tmp/mapa/
for S in m f; do export SEXO=$S; python3 videos3d/miniaturas.py mapa; echo $L | xargs -n9 -P2 python3 videos3d/miniaturas.py mini
echo "$L" | xargs -P2 -I{} python3 videos3d/montar.py {} ${T1:-896} /tmp/v3
echo "$L" | xargs -P2 -I{} python3 videos3d/montar.py {} ${T2:-704} /tmp/v3b -2; done
echo fim
