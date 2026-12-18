/* ===========================================================================
   🗂 HORARIOS · FASE 4 · F4-7 — EXPORTACIÓN VISUAL (D-H7; `docs/19` §14.11, `docs/20` §5.6)
   ===========================================================================
   Este día o esta semana, en imagen (PNG) o en PDF, de todos los horarios activos o de uno.

   🚨 **Exportar no escribe nada**: ni `horarioTop`, ni la agenda, ni el color. Todo lo de aquí es puro salvo
   `pintarPlan` (que recibe el contexto 2D de un lienzo) y nadie de aquí guarda.

   🚨 **Lo que sale es la agenda de la pantalla**: el plan se compone con `lineaDeTiempoDelDia` y `semanaDeLaAgenda`,
   las MISMAS funciones que pintan Día y Semana (que salen de `resolverDia`): ni una actividad más ni una menos, con sus
   horas, sus carriles, «Coincide» y la chapa del horario cuando hay más de uno.

   🎨 **Colores (decisión B de Josué, 2026-11-09; DC-25)**: la misma regla que la pantalla. La pantalla pinta cada
   actividad sobre un tinte de su color (16 % sobre la superficie), con una barra de su color y el texto del tema; así
   se exporta, con los tokens del tema claro (`COLORS_CLARO`: es para el papel). El color guardado no se toca: el tinte
   se calcula al pintar. Como el texto va sobre el tinte, y no sobre el color lleno, llega a 4,5 : 1 con cualquier color
   de la paleta (lo comprueba la prueba): el ajuste `fondoLegible` de `docs/20` §15.1 (solo para texto SOBRE el color
   lleno) no hace falta en ninguno de los dos sitios.

   📄 **PDF sin dependencias** (`docs/19` §14.11): una página A4 con la imagen en JPEG (`DCTDecode`), centrada y con
   margen. `escribirPdf` es puro y se prueba en Node (estructura, `xref`, tamaño de la página).
   =========================================================================== */

import { COLORS_CLARO } from '../tokens';
import { mix, contrastRatio } from './colorEngine';
import { normalizarHorarioTop } from './horario';
import { lineaDeTiempoDelDia } from './lineaDeTiempoDia';
import { semanaDeLaAgenda } from './semanaHorario';
import { fechaValida as diaQueExiste } from './helpers';
import {
  FUENTE_CUADRICULA, medirAprox, maquetaSemana, anchosDeColumnas, escalaDeCuadricula, paletaDeCuadricula, coloresDePieza,
  piezasDeLaSemana, temaDeHorarios, geometriaDeFilas, etiquetasDelEje, tituloDeHorarios, lineasDeTexto,
} from './cuadriculaHorario';
import { analizarCelda } from './importacionHorario';

/** Lo que se puede exportar y en qué formato. */
export const ALCANCES_EXPORTAR = Object.freeze([{ id: 'dia', label: 'Este día' }, { id: 'semana', label: 'Esta semana' }]);
export const FORMATOS_EXPORTAR = Object.freeze([{ id: 'png', label: 'Imagen' }, { id: 'pdf', label: 'PDF' }]);

/** El tinte de la pantalla (`hexToRgba(color, 0.16)` sobre la superficie), ya mezclado: el papel no tiene transparencias. */
export const TINTE = 0.16;

/** Tamaños del lienzo, en px: A4 a unos 150 ppp (vertical para el día, apaisado para la semana). */
export const LIENZO = Object.freeze({ dia: Object.freeze({ ancho: 1240, alto: 1754 }), semana: Object.freeze({ ancho: 1754, alto: 1240 }) });

const MARGEN = 64;
const ALTO_CABECERA = 150;
const ANCHO_HORAS = 86;
const FUENTE = FUENTE_CUADRICULA;

const esObjeto = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const esHex = (v) => typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v);
const minutos = (h) => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(h || '')); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
const aHora = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

/** La paleta del papel: los tokens del tema claro (un solo sistema de tokens; aquí no hay ni un hex propio). */
export function paletaDeExportar() {
  const c = COLORS_CLARO;
  return { fondo: c.surface, texto: c.text, tenue: c.textMuted, borde: c.border, linea: c.surface2, aviso: c.warning };
}

/** El color de una actividad al exportar, con la regla de la pantalla. `color` vacío o raro → el acento (como la pantalla). */
export function coloresDeActividad(color, acento, paleta = paletaDeExportar()) {
  const base = esHex(color) ? color : esHex(acento) ? acento : paleta.tenue;
  const fondo = mix(paleta.fondo, base, TINTE);
  return { barra: base, fondo, texto: paleta.texto, contraste: contrastRatio(paleta.texto, fondo) };
}

