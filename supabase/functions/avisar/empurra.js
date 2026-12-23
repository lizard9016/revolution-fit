// Entrega de avisos (Web Push) sem dependências: cifra a mensagem (RFC 8291) e assina o envio (RFC 8292).
const T = new TextEncoder(), junta = (...L) => { const r = new Uint8Array(L.reduce((s, a) => s + a.length, 0)); let i = 0; for (const a of L) { r.set(a, i); i += a.length } return r }
export const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
export const un64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))
const EC = { name: 'ECDH', namedCurve: 'P-256' }, ES = { name: 'ECDSA', namedCurve: 'P-256' }, S = crypto.subtle
const hkdf = async (salt, chave, info, n) => new Uint8Array(await S.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, await S.importKey('raw', chave, 'HKDF', false, ['deriveBits']), n * 8))

export async function novasChaves() { const k = await S.generateKey(ES, true, ['sign', 'verify']); return { publica: b64(await S.exportKey('raw', k.publicKey)), secreta: await S.exportKey('jwk', k.privateKey) } }

export async function cifra(texto, p256dh, auth) {
  const dela = un64(p256dh), par = await S.generateKey(EC, true, ['deriveBits']), minha = new Uint8Array(await S.exportKey('raw', par.publicKey))
  const comum = new Uint8Array(await S.deriveBits({ name: 'ECDH', public: await S.importKey('raw', dela, EC, false, []) }, par.privateKey, 256))
  const ikm = await hkdf(un64(auth), comum, junta(T.encode('WebPush: info\0'), dela, minha), 32), salt = crypto.getRandomValues(new Uint8Array(16))
  const k = await S.importKey('raw', await hkdf(salt, ikm, T.encode('Content-Encoding: aes128gcm\0'), 16), 'AES-GCM', false, ['encrypt']), iv = await hkdf(salt, ikm, T.encode('Content-Encoding: nonce\0'), 12)
  return junta(salt, new Uint8Array([0, 0, 16, 0, minha.length]), minha, new Uint8Array(await S.encrypt({ name: 'AES-GCM', iv }, k, junta(T.encode(texto), new Uint8Array([2])))))
}

export async function assina(endereco, secreta, quem, agora = Date.now()) {
  const p = b64(T.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' }))) + '.' + b64(T.encode(JSON.stringify({ aud: new URL(endereco).origin, exp: Math.floor(agora / 1000) + 12 * 3600, sub: quem })))
  return p + '.' + b64(await S.sign({ name: 'ECDSA', hash: 'SHA-256' }, await S.importKey('jwk', secreta, ES, false, ['sign']), T.encode(p)))
}

export async function envia(a, dados, { publica, secreta, quem }) {
  const r = await fetch(a.endereco, { method: 'POST', body: await cifra(JSON.stringify(dados), a.p256dh, a.auth), signal: AbortSignal.timeout(10000),
    headers: { 'Content-Type': 'application/octet-stream', 'Content-Encoding': 'aes128gcm', TTL: '86400', Urgency: 'high', Authorization: `vapid t=${await assina(a.endereco, secreta, quem)}, k=${publica}` } })
  return { status: r.status, corpo: r.ok ? '' : (await r.text()).slice(0, 200) }
}
