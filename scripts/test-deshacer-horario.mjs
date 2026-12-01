// ---------------------------------------------------------------------------
// HORARIOS · FASE 3 — DESHACER TAMBIÉN PASA N-1, Y PUEDE SER PARCIAL (encargo de Josué del 2026-11-30).
//
// Deshacer vuelve a la foto del horario guardada en el paso. Que esa foto existiera antes NO es una excepción a N-1:
// lo de ahora ha podido cambiar. Esta suite demuestra, sobre `planDeshacerHorario` (`src/lib/deshacerHorario.js`) y su
// uso en `App.jsx`:
//   1 completo · 2 parcial · 3 nada · 4 lo rechazado se queda intacto · 5 el paso sigue en Deshacer · 6 reintento cuando
//   la coincidencia desaparece · 7 internas · 8 externas · 9 existentes que no empeoran · 10 agravadas · 11 otro horario
//   cambiado después · 12 sin escrituras a medias incoherentes · 13 repetir Deshacer no pierde nada · 14 compatibilidad
//   con el historial y el Deshacer de siempre (y las operaciones protegidas).
// Todos los datos son DE PRUEBA, construidos aquí.
// ---------------------------------------------------------------------------
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  planDeshacerHorario, unidadesDeDeshacer, componerDeshacer, avisoDeDeshacer, avisoDeOperacionNoDeshecha,
} from '../src/lib/deshacerHorario.js';
import { comprobarCambio } from '../src/lib/activarHorario.js';
import { resolverDia, normalizarHorarioTop } from '../src/lib/horario.js';
import { avisoDe } from '../src/lib/accionesHoyAgenda.js';

let n = 0; let fallos = 0;
const ok = (c, m, detalle = '') => { n += 1; if (c) console.log(`  ✓ ${m}`); else { fallos += 1; console.log(`  ✗ ${m}${detalle ? ` — ${detalle}` : ''}`); } };
const seccion = (t) => console.log(`\n── ${t} ──`);
const clon = (x) => JSON.parse(JSON.stringify(x));
const HOY = '2026-11-30'; // lunes
const col = (p) => [1, 2, 3, 4, 5, 6, 7].map((dia) => ({ id: `${p}${dia}`, dia, posicion: dia - 1 }));
const H = (id, nombre, extra = {}) => ({ id, nombre, activo: true, archivado: false, columnas: col(id[0]), filas: [], ...extra });
const B = (id, horarioId, dia, inicio, fin, titulo, extra = {}) => ({ id, horarioId, columnaId: `${horarioId[0]}${dia}`, inicio, fin, titulo, ...extra });
const E = (horarios, bloques, extra = {}) => ({ horarios, bloques, actividades: [], excepciones: [], completadas: [], ...extra });
const opc = { hoy: HOY };
const mismo = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const bloquesDe = (e, hid) => (e.bloques || []).filter((b) => b.horarioId === hid);

seccion('1. Completo: si nada coincide, se deshace entero (la foto, tal cual)');
{
  const foto = E([H('ins', 'Instituto'), H('con', 'Conservatorio')], [B('m', 'ins', 1, '10:00', '11:00', 'Mates'), B('p', 'con', 1, '17:00', '18:00', 'Piano')]);
  const ahora = clon(foto); ahora.bloques[0].inicio = '12:00'; ahora.bloques[0].fin = '13:00';
  const p = planDeshacerHorario(ahora, foto, opc);
  ok(p.tipo === 'completo' && p.estado === foto && p.rechazadas.length === 0, 'tipo «completo» y el estado ES la foto del paso (lo de siempre)');
  ok(p.aplicadas.length === 1 && p.aplicadas[0].nombre === 'Instituto', '…con la parte que cambió');
  ok(avisoDeDeshacer(p) === null, '…y sin aviso de nada a medias');
  const igual = planDeshacerHorario(foto, clon(foto), opc);
  ok(igual.tipo === 'sin_cambios', 'si el horario ya es como la foto, no hay nada que deshacer en él');
}

