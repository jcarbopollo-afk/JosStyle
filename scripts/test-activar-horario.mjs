// ============================================================================
// HORARIOS · FASE 3 · PASO 2 — LA COMPROBACIÓN DE COINCIDENCIAS AL ACTIVAR
//
// `src/lib/activarHorario.js`: antes de activar un horario se calculan sus
// coincidencias con lo que ya cuenta en la agenda, sin guardar nada; si hay una
// nueva, no se activa (ni a medias). `docs/17` Anexo §4, `docs/19` §5.4,
// `docs/20` §10.3 y `docs/03` C-92 (confirmado por Josué el 2026-11-29).
//
// 🚨 La regla de fondo es N-1 (C-92, continuación del 2026-11-29): se compara
// la agenda de ANTES con la de DESPUÉS de activar, y bloquea lo que está después
// y no antes. Por eso la referencia es el detector que ya existe
// (`conflictosDelDia`) recorriendo día a día las dos agendas y restándolas.
// ============================================================================

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  comprobarActivacion, activarHorarioComprobado, diasQueMirar, PERIODO_DE_LA_AGENDA,
} from '../src/lib/activarHorario.js';
import { conflictosDelDia, horarioVigente, normalizarHorarioTop } from '../src/lib/horario.js';
import { archivarHorario } from '../src/lib/horarioEstructura.js';
import { estadoDeHorario } from '../src/lib/estadosHorario.js';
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
/** Un horario con una columna por día de la semana. */
const horario = (hid, nombre, extra = {}) => ({ id: hid, nombre, columnas: DIAS.map((d) => ({ id: `${hid}-c${d}`, dia: d })), ...extra });
/** Una clase en el día `d` (1 = lunes). */
const clase = (hid, bid, d, inicio, fin, titulo, extra = {}) => ({ id: bid, horarioId: hid, columnaId: `${hid}-c${d}`, inicio, fin, titulo, ...extra });

const INSTITUTO = horario('ins', 'Instituto', { activo: true });
const CONSERVATORIO = horario('con', 'Conservatorio', { activo: false });
const base = (extra = {}) => ({
  horarios: [INSTITUTO, CONSERVATORIO],
  bloques: [
    clase('ins', 'ins-mat', 1, '08:00', '09:00', 'Matemáticas'),
    clase('ins', 'ins-ing', 2, '10:00', '11:00', 'Inglés'),
  ],
  excepciones: [],
  ...extra,
});

/* La referencia de N-1: el recorrido completo, día a día, de la agenda de
   ANTES y la de DESPUÉS de activar, con el detector de siempre, restando una de
   otra (como multiconjunto). Sin fronteras ni atajos: lo que la comprobación
   tiene que dar. Devuelve los momentos nuevos y los que ya estaban. */
const claveEv = (e) => [e.horarioId, e.bloqueId, e.origen, e.titulo, e.inicio, e.fin].join('|');
const momento = (f, p, o, con) => {
  const dia = new Date(`${f}T00:00:00`).getDay();
  const cuando = p.origen === 'horario' && o.origen === 'horario' ? `d${dia}` : f;
  return [con, cuando, p.horarioNombre, p.titulo, p.inicio, p.fin, o.horarioNombre, o.titulo, o.inicio, o.fin].join('|');
};
function n1DiaADia(estado, horarioId, hoy, hastaDia) {
  const antes = normalizarHorarioTop(estado);
  const despues = { ...antes, horarios: antes.horarios.map((h) => (h.id === horarioId ? { ...h, activo: true } : h)) };
  const nuevos = new Set(); const existentes = new Set(); let desaparecidas = 0;
  for (let f = hoy; f <= hastaDia; f = addDays(f, 1)) {
    const previas = new Map();
    for (const [a, b] of conflictosDelDia(antes, f)) {
      const k = [claveEv(a), claveEv(b)].sort().join('#');
      previas.set(k, (previas.get(k) || 0) + 1);
    }
    for (const [a, b] of conflictosDelDia(despues, f)) {
      const k = [claveEv(a), claveEv(b)].sort().join('#');
      if (previas.get(k)) { previas.set(k, previas.get(k) - 1); existentes.add(momento(f, a, b, '')); continue; }
      const [p, o] = b.horarioId === horarioId && a.horarioId !== horarioId ? [b, a] : [a, b];
      const deP = p.horarioId === horarioId; const deO = o.horarioId === horarioId;
      nuevos.add(momento(f, p, o, deP && deO ? 'mismo_horario' : deP || deO ? 'otro_horario' : 'otra'));
    }
    desaparecidas += [...previas.values()].reduce((x, y) => x + y, 0);
  }
  return { nuevos, existentes, desaparecidas };
}
const recorridoCompleto = (estado, horarioId, hoy, hastaDia) => n1DiaADia(estado, horarioId, hoy, hastaDia).nuevos;
const deMomentos = (lista, conCon) => new Set(lista.map((m) => {
  const dia = new Date(`${m.primeraFecha}T00:00:00`).getDay();
  return [conCon ? m.con : '', m.soloEseDia ? m.primeraFecha : `d${dia}`, m.propia.horario, m.propia.titulo, m.propia.inicio, m.propia.fin, m.otra.horario, m.otra.titulo, m.otra.inicio, m.otra.fin].join('|');
}));
const momentosDe = (r) => deMomentos(r.nuevas, true);
const mismos = (a, b) => a.size === b.size && [...a].every((x) => b.has(x));

