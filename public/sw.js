// Guarda a casca do aplicativo e os vídeos dos exercícios: abre rápido e funciona sem internet
const C = 'rf-17', fixo = u => /\/(assets|exercicios|corpo)\/.*\.(js|css|woff2?|webp|mp4)$|\/(icone|capa|abertura\/)/.test(u.pathname)
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(['./', './config.js', './icone-192.png']))) })
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())))
const guarda = (k, r) => { if (r.ok && r.status === 200) { const c = r.clone(); caches.open(C).then(x => x.put(k, c)).catch(() => {}) } return r }
// O player pede o vídeo em pedaços; o iPhone só toca se receber a resposta 206 certa
async function pedaco(r, faixa) {
  const m = /bytes=(\d+)-(\d*)/.exec(faixa); if (!m) return r
  const b = await r.arrayBuffer(), a = +m[1], z = Math.min(m[2] ? +m[2] : b.byteLength - 1, b.byteLength - 1)
  if (a >= b.byteLength) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${b.byteLength}` } })
  return new Response(b.slice(a, z + 1), { status: 206, headers: { 'Content-Type': r.headers.get('Content-Type') || 'video/mp4', 'Content-Range': `bytes ${a}-${z}/${b.byteLength}`, 'Content-Length': z - a + 1, 'Accept-Ranges': 'bytes' } })
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith(new URL('teste/', self.registration.scope).pathname)) return
  if (fixo(u)) { const k = u.origin + u.pathname, faixa = e.request.headers.get('range'); e.respondWith(caches.match(k).then(r => r || fetch(k).then(x => guarda(k, x))).then(r => faixa && r.status === 200 ? pedaco(r, faixa) : r)) }
  else if (e.request.mode === 'navigate' && !/\.html$/.test(u.pathname)) e.respondWith(fetch(e.request).then(r => guarda('./', r)).catch(() => caches.match('./')))
  else if (u.pathname.endsWith('/config.js')) e.respondWith(fetch(e.request).then(r => guarda('./config.js', r)).catch(() => caches.match('./config.js')))
})
// Aviso que chega com o aplicativo fechado (o iPhone exige mostrar sempre)
self.addEventListener('push', e => { let d = {}; try { d = e.data.json() } catch { /* sem conteúdo */ }
  e.waitUntil(Promise.all([self.registration.showNotification(d.t || 'Revolution Fit', { body: d.x || '', icon: './icone-192.png', tag: d.id, data: { ir: d.ir || '' } }), d.n && self.navigator.setAppBadge?.(d.n).catch(() => {})])) })
self.addEventListener('notificationclick', e => { const ir = e.notification.data?.ir || ''; e.notification.close()
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(c => { if (!c[0]) return self.clients.openWindow('./#/' + ir); c[0].postMessage({ ir }); return c[0].focus() })) })
