// ---------------------------------------------------------------------------
// HORARIOS · FASE 4 · F4-1 — EL MOTOR DEL BORRADOR (`src/lib/borradorHorario.js`, `docs/21`).
//   Abrir sobre una copia; operar con las funciones que ya existen como pasos; deshacer y rehacer; lo que cambia, en
//   palabras; componer sobre lo de AHORA sin tocar lo de los demás horarios; y confirmar con todo lo que bloquea:
//   el horario ya no está o está archivado, cambió mientras tanto, horas imposibles y N-1 (la agenda entera).
// Todos los datos son DE PRUEBA. Nada de aquí escribe: se comprueba también que todo es puro.
// ---------------------------------------------------------------------------
import {
  abrirBorrador, aplicarEnBorrador, deshacerEnBorrador, rehacerEnBorrador, puedeDeshacer, puedeRehacer,
  anadirActividadEnDias, diferenciasDelBorrador, diferenciasEntreContenidos, hayCambiosEnBorrador, asignaturasDelBorrador,
  componerBorrador, coincidenciasDelBorrador, confirmarBorradorEnEstado, contenidoDelBorrador,
  TEXTOS_BORRADOR, LIMITE_PASOS_BORRADOR, textoParaComparar, confirmarBorrador, TEXTOS_CONFIRMAR,
  guardarHojaEnBorrador, semanaDelBorrador, copiarDiaEnBorrador, TEXTOS_HOJA, materialDeTexto,
  horasTrasArrastre, PASO_ARRASTRE_MINUTOS, MINUTOS_POR_PIXEL_ARRASTRE, arrastrarEnBorrador,
  franjasDelBorrador, anadirFranjaEnBorrador, editarFranjaEnBorrador, quitarFranjaEnBorrador, generarFranjasEnBorrador,
  franjasLibresDelDia, TEXTOS_FRANJAS, duplicarEnBorrador,
} from '../src/lib/borradorHorario.js';
import { crearEscritorDeVersiones, CLAVES_LOCALES_HISTORIAL } from '../src/lib/historialVersiones.js';
import { versionesDelHorario } from '../src/lib/versionesHorario.js';
import {
  editarBloque, moverBloque, duplicarBloque, eliminarBloque, duplicarDia, vaciarDia, ALCANCES,
} from '../src/lib/horarioEditor.js';
import { resolverDia, normalizarHorarioTop } from '../src/lib/horario.js';
import { contenidoDeVersion } from '../src/lib/versionesHorario.js';

let n = 0; let fallos = 0;
const ok = (c, m, d = '') => { n += 1; if (c) console.log(`  ✓ ${m}`); else { fallos += 1; console.log(`  ✗ ${m}${d ? ` — ${d}` : ''}`); } };
const seccion = (t) => console.log(`\n── ${t} ──`);
const clon = (x) => JSON.parse(JSON.stringify(x));
const HOY = '2026-11-30'; // lunes
const DIAS_LUNES = 'Lunes';
const opc = { hoy: HOY };
const col = (p, dias = [1, 2, 3, 4, 5, 6, 7]) => dias.map((dia) => ({ id: `${p}${dia}`, dia, posicion: dia - 1 }));
const H = (id, nombre, extra = {}) => ({ id, nombre, activo: true, archivado: false, columnas: col(id[0]), filas: [], ...extra });
const B = (id, horarioId, dia, inicio, fin, actividadId, extra = {}) => ({ id, horarioId, columnaId: `${horarioId[0]}${dia}`, inicio, fin, actividadId, ...extra });
/* Instituto (activo): Mates lunes 10–11, Lengua martes 9–10. Conservatorio (activo): Piano lunes 12–13. Verano
   (desactivado): Natación lunes 10–11. Viejo (archivado). Y el testigo de la guardia, que nadie del borrador toca. */
const BASE = () => ({
  version: 1,
  testigo: { revision: 'r-7', base: 'r-6' },
  campoDelFuturo: { algo: 1 },
  horarios: [
    H('ins', 'Instituto', { tipo: 'escolar' }),
    H('con', 'Conservatorio', { tipo: 'otro' }),
    H('ver', 'Verano', { activo: false }),
    H('vie', 'Viejo', { activo: false, archivado: true }),
  ],
  actividades: [
    { id: 'a-mat', nombre: 'Mates', color: '#111111' },
    { id: 'a-len', nombre: 'Lengua', color: '#222222' },
    { id: 'a-pia', nombre: 'Piano', color: '#333333' },
    { id: 'a-nat', nombre: 'Natación', color: '#444444' },
  ],
  bloques: [
    B('m', 'ins', 1, '10:00', '11:00', 'a-mat'), B('l', 'ins', 2, '09:00', '10:00', 'a-len'),
    B('p', 'con', 1, '12:00', '13:00', 'a-pia'), B('n', 'ver', 1, '10:00', '11:00', 'a-nat'),
  ],
  excepciones: [
    { id: 'x1', fecha: '2026-12-07', tipo: 'cancelado', bloqueId: 'm', horarioId: 'ins' },
    { id: 'x2', fecha: '2026-12-08', tipo: 'cancelado', bloqueId: 'p', horarioId: 'con' },
  ],
  completadas: [],
});
const abrir = (e = BASE(), id = 'ins') => { const r = abrirBorrador(e, id, opc); if (!r.ok) throw new Error(`no abre: ${r.motivo}`); return r.borrador; };
const conOp = (b, op) => aplicarEnBorrador(b, op);
const titulosDelDia = (e, fecha) => resolverDia(e, fecha).map((x) => x.titulo || x.nombre || x.actividadId).sort();

seccion('1. Abrir');
{
  const e = BASE(); const antes = JSON.stringify(e);
  const r = abrirBorrador(e, 'ins', opc);
  ok(r.ok && r.borrador.horarioId === 'ins', 'abre un horario activo');
  ok(JSON.stringify(e) === antes, 'no cambia lo que recibe');
  ok(r.borrador.estado !== e && r.borrador.estado.bloques !== e.bloques, 'trabaja sobre una copia');
  ok(!puedeDeshacer(r.borrador) && !puedeRehacer(r.borrador) && !hayCambiosEnBorrador(r.borrador), 'empieza sin pasos y sin cambios');
  ok(abrirBorrador(e, 'ver', opc).ok, 'un horario desactivado también se edita');
  const arch = abrirBorrador(e, 'vie', opc);
  ok(!arch.ok && arch.motivo === 'archivado' && arch.texto === TEXTOS_BORRADOR.archivado, 'uno archivado, no: se recupera antes del archivo');
  ok(abrirBorrador(e, 'nada', opc).motivo === 'no_existe', 'uno que no existe, no');
  ok(abrirBorrador(e, 'ins', { hoy: '2026-13-01' }).motivo === 'datos', 'sin un día válido, no');
  ok(abrirBorrador(null, 'ins', opc).motivo === 'datos', 'sin datos, no');
}

seccion('2. Operar: las funciones de siempre, como pasos');
{
  const e = BASE(); const antes = JSON.stringify(e);
  let b = abrir(e);
  let r = conOp(b, (s) => moverBloque(s, 'm', { inicio: '11:00', forzar: true }));
  ok(r.aplicado && r.borrador.estado.bloques.find((x) => x.id === 'm').inicio === '11:00', 'mover una actividad');
  ok(r.borrador.estado.bloques.find((x) => x.id === 'm').fin === '12:00', '…conservando su duración');
  b = r.borrador;
  r = conOp(b, (s) => duplicarBloque(s, 'l', { columnaId: 'i3', forzar: true, hoy: HOY }));
  ok(r.aplicado && r.borrador.estado.bloques.filter((x) => x.actividadId === 'a-len').length === 2, 'duplicar: la misma actividad, otro día');
  b = r.borrador;
  r = conOp(b, (s) => editarBloque(s, 'l', { inicio: '09:00', fin: '09:45' }, { alcance: ALCANCES.TODOS, forzar: true }));
  ok(r.aplicado && r.borrador.estado.bloques.find((x) => x.id === 'l').fin === '09:45', 'cambiar la duración');
  b = r.borrador;
  r = conOp(b, (s) => duplicarDia(s, 'ins', 'i1', 'i4', { hoy: HOY, forzar: true }));
  ok(r.aplicado && r.borrador.estado.bloques.filter((x) => x.columnaId === 'i4').length === 1, 'copiar un día a otro');
  b = r.borrador;
  r = conOp(b, (s) => vaciarDia(s, 'ins', 'i4'));
  ok(r.aplicado && r.borrador.estado.bloques.filter((x) => x.columnaId === 'i4').length === 0, 'vaciar un día');
  b = r.borrador;
  r = conOp(b, (s) => eliminarBloque(s, 'm'));
  ok(r.aplicado && !r.borrador.estado.bloques.some((x) => x.id === 'm'), 'eliminar una actividad (el horario que devuelve sin envoltorio también vale)');
  ok(!r.borrador.estado.excepciones.some((x) => x.bloqueId === 'm'), '…y sus cambios de un día se van con ella (la regla de siempre)');
  b = r.borrador;
  ok(b.pasos.length === 6 && puedeDeshacer(b), 'cada operación es un paso');
  ok(JSON.stringify(e) === antes, 'nada de esto toca lo confirmado');

  const conError = conOp(b, (s) => editarBloque(s, 'l', { inicio: '25:00', fin: '26:00' }, { alcance: ALCANCES.TODOS, forzar: true }));
  ok(!conError.aplicado && conError.error && conError.borrador === b, 'una operación con error no cambia el borrador y dice su error');
  const sinAlcance = conOp(b, (s) => editarBloque(s, 'l', { inicio: '08:00' }, {}));
  ok(!sinAlcance.aplicado && /solo de este día o de todos/.test(sinAlcance.error), 'sin alcance no se cambia nada (HT F3: sin valor por defecto)');
  const nada = conOp(b, (s) => s);
  ok(!nada.aplicado && !nada.error && nada.borrador === b, 'una operación que no cambia nada no es un paso');
  const rota = conOp(b, () => { throw new Error('x'); });
  ok(!rota.aplicado && rota.error === TEXTOS_BORRADOR.datos, 'una operación que falla no rompe el borrador');
}

