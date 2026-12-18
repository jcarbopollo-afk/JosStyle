// scripts/test-asistente-horario.mjs — Horarios Fase 6 (`docs/23`): el Asistente por reglas (interpretar órdenes,
// preguntar lo que falte, proponer línea a línea, N-1, un paso del borrador) y la organización automática.
// Datos DE PRUEBA. Ni IA generativa ni red: todo es local y puro.
//
//   node --import ./scripts/resolver-vite.mjs scripts/test-asistente-horario.mjs
import { readFileSync } from 'node:fs';
import {
  interpretarOrden, queFalta, proponerCambios, pasarPropuesta, dialogoAsistente, sesionVacia, anadirPropuestaAlBorrador,
  diasDelTexto, horasDelTexto, duracionDelTexto, normalizarTexto, clasesDelBorrador, huecosDelDia, textoDeCambio,
  TEXTOS_ASISTENTE,
} from '../src/lib/asistenteHorario.js';
import { organizarEnBorrador, huecosLibres, VENTANAS_PARTE_DEL_DIA, TEXTOS_ORGANIZAR } from '../src/lib/organizarHorario.js';
import { abrirBorrador, anadirActividadEnDias, deshacerEnBorrador, confirmarBorradorEnEstado } from '../src/lib/borradorHorario.js';

let n = 0; let fallos = 0;
const ok = (c, m, d = '') => { n += 1; if (c) console.log(`  ✓ ${m}`); else { fallos += 1; console.log(`  ✗ ${m}${d ? ` — ${d}` : ''}`); } };
const eq = (a, b, m) => { const A = JSON.stringify(a); const B = JSON.stringify(b); ok(A === B, m, A === B ? '' : `esperado ${B}, salió ${A}`); };
const seccion = (t) => console.log(`\n── ${t} ──`);
const HOY = '2026-11-30';

const col = (p) => [1, 2, 3, 4, 5, 6, 7].map((dia) => ({ id: `${p}${dia}`, dia, posicion: dia - 1 }));
const VACIO = () => ({
  version: 1, testigo: { revision: 'r-1', base: 'r-0' },
  horarios: [
    { id: 'h', nombre: 'Clases', activo: true, archivado: false, columnas: col('c'), filas: [] },
    { id: 'otro', nombre: 'Conservatorio', activo: true, archivado: false, columnas: col('o'), filas: [] },
    { id: 'apagado', nombre: 'Viejo', activo: false, archivado: false, columnas: col('x'), filas: [] },
  ],
  actividades: [], bloques: [], excepciones: [], completadas: [],
});
const poner = (e, horarioId, texto, dias, inicio, fin) => {
  const r = anadirActividadEnDias(e, { horarioId, dias, inicio, fin, texto, hoy: HOY });
  if (r.error) throw new Error(r.error);
  return r.estado;
};
const ESTADO = () => {
  let e = VACIO();
  e = poner(e, 'h', 'Matemáticas', [1, 3], '08:00', '09:00');
  e = poner(e, 'h', 'Lengua', [1], '09:00', '10:00');
  e = poner(e, 'h', 'Lengua', [2], '10:00', '11:00');
  e = poner(e, 'h', 'Inglés', [2], '17:00', '18:00');
  e = poner(e, 'h', 'Música', [5], '12:00', '13:00');
  e = poner(e, 'otro', 'Piano', [4], '17:00', '18:00');
  e = poner(e, 'apagado', 'Ajedrez', [3], '17:00', '18:00');
  return e;
};
const abrir = (e) => { const r = abrirBorrador(e, 'h', { hoy: HOY }); if (!r.ok) throw new Error(r.motivo); return r.borrador; };
const ACTS = ['Matemáticas', 'Lengua', 'Inglés', 'Música', 'Educación Física'];
const io = (t) => interpretarOrden(t, { actividades: ACTS });
const pick = (i, ks) => Object.fromEntries(ks.map((k) => [k, i[k]]));
const clasesDe = (b) => clasesDelBorrador(b).map((c) => `${c.nombre}@${c.dia}@${c.inicio}-${c.fin}`).sort();

