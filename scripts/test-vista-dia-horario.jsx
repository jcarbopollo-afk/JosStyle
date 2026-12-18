// ---------------------------------------------------------------------------
// HORARIOS · FASE 3 · PASO 6 — LA VISTA DÍA (encargo de Josué del 2026-11-29, `docs/20` §3, §5.1–§5.3 y §12.3).
//
// Lo que se comprueba aquí (pintado con react-dom/server y la función pura). Tocar —cambiar de día, «Hoy», elegir
// fecha, abrir una actividad, los tamaños de pantalla— va en el recorrido de Chromium, sección «Horarios F3 · paso 6».
//   1. Las actividades del día son EXACTAMENTE las de `resolverDia`: ni una más, ni una menos, ni repetidas.
//   2. Cambiar de fecha cambia lo que sale.
//   3. Un día sin nada no dibuja una línea de tiempo vacía.
//   4. La vigencia (`desde`–`hasta`), y activos, desactivados y archivados.
//   5. Lo que el modelo no permite (cruzar la medianoche) no desaparece ni se inventa.
//   6. Coherencia con `resolverDia` en un banco de catorce días, y con Hoy/Inicio.
//   7. La proporción, los huecos que se resumen, los carriles, las coincidencias (calculadas), la chapa, lo cancelado,
//      el día libre y «Sin hora».
//   8. La cabecera: «Hoy · …», «Mañana · …», ‹ › y «Hoy» solo fuera de hoy.
//   9. Nada escribe y nada se guarda: ni la función ni la vista.
//
// Todos los datos son DE PRUEBA, construidos aquí.
// ---------------------------------------------------------------------------
import React from 'react';
import { renderToString } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { lineaDeTiempoDelDia, inicialesDeHorario, PX_POR_HORA, HUECO_QUE_SE_RESUME, ALTO_MINIMO } from '../src/lib/lineaDeTiempoDia.js';
import HorarioView, { VistaDiaHorario } from '../src/views/HorarioView.jsx';
import { resolverDia, conflictosDelDia, normalizarHorarioTop } from '../src/lib/horario.js';
import { ahoraMismo, siguiente, agendaCompleta } from '../src/lib/hoy.js';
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

/* El lunes 30 de noviembre de 2026; hoy, en las pruebas, es ese lunes. */
const LUNES = '2026-11-30';
const MARTES = '2026-12-01';
const DOMINGO = '2026-12-06';
const HOY = LUNES;

const horario = (id, nombre, extra = {}) => ({
  id, nombre, tipo: 'escolar', activo: true, archivado: false,
  columnas: [1, 2, 3, 4, 5].map((dia) => ({ id: `${id}-c${dia}`, dia })), filas: [], ...extra,
});
const bloque = (id, horarioId, dia, inicio, fin, titulo, extra = {}) => ({ id, horarioId, columnaId: `${horarioId}-c${dia}`, inicio, fin, titulo, ...extra });

const BASE = {
  horarios: [
    horario('ins', 'Instituto', { color: '#4F7CAC' }),
    horario('con', 'Conservatorio'),
    horario('des', 'Desactivado', { activo: false }),
    horario('arc', 'Archivado', { activo: false, archivado: true }),
    horario('vig', 'Curso corto', { desde: MARTES, hasta: '2026-12-03' }),
  ],
  bloques: [
    bloque('b1', 'ins', 1, '08:00', '09:00', 'Matemáticas'),
    bloque('b2', 'ins', 1, '09:00', '09:30', 'Inglés'),
    bloque('b3', 'ins', 1, '09:30', '09:45', 'Recreo corto'),
    bloque('b4', 'ins', 1, '11:00', '13:00', 'Física'),
    bloque('b5', 'con', 1, '17:00', '18:00', 'Piano'),
    bloque('b6', 'con', 1, '17:30', '18:30', 'Coro'),
    bloque('b7', 'ins', 2, '10:00', '11:00', 'Lengua'),
    bloque('b8', 'des', 1, '08:00', '09:00', 'De un desactivado'),
    bloque('b9', 'arc', 1, '08:00', '09:00', 'De un archivado'),
    bloque('b10', 'vig', 2, '19:00', '20:00', 'Taller'),
    bloque('b11', 'vig', 4, '19:00', '20:00', 'Taller jueves'),
    bloque('b12', 'vig', 5, '19:00', '20:00', 'Taller viernes'),
  ],
  excepciones: [],
  actividades: [],
};
const congelado = JSON.stringify(BASE);

