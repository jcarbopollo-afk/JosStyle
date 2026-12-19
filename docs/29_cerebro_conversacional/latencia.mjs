// Uso: node --import ./scripts/resolver-vite.mjs docs/29_cerebro_conversacional/latencia.mjs
import { responderMensaje, nuevaConversacion } from '../../src/lib/motorConversacion.js'
import { datosParaAsistente, DOMINIOS_AJENOS } from '../../src/lib/asistentesModulos.js'
import { ASISTENTE_SUENO } from '../../src/lib/asistenteSueno.js'
import { addDays } from '../../src/lib/helpers.js'
const HOY = '2026-10-23'
const sueno = Array.from({ length: 730 }, (_, i) => ({ id: 's' + i, fecha: addDays(HOY, -i), horaDormir: '23:30', horaDespertar: '07:15', calidad: 1 + (i % 5), interrupciones: i % 3 }))
const msgs = ['cuanto dormi ayer', 'q tal la media d este mes', 'compara esta semana con la pasada', 'cual fue mi peor noche del ultimo año', 'y la calidad']
const t = []
for (let k = 0; k < 200; k++) { let ctx = nuevaConversacion('u'); for (const m of msgs) { const a = performance.now(); ctx = responderMensaje(ASISTENTE_SUENO, m, { datos: datosParaAsistente(ASISTENTE_SUENO, { sueno }), hoy: HOY, contexto: ctx, ajenos: DOMINIOS_AJENOS, ahora: 1000 + k }).contexto; t.push(performance.now() - a) } }
t.sort((a, b) => a - b); console.log(`n=${t.length} con 730 noches: mediana ${t[t.length >> 1].toFixed(2)} ms, p95 ${t[Math.floor(t.length * 0.95)].toFixed(2)} ms, máx ${t.at(-1).toFixed(2)} ms`)
