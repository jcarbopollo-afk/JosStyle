// scripts/test-optativas-exportacion.mjs — C-100 (Josué, 2026-12-10): en la exportación de la semana, cada optativa sin
// elegir sale UNA vez (en «Optativas», debajo de la cuadrícula) y sus clases siguen todas en su día y su hora, con su
// duración, su profesor, sus temporadas y sus descansos. La identidad es la actividad, no el texto.
//
//   node --import ./scripts/resolver-vite.mjs scripts/test-optativas-exportacion.mjs
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  planDeLaSemana, pintarPlan, escribirPdf, optativasDeLaSemana, opcionesDeOptativa, TEXTOS_OPTATIVAS,
} from '../src/lib/exportacionVisualHorario.js';
import { semanaDeLaAgenda } from '../src/lib/semanaHorario.js';
import { piezasDeLaSemana } from '../src/lib/cuadriculaHorario.js';

let n = 0; let fallos = 0;
const ok = (c, m, d = '') => { n += 1; if (c) console.log(`  ✓ ${m}`); else { fallos += 1; console.log(`  ✗ ${m}${d ? ` — ${d}` : ''}`); } };
const eq = (a, b, m) => { const A = JSON.stringify(a); const B = JSON.stringify(b); ok(A === B, m, A === B ? '' : `esperado ${B}, salió ${A}`); };
const seccion = (t) => console.log(`\n── ${t} ──`);
const RAIZ = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const leer = (rel) => readFileSync(join(RAIZ, rel), 'utf8');
const congelarHondo = (v) => { if (v && typeof v === 'object') { Object.values(v).forEach(congelarHondo); Object.freeze(v); } return v; };

const HOY = '2027-01-13'; // miércoles, octubre a mayo (semana del 11 al 17)
const JUNIO = '2027-06-09'; // miércoles, septiembre y junio (semana del 7 al 13)
const GREC = 'GREC (KARINA) / ECONOMIA (LOLES)';
const MATES = 'MATES CCSS (PAULA) / LLATÍ (GRACIELA)';
const OPT4 = 'FRANCÉS (CRISTINA) / INFORMÁTICA (DAVID) / TECNO.INDUSTR (ADELA) / LITERAT.UNIV (GONZALO)';
const TEMPORADAS = [{ id: 'principal', nombre: 'Octubre a mayo', meses: [10, 11, 12, 1, 2, 3, 4, 5], principal: true }, { id: 'sep_jun', nombre: 'Septiembre y junio', meses: [9, 6], principal: false }];
const col = (dias = [1, 2, 3, 4, 5, 6, 7]) => dias.map((dia) => ({ id: `c${dia}`, dia, posicion: dia - 1 }));
const bloque = (id, dia, inicio, fin, actividadId, extra = {}) => ({ id, horarioId: 'col', columnaId: `c${dia}`, actividadId, inicio, fin, ...extra });

/* El horario de prueba: GREC en cuatro clases (una con su hora de septiembre y junio), MATES en tres, una clase normal con
   profesor, un nombre puesto a mano con «/» (no es una optativa) y dos descansos (lunes y martes, solo octubre a mayo). */
const BASE = ({ actividades = [], bloques = [] } = {}) => ({
  version: 1,
  testigo: { revision: 'r-1', base: 'r-0' },
  horarios: [{
    id: 'col', nombre: '1HCS', tipo: 'otro', activo: true, archivado: false, columnas: col(), temporadas: TEMPORADAS,
    filas: [
      { id: 'f1', inicio: '08:00', fin: '09:00', posicion: 0 },
      { id: 'd1', tipo: 'separador', etiqueta: 'Descanso', inicio: '09:00', fin: '09:20', posicion: 1, enDias: [1, 2], enTemporadas: ['principal'] },
      { id: 'f2', inicio: '09:20', fin: '10:50', posicion: 2 },
    ],
  }],
  actividades: [
    { id: 'a-gre', nombre: GREC },
    { id: 'a-mat', nombre: MATES, persona: 'Paula' },
    { id: 'a-ing', nombre: 'Inglés', persona: 'Graciela' },
    { id: 'a-fq', nombre: 'Física / Química' },
    ...actividades,
  ],
  bloques: [
    bloque('g1', 1, '08:00', '09:00', 'a-gre', { horasTemporada: { sep_jun: { inicio: '08:00', fin: '08:45' } } }),
    bloque('g2', 2, '09:20', '10:50', 'a-gre'),
    bloque('g3', 3, '11:00', '12:00', 'a-gre'),
    bloque('g4', 4, '08:00', '09:00', 'a-gre'),
    bloque('m1', 3, '08:00', '09:00', 'a-mat'),
    bloque('m2', 4, '09:20', '10:50', 'a-mat'),
    bloque('m3', 5, '08:00', '09:00', 'a-mat'),
    bloque('i1', 2, '08:00', '09:00', 'a-ing'),
    bloque('q1', 1, '09:20', '10:50', 'a-fq'),
    ...bloques,
  ],
  excepciones: [],
  completadas: [],
});