/* ═════════════════════════════════════════════════════════════════════════ */
console.log('\n── 1. Casos normales: nada coincide → se puede activar ──');
{
  const e = base({ bloques: [...base().bloques, clase('con', 'con-pia', 1, '17:00', '18:00', 'Piano')] });
  const r = comprobarActivacion(e, 'con', { hoy: HOY });
  eq([r.puedeActivar, r.motivo, r.nuevas.length, r.frases], [true, '', 0, []], 'Piano el lunes por la tarde no coincide con nada: se puede activar');
  eq([r.horarioId, r.nombre], ['con', 'Conservatorio'], 'dice qué horario y con su nombre');
  eq([r.desde, r.diasMirados > 0], [HOY, true], 'mira desde hoy');
  ok(r.diasMirados <= 3 * PERIODO_DE_LA_AGENDA, `sin fechas ni excepciones mira pocos días (${r.diasMirados}), no años`);

  const toca = base({ bloques: [...base().bloques, clase('con', 'con-pia', 1, '09:00', '10:00', 'Piano')] });
  eq(comprobarActivacion(toca, 'con', { hoy: HOY }).puedeActivar, true, 'tocarse no es coincidir: Piano de 9 a 10 justo después de Matemáticas de 8 a 9 (seSolapan)');

  const otroDia = base({ bloques: [...base().bloques, clase('con', 'con-pia', 3, '08:00', '09:00', 'Piano')] });
  eq(comprobarActivacion(otroDia, 'con', { hoy: HOY }).puedeActivar, true, 'a la misma hora pero el miércoles: no coincide');

  const vacio = base();
  eq(comprobarActivacion(vacio, 'con', { hoy: HOY }).puedeActivar, true, 'un horario sin clases se puede activar');

  const solo = { horarios: [CONSERVATORIO], bloques: [clase('con', 'con-pia', 1, '08:00', '09:00', 'Piano')] };
  eq(comprobarActivacion(solo, 'con', { hoy: HOY }).puedeActivar, true, 'si no hay ningún otro horario, nada puede coincidir');

  const r2 = activarHorarioComprobado(e, 'con', { hoy: HOY });
  eq([r2.aplicado, r2.estado.horarios.find((h) => h.id === 'con').activo, !!r2.estado.horarios.find((h) => h.id === 'con').archivado], [true, true, false],
    'activarHorarioComprobado lo deja activo (y sigue sin archivar)');
  eq(estadoDeHorario(r2.estado.horarios.find((h) => h.id === 'con'), HOY).id, 'activo', '…y la capa de lectura (paso 1) lo ve «activo»');
}

/* ═════════════════════════════════════════════════════════════════════════ */
console.log('\n── 2. Coincidencias que ya existían: se enseñan y no bloquean (docs/19 §5.4) ──');
{
  const GIM = horario('gim', 'Gimnasio', { activo: true });
  const e = {
    horarios: [INSTITUTO, GIM, CONSERVATORIO],
    bloques: [
      clase('ins', 'ins-mat', 1, '08:00', '09:00', 'Matemáticas'),
      clase('gim', 'gim-pes', 1, '08:30', '09:30', 'Pesas'), // ya coincide con Matemáticas
      clase('con', 'con-pia', 4, '17:00', '18:00', 'Piano'),
    ],
  };
  const r = comprobarActivacion(e, 'con', { hoy: HOY });
  eq([r.puedeActivar, r.nuevas.length, r.existentes.length], [true, 0, 1], 'Instituto y Gimnasio ya coincidían: la activación de Conservatorio no se bloquea por eso');
  eq(r.desaparecidas, [], '…y activar no hace desaparecer ninguna');
  eq([r.existentes[0].dia, r.existentes[0].propia.titulo, r.existentes[0].otra.titulo].sort(), ['Matemáticas', 'Pesas', 'lunes'].sort(), '…pero se informa de cuál es');
  ok(r.existentes[0].veces >= 1, '…con las veces que se ha visto en lo mirado');

  // Internas: dos clases del propio horario que coinciden (puestas con «Ponerlo
  // igualmente» mientras estaba desactivado). 🔄 Se da la vuelta (decisión 1 del
  // 2026-11-29): antes «no bloquean»; con N-1 bloquean, porque HOY no están en
  // la agenda y DESPUÉS sí.
  const internas = {
    horarios: [INSTITUTO, CONSERVATORIO],
    bloques: [
      clase('ins', 'ins-mat', 1, '08:00', '09:00', 'Matemáticas'),
      clase('con', 'con-pia', 4, '17:00', '18:00', 'Piano'),
      clase('con', 'con-sol', 4, '17:30', '18:30', 'Solfeo'),
    ],
  };
  const ri = comprobarActivacion(internas, 'con', { hoy: HOY });
  eq([ri.puedeActivar, ri.motivo, ri.nuevas.length, ri.internas.length], [false, 'coincide', 1, 1], '🔄 dos clases del propio horario que coinciden: hoy no están en la agenda y después sí → N-1 las da por nuevas y BLOQUEAN');
  eq([ri.internas[0].con, ri.internas[0].propia.horario, ri.internas[0].otra.horario], ['mismo_horario', 'Conservatorio', 'Conservatorio'], '…las dos son del horario que se activa, marcadas `mismo_horario`');
  eq([ri.porHorario, ri.frases], [[], ['Conservatorio tiene actividades que coinciden entre sí en 1 momento de la semana']],
    '…y no se compara el horario consigo mismo como si fueran dos: no hay «Conservatorio coincide con Conservatorio», sino su propia frase');

  // Una existente y una nueva a la vez: la nueva bloquea, la existente sigue informada.
  const mezcla = copia(e);
  mezcla.bloques.push(clase('con', 'con-arm', 1, '08:45', '09:15', 'Armonía'));
  const rm = comprobarActivacion(mezcla, 'con', { hoy: HOY });
  ok(!rm.puedeActivar && rm.nuevas.length === 2 && rm.existentes.length === 1, `con una existente y una nueva: bloquea por la nueva (nuevas ${rm.nuevas.length}: Matemáticas y Pesas), la existente sigue aparte (${rm.existentes.length})`);
}

