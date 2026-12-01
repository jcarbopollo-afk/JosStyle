// ---------------------------------------------------------------------------
// HORARIOS · FASE 3 · FUNCIONES FINALES (encargo de Josué del 2026-11-30):
//   1. «Cambiar nombre y fechas» (`cambiarNombreYFechas`, `gestionHorarios.js`), con N-1;
//   2. «Eliminar» desde Mis horarios (`eliminarDesdeMisHorarios`), la operación de siempre;
//   3. renombrar y eliminar una versión TUYA (`renombrarVersion`, `eliminarVersion`, `versionesHorario.js`) con el
//      escritor REAL del historial sobre un doble en memoria (el mismo patrón que test-versiones-horario).
// Y que las pantallas solo escriben por esas funciones y el guardado de siempre. Todos los datos son DE PRUEBA.
// ---------------------------------------------------------------------------
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  cambiarNombreYFechas, eliminarDesdeMisHorarios, impactoDeEliminar, fechaParaFormulario, TEXTOS_NOMBRE_Y_FECHAS,
  aplicarAccionDeGestion, textoDeHecho,
} from '../src/lib/gestionHorarios.js';
import {
  renombrarVersion, eliminarVersion, TEXTOS_GESTION_VERSION, versionesDelHorario, contenidoDeVersion,
  recuperarVersion, guardarVersionManual,
} from '../src/lib/versionesHorario.js';
import { crearEscritorDeVersiones, CLAVES_LOCALES_HISTORIAL } from '../src/lib/historialVersiones.js';
import { resolverDia, normalizarHorarioTop } from '../src/lib/horario.js';
import { estadoDeHorario } from '../src/lib/estadosHorario.js';

let n = 0; let fallos = 0;
const ok = (c, m, d = '') => { n += 1; if (c) console.log(`  ✓ ${m}`); else { fallos += 1; console.log(`  ✗ ${m}${d ? ` — ${d}` : ''}`); } };
const seccion = (t) => console.log(`\n── ${t} ──`);
const clon = (x) => JSON.parse(JSON.stringify(x));
const HOY = '2026-11-30'; // lunes
const opc = { hoy: HOY };
const col = (p) => [1, 2, 3, 4, 5, 6, 7].map((dia) => ({ id: `${p}${dia}`, dia, posicion: dia - 1 }));
const H = (id, nombre, extra = {}) => ({ id, nombre, activo: true, archivado: false, columnas: col(id[0]), filas: [], ...extra });
const B = (id, horarioId, dia, inicio, fin, titulo) => ({ id, horarioId, columnaId: `${horarioId[0]}${dia}`, inicio, fin, titulo });
/* Instituto (activo): Mates lunes 10:00. Conservatorio (activo, empieza en marzo): Piano lunes 10:00. Verano
   (desactivado). Viejo (archivado). Terminado (activo, ya terminó). */
const BASE = () => ({
  horarios: [
    H('ins', 'Instituto'),
    H('con', 'Conservatorio', { desde: '2027-03-01' }),
    H('ver', 'Verano', { activo: false }),
    H('vie', 'Viejo', { activo: false, archivado: true }),
    H('ter', 'Terminado', { hasta: '2026-06-30' }),
  ],
  actividades: [{ id: 'act-x', nombre: 'Física' }],
  bloques: [
    B('m', 'ins', 1, '10:00', '11:00', 'Mates'), B('p', 'con', 1, '10:00', '11:00', 'Piano'),
    B('v', 'ver', 1, '10:00', '11:00', 'Natación'), B('t', 'ter', 1, '10:00', '11:00', 'Tenis'),
  ],
  excepciones: [{ id: 'x1', fecha: '2026-12-07', tipo: 'cancelado', bloqueId: 'm', horarioId: 'ins' }],
  completadas: [],
});
const horarioDe = (e, id) => normalizarHorarioTop(e).horarios.find((h) => h.id === id);

