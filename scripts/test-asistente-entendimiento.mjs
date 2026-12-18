// scripts/test-asistente-entendimiento.mjs — Horarios · rediseño del entendimiento del Asistente (`docs/24`).
// Por capas (dictado, órdenes, horas con contexto C-104, nombres con errores, órdenes estructuradas, plan) y un corpus
// de frases en castellano con variantes automáticas (sin tildes, minúsculas, dictado, cifras y palabras, faltas de
// ortografía en el nombre), conversaciones de varios turnos y las métricas del encargo. Datos DE PRUEBA, sin red ni IA.
//
//   node --import ./scripts/resolver-vite.mjs scripts/test-asistente-entendimiento.mjs [--detalle]
import { readFileSync } from 'node:fs';
import { dialogoAsistente, sesionVacia, anadirPropuestaAlBorrador, TEXTOS_ASISTENTE, TURNOS_MEMORIA } from '../src/lib/asistenteHorario.js';
import {
  limpiarDictado, separarOrdenes, horasEnTexto, resolverHora, resolverRango, normalizarTexto, diasConPapel, duracionDelTexto,
  desplazamientoDelTexto,
} from '../src/lib/asistenteLenguaje.js';
import { resolverNombre, nombresEnTexto, nombreBonito, claveNombre } from '../src/lib/asistenteNombres.js';
import { entenderOrden } from '../src/lib/asistenteEntender.js';
import { planificarOrden, clasesDeVista, TEXTOS_PLAN } from '../src/lib/asistentePlan.js';
import { abrirBorrador, anadirActividadEnDias } from '../src/lib/borradorHorario.js';

const DETALLE = process.argv.includes('--detalle');
let n = 0; let fallos = 0;
const ok = (c, m, d = '') => { n += 1; if (c) console.log(`  ✓ ${m}`); else { fallos += 1; console.log(`  ✗ ${m}${d ? ` — ${d}` : ''}`); } };
const eq = (a, b, m) => { const A = JSON.stringify(a); const B = JSON.stringify(b); ok(A === B, m, A === B ? '' : `esperado ${B}, salió ${A}`); };
const seccion = (t) => console.log(`\n── ${t} ──`);
const HOY = '2026-11-30';

/* ── El horario de prueba ─────────────────────────────────────────────────
   Lunes: Matemáticas 8–9, Biología 9–10, Física 10–11 · Martes: Química 17–18, Inglés 18–19 · Miércoles: Matemáticas
   8–9, Inglés 18–19 · Jueves: Historia 18–19 · Viernes: Informática 16–17, Música 18–19 · Sábado y domingo, nada. */
const col = (p) => [1, 2, 3, 4, 5, 6, 7].map((dia) => ({ id: `${p}${dia}`, dia, posicion: dia - 1 }));
function estadoDePrueba() {
  let e = {
    version: 1, testigo: { revision: 'r-1', base: 'r-0' },
    horarios: [{ id: 'h', nombre: 'Clases', activo: true, archivado: false, columnas: col('c'), filas: [] }],
    actividades: [], bloques: [], excepciones: [], completadas: [],
  };
  const poner = (t, d, i, f) => { const r = anadirActividadEnDias(e, { horarioId: 'h', dias: d, inicio: i, fin: f, texto: t, hoy: HOY }); if (r.error) throw new Error(r.error); e = r.estado; };
  poner('Matemáticas', [1, 3], '08:00', '09:00'); poner('Biología', [1], '09:00', '10:00'); poner('Física', [1], '10:00', '11:00');
  poner('Inglés', [2, 3], '18:00', '19:00'); poner('Química', [2], '17:00', '18:00'); poner('Historia', [4], '18:00', '19:00');
  poner('Informática', [5], '16:00', '17:00'); poner('Música', [5], '18:00', '19:00');
  return e;
}
const E = estadoDePrueba();
const B0 = abrirBorrador(E, 'h', { hoy: HOY }).borrador;
const ctx0 = () => ({ estadoAhora: E, borrador: B0, hoy: HOY, asignaturas: [] });
const CATALOGO = ['Matemáticas', 'Biología', 'Física', 'Inglés', 'Química', 'Historia', 'Informática', 'Música'];

/** Una conversación (turnos de texto, '#bN' = tocar el botón N, '#anadir' = «Añadir al borrador») → lo último que dice. */
function conversar(turnos, ctxBase = ctx0()) {
  let ctx = ctxBase; let s = sesionVacia(); let ultima = null;
  for (const t of turnos) {
    if (t === '#anadir') { const a = anadirPropuestaAlBorrador(s, ctx); ctx = { ...ctx, borrador: a.borrador }; s = a.sesion; continue; }
    const r = t.startsWith('#b') ? dialogoAsistente(s, { boton: ultima.botones[Number(t.slice(2))] }, ctx) : dialogoAsistente(s, { texto: t }, ctx);
    s = r.sesion; ultima = r.respuesta;
  }
  return { r: ultima, s, ctx };
}
const lineasDe = (r) => (r && r.propuesta ? r.propuesta.lineas.map((l) => l.texto + (l.estado === 'ok' ? '' : ` [${l.estado}]`)) : null);
/* Abreviaturas para escribir lo esperado. */
const Q = (a, d, i, f) => `− ${a} · ${d} ${i}–${f}`;
const A = (a, d, i, f) => `+ ${a} · ${d} ${i}–${f}`;
const M = (a, d, i, f, d2, i2, f2) => `~ ${a} · ${d} ${i}–${f} → ${d2} ${i2}–${f2}`;

/* ══ 1 · Dictado y separación de órdenes ══════════════════════════════════ */
seccion('1. Dictado (limpieza) y separación de órdenes');
{
  eq(normalizarTexto(limpiarDictado('eh pon me inglés alas 5 p.m.')), 'ponme ingles a las 5 de la tarde', 'muletilla, «pon me», «alas», «p.m.»');
  eq(normalizarTexto(limpiarDictado('mueve física al martes, no, al jueves')), 'mueve fisica al jueves', 'autocorrección del día («al martes, no, al jueves»)');
  eq(normalizarTexto(limpiarDictado('pon inglés a las cinco, no, a las seis')), 'pon ingles a las seis', 'autocorrección de la hora («a las cinco, no, a las seis»)');
  ok(/las las|quita quita/.test(normalizarTexto(limpiarDictado('quita quita la de las las seis'))) === false, 'palabras repetidas del dictado');
  eq(separarOrdenes('Quita Música y pon Inglés el lunes a las 5').length, 2, '«y» antes de un verbo separa dos órdenes');
  eq(separarOrdenes('Pon Inglés los lunes y miércoles de cinco a seis').length, 1, '«y» entre días no separa');
  eq(separarOrdenes('Borra Física. Pon Tecnología el lunes de 10 a 11').length, 2, 'el punto separa');
  eq(separarOrdenes('Elimina inglés del martes y luego pon química a las seis el martes').length, 2, '«y luego» separa');
  eq(separarOrdenes('Física y Química, ponla el lunes').length, 1, 'un tema sin verbo + verbo con pronombre: una orden');
}