/** Solo un horario (con sus clases y sus excepciones), para «Horarios: uno de ellos». Sin `horarioId`, el estado tal cual. */
export function estadoParaExportar(estado, horarioId = null) {
  if (!horarioId) return estado;
  const e = normalizarHorarioTop(estado);
  return {
    ...e,
    horarios: e.horarios.filter((h) => h.id === horarioId),
    bloques: e.bloques.filter((b) => b.horarioId === horarioId),
    excepciones: e.excepciones.filter((x) => !x.horarioId || x.horarioId === horarioId),
  };
}

/** Los horarios que se ofrecen: los que cuentan en la agenda ese día (o esa semana), en su orden. */
export function horariosParaExportar(estado, fechas) {
  const e = normalizarHorarioTop(estado);
  const ids = new Set();
  for (const f of fechas) {
    const linea = diaQueExiste(f) ? lineaDeTiempoDelDia(e, f, { hoy: f }) : null;
    for (const h of (linea ? linea.horariosDelDia : [])) ids.add(h.id || h);
  }
  return e.horarios.filter((h) => ids.has(h.id)).map((h) => ({ id: h.id, nombre: h.nombre }));
}

/** El nombre del archivo: sin nombres de horarios ni nada personal, solo qué y cuándo. */
export function nombreDeArchivo({ alcance, fecha, formato }) {
  const ext = formato === 'pdf' ? 'pdf' : 'png';
  return alcance === 'semana' ? `horario-semana-${fecha}.${ext}` : `horario-${fecha}.${ext}`;
}

/* El rango de horas que se dibuja: de la primera hora en punto a la última, con un mínimo de 8:00 a 14:00 si no hay nada. */
function rangoDeHoras(eventos) {
  const ini = eventos.map((e) => minutos(e.inicio)).filter((m) => m !== null);
  const fin = eventos.map((e) => {
    const a = minutos(e.inicio); const b = minutos(e.fin);
    return a === null ? null : b !== null && b > a ? b : a + 15;
  }).filter((m) => m !== null);
  if (!ini.length) return { desde: 8 * 60, hasta: 14 * 60 };
  const desde = Math.floor(Math.min(...ini) / 60) * 60;
  const hasta = Math.min(24 * 60, Math.ceil(Math.max(...fin) / 60) * 60);
  return { desde, hasta: Math.max(hasta, desde + 60) };
}

/* `ajustar`: el texto ya viene partido para caber (C-98); si al pintarlo se pasara un pelo, se estrecha (el `maxWidth`
   de `fillText`) en vez de cortarlo con «…». */
const texto = (x, y, t, { tam = 22, peso = 400, color, alinear = 'left', maxAncho = null, base = 'alphabetic', ajustar = false } = {}) =>
  ({ t: 'texto', x, y, texto: String(t), tam, peso, color, alinear, maxAncho, base, fuente: FUENTE, ...(ajustar ? { ajustar: true } : {}) });
const rect = (x, y, ancho, alto, { relleno = null, trazo = null, grosor = 1, radio = 0, discontinuo = false } = {}) =>
  ({ t: 'rect', x, y, ancho, alto, relleno, trazo, grosor, radio, discontinuo });
const linea = (x1, y1, x2, y2, { color, grosor = 1 } = {}) => ({ t: 'linea', x1, y1, x2, y2, color, grosor });

/* Una actividad en su caja: tinte, barra, nombre, horas y, si cabe, el sitio; «Coincide» con contorno discontinuo. */
function actividadEnCaja(ops, ev, caja, { acento, paleta, chapa = 'nombre', tamBase = 22 }) {
  const col = coloresDeActividad(ev.color, acento, paleta);
  ops.push(rect(caja.x, caja.y, caja.ancho, caja.alto, { relleno: col.fondo, radio: 8 }));
  ops.push(rect(caja.x, caja.y, 6, caja.alto, { relleno: col.barra }));
  if (ev.coincide) ops.push(rect(caja.x + 1, caja.y + 1, caja.ancho - 2, caja.alto - 2, { trazo: col.texto, grosor: 2, radio: 8, discontinuo: true }));
  const izq = caja.x + 14;
  const ancho = Math.max(10, caja.ancho - 22);
  const tam = Math.max(14, Math.min(tamBase, Math.floor(caja.alto * 0.5)));
  let y = caja.y + Math.min(tam + 6, caja.alto - 4);
  ops.push(texto(izq, y, ev.titulo || 'Actividad', { tam, peso: 700, color: col.texto, maxAncho: ancho }));
  const horas = ev.fin ? `${ev.inicio}–${ev.fin}` : ev.inicio;
  const deHorario = ev.chapa ? (chapa === 'iniciales' ? ev.chapa.iniciales : chapa === 'nombre' ? ev.chapa.nombre : '') : '';
  const extra = [horas, ev.ubicacion, deHorario].filter(Boolean).join(' · ');
  if (caja.alto >= tam * 2 + 10) {
    y += Math.round(tam * 1.2);
    ops.push(texto(izq, y, extra, { tam: Math.max(12, tam - 5), color: col.texto, maxAncho: ancho }));
  }
  if (ev.coincide && caja.alto >= tam * 3 + 14) {
    y += Math.round(tam * 1.15);
    ops.push(texto(izq, y, '◌ Coincide', { tam: Math.max(12, tam - 5), peso: 700, color: col.texto, maxAncho: ancho }));
  }
}