seccion('3. Solo ese horario');
{
  const b = abrir();
  const ajeno = conOp(b, (s) => moverBloque(s, 'p', { inicio: '15:00', forzar: true }));
  ok(!ajeno.aplicado && ajeno.error === TEXTOS_BORRADOR.fuera_del_borrador, 'mover una actividad de OTRO horario se rechaza');
  const otroDia = conOp(b, (s) => eliminarBloque(s, 'n'));
  ok(!otroDia.aplicado && otroDia.error === TEXTOS_BORRADOR.fuera_del_borrador, 'borrar una de otro horario se rechaza');
  const exAjena = conOp(b, (s) => ({ ...s, excepciones: s.excepciones.filter((x) => x.id !== 'x2') }));
  ok(!exAjena.aplicado && exAjena.error === TEXTOS_BORRADOR.fuera_del_borrador, 'quitar un cambio de un día de otro horario se rechaza');
  const sinActividad = conOp(b, (s) => ({ ...s, actividades: s.actividades.filter((a) => a.id !== 'a-pia') }));
  ok(!sinActividad.aplicado && sinActividad.error === TEXTOS_BORRADOR.fuera_del_borrador, 'quitar una actividad (son de todos los horarios) se rechaza');
  const sinHorario = conOp(b, (s) => ({ ...s, horarios: s.horarios.filter((h) => h.id !== 'ins') }));
  ok(!sinHorario.aplicado && sinHorario.error === TEXTOS_BORRADOR.fuera_del_borrador, 'quitar el propio horario se rechaza');
  const cambiaOtro = conOp(b, (s) => ({ ...s, horarios: s.horarios.map((h) => (h.id === 'con' ? { ...h, nombre: 'X' } : h)) }));
  ok(!cambiaOtro.aplicado, 'renombrar otro horario se rechaza');
}

seccion('4. Deshacer y rehacer');
{
  let b = abrir();
  const pasos = [
    (s) => moverBloque(s, 'm', { inicio: '11:00', forzar: true }),
    (s) => moverBloque(s, 'l', { inicio: '12:00', forzar: true }),
    (s) => eliminarBloque(s, 'm'),
  ];
  const fotos = [JSON.stringify(b.estado)];
  for (const p of pasos) { b = conOp(b, p).borrador; fotos.push(JSON.stringify(b.estado)); }
  let d = deshacerEnBorrador(b);
  ok(d.aplicado && JSON.stringify(d.borrador.estado) === fotos[2] && puedeRehacer(d.borrador), 'deshacer vuelve al paso anterior');
  d = deshacerEnBorrador(d.borrador); d = deshacerEnBorrador(d.borrador);
  ok(JSON.stringify(d.borrador.estado) === fotos[0] && !puedeDeshacer(d.borrador), 'hasta el principio');
  ok(!hayCambiosEnBorrador(d.borrador), '…y entonces no hay cambios que guardar');
  const otra = deshacerEnBorrador(d.borrador);
  ok(!otra.aplicado && otra.error === TEXTOS_BORRADOR.nada_que_deshacer, 'sin nada que deshacer lo dice');
  let r = rehacerEnBorrador(d.borrador);
  r = rehacerEnBorrador(r.borrador);
  ok(JSON.stringify(r.borrador.estado) === fotos[2], 'rehacer avanza otra vez');
  const nuevo = conOp(r.borrador, (s) => moverBloque(s, 'l', { inicio: '14:00', forzar: true }));
  ok(nuevo.aplicado && !puedeRehacer(nuevo.borrador), 'un cambio nuevo olvida lo que se podía rehacer');
  ok(!rehacerEnBorrador(nuevo.borrador).aplicado, '…y rehacer ya no hace nada');
  let largo = abrir();
  for (let i = 0; i < LIMITE_PASOS_BORRADOR + 10; i += 1) {
    const h = String(8 + (i % 2)).padStart(2, '0');
    largo = conOp(largo, (s) => moverBloque(s, 'm', { inicio: `${h}:00`, forzar: true })).borrador;
  }
  ok(largo.pasos.length === LIMITE_PASOS_BORRADOR, `como mucho ${LIMITE_PASOS_BORRADOR} pasos (los más viejos se olvidan; el borrador no pierde nada)`);
}

seccion('5. Añadir una actividad en varios días');
{
  const e = BASE();
  e.horarios[0].columnas = col('i', [1, 2, 3, 4, 5]); // de lunes a viernes, como la plantilla del colegio
  let b = abrir(e);
  const r = conOp(b, (s) => anadirActividadEnDias(s, { horarioId: 'ins', dias: [3, 5, 6], inicio: '16:00', fin: '17:00', texto: 'Física', hoy: HOY }));
  ok(r.aplicado && r.borrador.pasos.length === 1, 'tres días en un solo paso');
  b = r.borrador;
  const nuevos = b.estado.bloques.filter((x) => x.inicio === '16:00');
  ok(nuevos.length === 3 && new Set(nuevos.map((x) => x.actividadId)).size === 1, 'tres bloques de LA MISMA actividad (no tres copias)');
  const sabado = b.estado.horarios.find((h) => h.id === 'ins').columnas.find((c) => c.dia === 6);
  ok(!!sabado && nuevos.some((x) => x.columnaId === sabado.id), 'el sábado no existía en el horario: se añade (los días son los siete)');
  ok(b.asignaturasNuevas.length === 1 && b.asignaturasNuevas[0].nombre === 'Física', 'en un horario de clases propone UNA asignatura nueva para Estudios');
  ok(asignaturasDelBorrador(b).length === 1, '…que el borrador todavía usa');
  const u = deshacerEnBorrador(b).borrador;
  ok(asignaturasDelBorrador(u).length === 0, 'deshecha la actividad, la asignatura ya no va');
  const conExistente = conOp(abrir(e), (s) => anadirActividadEnDias(s, { horarioId: 'ins', dias: [4], inicio: '16:00', fin: '17:00', texto: 'Historia', asignaturas: [{ id: 'as-his', nombre: 'Historia' }], hoy: HOY }));
  ok(conExistente.aplicado && conExistente.borrador.asignaturasNuevas.length === 0, 'si la asignatura ya existe en Estudios, se usa (no se duplica)');
  ok(conExistente.borrador.estado.actividades.some((a) => a.asignaturaId === 'as-his'), '…y la actividad queda vinculada a ella');
  const reusa = conOp(abrir(e), (s) => anadirActividadEnDias(s, { horarioId: 'ins', dias: [4], inicio: '16:00', fin: '17:00', texto: 'mates', hoy: HOY }));
  ok(reusa.aplicado && reusa.borrador.estado.actividades.length === e.actividades.length && reusa.borrador.estado.bloques.some((x) => x.actividadId === 'a-mat' && x.inicio === '16:00'),
    'un nombre que ya es una actividad la reutiliza');
  for (const [datos, error] of [
    [{ dias: [], inicio: '16:00', fin: '17:00', texto: 'X' }, 'Elige al menos un día.'],
    [{ dias: [8, 0], inicio: '16:00', fin: '17:00', texto: 'X' }, 'Elige al menos un día.'],
    [{ dias: [1], inicio: '16:00', fin: '17:00', texto: '  ' }, 'Escribe un nombre.'],
    [{ dias: [1], inicio: '17:00', fin: '16:00', texto: 'X' }, 'Esas horas no son válidas.'],
    [{ dias: [1], inicio: '25:00', fin: '26:00', texto: 'X' }, 'Esas horas no son válidas.'],
  ]) {
    const x = conOp(abrir(e), (s) => anadirActividadEnDias(s, { horarioId: 'ins', hoy: HOY, ...datos }));
    ok(!x.aplicado && x.error === error, `rechaza: ${error} (${JSON.stringify(datos)})`);
  }
}

seccion('6. Lo que cambia, en palabras');
{
  let b = abrir();
  b = conOp(b, (s) => moverBloque(s, 'm', { inicio: '11:00', forzar: true })).borrador;
  b = conOp(b, (s) => eliminarBloque(s, 'l')).borrador;
  b = conOp(b, (s) => anadirActividadEnDias(s, { horarioId: 'ins', dias: [5], inicio: '11:00', fin: '13:00', texto: 'Física', hoy: HOY })).borrador;
  b = conOp(b, (s) => editarBloque(s, 'm', { inicio: '12:00', fin: '13:00' }, { alcance: ALCANCES.SOLO_ESTE_DIA, fecha: '2026-12-14' })).borrador;
  const d = diferenciasDelBorrador(b);
  ok(d.anadidas.length === 1 && d.anadidas[0].linea === '+ Física · viernes 11:00–13:00', 'lo que se añade: «+ Física · viernes 11:00–13:00»', d.anadidas.map((x) => x.linea).join(' | '));
  ok(d.cambiadas.length === 1 && d.cambiadas[0].linea === '~ Mates (lunes 10:00–11:00) pasa a 11:00–12:00', 'lo que cambia, con cómo estaba', d.cambiadas.map((x) => x.linea).join(' | '));
  ok(d.quitadas.length === 1 && d.quitadas[0].linea === '− Lengua · martes 09:00–10:00', 'lo que se quita');
  ok(d.dias.length === 1 && d.dias[0].linea === '~ Cambios solo del 14 de diciembre', 'los cambios de un día, por fecha');
  ok(d.total === d.lineas.length && d.total === 4, 'el total es el número de líneas');
  ok(d.lineas.every((l) => !/columna|choque|bloque|excepci|IA\b/i.test(l)), 'sin palabras técnicas (columna, choque, bloque, excepción…)');
  let m = conOp(abrir(), (s) => moverBloque(s, 'm', { columnaId: 'i3', forzar: true })).borrador;
  ok(diferenciasDelBorrador(m).cambiadas[0].linea === '~ Mates (lunes 10:00–11:00) pasa al miércoles', 'cambiar de día lo dice', diferenciasDelBorrador(m).cambiadas[0]?.linea);
  m = conOp(abrir(), (s) => ({ ...s, horarios: s.horarios.map((h) => (h.id === 'ins' ? { ...h, nombre: 'Insti' } : h)) })).borrador;
  ok(diferenciasDelBorrador(m).otros.some((o) => o.linea === '~ El horario pasa a llamarse «Insti»'), 'cambiar el nombre del horario lo dice');
  m = conOp(abrir(), (s) => ({ ...s, actividades: s.actividades.map((a) => (a.id === 'a-mat' ? { ...a, color: '#999999' } : a)) })).borrador;
  ok(diferenciasDelBorrador(m).otros.some((o) => o.linea === '~ Mates cambia en todos tus horarios'), 'cambiar una actividad avisa de que es de todos tus horarios');
  ok(diferenciasEntreContenidos(null, null).total === 0, 'sin datos, nada');
}

