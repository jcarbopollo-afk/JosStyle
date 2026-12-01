// ---------------------------------------------------------------------------
// HORARIOS · FASE 3 · PASO 8 — VERSIONES MANUALES Y RECUPERAR UNA (encargo de Josué del 2026-11-29).
//
// `src/lib/versionesHorario.js` con el escritor REAL del historial (`crearEscritorDeVersiones`, DEP-31) contra un doble
// de PostgREST en memoria (la condición se evalúa al aplicar, como el `UPDATE … WHERE`), y un «guardado protegido» de
// prueba que apunta lo que recibe (en la aplicación es `snapshotAndSave({ horarioTop })` → el escritor protegido).
//   1. El contenido de una versión: solo lo de ESE horario, copiado tal cual (también lo desconocido).
//   2. Guardar una versión manual: confirmada, identificable, sin repetir una igual, y nada si no se puede.
//   3. Las versiones de un horario: solo las suyas (ni copias de conflicto ni las de otro), de la más nueva a la más vieja.
//   4. Recuperar: la copia automática ANTES, con el estado inmediatamente anterior, y el horario por el guardado protegido.
//   5. Rechazos: inexistente, de otro horario, archivado, sin resolver, ilegible, igual, coincidencias nuevas (N-1).
//   6. Fallos: la copia no se guarda o no se confirma, el guardado falla o queda pendiente, el horario cambia mientras.
//   7. Integridad: el horario recuperado se resuelve igual que el de la versión, y el historial sigue coherente.
//   8. El historial incompleto o de un formato nuevo: nada se guarda ni se recupera.
//   9. Lo que no se toca: ni `saveData`, ni borradores, ni papelera, ni el modelo.
// Todos los datos son DE PRUEBA, construidos aquí.
// ---------------------------------------------------------------------------
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  contenidoDeVersion, contenidoLegible, nombrePropuesto, versionesDelHorario, versionIgual, recuperarVersionEnEstado,
  guardarVersionManual, recuperarVersion, semanaDeLaVersion, estadoDelHistorial, huellaDeContenido, textoDelContenido,
  TEXTOS_RECUPERAR, TEXTOS_VERSIONES, FORMATO_CONTENIDO_VERSION, nombreDeCopiaPrevia, fechaDeVersion, resumenDeRecuperacion,
} from '../src/lib/versionesHorario.js';
import { crearEscritorDeVersiones, CLAVES_LOCALES_HISTORIAL, PREFIJO_HISTORIAL_VERSIONES } from '../src/lib/historialVersiones.js';
import { resolverDia, normalizarHorarioTop } from '../src/lib/horario.js';

let n = 0; let fallos = 0;
const ok = (c, m) => { n += 1; if (c) console.log(`  ✓ ${m}`); else { fallos += 1; console.log(`  ✗ ${m}`); } };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + (JSON.stringify(a) === JSON.stringify(b) ? '' : ` — ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`));
const clon = (x) => JSON.parse(JSON.stringify(x));
const raiz = join(import.meta.dirname, '..');
const leer = (r) => readFileSync(join(raiz, r), 'utf8');
const sinComentarios = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

/* ── El doble de PostgREST (el mismo patrón que test-historial-versiones) ── */
const U = 'u-prueba';
function crearDoble() {
  const filas = new Map();
  const directivas = [];
  const fallosLeerTodas = { n: 0 };
  const k = (c) => `${U}|${c}`;
  async function escribir(aplicarla) {
    const d = directivas.shift() || { modo: 'normal' };
    if (d.modo === 'perder-peticion') return { ok: false, sinRespuesta: true };
    if (d.modo === 'error-definitivo') return { ok: false, error: { code: '42501' }, status: 403, definitivo: true };
    const r = aplicarla();
    if (d.modo === 'perder-respuesta') return { ok: false, sinRespuesta: true };
    return r;
  }
  const transporte = {
    async leerTodas() {
      if (fallosLeerTodas.n > 0) { fallosLeerTodas.n -= 1; return { ok: false, sinRespuesta: true }; }
      return { ok: true, filas: [...filas].map(([key, value]) => ({ key: key.split('|')[1], value: clon(value) })) };
    },
    async leerPropia(u, c) { const v = filas.get(k(c)); return { ok: true, valor: v ? clon(v) : null }; },
    insertar: (u, c, valor) => escribir(() => { if (filas.has(k(c))) return { ok: false, conflicto: true }; filas.set(k(c), clon(valor)); return { ok: true }; }),
    actualizarSiBase: (u, c, valor, base) => escribir(() => {
      const actual = filas.get(k(c));
      if (!actual || actual.ultimaOperacion !== base) return { ok: true, aplicada: false };
      filas.set(k(c), clon(valor)); return { ok: true, aplicada: true };
    }),
  };
  const operaciones = () => [...filas.values()].flatMap((f) => f.operaciones || []);
  return { filas, directivas, fallosLeerTodas, transporte, operaciones };
}
function almacenMemoria() {
  const m = new Map();
  return { leer: (x) => (m.has(x) ? m.get(x) : null), escribir: (x, v) => { if (!CLAVES_LOCALES_HISTORIAL.includes(x)) throw new Error(`clave local no permitida: ${x}`); m.set(x, String(v)); }, claves: () => [...m.keys()] };
}
const mutex = () => { let cola = Promise.resolve(); return (fn) => { const r = cola.then(fn, fn); cola = r.catch(() => {}); return r; }; };
let reloj = 0;
const nuevoEscritor = (d, almacen = almacenMemoria()) => crearEscritorDeVersiones({
  transporte: d.transporte, usuario: U, almacen, candado: mutex(),
  ahora: () => new Date(Date.UTC(2026, 10, 30, 8, 0, reloj++)).toISOString(),
});

