/* ===========================================================================
   Horarios · Fase 5 · Importación — el motor puro (`docs/22`, `docs/19` §10)
   ===========================================================================
   Aquí NO hay lectura de archivos ni OCR (pasos 1-3 de `docs/19` §10.1): solo lo que viene después, y por eso se prueba
   en Node sin aparato.

   · Paso 5 · `interpretarHora`, `interpretarHoras`, `interpretarDia`, `tablaDeTexto`, `interpretarCeldas`: de una tabla
     (la que reconstruirá `cajasATabla` a partir del OCR, o la que se pega desde un documento) a filas
     `{ dia, inicio, fin, nombre, dudosos }`. No se adivina: lo que no se reconoce se marca dudoso con su motivo, nunca se
     inventa una hora o un día.
   · Paso 7 (puerta del borrador) · `importarFilasEnBorrador`: mete las filas en el borrador EN MEMORIA de la Fase 4
     (C-93 A), una a una, con la decisión de Josué del 2026-12-05 (C-94): entran las válidas; se rechazan SOLO las que
     provocan una coincidencia nueva o agravada (N-1, `comprobarCambio`, el mismo motor que bloquea al confirmar, sin
     tocarlo) o que no se pueden interpretar; el archivo nunca se rechaza entero. Lo rechazado se devuelve con su motivo
     (se conserva la importación preparada, `docs/19`). No escribe nada: el borrador se confirma después como cualquier
     otro, y la confirmación vuelve a comprobar N-1 sobre todo.
   =========================================================================== */
import { DIAS_SEMANA, duracionMinutos, normalizarHora } from './horario';
import { aplicarEnBorrador, anadirActividadEnDias, componerBorrador, asignaturasDelBorrador, semanaDelBorrador, LIMITE_PASOS_BORRADOR } from './borradorHorario';
import { comprobarCambio } from './activarHorario';
import { fechaValida as diaQueExiste } from './helpers';

const esObjeto = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const lista = (x) => (Array.isArray(x) ? x : []);
const sinAcentos = (t) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const limpio = (t) => sinAcentos(t).toLowerCase().replace(/\s+/g, ' ').trim();

/* ── Motivos de duda y de rechazo (en palabras, `docs/20` §8.4: no solo color) ───────────────────────────────────── */

export const TEXTOS_IMPORTACION = Object.freeze({
  dudoso: Object.freeze({
    hora: 'Revisa la hora',
    dia: 'Revisa el día',
    nombre: 'Revisa el nombre',
    confianza: 'Revisa el texto: no se ha leído bien',
    partida: 'Revisa la celda: estaba en varias líneas',
  }),
  rechazo: Object.freeze({
    hora: 'Las horas no son válidas.',
    dia: 'No se sabe qué día es.',
    nombre: 'Falta el nombre.',
    coincide: 'Coincidiría con otra actividad de tu horario.',
    duplicado: 'Ya está en tu horario: no se importa dos veces.',
    repetida: 'Está repetida en lo importado: se importa una sola vez.',
    interna: 'Coincide con otra fila de lo importado. Decide qué hacer con ellas antes de añadirlas.',
    sin_comprobar: 'No se ha podido comprobar si coincide con algo.',
    borrador: 'No se ha podido añadir al borrador.',
  }),
});

/* ── Paso 5 · horas ─────────────────────────────────────────────────────── */

/**
 * Una hora escrita como en un horario → 'HH:MM', o '' si no se reconoce. Admite «8», «08», «8:00», «8.00», «08.00»,
 * «8h», «8 h», «8h30», «8:30h». No adivina mañana o tarde: «3» es las 03:00 (y se marcará al revisar si no encaja).
 */
export function interpretarHora(texto) {
  const t = limpio(texto).replace(/\s+/g, '');
  const m = t.match(/^(\d{1,2})(?:[:.h](\d{2}))?h?$/);
  if (!m) return '';
  return normalizarHora(`${m[1]}:${m[2] || '00'}`);
}

/**
 * Un intervalo → `{ inicio, fin }`, o `null` si no se reconoce. Admite «8:00–9:00», «8-9», «8h–9h», «08.00 - 09.00»,
 * «de 8 a 9», «8 a 9». El fin tiene que ser posterior al inicio (no se da la vuelta a la medianoche ni se reordena).
 */
