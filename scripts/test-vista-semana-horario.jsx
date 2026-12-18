// ---------------------------------------------------------------------------
// HORARIOS · FASE 3 · PASO 7 — LA VISTA SEMANA (encargo de Josué del 2026-11-29, `docs/20` §3, §4 y §6).
//
// Lo que se comprueba aquí (pintado con react-dom/server y la función pura). Tocar —cambiar de semana, volver a esta,
// abrir un día, abrir una actividad, los tamaños de pantalla— va en el recorrido de Chromium, sección «Horarios F3 ·
// paso 7».
//   1. Los siete días, de lunes a domingo, y lo de cada uno es EXACTAMENTE lo de `resolverDia`.
//   2. Semanas con días vacíos, y sin ningún horario que cuente.
//   3. Cambiar de semana cambia lo que sale; los límites de mes y de año.
//   4. La vigencia, y activos, desactivados y archivados.
//   5. Coherencia con la vista Día (paso 6) y con Hoy/Inicio; ni una repetida.
//   6. Coincidencias calculadas, lo que el modelo no permite (cruzar la medianoche) y lo que no tiene hora.
//   7. Día por día en todos los tamaños (sin rejilla de siete columnas: C-92 · paso 7), el nombre entero, el mapa con
//      su `aria-label`, la chapa (estable toda la semana) y la leyenda que no es un filtro.
//   8. La cabecera y la navegación (‹ ›, «Esta semana» solo fuera de ella, abrir un día).
//   9. Horario: la Semana de consulta es la agenda; la cuadrícula sigue siendo el editor.
//  10. Nada escribe; no es un segundo motor; ni textos de menos de 12 px, ni colores sueltos, ni campos nuevos.
//
// Todos los datos son DE PRUEBA, construidos aquí.
// ---------------------------------------------------------------------------
import React from 'react';
import { renderToString } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { semanaDeLaAgenda, tituloDeLaSemana } from '../src/lib/semanaHorario.js';
import { lineaDeTiempoDelDia } from '../src/lib/lineaDeTiempoDia.js';
import HorarioView, { VistaSemanaHorario } from '../src/views/HorarioView.jsx';
import { resolverDia, conflictosDelDia } from '../src/lib/horario.js';
import { agendaCompleta } from '../src/lib/hoy.js';
import { horariosQueCuentan } from '../src/lib/estadosHorario.js';
import { addDays } from '../src/lib/helpers.js';
import { ACCENTS } from '../src/tokens.js';

const accent = ACCENTS[0].value;
let pasa = 0;
let fallos = 0;
const comprobar = (nombre, ok, detalle = '') => {
  if (ok) { pasa++; console.log(`  ✓ ${nombre}`); } else { console.error(`  ✗ ${nombre}${detalle ? ' → ' + detalle : ''}`); fallos++; }
};
const html = (el) => renderToString(el);
const texto = (h) => h.replace(/<!--.*?-->/g, '').replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/&amp;/g, '&')
  .replace(/&quot;/g, '"').replace(/\s+/g, ' ');
const leer = (rel) => readFileSync(join(process.cwd(), rel), 'utf8');
const clave = (ev) => `${ev.horarioId}|${ev.bloqueId}|${ev.titulo}|${ev.inicio}|${ev.fin}|${ev.origen}`;
const mismas = (a, b) => JSON.stringify(a.map(clave).sort()) === JSON.stringify(b.map(clave).sort());
const vista = (s) => html(<VistaSemanaHorario semana={s} accent={accent} onCambiarFecha={() => {}} onIrADia={() => {}} onAbrir={() => {}} />);

/* Hoy, en las pruebas, es el miércoles 2 de diciembre de 2026; su semana va del lunes 30 de noviembre al domingo 6. */
const HOY = '2026-12-02';
const LUNES = '2026-11-30';

const horario = (id, nombre, extra = {}) => ({
  id, nombre, tipo: 'escolar', activo: true, archivado: false,
  columnas: [1, 2, 3, 4, 5, 6, 7].map((dia) => ({ id: `${id}-c${dia}`, dia })), filas: [], ...extra,
});
const bloque = (id, horarioId, dia, inicio, fin, titulo, extra = {}) => ({ id, horarioId, columnaId: `${horarioId}-c${dia}`, inicio, fin, titulo, ...extra });
const cadaDia = (id, horarioId, dias, inicio, fin, titulo) => dias.map((d) => bloque(`${id}-${d}`, horarioId, d, inicio, fin, titulo));

