// Chamada pelo banco (app.empurra) a cada notificação nova. Quem não tem a chave do banco não recebe nada.
import { envia, novasChaves } from './empurra.js'
const URL_ = Deno.env.get('SUPABASE_URL'), QUEM = 'https://lizard9016.github.io/revolution-fit/'
const nova = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}').default, antiga = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
const rpc = async (f, b) => { const r = await fetch(`${URL_}/rest/v1/rpc/${f}`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(nova ? { apikey: nova } : { apikey: antiga, Authorization: 'Bearer ' + antiga }) }, body: JSON.stringify(b) }); if (!r.ok) throw new Error(`${f}: ${r.status} ${await r.text()}`); const t = await r.text(); return t ? JSON.parse(t) : null }
const J = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json' } })

Deno.serve(async q => {
  try {
    const chave = q.headers.get('x-chave') || '', { ids = [] } = await q.json().catch(() => ({}))
    let d = await rpc('avisos_para_enviar', { p_chave: chave, p_ids: ids }); if (!d) return J({ erro: 'não autorizado' }, 401)
    if (!d.publica) { const k = await novasChaves(); await rpc('guardar_chaves_avisos', { p_chave: chave, p_publica: k.publica, p_secreta: k.secreta }); d = await rpc('avisos_para_enviar', { p_chave: chave, p_ids: ids }) }
    const mortos = [], falhas = []; let foram = 0
    await Promise.all(d.itens.map(async n => {
      try {
        const r = await envia(n, { id: n.id, t: n.titulo, x: n.texto, ir: n.destino.replace(':', '/'), n: n.novas }, { ...d, quem: QUEM })
        if (r.status < 300) foram++; else if (r.status === 404 || r.status === 410) mortos.push(n.aparelho); else falhas.push(`${new URL(n.endereco).host} ${r.status} ${r.corpo}`)
      } catch (e) { falhas.push(new URL(n.endereco).host + ' ' + e.message) }
    }))
    if (mortos.length) await rpc('tirar_aparelhos', { p_ids: mortos })
    if (falhas.length) console.error('Avisos que falharam:', falhas.join(' | '))
    return J({ foram, tirados: mortos.length, falhas })
  } catch (e) { console.error(e); return J({ erro: 'falhou' }, 500) }
})
