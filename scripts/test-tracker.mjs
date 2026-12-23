// ══════════════════════════════════════════════════════════════════════════
// TRACKER — el plan del día por actividades (Gestión → Organización → Tareas)
// ══════════════════════════════════════════════════════════════════════════
// Las reglas: horas (inicio < fin, sin solapes, huecos libres), estados (tres,
// reversibles, nunca por la hora), la barra (un segmento por actividad, por
// estado), el día (cambia a las 00:00 con la fecha local, solo hoy y mañana,
// sin historial) y la independencia de Hoy, la Agenda y el Calendario.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import {
  DEFAULT_TRACKER, minutosDe, normalizarActividad, normalizarTracker, separarTrackerDe, migrarTracker, CLAVE_TRACKER,
  mananaDe, actividadesDe, podar, erroresDeActividad, erroresDelDia, inicioPropuesto,
  crearActividad, conActividades, marcar, siguienteEstado, progreso, ordenar,
} from '../src/lib/tracker.js';
import { DEFAULT_PRODUCTIVIDAD } from '../src/tokens.js';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const leer = (r) => readFileSync(join(RAIZ, r), 'utf8');
let fallos = 0; let total = 0;
const ok = (c, m) => { total += 1; if (c) console.log(`  ✓ ${m}`); else { fallos += 1; console.log(`  ✗ ${m}`); } };

const HOY = '2026-12-23';
const MANANA = '2026-12-24';
const act = (id, inicio, fin, extra = {}) => ({ id, nombre: `A-${id}`, inicio, fin, prioridad: 'media', notas: '', estado: null, ...extra });

console.log('\n1 · Datos y normalizador');
ok(!('tracker' in DEFAULT_PRODUCTIVIDAD) && CLAVE_TRACKER === 'tracker', '🔒 el Tracker NO está en DEFAULT_PRODUCTIVIDAD: tiene su clave propia, `tracker`');
ok(minutosDe('09:30') === 570 && minutosDe('24:00') === null && minutosDe('') === null, 'minutosDe acepta HH:MM válidas y nada más');
ok(normalizarActividad({ id: 'x', nombre: 'n', inicio: '25:00', fin: '10:00' }) === null, 'una actividad con hora imposible se descarta');
ok(normalizarActividad({ id: 'x', nombre: 'n', inicio: '09:00', fin: '10:00', estado: 'raro', prioridad: 'urgente' }).estado === null
  && normalizarActividad({ id: 'x', nombre: 'n', inicio: '09:00', fin: '10:00', prioridad: 'urgente' }).prioridad === 'media',
  'un estado o una prioridad desconocidos vuelven a sin evaluar y a la prioridad por defecto');
const sucio = normalizarTracker({ dias: { [HOY]: [act('b', '11:00', '12:00'), act('a', '09:00', '10:00'), null, act('a', '13:00', '14:00')], 'no-fecha': [act('z', '09:00', '10:00')] } });
ok(sucio.dias[HOY].map((a) => a.id).join() === 'a,b' && !sucio.dias['no-fecha'], 'datos corruptos: fuera nulos, ids repetidos y claves que no son fecha; orden por hora');
ok(JSON.stringify(normalizarTracker(undefined)) === JSON.stringify(DEFAULT_TRACKER) && JSON.stringify(normalizarTracker({ dias: [] })) === JSON.stringify(DEFAULT_TRACKER), 'sin tracker guardado (usuario antiguo) sale el vacío');
const sep = separarTrackerDe({ tareas: [1], tracker: { dias: { [HOY]: [act('a', '09:00', '10:00')] } } });
ok(!('tracker' in sep.productividad) && sep.productividad.tareas.length === 1 && sep.trackerViejo.dias[HOY].length === 1,
  '🔒 separarTrackerDe saca el campo viejo de Productividad y conserva el resto');
ok(separarTrackerDe({ tareas: [] }).trackerViejo === null && separarTrackerDe(null).productividad === null, 'sin campo viejo no cambia nada');
const mig = migrarTracker(null, sep.trackerViejo);
ok(mig.migrar === true && actividadesDe(mig.tracker, HOY).length === 1, 'MIGRACIÓN: sin clave propia, lo de Productividad pasa a la clave propia (sin perder nada)');
const propio = { dias: { [HOY]: [act('p', '07:00', '08:00')] } };
ok(migrarTracker(propio, sep.trackerViejo).migrar === false && actividadesDe(migrarTracker(propio, sep.trackerViejo).tracker, HOY)[0].id === 'p',
  'con clave propia, manda la clave propia y no se vuelve a migrar');
ok(migrarTracker(undefined, undefined).migrar === false, 'usuario nuevo: nada que migrar');