seccion('1. Cambiar nombre y fechas');
{
  const e = BASE(); const antes = JSON.stringify(e);
  const r = cambiarNombreYFechas(e, 'ins', { nombre: '  Instituto 2.º  ', desde: '', hasta: '' }, opc);
  ok(r.aplicado && horarioDe(r.estado, 'ins').nombre === 'Instituto 2.º', 'renombrado válido (sin espacios a los lados)');
  ok(r.estado.horarios.find((h) => h.id === 'ins').id === 'ins' && JSON.stringify(r.estado.bloques) === JSON.stringify(e.bloques) && JSON.stringify(r.estado.excepciones) === JSON.stringify(e.excepciones),
    'conserva el id, las clases y las excepciones');
  ok(JSON.stringify(r.estado.horarios.filter((h) => h.id !== 'ins')) === JSON.stringify(e.horarios.filter((h) => h.id !== 'ins')), 'no toca ningún otro horario');
  ok(JSON.stringify(e) === antes, 'no cambia lo que recibe (pura)');
  ok(cambiarNombreYFechas(e, 'ins', { nombre: '   ' }, opc).motivo === 'nombre_vacio' && cambiarNombreYFechas(e, 'ins', { nombre: null }, opc).motivo === 'nombre_vacio', 'nombre vacío o que no es texto: no');
  ok(cambiarNombreYFechas(e, 'ins', { nombre: 'Instituto' }, opc).motivo === 'sin_cambios', 'sin cambiar nada: lo dice y no escribe');
  const f = cambiarNombreYFechas(e, 'ins', { nombre: 'Instituto', desde: '2026-09-15', hasta: '2027-06-23' }, opc);
  ok(f.aplicado && horarioDe(f.estado, 'ins').desde === '2026-09-15' && horarioDe(f.estado, 'ins').hasta === '2027-06-23', 'cambio de fechas válido');
  const imp = cambiarNombreYFechas(e, 'ins', { nombre: 'Instituto', hasta: '2026-13-40' }, opc);
  ok(imp.motivo === 'fecha_imposible' && /«2026-13-40» no existe/.test(imp.texto) && imp.estado === e, '🚨 fecha imposible («2026-13-40»): no, dice cuál, y no cambia nada');
  ok(cambiarNombreYFechas(e, 'ins', { nombre: 'Instituto', desde: '2026-02-30' }, opc).motivo === 'fecha_imposible', '…ni un 30 de febrero');
  ok(cambiarNombreYFechas(e, 'ins', { nombre: 'Instituto', desde: '15/09/2026' }, opc).motivo === 'fecha_imposible', '…ni una fecha sin la forma AAAA-MM-DD');
  ok(cambiarNombreYFechas(e, 'ins', { nombre: 'Instituto', desde: '2027-06-23', hasta: '2026-09-15' }, opc).motivo === 'rango', 'rango inválido (fin antes de inicio): no');
  ok(cambiarNombreYFechas(e, 'ins', { nombre: 'Instituto', desde: '2026-09-15', hasta: '2026-09-15' }, opc).aplicado, 'inicio y fin el mismo día: sí');
  ok(fechaParaFormulario('2026-13-40').imposible === '2026-13-40' && fechaParaFormulario('2026-13-40').valor === '' && fechaParaFormulario('2026-09-15').valor === '2026-09-15',
    'el formulario recibe una fecha guardada que no existe aparte (para decirlo), no en el campo');
  const conMala = BASE(); conMala.horarios[0].hasta = '2026-13-40';
  const arreglada = cambiarNombreYFechas(conMala, 'ins', { nombre: 'Instituto', hasta: '2026-12-20' }, opc);
  ok(arreglada.aplicado && horarioDe(arreglada.estado, 'ins').hasta === '2026-12-20', '🚨 una fecha imposible ya guardada se corrige aquí');
  /* N-1. */
  const noAgenda = cambiarNombreYFechas(e, 'con', { nombre: 'Conservatorio de música', desde: '2027-03-01' }, opc);
  ok(noAgenda.aplicado, 'un cambio de nombre (sin tocar la agenda) no se bloquea nunca');
  const adelanta = cambiarNombreYFechas(e, 'con', { nombre: 'Conservatorio', desde: '' }, opc);
  ok(adelanta.motivo === 'coincide' && adelanta.comprobacion && adelanta.comprobacion.nuevas.some((m) => m.con === 'otro_horario') && adelanta.estado === e,
    '🚨 adelantar el inicio de Conservatorio (Piano lunes 10:00) a hoy mete una coincidencia EXTERNA con Mates: no, y no cambia nada');
  ok(/coincidiría con otras actividades/.test(adelanta.texto), '…y lo dice');
  const interna = BASE(); interna.bloques.push(B('p2', 'con', 1, '10:30', '11:30', 'Solfeo')); interna.bloques.find((b) => b.id === 'm').inicio = '07:00'; interna.bloques.find((b) => b.id === 'm').fin = '08:00';
  const ri = cambiarNombreYFechas(interna, 'con', { nombre: 'Conservatorio', desde: '' }, opc);
  ok(ri.motivo === 'coincide' && ri.comprobacion.internas.length === 1, '🚨 …y una INTERNA (Piano y Solfeo, del mismo horario, que entran a la vez en la agenda)');
  /* Agravada: Terminado tiene Tenis lunes 10:00 y terminó; ya coincide con Mates en el tramo que va a seguir… */
  const ag = BASE(); ag.horarios.find((h) => h.id === 'ter').hasta = '2026-12-07'; ag.bloques.find((b) => b.id === 't').fin = '10:30';
  const sigue = cambiarNombreYFechas(ag, 'ter', { nombre: 'Terminado', hasta: '2026-12-08' }, opc);
  ok(sigue.aplicado, 'una coincidencia que ya estaba (Tenis/Mates hasta el 7) y que el cambio no empeora (el 8 no es lunes): se guarda');
  const ag2 = clon(ag);
  const empeora = cambiarNombreYFechas(ag2, 'ter', { nombre: 'Terminado', hasta: '2026-12-14' }, opc);
  ok(empeora.motivo === 'coincide', '🚨 alargar el fin hasta el 14 mete la coincidencia un lunes más: no');
  /* Desactivados y archivados. */
  const des = cambiarNombreYFechas(e, 'ver', { nombre: 'Verano', desde: '', hasta: '' }, opc);
  ok(des.motivo === 'sin_cambios', '(desactivado, sin cambios)');
  const desF = cambiarNombreYFechas(e, 'ver', { nombre: 'Verano 2027', desde: '2027-07-01', hasta: '2027-08-31' }, opc);
  ok(desF.aplicado && horarioDe(desF.estado, 'ver').activo === false, 'un desactivado cambia nombre y fechas y SIGUE desactivado (no está en la agenda: no coincide con nada)');
  ok(cambiarNombreYFechas(e, 'vie', { nombre: 'Otro' }, opc).motivo === 'no_permitida', 'un archivado no (primero se recupera, como dice `docs/20` §7.3)');
  const act = cambiarNombreYFechas(e, 'ter', { nombre: 'Terminado', hasta: '' }, opc);
  ok(act.motivo === 'coincide', '🚨 quitar el fin a un activo YA TERMINADO lo devuelve a la agenda: pasa N-1 (y aquí coincide)');
  ok(cambiarNombreYFechas(e, 'zzz', { nombre: 'x' }, opc).motivo === 'no_existe' && cambiarNombreYFechas(e, 'ins', { nombre: 'x' }, { hoy: 'mal' }).motivo === 'datos', 'ni un horario que no existe, ni sin una fecha de hoy que exista');
  ok(textoDeHecho('cambiar_nombre_y_fechas', 'X') === '«X» se ha actualizado.', 'lo que se dice al guardarlo');
}

