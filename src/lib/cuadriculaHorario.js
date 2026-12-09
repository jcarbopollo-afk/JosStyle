/* ===========================================================================
   🗓 HORARIOS · CUADRÍCULA SEMANAL (mejora visual del horario importado, 2026-12-08; `docs/22` §14, C-98)
   ===========================================================================
   UN solo sistema de presentación para la semana de un horario: la pantalla (`components/CuadriculaHorario.jsx`, en el
   editor del borrador y en la vista Semana) y la exportación en imagen o PDF (`planDeLaSemana`) salen de aquí.

   · Arriba, los días de lunes a domingo; a la izquierda, las horas REALES donde empieza o acaba algo (C-99: ni horas en
     punto ni redondeos); entre dos seguidas, un intervalo común a toda la semana. Cada actividad ocupa, en su día, los
     intervalos de su hora real en UNA sola celda (fusionada aunque otros días pongan límites por medio), con el alto de
     su duración. Dentro, el nombre ENTERO y, debajo, «(profesor)» solo si se conoce.
   · 🚨 **Nunca se corta un nombre ni se ponen «…».** Para que quepa: (1) se parte en líneas por palabras; (2) se baja el
     tamaño de letra, hasta un mínimo legible; (3) solo si una palabra sola no cabe ni así, se parte con guion; y (4) si
     el texto necesita más alto, **crece la escala de toda la cuadrícula** (píxeles por minuto), no la celda sola: así
     todas las actividades siguen alineadas con su hora real y la duración sigue siendo proporcional.
   · Colores suaves: cada asignatura, un color de la paleta de actividades (`PALETA_ACTIVIDADES`), estable por su
     nombre (la misma asignatura, el mismo color); si la actividad tiene un color propio, manda el suyo. Se pinta como un
     tinte muy suave con una marca del color a la izquierda; el texto es el del tema y llega a 4,5 : 1 (lo comprueba la
     prueba). El color no es lo único que identifica nada: siempre está el nombre.
   · Tema claro (por defecto) u oscuro, guardado en el propio horario (`horario.presentacion.tema`): no cambia el tema de
     la aplicación ni duplica nada. Los colores salen de los tokens de cada tema (`COLORS_CLARO`, `COLORS_OSCURO`).

   Puro: no lee ni escribe nada guardado, no mira la hora del aparato y no inventa datos: lo que no se reconoció (un
   profesor, por ejemplo) no aparece.
   =========================================================================== */

import { COLORS_CLARO, COLORS_OSCURO } from '../tokens';
import { mix, contrastRatio } from './colorEngine';
import { PALETA_ACTIVIDADES } from './horarioEditor';
import { DIAS_SEMANA } from './fechasSemana';
import { normalizarHorarioTop, normalizarPresentacion } from './horario';
import { temporadaDeFecha, filasEnTemporada, filaEnDia } from './temporadasHorario';

/** Los temas de presentación de un horario. El primero es el de por defecto. */
export const TEMAS_CUADRICULA = Object.freeze([
  Object.freeze({ id: 'claro', label: 'Claro' }),
  Object.freeze({ id: 'oscuro', label: 'Oscuro' }),
]);
export const TEMA_POR_DEFECTO = 'claro';

/** El tipo de letra de la cuadrícula (pantalla y papel), el mismo para medir y para pintar. */
export const FUENTE_CUADRICULA = "-apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

const esObjeto = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const esHex = (v) => typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v);

/** Un tema válido: 'oscuro' o, con cualquier otra cosa, el claro. */
export const normalizarTema = (t) => (t === 'oscuro' ? 'oscuro' : TEMA_POR_DEFECTO);

/** La presentación guardada en un horario (la normaliza `horario.js`, que es quien la guarda). */
export { normalizarPresentacion };

/** El tema de un horario: el suyo o el claro. */
export const temaDeHorario = (horario) => normalizarTema(esObjeto(horario) && esObjeto(horario.presentacion) ? horario.presentacion.tema : '');