/* El escenario de varias partes: la operación movió Mates (Instituto) de 09:00 a 12:00; DESPUÉS, Piano (Conservatorio)
   pasó de las 17:00 a las 10:00. En la foto, Piano a las 17:00 coincidía con Inglés (Academia), que no ha cambiado. */
const FOTO2 = () => E([H('ins', 'Instituto'), H('con', 'Conservatorio'), H('aca', 'Academia')], [
  B('m', 'ins', 1, '09:00', '10:00', 'Mates'), B('p', 'con', 1, '17:00', '18:00', 'Piano'), B('i', 'aca', 1, '17:00', '18:00', 'Inglés'),
]);
const AHORA2 = () => { const e = FOTO2(); e.bloques[0].inicio = '12:00'; e.bloques[0].fin = '13:00'; e.bloques[1].inicio = '10:00'; e.bloques[1].fin = '11:00'; return e; };

seccion('2, 4, 8 y 11. Parcial: lo que pasa N-1 se deshace; lo que no, se queda tal cual');
{
  const foto = FOTO2(); const ahora = AHORA2();
  const fotoAntes = JSON.stringify(foto); const ahoraAntes = JSON.stringify(ahora);
  const p = planDeshacerHorario(ahora, foto, opc);
  ok(comprobarCambio(ahora, foto, opc).puedeGuardar === false, '(entero no se puede: volvería Piano a las 17:00, encima de Inglés)');
  ok(p.tipo === 'parcial', '2 · tipo «parcial»');
  ok(p.aplicadas.map((u) => u.nombre).join() === 'Instituto' && p.rechazadas.map((u) => u.nombre).join() === 'Conservatorio', '2 · se deshace Instituto; Conservatorio no');
  ok(bloquesDe(p.estado, 'ins')[0].inicio === '09:00', '2 · Mates vuelve a las 09:00');
  ok(mismo(bloquesDe(p.estado, 'con'), bloquesDe(ahora, 'con')) && bloquesDe(p.estado, 'con')[0].inicio === '10:00', '🚨 4 · Conservatorio se queda EXACTAMENTE como está ahora (Piano a las 10:00)');
  ok(mismo(bloquesDe(p.estado, 'aca'), bloquesDe(ahora, 'aca')), '4 · …y lo que no era del paso, igual');
  ok(p.rechazadas[0].comprobacion && p.rechazadas[0].comprobacion.nuevas[0].con === 'otro_horario' && /Inglés · Academia/.test(p.rechazadas[0].comprobacion.lineas[0]),
    '8 · la parte rechazada lo es por una coincidencia EXTERNA nueva (con Inglés, de Academia)');
  ok(comprobarCambio(ahora, p.estado, opc).puedeGuardar, '🛡 lo que se escribiría pasa N-1 entero (no solo a trozos)');
  ok(JSON.stringify(foto) === fotoAntes && JSON.stringify(ahora) === ahoraAntes, 'el plan no cambia lo que recibe');
  ok(p.estado.horarios.length === 3, '11 · el otro horario que cambió DESPUÉS de la operación (Conservatorio) no se pisa: su cambio se conserva');
  const aviso = avisoDeDeshacer(p);
  ok(aviso && /Deshecho a medias/.test(aviso.texto) && /«Instituto», sí/.test(aviso.texto) && /No se ha deshecho «Conservatorio»: coincidiría con Inglés · Academia · lunes de 17:00 a 18:00/.test(aviso.texto) && /sigue en Deshacer/.test(aviso.texto),
    `2 · el aviso dice qué se ha deshecho, qué no, por qué y que sigue en Deshacer («${aviso && aviso.texto}»)`);
  ok(aviso.error === true && aviso.deshacer === false && aviso.segundos >= 8, '…como aviso de error, sin «Deshacer» dentro, y con tiempo para leerlo');
}