const textos = (p) => p.ops.filter((o) => o.t === 'texto').map((o) => o.texto);
const celdas = (p) => p.ops.filter((o) => o.t === 'texto' && o.ajustar && o.peso === 700); // los nombres dentro de las celdas
const cabeceras = (p) => p.ops.filter((o) => o.t === 'texto' && o.peso === 700 && o.tam === 20 && /^[LMXJVSD] \d+$/.test(o.texto));
const diaDeX = (p, x) => { const c = cabeceras(p); let mejor = null; for (const h of c) if (!mejor || Math.abs(h.x - x) < Math.abs(mejor.x - x)) mejor = h; return mejor ? mejor.texto[0] : null; };
const eventos = (e, fecha) => semanaDeLaAgenda(e, fecha, { hoy: HOY }).dias.flatMap((d, i) => d.eventos.map((ev) => ({ dia: i + 1, inicio: ev.inicio, fin: ev.fin, actividadId: ev.actividadId, titulo: ev.titulo })));

seccion('1. Qué nombre es el de una optativa (la regla de la importación, D-I7)');
{
  eq(opcionesDeOptativa(GREC), ['GREC (KARINA)', 'ECONOMIA (LOLES)'], 'GREC / ECONOMIA: dos opciones, cada una con su profesor');
  eq(opcionesDeOptativa(OPT4), OPT4.split(' / '), 'las cuatro del OPT4, en el orden del documento');
  eq(opcionesDeOptativa('Física / Química'), null, '🚨 un nombre puesto a mano con «/» y sin paréntesis no es una optativa');
  eq(opcionesDeOptativa('GREC (KARINA) / Economía'), null, '…ni uno con un solo paréntesis');
  eq(opcionesDeOptativa('LENGUA (GRUPO 1/2)'), null, '…ni una barra dentro del paréntesis');
  eq(opcionesDeOptativa('GREC (KARINA)'), null, 'una optativa ya elegida es una asignatura normal');
  for (const raro of ['', null, undefined, 3, {}]) eq(opcionesDeOptativa(raro), null, `entrada rara (${JSON.stringify(raro) ?? 'undefined'}) → null, sin romper`);
}

seccion('2. Una optativa en cuatro clases sale UNA vez, y sus cuatro clases siguen en su sitio');
{
  const e = congelarHondo(BASE({ actividades: [], bloques: [] }));
  const soloGrec = congelarHondo({ ...e, actividades: e.actividades.filter((a) => a.id !== 'a-mat'), bloques: e.bloques.filter((b) => b.actividadId !== 'a-mat') });
  const antes = JSON.stringify(soloGrec);
  const p = planDeLaSemana(soloGrec, HOY, { hoy: HOY });
  const t = textos(p);
  eq(t.filter((x) => x.includes('ECONOMIA (LOLES)')).length, 1, '🚨 «ECONOMIA (LOLES)» sale una sola vez en todo el papel');
  eq(t.filter((x) => x.includes('GREC (KARINA)')).length, 1, '🚨 «GREC (KARINA)» también una sola vez');
  ok(t.includes(TEXTOS_OPTATIVAS.leyenda) && t.includes('Optativa: GREC (KARINA) · ECONOMIA (LOLES)'), 'con una sola optativa: «Optativas» y «Optativa: GREC (KARINA) · ECONOMIA (LOLES)»');
  const celdasGrec = celdas(p).filter((o) => o.texto === 'Optativa');
  eq(celdasGrec.length, 4, '🚨 las cuatro clases siguen ahí: cuatro celdas «Optativa»');
  eq(celdasGrec.map((o) => diaDeX(p, o.x)), ['L', 'M', 'X', 'J'], '…cada una en su día (lunes, martes, miércoles y jueves)');
  const lunes = celdasGrec[0]; const jueves = celdasGrec[3]; const martes = celdasGrec[1];
  ok(Math.abs(lunes.y - jueves.y) <= 1 && martes.y > lunes.y, '…y a su hora: la del lunes y la del jueves (08:00) a la misma altura, la del martes (09:20) más abajo');
  eq(p.resumen.optativas, [{ etiqueta: 'Optativa', opciones: ['GREC (KARINA)', 'ECONOMIA (LOLES)'], sesiones: 4 }], 'el resumen: una optativa, dos opciones, cuatro clases');
  eq(p.resumen.actividades, eventos(soloGrec, HOY).map((x) => x.titulo), '🚨 las actividades de la semana, todas y en su orden: no se quita ni se junta ninguna clase');
  eq(JSON.stringify(soloGrec), antes, '🚨 exportar no escribe nada (horario idéntico)');
}

