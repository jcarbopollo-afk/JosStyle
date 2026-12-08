// 🗂 Horarios F4-7 — exportación visual (D-H7; `docs/19` §14.11, `docs/20` §5.6).
// Lo que se comprueba:
//   1. El plan del día y de la semana sale de la agenda de la pantalla: las mismas actividades, ni una más ni una menos,
//      «Coincide», sin hora, días libres; «uno de ellos» deja solo ese horario.
//   2. Colores (decisión B): la regla de la pantalla (tinte 16 % + barra del color + texto del tema), el texto llega a
//      4,5 : 1 sobre el tinte con toda la paleta, y el color guardado no cambia.
//   3. Exportar no escribe nada: `horarioTop` idéntico (por huella) antes y después.
//   4. El escritor de PDF: cabecera, objetos, `xref` con los desplazamientos exactos, A4 vertical/apaisado, DCTDecode,
//      la imagen entera dentro, y rechazos.
//   5. Sin dependencias, sin hex propios, sin escrituras en el código.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ALCANCES_EXPORTAR, FORMATOS_EXPORTAR, LIENZO, TINTE, A4, paletaDeExportar, coloresDeActividad, estadoParaExportar,
  horariosParaExportar, nombreDeArchivo, planDelDia, planDeLaSemana, pintarPlan, escribirPdf,
} from '../src/lib/exportacionVisualHorario.js';
import { lineaDeTiempoDelDia } from '../src/lib/lineaDeTiempoDia.js';
import { semanaDeLaAgenda } from '../src/lib/semanaHorario.js';
import { PALETA_ACTIVIDADES } from '../src/lib/horarioEditor.js';
import { COLORS_CLARO } from '../src/tokens.js';
import { contrastRatio, mix } from '../src/lib/colorEngine.js';

let n = 0; let fallos = 0;
const ok = (c, m) => { n++; if (c) console.log(`  ✓ ${m}`); else { fallos++; console.log(`  ✗ ${m}`); } };
const eq = (a, b, m) => { const A = JSON.stringify(a); const B = JSON.stringify(b); ok(A === B, A === B ? m : `${m} — esperado ${B}, salió ${A}`); };
const RAIZ = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const leer = (rel) => readFileSync(join(RAIZ, rel), 'utf8');
const congelarHondo = (v) => { if (v && typeof v === 'object') { Object.values(v).forEach(congelarHondo); Object.freeze(v); } return v; };

const HOY = '2026-12-02'; // miércoles
const DIAS = [1, 2, 3, 4, 5, 6, 7];
const horario = (hid, nombre, extra = {}) => ({
  id: hid, nombre, activo: true, archivado: false,
  columnas: DIAS.map((d) => ({ id: `${hid}-c${d}`, dia: d })), filas: [], ...extra,
});
const clase = (hid, id, d, inicio, fin, titulo, extra = {}) => ({ id, horarioId: hid, columnaId: `${hid}-c${d}`, inicio, fin, titulo, ...extra });
const base = () => ({
  horarios: [horario('ins', 'Instituto'), horario('gim', 'Gimnasio'), horario('vie', 'Viejo', { activo: false })],
  actividades: [{ id: 'a-mat', nombre: 'Matemáticas', color: '#6270A0' }],
  bloques: [
    clase('ins', 'b1', 3, '08:00', '09:00', 'Matemáticas', { actividadId: 'a-mat' }),
    clase('ins', 'b2', 3, '09:00', '10:30', 'Lengua', { ubicacion: 'A12' }),
    clase('gim', 'b3', 3, '10:00', '11:00', 'Pesas'),
    clase('ins', 'b4', 5, '12:00', '13:00', 'Historia'),
    clase('vie', 'b5', 3, '08:00', '09:00', 'Lo de antes'),
    clase('ins', 'b6', 3, '', '', 'Sin hora'),
  ],
  excepciones: [{ id: 'x1', horarioId: 'ins', fecha: '2026-12-04', tipo: 'cancelado', bloqueId: 'b4' }],
});
const huella = (v) => JSON.stringify(v);

