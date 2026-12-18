// ============================================================================
// HORARIOS · FASE 3 · PASO 4 — LAS ACCIONES DE GESTIÓN DE «MIS HORARIOS»
//
// `src/lib/gestionHorarios.js`: Activar (con N-1), Desactivar, Archivar,
// Recuperar (desactivado) y Duplicar (copia desactivada), puras. `docs/20` §7.3
// y §10.3, `docs/03` C-92 (puntos 4, 5, 6 y 7).
//
// La referencia de «la agenda» es el motor de siempre: `resolverDia` (lo que
// sale cada día) y `conflictosDelDia` (lo que coincide), recorridos día a día.
//
// PASO 5 (sección 10): `crearHorarioNuevo`, la creación de siempre
// (`crearDesdePlantilla`) con el horario desactivado (C-92 punto 4).
// ============================================================================

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ACCIONES_DE_GESTION, TEXTOS_RECHAZO, accionPermitida, aplicarAccionDeGestion, textoDeHecho, crearHorarioNuevo,
  crearCopiaDeHorario, horariosParaCopiar,
} from '../src/lib/gestionHorarios.js';
import { crearDesdePlantilla, PLANTILLAS_HORARIO } from '../src/lib/horarioEditor.js';
import { activarHorarioComprobado } from '../src/lib/activarHorario.js';
import { accionesDeEstado, estadoDeHorario, horariosQueCuentan, ESTADOS_HORARIO } from '../src/lib/estadosHorario.js';
import { resolverDia, conflictosDelDia, normalizarHorarioTop } from '../src/lib/horario.js';
import { addDays } from '../src/lib/helpers.js';

let n = 0; let fallos = 0;
const ok = (c, m) => { n += 1; if (c) console.log(`  ✓ ${m}`); else { fallos += 1; console.log(`  ✗ ${m}`); } };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), `${m} — esperado ${JSON.stringify(b)}, salió ${JSON.stringify(a)}`);

const RAIZ = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const leer = (rel) => readFileSync(join(RAIZ, rel), 'utf8');
const sinComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const congelarHondo = (v) => { if (v && typeof v === 'object') { Object.values(v).forEach(congelarHondo); Object.freeze(v); } return v; };
const copia = (v) => JSON.parse(JSON.stringify(v));

const HOY = '2026-11-30'; // lunes
const DIAS = [1, 2, 3, 4, 5, 6, 7];
const SEMANAS = 4;
const fechas = Array.from({ length: SEMANAS * 7 }, (_, i) => addDays(HOY, i));

/** Un horario con una columna y una fila por día de la semana. */
const horario = (hid, nombre, extra = {}) => ({
  id: hid, nombre, activo: true, archivado: false,
  columnas: DIAS.map((d) => ({ id: `${hid}-c${d}`, dia: d })),
  filas: [{ id: `${hid}-f1`, inicio: '08:00', fin: '09:00' }],
  ...extra,
});
/** Una clase en el día `d` (1 = lunes). */
const clase = (hid, id, d, inicio, fin, titulo, extra = {}) => ({ id, horarioId: hid, columnaId: `${hid}-c${d}`, filaId: `${hid}-f1`, inicio, fin, titulo, ...extra });

/* Instituto (activo): Inglés los martes de 17:00 a 18:00.
   Conservatorio (desactivado): Piano los martes de 17:30 a 18:30 → coincide con Inglés.
   Libre (desactivado): Guitarra los jueves de 20:00 a 21:00 → no coincide con nada.
   Interno (desactivado): dos actividades suyas, los miércoles, que se pisan.
   Antiguo (archivado): Coro los martes de 17:15 a 17:45 → coincidiría con Inglés si se activara. */
const base = () => ({
  horarios: [
    horario('ins', 'Instituto'),
    horario('con', 'Conservatorio', { activo: false }),
    horario('lib', 'Libre', { activo: false, desde: '2026-09-01', hasta: '2027-06-30', periodo: '2026/27', color: '#123456' }),
    horario('int', 'Interno', { activo: false }),
    horario('ant', 'Antiguo', { activo: false, archivado: true }),
  ],
  actividades: [{ id: 'act-ing', nombre: 'Inglés' }],
  bloques: [
    clase('ins', 'ins-ing', 2, '17:00', '18:00', 'Inglés', { actividadId: 'act-ing' }),
    clase('con', 'con-pia', 2, '17:30', '18:30', 'Piano'),
    clase('lib', 'lib-gui', 4, '20:00', '21:00', 'Guitarra', { actividadId: 'act-ing' }),
    clase('int', 'int-a', 3, '08:00', '09:00', 'Lectura'),
    clase('int', 'int-b', 3, '08:30', '09:30', 'Dibujo'),
    clase('ant', 'ant-cor', 2, '17:15', '17:45', 'Coro'),
  ],
  excepciones: [{ id: 'x-lib', horarioId: 'lib', fecha: '2026-12-03', tipo: 'cancelar' }],
});
const h = (estado, id) => estado.horarios.find((x) => x && x.id === id);
/** Lo que sale de ese horario en la agenda durante cuatro semanas. */
const enLaAgenda = (estado, hid) => fechas.reduce((s, f) => s + resolverDia(estado, f).filter((ev) => ev.horarioId === hid).length, 0);
/** La agenda entera de cuatro semanas (lo que sale y lo que coincide), para compararla. */
const laAgenda = (estado) => JSON.stringify(fechas.map((f) => [
  resolverDia(estado, f).map((ev) => [ev.horarioId, ev.bloqueId, ev.titulo, ev.inicio, ev.fin]),
  conflictosDelDia(estado, f).map(([a, b]) => [a.bloqueId, b.bloqueId]),
]));
/** El horario sin los campos que la acción cambia: lo que se tiene que conservar. */
const sinEstado = (x) => { const { activo, archivado, ...resto } = x; return resto; };