seccion('3 y 7. Nada: si ninguna parte pasa, no se toca nada');
{
  /* Externa: en la foto Mates coincidía con Piano; la operación la movió (la arregló). Deshacer la volvería a crear. */
  const foto = E([H('ins', 'Instituto'), H('con', 'Conservatorio')], [B('m', 'ins', 1, '17:00', '18:00', 'Mates'), B('p', 'con', 1, '17:00', '18:00', 'Piano')]);
  const ahora = clon(foto); ahora.bloques[0].inicio = '12:00'; ahora.bloques[0].fin = '13:00';
  const p = planDeshacerHorario(ahora, foto, opc);
  ok(p.tipo === 'nada' && p.estado === ahora && p.aplicadas.length === 0, '🚨 3 · «que existiera antes» no vale: volver a poner Mates encima de Piano se rechaza y el estado es el de AHORA');
  const a = avisoDeDeshacer(p);
  ok(/No se ha deshecho «Instituto»: coincidiría con Piano · Conservatorio/.test(a.texto) && /No se ha tocado nada; sigue en Deshacer/.test(a.texto), `3 · …y lo dice («${a.texto}»)`);
  /* Interna: dos clases del MISMO horario. */
  const fotoI = E([H('ins', 'Instituto')], [B('m', 'ins', 1, '10:00', '11:00', 'Mates'), B('f', 'ins', 1, '10:30', '11:30', 'Física')]);
  const ahoraI = clon(fotoI); ahoraI.bloques[1].inicio = '12:00'; ahoraI.bloques[1].fin = '13:00';
  const pi = planDeshacerHorario(ahoraI, fotoI, opc);
  ok(pi.tipo === 'nada' && pi.rechazadas[0].comprobacion.internas.length === 1 && pi.rechazadas[0].comprobacion.internas[0].con === 'mismo_horario',
    '🚨 7 · una coincidencia INTERNA (Física encima de Mates, del mismo horario) también se rechaza');
  ok(planDeshacerHorario(ahora, foto, { hoy: 'mal' }).tipo === 'sin_comprobar' && planDeshacerHorario(null, foto, opc).tipo === 'sin_comprobar', 'sin poder comprobar (un hoy que no existe, datos que no son objetos): como «nada»');
  ok(/no se ha podido comprobar/.test(avisoDeDeshacer({ tipo: 'sin_comprobar', aplicadas: [], rechazadas: [] }).texto), '…y lo dice');
}

seccion('9 y 10. Lo que ya existía: igual o menos, pasa; si se agrava, no');
{
  /* 9 · La coincidencia está en la foto Y ahora; el paso cambió otra cosa (Lengua). */
  const foto = E([H('ins', 'Instituto'), H('con', 'Conservatorio')], [B('m', 'ins', 1, '17:00', '17:30', 'Mates'), B('p', 'con', 1, '17:00', '18:00', 'Piano'), B('l', 'ins', 2, '09:00', '10:00', 'Lengua')]);
  const ahora = clon(foto); ahora.bloques[2].inicio = '11:00'; ahora.bloques[2].fin = '12:00';
  ok(planDeshacerHorario(ahora, foto, opc).tipo === 'completo', '9 · con una coincidencia que ya estaba y no empeora (Mates/Piano, 30 min), se deshace entero');
  /* 10 · El paso la ACORTÓ (17:00–18:00 → 17:00–17:15); deshacerlo la alarga otra vez. */
  const fotoL = E([H('ins', 'Instituto'), H('con', 'Conservatorio')], [B('m', 'ins', 1, '17:00', '18:00', 'Mates'), B('p', 'con', 1, '17:00', '18:00', 'Piano')]);
  const ahoraL = clon(fotoL); ahoraL.bloques[0].fin = '17:15';
  const pl = planDeshacerHorario(ahoraL, fotoL, opc);
  ok(pl.tipo === 'nada' && pl.rechazadas[0].comprobacion.agravadas.length === 1, '🚨 10 · deshacer el arreglo AGRAVARÍA la coincidencia (15 → 60 minutos): se rechaza');
  const fotoM = clon(fotoL); fotoM.bloques[0].fin = '17:10';
  ok(planDeshacerHorario(ahoraL, fotoM, opc).tipo === 'completo', '10 · …y si deshacer la deja MÁS corta (15 → 10 min), sí');
}