seccion('1. Texto: días, horas y duraciones');
{
  eq(normalizarTexto('Miércoles ÁÉ ñ').length, 'Miércoles ÁÉ ñ'.length, 'normalizar no cambia la longitud (se recorta el original)');
  eq([...new Set(diasDelTexto('de lunes a viernes').map((d) => d.dia))], [1, 2, 3, 4, 5], '«de lunes a viernes» → 1–5');
  eq([...new Set(diasDelTexto('los lunes y miercoles').map((d) => d.dia))], [1, 3], '«los lunes y miércoles» → 1 y 3 (plural)');
  eq([...new Set(diasDelTexto('entre semana').map((d) => d.dia))], [1, 2, 3, 4, 5], '«entre semana» → 1–5');
  eq([...new Set(diasDelTexto('el fin de semana').map((d) => d.dia))], [6, 7], '«el fin de semana» → 6 y 7');
  eq([...new Set(diasDelTexto('todos los dias').map((d) => d.dia))], [1, 2, 3, 4, 5, 6, 7], '«todos los días» → los siete');
  eq(diasDelTexto('pon ingles').length, 0, 'sin días, ninguno (no se inventa)');
  eq(pick(horasDelTexto('de 9 a 10'), ['inicio', 'fin']), { inicio: '09:00', fin: '10:00' }, '«de 9 a 10»');
  eq(pick(horasDelTexto('de 9:30 a 11'), ['inicio', 'fin']), { inicio: '09:30', fin: '11:00' }, '«de 9:30 a 11»');
  eq(pick(horasDelTexto('desde las 17 hasta las 18:15'), ['inicio', 'fin']), { inicio: '17:00', fin: '18:15' }, '«desde las 17 hasta las 18:15»');
  eq(pick(horasDelTexto('de 5 a 6 de la tarde'), ['inicio', 'fin']), { inicio: '17:00', fin: '18:00' }, '«de 5 a 6 de la tarde» → 17–18');
  eq(pick(horasDelTexto('a las 6 de la tarde'), ['inicio', 'fin']), { inicio: '18:00', fin: '' }, '«a las 6 de la tarde» → empieza 18:00, sin fin');
  eq(horasDelTexto('a las 9 y media').inicio, '09:30', '«a las 9 y media» → 09:30');
  eq(horasDelTexto('a las 3').inicio, '03:00', '«a las 3» → 03:00 (no adivina tarde: luego se ve en la propuesta)');
  eq(duracionDelTexto('durante una hora y media'), 90, '«una hora y media» → 90');
  eq(duracionDelTexto('hora y media'), 90, '«hora y media» → 90');
  eq(duracionDelTexto('90 minutos'), 90, '«90 minutos»');
  eq(duracionDelTexto('dos horas'), 120, '«dos horas» → 120');
  eq(duracionDelTexto('media hora'), 30, '«media hora» → 30');
  eq(duracionDelTexto('45 min'), 45, '«45 min»');
  eq(duracionDelTexto('ingles'), null, 'sin duración, null');
  eq(horasDelTexto('a las 25').inicio, '', 'una hora imposible no se acepta');
}

seccion('2. Interpretar órdenes');
{
  eq(pick(io('Pon Inglés los lunes de 17 a 18'), ['tipo', 'actividad', 'dias', 'inicio', 'fin']), { tipo: 'anadir', actividad: 'Inglés', dias: [1], inicio: '17:00', fin: '18:00' }, 'añadir con todo');
  eq(pick(io('Añade Robótica de lunes a viernes a las 16:30 durante una hora'), ['tipo', 'actividad', 'dias', 'inicio', 'fin']),
    { tipo: 'anadir', actividad: 'Robótica', dias: [1, 2, 3, 4, 5], inicio: '16:30', fin: '17:30' }, 'añadir algo nuevo (nombre original, con mayúscula y tilde) con duración');
  eq(pick(io('apúntame natación los martes y jueves de 7 a 8 de la tarde'), ['tipo', 'actividad', 'dias', 'inicio', 'fin']),
    { tipo: 'anadir', actividad: 'natación', dias: [2, 4], inicio: '19:00', fin: '20:00' }, '«apúntame … de 7 a 8 de la tarde»');
  eq(pick(io('Mete clase de guitarra el sábado'), ['tipo', 'actividad', 'dias', 'inicio', 'fin']), { tipo: 'anadir', actividad: 'guitarra', dias: [6], inicio: '', fin: '' }, 'sin horas: no se rellenan');
  eq(pick(io('Quita Música del viernes'), ['tipo', 'actividad', 'dias']), { tipo: 'quitar', actividad: 'Música', dias: [5] }, 'quitar con día');
  eq(pick(io('borra ingles'), ['tipo', 'actividad', 'dias']), { tipo: 'quitar', actividad: 'Inglés', dias: [] }, 'quitar sin acento ni mayúscula → la actividad conocida');
  eq(pick(io('Mueve Inglés del martes al jueves'), ['tipo', 'actividad', 'diaOrigen', 'diaDestino', 'inicio']), { tipo: 'mover', actividad: 'Inglés', diaOrigen: 2, diaDestino: 4, inicio: '' }, 'mover de día');
  eq(pick(io('Pasa Música a las 13'), ['tipo', 'actividad', 'diaDestino', 'inicio']), { tipo: 'mover', actividad: 'Música', diaDestino: null, inicio: '13:00' }, 'mover de hora');
  eq(pick(io('Deja el viernes libre'), ['tipo', 'dias']), { tipo: 'dia_libre', dias: [5] }, 'día libre');
  eq(pick(io('vacía el miércoles'), ['tipo', 'dias']), { tipo: 'dia_libre', dias: [3] }, '«vacía el miércoles»');
  eq(pick(io('borra todo el lunes'), ['tipo', 'dias']), { tipo: 'dia_libre', dias: [1] }, '«borra todo el lunes» es dejarlo libre (no una actividad «todo»)');
  eq(pick(io('Pon Dibujo técnico el lunes de 16 a 17h'), ['actividad', 'inicio', 'fin']), { actividad: 'Dibujo técnico', inicio: '16:00', fin: '17:00' }, 'un nombre de dos palabras y «17h»');
  eq(pick(io('pon educacion fisica el jueves de 11 a 12'), ['actividad']), { actividad: 'Educación Física' }, 'sin tildes reconoce la actividad del horario por su nombre');
  eq(pick(io('Pon Matemáticas 2 el lunes de 9 a 10'), ['actividad', 'inicio']), { actividad: 'Matemáticas 2', inicio: '09:00' }, 'un número en el nombre no se confunde con una hora');
  eq(pick(io('Pon estudio 18 a 19 el martes'), ['actividad']), { actividad: 'estudio' }, '…pero «18 a 19» sí corta el nombre');
  eq(pick(io('Copia el lunes al martes'), ['tipo', 'diaOrigen', 'diaDestino']), { tipo: 'copiar_dia', diaOrigen: 1, diaDestino: 2 }, 'copiar día');
  eq(pick(io('haz el jueves igual que el lunes'), ['tipo', 'diaOrigen', 'diaDestino']), { tipo: 'copiar_dia', diaOrigen: 1, diaDestino: 4 }, '«haz el jueves igual que el lunes» (destino primero)');
  eq(pick(io('¿Qué tengo el miércoles?'), ['tipo', 'consulta', 'dias']), { tipo: 'consultar', consulta: 'dia', dias: [3] }, 'consulta de un día');
  eq(pick(io('¿Cuándo tengo Lengua?'), ['tipo', 'consulta', 'actividad']), { tipo: 'consultar', consulta: 'actividad', actividad: 'Lengua' }, 'consulta de una actividad');
  eq(pick(io('qué huecos tengo el lunes'), ['tipo', 'consulta', 'dias']), { tipo: 'consultar', consulta: 'huecos', dias: [1] }, 'consulta de huecos');
  eq(pick(io('Organiza 3 horas de estudio por las tardes'), ['tipo', 'actividad', 'horasSemana', 'parteDelDia']), { tipo: 'organizar', actividad: 'estudio', horasSemana: 3, parteDelDia: 'tarde' }, 'organizar horas por la tarde');
  eq(pick(io('Reparte Inglés en dos días de una hora'), ['tipo', 'actividad', 'sesiones', 'duracion']), { tipo: 'organizar', actividad: 'Inglés', sesiones: 2, duracion: 60 }, 'repartir en días con duración');
  eq(io('Pon Inglés mañana de 5 a 6').fechaConcreta, true, '«mañana» es una fecha concreta');
  eq(io('Pon Inglés el día 14 a las 5').fechaConcreta, true, '«el día 14» es una fecha concreta');
  eq(io('Pon estudio los lunes por la mañana').fechaConcreta, false, '«por la mañana» NO es una fecha');
  eq(io('hola').tipo, null, 'sin orden reconocible, tipo null');
}

