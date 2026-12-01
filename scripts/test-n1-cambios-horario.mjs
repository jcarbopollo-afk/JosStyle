// ---------------------------------------------------------------------------
// HORARIOS · FASE 3 · B-1 a B-4 — N-1 PARA CUALQUIER CAMBIO DEL HORARIO (encargo de Josué del 2026-11-30).
//
// La revisión de bloqueos del 2026-11-30 reprodujo que N-1 solo protegía el momento de ACTIVAR: en un horario ya activo,
// añadir, cambiar un día, editar todos los días, mover, «Ponerlo igualmente», «Copiar día · Sustituir», el plan de
// estudio o pegar un horario metían coincidencias nuevas en la agenda conjunta. Esta suite demuestra:
//   A. la regla (`comprobarCambio`, `src/lib/activarHorario.js`): nuevas, internas, existentes que no empeoran,
//      agravadas, fechas, un día, todos, mover, copiar día, el plan, pegar, forzar, sin escrituras a medias,
//      desactivados y archivados, lo de antes de hoy y lo de fuera de la vigencia;
//   B. que TODAS las rutas de escritura la pasan (el embudo de Horario, la red de App.jsx, recuperar una versión) y
//      que ninguna pantalla puede forzar;
//   C. B-2, B-3 y B-4: crear, pegar y duplicar dejan el horario DESACTIVADO, con su identidad y sus datos, fuera de la
//      agenda, y activarlo pasa por N-1;
//   D. que la activación (paso 2) sigue igual: la misma comparación, sin un segundo N-1.
// Todos los datos son DE PRUEBA, construidos aquí.
// ---------------------------------------------------------------------------
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { comprobarCambio, comprobarActivacion, TEXTOS_CAMBIO, lineaDeCoincidencia } from '../src/lib/activarHorario.js';
import { resolverDia, normalizarHorarioTop } from '../src/lib/horario.js';
import {
  crearBloqueRapido, editarBloque, moverBloque, duplicarBloque, duplicarDia, ALCANCES,
} from '../src/lib/horarioEditor.js';
import { aplicarPlan } from '../src/lib/planificador.js';
import { importarHorario, exportarHorario } from '../src/lib/horarioTop.js';
import { crearHorarioNuevo, aplicarAccionDeGestion } from '../src/lib/gestionHorarios.js';
import { guardarCiclo } from '../src/lib/horarioEstructura.js';
import { recuperarVersionEnEstado, contenidoDeVersion } from '../src/lib/versionesHorario.js';

let n = 0; let fallos = 0;
const ok = (c, m, detalle = '') => { n += 1; if (c) console.log(`  ✓ ${m}`); else { fallos += 1; console.log(`  ✗ ${m}${detalle ? ` — ${detalle}` : ''}`); } };
const seccion = (t) => console.log(`\n── ${t} ──`);
const clon = (x) => JSON.parse(JSON.stringify(x));

const HOY = '2026-11-30'; // lunes
const MARTES = '2026-12-01';
const col = (p) => [1, 2, 3, 4, 5, 6, 7].map((dia) => ({ id: `${p}${dia}`, dia, posicion: dia - 1, nombre: `D${dia}` }));
/* Instituto y Conservatorio, los dos activos. Lunes: Matemáticas 10–11 (Instituto) y Piano 17–18 (Conservatorio). */
const BASE = () => ({
  horarios: [
    { id: 'ins', nombre: 'Instituto', activo: true, archivado: false, columnas: col('i'), filas: [{ id: 'fi', inicio: '17:00', fin: '18:00', posicion: 0 }] },
    { id: 'con', nombre: 'Conservatorio', activo: true, archivado: false, columnas: col('c'), filas: [{ id: 'fc', inicio: '17:00', fin: '18:00', posicion: 0 }] },
  ],
  actividades: [],
  bloques: [
    { id: 'b-mat', horarioId: 'ins', columnaId: 'i1', filaId: 'fi', titulo: 'Matemáticas', inicio: '10:00', fin: '11:00' },
    { id: 'b-pia', horarioId: 'con', columnaId: 'c1', filaId: 'fc', titulo: 'Piano', inicio: '17:00', fin: '18:00' },
  ],
  excepciones: [],
  completadas: [],
});
/* Con una coincidencia YA guardada (histórica): Lenguaje 17:00–17:30 en Instituto, encima de Piano. */
const CON_HISTORICA = () => {
  const e = BASE();
  e.bloques.push({ id: 'b-len', horarioId: 'ins', columnaId: 'i1', filaId: 'fi', titulo: 'Lenguaje', inicio: '17:00', fin: '17:30' });
  return e;
};
const chk = (antes, despues) => comprobarCambio(antes, despues && despues.estado ? despues.estado : despues, { hoy: HOY });