seccion('2. Eliminar desde Mis horarios');
{
  const e = BASE();
  const estados = { ins: 'activo', con: 'activo_no_vigente', ter: 'activo_caducado', ver: 'desactivado', vie: 'archivado' };
  for (const [id, est] of Object.entries(estados)) ok(estadoDeHorario(e.horarios.find((h) => h.id === id), HOY).id === est, `(${id} está ${est})`);
  ok(eliminarDesdeMisHorarios(e, 'ins', opc).motivo === 'sin_confirmacion' && eliminarDesdeMisHorarios(e, 'ins', opc).estado === e, 'sin confirmar (o al cancelar) no se elimina nada');
  for (const [id, est] of Object.entries(estados)) {
    const r = eliminarDesdeMisHorarios(e, id, { confirmado: true, hoy: HOY });
    const s = normalizarHorarioTop(r.estado);
    ok(r.aplicado && !s.horarios.some((h) => h.id === id) && s.horarios.length === 4 && !s.bloques.some((b) => b.horarioId === id),
      `🚨 ${est}: se elimina ESE horario (y sus clases), y solo ese`);
  }
  const r = eliminarDesdeMisHorarios(e, 'ins', { confirmado: true, hoy: HOY });
  const s = normalizarHorarioTop(r.estado);
  ok(!s.excepciones.some((x) => x.horarioId === 'ins') && s.actividades.some((a) => a.id === 'act-x'), 'se van sus excepciones; las actividades se quedan');
  ok(!resolverDia(r.estado, HOY).some((x) => x.titulo === 'Mates') && resolverDia(e, HOY).some((x) => x.titulo === 'Mates'), 'la agenda deja de tenerlo');
  ok(r.horario && r.horario.nombre === 'Instituto' && textoDeHecho('eliminar', 'Instituto') === '«Instituto» se ha eliminado.', 'y se dice cuál');
  ok(eliminarDesdeMisHorarios(e, 'zzz', { confirmado: true, hoy: HOY }).motivo === 'no_existe' && eliminarDesdeMisHorarios(e, '', { confirmado: true, hoy: HOY }).motivo === 'no_existe',
    'un id que no existe (o vacío) no elimina NINGÚN otro');
  const dosIguales = BASE(); dosIguales.horarios.push(H('ins2', 'Instituto'));
  const rd = eliminarDesdeMisHorarios(dosIguales, 'ins2', { confirmado: true, hoy: HOY });
  ok(normalizarHorarioTop(rd.estado).horarios.some((h) => h.id === 'ins'), '🚨 con dos horarios del MISMO nombre, se elimina el del id, no el otro');
  const imp = impactoDeEliminar(e, 'ins');
  ok(imp && /Se borrará «Instituto» y su clase, y su excepción\./.test(imp.texto) && /permanente/.test(imp.aviso) && /no se tocan/.test(imp.seConserva), 'la confirmación dice qué se va, que es permanente y qué se queda');
  ok(impactoDeEliminar(e, 'zzz') === null, '…y de uno que no existe, nada');
}