seccion('3. Qué falta (nunca se rellena)');
{
  eq(queFalta(io('Pon Inglés')), 'dias', 'sin días → pregunta los días');
  eq(queFalta(io('Pon Inglés el lunes')), 'inicio', 'sin hora → pregunta la hora');
  eq(queFalta(io('Pon Inglés el lunes a las 5')), 'fin', 'sin fin ni duración → pregunta hasta cuándo');
  eq(queFalta(io('Pon Inglés el lunes de 5 a 6')), null, 'completo');
  eq(queFalta(io('añade')), 'actividad', 'sin actividad → pregunta cuál');
  eq(queFalta(io('Mueve Inglés')), 'destino', 'mover sin destino → pregunta');
  eq(queFalta(io('Deja libre')), 'dias', 'día libre sin día');
  eq(queFalta(io('copia el lunes')), 'diaDestino', 'copiar sin destino');
  eq(queFalta(io('organiza estudio')), 'horasSemana', 'organizar sin cantidad');
  eq(queFalta(io('organiza 3 horas de estudio')), 'duracion', 'organizar sin duración de cada vez');
  eq(queFalta(io('organiza 3 horas de estudio en sesiones de una hora')), 'ventana', 'organizar sin horas del día: se pregunta (con botones), no se supone');
  eq(queFalta(io('hola')), 'tipo', 'sin orden → qué quieres hacer');
}