/** El tema de varios horarios a la vez (la semana de la agenda): el suyo si todos coinciden; si no, el claro. */
export function temaDeHorarios(horarios) {
  const temas = [...new Set((Array.isArray(horarios) ? horarios : []).filter(esObjeto).map(temaDeHorario))];
  return temas.length === 1 ? temas[0] : TEMA_POR_DEFECTO;
}

/** Los colores de la cuadrícula en un tema, todos de los tokens de ese tema. */
export function paletaDeCuadricula(tema = TEMA_POR_DEFECTO) {
  const t = normalizarTema(tema);
  const c = t === 'oscuro' ? COLORS_OSCURO : COLORS_CLARO;
  return {
    tema: t,
    fondo: c.surface,
    texto: c.text,
    tenue: c.textMuted,
    linea: c.border,
    lineaSuave: mix(c.surface, c.border, 0.6),
    cabecera: c.surface2,
    descanso: c.surface2,
    aviso: c.warning,
  };
}

/** El tinte de una actividad: muy suave en claro y algo más en oscuro (sobre un fondo oscuro un 16 % casi no se ve). */
export const TINTES = Object.freeze({ claro: 0.15, oscuro: 0.26 });

/** Los colores de una actividad en un tema: fondo (tinte), marca (el color) y texto (el del tema). */
export function coloresDePieza(base, paleta = paletaDeCuadricula()) {
  const color = esHex(base) ? base : PALETA_ACTIVIDADES[0];
  const fondo = mix(paleta.fondo, color, TINTES[paleta.tema] ?? TINTES.claro);
  /* En oscuro la marca se aclara un poco hacia el texto del tema, para que se distinga del fondo sin saturarla. */
  const marca = paleta.tema === 'oscuro' ? mix(color, paleta.texto, 0.18) : color;
  return { fondo, marca, texto: paleta.texto, contraste: contrastRatio(paleta.texto, fondo) };
}

/** La clave de una asignatura para darle color: sin mayúsculas, acentos ni espacios de más. */
export const claveDeAsignatura = (nombre) => String(nombre || '').normalize('NFD').replace(/[̀-ͯ]/g, '')
  .toLowerCase().replace(/\s+/g, ' ').trim();

const hash = (s) => { let h = 2166136261; for (const ch of s) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; } return h; };

/**
 * Un color de la paleta para cada asignatura, estable por su nombre: cada una empieza en el color que le toca por su
 * nombre y, si ya lo tiene otra, toma el siguiente libre (en orden alfabético, para que no dependa del orden en que
 * llegan). Con más asignaturas que colores, se repiten (el nombre sigue diciendo cuál es cada una).
 */
export function coloresDeAsignaturas(nombres, paleta = PALETA_ACTIVIDADES) {
  const claves = [...new Set((Array.isArray(nombres) ? nombres : []).map(claveDeAsignatura).filter(Boolean))].sort();
  const n = paleta.length;
  const usados = new Set();
  const salida = new Map();
  for (const k of claves) {
    let i = hash(k) % n;
    if (usados.size < n) { while (usados.has(i)) i = (i + 1) % n; }
    usados.add(i);
    salida.set(k, paleta[i]);
  }
  return salida;
}

/* ── El texto: partir en líneas sin cortar nada ─────────────────────────────────────────────────────────────── */

/** Medida aproximada de un texto (para Node y para cuando no hay lienzo): ancho medio de un carácter. */
export function medirAprox(tam, peso, texto) {
  return String(texto).length * tam * (peso >= 600 ? 0.62 : 0.56);
}

const VOCAL = /[aeiouáéíóúàèìòùäëïöüAEIOUÁÉÍÓÚÀÈÌÒÙÄËÏÖÜ]/;
const LETRA_RE = /\p{L}/u;
/* Pares de consonantes que no se separan al partir una palabra (castellano y catalán). */
const INSEPARABLES = new Set(['bl', 'br', 'cl', 'cr', 'dr', 'fl', 'fr', 'gl', 'gr', 'pl', 'pr', 'tr', 'ch', 'll', 'rr', 'ny', 'qu', 'gu', 'tx', 'ix']);