seccion('7. Componer sobre lo de ahora');
{
  const e = BASE();
  let b = abrir(e);
  b = conOp(b, (s) => moverBloque(s, 'm', { inicio: '11:00', forzar: true })).borrador;
  b = conOp(b, (s) => ({ ...s, actividades: s.actividades.map((a) => (a.id === 'a-mat' ? { ...a, color: '#999999' } : a)) })).borrador;
  /* Mientras tanto, en lo confirmado, cambia OTRO horario y otra actividad. */
  const ahora = clon(e);
  ahora.bloques = ahora.bloques.map((x) => (x.id === 'p' ? { ...x, inicio: '15:00', fin: '16:00' } : x));
  ahora.actividades = ahora.actividades.map((a) => (a.id === 'a-pia' ? { ...a, color: '#555555' } : a));
  ahora.horarios = ahora.horarios.map((h) => (h.id === 'ins' ? { ...h, activo: false } : h));
  const antesAhora = JSON.stringify(ahora);
  const c = componerBorrador(ahora, b);
  ok(c.bloques.find((x) => x.id === 'm').inicio === '11:00', 'lo del borrador va');
  ok(c.bloques.find((x) => x.id === 'p').inicio === '15:00', 'lo de OTRO horario es lo de ahora, no lo de la copia');
  ok(c.actividades.find((a) => a.id === 'a-pia').color === '#555555', 'una actividad que el borrador no tocó es la de ahora');
  ok(c.actividades.find((a) => a.id === 'a-mat').color === '#999999', 'la que el borrador cambió, va');
  ok(c.horarios.find((h) => h.id === 'ins').activo === false, 'el estado del horario (activo) es el de ahora: el borrador no activa ni desactiva');
  ok(JSON.stringify(c.testigo) === JSON.stringify(e.testigo) && c.version === 1 && c.campoDelFuturo.algo === 1, 'lo que no es del borrador (el testigo, lo desconocido) queda tal cual');
  ok(c.excepciones.some((x) => x.id === 'x2') && c.excepciones.some((x) => x.id === 'x1'), 'los cambios de un día de cada horario siguen');
  ok(JSON.stringify(ahora) === antesAhora, 'no cambia lo que recibe');
  ok(componerBorrador({ ...ahora, horarios: ahora.horarios.filter((h) => h.id !== 'ins') }, b) === null, 'si el horario ya no existe, no hay nada que componer');
  ok(componerBorrador(null, b) === null && componerBorrador(ahora, null) === null, 'sin datos, nada');
}

seccion('8. Confirmar: lo que se guarda');
{
  const e = BASE(); const antes = JSON.stringify(e);
  let b = abrir(e);
  b = conOp(b, (s) => moverBloque(s, 'm', { inicio: '11:00', forzar: true })).borrador;
  b = conOp(b, (s) => anadirActividadEnDias(s, { horarioId: 'ins', dias: [5], inicio: '11:00', fin: '13:00', texto: 'Física', hoy: HOY })).borrador;
  const r = confirmarBorradorEnEstado(e, b, opc);
  ok(r.aplicado && r.motivo === '', 'se puede guardar', r.motivo);
  ok(JSON.stringify(e) === antes, 'confirmar en el estado no escribe ni cambia nada de lo que recibe');
  ok(textoParaComparar(contenidoDeVersion(normalizarHorarioTop(r.estado), 'ins')) === textoParaComparar(contenidoDelBorrador(b)), 'lo guardado del horario es exactamente lo del borrador');
  ok(JSON.stringify(r.estado.actividades.find((a) => a.id === 'a-pia')) === JSON.stringify(e.actividades.find((a) => a.id === 'a-pia')), 'las actividades que el borrador no tocó se guardan tal cual estaban');
  ok(r.asignaturasNuevas.length === 1 && r.asignaturasNuevas[0].nombre === 'Física', 'trae la asignatura nueva para guardarla junto al horario');
  ok(r.diferencias.total === 2, 'y lo que cambia, para el resumen');
  ok(JSON.stringify(contenidoDeVersion(e, 'ins')) === JSON.stringify(r.antes), '«antes» es lo guardado ahora, tal cual (lo que irá a la versión automática)');
  ok(titulosDelDia(r.estado, '2026-12-11').length === titulosDelDia(e, '2026-12-11').length + 1, 'el viernes de la agenda tiene la actividad nueva');
  const sinCambios = confirmarBorradorEnEstado(e, abrir(e), opc);
  ok(!sinCambios.aplicado && sinCambios.motivo === 'sin_cambios' && sinCambios.estado === e, 'sin cambios no hay nada que guardar');
  let ida = conOp(abrir(e), (s) => moverBloque(s, 'm', { inicio: '11:00', forzar: true })).borrador;
  ida = conOp(ida, (s) => moverBloque(s, 'm', { inicio: '10:00', forzar: true })).borrador;
  ok(confirmarBorradorEnEstado(e, ida, opc).motivo === 'sin_cambios', 'ir y volver es «sin cambios»');
}

seccion('9. Confirmar: lo que bloquea');
{
  const e = BASE();
  const b = conOp(abrir(e), (s) => moverBloque(s, 'm', { inicio: '11:00', forzar: true })).borrador;
  /* Cambió mientras tanto (en este mismo horario). */
  const ahora = clon(e);
  ahora.bloques = ahora.bloques.map((x) => (x.id === 'l' ? { ...x, inicio: '08:00', fin: '09:00' } : x));
  const m = confirmarBorradorEnEstado(ahora, b, opc);
  ok(!m.aplicado && m.motivo === 'cambio_mientras' && m.estado === ahora, 'si el horario cambió desde que empezó el borrador, no se guarda sin preguntar');
  const s = confirmarBorradorEnEstado(ahora, b, { ...opc, sustituir: true });
  ok(s.aplicado && s.estado.bloques.find((x) => x.id === 'l').inicio === '09:00', '«Sustituir por lo mío»: se guarda lo del borrador (sin mezclar a ciegas)');
  const otroCambio = clon(e);
  otroCambio.bloques = otroCambio.bloques.map((x) => (x.id === 'p' ? { ...x, inicio: '15:00', fin: '16:00' } : x));
  ok(confirmarBorradorEnEstado(otroCambio, b, opc).aplicado, 'si cambió OTRO horario, no es «cambió mientras» (no es de este borrador)');
  /* Ya no existe / archivado. */
  ok(confirmarBorradorEnEstado({ ...e, horarios: e.horarios.filter((h) => h.id !== 'ins') }, b, opc).motivo === 'no_existe', 'si el horario ya no existe, no');
  ok(confirmarBorradorEnEstado({ ...e, horarios: e.horarios.map((h) => (h.id === 'ins' ? { ...h, archivado: true, activo: false } : h)) }, b, opc).motivo === 'archivado', 'si lo archivaron mientras, no');
  ok(confirmarBorradorEnEstado(e, b, { hoy: 'x' }).motivo === 'datos', 'sin día válido, no');
  /* Horas imposibles (llegadas por una operación que no las comprueba). */
  const roto = conOp(abrir(e), (s2) => ({ ...s2, bloques: s2.bloques.map((x) => (x.id === 'm' ? { ...x, fin: '09:00' } : x)) })).borrador;
  ok(confirmarBorradorEnEstado(e, roto, opc).motivo === 'horas', 'una actividad con el fin antes del inicio bloquea guardar');
}