/* ══ 2 · Horas con contexto (C-104) ═══════════════════════════════════════ */
seccion('2. Horas con contexto (C-104): lo que hay en el horario decide «las seis»');
{
  const h = (t) => horasEnTexto(normalizarTexto(t))[0];
  eq(resolverHora(h('a las seis').a, { existentes: ['18:00', '08:00'] }).hora, '18:00', 'para seleccionar: la lectura donde hay clases (18:00)');
  eq(resolverHora(h('a las seis').a, { existentes: ['06:00'] }).hora, '06:00', '… y 06:00 si es ahí donde hay');
  eq(resolverHora(h('a las seis').a, { ventana: { desde: '08:00', hasta: '20:00' } }).hora, '18:00', 'para crear: la lectura dentro del horario');
  eq(resolverHora(h('a las seis de la mañana').a, { existentes: ['18:00'] }).hora, '06:00', 'la marca dicha manda');
  eq(resolverHora(h('a las 18').a, { existentes: ['06:00'] }).hora, '18:00', 'la forma de 24 horas manda');
  eq(resolverHora(h('a las seis').a, { existentes: ['06:00', '18:00'] }).dudas.length, 2, 'las dos posibles: pregunta (no elige)');
  eq(h('las dos primeras clases'), undefined, '«las dos primeras» no es una hora');
  const r = resolverRango(h('entre las cinco y las siete').a, h('entre las cinco y las siete').b, { ventana: { desde: '08:00', hasta: '20:00' } });
  eq([r.inicio, r.fin], ['17:00', '19:00'], 'intervalo «entre las cinco y las siete»');
  eq(duracionDelTexto(normalizarTexto('a las 18 horas')), null, '«a las 18 horas» no es una duración');
  eq(duracionDelTexto(normalizarTexto('tres cuartos de hora')), 45, 'tres cuartos de hora');
  eq(desplazamientoDelTexto(normalizarTexto('retrásala media hora')), { minutos: 30, signo: 1 }, 'retrasar media hora');
  eq(desplazamientoDelTexto(normalizarTexto('muévela media hora')).signo, 0, '«muévela media hora»: no se sabe hacia dónde (se pregunta)');
  const dp = diasConPapel(normalizarTexto('pasa inglés del martes al jueves'));
  eq(dp.map((d) => d.papel), ['origen', 'destino'], 'días con papel: «del» origen, «al» destino');
}

/* ══ 3 · Nombres: errores, tildes, abreviaturas, siglas y fonética ══════════ */
seccion('3. Nombres: errores, tildes, abreviaturas, siglas, voz; nunca mezclar asignaturas distintas');
{
  const est = (d, cat = CATALOGO) => { const r = resolverNombre(d, cat); return `${r.estado}:${r.nombre || ''}`; };
  eq(est('informatica'), 'exacto:Informática', 'sin tilde = exacto');
  eq(est('imformatica'), 'seguro:Informática', '«imformatica» (m por n)');
  eq(est('quimica'), 'exacto:Química', 'química sin tilde');
  eq(est('mates'), 'seguro:Matemáticas', 'abreviatura «mates»');
  eq(est('bio'), 'seguro:Biología', 'abreviatura «bio»');
  eq(est('ingles'), 'exacto:Inglés', 'inglés sin tilde');
  eq(est('fisica'), 'exacto:Física', 'física sin tilde');
  eq(est('istoria'), 'seguro:Historia', 'sin hache (voz)');
  eq(est('musica'), 'exacto:Música', 'música');
  eq(est('ef', ['Educación Física', 'Física']), 'seguro:Educación Física', 'sigla «EF»');
  eq(est('fisica', ['Educación Física', 'Física']), 'exacto:Física', 'Física no se confunde con Educación Física');
  eq(est('matematicas 2', ['Matemáticas I', 'Matemáticas II']), 'exacto:Matemáticas II', 'romanos = cifras');
  ok(!['exacto', 'seguro'].includes(resolverNombre('matematicas 3', ['Matemáticas I', 'Matemáticas II']).estado), 'un número distinto nunca es la misma asignatura');
  /* Con UNA sola candidata (sin el margen que salva a la de arriba): «Matemáticas 2» no es «Matemáticas I» por parecerse. */
  ok(!['exacto', 'seguro', 'dudoso'].includes(resolverNombre('matematicas 2', ['Matemáticas I', 'Física']).estado), 'un número distinto descarta aunque sea la única candidata');
  ok(!['exacto', 'seguro', 'dudoso'].includes(resolverNombre('ingles 2', ['Inglés 1', 'Física']).estado), '«inglés 2» no es «Inglés 1»');
  ok(resolverNombre('matematicas', ['Matemáticas I', 'Matemáticas II']).estado !== 'exacto' && resolverNombre('matematicas', ['Matemáticas I', 'Matemáticas II']).estado !== 'seguro', 'sin número entre dos con número: no elige (pregunta)');
  eq(est('tecnologia'), 'ninguno:', 'una asignatura que no está: ninguna');
  eq(resolverNombre('infor', CATALOGO, { alias: { [claveNombre('infor')]: 'Informática' } }).via, 'alias', 'alias confirmado en la conversación');
  eq(nombresEnTexto(normalizarTexto('quita mates y fisica del lunes'), CATALOGO).map((x) => x.nombre), ['Matemáticas', 'Física'], 'nombres dentro de una frase');
  ok(!nombresEnTexto(normalizarTexto('borra todas las actividades'), CATALOGO).length, '«todas las actividades» nunca es un nombre');
  eq(nombreBonito('física y química'), 'Física y Química', 'un nombre nuevo dictado en minúsculas, con mayúsculas');
  eq(nombreBonito('FyQ'), 'FyQ', 'si ya trae mayúsculas, se respeta');
}

/* ══ 4 · Órdenes estructuradas ═════════════════════════════════════════════ */
seccion('4. Entender: acción, objetivo (selector), destino y datos');
{
  const o = (t) => entenderOrden(t, { catalogo: CATALOGO, hoy: HOY });
  const x = o('Borra todas las actividades que tengo a las seis');
  eq([x.accion, x.objetivo.nombres.length, x.objetivo.alcance, x.objetivo.horas[0].a.h], ['quitar', 0, 'todas', 6], '«todas las actividades que tengo a las seis»: selector por hora, sin nombre');
  const y = o('elimina las de las seis excepto la de química');
  eq([y.accion, y.objetivo.excepto[0].nombres[0].nombre], ['quitar', 'Química'], 'la excepción va aparte (nunca se borra lo exceptuado)');
  eq(o('Quita la última clase del lunes').objetivo.posicion.orden, 'ultima', 'posición: la última');
  eq(o('La que tengo después de Biología, muévela media hora').objetivo.relacion.tipo, 'despues', 'relación: después de Biología');
  const m = o('Mueve la clase de Inglés del miércoles a las seis al jueves');
  eq([m.accion, m.objetivo.dias, m.objetivo.horas.length, m.destino.dias], ['mover', [3], 1, [4]], 'mover: «del miércoles a las seis» es cuál, «al jueves» adónde');
  const n2 = o('mueve química al jueves a las seis y si no cabe al lunes');
  eq([n2.destino.dias, n2.destino.horas.length, n2.destino.alternativas], [[4], 1, [{ dias: [1] }]], 'la hora va con el destino y el «si no cabe» es una alternativa');
  eq(o('renombra química a física y química').datos.nombreNuevo.nombre.toLowerCase(), 'física y química', 'renombrar: el nombre nuevo');
  eq(o('cambia el profesor de historia a Marta Ruiz').datos.profesor, 'Marta Ruiz', 'profesor');
  eq(o('pon el aula de música en el 2.3').datos.aula, '2.3', 'aula');
  eq(o('intercambia física y biología').objetivo.nombres.length, 2, 'intercambiar: dos clases');
  eq(o('¿Qué tengo el martes a las seis?').accion, 'consultar', 'una consulta');
  ok(o('mañana quita física').datos.fechaConcreta, 'una fecha concreta se reconoce (va a la agenda, no a la semana tipo)');
  eq(o('no, el jueves').fragmento, true, 'un fragmento («no, el jueves»)');
}

