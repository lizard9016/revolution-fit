import { quadro } from '../src/movimento/motor.js'
import { ANIM } from '../src/movimento/animacoes.js'
import fs from 'fs'
const k = Object.keys(ANIM)
fs.writeFileSync('/tmp/folha.html', '<body style="margin:0;background:#191919;display:grid;grid-template-columns:repeat(8,200px);font:12px sans-serif;color:#fff">' + k.map(x => [0, ANIM[x].ciclo ? .3 : 1].map(t => `<div>${x}<svg viewBox="0 0 320 230" width="200">${quadro(ANIM[x], t)}</svg></div>`).join('')).join(''))