/* ── El horario de prueba ── */
const HOY = '2026-11-30'; // lunes
const columnas = (pref) => [1, 2, 3, 4, 5].map((dia) => ({ id: `${pref}-c${dia}`, dia, nombre: '', posicion: dia - 1 }));
const ASIGNATURAS = [{ id: 'as-mates', nombre: 'Matemáticas' }];
const base = () => ({
  futuroDesconocido: { algo: 1 },
  horarios: [
    { id: 'ins', nombre: 'Instituto', activo: true, archivado: false, creadoEn: '2026-09-01', columnas: columnas('ins'), campoNuevo: 'se conserva' },
    { id: 'aca', nombre: 'Academia', activo: true, archivado: false, creadoEn: '2026-09-02', columnas: columnas('aca') },
    { id: 'arc', nombre: 'Viejo', activo: false, archivado: true, columnas: columnas('arc') },
  ],
  actividades: [
    { id: 'act-mates', nombre: '', asignaturaId: 'as-mates', tipo: 'clase' },
    { id: 'act-lengua', nombre: 'Lengua', tipo: 'clase' },
    { id: 'act-ingles', nombre: 'Inglés', tipo: 'clase' },
  ],
  bloques: [
    { id: 'b-mates', horarioId: 'ins', columnaId: 'ins-c1', actividadId: 'act-mates', inicio: '08:00', fin: '09:00' },
    { id: 'b-lengua', horarioId: 'ins', columnaId: 'ins-c2', actividadId: 'act-lengua', inicio: '09:00', fin: '10:00' },
    { id: 'b-ingles', horarioId: 'aca', columnaId: 'aca-c1', actividadId: 'act-ingles', inicio: '17:00', fin: '18:00' },
  ],
  excepciones: [
    { id: 'x-mod', fecha: '2026-12-07', tipo: 'modificado', bloqueId: 'b-mates', cambios: { inicio: '08:30', fin: '09:30' } },
    { id: 'x-libre', fecha: '2026-12-08', tipo: 'dia_libre' },
    { id: 'x-aca', fecha: '2026-12-09', tipo: 'anadido', horarioId: 'aca', cambios: { inicio: '18:00', fin: '19:00', titulo: 'Repaso' } },
  ],
});

/* La «pantalla»: lo que hay ahora y el guardado protegido de prueba. */
function crearApp(estadoInicial, { alDia = true, soloLectura = false, respuesta = () => ({ ok: true }) } = {}) {
  const app = { estado: estadoInicial, alDia, soloLectura, guardados: [], orden: [] };
  app.leerEstado = () => ({ estado: app.estado, alDia: app.alDia, soloLectura: app.soloLectura });
  app.guardar = async (siguiente) => {
    app.orden.push('guardar');
    app.guardados.push(clon(siguiente));
    const r = respuesta(siguiente);
    if (r && r.ok) app.estado = siguiente;
    return r;
  };
  return app;
}

console.log('\n═══ 1. EL CONTENIDO DE UNA VERSIÓN ═══\n');
{
  const e = base(); const antes = clon(e);
  const c = contenidoDeVersion(e, 'ins');
  eq(c.formato, FORMATO_CONTENIDO_VERSION, 'formato 1');
  eq(c.horario.id, 'ins', 'es la foto del horario pedido');
  eq(c.bloques.map((b) => b.id), ['b-mates', 'b-lengua'], 'con SOLO sus bloques');
  eq(c.excepciones.map((x) => x.id), ['x-mod'], 'sus excepciones (la que nombra uno de sus bloques); ni el día libre de todos ni la de otro horario');
  eq(c.actividadesUsadas.map((a) => a.id).sort(), ['act-lengua', 'act-mates'], 'y las actividades que usa, ni una más');
  eq(c.horario.campoNuevo, 'se conserva', 'lo que esta versión de la app no conoce se copia tal cual (Entrega A)');
  ok(contenidoLegible(c), 'el contenido se reconoce como legible');
  eq(e, antes, 'no cambia lo que recibe');
  c.bloques[0].inicio = '23:00';
  eq(e.bloques[0].inicio, '08:00', 'y es una copia: cambiarla no toca el horario');
  ok(contenidoDeVersion(e, 'no-existe') === null && contenidoDeVersion(null, 'ins') === null && contenidoDeVersion(e, '') === null, 'sin horario o sin datos, null');
  ok(!contenidoLegible({ formato: 2, horario: { id: 'ins' }, bloques: [], excepciones: [], actividadesUsadas: [] }), 'un formato posterior no se da por legible');
  ok(!contenidoLegible({ formato: 1, horario: { id: 'ins' }, bloques: [{ horarioId: 'otro' }], excepciones: [], actividadesUsadas: [] }), 'ni uno con bloques de otro horario');
  eq(nombrePropuesto('2026-11-29'), 'Versión del 29 de noviembre', 'el nombre propuesto: «Versión del 29 de noviembre»');
  eq(nombrePropuesto('2026-02-31'), 'Versión', 'con una fecha que no existe, «Versión»');
  const h1 = await huellaDeContenido(c); const h2 = await huellaDeContenido(clon(c));
  ok(typeof h1 === 'string' && h1.length === 64 && h1 === h2, 'la huella es SHA-256 y no depende de la copia');
}