seccion('3. Varias optativas: cada una una vez, en el orden de su primera clase');
{
  const e = congelarHondo(BASE());
  const p = planDeLaSemana(e, HOY, { hoy: HOY });
  const t = textos(p);
  const leyenda = t.filter((x) => /^Optativa [A-Z]: /.test(x));
  eq(leyenda, ['Optativa A: GREC (KARINA) · ECONOMIA (LOLES)', 'Optativa B: MATES CCSS (PAULA) · LLATÍ (GRACIELA)'],
    'A (GREC, empieza el lunes a las 08:00) y B (MATES, el miércoles): cada una una vez');
  eq(t.filter((x) => x.includes('LLATÍ (GRACIELA)')).length, 1, '«LLATÍ (GRACIELA)» una sola vez');
  eq(celdas(p).filter((o) => o.texto === 'Optativa A').length, 4, 'cuatro celdas «Optativa A»');
  eq(celdas(p).filter((o) => o.texto === 'Optativa B').map((o) => diaDeX(p, o.x)), ['X', 'J', 'V'], 'tres celdas «Optativa B»: miércoles, jueves y viernes');
  ok(t.indexOf(TEXTOS_OPTATIVAS.leyenda) < t.indexOf(leyenda[0]) && t.indexOf(leyenda[0]) < t.indexOf(leyenda[1]), 'el título «Optativas» y debajo, por orden');
  const g = optativasDeLaSemana(piezasDeLaSemana(semanaDeLaAgenda(e, HOY, { hoy: HOY }), e).piezas);
  eq(g.grupos.map((x) => [x.clave, x.etiqueta, x.sesiones]), [['actividad:a-gre', 'Optativa A', 4], ['actividad:a-mat', 'Optativa B', 3]], 'la identidad es la actividad (su id), no el texto');
  eq(optativasDeLaSemana(piezasDeLaSemana(semanaDeLaAgenda(e, HOY, { hoy: HOY }), e).piezas.slice().reverse()).grupos.map((x) => x.etiqueta + x.clave),
    g.grupos.map((x) => x.etiqueta + x.clave), 'el orden no depende de cómo lleguen las piezas: día y hora de la primera clase');
}

seccion('4. Dos asignaturas distintas con el mismo nombre no se juntan');
{
  const e = congelarHondo(BASE({
    actividades: [{ id: 'a-gre2', nombre: GREC }, { id: 'a-ing2', nombre: 'Inglés' }],
    bloques: [bloque('x1', 5, '09:20', '10:50', 'a-gre2'), bloque('x2', 5, '11:00', '12:00', 'a-ing2')],
  }));
  const p = planDeLaSemana(e, HOY, { hoy: HOY });
  const leyenda = textos(p).filter((x) => /^Optativa [A-Z]: /.test(x));
  eq(leyenda, ['Optativa A: GREC (KARINA) · ECONOMIA (LOLES)', 'Optativa B: MATES CCSS (PAULA) · LLATÍ (GRACIELA)', 'Optativa C: GREC (KARINA) · ECONOMIA (LOLES)'],
    '🚨 la otra actividad con el mismo texto es otra optativa (C): no se funde con la A');
  eq(p.resumen.optativas.map((x) => x.sesiones), [4, 3, 1], '…cada una con sus clases (4, 3 y 1)');
  eq(celdas(p).filter((o) => o.texto === 'Optativa C').map((o) => diaDeX(p, o.x)), ['V'], '…y su clase en su día (viernes)');
  eq(celdas(p).filter((o) => o.texto === 'Inglés').length, 2, 'dos «Inglés» distintos siguen siendo dos clases (no es una optativa: no cambia nada)');
}