export function interpretarHoras(texto) {
  let t = limpio(texto).replace(/^de\s+/, '');
  t = t.replace(/\s*(?:[-‐‑‒–—―]|\ba\b|\bhasta\b)\s*/g, '|');
  const partes = t.split('|').filter(Boolean);
  if (partes.length !== 2) return null;
  const inicio = interpretarHora(partes[0]);
  const fin = interpretarHora(partes[1]);
  if (!inicio || !fin || !duracionMinutos(inicio, fin)) return null;
  return { inicio, fin };
}

/* ── Paso 5 · días ──────────────────────────────────────────────────────── */

/* Las formas de cada día (sin acentos y en minúsculas). «M» es martes y «X» miércoles, como en `DIAS_SEMANA`. */
const FORMAS_DIA = DIAS_SEMANA.map((d) => {
  const largo = limpio(d.label);
  return { dia: d.dia, formas: new Set([largo, largo.slice(0, 3), largo.slice(0, 2), limpio(d.corto)]) };
});

/** «Lunes», «lun», «L», «Miércoles», «mié», «X»… → 1–7 (lunes = 1), o `null` si no se reconoce. */
export function interpretarDia(texto) {
  const t = limpio(texto).replace(/[.:]$/, '');
  if (!t) return null;
  const hallado = FORMAS_DIA.filter((d) => d.formas.has(t));
  return hallado.length === 1 ? hallado[0].dia : null;
}

/* ── Paso 5 · de texto pegado a tabla, y de tabla a filas ───────────────── */

/**
 * Texto pegado desde una hoja de cálculo o un documento → tabla (lista de filas de celdas). Separa por tabuladores; si
 * no hay ninguno, por punto y coma. Las filas vacías se quitan; las celdas se recortan.
 */
export function tablaDeTexto(texto) {
  const lineas = String(texto ?? '').replace(/\r\n?/g, '\n').split('\n').filter((l) => l.trim());
  const sep = lineas.some((l) => l.includes('\t')) ? '\t' : ';';
  return lineas.map((l) => l.split(sep).map((c) => c.trim()));
}

/**
 * Tabla de horario (cabecera de días arriba, columna de horas a la izquierda, como la de un instituto) → filas.
 *
 *   tabla: [[esquina, 'Lunes', 'Martes', …], ['8:00-9:00', 'Matemáticas', '', …], …]
 *   → { filas: [{ dia, inicio, fin, nombre, dudosos: ['hora'|'dia'], origen: { fila, columna } }], columnasSinDia }
 *
 * · Una celda vacía no es una actividad.
 * · Una columna cuya cabecera no es un día: sus celdas salen con `dia: null` y dudosas por el día (no se descartan).
 * · Una fila cuya hora no se reconoce: sus celdas salen sin horas y dudosas por la hora.
 * · `marcas` (de `cajasATabla`): dudas de la lectura por celda, `{ 'fila,columna': ['confianza'|'partida'] }`.
 * Nada se inventa ni se descarta en silencio: lo dudoso se corrige en la revisión (`docs/20` §8.4).
 */
export function interpretarCeldas(tabla, { marcas = {} } = {}) {
  const t = lista(tabla).map((f) => lista(f).map((c) => String(c ?? '').trim()));
  const marcasDe = (i, j) => lista(esObjeto(marcas) ? marcas[`${i},${j}`] : null).filter((m) => typeof m === 'string');
  if (!t.length) return { filas: [], columnasSinDia: [] };
  const cabecera = t[0];
  const dias = cabecera.map((c, j) => (j === 0 ? null : interpretarDia(c)));
  const columnasSinDia = [];
  for (let j = 1; j < cabecera.length; j++) if (dias[j] === null) columnasSinDia.push(j);
  const filas = [];
  for (let i = 1; i < t.length; i++) {
    const horas = interpretarHoras(t[i][0]);
    for (let j = 1; j < t[i].length; j++) {
      const nombre = t[i][j];
      if (!nombre) continue;
      const dudosos = [];
      if (!horas) dudosos.push('hora');
      if (dias[j] == null) dudosos.push('dia');
      for (const m of marcasDe(i, j)) if (!dudosos.includes(m)) dudosos.push(m);
      filas.push({
        dia: dias[j] ?? null,
        inicio: horas ? horas.inicio : '',
        fin: horas ? horas.fin : '',
        nombre,
        dudosos,
        origen: { fila: i, columna: j },
      });
    }
  }
  return { filas, columnasSinDia };
}