/* ═════════════════════════════════════════════════════════════════════════ */
console.log('\n── 1. Qué acción vale en cada estado (accionesDeEstado, paso 1) ──');
eq(ACCIONES_DE_GESTION, ['activar', 'desactivar', 'archivar', 'recuperar', 'duplicar'], 'las cinco acciones de gestión del encargo');
for (const e of ESTADOS_HORARIO.map((x) => x.id)) {
  const cat = accionesDeEstado(e);
  const delCatalogo = [cat.principal, ...cat.menu].map((a) => a.id);
  eq(ACCIONES_DE_GESTION.filter((a) => accionPermitida(e, a)), ACCIONES_DE_GESTION.filter((a) => delCatalogo.includes(a)),
    `${e}: se permite exactamente lo que dice accionesDeEstado`);
}
eq(['activar', 'desactivar', 'archivar', 'recuperar', 'duplicar'].map((a) => accionPermitida('archivado', a)), [false, false, false, true, true],
  '🚨 archivado: ni activar, ni desactivar, ni archivar otra vez; solo recuperar y duplicar');
ok(!accionPermitida('archivado', 'editar'), '🚨 archivado: tampoco editar');
eq(['activo', 'activo_no_vigente', 'activo_caducado'].map((e) => [accionPermitida(e, 'activar'), accionPermitida(e, 'recuperar'), accionPermitida(e, 'desactivar')]),
  [[false, false, true], [false, false, true], [false, false, true]], 'los tres activos: desactivar sí; activar y recuperar no');
eq([accionPermitida('desactivado', 'activar'), accionPermitida('desactivado', 'desactivar'), accionPermitida('desactivado', 'recuperar')], [true, false, false],
  'desactivado: activar sí; desactivar y recuperar no');
ok(!accionPermitida('eliminado', 'recuperar') && !accionPermitida(undefined, 'activar'), 'un estado que no existe no permite nada');

/* ═════════════════════════════════════════════════════════════════════════ */
console.log('\n── 2. Activar (N-1, paso 2) ──');
{
  const e = base();
  const r = aplicarAccionDeGestion(e, 'lib', 'activar', { hoy: HOY });
  ok(r.aplicado && r.motivo === '' && r.comprobacion && r.comprobacion.puedeActivar, '🚨 sin coincidencias nuevas, se activa');
  eq([h(r.estado, 'lib').activo, h(r.estado, 'lib').archivado], [true, false], '…queda activo y sin archivar');
  eq(r.estado.horarios.map((x) => x.id === 'lib' ? sinEstado(x) : x), e.horarios.map((x) => x.id === 'lib' ? sinEstado(x) : x), '…y no cambia nada más de ningún horario');
  ok(r.estado.bloques === e.bloques && r.estado.excepciones === e.excepciones, '…ni sus clases ni sus excepciones (las mismas)');
  eq(r.estado, activarHorarioComprobado(e, 'lib', { hoy: HOY }).estado, 'es EXACTAMENTE activarHorarioComprobado (no hay otro detector)');
  ok(enLaAgenda(e, 'lib') === 0 && enLaAgenda(r.estado, 'lib') > 0, '…y ahora sale en la agenda');
}
{
  const e = congelarHondo(base());
  const antes = copia(e);
  const r = aplicarAccionDeGestion(e, 'con', 'activar', { hoy: HOY });
  eq([r.aplicado, r.motivo], [false, 'coincide'], '🚨 una coincidencia NUEVA con otro horario lo bloquea');
  ok(r.estado === e && JSON.stringify(e) === JSON.stringify(antes), '…y el estado es el MISMO, sin tocar');
  ok(r.comprobacion.nuevas.length === 1 && r.comprobacion.nuevas[0].con === 'otro_horario', '…con la coincidencia que lo bloquea, para enseñarla');
  eq(r.comprobacion.frases, ['Conservatorio coincide con Instituto en 1 momento de la semana'], '…y la frase de docs/20 §10.3');
  ok(r.texto === TEXTOS_RECHAZO.coincide && !/igualmente/i.test(JSON.stringify(r)), '…sin ningún «activar igualmente»');
}
{
  const e = congelarHondo(base());
  const r = aplicarAccionDeGestion(e, 'int', 'activar', { hoy: HOY });
  eq([r.aplicado, r.motivo, r.estado === e], [false, 'coincide', true], '🚨 coincidencias INTERNAS nuevas también lo bloquean (C-92 punto 7)');
  ok(r.comprobacion.internas.length === 1 && /tiene actividades que coinciden entre sí/.test(r.comprobacion.frases.join(' ')),
    '…con su frase propia (C-92 punto 6)');
}
{
  // Ya coincidían Instituto y Academia (los dos activos) antes de activar Libre: no lo bloquea.
  const e = base();
  e.horarios.push(horario('aca', 'Academia'));
  e.bloques.push(clase('aca', 'aca-mat', 2, '17:30', '18:00', 'Matemáticas'));
  const r = aplicarAccionDeGestion(e, 'lib', 'activar', { hoy: HOY });
  ok(r.aplicado && r.comprobacion.existentes.length > 0 && r.comprobacion.nuevas.length === 0,
    '🚨 las coincidencias que YA existían se respetan: se informan y no bloquean');
  eq(conflictosDelDia(r.estado, '2026-12-01').length, conflictosDelDia(e, '2026-12-01').length, '…y siguen igual (ni se resuelven ni se esconden)');
}
{
  // Activo con fecha de empiezo más adelante: ya es activo, no se «activa» otra vez.
  const e = base();
  e.horarios.push(horario('fut', 'Futuro', { desde: '2027-01-10' }));
  eq(aplicarAccionDeGestion(e, 'fut', 'activar', { hoy: HOY }).motivo, 'no_permitida', 'uno «activo, todavía no vigente» no se activa otra vez');
  const arch = aplicarAccionDeGestion(e, 'ant', 'activar', { hoy: HOY });
  eq([arch.aplicado, arch.motivo, arch.estado === e], [false, 'no_permitida', true], '🚨 un archivado NO se activa directamente');
}