console.log('\n── 1. El plan del día sale de la agenda de la pantalla ──');
{
  const e = congelarHondo(base());
  const antes = huella(e);
  const p = planDelDia(e, HOY, { hoy: HOY, acento: '#5C7E9A' });
  const l = lineaDeTiempoDelDia(e, HOY, { hoy: HOY });
  eq(p.resumen.actividades, l.eventos.map((ev) => ev.titulo), '🚨 las mismas actividades que la vista Día, en su orden');
  ok(!p.resumen.actividades.includes('Lo de antes'), '…sin las del horario desactivado');
  eq(p.resumen.coinciden, 2, '«Coincide»: Lengua y Pesas (de 10:00 a 10:30)');
  eq(p.resumen.sinHora, 1, 'lo que no tiene hora no se pierde');
  ok(p.ops.some((o) => o.t === 'texto' && /^Sin hora: Sin hora$/.test(o.texto)), '…se dice abajo');
  eq(p.resumen.horarios, ['Instituto', 'Gimnasio'], 'de qué horarios (los activos)');
  ok(p.ops.some((o) => o.t === 'texto' && o.texto === 'Horarios: Instituto · Gimnasio'), '…en el subtítulo');
  ok(p.ops.filter((o) => o.t === 'rect' && o.discontinuo).length === 2, 'las dos que coinciden llevan contorno discontinuo (una señal que no es de color)');
  ok(p.ops.some((o) => o.t === 'texto' && /Instituto/.test(o.texto) && /09:00–10:30/.test(o.texto)), 'con varios horarios, cada actividad dice de cuál (la chapa)');
  ok(p.ops.some((o) => o.t === 'texto' && /A12/.test(o.texto)), '…y el sitio (ubicación), si cabe');
  eq([p.ancho, p.alto], [LIENZO.dia.ancho, LIENZO.dia.alto], 'A4 vertical para el día');
  ok(p.ops.some((o) => o.t === 'texto' && o.texto === '08:00') && p.ops.some((o) => o.t === 'texto' && o.texto === '11:00') && !p.ops.some((o) => o.t === 'texto' && o.texto === '07:00'),
    'las horas, de la primera a la última (08:00–11:00)');
  for (const o of p.ops.filter((x) => x.t === 'rect')) {
    if (o.x < 0 || o.y < 0 || o.x + o.ancho > p.ancho || o.y + o.alto > p.alto) { ok(false, `una caja se sale del lienzo: ${JSON.stringify(o)}`); break; }
  }
  ok(p.ops.filter((x) => x.t === 'rect').every((o) => o.x >= 0 && o.y >= 0 && o.x + o.ancho <= p.ancho && o.y + o.alto <= p.alto), 'nada se sale del lienzo');
  eq(huella(e), antes, '🚨 exportar no escribe nada: horarioTop idéntico (por huella)');

  const uno = planDelDia(e, HOY, { hoy: HOY, horarioId: 'gim' });
  eq(uno.resumen.actividades, ['Pesas'], '«uno de ellos»: solo el gimnasio');
  eq(uno.resumen.coinciden, 0, '…y entonces nada coincide (solo cuenta ese horario)');
  ok(uno.ops.some((o) => o.t === 'texto' && o.texto === 'Horario: Gimnasio'), '…y lo dice');
  ok(!uno.ops.some((o) => o.t === 'texto' && /· Gimnasio$/.test(o.texto)), '…sin chapa en cada actividad (hay uno solo)');

  const vacio = planDelDia(e, '2026-12-06', { hoy: HOY });
  ok(vacio && vacio.resumen.actividades.length === 0 && vacio.ops.some((o) => o.t === 'texto' && o.texto === 'Sin actividades este día'), 'un domingo sin nada: «Sin actividades este día»');
  const cancelado = planDelDia(e, '2026-12-04', { hoy: HOY });
  ok(cancelado.ops.some((o) => o.t === 'texto' && o.texto === 'No hay este día: Historia'), 'lo cancelado ese día se dice («No hay este día»), no se pinta');
  const sinNada = planDelDia({ horarios: [] }, HOY, { hoy: HOY });
  ok(sinNada.ops.some((o) => o.t === 'texto' && o.texto === 'Sin horarios activos este día'), 'sin horarios: lo dice');
  eq(planDelDia(e, '2026-02-30', { hoy: HOY }), null, 'una fecha que no existe: nada');
  eq(planDelDia(e, HOY, {}), null, 'sin hoy: nada');
  const libre = planDelDia({ ...base(), excepciones: [{ id: 'x2', horarioId: 'ins', fecha: HOY, tipo: 'dia_libre' }] }, HOY, { hoy: HOY });
  ok(libre.ops.some((o) => o.t === 'texto' && o.texto === 'Día libre: Instituto'), 'un día libre se dice');
}