console.log('\n═══ 2. GUARDAR UNA VERSIÓN MANUAL ═══\n');
const d = crearDoble(); const w = nuevoEscritor(d);
const app = crearApp(base());
let v1Id;
{
  const r = await guardarVersionManual({ escritor: w, leerEstado: app.leerEstado, horarioId: 'ins', nombre: '  Antes del examen  ', hoy: HOY });
  eq(r.resultado, 'guardada', '«Guardar una versión» queda confirmada');
  eq(r.texto, 'Versión guardada.', 'y lo dice solo entonces');
  const ops = d.operaciones();
  eq(ops.length, 1, 'una sola operación en el historial');
  const v = ops[0].version; v1Id = v.id;
  eq([v.motivo, v.nombre], ['manual', 'Antes del examen'], 'manual, con su nombre (sin espacios sobrantes)');
  eq(v.resumen.horarioId, 'ins', 'identificable: dice de qué horario es');
  eq(v.contenido, contenidoDeVersion(app.estado, 'ins'), 'su contenido es lo confirmado del horario');
  ok(typeof v.huella === 'string' && v.huella.length === 64, 'con huella');
  ok(Object.keys(d.filas).length === 0 && [...d.filas.keys()].every((k) => k.startsWith(`${U}|${PREFIJO_HISTORIAL_VERSIONES}`)), 'escribe solo en horarioVersiones:<aparato>');
  eq(app.guardados.length, 0, 'guardar una versión no escribe el horario');

  const igual = await guardarVersionManual({ escritor: w, leerEstado: app.leerEstado, horarioId: 'ins', nombre: 'Otra', hoy: HOY });
  eq(igual.resultado, 'igual', 'una igual no se repite');
  ok(/Ya tienes una versión igual: «Antes del examen»/.test(igual.texto), `y se dice cuál: ${igual.texto}`);
  eq(d.operaciones().length, 1, 'y no se escribe nada');

  const vacio = await guardarVersionManual({ escritor: w, leerEstado: () => ({ ...app.leerEstado(), estado: { ...app.estado, bloques: app.estado.bloques.filter((b) => b.id !== 'b-lengua') } }), horarioId: 'ins', nombre: '', hoy: HOY });
  eq(vacio.resultado, 'guardada', 'otra distinta se guarda');
  eq(d.operaciones()[1].version.nombre, 'Versión del 30 de noviembre', 'sin nombre, el propuesto');

  const n0 = d.operaciones().length;
  const noDia = await guardarVersionManual({ escritor: w, leerEstado: () => ({ ...app.leerEstado(), alDia: false }), horarioId: 'aca', hoy: HOY });
  eq([noDia.resultado, noDia.texto], ['no_aplicada', TEXTOS_VERSIONES.no_al_dia], 'con un cambio sin llegar a la cuenta, no se guarda (capturaría algo no confirmado)');
  const ro = await guardarVersionManual({ escritor: w, leerEstado: () => ({ ...app.leerEstado(), soloLectura: true }), horarioId: 'aca', hoy: HOY });
  eq(ro.resultado, 'no_aplicada', 'en solo lectura, tampoco');
  const arc = await guardarVersionManual({ escritor: w, leerEstado: app.leerEstado, horarioId: 'arc', hoy: HOY });
  ok(arc.resultado === 'no_aplicada' && /archivado/.test(arc.texto), 'un archivado no guarda versiones (`docs/19` §6.5)');
  const noEx = await guardarVersionManual({ escritor: w, leerEstado: app.leerEstado, horarioId: 'zzz', hoy: HOY });
  eq(noEx.resultado, 'no_aplicada', 'un horario que no existe, tampoco');
  d.fallosLeerTodas.n = 1;
  const sinLeer = await guardarVersionManual({ escritor: w, leerEstado: app.leerEstado, horarioId: 'aca', hoy: HOY });
  eq([sinLeer.resultado, sinLeer.texto], ['no_aplicada', TEXTOS_VERSIONES.sin_cargar], 'sin poder leer el historial, no se guarda');
  eq(d.operaciones().length, n0, 'ninguno de esos escribe nada');

  d.directivas.push({ modo: 'perder-respuesta' });
  const perdida = await guardarVersionManual({ escritor: w, leerEstado: app.leerEstado, horarioId: 'aca', nombre: 'Academia 1', hoy: HOY });
  ok(perdida.resultado === 'confirmada' || perdida.resultado === 'guardada' || perdida.resultado === 'sin_confirmar', 'con la respuesta perdida, relee y decide');
  eq(perdida.resultado, 'guardada', 'y como sí llegó, queda confirmada (la relectura lo encuentra)');
  d.directivas.push({ modo: 'perder-peticion' });
  const n1 = d.operaciones().length;
  const sinConf = await guardarVersionManual({ escritor: w, leerEstado: () => ({ ...app.leerEstado(), estado: { ...app.estado, horarios: app.estado.horarios.map((h) => (h.id === 'aca' ? { ...h, nombre: 'Academia B' } : h)) } }), horarioId: 'aca', nombre: 'Academia 2', hoy: HOY });
  ok(['sin_confirmar', 'no_aplicada'].includes(sinConf.resultado) && d.operaciones().length === n1, `si la petición se pierde, no se da por hecha (${sinConf.resultado})`);
  if (sinConf.opId) {
    const re = await w.reintentar(sinConf.opId);
    eq(re.estado, 'confirmada', 'y al reintentar con el MISMO opId, entra una vez');
    eq(d.operaciones().filter((o) => o.opId === sinConf.opId).length, 1, 'sin duplicarse');
  } else ok(true, 'no quedó en memoria (no se llegó a enviar): nada que reintentar');
}