/**
 * Dónde se puede partir una palabra (índices k: se parte entre `p[k-1]` y `p[k]`), por sílabas aproximadas: antes de una
 * consonante seguida de vocal (in-for-má-ti-ca) o entre dos consonantes que se separan (fi-lo-so-fí-a → fi-lo-so-fia).
 * Nunca deja menos de 3 letras a cada lado. Si no hay ninguno, la palabra no se parte por sílabas.
 */
export function cortesDePalabra(p) {
  const w = String(p);
  const cortes = [];
  for (let k = 3; k <= w.length - 3; k += 1) {
    const a = w[k - 1]; const b = w[k]; const c = w[k + 1];
    if (!LETRA_RE.test(a) || !LETRA_RE.test(b) || !LETRA_RE.test(c || '')) continue;
    const va = VOCAL.test(a); const vb = VOCAL.test(b); const vc = VOCAL.test(c);
    if (va && !vb && vc) cortes.push(k);                                                     // V-CV
    else if (!va && !vb && vc && !INSEPARABLES.has(`${a}${b}`.toLowerCase())) cortes.push(k); // VC-CV
  }
  return cortes;
}

/**
 * Parte un texto en líneas de `ancho` como mucho, por palabras. Una palabra que sola no cabe se parte con guion, por
 * sílabas si se puede (y solo si no, por letras). Nunca se quita ni se resume nada: unidas, las líneas son el texto entero.
 * Devuelve `{ lineas, partida }` (`partida`: si hubo que partir alguna palabra).
 */
export function lineasDeTexto(texto, ancho, medir) {
  const palabras = String(texto || '').split(/\s+/).filter(Boolean);
  const lineas = [];
  let partida = false;
  let actual = '';
  const cabe = (s) => medir(s) <= ancho;
  for (const p of palabras) {
    const prueba = actual ? `${actual} ${p}` : p;
    if (cabe(prueba)) { actual = prueba; continue; }
    if (actual) { lineas.push(actual); actual = ''; }
    if (cabe(p)) { actual = p; continue; }
    /* La palabra sola no cabe: se parte, con guion al final de cada trozo menos el último. */
    partida = true;
    let resto = p;
    while (resto && !cabe(resto)) {
      const silabas = cortesDePalabra(resto).filter((k) => cabe(`${resto.slice(0, k)}-`));
      let k = silabas.length ? silabas[silabas.length - 1] : 0;
      if (!k) { k = resto.length - 1; while (k > 1 && !cabe(`${resto.slice(0, k)}-`)) k -= 1; }
      lineas.push(`${resto.slice(0, k)}-`);
      resto = resto.slice(k);
    }
    actual = resto;
  }
  if (actual) lineas.push(actual);
  return { lineas, partida };
}

/** Los tamaños de letra de la cuadrícula, en px (pantalla) y el alto de línea. */
export const LETRA = Object.freeze({ max: 11, min: 8.5, alto: 1.2, relleno: 3, marca: 3 });

/**
 * Cómo va el texto de una actividad en una celda de `ancho` px: el tamaño más grande (de `letra.max` a `letra.min`) con
 * el que ninguna palabra se parte; si con el mínimo aún hay que partir alguna, el mínimo. El profesor va debajo, entre
 * paréntesis, un punto más pequeño. Devuelve `{ tam, titulo: [líneas], profesor: [líneas], alto }`: `alto` es lo que
 * necesita la celda para que se lea entero.
 */
