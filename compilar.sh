# Compila o site (site/), a versão de teste publicada junto (site/teste) e a versão de teste do Claude (site-teste)
cd "$(dirname "$0")"; npx vite build | tail -1; touch site/.nojekyll; VITE_HOSP=1 npx vite build -c vite.demo.config.js --mode demo | tail -1; npx vite build -c vite.demo.config.js --mode demo | tail -1