/* ══ 5 · Corpus: frases con su resultado esperado y variantes ═══════════════ */
/*
 * Cada caso: { f: frase, accion, espera } donde espera es:
 *   { lineas: [...] }            la propuesta exacta (líneas en orden)
 *   { pregunta: 'campo' }        tiene que preguntar ese dato (y nada más)
 *   { respuesta: /regex/ }       una respuesta en palabras (consulta o «no se puede»)
 */
const CORPUS = [
  /* Crear */
  { f: 'Ponme Inglés los lunes y miércoles de cinco a seis', accion: 'anadir', espera: { lineas: [A('Inglés', 'lunes', '17:00', '18:00'), A('Inglés', 'miércoles', '17:00', '18:00')] } },
  { f: 'Añade Física el jueves a primera hora', accion: 'anadir', espera: { lineas: [A('Física', 'jueves', '08:00', '09:00')] } },
  { f: 'Pon Robótica el sábado de 10 a 12', accion: 'anadir', espera: { lineas: [A('Robótica', 'sábado', '10:00', '12:00')] } },
  { f: 'Pon Música el martes a las 4', accion: 'anadir', espera: { lineas: [A('Música', 'martes', '16:00', '17:00')] } },
  { f: 'Mete Biología el miércoles de 9 a 10', accion: 'anadir', espera: { lineas: [A('Biología', 'miércoles', '09:00', '10:00')] } },
  { f: 'pon inglés el lunes a las 5 y si no cabe el martes', accion: 'anadir', espera: { lineas: [A('Inglés', 'lunes', '17:00', '18:00')] } },
  { f: 'Pon Química el jueves a las seis y si no cabe el lunes', accion: 'anadir', espera: { lineas: [A('Química', 'lunes', '18:00', '19:00')] } },
  { f: 'Pon Tutoría justo después de Física', accion: 'anadir', espera: { pregunta: 'fin' } },
  { f: 'Pon Ajedrez', accion: 'anadir', espera: { pregunta: 'dias' } },
  { f: 'Pon Ajedrez el viernes', accion: 'anadir', espera: { pregunta: 'inicio' } },
  { f: 'Duplica Historia el lunes', accion: 'duplicar', espera: { lineas: [A('Historia', 'lunes', '18:00', '19:00')] } },
  { f: 'Repite Química el jueves', accion: 'repetir', espera: { lineas: [A('Química', 'jueves', '17:00', '18:00')] } },
  { f: 'Copia el lunes al sábado', accion: 'copiar_dia', espera: { lineas: [A('Matemáticas', 'sábado', '08:00', '09:00'), A('Biología', 'sábado', '09:00', '10:00'), A('Física', 'sábado', '10:00', '11:00')] } },
  /* Quitar */
  { f: 'Quita la clase del martes', accion: 'quitar', espera: { pregunta: 'bloqueId' } },
  { f: 'Borra todas las actividades que tengo a las seis', accion: 'quitar', espera: { lineas: [Q('Inglés', 'martes', '18:00', '19:00'), Q('Inglés', 'miércoles', '18:00', '19:00'), Q('Historia', 'jueves', '18:00', '19:00'), Q('Música', 'viernes', '18:00', '19:00')] } },
  { f: 'Elimina lo que haya el viernes por la tarde', accion: 'quitar', espera: { lineas: [Q('Informática', 'viernes', '16:00', '17:00'), Q('Música', 'viernes', '18:00', '19:00')] } },
  { f: 'Déjame el miércoles libre', accion: 'dia_libre', espera: { lineas: [Q('Matemáticas', 'miércoles', '08:00', '09:00'), Q('Inglés', 'miércoles', '18:00', '19:00')] } },
  { f: 'Quita la última clase del lunes', accion: 'quitar', espera: { lineas: [Q('Física', 'lunes', '10:00', '11:00')] } },
  { f: 'Quita la penúltima clase del lunes', accion: 'quitar', espera: { lineas: [Q('Biología', 'lunes', '09:00', '10:00')] } },
  { f: 'Quita las dos primeras clases del lunes', accion: 'quitar', espera: { lineas: [Q('Matemáticas', 'lunes', '08:00', '09:00'), Q('Biología', 'lunes', '09:00', '10:00')] } },
  { f: 'Elimina la actividad de las seis', accion: 'quitar', espera: { pregunta: 'bloqueId' } },
  { f: 'Elimina lo que tengo el martes a las seis', accion: 'quitar', espera: { lineas: [Q('Inglés', 'martes', '18:00', '19:00')] } },
  { f: 'Quita todas las actividades entre las cinco y las siete', accion: 'quitar', espera: { lineas: [Q('Química', 'martes', '17:00', '18:00'), Q('Inglés', 'martes', '18:00', '19:00'), Q('Inglés', 'miércoles', '18:00', '19:00'), Q('Historia', 'jueves', '18:00', '19:00'), Q('Música', 'viernes', '18:00', '19:00')] } },
  { f: 'Elimina la primera clase del jueves', accion: 'quitar', espera: { lineas: [Q('Historia', 'jueves', '18:00', '19:00')] } },
  { f: 'quita informática', accion: 'quitar', espera: { lineas: [Q('Informática', 'viernes', '16:00', '17:00')] } },
  { f: 'borra química del martes', accion: 'quitar', espera: { lineas: [Q('Química', 'martes', '17:00', '18:00')] } },
  { f: 'elimina las de la tarde del martes excepto química', accion: 'quitar', espera: { lineas: [Q('Inglés', 'martes', '18:00', '19:00')] } },
  { f: 'quita todo lo del lunes menos matemáticas', accion: 'dia_libre', espera: { lineas: [Q('Biología', 'lunes', '09:00', '10:00'), Q('Física', 'lunes', '10:00', '11:00')] } },
  { f: 'quita inglés', accion: 'quitar', espera: { lineas: [Q('Inglés', 'martes', '18:00', '19:00'), Q('Inglés', 'miércoles', '18:00', '19:00')] } },
  { f: 'quita la de mates', accion: 'quitar', espera: { pregunta: 'bloqueId' } },
  { f: 'quita las de mates', accion: 'quitar', espera: { lineas: [Q('Matemáticas', 'lunes', '08:00', '09:00'), Q('Matemáticas', 'miércoles', '08:00', '09:00')] } },
  { f: 'Borra la de las cinco', accion: 'quitar', espera: { lineas: [Q('Química', 'martes', '17:00', '18:00')] } },
  { f: 'quita la de las 8 del miércoles', accion: 'quitar', espera: { lineas: [Q('Matemáticas', 'miércoles', '08:00', '09:00')] } },
  { f: 'quita la que tengo antes de Biología', accion: 'quitar', espera: { lineas: [Q('Matemáticas', 'lunes', '08:00', '09:00')] } },
  { f: 'quita la de las 10 y media', accion: 'quitar', espera: { pregunta: 'bloqueId' } },
  { f: 'quita lo del sábado', accion: 'quitar', espera: { respuesta: /sábado no hay nada/ } },
  { f: 'quita Tecnología', accion: 'quitar', espera: { respuesta: /no hay ninguna actividad que se llame/ } },
  { f: 'quita física del martes', accion: 'quitar', espera: { respuesta: /Física no está el martes/ } },
  { f: 'borra la de las 3', accion: 'quitar', espera: { respuesta: /no empieza ninguna/ } },
  { f: 'Quita', accion: 'quitar', espera: { pregunta: 'bloqueId' } },
  { f: 'quítala', accion: 'quitar', espera: { respuesta: /No sé a qué clase te refieres/ } },
  /* Mover, horas, duración */
  { f: 'Pasa la clase de Química al jueves', accion: 'mover', espera: { lineas: [M('Química', 'martes', '17:00', '18:00', 'jueves', '17:00', '18:00')] } },
  { f: 'Mueve la clase de Inglés del miércoles a las seis al jueves', accion: 'mover', espera: { lineas: [`${M('Inglés', 'miércoles', '18:00', '19:00', 'jueves', '18:00', '19:00')} [coincide]`] } },
  { f: 'mueve física al jueves a las 5', accion: 'mover', espera: { lineas: [M('Física', 'lunes', '10:00', '11:00', 'jueves', '17:00', '18:00')] } },
  { f: 'mueve química al jueves a las seis y si no cabe al lunes', accion: 'mover', espera: { lineas: [M('Química', 'martes', '17:00', '18:00', 'lunes', '18:00', '19:00')] } },
  { f: 'cambia todas las clases de inglés a las cinco', accion: 'mover', espera: { lineas: [`${M('Inglés', 'martes', '18:00', '19:00', 'martes', '17:00', '18:00')} [coincide]`, M('Inglés', 'miércoles', '18:00', '19:00', 'miércoles', '17:00', '18:00')] } },
  { f: 'Retrasa Historia media hora', accion: 'desplazar', espera: { lineas: [M('Historia', 'jueves', '18:00', '19:00', 'jueves', '18:30', '19:30')] } },
  { f: 'Adelanta Música una hora', accion: 'desplazar', espera: { lineas: [M('Música', 'viernes', '18:00', '19:00', 'viernes', '17:00', '18:00')] } },
  { f: 'La que tengo después de Biología, muévela media hora', accion: 'desplazar', espera: { pregunta: 'signo' } },
  { f: 'mueve química a las 4', accion: 'mover', espera: { lineas: [M('Química', 'martes', '17:00', '18:00', 'martes', '16:00', '17:00')] } },
  { f: 'Cambia Química al lunes', accion: 'mover', espera: { lineas: [M('Química', 'martes', '17:00', '18:00', 'lunes', '17:00', '18:00')] } },
  { f: 'Mueve biología después de física', accion: 'mover', espera: { lineas: [M('Biología', 'lunes', '09:00', '10:00', 'lunes', '11:00', '12:00')] } },
  { f: 'Haz que Música dure dos horas', accion: 'cambiar_duracion', espera: { lineas: [M('Música', 'viernes', '18:00', '19:00', 'viernes', '18:00', '20:00')] } },
  { f: 'Alarga Historia media hora', accion: 'cambiar_duracion', espera: { lineas: [M('Historia', 'jueves', '18:00', '19:00', 'jueves', '18:00', '19:30')] } },
  { f: 'Acorta Química 15 minutos', accion: 'cambiar_duracion', espera: { lineas: [M('Química', 'martes', '17:00', '18:00', 'martes', '17:00', '17:45')] } },
  { f: 'Mueve Inglés', accion: 'mover', espera: { pregunta: 'bloqueId' } },
  { f: 'Cambia la hora de Inglés, pero deja el día igual', accion: 'mover', espera: { pregunta: 'bloqueId' } },
  /* Nombre, profesor, aula, intercambiar */
  { f: 'renombra química a física y química', accion: 'renombrar', espera: { lineas: ['~ Química · martes 17:00–18:00 → se llama Física y Química'] } },
  { f: 'La actividad de las diez no es Química, es Tecnología', accion: 'renombrar', espera: { lineas: ['~ Física · lunes 10:00–11:00 → se llama Tecnología'] } },
  { f: 'cambia el nombre de Música por Música y Movimiento', accion: 'renombrar', espera: { lineas: ['~ Música · viernes 18:00–19:00 → se llama Música y Movimiento'] } },
  { f: 'sustituye música por teatro', accion: 'sustituir', espera: { lineas: ['~ Música · viernes 18:00–19:00 → se llama Teatro'] } },
  { f: 'cambia el profesor de historia a Marta Ruiz', accion: 'profesor', espera: { lineas: ['~ Historia · profesor: — → Marta Ruiz'] } },
  { f: 'pon el aula de música en el 2.3', accion: 'aula', espera: { lineas: ['~ Música · viernes 18:00–19:00 · aula: — → 2.3'] } },
  { f: 'intercambia física y biología', accion: 'intercambiar', espera: { lineas: ['⇄ Física (lunes 10:00–11:00) ↔ Biología (lunes 09:00–10:00)'] } },
  /* Consultas */
  { f: '¿Cuándo tengo Historia?', accion: 'consultar', espera: { respuesta: /jueves 18:00–19:00/ } },
  { f: '¿Qué tengo el martes a las seis?', accion: 'consultar', espera: { respuesta: /Inglés/ } },
  { f: '¿Qué tengo el lunes?', accion: 'consultar', espera: { respuesta: /Matemáticas.*Biología.*Física/ } },
  { f: '¿A qué hora acabo el lunes?', accion: 'consultar', espera: { respuesta: /11:00/ } },
  { f: '¿Cuántas horas de inglés tengo?', accion: 'consultar', espera: { respuesta: /2 clases/ } },
  { f: '¿Qué tengo después de Biología?', accion: 'consultar', espera: { respuesta: /Física/ } },
  { f: '¿Coincide algo?', accion: 'consultar', espera: { respuesta: /no coincide nada/ } },
  { f: '¿Tengo huecos el lunes?', accion: 'consultar', espera: { respuesta: /sin huecos/ } },
  /* Varias órdenes (cada una ve lo anterior) */
  { f: 'Quita Música y pon Inglés el lunes a las 5', accion: 'quitar', espera: { lineas: [Q('Música', 'viernes', '18:00', '19:00'), A('Inglés', 'lunes', '17:00', '18:00')] } },
  { f: 'Quita Matemáticas y pon Tutoría el lunes a las 8', accion: 'quitar', espera: { lineas: [Q('Matemáticas', 'lunes', '08:00', '09:00'), Q('Matemáticas', 'miércoles', '08:00', '09:00'), A('Tutoría', 'lunes', '08:00', '09:00')] } },
  { f: 'Quita Historia y mueve Química al jueves a las seis', accion: 'quitar', espera: { lineas: [Q('Historia', 'jueves', '18:00', '19:00'), M('Química', 'martes', '17:00', '18:00', 'jueves', '18:00', '19:00')] } },
  { f: 'Borra Física. Pon Tecnología el lunes de 10 a 11', accion: 'quitar', espera: { lineas: [Q('Física', 'lunes', '10:00', '11:00'), A('Tecnología', 'lunes', '10:00', '11:00')] } },
  { f: 'Elimina inglés del martes y luego pon química a las seis el martes', accion: 'quitar', espera: { lineas: [Q('Inglés', 'martes', '18:00', '19:00'), A('Química', 'martes', '18:00', '19:00')] } },
  { f: 'mueve historia al lunes a las 5, y quita música', accion: 'mover', espera: { lineas: [M('Historia', 'jueves', '18:00', '19:00', 'lunes', '17:00', '18:00'), Q('Música', 'viernes', '18:00', '19:00')] } },
  /* Paráfrasis coloquiales (castellano de España) */
  { f: '¿Puedes quitar Música?', accion: 'quitar', espera: { lineas: [Q('Música', 'viernes', '18:00', '19:00')] } },
  { f: 'Bórrame Historia', accion: 'quitar', espera: { lineas: [Q('Historia', 'jueves', '18:00', '19:00')] } },
  { f: 'No quiero tener Química', accion: 'quitar', espera: { lineas: [Q('Química', 'martes', '17:00', '18:00')] } },
  { f: 'Ya no tengo Música los viernes', accion: 'quitar', espera: { lineas: [Q('Música', 'viernes', '18:00', '19:00')] } },
  { f: 'Fuera Informática', accion: 'quitar', espera: { lineas: [Q('Informática', 'viernes', '16:00', '17:00')] } },
  { f: 'Quítame la de las seis del jueves', accion: 'quitar', espera: { lineas: [Q('Historia', 'jueves', '18:00', '19:00')] } },
  { f: 'Elimina las clases del viernes', accion: 'quitar', espera: { lineas: [Q('Informática', 'viernes', '16:00', '17:00'), Q('Música', 'viernes', '18:00', '19:00')] } },
  { f: 'Quiero el viernes libre', accion: 'dia_libre', espera: { lineas: [Q('Informática', 'viernes', '16:00', '17:00'), Q('Música', 'viernes', '18:00', '19:00')] } },
  { f: 'Vacía el lunes', accion: 'dia_libre', espera: { lineas: [Q('Matemáticas', 'lunes', '08:00', '09:00'), Q('Biología', 'lunes', '09:00', '10:00'), Q('Física', 'lunes', '10:00', '11:00')] } },
  { f: 'La de Historia pásala al lunes a las cinco', accion: 'mover', espera: { lineas: [M('Historia', 'jueves', '18:00', '19:00', 'lunes', '17:00', '18:00')] } },
  { f: 'Pon la clase de Inglés del miércoles a las cinco', accion: 'mover', espera: { lineas: [M('Inglés', 'miércoles', '18:00', '19:00', 'miércoles', '17:00', '18:00')] } },
  { f: 'Cambia Música al jueves a las cinco', accion: 'mover', espera: { lineas: [M('Música', 'viernes', '18:00', '19:00', 'jueves', '17:00', '18:00')] } },
  { f: 'Mueve Física una hora más tarde', accion: 'desplazar', espera: { lineas: [M('Física', 'lunes', '10:00', '11:00', 'lunes', '11:00', '12:00')] } },
  { f: 'Pasa Química media hora antes', accion: 'desplazar', espera: { lineas: [M('Química', 'martes', '17:00', '18:00', 'martes', '16:30', '17:30')] } },
  { f: 'Que Química empiece a las cuatro', accion: 'cambiar_duracion', espera: { lineas: [M('Química', 'martes', '17:00', '18:00', 'martes', '16:00', '17:00')] } },
  { f: 'Haz que Informática termine a las cinco y media', accion: 'cambiar_duracion', espera: { lineas: [M('Informática', 'viernes', '16:00', '17:00', 'viernes', '16:00', '17:30')] } },
  { f: 'Lleva Biología al martes a las 9', accion: 'mover', espera: { lineas: [M('Biología', 'lunes', '09:00', '10:00', 'martes', '09:00', '10:00')] } },
  { f: 'Me pones Dibujo el lunes de 12 a 13', accion: 'anadir', espera: { lineas: [A('Dibujo', 'lunes', '12:00', '13:00')] } },
  { f: 'Apunta Guitarra los martes y jueves de siete a ocho', accion: 'anadir', espera: { lineas: [A('Guitarra', 'martes', '19:00', '20:00'), A('Guitarra', 'jueves', '19:00', '20:00')] } },
  { f: 'Quiero Natación el sábado a las diez durante una hora', accion: 'anadir', espera: { lineas: [A('Natación', 'sábado', '10:00', '11:00')] } },
  { f: 'Añade Lengua de lunes a viernes a las 12', accion: 'anadir', espera: { pregunta: 'fin' } },
  { f: 'Pon Inglés también el jueves a la misma hora', accion: 'repetir', espera: { lineas: [`${A('Inglés', 'jueves', '18:00', '19:00')} [coincide]`] } },
  { f: 'Crea Tutoría el viernes de 15 a 16', accion: 'anadir', espera: { lineas: [A('Tutoría', 'viernes', '15:00', '16:00')] } },
  { f: '¿Qué tengo mañana?', accion: 'consultar', espera: { respuesta: /Mañana es martes.*Química.*Inglés/ } },
  { f: '¿A qué hora empiezo el martes?', accion: 'consultar', espera: { respuesta: /17:00/ } },
  { f: '¿Qué días tengo Matemáticas?', accion: 'consultar', espera: { respuesta: /lunes.*miércoles/ } },
  { f: '¿Tengo algo el sábado?', accion: 'consultar', espera: { respuesta: /sábado no hay nada/ } },
  { f: '¿Cuánto tiempo libre tengo el viernes?', accion: 'consultar', espera: { respuesta: /libre de 17:00–18:00/ } },
  { f: '¿Qué hay a las cinco?', accion: 'consultar', espera: { respuesta: /Química/ } },
  { f: 'Cambia el aula de Química al laboratorio', accion: 'aula', espera: { lineas: ['~ Química · martes 17:00–18:00 · aula: — → laboratorio'] } },
  { f: 'La profesora de Inglés es Ana López', accion: 'profesor', espera: { lineas: ['~ Inglés · profesor: — → Ana López'] } },
  { f: 'Ponle de profesor a Juan en Música', accion: 'profesor', espera: { lineas: ['~ Música · profesor: — → Juan'] } },
  { f: 'Intercambia Química e Inglés del martes', accion: 'intercambiar', espera: { lineas: ['⇄ Química (martes 17:00–18:00) ↔ Inglés (martes 18:00–19:00)'] } },
  { f: 'Química se llama ahora Física y Química', accion: 'renombrar', espera: { lineas: ['~ Química · martes 17:00–18:00 → se llama Física y Química'] } },
  { f: 'Cambia Música por Teatro el viernes', accion: 'sustituir', espera: { lineas: ['~ Música · viernes 18:00–19:00 → se llama Teatro'] } },
];