console.log('\n═══ 3. LAS VERSIONES DE UN HORARIO ═══\n');
{
  /* Una copia de conflicto (E1: el horarioTop entero) y una versión de otro horario no son versiones de Instituto. */
  await w.crearVersion({ contenido: base(), motivo: 'conflicto', nombre: 'copia de conflicto' });
  const lectura = await w.leer();
  const lista = versionesDelHorario(lectura.vista, 'ins');
  eq(lista.length, 2, 'Instituto tiene sus dos versiones');
  ok(lista.every((v) => v.contenido.horario.id === 'ins'), 'y solo las suyas: ni la de Academia ni la copia de conflicto');
  ok(lista[0].creadaEn >= lista[1].creadaEn, 'de la más nueva a la más antigua');
  ok(lista.every((v) => v.quien === 'tuya' && !v.automatica), 'las manuales dicen «tuya»');
  ok(/\d+ de noviembre de 2026, \d\d:\d\d/.test(lista[0].fecha), `con su fecha en palabras: ${lista[0].fecha}`);
  eq(versionesDelHorario(lectura.vista, 'aca').length >= 1, true, 'Academia tiene las suyas aparte');
  eq(versionesDelHorario(null, 'ins'), [], 'sin vista, ninguna');
  eq(estadoDelHistorial(lectura.vista), { legible: true, modificable: true, aviso: null }, 'el historial entero se puede cambiar');
  ok(versionIgual(lista, contenidoDeVersion(app.estado, 'ins')) !== null, 'versionIgual reconoce el contenido de una');
  ok(versionIgual(lista, contenidoDeVersion(app.estado, 'ins'), { automatica: true }) === null, 'pero una automática no se da por existente con una manual igual (`docs/19` §6.5)');
  eq(fechaDeVersion('nada'), '', 'una fecha ilegible no se inventa');
}

console.log('\n═══ 4. RECUPERAR UNA VERSIÓN ═══\n');
let copiaId;
{
  /* Lo de ahora: Instituto cambiado (otro nombre, sin Lengua, con Física y otra excepción). */
  app.estado = clon(base());
  app.estado.horarios[0].nombre = 'Instituto 2º';
  app.estado.bloques = app.estado.bloques.filter((b) => b.id !== 'b-lengua');
  app.estado.bloques.push({ id: 'b-fisica', horarioId: 'ins', columnaId: 'ins-c3', actividadId: null, titulo: 'Física', inicio: '10:00', fin: '11:00' });
  app.estado.excepciones.push({ id: 'x-fis', fecha: '2026-12-02', tipo: 'cancelado', bloqueId: 'b-fisica' });
  const antesDeRecuperar = contenidoDeVersion(app.estado, 'ins');
  const opsAntes = d.operaciones().length;
  const orden = [];
  const wSeguido = { leer: () => w.leer(), crearVersion: (x) => { orden.push(`copia:${x.motivo}`); return w.crearVersion(x); }, reintentar: (x) => w.reintentar(x) };
  const guardar = async (s) => { orden.push('guardar'); return app.guardar(s); };
  const r = await recuperarVersion({ escritor: wSeguido, leerEstado: app.leerEstado, guardar, horarioId: 'ins', versionId: v1Id, hoy: HOY, asignaturas: ASIGNATURAS });
  eq(r.resultado, 'recuperada', `recuperar queda hecho: ${r.texto}`);
  eq(orden, ['copia:restauracion', 'guardar'], '🚨 la copia automática va ANTES del guardado del horario');
  eq(app.guardados.length, 1, 'el horario se escribe UNA vez, por el guardado protegido');
  const ops = d.operaciones();
  eq(ops.length, opsAntes + 1, 'y la copia es UNA operación nueva en el historial');
  const copia = ops[ops.length - 1].version; copiaId = copia.id;
  eq(copia.motivo, 'restauracion', 'automática, de restauración');
  eq(copia.contenido, antesDeRecuperar, '🚨 la copia contiene el horario INMEDIATAMENTE anterior a recuperar');
  eq(copia.nombre, 'Antes de recuperar «Antes del examen»', 'y dice qué versión se recuperó');
  eq(copia.resumen.antesDeRecuperar, v1Id, 'también en su resumen (identifica la versión recuperada)');
  eq(r.copia, { id: copia.id, reutilizada: false }, 'el resultado nombra la copia');

  const nuevo = app.estado;
  const vRec = contenidoDeVersion(nuevo, 'ins');
  const v1 = ops.find((o) => o.opId === v1Id).version;
  eq(vRec.bloques, v1.contenido.bloques, 'Instituto vuelve a tener los bloques de la versión');
  eq(vRec.excepciones, v1.contenido.excepciones, 'y sus excepciones');
  eq(vRec.horario.nombre, 'Instituto', 'y su nombre');
  ok(vRec.horario.activo === true && vRec.horario.archivado === false && vRec.horario.creadoEn === '2026-09-01', 'sin cambiar su estado (activo, archivado) ni cuándo se creó');
  eq(nuevo.bloques.filter((b) => b.horarioId === 'aca'), base().bloques.filter((b) => b.horarioId === 'aca'), 'Academia, intacta');
  ok(nuevo.excepciones.some((x) => x.id === 'x-libre') && nuevo.excepciones.some((x) => x.id === 'x-aca'), 'el día libre de todos y la excepción de Academia, intactos');
  ok(!nuevo.excepciones.some((x) => x.id === 'x-fis') && !nuevo.bloques.some((b) => b.id === 'b-fisica'), 'lo de Instituto que la versión no tenía ya no está (no queda nada colgando)');
  eq(nuevo.futuroDesconocido, { algo: 1 }, 'lo que esta versión de la app no conoce, conservado');
  eq(nuevo.horarios.find((h) => h.id === 'arc'), base().horarios[2], 'el archivado, intacto');

  /* El historial sigue coherente: la recuperada sigue y la copia está arriba. */
  const lista = versionesDelHorario((await w.leer()).vista, 'ins');
  ok(lista.some((v) => v.id === v1Id), 'la versión recuperada sigue en la lista (recuperar no borra ni cambia ninguna)');
  eq(lista[0].id, copia.id, 'y la copia automática sale la primera, «automática»');
  eq(lista[0].quien, 'automática', '');
  eq(ops.filter((o) => o.tipo !== 'crear').length, 0, 'ninguna operación de eliminar ni de renombrar');

  /* Y la copia se puede recuperar a su vez: vuelve exactamente lo de antes (ida y vuelta). */
  const r2 = await recuperarVersion({ escritor: w, leerEstado: app.leerEstado, guardar: app.guardar, horarioId: 'ins', versionId: copia.id, hoy: HOY, asignaturas: ASIGNATURAS });
  eq(r2.resultado, 'recuperada', 'recuperar la copia también se puede');
  eq(contenidoDeVersion(app.estado, 'ins'), antesDeRecuperar, '…y deja el horario exactamente como estaba antes de la primera recuperación');
  ok(/Antes de recuperar «Antes de recuperar/.test(d.operaciones().at(-1).version.nombre), 'con su propia copia previa');
}