/* ═════════════════════════════════════════════════════════════════════════ */
console.log('\n── 3. Coincidencias nuevas: bloquean, y dice cuáles (docs/20 §10.3) ──');
{
  const e = base({ bloques: [...base().bloques, clase('con', 'con-pia', 2, '10:30', '11:30', 'Piano')] });
  const r = comprobarActivacion(e, 'con', { hoy: HOY });
  eq([r.puedeActivar, r.motivo, r.nuevas.length], [false, 'coincide', 1], 'Piano el martes de 10:30 a 11:30 coincide con Inglés: no se puede activar');
  const m = r.nuevas[0];
  eq([m.dia, m.soloEseDia, m.propia, m.otra],
    ['martes', false, { titulo: 'Piano', horario: 'Conservatorio', inicio: '10:30', fin: '11:30', origen: 'horario' },
      { titulo: 'Inglés', horario: 'Instituto', inicio: '10:00', fin: '11:00', origen: 'horario' }],
    'el momento: el día, lo suyo y lo otro, con su horario y sus horas');
  ok(m.veces >= 2, `se repite todas las semanas (visto ${m.veces} veces en lo mirado), y cuenta UNA vez como momento`);
  eq(r.frases, ['Conservatorio coincide con Instituto en 1 momento de la semana'], 'la frase de docs/20 §10.3');

  const dos = copia(e);
  dos.bloques.push(clase('con', 'con-sol', 1, '08:30', '09:30', 'Solfeo'));
  eq(comprobarActivacion(dos, 'con', { hoy: HOY }).frases, ['Conservatorio coincide con Instituto en 2 momentos de la semana'], '«en 2 momentos de la semana»');

  const tres = copia(dos);
  tres.horarios.push(horario('aca', 'Academia', { activo: true }));
  tres.bloques.push(clase('aca', 'aca-ale', 1, '09:00', '10:00', 'Alemán'));
  const rt = comprobarActivacion(tres, 'con', { hoy: HOY });
  eq(rt.porHorario, [{ nombre: 'Instituto', momentos: 2 }, { nombre: 'Academia', momentos: 1 }], 'con dos horarios: los momentos de cada uno');
  eq(rt.frases.length, 2, '…y una frase por horario');

  // Lo que no cuenta no coincide.
  const conDesactivado = copia(e);
  conDesactivado.horarios = [{ ...INSTITUTO, activo: false }, CONSERVATORIO];
  eq(comprobarActivacion(conDesactivado, 'con', { hoy: HOY }).puedeActivar, true, 'contra un horario desactivado no coincide nada (no está en la agenda)');
  const conArchivado = copia(e);
  conArchivado.horarios = [{ ...INSTITUTO, archivado: true }, CONSERVATORIO];
  eq(comprobarActivacion(conArchivado, 'con', { hoy: HOY }).puedeActivar, true, 'ni contra uno archivado');
  const caducado = copia(e);
  caducado.horarios = [{ ...INSTITUTO, hasta: '2026-11-20' }, CONSERVATORIO];
  eq(comprobarActivacion(caducado, 'con', { hoy: HOY }).puedeActivar, true, 'ni contra uno que ya terminó');

  // Lo que empieza más tarde SÍ coincide, aunque sea dentro de meses.
  const futuro = copia(e);
  futuro.horarios = [{ ...INSTITUTO, desde: '2027-09-15' }, CONSERVATORIO];
  const rf = comprobarActivacion(futuro, 'con', { hoy: HOY });
  eq([rf.puedeActivar, rf.nuevas[0]?.primeraFecha >= '2027-09-15'], [false, true], 'Instituto empieza en septiembre de 2027: la coincidencia se ve ya, aunque falten meses');

  // Y el propio horario: si termina antes de que empiece el otro, no coincide.
  const separados = copia(futuro);
  separados.horarios = [{ ...INSTITUTO, desde: '2027-09-15' }, { ...CONSERVATORIO, hasta: '2027-06-30' }];
  eq(comprobarActivacion(separados, 'con', { hoy: HOY }).puedeActivar, true, 'Conservatorio acaba en junio y el Instituto empieza en septiembre: no coinciden');

  const empiezaLuego = copia(e);
  empiezaLuego.horarios = [INSTITUTO, { ...CONSERVATORIO, desde: '2027-01-11' }];
  const rl = comprobarActivacion(empiezaLuego, 'con', { hoy: HOY });
  eq([rl.puedeActivar, rl.desde], [false, '2027-01-11'], 'con su «desde» en enero, mira desde enero (y coincide)');

  const caducadoPropio = copia(e);
  caducadoPropio.horarios = [INSTITUTO, { ...CONSERVATORIO, hasta: '2026-06-30' }];
  const rcp = comprobarActivacion(caducadoPropio, 'con', { hoy: HOY });
  eq([rcp.puedeActivar, rcp.diasMirados], [true, 0], 'un horario que ya terminó no sale en la agenda: no hay nada que mirar ni que coincida');
}

/* ═════════════════════════════════════════════════════════════════════════ */
console.log('\n── 4. Excepciones, días libres y semanas alternas (lo que ya hace resolverDia) ──');
{
  const e = base({ bloques: [...base().bloques, clase('con', 'con-pia', 3, '10:00', '11:00', 'Piano')] });
  eq(comprobarActivacion(e, 'con', { hoy: HOY }).puedeActivar, true, 'Piano el miércoles: sin nada a esa hora');

  const anadida = copia(e);
  anadida.excepciones = [{ id: 'x1', fecha: '2026-12-16', tipo: 'anadido', horarioId: 'ins', cambios: { titulo: 'Excursión', inicio: '09:00', fin: '13:00' } }];
  const ra = comprobarActivacion(anadida, 'con', { hoy: HOY });
  eq([ra.puedeActivar, ra.nuevas.length, ra.nuevas[0]?.soloEseDia, ra.nuevas[0]?.primeraFecha, ra.nuevas[0]?.otra.origen],
    [false, 1, true, '2026-12-16', 'anadido'], 'una excursión añadida el miércoles 16 coincide con Piano ese día: bloquea, y dice que es solo ese día');

  const pasada = copia(anadida);
  pasada.excepciones[0].fecha = '2026-11-25';
  eq(comprobarActivacion(pasada, 'con', { hoy: HOY }).puedeActivar, true, 'si la excursión ya pasó, no cuenta');

  const libre = copia(anadida);
  libre.excepciones.push({ id: 'x2', fecha: '2026-12-16', tipo: 'dia_libre', horarioId: 'con' });
  eq(comprobarActivacion(libre, 'con', { hoy: HOY }).puedeActivar, true, 'si ese día es libre en Conservatorio, no hay Piano y no coincide');

  const cancelada = copia(anadida);
  cancelada.excepciones.push({ id: 'x3', fecha: '2026-12-16', tipo: 'cancelado', bloqueId: 'con-pia' });
  eq(comprobarActivacion(cancelada, 'con', { hoy: HOY }).puedeActivar, true, 'si Piano se cancela ese día, tampoco');

  const movida = base({ bloques: [...base().bloques, clase('con', 'con-pia', 2, '12:00', '13:00', 'Piano')] });
  movida.excepciones = [{ id: 'x4', fecha: '2026-12-08', tipo: 'modificado', bloqueId: 'con-pia', cambios: { inicio: '10:30', fin: '11:30' } }];
  const rmv = comprobarActivacion(movida, 'con', { hoy: HOY });
  eq([rmv.puedeActivar, rmv.nuevas[0]?.soloEseDia, rmv.nuevas[0]?.primeraFecha, rmv.nuevas[0]?.propia.origen], [false, true, '2026-12-08', 'modificado'],
    'Piano movido «solo este día» encima de Inglés: coincide ese martes');

  // Alternas: Piano en las semanas del 30-nov; Inglés alterno en las otras.
  const alt = (anclaIng, anclaPia) => ({
    horarios: [INSTITUTO, CONSERVATORIO],
    bloques: [
      clase('ins', 'ins-ing', 2, '10:00', '11:00', 'Inglés', { recurrencia: { clase: 'alternas', ancla: anclaIng } }),
      clase('con', 'con-pia', 2, '10:00', '11:00', 'Piano', { recurrencia: { clase: 'alternas', ancla: anclaPia } }),
    ],
  });
  eq(comprobarActivacion(alt('2026-12-01', '2026-12-08'), 'con', { hoy: HOY }).puedeActivar, true, 'semanas alternas que no caen en la misma semana: no coinciden');
  eq(comprobarActivacion(alt('2026-12-01', '2026-12-15'), 'con', { hoy: HOY }).puedeActivar, false, 'alternas de la misma semana: coinciden');
}