/* ── 1 · Las actividades del día = `resolverDia` ─────────────────────────── */
console.log('\n1 · Las actividades del día son las de resolverDia');
const l = lineaDeTiempoDelDia(BASE, LUNES, { hoy: HOY, ahora: '08:30' });
const motor = resolverDia(BASE, LUNES);
comprobar('salen las mismas que da resolverDia (ni una más, ni una menos)', mismas([...l.eventos, ...l.sinHora], motor));
comprobar(`y son ${motor.length}`, l.eventos.length + l.sinHora.length === motor.length && motor.length === 6, `${l.eventos.length}`);
comprobar('ninguna repetida', new Set(l.eventos.map((e) => e.bloqueId)).size === l.eventos.length);
comprobar('en el orden del motor', JSON.stringify(l.eventos.map((e) => e.bloqueId)) === JSON.stringify(motor.map((e) => e.bloqueId)));
comprobar('sin las del desactivado ni las del archivado', !l.eventos.some((e) => ['des', 'arc'].includes(e.horarioId)));
comprobar('los datos de cada una no se cambian (título, horas, horario, origen)',
  l.eventos.every((e) => { const m = motor.find((x) => x.bloqueId === e.bloqueId); return m && m.titulo === e.titulo && m.inicio === e.inicio && m.fin === e.fin && m.horarioId === e.horarioId && m.origen === e.origen; }));
const vistaL = html(<VistaDiaHorario linea={l} accent={accent} onCambiarFecha={() => {}} onAbrir={() => {}} />);
const pintadas = [...vistaL.matchAll(/data-horario-dia-actividad="([^"]*)"/g)].map((m) => m[1]);
comprobar('la vista pinta cada una UNA vez', JSON.stringify([...pintadas].sort()) === JSON.stringify(motor.map((e) => e.titulo).sort()), pintadas.join(','));

/* ── 2 · Cambiar de fecha ────────────────────────────────────────────────── */
console.log('\n2 · Cambiar de fecha cambia lo que sale');
const m = lineaDeTiempoDelDia(BASE, MARTES, { hoy: HOY });
comprobar('el martes sale lo del martes (Lengua y el Taller del curso corto)', mismas(m.eventos, resolverDia(BASE, MARTES)) && m.eventos.map((e) => e.titulo).join(',') === 'Lengua,Taller');
comprobar('y nada del lunes', !m.eventos.some((e) => e.titulo === 'Matemáticas'));
const vistaM = html(<VistaDiaHorario linea={m} accent={accent} onCambiarFecha={() => {}} onAbrir={() => {}} />);
comprobar('la vista del martes pinta Lengua y no Matemáticas', /data-horario-dia-actividad="Lengua"/.test(vistaM) && !/Matemáticas/.test(vistaM));
comprobar('la vista lleva la fecha que se mira', /data-horario-dia="2026-12-01"/.test(vistaM));

/* ── 3 · Un día sin nada ─────────────────────────────────────────────────── */
console.log('\n3 · Día sin actividades');
const d = lineaDeTiempoDelDia(BASE, DOMINGO, { hoy: HOY });
comprobar('el domingo está vacío', d.vacio && d.eventos.length === 0 && d.tramos.length === 0);
const vistaD = html(<VistaDiaHorario linea={d} accent={accent} onCambiarFecha={() => {}} onAbrir={() => {}} />);
comprobar('dice «Nada en tu horario este día» (§12.3)', /Nada en tu horario este día/.test(texto(vistaD)));
comprobar('y no dibuja una línea de tiempo vacía', !/data-horario-dia-linea/.test(vistaD));
const nadie = lineaDeTiempoDelDia({ ...BASE, horarios: BASE.horarios.map((h) => ({ ...h, activo: false })) }, LUNES, { hoy: HOY });
comprobar('sin ningún horario que cuente ese día, lo dice así', nadie.vacio && /Ningún horario activo cuenta este día/.test(texto(html(<VistaDiaHorario linea={nadie} accent={accent} onCambiarFecha={() => {}} onAbrir={() => {}} />))));
comprobar('un horario vacío (sin clases) no da nada', lineaDeTiempoDelDia({ horarios: [horario('v', 'Vacío')], bloques: [] }, LUNES, { hoy: HOY }).vacio);
comprobar('sin estado guardado tampoco falla', lineaDeTiempoDelDia(null, LUNES, { hoy: HOY }).vacio);

