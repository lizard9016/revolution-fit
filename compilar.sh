# Compila o site (site/) e a versão de teste do Claude (site-teste). O endereço antigo /teste agora leva para o site.
cd "$(dirname "$0")"; RF_SITE=1 npx vite build | tail -1; touch site/.nojekyll; mkdir -p site/teste
cat > site/teste/index.html <<'H'
<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="robots" content="noindex"><title>Revolution Fit</title><body style="background:#0b0b0b"><script>
(async()=>{try{for(const r of await navigator.serviceWorker.getRegistrations())if(r.scope.endsWith('/teste/'))await r.unregister();localStorage.removeItem('rf-demo-2')}catch(e){}location.replace('../')})()
</script></body></html>
H
echo "self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',e=>e.waitUntil(self.registration.unregister().then(()=>self.clients.matchAll({type:'window'})).then(c=>c.forEach(x=>x.navigate(x.url)))))" > site/teste/sw.js
npx vite build -c vite.demo.config.js --mode demo | tail -1