/* ── Paso 4 · de las palabras leídas (con su caja) a la tabla ─────────── */

/** Por debajo de esta confianza (0–100, la escala del OCR) una palabra se marca dudosa. Criterio técnico provisional:
    se ajusta cuando se mida con fotos reales (`docs/22` §6). */
export const CONFIANZA_MINIMA = 70;

const mediana = (xs) => { const v = [...xs].sort((a, b) => a - b); return v.length ? v[Math.floor(v.length / 2)] : 0; };

/* ── Paso 3 · a qué tamaño se lee una foto (D-I1, medido el 2026-12-05, `docs/22` §8) ─────────────────────────────
   Tesseract lee bien cuando la letra mide unos 16–30 px de alto. Una foto del móvil la trae a cualquier tamaño: con la
   letra muy grande y los bordes de la tabla gruesos leía basura (7 palabras de 29), y con la letra pequeña perdía
   palabras. Por eso se lee una vez a un tamaño medio (`LADO_PRIMERA_LECTURA`), se mide la altura típica de lo leído y,
   si se sale de ese margen, se vuelve a leer a la escala que la deja en `ALTURA_LETRA.objetivo`. Con siete imágenes de
   prueba (limpias, borrosas, giradas, de 940 a 2262 px), las siete daban la tabla entera así; con un tamaño fijo, no. */
export const LADO_PRIMERA_LECTURA = 1600;
export const LADO_TOPE = 3000;
export const ALTURA_LETRA = Object.freeze({ min: 16, max: 30, objetivo: 24 });

/** La altura típica (mediana) de las palabras leídas, en px; 0 si no hay. */
export const alturaTipica = (palabras) => mediana(lista(palabras)
  .filter((p) => esObjeto(p) && Number.isFinite(p.y0) && Number.isFinite(p.y1) && p.y1 > p.y0).map((p) => p.y1 - p.y0));

/**
 * ¿Hay que volver a leer, y a qué lado mayor? → el lado nuevo en px, o `null` si la lectura vale como está.
 *   alturaTipica: la de la primera lectura · ladoLeido: el lado mayor con el que se leyó · ladoOriginal: el de la foto.
 * Nunca por encima del doble del original ni de `LADO_TOPE`; nunca por debajo de 400 px. Sin palabras (altura 0), una
 * vez a la mitad. Una altura que no es un número, nada.
 */
export function ladoParaReleer(altura, ladoLeido, ladoOriginal) {
  if (!(ladoLeido > 0) || !(ladoOriginal > 0)) return null;
  /* Ni una palabra: con la letra muy grande y bordes gruesos, Tesseract no encuentra nada (medido: 0 palabras a 933 px,
     la tabla entera a la mitad). Se prueba UNA vez a la mitad; más pequeño de 400 px, no. */
  if (altura === 0) { const mitad = Math.round(ladoLeido / 2); return mitad >= 400 ? mitad : null; }
  if (!(altura > 0)) return null;
  if (altura >= ALTURA_LETRA.min && altura <= ALTURA_LETRA.max) return null;
  const lado = Math.round(Math.min(ladoOriginal * 2, LADO_TOPE, Math.max(400, ladoLeido * (ALTURA_LETRA.objetivo / altura))));
  return Math.abs(lado - ladoLeido) < 50 ? null : lado;
}

/**
 * Palabras con su caja (las del OCR o las de un PDF con texto) → tabla, sin reconocer nada más que su posición
 * (`docs/19` §10.1, paso 4 y §10.3: «Tesseract lee palabras con su caja; no reconoce la tabla»).
 *
 *   palabras: [{ texto, x0, y0, x1, y1, confianza? }]
 *   → { tabla, marcas, cabecera: boolean }
 *
 * · Inclinación: si la foto está algo torcida, se endereza antes (la pendiente típica entre palabras vecinas).
 * · Líneas: palabras cuyo centro vertical está a menos de media altura típica.
 * · Celdas: dentro de una línea, un hueco mayor que una altura típica separa celdas.
 * · Cabecera: la primera línea con dos días o más; sus días dan las columnas. Lo de antes (títulos) no entra.
 * · Cada celda va a la columna del día más cercano por su centro; lo que queda a la izquierda del primer día, a la de
 *   las horas. Dos trozos en la misma columna de una línea se juntan.
 * · Una línea sin hora debajo de otra con hora es la continuación de sus celdas (un nombre en dos líneas): se junta y
 *   la celda se marca `partida`.
 * · Una palabra con confianza por debajo de `CONFIANZA_MINIMA` marca su celda `confianza`.
 * Sin cabecera de días no se inventa una: `{ tabla: [], cabecera: false }` y la revisión lo dice.
 */
