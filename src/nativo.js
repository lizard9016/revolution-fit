// O que só existe no aplicativo instalado (iPhone e Android). No site, cada função cai no equivalente do navegador.
import { Capacitor } from '@capacitor/core'
import { App } from '@capacitor/app'
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics'
import { LocalNotifications } from '@capacitor/local-notifications'
import { Share } from '@capacitor/share'
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem'
import { SplashScreen } from '@capacitor/splash-screen'
export const NATIVO = Capacitor.isNativePlatform()
const ROTEIRO = !!import.meta.env.VITE_ROTEIRO // fotos automáticas: não abre o pedido de notificação
const quieto = p => p.catch(() => {})
export const vibra = forte => { if (!NATIVO) return navigator.vibrate?.(forte ? [200, 100, 200] : 30); quieto(forte ? Haptics.notification({ type: NotificationType.Success }) : Haptics.impact({ style: ImpactStyle.Light })) }
export const abriu = () => NATIVO && quieto(SplashScreen.hide())

// Fim do descanso: avisa mesmo com o celular bloqueado ou em outro aplicativo
const DESCANSO = 1
export async function avisaDescanso(fim, exercicio) {
  if (!NATIVO) return
  try {
    await LocalNotifications.cancel({ notifications: [{ id: DESCANSO }] })
    if (!fim || fim < Date.now() + 1500 || ROTEIRO || (await LocalNotifications.requestPermissions()).display !== 'granted') return
    await LocalNotifications.schedule({ notifications: [{ id: DESCANSO, title: 'Descanso acabou', body: exercicio || 'Hora da próxima série', schedule: { at: new Date(fim), allowWhileIdle: true } }] })
  } catch { /* sem aviso */ }
}
// Lembrete nos dias de treino da ficha, no horário escolhido. dias: 0 = segunda
export async function lembretes(dias, hora) {
  if (!NATIVO) return true
  const ids = Array.from({ length: 7 }, (_, i) => ({ id: 100 + i })); await quieto(LocalNotifications.cancel({ notifications: ids })); if (!hora) return true
  if ((await LocalNotifications.requestPermissions()).display !== 'granted') return false
  const [hour, minute] = hora.split(':').map(Number)
  if (dias.length) await LocalNotifications.schedule({ notifications: dias.map(d => ({ id: 100 + d, title: 'Hoje é dia de treino', body: 'Sua ficha está pronta no aplicativo.', schedule: { on: { weekday: (d + 1) % 7 + 1, hour, minute }, allowWhileIdle: true } })) })
  return true
}

// Planilhas: no aplicativo abre a folha de compartilhar do celular
export async function guardaArquivo(nome, texto) {
  const { uri } = await Filesystem.writeFile({ path: nome, data: texto, directory: Directory.Cache, encoding: Encoding.UTF8 })
  await Share.share({ title: nome, files: [uri] }).catch(e => { if (!/cancel/i.test(e?.message || '')) throw e })
}
// Entrega um arquivo pronto (imagem ou planilha): folha de compartilhar no celular, download no computador. Devolve false se a pessoa desistir
export async function entregaArquivo(nome, blob, titulo) {
  if (NATIVO) {
    const data = await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result.split(',')[1]); f.readAsDataURL(blob) }), { uri } = await Filesystem.writeFile({ path: nome, data, directory: Directory.Cache })
    return Share.share({ title: titulo, files: [uri] }).then(() => true, e => { if (/cancel/i.test(e?.message || '')) return false; throw e })
  }
  const f = new File([blob], nome, { type: blob.type }); if (navigator.canShare?.({ files: [f] })) return navigator.share({ files: [f], title: titulo }).then(() => true, e => { if (e.name === 'AbortError') return false; throw e })
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: nome }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); return true
}
// Botão voltar do Android: fecha a janela aberta, volta uma tela ou sai
export function botaoVoltar(volta) {
  if (NATIVO) App.addListener('backButton', () => { const d = [...document.querySelectorAll('dialog[open]')].pop(); if (d) return d.dispatchEvent(new Event('cancel', { cancelable: true })); if (!volta()) App.minimizeApp() })
}
