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
import { DIAS_SEMANA, duracionMinutos, normalizarHora, normalizarActividad, normalizarBloque, normalizarHorarioTop, crearFila, normalizarPresentacion } from './horario';
import { conTemporadas, idDeTemporadaDePlantilla, temporadaPrincipal } from './temporadasHorario';
import { aplicarEnBorrador, anadirActividadEnDias, componerBorrador, asignaturasDelBorrador, semanaDelBorrador, LIMITE_PASOS_BORRADOR } from './borradorHorario';
import { comprobarCambio } from './activarHorario';
import { buscarAsignaturaDelCatalogo } from './horarioEditor';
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
    varias: 'Revisa la celda: tiene varias líneas y puede ser más de una actividad',
    hora_doble: 'Revisa la hora: la franja trae otro horario entre paréntesis',
    alternativas: 'Revisa la celda: son opciones distintas (optativas o grupos); elige la tuya',
    descanso: 'Revisa si lo quieres como actividad: parece un descanso (los descansos van como franja «Descanso», arriba)',
    acentos: 'Revisa el nombre: en el documento aparece escrito de varias formas',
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
  /* Con segundos («08:00:00»), solo si son :00: una hora de horario no lleva segundos de verdad. */
  const m = t.match(/^(\d{1,2})(?:[:.h](\d{2})(?::00)?)?h?$/);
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

/**
 * La celda de la franja tal como viene en el horario → `{ inicio, fin, alternativas }`, o `null` si no hay un intervalo
 * principal claro (Horarios F5 · corrección del 2026-12-06, horario real con «8:00-8:55 (8:00-8:45)»).
 *
 * · Lo que va entre paréntesis o corchetes NO es el intervalo principal: no se sabe qué significa (otro curso, otro
 *   turno…), así que no se usa para las horas; se devuelve en `alternativas` ('HH:MM–HH:MM') para enseñarlo y obligar a
 *   revisar la fila (`hora_doble`).
 * · Fuera de los paréntesis tiene que quedar exactamente UN intervalo (`interpretarHoras`); con dos sin paréntesis
 *   («8-9 9-10») o ninguno, `null`: la fila sale dudosa por la hora, sin horas inventadas.
 * · Admite saltos de línea en la celda (la segunda línea suele ser la del paréntesis).
 */
export function interpretarFranja(texto) {
  const t = String(texto ?? '').replace(/\s+/g, ' ').trim();
  if (!t) return null;
  const alternativas = [];
  const fuera = t.replace(/[([]([^)\]]*)[)\]]/g, (_, dentro) => {
    const h = interpretarHoras(dentro);
    alternativas.push(h ? `${h.inicio}–${h.fin}` : dentro.trim());
    return ' ';
  });
  /* Un paréntesis sin cerrar (el OCR se lo come a veces): lo que sigue tampoco es el intervalo principal. */
  const [principal, suelto] = fuera.split(/[([]/);
  if (suelto !== undefined) { const h = interpretarHoras(suelto.replace(/[)\]]/g, '')); alternativas.push(h ? `${h.inicio}–${h.fin}` : suelto.trim()); }
  let horas = interpretarHoras(principal);
  let etiqueta = '';
  if (!horas) {
    /* Un intervalo con una etiqueta al lado («1a 8:00-8:55», «Recreo 11:00-11:30»): vale si hay EXACTAMENTE uno con
       minutos escritos (así «1a 8» no se toma por «de 1 a 8»). Lo demás se conserva como etiqueta. */
    const re = /(\d{1,2}[:.]\d{2}(?::00)?)\s*h?\s*(?:[-‐‑‒–—―]|\ba\b|\bhasta\b)\s*(\d{1,2}[:.]\d{2}(?::00)?)\s*h?/gi;
    const hallados = [...principal.matchAll(re)];
    if (hallados.length !== 1) return null;
    horas = interpretarHoras(`${hallados[0][1]}-${hallados[0][2]}`);
    if (!horas) return null;
    etiqueta = principal.replace(hallados[0][0], ' ').replace(/\s+/g, ' ').trim();
  }
  const validas = alternativas.filter((a) => /^\d{2}:\d{2}–\d{2}:\d{2}$/.test(a));
  /* `paralela`: el ÚNICO intervalo entre paréntesis, si lo es de verdad (dos versiones del mismo horario, p. ej. de
     octubre a mayo y de septiembre y junio, 2026-12-07). Qué significa no lo dice la tabla: lo confirma Josué una vez por
     importación (`decidirVersiones`). */
  const paralela = alternativas.length === 1 && validas.length === 1
    ? { inicio: validas[0].slice(0, 5), fin: validas[0].slice(6) } : null;
  return { ...horas, alternativas: alternativas.filter(Boolean), etiqueta, paralela };
}

/* ── Paso 5 · días ──────────────────────────────────────────────────────── */

/* Los días en varios idiomas: un diccionario extensible (añadir un idioma es añadir una línea; no hay otra lista).
   Se compara sin acentos y en minúsculas. Castellano (de `DIAS_SEMANA`, con «M» martes y «X» miércoles), catalán y
   valenciano, gallego, euskera, inglés, francés, italiano, portugués y alemán. Reconocer el idioma NO traduce nada: los
   nombres de las asignaturas se conservan tal como vienen (2026-12-06). */
export const DIAS_POR_IDIOMA = Object.freeze({
  ca: [['dilluns', 'dl', 'dill'], ['dimarts', 'dt'], ['dimecres', 'dc'], ['dijous', 'dj', 'dij'], ['divendres', 'dv', 'div'], ['dissabte', 'ds'], ['diumenge', 'dg']],
  gl: [['luns'], ['martes'], ['mercores', 'mer'], ['xoves', 'xov'], ['venres', 'ven'], ['sabado'], ['domingo']],
  eu: [['astelehena', 'al'], ['asteartea', 'ar'], ['asteazkena', 'az'], ['osteguna', 'og'], ['ostirala', 'or'], ['larunbata', 'lr'], ['igandea', 'ig']],
  en: [['monday', 'mon'], ['tuesday', 'tue', 'tues'], ['wednesday', 'wed'], ['thursday', 'thu', 'thur', 'thurs'], ['friday', 'fri'], ['saturday', 'sat'], ['sunday', 'sun']],
  fr: [['lundi'], ['mardi'], ['mercredi'], ['jeudi'], ['vendredi'], ['samedi'], ['dimanche']],
  it: [['lunedi'], ['martedi'], ['mercoledi'], ['giovedi', 'gio'], ['venerdi'], ['sabato'], ['domenica', 'dom']],
  pt: [['segunda-feira', 'segunda', 'seg'], ['terca-feira', 'terca', 'ter'], ['quarta-feira', 'quarta', 'qua'], ['quinta-feira', 'quinta', 'qui'], ['sexta-feira', 'sexta', 'sex'], ['sabado'], ['domingo']],
  de: [['montag', 'mo'], ['dienstag', 'di'], ['mittwoch', 'mi'], ['donnerstag', 'do'], ['freitag', 'fr'], ['samstag', 'sa'], ['sonntag', 'so']],
});
/* Las formas cortas son ambiguas entre idiomas («mi» es miércoles en castellano y en alemán, pero «do» es domingo y
   Donnerstag): una forma de dos días distintos no reconoce ninguno. Las del castellano mandan en su propia abreviatura
   porque son las de la aplicación (`DIAS_SEMANA`); para no romperlas, las cortas alemanas solo cuentan si no chocan. */
const FORMAS = new Map();
const anadirForma = (forma, dia, fuerte) => {
  const f = limpio(forma); if (!f) return;
  const ya = FORMAS.get(f);
  if (!ya) FORMAS.set(f, { dia, fuerte });
  else if (ya.dia !== dia) { if (fuerte && !ya.fuerte) FORMAS.set(f, { dia, fuerte }); else if (fuerte === ya.fuerte) FORMAS.set(f, { dia: null, fuerte }); }
};
for (const d of DIAS_SEMANA) {
  const largo = limpio(d.label);
  for (const f of [largo, largo.slice(0, 3), largo.slice(0, 2), limpio(d.corto)]) anadirForma(f, d.dia, true);
}
for (const idioma of Object.values(DIAS_POR_IDIOMA)) idioma.forEach((formas, i) => formas.forEach((f) => anadirForma(f, i + 1, f.length > 2)));
/* Las formas largas (6 letras o más) admiten un error de lectura (una letra cambiada, de más o de menos: «DILLUN5»,
   «Mi6rcoles»), si solo se parecen a un día. */
const LARGAS = [...FORMAS.entries()].filter(([f, v]) => f.length >= 6 && v.dia).map(([f, v]) => [f, v.dia]);
function unaLetraDeDiferencia(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0; let j = 0; let fallos = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++fallos > 1) return false;
    if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
  }
  return fallos + (a.length - i) + (b.length - j) <= 1;
}
const OCR_A_LETRA = { 0: 'o', 1: 'l', 5: 's', 6: 'e', 8: 'b', '|': 'l' };

/**
 * «Lunes», «lun», «L», «Miércoles», «X», «DILLUNS», «Dt.», «Monday», «Lundi», «Dimecres 15/09», «DIJ0US»… → 1–7
 * (lunes = 1), o `null` si no se reconoce o se parece a dos días. Una fecha detrás del día («Lunes 12», «DIJOUS
 * 18/09») no impide reconocerlo; cualquier otra palabra, sí.
 */
export function interpretarDia(texto) {
  const t = limpio(texto).replace(/\s+\d{1,2}(?:[/.-]\d{1,2}(?:[/.-]\d{2,4})?)?$/, '').replace(/[.:,]+$/, '');
  if (!t) return null;
  const exacta = FORMAS.get(t);
  if (exacta) return exacta.dia;
  if (t.length < 6 || !/[a-z]/.test(t)) return null;
  const leida = t.replace(/[01568|]/g, (c) => OCR_A_LETRA[c]);
  if (FORMAS.get(leida)?.dia) return FORMAS.get(leida).dia;
  const parecidos = new Set(LARGAS.filter(([f]) => unaLetraDeDiferencia(leida, f)).map(([, d]) => d));
  return parecidos.size === 1 ? [...parecidos][0] : null;
}

/* ── Paso 5 · de texto pegado a tabla, y de tabla a filas ───────────────── */

/**
 * Texto pegado desde una hoja de cálculo o un documento → tabla (lista de filas de celdas). Separa por tabuladores; si
 * no hay ninguno, por punto y coma. Las filas vacías se quitan; las celdas se recortan.
 * Una celda entre comillas puede llevar saltos de línea dentro (así copian Excel, Numbers y Google las celdas de varias
 * líneas): se conserva entera, con sus saltos, y no parte la tabla.
 */
export function tablaDeTexto(texto) {
  const crudo = String(texto ?? '').replace(/\r\n?/g, '\n');
  const sep = crudo.includes('\t') ? '\t' : ';';
  const filas = [];
  let fila = []; let celda = ''; let comillas = false; let inicioCelda = true;
  for (let i = 0; i < crudo.length; i++) {
    const ch = crudo[i];
    if (comillas) {
      if (ch === '"' && crudo[i + 1] === '"') { celda += '"'; i++; } else if (ch === '"') comillas = false; else celda += ch;
      continue;
    }
    if (ch === '"' && inicioCelda && crudo.indexOf('"', i + 1) > i) { comillas = true; inicioCelda = false; continue; }
    if (ch === sep) { fila.push(celda); celda = ''; inicioCelda = true; continue; }
    if (ch === '\n') { fila.push(celda); filas.push(fila); fila = []; celda = ''; inicioCelda = true; continue; }
    celda += ch;
    if (ch !== ' ') inicioCelda = false;
  }
  fila.push(celda); filas.push(fila);
  const limpia = (c) => c.split('\n').map((l) => l.trim()).filter(Boolean).join('\n');
  return filas.map((f) => f.map(limpia)).filter((f) => f.some(Boolean));
}

/* ── Paso 5 · qué hay dentro de una celda (2026-12-06) ─────────────────────────────────────────────────────────────
   Una celda puede traer una asignatura, su profesor entre paréntesis, un grupo, varias líneas o varias asignaturas que
   son ALTERNATIVAS (optativas: «GREC (KARINA) / ECONOMIA (LOLES)»). Aquí se analiza sin decidir nada: se separan las
   opciones y se dice qué parece cada paréntesis; el texto original se conserva entero y nada se traduce. */

/* Palabras de descanso en varios idiomas: una fila o celda que solo dice esto es un recreo, no una clase. */
const PALABRAS_DESCANSO = new Set(['recreo', 'patio', 'descanso', 'pati', 'esbarjo', 'descans', 'break', 'recess', 'lunch',
  'recreation', 'recre', 'pause', 'pausa', 'comida', 'dinar', 'menjador', 'comedor', 'almuerzo', 'intervalo', 'ricreazione', 'mittagspause']);
export const esDescanso = (texto) => {
  const t = limpio(texto).replace(/[^a-z\s]/g, ' ').trim();
  return !!t && t.split(/\s+/).every((w) => PALABRAS_DESCANSO.has(w));
};

/* Lo que delata un grupo o una modalidad (no una persona) dentro de un paréntesis. */
const PALABRAS_GRUPO = new Set(['grupo', 'grup', 'group', 'groupe', 'desdoble', 'desdoblament', 'subgrupo', 'subgrup',
  'optativa', 'opt', 'bat', 'batx', 'eso', 'aula', 'lab', 'laboratorio', 'laboratori', 'teoria', 'practica', 'practiques',
  'practicas', 'modalidad', 'modalitat', 'itinerario', 'itinerari', 'ambit', 'ambito', 'ciencias', 'ciencies', 'lletres', 'letras',
  'online', 'taller', 'tutoria', 'reforc', 'refuerzo', 'pis', 'nee']);