export function cajasATabla(palabras) {
  const ps = lista(palabras).filter((p) => esObjeto(p) && String(p.texto ?? '').trim()
    && [p.x0, p.y0, p.x1, p.y1].every(Number.isFinite) && p.x1 > p.x0 && p.y1 > p.y0)
    .map((p) => ({ ...p, texto: String(p.texto).trim(), cy: (p.y0 + p.y1) / 2, cx: (p.x0 + p.x1) / 2, alto: p.y1 - p.y0 }));
  const vacio = { tabla: [], marcas: {}, cabecera: false };
  if (!ps.length) return vacio;
  const alto = mediana(ps.map((p) => p.alto)) || 1;

  /* Inclinación (una foto nunca está recta del todo): la pendiente típica entre cada palabra y su vecina de la derecha
     en la misma línea. Si la hay, se endereza (y' = y − pendiente·x) antes de agrupar en líneas: con 1,5° de giro, a
     lo ancho de una hoja la cabecera ya baja más de media línea y se partía en dos. Solo se corrige un giro pequeño (una
     vecina cuenta si está a menos de una línea de altura, así que un giro grande no deja parejas) y si casi todas las
     parejas coinciden en la pendiente; si no, no se adivina. */
  const pendientes = [];
  for (const p of ps) {
    let mejor = null;
    for (const q of ps) {
      if (q === p || q.x0 < p.x1 || q.x0 - p.x1 > 4 * alto || Math.abs(q.cy - p.cy) > alto) continue;
      if (!mejor || q.x0 < mejor.x0) mejor = q;
    }
    if (mejor) pendientes.push((mejor.cy - p.cy) / Math.max(mejor.cx - p.cx, 1));
  }
  const pendiente = pendientes.length >= 3 ? mediana(pendientes) : 0;
  /* Solo si es un giro de verdad: casi todas las parejas tienen la misma pendiente (unas letras que bailan, no). */
  const coinciden = pendientes.filter((x) => Math.abs(x - pendiente) <= Math.max(Math.abs(pendiente) / 2, 0.002)).length;
  if (Math.abs(pendiente) > 0.003 && coinciden >= pendientes.length * 0.7) {
    for (const p of ps) { const d = pendiente * p.cx; p.cy -= d; p.y0 -= d; p.y1 -= d; }
  }

  /* Líneas. */
  const lineas = [];
  for (const p of [...ps].sort((a, b) => a.cy - b.cy || a.x0 - b.x0)) {
    const l = lineas[lineas.length - 1];
    if (l && Math.abs(p.cy - l.cy) < alto / 2) { l.palabras.push(p); l.cy = (l.cy * (l.palabras.length - 1) + p.cy) / l.palabras.length; } else lineas.push({ cy: p.cy, palabras: [p] });
  }
  /* Celdas de cada línea. */
  const celdasDe = (l) => {
    const orden = [...l.palabras].sort((a, b) => a.x0 - b.x0);
    const celdas = [];
    for (const p of orden) {
      const c = celdas[celdas.length - 1];
      if (c && p.x0 - c.x1 <= alto) { c.palabras.push(p); c.x1 = Math.max(c.x1, p.x1); } else celdas.push({ x0: p.x0, x1: p.x1, palabras: [p] });
    }
    return celdas.map((c) => ({
      ...c,
      cx: (c.x0 + c.x1) / 2,
      texto: c.palabras.map((p) => p.texto).join(' '),
      dudosa: c.palabras.some((p) => Number.isFinite(p.confianza) && p.confianza < CONFIANZA_MINIMA),
    }));
  };
  const conCeldas = lineas.map((l) => celdasDe(l));

  /* Cabecera. */
  const iCab = conCeldas.findIndex((cs) => cs.filter((c) => interpretarDia(c.texto) !== null).length >= 2);
  if (iCab < 0) return vacio;
  const dias = conCeldas[iCab].filter((c) => interpretarDia(c.texto) !== null);
  const anclas = dias.map((c) => c.cx);
  const limiteHoras = dias[0].x0;
  const columnaDe = (c) => {
    if (c.cx < limiteHoras) return 0;
    let mejor = 0; let dist = Infinity;
    anclas.forEach((x, k) => { const d = Math.abs(c.cx - x); if (d < dist) { dist = d; mejor = k + 1; } });
    return mejor;
  };

  const ancho = anclas.length + 1;
  const esquina = conCeldas[iCab].filter((c) => c.cx < limiteHoras).map((c) => c.texto).join(' ');
  const tabla = [[esquina, ...dias.map((c) => c.texto)]];
  const marcas = {};
  const marcar = (i, j, m) => { const k = `${i},${j}`; marcas[k] = marcas[k] || []; if (!marcas[k].includes(m)) marcas[k].push(m); };
  for (const cs of conCeldas.slice(iCab + 1)) {
    const fila = Array(ancho).fill('');
    const dudas = new Set();
    for (const c of cs) {
      const j = columnaDe(c);
      fila[j] = fila[j] ? `${fila[j]} ${c.texto}` : c.texto;
      if (c.dudosa) dudas.add(j);
    }
    const anterior = tabla.length > 1 ? tabla[tabla.length - 1] : null;
    if (!fila[0] && anterior && interpretarHoras(anterior[0])) {
      /* Continuación: el nombre de la celda de arriba sigue en esta línea. */
      const i = tabla.length - 1;
      for (let j = 1; j < ancho; j++) {
        if (!fila[j]) continue;
        anterior[j] = anterior[j] ? `${anterior[j]} ${fila[j]}` : fila[j];
        marcar(i, j, 'partida');
        if (dudas.has(j)) marcar(i, j, 'confianza');
      }
      continue;
    }
    tabla.push(fila);
    for (const j of dudas) marcar(tabla.length - 1, j, 'confianza');
  }
  return { tabla, marcas, cabecera: true };
}

