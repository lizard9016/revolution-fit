// Cartão "Tá pago": a imagem do treino feito, para mandar no WhatsApp ou postar
import { camadas, lados, lugar } from './corpo'
import { compartilhaImagem } from './nativo'
const img = s => new Promise((r, x) => { const i = new Image(); i.onload = () => r(i); i.onerror = x; i.src = s })
export async function desenhaCartao({ academia, logo, treino, data, w, itens, sexo }) {
  const L = 1080, A = 1350, c = Object.assign(document.createElement('canvas'), { width: L, height: A }), g = c.getContext('2d'); await Promise.all(['800 200px "Barlow Condensed"', '600 40px Barlow'].map(f => document.fonts.load(f)))
  g.fillStyle = '#000'; g.fillRect(0, 0, L, A); const br = g.createRadialGradient(760, 640, 60, 760, 640, 700); br.addColorStop(0, '#3a1d08'); br.addColorStop(1, '#000'); g.fillStyle = br; g.fillRect(0, 0, L, A)
  const LD = lados(w), dois = LD.length > 1, h = dois ? 860 : 1130, lw = h * 320 / 620; let x = dois ? L - lw * 1.52 : L - lw - 30
  for (const l of LD) { const y = dois ? 290 : 120; g.drawImage(await img(`${lugar(sexo)}${l}.webp`), x, y, lw, h); for (const [s, o] of camadas(w, l, sexo)) { g.globalAlpha = o; g.drawImage(await img(s), x, y, lw, h) } g.globalAlpha = 1; x += lw * .62 }
  const so = g.createLinearGradient(0, 0, 640, 0); so.addColorStop(0, 'rgba(0,0,0,.92)'); so.addColorStop(.6, 'rgba(0,0,0,.55)'); so.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = so; g.fillRect(0, 0, 640, A)
  try { g.drawImage(await img(logo), 64, 60, 104, 104) } catch { /* sem logo */ }
  g.textBaseline = 'alphabetic'; g.fillStyle = '#fff'; g.font = '800 50px "Barlow Condensed"'; g.fillText(academia, 188, 128, 520)
  g.fillStyle = '#ff6a00'; g.font = '800 236px "Barlow Condensed"'; g.fillText('Tá', 56, 440); g.fillText('pago', 56, 634)
  g.fillStyle = '#fff'; g.font = '600 38px Barlow'; g.fillText(treino, 64, 734, 440); g.fillStyle = '#b9b9b9'; g.font = '400 36px Barlow'; g.fillText(data, 64, 784, 440)
  itens.forEach(([n, t], i) => { const y = 910 + i * 130; g.fillStyle = '#fff'; g.font = '800 104px "Barlow Condensed"'; g.fillText(n, 60, y); const m = g.measureText(n).width; g.fillStyle = '#b9b9b9'; g.font = '400 38px Barlow'; g.fillText(t, 60 + m + 20, y) })
  return new Promise(r => c.toBlob(r, 'image/jpeg', .92))
}
export const compartilhaTreino = async d => compartilhaImagem('treino-ta-pago.jpg', await desenhaCartao(d), 'Tá pago!')