console.log('\n── 2. La semana ──');
{
  const e = congelarHondo(base());
  const antes = huella(e);
  const p = planDeLaSemana(e, HOY, { hoy: HOY });
  const s = semanaDeLaAgenda(e, HOY, { hoy: HOY });
  eq(p.resumen.actividades, s.dias.flatMap((d) => d.eventos.map((ev) => ev.titulo)), '🚨 las mismas actividades que la Semana de la pantalla');
  ok(!p.resumen.actividades.includes('Historia'), '…sin la cancelada del viernes');
  eq([p.ancho, p.alto], [LIENZO.semana.ancho, LIENZO.semana.alto], 'A4 apaisado para la semana');
  eq(['L 30', 'M 1', 'X 2', 'J 3', 'V 4', 'S 5', 'D 6'].every((t) => p.ops.some((o) => o.t === 'texto' && o.texto === t)), true, 'los siete días, con su número');
  ok(p.ops.some((o) => o.t === 'texto' && /^Horarios: Instituto \(\w+\) · Gimnasio \(\w+\)$/.test(o.texto)), 'varios horarios: la leyenda con las iniciales de la chapa');
  /* C-98 (2026-12-08) — se da la vuelta: en la cuadrícula la hora es la posición; dentro de la celda ya no va «08:00–09:00».
     Lo que sí va con varios horarios son las iniciales de la chapa, en su propia línea. */
  ok(!p.ops.some((o) => o.t === 'texto' && /\d{2}:\d{2}\s*[–-]\s*\d{2}:\d{2}/.test(o.texto)), 'C-98 — ninguna actividad lleva sus horas dentro: lo dice su sitio en la cuadrícula');
  ok(s.leyenda.filter(Boolean).every((c) => p.ops.some((o) => o.t === 'texto' && o.texto === c.iniciales)), '…y con varios horarios cada actividad lleva las iniciales de su chapa');
  ok(p.ops.some((o) => o.t === 'texto' && /^Sin hora: X Sin hora$/.test(o.texto)), 'lo que no tiene hora, abajo y con su día');
  eq(huella(e), antes, '🚨 la semana tampoco escribe nada');
  const vacia = planDeLaSemana({ horarios: [] }, HOY, { hoy: HOY });
  ok(vacia.ops.some((o) => o.t === 'texto' && o.texto === 'Sin horarios activos esta semana'), 'sin horarios: lo dice');
}

console.log('\n── 3. Colores: la regla de la pantalla (decisión B) ──');
{
  const pal = paletaDeExportar();
  eq(pal, { fondo: COLORS_CLARO.surface, texto: COLORS_CLARO.text, tenue: COLORS_CLARO.textMuted, borde: COLORS_CLARO.border, linea: COLORS_CLARO.surface2, aviso: COLORS_CLARO.warning },
    'el papel usa los tokens del tema claro (ni un sistema de colores aparte)');
  eq(TINTE, 0.16, 'el tinte es el de la pantalla (hexToRgba(color, 0.16))');
  for (const c of PALETA_ACTIVIDADES) {
    const r = coloresDeActividad(c, '', pal);
    if (!(r.barra === c && r.fondo === mix(pal.fondo, c, TINTE) && contrastRatio(r.texto, r.fondo) >= 4.5)) { ok(false, `${c}: ${JSON.stringify(r)}`); }
  }
  ok(PALETA_ACTIVIDADES.every((c) => { const r = coloresDeActividad(c, '', pal); return r.barra === c && contrastRatio(r.texto, r.fondo) >= 4.5; }),
    `🚨 con los ${PALETA_ACTIVIDADES.length} colores de la paleta (también #6270A0) el texto llega a 4,5 : 1 sobre el tinte, y la barra es el color tal cual`);
  eq(coloresDeActividad('', '#5C7E9A', pal).barra, '#5C7E9A', 'sin color, el acento (como la pantalla)');
  eq(coloresDeActividad('rojo', '', pal).barra, pal.tenue, 'un color raro no rompe nada');
  const e = congelarHondo(base());
  const p = planDelDia(e, HOY, { hoy: HOY });
  ok(p.ops.some((o) => o.t === 'rect' && o.relleno === '#6270A0'), '🚨 la barra de Matemáticas es su color guardado (#6270A0), sin ajustar');
  eq(e.actividades[0].color, '#6270A0', '…y el color guardado no cambia');
}