/* ── Paso 7 · las filas, al borrador (C-94) ─────────────────────────────── */

/** Por qué una fila no se puede ni intentar: `''` si se puede. */
function motivoDeDatos(f) {
  if (!esObjeto(f)) return 'nombre';
  if (!Number.isInteger(f.dia) || f.dia < 1 || f.dia > 7) return 'dia';
  if (!duracionMinutos(normalizarHora(f.inicio), normalizarHora(f.fin))) return 'hora';
  if (!String(f.nombre ?? '').trim()) return 'nombre';
  return '';
}

/* D-I4 y D-I5 (Josué, 2026-12-05) — duplicados y coincidencias internas. Una fila es la MISMA actividad que otra si
   coinciden día, inicio, fin y nombre (sin mayúsculas, acentos ni espacios de más); dos filas COINCIDEN ENTRE SÍ si son
   del mismo día y sus horas se pisan (tocarse, 9:00–10:00 y 10:00–11:00, no es pisarse). */
const normalFila = (f) => ({ dia: f.dia, inicio: normalizarHora(f.inicio), fin: normalizarHora(f.fin), nombre: String(f.nombre ?? '').trim() });
const misma = (a, b) => a.dia === b.dia && a.inicio === b.inicio && a.fin === b.fin && limpio(a.nombre) === limpio(b.nombre);
const sePisan = (a, b) => a.dia === b.dia && a.inicio < b.fin && b.inicio < a.fin;

/** Lo que ya tiene el horario de destino en el borrador, por día de la semana: `[{ dia, inicio, fin, nombre }]`. */
function actividadesDelDestino(borrador, asignaturas) {
  return semanaDelBorrador(borrador, { asignaturas }).dias.filter((d) => d.dia)
    .flatMap((d) => d.clases.map((c) => ({ dia: d.dia, inicio: c.inicio, fin: c.fin, nombre: c.nombre })));
}