seccion('4. Proponer y revisar: añadir, quitar, mover, día libre, copiar');
{
  const E = ESTADO(); const B = abrir(E);
  const ctx = { estadoAhora: E, borrador: B, hoy: HOY };
  const prop = (t) => proponerCambios({ ...io(t) }, B, ctx);

  let p = prop('Pon Robótica los lunes y miércoles de 16 a 17');
  eq(p.cambios.map(textoDeCambio), ['+ Robótica · lunes 16:00–17:00', '+ Robótica · miércoles 16:00–17:00'], 'añadir: una línea por día');
  let r = pasarPropuesta(E, B, p.cambios, { hoy: HOY });
  eq([r.aplicables, r.lineas.map((l) => l.estado)], [2, ['ok', 'ok']], 'las dos valen');
  eq(r.borrador.pasos.length, B.pasos.length + 1, 'UN paso del borrador para toda la propuesta');
  ok(clasesDe(r.borrador).includes('Robótica@1@16:00-17:00') && clasesDe(r.borrador).includes('Robótica@3@16:00-17:00'), 'las dos clases en el borrador');
  eq(clasesDe(deshacerEnBorrador(r.borrador).borrador), clasesDe(B), 'un Deshacer lo quita todo');
  eq(clasesDe(B).length, 6, 'el borrador de entrada no cambia (puro)');

  /* Coincidencia en este horario y con OTRO horario activo (N-1): se enseña, no se añade. */
  p = prop('Pon Ajedrez el martes de 17:30 a 18:30');
  r = pasarPropuesta(E, B, p.cambios, { hoy: HOY });
  eq([r.aplicables, r.lineas[0].estado], [0, 'coincide'], 'pisa a Inglés (mismo horario): «coincide», no se añade');
  eq(r.borrador, B, 'sin líneas que valgan, el borrador no cambia');
  p = prop('Pon Ajedrez el jueves de 17:30 a 18:30');
  r = pasarPropuesta(E, B, p.cambios, { hoy: HOY });
  eq(r.lineas[0].estado, 'coincide', 'pisa a Piano de OTRO horario activo: «coincide» (N-1)');
  ok(r.lineas[0].detalle.some((x) => /Piano/.test(x)), 'y dice con qué coincide', JSON.stringify(r.lineas[0].detalle));
  p = prop('Pon Ajedrez el miércoles de 17 a 18');
  r = pasarPropuesta(E, B, p.cambios, { hoy: HOY });
  eq(r.lineas[0].estado, 'ok', 'lo de un horario DESACTIVADO no cuenta');

  /* Mezcla: una vale y otra no → solo la que vale. */
  p = prop('Pon Ajedrez el martes y el miércoles de 17 a 18');
  r = pasarPropuesta(E, B, p.cambios, { hoy: HOY });
  eq(r.lineas.map((l) => l.estado), ['coincide', 'ok'], 'martes coincide, miércoles vale');
  eq(r.aplicables, 1, 'solo una se aplica');

  p = prop('Pon Matemáticas el lunes de 8 a 9');
  r = pasarPropuesta(E, B, p.cambios, { hoy: HOY });
  eq(r.lineas[0].estado, 'duplicado', 'lo que ya está: «duplicado»');

  /* Quitar una línea de la propuesta. */
  p = prop('Pon Robótica los lunes y miércoles de 16 a 17');
  r = pasarPropuesta(E, B, p.cambios, { hoy: HOY, quitadas: [0] });
  eq([r.lineas.map((l) => l.estado), r.aplicables], [['quitada', 'ok'], 1], 'una línea quitada no se aplica');

  p = prop('Quita Lengua');
  eq(p.cambios.map(textoDeCambio).sort(), ['− Lengua · lunes 09:00–10:00', '− Lengua · martes 10:00–11:00'], 'quitar sin día: todas sus clases');
  p = prop('Quita Lengua del martes');
  eq(p.cambios.map(textoDeCambio), ['− Lengua · martes 10:00–11:00'], 'quitar con día: solo esa');
  r = pasarPropuesta(E, B, p.cambios, { hoy: HOY });
  ok(r.aplicables === 1 && !clasesDe(r.borrador).includes('Lengua@2@10:00-11:00') && clasesDe(r.borrador).includes('Lengua@1@09:00-10:00'), 'se quita esa y la otra se queda');
  ok(r.borrador.estado.actividades.some((a) => a.nombre === 'Lengua'), 'la actividad se conserva (quitar una clase no borra la actividad)');
  eq(prop('Quita Física').respuesta, TEXTOS_ASISTENTE.sinActividad('Física'), 'quitar algo que no existe: lo dice, no inventa');
  ok(/no está el viernes/.test(prop('Quita Lengua del viernes').respuesta), 'quitar en un día en que no está: lo dice');

  p = prop('Mueve Inglés del martes al jueves');
  eq(p.cambios.map(textoDeCambio), ['~ Inglés · martes 17:00–18:00 → jueves 17:00–18:00'], 'mover de día conserva la hora');
  r = pasarPropuesta(E, B, p.cambios, { hoy: HOY });
  eq(r.lineas[0].estado, 'coincide', 'el jueves a esa hora está Piano (otro horario): no se mueve');
  p = prop('Mueve Inglés del martes al miércoles');
  r = pasarPropuesta(E, B, p.cambios, { hoy: HOY });
  ok(r.aplicables === 1 && clasesDe(r.borrador).includes('Inglés@3@17:00-18:00') && !clasesDe(r.borrador).includes('Inglés@2@17:00-18:00'), 'mover al miércoles: vale');
  p = prop('Pasa Música a las 13');
  eq(p.cambios.map(textoDeCambio), ['~ Música · viernes 12:00–13:00 → viernes 13:00–14:00'], 'mover de hora conserva la duración');
  p = prop('Mueve Lengua al jueves');
  eq([p.pregunta && p.pregunta.campo, p.pregunta && p.pregunta.botones.length], ['bloqueId', 2], 'Lengua está dos veces: pregunta cuál (no elige)');
  p = proponerCambios({ ...io('Mueve Lengua al jueves'), bloqueId: B.estado.bloques.find((b) => b.columnaId === 'c2' && b.inicio === '10:00').id }, B, ctx);
  eq(p.cambios.map(textoDeCambio), ['~ Lengua · martes 10:00–11:00 → jueves 10:00–11:00'], 'con la elegida, la propuesta');
  eq(prop('Mueve Música al viernes').respuesta, 'Ya está ahí: no hay nada que mover.', 'mover a donde ya está');

  p = prop('Deja el lunes libre');
  eq(p.cambios.map(textoDeCambio).sort(), ['− Lengua · lunes 09:00–10:00', '− Matemáticas · lunes 08:00–09:00'], 'día libre = quitar lo de ese día (las líneas, a la vista)');
  eq(prop('Deja el domingo libre').respuesta, TEXTOS_ASISTENTE.diaYaLibre('domingo'), 'un día ya libre: lo dice');

  p = prop('Copia el lunes al sábado');
  eq(p.cambios.map(textoDeCambio), ['+ Matemáticas · sábado 08:00–09:00', '+ Lengua · sábado 09:00–10:00'], 'copiar a un día vacío: añadir las de origen');
  r = pasarPropuesta(E, B, p.cambios, { hoy: HOY });
  eq(r.aplicables, 2, 'las dos valen');
  p = prop('Copia el lunes al martes');
  eq(p.pregunta && p.pregunta.campo, 'sustituir', 'copiar a un día con cosas: pregunta antes de quitar nada');
  p = proponerCambios({ ...io('Copia el lunes al martes'), sustituir: true }, B, ctx);
  eq(p.cambios.map(textoDeCambio), ['− Lengua · martes 10:00–11:00', '− Inglés · martes 17:00–18:00', '+ Matemáticas · martes 08:00–09:00', '+ Lengua · martes 09:00–10:00'], 'sustituyendo: primero se quita, luego se copia (todo a la vista)');
  r = pasarPropuesta(E, B, p.cambios, { hoy: HOY });
  eq(r.aplicables, 4, 'las cuatro valen, en un paso');
  eq(prop('Copia el domingo al lunes').respuesta, TEXTOS_ASISTENTE.diaVacioParaCopiar('domingo'), 'copiar un día vacío: lo dice');
  eq(prop('Copia el lunes al lunes').respuesta, TEXTOS_ASISTENTE.mismoDia, 'copiar un día sobre sí mismo');

  eq(prop('Pon Inglés mañana de 5 a 6').respuesta, TEXTOS_ASISTENTE.fechaConcreta, 'una fecha concreta: no se cambia la semana tipo, se explica');

  /* Un cambio sobre una clase que ya no está (otro paso la quitó). */
  const quitarL = prop('Quita Lengua del martes').cambios;
  r = pasarPropuesta(E, B, [...quitarL, ...quitarL], { hoy: HOY });
  eq(r.lineas.map((l) => l.estado), ['ok', 'no_existe'], 'la segunda vez, «ya no está»');
  r = pasarPropuesta(null, B, quitarL, { hoy: HOY });
  eq([r.aplicables, r.lineas[0].estado, r.borrador], [0, 'no_vale', B], 'sin estado con el que comprobar: nada vale (nunca un sí sin comprobar)');
  {
    /* Lo guardado ya no tiene este horario (otro aparato lo quitó): no se puede comprobar N-1 → nunca es un sí. */
    const sinH = { ...E, horarios: E.horarios.filter((h) => h.id !== 'h'), bloques: E.bloques.filter((x) => x.horarioId !== 'h') };
    const mover = prop('Mueve Inglés del martes al miércoles').cambios;
    const r2 = pasarPropuesta(sinH, B, [...mover, ...prop('Pon Robótica el sábado de 10 a 11').cambios], { hoy: HOY });
    eq([r2.lineas.map((l) => l.estado), r2.aplicables], [['sin_comprobar', 'sin_comprobar'], 0], 'sin poder comprobar (mover y añadir): «sin comprobar», nunca un sí');
  }
}