/* La cabecera: el título, de qué horarios y la leyenda de chapas. */
function cabecera(ops, { ancho, titulo, subtitulo, paleta }) {
  ops.push(texto(MARGEN, MARGEN + 40, titulo, { tam: 40, peso: 800, color: paleta.texto, maxAncho: ancho - 2 * MARGEN }));
  if (subtitulo) ops.push(texto(MARGEN, MARGEN + 82, subtitulo, { tam: 22, color: paleta.tenue, maxAncho: ancho - 2 * MARGEN }));
  ops.push(linea(MARGEN, MARGEN + ALTO_CABECERA - 30, ancho - MARGEN, MARGEN + ALTO_CABECERA - 30, { color: paleta.borde, grosor: 2 }));
}

/* La rejilla de horas y lo que va debajo (sin hora, días libres, lo que no hay ese día). */
function rejillaDeHoras(ops, { x, y, ancho, alto, rango, paleta }) {
  const porMin = alto / (rango.hasta - rango.desde);
  for (let m = rango.desde; m <= rango.hasta; m += 60) {
    const yy = Math.round(y + (m - rango.desde) * porMin);
    ops.push(linea(x + ANCHO_HORAS - 8, yy, x + ancho, yy, { color: paleta.linea, grosor: 2 }));
    ops.push(texto(x + ANCHO_HORAS - 16, yy + 7, aHora(m), { tam: 18, color: paleta.tenue, alinear: 'right' }));
  }
  return porMin;
}

function cajaDe(ev, { x, y, ancho, porMin, rango }) {
  const a = minutos(ev.inicio);
  const b0 = minutos(ev.fin);
  const b = b0 !== null && b0 > a ? b0 : a + 15;
  const carriles = Math.max(1, ev.carriles || 1);
  const anchoCarril = ancho / carriles;
  return {
    x: Math.round(x + (ev.carril || 0) * anchoCarril + 2),
    y: Math.round(y + (Math.max(a, rango.desde) - rango.desde) * porMin + 2),
    ancho: Math.round(anchoCarril - 4),
    alto: Math.max(22, Math.round((Math.min(b, rango.hasta) - Math.max(a, rango.desde)) * porMin - 4)),
  };
}

function subtituloDe(nombres, horarioId) {
  if (!nombres.length) return 'Sin horarios activos este día';
  return horarioId ? `Horario: ${nombres[0]}` : `${nombres.length === 1 ? 'Horario' : 'Horarios'}: ${nombres.join(' · ')}`;
}

/**
 * El plan de dibujo de un día: `{ ancho, alto, fondo, ops, resumen }` o `null` si la fecha no existe.
 * `ops` son rectángulos, líneas y textos (con `maxAncho`: quien pinta recorta con «…»). `resumen` dice qué entró, para
 * comprobarlo: `{ actividades: [titulo…], sinHora, coinciden, horarios }`.
 */
