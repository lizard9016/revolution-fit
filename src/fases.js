// Frase que acompanha o vídeo: [ida, volta]. "d" = a ida é a descida (2 s) e a volta é a força (1 s); sem "d" é o contrário.
const T = `supino_reto d|Desça até o peito|Empurre
supino_inclinado d|Desça ao lado do peito|Empurre
supino_inclinado_smith d|Desça até o alto do peito|Empurre
supino_halteres d|Desça ao lado do peito|Empurre
crucifixo|Feche os braços|Abra devagar
crossover|Puxe até juntar as mãos|Volte devagar
flexao d|Desça com o corpo reto|Empurre o chão
triceps_polia|Empurre para baixo|Volte devagar
triceps_testa d|Dobre só os cotovelos|Estenda
triceps_frances d|Desça atrás da cabeça|Estenda
triceps_coice|Estenda para trás|Volte devagar
paralelas d|Desça até 90 graus|Empurre
puxada_frente|Puxe até o peito|Suba devagar
barra_fixa|Suba o queixo até a barra|Desça devagar
remada_curvada|Puxe até o umbigo|Desça devagar
remada_cavalinho|Puxe ao lado do tronco|Desça devagar
remada_baixa|Puxe até a cintura|Volte devagar
remada_unilateral|Puxe ao lado do corpo|Desça devagar
pulldown|Puxe até as coxas|Suba devagar
pullover_polia|Puxe até as coxas|Volte devagar
pullover d|Leve para trás da cabeça|Volte
desenvolvimento|Empurre para cima|Desça devagar
elevacao_lateral|Suba até os ombros|Desça devagar
elevacao_frontal|Suba até os ombros|Desça devagar
crucifixo_inverso|Abra os braços|Volte devagar
face_pull|Puxe até o rosto|Volte devagar
remada_alta|Suba até o peito|Desça devagar
encolhimento|Suba os ombros|Desça devagar
rosca_direta|Suba a barra|Desça devagar
rosca_scott|Suba a barra|Desça devagar
rosca_inclinada|Suba os halteres|Desça devagar
rosca_martelo|Suba um braço|Suba o outro
agachamento d|Desça, quadril para trás|Empurre o chão
agachamento_sumo d|Desça com o tronco reto|Suba, aperte o glúteo
leg_press d|Desça até 90 graus|Empurre
cadeira_extensora|Estenda as pernas|Desça devagar
mesa_flexora|Dobre os joelhos|Volte devagar
cadeira_flexora|Dobre os joelhos|Volte devagar
stiff d|Leve o quadril para trás|Suba, aperte o glúteo
levantamento_terra|Suba com as costas retas|Desça devagar
afundo d|Desça com o tronco reto|Suba
bulgaro d|Desça com o tronco reto|Suba
elevacao_pelvica|Suba o quadril|Desça devagar
gluteo_coice|Suba a perna para trás|Volte devagar
cadeira_abdutora|Abra as pernas|Feche devagar
cadeira_adutora|Feche as pernas|Abra devagar
panturrilha|Suba na ponta dos pés|Desça devagar
panturrilha_sentado|Suba os calcanhares|Desça devagar
abdominal|Tire os ombros do chão|Desça devagar
infra|Suba as pernas|Desça devagar
lombar|Suba até alinhar o corpo|Desça devagar
prancha|Segure firme e respire|`
export const FASES = Object.fromEntries(T.split('\n').map(l => { const [k, a, b] = l.split('|'), [s, d] = k.split(' '); return [s, { d: !!d, a, b, ar: s !== 'rosca_martelo' && !!b }] }))
// segundo do vídeo -> frase e respiração
export const fase = (slug, t) => { const f = FASES[slug]; if (!f) return null; const ida = !f.b || t < (f.d ? 2.12 : 1.26); return { t: ida ? f.a : f.b, ar: f.ar ? (ida === f.d ? 'puxe o ar' : 'solte o ar') : '' } }