console.log('\n2 · Horas');
ok(Object.keys(erroresDeActividad(act('n', '10:00', '11:00'), [])).length === 0, 'una actividad válida no da errores');
ok(!!erroresDeActividad(act('n', '10:00', '10:00'), []).fin, 'inicio igual al fin: rechazado');
ok(!!erroresDeActividad(act('n', '11:00', '10:00'), []).fin, 'inicio después del fin: rechazado (ni cruzar medianoche)');
ok(!!erroresDeActividad({ ...act('n', '10:00', '11:00'), nombre: '   ' }, []).nombre, 'sin nombre: rechazado');
const dia = [act('a', '09:00', '10:00'), act('b', '12:00', '13:00')];
ok(!!erroresDeActividad(act('n', '09:30', '10:30'), dia).solape, 'solape parcial: rechazado');
ok(!!erroresDeActividad(act('n', '08:00', '14:00'), dia).solape, 'una que envuelve a otra: rechazada');
ok(!!erroresDeActividad(act('n', '12:15', '12:45'), dia).solape, 'una dentro de otra: rechazada');
ok(Object.keys(erroresDeActividad(act('n', '10:00', '12:00'), dia)).length === 0, 'extremos que se tocan (10:00 y 12:00) no se solapan');
ok(Object.keys(erroresDeActividad(act('n', '15:00', '18:00'), dia)).length === 0, 'los huecos son libres');
ok(Object.keys(erroresDeActividad(act('a', '09:00', '11:30'), dia)).length === 0, 'al editar, no choca consigo misma');
ok(erroresDelDia([act('a', '09:00', '10:00'), act('b', '09:30', '11:00')]).length === 1, 'la lista entera detecta el solape');
ok(inicioPropuesto([]) === '', 'la primera actividad: hora manual');
ok(inicioPropuesto(dia) === '13:00', 'la siguiente se propone donde acaba la última');
ok(crearActividad({ nombre: 'x', inicio: '09:00', fin: '10:00' }).estado === null, 'una actividad nueva nace sin evaluar');

console.log('\n3 · Guardar (validación real, no solo visual)');
const t1 = conActividades(DEFAULT_TRACKER, HOY, [act('b', '11:00', '12:00'), act('a', '09:00', '10:00')], HOY);
ok(t1 && actividadesDe(t1, HOY).map((a) => a.id).join() === 'a,b', 'guarda y ordena por hora');
ok(conActividades(DEFAULT_TRACKER, HOY, [act('a', '09:00', '10:00'), act('b', '09:30', '11:00')], HOY) === null, 'con un solape no se guarda nada');
ok(conActividades(DEFAULT_TRACKER, HOY, [act('a', '10:00', '09:00')], HOY) === null, 'con inicio ≥ fin no se guarda nada');
ok(conActividades(DEFAULT_TRACKER, '2026-12-25', [act('a', '09:00', '10:00')], HOY) === null, 'pasado mañana: no (solo el día siguiente)');
ok(conActividades(DEFAULT_TRACKER, '2026-12-22', [act('a', '09:00', '10:00')], HOY) === null, 'ayer: no (sin días anteriores)');
const t2 = conActividades(t1, MANANA, [act('m', '08:00', '09:00')], HOY);
ok(t2 && actividadesDe(t2, MANANA).length === 1 && actividadesDe(t2, HOY).length === 2, '«Preparar mañana» guarda el día siguiente sin tocar hoy');
const conEstado = marcar(t1, HOY, 'a', 'hecha', HOY);
const editado = conActividades(conEstado, HOY, actividadesDe(conEstado, HOY).map((a) => (a.id === 'a' ? { ...a, nombre: 'Otro', inicio: '08:30' } : a)), HOY);
ok(actividadesDe(editado, HOY).find((a) => a.id === 'a').estado === 'hecha', 'editar nombre u horas conserva el estado');
const borrado = conActividades(editado, HOY, actividadesDe(editado, HOY).filter((a) => a.id !== 'b'), HOY);
ok(progreso(actividadesDe(borrado, HOY)).total === 1, 'eliminar una actividad quita su segmento');
ok(!JSON.stringify(borrado).includes('Preparar mañana'), '«Preparar mañana» no se guarda: no se puede borrar, sustituir ni contar');