export function planDelDia(estado, fecha, { asignaturas = [], hoy, horarioId = null, acento = '' } = {}) {
  if (!diaQueExiste(fecha) || !diaQueExiste(hoy)) return null;
  const e = estadoParaExportar(estado, horarioId);
  const l = lineaDeTiempoDelDia(e, fecha, { asignaturas, hoy });
  if (!l) return null;
  const paleta = paletaDeExportar();
  const { ancho, alto } = LIENZO.dia;
  const ops = [];
  const nombreDe = new Map(normalizarHorarioTop(e).horarios.map((h) => [h.id, h.nombre]));
  const nombres = l.horariosDelDia.map((id) => nombreDe.get(id) || '').filter(Boolean);
  cabecera(ops, { ancho, titulo: l.titulo.texto, subtitulo: subtituloDe(nombres, horarioId), paleta });

  const pie = [];
  if (l.diasLibres.length) pie.push(`Día libre: ${l.diasLibres.join(', ')}`);
  if (l.sinHora.length) pie.push(`Sin hora: ${l.sinHora.map((ev) => ev.titulo).join(', ')}`);
  if (l.cancelados.length) pie.push(`No hay este día: ${l.cancelados.map((ev) => ev.titulo).join(', ')}`);
  const altoPie = pie.length * 34 + (pie.length ? 20 : 0);

  const zona = { x: MARGEN, y: MARGEN + ALTO_CABECERA, ancho: ancho - 2 * MARGEN, alto: alto - 2 * MARGEN - ALTO_CABECERA - altoPie };
  if (!l.eventos.length) {
    ops.push(texto(ancho / 2, zona.y + 120, l.horariosDelDia.length ? 'Sin actividades este día' : 'Sin horarios activos este día', { tam: 28, color: paleta.tenue, alinear: 'center' }));
  } else {
    const rango = rangoDeHoras(l.eventos);
    const porMin = rejillaDeHoras(ops, { ...zona, rango, paleta });
    const area = { x: zona.x + ANCHO_HORAS, y: zona.y, ancho: zona.ancho - ANCHO_HORAS, porMin, rango };
    for (const ev of l.eventos) actividadEnCaja(ops, ev, cajaDe(ev, area), { acento, paleta, chapa: l.mostrarChapa ? 'nombre' : false, tamBase: 26 });
  }
  pie.forEach((t, i) => ops.push(texto(MARGEN, alto - MARGEN - (pie.length - 1 - i) * 34, t, { tam: 20, color: paleta.tenue, maxAncho: ancho - 2 * MARGEN })));

  return {
    ancho, alto, fondo: paleta.fondo, ops,
    resumen: { actividades: l.eventos.map((ev) => ev.titulo), sinHora: l.sinHora.length, coinciden: l.eventos.filter((ev) => ev.coincide).length, horarios: nombres },
  };
}

/* ── C-100 · Las optativas de la semana, una vez cada una ────────────────────────────────────────────────────────

   Una optativa sin elegir en la importación (D-I7) se queda como UNA actividad cuyo nombre es el texto de la celda con
   todas sus opciones («GREC (KARINA) / ECONOMIA (LOLES)»), con un bloque en cada franja en que se da. En la semana, esas
   opciones salían enteras en cada clase. Ahora cada clase sigue en su día y su hora, con su duración y su profesor, y
   lleva solo «Optativa» (o «Optativa A», «Optativa B»… si hay varias); las opciones van UNA vez, debajo, en «Optativas».

   · Qué es una optativa: el nombre que la importación compone con las opciones de la celda, leído con la MISMA regla
     (`analizarCelda`: separadas por «/» fuera de los paréntesis) y, para no tocar un nombre puesto a mano como
     «Física / Química», solo si al menos dos opciones traen su paréntesis («ASIGNATURA (PROFESOR)», D-I7).
   · Identidad: la actividad (`actividadId`), no el texto: dos actividades distintas con el mismo nombre son dos
     optativas. Solo un acontecimiento sin actividad (no debería haberlo) se agrupa por horario y texto.
   · Orden: por la primera clase de la semana (día y hora); dentro, las opciones en el orden del documento.
   · No cambia nada guardado ni ninguna otra actividad: es solo cómo se escribe en el papel. */

export const TEXTOS_OPTATIVAS = Object.freeze({ etiqueta: 'Optativa', leyenda: 'Optativas' });

const letraDeGrupo = (i) => (i < 26 ? String.fromCharCode(65 + i) : String(i + 1));

/** Las opciones de una optativa sin elegir (su nombre), o `null` si el nombre no es de una optativa. */
export function opcionesDeOptativa(titulo) {
  const c = analizarCelda(String(titulo ?? '').replace(/\s*\n\s*/g, ' '));
  if (!c.alternativas) return null;
  const opciones = c.opciones.map((o) => String(o.texto ?? '').trim()).filter(Boolean);
  return opciones.length > 1 && opciones.filter((o) => /\([^)]*\)/.test(o)).length >= 2 ? opciones : null;
}

/**
 * Las optativas de unas piezas de la semana (`piezasDeLaSemana`): `{ grupos, etiquetaDe }`.
 * · `grupos`: `[{ clave, etiqueta, opciones: [texto], sesiones }]`, uno por optativa (por actividad), en el orden de su
 *   primera clase; `sesiones`, en cuántas clases sale.
 * · `etiquetaDe`: `Map` de la `clave` de cada pieza que es de una optativa → su etiqueta («Optativa», «Optativa A»…).
 */