/* ═════════════════════════════════════════════════════════════════════════ */
console.log('\n── 3. Desactivar ──');
{
  const e = congelarHondo(base());
  const r = aplicarAccionDeGestion(e, 'ins', 'desactivar', { hoy: HOY });
  ok(r.aplicado && h(r.estado, 'ins').activo === false && h(r.estado, 'ins').archivado === false, 'activo → desactivado');
  eq(estadoDeHorario(h(r.estado, 'ins'), HOY).id, 'desactivado', '…y su estado lo dice');
  ok(enLaAgenda(e, 'ins') > 0 && enLaAgenda(r.estado, 'ins') === 0, '🚨 desaparece de la agenda (resolverDia, cuatro semanas)');
  ok(!horariosQueCuentan(r.estado, HOY).some((x) => x.id === 'ins'), '…y de los que cuentan hoy');
  eq(sinEstado(h(r.estado, 'ins')), sinEstado(h(e, 'ins')), '🚨 conserva su contenido y configuración (columnas, filas, nombre…)');
  ok(r.estado.bloques === e.bloques && r.estado.excepciones === e.excepciones, '…y sus clases y excepciones, sin eliminar nada');
  eq(r.estado.horarios.filter((x) => x.id !== 'ins'), e.horarios.filter((x) => x.id !== 'ins'), '…sin tocar los demás horarios');
  const otra = aplicarAccionDeGestion(r.estado, 'ins', 'desactivar', { hoy: HOY });
  eq([otra.aplicado, otra.motivo, otra.estado === r.estado], [false, 'no_permitida', true], 'desactivar uno ya desactivado se rechaza sin tocar nada');
  eq(aplicarAccionDeGestion(e, 'ant', 'desactivar', { hoy: HOY }).motivo, 'no_permitida', 'un archivado no se «desactiva»');
  const reac = aplicarAccionDeGestion(r.estado, 'ins', 'activar', { hoy: HOY });
  ok(reac.aplicado && enLaAgenda(reac.estado, 'ins') === enLaAgenda(e, 'ins'), '…y al activarlo otra vez vuelve entero a la agenda');
}

/* ═════════════════════════════════════════════════════════════════════════ */
console.log('\n── 4. Archivar ──');
{
  const e = congelarHondo(base());
  for (const id of ['ins', 'con']) {
    const r = aplicarAccionDeGestion(e, id, 'archivar', { hoy: HOY });
    ok(r.aplicado && h(r.estado, id).archivado === true && h(r.estado, id).activo === false, `${id === 'ins' ? 'activo' : 'desactivado'} → archivado`);
    eq(estadoDeHorario(h(r.estado, id), HOY).id, 'archivado', '…y su estado lo dice');
    ok(enLaAgenda(r.estado, id) === 0, '🚨 no sale en la agenda');
    const antes = normalizarHorarioTop(e);
    eq(sinEstado(h(r.estado, id)), sinEstado(h(antes, id)), '🚨 conserva sus datos para recuperarlo');
    eq(r.estado.bloques, antes.bloques, '…y todas las clases');
    eq(r.estado.excepciones, antes.excepciones, '…y las excepciones');
  }
  ok(enLaAgenda(e, 'ins') > 0, '(Instituto salía en la agenda antes de archivarlo)');
  const yaArch = aplicarAccionDeGestion(e, 'ant', 'archivar', { hoy: HOY });
  eq([yaArch.aplicado, yaArch.motivo, yaArch.estado === e], [false, 'no_permitida', true], 'archivar uno ya archivado se rechaza sin tocar nada');
}

