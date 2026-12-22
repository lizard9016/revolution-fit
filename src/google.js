// Entrar com Google. O botão só aparece quando o login do Google está ligado no Supabase.
import { createClient } from '@supabase/supabase-js'
import { App } from '@capacitor/app'
import { Browser } from '@capacitor/browser'
import { configurado, DEMO, falha, guardar, ler, ok, sb, SITE } from './lib'
import { NATIVO } from './nativo'
const c = (typeof window !== 'undefined' && window.RF_CONFIG) || {}, VOLTA = 'revolutionfit://entrar', K = 'rf-google-ida'
export const googleSalvo = () => !DEMO && !!ler('rf-google')
export async function googleLigado() {
  if (DEMO || !configurado) return false
  try { const r = await fetch(c.url.trim().replace(/\/+$/, '') + '/auth/v1/settings', { headers: { apikey: c.chave.trim() } }), g = !!(await r.json()).external?.google; guardar('rf-google', g || null); return g } catch { return googleSalvo() }
}
const op = u => ({ provider: 'google', options: { redirectTo: u, queryParams: { prompt: 'select_account' }, skipBrowserRedirect: NATIVO } })
// No aplicativo o Google abre no navegador do celular (ele não aceita telas embutidas) e devolve um código que só este aparelho consegue trocar pela entrada.
const ida = () => createClient(c.url.trim().replace(/\/+$/, ''), c.chave.trim(), { auth: { flowType: 'pkce', storageKey: K, autoRefreshToken: false, detectSessionInUrl: false } })
export async function entraGoogle() {
  if (!navigator.onLine) throw falha('Sem conexão. Confira a internet e tente de novo.')
  if (!NATIVO) return ok(sb.auth.signInWithOAuth(op(SITE)))
  const { url } = await ok(ida().auth.signInWithOAuth(op(VOLTA))); await Browser.open({ url, toolbarColor: '#000000' })
}
export function googleVoltou(erro) {
  if (!NATIVO || !sb) return
  let feito = ''
  const f = async url => {
    if (!url?.startsWith(VOLTA) || url === feito) return; feito = url; Browser.close().catch(() => {})
    const q = new URLSearchParams(url.split('?')[1]?.split('#')[0]), code = q.get('code'); if (!code) return /denied/.test(q.get('error') || '') ? null : erro(falha('Não consegui entrar com o Google. Tente de novo.'))
    try { const { session: s } = await ok(ida().auth.exchangeCodeForSession(code)); await ok(sb.auth.setSession({ access_token: s.access_token, refresh_token: s.refresh_token })) } catch (e) { console.error(e); if (!(await sb.auth.getSession()).data.session) erro(falha('Não consegui entrar com o Google. Tente de novo.')) } finally { Object.keys(localStorage).filter(k => k.startsWith(K)).forEach(k => localStorage.removeItem(k)) }
  }
  const l = App.addListener('appUrlOpen', e => f(e.url)); App.getLaunchUrl().then(x => f(x?.url)).catch(() => {})
  return () => { l.then(x => x.remove()) }
}