export function optativasDeLaSemana(piezas = []) {
  const ordenadas = (Array.isArray(piezas) ? piezas : []).filter((p) => esObjeto(p) && p.clave)
    .map((p, i) => ({ p, i }))
    .sort((a, b) => (a.p.dia - b.p.dia) || ((minutos(a.p.inicio) ?? 0) - (minutos(b.p.inicio) ?? 0)) || (a.i - b.i));
  const grupos = []; const porClave = new Map(); const grupoDe = new Map();
  for (const { p } of ordenadas) {
    const opciones = opcionesDeOptativa(p.titulo);
    if (!opciones) continue;
    const ev = esObjeto(p.dato) ? p.dato : {};
    const clave = ev.actividadId ? `actividad:${ev.actividadId}` : `texto:${ev.horarioId || ''}:${String(p.titulo).trim()}`;
    let g = porClave.get(clave);
    if (!g) { g = { clave, etiqueta: '', opciones, sesiones: 0 }; porClave.set(clave, g); grupos.push(g); }
    g.sesiones += 1;
    grupoDe.set(p.clave, g);
  }
  grupos.forEach((g, i) => { g.etiqueta = grupos.length === 1 ? TEXTOS_OPTATIVAS.etiqueta : `${TEXTOS_OPTATIVAS.etiqueta} ${letraDeGrupo(i)}`; });
  return { grupos, etiquetaDe: new Map([...grupoDe].map(([k, g]) => [k, g.etiqueta])) };
}

/** Las letras del papel (px de un lienzo A4 a 150 ppp): el doble, más o menos, que en la pantalla. */
export const LETRA_PAPEL = Object.freeze({ max: 22, min: 14, alto: 1.2, relleno: 8, marca: 6 });

/**
 * C-98 — el plan de dibujo de una semana: LA MISMA cuadrícula que la pantalla (`cuadriculaHorario.js`): lunes a domingo,
 * las horas reales (C-99: los intervalos entre límites, con las celdas fusionadas), cada actividad en su día y con su duración, nombre entero y «(profesor)» debajo si se conoce, sin
 * horas dentro y sin «…» (el texto se parte en líneas y, si hace falta, la hoja crece hacia abajo: el PDF la encaja en
 * el A4). El tema, el de los horarios que salen (claro si son varios con temas distintos). `medir` (opcional): cómo
 * mide el texto el lienzo; sin él, una aproximación.
 */