/* ═════════════════════════════════════════════════════════════════════════ */
console.log('\n── 5. Recuperar (vuelve desactivado) ──');
{
  const e = congelarHondo(base());
  const r = aplicarAccionDeGestion(e, 'ant', 'recuperar', { hoy: HOY });
  ok(r.aplicado && h(r.estado, 'ant').activo === false && h(r.estado, 'ant').archivado === false, '🚨 archivado → DESACTIVADO');
  eq(estadoDeHorario(h(r.estado, 'ant'), HOY).id, 'desactivado', '…nunca activo: su estado es «desactivado»');
  eq(laAgenda(r.estado), laAgenda(e), '🚨 recuperar NO cambia la agenda (lo que sale y lo que coincide, cuatro semanas)');
  ok(enLaAgenda(r.estado, 'ant') === 0, '…ni lo pone en ella');
  eq(sinEstado(h(r.estado, 'ant')), sinEstado(h(e, 'ant')), '…y conserva todo lo suyo');
  ok(r.estado.bloques === e.bloques, '…y sus clases');
  const act = aplicarAccionDeGestion(r.estado, 'ant', 'activar', { hoy: HOY });
  eq([act.aplicado, act.motivo], [false, 'coincide'], '🚨 la comprobación N-1 llega al ACTIVARLO después: Coro coincide con Inglés y no se activa');
  // Un archivado guardado con `activo: true` (de antes de HT F4): tampoco vuelve activo.
  const raro = base();
  raro.horarios[4] = { ...raro.horarios[4], activo: true };
  const rr = aplicarAccionDeGestion(raro, 'ant', 'recuperar', { hoy: HOY });
  eq([h(rr.estado, 'ant').activo, h(rr.estado, 'ant').archivado], [false, false], '🚨 aunque estuviera guardado con «activo: true», vuelve desactivado');
  eq(laAgenda(rr.estado), laAgenda(raro), '…y tampoco cambia la agenda');
  eq(aplicarAccionDeGestion(e, 'ins', 'recuperar', { hoy: HOY }).motivo, 'no_permitida', 'un activo no se «recupera»');
  eq(aplicarAccionDeGestion(e, 'con', 'recuperar', { hoy: HOY }).motivo, 'no_permitida', 'un desactivado tampoco');
}

/* ═════════════════════════════════════════════════════════════════════════ */
console.log('\n── 6. Duplicar (copia desactivada e independiente) ──');
{
  for (const [id, cual] of [['ins', 'un activo'], ['con', 'un desactivado'], ['ant', 'un archivado'], ['lib', 'uno con fechas y excepciones']]) {
    const e = congelarHondo(base());
    const antes = normalizarHorarioTop(e);
    const r = aplicarAccionDeGestion(e, id, 'duplicar', { hoy: HOY });
    const original = h(r.estado, id);
    const c = r.horario;
    ok(r.aplicado && c && h(r.estado, c.id) === c, `duplicar ${cual}: hay una copia nueva`);
    eq([c.activo, c.archivado, estadoDeHorario(c, HOY).id], [false, false, 'desactivado'], '🚨 …que nace DESACTIVADA (C-92 punto 4)');
    eq([c.desde, c.hasta], ['', ''], '…sin fechas (docs/20 §7.3: «por defecto, sin fecha y desactivada»)');
    eq(c.nombre, `${h(antes, id).nombre} (copia)`, '…con el nombre «… (copia)»');
    eq(original, h(antes, id), '🚨 el original NO cambia');
    eq(r.estado.bloques.filter((b) => b.horarioId === id), antes.bloques.filter((b) => b.horarioId === id), '…ni sus clases');
    eq(r.estado.horarios.length, antes.horarios.length + 1, '…y no se pierde ni se cambia ningún otro horario');
    const idsAntes = new Set([...antes.horarios.map((x) => x.id), ...antes.horarios.flatMap((x) => [...x.columnas, ...x.filas].map((y) => y.id)), ...antes.bloques.map((b) => b.id)]);
    const idsCopia = [c.id, ...c.columnas.map((y) => y.id), ...c.filas.map((y) => y.id)];
    const bloquesCopia = r.estado.bloques.filter((b) => b.horarioId === c.id);
    ok([...idsCopia, ...bloquesCopia.map((b) => b.id)].every((x) => x && !idsAntes.has(x)), '🚨 ningún identificador compartido: horario, columnas, filas y clases con ids nuevos');
    ok(new Set([...idsCopia, ...bloquesCopia.map((b) => b.id)]).size === idsCopia.length + bloquesCopia.length, '…y distintos entre sí');
    eq(bloquesCopia.length, antes.bloques.filter((b) => b.horarioId === id).length, '…con todas sus clases copiadas');
    ok(bloquesCopia.every((b) => c.columnas.some((col) => col.id === b.columnaId) && (!b.filaId || c.filas.some((f) => f.id === b.filaId))),
      '🚨 …que apuntan a las columnas y filas DE LA COPIA, no a las del original');
    ok(bloquesCopia.every((b) => b.actividadId === (antes.bloques.find((x) => x.horarioId === id && x.titulo === b.titulo) || {}).actividadId),
      '…y comparten la actividad (el modelo de siempre: las actividades no se duplican)');
    eq(r.estado.actividades.length, antes.actividades.length, '…así que no se crean actividades nuevas');
    eq(r.estado.excepciones.filter((x) => x.horarioId === c.id).length, 0, '…y no se copian las excepciones (son de días del original)');
    ok(c.columnas.every((col, i) => col !== original.columnas[i]) && c.filas.every((f, i) => f !== original.filas[i]),
      '…ni comparte objetos con el original (independiente)');
    eq(laAgenda(r.estado), laAgenda(antes), '…y la agenda no cambia: la copia desactivada no sale');
  }
  const e = base();
  const r1 = aplicarAccionDeGestion(e, 'ins', 'duplicar', { hoy: HOY });
  const r2 = aplicarAccionDeGestion(r1.estado, 'ins', 'duplicar', { hoy: HOY });
  ok(r2.horario.id !== r1.horario.id && r2.estado.horarios.length === e.horarios.length + 2, 'duplicar dos veces da dos copias distintas');
  const act = aplicarAccionDeGestion(r1.estado, r1.horario.id, 'activar', { hoy: HOY });
  eq([act.aplicado, act.motivo], [false, 'coincide'], '🚨 activar la copia pasa por N-1: coincidiría con el original y no se activa');
}