seccion('5. Consultas (solo lo que hay)');
{
  const E = ESTADO(); const B = abrir(E); const ctx = { estadoAhora: E, borrador: B, hoy: HOY };
  eq(proponerCambios(io('¿Qué tengo el lunes?'), B, ctx).respuesta, 'El lunes: 08:00–09:00 Matemáticas; 09:00–10:00 Lengua.', 'qué hay el lunes');
  eq(proponerCambios(io('¿Qué tengo el domingo?'), B, ctx).respuesta, TEXTOS_ASISTENTE.sinNadaEseDia('domingo'), 'el domingo, nada');
  eq(proponerCambios(io('¿Cuándo tengo Lengua?'), B, ctx).respuesta, 'Lengua: lunes 09:00–10:00; martes 10:00–11:00.', 'cuándo tengo Lengua');
  eq(proponerCambios(io('qué huecos tengo el martes'), B, ctx).respuesta,
    'El martes: libre de 11:00–17:00; antes de las 10:00 y después de las 18:00 no hay nada en este horario.', 'huecos del martes');
  ok(/Lunes: 2 actividades/.test(proponerCambios(io('¿Qué tengo?'), B, ctx).respuesta), 'resumen de la semana');
  eq(huecosDelDia([]).vacio, true, 'un día sin nada: vacío');
}