/* ── 4 · Vigencia y estados ──────────────────────────────────────────────── */
console.log('\n4 · Vigencia; activos, desactivados y archivados');
const tallerEn = (f) => lineaDeTiempoDelDia(BASE, f, { hoy: HOY }).eventos.some((e) => e.horarioId === 'vig');
comprobar('antes de su `desde` no sale', !tallerEn(LUNES));
comprobar('el día de su `desde` sí', tallerEn(MARTES));
comprobar('el día de su `hasta` sí', tallerEn('2026-12-03'));
comprobar('después de su `hasta`, no', !tallerEn('2026-12-04'));
comprobar('coincide con horariosQueCuentan cada día de dos semanas',
  Array.from({ length: 14 }, (_, i) => addDays(LUNES, i)).every((f) => JSON.stringify(lineaDeTiempoDelDia(BASE, f, { hoy: HOY }).horariosDelDia) === JSON.stringify(horariosQueCuentan(BASE, f).map((h) => h.id))));
const activado = { ...BASE, horarios: BASE.horarios.map((h) => (h.id === 'des' ? { ...h, activo: true } : h)) };
comprobar('al activar el desactivado, sus clases salen', lineaDeTiempoDelDia(activado, LUNES, { hoy: HOY }).eventos.some((e) => e.titulo === 'De un desactivado'));
const archivadoActivo = { ...BASE, horarios: BASE.horarios.map((h) => (h.id === 'arc' ? { ...h, activo: true } : h)) };
comprobar('un archivado no sale aunque diga activo (archivado manda)', !lineaDeTiempoDelDia(archivadoActivo, LUNES, { hoy: HOY }).eventos.some((e) => e.horarioId === 'arc'));
const antiguo = { ...BASE, horarios: BASE.horarios.map((h) => (h.id === 'ins' ? (({ activo, ...r }) => r)(h) : h)) };
comprobar('un horario guardado sin `activo` cuenta como activo (como el normalizador)', lineaDeTiempoDelDia(antiguo, LUNES, { hoy: HOY }).eventos.some((e) => e.titulo === 'Matemáticas'));

/* ── 5 · Lo que el modelo no permite ─────────────────────────────────────── */
console.log('\n5 · Cruzar la medianoche y horas que faltan');
const noche = { ...BASE, bloques: [...BASE.bloques, bloque('n1', 'ins', 1, '23:00', '01:00', 'Nocturna'), bloque('n2', 'ins', 1, '', '', 'Sin hora puesta')] };
const ln = lineaDeTiempoDelDia(noche, LUNES, { hoy: HOY });
const noc = ln.eventos.find((e) => e.bloqueId === 'n1');
comprobar('la que acaba «antes» de empezar sale una vez, en su hora de inicio', noc && ln.eventos.filter((e) => e.bloqueId === 'n1').length === 1 && noc.inicio === '23:00');
comprobar('con el alto mínimo y sin duración inventada', noc && noc.alto === ALTO_MINIMO && noc.sinDuracion === true);
comprobar('su etiqueta dice sus dos horas tal cual', noc && /de 23:00 a 01:00/.test(noc.etiqueta));
comprobar('no se cuenta como coincidencia de nadie (el motor tampoco)', noc && !noc.coincide);
comprobar('lo que no tiene hora va a «Sin hora», no se pierde', ln.sinHora.length === 1 && ln.sinHora[0].titulo === 'Sin hora puesta');
comprobar('y todas siguen siendo las del motor', mismas([...ln.eventos, ...ln.sinHora], resolverDia(noche, LUNES)));
comprobar('la vista pinta «Sin hora»', /Sin hora puesta/.test(texto(html(<VistaDiaHorario linea={ln} accent={accent} onCambiarFecha={() => {}} onAbrir={() => {}} />))));