seccion('5, 6 y 13. El paso sigue; se puede reintentar; repetir no pierde nada');
{
  const foto = FOTO2(); const p1 = planDeshacerHorario(AHORA2(), foto, opc);
  /* Tras el parcial, lo que queda pendiente es SOLO lo rechazado: la misma foto contra lo de ahora. */
  const quedan = unidadesDeDeshacer(p1.estado, foto);
  ok(quedan.length === 1 && quedan[0].nombre === 'Conservatorio', '5 · tras deshacer a medias, con la MISMA foto del paso solo queda pendiente lo rechazado (Conservatorio)');
  /* 13 · Repetir mientras sigue la coincidencia: no cambia nada y lo pendiente sigue ahí. */
  const p2 = planDeshacerHorario(p1.estado, foto, opc);
  ok(p2.tipo === 'nada' && p2.estado === p1.estado && p2.rechazadas.map((u) => u.nombre).join() === 'Conservatorio', '🚨 13 · repetir Deshacer con la coincidencia: no cambia nada y no se pierde lo pendiente');
  const p3 = planDeshacerHorario(p2.estado, foto, opc);
  ok(p3.tipo === 'nada' && mismo(p3.estado, p1.estado), '13 · …ni a la tercera');
  /* 6 · La coincidencia desaparece (Academia termina: `hasta` ayer) → el reintento se hace entero. */
  const sinChoque = clon(p1.estado); sinChoque.horarios.find((h) => h.id === 'aca').hasta = '2026-11-29';
  const fotoSin = clon(foto); fotoSin.horarios.find((h) => h.id === 'aca').hasta = '2026-11-29';
  const p4 = planDeshacerHorario(sinChoque, fotoSin, opc);
  ok(p4.tipo === 'completo' && bloquesDe(p4.estado, 'con')[0].inicio === '17:00', '🚨 6 · cuando la coincidencia desaparece, el reintento deshace lo que faltaba (Piano vuelve a las 17:00)');
  /* 6 · Si la quita OTRO cambio (Inglés se mueve a las 19:00): Deshacer vuelve a la FOTO del paso, y en la foto Inglés
     estaba a las 17:00, así que ese cambio también es una parte que deshacer. Las dos juntas volverían a coincidir: se
     deshace UNA (la primera en el orden fijo, Academia) y la otra sigue pendiente. Nunca las dos a la vez. */
  const movida = clon(p1.estado); movida.bloques.find((b) => b.id === 'i').inicio = '19:00'; movida.bloques.find((b) => b.id === 'i').fin = '20:00';
  const p5 = planDeshacerHorario(movida, foto, opc);
  ok(p5.tipo === 'parcial' && p5.aplicadas.length === 1 && p5.rechazadas.length === 1 && comprobarCambio(movida, p5.estado, opc).puedeGuardar,
    '6 · si la quita otro cambio que la foto no tiene, se deshace una parte y la otra sigue pendiente: nunca vuelve la coincidencia');
}