/* ═════════════════════════════════════════════════════════════════════════ */
console.log('\n── 5. Mirar pocos días da lo mismo que restar, día a día, la agenda de antes de la de después (N-1) ──');
{
  // Generador determinista.
  let semilla = 20261129;
  const azar = () => { semilla = (semilla * 1103515245 + 12345) % 2147483648; return semilla / 2147483648; };
  const elige = (xs) => xs[Math.floor(azar() * xs.length)];
  const HORAS = ['08:00', '08:30', '09:00', '09:30', '10:00', '10:30', '11:00'];
  const fechaAzar = () => addDays('2026-10-01', Math.floor(azar() * 540)); // hasta marzo de 2028
  const FIN = '2028-12-31';

  let casos = 0; let iguales = 0; let bloqueos = 0; let mirados = 0; let total = 0;
  let igualesExistentes = 0; let sinDesaparecidas = 0; let conInternas = 0;
  const distintos = [];
  for (let c = 0; c < 160; c++) {
    const nh = 2 + Math.floor(azar() * 3);
    const horarios = []; const bloques = []; const excepciones = [];
    for (let i = 0; i < nh; i++) {
      const hid = `h${i}`;
      const extra = { activo: i === 0 ? false : azar() < 0.8, archivado: i !== 0 && azar() < 0.1 };
      if (azar() < 0.4) extra.desde = fechaAzar();
      if (azar() < 0.4) extra.hasta = fechaAzar();
      horarios.push(horario(hid, `Horario ${i}`, extra));
      const nb = 1 + Math.floor(azar() * 4);
      for (let k = 0; k < nb; k++) {
        const ini = elige(HORAS);
        const fin = HORAS[Math.min(HORAS.indexOf(ini) + 1 + Math.floor(azar() * 3), HORAS.length - 1)] || '12:00';
        const rec = azar() < 0.3 ? { recurrencia: { clase: 'alternas', ancla: fechaAzar() } } : {};
        bloques.push(clase(hid, `${hid}-b${k}`, 1 + Math.floor(azar() * 7), ini, fin === ini ? '12:00' : fin, `Clase ${i}.${k}`, rec));
      }
    }
    const nx = Math.floor(azar() * 4);
    for (let k = 0; k < nx; k++) {
      const tipo = elige(['anadido', 'cancelado', 'modificado', 'dia_libre']);
      const h = elige(horarios);
      const b = elige(bloques);
      excepciones.push({ id: `x${k}`, fecha: fechaAzar(), tipo, horarioId: tipo === 'cancelado' || tipo === 'modificado' ? null : (azar() < 0.8 ? h.id : null),
        bloqueId: tipo === 'cancelado' || tipo === 'modificado' ? b.id : null, cambios: { titulo: `Extra ${k}`, inicio: elige(HORAS), fin: '12:00' } });
    }
    const estado = { horarios, bloques, excepciones };
    const r = comprobarActivacion(estado, 'h0', { hoy: HOY });
    const ref = n1DiaADia(estado, 'h0', HOY, FIN);
    const esperado = ref.nuevos;
    casos += 1; mirados += r.diasMirados; total += 1;
    // Las existentes: la referencia mira TODOS los días hasta 2028, la
    // comprobación solo el tramo del horario; dentro del tramo, las mismas.
    if ([...deMomentos(r.existentes, false)].every((x) => ref.existentes.has(x))) igualesExistentes += 1;
    if (ref.desaparecidas === 0 && r.desaparecidas.length === 0) sinDesaparecidas += 1;
    if (r.internas.length) conInternas += 1;
    if (!r.puedeActivar) bloqueos += 1;
    if (mismos(momentosDe(r), esperado) && r.puedeActivar === (esperado.size === 0)) iguales += 1;
    else distintos.push(c);
  }
  eq(iguales, casos, `en ${casos} casos al azar (con vigencias, alternas, excepciones y días libres hasta 2028) da exactamente los momentos del recorrido día a día`);
  if (distintos.length) console.log(`     casos distintos: ${distintos.slice(0, 10).join(', ')}`);
  eq(igualesExistentes, casos, '…y cada coincidencia que da por «existente» también estaba en la agenda de antes según la referencia');
  eq(sinDesaparecidas, casos, '…y activar no hace desaparecer ninguna coincidencia (ni en la referencia ni en la comprobación)');
  ok(conInternas > 5, `el banco incluye casos con coincidencias dentro del propio horario (${conInternas}), y también cuadran con la referencia`);
  ok(bloqueos > 20 && bloqueos < casos - 20, `el banco tiene de los dos: ${bloqueos} bloqueados y ${casos - bloqueos} que se pueden activar`);
  ok(mirados / total < 200, `mira de media ${Math.round(mirados / total)} días, no los ${Math.round((Date.parse(FIN) - Date.parse(HOY)) / 864e5)} del recorrido`);

  // diasQueMirar: nada fuera del tramo y sin repetir.
  const d = diasQueMirar(base(), HOY, '2026-12-05');
  eq([d[0], d[d.length - 1], new Set(d).size === d.length], [HOY, '2026-12-05', true], 'diasQueMirar se queda dentro del tramo, sin repetir días');
  eq(diasQueMirar(base(), '2026-02-30'), [], '…y con un día que no existe, no mira nada');
}