/* ── Variantes automáticas ─────────────────────────────────────────────── */
const sinTildes = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[¿¡]/g, '');
const PALABRAS = { 1: 'una', 2: 'dos', 3: 'tres', 4: 'cuatro', 5: 'cinco', 6: 'seis', 7: 'siete', 8: 'ocho', 9: 'nueve', 10: 'diez', 11: 'once', 12: 'doce' };
const CIFRAS = Object.fromEntries(Object.entries(PALABRAS).map(([k, v]) => [v, k]));
const cambiarNumeros = (t) => {
  if (/\b(?:a|de|las|y)\s+(?:la\s+|las\s+)?(\d{1,2})\b/i.test(t)) return t.replace(/\b(a las|de|a|y las|las) (\d{1,2})\b/g, (m, p, d) => (PALABRAS[d] ? `${p} ${PALABRAS[d]}` : m));
  return t.replace(/\b(a las|de|a|y las|entre las) (una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce)\b/g, (m, p, w) => `${p} ${CIFRAS[w]}`);
};
const dictado = (t) => `eh ${t.replace(/[¿?]/g, '').replace(/ a las /g, ' alas ')} por favor`;
/** Una falta en el primer nombre de asignatura que aparezca (una letra cambiada de sitio). */
const conFalta = (t) => {
  /* El nombre que aparece primero en la frase (el de la actividad de la que se habla, no el nombre nuevo). */
  const enFrase = CATALOGO.map((nombre) => ({ nombre, m: t.match(new RegExp(nombre, 'i')) })).filter((x) => x.m).sort((a, b) => a.m.index - b.m.index);
  for (const { nombre, m } of enFrase) {
    if (nombre.length >= 6) {
      const w = m[0]; const k = Math.floor(w.length / 2);
      const mal = w.slice(0, k) + w[k + 1] + w[k] + w.slice(k + 2);
      return t.replace(w, mal);
    }
  }
  return t;
};
/** Lo que hace el reconocimiento de voz con los nombres: b/v, c/z, h muda, ll/y, qu/k… (y a veces dos a la vez). */
const conVoz = (t) => {
  const enFrase = CATALOGO.map((nombre) => ({ nombre, m: t.match(new RegExp(nombre, 'i')) })).filter((x) => x.m).sort((a, b) => a.m.index - b.m.index);
  if (!enFrase.length) return t;
  const w = enFrase[0].m[0];
  const mal = w.replace(/^H/, '').replace(/^h/, '').replace(/v/g, 'b').replace(/b(?=[aeiou])/g, (x, k) => (k > 0 ? 'v' : x)).replace(/ll/g, 'y').replace(/ci/g, 'si').replace(/qu/g, 'k').replace(/í/g, 'i');
  return mal === w ? t : t.replace(w, mal);
};
const dosFaltas = (t) => {
  const enFrase = CATALOGO.map((nombre) => ({ nombre, m: t.match(new RegExp(nombre, 'i')) })).filter((x) => x.m).sort((a, b) => a.m.index - b.m.index);
  if (!enFrase.length || enFrase[0].nombre.length < 7) return t;
  const w = enFrase[0].m[0];
  return t.replace(w, w.slice(0, 2) + w.slice(3, -2) + w.slice(-1));
};
const VARIANTES = [
  ['sin tildes', sinTildes],
  ['minúsculas sin signos', (t) => sinTildes(t).toLowerCase().replace(/[.,;:]/g, (x) => (x === '.' ? '.' : ''))],
  ['dictado', dictado],
  ['cifras y palabras', cambiarNumeros],
  ['falta en el nombre', conFalta],
  ['errores de voz', conVoz],
  ['dos faltas', dosFaltas],
];