/* ── 6 · Coherencia con el motor y con Hoy/Inicio ───────────────────────── */
console.log('\n6 · Coherencia con resolverDia y con Hoy/Inicio');
const conExcepciones = {
  ...BASE,
  excepciones: [
    { id: 'x1', fecha: LUNES, tipo: 'modificado', bloqueId: 'b2', cambios: { inicio: '09:05', fin: '09:30' } },
    { id: 'x2', fecha: LUNES, tipo: 'anadido', horarioId: 'ins', cambios: { titulo: 'Excursión', inicio: '15:00', fin: '16:00' } },
    { id: 'x3', fecha: LUNES, tipo: 'cancelado', bloqueId: 'b4' },
    { id: 'x4', fecha: MARTES, tipo: 'dia_libre', horarioId: 'ins' },
    { id: 'x5', fecha: '2026-12-02', tipo: 'cancelado', bloqueId: 'b9' },
  ],
};
let banco = true;
for (let i = 0; i < 14; i++) {
  const f = addDays(LUNES, i);
  for (const e of [BASE, conExcepciones, noche]) {
    const lt = lineaDeTiempoDelDia(e, f, { hoy: HOY });
    if (!mismas([...lt.eventos, ...lt.sinHora], resolverDia(e, f))) banco = false;
    if (lt.coincidencias.length !== conflictosDelDia(e, f).length) banco = false;
  }
}
comprobar('en catorce días y tres horarios, las mismas actividades que resolverDia', banco);
comprobar('…y las mismas coincidencias que conflictosDelDia (calculadas, no guardadas)', banco);
const le = lineaDeTiempoDelDia(conExcepciones, LUNES, { hoy: HOY, ahora: '09:10' });
comprobar('«Ahora» es el de la vista Hoy (ahoraMismo)', le.ahora && le.ahora.titulo === ahoraMismo(conExcepciones, { fecha: LUNES, hoy: HOY, ahora: '09:10' }).titulo && le.ahora.titulo === 'Inglés');
comprobar('«Después» es el de la vista Hoy (siguiente, solo hoy)', le.despues && le.despues.titulo === siguiente(conExcepciones, { fecha: LUNES, hoy: HOY, ahora: '09:10', dias: 1 }).titulo);
comprobar('fuera de hoy no hay «Ahora» ni «Después»', !lineaDeTiempoDelDia(conExcepciones, MARTES, { hoy: HOY, ahora: '09:10' }).ahora && !lineaDeTiempoDelDia(conExcepciones, MARTES, { hoy: HOY, ahora: '09:10' }).despues);
comprobar('después de lo último de hoy, «Después» no salta a mañana', lineaDeTiempoDelDia(BASE, LUNES, { hoy: HOY, ahora: '23:30' }).despues === null);
const inicio = agendaCompleta(conExcepciones, LUNES, {}).eventos.filter((ev) => ev.horarioId);
comprobar('Inicio (agendaCompleta) y Día cuentan las mismas clases de hoy', mismas(inicio.map((ev) => ({ ...ev, origen: 'x' })), le.eventos.map((ev) => ({ ...ev, origen: 'x' }))));
comprobar('el cambio de un día sale cambiado y con su hora nueva', le.eventos.some((e) => e.bloqueId === 'b2' && e.inicio === '09:05' && e.origen === 'modificado' && /cambiado este día/.test(e.etiqueta)));
comprobar('lo añadido ese día sale, y se dice', le.eventos.some((e) => e.titulo === 'Excursión' && e.origen === 'anadido' && /añadido este día/.test(e.etiqueta)));