seccion('3. Renombrar y eliminar una versión tuya (escritor real, doble en memoria)');
const U = 'u-prueba';
function crearDoble() {
  const filas = new Map(); const directivas = []; const k = (c) => `${U}|${c}`;
  async function escribir(aplicarla) {
    const d = directivas.shift() || { modo: 'normal' };
    if (d.modo === 'perder-peticion') return { ok: false, sinRespuesta: true };
    const r = aplicarla();
    if (d.modo === 'perder-respuesta') return { ok: false, sinRespuesta: true };
    return r;
  }
  const transporte = {
    async leerTodas() { return { ok: true, filas: [...filas].map(([key, value]) => ({ key: key.split('|')[1], value: clon(value) })) }; },
    async leerPropia(u, c) { const v = filas.get(k(c)); return { ok: true, valor: v ? clon(v) : null }; },
    insertar: (u, c, valor) => escribir(() => { if (filas.has(k(c))) return { ok: false, conflicto: true }; filas.set(k(c), clon(valor)); return { ok: true }; }),
    actualizarSiBase: (u, c, valor, base) => escribir(() => {
      const actual = filas.get(k(c));
      if (!actual || actual.ultimaOperacion !== base) return { ok: true, aplicada: false };
      filas.set(k(c), clon(valor)); return { ok: true, aplicada: true };
    }),
  };
  return { filas, directivas, transporte };
}
const almacenMemoria = () => { const m = new Map(); return { leer: (x) => (m.has(x) ? m.get(x) : null), escribir: (x, v) => { if (!CLAVES_LOCALES_HISTORIAL.includes(x)) throw new Error(x); m.set(x, String(v)); } }; };
const mutex = () => { let cola = Promise.resolve(); return (fn) => { const r = cola.then(fn, fn); cola = r.catch(() => {}); return r; }; };
let reloj = 0;
const escritorNuevo = (d) => crearEscritorDeVersiones({ transporte: d.transporte, usuario: U, almacen: almacenMemoria(), candado: mutex(), ahora: () => new Date(Date.UTC(2026, 10, 30, 8, 0, reloj++)).toISOString() });
{
  const d = crearDoble(); const w = escritorNuevo(d);
  /* Aquí Piano va a las 16:00: así recuperar Mates a las 10:00 no coincide con nada (la recuperación válida). */
  const BASE3 = () => { const e = BASE(); Object.assign(e.bloques.find((b) => b.id === 'p'), { inicio: '16:00', fin: '17:00' }); return e; };
  const app = { estado: BASE3() };
  const leerEstado = () => ({ estado: app.estado, alDia: true, soloLectura: false });
  let guardados = 0;
  const guardar = async (estado) => { guardados += 1; app.estado = estado; return { ok: true }; };
  ok((await guardarVersionManual({ escritor: w, leerEstado, horarioId: 'ins', nombre: 'Primera', hoy: HOY })).resultado === 'guardada', '(una versión tuya: «Primera»)');
  app.estado = clon(app.estado); app.estado.bloques.find((b) => b.id === 'm').inicio = '12:00'; app.estado.bloques.find((b) => b.id === 'm').fin = '13:00';
  ok((await guardarVersionManual({ escritor: w, leerEstado, horarioId: 'ins', nombre: 'Segunda', hoy: HOY })).resultado === 'guardada', '(y otra: «Segunda»)');
  const lista = async () => versionesDelHorario((await w.leer()).vista, 'ins');
  let vs = await lista();
  const primera = vs.find((v) => v.nombre === 'Primera'); const segunda = vs.find((v) => v.nombre === 'Segunda');
  const horarioAntes = JSON.stringify(app.estado);
  /* Renombrar. */
  const r1 = await renombrarVersion({ escritor: w, versionId: primera.id, nombre: '  Antes del cambio  ', nombreActual: primera.nombre });
  vs = await lista();
  const p2 = vs.find((v) => v.id === primera.id);
  ok(r1.resultado === 'hecha' && r1.texto === TEXTOS_GESTION_VERSION.renombrada && p2.nombre === 'Antes del cambio', 'renombrar una versión tuya (sin espacios a los lados)');
  ok(JSON.stringify(p2.contenido) === JSON.stringify(primera.contenido) && p2.id === primera.id, '…conserva su id y su contenido');
  ok(vs.find((v) => v.id === segunda.id).nombre === 'Segunda', '…no toca otras versiones');
  ok(JSON.stringify(app.estado) === horarioAntes && guardados === 0, '…ni el horario');
  ok((await renombrarVersion({ escritor: w, versionId: primera.id, nombre: '   ', nombreActual: 'x' })).motivo === 'nombre_vacio', 'un nombre vacío: no');
  ok((await renombrarVersion({ escritor: w, versionId: primera.id, nombre: 'Antes del cambio', nombreActual: 'Antes del cambio' })).motivo === 'sin_cambios', 'el mismo nombre: lo dice y no escribe');
  /* Eliminar. */
  ok((await eliminarVersion({ escritor: w, versionId: segunda.id })).motivo === 'sin_confirmacion' && (await lista()).some((v) => v.id === segunda.id), 'sin confirmar (o al cancelar) no se elimina');
  const r2 = await eliminarVersion({ escritor: w, versionId: segunda.id, confirmado: true });
  vs = await lista();
  ok(r2.resultado === 'hecha' && r2.texto === TEXTOS_GESTION_VERSION.eliminada && !vs.some((v) => v.id === segunda.id), 'eliminar una versión tuya');
  ok(vs.some((v) => v.id === primera.id) && JSON.stringify(app.estado) === horarioAntes && guardados === 0, '…solo esa: las demás y el horario, igual');
  /* La recuperación sigue: con la copia automática previa, que NO se puede renombrar ni eliminar. */
  const rec = await recuperarVersion({ escritor: w, leerEstado, guardar, horarioId: 'ins', versionId: primera.id, hoy: HOY });
  ok(rec.resultado === 'recuperada' && guardados === 1 && normalizarHorarioTop(app.estado).bloques.find((b) => b.id === 'm').inicio === '10:00', 'recuperar la versión renombrada sigue funcionando');
  vs = await lista();
  const copia = vs.find((v) => v.automatica);
  ok(copia && /Antes de recuperar «Antes del cambio»/.test(copia.nombre), '…con su copia automática previa');
  ok((await renombrarVersion({ escritor: w, versionId: copia.id, nombre: 'otra', nombreActual: copia.nombre })).motivo === 'version_automatica'
    && (await eliminarVersion({ escritor: w, versionId: copia.id, confirmado: true })).motivo === 'version_automatica'
    && (await lista()).some((v) => v.id === copia.id), '🚨 la copia automática NO se puede renombrar ni eliminar (el escritor la protege)');
  ok((await eliminarVersion({ escritor: w, versionId: 'v-inventada', confirmado: true })).motivo === 'version_desconocida', 'una versión que no existe: no');
  /* N-1 al recuperar sigue (con Piano a la misma hora y Conservatorio empezando hoy). */
  const choca = BASE(); choca.horarios.find((h) => h.id === 'con').desde = ''; choca.bloques.find((b) => b.id === 'm').inicio = '07:00'; choca.bloques.find((b) => b.id === 'm').fin = '08:00';
  app.estado = choca;
  const n1 = await recuperarVersion({ escritor: w, leerEstado, guardar, horarioId: 'ins', versionId: primera.id, hoy: HOY });
  ok(n1.resultado === 'no_aplicada' && n1.motivo === 'coincide' && guardados === 1, '🚨 recuperar una versión que coincidiría con Piano sigue bloqueado (N-1)');
  /* Errores de escritura: sin conexión → sin confirmar, nunca «hecho». */
  d.directivas.push({ modo: 'perder-peticion' }, { modo: 'perder-peticion' }, { modo: 'perder-peticion' }, { modo: 'perder-peticion' });
  const r3 = await renombrarVersion({ escritor: w, versionId: primera.id, nombre: 'Sin red', nombreActual: 'Antes del cambio' });
  ok(r3.resultado !== 'hecha' && (await lista()).find((v) => v.id === primera.id).nombre === 'Antes del cambio', '🚨 sin conexión no se da por renombrada (y no lo está)');
  d.directivas.length = 0;
  d.directivas.push({ modo: 'perder-respuesta' });
  const r4 = await eliminarVersion({ escritor: w, versionId: primera.id, confirmado: true });
  ok(r4.resultado === 'sin_confirmar' || r4.resultado === 'hecha', `si se pierde la respuesta, se comprueba antes de decir nada (${r4.resultado})`);
  ok(r4.resultado !== 'sin_confirmar' || (r4.opId && r4.hecho === TEXTOS_GESTION_VERSION.eliminada), '…y si queda sin confirmar, se puede reintentar con su mismo opId y su texto');
  /* Dos operaciones a la vez: el candado las pone en fila (ninguna pisa a la otra). */
  const d2 = crearDoble(); const w2 = escritorNuevo(d2); const app2 = { estado: BASE3() };
  const le2 = () => ({ estado: app2.estado, alDia: true, soloLectura: false });
  await guardarVersionManual({ escritor: w2, leerEstado: le2, horarioId: 'ins', nombre: 'A', hoy: HOY });
  app2.estado = clon(app2.estado); app2.estado.bloques.find((b) => b.id === 'm').fin = '10:45';
  await guardarVersionManual({ escritor: w2, leerEstado: le2, horarioId: 'ins', nombre: 'B', hoy: HOY });
  const [va, vb] = versionesDelHorario((await w2.leer()).vista, 'ins').sort((x, y) => (x.nombre < y.nombre ? -1 : 1));
  const [ra, rb] = await Promise.all([
    renombrarVersion({ escritor: w2, versionId: va.id, nombre: 'A2', nombreActual: 'A' }),
    eliminarVersion({ escritor: w2, versionId: vb.id, confirmado: true }),
  ]);
  const fin2 = versionesDelHorario((await w2.leer()).vista, 'ins');
  ok(ra.resultado === 'hecha' && rb.resultado === 'hecha' && fin2.length === 1 && fin2[0].nombre === 'A2', 'renombrar y eliminar a la vez: las dos se aplican, en fila, sin pisarse');
}