/**
 * Mete `filas` en el borrador de la Fase 4, sin escribir nada.
 *
 *   importarFilasEnBorrador(estadoAhora, borrador, filas, { hoy, asignaturas })
 *   → { borrador, aceptadas: [{ indice, fila }],
 *       rechazadas: [{ indice, fila, motivo, texto, lineas?, de?, con? }], error }   (rechazadas en el orden del archivo)
 *
 * Por este orden, cada fila:
 * · con datos que no valen (día, horas, nombre) → `motivo` 'dia' | 'hora' | 'nombre';
 * · que ya está en el horario de destino → 'duplicado' (D-I4); repetida en lo importado → 'repetida' con `de` (el índice
 *   de la primera, que sigue su camino: las dos son la misma actividad, no hay nada que elegir);
 * · que se pisa con otra fila de lo importado → 'interna' con `con` (los índices de las otras): TODAS las implicadas se
 *   quedan fuera hasta que Josué decida (D-I5: no se elige ninguna al azar ni por orden);
 * · que, añadida al borrador, provoca una coincidencia nueva o agravada → 'coincide' con `lineas` (N-1,
 *   `comprobarCambio`, el mismo motor que bloquea al confirmar, sin tocarlo; C-94). Si no se puede comprobar,
 *   'sin_comprobar' (nunca es un sí).
 * · Todas las aceptadas forman UN paso del borrador: un Deshacer quita la importación entera.
 * · `error` solo si no hay borrador o datos con los que trabajar; entonces no se toca nada.
 */
export function importarFilasEnBorrador(estadoAhora, borrador, filas = [], { hoy, asignaturas = [] } = {}) {
  const vacio = { borrador, aceptadas: [], rechazadas: [] };
  if (!esObjeto(estadoAhora) || !esObjeto(borrador) || !esObjeto(borrador.estado) || !diaQueExiste(hoy)) {
    return { ...vacio, error: TEXTOS_IMPORTACION.rechazo.borrador };
  }
  const aceptadas = []; const rechazadas = [];
  const rechazar = (indice, fila, motivo, extra = {}) => rechazadas.push({ indice, fila, motivo, texto: TEXTOS_IMPORTACION.rechazo[motivo], ...extra });

  /* 1 · Datos y duplicados (D-I4). */
  const existentes = actividadesDelDestino(borrador, asignaturas);
  const candidatas = [];
  lista(filas).forEach((fila, indice) => {
    const malo = motivoDeDatos(fila);
    if (malo) { rechazar(indice, fila, malo); return; }
    const n = normalFila(fila);
    if (existentes.some((x) => misma(x, n))) { rechazar(indice, fila, 'duplicado'); return; }
    const primera = candidatas.find((c) => misma(c.n, n));
    if (primera) { rechazar(indice, fila, 'repetida', { de: primera.indice }); return; }
    candidatas.push({ indice, fila, n });
  });

  /* 2 · Coincidencias entre filas de lo importado (D-I5): ninguna entra hasta resolverlo. */
  const con = new Map();
  for (let a = 0; a < candidatas.length; a++) {
    for (let b = a + 1; b < candidatas.length; b++) {
      if (!sePisan(candidatas[a].n, candidatas[b].n)) continue;
      const ia = candidatas[a].indice; const ib = candidatas[b].indice;
      con.set(ia, [...(con.get(ia) || []), ib]);
      con.set(ib, [...(con.get(ib) || []), ia]);
    }
  }

  /* 3 · N-1 contra el horario (C-94), fila a fila sobre el borrador con las ya aceptadas. */
  let actual = borrador;
  for (const { indice, fila, n } of candidatas) {
    if (con.has(indice)) { rechazar(indice, fila, 'interna', { con: con.get(indice) }); continue; }
    const op = (est) => anadirActividadEnDias(est, {
      horarioId: borrador.horarioId,
      dias: [n.dia],
      inicio: n.inicio,
      fin: n.fin,
      texto: n.nombre,
      asignaturas: [...lista(asignaturas), ...asignaturasDelBorrador(actual)],
      hoy,
    });
    const r = aplicarEnBorrador(actual, op);
    if (r.error || !r.aplicado) { rechazar(indice, fila, 'borrador', r.error ? { detalle: r.error } : {}); continue; }
    const antes = componerBorrador(estadoAhora, actual);
    const despues = componerBorrador(estadoAhora, r.borrador);
    const todas = [...lista(asignaturas), ...asignaturasDelBorrador(r.borrador)];
    const c = antes && despues ? comprobarCambio(antes, despues, { hoy, asignaturas: todas }) : null;
    if (!c) { rechazar(indice, fila, 'sin_comprobar'); continue; }
    if (!c.puedeGuardar) { rechazar(indice, fila, 'coincide', { lineas: c.lineas }); continue; }
    actual = r.borrador;
    aceptadas.push({ indice, fila });
  }
  rechazadas.sort((a, b) => a.indice - b.indice);
  if (!aceptadas.length) return { ...vacio, rechazadas, error: null };
  /* Un solo paso: lo de antes de importar queda como el último estado al que vuelve Deshacer. */
  const final = {
    ...actual,
    pasos: [...lista(borrador.pasos), borrador.estado].slice(-LIMITE_PASOS_BORRADOR),
    rehacer: [],
  };
  return { borrador: final, aceptadas, rechazadas, error: null };
}

