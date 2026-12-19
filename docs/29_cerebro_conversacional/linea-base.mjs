// Uso: node --import ./scripts/resolver-vite.mjs docs/29_cerebro_conversacional/linea-base.mjs docs/29_cerebro_conversacional/corpus-es.json
// Línea base: el corpus difícil en español contra el motor determinista ACTUAL de JosStyle
// (código propio; datos de prueba inventados; nada sale a la red).
import { responderMensaje, nuevaConversacion, textoDeRespuesta } from '../../src/lib/motorConversacion.js'
import { datosParaAsistente, DOMINIOS_AJENOS } from '../../src/lib/asistentesModulos.js'
import { ASISTENTE_SUENO } from '../../src/lib/asistenteSueno.js'
import { addDays } from '../../src/lib/helpers.js'
const HOY = '2026-10-23'; const d = (n) => addDays(HOY, -n)
const SUENO = [
  { id: 's0', fecha: HOY, horaDormir: '23:45', horaDespertar: '07:15', calidad: 4, interrupciones: 1 },
  { id: 's1', fecha: d(1), horaDormir: '00:30', horaDespertar: '06:40', calidad: 2, interrupciones: 0 },
  { id: 's2', fecha: d(2), horaDormir: '23:00', horaDespertar: '07:00', calidad: 5, interrupciones: 0, siestaAyer: true, siestaMinutos: 30 },
  { id: 's3', fecha: d(3), horaDormir: '23:10', horaDespertar: '07:05', calidad: 3, interrupciones: 2 },
  { id: 's8', fecha: d(8), horaDormir: '23:30', horaDespertar: '07:30', calidad: 4 },
  { id: 's10', fecha: d(10), horaDormir: '01:00', horaDespertar: '08:00', calidad: 4 },
]
const ESTADO = { sueno: SUENO }
const ESCENARIOS = JSON.parse(process.argv[2] ? (await import('node:fs')).readFileSync(process.argv[2], 'utf8') : '[]')
let ok = 0, parcial = 0, mal = 0
for (const esc of ESCENARIOS) {
  let ctx = nuevaConversacion('u-prueba'); let t = 1000
  console.log(`\n### ${esc.id} · ${esc.categoria}`)
  esc.turnos.forEach((turno, i) => {
    t += (turno.minutosDespues ?? 1) * 60000
    if (turno.nuevaSesion) ctx = nuevaConversacion('u-prueba')
    const r = responderMensaje(ASISTENTE_SUENO, turno.mensaje, { datos: datosParaAsistente(ASISTENTE_SUENO, ESTADO), hoy: HOY, contexto: ctx, ajenos: DOMINIOS_AJENOS, ahora: t })
    ctx = r.contexto
    const caps = r.respuestas.map((x) => x.capacidad).join(',')
    const texto = r.respuestas.map(textoDeRespuesta).join(' | ').replace(/\s+/g, ' ').slice(0, 170)
    if (turno.espera) {
      const re = new RegExp(turno.espera, 'i')
      const contenido = turno.textoEspera ? new RegExp(turno.textoEspera, 'i').test(texto) : true
      const bien = (re.test(caps) || re.test(texto)) && contenido
      const tolera = turno.tolera && (new RegExp(turno.tolera, 'i').test(caps) || new RegExp(turno.tolera, 'i').test(texto))
      const res = bien ? 'OK' : tolera ? 'PARCIAL' : 'FALLA'
      if (!contenido && (re.test(caps))) turno._silencioso = true
      if (res === 'OK') ok++; else if (res === 'PARCIAL') parcial++; else mal++
      console.log(`  ${res.padEnd(7)}${turno._silencioso ? ' (dato equivocado sin avisar)' : ''} «${turno.mensaje}» → [${caps}] ${texto}`)
    } else console.log(`  ·       «${turno.mensaje}» → [${caps}] ${texto}`)
  })
}
console.log(`\nTOTAL: ${ok} OK · ${parcial} parciales · ${mal} fallos (de ${ok + parcial + mal} turnos evaluados)`)