console.log('\n═══ 5. RECHAZOS: NI COPIA NI GUARDADO ═══\n');
{
  const lista = versionesDelHorario((await w.leer()).vista, 'ins');
  const listaAca = versionesDelHorario((await w.leer()).vista, 'aca');
  const intento = async (horarioId, versionId, extra = {}) => {
    const a = crearApp(extra.estado || clon(app.estado));
    const nOps = d.operaciones().length;
    const r = await recuperarVersion({ escritor: w, leerEstado: a.leerEstado, guardar: a.guardar, horarioId, versionId, hoy: HOY, asignaturas: ASIGNATURAS, ...extra.opts });
    return { r, guardados: a.guardados.length, ops: d.operaciones().length - nOps };
  };
  let x = await intento('ins', 'no-existe');
  ok(x.r.resultado === 'no_aplicada' && x.r.motivo === 'version_desconocida' && !x.guardados && !x.ops, 'una versión que no existe: rechazada, sin copia ni guardado');
  x = await intento('ins', listaAca[0].id);
  ok(x.r.motivo === 'version_desconocida' && !x.guardados && !x.ops, 'una versión de OTRO horario no está en la lista de este: rechazada');
  const ajena = recuperarVersionEnEstado(app.estado, 'ins', listaAca[0].id, [...lista, ...listaAca], { hoy: HOY });
  eq(ajena.motivo, 'version_ajena', 'y aunque se la pasaran, se reconoce como ajena (pertenencia de versión y horario)');
  ok(ajena.estado === app.estado, 'devolviendo el mismo estado, sin tocar');
  const arch = clon(app.estado); arch.horarios[0].archivado = true;
  x = await intento('ins', v1Id, { estado: arch });
  ok(x.r.motivo === 'archivado' && !x.guardados && !x.ops, 'un horario archivado no recupera versiones');
  const conAfectada = lista.map((v) => (v.id === v1Id ? { ...v, sinResolver: true } : v));
  eq(recuperarVersionEnEstado(app.estado, 'ins', v1Id, conAfectada, { hoy: HOY }).motivo, 'version_afectada', 'una versión sin resolver: solo Ver');
  const ilegible = lista.map((v) => (v.id === v1Id ? { ...v, contenido: { formato: 2 } } : v));
  eq(recuperarVersionEnEstado(app.estado, 'ins', v1Id, ilegible, { hoy: HOY }).motivo, 'version_ilegible', 'una versión de un formato posterior no se recupera');
  /* La que ya es igual: Instituto está ahora como la copia de la ida y vuelta. */
  const igual = lista.find((v) => textoDelContenido(v.contenido) === textoDelContenido(contenidoDeVersion(app.estado, 'ins')));
  x = await intento('ins', igual.id);
  ok(x.r.motivo === 'ya_es_asi' && !x.guardados && !x.ops, 'recuperar la que ya es igual no copia ni escribe nada');
  eq(recuperarVersionEnEstado(app.estado, 'ins', v1Id, lista, { hoy: 'mal' }).motivo, 'datos', 'sin una fecha de hoy que existe, nada');
  eq(recuperarVersionEnEstado(app.estado, 'zzz', v1Id, lista, { hoy: HOY }).motivo, 'no_existe', 'ni con un horario que no existe');
  const ids = clon(app.estado); ids.bloques.push({ id: 'b-lengua', horarioId: 'aca', columnaId: 'aca-c2', inicio: '20:00', fin: '21:00', titulo: 'x' });
  eq(recuperarVersionEnEstado(ids, 'ins', v1Id, lista, { hoy: HOY }).motivo, 'ids_repetidos', 'si una clase de la versión es ahora de otro horario, no se pisa');

  /* 🚨 N-1: una versión con la que Instituto coincidiría con Academia (lunes 17:30) no se recupera si cuenta en la agenda. */
  const choca = clon(base()); choca.bloques.push({ id: 'b-tarde', horarioId: 'ins', columnaId: 'ins-c1', titulo: 'Tutoría', inicio: '17:30', fin: '18:30' });
  const vChoca = { id: 'v-choca', motivo: 'manual', nombre: 'Con tutoría', contenido: contenidoDeVersion(choca, 'ins'), resumen: { horarioId: 'ins' } };
  const n1 = recuperarVersionEnEstado(base(), 'ins', 'v-choca', [vChoca], { hoy: HOY, asignaturas: ASIGNATURAS });
  ok(n1.motivo === 'coincide' && n1.coincidencias.length > 0 && n1.estado !== null, `🚨 N-1 — con coincidencias nuevas, bloqueado antes de escribir (${n1.coincidencias.length})`);
  eq(n1.texto, TEXTOS_RECUPERAR.coincide, 'y lo dice');
  const desact = base(); desact.horarios[0].activo = false;
  ok(recuperarVersionEnEstado(desact, 'ins', 'v-choca', [vChoca], { hoy: HOY }).aplicado, 'un desactivado sí se puede recuperar (no coincide con nada hasta activarlo, y Activar lo comprobará)');
  const yaChocaba = clon(choca); const vOtra = { ...vChoca, id: 'v-otra', contenido: contenidoDeVersion((() => { const s = clon(choca); s.horarios[0].nombre = 'Otro nombre'; return s; })(), 'ins') };
  ok(recuperarVersionEnEstado(yaChocaba, 'ins', 'v-otra', [vOtra], { hoy: HOY }).aplicado, 'una coincidencia que YA estaba no bloquea (solo las nuevas, como al activar)');
  const congelado = clon(base());
  recuperarVersionEnEstado(congelado, 'ins', 'v-choca', [vChoca], { hoy: HOY });
  eq(congelado, base(), 'la función pura no cambia lo que recibe');
}