/* ── La importación preparada y su revisión (pantalla, `docs/20` §8.4, `docs/22` §5) ──────────────────────────────
   Vive EN MEMORIA, como el borrador (D-I3): ni Supabase ni el aparato. Cada fila lleva lo leído y lo que Josué hace con
   ella en la revisión: `revisada` (ha tocado o dado por buenos sus dudosos) y `descartada` («No importar»). */

/** Las filas leídas → la importación preparada: `{ filas: [{ id, dia, inicio, fin, nombre, dudosos, origen, revisada,
    descartada }] }`. Ids estables dentro de la importación. */
export function prepararImportacion(filas = []) {
  return {
    filas: lista(filas).filter(esObjeto).map((f, i) => ({
      id: `f${i + 1}`,
      dia: Number.isInteger(f.dia) ? f.dia : null,
      inicio: typeof f.inicio === 'string' ? f.inicio : '',
      fin: typeof f.fin === 'string' ? f.fin : '',
      nombre: String(f.nombre ?? ''),
      dudosos: lista(f.dudosos).filter((m) => typeof m === 'string'),
      origen: esObjeto(f.origen) ? f.origen : null,
      revisada: false,
      descartada: false,
    })),
  };
}

/** Cambia una fila (corregir es revisarla: deja de estar por revisar). Devuelve la importación nueva. */
export function corregirFila(preparada, id, cambios = {}) {
  const permitidos = {};
  for (const k of ['dia', 'inicio', 'fin', 'nombre']) if (k in cambios) permitidos[k] = cambios[k];
  if ('dia' in permitidos) permitidos.dia = Number.isInteger(Number(permitidos.dia)) && Number(permitidos.dia) >= 1 && Number(permitidos.dia) <= 7 ? Number(permitidos.dia) : null;
  return { ...preparada, filas: lista(preparada && preparada.filas).map((f) => (f.id === id ? { ...f, ...permitidos, revisada: true } : f)) };
}

/** «Está bien» (revisada), «No importar» (descartada) o «Volver a incluir». */
export function marcarFila(preparada, id, { revisada, descartada } = {}) {
  return {
    ...preparada,
    filas: lista(preparada && preparada.filas).map((f) => (f.id !== id ? f : {
      ...f,
      ...(typeof revisada === 'boolean' ? { revisada } : {}),
      ...(typeof descartada === 'boolean' ? { descartada } : {}),
    })),
  };
}

/** Por revisar: tiene dudosos y Josué no los ha tocado ni dado por buenos (`docs/20` §8.4: «hay que tocar o descartar
    cada dudoso antes de seguir»). */
const porRevisar = (f) => f.dudosos.length > 0 && !f.revisada;

/**
 * El estado de cada fila, tal como quedaría si se añadiera ahora (no cambia nada):
 *
 *   revisarImportacion(estadoAhora, borrador, preparada, { hoy, asignaturas })
 *   → { filas: [{ ...fila, estado: 'lista' | 'por_revisar' | 'rechazada' | 'descartada', motivo?, texto?, lineas?,
 *                 de?, con? }], cuenta: { lista, por_revisar, rechazada, descartada }, error }
 *
 * · Las por revisar cuentan para duplicados y coincidencias internas (para no dar por resuelta una coincidencia con una
 *   fila que todavía no se ha mirado), pero no se añaden hasta revisarlas.
 * · `de` y `con` llevan ids de fila, no índices.
 */