export function textoDeCelda({ titulo, profesor = '', extra = '' }, ancho, { medir = medirAprox, letra = LETRA } = {}) {
  const util = Math.max(8, ancho - 2 * letra.relleno - letra.marca);
  const nombre = String(titulo || '').trim() || 'Sin nombre';
  const prof = String(profesor || '').trim();
  const mas = String(extra || '').trim();
  const paso = letra.max >= 16 ? 1 : 0.5;
  let mejor = null;
  for (let tam = letra.max; tam >= letra.min; tam -= paso) {
    const t = lineasDeTexto(nombre, util, (s) => medir(tam, 700, s));
    const tp = Math.max(letra.min - 1, tam - (letra.max >= 16 ? 2 : 1));
    const p = prof ? lineasDeTexto(`(${prof})`, util, (s) => medir(tp, 400, s)) : { lineas: [], partida: false };
    const x = mas ? lineasDeTexto(mas, util, (s) => medir(tp, 600, s)) : { lineas: [], partida: false };
    mejor = { tam, tamProfesor: tp, titulo: t.lineas, profesor: p.lineas, extra: x.lineas, partida: t.partida || p.partida || x.partida };
    if (!mejor.partida) break;
  }
  const alto = Math.ceil(mejor.titulo.length * mejor.tam * letra.alto
    + (mejor.profesor.length + mejor.extra.length) * mejor.tamProfesor * letra.alto + 2 * letra.relleno);
  return { ...mejor, alto };
}

/* ── La maqueta de la semana ────────────────────────────────────────────────────────────────────────────────── */

const minutos = (h) => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(h || '')); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
export const aHora = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

/* Reparte en carriles lo que coincide el mismo día: cada una en el primer carril libre de su grupo (nada se esconde). */
function repartir(piezas) {
  const orden = piezas.slice().sort((a, b) => a.inicioMin - b.inicioMin || b.finMin - a.finMin);
  let grupo = []; let finGrupo = -1;
  const cerrar = () => { const n = Math.max(1, ...grupo.map((x) => x.carril + 1)); for (const x of grupo) x.carriles = n; grupo = []; };
  for (const p of orden) {
    if (grupo.length && p.inicioMin >= finGrupo) cerrar();
    const ocupados = new Set(grupo.filter((x) => x.finMin > p.inicioMin).map((x) => x.carril));
    let c = 0; while (ocupados.has(c)) c += 1;
    p.carril = c;
    grupo.push(p);
    finGrupo = Math.max(finGrupo, p.finMin);
  }
  if (grupo.length) cerrar();
}

/**
 * La semana lista para pintar. Entra:
 *   · `piezas`: `[{ clave, dia (1 = lunes … 7), inicio, fin, titulo, profesor?, color?, coincide?, dato? }]`;
 *   · `descansos`: `[{ dia, inicio, fin, etiqueta }]`;
 *   · `dias` (opcional): `[{ dia, nombre, corto, fecha?, esHoy? }]` (si no, lunes a domingo sin fecha).
 * Sale `{ columnas, desde, hasta, limites, horas, filas, piezas, descansos, vacia }`: `limites` son los minutos reales
 * donde empieza o acaba algo (y `horas`, los mismos escritos); `filas`, los intervalos entre dos límites seguidos. Las
 * piezas y los descansos llevan `inicioMin`, `finMin`, `filaInicio`, `filaFin` (la celda ocupa esas filas), y las piezas
 * `carril`, `carriles` y `colorBase` (el suyo o el de su asignatura). Lo que no tiene horas válidas no se pinta aquí (lo dice quien
 * llama, como «Sin hora»): no se le inventa una duración.
 */