seccion('12. Sin escrituras a medias incoherentes');
{
  /* La operación cambió Piano por Química (una actividad NUEVA) a las 17:00 y movió Mates. En la foto Piano (10:00)
     coincidía con Inglés (Academia, sin cambios): Conservatorio no se puede deshacer, Instituto sí. */
  const foto = E([H('ins', 'Instituto'), H('con', 'Conservatorio'), H('aca', 'Academia')], [
    B('m', 'ins', 1, '09:00', '10:00', 'Mates'), B('p', 'con', 1, '10:00', '11:00', 'Piano'), B('i', 'aca', 1, '10:00', '11:00', 'Inglés'),
  ]);
  const ahora = clon(foto);
  ahora.actividades = [{ id: 'act-q', nombre: 'Química' }];
  Object.assign(ahora.bloques[0], { inicio: '12:00', fin: '13:00' });
  Object.assign(ahora.bloques[1], { inicio: '17:00', fin: '18:00', titulo: '', actividadId: 'act-q' });
  ahora.excepciones = [{ id: 'x1', fecha: '2026-12-07', tipo: 'cancelado', bloqueId: 'p', horarioId: 'con' }];
  const p = planDeshacerHorario(ahora, foto, opc);
  ok(p.tipo === 'parcial' && p.rechazadas.map((u) => u.nombre).join() === 'Conservatorio', '(Conservatorio se queda; Instituto se deshace)');
  const e = normalizarHorarioTop(p.estado);
  const horarios = new Set(e.horarios.map((h) => h.id));
  const bloques = new Set(e.bloques.map((b) => b.id));
  const actividades = new Set(e.actividades.map((a) => a.id));
  ok(e.bloques.every((b) => horarios.has(b.horarioId)), '12 · ninguna clase se queda sin su horario');
  ok(e.excepciones.every((x) => !x.bloqueId || bloques.has(x.bloqueId)) && e.excepciones.some((x) => x.id === 'x1'), '12 · la excepción de la clase que se queda, se queda con ella');
  ok(e.bloques.filter((b) => b.actividadId).every((b) => actividades.has(b.actividadId)), '🚨 12 · la actividad NUEVA que sigue usando una clase que se queda NO se quita (la foto no la tenía)');
  const todo = componerDeshacer(ahora, foto, unidadesDeDeshacer(ahora, foto));
  ok(!todo.actividades.some((a) => a.id === 'act-q'), '12 · …y si todo se deshiciera, sí se iría (como en la foto)');
  ok(resolverDia(p.estado, HOY).some((x) => x.titulo === 'Química') && resolverDia(p.estado, HOY).some((x) => x.titulo === 'Mates' && x.inicio === '09:00'), '12 · la agenda que queda se puede leer entera');
  /* Una clase que cambió de horario en el paso: sus dos horarios van juntos (no se parte). */
  const fotoJ = E([H('ins', 'Instituto'), H('con', 'Conservatorio')], [B('m', 'ins', 1, '09:00', '10:00', 'Mates')]);
  const ahoraJ = clon(fotoJ); ahoraJ.bloques[0].horarioId = 'con'; ahoraJ.bloques[0].columnaId = 'c1';
  const uj = unidadesDeDeshacer(ahoraJ, fotoJ);
  ok(uj.length === 1 && uj[0].horarios.join() === 'con,ins', '12 · una clase que cambió de horario une los dos en UNA parte (la unidad mínima coherente)');
  /* «El resto» (avisos, mochila, lo completado): su propia parte, que no toca la agenda. */
  const fotoR = clon(foto); const ahoraR = clon(foto); ahoraR.completadas = [{ id: 'c1', fecha: HOY }];
  const ur = unidadesDeDeshacer(ahoraR, fotoR);
  ok(ur.length === 1 && ur[0].resto && planDeshacerHorario(ahoraR, fotoR, opc).tipo === 'completo', '«el resto» de lo que guarda el horario es su propia parte y vuelve como en la foto');
}