/* ── Medir ─────────────────────────────────────────────────────────────── */
const metricas = { frases: 0, intencion: 0, operacion: 0, preguntasInnecesarias: 0, ejecucionesIncorrectas: 0, destructivosFalsos: 0, noResueltas: 0, preguntasPorFalta: 0, entidades: 0, conEntidades: 0 };
const errores = [];
const erroresIntencion = [];
function medir(caso, frase, etiqueta) {
  metricas.frases += 1;
  const o = entenderOrden(separarOrdenes(limpiarDictado(frase))[0] || frase, { catalogo: CATALOGO, hoy: HOY });
  if (o.accion === caso.accion) metricas.intencion += 1; else erroresIntencion.push(`${etiqueta}: «${frase}» → ${o.accion}`);
  let { r } = conversar([frase]);
  /* Con faltas, «¿Te refieres a X?» es lo correcto (dudoso → se pregunta): se toca el botón del nombre esperado y lo
     que salga tiene que ser lo esperado. Se cuenta aparte, como pregunta de confirmación. */
  const FALTAS = ['falta en el nombre', 'errores de voz', 'dos faltas'];
  let confirmo = false;
  if (FALTAS.includes(etiqueta) && !r.propuesta && r.botones.some((b) => b.campo === 'nombre')) {
    const esperado = (caso.espera.lineas || []).map((l) => l.split(' · ')[0].slice(2).replace(/^[^A-ZÁÉÍÓÚ]*/, ''))[0];
    let k = r.botones.findIndex((b) => b.campo === 'nombre' && esObjetoValor(b) && (!esperado || b.valor.nombre === esperado || esperado.includes(b.valor.nombre)));
    if (k < 0) k = r.botones.findIndex((b) => b.campo === 'nombre' && esObjetoValor(b) && CATALOGO.includes(b.valor.nombre));
    if (k >= 0) { r = conversar([frase, `#b${k}`]).r; confirmo = true; }
  }
  const lineas = lineasDe(r);
  const esp = caso.espera;
  let bien = false;
  if (esp.lineas) {
    metricas.conEntidades += 1;
    /* Sin tildes o en minúsculas, lo NUEVO (un nombre o un profesor que no existía) sale como se ha escrito: se compara
       sin tildes ni mayúsculas. Lo que ya existe (lo que se quita, mueve o cambia) tiene que salir con su nombre oficial. */
    const flojo = (xs) => xs.map((l) => sinTildes(l).toLowerCase());
    if (lineas && JSON.stringify(lineas) === JSON.stringify(esp.lineas)) bien = true;
    else if (lineas && ['sin tildes', 'minúsculas sin signos'].includes(etiqueta) && JSON.stringify(flojo(lineas)) === JSON.stringify(flojo(esp.lineas))
      && lineas.every((l, k) => l.split(' · ')[0] === esp.lineas[k].split(' · ')[0] || /^\+/.test(l))) bien = true;
    const nombresE = new Set(esp.lineas.map((l) => l.split(' · ')[0].slice(2)));
    const nombresDe = (xs) => JSON.stringify([...new Set(xs.map((l) => sinTildes(l.split(' · ')[0].slice(2)).toLowerCase()))].sort());
    if (lineas && nombresDe(lineas) === nombresDe([...nombresE].map((x) => `  ${x}`))) metricas.entidades += 1;
    if (!lineas && r.botones.length) metricas.preguntasInnecesarias += 1;
    else if (!lineas) metricas.noResueltas += 1;
    else if (!bien) metricas.ejecucionesIncorrectas += 1;
  } else if (esp.pregunta) {
    bien = !lineas && r.botones !== undefined && (r.botones.some((b) => b.campo === esp.pregunta || (esp.pregunta === 'bloqueId' && b.campo === 'bloqueIds')) || (r.escribir && dialogoPendiente(frase) === esp.pregunta));
    if (lineas) metricas.ejecucionesIncorrectas += 1;
  } else if (esp.respuesta) {
    bien = !lineas && esp.respuesta.test(r.texto);
    /* Una consulta con un nombre dudoso pregunta «¿Te refieres a X?» en palabras. */
    if (!bien && FALTAS.includes(etiqueta) && /¿Te refieres a /.test(r.texto)) { bien = true; confirmo = true; }
    if (lineas) metricas.ejecucionesIncorrectas += 1;
  }
  /* Falso positivo destructivo: una línea que quita o cambia algo que no se pidió (en cualquier caso). */
  const sinEstado = (l) => sinTildes(l.replace(/ \[\w+\]$/, '')).toLowerCase();
  const permitidas = new Set((esp.lineas || []).map(sinEstado));
  if (lineas && lineas.some((l) => /^[−~⇄]/.test(l) && !permitidas.has(sinEstado(l)))) metricas.destructivosFalsos += 1;
  if (bien && confirmo) metricas.preguntasPorFalta += 1;
  if (bien) metricas.operacion += 1;
  if (!bien) errores.push(`${etiqueta}: «${frase}» → ${lineas ? lineas.join(' ; ') : `${r.texto.slice(0, 90)} [${r.botones.map((b) => b.campo).join(',')}]`}`);
  return bien;
}
const dialogoPendiente = (frase) => conversar([frase]).s.pendiente;
const esObjetoValor = (b) => b && b.valor && typeof b.valor === 'object' && !Array.isArray(b.valor);