seccion('10. N-1 al guardar (la agenda entera)');
{
  const e = BASE();
  /* Con OTRO horario activo: Mates pasa a las 12, donde está Piano (Conservatorio). */
  const conOtro = conOp(abrir(e), (s) => moverBloque(s, 'm', { inicio: '12:00', forzar: true })).borrador;
  const c1 = confirmarBorradorEnEstado(e, conOtro, opc);
  ok(!c1.aplicado && c1.motivo === 'coincide' && (c1.coincidencias || []).length > 0 && c1.estado === e, 'una coincidencia nueva con otro horario bloquea');
  ok(/coincidiría/.test(c1.mensaje || '') && /Piano/.test(c1.mensaje || ''), '…y dice con qué', c1.mensaje);
  ok((c1.coincidencias || []).length > 0 && c1.coincidencias.every((x) => x.con === 'otro_horario'), '…y que es con otro horario');
  /* Dentro del mismo horario: Lengua (martes 9) duplicada al lunes a las 10, encima de Mates. */
  const interna = conOp(abrir(e), (s) => duplicarBloque(s, 'l', { columnaId: 'i1', inicio: '10:00', forzar: true, hoy: HOY })).borrador;
  const c2 = confirmarBorradorEnEstado(e, interna, opc);
  ok(!c2.aplicado && c2.motivo === 'coincide' && (c2.coincidencias || []).some((x) => x.con === 'mismo_horario'), 'una coincidencia nueva dentro del mismo horario también');
  /* Con un horario DESACTIVADO no hay coincidencia (no está en la agenda: se comprueba al activarlo). */
  const conVerano = conOp(abrir(e), (s) => moverBloque(s, 'l', { columnaId: 'i1', inicio: '10:30', forzar: true })).borrador;
  const c3 = confirmarBorradorEnEstado(e, conVerano, opc);
  ok(c3.motivo === 'coincide' && !(c3.coincidencias || []).some((x) => (x.otra || {}).horario === 'Verano'), 'Natación (Verano, desactivado) no cuenta');
  /* Un borrador de un horario desactivado no puede introducir nada en la agenda. */
  const ver = conOp(abrir(e, 'ver'), (s) => moverBloque(s, 'n', { inicio: '12:00', forzar: true })).borrador;
  ok(confirmarBorradorEnEstado(e, ver, opc).aplicado, 'el borrador de un horario desactivado se guarda aunque coincidiría (se comprueba al activarlo)');
  /* La vista previa marca lo mismo que bloquea. */
  const vista = coincidenciasDelBorrador(e, conOtro, opc);
  ok(vista && !vista.puedeGuardar && vista.lineas.length === (c1.coincidencias || []).length, 'la vista previa marca las mismas coincidencias que luego bloquean');
  const limpia = coincidenciasDelBorrador(e, conOp(abrir(e), (s) => moverBloque(s, 'm', { inicio: '15:00', forzar: true })).borrador, opc);
  ok(limpia && limpia.puedeGuardar && limpia.lineas.length === 0, 'sin coincidencias, nada marcado');
  /* Una coincidencia que ya existía no bloquea (N-1 compara antes y después). */
  const vieja = clon(e);
  vieja.bloques.push(B('l2', 'ins', 1, '12:30', '13:30', 'a-len')); // ya coincidía con Piano (12:30–13:00)
  const bv = conOp(abrir(vieja), (s) => moverBloque(s, 'm', { inicio: '15:00', forzar: true })).borrador;
  ok(confirmarBorradorEnEstado(vieja, bv, opc).aplicado, 'una coincidencia que ya estaba no impide guardar otros cambios');
  const agrava = conOp(abrir(vieja), (s) => editarBloque(s, 'l2', { inicio: '12:00', fin: '13:30' }, { alcance: ALCANCES.TODOS, forzar: true })).borrador;
  const c4 = confirmarBorradorEnEstado(vieja, agrava, opc);
  ok(!c4.aplicado && c4.motivo === 'coincide', 'alargar una coincidencia que ya estaba bloquea (N-1: agravada)');
  /* Un cambio de solo un día también pasa por N-1. */
  const unDia = conOp(abrir(e), (s) => editarBloque(s, 'm', { inicio: '12:00', fin: '13:00' }, { alcance: ALCANCES.SOLO_ESTE_DIA, fecha: '2026-12-14' })).borrador;
  const c5 = confirmarBorradorEnEstado(e, unDia, opc);
  ok(!c5.aplicado && c5.motivo === 'coincide', 'un cambio de solo un día que coincidiría también bloquea');
  ok(normalizarHorarioTop(e).bloques.length === 4, 'y nada de esto escribió en lo confirmado');
}