export function planDeLaSemana(estado, fecha, { asignaturas = [], hoy, horarioId = null, acento = '', medir = medirAprox } = {}) {
  if (!diaQueExiste(fecha) || !diaQueExiste(hoy)) return null;
  const e = estadoParaExportar(estado, horarioId);
  const s = semanaDeLaAgenda(e, fecha, { asignaturas, hoy });
  if (!s) return null;
  const datos = piezasDeLaSemana(s, e);
  const pal = paletaDeCuadricula(temaDeHorarios(datos.horarios));
  const paleta = { fondo: pal.fondo, texto: pal.texto, tenue: pal.tenue, borde: pal.linea, linea: pal.lineaSuave, aviso: pal.aviso };
  const { ancho } = LIENZO.semana;
  const ops = [];
  const nombreDe = new Map(normalizarHorarioTop(e).horarios.map((h) => [h.id, h.nombre]));
  const nombres = [];
  for (const d of s.dias) for (const id of d.linea.horariosDelDia) { const n = nombreDe.get(id); if (n && !nombres.includes(n)) nombres.push(n); }
  /* Varios horarios: cada actividad lleva las iniciales de su chapa y el subtítulo dice de quién es cada una. */
  const subtitulo = !nombres.length ? 'Sin horarios activos esta semana'
    : s.mostrarChapa && s.leyenda.length ? `Horarios: ${s.leyenda.filter(Boolean).map((c) => `${c.nombre} (${c.iniciales})`).join(' · ')}`
      : subtituloDe(nombres, horarioId);
  /* C-99 — el título es el del horario («Horario: 1HCS»), no el rango de la semana; el subtítulo queda para la leyenda de
     chapas (varios horarios) o para decir que no hay ninguno. */
  cabecera(ops, { ancho, titulo: tituloDeHorarios(nombres), subtitulo: !nombres.length || (s.mostrarChapa && s.leyenda.length) ? subtitulo : '', paleta });

  const sinHora = s.dias.flatMap((d) => d.sinHora.map((ev) => `${d.corto} ${ev.titulo}`));
  const pie = sinHora.length ? [`Sin hora: ${sinHora.join(', ')}`] : [];
  const altoPie = pie.length ? 54 : 0;
  /* C-100 — cada clase de una optativa sin elegir lleva su etiqueta; sus opciones, una vez, en la leyenda de debajo. */
  const optativas = optativasDeLaSemana(datos.piezas);
  const piezas = datos.piezas.map((p) => ({
    ...p,
    ...(optativas.etiquetaDe.has(p.clave) ? { titulo: optativas.etiquetaDe.get(p.clave) } : {}),
    extra: s.mostrarChapa && p.dato && p.dato.chapa ? p.dato.chapa.iniciales : '',
  }));
  const TAM_LEYENDA = 18; const ALTO_LINEA_LEYENDA = 26;
  const lineasLeyenda = optativas.grupos.flatMap((g) => lineasDeTexto(`${g.etiqueta}: ${g.opciones.join(' · ')}`, ancho - 2 * MARGEN, (t) => medir(TAM_LEYENDA, 400, t)).lineas);
  const altoLeyenda = lineasLeyenda.length ? 24 + 30 + lineasLeyenda.length * ALTO_LINEA_LEYENDA : 0;
  const maqueta = maquetaSemana({ piezas, descansos: datos.descansos, dias: datos.dias });
  const cabDias = 44;
  const zona = { x: MARGEN, y: MARGEN + ALTO_CABECERA + cabDias, ancho: ancho - 2 * MARGEN, alto: LIENZO.semana.alto - 2 * MARGEN - ALTO_CABECERA - cabDias - altoPie - altoLeyenda };
  const anchoDias = zona.ancho - ANCHO_HORAS;
  const anchos = anchosDeColumnas(maqueta, anchoDias);
  const xs = anchos.reduce((acc, w, i) => { acc.push(i === 0 ? 0 : acc[i - 1] + anchos[i - 1]); return acc; }, []);
  const minutosTotales = Math.max(1, maqueta.hasta - maqueta.desde);
  const ALTO_HORA_PAPEL = 22;
  const { porMin, textos } = escalaDeCuadricula(maqueta, anchos, {
    base: zona.alto / minutosTotales, medir, letra: LETRA_PAPEL, altoDescanso: 26, hueco: 4, altoEtiqueta: ALTO_HORA_PAPEL, maxPorEtiqueta: 6,
  });
  /* C-99 — las filas son los intervalos reales (`geometriaDeFilas`, la misma que la pantalla): cada celda ocupa las suyas,
     y una actividad que cruza varios límites es UN rectángulo con su nombre una vez. */
  const geo = geometriaDeFilas(maqueta, porMin);
  zona.alto = Math.ceil(geo.alto);
  const alto = Math.max(LIENZO.semana.alto, zona.y + zona.alto + altoLeyenda + altoPie + MARGEN);
  const y = (m) => Math.round(zona.y + geo.yDe(m));

  for (const e of etiquetasDelEje(maqueta, porMin, ALTO_HORA_PAPEL)) {
    const yy = Math.round(zona.y + e.y);
    ops.push(linea(zona.x + ANCHO_HORAS - 8, yy, zona.x + zona.ancho, yy, { color: paleta.linea, grosor: 2 }));
    ops.push(texto(zona.x + ANCHO_HORAS - 16, Math.round(zona.y + e.yTexto + 7), e.hora, { tam: 18, color: paleta.tenue, alinear: 'right' }));
  }
  maqueta.columnas.forEach((c, i) => {
    const x = zona.x + ANCHO_HORAS + xs[i];
    ops.push(texto(x + anchos[i] / 2, zona.y - 14, c.numero ? `${c.corto} ${c.numero}` : c.corto, { tam: 20, peso: 700, color: paleta.texto, alinear: 'center' }));
    if (i > 0) ops.push(linea(x, zona.y, x, zona.y + zona.alto, { color: paleta.linea, grosor: 2 }));
    const d = s.dias[i];
    if (d && d.diasLibres.length && !d.eventos.length) ops.push(texto(x + anchos[i] / 2, zona.y + 40, 'Día libre', { tam: 18, color: paleta.tenue, alinear: 'center' }));
  });
  const indice = new Map(maqueta.columnas.map((c, i) => [c.dia, i]));
  for (const d of maqueta.descansos) {
    const i = indice.get(d.dia);
    const caja = { x: zona.x + ANCHO_HORAS + xs[i] + 2, y: y(d.inicioMin) + 2, ancho: anchos[i] - 4, alto: Math.max(20, y(d.finMin) - y(d.inicioMin) - 4) };
    ops.push(rect(caja.x, caja.y, caja.ancho, caja.alto, { relleno: pal.descanso, radio: 6 }));
    if (caja.alto >= 22) ops.push(texto(caja.x + caja.ancho / 2, caja.y + caja.alto / 2 + 6, d.etiqueta, { tam: 16, color: paleta.tenue, alinear: 'center', maxAncho: caja.ancho - 8, ajustar: true }));
  }
  for (const p of maqueta.piezas) {
    const i = indice.get(p.dia);
    const carril = anchos[i] / Math.max(1, p.carriles);
    const caja = { x: Math.round(zona.x + ANCHO_HORAS + xs[i] + p.carril * carril + 2), y: y(p.inicioMin) + 2, ancho: Math.round(carril - 4), alto: Math.max(16, y(p.finMin) - y(p.inicioMin) - 4) };
    const col = coloresDePieza(p.colorBase, pal);
    ops.push(rect(caja.x, caja.y, caja.ancho, caja.alto, { relleno: col.fondo, radio: 8 }));
    ops.push(rect(caja.x, caja.y, LETRA_PAPEL.marca, caja.alto, { relleno: col.marca }));
    if (p.coincide) ops.push(rect(caja.x + 1, caja.y + 1, caja.ancho - 2, caja.alto - 2, { trazo: paleta.aviso, grosor: 2, radio: 8, discontinuo: true }));
    const t = textos.get(p.clave);
    const lineas = [
      ...t.titulo.map((l) => ({ l, tam: t.tam, peso: 700 })),
      ...t.profesor.map((l) => ({ l, tam: t.tamProfesor, peso: 400 })),
      ...t.extra.map((l) => ({ l, tam: t.tamProfesor, peso: 600 })),
    ];
    const altoTexto = lineas.reduce((acc, x) => acc + x.tam * LETRA_PAPEL.alto, 0);
    let yy = caja.y + Math.max(LETRA_PAPEL.relleno, (caja.alto - altoTexto) / 2);
    const cx = caja.x + LETRA_PAPEL.marca / 2 + caja.ancho / 2;
    const util = caja.ancho - 2 * LETRA_PAPEL.relleno - LETRA_PAPEL.marca;
    for (const x of lineas) {
      yy += x.tam * LETRA_PAPEL.alto;
      ops.push(texto(cx, Math.round(yy - x.tam * 0.25), x.l, { tam: x.tam, peso: x.peso, color: col.texto, alinear: 'center', maxAncho: util, ajustar: true }));
    }
  }
  if (maqueta.vacia) ops.push(texto(ancho / 2, zona.y + 120, nombres.length ? 'Sin actividades esta semana' : 'Sin horarios activos esta semana', { tam: 28, color: paleta.tenue, alinear: 'center' }));
  if (lineasLeyenda.length) {
    let yy = zona.y + zona.alto + 24 + 22;
    ops.push(texto(MARGEN, yy, TEXTOS_OPTATIVAS.leyenda, { tam: 20, peso: 700, color: paleta.texto, maxAncho: ancho - 2 * MARGEN }));
    yy += 8;
    for (const l of lineasLeyenda) { yy += ALTO_LINEA_LEYENDA; ops.push(texto(MARGEN, yy, l, { tam: TAM_LEYENDA, color: paleta.tenue, maxAncho: ancho - 2 * MARGEN })); }
  }
  pie.forEach((t) => ops.push(texto(MARGEN, alto - MARGEN, t, { tam: 18, color: paleta.tenue, maxAncho: ancho - 2 * MARGEN })));

  const todos = s.dias.flatMap((d) => d.eventos);
  return {
    ancho, alto, fondo: paleta.fondo, ops, tema: pal.tema,
    resumen: {
      actividades: todos.map((ev) => ev.titulo), sinHora: sinHora.length, coinciden: todos.filter((ev) => ev.coincide).length, horarios: nombres,
      optativas: optativas.grupos.map((g) => ({ etiqueta: g.etiqueta, opciones: [...g.opciones], sesiones: g.sesiones })),
    },
  };
}