seccion('A. La regla: antes contra después');
{
  /* 1. Externa nueva. */
  const e = BASE();
  const r = crearBloqueRapido(e, { horarioId: 'ins', columnaId: 'i1', filaId: 'fi', inicio: '17:00', fin: '18:00', texto: 'Inglés', hoy: HOY });
  ok(!r.error, 'el editor (que solo mira su día y su horario) deja añadir Inglés el lunes a las 17:00…');
  const c = chk(e, r);
  ok(c && c.puedeGuardar === false && c.motivo === 'coincide', '🚨 …pero N-1 lo bloquea: coincide con Piano, de OTRO horario activo');
  ok(c.nuevas.length === 1 && c.nuevas[0].con === 'otro_horario' && c.internas.length === 0, '…es una coincidencia externa, nueva, una vez por semana (un momento)');
  ok(c.lineas[0] === 'Piano · Conservatorio · lunes de 17:00 a 18:00', `…y dice con qué: «${c.lineas[0]}» (docs/20 §10.1)`);
  ok(c.mensaje.startsWith(TEXTOS_CAMBIO.una) && c.mensaje.endsWith(TEXTOS_CAMBIO.ayuda), '…con la frase y la salida');

  /* 2. Interna nueva. */
  const r2 = crearBloqueRapido(e, { horarioId: 'ins', columnaId: 'i1', inicio: '10:30', fin: '11:30', texto: 'Física', forzar: true, hoy: HOY });
  const c2 = chk(e, r2);
  ok(c2 && !c2.puedeGuardar && c2.internas.length === 1 && c2.internas[0].con === 'mismo_horario', '🚨 una coincidencia INTERNA nueva (Física encima de Matemáticas, del mismo horario) también se bloquea');

  /* 3. Existente que no empeora. */
  const h = CON_HISTORICA();
  ok(chk(BASE(), h).puedeGuardar === false, '(la histórica, al crearla, fue nueva: control)');
  const sinTocarla = crearBloqueRapido(h, { horarioId: 'ins', columnaId: 'i2', inicio: '12:00', fin: '13:00', texto: 'Historia', hoy: HOY });
  ok(chk(h, sinTocarla).puedeGuardar, 'con una coincidencia que YA estaba, otro cambio que no la toca se guarda (lo histórico no bloquea)');
  const renombrada = clon(h); renombrada.bloques.find((b) => b.id === 'b-len').titulo = 'Lengua';
  ok(chk(h, renombrada).puedeGuardar, '…cambiar el título de una de las dos no la vuelve nueva (es la misma pareja)');
  const acortada = editarBloque(h, 'b-len', { inicio: '17:00', fin: '17:15' }, { alcance: ALCANCES.TODOS, forzar: true });
  ok(chk(h, acortada).puedeGuardar, '…acortarla (se solapan menos minutos) no la empeora: se guarda');
  const juntas = clon(h); juntas.bloques.find((b) => b.id === 'b-len').inicio = '17:15'; juntas.bloques.find((b) => b.id === 'b-len').fin = '17:45';
  ok(chk(h, juntas).puedeGuardar, '…moverla dentro del mismo solape (30 min antes, 30 después) tampoco');

  /* 4. Existente que se agrava. */
  const alargada = editarBloque(h, 'b-len', { inicio: '17:00', fin: '18:00' }, { alcance: ALCANCES.TODOS, forzar: true });
  const ca = chk(h, alargada);
  ok(ca && !ca.puedeGuardar && ca.agravadas.length === 1 && ca.nuevas.length === 0, '🚨 alargar la coincidencia que ya estaba (30 → 60 minutos) se bloquea: está AGRAVADA');
  ok(ca.texto.startsWith(TEXTOS_CAMBIO.agravada), `…y lo dice así («${ca.texto.slice(0, 60)}…»)`);
  const otroDia = clon(h); otroDia.bloques.push({ id: 'b-len2', horarioId: 'ins', columnaId: 'i1', titulo: 'Lenguaje', inicio: '17:00', fin: '17:30' });
  ok(!chk(h, otroDia).puedeGuardar, '…y repetirla (una segunda Lenguaje a la misma hora) es una coincidencia nueva');

  /* 5. Modificación válida. */
  const libre = moverBloque(e, 'b-mat', { inicio: '12:00', fin: '13:00' });
  const cl = chk(e, libre);
  ok(cl && cl.puedeGuardar && cl.motivo === '' && cl.diasMirados > 0, 'mover Matemáticas a una hora libre se guarda (y se ha mirado de verdad)');
  const igual = clon(e); igual.completadas = [{ id: 'x', fecha: HOY }];
  const ci = chk(e, igual);
  ok(ci.puedeGuardar && ci.diasMirados === 0, 'lo que no cambia la agenda (lo completado, los avisos…) pasa sin mirar nada');

  /* 6. Fechas. */
  const futuro = BASE(); futuro.horarios[1].desde = '2027-03-01';
  futuro.bloques.push({ id: 'b-ing', horarioId: 'ins', columnaId: 'i1', titulo: 'Inglés', inicio: '17:00', fin: '18:00' });
  ok(chk({ ...futuro, bloques: futuro.bloques.filter((b) => b.id !== 'b-ing') }, futuro).puedeGuardar === false
    && chk({ ...futuro, bloques: futuro.bloques.filter((b) => b.id !== 'b-ing') }, futuro).nuevas.every((m) => m.primeraFecha >= '2027-03-01'),
    '…añadir Inglés hoy se bloquea por lo que coincidirá DESDE marzo (se mira la vigencia futura)');
  const adelanta = clon(futuro); adelanta.horarios[1].desde = '';
  const cf = chk(futuro, adelanta);
  ok(cf && !cf.puedeGuardar, '🚨 adelantar el «desde» de Conservatorio (que empezaba en marzo) a hoy mete sus coincidencias: se bloquea');
  const conClase = BASE(); conClase.bloques.push({ id: 'b-ing', horarioId: 'ins', columnaId: 'i1', titulo: 'Inglés', inicio: '17:00', fin: '18:00' });
  conClase.horarios[1].hasta = '2026-11-29'; // Conservatorio terminó ayer: hoy no coincide
  const alarga = clon(conClase); alarga.horarios[1].hasta = '2027-06-30';
  ok(chk(conClase, alarga).puedeGuardar === false, '🚨 retrasar el «hasta» (alargar la vigencia) mete coincidencias que ya no existían: se bloquea');
  const ciclo = clon(e); const cicloNuevo = guardarCiclo(ciclo, 'con', { semanas: 1, ancla: '' });
  ok(chk(e, cicloNuevo).puedeGuardar, 'guardar el ciclo de semanas sin cambiar la agenda se guarda (control del ciclo)');

  /* 7. Un solo día. */
  const unDia = editarBloque(e, 'b-mat', { inicio: '17:00', fin: '18:00' }, { alcance: ALCANCES.SOLO_ESTE_DIA, fecha: HOY });
  const cd = chk(e, unDia);
  ok(cd && !cd.puedeGuardar && cd.nuevas.length === 1 && cd.nuevas[0].soloEseDia, '🚨 «Cambiar solo este día» (una excepción) encima de Piano se bloquea');
  ok(/el 30\/11/.test(cd.lineas[0]), `…y dice qué día («${cd.lineas[0]}»)`);
  const otroLunes = editarBloque(e, 'b-mat', { inicio: '12:00', fin: '13:00' }, { alcance: ALCANCES.SOLO_ESTE_DIA, fecha: HOY });
  ok(chk(e, otroLunes).puedeGuardar, '…y a una hora libre, se guarda');

  /* 8. Todos los días. */
  ok(!chk(e, editarBloque(e, 'b-mat', { inicio: '17:00', fin: '18:00' }, { alcance: ALCANCES.TODOS })).puedeGuardar, '🚨 editar Matemáticas «todos los días» a las 17:00 se bloquea');

  /* 9. Mover. */
  ok(!chk(e, moverBloque(e, 'b-mat', { inicio: '17:00', fin: '18:00' })).puedeGuardar, '🚨 mover Matemáticas a las 17:00 se bloquea');
  ok(!chk(e, duplicarBloque(e, 'b-mat', { columnaId: 'i1', inicio: '17:00', hoy: HOY })).puedeGuardar, '🚨 duplicarla a las 17:00 del lunes, también');

  /* 10. Copiar día con sustitución. */
  const conMartes = BASE(); conMartes.bloques.push({ id: 'b-lun', horarioId: 'ins', columnaId: 'i2', titulo: 'Lengua', inicio: '17:00', fin: '18:00' });
  const sust = duplicarDia(conMartes, 'ins', 'i2', 'i1', { hoy: HOY, forzar: true });
  ok(!sust.error && !chk(conMartes, sust).puedeGuardar, '🚨 «Copiar día · Sustituir» (martes → lunes, Lengua 17:00 encima de Piano) se bloquea');

  /* 11. «Ponlo en mi horario». */
  const plan = aplicarPlan(e, [{ tipo: 'CREAR_BLOQUE_ESTUDIO', fecha: HOY, inicio: '17:00', fin: '18:00', texto: 'Estudio' }], { confirmado: true, horarioId: 'ins', columnaId: 'i1', hoy: HOY });
  ok(!chk(e, plan).puedeGuardar, '🚨 «Ponlo en mi horario» (el plan de estudio) encima de Piano se bloquea');
  /* 14. Varias sesiones: todas o ninguna (el plan escribe UNA vez, con todas). */
  let d = e;
  d = aplicarPlan(d, [{ tipo: 'CREAR_BLOQUE_ESTUDIO', fecha: MARTES, inicio: '12:00', fin: '13:00', texto: 'Estudio' }], { confirmado: true, horarioId: 'ins', columnaId: 'i2', hoy: HOY }).estado;
  d = aplicarPlan(d, [{ tipo: 'CREAR_BLOQUE_ESTUDIO', fecha: HOY, inicio: '17:00', fin: '18:00', texto: 'Estudio' }], { confirmado: true, horarioId: 'ins', columnaId: 'i1', hoy: HOY }).estado;
  ok(!chk(e, d).puedeGuardar, '🚨 un plan con una sesión libre y otra que coincide se rechaza ENTERO: no se queda la buena sola');

  /* 12. Pegar. */
  const pkg = clon(exportarHorario(e));
  pkg.datos.horarios = []; pkg.datos.actividades = []; pkg.datos.excepciones = [];
  pkg.datos.bloques = [{ id: 'b-q', horarioId: 'ins', columnaId: 'i1', titulo: 'Química', inicio: '17:00', fin: '18:00' }];
  const pegado = importarHorario(e, pkg);
  ok(!pegado.error && !chk(e, pegado).puedeGuardar, '🚨 pegar un horario copiado que mete una clase en Instituto (activo) encima de Piano se bloquea');

  /* 13. Forzar. */
  const forzado = crearBloqueRapido(e, { horarioId: 'ins', columnaId: 'i1', inicio: '10:00', fin: '11:00', texto: 'Física', forzar: true, hoy: HOY });
  ok(!forzado.error && !chk(e, forzado).puedeGuardar, '🚨 lo que «forzar» deja pasar en el editor lo para N-1: no hay forma de forzar una coincidencia');

  /* 14. Sin escrituras a medias: la comprobación no cambia nada de lo que recibe. */
  const a0 = BASE(); const d0 = moverBloque(a0, 'b-mat', { inicio: '17:00', fin: '18:00' }).estado;
  const fa = JSON.stringify(a0); const fd = JSON.stringify(d0);
  comprobarCambio(a0, d0, { hoy: HOY });
  ok(JSON.stringify(a0) === fa && JSON.stringify(d0) === fd, 'comprobar no cambia ni el antes ni el después (es pura)');
  ok(comprobarCambio(null, d0, { hoy: HOY }) === null && comprobarCambio(a0, 'x', { hoy: HOY }) === null && comprobarCambio(a0, d0, { hoy: '2026-13-40' }) === null,
    'sin estados que sean objetos o sin un «hoy» que exista, devuelve null (y quien llama lo trata como un NO)');

  /* 15. Desactivados y archivados. */
  const des = BASE(); des.horarios[0].activo = false;
  const desR = crearBloqueRapido(des, { horarioId: 'ins', columnaId: 'i1', inicio: '17:00', fin: '18:00', texto: 'Inglés', hoy: HOY });
  ok(chk(des, desR).puedeGuardar, 'en un horario DESACTIVADO se puede rellenar (no está en la agenda: no coincide con nada)…');
  const act = aplicarAccionDeGestion(desR.estado, 'ins', 'activar', { hoy: HOY });
  ok(!act.aplicado && act.motivo === 'coincide', '🚨 …y al ACTIVARLO, N-1 lo para');
  const arc = BASE(); arc.horarios[0].activo = false; arc.horarios[0].archivado = true;
  ok(chk(arc, crearBloqueRapido(arc, { horarioId: 'ins', columnaId: 'i1', inicio: '17:00', fin: '18:00', texto: 'Inglés', hoy: HOY })).puedeGuardar,
    'en un ARCHIVADO tampoco cuenta (no está en la agenda)');
  const desactivar = aplicarAccionDeGestion(h, 'con', 'desactivar', { hoy: HOY });
  ok(desactivar.aplicado && chk(h, desactivar).puedeGuardar, 'desactivar (quita de la agenda) nunca se bloquea');

  /* 16. Antes de hoy y fuera de la vigencia. */
  const pasado = editarBloque(e, 'b-mat', { inicio: '17:00', fin: '18:00' }, { alcance: ALCANCES.SOLO_ESTE_DIA, fecha: '2026-11-23' });
  ok(chk(e, pasado).puedeGuardar, 'un cambio de un día ANTERIOR a hoy no se mira: lo pasado no se puede introducir ya');
  const vigencia = BASE(); vigencia.horarios[0].hasta = '2026-11-29';
  ok(chk(vigencia, crearBloqueRapido(vigencia, { horarioId: 'ins', columnaId: 'i1', inicio: '17:00', fin: '18:00', texto: 'Inglés', hoy: HOY })).puedeGuardar,
    'en un horario cuya vigencia ya terminó, lo añadido no sale en la agenda: no coincide');
  const vigFutura = BASE(); vigFutura.horarios[0].desde = '2027-01-11';
  const cvf = chk(vigFutura, crearBloqueRapido(vigFutura, { horarioId: 'ins', columnaId: 'i1', inicio: '17:00', fin: '18:00', texto: 'Inglés', hoy: HOY }));
  ok(cvf && !cvf.puedeGuardar && cvf.nuevas[0].primeraFecha >= '2027-01-11', '…pero si empieza más adelante, se mira desde que empieza (y se bloquea)');
}