seccion('6. Organización automática');
{
  const E = ESTADO(); const B = abrir(E);
  const T = VENTANAS_PARTE_DEL_DIA.tarde;
  eq(huecosLibres([[60, 120]], 0, 180), [[0, 60], [120, 180]], 'huecos alrededor de lo ocupado');
  eq(huecosLibres([[0, 200]], 0, 180), [], 'todo ocupado, sin huecos');
  {
    const r = organizarEnBorrador(E, B, { nombre: 'Estudio', sesiones: 1, duracion: 60, dias: [4], desde: '17:00', hasta: '19:00', hoy: HOY });
    eq(r.cambios.map((c) => `${c.dia} ${c.inicio}-${c.fin}`), ['4 18:00-19:00'], 'el jueves de 17 a 19: después de Piano (de OTRO horario activo), no encima');
  }
  let r = organizarEnBorrador(E, B, { nombre: 'Estudio', horasSemana: 3, duracion: 60, dias: [1, 2, 3, 4, 5], desde: T.desde, hasta: T.hasta, hoy: HOY });
  eq(r.error, null, 'sin error');
  eq(r.cambios.length, 3, '3 horas en sesiones de 1 h → 3 sesiones');
  eq(new Set(r.cambios.map((c) => c.dia)).size, 3, 'en tres días distintos (equilibrado)');
  ok(r.cambios.every((c) => c.inicio >= '16:00' && c.fin <= '20:00'), 'todas dentro de la tarde elegida');
  const pr = pasarPropuesta(E, B, r.cambios, { hoy: HOY });
  eq(pr.aplicables, 3, 'ninguna coincide con nada (ni con Inglés ni con Piano de otro horario): las 3 valen');
  const martes = r.cambios.find((c) => c.dia === 2);
  ok(!martes || martes.fin <= '17:00' || martes.inicio >= '18:00', 'el martes no pisa a Inglés', JSON.stringify(martes));
  const jueves = r.cambios.find((c) => c.dia === 4);
  ok(!jueves || jueves.fin <= '17:00' || jueves.inicio >= '18:00', 'el jueves no pisa a Piano (otro horario)', JSON.stringify(jueves));

  r = organizarEnBorrador(E, B, { nombre: 'Inglés extra', sesiones: 2, duracion: 60, dias: [], desde: T.desde, hasta: T.hasta, hoy: HOY });
  eq([r.cambios.length, r.aviso.includes(TEXTOS_ORGANIZAR.todosLosDias)], [2, true], 'sin días: entre todos, y se dice');
  ok(Math.abs(r.cambios[0].dia - r.cambios[1].dia) >= 3, 'dos sesiones, separadas en la semana', JSON.stringify(r.cambios));

  r = organizarEnBorrador(E, B, { nombre: 'Estudio', horasSemana: 3, sesiones: 2, dias: [1, 3], desde: T.desde, hasta: T.hasta, hoy: HOY });
  eq(r.cambios.map((c) => `${c.dia} ${c.inicio}-${c.fin}`), ['1 16:00-17:30', '3 16:00-17:30'], '3 h en 2 sesiones → 1 h 30 cada una');

  r = organizarEnBorrador(E, B, { nombre: 'Estudio', horasSemana: 3, duracion: 45, dias: [1], desde: '16:00', hasta: '18:00', hoy: HOY });
  eq(r.cambios.length, 2, '4 sesiones de 45 min en un solo día de 2 h: caben 2');
  ok(r.aviso.includes(TEXTOS_ORGANIZAR.parcial(2, 4)), 'y se dice que solo caben 2 de 4');

  r = organizarEnBorrador(E, B, { nombre: 'Estudio', horasSemana: 3, duracion: 40, dias: [1], desde: '16:00', hasta: '20:00', hoy: HOY });
  ok(/no se reparte/.test(r.error || ''), '3 h en sesiones de 40 min no es exacto: lo dice, no redondea');
  r = organizarEnBorrador(E, B, { nombre: 'Estudio', sesiones: 1, duracion: 60, dias: [2], desde: '17:00', hasta: '18:00', hoy: HOY });
  eq(r.error, TEXTOS_ORGANIZAR.sinHueco, 'sin hueco: error, ninguna línea');
  eq(organizarEnBorrador(E, B, { nombre: '', sesiones: 1, duracion: 60, desde: '16:00', hasta: '20:00', hoy: HOY }).error, TEXTOS_ORGANIZAR.sinNombre, 'sin nombre');
  eq(organizarEnBorrador(E, B, { nombre: 'X', sesiones: 1, duracion: 60, desde: '20:00', hasta: '16:00', hoy: HOY }).error, TEXTOS_ORGANIZAR.ventana, 'horas al revés');
  eq(organizarEnBorrador(E, B, { nombre: 'X', duracion: 60, desde: '16:00', hasta: '20:00', hoy: HOY }).error, TEXTOS_ORGANIZAR.sinCantidad, 'sin cantidad');
  eq(organizarEnBorrador(E, B, { nombre: 'X', sesiones: 30, duracion: 30, desde: '16:00', hasta: '20:00', hoy: HOY }).error, TEXTOS_ORGANIZAR.demasiadas, 'demasiadas sesiones');
}