console.log('\n═══ 6. FALLOS: NADA A MEDIAS ═══\n');
{
  const lista = () => w.leer().then((r) => versionesDelHorario(r.vista, 'ins'));
  const cambiado = () => { const s = clon(base()); s.horarios[0].nombre = `Instituto ${Math.random()}`; return s; };
  /* La copia no se puede guardar: no se recupera nada. */
  let a = crearApp(cambiado()); let nOps = d.operaciones().length;
  d.directivas.push({ modo: 'error-definitivo' });
  let r = await recuperarVersion({ escritor: w, leerEstado: a.leerEstado, guardar: a.guardar, horarioId: 'ins', versionId: v1Id, hoy: HOY });
  ok(r.resultado === 'copia_no' && a.guardados.length === 0 && d.operaciones().length === nOps, '🚨 si la copia no se guarda, no se recupera nada (y no se escribe nada)');
  ok(r.texto.startsWith(TEXTOS_VERSIONES.copia_no), `y lo dice: ${r.texto}`);
  /* La copia no se puede confirmar (la petición se pierde): tampoco. */
  a = crearApp(cambiado()); nOps = d.operaciones().length;
  d.directivas.push({ modo: 'perder-peticion' }); d.directivas.push({ modo: 'perder-peticion' });
  r = await recuperarVersion({ escritor: w, leerEstado: a.leerEstado, guardar: a.guardar, horarioId: 'ins', versionId: v1Id, hoy: HOY });
  ok(r.resultado === 'copia_no' && a.guardados.length === 0, `si la copia no se puede confirmar, tampoco (${r.copia && r.copia.estado})`);
  d.directivas.length = 0;
  /* El historial no se puede leer: nada. */
  a = crearApp(cambiado()); d.fallosLeerTodas.n = 1;
  r = await recuperarVersion({ escritor: w, leerEstado: a.leerEstado, guardar: a.guardar, horarioId: 'ins', versionId: v1Id, hoy: HOY });
  ok(r.texto === TEXTOS_VERSIONES.sin_cargar && a.guardados.length === 0, 'sin poder leer el historial, nada');
  /* Sin estar al día o en solo lectura: nada, y ni se lee. */
  a = crearApp(cambiado(), { alDia: false });
  r = await recuperarVersion({ escritor: w, leerEstado: a.leerEstado, guardar: a.guardar, horarioId: 'ins', versionId: v1Id, hoy: HOY });
  ok(r.texto === TEXTOS_VERSIONES.no_al_dia && a.guardados.length === 0, 'con un cambio sin llegar a la cuenta, no se recupera (la copia no sería lo confirmado)');
  a = crearApp(cambiado(), { soloLectura: true });
  r = await recuperarVersion({ escritor: w, leerEstado: a.leerEstado, guardar: a.guardar, horarioId: 'ins', versionId: v1Id, hoy: HOY });
  ok(r.texto === TEXTOS_VERSIONES.solo_lectura && a.guardados.length === 0, 'en solo lectura, tampoco');
  /* El guardado protegido no llega: el horario sigue como estaba y la copia queda, inofensiva. */
  const antes = cambiado();
  a = crearApp(antes, { respuesta: () => ({ ok: false, error: { message: 'Tu cambio del horario no se ha podido guardar.' } }) });
  nOps = d.operaciones().length;
  r = await recuperarVersion({ escritor: w, leerEstado: a.leerEstado, guardar: a.guardar, horarioId: 'ins', versionId: v1Id, hoy: HOY });
  ok(r.resultado === 'no_guardada' && a.estado === antes, '🚨 si el guardado del horario falla, el horario sigue como estaba (no hay escritura parcial)');
  ok(d.operaciones().length === nOps + 1 && r.copia && !r.copia.reutilizada, 'y la copia queda guardada: una versión de más, inofensiva (`docs/19` §18.7)');
  ok(/tu horario sigue como estaba/.test(r.texto), 'y se dice');
  /* Pendiente (sin conexión al guardar el horario): no se dice «recuperada». */
  a = crearApp(cambiado(), { respuesta: () => ({ ok: false, pendiente: true, error: { message: 'Tu cambio del horario todavía no ha llegado a tu cuenta.' } }) });
  r = await recuperarVersion({ escritor: w, leerEstado: a.leerEstado, guardar: a.guardar, horarioId: 'ins', versionId: v1Id, hoy: HOY });
  ok(r.resultado === 'pendiente' && !/Recuperada/.test(r.texto) && /Recuperada/.test(r.hecho), 'pendiente: se dice que no ha llegado; «Recuperada» se guarda para cuando llegue');
  /* El horario cambia mientras se guarda la copia: no se recupera. */
  const s0 = cambiado(); const s1 = cambiado(); let lecturas = 0;
  a = crearApp(s0); const leerEstado = () => { lecturas += 1; return { estado: lecturas === 1 ? s0 : s1, alDia: true, soloLectura: false }; };
  r = await recuperarVersion({ escritor: w, leerEstado, guardar: a.guardar, horarioId: 'ins', versionId: v1Id, hoy: HOY });
  ok(r.texto === TEXTOS_VERSIONES.cambio_mientras && a.guardados.length === 0, 'si el horario cambia mientras se guarda la copia, no se recupera (la copia ya no sería lo inmediatamente anterior)');
  /* El guardado lanza: tampoco queda a medias. */
  a = crearApp(cambiado()); a.guardar = async () => { throw new Error('caído'); };
  r = await recuperarVersion({ escritor: w, leerEstado: a.leerEstado, guardar: a.guardar, horarioId: 'ins', versionId: v1Id, hoy: HOY });
  eq(r.resultado, 'no_guardada', 'si el guardado lanza, «no guardada», sin romper');
  /* Ya había una copia automática igual a lo de ahora: se reutiliza (no se repite). */
  const ahora = cambiado(); a = crearApp(ahora);
  await w.crearVersion({ contenido: contenidoDeVersion(ahora, 'ins'), motivo: 'restauracion', nombre: 'copia previa', resumen: { horarioId: 'ins' }, huella: await huellaDeContenido(contenidoDeVersion(ahora, 'ins')) });
  nOps = d.operaciones().length;
  r = await recuperarVersion({ escritor: w, leerEstado: a.leerEstado, guardar: a.guardar, horarioId: 'ins', versionId: v1Id, hoy: HOY });
  ok(r.resultado === 'recuperada' && r.copia.reutilizada && d.operaciones().length === nOps, 'con una automática igual ya guardada, no se repite y se recupera');
  void lista;
}