export function maquetaSemana({ piezas = [], descansos = [], dias = null } = {}) {
  const base = (Array.isArray(dias) && dias.length ? dias : DIAS_SEMANA.map((d) => ({ dia: d.dia, nombre: d.label, corto: d.label.slice(0, 3) })));
  const conHoras = (x) => { const a = minutos(x.inicio); const b = minutos(x.fin); return a !== null && b !== null && b > a ? { a, b } : null; };
  const colores = coloresDeAsignaturas(piezas.map((p) => p.titulo));
  const ps = [];
  for (const p of piezas) {
    const h = conHoras(p);
    if (!h || !base.some((d) => d.dia === p.dia)) continue;
    ps.push({ ...p, inicioMin: h.a, finMin: h.b, colorBase: esHex(p.color) ? p.color : colores.get(claveDeAsignatura(p.titulo)) || PALETA_ACTIVIDADES[0] });
  }
  for (const d of base) repartir(ps.filter((p) => p.dia === d.dia));
  const ds = [];
  for (const x of descansos) {
    const h = conHoras(x);
    /* Un descanso solo es descanso donde hay clase antes y después ese día (el criterio de D-I10): una franja antigua sin
       días (`enDias`) no pinta «Descanso» en un sábado vacío. */
    const delDia = ps.filter((p) => p.dia === x.dia);
    if (h && base.some((d) => d.dia === x.dia) && delDia.some((p) => p.finMin <= h.a) && delDia.some((p) => p.inicioMin >= h.b)) {
      ds.push({ ...x, inicioMin: h.a, finMin: h.b, etiqueta: x.etiqueta || 'Descanso' });
    }
  }
  /* C-99 — la escala es la de las horas REALES: los límites son todos los comienzos y finales de lo que se pinta (las
     actividades y los descansos de todos los días), sin redondear y sin horas en punto inventadas. Entre dos límites
     seguidos hay un intervalo (una fila de la cuadrícula, común a toda la semana); cada actividad ocupa las filas de su
     intervalo real, en UNA celda aunque cruce varios límites puestos por otros días. */
  const todos = [...ps, ...ds];
  const limites = [...new Set(todos.flatMap((x) => [x.inicioMin, x.finMin]))].sort((a, b) => a - b);
  const filas = limites.slice(0, -1).map((a, i) => ({ indice: i, inicioMin: a, finMin: limites[i + 1] }));
  const fila = new Map(limites.map((m, i) => [m, i]));
  for (const x of todos) { x.filaInicio = fila.get(x.inicioMin); x.filaFin = fila.get(x.finMin); x.filas = x.filaFin - x.filaInicio; }
  const desde = limites.length ? limites[0] : 8 * 60;
  const hasta = limites.length ? limites[limites.length - 1] : 14 * 60;
  /* Los días sin nada (normalmente el fin de semana) siguen en su sitio, más estrechos: lunes a domingo, siempre. */
  const columnas = base.map((d) => ({ ...d, peso: ps.some((p) => p.dia === d.dia) || ds.some((x) => x.dia === d.dia) ? 1 : 0.45 }));
  return { columnas, desde, hasta, limites, horas: limites.map(aHora), filas, piezas: ps, descansos: ds, vacia: ps.length === 0 };
}

/**
 * La geometría vertical de una maqueta con una escala (`porMin`, px por minuto): cada fila (intervalo) con su `y` y su
 * `alto`, proporcionales a sus minutos reales. La usan la pantalla (las filas de su rejilla) y la exportación (dónde
 * pinta cada celda), así que las dos dibujan exactamente lo mismo. `yDe(minuto)` da la línea de un límite.
 */
export function geometriaDeFilas(maqueta, porMin) {
  const filas = maqueta.filas.map((f) => ({ ...f, y: (f.inicioMin - maqueta.desde) * porMin, alto: (f.finMin - f.inicioMin) * porMin }));
  const alto = (maqueta.hasta - maqueta.desde) * porMin;
  return { filas, alto, yDe: (m) => (m - maqueta.desde) * porMin };
}

/**
 * Las horas del eje: una por límite real, en su línea. Si dos límites están tan cerca que sus horas se pisarían (un
 * descanso de 5 minutos), el texto de la segunda baja lo justo para leerse y la línea sigue en su minuto exacto. Ninguna
 * se esconde. `altoTexto`: lo que ocupa una hora escrita. Devuelve `[{ hora, minuto, y, yTexto }]` (`yTexto`, el centro).
 */