seccion('B. Todas las rutas de escritura pasan N-1, y nadie fuerza');
const sinComentarios = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');
const leer = (r) => sinComentarios(readFileSync(join(process.cwd(), r), 'utf8'));
const H = leer('src/views/HorarioView.jsx');
const A = leer('src/App.jsx');
{
  ok(/onCambiarConAsignatura: onCambiarConAsignaturaSinComprobar = null,/.test(H) && /onCambiar: onCambiarSinComprobar, onCrearHorario: onCrearHorarioSinComprobar,/.test(H),
    '🛡 HorarioView recibe las tres salidas de escritura con otro nombre: dentro, `onCambiar`, `onCrearHorario` y `onCambiarConAsignatura` son el embudo');
  const usos = (nombre) => (H.match(new RegExp(`\\b${nombre}\\b`, 'g')) || []).length;
  ok(usos('onCambiarSinComprobar') === 2 && usos('onCrearHorarioSinComprobar') === 2 && usos('onCambiarConAsignaturaSinComprobar') === 2,
    `🛡 …y las de verdad solo se usan para envolverlas (${usos('onCambiarSinComprobar')}, ${usos('onCrearHorarioSinComprobar')}, ${usos('onCambiarConAsignaturaSinComprobar')})`);
  ok(/const c = comprobarCambio\(estado, nuevo, \{ hoy, asignaturas \}\);/.test(H) && /if \(!rechazo\.puedeGuardar\) \{ setCoincidencia\(rechazo\); return \{ error: rechazo\.mensaje, coincidencia: rechazo \}; \}/.test(H),
    '🛡 el embudo comprueba ANTES de llamar a App.jsx y, si no puede guardar, no llama');
  ok(/const rechazo = c \? c : \{ puedeGuardar: false/.test(H), '🛡 …y si no se puede comprobar, es un NO');
  ok(/const onCambiar = conPuerta\(onCambiarSinComprobar\);/.test(H) && /const onCrearHorario = conPuerta\(onCrearHorarioSinComprobar\);/.test(H) && /const onCambiarConAsignatura = conPuerta\(onCambiarConAsignaturaSinComprobar\);/.test(H),
    '🛡 las tres pasan por la misma puerta');
  ok(/const aplicar = \(nuevo\) => \{ if \(soloLectura\) return SIN_GUARDAR; return onCambiar\(nuevo\); \};/.test(H), '🛡 `aplicar` (franjas, ciclo, pegar, archivar, eliminar, duplicar…) devuelve lo que diga la puerta');
  ok(/if \(g\.error\) return \{ \.\.\.r, estado, error: g\.error, coincidencia: g\.coincidencia, conflictos: null \};/.test(H), '🛡 `aplicarResultado` (añadir, un día, todos, mover, duplicar, copiar día) devuelve el rechazo con el estado de ANTES');
  ok(/const g = onCambiar\(d\);\s*return g\.error \? g : \{ error: null \};/.test(H), '🛡 el plan de estudio: todas las sesiones en una escritura, por la puerta');
  ok(/const g = onCambiar\(r\.estado\);\s*if \(g && g\.error\) \{ setAviso\(\{ fallo: g\.error \}\); return; \}/.test(H), '🛡 pegar un horario: por la puerta, y si no, no se pega nada');
  /* Nadie fuerza desde la pantalla. */
  const todasLasVistas = [];
  const recorrer = (dir) => { for (const f of readdirSync(dir)) { const p = join(dir, f); if (statSync(p).isDirectory()) recorrer(p); else if (/\.(js|jsx)$/.test(f)) todasLasVistas.push([p.slice(process.cwd().length + 1), sinComentarios(readFileSync(p, 'utf8'))]); } };
  recorrer(join(process.cwd(), 'src/views')); recorrer(join(process.cwd(), 'src/components'));
  ok(!todasLasVistas.some(([, s]) => /Ponerlo igualmente/.test(s)), '🚨 «Ponerlo igualmente» no está en ninguna pantalla');
  const llamadas = todasLasVistas.flatMap(([p, s]) => [...s.matchAll(/(crearBloqueRapido|moverBloque|duplicarBloque|moverSeleccion|aplicarImportacion)\(([^)]*)\)/g)].map((m) => [p, m[0]]));
  ok(llamadas.length >= 3 && llamadas.every(([, c]) => !/forzar/.test(c)), `🚨 ninguna pantalla pasa \`forzar\` a añadir, mover ni duplicar (${llamadas.length} llamadas)`);
  ok(/editarBloque\(estado, id, cambios, \{ \.\.\.opciones, forzar: false \}\)/.test(H), '🚨 …y editar lo pone a `false` aunque se lo pasaran');
  ok(!/crear\(texto, true\)/.test(H) && /const crear = \(nombre\) => \{\s*const r = onCrear\(nombre \|\| texto\);/.test(H), '🚨 el panel de añadir ya no tiene forma de pedir forzar');
  /* La red de App.jsx. */
  ok(/const snapshotAndSave = \(patch, \{ automatico = false \} = \{\}\) => \{\s*if \(parcheTocaHorario\(patch\) && horarioSoloLecturaRef\.current\) return Promise\.resolve\(NO_GUARDA_HORARIO\(\)\);\s*if \(patch\.horarioTop\) \{ const no = rechazoDeN1\(horarioTop, patch\.horarioTop\); if \(no\) return Promise\.resolve\(no\); \}/.test(A),
    '🛡 App.jsx: `snapshotAndSave` comprueba N-1 antes de tocar NADA de la llamada (ni el Deshacer, ni las otras claves)');
  ok(/if \(horarioSoloLecturaRef\.current\) return Promise\.resolve\(NO_GUARDA_HORARIO\(\)\);\s*\{ const no = rechazoDeN1\(horarioTop, horario\); if \(no\) return Promise\.resolve\(no\); \}/.test(A),
    '🛡 …y `guardarOperacionProtegida` (editar con una asignatura nueva, borrar una asignatura, recuperar una copia apartada), también');
  ok(/return c && c\.puedeGuardar \? null : NO_GUARDA_COINCIDE\(c\);/.test(A), '🛡 …y sin poder comprobar, no guarda');
  const guardarH = A.split('\n').filter((l) => /guardarHorario\(/.test(l));
  /* 🔄 Deshacer con N-1 (2026-11-30) — Deshacer ya no escribe la foto del paso a ciegas: escribe lo que decide
     `planDeshacerHorario` a partir de ella (la foto tal cual si todo pasa N-1, o solo las partes que pasan). Lo vigilado
     sigue: por el escritor protegido y solo si el paso tocó el horario (no en solo lectura). */
  ok(guardarH.length === 2 && guardarH.some((l) => /if \(patch\.horarioTop\) \{ setHorarioTop\(patch\.horarioTop\); guardados\.push\(guardarHorario/.test(l)) && guardarH.some((l) => /if \(tocaHorario\) \{ const h = planHorario\.estado; setHorarioTop\(h\); guardarHorario\(h\); \}/.test(l)) && /planDeshacerHorario\(horarioTop, ultimoPaso\.horarioTop,/.test(A),
    `🛡 solo hay dos \`guardarHorario\`: el de \`snapshotAndSave\` (tras la red) y el de Deshacer (${guardarH.length})`);
  const ops = A.split('\n').filter((l) => /w\.guardarOperacion\(\{/.test(l) || /return w\.guardarOperacion\(/.test(l));
  ok(ops.length === 2, `🛡 solo hay dos \`guardarOperacion\`: el de la operación protegida (tras la red) y el de deshacer una operación (${ops.length})`);
  /* Recuperar una versión usa la MISMA regla. */
  const V = leer('src/lib/versionesHorario.js');
  ok(/const cambio = comprobarCambio\(estado, siguiente, \{ hoy, asignaturas \}\);/.test(V) && !/comprobarActivacion/.test(V), '🛡 recuperar una versión usa `comprobarCambio`: no hay un segundo N-1');
  const ver = (() => {
    const choca = BASE(); choca.bloques.find((b) => b.id === 'b-mat').inicio = '17:00'; choca.bloques.find((b) => b.id === 'b-mat').fin = '18:00';
    const v = { id: 'v1', motivo: 'manual', nombre: 'v', contenido: contenidoDeVersion(choca, 'ins'), resumen: { horarioId: 'ins' } };
    return recuperarVersionEnEstado(BASE(), 'ins', 'v1', [v], { hoy: HOY });
  })();
  ok(ver.motivo === 'coincide' && ver.coincidencias.length === 1, '🚨 …y una versión que pondría Matemáticas encima de Piano no se recupera');
}

seccion('C. B-2, B-3 y B-4: crear, pegar y duplicar, desactivados');
{
  /* B-2 · crear desde Horario = crear desde Mis horarios. */
  ok(/onCrear=\{crearDesdeHorario\}/.test(H) && (H.match(/onCrear=\{crearDesdeHorario\}/g) || []).length === 2, 'B-2 · las DOS entradas de Horario («Crear mi primer horario» y «Otro horario») usan `crearDesdeHorario`');
  ok(/const r = crearHorarioNuevo\(estado, \{ \.\.\.datos, hoy \}\);/.test(H) && !/crearDesdePlantilla\(/.test(H), 'B-2 · …que es `crearHorarioNuevo` (la de Mis horarios): ninguna pantalla llama ya a `crearDesdePlantilla`');
  ok(/const g = onCrearHorario\(r\.estado\);\s*if \(g\.error\) return g;/.test(H), 'B-2 · …por la puerta, y si no se guarda, el formulario sigue abierto y no se abre nada');
  const e = BASE();
  const nuevo = crearHorarioNuevo(e, { nombre: 'Tenis', hoy: HOY });
  const h = normalizarHorarioTop(nuevo.estado).horarios.find((x) => x.id === nuevo.horario.id);
  ok(nuevo.aplicado && h.activo === false && h.archivado === false, 'B-2 · el horario nuevo nace DESACTIVADO');
  ok(!['ins', 'con'].includes(h.id) && h.columnas.every((c) => !e.horarios.some((x) => x.columnas.some((y) => y.id === c.id))), 'B-2 · …con su propia identidad (ids nuevos, también sus días)');
  ok(JSON.stringify(normalizarHorarioTop(nuevo.estado).horarios.filter((x) => x.id !== h.id)) === JSON.stringify(normalizarHorarioTop(e).horarios), 'B-2 · …y los demás horarios, intactos');
  const relleno = crearBloqueRapido(nuevo.estado, { horarioId: h.id, columnaId: h.columnas.find((c) => c.dia === 1).id, inicio: '17:00', fin: '18:00', texto: 'Tenis', hoy: HOY });
  ok(!resolverDia(relleno.estado, HOY).some((x) => x.titulo === 'Tenis'), 'B-2 · …no sale en la agenda aunque se rellene');
  ok(chk(e, relleno).puedeGuardar && aplicarAccionDeGestion(relleno.estado, h.id, 'activar', { hoy: HOY }).motivo === 'coincide', 'B-2 · …y activarlo pasa por N-1 (Tenis coincidiría con Piano: no se activa)');
  ok(crearHorarioNuevo(e, { nombre: 'x', hoy: 'mal' }).aplicado === false, 'B-2 · sin fecha válida no se crea nada (el formulario dice por qué)');
  ok(/setError\(r && r\.error \? r\.error : ''\)/.test(H), 'B-2 · el formulario de crear enseña el error que le devuelvan');

  /* B-3 · pegar. */
  const origen = BASE();
  const pkg = clon(exportarHorario(origen));
  const fuente = JSON.stringify(origen);
  const destino = { horarios: [], bloques: [], actividades: [], excepciones: [] };
  const pegado = importarHorario(destino, pkg);
  const hs = normalizarHorarioTop(pegado.estado).horarios;
  ok(!pegado.error && hs.length === 2 && hs.every((x) => x.activo === false), 'B-3 · lo pegado entra DESACTIVADO aunque el texto lo traiga activo');
  ok(normalizarHorarioTop(pegado.estado).bloques.length === 2 && hs[0].columnas.length === 7 && hs[0].filas.length === 1 && hs.map((x) => x.nombre).join() === 'Instituto,Conservatorio',
    'B-3 · …con todos sus datos y su estructura (clases, días, franjas, nombres)');
  ok(!resolverDia(pegado.estado, HOY).length, 'B-3 · …y no mete nada en la agenda conjunta');
  ok(JSON.stringify(origen) === fuente, 'B-3 · pegarlo no cambia el horario de origen');
  const yaEstaba = importarHorario(origen, pkg);
  ok(normalizarHorarioTop(yaEstaba.estado).horarios.every((x) => x.activo === true), 'B-3 · pegar uno que ya existe (mismos ids) no cambia el que hay: ni lo duplica ni lo desactiva');
  const sustituido = importarHorario(origen, pkg, { modo: 'sustituir' });
  ok(normalizarHorarioTop(sustituido.estado).horarios.every((x) => x.activo === false), 'B-3 · el modo «sustituir» (ninguna pantalla lo usa) tampoco lo incorpora activo');
  const activarPegado = aplicarAccionDeGestion({ ...pegado.estado }, 'ins', 'activar', { hoy: HOY });
  ok(activarPegado.aplicado, 'B-3 · activar el pegado pasa por N-1 (solo, no coincide con nada: se activa)…');
  ok(aplicarAccionDeGestion(activarPegado.estado, 'con', 'activar', { hoy: HOY }).aplicado, '…y el segundo, que no coincide con el primero, también');
  const pegadoSobreOrigen = clon(pkg); pegadoSobreOrigen.datos.horarios = pegadoSobreOrigen.datos.horarios.map((x) => ({ ...x, id: `${x.id}-2`, columnas: x.columnas.map((c) => ({ ...c, id: `${c.id}-2` })) }));
  pegadoSobreOrigen.datos.bloques = pegadoSobreOrigen.datos.bloques.map((b) => ({ ...b, id: `${b.id}-2`, horarioId: `${b.horarioId}-2`, columnaId: `${b.columnaId}-2` }));
  const conCopia = importarHorario(origen, pegadoSobreOrigen);
  ok(chk(origen, conCopia).puedeGuardar, 'B-3 · una copia de lo que ya tienes se pega (desactivada, no coincide con nada)…');
  ok(aplicarAccionDeGestion(conCopia.estado, 'ins-2', 'activar', { hoy: HOY }).motivo === 'coincide', '🚨 B-3 · …y activarla, encima del original, lo para N-1');

  /* B-4 · duplicar para otro curso = Duplicar de Mis horarios. */
  ok(!/duplicarHorario\(/.test(H) && (H.match(/aplicarAccionDeGestion\(estado, (horario\.id|h\.id), 'duplicar', \{ hoy \}\)/g) || []).length === 2,
    'B-4 · «Duplicar para otro curso» y el «Duplicar» de un archivado usan la acción de Mis horarios: ninguna pantalla llama a `duplicarHorario`');
  const dup = aplicarAccionDeGestion(e, 'ins', 'duplicar', { hoy: HOY });
  const copia = normalizarHorarioTop(dup.estado).horarios.find((x) => x.id === dup.horario.id);
  ok(dup.aplicado && copia.activo === false && copia.archivado === false, 'B-4 · la copia nace DESACTIVADA (no archivada)');
  ok(copia.id !== 'ins' && copia.columnas.every((c) => !/^i\d$/.test(c.id)) && normalizarHorarioTop(dup.estado).bloques.filter((b) => b.horarioId === copia.id).every((b) => b.id !== 'b-mat'),
    'B-4 · …con identidad propia (horario, días y clases con ids nuevos)');
  ok(normalizarHorarioTop(dup.estado).bloques.filter((b) => b.horarioId === copia.id).map((b) => b.titulo).join() === 'Matemáticas', 'B-4 · …con sus clases');
  ok(JSON.stringify(normalizarHorarioTop(dup.estado).horarios.find((x) => x.id === 'ins')) === JSON.stringify(normalizarHorarioTop(e).horarios.find((x) => x.id === 'ins')), 'B-4 · …y el original, igual');
  ok(chk(e, dup).puedeGuardar && resolverDia(dup.estado, HOY).filter((x) => x.titulo === 'Matemáticas').length === 1, 'B-4 · …fuera de la agenda (Matemáticas sale una vez, no dos)');
  ok(aplicarAccionDeGestion(dup.estado, copia.id, 'activar', { hoy: HOY }).motivo === 'coincide', '🚨 B-4 · …y activarla encima del original lo para N-1');
  const arch = BASE(); arch.horarios[0].activo = false; arch.horarios[0].archivado = true;
  const dupArch = aplicarAccionDeGestion(arch, 'ins', 'duplicar', { hoy: HOY });
  ok(dupArch.aplicado && dupArch.horario.activo === false && dupArch.horario.archivado === false, 'B-4 · duplicar un ARCHIVADO, igual: copia desactivada');
}

seccion('D. Activar sigue siendo el mismo N-1');
{
  const des = BASE(); des.horarios[1].activo = false;
  des.bloques.push({ id: 'b-x', horarioId: 'ins', columnaId: 'i1', titulo: 'Inglés', inicio: '17:00', fin: '18:00' });
  const ca = comprobarActivacion(des, 'con', { hoy: HOY });
  const cc = comprobarCambio(des, { ...des, horarios: des.horarios.map((x) => (x.id === 'con' ? { ...x, activo: true } : x)) }, { hoy: HOY });
  ok(ca.puedeActivar === false && cc.puedeGuardar === false && ca.nuevas.length === cc.nuevas.length, 'activar y «cualquier cambio» dicen lo mismo del mismo paso (una sola regla)');
  ok(lineaDeCoincidencia({ otra: { titulo: 'Inglés', horario: 'Academia', inicio: '10:00', fin: '11:00' }, dia: 'martes' }) === 'Inglés · Academia · martes de 10:00 a 11:00', 'la línea es la de docs/20 §10.1');
}

console.log(`\n${fallos === 0 ? '✅' : '❌'} ${n} comprobaciones, ${fallos} fallos`);
console.log(`${n - fallos}/${n} comprobaciones`);
if (fallos) process.exit(1);
