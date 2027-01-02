import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import fs from 'fs'
// Só no site: o navegador recusa qualquer programa, imagem ou conexão que não seja nossa (no aplicativo instalado os arquivos já vêm dentro dele)
const banco = fs.readFileSync(new URL('public/config.js', import.meta.url), 'utf8').match(/url: '(https:[^']+)'/)[1]
const CSP = ["default-src 'self'", "script-src 'self'", "style-src 'self' 'unsafe-inline'", `img-src 'self' data: blob: ${banco}`, "media-src 'self' blob:", "font-src 'self' data:", `connect-src 'self' ${banco} ${banco.replace('https', 'wss')} https://api.pwnedpasswords.com`, "worker-src 'self'", "manifest-src 'self'", "frame-src 'none'", "object-src 'none'", "base-uri 'self'", "form-action 'self'"].join('; ')
const trava = { name: 'trava', transformIndexHtml: h => process.env.RF_SITE ? h.replace('<title>', `<meta http-equiv="Content-Security-Policy" content="${CSP}"><meta name="referrer" content="strict-origin-when-cross-origin"><title>`) : h }
export default defineConfig({ base: './', plugins: [react(), tailwindcss(), trava], build: { outDir: 'site', chunkSizeWarningLimit: 900 } })