seccion('5. No se pierde nada de la semana');
{
  const e = congelarHondo(BASE());
  const p = planDeLaSemana(e, HOY, { hoy: HOY });
  const t = textos(p);
  const ev = eventos(e, HOY);
  eq(p.resumen.actividades, ev.map((x) => x.titulo), '🚨 las mismas actividades que la Semana de la pantalla, con sus repeticiones');
  eq(p.ops.filter((o) => o.t === 'rect' && o.radio === 8 && o.relleno && !o.trazo).length, ev.length, '🚨 una caja por clase: ni una menos (las repetidas no se juntan)');
  for (const o of [...GREC.split(' / '), ...MATES.split(' / ')]) ok(t.some((x) => x.includes(o)), `«${o}» (con su profesor) está en el papel`);
  ok(celdas(p).some((o) => o.texto === 'Física / Química'), 'un nombre a mano con «/» sale tal cual');
  ok(celdas(p).some((o) => o.texto === 'Inglés') && t.includes('(Graciela)'), 'una clase normal, con su profesor debajo');
  ok(t.filter((x) => x === '(Paula)').length === 3, 'el profesor de la actividad de la optativa (si lo tiene) sigue debajo de cada clase');
  ok(t.filter((x) => x === 'Descanso').length === 2, 'los descansos (lunes y martes), en su sitio');
  ok(t.includes('Horario: 1HCS') && t.includes('08:00') && t.includes('10:50'), 'el título y las horas del eje');
  ok(p.ops.every((o) => o.t !== 'rect' || (o.x >= 0 && o.y >= 0 && o.x + o.ancho <= p.ancho && o.y + o.alto <= p.alto)), 'nada se sale del papel');
  const ys = p.ops.filter((o) => o.t === 'texto' && /^Optativa/.test(o.texto) && !o.ajustar).map((o) => o.y);
  const fondoCuadricula = Math.max(...p.ops.filter((o) => o.t === 'rect').map((o) => o.y + o.alto));
  ok(ys.length === 3 && ys.every((y) => y > fondoCuadricula && y <= p.alto - 40), '«Optativas» (el título y sus dos líneas) va debajo de la cuadrícula, dentro del papel', JSON.stringify({ ys, fondoCuadricula, alto: p.alto }));
  const sinOptativas = planDeLaSemana(congelarHondo({ ...BASE(), actividades: BASE().actividades.map((a) => (/\//.test(a.nombre) && a.id !== 'a-fq' ? { ...a, nombre: a.id } : a)) }), HOY, { hoy: HOY });
  ok(!textos(sinOptativas).includes(TEXTOS_OPTATIVAS.leyenda) && sinOptativas.resumen.optativas.length === 0, 'sin optativas sin elegir, no hay «Optativas» (el papel es el de siempre)');
}

seccion('6. PNG y PDF: el mismo plan, el mismo resultado');
{
  const e = congelarHondo(BASE());
  const a = planDeLaSemana(e, HOY, { hoy: HOY });
  const b = planDeLaSemana(e, HOY, { hoy: HOY });
  eq(JSON.stringify(a), JSON.stringify(b), 'el plan es el mismo cada vez (nada al azar)');
  const fuente = leer('src/components/exportarHorarioVisual.jsx');
  const memo = (fuente.match(/const plan = useMemo\([\s\S]*?\}, \[([^\]]*)\]\);/) || [])[1] || '';
  ok(memo && !/formato/.test(memo), '🚨 el plan no depende del formato: imagen y PDF pintan el mismo', memo);
  ok(/pintarPlan\(ctx, plan\)/.test(fuente) && /escribirPdf\(jpeg/.test(fuente) && !/optativ/i.test(fuente), '…el PDF es el JPEG de ese mismo lienzo (la componente no tiene lógica propia de optativas)');
  const llamadas = [];
  const ctx = { save() {}, restore() {}, fillRect() {}, beginPath() {}, rect() {}, roundRect() {}, fill() {}, stroke() {}, setLineDash() {}, moveTo() {}, lineTo() {},
    measureText: (t) => ({ width: String(t).length * 9 }), fillText: (...x) => llamadas.push(String(x[0])) };
  pintarPlan(ctx, a);
  eq(llamadas.filter((x) => x.includes('ECONOMIA (LOLES)')).length, 1, 'pintado en el lienzo: la opción una vez');
  eq(llamadas.filter((x) => x === 'Optativa A').length, 4, '…y sus cuatro clases');
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
  const pdf = Buffer.from(escribirPdf(jpeg, { anchoPx: a.ancho, altoPx: a.alto })).toString('latin1');
  ok(/\/Width 1754 \/Height \d+/.test(pdf) && pdf.includes('/MediaBox [0 0 841.89 595.28]'), 'el PDF lleva esa misma imagen, en A4 apaisado');
}

seccion('7. Temporadas, descansos, profesores y duraciones se mantienen');
{
  const e = congelarHondo(BASE());
  for (const [fecha, nombre] of [[HOY, 'octubre a mayo'], [JUNIO, 'septiembre y junio']]) {
    const s = semanaDeLaAgenda(e, fecha, { hoy: HOY });
    const piezas = piezasDeLaSemana(s, e).piezas;
    const g = optativasDeLaSemana(piezas);
    const grec = piezas.filter((pz) => g.etiquetaDe.get(pz.clave) === 'Optativa A');
    eq(grec.map((pz) => [pz.dia, pz.inicio, pz.fin]),
      fecha === HOY ? [[1, '08:00', '09:00'], [2, '09:20', '10:50'], [3, '11:00', '12:00'], [4, '08:00', '09:00']]
        : [[1, '08:00', '08:45'], [2, '09:20', '10:50'], [3, '11:00', '12:00'], [4, '08:00', '09:00']],
      `${nombre}: las cuatro clases de GREC con las horas de esa temporada (el lunes de junio, hasta las 08:45)`);
    const p = planDeLaSemana(e, fecha, { hoy: HOY });
    eq(celdas(p).filter((o) => o.texto === 'Optativa A').length, 4, `${nombre}: las cuatro, en el papel`);
    eq(textos(p).filter((x) => x === 'Descanso').length, fecha === HOY ? 2 : 0, `${nombre}: los descansos de esa temporada (solo octubre a mayo)`);
    eq(textos(p).filter((x) => x === '(Paula)').length, 3, `${nombre}: el profesor de MATES, debajo de sus tres clases`);
  }
  const p = planDeLaSemana(e, HOY, { hoy: HOY });
  const cajas = p.ops.filter((o) => o.t === 'rect' && o.radio === 8 && o.relleno && !o.trazo);
  const deOptA = celdas(p).filter((o) => o.texto === 'Optativa A').map((o) => cajas.find((c) => o.x > c.x && o.x < c.x + c.ancho && o.y > c.y && o.y < c.y + c.alto));
  ok(deOptA.every(Boolean), 'cada «Optativa A» está dentro de su caja');
  const [l, m, x, j] = deOptA.map((c) => c.alto);
  ok(Math.abs(l - j) <= 1 && m > l * 1.3 && Math.abs(x - l) <= 1, '🚨 la duración se mantiene: la del martes (90 min) es más alta que las de una hora; las de una hora, iguales', JSON.stringify([l, m, x, j]));
}

seccion('8. Cosas raras');
{
  eq(optativasDeLaSemana(), { grupos: [], etiquetaDe: new Map() }, 'sin piezas, nada');
  const r = optativasDeLaSemana([null, 3, {}, { clave: 'a', dia: 1, inicio: '08:00', titulo: GREC }, { clave: 'b', dia: 2, inicio: '08:00', titulo: GREC }]);
  eq(r.grupos.map((x) => [x.etiqueta, x.sesiones]), [['Optativa', 2]], 'sin actividad (no debería pasar): se agrupa por horario y texto, sin romper');
  const muchas = Array.from({ length: 28 }, (_, i) => ({ clave: `k${i}`, dia: 1 + (i % 7), inicio: `${String(8 + Math.floor(i / 7)).padStart(2, '0')}:00`, titulo: GREC, dato: { actividadId: `a${i}` } }));
  const et = optativasDeLaSemana(muchas).grupos.map((x) => x.etiqueta);
  ok(et.length === 28 && new Set(et).size === 28 && et[0] === 'Optativa A' && et[25] === 'Optativa Z' && et[26] === 'Optativa 27', 'con más de 26, las letras siguen con números: nunca dos iguales');
}

console.log(fallos ? `\n✗ ${fallos} fallos (${n} comprobaciones)` : `\n✓ Optativas en la exportación (C-100): ${n}/${n}`);
process.exit(fallos ? 1 : 0);