seccion('7. La conversación (botones, preguntas, propuesta, añadir al borrador)');
{
  const E = ESTADO(); const B = abrir(E); const ctx = { estadoAhora: E, borrador: B, hoy: HOY };
  let t = dialogoAsistente(sesionVacia(), { texto: 'Pon Robótica' }, ctx);
  eq([t.sesion.pendiente, t.respuesta.texto], ['dias', TEXTOS_ASISTENTE.pregunta.dias], 'pregunta los días');
  eq(t.respuesta.botones.length, 8, 'siete días + «De lunes a viernes»');
  t = dialogoAsistente(t.sesion, { boton: t.respuesta.botones[0] }, ctx);
  eq(t.sesion.pendiente, 'inicio', 'con el lunes (botón), pregunta la hora');
  t = dialogoAsistente(t.sesion, { texto: 'a las 5 de la tarde' }, ctx);
  eq([t.sesion.pendiente, t.sesion.intencion.inicio], ['fin', '17:00'], 'escrita la hora, pregunta hasta cuándo');
  const b90 = t.respuesta.botones.find((x) => x.valor === 90);
  t = dialogoAsistente(t.sesion, { boton: b90 }, ctx);
  ok(t.respuesta.propuesta && t.respuesta.propuesta.lineas.length === 1, 'con la duración, la propuesta');
  eq(t.respuesta.propuesta.lineas[0].texto, '+ Robótica · lunes 17:00–18:30', 'la línea, a la vista');
  eq(clasesDe(ctx.borrador).length, 6, 'el chat no ha escrito nada');
  const a = anadirPropuestaAlBorrador(t.sesion, ctx);
  eq([a.aplicadas, a.texto], [1, TEXTOS_ASISTENTE.anadido(1)], '«Añadir al borrador»: una');
  ok(clasesDe(a.borrador).includes('Robótica@1@17:00-18:30'), 'ya en el borrador (sin guardar)');
  /* 🔄 E6 (docs/24 §4.5): antes la sesión volvía a ser exactamente `sesionVacia()`; ahora la conversación empieza de
     nuevo (sin pregunta ni propuesta) pero CONSERVA la memoria, para que «muévela» apunte a lo recién añadido. */
  eq({ ...a.sesion, memoria: null }, sesionVacia(), 'y la conversación empieza de nuevo (sin pregunta ni propuesta)');
  ok(a.sesion.memoria && a.sesion.memoria.recientes.some((r) => r.nombre === 'Robótica'), '… y recuerda lo recién añadido');

  t = dialogoAsistente(sesionVacia(), { texto: 'Pon Robótica el lunes a las 17' }, ctx);
  t = dialogoAsistente(t.sesion, { texto: 'hasta las 18' }, ctx);
  eq(t.respuesta.propuesta && t.respuesta.propuesta.lineas[0].texto, '+ Robótica · lunes 17:00–18:00', 'contestar «hasta las 18» escrito');
  t = dialogoAsistente(sesionVacia(), { texto: 'Pon Robótica el lunes a las 17' }, ctx);
  t = dialogoAsistente(t.sesion, { texto: 'Quita Música' }, ctx);
  eq(t.respuesta.propuesta && t.respuesta.propuesta.lineas[0].texto, '− Música · viernes 12:00–13:00', 'una orden nueva en medio de una pregunta empieza otra');
  t = dialogoAsistente(sesionVacia(), { texto: 'Pon Robótica el lunes a las 17' }, ctx);
  t = dialogoAsistente(t.sesion, { texto: 'patata' }, ctx);
  ok(t.sesion.pendiente === 'fin' && /No lo he entendido/.test(t.respuesta.texto), 'una respuesta que no se entiende: lo dice y vuelve a preguntar');

  t = dialogoAsistente(sesionVacia(), { texto: 'Pon Robótica los lunes y miércoles de 16 a 17' }, ctx);
  eq(t.respuesta.propuesta.aplicables, 2, 'dos líneas');
  t = dialogoAsistente(t.sesion, { quitarLinea: 0 }, ctx);
  eq([t.respuesta.propuesta.lineas.map((l) => l.estado), t.respuesta.propuesta.aplicables], [['quitada', 'ok'], 1], '«Quitar» una línea');
  t = dialogoAsistente(t.sesion, { devolverLinea: 0 }, ctx);
  eq(t.respuesta.propuesta.aplicables, 2, 'y devolverla');
  t = dialogoAsistente(t.sesion, { quitarLinea: 1 }, ctx);
  const a2 = anadirPropuestaAlBorrador(t.sesion, ctx);
  ok(a2.aplicadas === 1 && clasesDe(a2.borrador).includes('Robótica@1@16:00-17:00') && !clasesDe(a2.borrador).includes('Robótica@3@16:00-17:00'), 'se añade solo lo que queda');

  t = dialogoAsistente(sesionVacia(), { texto: 'Pon Ajedrez el jueves de 17 a 18' }, ctx);
  ok(t.respuesta.texto.includes(TEXTOS_ASISTENTE.propuestaConChoques) && t.respuesta.propuesta.aplicables === 0, 'una coincidencia se enseña y no se puede añadir');
  eq(anadirPropuestaAlBorrador(t.sesion, ctx).borrador, B, 'añadir sin nada que valga no cambia el borrador');

  t = dialogoAsistente(sesionVacia(), { texto: 'Mueve Lengua al jueves' }, ctx);
  eq(t.sesion.pendiente, 'bloqueId', 'varias: pregunta cuál con botones');
  t = dialogoAsistente(t.sesion, { boton: t.respuesta.botones.find((x) => /martes/.test(x.etiqueta)) }, ctx);
  eq(t.respuesta.propuesta && t.respuesta.propuesta.lineas[0].texto, '~ Lengua · martes 10:00–11:00 → jueves 10:00–11:00', 'con el botón, la propuesta');

  t = dialogoAsistente(sesionVacia(), { texto: 'Copia el lunes al martes' }, ctx);
  eq(t.sesion.pendiente, 'sustituir', 'copiar sobre un día con cosas: pregunta');
  const no = dialogoAsistente(t.sesion, { boton: t.respuesta.botones.find((x) => x.campo === 'cancelar') }, ctx);
  /* 🔄 E6: «No copiar» deja la sesión sin pregunta ni propuesta; solo se conserva la memoria de la conversación. */
  eq([no.respuesta.texto, { ...no.sesion, memoria: null }], [TEXTOS_ASISTENTE.cancelado, sesionVacia()], '«No copiar»: no se cambia nada');

  t = dialogoAsistente(sesionVacia(), { texto: 'Organiza 2 horas de estudio por las tardes' }, ctx);
  eq(t.sesion.pendiente, 'duracion', 'organizar: pregunta cuánto dura cada vez');
  t = dialogoAsistente(t.sesion, { boton: t.respuesta.botones.find((x) => x.valor === 60) }, ctx);
  eq([t.sesion.pendiente, t.respuesta.botones.length, t.respuesta.botones[0].etiqueta], ['ventana', 1, 'Tarde: de 16:00 a 20:00'], 'pregunta las horas, ofreciendo la tarde CON sus horas escritas');
  t = dialogoAsistente(t.sesion, { boton: t.respuesta.botones[0] }, ctx);
  eq(t.respuesta.propuesta && t.respuesta.propuesta.aplicables, 2, 'dos sesiones propuestas, que valen');
  ok(t.respuesta.texto.includes(TEXTOS_ORGANIZAR.todosLosDias), 'y avisa de que ha usado todos los días');
  t = dialogoAsistente(sesionVacia(), { texto: 'Organiza 2 horas de estudio en sesiones de una hora' }, ctx);
  t = dialogoAsistente(t.sesion, { texto: 'de 18 a 20' }, ctx);
  ok(t.respuesta.propuesta && t.respuesta.propuesta.lineas.every((l) => l.inicio >= '18:00'), 'unas horas escritas también valen');

  t = dialogoAsistente(sesionVacia(), { texto: '¿Qué tengo el lunes?' }, ctx);
  eq([t.respuesta.texto, t.respuesta.propuesta], ['El lunes: 08:00–09:00 Matemáticas; 09:00–10:00 Lengua.', null], 'una consulta: respuesta y ninguna propuesta');
  t = dialogoAsistente(sesionVacia(), { texto: 'hola' }, ctx);
  eq([t.sesion.pendiente, t.respuesta.botones.length], ['tipo', 6], 'sin orden: «¿Qué quieres hacer?» con botones');
  t = dialogoAsistente(t.sesion, { boton: t.respuesta.botones[3] }, ctx);
  eq(t.sesion.pendiente, 'dias', '«Dejar un día libre» → qué días');
  t = dialogoAsistente(sesionVacia(), { cancelar: true }, ctx);
  eq(t.respuesta.texto, TEXTOS_ASISTENTE.cancelado, 'cancelar');
  t = dialogoAsistente(sesionVacia(), { texto: 'Pon Inglés' }, { ...ctx, borrador: null });
  eq(t.respuesta.propuesta, null, 'sin borrador, nada');
}

