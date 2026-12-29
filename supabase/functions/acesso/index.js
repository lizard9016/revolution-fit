import { trata } from './acesso.js'
const nova = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}').default, antiga = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
const chaves = [nova && { apikey: nova }, antiga && { apikey: antiga, Authorization: 'Bearer ' + antiga }].filter(Boolean)
Deno.serve(q => trata(q, { url: Deno.env.get('SUPABASE_URL'), chaves }))