seccion('11. Guardar de verdad: copia «confirmacion» y guardado protegido (escritor real del historial, doble en memoria)');
const U = 'u-prueba';
function crearDoble() {
  const filas = new Map(); const directivas = []; const k = (c) => `${U}|${c}`; let leerFalla = false;
  async function escribir(aplicarla) {
    const d = directivas.shift() || { modo: 'normal' };
    if (d.modo === 'perder-peticion') return { ok: false, sinRespuesta: true };
    const r = aplicarla();
    if (d.modo === 'perder-respuesta') return { ok: false, sinRespuesta: true };
    return r;
  }
  const transporte = {
    async leerTodas() { if (leerFalla) return { ok: false, sinRespuesta: true }; return { ok: true, filas: [...filas].map(([key, value]) => ({ key: key.split('|')[1], value: clon(value) })) }; },
    async leerPropia(u, c) { const v = filas.get(k(c)); return { ok: true, valor: v ? clon(v) : null }; },
    insertar: (u, c, valor) => escribir(() => { if (filas.has(k(c))) return { ok: false, conflicto: true }; filas.set(k(c), clon(valor)); return { ok: true }; }),
    actualizarSiBase: (u, c, valor, base) => escribir(() => {
      const actual = filas.get(k(c));
      if (!actual || actual.ultimaOperacion !== base) return { ok: true, aplicada: false };
      filas.set(k(c), clon(valor)); return { ok: true, aplicada: true };
    }),
  };
  return { filas, directivas, transporte, fallarLectura: (v) => { leerFalla = v; } };
}
const almacenMemoria = () => { const m = new Map(); return { leer: (x) => (m.has(x) ? m.get(x) : null), escribir: (x, v) => { if (!CLAVES_LOCALES_HISTORIAL.includes(x)) throw new Error(x); m.set(x, String(v)); } }; };
const mutex = () => { let cola = Promise.resolve(); return (fn) => { const r = cola.then(fn, fn); cola = r.catch(() => {}); return r; }; };
let reloj = 0;
const escritorNuevo = (d) => crearEscritorDeVersiones({ transporte: d.transporte, usuario: U, almacen: almacenMemoria(), candado: mutex(), ahora: () => new Date(Date.UTC(2026, 10, 30, 8, 0, reloj++)).toISOString() });
const montar = (estado = BASE()) => {
  const d = crearDoble(); const w = escritorNuevo(d);
  const app = { estado, alDia: true, soloLectura: false, guardados: [] };
  const leerEstado = () => ({ estado: app.estado, alDia: app.alDia, soloLectura: app.soloLectura });
  const guardar = async (nuevo, extra) => { app.guardados.push(extra); app.estado = nuevo; return { ok: true }; };
  return { d, w, app, leerEstado, guardar };
};
const versionesDe = async (w) => versionesDelHorario((await w.leer()).vista, 'ins');
{
  const m = montar();
  let b = abrir(m.app.estado);
  b = conOp(b, (s) => moverBloque(s, 'm', { inicio: '11:00', forzar: true })).borrador;
  b = conOp(b, (s) => anadirActividadEnDias(s, { horarioId: 'ins', dias: [5], inicio: '11:00', fin: '13:00', texto: 'Física', hoy: HOY })).borrador;
  const fotoBorrador = JSON.stringify(b);
  const antesDeGuardar = clon(m.app.estado);
  const r = await confirmarBorrador({ escritor: m.w, leerEstado: m.leerEstado, guardar: m.guardar, borrador: b, hoy: HOY });
  ok(r.resultado === 'guardado' && r.texto === TEXTOS_CONFIRMAR.guardado, 'se guarda: «Guardado en tu agenda.»', `${r.resultado} ${r.texto}`);
  ok(m.app.guardados.length === 1 && m.app.estado.bloques.find((x) => x.id === 'm').inicio === '11:00', 'el horario se escribe UNA vez, por el guardado protegido');
  ok(m.app.guardados[0].asignaturasNuevas.length === 1 && m.app.guardados[0].asignaturasNuevas[0].nombre === 'Física', '…con la asignatura nueva en la misma operación');
  const vs = await versionesDe(m.w);
  const copia = vs.find((v) => v.automatica);
  ok(vs.length === 1 && copia && copia.motivo === 'confirmacion', 'antes, una versión automática «confirmacion»', JSON.stringify(vs.map((v) => [v.motivo, v.automatica])));
  ok(copia && JSON.stringify(copia.contenido) === JSON.stringify(contenidoDeVersion(antesDeGuardar, 'ins')), '…con el horario de ANTES del cambio');
  ok(copia && copia.nombre === 'Antes de guardar cambios en «Instituto»', '…y un nombre que dice qué es');
  ok(JSON.stringify(b) === fotoBorrador, 'el borrador no se toca (lo cierra quien llama)');
  /* Otra vez, sin cambiar lo de ahora: la copia idéntica se reutiliza, no se duplica. */
  const b2 = conOp(abrir(antesDeGuardar), (s) => moverBloque(s, 'm', { inicio: '14:00', forzar: true })).borrador;
  const m2 = montar(clon(antesDeGuardar));
  await confirmarBorrador({ escritor: m2.w, leerEstado: m2.leerEstado, guardar: async () => ({ ok: false }), borrador: b2, hoy: HOY });
  m2.app.estado = clon(antesDeGuardar);
  const r2 = await confirmarBorrador({ escritor: m2.w, leerEstado: m2.leerEstado, guardar: m2.guardar, borrador: b2, hoy: HOY });
  ok(r2.resultado === 'guardado' && r2.copia.reutilizada && (await versionesDe(m2.w)).length === 1, 'si ya hay una copia idéntica, se reutiliza (no se duplica)');
}
{
  /* Lo que bloquea antes de escribir NADA (ni la copia). */
  const casos = [
    ['solo lectura', (m) => { m.app.soloLectura = true; }, 'no_aplicado', TEXTOS_CONFIRMAR.solo_lectura],
    ['sin llegar a la cuenta', (m) => { m.app.alDia = false; }, 'no_aplicado', TEXTOS_CONFIRMAR.no_al_dia],
    ['sin poder leer el historial', (m) => { m.d.fallarLectura(true); }, 'no_aplicado', TEXTOS_CONFIRMAR.sin_comprobar],
  ];
  for (const [nombre, preparar, resultado, texto] of casos) {
    const m = montar();
    const b = conOp(abrir(m.app.estado), (s) => moverBloque(s, 'm', { inicio: '11:00', forzar: true })).borrador;
    preparar(m);
    const r = await confirmarBorrador({ escritor: m.w, leerEstado: m.leerEstado, guardar: m.guardar, borrador: b, hoy: HOY });
    m.d.fallarLectura(false);
    ok(r.resultado === resultado && r.texto === texto && m.app.guardados.length === 0 && (await versionesDe(m.w)).length === 0, `${nombre}: no se escribe nada (ni la copia)`, `${r.resultado} · ${r.texto}`);
  }
  const m = montar();
  const choca = conOp(abrir(m.app.estado), (s) => moverBloque(s, 'm', { inicio: '12:00', forzar: true })).borrador;
  const r = await confirmarBorrador({ escritor: m.w, leerEstado: m.leerEstado, guardar: m.guardar, borrador: choca, hoy: HOY });
  ok(r.resultado === 'no_aplicado' && r.motivo === 'coincide' && /coincidiría/.test(r.texto) && m.app.guardados.length === 0 && (await versionesDe(m.w)).length === 0,
    'N-1: con una coincidencia nueva no se escribe nada (ni la copia), y se dice con qué', r.texto);
}
{
  /* La copia no llega: no se guarda el horario. */
  const m = montar();
  const b = conOp(abrir(m.app.estado), (s) => moverBloque(s, 'm', { inicio: '11:00', forzar: true })).borrador;
  m.d.directivas.push({ modo: 'perder-peticion' }, { modo: 'perder-peticion' }, { modo: 'perder-peticion' }, { modo: 'perder-peticion' });
  const r = await confirmarBorrador({ escritor: m.w, leerEstado: m.leerEstado, guardar: m.guardar, borrador: b, hoy: HOY });
  ok(r.resultado === 'copia_no' && r.texto === TEXTOS_CONFIRMAR.copia_no && m.app.guardados.length === 0, 'si la copia no se puede guardar o comprobar, el horario no se toca', `${r.resultado}`);
}
{
  /* Lo de ahora cambia mientras se guarda la copia: no se guarda (la copia queda, inofensiva). */
  const m = montar();
  const b = conOp(abrir(m.app.estado), (s) => moverBloque(s, 'm', { inicio: '11:00', forzar: true })).borrador;
  const original = m.leerEstado; let llamadas = 0;
  const leerEstado = () => { llamadas += 1; if (llamadas === 2) { m.app.estado = clon(m.app.estado); m.app.estado.bloques.find((x) => x.id === 'l').inicio = '08:00'; m.app.estado.bloques.find((x) => x.id === 'l').fin = '09:00'; } return original(); };
  const r = await confirmarBorrador({ escritor: m.w, leerEstado, guardar: m.guardar, borrador: b, hoy: HOY });
  ok(r.resultado === 'no_aplicado' && r.motivo === 'cambio_mientras' && m.app.guardados.length === 0 && (await versionesDe(m.w)).length === 1, 'si el horario cambia mientras se hace la copia, no se guarda (la copia queda)');
}
{
  /* Con «Sustituir por lo mío» la comprobación del borrador viejo se salta a propósito: lo que impide guardar sobre un
     horario que cambió MIENTRAS se hacía la copia es que lo de ahora siga siendo lo copiado. */
  const m = montar();
  const b = conOp(abrir(m.app.estado), (s) => moverBloque(s, 'm', { inicio: '11:00', forzar: true })).borrador;
  const original = m.leerEstado; let llamadas = 0;
  const leerEstado = () => { llamadas += 1; if (llamadas === 2) { m.app.estado = clon(m.app.estado); m.app.estado.bloques.find((x) => x.id === 'l').inicio = '08:00'; m.app.estado.bloques.find((x) => x.id === 'l').fin = '09:00'; } return original(); };
  const r = await confirmarBorrador({ escritor: m.w, leerEstado, guardar: m.guardar, borrador: b, hoy: HOY, sustituir: true });
  ok(r.resultado === 'no_aplicado' && r.motivo === 'cambio_mientras' && m.app.guardados.length === 0, '…también con «Sustituir por lo mío»: lo de ahora tiene que ser lo copiado');
  /* El historial incompleto o de una versión más nueva: no se guarda (no se puede hacer la copia de antes). */
  for (const [vista, texto, nombre] of [
    [{ completa: false, versiones: [] }, TEXTOS_CONFIRMAR.incompleto, 'incompleto'],
    [{ completa: true, versiones: [], formatoFuturo: ['x'] }, TEXTOS_CONFIRMAR.formato_nuevo, 'de una versión más nueva'],
  ]) {
    const m2 = montar();
    let creadas = 0;
    const escritor = { leer: async () => ({ ok: true, vista }), crearVersion: async () => { creadas += 1; return { estado: 'confirmada', opId: 'x' }; } };
    const b2 = conOp(abrir(m2.app.estado), (s) => moverBloque(s, 'm', { inicio: '11:00', forzar: true })).borrador;
    const r2 = await confirmarBorrador({ escritor, leerEstado: m2.leerEstado, guardar: m2.guardar, borrador: b2, hoy: HOY });
    ok(r2.resultado === 'no_aplicado' && r2.texto === texto && creadas === 0 && m2.app.guardados.length === 0, `historial ${nombre}: no se guarda, y se dice por qué`, r2.texto);
  }
}
{
  /* El guardado falla o queda pendiente: se dice, y el borrador sigue intacto. */
  const m = montar();
  const b = conOp(abrir(m.app.estado), (s) => moverBloque(s, 'm', { inicio: '11:00', forzar: true })).borrador;
  const antes = JSON.stringify(m.app.estado); const fotoB = JSON.stringify(b);
  const r = await confirmarBorrador({ escritor: m.w, leerEstado: m.leerEstado, guardar: async () => ({ ok: false, error: { message: 'Sin conexión.' } }), borrador: b, hoy: HOY });
  ok(r.resultado === 'no_guardado' && /Sin conexión\./.test(r.texto) && /Tu borrador sigue intacto/.test(r.texto), 'si el guardado falla: lo dice y el borrador sigue intacto', r.texto);
  ok(JSON.stringify(m.app.estado) === antes && JSON.stringify(b) === fotoB, '…y la agenda no ha cambiado');
  const r2 = await confirmarBorrador({ escritor: m.w, leerEstado: m.leerEstado, guardar: async () => { throw new Error('x'); }, borrador: b, hoy: HOY });
  ok(r2.resultado === 'no_guardado' && r2.texto === TEXTOS_CONFIRMAR.no_guardado, 'si el guardado se rompe, igual');
  const r3 = await confirmarBorrador({ escritor: m.w, leerEstado: m.leerEstado, guardar: async () => ({ ok: false, pendiente: true, error: { message: 'Pendiente de llegar a tu cuenta.' } }), borrador: b, hoy: HOY });
  ok(r3.resultado === 'pendiente' && r3.texto === 'Pendiente de llegar a tu cuenta.', 'si queda pendiente, se dice lo que dice el escritor (no «guardado»)');
}