console.log('\n═══ 7. INTEGRIDAD DEL HORARIO RECUPERADO ═══\n');
{
  const lista = versionesDelHorario((await w.leer()).vista, 'ins');
  const v1 = lista.find((v) => v.id === v1Id);
  const destino = clon(base()); destino.bloques = destino.bloques.filter((b) => b.horarioId !== 'ins');
  const r = recuperarVersionEnEstado(destino, 'ins', v1Id, lista, { hoy: HOY, asignaturas: ASIGNATURAS });
  ok(r.aplicado, 'recuperar sobre un Instituto vaciado');
  let iguales = 0;
  for (let i = 0; i < 14; i++) {
    const f = new Date(Date.UTC(2026, 10, 30 + i)).toISOString().slice(0, 10);
    const a = JSON.stringify(resolverDia(r.estado, f, { asignaturas: ASIGNATURAS }));
    const b = JSON.stringify(resolverDia(base(), f, { asignaturas: ASIGNATURAS }));
    if (a === b) iguales += 1;
  }
  eq(iguales, 14, 'en catorce días, `resolverDia` da lo mismo que con el horario de la versión');
  const norm = normalizarHorarioTop(r.estado);
  ok(norm.bloques.length === base().bloques.length && new Set(norm.bloques.map((b) => b.id)).size === norm.bloques.length, 'sin bloques repetidos ni perdidos');
  const sinAct = clon(destino); sinAct.actividades = sinAct.actividades.filter((x) => x.id !== 'act-lengua');
  const r2 = recuperarVersionEnEstado(sinAct, 'ins', v1Id, lista, { hoy: HOY });
  ok(r2.estado.actividades.some((x) => x.id === 'act-lengua'), 'una actividad borrada que la versión usa se rehace (`actividadesUsadas`)');
  eq(r2.estado.actividades.filter((x) => x.id === 'act-mates').length, 1, 'y las que existen no se duplican ni se cambian');
  const sem = semanaDeLaVersion(v1.contenido, { asignaturas: ASIGNATURAS });
  eq([sem.dias[0].clases.map((c) => c.titulo), sem.dias[1].clases.map((c) => c.titulo)], [['Matemáticas'], ['Lengua']], 'la semana de la versión, en solo lectura: Matemáticas el lunes, Lengua el martes');
  eq(semanaDeLaVersion({ formato: 2 }), null, 'una ilegible no pinta una semana inventada');
  const resumen = resumenDeRecuperacion(contenidoDeVersion(base(), 'ins'), contenidoDeVersion(destino, 'ins'), v1);
  ok(/Ahora tiene 2 clases; con esta versión tendrá 0 clases/.test(resumen.cambio) && /se guardará una copia de tu horario actual/.test(resumen.copia), 'la confirmación dice qué cambia y que antes se guarda una copia');
  eq(nombreDeCopiaPrevia({ nombre: 'X' }), 'Antes de recuperar «X»', 'el nombre de la copia previa');
}