/* ═════════════════════════════════════════════════════════════════════════ */
console.log('\n── 6. Fechas imposibles: el defecto del paso 1, documentado y sin corregir ──');
{
  // El motor compara `desde`/`hasta` como texto: '2026-13-40' va después de
  // todo 2026 y antes de 2027. La comprobación mira esos días igual que el motor.
  const e = base({ bloques: [...base().bloques, clase('con', 'con-pia', 2, '10:30', '11:30', 'Piano')] });
  const raro = copia(e);
  raro.horarios = [INSTITUTO, { ...CONSERVATORIO, desde: '2026-13-40' }];
  const r = comprobarActivacion(raro, 'con', { hoy: HOY });
  eq([r.puedeActivar, r.desde], [false, '2027-01-01'], 'con «desde» 2026-13-40 empieza a mirar el 2027-01-01, que es cuando el motor lo da por vigente');
  ok(!horarioVigente({ ...CONSERVATORIO, activo: true, desde: '2026-13-40' }, '2026-12-31') && horarioVigente({ ...CONSERVATORIO, activo: true, desde: '2026-13-40' }, '2027-01-01'),
    '…comprobado contra horarioVigente (el defecto sigue en el motor: no se corrige aquí)');
  const hastaRaro = copia(e);
  hastaRaro.horarios = [{ ...INSTITUTO, hasta: '2026-12-32' }, { ...CONSERVATORIO }];
  eq(mismos(momentosDe(comprobarActivacion(hastaRaro, 'con', { hoy: HOY })), recorridoCompleto(hastaRaro, 'con', HOY, '2027-03-31')), true,
    'con un «hasta» 2026-12-32 en el otro horario: lo mismo que el recorrido día a día');
  const propioRaro = copia(e);
  propioRaro.horarios = [INSTITUTO, { ...CONSERVATORIO, hasta: '2026-11-31' }];
  eq([comprobarActivacion(propioRaro, 'con', { hoy: HOY }).diasMirados, horarioVigente({ ...CONSERVATORIO, activo: true, hasta: '2026-11-31' }, HOY)], [1, true],
    'con su «hasta» 2026-11-31 el motor lo da vigente hoy (30) y nada más: se mira un día');
  const excRara = copia(e);
  excRara.excepciones = [{ id: 'x', fecha: '2026-12-40', tipo: 'anadido', horarioId: 'ins', cambios: { titulo: 'Nunca', inicio: '17:00', fin: '18:00' } }];
  eq(comprobarActivacion(excRara, 'con', { hoy: HOY }).nuevas.length, 1, 'una excepción con un día que no existe no cae en ningún día (como en resolverDia): solo queda Inglés');
}

/* ═════════════════════════════════════════════════════════════════════════ */
console.log('\n── 7. Cambios parciales: o se activa entero, o no cambia nada ──');
{
  const e = congelarHondo({
    version: 1, testigo: 't-1', desconocido: { algo: 1 },
    horarios: [INSTITUTO, { ...CONSERVATORIO, color: 'x', campoNuevo: [1, 2] }, horario('gim', 'Gimnasio', { activo: false })],
    bloques: [
      ...base().bloques,
      clase('con', 'con-pia', 4, '17:00', '18:00', 'Piano'),
      clase('con', 'con-sol', 2, '10:30', '11:30', 'Solfeo'), // esta coincide con Inglés
    ],
    excepciones: [{ id: 'x1', fecha: '2026-12-01', tipo: 'cancelado', bloqueId: 'ins-mat' }],
    materiales: [{ id: 'm1' }],
  });
  const antes = JSON.stringify(e);
  const r = activarHorarioComprobado(e, 'con', { hoy: HOY });
  ok(!r.aplicado && r.estado === e, 'una clase coincide y las demás no: NO se activa, y devuelve el mismo estado (la misma referencia)');
  eq(r.comprobacion.nuevas.map((m) => m.propia.titulo), ['Solfeo'], '…y dice cuál es la que impide activarlo (Solfeo), no las que no coinciden');
  eq(JSON.stringify(e), antes, '…sin tocar nada de lo que recibió');

  const libre = congelarHondo({ ...copia(e), bloques: e.bloques.filter((b) => b.id !== 'con-sol') });
  const antesLibre = JSON.stringify(libre);
  const ra = activarHorarioComprobado(libre, 'con', { hoy: HOY });
  ok(ra.aplicado && ra.estado !== libre, 'sin Solfeo, se activa: devuelve un estado nuevo');
  eq(JSON.stringify(libre), antesLibre, '…sin cambiar el que recibió (congelado en profundidad)');
  const esperado = copia(libre);
  esperado.horarios[1] = { ...esperado.horarios[1], activo: true };
  eq(ra.estado, esperado, '…y lo ÚNICO que cambia es `activo` de ese horario: los demás horarios, las clases, las excepciones, la versión, el testigo y los campos que no conoce, igual');
  eq(Object.keys(ra.estado), Object.keys(libre), '…sin añadir ni quitar claves del primer nivel');
  ok(ra.estado.bloques === libre.bloques && ra.estado.excepciones === libre.excepciones, '…y las listas que no cambian ni se copian');

  // Ya activo: no hay nada que activar.
  const ya = comprobarActivacion(libre, 'ins', { hoy: HOY });
  eq([ya.puedeActivar, ya.motivo, activarHorarioComprobado(libre, 'ins', { hoy: HOY }).aplicado], [false, 'ya_activo', false], 'un horario que ya está activo no se «activa» otra vez');
  eq(comprobarActivacion({ horarios: [{ id: 'z', nombre: 'Z' }] }, 'z', { hoy: HOY }).motivo, 'ya_activo', 'sin `activo` guardado cuenta como activo (el normalizador: activo !== false)');
}