/* ── 7 · Cómo se pinta ───────────────────────────────────────────────────── */
console.log('\n7 · Proporción, huecos, carriles, coincidencias, chapa, cancelado y día libre');
const mat = l.eventos.find((e) => e.titulo === 'Matemáticas');
const ing = l.eventos.find((e) => e.titulo === 'Inglés');
const rec = l.eventos.find((e) => e.titulo === 'Recreo corto');
comprobar(`una hora mide ${PX_POR_HORA} px`, mat.alto === 64);
comprobar('media hora, 32 px', ing.alto === 32);
comprobar('un cuarto de hora, 16 px (su alto real)', rec.alto === 16);
comprobar('una detrás de otra, en su sitio (8:00 → 0, 9:00 → 64, 9:30 → 96)', mat.top === 0 && ing.top === 64 && rec.top === 96);
comprobar(`un hueco de 75 min (9:45–11:00) no se resume (≤ ${HUECO_QUE_SE_RESUME})`, l.tramos[0].tipo === 'tramo' && l.tramos[0].eventos.some((e) => e.titulo === 'Física'));
comprobar('uno de 4 h (13:00–17:00) se resume en una línea «libre hasta 17:00»', l.tramos[1].tipo === 'hueco' && l.tramos[1].desde === '13:00' && l.tramos[1].hasta === '17:00');
comprobar('y la vista lo pinta así', /libre hasta 17:00/.test(texto(vistaL)));
const piano = l.eventos.find((e) => e.titulo === 'Piano');
const coro = l.eventos.find((e) => e.titulo === 'Coro');
comprobar('dos a la vez se reparten el ancho (dos carriles, distintos)', piano.carriles === 2 && coro.carriles === 2 && piano.carril !== coro.carril);
comprobar('y llevan la marca de coincidencia', piano.coincide && coro.coincide && /coincide con otra actividad/.test(piano.etiqueta));
comprobar('tocarse no es coincidir (Matemáticas e Inglés)', !mat.coincide && !ing.coincide && mat.carriles === 1);
comprobar('la vista marca la coincidencia con un contorno discontinuo (no solo color)', /outline:2px dashed/.test(vistaL));
comprobar('con dos horarios ese día, cada actividad lleva su chapa', l.mostrarChapa && l.eventos.every((e) => e.chapa) && mat.chapa.iniciales === 'IN' && piano.chapa.iniciales === 'CO');
comprobar('el nombre del horario está en la etiqueta accesible', /horario Instituto/.test(mat.etiqueta));
comprobar('la vista pinta las chapas', /data-horario-chapa="Instituto"/.test(vistaL) && /data-horario-chapa="Conservatorio"/.test(vistaL));
const solo = lineaDeTiempoDelDia({ ...BASE, horarios: BASE.horarios.map((h) => (h.id === 'con' ? { ...h, activo: false } : h)) }, LUNES, { hoy: HOY });
comprobar('con un solo horario ese día, sin chapa (sería ruido)', !solo.mostrarChapa && solo.eventos.every((e) => !e.chapa));
comprobar('…y la vista no pinta ninguna', !/data-horario-chapa/.test(html(<VistaDiaHorario linea={solo} accent={accent} onCambiarFecha={() => {}} onAbrir={() => {}} />)));
comprobar('las iniciales: dos palabras → sus iniciales; una → sus dos primeras letras', inicialesDeHorario('Curso corto') === 'CC' && inicialesDeHorario('Instituto') === 'IN' && inicialesDeHorario('') === '');
const parecidos = { ...BASE, horarios: [horario('p1', 'Conservatorio MH6'), horario('p2', 'Curso MH6'), horario('p3', 'Instituto')],
  bloques: [bloque('q1', 'p1', 1, '08:00', '09:00', 'A'), bloque('q2', 'p2', 1, '09:00', '10:00', 'B'), bloque('q3', 'p3', 1, '10:00', '11:00', 'C')] };