seccion('12. La hoja de una actividad (F4-4)');
{
  const asign = [{ id: 's-fis', nombre: 'Física' }];
  /* Nueva, en varios días, con Más opciones. */
  const e = BASE(); const antes = JSON.stringify(e);
  const r = guardarHojaEnBorrador(e, { horarioId: 'ins', nombre: 'Física', dias: [3, 5], inicio: '11:00', fin: '12:00', asignaturas: asign, hoy: HOY,
    mas: { color: '#abcdef', aula: '2B', profesor: 'Ana', material: 'regla, compás', notas: 'Traer bata', repeticion: 'alternas', ancla: '2026-12-02' } });
  ok(!r.error && r.bloques.length === 2, 'nueva en dos días: dos clases', r.error);
  ok(JSON.stringify(e) === antes, 'no cambia lo que recibe');
  const act = r.estado.actividades.find((a) => a.id === r.bloques[0].actividadId);
  ok(act && act.asignaturaId === 's-fis' && !r.asignaturaNueva, 'se vincula con la Física de Estudios (no crea otra)');
  ok(act.color === '#abcdef' && act.persona === 'Ana' && act.material.join('|') === 'regla|compás', 'color, profesor y material van a la actividad');
  ok(r.bloques.every((b) => b.ubicacion === '2B' && b.notas === 'Traer bata'), 'aula y notas van a sus clases');
  ok(r.bloques.every((b) => b.recurrencia.clase === 'alternas' && b.recurrencia.ancla === '2026-11-30'), '«Cada dos semanas» empieza el lunes de la semana elegida');
  ok(guardarHojaEnBorrador(e, { horarioId: 'ins', nombre: 'X', dias: [1], inicio: '11:00', fin: '12:00', hoy: HOY, mas: { repeticion: 'alternas' } }).error === TEXTOS_HOJA.sin_ancla, '«Cada dos semanas» sin la semana en que empieza: no');
  ok(guardarHojaEnBorrador(e, { horarioId: 'ins', nombre: '', dias: [1], inicio: '11:00', fin: '12:00', hoy: HOY }).error === TEXTOS_HOJA.sin_nombre, 'sin nombre: no');
  ok(guardarHojaEnBorrador(e, { horarioId: 'ins', nombre: 'X', dias: [], inicio: '11:00', fin: '12:00', hoy: HOY }).error === TEXTOS_HOJA.sin_dias, 'sin días: no');
  ok(guardarHojaEnBorrador(e, { horarioId: 'ins', nombre: 'X', dias: [1], inicio: '12:00', fin: '11:00', hoy: HOY }).error === TEXTOS_HOJA.horas, 'fin antes que inicio: no');
  const nueva = guardarHojaEnBorrador(e, { horarioId: 'ins', nombre: 'Química', dias: [4], inicio: '08:00', fin: '09:00', hoy: HOY });
  ok(nueva.asignaturaNueva && nueva.asignaturaNueva.nombre === 'Química', 'en un horario de clases, una asignatura que no existe se propone para Estudios');

  /* Editar una clase: horas y días (se queda en el suyo y se copia a los demás). */
  const ed = guardarHojaEnBorrador(e, { horarioId: 'ins', bloqueId: 'm', nombre: 'Mates', dias: [1, 4], inicio: '10:30', fin: '11:30', hoy: HOY });
  const m = ed.estado.bloques.find((b) => b.id === 'm');
  ok(!ed.error && m.columnaId === 'i1' && m.inicio === '10:30' && m.fin === '11:30', 'editar: la clase se queda en su día con las horas nuevas', ed.error);
  ok(ed.bloques.length === 2 && ed.bloques.some((b) => b.id !== 'm' && b.columnaId === 'i4' && b.actividadId === 'a-mat'), '…y se copia al jueves con la misma actividad');
  ok(ed.estado.actividades.find((a) => a.id === 'a-mat').nombre === 'Mates', 'la actividad no cambia si el nombre es el mismo');
  const mv = guardarHojaEnBorrador(e, { horarioId: 'ins', bloqueId: 'm', nombre: 'Mates', dias: [3], inicio: '10:00', fin: '11:00', hoy: HOY });
  ok(mv.estado.bloques.find((b) => b.id === 'm').columnaId === 'i3' && mv.bloques.length === 1, 'si su día ya no está elegido, se mueve al elegido');

  /* Cambiar el nombre: pasa a otra actividad; la de antes no se renombra. */
  const rn = guardarHojaEnBorrador(e, { horarioId: 'ins', bloqueId: 'm', nombre: 'lengua', dias: [1], inicio: '10:00', fin: '11:00', hoy: HOY });
  ok(rn.estado.bloques.find((b) => b.id === 'm').actividadId === 'a-len', 'otro nombre que ya existe: la clase pasa a esa actividad');
  ok(rn.estado.actividades.find((a) => a.id === 'a-mat').nombre === 'Mates' && rn.estado.actividades.length === 4, '…sin renombrar la de antes ni crear otra');
  const rn2 = guardarHojaEnBorrador(e, { horarioId: 'ins', bloqueId: 'm', nombre: 'Dibujo', dias: [1], inicio: '10:00', fin: '11:00', hoy: HOY });
  const nuevaAct = rn2.estado.actividades.find((a) => a.id === rn2.estado.bloques.find((b) => b.id === 'm').actividadId);
  ok(nuevaAct && nuevaAct.nombre === 'Dibujo' && rn2.estado.bloques.length === e.bloques.length && rn2.asignaturaNueva?.nombre === 'Dibujo', 'un nombre nuevo: actividad nueva, sin clases de más, con su asignatura propuesta');
  ok(guardarHojaEnBorrador(e, { horarioId: 'ins', bloqueId: 'p', nombre: 'Piano', dias: [1], inicio: '10:00', fin: '11:00', hoy: HOY }).error === TEXTOS_HOJA.otro_horario, 'una clase de otro horario: no');
  ok(guardarHojaEnBorrador(e, { horarioId: 'ins', bloqueId: 'zz', nombre: 'X', dias: [1], inicio: '10:00', fin: '11:00', hoy: HOY }).error === TEXTOS_HOJA.no_existe, 'una clase que ya no está: no');
  ok(materialDeTexto('a,\n b , ,c').join('|') === 'a|b|c', 'material: por comas o por líneas');
  const unDia = { ...BASE(), horarios: [H('ins', 'Instituto', { tipo: 'otro', columnas: col('i', [1]) })] };
  const bD = conOp(abrir(unDia), (st) => guardarHojaEnBorrador(st, { horarioId: 'ins', nombre: 'Física', dias: [3], inicio: '11:00', fin: '12:00', hoy: HOY })).borrador;
  const lD = diferenciasDelBorrador(bD).lineas;
  ok(lD.length === 1 && /^\+ Física · miércoles 11:00–12:00$/.test(lD[0]), 'poner algo en un día que el horario no tenía: una sola línea, sin «otros datos»', JSON.stringify(lD));
  const bR = conOp(abrir(), (st) => ({ ...st, horarios: st.horarios.map((h) => (h.id !== 'ins' ? h : { ...h, columnas: h.columnas.map((c) => (c.dia === 2 ? { ...c, nombre: 'Martes raro' } : c)) })) })).borrador;
  ok(diferenciasDelBorrador(bR).lineas.some((l) => /otros datos/.test(l)), '…pero un día que cambia sí se cuenta');

  /* Como paso del borrador: se deshace de una vez y no sale del horario. */
  const b0 = abrir();
  const p = conOp(b0, (s) => guardarHojaEnBorrador(s, { horarioId: 'ins', nombre: 'Química', dias: [2, 4], inicio: '12:00', fin: '13:00', hoy: HOY, mas: { color: '#123456' } }));
  ok(p.aplicado && p.borrador.asignaturasNuevas.length === 1, 'en el borrador: un paso, con su asignatura nueva apuntada');
  ok(!hayCambiosEnBorrador(deshacerEnBorrador(p.borrador).borrador), '…que se deshace de una vez');
  const cambiaColor = conOp(b0, (s) => guardarHojaEnBorrador(s, { horarioId: 'ins', bloqueId: 'm', nombre: 'Mates', dias: [1], inicio: '10:00', fin: '11:00', hoy: HOY, mas: { color: '#999999' } }));
  ok(cambiaColor.aplicado && diferenciasDelBorrador(cambiaColor.borrador).lineas.some((l) => /Mates cambia en todos tus horarios/.test(l)), 'cambiar el color se ve como «cambia en todos tus horarios»');
}

seccion('13. La semana del borrador y copiar un día (F4-4)');
{
  const b = abrir();
  const s = semanaDelBorrador(b);
  ok(s.dias.length === 7 && s.dias[0].nombre === DIAS_LUNES && s.dias[6].dia === 7, 'siete días de lunes a domingo');
  ok(s.total === 2 && s.dias[0].clases.map((c) => c.nombre).join() === 'Mates' && s.dias[1].clases[0].nombre === 'Lengua', 'solo las clases de este horario, con su nombre');
  const solapa = conOp(b, (st) => guardarHojaEnBorrador(st, { horarioId: 'ins', nombre: 'Lengua', dias: [1], inicio: '10:30', fin: '11:30', hoy: HOY })).borrador;
  const s2 = semanaDelBorrador(solapa);
  ok(s2.dias[0].clases.length === 2 && s2.dias[0].clases.every((c) => c.coincide), 'dos clases que coinciden se marcan (sin bloquear en el borrador)');
  ok(s2.dias[0].clases[0].inicio <= s2.dias[0].clases[1].inicio, 'ordenadas por hora');
  const sinDia = abrir({ ...BASE(), horarios: [H('ins', 'Instituto', { columnas: [...col('i'), { id: 'iA', nombre: 'Día A', dia: null, posicion: 9 }] })], bloques: [B('m', 'ins', 1, '10:00', '11:00', 'a-mat'), { id: 'q', horarioId: 'ins', columnaId: 'iA', inicio: '08:00', fin: '09:00', actividadId: 'a-len' }] });
  const s3 = semanaDelBorrador(sinDia);
  ok(s3.dias.length === 8 && s3.dias[7].nombre === 'Día A' && s3.dias[7].clases.length === 1, 'una columna sin día de la semana (horario antiguo) se ve detrás, con su nombre');
  ok(semanaDelBorrador(null).total === 0, 'sin borrador, vacía');

  const e = BASE();
  const c = copiarDiaEnBorrador(e, { horarioId: 'ins', origenColumnaId: 'i1', diaDestino: 3, hoy: HOY });
  ok(!c.error && c.copiados === 1 && c.estado.bloques.some((x) => x.columnaId === 'i3' && x.actividadId === 'a-mat'), 'copiar el lunes al miércoles');
  const lleno = copiarDiaEnBorrador(e, { horarioId: 'ins', origenColumnaId: 'i1', diaDestino: 2, hoy: HOY });
  ok(lleno.error && lleno.existentes === 1, 'si el destino tiene actividades, pregunta (no mezcla en silencio)');
  const sust = copiarDiaEnBorrador(e, { horarioId: 'ins', origenColumnaId: 'i1', diaDestino: 2, sustituir: true, hoy: HOY });
  ok(!sust.error && !sust.estado.bloques.some((x) => x.id === 'l') && sust.estado.bloques.some((x) => x.columnaId === 'i2' && x.actividadId === 'a-mat'), '«Sustituir lo que hay»: lo de antes se va');
  ok(copiarDiaEnBorrador(e, { horarioId: 'ins', origenColumnaId: 'i1', diaDestino: 1, hoy: HOY }).error, 'al mismo día, no');
  ok(copiarDiaEnBorrador(e, { horarioId: 'ins', origenColumnaId: 'i5', diaDestino: 1, hoy: HOY }).error === 'Ese día está vacío.', 'un día vacío no se copia');
  const sinCol = copiarDiaEnBorrador({ ...e, horarios: [H('ins', 'Instituto', { columnas: col('i', [1]) })] }, { horarioId: 'ins', origenColumnaId: 'i1', diaDestino: 6, hoy: HOY });
  ok(!sinCol.error && sinCol.estado.horarios[0].columnas.some((x) => x.dia === 6), 'si el horario no tenía ese día, lo añade');
}