seccion('5. Corpus: cada frase base da exactamente lo esperado');
for (const caso of CORPUS) {
  const bien = medir(caso, caso.f, 'base');
  ok(bien, `«${caso.f}»`, bien ? '' : errores[errores.length - 1]);
}
const base = { ...metricas };

seccion('6. Variantes (sin tildes, minúsculas, dictado, cifras/palabras, faltas): sin ejecuciones incorrectas');
let variantes = 0;
for (const caso of CORPUS) {
  for (const [etiqueta, f] of VARIANTES) {
    const v = f(caso.f);
    if (v === caso.f) continue;
    variantes += 1;
    medir(caso, v, etiqueta);
  }
}
const pct = (a, b) => (b ? `${((100 * a) / b).toFixed(1)} %` : '—');
console.log(`  · frases medidas: ${metricas.frases} (${CORPUS.length} base + ${variantes} variantes)`);
console.log(`  · intención correcta: ${metricas.intencion}/${metricas.frases} (${pct(metricas.intencion, metricas.frases)})`);
console.log(`  · entidades correctas (actividades afectadas): ${metricas.entidades}/${metricas.conEntidades} (${pct(metricas.entidades, metricas.conEntidades)})`);
console.log(`  · operación correcta: ${metricas.operacion}/${metricas.frases} (${pct(metricas.operacion, metricas.frases)})`);
console.log(`  · preguntas innecesarias: ${metricas.preguntasInnecesarias} · preguntas por una falta en el nombre (confirmar): ${metricas.preguntasPorFalta}`);
console.log(`  · ejecuciones incorrectas: ${metricas.ejecucionesIncorrectas} · falsos positivos destructivos: ${metricas.destructivosFalsos} · no resueltas: ${metricas.noResueltas}`);
if (DETALLE) erroresIntencion.forEach((x) => console.log(`    · intención: ${x}`));
if (DETALLE || errores.length) errores.slice(0, DETALLE ? 999 : 40).forEach((x) => console.log(`    – ${x}`));
ok(metricas.destructivosFalsos === 0, 'ningún falso positivo destructivo (nunca se propone quitar o cambiar lo que no se ha pedido)');
ok(metricas.ejecucionesIncorrectas === 0, 'ninguna ejecución incorrecta');
ok(base.operacion === CORPUS.length, `todas las frases base, correctas (${base.operacion}/${CORPUS.length})`);
ok(metricas.operacion / metricas.frases >= 0.95, `operación correcta ≥ 95 % con variantes (${pct(metricas.operacion, metricas.frases)})`);
ok(metricas.preguntasInnecesarias / metricas.frases <= 0.03, `preguntas innecesarias ≤ 3 % (${pct(metricas.preguntasInnecesarias, metricas.frases)})`);