const BASE = {
  horarios: [
    horario('ins', 'Instituto', { color: '#4F7CAC' }),
    horario('con', 'Conservatorio'),
    horario('des', 'Desactivado', { activo: false }),
    horario('arc', 'Archivado', { activo: false, archivado: true }),
    horario('vig', 'Curso corto', { desde: '2026-12-01', hasta: '2026-12-03' }),
  ],
  bloques: [
    ...cadaDia('mat', 'ins', [1, 2, 3, 4, 5], '08:00', '09:00', 'Matemáticas'),
    ...cadaDia('fis', 'ins', [1, 3], '11:00', '13:00', 'Física'),
    bloque('ing', 'ins', 2, '09:00', '09:30', 'Inglés'),
    bloque('lar', 'ins', 4, '12:00', '13:00', 'Educación para la ciudadanía y los derechos humanos'),
    ...cadaDia('pia', 'con', [1, 3], '17:00', '18:00', 'Piano'),
    bloque('cor', 'con', 3, '17:30', '18:30', 'Coro'),
    ...cadaDia('ocu', 'des', [1, 2, 3, 4, 5], '08:00', '09:00', 'De un desactivado'),
    ...cadaDia('vie', 'arc', [1, 2, 3, 4, 5], '08:00', '09:00', 'De un archivado'),
    ...cadaDia('tal', 'vig', [1, 2, 3, 4, 5, 6, 7], '19:00', '20:00', 'Taller'),
  ],
  excepciones: [
    { id: 'x1', fecha: '2026-12-01', tipo: 'cancelado', bloqueId: 'mat-2' },
    { id: 'x2', fecha: '2026-12-04', tipo: 'dia_libre', horarioId: 'ins' },
  ],
  actividades: [],
};
const congelado = JSON.stringify(BASE);
const s = semanaDeLaAgenda(BASE, HOY, { hoy: HOY, ahora: '10:00' });