seccion('4. Las pantallas: solo por la lógica y el guardado de siempre');
const sinComentarios = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');
const leer = (r) => sinComentarios(readFileSync(join(process.cwd(), r), 'utf8'));
const MIS = leer('src/views/MisHorariosView.jsx');
const VER = leer('src/views/VersionesHorarioView.jsx');
const GES = leer('src/lib/gestionHorarios.js');
{
  ok(/const comprobacion = comprobarCambio\(estado, siguiente, \{ hoy, asignaturas \}\);\s*if \(!comprobacion\) return rechazo\('datos'\);\s*if \(!comprobacion\.puedeGuardar\) return rechazo\('coincide', \{ comprobacion \}\);/.test(GES),
    '🛡 «Cambiar nombre y fechas» pasa la MISMA comprobación N-1 (y sin poder comprobar, no)');
  ok(/if \(d && !diaQueExiste\(d\)\)/.test(GES) && /if \(h && !diaQueExiste\(h\)\)/.test(GES), '🛡 …y las fechas se miran con «un día que existe», no solo con la forma');
  ok(/const siguiente = eliminarDeVerdad\(estado, horarioId, \{ confirmado: true \}\);/.test(GES) && /if \(confirmado !== true\) return rechazo\('sin_confirmacion'\);/.test(GES),
    '🛡 «Eliminar» es la operación del editor (`eliminarDeVerdad`), y sin confirmar no borra');
  ok(/const r = cambiarNombreYFechas\(horarioTop, horario\.id, campos, \{ hoy, asignaturas \}\);\s*if \(!r\.aplicado\) return r;/.test(MIS), '🛡 Mis horarios: si no se puede, no escribe y el formulario lo dice');
  ok(/const r = eliminarDesdeMisHorarios\(horarioTop, horario\.id, \{ confirmado: true, hoy \}\);/.test(MIS) && /onEliminar=\{\(\) => onEliminar\(horario\)\}/.test(MIS), '🛡 …elimina el horario de ESA tarjeta (por su id), tras confirmar');
  ok((MIS.match(/onCambiar\(/g) || []).length === 3 && /\.then\(\(\) => onCambiar\(siguiente\)\)/.test(MIS), '🛡 …y escribe por el `onCambiar` de siempre (escritor protegido y red de N-1 de App.jsx): tres llamadas, ninguna nueva');
  ok(/aviso: avisoTrasGuardar|setAviso\(avisoTrasGuardar\(res, hecho\)\)/.test(MIS), '🛡 …y solo dice «hecho» con la respuesta del guardado (nunca antes)');
  ok(/No pasa por «Eliminados recientemente»/.test(MIS) && !/papelera|eliminarConPapelera|Restaurar/.test(MIS.replace(/ArchiveRestore/g, '')), 'la confirmación dice que no pasa por «Eliminados recientemente»; nada de papelera');
  ok(/const gestionable = sePuedeCambiar && !v\.automatica && !v\.sinResolver && !trabajando;/.test(VER), '🛡 Versiones: renombrar y eliminar solo en las tuyas, y nunca mientras se guarda o se recupera algo');
  ok(/¿Eliminar la versión «\$\{nombreV\}»\?/.test(VER) && /Se elimina solo esta versión\. Tu horario y las demás versiones no cambian\./.test(VER), '…con la confirmación de `docs/20` §11.4');
  ok(!/guardar\(|onCambiar|saveData/.test(VER.replace(/guardar=|guardarVersion|guardarNombre|guardarVersionManual|guardar,|guardar\b(?=\s*\})/g, '').replace(/recuperarVersion\(\{[^}]*\}\)/g, '')),
    '🛡 …y renombrar o eliminar una versión no escribe el horario por ningún sitio');
}

console.log(`\n${fallos === 0 ? '✅' : '❌'} ${n} comprobaciones, ${fallos} fallos`);
console.log(`${n - fallos}/${n} comprobaciones`);
if (fallos) process.exit(1);