export function etiquetasDelEje(maqueta, porMin, altoTexto) {
  const { yDe, alto } = geometriaDeFilas(maqueta, porMin);
  const ets = maqueta.limites.map((m) => ({ hora: aHora(m), minuto: m, y: yDe(m), yTexto: yDe(m) }));
  for (let i = 1; i < ets.length; i += 1) ets[i].yTexto = Math.max(ets[i].yTexto, ets[i - 1].yTexto + altoTexto);
  /* Si la última se ha ido más abajo que la cuadrícula, se sube todo lo que haga falta, sin pisarse. */
  const tope = alto + altoTexto / 2;
  for (let i = ets.length - 1; i >= 0; i -= 1) {
    const max = i === ets.length - 1 ? tope : ets[i + 1].yTexto - altoTexto;
    if (ets[i].yTexto > max) ets[i].yTexto = max;
  }
  return ets;
}

/** El título: «Horario: 1HCS» (los nombres reales de los horarios que salen; varios, separados por «·»). */
export function tituloDeHorarios(nombres = []) {
  const ns = [...new Set((nombres || []).map((n) => String(n || '').trim()).filter(Boolean))];
  if (!ns.length) return 'Horario';
  return `${ns.length === 1 ? 'Horario' : 'Horarios'}: ${ns.join(' · ')}`;
}

/** Los anchos de las columnas (px) en un ancho total, por su peso. */
export function anchosDeColumnas(maqueta, anchoDias) {
  const total = maqueta.columnas.reduce((s, c) => s + c.peso, 0) || 1;
  return maqueta.columnas.map((c) => (anchoDias * c.peso) / total);
}

/**
 * La escala (px por minuto) con la que TODO se lee entero: la base, o la que pida la actividad que más alto necesita
 * para su duración. La misma para toda la cuadrícula, así que las horas siguen alineadas. `medir` como en `textoDeCelda`.
 * Devuelve `{ porMin, textos: Map(clave → textoDeCelda) }`.
 */
export function escalaDeCuadricula(maqueta, anchos, { base = 1, medir = medirAprox, letra = LETRA, altoDescanso = 12, hueco = 2, altoEtiqueta = 0, maxPorEtiqueta = 0 } = {}) {
  const celdas = [];
  maqueta.columnas.forEach((c, i) => {
    for (const p of maqueta.piezas.filter((x) => x.dia === c.dia)) celdas.push({ p, ancho: anchos[i] / Math.max(1, p.carriles) - hueco });
  });
  /* UN tamaño de letra para toda la cuadrícula (se ve ordenada): el más grande con el que ninguna palabra se parte. Una
     celda con una palabra que no cabe entera ni con la letra más pequeña no arrastra a las demás: esa se parte por
     sílabas, con el tamaño de todas. */
  const paso = letra.max >= 16 ? 1 : 0.5;
  const enMinimo = { ...letra, max: letra.min, min: letra.min };
  const decide = celdas.filter(({ p, ancho }) => !textoDeCelda(p, ancho, { medir, letra: enMinimo }).partida);
  let tam = letra.min;
  for (let t = letra.max; t >= letra.min; t -= paso) {
    if (decide.every(({ p, ancho }) => !textoDeCelda(p, ancho, { medir, letra: { ...letra, max: t, min: t } }).partida)) { tam = t; break; }
  }
  const fija = { ...letra, max: tam, min: tam };
  const textos = new Map();
  let porMin = base;
  for (const { p, ancho } of celdas) {
    /* La que ni así cabe sin partir una palabra baja su letra (hasta el mínimo) para partirla lo menos posible. */
    let t = textoDeCelda(p, ancho, { medir, letra: fija });
    if (t.partida) t = textoDeCelda(p, ancho, { medir, letra: { ...letra, max: tam } });
    textos.set(p.clave, t);
    porMin = Math.max(porMin, (t.alto + hueco) / Math.max(5, p.finMin - p.inicioMin));
  }
  for (const d of maqueta.descansos) porMin = Math.max(porMin, altoDescanso / Math.max(5, d.finMin - d.inicioMin));
  /* Para que las horas del eje se lean, la fila más corta pide el alto de una hora escrita, con un tope (un intervalo de
     un minuto no puede estirar la semana entera: entonces la hora baja un poco, ver `etiquetasDelEje`). */
  if (altoEtiqueta > 0 && maqueta.filas.length) {
    const corta = Math.min(...maqueta.filas.map((f) => f.finMin - f.inicioMin));
    porMin = Math.max(porMin, Math.min(maxPorEtiqueta || Infinity, altoEtiqueta / corta));
  }
  return { porMin, textos, tam };
}