const chapasP = lineaDeTiempoDelDia(parecidos, LUNES, { hoy: HOY }).eventos.map((e) => e.chapa.iniciales);
comprobar(`dos horarios del día con las mismas iniciales llevan chapas distintas (${chapasP.join(', ')})`, new Set(chapasP).size === 3 && chapasP[2] === 'IN' && chapasP[0] === 'CO' && chapasP[1] === 'CU');
comprobar('lo cancelado ese día se ve aparte, sin contar como actividad', le.cancelados.length === 1 && le.cancelados[0].titulo === 'Física' && !le.eventos.some((e) => e.bloqueId === 'b4'));
comprobar('una cancelación de un archivado no aparece (tampoco habría ocurrido)', lineaDeTiempoDelDia(conExcepciones, '2026-12-02', { hoy: HOY }).cancelados.length === 0);
const vistaE = html(<VistaDiaHorario linea={le} accent={accent} onCambiarFecha={() => {}} onAbrir={() => {}} />);
comprobar('la vista dice «No hay este día» y lo tacha', /No hay este día/.test(texto(vistaE)) && /line-through[^>]*>11:00(<!-- -->)? (<!-- -->)?Física/.test(vistaE));
const libre = lineaDeTiempoDelDia(conExcepciones, MARTES, { hoy: HOY });
comprobar('un día libre de un horario: sus clases no salen y se dice «Día libre · Instituto»', libre.diasLibres.join() === 'Instituto' && !libre.eventos.some((e) => e.horarioId === 'ins')
  && /Día libre · Instituto/.test(texto(html(<VistaDiaHorario linea={libre} accent={accent} onCambiarFecha={() => {}} onAbrir={() => {}} />))));
comprobar('las del otro horario de ese día siguen', libre.eventos.some((e) => e.titulo === 'Taller'));
comprobar('la línea de ahora solo hoy', l.tramos[0].ahoraTop === 32 && lineaDeTiempoDelDia(BASE, MARTES, { hoy: HOY, ahora: '10:30' }).tramos.every((t) => t.tipo === 'hueco' || t.ahoraTop === null));
comprobar('…y la vista la pinta hoy y no otro día', /data-horario-dia-ahora-linea/.test(vistaL) && !/data-horario-dia-ahora-linea/.test(vistaM));
comprobar('en un hueco resumido, «ahora» va en su línea', lineaDeTiempoDelDia(BASE, LUNES, { hoy: HOY, ahora: '14:00' }).tramos[1].ahora === true);
comprobar('la vista dice «Ahora» y «Después» hoy', /Ahora/.test(texto(vistaL)) && /Matemáticas · hasta 09:00/.test(texto(vistaL)) && /Después/.test(texto(vistaL)));
comprobar('una actividad del horario abre su detalle (botón); lo añadido a mano, no', /<button[^>]*data-horario-dia-actividad="Matemáticas"/.test(vistaE) && /<div role="group"[^>]*data-horario-dia-actividad="Excursión"/.test(vistaE));

/* ── 8 · La cabecera ─────────────────────────────────────────────────────── */
console.log('\n8 · La cabecera y la navegación');
comprobar('hoy dice «Hoy · Lunes, 30 de noviembre»', /Hoy · Lunes, 30 de noviembre/.test(texto(vistaL)));
comprobar('mañana dice «Mañana · Martes, 1 de diciembre»', /Mañana · Martes, 1 de diciembre/.test(texto(vistaM)));
comprobar('otro día, solo la fecha', /Domingo, 6 de diciembre/.test(texto(vistaD)) && !/Hoy ·|Mañana ·/.test(texto(vistaD)));
comprobar('‹ y › siempre', /aria-label="Día anterior"/.test(vistaL) && /aria-label="Día siguiente"/.test(vistaL) && /aria-label="Día anterior"/.test(vistaD));
comprobar('«Hoy» no está cuando se mira hoy (no haría nada)', !/aria-label="Volver a hoy"/.test(vistaL));
comprobar('y sí cuando se mira otro día', /aria-label="Volver a hoy"/.test(vistaM) && /aria-label="Volver a hoy"/.test(vistaD));
comprobar('tocar la fecha la deja elegir', /aria-label="Hoy · Lunes, 30 de noviembre. Elegir otra fecha"/.test(vistaL));
comprobar('las flechas tienen área de 44 px', (vistaL.match(/toque-44/g) || []).length >= 3);
comprobar('una fecha que no existe no pinta nada (no se inventa)', lineaDeTiempoDelDia(BASE, '2026-02-30x', { hoy: HOY }) === null && lineaDeTiempoDelDia(BASE, LUNES, { hoy: '' }) === null);
const dentro = html(<HorarioView horarioTop={BASE} accent={accent} hoy={HOY} onCambiar={() => {}} onCrearHorario={() => {}} />);
comprobar('Horario sigue entrando en «Hoy» (la vista por defecto no cambia)', /Hoy/.test(texto(dentro)) && !/data-horario-dia=/.test(dentro));
comprobar('y con las cuatro vistas de siempre', ['Hoy', 'Semana', 'Día', 'Agenda'].every((v) => new RegExp(`>${v}<`).test(dentro)));

