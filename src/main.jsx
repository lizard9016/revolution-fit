import { createRoot } from 'react-dom/client'
import '@fontsource/barlow/latin-400.css'
import '@fontsource/barlow/latin-600.css'
import '@fontsource/barlow-condensed/latin-600.css'
import '@fontsource/barlow-condensed/latin-800.css'
import './estilo.css'
import App from './App'
import { abriu, NATIVO } from './nativo'
if (!NATIVO && 'serviceWorker' in navigator && isSecureContext) (import.meta.env.MODE === 'production' || import.meta.env.VITE_HOSP) && navigator.serviceWorker.register('./sw.js').catch(() => {})
// Na primeira visita os arquivos chegam antes do guardador: pede de novo para já funcionar sem internet
if (!NATIVO && navigator.serviceWorker && !navigator.serviceWorker.controller) navigator.serviceWorker.addEventListener('controllerchange', () => performance.getEntriesByType('resource').forEach(e => e.name.startsWith(location.origin) && /\/assets\//.test(e.name) && fetch(e.name).catch(() => {})), { once: true })
createRoot(document.getElementById('root')).render(<App />)
if (NATIVO) { document.documentElement.classList.add('nativo'); requestAnimationFrame(() => setTimeout(abriu, 60)) }
if (import.meta.env.VITE_ROTEIRO) import('./demo/roteiro')