seccion('14. Arrastrar y cambiar la duración (F4-5)');
{
  const h = (o) => horasTrasArrastre(o);
  ok(PASO_ARRASTRE_MINUTOS === 5 && MINUTOS_POR_PIXEL_ARRASTRE === 1, 'un píxel es un minuto, y se ajusta de 5 en 5');
  ok(JSON.stringify(h({ inicio: '10:00', fin: '11:00', dy: 32 })) === JSON.stringify({ inicio: '10:30', fin: '11:30', cambia: true }), 'mover 32 px: media hora más tarde (ajustado), la misma duración');
  ok(h({ inicio: '10:00', fin: '11:00', dy: -61 }).inicio === '09:00', 'hacia arriba, más temprano');
  ok(h({ inicio: '10:00', fin: '11:00', dy: 2 }).cambia === false, 'un temblor de 2 px no cambia nada');
  ok(JSON.stringify(h({ inicio: '00:30', fin: '01:30', dy: -500 })) === JSON.stringify({ inicio: '00:00', fin: '01:00', cambia: true }), 'no se sale del día por arriba');
  ok(h({ inicio: '22:00', fin: '23:00', dy: 500 }).fin === '23:55', '…ni por abajo');
  ok(JSON.stringify(h({ inicio: '10:00', fin: '11:00', dy: 45, modo: 'duracion' })) === JSON.stringify({ inicio: '10:00', fin: '11:45', cambia: true }), 'el borde de abajo cambia solo la hora de fin');
  ok(h({ inicio: '10:00', fin: '11:00', dy: -500, modo: 'duracion' }).fin === '10:05', '…y nunca deja una duración de cero');
  ok(h({ inicio: '23:00', fin: '23:59', dy: 0 }).fin === '23:59' && h({ inicio: '23:00', fin: '23:59', dy: 0 }).cambia === false, 'una que ya acaba a las 23:59 se queda como está si no se mueve');
  ok(h({ inicio: '11:00', fin: '10:00', dy: 10 }) === null && h({ inicio: 'x', fin: '10:00' }) === null, 'horas que no valen: null');
  /* En el borrador (`arrastrarEnBorrador`): un paso, que se deshace. */
  const e = BASE();
  const b = abrir(e);
  const bl = (bor, id) => bor.estado.bloques.find((x) => x.id === id);
  const p = conOp(b, (s) => arrastrarEnBorrador(s, { bloqueId: 'm', dy: 60 }));
  ok(p.aplicado && bl(p.borrador, 'm').inicio === '11:00' && bl(p.borrador, 'm').fin === '12:00' && bl(p.borrador, 'm').columnaId === bl(b, 'm').columnaId, 'mover 60 px en el borrador: Mates de 11 a 12, en su mismo día');
  ok(bl(p.borrador, 'l').inicio === '09:00' && JSON.stringify(p.borrador.estado.bloques.filter((x) => x.horarioId !== 'ins')) === JSON.stringify(b.estado.bloques.filter((x) => x.horarioId !== 'ins')), '…las demás no se mueven (ni las de otros horarios)');
  ok(!hayCambiosEnBorrador(deshacerEnBorrador(p.borrador).borrador), '…y es un paso que se deshace');
  const d = conOp(b, (s) => arrastrarEnBorrador(s, { bloqueId: 'm', dy: 30, modo: 'duracion' }));
  ok(d.aplicado && bl(d.borrador, 'm').inicio === '10:00' && bl(d.borrador, 'm').fin === '11:30', 'el borde: dura hasta las 11:30 y empieza igual');
  /* Las horas salen de las que tiene AHORA en el borrador, no de lo que pintaba la pantalla. */
  const dos = conOp(p.borrador, (s) => arrastrarEnBorrador(s, { bloqueId: 'm', dy: 60 }));
  ok(bl(dos.borrador, 'm').inicio === '12:00', 'dos arrastres seguidos se suman (11 → 12), desde la hora del borrador');
  const quieto = conOp(b, (s) => arrastrarEnBorrador(s, { bloqueId: 'm', dy: 2 }));
  ok(!quieto.aplicado && !quieto.error && !hayCambiosEnBorrador(quieto.borrador), 'un temblor no es un paso ni un error');
  ok(conOp(b, (s) => arrastrarEnBorrador(s, { bloqueId: 'nada', dy: 60 })).error === 'Ese bloque ya no existe.', 'un bloque que no existe: error, y el borrador no cambia');
  ok(arrastrarEnBorrador(null, { bloqueId: 'm', dy: 60 }).error, 'sin datos, error (no revienta)');
  /* 🚨 N-1: el arrastre no se bloquea a medio editar (se marca), pero lo que coincide no se guarda. */
  const choque = conOp(b, (s) => arrastrarEnBorrador(s, { bloqueId: 'm', dy: 120 }));
  ok(choque.aplicado && bl(choque.borrador, 'm').inicio === '12:00', 'arrastrar Mates a las 12 (donde está Piano, de otro horario) se deja hacer en el borrador');
  const cc = confirmarBorradorEnEstado(e, choque.borrador, opc);
  /* Dentro del MISMO horario, el editor de siempre lo rechazaría sin `forzar`: en el borrador se deja (se marca). */
  const eMismo = { ...BASE(), bloques: [...BASE().bloques, B('m2', 'ins', 1, '11:00', '12:00', 'a-len')] };
  const encima = conOp(abrir(eMismo), (s) => arrastrarEnBorrador(s, { bloqueId: 'm', dy: 30 }));
  ok(encima.aplicado && !encima.error && bl(encima.borrador, 'm').inicio === '10:30', 'arrastrar Mates encima de Lengua (mismo horario, mismo día) se deja hacer en el borrador');
  ok(semanaDelBorrador(encima.borrador).dias.find((x) => x.dia === 1).clases.some((c) => c.id === 'm' && c.coincide), '…y se marca «Coincide con otra actividad»');
  const ccm = confirmarBorradorEnEstado(eMismo, encima.borrador, opc);
  ok(!ccm.aplicado && ccm.motivo === 'coincide', '🚨 …y tampoco se guarda');
  const largo = conOp(abrir(eMismo), (s) => arrastrarEnBorrador(s, { bloqueId: 'm', dy: 30, modo: 'duracion' }));
  ok(largo.aplicado && bl(largo.borrador, 'm').fin === '11:30', 'estirar Mates hasta pisar a Lengua, lo mismo: se deja y se marca');
  ok(!cc.aplicado && cc.motivo === 'coincide' && cc.estado === e, '🚨 …pero no se puede guardar: N-1, la agenda entera');
}