/* ── 9 · Nada escribe ────────────────────────────────────────────────────── */
console.log('\n9 · Nada se escribe ni se guarda');
comprobar('la función no cambia lo que recibe', JSON.stringify(BASE) === congelado);
const VISTA = leer('src/views/HorarioView.jsx');
const LIB = leer('src/lib/lineaDeTiempoDia.js');
const trozo = VISTA.slice(VISTA.indexOf('function TarjetaActividadDia'), VISTA.indexOf('export default function HorarioView'));
comprobar('la función no escribe (ni saveData, ni onCambiar, ni red)', !/saveData|onCambiar|fetch\(|supabase|localStorage/.test(LIB));
comprobar('la vista Día no escribe nada (solo cambia la fecha que se mira y abre el detalle)', trozo.length > 1000 && !/onCambiar\b|aplicar\(|saveData|localStorage/.test(trozo));
comprobar('no es un segundo motor: parte de resolverDia y no decide la vigencia por su cuenta', /resolverDia\(e, fecha/.test(LIB) && !/horarioVigente\(/.test(LIB) && !/\.activo\b|\.archivado\b/.test(LIB));
comprobar('coincidir es seSolapan, la regla de siempre', /seSolapan/.test(LIB) && !/inicio\s*<\s*\w+\.fin/.test(LIB));
comprobar('Horario usa la función nueva en la vista Día', /lineaDeTiempoDelDia\(estado, fecha, \{ asignaturas, hoy, ahora: ahoraTexto \}\)/.test(VISTA) && /<VistaDiaHorario linea=\{lineaDia\}/.test(VISTA));
comprobar('el «Hoy» de arriba no se pinta en Día (ya está en su cabecera, solo fuera de hoy); desde el paso 7, tampoco en la Semana de la agenda', /\{vista !== 'dia' && !semanaAgenda && \(\s*<button onClick=\{\(\) => \{ setFecha\(hoy\); setVista\('dia'\); \}\}/.test(VISTA));
comprobar('al cambiar de día, la transición de contenido de siempre (MS F2)', /<CambioDeContenido clave=\{linea\.fecha\}/.test(trozo) && (VISTA.match(/import \{[^}]*\} from '\.\.\/components\/motion';/g) || []).length === 1);
comprobar('ni textos de menos de 12 px en la vista Día', !/text-\[(9|10|11)px\]/.test(trozo));
comprobar('ni colores sueltos', !/#[0-9a-fA-F]{3,8}\b/.test(trozo));
comprobar('ni controles de lo que no está (añadir desde la agenda, quitar día libre, próximamente)', !/Añadir solo este día|Quitar el día libre|[Pp]róximamente|Fase \d/.test(trozo));
/* Vuelta (F4-7): «Exportar» ya existe de verdad; solo se pinta si hay a quién llamar y abre la hoja de exportar. */
comprobar('«Exportar» (F4-7) es real: solo con onExportar, y abre la hoja', /\{onExportar && \(/.test(trozo) && /onClick=\{onExportar\} data-horario-exportar="dia"/.test(trozo) && /onExportar=\{\(\) => setExportando\('dia'\)\}/.test(VISTA) && /<HojaExportarHorario /.test(VISTA));
comprobar('ni campos nuevos: vista, choques o categorías no aparecen', !/\.vista\b|choques|categoria/.test(LIB));

console.log(`\n${fallos === 0 ? '✓' : '✗'} ${pasa} comprobaciones correctas, ${fallos} fallos`);
if (fallos) process.exit(1);