export function revisarImportacion(estadoAhora, borrador, preparada, { hoy, asignaturas = [] } = {}) {
  const filas = lista(preparada && preparada.filas);
  const activas = filas.filter((f) => !f.descartada);
  const r = importarFilasEnBorrador(estadoAhora, borrador, activas, { hoy, asignaturas });
  const cuenta = { lista: 0, por_revisar: 0, rechazada: 0, descartada: 0 };
  if (r.error) return { filas: [], cuenta, error: r.error };
  const idDe = (i) => (activas[i] ? activas[i].id : null);
  const rechazo = new Map(r.rechazadas.map((x) => [activas[x.indice].id, x]));
  const resultado = filas.map((f) => {
    let estado;
    let extra = {};
    if (f.descartada) estado = 'descartada';
    else if (rechazo.has(f.id)) {
      const x = rechazo.get(f.id);
      estado = 'rechazada';
      extra = {
        motivo: x.motivo, texto: x.texto,
        ...(x.lineas ? { lineas: x.lineas } : {}),
        ...(x.de !== undefined ? { de: idDe(x.de) } : {}),
        ...(x.con ? { con: x.con.map(idDe) } : {}),
      };
    } else estado = porRevisar(f) ? 'por_revisar' : 'lista';
    cuenta[estado] += 1;
    return { ...f, estado, ...extra };
  });
  return { filas: resultado, cuenta, error: null };
}

/**
 * Añade al borrador las filas LISTAS (ni por revisar, ni rechazadas, ni descartadas), en UN paso del borrador.
 *
 *   incorporarImportacion(estadoAhora, borrador, preparada, { hoy, asignaturas })
 *   → { borrador, incorporadas: [ids], preparada (sin las incorporadas), error }
 *
 * Se vuelve a calcular todo sobre el borrador de AHORA: si algo dejó de valer, no entra y sigue en la importación con
 * su motivo. Nada se escribe: el borrador se guarda después con «Revisar y guardar» (N-1 sobre todo otra vez).
 */
export function incorporarImportacion(estadoAhora, borrador, preparada, { hoy, asignaturas = [] } = {}) {
  const rev = revisarImportacion(estadoAhora, borrador, preparada, { hoy, asignaturas });
  if (rev.error) return { borrador, incorporadas: [], preparada, error: rev.error };
  const listas = rev.filas.filter((f) => f.estado === 'lista');
  if (!listas.length) return { borrador, incorporadas: [], preparada, error: null };
  const r = importarFilasEnBorrador(estadoAhora, borrador, listas, { hoy, asignaturas });
  if (r.error) return { borrador, incorporadas: [], preparada, error: r.error };
  const ids = new Set(r.aceptadas.map((a) => listas[a.indice].id));
  return {
    borrador: r.borrador,
    incorporadas: [...ids],
    preparada: { ...preparada, filas: lista(preparada.filas).filter((f) => !ids.has(f.id)) },
    error: null,
  };
}

/* Horarios F5 · I-4 — un PDF con texto. Puro (está aquí y no en `ocrHorario.js` para probarlo en Node con PDF de
   verdad). Con menos de `PALABRAS_MINIMAS_PDF` palabras de texto, la página se trata como escaneada y se lee con el OCR. */
export const PALABRAS_MINIMAS_PDF = 4;
/** Los elementos de texto de una página de PDF → palabras con su caja, en el mismo sistema que las de una imagen (y
    hacia abajo). Un elemento con varias palabras se reparte a lo ancho, proporcional a sus letras. */
export function palabrasDePdf(items, alturaPagina) {
  const out = [];
  for (const it of (Array.isArray(items) ? items : [])) {
    const str = String(it && it.str ? it.str : '');
    if (!str.trim() || !Array.isArray(it.transform)) continue;
    const [, , , d, e, f] = it.transform;
    const alto = Math.abs(it.height || d || 0) || 10;
    const ancho = Math.abs(it.width || 0) || alto * str.length * 0.5;
    const y1 = alturaPagina - f;
    const y0 = y1 - alto;
    const trozos = str.split(/(\s+)/);
    let x = e;
    const porLetra = ancho / Math.max(str.length, 1);
    for (const t of trozos) {
      const w = t.length * porLetra;
      if (t.trim()) out.push({ texto: t.trim(), x0: x, y0, x1: x + w, y1, confianza: null });
      x += w;
    }
  }
  return out;
}