/* ═════════════════════════════════════════════════════════════════════════ */
console.log('\n── 7. Rechazos: nada cambia ──');
{
  const e = congelarHondo(base());
  const antes = copia(e);
  const casos = [
    [[e, 'ins', 'borrar', { hoy: HOY }], 'accion_desconocida', 'una acción que no existe'],
    [[e, 'ins', 'editar', { hoy: HOY }], 'accion_desconocida', 'editar no es una acción de gestión (abre el editor)'],
    [[e, 'ins', 'desactivar', { hoy: '2026-02-30' }], 'datos', 'un día que no existe'],
    [[e, 'ins', 'desactivar', {}], 'datos', 'sin día'],
    [[e, 'nada', 'desactivar', { hoy: HOY }], 'no_existe', 'un horario que no está'],
    [[e, '', 'archivar', { hoy: HOY }], 'no_existe', 'un id vacío'],
    [[e, 5, 'archivar', { hoy: HOY }], 'no_existe', 'un id que no es texto'],
    [[e, 'ant', 'activar', { hoy: HOY }], 'no_permitida', 'activar un archivado'],
    [[e, 'con', 'activar', { hoy: HOY }], 'coincide', 'activar con una coincidencia nueva'],
  ];
  for (const [args, motivo, que] of casos) {
    const r = aplicarAccionDeGestion(...args);
    ok(!r.aplicado && r.motivo === motivo && r.estado === args[0] && typeof r.texto === 'string' && r.texto.length > 0,
      `${que} → «${motivo}», el MISMO estado y un texto`);
  }
  for (const raro of [null, undefined, [], 'x', 7]) {
    const r = aplicarAccionDeGestion(raro, 'ins', 'desactivar', { hoy: HOY });
    ok(!r.aplicado && r.motivo === 'datos' && r.estado === raro, `estado ${JSON.stringify(raro)} → rechazado, sin inventar nada`);
  }
  const sinLista = { bloques: [] };
  eq(aplicarAccionDeGestion(sinLista, 'ins', 'archivar', { hoy: HOY }).motivo, 'no_existe', 'un estado sin lista de horarios');
  for (const a of ACCIONES_DE_GESTION) aplicarAccionDeGestion(e, 'ins', a, { hoy: HOY });
  for (const a of ACCIONES_DE_GESTION) aplicarAccionDeGestion(e, 'ant', a, { hoy: HOY });
  ok(JSON.stringify(e) === JSON.stringify(antes), '🚨 ninguna acción, aplicada o no, cambia el estado que recibe (congelado, sin errores)');
  ok(Object.values(TEXTOS_RECHAZO).every((t) => !/[a-z]+_[a-z]+/.test(t)), 'los textos de rechazo no enseñan códigos');
}