/* ══ 7 · Conversación: contexto, fragmentos, varias órdenes, deshacer ═══════ */
seccion('7. Conversación: «esa», fragmentos, respuestas escritas, deshacer, memoria con caducidad');
{
  const L = (turnos) => lineasDe(conversar(turnos).r);
  eq(L(['Quita la clase del martes', 'la de las seis']), [Q('Inglés', 'martes', '18:00', '19:00')], '«¿Cuál?» contestado por escrito («la de las seis»)');
  eq(L(['Elimina la actividad de las seis', 'todas']).length, 4, '«todas» como respuesta');
  eq(L(['quita la de mates', 'la segunda']), [Q('Matemáticas', 'miércoles', '08:00', '09:00')], '«la segunda» como respuesta');
  eq(L(['Elimina la actividad de las seis', 'la de historia']), [Q('Historia', 'jueves', '18:00', '19:00')], '«la de historia» como respuesta');
  eq(L(['Pasa Química al jueves', 'no, al miércoles']), [M('Química', 'martes', '17:00', '18:00', 'miércoles', '17:00', '18:00')], '«no, al miércoles» corrige la propuesta (no la duplica)');
  eq(L(['Pon Física el jueves a las 5', 'y también el viernes']), [A('Física', 'jueves', '17:00', '18:00'), A('Física', 'viernes', '17:00', '18:00')], '«y también el viernes» se suma a la propuesta');
  eq(L(['Pon Física el jueves a las 5', 'mejor a las cuatro']), [A('Física', 'jueves', '16:00', '17:00')], '«mejor a las cuatro» corrige la hora');
  eq(L(['Pon Física el jueves a las 5', '#anadir', 'muévela a las cuatro']), [M('Física', 'jueves', '17:00', '18:00', 'jueves', '16:00', '17:00')], 'tras añadir, «muévela» apunta a lo recién añadido');
  eq(L(['Cambia la hora de Inglés, pero deja el día igual', '#b2', 'a las 4']), [M('Inglés', 'martes', '18:00', '19:00', 'martes', '16:00', '17:00'), M('Inglés', 'miércoles', '18:00', '19:00', 'miércoles', '16:00', '17:00')], '«Todas» y después la hora (pregunta solo lo que falta)');
  eq(L(['La que tengo después de Biología, muévela media hora', 'más tarde']), [M('Física', 'lunes', '10:00', '11:00', 'lunes', '10:30', '11:30')], 'relación + desplazamiento + «más tarde»');
  eq(L(['Pon Robótica', 'el lunes', 'a las 5 de la tarde', 'hasta las 6']), [A('Robótica', 'lunes', '17:00', '18:00')], 'crear paso a paso; «hasta las 6» tras las 17:00 es 18:00');
  eq(L(['Mueve Inglés', 'la del miércoles', 'al lunes']), [M('Inglés', 'miércoles', '18:00', '19:00', 'lunes', '18:00', '19:00')], 'cuál → adónde, todo escrito');
  const d1 = conversar(['quita historia', 'deshaz']).r;
  eq([d1.texto, d1.propuesta], [TEXTOS_ASISTENTE.propuestaQuitada, null], '«deshaz» con una propuesta sin añadir: la quita');
  const d2 = conversar(['Pon Física el jueves a las 5', '#anadir', 'deshaz']).r;
  eq([d2.deshacer, d2.texto], [true, TEXTOS_ASISTENTE.deshecho], '«deshaz» tras añadir: pide a la pantalla deshacer el último paso del borrador');
  eq(conversar(['deshaz']).r.deshacer, false, '«deshaz» sin nada: no deshace nada');
  /* Caducidad de la memoria: pasados TURNOS_MEMORIA turnos sin tocar nada, «quítala» ya no apunta a nada. */
  const turnos = ['Pon Física el jueves a las 5', '#anadir', ...Array(TURNOS_MEMORIA).fill('¿qué tengo el lunes?'), 'quítala'];
  ok(/No sé a qué clase/.test(conversar(turnos).r.texto), `la memoria caduca a los ${TURNOS_MEMORIA} turnos`);
  ok(lineasDe(conversar(['Pon Física el jueves a las 5', '#anadir', 'quítala']).r)[0] === Q('Física', 'jueves', '17:00', '18:00'), '… y antes, «quítala» funciona');
  /* La memoria es del borrador: otro horario, otra memoria. */
  const c = conversar(['Pon Física el jueves a las 5', '#anadir']);
  const otroB = { ...c.ctx.borrador, horarioId: 'otro' };
  const r3 = dialogoAsistente(c.s, { texto: 'quítala' }, { ...c.ctx, borrador: otroB });
  ok(!r3.respuesta.propuesta, 'la memoria no pasa de un horario a otro');
  /* Alias confirmado: se pregunta una vez y después se entiende. */
  const dudoso = conversar(['quita imformatca']);
  if (dudoso.r.botones.some((b) => b.campo === 'nombre')) {
    const k = dudoso.r.botones.findIndex((b) => b.campo === 'nombre' && b.valor.nombre === 'Informática');
    const tras = conversar(['quita imformatca', `#b${k}`, '#anadir', 'pon imformatca el lunes de 4 a 5']);
    eq(lineasDe(tras.r), [A('Informática', 'lunes', '16:00', '17:00')], 'un nombre confirmado una vez («imformatca» → Informática) se recuerda en la conversación');
    ok(tras.s.memoria.alias && Object.values(tras.s.memoria.alias).includes('Informática'), '… como alias (el nombre oficial no cambia)');
  } else ok(lineasDe(dudoso.r) && lineasDe(dudoso.r)[0].includes('Informática'), '«imformatca» se entiende como Informática');
}