console.log('\n═══ 8. HISTORIAL INCOMPLETO O DE UN FORMATO NUEVO ═══\n');
{
  const d2 = crearDoble(); const w2 = nuevoEscritor(d2);
  const a = crearApp(base());
  await guardarVersionManual({ escritor: w2, leerEstado: a.leerEstado, horarioId: 'ins', nombre: 'Una', hoy: HOY });
  const vid = d2.operaciones()[0].opId;
  d2.filas.set(`${U}|horarioVersiones:roto`, { formato: 1, aparato: 'roto', operaciones: 'mal' });
  const vista = (await w2.leer()).vista;
  eq(estadoDelHistorial(vista), { legible: true, modificable: false, aviso: 'incompleto' }, 'con una fila que no se entiende, el historial es incompleto: solo Ver');
  const n0 = d2.operaciones().length;
  const cambiado = clon(base()); cambiado.horarios[0].nombre = 'Otro';
  const b = crearApp(cambiado);
  const g = await guardarVersionManual({ escritor: w2, leerEstado: b.leerEstado, horarioId: 'ins', nombre: 'Dos', hoy: HOY });
  const r = await recuperarVersion({ escritor: w2, leerEstado: b.leerEstado, guardar: b.guardar, horarioId: 'ins', versionId: vid, hoy: HOY });
  ok(g.resultado === 'no_aplicada' && r.resultado === 'no_aplicada' && b.guardados.length === 0 && d2.operaciones().length === n0, 'ni se guarda ni se recupera, y no se escribe nada');
  ok(/incompleto/.test(r.texto), `y se dice: ${r.texto}`);
  d2.filas.delete(`${U}|horarioVersiones:roto`);
  d2.filas.set(`${U}|horarioVersiones:futuro`, { formato: 2, aparato: 'futuro', operaciones: [] });
  eq(estadoDelHistorial((await w2.leer()).vista).aviso, 'formato_nuevo', 'una fila de un formato posterior: solo lectura');
  const r2 = await recuperarVersion({ escritor: w2, leerEstado: b.leerEstado, guardar: b.guardar, horarioId: 'ins', versionId: vid, hoy: HOY });
  ok(r2.resultado === 'no_aplicada' && /más nueva/.test(r2.texto) && b.guardados.length === 0, 'y no se recupera');
}

console.log('\n═══ 9. LO QUE NO SE TOCA ═══\n');
{
  const LIB = sinComentarios(leer('src/lib/versionesHorario.js'));
  const VISTA = sinComentarios(leer('src/views/VersionesHorarioView.jsx'));
  const MIS = sinComentarios(leer('src/views/MisHorariosView.jsx'));
  const APP = sinComentarios(leer('src/App.jsx'));
  for (const [nombre, src] of [['versionesHorario.js', LIB], ['VersionesHorarioView.jsx', VISTA]]) {
    ok(!/saveData|supabase|localStorage|fetch\(/.test(src), `${nombre}: ni saveData, ni Supabase, ni el aparato, ni la red`);
    ok(!/horarioBorradores|papelera|eliminarConPapelera/.test(src), `${nombre}: ni borradores ni papelera (C-92: aplazada hasta E1-P)`);
    ok(!/\bchoques\b|categorias|horario\.vista|diasOcultos/.test(src), `${nombre}: ni \`choques\`, ni categorías, ni \`vista\``);
    ok(!/#[0-9a-fA-F]{6}\b/.test(src), `${nombre}: ni un hex suelto`);
  }
  /* 🔄 Funciones finales (2026-11-30) — renombrar y eliminar ya existen: la lógica los pide AL escritor del historial
     (`renombrarVersionManual`, `eliminarVersionManual`, que solo aceptan versiones tuyas) y la pantalla solo llama a la
     lógica. La comprobación se da la vuelta, sin aflojarla: ningún otro camino. */
  ok(/escritor\.renombrarVersionManual\(versionId, n\)/.test(LIB) && /escritor\.eliminarVersionManual\(versionId, \{ confirmado: true \}\)/.test(LIB) && !/eliminarVersionManual|renombrarVersionManual/.test(VISTA),
    'renombrar y eliminar van por el escritor del historial desde la lógica; la pantalla no lo llama directamente (regla 8: lo que se pinta hace algo)');
  ok(/guardar=\{\(estado\) => onCambiar\(estado\)\}/.test(MIS), 'el horario recuperado se guarda por el `onCambiar` de siempre (escritor protegido)');
  ok(/crearEscritorDeVersiones\(\{ transporte: transporteDeVersiones, usuario: uidUser \}\)/.test(APP), 'App usa el escritor del historial que ya existía, con su transporte');
  ok(/historial=\{historialDeVersiones\(\)\}/.test(APP), 'y se lo da a Mis horarios');
  ok(/motivo: 'restauracion'/.test(LIB) && /motivo: 'manual'/.test(LIB), 'las manuales con `manual`, la copia previa con `restauracion` (motivos del historial)');
  const HV = sinComentarios(leer('src/lib/historialVersiones.js'));
  ok(/export const MOTIVOS_AUTOMATICOS = Object.freeze\(\['confirmacion', 'restauracion', 'migracion'\]\)/.test(HV), 'el historial no se ha tocado: los mismos motivos automáticos');
  const ESC = leer('src/lib/escritorOperaciones.js');
  ok(!/versionesHorario/.test(ESC), 'el escritor protegido no se ha tocado para esto');
}

console.log(`\n${fallos === 0 ? '✅' : '❌'} ${n} comprobaciones, ${fallos} fallos`);
process.exit(fallos === 0 ? 0 : 1);