/* ═════════════════════════════════════════════════════════════════════════ */
console.log('\n── 8. Las escrituras van por el camino protegido de siempre ──');
{
  const G = sinComentarios(leer('src/lib/gestionHorarios.js'));
  ok(!/supabase|sincronizacion|escritor|saveData|guardarHorario|snapshotAndSave|fetch\(|localStorage/.test(G),
    '🚨 gestionHorarios.js no escribe: ni saveData, ni el escritor, ni la red, ni el aparato');
  ok(/from '\.\/activarHorario'/.test(G) && /archivarHorario, duplicarHorario/.test(G) && /accionesDeEstado/.test(G),
    'reutiliza N-1 (activarHorario), archivarHorario, duplicarHorario y accionesDeEstado: ningún segundo sistema');
  ok(!/conflictosDelDia|seSolapan/.test(G), '…y no tiene un detector de coincidencias propio');
  const V = sinComentarios(leer('src/views/MisHorariosView.jsx'));
  ok(!/saveData|snapshotAndSave|escritorHorario|guardarOperacionProtegida|guardarHorario/.test(V), 'Mis horarios no llama a ningún guardado directamente');
  /* Paso 5 — dos sitios desde que se crea: las acciones de la tarjeta y «Crear un horario». Los dos entregan lo que
     calculó una función pura de gestionHorarios.js, y nada más. */
  /* 🔄 Paso 8 — y tres: el horario recuperado de una versión (calculado por `recuperarVersionEnEstado`, pura) entra por
     el MISMO `onCambiar` (la prop `guardar` de las versiones). */
  eq((V.match(/onCambiar\(/g) || []).length, 3, 'Mis horarios entrega el cambio en TRES sitios (acciones, crear desde el paso 5 y recuperar una versión desde el paso 8)…');
  ok(/onCambiar\(r\.estado\)/.test(V) && /aplicarAccionDeGestion\(horarioTop, horario\.id, accion/.test(V), '…lo de las acciones es lo que calculó aplicarAccionDeGestion');
  ok(/crearHorarioNuevo\(horarioTop, \{ \.\.\.campos, hoy \}\)/.test(V), '…y lo de crear, lo que calculó crearHorarioNuevo');
  ok(/if \(!r\.aplicado\) \{ setCreando\(false\); setAviso\(\{ tipo: 'error', texto: r\.texto \}\); return; \}/.test(V), '🚨 …y si no se pudo crear, vuelve antes de entregar nada');
  ok(/if \(!r\.aplicado\) \{[\s\S]*?return;\s*\}/.test(V), '🚨 …y si no se aplicó, vuelve antes de entregar nada');
  const A = leer('src/App.jsx');
  ok(/onCambiar=\{\(nuevo\) => snapshotAndSave\(\{ horarioTop: nuevo \}\)\}/.test(A.slice(A.indexOf("case 'mis_horarios'"))),
    '🚨 App.jsx: Mis horarios guarda por snapshotAndSave({ horarioTop }), el camino del editor (escritor protegido)');
  ok(/if \(parcheTocaHorario\(patch\) && horarioSoloLecturaRef\.current\) return Promise\.resolve\(NO_GUARDA_HORARIO\(\)\)/.test(A),
    '…que en solo lectura rechaza sin cambiar nada');
  ok(/if \(patch\.horarioTop\) \{ setHorarioTop\(patch\.horarioTop\); guardados\.push\(guardarHorario\(patch\.horarioTop/.test(A),
    '…y que manda el horario a su escritor protegido, no a saveData');
  ok(/if \(esClaveProtegidaDeHorario\(key\)\)/.test(leer('src/lib/supabase.js')), 'saveData sigue rechazando horarioTop (DEP-35)');
  const HV = sinComentarios(leer('src/views/HorarioView.jsx'));
  ok(!/archivarHorario\(estado, h\.id, false\)/.test(HV), '🚨 HorarioView ya no recupera ACTIVO un archivado («Restaurar», «Recuperar «X»»)');
  eq((HV.match(/aplicarAccionDeGestion\(estado, h\.id, 'recuperar', \{ hoy \}\)/g) || []).length, 2, '…los dos lo recuperan desactivado, con la misma función');
  ok(/if \(r\.aplicado\) onCambiar\(r\.estado\)/.test(HV), '…y solo escriben si se aplicó');
}

/* ═════════════════════════════════════════════════════════════════════════ */
console.log('\n── 9. Lo que se dice ──');
eq(textoDeHecho('activar', 'Libre'), '«Libre» está activo.', 'activar');
ok(/ya no sale en tu agenda/.test(textoDeHecho('desactivar', 'X')) && /Se guarda entero/.test(textoDeHecho('desactivar', 'X')), 'desactivar');
ok(/archivado: ya no sale en tu agenda/.test(textoDeHecho('archivar', 'X')), 'archivar');
ok(/recuperado desactivado/.test(textoDeHecho('recuperar', 'X')), 'recuperar dice que vuelve desactivado');
eq(textoDeHecho('duplicar', 'X', { copia: 'X (copia)' }), 'Se ha creado «X (copia)», desactivado.', 'duplicar dice cómo nace la copia');
ok(!/conflicto|choque|error/i.test([...Object.values(TEXTOS_RECHAZO), ...ACCIONES_DE_GESTION.map((a) => textoDeHecho(a, 'X', { copia: 'Y' }))].join(' ')),
  'ni «conflicto», ni «choque», ni «error» (docs/20 §10: «coincide»)');

/* ═════════════════════════════════════════════════════════════════════════ */
console.log('\n── 10. Paso 5: crear un horario nuevo (desactivado, independiente) ──');
{
  const antes = congelarHondo(base());
  const agendaAntes = laAgenda(antes);
  const r = crearHorarioNuevo(antes, { nombre: '  Academia  ', tipo: 'escolar', plantillaId: 'colegio', hoy: HOY });
  ok(r.aplicado === true && r.motivo === '', 'se crea');
  const n0 = r.horario;
  eq(r.estado.horarios.length, antes.horarios.length + 1, 'hay un horario más');
  ok(r.estado.horarios[r.estado.horarios.length - 1].id === n0.id, '…al final de la lista, y es el que devuelve');
  eq(n0.nombre, 'Academia', 'con su nombre (sin espacios de más)');
  ok(n0.activo === false && n0.archivado === false, '🚨 nace DESACTIVADO (ni activo ni archivado), C-92 punto 4');
  eq(estadoDeHorario(n0, HOY)?.id, 'desactivado', '…y su estado (paso 1) es «desactivado»');
  ok(!horariosQueCuentan(r.estado, HOY).some((x) => x.id === n0.id), '…así que no cuenta para la agenda');
  eq(enLaAgenda(r.estado, n0.id), 0, '🚨 no sale en la agenda (cuatro semanas)');
  eq(laAgenda(r.estado), agendaAntes, '🚨 la agenda entera (lo que sale y lo que coincide) no cambia');
  const ids = new Set(antes.horarios.map((x) => x.id));
  ok(!ids.has(n0.id) && typeof n0.id === 'string' && n0.id.length > 0, 'id nuevo, que no tenía ningún horario');
  const idsViejos = new Set([...antes.horarios.flatMap((x) => [...(x.columnas || []).map((c) => c.id), ...(x.filas || []).map((f) => f.id)]), ...antes.bloques.map((b) => b.id)]);
  ok(n0.columnas.length > 0 && n0.filas.length > 0, 'con las columnas y las filas de su plantilla');
  ok([...n0.columnas, ...n0.filas].every((x) => !idsViejos.has(x.id)), '🚨 sus columnas y filas tienen ids propios (no compartidos con otro horario)');
  eq(new Set([...n0.columnas, ...n0.filas].map((x) => x.id)).size, n0.columnas.length + n0.filas.length, '…y ninguno repetido');
  eq(r.estado.bloques.length, antes.bloques.length, 'no añade ninguna clase');
  eq(r.estado.bloques.filter((b) => b.horarioId === n0.id).length, 0, '…ni suya');
  /* crearDesdePlantilla devuelve el estado NORMALIZADO (como cada cambio del editor): se compara con el normalizado. */
  const N = normalizarHorarioTop(antes);
  eq(r.estado.excepciones, N.excepciones, 'las excepciones no cambian (salvo la normalización de siempre)');
  eq(r.estado.actividades, N.actividades, 'las actividades no cambian (ídem)');
  eq(r.estado.bloques, N.bloques, 'las clases no cambian (ídem)');
  for (const viejo of antes.horarios) eq(normalizarHorarioTop(r.estado).horarios.find((x) => x.id === viejo.id), normalizarHorarioTop(antes).horarios.find((x) => x.id === viejo.id), `«${viejo.nombre}» queda igual`);
  eq(laAgenda(antes), agendaAntes, 'lo que se le pasó no cambia (congelado)');

  const r2 = crearHorarioNuevo(r.estado, { nombre: 'Academia', hoy: HOY });
  ok(r2.aplicado && r2.horario.id !== n0.id, 'dos creaciones seguidas, dos ids distintos (aunque se llamen igual)');
  ok(r2.horario.columnas.every((c) => !n0.columnas.some((d) => d.id === c.id)), '…y columnas distintas');

  /* No es una segunda creación: es crearDesdePlantilla, con el estado cambiado y nada más. */
  const ref = crearDesdePlantilla(antes, { nombre: 'Academia', tipo: 'escolar', plantillaId: 'colegio', hoy: HOY }).horario;
  const forma = (x) => ({ ...x, id: '', columnas: x.columnas.map((c) => ({ ...c, id: '' })), filas: x.filas.map((f) => ({ ...f, id: '' })) });
  eq(forma({ ...n0, activo: true }), forma(ref), '🚨 es lo que da crearDesdePlantilla (la creación de Horario), salvo el estado');
  eq(Object.keys(n0).sort(), Object.keys(ref).sort(), 'ni un campo nuevo');
  for (const p of PLANTILLAS_HORARIO) {
    const x = crearHorarioNuevo(antes, { nombre: p.label, plantillaId: p.id, hoy: HOY });
    ok(x.aplicado && x.horario.activo === false && enLaAgenda(x.estado, x.horario.id) === 0, `plantilla «${p.label}»: desactivado y fuera de la agenda`);
  }
  const vacio = crearHorarioNuevo(undefined, { nombre: '', hoy: HOY });
  ok(vacio.aplicado && vacio.estado.horarios.length === 1 && vacio.horario.nombre.length > 0, 'el primero (sin horarios aún): se crea, con un nombre por defecto');
  ok(vacio.horario.activo === false, '…también desactivado');

  /* Después, activarlo pasa por N-1 como cualquier desactivado. */
  const act = aplicarAccionDeGestion(r.estado, n0.id, 'activar', { hoy: HOY });
  ok(act.aplicado && h(act.estado, n0.id).activo === true, 'se puede activar después (vacío: no coincide con nada)');
  ok(act.comprobacion && act.comprobacion.motivo !== 'coincide', '…y la activación pasó la comprobación N-1');

  /* Rechazos: nada cambia, mismo objeto. */
  const malos = [['sin fecha', antes, { nombre: 'X' }], ['fecha que no existe', antes, { nombre: 'X', hoy: '2026-02-30' }], ['estado que no es un objeto', [1, 2], { nombre: 'X', hoy: HOY }]];
  for (const [que, e, o] of malos) {
    const x = crearHorarioNuevo(e, o);
    ok(x.aplicado === false && x.estado === e && x.motivo === 'datos' && typeof x.texto === 'string' && /No se ha cambiado nada/.test(x.texto), `${que}: no se crea y devuelve el MISMO estado`);
  }
  eq(textoDeHecho('crear', 'Academia'), 'Se ha creado «Academia», desactivado: no sale en tu agenda hasta que lo actives.', 'lo que se dice al crear');
}

/* ═════════════════════════════════════════════════════════════════════════ */
console.log('\n── 11. F4-6: «Copiar uno de mis horarios» al crear (desactivado, sin fechas, el original intacto) ──');
{
  const antes = congelarHondo(base());
  const agendaAntes = laAgenda(antes);
  eq(horariosParaCopiar(antes).map((x) => x.id), ['ins', 'con', 'lib', 'int', 'ant'], 'se ofrecen todos, también el archivado (el curso pasado)');
  eq(horariosParaCopiar(antes)[0].nombre, 'Instituto', '…con su nombre');
  eq(horariosParaCopiar({ horarios: [null, 3, { id: '' }, { id: 'x', nombre: '' }] }).map((x) => x.id), ['x'], 'los datos raros no se ofrecen');
  eq(horariosParaCopiar(null), [], 'sin horarios, nada que copiar');

  const r = crearCopiaDeHorario(antes, { horarioId: 'lib', nombre: '  Curso 27/28  ', hoy: HOY });
  ok(r.aplicado === true && r.motivo === '', 'se copia');
  const c = r.horario;
  eq(c.nombre, 'Curso 27/28', 'con el nombre que puso (sin espacios de más)');
  ok(c.id !== 'lib' && c.columnas.every((x) => !/^lib-/.test(x.id)) && c.filas.every((x) => !/^lib-/.test(x.id)), 'ids nuevos para él, sus días y sus franjas');
  ok(c.activo === false && c.archivado === false, '🚨 nace DESACTIVADO (C-92 punto 4), aunque copie uno con fechas');
  ok(!c.desde && !c.hasta, '…y sin fechas (se ponen después, en «Cambiar nombre y fechas»)');
  eq(estadoDeHorario(c, HOY)?.id, 'desactivado', '…su estado es «desactivado»');
  eq(laAgenda(r.estado), agendaAntes, '🚨 la agenda entera no cambia (N-1: no introduce ninguna coincidencia)');
  eq(h(r.estado, 'lib'), h(normalizarHorarioTop(antes), 'lib'), '🚨 el original no se toca (la misma normalización que Duplicar)');
  eq(r.estado.bloques.filter((b) => b.horarioId === 'lib'), normalizarHorarioTop(antes).bloques.filter((b) => b.horarioId === 'lib'), '…ni sus clases');
  const suyas = r.estado.bloques.filter((b) => b.horarioId === c.id);
  ok(suyas.length === 1 && suyas[0].titulo === 'Guitarra' && suyas[0].actividadId === 'act-ing' && suyas[0].id !== 'lib-gui', 'copia sus actividades (ids nuevos, la misma actividad compartida)');
  ok(suyas.every((b) => c.columnas.some((x) => x.id === b.columnaId)), '…apuntando a los días de la copia');
  ok(!r.estado.excepciones.some((x) => x.horarioId === c.id), 'los días sueltos (excepciones) no se copian');
  eq(r.estado.horarios.length, antes.horarios.length + 1, 'un horario más');

  const sinNombre = crearCopiaDeHorario(antes, { horarioId: 'ant', nombre: '   ', hoy: HOY });
  ok(sinNombre.aplicado && sinNombre.horario.nombre === 'Antiguo (copia)', 'sin nombre, «X (copia)», como Duplicar');
  ok(sinNombre.horario.activo === false && sinNombre.horario.archivado === false, '…y la copia de uno ARCHIVADO también nace desactivada (no archivada)');
  eq(laAgenda(sinNombre.estado), agendaAntes, '…y tampoco cambia la agenda');
  const act = aplicarAccionDeGestion(sinNombre.estado, sinNombre.horario.id, 'activar', { hoy: HOY });
  ok(!act.aplicado && act.motivo === 'coincide', '🚨 activarla después pasa N-1: Coro coincidiría con Inglés y no se activa');

  for (const [que, e, o, motivo] of [
    ['sin fecha', antes, { horarioId: 'lib' }, 'datos'],
    ['fecha que no existe', antes, { horarioId: 'lib', hoy: '2026-02-30' }, 'datos'],
    ['estado que no es un objeto', [1], { horarioId: 'lib', hoy: HOY }, 'datos'],
    ['un horario que no existe', antes, { horarioId: 'nada', hoy: HOY }, 'no_existe'],
    ['sin horario', antes, { hoy: HOY }, 'no_existe'],
  ]) {
    const x = crearCopiaDeHorario(e, o);
    ok(x.aplicado === false && x.estado === e && x.motivo === motivo && /No se ha cambiado nada/.test(x.texto), `${que}: no se copia y devuelve el MISMO estado (${motivo})`);
  }
}

console.log(`\n${fallos ? `✗ ${fallos} fallos` : '✓ todo correcto'} (${n} comprobaciones)`);
process.exit(fallos ? 1 : 0);