/* ── De dónde salen las piezas ───────────────────────────────────────────────────────────────────────────────── */

/**
 * Las piezas de la semana de un borrador (o de un horario abierto como borrador): `semanaDelBorrador` (con las horas
 * de la temporada que se mira) y los descansos de `franjasDelBorrador` (solo los días en que existen).
 */
export function piezasDelBorrador(semana, franjas = []) {
  const piezas = [];
  for (const d of (semana && semana.dias) || []) {
    if (!Number.isInteger(d.dia)) continue;
    for (const c of d.clases) {
      piezas.push({ clave: c.id, dia: d.dia, inicio: c.inicio, fin: c.fin, titulo: c.nombre, profesor: c.profesor || '', color: c.color || '', coincide: !!c.coincide, dato: c });
    }
  }
  const descansos = [];
  for (const f of franjas || []) {
    if (!f.descanso || !f.inicio || !f.fin) continue;
    const dias = Array.isArray(f.dias) && f.dias.length ? f.dias : [1, 2, 3, 4, 5, 6, 7];
    for (const dia of dias) descansos.push({ dia, inicio: f.inicio, fin: f.fin, etiqueta: f.etiqueta || 'Descanso' });
  }
  return { piezas, descansos };
}

/**
 * Las piezas de la semana de la agenda (`semanaDeLaAgenda`): las actividades de cada fecha tal como salen en la pantalla
 * (con su temporada, sus cambios de ese día, sin lo cancelado), su profesor (de su actividad, si lo tiene) y los
 * descansos de los horarios que cuentan ese día (los de la temporada de esa fecha, solo los días en que existen).
 * Devuelve `{ piezas, descansos, dias, horarios }` (`horarios`: los que salen, para el tema).
 */
export function piezasDeLaSemana(semana, estadoGuardado) {
  const estado = normalizarHorarioTop(estadoGuardado);
  const piezas = [];
  const descansos = [];
  const ids = new Set();
  const actividades = new Map(((estado && estado.actividades) || []).map((a) => [a.id, a]));
  const horarios = new Map(((estado && estado.horarios) || []).map((h) => [h.id, h]));
  const dias = [];
  (semana && semana.dias || []).forEach((d, i) => {
    const dia = i + 1;
    dias.push({ dia, nombre: d.nombre, corto: d.corto, numero: d.numero, fecha: d.fecha, esHoy: !!d.esHoy });
    d.eventos.forEach((ev, k) => {
      const act = ev.actividadId ? actividades.get(ev.actividadId) : null;
      if (ev.horarioId) ids.add(ev.horarioId);
      piezas.push({
        clave: `${d.fecha}-${ev.bloqueId || 'anadido'}-${ev.inicio}-${k}`, dia, inicio: ev.inicio, fin: ev.fin, titulo: ev.titulo,
        profesor: (act && act.persona) || '', color: ev.color || '', coincide: !!ev.coincide, dato: ev, abrible: Boolean(ev.bloqueId),
      });
    });
    for (const hid of d.linea.horariosDelDia || []) {
      const h = horarios.get(hid);
      if (!h) continue;
      ids.add(hid);
      const filas = filasEnTemporada(h.filas, temporadaDeFecha(h, d.fecha));
      for (const f of filas) {
        if (f.tipo !== 'separador' || !f.inicio || !f.fin || !filaEnDia(f, dia)) continue;
        descansos.push({ dia, inicio: f.inicio, fin: f.fin, etiqueta: f.etiqueta || 'Descanso' });
      }
    }
  });
  return { piezas, descansos, dias, horarios: [...ids].map((id) => horarios.get(id)).filter(Boolean) };
}