/* ══ 8 · Seguridad: propone, no escribe; un paso; N-1 ═══════════════════════ */
seccion('8. Seguridad: el chat no escribe, varias órdenes = un paso, N-1 se respeta');
{
  const c = conversar(['Quita Música y pon Inglés el lunes a las 5']);
  eq(clasesDeVista(c.ctx.borrador).length, clasesDeVista(B0).length, 'proponer no cambia el borrador');
  const a = anadirPropuestaAlBorrador(c.s, c.ctx);
  eq([a.aplicadas, a.borrador.pasos.length - B0.pasos.length], [2, 1], 'dos órdenes → un solo paso del borrador (un Deshacer lo quita todo)');
  const choque = conversar(['Mueve la clase de Inglés del miércoles a las seis al jueves']).r;
  eq([choque.propuesta.aplicables, choque.propuesta.lineas[0].estado], [0, 'coincide'], 'una coincidencia se enseña y no se puede añadir (N-1)');
  /* Lo que una orden anterior del mismo mensaje quita no encoge la ventana del horario (Chromium E6): con solo
     Matemáticas a las 8 y lo demás por la tarde, «quita Matemáticas y pon Física el lunes a las 8» sigue siendo por la
     mañana y ocupa el hueco que deja; sin ese hueco, una actividad nueva pregunta cuánto dura (no se inventa). */
  {
    let e = { version: 1, testigo: { revision: 'r-1', base: 'r-0' }, horarios: [{ id: 'h', nombre: 'Clases', activo: true, archivado: false, columnas: col('c'), filas: [] }], actividades: [], bloques: [], excepciones: [], completadas: [] };
    const poner = (t, d, i, f) => { e = anadirActividadEnDias(e, { horarioId: 'h', dias: d, inicio: i, fin: f, texto: t, hoy: HOY }).estado; };
    poner('Matemáticas', [1, 3], '08:00', '09:00'); poner('Inglés', [2, 3], '18:00', '19:00'); poner('Historia', [4], '18:00', '19:00');
    const cx = { estadoAhora: e, borrador: abrirBorrador(e, 'h', { hoy: HOY }).borrador, hoy: HOY, asignaturas: [] };
    eq(lineasDe(conversar(['Quita Matemáticas y pon Física el lunes a las 8'], cx).r), [Q('Matemáticas', 'lunes', '08:00', '09:00'), Q('Matemáticas', 'miércoles', '08:00', '09:00'), A('Física', 'lunes', '08:00', '09:00')],
      'la ventana es la del horario de antes: «a las 8» sigue siendo 08:00 y Física ocupa el hueco que deja Matemáticas');
    const sinHueco = conversar(['pon Física el lunes a las 8'], cx).r;
    ok(!sinHueco.propuesta && /cuánto dura/.test(sinHueco.texto), 'sin hueco liberado, una actividad nueva pregunta cuánto dura');
  }
  const todas = conversar(['elimina todas las actividades']).r;
  ok(todas.propuesta && todas.propuesta.lineas.length === clasesDeVista(B0).length, '«elimina todas las actividades» propone todas (es una propuesta revisable, no un borrado)');
  /* Una excepción que no está en el horario NUNCA se ignora: ignorarla quitaría justo lo que se quiere dejar. */
  const latin = conversar(['elimina las de las seis excepto latín']).r;
  ok(!latin.propuesta && /No encuentro «lat[ií]n»/.test(latin.texto), 'una excepción que no existe para la orden entera (no se propone quitar nada)', latin.texto);
  const nada = conversar(['elimina las de las seis excepto la de química']).r;
  ok(!lineasDe(nada).some((l) => /Química/.test(l)), 'lo exceptuado nunca entra');
  const fecha = conversar(['mañana quita física']).r;
  ok(!fecha.propuesta && /agenda/.test(fecha.texto), 'un día concreto no cambia la semana tipo');
  const vacio = planificarOrden(entenderOrden('quita física', { catalogo: [] }), { clases: [] });
  ok(vacio.respuesta && !vacio.cambios, 'sin clases no se propone nada');
  ok(TEXTOS_PLAN.alternativa('jueves', 'lunes').includes('lunes'), 'el aviso de la alternativa usada');
}

/* ══ 9 · Sin IA generativa, red ni guardado (DA-09, C-103) ══════════════════ */
seccion('9. Ni IA generativa ni red ni escrituras (DA-09, C-103)');
for (const f of ['src/lib/asistenteLenguaje.js', 'src/lib/asistenteNombres.js', 'src/lib/asistenteEntender.js', 'src/lib/asistentePlan.js', 'src/lib/asistenteHorario.js']) {
  const src = readFileSync(f, 'utf8');
  ok(!/from ['"][^'"]*(ai|supabase|ui|storage|api)['"]/.test(src), `${f}: no importa IA, Supabase, interfaz ni almacenamiento`);
  ok(!/\bfetch\(|anthropic|openai|saveData|localStorage|guardarOperacionProtegida|SpeechRecognition/i.test(src), `${f}: ni red, ni modelos, ni guardado, ni reconocimiento de voz`);
}

console.log(`\n${fallos ? '✗' : '✓'} test-asistente-entendimiento: ${n - fallos}/${n}`);
process.exit(fallos ? 1 : 0);