seccion('14. Compatibilidad: el historial y el Deshacer de siempre');
const sinComentarios = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const A = sinComentarios(readFileSync(join(process.cwd(), 'src/App.jsx'), 'utf8'));
{
  const undo = A.slice(A.indexOf('const undo = async () => {'), A.indexOf('const currentState ='));
  ok(/const planHorario = tocaHorario\s*\? planDeshacerHorario\(horarioTop, ultimoPaso\.horarioTop, \{ hoy: todayISO\(\), asignaturas: estudios\.asignaturas \|\| \[\] \}\)\s*: null;/.test(undo),
    '🛡 App.jsx: Deshacer calcula el plan con N-1 sobre la foto del paso y lo de ahora');
  ok(/if \(planHorario && \(planHorario\.tipo === 'nada' \|\| planHorario\.tipo === 'sin_comprobar'\)\) \{ setAvisoApp\(avisoDeDeshacer\(planHorario\)\); return; \}/.test(undo),
    '🛡 …en el caso C no escribe nada (sale antes) y lo dice');
  ok(undo.indexOf("planHorario.tipo === 'nada'") < undo.indexOf('saveData(') && undo.indexOf("planHorario.tipo === 'nada'") < undo.indexOf('setHistory('),
    '🛡 …y lo decide ANTES de cualquier escritura (ni de otras claves, ni del historial)');
  ok(/const pendiente = parcial \? \{ \.\.\.last, claves: \['horarioTop'\], cambios: \{\}, tocaHorario: true, deshacerPendiente: true \} : null;/.test(undo),
    '🚨 5 · en el caso B el paso se queda: con su MISMA foto del horario, y sin las otras claves (ya deshechas)');
  ok(/const rest = parcial \? \[\.\.\.historyRef\.current\.slice\(0, -1\), pendiente\] : historyRef\.current\.slice\(0, -1\);/.test(undo),
    '🚨 5 · …en el mismo sitio de la pila (arriba): no desaparece como si se hubiera deshecho entero');
  ok(/if \(tocaHorario\) \{ const h = planHorario\.estado; setHorarioTop\(h\); guardarHorario\(h\); \}/.test(undo), '🛡 lo que se escribe es lo del plan, por el escritor protegido');
  ok(/if \(parcial\) setAvisoApp\(avisoDeDeshacer\(planHorario\)\);/.test(undo), '…y si fue a medias, se dice');
  ok(/const tocaHorario = !horarioSoloLecturaRef\.current && !!ultimoPaso\.horarioTop/.test(undo) && /if \(pasosAntesDeAjenoRef\.current\.has\(ultimoPaso\)\)/.test(undo) && /const libre = await w\.sinCambiosAjenos\(\);/.test(undo),
    '14 · lo de siempre sigue: solo lectura, otro aparato después, y «acabas de guardar otro cambio»');
  ok(/const r = deshacerConCambios\(ACTUAL\[k\], registro, \{ antes: last\[k\] \}\);/.test(undo), '14 · las demás claves, por sus cambios como siempre');
  /* Las operaciones protegidas: una sola unidad. */
  const op = A.slice(A.indexOf('const deshacerOperacion = async (paso) => {'), A.indexOf('const undo = async () => {'));
  ok(/const c = comprobarCambio\(horarioTop, plan\.horario, \{ hoy: todayISO\(\), asignaturas: estudios\.asignaturas \|\| \[\] \}\);\s*if \(!c \|\| !c\.puedeGuardar\) \{ setAvisoApp\(avisoDeOperacionNoDeshecha\(c\)\); return; \}/.test(op),
    '🛡 deshacer una operación protegida también pasa N-1 (entera: el horario y Estudios van juntos)');
  ok(op.indexOf('avisoDeOperacionNoDeshecha') < op.indexOf('const rest = historyRef.current.slice(0, -1);'), '🚨 …y si no pasa, el paso NO sale de la pila');
  ok(/No se ha deshecho: coincidiría con Piano/.test(avisoDeOperacionNoDeshecha({ lineas: ['Piano · Conservatorio · lunes de 17:00 a 18:00'] }).texto), '…y lo dice');
  /* El aviso redactado entra por el catálogo de siempre. */
  ok(avisoDe({ texto: 'hola', error: true }).texto === 'hola' && avisoDe({ texto: 'x' }).deshacer === false && avisoDe({}) === null && avisoDe('inventado') === null && avisoDe('deshacer_cambiado').error === true,
    '14 · `avisoDe` acepta un aviso ya redactado (sin «Deshacer» dentro) y sigue sin inventar ids');
  /* La foto del paso no se toca nunca. */
  const foto = FOTO2(); const copia = JSON.stringify(foto); planDeshacerHorario(AHORA2(), foto, opc);
  ok(JSON.stringify(foto) === copia, '14 · la foto del paso no cambia (se puede volver a intentar con ella)');
}

console.log(`\n${fallos === 0 ? '✅' : '❌'} ${n} comprobaciones, ${fallos} fallos`);
console.log(`${n - fallos}/${n} comprobaciones`);
if (fallos) process.exit(1);
