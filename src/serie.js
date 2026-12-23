// O que o personal personaliza em cada exercício: aquecimento, tipo de série e exercícios combinados
import { num } from './lib'
export const TEC = { drop1: 'Drop-set na última série', drop: 'Drop-set em todas as séries', falha: 'Última série até a falha', pausa: 'Rest-pause na última série', lento: 'Descida lenta, em 3 segundos' }
const kg = v => String(Math.round(v))
export const comoTec = (tec, carga) => {
  const c = num(carga), q = c >= 5 ? ` Exemplo: ${kg(c)}, depois ${kg(c * .8)} e ${kg(c * .6)} kg.` : ''
  return { drop1: 'Na última série, quando cansar, tire um pouco do peso e continue sem descansar. Faça isso duas vezes.' + q, drop: 'Em cada série, quando cansar, tire um pouco do peso e continue sem descansar. Faça isso duas vezes.' + q, falha: 'Na última série, vá até não conseguir mais uma repetição bem feita. Peça ajuda se for com barra.', pausa: 'Na última série, pare 15 segundos e faça mais algumas repetições com o mesmo peso. Repita duas vezes.', lento: 'Conte até 3 na volta de cada repetição.' }[tec] || ''
}
export const textoAq = a => a ? `${a.s} x ${a.r}${a.c ? ', ' + a.c : ''}` : ''
export const extras = x => [x?.aq && 'Aquecimento ' + textoAq(x.aq), TEC[x?.tec]].filter(Boolean)
// Exercícios combinados: os seguidos que têm "junto" formam um bloco
export function bloco(X, i) { let a = i, b = i; while (a > 0 && X[a - 1].extra?.junto) a--; while (b < X.length - 1 && X[b].extra?.junto) b++; return X.slice(a, b + 1) }