console.log('\n── 4. Pintar ──');
{
  const llamadas = [];
  const ctx = new Proxy({ measureText: (t) => ({ width: t.length * 10 }) }, {
    get: (o, k) => (k in o ? o[k] : (...a) => llamadas.push([k, ...a])),
    set: (o, k, v) => { llamadas.push(['=' + String(k), v]); return true; },
  });
  const plan = { ancho: 100, alto: 100, fondo: '#FFFFFF', ops: [
    { t: 'rect', x: 0, y: 0, ancho: 10, alto: 10, relleno: '#000000', radio: 0 },
    { t: 'texto', x: 0, y: 0, texto: 'Matemáticas avanzadas', tam: 10, peso: 400, color: '#000000', alinear: 'left', maxAncho: 80, base: 'alphabetic', fuente: 'x' },
  ] };
  pintarPlan(ctx, plan);
  ok(llamadas.some((l) => l[0] === 'fillRect' && l[3] === 100) && llamadas.some((l) => l[0] === '=fillStyle' && l[1] === '#FFFFFF'), 'pinta el fondo entero');
  const escrito = llamadas.find((l) => l[0] === 'fillText');
  ok(escrito && escrito[1].endsWith('…') && escrito[1].length * 10 <= 80 + 10, `recorta con «…» lo que no cabe («${escrito && escrito[1]}»)`);
  ok(llamadas.filter((l) => l[0] === 'save').length === 1 && llamadas.filter((l) => l[0] === 'restore').length === 1, 'deja el contexto como estaba (save/restore)');
}

console.log('\n── 5. El PDF ──');
{
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4, 5, 0xff, 0xd9]);
  const pdf = escribirPdf(jpeg, { anchoPx: 1240, altoPx: 1754, titulo: 'Horario (día) é' });
  const t = Buffer.from(pdf).toString('latin1');
  ok(t.startsWith('%PDF-1.4\n') && t.trimEnd().endsWith('%%EOF'), 'cabecera %PDF-1.4 y final %%EOF');
  const posXref = t.indexOf('\nxref\n') + 1;
  const xref = t.slice(posXref);
  const offs = [...xref.matchAll(/^(\d{10}) 00000 n $/gm)].map((m) => Number(m[1]));
  eq(offs.length, 6, 'seis objetos en la xref');
  ok(offs.every((o, i) => t.slice(o).startsWith(`${i + 1} 0 obj\n`)), '🚨 cada desplazamiento de la xref apunta a su objeto');
  eq(Number(/startxref\n(\d+)/.exec(t)[1]), posXref, 'startxref apunta a la xref');
  ok(/\/MediaBox \[0 0 595\.28 841\.89\]/.test(t), 'A4 vertical para una imagen vertical');
  ok(/\/Filter \/DCTDecode \/Length 11 >>\nstream\n/.test(t) && /\/Width 1240 \/Height 1754/.test(t), 'la imagen va en JPEG (DCTDecode), con sus medidas y su largo');
  const ini = t.indexOf('stream\n', t.indexOf('/DCTDecode')) + 7;
  eq([...pdf.slice(ini, ini + jpeg.length)], [...jpeg], '…y entera, byte a byte');
  const cm = /q ([\d.]+) 0 0 ([\d.]+) ([\d.]+) ([\d.]+) cm \/Im1 Do Q/.exec(t);
  const [w, h, x, y] = cm.slice(1).map(Number);
  ok(Math.abs(x + w / 2 - A4.ancho / 2) < 0.02 && Math.abs(y + h / 2 - A4.alto / 2) < 0.02 && x >= 28 && y >= 28, 'centrada y con margen');
  ok(Math.abs(w / h - 1240 / 1754) < 0.001, '…sin deformarse');
  eq(Number(/<< \/Length (\d+) >>\nstream\nq /.exec(t)[1]), cm[0].length, 'el largo del contenido es el de verdad');
  ok(/\/Title \(Horario da \)/.test(t), 'el título va sin caracteres que rompan el PDF');
  const ap = Buffer.from(escribirPdf(jpeg, { anchoPx: 1754, altoPx: 1240 })).toString('latin1');
  ok(/\/MediaBox \[0 0 841\.89 595\.28\]/.test(ap), 'A4 apaisado para la semana');
  let r1 = ''; try { escribirPdf(new Uint8Array([1, 2, 3, 4]), { anchoPx: 1, altoPx: 1 }); } catch (err) { r1 = err.message; }
  eq(r1, 'No es una imagen JPEG.', 'lo que no es un JPEG se rechaza');
  let r2 = ''; try { escribirPdf(jpeg, { anchoPx: 0, altoPx: 10 }); } catch (err) { r2 = err.message; }
  eq(r2, 'La imagen no tiene medidas.', 'sin medidas se rechaza');
}