/* ── 1 · Los siete días ─────────────────────────────────────────────────── */
console.log('\n1 · Los siete días y lo de cada uno');
comprobar('son siete, de lunes a domingo', s.dias.length === 7 && s.dias.map((d) => d.dia).join() === '1,2,3,4,5,6,7' && s.lunes === LUNES && s.domingo === '2026-12-06');
comprobar('con sus fechas seguidas', s.dias.every((d, i) => d.fecha === addDays(LUNES, i)));
comprobar('y la semana es la de la fecha que se mira (de un miércoles, de un domingo)', semanaDeLaAgenda(BASE, '2026-12-06', { hoy: HOY }).lunes === LUNES && semanaDeLaAgenda(BASE, LUNES, { hoy: HOY }).lunes === LUNES);
let igualesAlMotor = true;
for (const d of s.dias) if (!mismas([...d.eventos, ...d.sinHora], resolverDia(BASE, d.fecha))) igualesAlMotor = false;
comprobar('cada día sale exactamente lo de resolverDia (ni una más, ni una menos)', igualesAlMotor);
comprobar('el lunes: Matemáticas, Física, Piano y Taller no (aún no ha empezado)', s.dias[0].eventos.map((e) => e.titulo).join() === 'Matemáticas,Física,Piano');
comprobar('el miércoles, Piano y Coro a la vez', ['Piano', 'Coro'].every((t) => s.dias[2].eventos.some((e) => e.titulo === t)));
comprobar('ninguna repetida en ningún día', s.dias.every((d) => new Set(d.eventos.map((e) => `${e.bloqueId}|${e.inicio}`)).size === d.eventos.length));
const pintadoMovil = vista(s); // (el mismo en todos los tamaños)
const lista = pintadoMovil.slice(pintadoMovil.indexOf('data-horario-semana-lista'));
const enLista = [...lista.matchAll(/data-horario-semana-actividad="([^"]*)"/g)].map((m) => m[1]);
const todas = s.dias.flatMap((d) => d.eventos.map((e) => e.titulo));
comprobar('la lista pinta cada una UNA vez', JSON.stringify([...enLista].sort()) === JSON.stringify([...todas].sort()), `${enLista.length} / ${todas.length}`);
comprobar('la lista tiene los siete días', (lista.match(/data-horario-semana-dia="/g) || []).length === 7);

/* ── 2 · Días vacíos ────────────────────────────────────────────────────── */
console.log('\n2 · Días vacíos y semanas sin horario');
const sab = s.dias[5];
comprobar('el sábado sale solo el Taller (vigente hasta el jueves): el sábado está vacío', sab.total === 0 && sab.eventos.length === 0);
comprobar('la lista lo dice («· sin actividades»)', /Sábado 5 · sin actividades/.test(texto(lista)));
comprobar('y el mapa también («Sábado 5, sin actividades»)', sab.mapa === 'Sábado 5, sin actividades' && /aria-label="Sábado 5, sin actividades. Abrir este día"/.test(pintadoMovil));
const nadie = semanaDeLaAgenda({ ...BASE, horarios: BASE.horarios.map((h) => ({ ...h, activo: false })) }, HOY, { hoy: HOY });
comprobar('sin ningún horario que cuente: semana vacía', nadie.vacia && nadie.dias.every((d) => d.total === 0));
comprobar('…y lo dice («Ningún horario activo cuenta esta semana»)', /Ningún horario activo cuenta esta semana/.test(texto(vista(nadie))));
comprobar('…y sin una sola actividad pintada', !/data-horario-semana-actividad/.test(vista(nadie)));
comprobar('sin estado guardado tampoco falla', semanaDeLaAgenda(null, HOY, { hoy: HOY }).vacia);
comprobar('una fecha que no existe no pinta nada (no se inventa)', semanaDeLaAgenda(BASE, '2026-13-40', { hoy: HOY }) === null && semanaDeLaAgenda(BASE, HOY, { hoy: '' }) === null);
const libre = s.dias[4];
comprobar('el viernes, día libre del Instituto: sus clases no salen y se dice', libre.diasLibres.join() === 'Instituto' && !libre.eventos.some((e) => e.horarioId === 'ins') && /Día libre · Instituto/.test(texto(lista)));
comprobar('lo cancelado sale tachado, sin contar como actividad', s.dias[1].cancelados.length === 1 && s.dias[1].cancelados[0].titulo === 'Matemáticas'
  && !s.dias[1].eventos.some((e) => e.bloqueId === 'mat-2') && /line-through[^>]*>08:00(<!-- -->)? (<!-- -->)?Matemáticas/.test(lista));

/* ── 3 · Cambiar de semana; meses y años ────────────────────────────────── */
console.log('\n3 · Cambiar de semana, y los límites de mes y de año');
const sig = semanaDeLaAgenda(BASE, addDays(LUNES, 7), { hoy: HOY });
comprobar('la siguiente empieza el lunes 7 y ya no tiene el Taller (acabó el jueves 3)', sig.lunes === '2026-12-07' && !sig.dias.some((d) => d.eventos.some((e) => e.horarioId === 'vig')));
comprobar('…ni lo cancelado ni el día libre de esta', sig.dias.every((d) => d.cancelados.length === 0 && d.diasLibres.length === 0));
const ant = semanaDeLaAgenda(BASE, addDays(LUNES, -7), { hoy: HOY });
comprobar('la anterior empieza el lunes 23 de noviembre', ant.lunes === '2026-11-23' && ant.dias[6].fecha === '2026-11-29');
comprobar('cambiar de semana cambia lo que sale (el martes 1 tenía Taller; el 8, no)', s.dias[1].eventos.some((e) => e.titulo === 'Taller') && !sig.dias[1].eventos.some((e) => e.titulo === 'Taller'));
comprobar('la semana que cruza el mes: «Semana del 30 de noviembre al 6 de diciembre»', s.titulo === 'Semana del 30 de noviembre al 6 de diciembre');
comprobar('una del mismo mes: «Semana del 7 al 13 de diciembre»', sig.titulo === 'Semana del 7 al 13 de diciembre');
const anio = semanaDeLaAgenda(BASE, '2027-01-01', { hoy: HOY });
comprobar('la que cruza el año: del lunes 28 de diciembre de 2026 al domingo 3 de enero de 2027', anio.lunes === '2026-12-28' && anio.domingo === '2027-01-03'
  && anio.titulo === 'Semana del 28 de diciembre de 2026 al 3 de enero de 2027');
comprobar('…con los días bien numerados (28, 29, 30, 31, 1, 2, 3)', anio.dias.map((d) => d.numero).join() === '28,29,30,31,1,2,3');
comprobar('…y lo del 31 de diciembre (jueves) y del 1 de enero (viernes) es lo de resolverDia', mismas(anio.dias[3].eventos, resolverDia(BASE, '2026-12-31')) && mismas(anio.dias[4].eventos, resolverDia(BASE, '2027-01-01')));
comprobar('una semana entera de otro año dice su año', tituloDeLaSemana('2027-03-08', HOY) === 'Semana del 8 al 14 de marzo de 2027');
comprobar('un febrero bisiesto (2028): del 28 de febrero al 5 de marzo', semanaDeLaAgenda(BASE, '2028-02-29', { hoy: HOY }).titulo === 'Semana del 28 de febrero al 5 de marzo de 2028');
let enLimites = true;
for (const f of ['2026-12-28', '2027-01-04', '2026-02-23', '2026-03-30', '2026-10-26']) {
  const sem = semanaDeLaAgenda(BASE, f, { hoy: HOY });
  for (const d of sem.dias) if (!mismas([...d.eventos, ...d.sinHora], resolverDia(BASE, d.fecha))) enLimites = false;
  if (new Set(sem.dias.map((d) => d.fecha)).size !== 7) enLimites = false;
}
comprobar('en semanas de cambio de mes, de año y de hora (marzo y octubre), siete días distintos y lo del motor', enLimites);

/* ── 4 · Vigencia y estados ─────────────────────────────────────────────── */
console.log('\n4 · Vigencia; activos, desactivados y archivados');
const tallerEn = (i) => s.dias[i].eventos.some((e) => e.horarioId === 'vig');
comprobar('el Taller no sale antes de su `desde` (lunes)', !tallerEn(0));
comprobar('sí de su `desde` a su `hasta` (martes a jueves)', tallerEn(1) && tallerEn(2) && tallerEn(3));
comprobar('y no después (viernes a domingo)', !tallerEn(4) && !tallerEn(5) && !tallerEn(6));
comprobar('nada del desactivado ni del archivado en toda la semana', !s.dias.some((d) => d.eventos.some((e) => ['des', 'arc'].includes(e.horarioId))) && !/De un desactivado|De un archivado/.test(pintadoMovil));
comprobar('los horarios de cada día son los de horariosQueCuentan', s.dias.every((d) => JSON.stringify(d.linea.horariosDelDia) === JSON.stringify(horariosQueCuentan(BASE, d.fecha).map((h) => h.id))));
const activado = { ...BASE, horarios: BASE.horarios.map((h) => (h.id === 'des' ? { ...h, activo: true } : h)) };
comprobar('al activar el desactivado, sus clases salen en la semana', semanaDeLaAgenda(activado, HOY, { hoy: HOY }).dias[0].eventos.some((e) => e.titulo === 'De un desactivado'));
const archivadoActivo = { ...BASE, horarios: BASE.horarios.map((h) => (h.id === 'arc' ? { ...h, activo: true } : h)) };
comprobar('un archivado no sale aunque diga activo', !semanaDeLaAgenda(archivadoActivo, HOY, { hoy: HOY }).dias.some((d) => d.eventos.some((e) => e.horarioId === 'arc')));

/* ── 5 · Coherencia con Día y con Hoy/Inicio ────────────────────────────── */
console.log('\n5 · Coherencia con la vista Día, Hoy/Inicio y resolverDia');
let comoDia = true;
let mismasCoincidencias = true;
for (let i = 0; i < 21; i++) {
  const f = addDays('2026-11-23', i);
  const sem = semanaDeLaAgenda(BASE, f, { hoy: HOY });
  const d = sem.dias.find((x) => x.fecha === f);
  const dia = lineaDeTiempoDelDia(BASE, f, { hoy: HOY });
  if (!mismas(d.eventos, dia.eventos) || !mismas(d.sinHora, dia.sinHora) || !mismas(d.cancelados, dia.cancelados)) comoDia = false;
  if (d.eventos.filter((e) => e.coincide).length !== dia.eventos.filter((e) => e.coincide).length) mismasCoincidencias = false;
  if (d.linea.coincidencias.length !== conflictosDelDia(BASE, f).length) mismasCoincidencias = false;
}
comprobar('en tres semanas, cada día de la Semana es lo mismo que la vista Día de ese día', comoDia);
comprobar('…y las mismas coincidencias (conflictosDelDia, calculadas)', mismasCoincidencias);
const deHoy = s.dias.find((d) => d.esHoy);
comprobar('hoy está marcado, y es el miércoles 2', deHoy && deHoy.fecha === HOY && s.dias.filter((d) => d.esHoy).length === 1);
const inicio = agendaCompleta(BASE, HOY, {}).eventos.filter((ev) => ev.horarioId);
comprobar('Inicio (agendaCompleta) cuenta las mismas clases de hoy que la Semana', mismas(inicio.map((ev) => ({ ...ev, origen: 'x' })), deHoy.eventos.map((ev) => ({ ...ev, origen: 'x' }))));
comprobar('la Semana no cambia la fecha de «hoy»: mirando otra semana, hoy sigue siendo el 2', semanaDeLaAgenda(BASE, '2027-01-01', { hoy: HOY }).hoy === HOY && !semanaDeLaAgenda(BASE, '2027-01-01', { hoy: HOY }).dias.some((d) => d.esHoy));

/* ── 6 · Coincidencias y lo que el modelo no permite ──────────────────── */
console.log('\n6 · Coincidencias calculadas, medianoche y sin hora');
const piano = s.dias[2].eventos.find((e) => e.titulo === 'Piano');
const coro = s.dias[2].eventos.find((e) => e.titulo === 'Coro');
comprobar('el miércoles, Piano y Coro llevan la marca de coincidencia, calculada', piano.coincide && coro.coincide && /coincide con otra actividad/.test(piano.etiqueta));
comprobar('…y la lista lo dice con palabra e icono, y un contorno discontinuo (no solo color)', /Coincide/.test(texto(lista)) && /outline:2px dashed/.test(lista));
comprobar('el lunes Piano va solo: sin marca', !s.dias[0].eventos.find((e) => e.titulo === 'Piano').coincide);
comprobar('tocarse no es coincidir (Matemáticas 8–9 e Inglés 9–9:30 del martes)', !s.dias[1].eventos.find((e) => e.titulo === 'Inglés').coincide);
const noche = semanaDeLaAgenda({ horarios: [horario('n', 'Noche')], bloques: [bloque('n1', 'n', 1, '23:00', '01:00', 'Nocturna'), bloque('n2', 'n', 2, '', '', 'Sin hora puesta')], excepciones: [] }, HOY, { hoy: HOY });
const noc = noche.dias[0].eventos[0];
comprobar('la que «cruza la medianoche» (el modelo no lo permite) sale una vez, en su inicio, sin duración inventada', noche.dias[0].eventos.length === 1 && noc.inicio === '23:00' && noc.sinDuracion && /de 23:00 a 01:00/.test(noc.etiqueta));
comprobar('…y la lista escribe sus dos horas tal cual', /23:00–01:00/.test(texto(vista(noche))));
comprobar('lo que no tiene hora va a «Sin hora», no se pierde', noche.dias[1].sinHora.length === 1 && /Sin hora · Sin hora puesta/.test(texto(vista(noche))));

/* ── 7 · Día por día ─────────────────────────────────────────────────────── */
console.log('\n7 · Día por día, mapa, chapa y leyenda');
comprobar('día por día en todos los tamaños: ni una rejilla de siete columnas ni algo que dependa del ancho (C-92 · paso 7)', /data-horario-semana-lista/.test(pintadoMovil) && !/data-horario-semana-rejilla|data-horario-semana-columna|lg:hidden|hidden lg:/.test(pintadoMovil));
comprobar('el nombre entero, con salto de línea (sin recortar)', /Educación para la ciudadanía y los derechos humanos/.test(lista) && /break-words/.test(lista));
comprobar('la hora completa en cada fila (08:00–09:00)', /08:00–09:00/.test(texto(lista)));
comprobar('el mapa: siete columnas, cada una con su aria-label («Lunes 30, 3 actividades, de 08:00 a 18:00»)',
  (pintadoMovil.match(/data-horario-semana-mapa-dia="/g) || []).length === 7 && s.dias[0].mapa === 'Lunes 30, 3 actividades, de 08:00 a 18:00');
comprobar('hoy, marcado en el mapa y en la lista («Miércoles 2, hoy…» y «Miércoles 2 · hoy»)', /^Miércoles 2, hoy, /.test(deHoy.mapa) && /Miércoles 2 · hoy/.test(texto(lista)));
comprobar('la ocupación del mapa: el día más cargado llena la barra; el vacío, nada', Math.max(...s.dias.map((d) => d.nivel)) === 1 && sab.nivel === 0);
comprobar('con varios horarios en la semana, chapa en cada actividad', s.mostrarChapa && s.dias.every((d) => d.eventos.every((e) => e.chapa)));
const chapaIns = new Set(s.dias.flatMap((d) => d.eventos.filter((e) => e.horarioId === 'ins').map((e) => e.chapa.iniciales)));
comprobar('la chapa de un horario es la misma los siete días', chapaIns.size === 1 && chapaIns.has('IN'));
const corto = { horarios: [horario('a', 'Academia'), horario('b', 'Banda', { desde: '2026-12-04', hasta: '2026-12-04' })],
  bloques: [bloque('a1', 'a', 1, '08:00', '09:00', 'Dibujo'), bloque('b1', 'b', 5, '18:00', '19:00', 'Ensayo')], excepciones: [] };
comprobar('aunque el lunes solo cuente un horario (la Banda solo cuenta el viernes), en la semana hay dos y la chapa sigue',
  semanaDeLaAgenda(corto, HOY, { hoy: HOY }).dias[0].eventos[0].chapa?.iniciales === 'AC' && !lineaDeTiempoDelDia(corto, LUNES, { hoy: HOY }).mostrarChapa);
comprobar('la leyenda nombra los horarios de la semana, con su chapa', s.leyenda.map((c) => `${c.iniciales} ${c.nombre}`).join(' · ') === 'IN Instituto · CO Conservatorio · CC Curso corto'
  && /data-horario-semana-leyenda/.test(pintadoMovil));
const leyendaHtml = pintadoMovil.slice(pintadoMovil.indexOf('data-horario-semana-leyenda'), pintadoMovil.indexOf('</p>', pintadoMovil.indexOf('data-horario-semana-leyenda')));
comprobar('…y la leyenda no es un filtro (no tiene botones)', leyendaHtml.length > 0 && !/<button/.test(leyendaHtml));
const unSolo = semanaDeLaAgenda({ horarios: [horario('u', 'Único')], bloques: [bloque('u1', 'u', 1, '08:00', '09:00', 'A')], excepciones: [] }, HOY, { hoy: HOY });
comprobar('con un solo horario, ni chapas ni leyenda', !unSolo.mostrarChapa && unSolo.leyenda.length === 0 && !/data-horario-chapa|data-horario-semana-leyenda/.test(vista(unSolo)));
const parecidos = semanaDeLaAgenda({ horarios: [horario('p1', 'Conservatorio MH7'), horario('p2', 'Curso MH7')],
  bloques: [bloque('q1', 'p1', 1, '08:00', '09:00', 'A'), bloque('q2', 'p2', 3, '09:00', '10:00', 'B')], excepciones: [] }, HOY, { hoy: HOY });
comprobar('dos horarios con las mismas iniciales, en días distintos, llevan chapas distintas (CO y CU)',
  parecidos.dias[0].eventos[0].chapa.iniciales === 'CO' && parecidos.dias[2].eventos[0].chapa.iniciales === 'CU');
comprobar('la etiqueta accesible dice el día, la hora y el horario', /^Matemáticas, Lunes 30, de 08:00 a 09:00, horario Instituto$/.test(s.dias[0].eventos.find((e) => e.titulo === 'Matemáticas').etiqueta));
comprobar('una actividad del horario abre su detalle (botón)', /<button[^>]*data-horario-semana-actividad="Matemáticas"/.test(lista));
const anadido = semanaDeLaAgenda({ ...BASE, excepciones: [{ id: 'a1', fecha: HOY, tipo: 'anadido', horarioId: 'ins', cambios: { titulo: 'Excursión', inicio: '15:00', fin: '16:00' } }] }, HOY, { hoy: HOY });
const vistaAn = vista(anadido);
comprobar('lo añadido a mano un día sale y se dice, y no abre un detalle que no existe', /<div role="group"[^>]*data-horario-semana-actividad="Excursión"/.test(vistaAn) && /añadido este día/.test(texto(vistaAn)));

/* ── 8 · Cabecera y navegación ──────────────────────────────────────────── */
console.log('\n8 · Cabecera y navegación');
comprobar('‹ y › con su nombre y área de 44 px', /aria-label="Semana anterior"/.test(pintadoMovil) && /aria-label="Semana siguiente"/.test(pintadoMovil)
  && /<button[^>]*aria-label="Semana anterior"[^>]*class="[^"]*toque-44/.test(pintadoMovil));
comprobar('«Esta semana» no está cuando se mira esta (no haría nada)', !/aria-label="Volver a esta semana"/.test(pintadoMovil));
comprobar('y sí cuando se mira otra', /aria-label="Volver a esta semana"/.test(vista(sig)) && /aria-label="Volver a esta semana"/.test(vista(anio)));
let fechaPedida = null;
let diaPedido = null;
let abierta = null;
const capturar = VistaSemanaHorario({ semana: s, accent, onCambiarFecha: (f) => { fechaPedida = f; }, onIrADia: (f) => { diaPedido = f; }, onAbrir: (ev) => { abierta = ev; } });
const buscar = (nodo, pred, salida = []) => {
  if (!nodo || typeof nodo !== 'object') return salida;
  if (Array.isArray(nodo)) { nodo.forEach((n) => buscar(n, pred, salida)); return salida; }
  if (nodo.props) {
    if (pred(nodo)) salida.push(nodo);
    buscar(nodo.props.children, pred, salida);
  }
  return salida;
};
buscar(capturar, (n) => n.props['aria-label'] === 'Semana siguiente')[0]?.props.onClick();
comprobar('› pide la semana siguiente (el lunes 7)', fechaPedida === '2026-12-07');
buscar(capturar, (n) => n.props['aria-label'] === 'Semana anterior')[0]?.props.onClick();
comprobar('‹ pide la anterior (el lunes 23)', fechaPedida === '2026-11-23');
const capturarOtra = VistaSemanaHorario({ semana: sig, accent, onCambiarFecha: (f) => { fechaPedida = f; }, onIrADia: () => {}, onAbrir: () => {} });
buscar(capturarOtra, (n) => n.props['aria-label'] === 'Volver a esta semana')[0]?.props.onClick();
comprobar('«Esta semana» vuelve a hoy (la fecha de hoy, no un lunes cualquiera)', fechaPedida === HOY);
buscar(capturar, (n) => n.props['data-horario-semana-mapa-dia'] === '2026-12-03')[0]?.props.onClick();
comprobar('tocar el jueves en el mapa abre ese día', diaPedido === '2026-12-03');
comprobar('el nombre de cada día de la lista también abre ese día', /aria-label="Martes 1. Abrir este día"/.test(lista));
comprobar('al cambiar de semana, la transición de contenido de siempre (MS F2)', /CambioDeContenido clave=\{semana\.lunes\}/.test(leer('src/views/HorarioView.jsx')));

/* ── 9 · Horario: agenda y editor ───────────────────────────────────────── */
console.log('\n9 · En Horario: la Semana de consulta es la agenda; la cuadrícula sigue siendo el editor');
const VISTA = leer('src/views/HorarioView.jsx');
comprobar('Horario compone la semana con la función nueva, solo en la Semana de consulta',
  /const editandoSemana = Boolean\(editarHorarioId\) \|\| \(edicion && !soloLectura\);/.test(VISTA)
  && /vista === 'semana' && !editandoSemana \? semanaDeLaAgenda\(estado, fecha, \{ asignaturas, hoy, ahora: ahoraTexto \}\)/.test(VISTA));
comprobar('al editar (o al entrar a editar desde Mis horarios) sale la cuadrícula de siempre', /\{vista === 'semana' && !semanaAgenda && \(\s*<Card>\s*<Cuadricula/.test(VISTA));
comprobar('tocar un día lo abre en la vista Día; una actividad, su detalle con la fecha de ese día',
  /onIrADia=\{\(f\) => \{ setFecha\(f\); setVista\('dia'\); \}\}/.test(VISTA) && /fechaDelDia: ev\.fecha/.test(VISTA) && /fecha=\{bloque\.fechaDelDia \|\| /.test(VISTA));
const dentro = html(<HorarioView horarioTop={BASE} accent={accent} hoy={HOY} onCambiar={() => {}} onCrearHorario={() => {}} />);
comprobar('Horario sigue entrando en «Hoy» (la vista por defecto no cambia)', !/data-horario-semana=/.test(dentro) && ['Hoy', 'Semana', 'Día', 'Agenda'].every((v) => new RegExp(`>${v}<`).test(dentro)));
const editando = html(<HorarioView horarioTop={BASE} accent={accent} hoy={HOY} onCambiar={() => {}} onCrearHorario={() => {}} editarHorarioId="ins" />);
comprobar('entrando a editar un horario desde Mis horarios, la Semana es su cuadrícula (no la agenda)', !/data-horario-semana=/.test(editando) && /Añadir día/.test(texto(editando)));
const editandoDes = html(<HorarioView horarioTop={BASE} accent={accent} hoy={HOY} onCambiar={() => {}} onCrearHorario={() => {}} editarHorarioId="des" />);
comprobar('…también uno desactivado, que la agenda no enseña (sigue pudiendo rellenarse, C-91)', !/data-horario-semana=/.test(editandoDes) && /Añadir día/.test(texto(editandoDes)));

/* ── 10 · Nada escribe ──────────────────────────────────────────────────── */
console.log('\n10 · Nada se escribe; no es un segundo motor; sin campos nuevos');
comprobar('la función no cambia lo que recibe', JSON.stringify(BASE) === congelado);
const LIB = leer('src/lib/semanaHorario.js');
const trozo = VISTA.slice(VISTA.indexOf('function ChapaSemana'), VISTA.indexOf('export default function HorarioView'));
comprobar('la función no escribe (ni saveData, ni onCambiar, ni red)', !/saveData|onCambiar\b|fetch\(|supabase|localStorage/.test(LIB));
comprobar('la vista Semana no escribe nada (solo cambia la fecha que se mira, abre un día o el detalle)', trozo.length > 1000 && !/onCambiar\b|aplicar\(|saveData|localStorage/.test(trozo));
comprobar('no es un segundo motor: cada día es lineaDeTiempoDelDia (y así resolverDia)', /lineaDeTiempoDelDia\(e, f,/.test(LIB) && !/resolverDia\(|horarioVigente\(/.test(LIB) && !/\.activo\b|\.archivado\b/.test(LIB));
comprobar('coincidir no se recalcula aquí con otra regla', !/seSolapan\(|inicio\s*<\s*\w+\.fin/.test(LIB));
comprobar('ni un listener del tamaño de pantalla', !/matchMedia|innerWidth|addEventListener/.test(trozo + LIB));
comprobar('ni textos de menos de 12 px en la vista Semana', !/text-\[(9|10|11)px\]/.test(trozo));
comprobar('ni colores sueltos', !/#[0-9a-fA-F]{3,8}\b/.test(trozo + LIB));
comprobar('ni controles de lo que no está (rango, intervalo, filtro, próximamente)', !/[Pp]róximamente|Fase \d|Elegir el rango|Intervalo|Filtrar/.test(trozo));
/* Vuelta (F4-7): «Exportar» ya existe de verdad; solo se pinta si hay a quién llamar y abre la hoja de exportar. */
comprobar('«Exportar» (F4-7) es real: solo con onExportar, y abre la hoja', /\{onExportar && \(/.test(trozo) && /onClick=\{onExportar\} data-horario-exportar="semana"/.test(trozo) && /onExportar=\{\(\) => setExportando\('semana'\)\}/.test(VISTA) && /<HojaExportarHorario /.test(VISTA));
comprobar('ni campos nuevos: vista, choques o categorías no aparecen', !/\.vista\b|choques|categoria/.test(LIB));
comprobar('la chapa sale de la misma función que en Día (sin repetirse entre horarios)', /inicialesDistintas\(cuentan\)/.test(LIB) && /inicialesDistintas\(cuentan\)/.test(leer('src/lib/lineaDeTiempoDia.js')));

console.log(`\n${fallos === 0 ? '✓' : '✗'} ${pasa} comprobaciones correctas, ${fallos} fallos`);
if (fallos) process.exit(1);
