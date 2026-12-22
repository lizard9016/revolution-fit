import { defineConfig } from 'vite'
import base from './vite.config.js'
import fs from 'fs'
import { fileURLToPath } from 'url'
// Versão de teste: mesmas telas, com o banco trocado por dados de exemplo no navegador.
// VITE_HOSP=1 gera site/teste, que é publicada junto do site e pode ser instalada no celular.
// VITE_APP=1 gera o conteúdo do aplicativo de teste.
const hosp = !!process.env.VITE_HOSP, app = !!process.env.VITE_APP, saida = hosp ? 'site/teste' : app ? 'app-web' : 'site-teste'
const topo = h => (hosp ? h.replace('content="Revolution Fit"', 'content="RF teste"').replace('<title>', '<meta name="robots" content="noindex"><title>') : h.replace(/<link rel="icon".*\n/, '').replace(/<!-- abertura -->[\s\S]*<!-- fim abertura -->\n/, '').replace('<title>', app ? '<title>' : '<meta name="claude:search" content="Versão de teste do aplicativo de academia Revolution Fit, em preto e laranja. Dá para entrar como dono, personal ou aluno e usar fichas de treino, animações dos exercícios, cronômetro, financeiro e relatórios com dados inventados. Demo de sistema de academia, gym app."><title>')).replace('<script src="./config.js"></script>\n', '').replace('<title>Revolution Fit</title>', '<title>Revolution Fit teste</title>')
const arruma = () => { const rm = p => fs.rmSync(saida + '/' + p, { recursive: true, force: true }); if (app) return; if (hosp) { rm('exercicios'); const m = saida + '/app.webmanifest', j = JSON.parse(fs.readFileSync(m)); fs.writeFileSync(m, JSON.stringify({ ...j, name: 'Revolution Fit teste', short_name: 'RF teste' })) } else for (const x of ['sw.js', 'config.js', 'app.webmanifest', 'abertura', 'icone-64.png', 'icone-180.png', 'icone-512.png']) rm(x) }
export default defineConfig({ ...base, mode: 'demo', publicDir: 'public', resolve: { alias: { '@supabase/supabase-js': fileURLToPath(new URL('src/demo/cliente.js', import.meta.url)) } }, build: { outDir: saida, minify: hosp || app, assetsInlineLimit: 0, chunkSizeWarningLimit: 1200 },
  plugins: [...base.plugins, { name: 'topo', enforce: 'pre', transformIndexHtml: { order: 'pre', handler: topo }, closeBundle: arruma }] })