console.log('\n── 6. Lo demás ──');
{
  eq(ALCANCES_EXPORTAR.map((a) => a.label), ['Este día', 'Esta semana'], 'qué: este día o esta semana (§5.6)');
  eq(FORMATOS_EXPORTAR.map((a) => a.label), ['Imagen', 'PDF'], 'formato: imagen o PDF (§5.6)');
  eq(nombreDeArchivo({ alcance: 'dia', fecha: HOY, formato: 'png' }), 'horario-2026-12-02.png', 'el nombre del archivo del día');
  eq(nombreDeArchivo({ alcance: 'semana', fecha: '2026-11-30', formato: 'pdf' }), 'horario-semana-2026-11-30.pdf', '…y de la semana (sin nombres de horarios)');
  const e = congelarHondo(base());
  eq(horariosParaExportar(e, [HOY]), [{ id: 'ins', nombre: 'Instituto' }, { id: 'gim', nombre: 'Gimnasio' }], 'se ofrecen los horarios que cuentan (no el desactivado)');
  eq(horariosParaExportar(e, ['nada']), [], 'con una fecha rara, ninguno');
  const solo = estadoParaExportar(e, 'gim');
  ok(solo.horarios.length === 1 && solo.bloques.every((b) => b.horarioId === 'gim'), 'estadoParaExportar deja solo ese horario y sus clases');
  ok(estadoParaExportar(e, null) === e, '…y sin horario, el mismo estado');
  const fuente = leer('src/lib/exportacionVisualHorario.js').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  ok(!/saveData|snapshotAndSave|guardarHorario|escritor|localStorage|fetch\(/.test(fuente), '🚨 la exportación no llama a ningún guardado');
  ok(!/#[0-9a-fA-F]{6}\b/.test(fuente), 'ni un hex propio (todo sale de tokens.js y del color de la actividad)');
  ok(!/from ['"](jspdf|html2canvas|pdf-lib|pdfmake)/.test(fuente), 'sin dependencias (ni jspdf ni html2canvas)');
  const pkg = JSON.parse(leer('package.json'));
  ok(!Object.keys({ ...pkg.dependencies, ...pkg.devDependencies }).some((d) => /^(jspdf|html2canvas|pdf-lib|pdfmake|canvas)$/.test(d)), '…tampoco en package.json (pdfjs-dist es de leer PDF, otro módulo)');
}

console.log(`\n${fallos ? `✗ ${fallos} fallos` : '✓ todo correcto'} (${n} comprobaciones)`);
process.exit(fallos ? 1 : 0);