/** Recorta un texto a lo que cabe, con «…» (usa `measureText` del contexto). */
function recortar(ctx, t, maxAncho) {
  if (!maxAncho || ctx.measureText(t).width <= maxAncho) return t;
  let s = t;
  while (s.length > 1 && ctx.measureText(`${s}…`).width > maxAncho) s = s.slice(0, -1);
  return `${s}…`;
}

/** Pinta un plan en un contexto 2D (Canvas). Lo único de aquí que toca algo fuera: el lienzo que se le da. */
export function pintarPlan(ctx, plan) {
  ctx.save();
  ctx.fillStyle = plan.fondo;
  ctx.fillRect(0, 0, plan.ancho, plan.alto);
  for (const op of plan.ops) {
    if (op.t === 'rect') {
      ctx.beginPath();
      if (op.radio && typeof ctx.roundRect === 'function') ctx.roundRect(op.x, op.y, op.ancho, op.alto, op.radio);
      else ctx.rect(op.x, op.y, op.ancho, op.alto);
      if (op.relleno) { ctx.fillStyle = op.relleno; ctx.fill(); }
      if (op.trazo) { ctx.setLineDash(op.discontinuo ? [8, 6] : []); ctx.lineWidth = op.grosor; ctx.strokeStyle = op.trazo; ctx.stroke(); ctx.setLineDash([]); }
    } else if (op.t === 'linea') {
      ctx.beginPath(); ctx.moveTo(op.x1, op.y1); ctx.lineTo(op.x2, op.y2);
      ctx.lineWidth = op.grosor; ctx.strokeStyle = op.color; ctx.stroke();
    } else if (op.t === 'texto') {
      ctx.font = `${op.peso} ${op.tam}px ${op.fuente}`;
      ctx.fillStyle = op.color; ctx.textAlign = op.alinear; ctx.textBaseline = op.base;
      if (op.ajustar && op.maxAncho) ctx.fillText(op.texto, op.x, op.y, op.maxAncho);
      else ctx.fillText(recortar(ctx, op.texto, op.maxAncho), op.x, op.y);
    }
  }
  ctx.restore();
}