seccion('15. Franjas horarias en el borrador (F4-6)');
{
  const F = (id, inicio, fin, posicion, extra = {}) => ({ id, inicio, fin, etiqueta: '', posicion, visible: true, tipo: 'hora', color: '', ...extra });
  const conFranjas = () => {
    const e = BASE();
    e.horarios[0] = { ...e.horarios[0], filas: [F('f1', '09:00', '10:00', 0), F('f2', '10:00', '11:00', 1), F('f3', '11:00', '11:30', 2, { etiqueta: 'Recreo' })] };
    return e;
  };
  const e = conFranjas();
  const b = abrir(e);
  const fr = franjasDelBorrador(b);
  ok(fr.map((f) => f.id).join() === 'f1,f2,f3' && fr[2].etiqueta === 'Recreo' && fr[2].minutos === 30, 'las franjas del horario, en su orden, con nombre y duración');
  ok(fr.find((f) => f.id === 'f2').actividades === 1 && fr.find((f) => f.id === 'f1').actividades === 1, '…y cuántas actividades caen en cada una (Mates 10–11 en f2; Lengua 9–10 en f1)');
  ok(franjasDelBorrador(abrir(e, 'con')).length === 0 && franjasDelBorrador(null).length === 0, 'un horario sin franjas, o sin borrador: ninguna');

  /* Añadir. */
  const a1 = conOp(b, (s) => anadirFranjaEnBorrador(s, { horarioId: 'ins' }));
  const nuevas = franjasDelBorrador(a1.borrador);
  ok(a1.aplicado && nuevas.length === 4 && nuevas[3].inicio === '11:30' && nuevas[3].fin === '12:00', '«Añadir franja» sin horas continúa a la última (11:30–12:00)');
  const a2 = conOp(b, (s) => anadirFranjaEnBorrador(s, { horarioId: 'ins', inicio: '12:00', fin: '13:00', etiqueta: 'Comida' }));
  ok(a2.aplicado && franjasDelBorrador(a2.borrador).some((f) => f.inicio === '12:00' && f.etiqueta === 'Comida'), 'con horas y nombre');
  const a3 = conOp(b, (s) => anadirFranjaEnBorrador(s, { horarioId: 'ins', inicio: '13:00', fin: '12:00' }));
  ok(!a3.aplicado && a3.error === TEXTOS_FRANJAS.horas, '🐛 P15: horas imposibles se dicen y no se añade');

  /* Editar. */
  const e1 = conOp(b, (s) => editarFranjaEnBorrador(s, { horarioId: 'ins', filaId: 'f3', inicio: '11:00', fin: '11:20', etiqueta: 'Patio' }));
  ok(e1.aplicado && franjasDelBorrador(e1.borrador).find((f) => f.id === 'f3').fin === '11:20' && franjasDelBorrador(e1.borrador).find((f) => f.id === 'f3').etiqueta === 'Patio', 'editar horas y nombre');
  const e2 = conOp(b, (s) => editarFranjaEnBorrador(s, { horarioId: 'ins', filaId: 'f3', inicio: '12:00' }));
  ok(!e2.aplicado && e2.error === TEXTOS_FRANJAS.horas, '🐛 P15: un inicio después del fin AVISA (antes se ignoraba en silencio)');
  ok(conOp(b, (s) => editarFranjaEnBorrador(s, { horarioId: 'ins', filaId: 'nada', inicio: '08:00' })).error === TEXTOS_FRANJAS.no_existe, 'una franja que no existe');
  ok(conOp(b, (s) => editarFranjaEnBorrador(s, { horarioId: 'ins', filaId: 'f1', etiqueta: 'Primera' })).aplicado, 'solo el nombre, sin tocar las horas');

  /* Quitar: las actividades se quedan con su hora. */
  const q = conOp(b, (s) => quitarFranjaEnBorrador(s, { horarioId: 'ins', filaId: 'f2' }));
  const mq = q.borrador.estado.bloques.find((x) => x.id === 'm');
  ok(q.aplicado && franjasDelBorrador(q.borrador).length === 2 && mq.inicio === '10:00' && mq.fin === '11:00', 'quitar una franja no borra ni mueve la actividad que caía en ella');
  ok(conOp(b, (s) => quitarFranjaEnBorrador(s, { horarioId: 'ins', filaId: 'nada' })).error === TEXTOS_FRANJAS.no_existe, 'quitar una que no existe: error');

  /* Generar. */
  const g1 = conOp(b, (s) => generarFranjasEnBorrador(s, { horarioId: 'ins', desde: '08:00', hasta: '12:00', intervalo: 60 }));
  ok(g1.aplicado && franjasDelBorrador(g1.borrador).map((f) => `${f.inicio}-${f.fin}`).join() === '08:00-09:00,09:00-10:00,10:00-11:00,11:00-12:00', '«Generar franjas» 8–12 cada 60 min: cuatro franjas, sustituyen a las de antes');
  ok(JSON.stringify(g1.borrador.estado.bloques.map((x) => [x.id, x.inicio, x.fin])) === JSON.stringify(b.estado.bloques.map((x) => [x.id, x.inicio, x.fin])), '…y ninguna actividad cambia de hora');
  const g2 = conOp(b, (s) => generarFranjasEnBorrador(s, { horarioId: 'ins', desde: '15:00', hasta: '18:00', intervalo: 60 }));
  ok(!g2.aplicado && !g2.error && g2.resultado.pregunta && g2.resultado.pregunta.huerfanos === 2, 'si dejaría actividades fuera de todas las franjas, pregunta antes (2 fuera) y no aplica');
  const g3 = conOp(b, (s) => generarFranjasEnBorrador(s, { horarioId: 'ins', desde: '15:00', hasta: '18:00', intervalo: 60, confirmado: true }));
  ok(g3.aplicado && franjasDelBorrador(g3.borrador).length === 3, '…y con «Hacerlo igualmente», se aplica');
  ok(conOp(b, (s) => generarFranjasEnBorrador(s, { horarioId: 'ins', desde: '12:00', hasta: '08:00' })).error === TEXTOS_FRANJAS.horas, 'desde después de hasta: error');
  ok(conOp(b, (s) => generarFranjasEnBorrador(s, { horarioId: 'ins', desde: '08:00', hasta: '08:30', intervalo: 60 })).error === TEXTOS_FRANJAS.ninguna, 'un intervalo que no cabe: «no sale ninguna franja»');
  ok(!hayCambiosEnBorrador(deshacerEnBorrador(g1.borrador).borrador), 'generar es un paso que se deshace');

  /* Las franjas solo son del horario del borrador, y cuentan en el resumen; no cambian la agenda (N-1 no se queja). */
  ok(JSON.stringify(g1.borrador.estado.horarios.filter((h) => h.id !== 'ins')) === JSON.stringify(b.estado.horarios.filter((h) => h.id !== 'ins')), 'los demás horarios no se tocan');
  ok(diferenciasDelBorrador(g1.borrador).lineas.includes('~ Cambian las franjas horarias'), 'el resumen dice «Cambian las franjas horarias»');
  const cf = confirmarBorradorEnEstado(e, g1.borrador, opc);
  ok(cf.aplicado === true, `cambiar franjas no es una coincidencia: se puede guardar (${cf.motivo || 'ok'})`);

  /* Crear rápido: las franjas libres de un día. */
  const lunes = semanaDelBorrador(b).dias.find((x) => x.dia === 1);
  ok(franjasLibresDelDia(fr, lunes.clases).map((f) => f.id).join() === 'f1,f3', 'el lunes (Mates 10–11) tiene libres la de 9 y el recreo');
  ok(franjasLibresDelDia([{ id: 'x', conHora: false, minutos: 0 }], []).length === 0 && franjasLibresDelDia(null, null).length === 0, 'las filas sin hora no son franjas libres');
}

seccion('16. Duplicar una actividad en el borrador (F4-6)');
{
  const e = BASE();
  const b = abrir(e);
  const d = conOp(b, (s) => duplicarEnBorrador(s, { bloqueId: 'm', hoy: HOY }));
  const copia = d.resultado && d.resultado.bloque;
  ok(d.aplicado && copia && copia.id !== 'm' && copia.columnaId === 'i1' && copia.inicio === '11:00' && copia.fin === '12:00', 'la copia de Mates (lu. 10–11) va al mismo día, justo detrás: 11–12');
  ok(copia && copia.actividadId === 'a-mat' && d.borrador.estado.bloques.filter((x) => x.horarioId === 'ins').length === 3, '…es la misma actividad, y la original sigue');
  ok(diferenciasDelBorrador(d.borrador).anadidas.length === 1, '…el resumen la cuenta como añadida');
  ok(!hayCambiosEnBorrador(deshacerEnBorrador(d.borrador).borrador), '…y se deshace');
  const tarde = { ...BASE(), bloques: [B('t', 'ins', 1, '22:00', '23:30', 'a-mat')] };
  const dt = conOp(abrir(tarde), (s) => duplicarEnBorrador(s, { bloqueId: 't', hoy: HOY }));
  ok(dt.aplicado && dt.resultado.bloque.inicio === '22:00' && semanaDelBorrador(dt.borrador).dias.find((x) => x.dia === 1).clases.every((c) => c.coincide), 'si detrás no cabe en el día, a la misma hora, marcada «Coincide» (se deja hacer en el borrador)');
  ok(!confirmarBorradorEnEstado(tarde, dt.borrador, opc).aplicado, '🚨 …y así no se guarda (N-1)');
  ok(conOp(b, (s) => duplicarEnBorrador(s, { bloqueId: 'nada', hoy: HOY })).error === 'Ese bloque ya no existe.', 'una que no existe: error, nada cambia');
}

seccion('17. «Vincular con…» una asignatura de Estudios (F4-6)');
{
  const ASIG = [{ id: 'as-fis', nombre: 'Física y Química' }, { id: 'as-his', nombre: 'Historia' }];
  const e = BASE();
  const b = abrir(e);
  const hoja = (bor, mas, extra = {}) => conOp(bor, (s) => guardarHojaEnBorrador(s, { horarioId: 'ins', bloqueId: 'm', nombre: 'Mates', dias: [1], inicio: '10:00', fin: '11:00', mas, asignaturas: ASIG, hoy: HOY, ...extra }));
  const v = hoja(b, { asignaturaId: 'as-fis' });
  const act = (bor) => bor.estado.actividades.find((a) => a.id === 'a-mat');
  ok(v.aplicado && act(v.borrador).asignaturaId === 'as-fis', 'vincular Mates con «Física y Química»: la actividad apunta a esa asignatura');
  const clase = (bor) => semanaDelBorrador(bor, { asignaturas: ASIG }).dias.find((x) => x.dia === 1).clases.find((c) => c.id === 'm');
  ok(clase(v.borrador).nombre === 'Física y Química' && clase(v.borrador).asignaturaId === 'as-fis' && clase(v.borrador).vinculoExiste, '…y se ve con el nombre que pone Estudios');
  ok(diferenciasDelBorrador(v.borrador, { asignaturas: ASIG }).lineas.some((l) => /cambia en todos tus horarios/.test(l)), '…el resumen avisa de que cambia en todos sus horarios');
  ok(!hayCambiosEnBorrador(deshacerEnBorrador(v.borrador).borrador), '…y se deshace');
  const d = conOp(v.borrador, (s) => guardarHojaEnBorrador(s, { horarioId: 'ins', bloqueId: 'm', nombre: 'Física y Química', dias: [1], inicio: '10:00', fin: '11:00', mas: { asignaturaId: null }, asignaturas: ASIG, hoy: HOY }));
  ok(d.aplicado && act(d.borrador).asignaturaId === null && act(d.borrador).nombre === 'Física y Química', '«Desvincular»: deja de ser la asignatura y se queda con su nombre');
  ok(hoja(b, { asignaturaId: 'as-nada' }).error === TEXTOS_HOJA.vinculo, 'una asignatura que no está en Estudios: se dice, no se vincula');
  const sinMas = hoja(b, { aula: '2B' });
  ok(sinMas.aplicado && act(sinMas.borrador).asignaturaId === null, 'sin elegirlo no se vincula (aunque haya asignaturas)');
  const parecida = conOp(b, (s) => guardarHojaEnBorrador(s, { horarioId: 'ins', bloqueId: 'm', nombre: 'Mates', dias: [1], inicio: '10:00', fin: '11:00', asignaturas: [{ id: 'as-mat', nombre: 'Mates' }], hoy: HOY }));
  ok(!parecida.aplicado || act(parecida.borrador).asignaturaId === null, 'una actividad que ya existe no se vincula sola por llamarse igual que una asignatura');
  const huerfana = { ...BASE(), actividades: BASE().actividades.map((a) => (a.id === 'a-mat' ? { ...a, asignaturaId: 'as-borrada' } : a)) };
  ok(clase(abrir(huerfana)).asignaturaId === 'as-borrada' && !clase(abrir(huerfana)).vinculoExiste, 'si la asignatura ya no existe en Estudios, se sabe (para decirlo)');
}

console.log(`\n${fallos ? `✗ ${fallos} de ${n} comprobaciones fallidas` : `✓ ${n} comprobaciones`}`);
process.exit(fallos ? 1 : 0);
