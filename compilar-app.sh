# Prepara o conteúdo do aplicativo. uso: compilar-app.sh teste | real   (depois: npx cap sync)
cd "$(dirname "$0")"; rm -rf app-web
if [ "$1" = real ]; then npx vite build --outDir app-web | tail -1; else VITE_APP=1 npx vite build -c vite.demo.config.js --mode demo | tail -1; fi
rm -rf app-web/sw.js app-web/abertura app-web/app.webmanifest