/* ── PDF mínimo: una página A4 con una imagen JPEG ───────────────────────── */

/** A4 en puntos (1/72 de pulgada). */
export const A4 = Object.freeze({ ancho: 595.28, alto: 841.89 });
const MARGEN_PDF = 28.35; // 1 cm

const bytesDe = (s) => { const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i) & 0xff; return b; };
const num = (n) => (Math.round(n * 100) / 100).toString();

/**
 * Escribe un PDF de una página A4 (vertical u horizontal según la imagen) con la imagen JPEG centrada y con margen.
 * `jpeg`: los bytes del JPEG (`Uint8Array`). Devuelve un `Uint8Array`. Lanza si no es un JPEG o las medidas no valen.
 */
export function escribirPdf(jpeg, { anchoPx, altoPx, titulo = 'Horario' } = {}) {
  if (!(jpeg instanceof Uint8Array) || jpeg.length < 4 || jpeg[0] !== 0xff || jpeg[1] !== 0xd8) throw new Error('No es una imagen JPEG.');
  if (!(anchoPx > 0) || !(altoPx > 0)) throw new Error('La imagen no tiene medidas.');
  const apaisado = anchoPx > altoPx;
  const pw = apaisado ? A4.alto : A4.ancho;
  const ph = apaisado ? A4.ancho : A4.alto;
  const escala = Math.min((pw - 2 * MARGEN_PDF) / anchoPx, (ph - 2 * MARGEN_PDF) / altoPx);
  const w = anchoPx * escala; const h = altoPx * escala;
  const x = (pw - w) / 2; const y = (ph - h) / 2;
  const contenido = `q ${num(w)} 0 0 ${num(h)} ${num(x)} ${num(y)} cm /Im1 Do Q`;
  const tituloSeguro = String(titulo).replace(/[^\x20-\x7e]/g, '').replace(/[()\\]/g, '');

  const partes = [];
  const offsets = [];
  let largo = 0;
  const poner = (p) => { const b = typeof p === 'string' ? bytesDe(p) : p; partes.push(b); largo += b.length; };
  poner('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n');
  const objeto = (n, cuerpo) => { offsets[n] = largo; poner(`${n} 0 obj\n`); cuerpo(); poner('\nendobj\n'); };
  objeto(1, () => poner('<< /Type /Catalog /Pages 2 0 R >>'));
  objeto(2, () => poner('<< /Type /Pages /Kids [3 0 R] /Count 1 >>'));
  objeto(3, () => poner(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${num(pw)} ${num(ph)}] /Resources << /XObject << /Im1 4 0 R >> >> /Contents 5 0 R >>`));
  objeto(4, () => {
    poner(`<< /Type /XObject /Subtype /Image /Width ${anchoPx} /Height ${altoPx} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`);
    poner(jpeg);
    poner('\nendstream');
  });
  objeto(5, () => poner(`<< /Length ${contenido.length} >>\nstream\n${contenido}\nendstream`));
  objeto(6, () => poner(`<< /Title (${tituloSeguro}) /Producer (JosStyle) >>`));
  const inicioXref = largo;
  let xref = 'xref\n0 7\n0000000000 65535 f \n';
  for (let i = 1; i <= 6; i++) xref += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  poner(xref);
  poner(`trailer\n<< /Size 7 /Root 1 0 R /Info 6 0 R >>\nstartxref\n${inicioXref}\n%%EOF\n`);

  const salida = new Uint8Array(largo);
  let o = 0;
  for (const p of partes) { salida.set(p, o); o += p.length; }
  return salida;
}
