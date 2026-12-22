// Só para as fotos automáticas do iPhone simulado: passeia sozinho pelas telas da versão de teste
const espera = ms => new Promise(r => setTimeout(r, ms))
const toca = async t => { for (let i = 0; i < 40; i++) { const b = [...document.querySelectorAll('dialog[open] button, nav a, main button, main a')].reverse().find(x => x.textContent.trim().startsWith(t)); if (b) return b.click(); await espera(500) } }
for (const t of ['Aluno', 'Começar treino', 'Começar', 'Fiz a série 1']) { await espera(20000); await toca(t) }