console.log('\n4 · Estados');
ok(siguienteEstado(null, 'hecha') === 'hecha' && siguienteEstado('hecha', 'hecha') === null, '✓ marca y, pulsado otra vez, desmarca');
ok(siguienteEstado('hecha', 'no_hecha') === 'no_hecha' && siguienteEstado('no_hecha', 'hecha') === 'hecha', 'de realizada a no realizada y al revés, directo');
let t = t1;
for (const e of ['hecha', 'no_hecha', null, 'no_hecha', 'hecha', null]) t = marcar(t, HOY, 'a', e, HOY);
ok(actividadesDe(t, HOY).find((a) => a.id === 'a').estado === null, 'cualquier cambio, cuantas veces haga falta: sin bloqueos');
ok(marcar(t1, HOY, 'no-existe', 'hecha', HOY) === null, 'marcar una que no existe no inventa nada');
const src = leer('src/lib/tracker.js');
ok(!/Date\.now|new Date\(/.test(src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')), 'ni un estado sale de la hora: la lógica no mira el reloj');

console.log('\n5 · Barra');
const p = progreso([act('a', '09:00', '10:00', { estado: 'hecha' }), act('b', '10:00', '11:00', { estado: 'no_hecha' }), act('c', '11:00', '12:00')]);
ok(p.total === 3 && p.segmentos.map((s) => s.estado).join() === 'hecha,no_hecha,', 'un segmento por actividad, en orden, con su estado');
ok(p.hechas === 1 && p.noHechas === 1 && p.pendientes === 1, 'el recuento es por estado, no por la hora');
ok(progreso([]).total === 0, 'sin actividades no hay barra (null no es 0)');

console.log('\n6 · Cambio de día a las 00:00');
const preparado = conActividades(t1, MANANA, [act('m', '08:00', '09:00')], HOY);
ok(actividadesDe(preparado, MANANA).length === 1 && actividadesDe(preparado, HOY).length === 2, 'el 23: hoy tiene lo suyo y mañana lo preparado');
ok(actividadesDe(preparado, '2026-12-24').map((a) => a.id).join() === 'm', 'el 24 (al abrir, aunque estuviera cerrada a las 00:00): el preparado es el de hoy');
const podado = podar(preparado, '2026-12-24');
ok(!podado.dias[HOY] && podado.dias['2026-12-24'], 'lo de ayer se descarta: sin historial');
ok(Object.keys(podar(preparado, '2026-12-30').dias).length === 0, 'abrir días después: Tracker vacío, sin restos');
ok(mananaDe('2026-12-31') === '2027-01-01' && mananaDe('2027-02-28') === '2027-03-01' && mananaDe('2026-03-28') === '2026-03-29', 'fin de año, de febrero y cambio de hora de verano en fecha local');
const mezcla = conActividades({ dias: { '2026-12-01': [act('v', '09:00', '10:00')] } }, HOY, [act('a', '09:00', '10:00')], HOY);
ok(!mezcla.dias['2026-12-01'], 'guardar limpia los días viejos');

console.log('\n7 · Integración e independencia');
const app = leer('src/App.jsx');
ok(/loadData\(uidUser, CLAVE_TRACKER, DEFAULT_TRACKER\)/.test(app) && /separarTrackerDe\(normalizarRutinasDe\(normalizarMetasDe\(normalizarTareasDe\(prod\)\)\)\)/.test(app), '🔒 se carga de su clave y se separa de Productividad al cargar');
const estado = app.match(/const currentState = \{([^}]*)\}/);
ok(estado && !/tracker/i.test(estado[1]), '🔒 currentState (el contexto de la IA) no lleva el Tracker');
const cableado = app.slice(app.indexOf('onGuardarTracker='), app.indexOf('onGuardarTracker=') + 500);
ok(!/productividad/.test(cableado) && /CLAVE_TRACKER/.test(cableado), '🔒 guardar el Tracker no toca Productividad');
ok(/patch\.tracker/.test(app) && /last\.tracker/.test(app), 'Deshacer conoce la clave propia (guardar y restaurar)');
for (const f of ['src/lib/asistenteProductividad.js', 'src/lib/integracionPR.js', 'src/lib/indiceBusqueda.js']) {
  ok(!/tracker/i.test(leer(f)), `🔒 ${f} no lee el Tracker`);
}
ok(/hoyTracker=\{diaDeHoy\}/.test(app), 'el día lo da useHoyISO (00:00 y al volver a la app)');
const vista = leer('src/views/ProductivityView.jsx');
ok(/<TarjetaTracker /.test(vista) && vista.indexOf('<TarjetaTracker ') < vista.indexOf('{/* CABECERA — "Hoy · 4 pendientes"'), 'la tarjeta va encima de las tareas');
for (const f of ['src/lib/hoy.js', 'src/lib/agendaDia.js', 'src/lib/calendarioMes.js', 'src/lib/centroDelDia.js', 'src/lib/avisosHorario.js']) {
  ok(!/tracker/i.test(leer(f)), `${f} no lee el Tracker`);
}
const comp = leer('src/components/tracker.jsx');
ok(/from '\.\/layoutMotion'/.test(comp) && /ChevronDespliegue/.test(comp) && /barra-progreso/.test(comp), 'se expande con Plegable y la barra usa .barra-progreso (Motion sellado)');
ok(!/#[0-9a-f]{3,6}\b/i.test(comp), 'ni un color suelto: todo sale de COLORS');
ok(!/COLORS\.danger|COLORS\.card\b/.test(comp), 'solo tokens que existen');
ok(!/fixed inset-0/.test(comp), 'la edición es una pantalla, no un desplegable ni un modal');
ok(ordenar([act('b', '10:00', '11:00'), act('a', '09:00', '10:00')])[0].id === 'a', 'ordenar por hora de inicio');

console.log(`\n${fallos ? '✗' : '✓'} ${total - fallos}/${total} comprobaciones — Tracker`);
process.exit(fallos ? 1 : 0);