seccion('8. Lo añadido se guarda por el camino de siempre (confirmar el borrador)');
{
  const E = ESTADO(); const B = abrir(E); const ctx = { estadoAhora: E, borrador: B, hoy: HOY };
  let t = dialogoAsistente(sesionVacia(), { texto: 'Pon Robótica el sábado de 10 a 11' }, ctx);
  const a = anadirPropuestaAlBorrador(t.sesion, ctx);
  const c = confirmarBorradorEnEstado(E, a.borrador, { hoy: HOY });
  ok(c && c.aplicado, 'el borrador con lo del Asistente se confirma', JSON.stringify(c && (c.motivo || c.texto)));
  ok(c && c.estado && c.estado.bloques.some((b) => b.horarioId === 'h' && b.inicio === '10:00' && b.columnaId === 'c6'), 'y en lo confirmado está la clase del sábado');
}

seccion('9. Ni IA generativa ni red ni escrituras (DA-09, C-103)');
{
  for (const f of ['src/lib/asistenteHorario.js', 'src/lib/organizarHorario.js']) {
    const src = readFileSync(f, 'utf8');
    ok(!/from ['"][^'"]*(ai|supabase|ui|storage|api)['"]/.test(src), `${f}: no importa IA, Supabase, interfaz ni almacenamiento`);
    ok(!/\bfetch\(|anthropic|openai|saveData|localStorage|guardarOperacionProtegida/i.test(src), `${f}: ni red, ni modelos, ni guardado`);
  }
  const asis = readFileSync('src/lib/asistentesModulos.js', 'utf8');
  ok(!/asistenteHorario|organizarHorario/.test(asis), 'no está registrado como asistente de módulo (horarioTop sigue fuera de su lectura)');
}

console.log(`\n${fallos ? '✗' : '✓'} test-asistente-horario: ${n - fallos}/${n}`);
process.exit(fallos ? 1 : 0);