/**
 * Qué parece lo de dentro de un paréntesis: 'grupo' (lleva números, una letra suelta o una palabra de grupo/modalidad),
 * 'persona' (una o dos palabras que parecen un nombre propio: «CRISTINA», «Mª José») o 'nota' (lo demás). Es una
 * PROPUESTA para enseñarla en la revisión, nunca un dato que se guarde solo.
 */
export function tipoDeParentesis(texto) {
  const t = String(texto ?? '').trim();
  if (!t) return 'nota';
  const palabras = limpio(t).replace(/[^a-z0-9ºª\s.-]/g, ' ').split(/[\s.-]+/).filter(Boolean);
  if (/\d/.test(t) || palabras.some((w) => PALABRAS_GRUPO.has(w)) || /^[a-z]$/i.test(t)) return 'grupo';
  const nombres = t.split(/\s+/).filter(Boolean);
  /* Un nombre: palabras que empiezan por mayúscula; vale una inicial con punto («M. ROSA»), pero no solo iniciales. */
  const esPalabraDeNombre = (w) => /^[\p{Lu}][\p{L}ºª'.·-]*$/u.test(w) && (w.replace(/[^\p{L}]/gu, '').length >= 2 || /^\p{Lu}\.$/u.test(w));
  /* La inicial del apellido sin punto al final («JOSE T», horario real del 2026-12-07) también es de un nombre, si
     delante hay un nombre de verdad (tres letras o más). Es solo una propuesta: se guarda si Josué la confirma (D-I8). */
  const esInicialFinal = (w, i) => i === nombres.length - 1 && i > 0 && /^\p{Lu}$/u.test(w) && nombres[0].replace(/[^\p{L}]/gu, '').length >= 3;
  if (nombres.length >= 1 && nombres.length <= 3 && nombres.every((w, i) => esPalabraDeNombre(w) || esInicialFinal(w, i))
    && nombres.some((w) => w.replace(/[^\p{L}]/gu, '').length >= 2)) return 'persona';
  return 'nota';
}

/* «ANGLÉS» con «(GRACIELA)» en la línea de abajo es la forma normal de una celda de horario (asignatura y, debajo, su
   profesor): no está «partida» ni hay nada que dudar por tener dos líneas (horario real, 2026-12-07: las 33 filas salían
   por revisar solo por esto). Una celda de dos líneas sin paréntesis («Educación» / «física») sigue dudosa. */
export const esNombreConParentesis = (texto) => {
  const ls = String(texto ?? '').split('\n').map((l) => l.trim()).filter(Boolean);
  return ls.length >= 2 && !/^[([]/.test(ls[0]) && ls.slice(1).every((l) => /^\([^()]*\)$/.test(l));
};

/** Una opción de una celda: «MATES CCSS (PAULA)» → `{ texto, asignatura: 'MATES CCSS', parentesis: [{ texto: 'PAULA', tipo }] }`. */
function analizarOpcion(texto) {
  const parentesis = [];
  const asignatura = texto.replace(/\(([^)]*)\)?/g, (_, dentro) => { if (dentro.trim()) parentesis.push({ texto: dentro.trim(), tipo: tipoDeParentesis(dentro) }); return ' '; })
    .replace(/\s+/g, ' ').trim();
  return { texto: texto.trim(), asignatura, parentesis };
}

/**
 * Una celda → `{ original, lineas, opciones, alternativas }`.
 * · `lineas`: las líneas tal como venían (una celda de OCR o pegada puede tener varias).
 * · `opciones`: lo que hay, separado SOLO donde el propio documento lo separa: una barra «/» entre opciones, o varias
 *   líneas que traen cada una su asignatura con su paréntesis. Una línea suelta sin paréntesis debajo de otra (un nombre
 *   largo partido) no es otra opción.
 * · `alternativas`: hay más de una opción en la misma franja (optativas, grupos): NO son varias clases para la misma
 *   persona; la fila tiene que revisarse y nunca se convierte en varias actividades por su cuenta.
 */
export function analizarCelda(texto) {
  const original = String(texto ?? '').trim();
  const lineas = original.split('\n').map((l) => l.trim()).filter(Boolean);
  /* Las líneas que son solo un paréntesis («(PAULA)») van con la de arriba. */
  const piezas = [];
  for (const l of lineas) {
    if (/^\(.*\)?$/.test(l) && piezas.length) piezas[piezas.length - 1] += ` ${l}`; else piezas.push(l);
  }
  /* Varias líneas son opciones distintas si al menos dos traen su propio paréntesis (la forma «ASIGNATURA (PROFESOR)»
     de cada opción; el OCR puede estropear alguna línea, así que no se exige en todas). Si no, son un solo texto partido. */
  const conParentesis = piezas.filter((l) => /\([^)]*\)/.test(l)).length;
  const bloques = piezas.length > 1 && conParentesis >= 2 ? piezas : [piezas.join(' ')];
  const opciones = bloques
    .flatMap((b) => b.split(/\s*\/\s*(?![^(]*\))/))
    .map((x) => x.trim()).filter(Boolean)
    .map(analizarOpcion);
  /* Un paréntesis sin pareja («ECONOMÍA LOLES)») es señal de que el OCR se ha comido algo: se revisa. */
  const abiertos = (original.match(/[([]/g) || []).length; const cerrados = (original.match(/[)\]]/g) || []).length;
  return { original, lineas, opciones, alternativas: opciones.length > 1, incompleta: abiertos !== cerrados };
}

/* ── Paso 5 · la estructura de la tabla ─────────────────────────────────────────────────────────────────────────── */

/** ¿Los días van en la primera columna y las horas arriba? Entonces se gira la tabla (días arriba, horas a la izquierda). */
export function orientarTabla(tabla) {
  const t = lista(tabla).map((f) => lista(f).map((c) => String(c ?? '').trim()));
  if (!t.length) return { tabla: t, girada: false };
  const diasArriba = t[0].slice(1).filter((c) => interpretarDia(c) !== null).length;
  const diasIzquierda = t.slice(1).filter((f) => interpretarDia(f[0]) !== null).length;
  const horasArriba = t[0].slice(1).filter((c) => interpretarFranja(c)).length;
  if (diasArriba >= 2 || diasIzquierda < 2 || horasArriba < 1) return { tabla: t, girada: false };
  const ancho = Math.max(...t.map((f) => f.length));
  const girada = Array.from({ length: ancho }, (_, j) => t.map((f) => f[j] ?? ''));
  return { tabla: girada, girada: true };
}

/**
 * Tabla de horario → filas. La estructura primero: si los días van en la primera columna, se gira (`orientarTabla`).
 *
 *   tabla: [[esquina, 'Lunes', 'Dimarts', …], ['8:00-8:55 (8:00-8:45)', 'FRANCÉS (CRISTINA)', '', …], …]
 *   → { filas: [{ dia, inicio, fin, nombre, dudosos, origen, celda, franja }], columnasSinDia, girada }
 *
 * · Una celda vacía no es una actividad.
 * · Una columna cuya cabecera no es un día: sus celdas salen con `dia: null` y dudosas por el día (no se descartan).
 * · Una franja sin un intervalo claro: sin horas y dudosa por la hora. Con otro horario entre paréntesis: las horas del
 *   principal y dudosa (`hora_doble`), con los dos a la vista (`franja.texto`, `franja.alternativas`).
 * · Una celda con varias opciones (optativas): UNA fila, dudosa (`alternativas`), con `celda.opciones`; nunca se parte
 *   en varias actividades (serían falsas coincidencias entre ellas).
 * · Un recreo («PATI», «Recreo», «Break»): dudosa (`descanso`), para decidir si se quiere en el horario.
 * · `marcas` (de `cajasATabla`): dudas de la lectura por celda, `{ 'fila,columna': ['confianza'|'partida'] }`.
 * Nada se inventa ni se descarta en silencio: lo dudoso se corrige en la revisión (`docs/20` §8.4).
 */
export function interpretarCeldas(tabla, { marcas = {} } = {}) {
  const { tabla: t, girada } = orientarTabla(tabla);
  const marcasDe = (i, j) => {
    if (!esObjeto(marcas)) return [];
    /* Las marcas de `cajasATabla` van con la tabla sin girar. */
    return lista(girada ? marcas[`${j},${i}`] : marcas[`${i},${j}`]).filter((m) => typeof m === 'string');
  };
  if (!t.length) return { filas: [], columnasSinDia: [], girada, franjas: [], vacias: [], esquina: '' };
  const cabecera = t[0];
  const dias = cabecera.map((c, j) => (j === 0 ? null : interpretarDia(c)));
  const columnasSinDia = [];
  for (let j = 1; j < cabecera.length; j++) if (dias[j] === null) columnasSinDia.push(j);
  const filas = [];
  const franjas = [];
  const vacias = [];
  for (let i = 1; i < t.length; i++) {
    const textoFranja = t[i][0] || '';
    const franja = interpretarFranja(textoFranja);
    const filaDeDescanso = esDescanso(textoFranja.replace(/[\d:.,()\-–—h\s]+/g, ' '))
      || (t[i].slice(1).some(Boolean) && t[i].slice(1).filter(Boolean).every(esDescanso));
    /* La tabla, fila a fila, para los huecos entre franjas y las dos versiones (`analizarDocumento`). */
    if (franja) {
      franjas.push({
        inicio: franja.inicio, fin: franja.fin, paralela: franja.paralela, descanso: filaDeDescanso,
        dias: [...new Set(t[i].slice(1).map((c, k) => (c && dias[k + 1] ? dias[k + 1] : null)).filter(Boolean))],
      });
    }
    for (let j = 1; j < t[i].length; j++) {
      const texto = t[i][j];
      /* Una celda vacía de un día y una franja reconocidos es que no hay nada: se cuenta (para enseñarlo), nunca se
         convierte en una actividad ni en algo pendiente. */
      if (!texto) { if (franja && dias[j] && !filaDeDescanso) vacias.push({ dia: dias[j], inicio: franja.inicio, fin: franja.fin }); continue; }
      const celda = analizarCelda(texto);
      const dudosos = [];
      if (!franja) dudosos.push('hora');
      else if (franja.alternativas.length) dudosos.push('hora_doble');
      if (dias[j] == null) dudosos.push('dia');
      if (filaDeDescanso || esDescanso(texto)) dudosos.push('descanso');
      if (celda.incompleta) dudosos.push('confianza');
      if (celda.alternativas) dudosos.push('alternativas');
      else if (celda.lineas.length >= 3) dudosos.push('varias');
      else if (celda.lineas.length === 2 && !esNombreConParentesis(celda.original)) dudosos.push('partida');
      for (const m of marcasDe(i, j)) {
        if (m === 'partida' && (dudosos.includes('alternativas') || dudosos.includes('varias'))) continue;
        if (!dudosos.includes(m)) dudosos.push(m);
      }
      filas.push({
        dia: dias[j] ?? null,
        inicio: franja ? franja.inicio : '',
        fin: franja ? franja.fin : '',
        /* El nombre es el texto ORIGINAL de la celda, en una línea: no se traduce ni se recorta (con varias opciones, una
           barra entre ellas para que se lean por separado). */
        nombre: celda.alternativas ? celda.opciones.map((o) => o.texto).join(' / ') : celda.lineas.join(' '),
        dudosos,
        origen: girada ? { fila: j, columna: i } : { fila: i, columna: j },
        celda,
        franja: { texto: textoFranja, alternativas: franja ? franja.alternativas : [], paralela: franja ? franja.paralela : null },
      });
    }
  }
  /* Una palabra escrita de varias formas en el mismo documento («INFORMÁTICA» e «INFORMÀTICA»): el OCR confunde a veces
     un acento con otro, y aquí no se sabe cuál es el bueno; la fila se revisa, sin elegir por mayoría (2026-12-07,
     horario real: a una escala la mayoría estaba bien y a otra, mal). */
  const formas = new Map();
  for (const f of filas) for (const w of palabrasDeNombre(f.nombre)) {
    const k = sinAcentos(w).toUpperCase();
    if (!formas.has(k)) formas.set(k, new Set());
    formas.get(k).add(w.toUpperCase());
  }
  for (const f of filas) {
    const variantes = palabrasDeNombre(f.nombre).filter((w) => formas.get(sinAcentos(w).toUpperCase()).size > 1);
    if (variantes.length && !f.dudosos.includes('acentos')) {
      f.dudosos.push('acentos');
      f.formas = [...new Set(variantes.flatMap((w) => [...formas.get(sinAcentos(w).toUpperCase())]))];
    }
  }
  return { filas, columnasSinDia, girada, franjas, vacias, esquina: String(t[0][0] ?? '').trim() };
}

const palabrasDeNombre = (nombre) => String(nombre ?? '').split(/[^\p{L}·]+/u).filter((w) => w.replace(/·/g, '').length >= 3);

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

  /* Cabecera: la línea con dos días o más (días arriba). Si no la hay, la de dos franjas o más con días debajo, a la
     izquierda (días en filas): la tabla sale con los días en la primera columna y `interpretarCeldas` la gira. */
  let modo = 'dias';
  let iCab = conCeldas.findIndex((cs) => cs.filter((c) => interpretarDia(c.texto) !== null).length >= 2);
  if (iCab < 0) {
    iCab = conCeldas.findIndex((cs, i) => cs.filter((c) => interpretarFranja(c.texto)).length >= 2
      && conCeldas.slice(i + 1).filter((d) => d.length && interpretarDia(d[0].texto) !== null).length >= 2);
    modo = 'horas';
  }
  if (iCab < 0) return vacio;
  const esCabecera = modo === 'dias' ? (c) => interpretarDia(c.texto) !== null : (c) => !!interpretarFranja(c.texto);
  const esEtiqueta = modo === 'dias' ? (x) => !!interpretarFranja(x) : (x) => interpretarDia(x) !== null;
  const dias = conCeldas[iCab].filter(esCabecera);
  const anclas = dias.map((c) => c.cx);
  /* El límite de la columna de las franjas: entre el borde derecho de las franjas y el primer día. Con el borde del día
     solo, una celda centrada y más ancha que su cabecera («ECONOMIA (LOLES)») se salía a la izquierda y caía en la de las
     franjas (medido con el OCR de verdad, 2026-12-06). */
  const bordeFranjas = Math.max(0, ...conCeldas.slice(iCab + 1).flat().filter((c) => c.cx < anclas[0] && esEtiqueta(c.texto)).map((c) => c.x1));
  const limiteHoras = bordeFranjas > 0 && bordeFranjas < dias[0].x0 ? (bordeFranjas + dias[0].x0) / 2 : dias[0].x0;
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
  const juntar = (a, b) => (a ? `${a}\n${b}` : b);
  const filaDe = (cs) => {
    const fila = Array(ancho).fill('');
    const dudas = new Set();
    for (const c of cs) {
      const j = columnaDe(c);
      fila[j] = fila[j] ? `${fila[j]} ${c.texto}` : c.texto;
      if (c.dudosa) dudas.add(j);
    }
    return { fila, dudas };
  };
  const cuerpo = lineas.slice(iCab + 1).map((l, k) => ({ l, cs: conCeldas[iCab + 1 + k] }));
  /* Lo que va entre paréntesis debajo de una franja («(8:00-8:45)») es de esa franja, no una fila nueva. */
  const esSegundaLineaDeEtiqueta = (x) => /^[([]/.test(x) && !esEtiqueta(x);

  /* Filas. Cada línea con algo en la columna de las franjas (una franja, o algo ilegible que ocupa su sitio) abre una
     fila; lo que hay entre paréntesis debajo de una franja («(8:00-8:45)») es de esa franja. Una línea sin nada en esa
     columna es la continuación de una celda y va a la fila MÁS CERCANA en vertical, no siempre a la de arriba: con celdas
     de varias líneas la franja suele ir centrada, y las primeras líneas de la celda quedan ENCIMA de ella (horario real
     del 2026-12-06: «MATES CCSS (PAULA)» por encima de «8:00-8:55»). Si está más cerca de la cabecera que de la primera
     franja, se queda como fila propia (sin franja: se revisará), nunca se pierde. */
  const cyDe = (l) => (Math.min(...l.palabras.map((p) => p.y0)) + Math.max(...l.palabras.map((p) => p.y1))) / 2;
  const cyCab = cyDe(lineas[iCab]);
  const filasLeidas = []; // { arriba, abajo, lineas: [{ cy, fila, dudas }] }
  for (const { l, cs } of cuerpo) {
    const { fila, dudas } = filaDe(cs);
    const cy = cyDe(l);
    /* La última fila con franja, aunque entre medias haya líneas sueltas (el OCR intercala las celdas centradas). */
    const ultima = [...filasLeidas].reverse().find((f) => f.ancla);
    if (fila[0] && !(ultima && esSegundaLineaDeEtiqueta(fila[0]))) {
      filasLeidas.push({ arriba: cy, abajo: cy, ancla: true, lineas: [{ cy, fila, dudas }] });
    } else if (fila[0]) {
      ultima.abajo = cy; ultima.lineas.push({ cy, fila, dudas });
    } else {
      filasLeidas.push({ arriba: cy, abajo: cy, ancla: false, lineas: [{ cy, fila, dudas }] });
    }
  }
  /* Cada línea suelta, a la fila con franja más cercana (empate: la de arriba, como antes). */
  const conFranja = filasLeidas.filter((f) => f.ancla);
  const distancia = (f, cy) => (cy < f.arriba ? f.arriba - cy : cy > f.abajo ? cy - f.abajo : 0);
  const sueltas = filasLeidas.filter((f) => !f.ancla);
  const propias = [];
  for (const s of sueltas) {
    const cy = s.arriba;
    let mejor = null; let dist = Infinity;
    for (const f of conFranja) { const d = distancia(f, cy); if (d < dist || (d === dist && f.arriba < cy)) { dist = d; mejor = f; } }
    /* Fuera de la altura de su franja, colocarla es una deducción: su celda queda «partida» (se revisa). */
    if (mejor && dist <= Math.abs(cy - cyCab)) mejor.lineas.push(...s.lineas.map((ln) => ({ ...ln, deducida: dist > 0 }))); else propias.push(s);
  }
  const ordenadas = [...conFranja, ...propias].sort((x, y) => x.arriba - y.arriba);
  for (const f of ordenadas) {
    const fila = Array(ancho).fill('');
    const lineasPorCelda = Array(ancho).fill(0);
    const dudas = new Set();
    const deducidas = new Set();
    for (const ln of [...f.lineas].sort((x, y) => x.cy - y.cy)) {
      ln.fila.forEach((x, j) => { if (x) { fila[j] = juntar(fila[j], x); lineasPorCelda[j] += 1; if (ln.deducida) deducidas.add(j); } });
      ln.dudas.forEach((j) => dudas.add(j));
    }
    if (!fila.some(Boolean)) continue;
    tabla.push(fila);
    const i = tabla.length - 1;
    for (let j = 1; j < ancho; j++) if ((lineasPorCelda[j] > 1 && !esNombreConParentesis(fila[j])) || deducidas.has(j)) marcar(i, j, 'partida');
    for (const j of dudas) marcar(i, j, 'confianza');
  }
  /* Dónde está la columna de las franjas (o de los días, si van a la izquierda), por si hay que releerla sola. */
  const abajoCab = Math.max(...lineas[iCab].palabras.map((p) => p.y1));
  const region = { x0: 0, y0: abajoCab, x1: limiteHoras, y1: Math.max(...ps.map((p) => p.y1)) };
  /* Lo que va ENCIMA de la cabecera (un título: «Horario 1º ESO B», «Conservatori · 2n curs»): no entra en la tabla, pero
     se conserva para proponer el título y el contexto (`analizarDocumento`). */
  const encima = conCeldas.slice(0, iCab).map((cs) => cs.map((c) => c.texto).join(' ').trim()).filter(Boolean);
  return { tabla, marcas, cabecera: true, modo, region, encima };
}

/**
 * La columna de las franjas de una lectura, para releerla sola (D-I1, 2026-12-06): `{ x0, y0, x1, y1 }` en las
 * coordenadas de las palabras, con un poco de margen, o `null` sin tabla. En una foto real el OCR de la página entera
 * perdía una franja de dos líneas («20:00-20:55 / (20:00-20:45)») que, leída la columna sola, salía bien a todas las
 * escalas probadas.
 */
export function regionDeFranjas(palabras) {
  const t = cajasATabla(palabras);
  if (!t.cabecera || !t.region || !(t.region.x1 > 0) || !(t.region.y1 > t.region.y0)) return null;
  const m = 4;
  return { x0: 0, y0: Math.max(0, t.region.y0 - m), x1: t.region.x1 + m, y1: t.region.y1 + m };
}

/**
 * Las palabras de una lectura con las de `region` cambiadas por `nuevas` (una relectura de esa zona). De la relectura
 * solo entra lo que puede ser una etiqueta de fila (lleva cifras, como una franja, o es un día): el borde de la zona
 * corta letras de las celdas de al lado («LIT» de «LITERAT.UNIV») y no deben colarse en los nombres. Puro.
 */
export function sustituirRegion(palabras, region, nuevas) {
  if (!esObjeto(region)) return lista(palabras);
  const dentro = (p) => { const cx = (p.x0 + p.x1) / 2; const cy = (p.y0 + p.y1) / 2; return cx >= region.x0 && cx <= region.x1 && cy >= region.y0 && cy <= region.y1; };
  const etiqueta = (p) => /\d/.test(String(p.texto ?? '')) || interpretarDia(p.texto) !== null;
  return [...lista(palabras).filter((p) => !dentro(p)), ...lista(nuevas).filter((p) => dentro(p) && etiqueta(p))];
}

/**
 * Qué tal ha salido una lectura (para elegir entre dos escalas de la misma foto, D-I1): `{ cabecera, problemas, puntos }`.
 * `problemas` son las filas sin franja, sin día o con texto poco seguro; `puntos`, lo reconocido (días, filas con su
 * franja). Una lectura es mejor si tiene menos problemas y, a igualdad, más puntos (`mejorLectura`).
 */
export function puntuarLectura(palabras) {
  const t = cajasATabla(palabras);
  if (!t.cabecera) return { cabecera: false, problemas: Infinity, puntos: lista(palabras).length };
  const { filas } = interpretarCeldas(t.tabla, { marcas: t.marcas });
  const problemas = filas.filter((f) => f.dudosos.includes('hora') || f.dudosos.includes('dia') || f.dudosos.includes('confianza')).length;
  const puntos = (t.tabla[0].length - 1) * 5 + filas.filter((f) => !f.dudosos.includes('hora')).length * 2 + filas.length;
  return { cabecera: true, problemas, puntos };
}
export const mejorLectura = (a, b) => (!b ? a : !a ? b : (b.problemas < a.problemas || (b.problemas === a.problemas && b.puntos > a.puntos)) ? b : a);

/**
 * Otra escala que probar cuando la lectura ha salido con problemas: el tamaño original de la foto si no se ha leído ya
 * (±10 %), o un 35 % más grande, o un 25 % más pequeño. `null` si no queda ninguna razonable. Solo UNA lectura más.
 */
export function ladoAlternativo(leidos, ladoOriginal) {
  const ya = lista(leidos).filter((x) => x > 0);
  const nuevo = (x) => x >= 400 && x <= LADO_TOPE && ya.every((y) => Math.abs(x - y) > y * 0.1);
  const base = ya[ya.length - 1] || ladoOriginal;
  for (const c of [Math.round(ladoOriginal), Math.round(base * 1.35), Math.round(base * 0.75)]) if (nuevo(c)) return c;
  return null;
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

/* D-I7 y D-I8 (Josué, 2026-12-06) — lo que la revisión añade a la fila, al crear su actividad en el borrador:
   · `notas` (D-I7 b): las optativas NO elegidas de la celda, como texto en las notas del bloque. No son actividades ni
     bloques: no generan coincidencias.
   · `persona` (D-I8 b): el profesor, SOLO si Josué lo ha confirmado en la revisión (`confirmarProfesor`). Va al campo
     `persona` de la actividad (HT F2, ap. 11). Si esa actividad ya existía y tiene otro profesor, no se pisa: el
     profesor es de la actividad en todos sus días y horarios, y cambiarlo es cosa de la hoja de la actividad. */
/**
 * C-108 · La fila dice con QUÉ actividad va (`actividadId`: el Asistente, cuando hay varias del mismo nombre y Josué ha
 * elegido una). Las clases nuevas pasan a esa; si al crearlas se hizo una actividad que se queda sin clases, se quita (no
 * existía antes). Si la elegida ya no está o no se llama así, la fila no vale (nunca va con otra).
 */
function conActividadElegida(antes, r, fila) {
  const id = esObjeto(fila) ? fila.actividadId : null;
  if (!id || !r || r.error || !esObjeto(r.estado)) return r;
  const elegida = lista(r.estado.actividades).find((a) => a.id === id);
  if (!elegida || limpio(elegida.nombre) !== limpio(fila.nombre)) return { ...r, estado: normalizarHorarioTop(antes), error: TEXTOS_IMPORTACION.rechazo.borrador };
  const nuevos = new Set(lista(r.bloques).map((b) => b.id));
  const bloques = lista(r.estado.bloques).map((b) => (nuevos.has(b.id) && b.actividadId !== id ? normalizarBloque({ ...b, actividadId: id }) : b));
  const deAntes = new Set(lista(normalizarHorarioTop(antes).actividades).map((a) => a.id));
  const actividades = lista(r.estado.actividades).filter((a) => deAntes.has(a.id) || bloques.some((b) => b.actividadId === a.id));
  return { ...r, estado: { ...r.estado, actividades, bloques }, bloques: lista(r.bloques).map((b) => ({ ...b, actividadId: id })) };
}

function conExtrasDeFila(r, fila) {
  if (!r || r.error || !esObjeto(r.estado) || !esObjeto(fila)) return r;
  const propia = String(fila.persona ?? '').trim();
  /* C-102 — el profesor de la ASIGNATURA (el de la mayoría de sus clases) es el de la actividad; el de una clase que
     tiene otro (una excepción que Josué ha mantenido) va a las notas de ESA clase: nunca se pierde ni pisa a nadie. */
  const persona = String(fila.personaAsignatura ?? '').trim() || propia;
  /* D-I9 — con la temporada guardada en el horario, la otra hora va a la clase (`horasTemporada`) y no a las notas. */
  const horasTemporada = esObjeto(fila.horasTemporada) ? fila.horasTemporada : null;
  const ids = new Set(lista(r.bloques).map((b) => b.id));
  const actividadIds = new Set(lista(r.bloques).map((b) => b.actividadId));
  const e = r.estado;
  const actividades = persona
    ? lista(e.actividades).map((a) => (actividadIds.has(a.id) && !String(a.persona ?? '').trim() ? normalizarActividad({ ...a, persona }) : a))
    : e.actividades;
  const deLaActividad = lista(actividades).filter((a) => actividadIds.has(a.id)).map((a) => String(a.persona ?? '').trim());
  const excepcion = propia && deLaActividad.some((x) => x && x !== propia)
    ? `${String(fila.etiquetaPersona || 'Profesor/a')}: ${propia}` : '';
  const notas = [horasTemporada ? '' : fila.notasVersion, fila.notas, excepcion].map((x) => String(x ?? '').trim()).filter(Boolean).join('\n');
  if (!persona && !notas && !horasTemporada) return r;
  return {
    ...r,
    estado: {
      ...e,
      actividades,
      bloques: notas || horasTemporada
        ? lista(e.bloques).map((b) => (ids.has(b.id) ? normalizarBloque({
          ...b,
          ...(notas ? { notas: String(b.notas ?? '').trim() ? `${b.notas}\n${notas}` : notas } : {}),
          ...(horasTemporada ? { horasTemporada: { ...(esObjeto(b.horasTemporada) ? b.horasTemporada : {}), ...horasTemporada } } : {}),
        }) : b))
        : e.bloques,
    },
  };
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
    const op = (est) => conExtrasDeFila(conActividadElegida(est, anadirActividadEnDias(est, {
      horarioId: borrador.horarioId,
      dias: [n.dia],
      inicio: n.inicio,
      fin: n.fin,
      texto: n.nombre,
      asignaturas: [...lista(asignaturas), ...asignaturasDelBorrador(actual)],
      hoy,
    }), fila), fila);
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
export function prepararImportacion(filas = [], documento = null) {
  return {
    documento: esObjeto(documento) ? analizarDocumento(documento) : null,
    filas: lista(filas).filter(esObjeto).map((f, i) => ({
      id: `f${i + 1}`,
      dia: Number.isInteger(f.dia) ? f.dia : null,
      inicio: typeof f.inicio === 'string' ? f.inicio : '',
      fin: typeof f.fin === 'string' ? f.fin : '',
      nombre: String(f.nombre ?? ''),
      dudosos: lista(f.dudosos).filter((m) => typeof m === 'string'),
      origen: esObjeto(f.origen) ? f.origen : null,
      /* Lo leído, para enseñarlo en la revisión (nunca se guarda): la celda analizada y la franja tal como venía. */
      celda: esObjeto(f.celda) ? f.celda : null,
      franja: esObjeto(f.franja) ? f.franja : null,
      /* Las horas tal como se leyeron: si Josué las corrige, la otra hora de la franja ya no es segura (D-I9). */
      leidas: { inicio: typeof f.inicio === 'string' ? f.inicio : '', fin: typeof f.fin === 'string' ? f.fin : '' },
      /* Lo que decide Josué en la revisión (D-I7, D-I8): la opción elegida de la celda, las notas con las demás y el
         profesor confirmado. Vacíos hasta que él lo elija. */
      opcion: null,
      notas: '',
      persona: '',
      /* La otra hora de la franja, cuando Josué dice qué significa (`decidirVersiones`): va a las notas del bloque. */
      notasVersion: '',
      revisada: false,
      descartada: false,
      /* C-101 — las formas de una palabra que el documento escribe de varias maneras (duda `acentos`): solo para
         reconocer la misma pregunta; el texto leído no se cambia. */
      formas: lista(f.formas).filter((w) => typeof w === 'string'),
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

/* ── D-I7 · elegir la optativa propia; D-I8 · confirmar el profesor (Josué, 2026-12-06) ──────────────────────── */

export const TEXTOS_OPCIONES = Object.freeze({
  notas: 'Otras opciones en esta franja: ',
});

/** La opción de la celda a la que corresponde la fila: la elegida, o la única. `null` si hay varias sin elegir. */
export function opcionDeFila(f) {
  const ops = lista(f && f.celda && f.celda.opciones);
  if (!ops.length) return null;
  if (Number.isInteger(f.opcion) && ops[f.opcion]) return ops[f.opcion];
  return ops.length === 1 ? ops[0] : null;
}

/** Las notas con las opciones NO elegidas, tal como venían en el documento (nada se traduce ni se interpreta). */
export function notasDeAlternativas(celda, elegida) {
  const otras = lista(celda && celda.opciones).filter((_, i) => i !== elegida).map((o) => String(o.texto ?? '').trim()).filter(Boolean);
  return otras.length ? `${TEXTOS_OPCIONES.notas}${otras.join(' · ')}` : '';
}

/* Las dudas que resuelve elegir una opción: la de las opciones, y la de una celda de varias líneas (eran esas opciones).
   Las demás (la franja doble, el recreo, el día, el texto poco seguro) siguen pidiendo revisión. */
const DUDAS_DE_OPCIONES = new Set(['alternativas', 'varias', 'partida']);

/* ── C-101 · Una decisión, una pregunta (Josué, 2026-12-10) ───────────────────────────────────────────────────────

   La misma optativa o la misma asignatura con su profesor sale en varias franjas de la semana (cuatro sesiones de GREC /
   ECONOMIA, cinco de ANGLÉS (GRACIELA)…), y cada sesión es una fila. Antes cada fila hacía su pregunta y la respuesta
   cambiaba solo esa fila: se preguntaba lo mismo cuatro o cinco veces. Ahora la decisión es del GRUPO de filas que
   plantean exactamente la misma pregunta: se contesta una vez y se aplica a todas; cada fila sigue siendo su sesión, con
   su día, sus horas, su franja, sus notas y sus otras dudas (que siguen siendo suyas).

   · Qué es «la misma pregunta» (`claveDeOpciones`, `claveDeProfesor`): no el texto que se ve, sino lo analizado de la
     celda: cada opción con su asignatura y sus paréntesis, cada uno con su tipo (profesor o grupo) y su texto. Para el
     profesor, además, a quién se propone y cómo se llamaría la actividad. Con otras opciones, otro profesor, otro grupo
     o una letra distinta, es otra pregunta. Solo los espacios se normalizan, y una excepción (opción A de Josué,
     2026-12-10, el OPT4 del horario real): una palabra FUERA de los paréntesis que el propio motor ha marcado como
     escrita de varias formas en el documento (duda `acentos`, `formas` de la fila: «INFORMÀTICA» e «INFORMÁTICA») se
     compara sin acentos. Solo esas: otra letra, otra palabra o un profesor (dentro de los paréntesis) siguen siendo otra
     pregunta. El texto de cada sesión no se toca: conserva el suyo y su aviso de revisar el nombre.
   · Quién sigue al grupo (`sigueLaCelda`): la fila cuyo nombre es todavía el de la celda (o el de la opción elegida, o
     ese sin el profesor confirmado). Si Josué ha corregido una fila a mano, esa fila sale del grupo: lo que conteste en
     las demás no la toca, y la pregunta que le quede es solo suya.
   · Cambiar la respuesta (otra opción, o «Quitar» el profesor) vuelve a aplicarse a todo el grupo: ninguna sesión se
     queda con la respuesta vieja. */

const textoNormal = (t) => String(t ?? '').normalize('NFC').replace(/\s+/g, ' ').trim();

/* Para comparar (nunca para mostrar ni guardar): fuera de los paréntesis, cada palabra que el motor marcó como escrita de
   varias formas en el documento (`formas` de la fila, duda `acentos`) pasa a su forma sin acentos. Lo demás, igual. */
function comparable(t, formas = []) {
  const marcadas = new Set(lista(formas).map((w) => String(w).toUpperCase()));
  const texto = textoNormal(t);
  if (!marcadas.size) return texto;
  return texto.split(/(\([^)]*\)?)/).map((trozo, i) => (i % 2 === 1 ? trozo
    : trozo.replace(/[\p{L}·]+/gu, (w) => (marcadas.has(w.toUpperCase()) ? sinAcentos(w).toUpperCase() : w)))).join('');
}

/** Lo que identifica a una opción en una pregunta: su texto, su asignatura y sus paréntesis (tipo y texto). Con las
 *  `formas` de la fila, sus variantes de acentos ya marcadas se comparan sin acentos (fuera de los paréntesis). */
const firmaDeOpcion = (o, formas = []) => JSON.stringify([comparable(o && o.texto, formas), comparable(o && o.asignatura, formas),
  lista(o && o.parentesis).map((x) => [String(x && x.tipo), textoNormal(x && x.texto)])]);

const nombreDeLaCelda = (f) => lista(f && f.celda && f.celda.opciones).map((o) => o.texto).join(' / ');

/** ¿La fila sigue siendo lo de su celda (nadie la ha corregido a mano)? Solo esas comparten respuesta. */
export function sigueLaCelda(f) {
  if (!esObjeto(f) || !esObjeto(f.celda)) return false;
  const ops = lista(f.celda.opciones);
  const nombre = comparable(f.nombre, f.formas);
  if (!Number.isInteger(f.opcion)) return f.opcion == null && nombre === comparable(nombreDeLaCelda(f), f.formas);
  const o = ops[f.opcion];
  if (!o) return false;
  if (nombre === comparable(o.texto, f.formas)) return true;
  const p = profesorPropuesto(f);
  return !!(p && p.confirmado);
}

/** La clave de la pregunta «¿cuál es la tuya?» de una fila con varias opciones; `null` si no la plantea o si la fila se
 *  ha corregido a mano. Las opciones, sin importar en qué orden venían. */
export function claveDeOpciones(f) {
  if (!esObjeto(f) || !esObjeto(f.celda) || !f.celda.alternativas || !sigueLaCelda(f)) return null;
  const ops = lista(f.celda.opciones);
  return ops.length > 1 ? `opciones:${JSON.stringify(ops.map((o) => firmaDeOpcion(o, f.formas)).sort())}` : null;
}

/** La clave de la pregunta «¿X es tu profesor/a?» de una fila; `null` si no hay profesor que proponer. */
export function claveDeProfesor(f) {
  const p = profesorPropuesto(f);
  const o = opcionDeFila(f);
  if (!p || !o) return null;
  return `profesor:${JSON.stringify([firmaDeOpcion(o, f.formas), textoNormal(p.texto), comparable(p.nombre, f.formas)])}`;
}

/* La fila con la opción k elegida (D-I7 b). */
function conOpcion(f, k) {
  const ops = lista(f.celda && f.celda.opciones);
  const dudosos = f.dudosos.filter((m) => !DUDAS_DE_OPCIONES.has(m));
  const sig = {
    ...f,
    opcion: k,
    nombre: aplicarOrtografia(String(ops[k].texto ?? '').trim(), f.ortografia, f.formas),
    notas: notasDeAlternativas(f.celda, k),
    persona: '',
    personaPropia: false,
    dudosos,
  };
  /* C-102 — con las dudas que siguen valiendo: la de los acentos, solo si el nombre elegido tiene esa palabra. */
  return { ...sig, revisada: f.revisada || dudasDeFila(sig).length === 0 };
}

/**
 * «Es la mía» (D-I7 b): la fila pasa a ser esa opción. Su nombre, el texto de la opción tal cual; las demás, a sus
 * notas (`notasDeAlternativas`), sin convertirlas en actividades. El profesor no se toca aquí: se confirma aparte.
 * Resuelve solo las dudas de las opciones; si quedan otras, la fila sigue por revisar.
 * C-101 — y lo mismo en todas las filas que plantean la misma pregunta (`claveDeOpciones`): en cada una, su opción con
 * la misma firma. Cada fila conserva su día, sus horas y sus otras dudas.
 */
export function elegirOpcion(preparada, id, k) {
  const filas = lista(preparada && preparada.filas);
  const base = filas.find((f) => f.id === id);
  const ops = lista(base && base.celda && base.celda.opciones);
  if (!base || !Number.isInteger(k) || !ops[k]) return { ...preparada, filas };
  const clave = claveDeOpciones(base);
  const firma = firmaDeOpcion(ops[k], base.formas);
  return {
    ...preparada,
    filas: filas.map((f) => {
      if (f.id === id) return conOpcion(f, k);
      if (!clave || claveDeOpciones(f) !== clave) return f;
      const kk = lista(f.celda.opciones).findIndex((o) => firmaDeOpcion(o, f.formas) === firma);
      return kk >= 0 ? conOpcion(f, kk) : f;
    }),
  };
}

/**
 * El profesor que se puede proponer para la fila (D-I8 b): el paréntesis de su opción que parece una persona, si es
 * UNO solo. `{ texto, nombre, confirmado }`: `nombre` es cómo se llamaría la actividad sin ese paréntesis (los demás
 * paréntesis, un grupo por ejemplo, se quedan). `null` si no hay ninguno claro, o si Josué ya ha cambiado el nombre.
 */
export function profesorPropuesto(f) {
  const o = opcionDeFila(f);
  if (!o) return null;
  const personas = lista(o.parentesis).filter((p) => p.tipo === 'persona');
  if (personas.length !== 1) return null;
  const texto = personas[0].texto;
  const sinProfesor = (t) => String(t ?? '').replace(/\(([^)]*)\)?/g, (m, d) => (d.trim() === texto ? ' ' : m)).replace(/\s+/g, ' ').trim();
  const nombre = sinProfesor(o.texto);
  if (!nombre) return null;
  /* C-102 — «igual» admite la ortografía que Josué eligió para una palabra marcada (`elegirOrtografia`): el nombre de
     la actividad es el de la fila (con esa ortografía), no el de la celda. */
  const igual = (a, b) => comparable(a, f.formas) === comparable(b, f.formas);
  if (f.persona === texto && igual(f.nombre, nombre)) return { texto, nombre: String(f.nombre ?? '').trim(), confirmado: true };
  if (!f.persona && igual(f.nombre, o.texto)) return { texto, nombre: sinProfesor(f.nombre), confirmado: false };
  return null;
}

/** «Sí, es mi profesor/a»: el paréntesis sale del nombre y va a `persona`. Solo con la confirmación de Josué.
 *  C-101 — en todas las filas con la misma pregunta (`claveDeProfesor`) que aún no lo tienen confirmado. */
export function confirmarProfesor(preparada, id) {
  const filas = lista(preparada && preparada.filas);
  const base = filas.find((f) => f.id === id);
  const clave = base ? claveDeProfesor(base) : null;
  return {
    ...preparada,
    filas: filas.map((f) => {
      if (f.id !== id && (!clave || claveDeProfesor(f) !== clave)) return f;
      const p = profesorPropuesto(f);
      return p && !p.confirmado ? { ...f, nombre: p.nombre, persona: p.texto } : f;
    }),
  };
}

/** «Quitar»: deja de guardarse el profesor; si el nombre no se ha tocado, vuelve a ser el del documento.
 *  C-101 — en todas las filas de la misma pregunta que lo tenían confirmado: ninguna se queda con la respuesta vieja. */
export function quitarProfesor(preparada, id) {
  const filas = lista(preparada && preparada.filas);
  const base = filas.find((f) => f.id === id);
  const clave = base ? claveDeProfesor(base) : null;
  return {
    ...preparada,
    filas: filas.map((f) => {
      if ((f.id !== id && (!clave || claveDeProfesor(f) !== clave)) || !f.persona) return f;
      const p = profesorPropuesto(f);
      const o = opcionDeFila(f);
      return { ...f, persona: '', personaPropia: false, nombre: p && p.confirmado && o ? aplicarOrtografia(String(o.texto ?? '').trim(), f.ortografia, f.formas) : f.nombre };
    }),
  };
}

/**
 * C-101 — las decisiones de las filas, una por grupo: `Map` del id de cada fila → `[{ tipo, clave, resuelta, principal,
 * ids }]` (`tipo`: 'opciones' | 'profesor'). Abiertas (`resuelta: false`): lo que falta por contestar. Resueltas: lo ya
 * contestado y que se puede cambiar o quitar, también una sola vez. `principal` es la fila donde se pregunta (o se
 * cambia): la primera de `filas`, en ese orden; `ids`, todas las del grupo, también ella. Las filas descartadas no
 * preguntan. Una fila corregida a mano pregunta lo suyo, sola (y lo que ya contestó a mano no se agrupa).
 */
export function preguntasCompartidas(filas = []) {
  const grupos = new Map();
  const porFila = new Map();
  for (const f of lista(filas)) {
    if (!esObjeto(f) || f.descartada || f.estado === 'descartada') continue;
    const deLaFila = [];
    const p = profesorPropuesto(f);
    if (f.celda && f.celda.alternativas && f.opcion == null) deLaFila.push(['opciones', claveDeOpciones(f) || `sola:opciones:${f.id}`, false]);
    else if (Number.isInteger(f.opcion) && claveDeOpciones(f)) deLaFila.push(['opciones', claveDeOpciones(f), true]);
    if (p && !p.confirmado) deLaFila.push(['profesor', claveDeProfesor(f) || `sola:profesor:${f.id}`, false]);
    else if (p && p.confirmado && f.persona && claveDeProfesor(f)) deLaFila.push(['profesor', claveDeProfesor(f), true]);
    for (const [tipo, clave, resuelta] of deLaFila) {
      const k = `${resuelta ? 'resuelta' : 'abierta'}|${clave}`;
      if (!grupos.has(k)) grupos.set(k, { tipo, clave, resuelta, principal: f.id, ids: [] });
      grupos.get(k).ids.push(f.id);
      if (!porFila.has(f.id)) porFila.set(f.id, []);
      porFila.get(f.id).push(grupos.get(k));
    }
  }
  return porFila;
}

/* ── C-102 · Asignaturas y profesores agrupados (Josué, 2026-12-10) ───────────────────────────────────────────────

   Antes, cada decisión colgaba de las filas (sesiones): la misma asignatura con su profesor se confirmaba una vez por
   grupo de celdas idénticas (11 veces en el horario real 1HCS), una palabra con dos acentos pedía «Está bien» en cada
   sesión aunque ya no estuviera en su nombre, y una asignatura con dos profesores perdía al segundo sin avisar.

   Ahora hay dos niveles, sin una segunda fuente de verdad:
   · SESIÓN = cada fila de la importación (día, horas, franja, texto leído, notas, sus dudas). No se fusiona ni se borra.
   · ASIGNATURA = el grupo DERIVADO de las sesiones que nombran lo mismo (`asignaturasDeImportacion`). No se guarda: se
     calcula cada vez. En el horario guardado, la asignatura es la actividad (y Estudios se enlaza por `asignaturaId`).
   Su identidad estable dentro de la importación es `asig:<clave>`, la clave de comparación de su nombre sin el profesor:
   espacios normalizados, sin mayúsculas, y SIN acentos solo en las palabras que el propio motor marcó como escritas de
   varias formas en el documento (C-101, opción A). Otra letra, otra palabra o un grupo distinto son otra asignatura.
   Una abreviatura reconocible (una palabra que acaba en punto, de 4 letras o más, que empieza como la palabra completa
   de UNA sola asignatura con todo lo demás igual: «MATEMAT.» y «MATEMÀTIQUES») se agrupa y se enseña, y se puede
   separar. El profesor nunca agrupa: solo es una señal de la tarjeta.

   Decisiones que quedan (una por asunto, nunca una por sesión): la optativa de cada grupo de celdas (C-101), la
   ortografía de una palabra escrita de varias formas (una vez por palabra), guardar los profesores reconocidos (una vez
   para todo el documento, D-I8 b) y, si una asignatura tiene profesores distintos, una incidencia por asignatura. */

/* Lo que una sesión nombra, sin el profesor propuesto o confirmado: el nombre de su asignatura. */
function baseDeFila(f) {
  const p = profesorPropuesto(f);
  return textoNormal(p ? p.nombre : f && f.nombre);
}

const claveDeTexto = (t, formas) => comparable(t, formas).toLowerCase();
const clavePersona = (t) => textoNormal(t).toUpperCase();

/* Las palabras marcadas (duda `acentos`) por su forma sin acentos: `INFORMATICA` → las formas del documento. */
function variantesDeFila(f) {
  const m = new Map();
  for (const w of lista(f && f.formas)) {
    const k = sinAcentos(w).toUpperCase();
    if (!m.has(k)) m.set(k, new Set());
    m.get(k).add(String(w).toUpperCase());
  }
  return m;
}

/* La forma elegida con la caja de la palabra leída («Informàtica» + «INFORMÁTICA» → «Informática»). */
function conCajaDe(leida, elegida) {
  if (leida === leida.toUpperCase()) return elegida.toUpperCase();
  const a = [...leida];
  const b = [...elegida];
  if (a.length !== b.length) return elegida;
  return b.map((c, i) => (a[i] === a[i].toLowerCase() ? c.toLowerCase() : c.toUpperCase())).join('');
}

/** C-102 — el texto con la ortografía que Josué eligió para cada palabra marcada (`{ INFORMATICA: 'INFORMÁTICA' }`).
 *  Solo fuera de los paréntesis y solo las palabras que el motor marcó: nada más se toca. Sin elección, igual. */
export function aplicarOrtografia(texto, ortografia, formas) {
  const t = String(texto ?? '');
  if (!esObjeto(ortografia) || !Object.keys(ortografia).length) return t;
  const marcadas = new Set(lista(formas).map((w) => String(w).toUpperCase()));
  return t.split(/(\([^)]*\)?)/).map((trozo, i) => (i % 2 === 1 ? trozo
    : trozo.replace(/[\p{L}·]+/gu, (w) => {
      const k = sinAcentos(w).toUpperCase();
      return marcadas.has(w.toUpperCase()) && typeof ortografia[k] === 'string' ? conCajaDe(w, ortografia[k]) : w;
    }))).join('');
}

/* Las palabras marcadas que siguen en el nombre de la sesión: `{ fuera: [claves sin elegir], dentro: bool }`. */
function variantesEnElNombre(f) {
  const v = variantesDeFila(f);
  const fuera = new Set();
  let dentro = false;
  if (!v.size) return { fuera: [], dentro };
  String(f.nombre ?? '').split(/(\([^)]*\)?)/).forEach((trozo, i) => {
    for (const w of trozo.match(/[\p{L}·]+/gu) || []) {
      const k = sinAcentos(w).toUpperCase();
      if (!v.has(k)) continue;
      if (i % 2 === 1) dentro = true;
      else if (!(esObjeto(f.ortografia) && typeof f.ortografia[k] === 'string')) fuera.add(k);
    }
  });
  return { fuera: [...fuera], dentro };
}

/**
 * C-102 — las dudas que SIGUEN valiendo en la sesión. Todas las leídas, salvo la de los acentos cuando la palabra
 * escrita de varias formas ya no está en su nombre (se eligió otra optativa) o Josué ya eligió su ortografía. Antes
 * esa duda no se recalculaba y pedía «Está bien» en sesiones que ya no la tenían (4 en el horario real 1HCS).
 */
export function dudasDeFila(f) {
  const leidas = lista(f && f.dudosos);
  /* Josué ha puesto el nombre de su asignatura (`renombrarAsignatura`): las dudas del nombre están contestadas. */
  const d = f && f.nombreRevisado ? leidas.filter((m) => !DUDAS_DEL_NOMBRE.has(m)) : leidas;
  if (!d.includes('acentos')) return d;
  const { fuera, dentro } = variantesEnElNombre(f);
  return fuera.length || dentro ? d : d.filter((m) => m !== 'acentos');
}

const DUDAS_DEL_NOMBRE = new Set(['nombre', 'acentos', 'confianza']);

/* Pendiente de elegir su optativa: todavía no es ninguna asignatura. */
const sinOptativa = (f) => !!(f && f.celda && f.celda.alternativas && f.opcion == null);
const cuenta = (f) => esObjeto(f) && !f.descartada && f.estado !== 'descartada';

/* El profesor de una sesión: el guardado (`persona`) o el propuesto por su paréntesis. */
function profesorDeFila(f) {
  if (String(f.persona ?? '').trim()) return { texto: textoNormal(f.persona), confirmado: true };
  if (f.sinProfesor) return null;
  const p = profesorPropuesto(f);
  return p ? { texto: textoNormal(p.texto), confirmado: false } : null;
}

const palabras = (t) => textoNormal(t).split(' ').filter(Boolean);
const llano = (w) => sinAcentos(w).toUpperCase().replace(/\.$/, '');

/* ¿`corta` es la abreviatura de `larga`? Mismo número de palabras; cada una igual (sin acentos ni mayúsculas) o
   abreviada (acaba en punto, 4 letras o más, y la larga empieza por ella). Al menos una abreviada. */
function esAbreviaturaDe(corta, larga) {
  const a = palabras(corta);
  const b = palabras(larga);
  if (!a.length || a.length !== b.length) return false;
  let alguna = false;
  for (let i = 0; i < a.length; i += 1) {
    if (llano(a[i]) === llano(b[i]) && !/\.$/.test(b[i])) continue;
    const abreviada = /\.$/.test(a[i]) && llano(a[i]).replace(/[^\p{L}]/gu, '').length >= 4 && !/\.$/.test(b[i]);
    if (!abreviada || !llano(b[i]).startsWith(llano(a[i])) || llano(b[i]) === llano(a[i])) return false;
    alguna = true;
  }
  return alguna;
}

const mayoritario = (valores) => {
  const n = new Map();
  for (const v of valores) n.set(v, (n.get(v) || 0) + 1);
  let mejor = null;
  for (const [v, c] of n) if (mejor === null || c > n.get(mejor)) mejor = v;
  return mejor;
};

/**
 * C-102 — las asignaturas de la importación, derivadas de sus sesiones (no se guardan):
 *
 *   asignaturasDeImportacion(filas, { separadas, asignaturas, etiqueta })
 *   → [{ id: 'asig:<clave>', nombre, variantes: [textos], sesiones: [ids], abreviaturas: [{ texto, sesiones }],
 *        profesores: [{ texto, sesiones, confirmado }], profesor, excepciones: [ids], contradiccion, pendientes: [ids],
 *        enEstudios: { id, nombre } | null }]
 *
 * · Sesiones descartadas o con la optativa sin elegir no entran (todavía no son ninguna asignatura).
 * · `profesor`: el de la mayoría de las sesiones que lo tienen; `excepciones`, las que tienen OTRO guardado.
 * · `contradiccion`: hay más de un profesor y alguna sesión sin guardar (una sola incidencia por asignatura).
 * · `pendientes`: sesiones con el profesor reconocido sin guardar.
 * · `separadas`: ids de asignaturas abreviadas que Josué separó («Separar»): esas no se agrupan.
 * · `enEstudios`: la asignatura de Estudios con ese nombre, si existe (para no duplicarla).
 */
export function asignaturasDeImportacion(filas = [], { separadas = [], asignaturas = [], nombres = {} } = {}) {
  const grupos = new Map();
  for (const f of lista(filas)) {
    if (!cuenta(f) || sinOptativa(f)) continue;
    const base = baseDeFila(f);
    if (!base) continue;
    const id = `asig:${claveDeTexto(base, f.formas)}`;
    if (!grupos.has(id)) grupos.set(id, { id, filas: [] });
    grupos.get(id).filas.push({ f, base });
  }
  /* Las abreviaturas: a la ÚNICA asignatura cuyo nombre completan, si Josué no las separó. */
  const separar = new Set(lista(separadas));
  const destinoDe = new Map();
  for (const g of grupos.values()) {
    if (separar.has(g.id)) continue;
    const base = g.filas[0].base;
    const posibles = [...grupos.values()].filter((o) => o !== g && o.filas.some((x) => esAbreviaturaDe(base, x.base)));
    if (posibles.length === 1) destinoDe.set(g.id, posibles[0].id);
  }
  const unidas = new Map();
  for (const g of grupos.values()) {
    let d = g.id;
    if (destinoDe.has(d) && !destinoDe.has(destinoDe.get(d))) d = destinoDe.get(d);
    if (!unidas.has(d)) unidas.set(d, { id: d, filas: [], abreviadas: [] });
    const u = unidas.get(d);
    if (d === g.id) u.filas.unshift(...g.filas.map((x) => ({ ...x, abreviada: false })));
    else {
      u.filas.push(...g.filas.map((x) => ({ ...x, abreviada: true })));
      u.abreviadas.push({ id: g.id, texto: g.filas[0].base, sesiones: g.filas.map((x) => x.f.id) });
    }
  }
  return [...unidas.values()].map((u) => {
    const completas = u.filas.filter((x) => !x.abreviada);
    const leido = mayoritario((completas.length ? completas : u.filas).map((x) => x.base));
    const puesto = esObjeto(nombres) && typeof nombres[u.id] === 'string' ? textoNormal(nombres[u.id]) : '';
    const nombre = puesto || leido;
    const profes = new Map();
    for (const { f } of u.filas) {
      const p = profesorDeFila(f);
      if (!p) continue;
      const k = clavePersona(p.texto);
      if (!profes.has(k)) profes.set(k, { texto: p.texto, sesiones: [], confirmado: true });
      const e = profes.get(k);
      e.sesiones.push(f.id);
      if (!p.confirmado) e.confirmado = false;
    }
    const profesores = [...profes.values()].sort((a, b) => b.sesiones.length - a.sesiones.length);
    const guardados = u.filas.filter((x) => String(x.f.persona ?? '').trim() && !x.f.personaPropia).map((x) => clavePersona(x.f.persona));
    const kPrincipal = mayoritario(guardados.length ? guardados : profesores.map((p) => clavePersona(p.texto)));
    const principal = profesores.find((p) => clavePersona(p.texto) === kPrincipal) || null;
    const pendientes = u.filas.filter((x) => { const p = profesorDeFila(x.f); return p && !p.confirmado; }).map((x) => x.f.id);
    return {
      id: u.id,
      nombre,
      leido,
      renombrada: !!puesto && puesto !== leido,
      variantes: [...new Set(u.filas.map((x) => x.base))],
      sesiones: u.filas.map((x) => x.f.id),
      abreviaturas: u.abreviadas,
      profesores,
      profesor: principal ? principal.texto : '',
      excepciones: principal ? u.filas.filter((x) => String(x.f.persona ?? '').trim() && clavePersona(x.f.persona) !== clavePersona(principal.texto)).map((x) => x.f.id) : [],
      contradiccion: profesores.length > 1 && pendientes.length > 0,
      pendientes,
      enEstudios: buscarAsignaturaDelCatalogo(nombre, asignaturas) ? (({ id, nombre: n }) => ({ id, nombre: n }))(buscarAsignaturaDelCatalogo(nombre, asignaturas)) : null,
    };
  });
}

/** C-102 — las opciones de agrupación que Josué ha tocado en esta importación (abreviaturas separadas, nombres puestos). */
export const opcionesDeAsignaturas = (preparada) => ({
  separadas: lista(preparada && preparada.separadas),
  nombres: esObjeto(preparada && preparada.nombres) ? preparada.nombres : {},
});

const asignaturaDe = (preparada, asigId) => asignaturasDeImportacion(lista(preparada && preparada.filas), opcionesDeAsignaturas(preparada))
  .find((a) => a.id === asigId) || null;

/* La sesión con el profesor `texto` guardado (su nombre, el de la asignatura sin el paréntesis del profesor). */
function conProfesor(f, texto, propia = false) {
  const t = textoNormal(texto);
  if (!t) return sinProfesorEn(f);
  return { ...f, nombre: baseDeFila(f), persona: t, personaPropia: !!propia, sinProfesor: false };
}

/* La sesión sin profesor guardado: si su nombre es el del documento sin el paréntesis, vuelve al del documento
   (el paréntesis no se pierde), y no se vuelve a proponer. */
function sinProfesorEn(f) {
  const o = opcionDeFila(f);
  const doc = o ? aplicarOrtografia(String(o.texto ?? '').trim(), f.ortografia, f.formas) : '';
  const libre = { ...f, persona: '', personaPropia: false };
  const p = o ? profesorPropuesto({ ...libre, nombre: doc }) : null;
  const vuelve = p && claveDeTexto(p.nombre, f.formas) === claveDeTexto(baseDeFila(f), f.formas);
  return { ...libre, nombre: vuelve ? doc : f.nombre, sinProfesor: !!vuelve };
}

const conFilas = (preparada, fn) => ({ ...preparada, filas: lista(preparada && preparada.filas).map(fn) });

/**
 * C-102 — «Guardar los profesores» (D-I8 b, UNA confirmación para todo el documento): en cada asignatura con UN solo
 * profesor reconocido, sus sesiones lo guardan. Las asignaturas con profesores distintos no se tocan: son su incidencia.
 */
export function guardarProfesores(preparada) {
  const asigs = asignaturasDeImportacion(lista(preparada && preparada.filas), opcionesDeAsignaturas(preparada));
  const de = new Map();
  for (const a of asigs) if (a.profesores.length === 1 && a.pendientes.length) for (const id of a.sesiones) de.set(id, a.profesores[0].texto);
  return conFilas(preparada, (f) => {
    if (!de.has(f.id) || String(f.persona ?? '').trim()) return f;
    const p = profesorDeFila(f);
    return p && !p.confirmado ? conProfesor(f, p.texto) : f;
  });
}

/**
 * C-102 — la incidencia de una asignatura con profesores distintos (David en tres sesiones, Carlos en una):
 * · `{ todas: 'DAVID' }`: todas sus sesiones con ese profesor (lo leído sigue en el texto original);
 * · `'cada'`: cada sesión con el suyo; el de la mayoría es el de la asignatura y los demás quedan como excepción de su
 *   sesión (en sus notas al importar, nunca se pierden).
 */
export function resolverProfesores(preparada, asigId, decision) {
  const a = asignaturaDe(preparada, asigId);
  if (!a) return preparada;
  const ids = new Set(a.sesiones);
  if (decision === 'cada') {
    const principal = clavePersona(a.profesor);
    return conFilas(preparada, (f) => {
      if (!ids.has(f.id)) return f;
      const p = profesorDeFila(f);
      return p ? conProfesor(f, p.texto, clavePersona(p.texto) !== principal) : f;
    });
  }
  const texto = esObjeto(decision) ? textoNormal(decision.todas) : '';
  if (!texto) return preparada;
  return conFilas(preparada, (f) => (ids.has(f.id) ? conProfesor(f, texto) : f));
}

/**
 * C-102 — cambiar el profesor desde la tarjeta de la asignatura: todas sus sesiones, MENOS las que tienen un profesor
 * propio (excepciones), que se conservan; `texto` vacío lo quita. Devuelve la importación y cuántas excepciones quedan.
 */
export function cambiarProfesorDeAsignatura(preparada, asigId, texto) {
  const a = asignaturaDe(preparada, asigId);
  if (!a) return { preparada, conservadas: [] };
  const ids = new Set(a.sesiones);
  const conservadas = lista(preparada.filas).filter((f) => ids.has(f.id) && f.personaPropia).map((f) => f.id);
  return {
    preparada: conFilas(preparada, (f) => (!ids.has(f.id) || f.personaPropia ? f : conProfesor(f, texto))),
    conservadas,
  };
}

/** C-102 — el profesor de UNA sesión (una excepción a la asignatura); `texto` vacío vuelve a seguir a la asignatura. */
export function cambiarProfesorDeSesion(preparada, id, texto) {
  return conFilas(preparada, (f) => {
    if (f.id !== id) return f;
    if (textoNormal(texto)) return conProfesor(f, texto, true);
    return { ...sinProfesorEn(f), sinProfesor: false };
  });
}

/** C-102 — las palabras escritas de varias formas que siguen pendientes, una pregunta por palabra:
 *  `[{ clave, formas: [...], sesiones: [ids] }]`. Solo las de sesiones que ya son una asignatura. */
export function ortografiasPendientes(filas = []) {
  const m = new Map();
  for (const f of lista(filas)) {
    if (!cuenta(f) || sinOptativa(f) || f.revisada || f.nombreRevisado) continue;
    const v = variantesDeFila(f);
    for (const k of variantesEnElNombre(f).fuera) {
      if (!m.has(k)) m.set(k, { clave: k, formas: new Set(), sesiones: [] });
      for (const w of v.get(k)) m.get(k).formas.add(w);
      m.get(k).sesiones.push(f.id);
    }
  }
  return [...m.values()].map((x) => ({ ...x, formas: [...x.formas].sort() }));
}

/** C-102 — Josué elige cómo se escribe una palabra marcada: en TODAS las sesiones que la tienen (también las de una
 *  optativa aún sin elegir, para cuando la elija). Lo leído sigue en el texto original de cada sesión. */
export function elegirOrtografia(preparada, clave, forma) {
  const k = String(clave ?? '').toUpperCase();
  const w = String(forma ?? '').toUpperCase();
  if (!k || sinAcentos(w).toUpperCase() !== k) return preparada;
  return conFilas(preparada, (f) => {
    const v = variantesDeFila(f);
    if (!v.has(k) || !v.get(k).has(w)) return f;
    const ortografia = { ...(esObjeto(f.ortografia) ? f.ortografia : {}), [k]: w };
    return { ...f, ortografia, nombre: aplicarOrtografia(f.nombre, ortografia, f.formas) };
  });
}

/**
 * C-102 — poner nombre a una asignatura: vale para TODAS sus sesiones (cada una conserva su texto original y su
 * profesor) y contesta las dudas de su nombre. Vacío vuelve al nombre leído.
 */
export function renombrarAsignatura(preparada, asigId, nombre) {
  const a = asignaturaDe(preparada, asigId);
  if (!a) return preparada;
  const t = textoNormal(nombre);
  const nombres = { ...opcionesDeAsignaturas(preparada).nombres };
  if (t) nombres[asigId] = t; else delete nombres[asigId];
  const ids = new Set(a.sesiones);
  return { ...conFilas(preparada, (f) => (ids.has(f.id) ? { ...f, nombreRevisado: !!t } : f)), nombres };
}

/** C-102 — «Separar» una abreviatura de la asignatura a la que se agrupó (o volver a agruparla). */
export function separarAsignatura(preparada, asigId, separar = true) {
  const s = new Set(lista(preparada && preparada.separadas));
  if (separar) s.add(asigId); else s.delete(asigId);
  return { ...preparada, separadas: [...s] };
}

/**
 * C-102 — lo que cada sesión lleva al borrador por su asignatura: el nombre de la asignatura (la abreviatura agrupada
 * pasa a llamarse como ella; una sesión sin profesor guardado conserva el suyo), el profesor de la asignatura
 * (`personaAsignatura`) y cómo se llama esa persona en este horario (`etiquetaPersona`, para la nota de una excepción).
 */
export function paraImportar(preparada, { asignaturas = [] } = {}) {
  const asigs = asignaturasDeImportacion(lista(preparada && preparada.filas), { ...opcionesDeAsignaturas(preparada), asignaturas });
  const de = new Map();
  for (const a of asigs) for (const id of a.sesiones) de.set(id, a);
  const d = preparada && preparada.documento;
  const c = d ? contextoHorario(d.contexto) : null;
  const etiqueta = c ? c.persona.charAt(0).toUpperCase() + c.persona.slice(1) : 'Profesor/a';
  return (f) => {
    const a = de.get(f.id);
    if (!a) return f;
    const p = profesorDeFila(f);
    const suNombre = !p || p.confirmado;
    const principal = lista(preparada.filas).some((x) => a.sesiones.includes(x.id) && String(x.persona ?? '').trim() && clavePersona(x.persona) === clavePersona(a.profesor));
    /* Sin el profesor guardado, la sesión conserva su paréntesis (D-I8 b), también con el nombre que puso Josué. */
    const propio = !suNombre && a.renombrada ? `${a.nombre} (${p.texto})` : f.nombre;
    return {
      ...f,
      nombre: suNombre ? a.nombre : propio,
      personaAsignatura: principal ? a.profesor : '',
      etiquetaPersona: etiqueta,
    };
  };
}

/**
 * C-102 — lo que de verdad queda por decidir, para el resumen (una entrada por asunto, nunca por sesión):
 *   { optativas, ortografia, profesores: { asignaturas, sesiones }, contradicciones, total }
 * `filas` son las de la revisión (con `estado`) o las de la importación.
 */
export function decisionesPendientes(filas = [], { separadas = [], nombres = {} } = {}) {
  const fs = lista(filas).filter(cuenta);
  const optativas = new Set();
  for (const f of fs) if (sinOptativa(f)) optativas.add(claveDeOpciones(f) || `sola:${f.id}`);
  const asigs = asignaturasDeImportacion(fs, { separadas, nombres });
  const profes = asigs.filter((a) => a.profesores.length === 1 && a.pendientes.length);
  const contradicciones = asigs.filter((a) => a.contradiccion);
  const ortografia = ortografiasPendientes(fs);
  return {
    optativas: optativas.size,
    ortografia: ortografia.length,
    profesores: { asignaturas: profes.length, sesiones: profes.reduce((n, a) => n + a.pendientes.length, 0) },
    contradicciones: contradicciones.length,
    total: optativas.size + ortografia.length + (profes.length ? 1 : 0) + contradicciones.length,
  };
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
const porRevisar = (f) => dudasDeFila(f).length > 0 && !f.revisada;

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
  /* D-I9, D-I10, D-I11 — se comprueba (N-1 incluido) sobre el horario tal como quedaría: con sus temporadas, sus
     descansos y las horas de septiembre y junio de cada clase. */
  const destino = destinoDeImportacion(borrador, preparada);
  const extra = paraImportar(preparada, { asignaturas });
  const r = importarFilasEnBorrador(estadoAhora, destino.borrador, activas.map((f) => destino.fila(extra(f))), { hoy, asignaturas });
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
  const destino = destinoDeImportacion(borrador, preparada);
  const extra = paraImportar(preparada, { asignaturas });
  const r = importarFilasEnBorrador(estadoAhora, destino.borrador, listas.map((f) => destino.fila(extra(f))), { hoy, asignaturas });
  if (r.error) return { borrador, incorporadas: [], preparada, error: r.error };
  if (!r.aceptadas.length) return { borrador, incorporadas: [], preparada, error: null };
  const ids = new Set(r.aceptadas.map((a) => listas[a.indice].id));
  return {
    /* UN paso: lo de antes de importar (sin temporadas, descansos ni nombre nuevos) es a lo que vuelve Deshacer. */
    borrador: { ...r.borrador, pasos: [...lista(borrador.pasos), borrador.estado].slice(-LIMITE_PASOS_BORRADOR), rehacer: [] },
    destino: destino.resumen,
    incorporadas: [...ids],
    preparada: { ...preparada, filas: lista(preparada.filas).filter((f) => !ids.has(f.id)) },
    error: null,
  };
}

/* ── El documento: título, contexto, dos versiones horarias, descansos y celdas vacías (Josué, 2026-12-07) ─────────────
   Todo en memoria, dentro de la importación preparada (`documento`). Nada de esto cambia el modelo guardado: el
   contexto decide cómo se INTERPRETA lo leído (qué es el paréntesis de una persona, qué hueco puede ser un descanso, qué
   significado se propone para la otra hora); qué hacer en el horario con la versión de septiembre y junio y con los
   descansos está pendiente de su decisión (`docs/22` §11). */

/**
 * Los contextos de un horario: un registro extensible. Añadir uno es añadir una entrada; el importador no cambia.
 * · `senales`: palabras de un TÍTULO que lo delatan (enteras, sin acentos ni mayúsculas). Solo el título: el contenido
 *   no basta para saber si es un colegio o una academia, y no se adivina.
 * · `tipoHorario`: el tipo de horario de la aplicación al que corresponde (`TIPOS_HORARIO`).
 * · `persona`: cómo se llama la persona del paréntesis en ese contexto (D-I8).
 * · `descanso`: entre cuántos minutos un hueco entre dos franjas es PROBABLEMENTE un descanso; `null` = en ese contexto
 *   no hay una regla conocida y todo hueco se marca para revisar. Criterio técnico provisional (20–30 min, de Josué).
 * · `versiones`: los significados conocidos de una segunda hora entre paréntesis.
 */
export const CONTEXTOS_HORARIO = Object.freeze([
  { id: 'colegio', label: 'Colegio', tipoHorario: 'escolar', persona: 'profesor/a', descanso: { min: 20, max: 30 }, versiones: ['sep_jun'],
    senales: ['colegio', 'col·legi', 'collegi', 'ceip', 'cole', 'primaria', 'infantil', 'escola', 'escuela'] },
  { id: 'instituto', label: 'Instituto', tipoHorario: 'escolar', persona: 'profesor/a', descanso: { min: 20, max: 30 }, versiones: ['sep_jun'],
    senales: ['instituto', 'institut', 'ies', 'eso', 'bachillerato', 'batxillerat', 'bachiller', 'batx', 'fp'] },
  { id: 'universidad', label: 'Universidad', tipoHorario: 'escolar', persona: 'profesor/a', descanso: null, versiones: [],
    senales: ['universidad', 'universitat', 'facultad', 'facultat', 'grado', 'grau', 'campus', 'master', 'màster'] },
  { id: 'conservatorio', label: 'Conservatorio', tipoHorario: 'escolar', persona: 'profesor/a', descanso: null, versiones: [],
    senales: ['conservatorio', 'conservatori', 'musica', 'música', 'orquesta', 'orquestra', 'solfeo', 'banda'] },
  { id: 'academia', label: 'Academia', tipoHorario: 'estudio', persona: 'profesor/a', descanso: null, versiones: [],
    senales: ['academia', 'acadèmia', 'repaso', 'repàs', 'clases particulares'] },
  { id: 'trabajo', label: 'Trabajo', tipoHorario: 'trabajo', persona: 'responsable', descanso: null, versiones: [],
    senales: ['trabajo', 'treball', 'turno', 'turnos', 'torn', 'torns', 'empresa', 'jornada laboral'] },
  { id: 'deporte', label: 'Actividades deportivas', tipoHorario: 'entrenamiento', persona: 'entrenador/a', descanso: null, versiones: [],
    senales: ['entrenamiento', 'entrenamientos', 'entrenament', 'entrenaments', 'club', 'deporte', 'deportes', 'esport', 'esports', 'gimnasio', 'gimnàs', 'futbol', 'fútbol', 'baloncesto', 'bàsquet', 'natación', 'natació'] },
  { id: 'otro', label: 'Otro', tipoHorario: 'personalizado', persona: 'persona responsable', descanso: null, versiones: [], senales: [] },
]);
export const contextoHorario = (id) => CONTEXTOS_HORARIO.find((c) => c.id === id) || null;

/** Los significados de una segunda hora entre paréntesis en cada franja. Lo confirma Josué una vez por importación. */
export const VERSIONES_HORARIAS = Object.freeze({
  sep_jun: Object.freeze({ id: 'sep_jun', principal: 'De octubre a mayo', paralela: 'Septiembre y junio',
    pregunta: 'La hora sin paréntesis es de octubre a mayo, y la del paréntesis, de septiembre y junio' }),
  otra: Object.freeze({ id: 'otra', principal: '', paralela: 'Otro horario',
    pregunta: 'Significa otra cosa: se usa la hora sin paréntesis y la otra se guarda en las notas' }),
});

const textoUtil = (x) => { const t = String(x ?? '').replace(/\s+/g, ' ').trim(); return t && !interpretarFranja(t) && interpretarDia(t) === null && /\p{L}/u.test(t) ? t : ''; };

/** El título del documento: SOLO lo que va encima de la tabla (D-I11, Josué 2026-12-07). Nunca se inventa: `null` si no
    hay nada que no sea una franja o un día. La esquina de la tabla («1HCS») NO es el título: es el grupo o clase. */
export function tituloDelDocumento({ encima = [] } = {}) {
  const arriba = lista(encima).map(textoUtil).filter(Boolean).join(' · ');
  return arriba ? { texto: arriba, fuente: 'encima' } : null;
}

/* Lo que suele ir en la esquina de una tabla como cabecera de la columna de horas: no es un grupo. */
const CABECERAS_DE_HORAS = new Set(['hora', 'horas', 'horario', 'horari', 'hores', 'franja', 'franjas', 'franja horaria', 'tramo',
  'tramos', 'sesion', 'sesiones', 'sessio', 'sessions', 'time', 'hour', 'hours', 'h']);

/** El grupo o clase del documento: lo que va en la esquina de la tabla («1HCS»). Se conserva tal cual; `null` si no hay
    o si es la cabecera de la columna de horas («Hora», «Horari»…). */
export function grupoDelDocumento({ esquina = '' } = {}) {
  const e = textoUtil(esquina);
  return e && !CABECERAS_DE_HORAS.has(limpio(e).replace(/[^a-z\s]/g, '').trim()) ? { texto: e, fuente: 'esquina' } : null;
}

/** Qué contextos delata el título: `{ propuesto, candidatos }`. `propuesto` solo si UNO encaja; con varios o ninguno,
    se pregunta (`candidatos` son los que encajan, o todos). */
export function contextoDeTitulo(titulo) {
  const t = ` ${limpio(titulo && titulo.texto !== undefined ? titulo.texto : titulo).replace(/[^a-z0-9·\s]/g, ' ').replace(/\s+/g, ' ')} `;
  const encajan = CONTEXTOS_HORARIO.filter((c) => c.senales.some((w) => t.includes(` ${limpio(w)} `)));
  return { propuesto: encajan.length === 1 ? encajan[0].id : null, candidatos: (encajan.length ? encajan : CONTEXTOS_HORARIO).map((c) => c.id) };
}

/**
 * Las dos versiones horarias: ¿cada franja trae otra hora entre paréntesis? `{ hay, completa, coherente, franjas }`.
 * · `hay`: al menos dos franjas la traen. `completa`: TODAS las franjas con hora la traen.
 * · `coherente`: las del paréntesis van en orden y no se pisan entre ellas (si no, algo se ha leído mal).
 */
export function versionesDeFranjas(franjas) {
  const fs = lista(franjas).filter((f) => esObjeto(f) && f.inicio && f.fin);
  const con = fs.filter((f) => esObjeto(f.paralela));
  const hay = con.length >= 2;
  const ordenadas = [...con].sort((a, b) => (a.inicio < b.inicio ? -1 : 1));
  const coherente = hay && ordenadas.every((f, i) => duracionMinutos(f.paralela.inicio, f.paralela.fin) > 0
    && (i === 0 || ordenadas[i - 1].paralela.fin <= f.paralela.inicio));
  return { hay, completa: hay && con.length === fs.length, coherente, franjas: fs.map((f) => ({ inicio: f.inicio, fin: f.fin, paralela: f.paralela || null })) };
}

/**
 * Los huecos entre franjas seguidas, en una versión ('principal' o 'paralela'): `[{ id, version, desde, hasta, minutos,
 * clase, dias }]`.
 * · Solo ENTRE dos franjas: el principio y el final del día no son huecos, y una celda vacía no es un hueco (es que no
 *   hay clase ese día a esa hora).
 * · `clase`: 'descanso' si el contexto tiene regla y la duración cae en ella; 'revisar' si no (duración dudosa, o un
 *   contexto sin regla, o sin contexto confirmado); 'solapa' si las franjas se pisan. Menos de 10 min es el cambio de
 *   clase: no se lista.
 * · `dias`: los días en los que el hueco es REAL: hay clase en la franja de justo antes Y en la de justo después. Un
 *   día con la celda de antes o la de después vacía no tiene ese hueco entre dos clases (tiene otro, más largo, o
 *   ninguno), así que no entra; un hueco que no es real ningún día no se lista.
 * · Una fila que el propio documento llama descanso («RECREO 11:00-11:30») sale como 'escrito', con los días en los
 *   que el documento lo escribe; si no lo escribe en ninguna celda, los días con clase justo antes y justo después.
 */
export function huecosEntreFranjas(franjas, { version = 'principal', contexto = null } = {}) {
  const regla = (contextoHorario(contexto) || {}).descanso || null;
  const horas = (f) => (version === 'paralela' ? f.paralela : f);
  const fs = lista(franjas).filter((f) => esObjeto(f) && esObjeto(horas(f)) && horas(f).inicio && horas(f).fin)
    .sort((a, b) => (horas(a).inicio < horas(b).inicio ? -1 : 1));
  const salida = [];
  const diasDe = (f) => (f && !f.descanso ? lista(f.dias).filter((d) => Number.isInteger(d)) : []);
  const ambos = (a, b) => diasDe(a).filter((d) => diasDe(b).includes(d)).sort((x, y) => x - y);
  for (let i = 0; i < fs.length; i++) {
    const f = fs[i];
    if (f.descanso) {
      const escritos = lista(f.dias).filter((d) => Number.isInteger(d)).sort((a, b) => a - b);
      const antes = fs.slice(0, i).reverse().find((x) => !x.descanso);
      const despues = fs.slice(i + 1).find((x) => !x.descanso);
      const dias = escritos.length ? escritos : (antes && despues ? ambos(antes, despues) : diasDe(antes || despues));
      salida.push({ id: `${version}-${horas(f).inicio}`, version, desde: horas(f).inicio, hasta: horas(f).fin, minutos: duracionMinutos(horas(f).inicio, horas(f).fin), clase: 'escrito', dias });
      continue;
    }
    const g = fs[i + 1];
    if (!g) break;
    const desde = horas(f).fin; const hasta = horas(g).inicio;
    if (g.descanso) continue;
    /* Clase en la franja de justo antes y en la de justo después: si no, ese día no hay hueco ENTRE dos clases. */
    const dias = ambos(f, g);
    if (hasta < desde) { salida.push({ id: `${version}-${desde}`, version, desde: hasta, hasta: desde, minutos: -duracionMinutos(hasta, desde), clase: 'solapa', dias }); continue; }
    const minutos = hasta === desde ? 0 : duracionMinutos(desde, hasta);
    if (minutos < 10) continue;
    if (!dias.length) continue;
    const clase = regla && minutos >= regla.min && minutos <= regla.max ? 'descanso' : 'revisar';
    salida.push({ id: `${version}-${desde}`, version, desde, hasta, minutos, clase, dias });
  }
  return salida;
}

/** Lo leído de la tabla → el documento de la importación: título, contexto propuesto, versiones y celdas vacías. */
export function analizarDocumento({ esquina = '', encima = [], franjas = [], vacias = [] } = {}) {
  const titulo = tituloDelDocumento({ encima });
  const { propuesto, candidatos } = contextoDeTitulo(titulo ? titulo.texto : '');
  return {
    titulo,
    grupo: grupoDelDocumento({ esquina }),
    /* D-I11 — el nombre del horario nuevo: el título si lo hay; si no, vacío (se pregunta, no se inventa). */
    nombreHorario: titulo ? titulo.texto : '',
    /* D-I10 — los descansos que Josué añade o quita a mano: `{ [id]: true | false }`. */
    descansosElegidos: {},
    contexto: propuesto,            // el que se usa para interpretar (propuesto por el título, o el que confirme Josué)
    contextoConfirmado: false,
    candidatos,
    franjas: lista(franjas).filter(esObjeto).map((f) => ({ inicio: f.inicio, fin: f.fin, paralela: f.paralela || null, descanso: !!f.descanso, dias: lista(f.dias) })),
    versiones: { ...versionesDeFranjas(franjas), significado: null },
    vacias: lista(vacias).filter(esObjeto).map((v) => ({ dia: v.dia, inicio: v.inicio, fin: v.fin })),
  };
}

/** Los descansos de la importación, ya con el contexto: `{ principal: [...], paralela: [...] }` (`huecosEntreFranjas`). */
export function descansosDeImportacion(preparada) {
  const d = preparada && preparada.documento;
  if (!esObjeto(d)) return { principal: [], paralela: [] };
  const opciones = { contexto: d.contexto };
  /* D-I10 — `incluido`: se añade como franja «Descanso». Por defecto, los de 20 a 30 minutos y los que el documento
     llama descanso; un hueco dudoso (15 min…) solo si Josué lo dice; dos franjas que se pisan, nunca. */
  const elegidos = esObjeto(d.descansosElegidos) ? d.descansosElegidos : {};
  const marcar = (x) => ({ ...x, incluido: x.clase !== 'solapa' && (typeof elegidos[x.id] === 'boolean' ? elegidos[x.id] : (x.clase === 'descanso' || x.clase === 'escrito')) });
  return {
    principal: huecosEntreFranjas(d.franjas, { ...opciones, version: 'principal' }).map(marcar),
    paralela: d.versiones && d.versiones.hay && d.versiones.coherente ? huecosEntreFranjas(d.franjas, { ...opciones, version: 'paralela' }).map(marcar) : [],
  };
}

/** D-I10 — Josué dice que un hueco SÍ (o NO) es un descanso. Uno que se pisa no se puede añadir. */
export function elegirDescanso(preparada, id, si) {
  if (!esObjeto(preparada) || !esObjeto(preparada.documento) || typeof id !== 'string') return preparada;
  const todos = Object.values(descansosDeImportacion(preparada)).flat();
  const h = todos.find((x) => x.id === id);
  if (!h || h.clase === 'solapa') return preparada;
  const d = preparada.documento;
  return { ...preparada, documento: { ...d, descansosElegidos: { ...(esObjeto(d.descansosElegidos) ? d.descansosElegidos : {}), [id]: !!si } } };
}

/** D-I11 — el nombre del horario nuevo, como lo escriba Josué (vacío = se queda el que tiene). */
export function nombrarHorario(preparada, texto) {
  if (!esObjeto(preparada) || !esObjeto(preparada.documento)) return preparada;
  return { ...preparada, documento: { ...preparada.documento, nombreHorario: String(texto ?? '') } };
}

/** C-98 — cómo se verá el horario importado: 'claro' u 'oscuro'. Se guarda en el propio horario al incorporar (y lo
    deshace el mismo Deshacer de la importación). Sin elegir, el horario se queda como está (nuevo: claro). */
export function elegirTemaDeImportacion(preparada, tema) {
  if (!esObjeto(preparada) || !esObjeto(preparada.documento)) return preparada;
  return { ...preparada, documento: { ...preparada.documento, tema: normalizarPresentacion({ tema }).tema } };
}

/** ¿Es el destino un horario nuevo (sin ninguna actividad al abrir el borrador)? Solo entonces se le pone nombre y tipo. */
export const destinoEsNuevo = (borrador) => esObjeto(borrador) && esObjeto(borrador.base) && lista(borrador.base.bloques).length === 0;

const mismoConjunto = (a, b) => lista(a).length === lista(b).length && lista(a).every((x) => lista(b).includes(x));

/**
 * El horario de destino tal como quedaría con lo que dice el documento (D-I9, D-I10, D-I11). Puro; no escribe nada, ni
 * siquiera es un paso del borrador (lo es junto con las filas, en `incorporarImportacion`).
 *   { borrador, fila: (f) => f', resumen: { nuevo, nombre, tipo, contexto, grupo, temporadas, descansos } }
 * · D-I11: en un horario NUEVO, el nombre (el que escribe Josué; vacío = el que tiene) y el tipo del contexto confirmado.
 *   En uno con actividades, el nombre y el tipo no cambian. El contexto confirmado y el grupo o clase se registran si el
 *   horario no los tiene (nunca se pisan).
 * · D-I9: si Josué dice «septiembre y junio», el horario recibe las dos temporadas (si no tiene ya unas con esos meses)
 *   y cada clase sus horas de septiembre y junio (`fila`), salvo que él haya corregido sus horas (entonces la otra hora
 *   se queda en las notas, como antes: no se pierde).
 * · D-I10: cada descanso incluido es una franja «Descanso» (`separador` con sus horas), de su temporada y de los días
 *   en los que el hueco es real (`enDias`). No se repite una que ya está (mismas horas, temporadas y días).
 */
export function destinoDeImportacion(borrador, preparada) {
  const d = preparada && preparada.documento;
  const vacio = { borrador, fila: (f) => f, resumen: null };
  if (!esObjeto(borrador) || !esObjeto(borrador.estado) || !esObjeto(d)) return vacio;
  const h0 = lista(borrador.estado.horarios).find((h) => esObjeto(h) && h.id === borrador.horarioId);
  if (!h0) return vacio;
  const nuevo = destinoEsNuevo(borrador);
  const contexto = d.contextoConfirmado ? contextoHorario(d.contexto) : null;
  let h = { ...h0 };
  const resumen = { nuevo, nombre: null, tipo: null, contexto: null, grupo: null, temporadas: null, descansos: 0, tema: null };
  /* D-I11 */
  const nombre = String(d.nombreHorario ?? '').trim();
  if (nuevo && nombre && nombre !== h.nombre) { h.nombre = nombre; resumen.nombre = nombre; }
  if (nuevo && contexto && h.tipo !== contexto.tipoHorario) { h.tipo = contexto.tipoHorario; resumen.tipo = contexto.tipoHorario; }
  if (contexto && !String(h.contexto ?? '').trim()) { h.contexto = contexto.id; resumen.contexto = contexto.id; }
  if (d.grupo && d.grupo.texto && !String(h.grupoClase ?? '').trim()) { h.grupoClase = d.grupo.texto; resumen.grupo = d.grupo.texto; }
  /* C-98 — el tema elegido al importar (solo si se eligió y es distinto del que tiene: sin elegir, nada cambia). */
  if (d.tema === 'claro' || d.tema === 'oscuro') {
    const actual = normalizarPresentacion(h.presentacion).tema;
    if (h.presentacion === undefined ? d.tema !== 'claro' : actual !== d.tema) { h.presentacion = { ...normalizarPresentacion(h.presentacion), tema: d.tema }; resumen.tema = d.tema; }
  }
  /* D-I9 */
  let paralela = null; let principalId = null;
  if (d.versiones && d.versiones.significado === 'sep_jun' && d.versiones.completa && d.versiones.coherente) {
    const conT = conTemporadas(h, 'sep_jun');
    const id = idDeTemporadaDePlantilla(conT, 'sep_jun');
    if (id) { h = conT; paralela = id; principalId = temporadaPrincipal(h).id; resumen.temporadas = h.temporadas.map((t) => t.nombre); }
  }
  /* D-I10 */
  const desc = descansosDeImportacion(preparada);
  const filas = [...lista(h.filas)];
  for (const v of ['principal', 'paralela']) {
    if (v === 'paralela' && !paralela) continue;
    for (const x of desc[v]) {
      if (!x.incluido) continue;
      const enTemporadas = paralela ? [v === 'paralela' ? paralela : principalId] : [];
      /* Los días en los que el hueco es real (`huecosEntreFranjas`): el descanso no aparece los demás. */
      const enDias = lista(x.dias).filter((d) => Number.isInteger(d) && d >= 1 && d <= 7);
      if (filas.some((f) => esObjeto(f) && f.tipo === 'separador' && f.inicio === x.desde && f.fin === x.hasta
        && mismoConjunto(f.enTemporadas, enTemporadas) && mismoConjunto(f.enDias, enDias))) continue;
      filas.push({ ...crearFila({ tipo: 'separador', etiqueta: 'Descanso', posicion: filas.length }), inicio: x.desde, fin: x.hasta,
        ...(enTemporadas.length ? { enTemporadas } : {}), ...(enDias.length ? { enDias } : {}) });
      resumen.descansos += 1;
    }
  }
  h = { ...h, filas };
  const estado = normalizarHorarioTop({ ...borrador.estado, horarios: lista(borrador.estado.horarios).map((x) => (esObjeto(x) && x.id === h.id ? h : x)) });
  const fila = (f) => {
    const p = f && f.franja && f.franja.paralela;
    const sinTocar = f && f.leidas && f.inicio === f.leidas.inicio && f.fin === f.leidas.fin;
    if (!paralela || !esObjeto(p) || !sinTocar || !(duracionMinutos(p.inicio, p.fin) > 0)) return f;
    return { ...f, horasTemporada: { [paralela]: { inicio: p.inicio, fin: p.fin } } };
  };
  return { borrador: { ...borrador, estado }, fila, resumen };
}

/** Josué dice qué horario es. Solo un contexto del registro; `null` lo deja sin confirmar. */
export function confirmarContexto(preparada, id) {
  if (!esObjeto(preparada) || !esObjeto(preparada.documento)) return preparada;
  const c = id === null ? null : contextoHorario(id);
  if (id !== null && !c) return preparada;
  const d = preparada.documento;
  const vuelta = c ? null : contextoDeTitulo(d.titulo ? d.titulo.texto : '').propuesto;
  const conVersion = c && d.versiones.significado && d.versiones.significado !== 'otra' && !c.versiones.includes(d.versiones.significado);
  const base = { ...preparada, documento: { ...d, contexto: c ? c.id : vuelta, contextoConfirmado: !!c } };
  /* Un significado de la otra hora que no es de este contexto deja de valer: vuelve a preguntarse. */
  return conVersion ? decidirVersiones(base, null) : base;
}

/** La nota que conserva la otra hora de una fila: «Septiembre y junio: 08:00–08:45». */
export function notaDeVersion(fila, significado) {
  const v = VERSIONES_HORARIAS[significado];
  const p = fila && fila.franja && fila.franja.paralela;
  return v && esObjeto(p) ? `${v.paralela}: ${p.inicio}–${p.fin}` : '';
}

/**
 * Josué dice qué significa la otra hora (una vez para toda la importación): 'sep_jun', 'otra' o `null` (deshacer).
 * Con significado, cada fila con su otra hora deja de dudar por la hora (`hora_doble`) y la conserva en `notasVersion`
 * (no se duplica la clase ni se pide elegir fila a fila). Solo si las otras horas son coherentes y están en todas las
 * franjas; si no, cada fila sigue por revisar. `null` vuelve a como se leyó.
 */
export function decidirVersiones(preparada, significado) {
  if (!esObjeto(preparada) || !esObjeto(preparada.documento)) return preparada;
  const d = preparada.documento;
  if (significado !== null && (!VERSIONES_HORARIAS[significado] || !d.versiones.hay || !d.versiones.completa || !d.versiones.coherente)) return preparada;
  return {
    ...preparada,
    documento: { ...d, versiones: { ...d.versiones, significado } },
    filas: lista(preparada.filas).map((f) => {
      if (!(f.franja && esObjeto(f.franja.paralela))) return f;
      if (significado === null) {
        /* Vuelve la duda de la hora; si la fila quedó revisada SOLO por esta decisión, vuelve a estar por revisar. */
        return { ...f, notasVersion: '', dudosos: f.dudosos.includes('hora_doble') ? f.dudosos : [...f.dudosos, 'hora_doble'], revisada: f.revisadaPorVersion ? false : f.revisada, revisadaPorVersion: false };
      }
      const dudosos = f.dudosos.filter((m) => m !== 'hora_doble');
      const porVersion = !f.revisada && dudosos.length === 0;
      return { ...f, notasVersion: notaDeVersion(f, significado), dudosos, revisada: f.revisada || porVersion, revisadaPorVersion: !!f.revisadaPorVersion || porVersion };
    }),
  };
}

/* ── La segunda lectura de un documento en catalán (2026-12-07, horario real) ─────────────────────────────────────
   Con «catalán + castellano» a la vez, el OCR pierde acentos catalanes según la escala («HISTÒRIA» → «HISTORIA»,
   «CASTELLÀ» → «CASTELLA»); solo con el catalán, no (medido en la foto real a 1600, 1875 y 2400 px). Si la cabecera
   está en catalán, se lee otra vez solo con él y de esa lectura SOLO se toman acentos: una palabra de la primera que
   tiene exactamente las mismas letras y en el mismo sitio, y que en la segunda lleva acento y en la primera no. Nunca
   cambia una letra ni quita un acento; un acento distinto (Á/À) no se toca: esa duda la marca `acentos`. */

/** El idioma de los días de la cabecera: 'ca', 'es'… o `null` si no está claro (menos de dos días de un idioma). */
export function idiomaDeLectura(palabras) {
  const cuenta = {};
  const idiomas = { es: DIAS_SEMANA.map((d) => [limpio(d.label)]), ...DIAS_POR_IDIOMA };
  for (const p of lista(palabras)) {
    const t = limpio(p && p.texto).replace(/[.:,]+$/, '');
    if (t.length < 4) continue;
    for (const [idioma, dias] of Object.entries(idiomas)) if (dias.some((formas) => formas[0] === t)) cuenta[idioma] = (cuenta[idioma] || 0) + 1;
  }
  const [mejor] = Object.entries(cuenta).sort((a, b) => b[1] - a[1]);
  return mejor && mejor[1] >= 2 ? mejor[0] : null;
}

const marcasDe = (t) => String(t ?? '').normalize('NFD').replace(/[^̀-ͯ]/g, '').length;
const seTocan = (a, b) => Math.min(a.x1, b.x1) > Math.max(a.x0, b.x0) && Math.min(a.y1, b.y1) > Math.max(a.y0, b.y0);

/** La primera lectura con los acentos que la segunda ha visto y ella no (ver arriba). Puro. */
export function fusionarAcentos(primera, segunda) {
  const otras = lista(segunda).filter((q) => esObjeto(q) && marcasDe(q.texto) > 0);
  return lista(primera).map((p) => {
    if (!esObjeto(p) || marcasDe(p.texto) > 0) return p;
    const base = sinAcentos(p.texto);
    const q = otras.find((x) => sinAcentos(x.texto) === base && seTocan(p, x));
    return q ? { ...p, texto: String(q.texto) } : p;
  });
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