/* ═════════════════════════════════════════════════════════════════════════ */
console.log('\n── 8. Recuperar del archivo (decisión 5: se recupera desactivado; se comprueba al activar) ──');
{
  const e = base({
    horarios: [INSTITUTO, { ...CONSERVATORIO, activo: false, archivado: true }],
    bloques: [...base().bloques, clase('con', 'con-pia', 2, '10:30', '11:30', 'Piano')],
  });
  // 🔄 Se da la vuelta: antes un archivado se comprobaba y volvía ACTIVO de una
  // vez. docs/20 §7.3: Recuperar lo deja desactivado y activarlo es otro paso.
  const r = comprobarActivacion(e, 'con', { hoy: HOY });
  eq([r.puedeActivar, r.motivo, r.nuevas.length, r.diasMirados], [false, 'archivado', 0, 0], '🔄 un archivado no se activa desde aquí: motivo «archivado», sin calcular nada');
  const ra = activarHorarioComprobado(e, 'con', { hoy: HOY });
  ok(!ra.aplicado && ra.estado === e, '…y no se recupera como activo (el mismo estado, sin tocar)');
  const sin = base({ horarios: [INSTITUTO, { ...CONSERVATORIO, archivado: true }], bloques: [...base().bloques, clase('con', 'con-pia', 4, '17:00', '18:00', 'Piano')] });
  const rs = activarHorarioComprobado(sin, 'con', { hoy: HOY });
  eq([rs.aplicado, rs.comprobacion.motivo, rs.estado === sin], [false, 'archivado', true], '🔄 aunque no coincida con nada: no vuelve activo de una vez');

  // Ya recuperado (desactivado y sin archivar, como lo dejará el paso 4): la
  // comprobación de siempre.
  const recuperado = { ...e, horarios: [INSTITUTO, { ...CONSERVATORIO, activo: false, archivado: false }] };
  eq([comprobarActivacion(recuperado, 'con', { hoy: HOY }).puedeActivar, comprobarActivacion(recuperado, 'con', { hoy: HOY }).nuevas.length], [false, 1],
    'recuperado y desactivado, al activarlo se comprueba: coincide con Inglés y no se activa');
  const recuperadoLibre = { ...sin, horarios: [INSTITUTO, { ...CONSERVATORIO, activo: false, archivado: false }] };
  const rl = activarHorarioComprobado(recuperadoLibre, 'con', { hoy: HOY });
  eq([rl.aplicado, rl.estado.horarios[1].activo, rl.estado.horarios[1].archivado], [true, true, false], '…y si no coincide, se activa');

  // 🔎 Control: archivarHorario(e, id, false) sigue dejándolo ACTIVO sin
  // comprobar nada (la función de HT F4 no se cambia). 🔄 Paso 4: el «Restaurar»
  // y el «Recuperar «X»» de HorarioView ya NO la llaman: recuperan DESACTIVADO
  // (docs/20 §7.3, C-92 punto 5) con aplicarAccionDeGestion, y se activa
  // después, con esta comprobación.
  const hoyMismo = archivarHorario(e, 'con', false).horarios.find((h) => h.id === 'con');
  eq([hoyMismo.activo, hoyMismo.archivado], [true, false], 'control: archivarHorario(…, false) sigue recuperándolo ACTIVO sin comprobar (por eso las pantallas ya no la usan para recuperar)');
  ok(!/archivarHorario\(estado, h\.id, false\)/.test(leer('src/views/HorarioView.jsx'))
    && /aplicarAccionDeGestion\(estado, h\.id, 'recuperar'/.test(leer('src/views/HorarioView.jsx')),
  '🔄 paso 4: HorarioView ya no la llama para recuperar; recupera desactivado (aplicarAccionDeGestion)');
}

/* ═════════════════════════════════════════════════════════════════════════ */
console.log('\n── 9. Datos raros ──');
{
  for (const [estado, txt] of [[null, 'null'], [undefined, 'undefined'], [[], 'una lista'], ['x', 'un texto'], [5, 'un número']]) {
    eq(comprobarActivacion(estado, 'con', { hoy: HOY }), null, `estado ${txt} → null`);
  }
  for (const hoy of [undefined, '', '2026-02-30', '2026-13-01', 'hoy', 20261130]) {
    eq(comprobarActivacion(base(), 'con', { hoy }), null, `hoy ${JSON.stringify(hoy)} → null (no se inventa el día)`);
  }
  for (const hid of ['nada', '', null, undefined, 5, {}]) {
    eq(comprobarActivacion(base(), hid, { hoy: HOY }), null, `horario ${JSON.stringify(hid)} que no está → null`);
  }
  eq(activarHorarioComprobado(base(), 'nada', { hoy: HOY }).aplicado, false, 'activar uno que no existe no aplica nada');
  const raros = { horarios: [null, 7, 'x', CONSERVATORIO], bloques: 'no', excepciones: { a: 1 } };
  eq(comprobarActivacion(raros, 'con', { hoy: HOY })?.puedeActivar, true, 'listas que no son listas y entradas que no son horarios: no rompe');
  eq(comprobarActivacion({ horarios: [CONSERVATORIO] }, 'con', {})?.horarioId, undefined, 'sin opciones (sin hoy) → null');
}

/* ═════════════════════════════════════════════════════════════════════════ */
console.log('\n── 10. No escribe nada y no hay un segundo detector ──');
{
  const e = congelarHondo(base({ bloques: [...base().bloques, clase('con', 'con-pia', 2, '10:30', '11:30', 'Piano')] }));
  let error = null;
  try { comprobarActivacion(e, 'con', { hoy: HOY }); activarHorarioComprobado(e, 'con', { hoy: HOY }); } catch (x) { error = x; }
  ok(!error, 'con el estado congelado en profundidad no intenta escribir en él');
  eq(comprobarActivacion(e, 'con', { hoy: HOY }), comprobarActivacion(e, 'con', { hoy: HOY }), 'determinista: dos llamadas, la misma respuesta');
  const sinId = { horarios: [INSTITUTO, CONSERVATORIO], bloques: [clase('ins', undefined, 2, '10:00', '11:00', 'Inglés'), clase('con', undefined, 2, '10:30', '11:30', 'Piano')] };
  eq(comprobarActivacion(sinId, 'con', { hoy: HOY }), comprobarActivacion(sinId, 'con', { hoy: HOY }), '…también con clases sin id (el normalizador les da uno al azar)');
  eq(comprobarActivacion(sinId, 'con', { hoy: HOY }).nuevas.length, 1, '…y el mismo momento no se parte en varios');

  const fuente = sinComentarios(leer('src/lib/activarHorario.js'));
  const imports = [...fuente.matchAll(/from\s+'([^']+)'/g)].map((m) => m[1]).sort();
  // D-I9 (2026-12-07): también las temporadas horarias, que son puras y no importan nada (se comprueba abajo).
  eq(imports, ['./helpers', './horario', './temporadasHorario'], 'solo importa el motor, helpers y las temporadas (puras)');
  eq([...sinComentarios(leer('src/lib/temporadasHorario.js')).matchAll(/from\s+'([^']+)'/g)].length, 0, 'las temporadas no importan nada: no escriben ni llaman a la red');
  ok(/conflictosDelDia\(/.test(fuente), 'usa conflictosDelDia, el detector de la agenda');
  ok(!/seSolapan|minutosDe|conflictosCon|resolverDia\(/.test(fuente), 'no compara horas por su cuenta ni recorre la agenda a su manera: no hay un segundo detector');
  ok(!/supabase|sincronizacion|escritorHorario|escritorOperaciones|guardarOperacionProtegida|saveData|localStorage|indexedDB|fetch\s*\(/.test(fuente),
    'no nombra nada que guarde ni que hable con la red');
  ok(!/Date\.now|todayISO|new Date\(\)/.test(fuente), 'no lee el reloj: el día lo da quien llama');
  /* 🗂 Fase 3 (2026-11-29) — Mis horarios ya existe. 🔄 Paso 4: «Activar» ya funciona, pero ninguna pantalla la llama
     directamente: pasa por `gestionHorarios.js` (una sola entrada para las acciones de gestión). */
  /* 🔄 B-1 (2026-11-30) — App.jsx y HorarioView.jsx importan de aquí `comprobarCambio` (N-1 para cualquier cambio, la red
     y el embudo), así que el nombre del archivo ya aparece en ellos. La comprobación se da la vuelta, sin aflojarla: lo
     que nunca se llama desde una pantalla es ACTIVAR (`comprobarActivacion`, `activarHorarioComprobado`), y lo único
     que una pantalla importa de aquí es la comprobación común y sus textos. */
  const pantallas = leer('src/App.jsx') + leer('src/views/HorarioView.jsx') + leer('src/lib/misHorarios.js') + leer('src/views/MisHorariosView.jsx');
  ok(!/comprobarActivacion|activarHorarioComprobado|conElHorarioActivo/.test(pantallas),
    'ninguna pantalla la llama directamente: ni App.jsx, ni HorarioView.jsx, ni misHorarios.js, ni Mis horarios (MisHorariosView.jsx)');
  const deAqui = [...pantallas.matchAll(/import\s*\{([^}]*)\}\s*from\s*'[^']*activarHorario'/g)].flatMap((m) => m[1].split(',').map((x) => x.trim()).filter(Boolean));
  ok(deAqui.length > 0 && deAqui.every((x) => ['comprobarCambio', 'TEXTOS_CAMBIO'].includes(x)), `🔄 …y lo único que importan de aquí es la comprobación común (${deAqui.join(', ')})`);
  /* 🔄 Funciones finales (2026-11-30) — gestionHorarios.js importa además `comprobarCambio`, la MISMA regla, para
     «Cambiar nombre y fechas». Sigue sin haber otra comprobación: solo esas dos de aquí. */
  ok(/import \{ activarHorarioComprobado, comprobarCambio \} from '\.\/activarHorario'/.test(leer('src/lib/gestionHorarios.js')),
    '🔄 paso 4: la usa gestionHorarios.js (Activar de Mis horarios), sin otra comprobación (y, para cambiar fechas, la común)');
  ok(!/Ponerlo igualmente|forzar/.test(fuente), 'no hay forma de saltarse el bloqueo (docs/20 §10.1)');
  ok(!/conflicto|choque|error/i.test(JSON.stringify(comprobarActivacion(e, 'con', { hoy: HOY }).frases)), 'la frase dice «coincide», nunca «conflicto», «choque» ni «error» (docs/20 §10)');
}

/* ═════════════════════════════════════════════════════════════════════════ */
console.log('\n── 11. Regresión N-1: antes contra después, fechas, internas y externas ──');
{
  const GIM = horario('gim', 'Gimnasio', { activo: true });
  // N-1 explícito: lo que ya coincidía en la agenda de antes no lo introduce la activación.
  const e = {
    horarios: [INSTITUTO, GIM, CONSERVATORIO],
    bloques: [
      clase('ins', 'ins-mat', 1, '08:00', '09:00', 'Matemáticas'),
      clase('gim', 'gim-pes', 1, '08:30', '09:30', 'Pesas'),
      clase('con', 'con-arm', 1, '08:45', '09:15', 'Armonía'),
    ],
  };
  const r = comprobarActivacion(e, 'con', { hoy: HOY });
  const ref = n1DiaADia(e, 'con', HOY, addDays(HOY, 60));
  eq([r.puedeActivar, r.nuevas.length, r.existentes.length], [false, 2, 1], 'N-1: Matemáticas–Pesas estaba antes (existente); Armonía con las dos, solo después (2 nuevas)');
  ok(mismos(momentosDe(r), ref.nuevos) && mismos(deMomentos(r.existentes, false), ref.existentes), '…exactamente lo que da restar las dos agendas día a día');
  eq(r.nuevas.map((m) => m.con), ['otro_horario', 'otro_horario'], '…y las dos nuevas son con otro horario');
  eq(r.frases.sort(), ['Conservatorio coincide con Gimnasio en 1 momento de la semana', 'Conservatorio coincide con Instituto en 1 momento de la semana'], '…una frase por horario');

  // Una existente no bloquea aunque el horario que se activa tenga un bloque a otra hora del mismo día.
  const soloExistente = { ...e, bloques: [...e.bloques.slice(0, 2), clase('con', 'con-arm', 1, '18:00', '19:00', 'Armonía')] };
  eq(comprobarActivacion(soloExistente, 'con', { hoy: HOY }).puedeActivar, true, 'con solo la existente (y Armonía por la tarde): se puede activar');

  // Internas y externas a la vez.
  const ambas = {
    horarios: [INSTITUTO, CONSERVATORIO],
    bloques: [
      clase('ins', 'ins-ing', 2, '10:00', '11:00', 'Inglés'),
      clase('con', 'con-pia', 2, '10:30', '11:30', 'Piano'),
      clase('con', 'con-sol', 4, '17:00', '18:00', 'Solfeo'),
      clase('con', 'con-coro', 4, '17:30', '18:30', 'Coro'),
    ],
  };
  const rb = comprobarActivacion(ambas, 'con', { hoy: HOY });
  eq([rb.puedeActivar, rb.nuevas.length, rb.internas.length, rb.porHorario], [false, 2, 1, [{ nombre: 'Instituto', momentos: 1 }]], 'una interna y una externa: bloquean las dos; porHorario solo cuenta la externa');
  eq(rb.frases, ['Conservatorio coincide con Instituto en 1 momento de la semana', 'Conservatorio tiene actividades que coinciden entre sí en 1 momento de la semana'], '…y cada una con su frase');
  const sinInterna = { ...ambas, bloques: ambas.bloques.filter((b) => b.id !== 'con-coro') };
  eq([comprobarActivacion(sinInterna, 'con', { hoy: HOY }).internas.length, comprobarActivacion(sinInterna, 'con', { hoy: HOY }).nuevas.length], [0, 1], 'sin Coro: queda solo la externa');

  // Internas que tocan, en otra semana o en otro día: no coinciden.
  const internaToca = { horarios: [CONSERVATORIO], bloques: [clase('con', 'a', 4, '17:00', '18:00', 'Solfeo'), clase('con', 'b', 4, '18:00', '19:00', 'Coro')] };
  eq(comprobarActivacion(internaToca, 'con', { hoy: HOY }).puedeActivar, true, 'dos actividades propias que solo se tocan: no coinciden');
  const internaAlt = (a1, a2) => ({ horarios: [CONSERVATORIO], bloques: [
    clase('con', 'a', 4, '17:00', '18:00', 'Solfeo', { recurrencia: { clase: 'alternas', ancla: a1 } }),
    clase('con', 'b', 4, '17:00', '18:00', 'Coro', { recurrencia: { clase: 'alternas', ancla: a2 } })] });
  eq(comprobarActivacion(internaAlt('2026-12-03', '2026-12-10'), 'con', { hoy: HOY }).puedeActivar, true, 'propias en semanas alternas distintas: no coinciden');
  eq(comprobarActivacion(internaAlt('2026-12-03', '2026-12-17'), 'con', { hoy: HOY }).internas.length, 1, 'propias en la misma semana alterna: interna, bloquea');

  // Interna sin ids (el normalizador les da uno al azar): una sola vez y estable.
  const internaSinId = { horarios: [CONSERVATORIO], bloques: [clase('con', undefined, 4, '17:00', '18:00', 'Solfeo'), clase('con', undefined, 4, '17:30', '18:30', 'Coro')] };
  const ris = comprobarActivacion(internaSinId, 'con', { hoy: HOY });
  eq([ris.internas.length, ris.existentes.length, ris.desaparecidas.length], [1, 0, 0], 'interna con clases sin id: una nueva, ni existente ni desaparecida (antes y después salen del mismo normalizado)');
  eq(ris, comprobarActivacion(internaSinId, 'con', { hoy: HOY }), '…y determinista');

  // Una existente entre clases SIN id de otros horarios: el antes y el después
  // salen del mismo normalizado, así que sigue siendo la misma y no bloquea.
  const existenteSinId = { horarios: [INSTITUTO, GIM, CONSERVATORIO], bloques: [
    clase('ins', undefined, 1, '08:00', '09:00', 'Mates'), clase('gim', undefined, 1, '08:30', '09:30', 'Pesas'),
    clase('con', 'con-pia', 4, '17:00', '18:00', 'Piano')] };
  const rsi = comprobarActivacion(existenteSinId, 'con', { hoy: HOY });
  eq([rsi.puedeActivar, rsi.nuevas.length, rsi.existentes.length], [true, 0, 1], 'una existente entre clases sin id sigue siendo existente (no se cuela como nueva por el id al azar)');

  // Fechas: solo de hoy en adelante y dentro de la vigencia real.
  const exc = (fecha, extra = {}) => ({ id: `x-${fecha}`, fecha, tipo: 'anadido', horarioId: 'con', cambios: { titulo: 'Ensayo', inicio: '17:15', fin: '17:45' }, ...extra });
  const conSolfeo = (extra = {}, excepciones = []) => ({ horarios: [INSTITUTO, { ...CONSERVATORIO, ...extra }], bloques: [clase('con', 'con-sol', 4, '17:00', '18:00', 'Solfeo')], excepciones });
  eq(comprobarActivacion(conSolfeo({}, [exc('2026-11-26')]), 'con', { hoy: HOY }).puedeActivar, true, 'fechas: una interna que solo existió el jueves pasado no bloquea');
  eq(comprobarActivacion(conSolfeo({}, [exc('2026-12-03')]), 'con', { hoy: HOY }).internas[0]?.primeraFecha, '2026-12-03', 'fechas: la misma, el jueves que viene, bloquea (y dice ese día)');
  eq(comprobarActivacion(conSolfeo({ desde: '2026-09-01' }, [exc('2026-11-26')]), 'con', { hoy: HOY }).puedeActivar, true, 'fechas: con su «desde» en septiembre, se mira desde hoy, no desde septiembre: lo del jueves pasado no bloquea');
  eq(comprobarActivacion(conSolfeo({ hasta: '2026-12-02' }, [exc('2026-12-03')]), 'con', { hoy: HOY }).puedeActivar, true, 'fechas: fuera de su vigencia (acaba el día antes) no cuenta');
  eq(comprobarActivacion(conSolfeo({ hasta: '2026-12-03' }, [exc('2026-12-03')]), 'con', { hoy: HOY }).puedeActivar, false, 'fechas: el último día de su vigencia sí cuenta');
  eq(comprobarActivacion(conSolfeo({ desde: '2026-12-04' }, [exc('2026-12-03')]), 'con', { hoy: HOY }).puedeActivar, true, 'fechas: antes de su «desde», tampoco');
  const hoyMismo = { horarios: [INSTITUTO, CONSERVATORIO], bloques: [], excepciones: [
    { id: 'i', fecha: HOY, tipo: 'anadido', horarioId: 'ins', cambios: { titulo: 'Tutoría', inicio: '16:00', fin: '17:00' } },
    { id: 'c', fecha: HOY, tipo: 'anadido', horarioId: 'con', cambios: { titulo: 'Ensayo', inicio: '16:30', fin: '17:30' } }] };
  eq(comprobarActivacion(hoyMismo, 'con', { hoy: HOY }).nuevas[0]?.primeraFecha, HOY, 'fechas: hoy cuenta');
  eq(comprobarActivacion(hoyMismo, 'con', { hoy: addDays(HOY, 1) }).puedeActivar, true, '…y mirado desde mañana, ya es pasado: no bloquea');
  // Externa que solo existió en el pasado: el otro horario terminó ayer.
  const externaPasada = { horarios: [{ ...INSTITUTO, hasta: addDays(HOY, -1) }, CONSERVATORIO], bloques: [clase('ins', 'i', 1, '08:00', '09:00', 'Mates'), clase('con', 'c', 1, '08:00', '09:00', 'Piano')] };
  eq(comprobarActivacion(externaPasada, 'con', { hoy: HOY }).puedeActivar, true, 'fechas: con un horario que terminó ayer ya no coincide (solo histórica)');
  const externaHoy = { ...externaPasada, horarios: [{ ...INSTITUTO, hasta: HOY }, CONSERVATORIO] };
  eq(comprobarActivacion(externaHoy, 'con', { hoy: HOY }).puedeActivar, false, '…si termina hoy (lunes), hoy coincide: bloquea');
  const contiguos = { ...externaPasada, horarios: [{ ...INSTITUTO, hasta: '2027-06-30' }, { ...CONSERVATORIO, desde: '2027-07-01' }] };
  eq(comprobarActivacion(contiguos, 'con', { hoy: HOY }).puedeActivar, true, 'fechas: uno acaba el 30 de junio y el otro empieza el 1 de julio: no coinciden');
  const solapanUnDia = { ...externaPasada, horarios: [{ ...INSTITUTO, hasta: '2027-07-05' }, { ...CONSERVATORIO, desde: '2027-07-05' }] };
  eq(comprobarActivacion(solapanUnDia, 'con', { hoy: HOY }).nuevas.map((m) => m.primeraFecha), ['2027-07-05'], '…si se pisan un lunes (5 de julio), coinciden ese día');
}

console.log(`\n${n - fallos}/${n} comprobaciones`);
if (fallos) { console.log(`✗ ${fallos} fallos`); process.exit(1); }
