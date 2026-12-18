/**
 * El Asistente de Horarios · entender una orden (`docs/24` §4.1).
 *
 * Una orden (texto ya separado) → una ORDEN ESTRUCTURADA, sin mirar todavía el borrador:
 *   { accion, objetivo, destino, datos, texto, original }
 *   · objetivo (QUÉ clases):  { nombres: [{ nombre, estado, puntos, via, alternativas, dicho }], dias, horas, parte,
 *                               posicion: { orden: 'primera'|'ultima'|n, cantidad }, relacion: { tipo, objetivo },
 *                               alcance: 'uno'|'todas'|'indefinido', excepto: [objetivo], anafora, otra, demas, diaNeutro }
 *   · destino (ADÓNDE):       { dias, horas, desplazamiento, duracion, primeraHora, ultimaHora, relacion,
 *                               mantenerDia, mantenerHora, alternativas: [{ dias }], soloInicio, soloFin }
 *   · datos:                  { nombreNuevo, profesor, aula, horasSemana, sesiones, duracion, consulta, fecha, sustituir, … }
 * Las horas van SIN resolver (06 o 18): las resuelve el plan con el borrador delante (C-104). Nunca se toma una palabra
 * de cantidad («todas las actividades», «lo que haya»), de posición o de gramática como nombre. Puro, sin IA (C-103).
 */
import {
  normalizarTexto, limpiarDictado, diasConPapel, horasEnTexto, duracionDelTexto, desplazamientoDelTexto,
  parteDelDiaDe, numero, soloDias, diaDeForma, RE_VERBO_ORDEN,
} from './asistenteLenguaje';
import { nombresEnTexto, esPalabraDeNombre, resolverNombre, nombreBonito } from './asistenteNombres';

export const ACCIONES = Object.freeze([
  'anadir', 'quitar', 'mover', 'desplazar', 'cambiar_duracion', 'renombrar', 'sustituir', 'intercambiar', 'duplicar',
  'repetir', 'profesor', 'aula', 'dia_libre', 'copiar_dia', 'consultar', 'organizar', 'deshacer', 'cancelar',
]);

const DIA = '(?:lunes|martes|miercoles|jueves|viernes|sabado|domingo)';
const CLITICO = '(?:la|lo|las|los|le|me)';
/* C-106 · una duración dicha («media hora», «un cuarto de hora», «15 minutos», «una hora y media»). */
const DUR = String.raw`(?:media hora|(?:un\s+)?cuarto de hora|tres cuartos de hora|hora y media|(?:una|un|dos|tres)\s+horas?(?:\s+y\s+(?:media|cuarto))?|(?:\d{1,3}|cinco|diez|quince|veinte|veinticinco|treinta|cuarenta(?: y cinco)?)\s*(?:minutos|min))`;
/* «media hora MÁS / MENOS» (cuánto dura), no «media hora más tarde / más pronto» (cuándo empieza). */
const DUR_RELATIVA = String.raw`\b${DUR}\s+(mas|menos)\b(?!\s+(?:tarde|pronto|temprano))`;

/* Las reglas de intención, por orden: la primera que encaja manda. Cada una mira el texto normalizado. */
const REGLAS = [
  ['deshacer', /^(?:deshaz(?:lo)?|deshacer|vuelve atras|anula lo ultimo|revierte|quita lo ultimo que he? (?:hecho|anadido)|deshaz lo ultimo)\b/],
  ['cancelar', /^(?:cancela(?:lo)?|cancelar|dejalo|olvidalo|olvida(?:lo)?|da igual|nada|no hagas nada|para)$/],
  ['renombrar', /\bno es\s+.+?,?\s+(?:es|sino)\s+\S|\bno se llama\b.*\bse llama\b|\b(?:cambia(?:le)?|corrige|pon(?:le)?)\s+(?:el\s+)?nombre\b|\brenombra\b|\bllamala\b|\bllamalo\b|\bse llama\b/],
  ['sustituir', /\ben (?:vez|lugar) de\b|\bsustituye\b|\breemplaza\b|\bcambia\s+(?:la clase de\s+|la de\s+)?[a-z]+(?:\s+[a-z]+)?\s+por\s+\S/],
  ['intercambiar', /\bintercambia\b|\bcambia(?:las|los)?\s+de sitio\b|\bde sitio\b.*\by\b|\bdales la vuelta\b/],
  ['profesor', /\b(?:profesor|profesora|profe)\b/],
  ['aula', /\baula\b|\b(?:es|sera|va)\s+en\s+(?:el|la)\s+(?:laboratorio|gimnasio|biblioteca|salon|taller|pabellon|aula)\b/],
  ['organizar', /\b(?:organiza(?:me)?|reparte|repartir|distribuye|distribuir|busca(?:me)? hueco|encaja|planifica)\b|\bquiero(?: tener)?\b.*\b(?:\d|una|dos|tres|cuatro|cinco|seis)\s+(?:veces|dias|horas?|sesiones)\s+(?:a la|por|cada|en la)\s+semana\b/],
  ['copiar_dia', new RegExp(`\\b(?:copia|copiar|duplica|duplicar)\\s+(?:el|los)\\s+${DIA}s?\\s+(?:al|en el|a el|para el)\\s+${DIA}\\b|\\bigual que (?:el|los)\\s+${DIA}`)],
  ['dia_libre', /\b(?:deja(?:me)?|dejar|quiero|necesito|quiero tener)\b.*\blibres?\b|\bvacia\b|\bvaciar\b|\blibera\b|\bdia libre\b|\b(?:borra|borrar|quita|quitar|elimina|eliminar)(?:me)?\s+todo\s+(?:el|los|lo del|de)\b/],
  ['desplazar', new RegExp(String.raw`\b(?:retrasa|atrasa|adelanta)(?:la|lo|las|los)?\b|\b(?:mueve|pasa|corre)(?:la|lo|las|los)?\b(?=.*\b(?:media hora|cuarto de hora|\d+\s*(?:minutos|min)|una hora|dos horas)\b)(?!.*\b(?:al|a las|a la)\s)|\b(?:pon|da)(?:le|les|la|lo|las|los)?\b(?=.*\b${DUR}\s+mas\s+(?:tarde|pronto|temprano)\b)`)],
  /* C-106: «ponle / dale media hora más», «quítale media hora», «media hora menos a Fútbol» son la DURACIÓN (antes que
     «quitar» y «añadir»: «quítale media hora a Inglés» nunca es quitar la clase). */
  ['cambiar_duracion', new RegExp(String.raw`\b(?:que dure|dure|duren|alarga(?:la|lo)?|acorta(?:la|lo)?|haz(?:la|lo)\s+(?:de|mas|que)|duracion)\b|\b(?:que\s+)?(?:acabe|termine|acaben|terminen)\s+a\s+las?\b|\b(?:que\s+)?(?:empiece|empiecen|empieza|comience)\s+a\s+las?\b|${DUR_RELATIVA}|\b(?:quita|resta|recorta)(?:le|les)\s+${DUR}\b|\b(?:resta|recorta)(?:le|les|la|lo)?\b(?=.*\b${DUR}\b)`)],
  ['repetir', /\btambien\b|\brepite(?:la|lo)?\b|\brepetir\b|\bhaz lo mismo\b|\blo mismo (?:con|para)\b/],
  ['duplicar', /\bduplica(?:la|lo)?\b|\bduplicar\b|\bcopia(?:la|lo)\b|\bhaz otra igual\b/],
  ['quitar', new RegExp(`\\b(?:quita|borra|elimina|saca|suprime|cancela|anula)${CLITICO}?(?:me)?\\b|\\b(?:quitar|borrar|eliminar|sacar)\\b|\\bya no (?:tengo|voy|hago|quiero)\\b|\\bno quiero(?: tener| hacer)?\\b|\\bfuera\\b`)],
  ['mover', new RegExp(`\\b(?:mueve|pasa|traslada|lleva|cambia)${CLITICO}?\\b|\\b(?:mover|pasar|trasladar|cambiar)\\b|\\bponla\\b|\\bponlo\\b`)],
  ['anadir', new RegExp(`\\b(?:pon|anade|mete|apunta|agrega|incluye)(?:me|${CLITICO})?\\b|\\b(?:pones|metes|anades|apuntas|agregas)\\b|\\b(?:poner|anadir|meter|crea|crear|apuntar|agregar)\\b|\\bquiero(?: tener)?\\b|\\bnecesito\\b|\\bme gustaria\\b`)],
];
const RE_PREGUNTA = /^(?:que|cuando|cuantas?|cuantos?|cuanto|a que hora|que dias?|tengo|hay|coinciden?|se solapan?|se pisan?|dime|ensename|muestrame|en que|con quien|quien|donde)\b/;

const lista = (x) => (Array.isArray(x) ? x : []);

/* ── Trozos del texto: excepciones, relaciones, posiciones ──────────────── */

/** «… excepto la de Química», «menos la del lunes», «salvo los martes» → [desde, hasta] del trozo de la excepción. */
function trozoExcepcion(t) {
  const m = t.match(/\b(excepto|menos|salvo|quitando|exceptuando|pero no|aparte de|sin contar)\b/);
  if (!m) return null;
  /* «las seis menos cuarto» ya se limpió; «menos» de una duración («una hora menos») no es excepción. */
  if (m[1] === 'menos' && /\b(?:hora|horas|minutos|min)\s+$/.test(t.slice(0, m.index))) return null;
  const desde = m.index;
  const resto = t.slice(m.index + m[0].length);
  const fin = resto.search(/,|\.|;|\s+y\s+(?=(?:pon|mueve|quita|borra|elimina|anade|pasa|deja)\b)/);
  return [desde, m.index + m[0].length + (fin === -1 ? resto.length : fin)];
}

const RE_RELACION = /\b(justo\s+)?(despues del?|detras del?|tras(?: el)?|antes del?|siguiente al?|anterior al?|seguida del?|a continuacion del?)\s+(?:la\s+(?:clase\s+)?de\s+|el\s+|la\s+)?(?!las?\s+\d|las?\s+(?:una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce)\b)/;
const ORDINALES = { primera: 1, primer: 1, primero: 1, primeras: 1, primeros: 1, segunda: 2, segundo: 2, tercera: 3, tercero: 3 };

function posicionDe(t) {
  const m = t.match(/\b(?:la|el|las|los)\s+(?:(\d|dos|tres|cuatro)\s+)?(primeras?|primer[oa]?s?|ultimas?|ultimos?|segund[ao]|tercer[ao]|penultim[ao])\b(?:\s+(\d|dos|tres|cuatro)\b)?/);
  if (!m) return null;
  /* «a primera hora» / «a última hora» es un destino, no una posición. */
  if (/\b(?:a|de|en)\s+(?:la\s+)?(?:primera|ultima)\s+hora\b/.test(t.slice(Math.max(0, m.index - 4), m.index + m[0].length + 6))) return null;
  const palabra = m[2];
  const cantidad = numero(m[1] || m[3] || '') || 1;
  if (/^ultim/.test(palabra)) return { orden: 'ultima', cantidad, desde: m.index, hasta: m.index + m[0].length };
  if (/^penultim/.test(palabra)) return { orden: -2, cantidad: 1, desde: m.index, hasta: m.index + m[0].length };
  return { orden: ORDINALES[palabra] === 1 ? 'primera' : ORDINALES[palabra] || 'primera', cantidad, desde: m.index, hasta: m.index + m[0].length };
}

function alcanceDe(t, accion) {
  if (/\b(?:todas|todos|todo|cada una|cada clase)\b|\blo que (?:hay|haya|tengo|tenga|queda)\b|\bcualquier\b/.test(t)) return 'todas';
  if (/\b(?:las|los)\s+(?:clases|actividades|sesiones|asignaturas|de|del|que)\b|\b(?:esas|esos|estas|estos)\b/.test(t)) return 'todas';
  if (new RegExp(`\\b(?:${['quita', 'borra', 'elimina', 'mueve', 'pasa', 'cambia', 'retrasa', 'adelanta', 'duplica', 'repite', 'saca', 'atrasa', 'alarga', 'acorta', 'haz', 'pon', 'copia'].join('|')})(?:las|los)\\b`).test(t)) return 'todas';
  if (/\b(?:la|el)\s+(?:clase|actividad|sesion|asignatura|de|del|que|otra|misma|mismo)\b|\b(?:esa|ese|esta|este|aquella|aquel)\b/.test(t)) return 'uno';
  if (new RegExp(`\\b(?:${['quita', 'borra', 'elimina', 'mueve', 'pasa', 'cambia', 'retrasa', 'adelanta', 'duplica', 'repite', 'saca', 'atrasa', 'alarga', 'acorta', 'haz', 'pon', 'copia'].join('|')})(?:la|lo)\\b`).test(t)) return 'uno';
  return accion === 'consultar' ? 'todas' : 'indefinido';
}

const RE_ANAFORA = /\b(?:esa|ese|esta|este|esas|esos|aquella|aquel|la misma|el mismo|lo mismo|ella|la otra|la anterior|esa misma|esa hora|eso)\b/;
const RE_CLITICO_VERBO = new RegExp(`\\b(?:mueve|pasa|quita|borra|elimina|retrasa|atrasa|adelanta|duplica|repite|cambia|alarga|acorta|haz|pon|copia|saca|deja)(?:la|lo|las|los)\\b`);

/* ── El nombre libre (para añadir o el nombre nuevo de renombrar) ───────── */

/** Lo que va tras el verbo hasta el primer día, hora o conector, con su escritura original («Dibujo técnico»). */
function nombreLibre(original, t, desde) {
  const cola = t.slice(desde);
  const art = cola.match(/^\s*(?:(?:la|el|las|los|un|una|unas|unos)\s+)?(?:actividad|clase|clases|sesion|sesiones|asignatura)?\s*(?:de\s+)?/);
  const salto = art ? art[0].length : 0;
  const resto = t.slice(desde + salto);
  const corte = resto.search(new RegExp(String.raw`\s+(?:(?:el|los|del|al|de|desde|a|en|por|para|entre|cada|todos|toda|durante|hasta|y|con|que|los)\s+(?=${DIA}|las?\s|\d|semana|dias?|fin\b|manana|tarde|noche|mediodia|una?\s|dos\s|tres\s|media\s|hora|primera|ultima|profe|aula)|(?=${DIA})|(?:a|de|desde)\s+las?\s|durante\s|\d{1,2}(?:[:.h]\d{2})?\s*(?:a\s|-|–|h\b|y\s+media)|(?:tambien|pero|excepto|menos|salvo|y luego|despues de|antes de|tras|justo|si no)\b|(?=(?:media|una|un|dos|tres|cuatro|cinco|cuarto|\d+)\s*(?:hora|horas|minutos|min|de hora)\b)|(?=mas (?:tarde|pronto|temprano)\b)|,|\.|;)`));
  const fin = corte === -1 ? resto.length : corte;
  return original.slice(desde + salto, desde + salto + fin).trim().replace(/[¿?¡!.,;:]+$/, '').trim();
}


/* ── C-105 · Renombrar: quién es quién (`docs/25` §3.2, R1 y R8) ──────────
   En una orden de renombrar hay dos papeles: la REFERENCIA (qué clase: «el nombre de Matemáticas», «la de las diez»,
   «renombra X») y el NOMBRE NUEVO («a Física», «ponle Física», «se llama Física», «por Física»). Una hora, un día, una
   parte del día, una cantidad o una referencia («la de las diez») nunca son un nombre nuevo. */
const RE_NO_ES_NOMBRE = new RegExp(String.raw`^(?:(?:a|de|del|al|la|el|las|los|lo|un|una)\s+)*(?:${DIA}|\d|una?\b|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|mediodia|primera|segunda|tercera|ultima|penultima|todas?|todos?|todo|que|cual|clase|clases|actividad|actividades|otra|otro|misma|mismo|esa|ese|esta|este|aquella|despues|antes|luego|mas|menos|media|cuarto|hora|horas|minutos|semana|fin de semana|profe|profesor|profesora|aula)\b`);
const RE_CONTEXTO_NOMBRE = /^(?:(?:el\s+nombre|lo|eso|el)\s+)?que\s+te\s+(?:he dicho|dije|habia dicho|he puesto)(?:\s+antes)?\b/;
function esNombreNuevo(trozo) {
  const x = String(trozo || '').trim().replace(/[.,;!?]+$/, '').trim();
  if (!x || x.length < 2) return false;
  if (RE_CONTEXTO_NOMBRE.test(x)) return true;
  if (/^(?:la|el|las|los|lo)\s+(?:de|del|que)\b/.test(x)) return false;
  if (/^(?:(?:de|por|a|en)\s+)?(?:la|las)\s+(?:tarde|manana|mananas|noche|tardes|noches)\b|^(?:tarde|manana|noche)$/.test(x)) return false;
  if (RE_NO_ES_NOMBRE.test(x)) return false;
  const palabras = x.replace(/^(?:la|el)\s+/, '').split(/\s+/);
  /* «Tarde libre», «Mañana deportiva»: una palabra de gramática delante de otra que sí es de nombre. */
  /* «Tarde libre», «Mañana deportiva»: varias palabras que no son una hora, un día ni una referencia también son nombre. */
  return esPalabraDeNombre(palabras[0]) || (palabras.length >= 2 && palabras.every((p) => /^[a-z0-9ñ]+$/.test(p)))
    || (palabras.length === 1 && NOMBRE_EN_SU_SITIO.has(palabras[0]));
}
/* C-106 · Palabras que no valen para BUSCAR una actividad («déjame libre el lunes», «busca un hueco») pero sí son un nombre
   cuando van donde va el nombre nuevo («cambia el nombre de Música a Libre», «renómbrala como Hueco»): ahí el papel ya lo
   ha dicho la frase. Nunca una hora, un día, un número ni gramática (eso lo para `RE_NO_ES_NOMBRE` antes). */
const NOMBRE_EN_SU_SITIO = new Set(['libre', 'libres', 'hueco', 'huecos', 'sitio', 'punto', 'cosas']);
/** Lo que va en el trozo del nombre nuevo, sin un día u hora que vaya detrás («a Entreno el jueves»): [desde, hasta]. */
function recortarNuevo(t, desde, hasta) {
  let x = t.slice(desde, hasta);
  const lead = x.match(/^\s*(?:(?:ahora|ya)\s+)?(?:(?:es|a|por|como|sea)\s+)?/);
  const salto = lead ? lead[0].length : 0;
  x = x.slice(salto);
  const corte = x.search(new RegExp(String.raw`\s+(?:la|el|las|los)\s+(?:primera|primer|primero|segunda|segundo|tercera|tercero|ultima|ultimo|penultima|clase|clases|actividad|de|del|que)\b|\s+(?:(?:el|los|del|de|y|,)\s+)?(?=${DIA}s?\b)|\s+(?:a|de|desde)\s+las?\s+(?:\d|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce)\b|\s*[,.;]\s*(?=\S)`));
  const fin = corte === -1 ? x.length : corte;
  const a = desde + salto; const b = a + fin;
  return b > a ? [a, b] : null;
}
/** El primer separador del trozo tras el que va un nombre nuevo válido → [desde, hasta] del nombre nuevo, o null. */
function nuevoTrasSeparador(t, desde, re) {
  const cola = t.slice(desde);
  for (const m of cola.matchAll(re)) {
    const ini = desde + m.index + m[0].length;
    const r = recortarNuevo(t, ini, t.length);
    if (r && esNombreNuevo(t.slice(r[0], r[1]))) return r;
  }
  return null;
}
/**
 * Una orden de renombrar → { nuevo: [desde, hasta] | null, correccion, contexto, sustituir } o null si no lo es.
 * `correccion`: «no se llama X, se llama Y» (el nombre estaba mal: toda la actividad). `contexto`: «ponle el nombre que
 * te he dicho». Las posiciones son del texto normalizado (la misma longitud que el original).
 */
export function partesRenombrar(t) {
  const fin = (r) => ({ nuevo: r, contexto: Boolean(r && RE_CONTEXTO_NOMBRE.test(t.slice(r[0], r[1]))) });
  const SEP = /\s+(?:a|por|como)\s+|\s*,?\s+(?:y\s+)?(?:ponle|llamala|llamalo)\s+|\s*,?\s+que se llame\s+|\s*,\s*/g;
  let m = t.match(/\b(?:ya\s+)?no\s+(?:se llama|es)\s+.+?,?\s+(?:(?:ahora|sino que)\s+)?(?:se llama|es|sino)\s+/);
  if (m) return { ...fin(recortarNuevo(t, m.index + m[0].length, t.length)), correccion: true };
  m = t.match(/\bponle\s+(?:de\s+nombre\s+|el\s+nombre\s+(?:de\s+)?|como\s+nombre\s+)?/);
  if (m && !/^(?:de\s+)?(?:el\s+|la\s+)?(?:profe|profesor|profesora|aula)\b|^(?:media|una hora|un cuarto|\d|mas\b|menos\b)/.test(t.slice(m.index + m[0].length))) {
    const ini = m.index + m[0].length;
    const cola = t.slice(ini);
    /* «ponle Física a Matemáticas»: el nombre va primero; el primer «a» tras un nombre válido separa la referencia. */
    for (const s of [...cola.matchAll(/\s+a\s+/g), { index: cola.length, 0: '' }]) {
      const r = recortarNuevo(t, ini, ini + s.index);
      if (r && esNombreNuevo(t.slice(r[0], r[1]))) return fin(r);
    }
    if (/\bnombre\b/.test(m[0])) return { nuevo: null, contexto: false };
  }
  m = t.match(/\b(?:cambia(?:le|r|rle)?|corrige|corregir|corregirle|pon(?:le|er|erle)?|quiero|quisiera|modifica(?:r)?)\b(?:\s+\w+){0,3}?\s+(?:el\s+|su\s+)?nombre\b/);
  if (m) return fin(nuevoTrasSeparador(t, m.index + m[0].length, SEP));
  m = t.match(/\brenombra(?:r|la|lo|las|los)?\b/);
  if (m) return fin(nuevoTrasSeparador(t, m.index + m[0].length, SEP));
  m = t.match(/\bse llame\s+/);
  if (m) return fin(recortarNuevo(t, m.index + m[0].length, t.length));
  m = t.match(/\bllama(?:la|lo|las|los)\s+/);
  if (m) return fin(recortarNuevo(t, m.index + m[0].length, t.length));
  m = t.match(/\b(?:ahora\s+)?se llama\s+/);
  if (m && !/\bno\s+$/.test(t.slice(0, m.index))) return fin(recortarNuevo(t, m.index + m[0].length, t.length));
  m = t.match(/\ben (?:vez|lugar) de\s+.+?,?\s+(?:pon|mete|quiero|ponme|anade)\s+/);
  if (m) return { ...fin(recortarNuevo(t, m.index + m[0].length, t.length)), sustituir: true };
  m = t.match(/\b(sustituye|reemplaza|cambia(?:r)?)\s+(.+?)\s+por\s+/);
  if (m) {
    const r = recortarNuevo(t, m.index + m[0].length, t.length);
    if (r && esNombreNuevo(t.slice(r[0], r[1]))) return { ...fin(r), sustituir: m[1] !== 'cambia' && m[1] !== 'cambiar' };
  }
  /* R8 · «cambia Matemáticas a Física», «cambia todas las de Fútbol a Baloncesto»: con un nombre detrás, es su nombre (con
     una hora, un día o «la de…», sigue siendo moverla; «cambia el profesor / el aula / la hora de X a Y» es lo suyo). */
  m = t.match(/\bcambia(?:r)?\s+(?=\S)/);
  if (m && !/\b(?:nombre|profe|profesor|profesora|aula|hora|horas|dia|dias|duracion)\b/.test(t)) {
    const r = nuevoTrasSeparador(t, m.index + m[0].length, /\s+a\s+/g);
    if (r && r[0] > m.index + m[0].length + 3) return fin(r);
  }
  return null;
}

/* ── C-106 · Un papel por trozo: cantidades y datos antes que horas (`docs/25` §8.3) ──────────────────────
   Las horas se buscan en todo el texto (C-104), pero un trozo que ya tiene otro papel no puede ser además una hora ni un
   día: la CANTIDAD de «las tres de Matemáticas», el DATO de «el aula … a la 2.3» o «el profesor … es Luis», y el NOMBRE
   NUEVO de un renombrado. Se apartan esos trozos ANTES de repartir horas y días entre el objetivo y el destino. */
const NUM_CANTIDAD = { dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10 };
/** «(todas) las tres (clases) de Matemáticas» → [{ n, desde, hasta }]. Solo con una actividad conocida detrás y sin
 *  preposición delante: «la de las tres», «a las tres de la tarde», «entre las dos y las tres» siguen siendo horas. */
export function cantidadesEnTexto(t, conocidas = []) {
  const halladas = [];
  for (const m of t.matchAll(/\b(?:(?:todas|todos)\s+)?(?:las|los)\s+(dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|\d{1,2})\s+(?:(?:clases|sesiones|actividades)\s+)?(?:de|del)\s+(?:la\s+|el\s+)?/g)) {
    const antes = t.slice(0, m.index);
    /* «la de las tres», «a las tres», «entre las dos y las tres»: una hora. «el nombre de las tres de…», una cantidad. */
    if (/\b(?:a|desde|hasta|para|sobre|hacia|entre|antes de|despues de|a partir de)\s*$/.test(antes)
      || /\b(?:la|el|las|los|lo|una|uno|esa|ese|esta|este|clase|clases|actividad|sesion)\s+de\s*$/.test(antes)
      || /\bentre\s+(?:las?\s+)?\S+\s+y\s*$/.test(antes)) continue;
    const fin = m.index + m[0].length;
    if (!lista(conocidas).some((c) => c.desde === fin)) continue;
    const cantidad = NUM_CANTIDAD[m[1]] ?? Number(m[1]);
    if (Number.isInteger(cantidad) && cantidad >= 2) halladas.push({ n: cantidad, desde: m.index, hasta: fin });
  }
  return halladas;
}
/** El dato de una orden de profesor o de aula («a la 2.3», «es Luis») → { valor, desde, hasta } o null. */
function datoDeOrden(t, accion) {
  const pats = accion === 'profesor'
    ? [/\bpon(?:le|me)?\s+(?:de|como)\s+(?:profesor|profesora|profe)\s+a\s+(.+?)\s+(?:en|a|para)\s+/, /\b(?:profesor|profesora|profe)\s+(?:de\s+)?(?:.+?)\s+(?:es|sera|va a ser)\s+(?:el\s+|la\s+)?(.+)$/, /\bpon(?:me)?\s+a\s+(.+?)\s+(?:de|como)\s+(?:profesor|profesora|profe)\b/, /\b(?:profesor|profesora|profe)\s+(?:de\s+.+?\s+)?(?:a|por)\s+(.+)$/, /\bcon\s+(?:el\s+|la\s+)?(?:profesor|profesora|profe)\s+(.+)$/]
    : [/\baula\s+(?:de\s+.+?\s+)?(?:a|al|por|es|en)\s+(?:la\s+|el\s+)?(.+)$/, /\b(?:es|sera|va)\s+en\s+(?:el\s+|la\s+)?((?:aula|laboratorio|gimnasio|biblioteca|salon|taller|pabellon)\b.*)$/, /\ben\s+(?:el\s+|la\s+)?(aula\s+\S+)/];
  for (const re of pats) {
    const m = t.match(re);
    if (m) { const desde = t.indexOf(m[1], m.index); return { valor: m[1], desde, hasta: desde + m[1].length }; }
  }
  return null;
}

/* ── El objetivo (selector) ─────────────────────────────────────────────── */

function objetivoDe(t, { catalogo, alias, accion, ocupado = [], diasP, horas, finVerbo = -1, inicioVerbo = -1 }) {
  const posicion = posicionDe(t);
  const rel = t.match(RE_RELACION);
  let relacion = null;
  const ocup = [...ocupado];
  if (rel) {
    const desde = rel.index + rel[0].length;
    const sub = nombresEnTexto(t, catalogo, { alias, ocupado: [[0, desde], ...ocup] }).filter((n) => n.desde >= desde).slice(0, 1);
    if (sub.length) {
      relacion = { tipo: /antes|anterior/.test(rel[2]) ? 'antes' : 'despues', nombres: sub };
      ocup.push([rel.index, sub[0].hasta]);
    }
  }
  if (posicion) ocup.push([posicion.desde, posicion.hasta]);
  const nombres = nombresEnTexto(t, catalogo, { alias, ocupado: ocup });
  /* Un nombre dicho que no es de ninguna actividad («quita Tecnología»): va como nombre sin resolver, para que el plan
     diga que no está en vez de ofrecer todas las clases. Solo si hay algo con forma de nombre tras el verbo. */
  if (!nombres.length && !posicion && !relacion && !(RE_ANAFORA.test(t) || RE_CLITICO_VERBO.test(t))
    && ['quitar', 'mover', 'desplazar', 'cambiar_duracion', 'profesor', 'aula', 'renombrar', 'sustituir', 'intercambiar'].includes(accion)) {
    const v = t.match(RE_VERBO_ORDEN);
    const fin = finVerbo >= 0 ? finVerbo : v ? v.index + v[0].length : -1;
    /* Lo que va tras el verbo (sin entrar en lo ocupado: el nombre nuevo, la excepción) o, si el verbo va detrás
       («Qumia se llama ahora…», «que Qumia empiece…»), lo que va delante. */
    const limite = Math.min(t.length, ...ocupado.filter((o) => o[0] >= fin).map((o) => o[0]));
    const tras = fin >= 0 ? nombreLibre(t.slice(0, limite), t.slice(0, limite), fin) : '';
    const delante = inicioVerbo > 0 ? t.slice(0, inicioVerbo).replace(/^(?:\s*(?:haz|que|la|el|las|los|lo|de|del|clase|actividad)\b)+/g, '').trim() : '';
    for (const escrito of [tras, delante]) {
      const palabras = escrito.split(/\s+/).filter(Boolean);
      /* Una hora, un número o una palabra de gramática («quita las tres de la tarde») nunca es un nombre (C-106). */
      if (escrito.length >= 3 && palabras.length <= 4 && esPalabraDeNombre(palabras[0]) && palabras.every((p) => /^[a-z0-9]+$/.test(p)) && !RE_NO_ES_NOMBRE.test(escrito)) {
        const r = resolverNombre(escrito, catalogo, { alias });
        nombres.push({ ...r, nombre: r.nombre || escrito, dicho: escrito, desde: -1, hasta: -1 });
        break;
      }
    }
  }
  const horasSel = horas;
  const parte = horasSel.length ? '' : parteDelDiaDe(t);
  return {
    nombres,
    dias: soloDias(diasP),
    horas: horasSel,
    parte,
    posicion: posicion ? { orden: posicion.orden, cantidad: posicion.cantidad } : null,
    relacion,
    alcance: alcanceDe(t, accion),
    excepto: [],
    anafora: RE_ANAFORA.test(t) || RE_CLITICO_VERBO.test(t),
    otra: /\bla otra\b|\bel otro\b/.test(t),
    demas: /\b(?:las|los) demas\b|\bel resto\b|\bdemas asignaturas\b|\bdemas actividades\b/.test(t),
    diaNeutro: null,
    textoSel: t,
  };
}

/**
 * En «mover»: ¿esta hora (la única dicha) dice QUÉ clase es, o ADÓNDE va? «la de las seis», «Física de las 10», «que
 * tengo a las seis» y la que va antes de un «al jueves» son del objetivo; «a las siete», «para las siete», «hasta las
 * siete», del destino.
 */
function horaEsDelObjetivo(t, h, diasDestino) {
  const antes = t.slice(0, h.desde).trimEnd();
  if (h.tipo !== 'punto') return false;
  if (h.prep === 'de' || h.prep === 'desde' || h.prep === '') return true;
  if (/\bque (?:tengo|hay|haya|tenga|empieza|empiezan|va|esta)$/.test(antes)) return true;
  /* Un «al jueves» después de la hora la hace del objetivo; el de «si no cabe, al jueves» (una alternativa) no. */
  if (lista(diasDestino).some((d) => d.pos > h.desde && !/\bsi no\b/.test(t.slice(h.desde, d.pos)))) return true;
  return false;
}

const vacioDestino = () => ({
  dias: [], horas: [], desplazamiento: null, duracion: null, primeraHora: false, ultimaHora: false, relacion: null,
  mantenerDia: false, mantenerHora: false, alternativas: [], soloInicio: false, soloFin: false,
});

/* ── Entender ───────────────────────────────────────────────────────────── */

/**
 * Una orden → la orden estructurada. `ctx`: { catalogo: [nombres], alias: { variante: nombre }, hoy }.
 * Si no hay verbo reconocible pero hay una actividad conocida con día u hora, es «añadir» (como antes); si solo hay
 * datos sueltos («el jueves», «a las seis»), `accion` es null y `fragmento` es true: la conversación decide si completa
 * o corrige la orden anterior.
 */
export function entenderOrden(texto, { catalogo = [], alias = {}, hoy = '' } = {}) {
  const crudo = String(texto ?? '');
  const original = limpiarDictado(crudo);
  const t = normalizarTexto(original);
  const vacia = { accion: null, objetivo: null, destino: vacioDestino(), datos: {}, texto: original, original: crudo, fragmento: false };
  if (!t || !/[a-z0-9]/.test(t)) return vacia;
  const pregunta = /\?\s*$/.test(crudo.trim()) || RE_PREGUNTA.test(t);
  let accion = null;
  let finVerbo = -1; let inicioVerbo = -1;
  for (const [id, re] of REGLAS) { const mv = t.match(re); if (mv) { accion = id; inicioVerbo = mv.index; finVerbo = mv.index + mv[0].length; break; } }
  /* C-105: una orden de renombrar se reconoce por sus papeles (referencia y nombre nuevo), no por un verbo suelto. */
  const renombre = ['deshacer', 'cancelar'].includes(accion) || (pregunta && /^(?:como|que|cual|quien)\b/.test(t)) ? null : partesRenombrar(t);
  if (renombre) accion = renombre.sustituir ? 'sustituir' : 'renombrar';
  /* «¿Puedes poner…?», «¿me pones…?»: una pregunta con verbo de orden es una orden. «¿Tengo…?», «¿qué hay…?», consulta. */
  if (pregunta && (!accion || ['anadir', 'repetir'].includes(accion) && /^(?:que|cuando|cuant|a que hora|tengo|hay|coinciden|dime)/.test(t))) accion = 'consultar';
  if (accion === 'consultar' || (pregunta && !accion)) return { ...vacia, ...entenderConsulta(original, t, { catalogo, alias, hoy }) };

  const esFecha = (x) => /\b(hoy|pasado manana|esta semana|la semana que viene|la proxima semana)\b|\bel dia \d{1,2}\b|\bel \d{1,2} de [a-z]+\b/.test(x)
    || /\bmanana\b/.test(x.replace(/\b(?:por|en|de|a)\s+(?:la|las)\s+mananas?\b/g, ' ').replace(/\b\d{1,2}(?:[:.]\d{2})?\s+de la manana\b/g, ' '));
  /* El nombre nuevo de un renombrado («a Mañana deportiva») no es una fecha (C-105). */
  const nvFecha = renombre && renombre.nuevo;
  const fechaConcreta = esFecha(nvFecha ? `${t.slice(0, nvFecha[0])} ${t.slice(nvFecha[1])}` : t);

  const exc = trozoExcepcion(t);
  const ocupadoExc = exc ? [exc] : [];
  const conocidas = nombresEnTexto(t, catalogo, { alias, ocupado: ocupadoExc });
  /* C-106: lo que ya es una cantidad, el dato de un aula o un profesor, o el nombre nuevo, no es una hora ni un día. */
  const cantidades = cantidadesEnTexto(t, conocidas);
  const dato = accion === 'profesor' || accion === 'aula' ? datoDeOrden(t, accion) : null;
  const reservados = [...cantidades.map((c) => [c.desde, c.hasta]), ...(dato ? [[dato.desde, dato.hasta]] : []), ...(renombre && renombre.nuevo ? [renombre.nuevo] : [])];
  const libre = (a, b) => !reservados.some(([x, z]) => a < z && b > x);
  /* C-107: las horas y los días se leen con lo apartado TAPADO (mismas posiciones), no descartando lo que lo pise:
     en «la del lunes de las 12 a la 1.4» el intervalo «de las 12 a la 1» pisaba el aula y se perdía «las 12». */
  const tapado = reservados.reduce((s, [x, z]) => s.slice(0, x) + ' '.repeat(Math.max(0, z - x)) + s.slice(z), t);
  const diasTodos = diasConPapel(tapado).filter((d) => libre(d.pos, d.pos + 1));
  const horasTodas = horasEnTexto(tapado).filter((h) => libre(h.desde, h.hasta));
  const enExc = (x) => exc && x.pos >= exc[0] && x.pos < exc[1];
  const hEnExc = (h) => exc && h.desde >= exc[0] && h.desde < exc[1];
  const diasP = diasTodos.filter((d) => !enExc(d));
  const horasP = horasTodas.filter((h) => !hEnExc(h));
  if (!accion) {
    if ((horasP.length || diasP.length) && /[a-z]{3}/.test(t)) {
      /* Sin verbo: con una actividad (conocida o escrita) y día u hora → añadir; solo día u hora → un fragmento. */
      const sinDatos = t.replace(/\b(?:el|los|la|las|a|de|del|al|y|e|mejor|no|pues|entonces|tambien|pero)\b/g, ' ')
        .replace(new RegExp(`${DIA}s?`, 'g'), ' ').replace(/\b\d{1,2}(?:[:.]\d{2})?\b|\b(?:una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|media|cuarto|manana|tarde|noche|hora|horas|minutos)\b/g, ' ').trim();
      accion = sinDatos.length >= 3 ? 'anadir' : null;
    }
    if (!accion) return { ...vacia, fragmento: true, destino: { ...vacioDestino(), dias: soloDias(diasP), horas: horasP }, objetivo: { ...objetivoDe(t, { finVerbo, inicioVerbo, catalogo, alias, accion: null, ocupado: ocupadoExc, diasP: [], horas: [] }) }, datos: { correccion: /^(?:no|mejor|perdon|digo|me referia|quise decir)\b/.test(t) } };
  }

  /* «Pon la clase de Inglés del martes a las cinco»: «pon» + «la clase de X» que ya existe + «del martes» es moverla, no
     crear otra. (Con «pon Inglés el martes a las cinco», sin «la clase de … del», sigue siendo añadir.) */
  if (accion === 'anadir' && conocidas.length && diasP.some((d) => d.papel === 'origen')
    && new RegExp(`\\b(?:la|las)\\s+(?:clase|clases)\\s+de\\s+${normalizarTexto(conocidas[0].dicho)}`).test(t)) accion = 'mover';
  const datos = { fechaConcreta };
  const destino = vacioDestino();
  let objetivo = null;

  /* Excepción: un selector propio (nombres, días, horas dentro del trozo). */
  const excepto = [];
  if (exc) {
    const tt = t.slice(exc[0], exc[1]);
    const nombres = nombresEnTexto(t, catalogo, { alias }).filter((n) => n.desde >= exc[0] && n.hasta <= exc[1]);
    const dias = soloDias(diasTodos.filter((d) => enExc(d)));
    const horas = horasTodas.filter((h) => hEnExc(h));
    if (nombres.length || dias.length || horas.length) excepto.push({ nombres, dias, horas, parte: parteDelDiaDe(tt) });
    else {
      /* «excepto qumia»: lo exceptuado no se reconoce. Nunca se ignora (se quitaría lo que se quería dejar): va como un
         nombre por resolver, y el plan pregunta o se para. */
      const libre = tt.replace(/^\s*(?:excepto|menos|salvo|quitando|exceptuando|pero no|aparte de|sin contar)\s+/, '').replace(/^(?:(?:la|el|las|los|lo)\s+)?(?:(?:clase|clases|actividad)\s+)?(?:de\s+)?/, '').trim();
      if (libre) {
        const r = resolverNombre(libre, catalogo, { alias });
        excepto.push({ nombres: [{ ...r, nombre: r.nombre || libre, dicho: libre }], dias: [], horas: [], parte: '' });
      }
    }
  }

  switch (accion) {
    case 'anadir': case 'repetir': case 'duplicar': {
      /* El nombre: una actividad conocida, o lo escrito tras el verbo («Robótica», «Dibujo técnico»). */
      const verbo = t.match(/\b(?:pon(?:me|la|lo|es)?|metes|anades|apuntas|agregas|anade|anadir|mete(?:me)?|meter|crea|crear|apunta(?:me)?|apuntar|agrega|agregar|incluye|quiero(?: tener)?|necesito|me gustaria(?: tener)?|repite(?:la|lo)?|duplica(?:la|lo)?|copia(?:la|lo)?|haz lo mismo con|tambien)\b/);
      const desde = verbo ? verbo.index + verbo[0].length : 0;
      const escrito = nombreLibre(original, t, desde);
      const relA = !horasP.length ? t.match(RE_RELACION) : null;
      const conocida = (relA ? conocidas.filter((n) => n.desde < relA.index) : conocidas)[0] || null;
      const claveEscrito = normalizarTexto(escrito).trim();
      const masLargo = conocida && claveEscrito && claveEscrito !== normalizarTexto(conocida.nombre).trim()
        && claveEscrito.includes(normalizarTexto(conocida.dicho).trim()) && claveEscrito.length > conocida.dicho.length + 1;
      if (accion === 'anadir') {
        if (conocida && !masLargo) datos.nombre = conocida;
        else if (escrito && esPalabraDeNombre(claveEscrito.split(' ')[0])) {
          const r = resolverNombre(escrito, catalogo, { alias });
          datos.nombre = { ...r, nombre: r.estado === 'ninguno' || masLargo ? escrito : r.nombre, dicho: escrito, nuevo: r.estado === 'ninguno' || masLargo };
        }
      }
      objetivo = objetivoDe(t, { finVerbo, inicioVerbo, catalogo, alias, accion, ocupado: ocupadoExc, diasP: diasP.filter((d) => d.papel === 'origen'), horas: [] });
      if (accion !== 'anadir' && !objetivo.nombres.length && conocida) objetivo.nombres = [conocida];
      destino.dias = soloDias(diasP.filter((d) => d.papel !== 'origen' && d.papel !== 'excluido'));
      destino.horas = horasP;
      destino.primeraHora = /\ba\s+primera\s+hora\b/.test(t);
      destino.ultimaHora = /\ba\s+ultima\s+hora\b/.test(t);
      destino.duracion = duracionDelTexto(t);
      destino.mantenerHora = /\b(?:misma hora|a la misma hora|igual hora)\b/.test(t);
      /* «Pon Física después de Matemáticas»: la nueva va justo tras esa (en su día). */
      const rel = t.match(RE_RELACION);
      if (rel && !horasP.length) {
        const sub = conocidas.filter((n) => n.desde >= rel.index + rel[0].length).slice(0, 1);
        if (sub.length) destino.relacion = { tipo: /antes|anterior/.test(rel[2]) ? 'antes' : 'despues', nombres: sub };
        if (sub.length && datos.nombre && normalizarTexto(datos.nombre.nombre) === normalizarTexto(sub[0].nombre)) datos.nombre = conocidas.find((n) => n.desde < rel.index) || null;
      }
      if (accion === 'repetir' && /\bhaz lo mismo\b|\blo mismo (?:con|para)\b/.test(t)) datos.loMismo = true;
      break;
    }
    case 'quitar': case 'dia_libre': {
      objetivo = objetivoDe(t, { finVerbo, inicioVerbo, catalogo, alias, accion, ocupado: ocupadoExc, diasP, horas: horasP });
      if (accion === 'dia_libre') {
        objetivo.alcance = 'todas';
        if (!objetivo.dias.length && !objetivo.horas.length && !objetivo.parte && !objetivo.anafora) datos.faltaDia = true;
      }
      break;
    }
    case 'mover': case 'desplazar': case 'cambiar_duracion': {
      /* Días: «del X» del objetivo, «al X» del destino; neutros, los decide el plan (`diaNeutro`). */
      const origen = diasP.filter((d) => d.papel === 'origen');
      const dest = diasP.filter((d) => d.papel === 'destino');
      const neutros = diasP.filter((d) => d.papel === 'neutro');
      /* Horas: con dos, la primera es del objetivo y la última del destino. Con una: del objetivo si va con «la de las…»,
         «que tengo a las…», o entre el día de origen y el de destino; si no, del destino. */
      let horasObj = []; let horasDest = [];
      if (horasP.length >= 2) { horasObj = horasP.slice(0, -1); horasDest = horasP.slice(-1); } else if (horasP.length === 1) {
        const h = horasP[0];
        if (accion === 'desplazar' || horaEsDelObjetivo(t, h, dest)) horasObj = [h]; else horasDest = [h];
      }
      objetivo = objetivoDe(t, { finVerbo, inicioVerbo, catalogo, alias, accion, ocupado: ocupadoExc, diasP: origen, horas: horasObj });
      if (neutros.length === 1 && !origen.length && !dest.length) objetivo.diaNeutro = neutros[0].dia;
      else if (neutros.length) {
        if (dest.length) objetivo.dias = [...new Set([...objetivo.dias, ...soloDias(neutros)])];
        else destino.dias = soloDias(neutros);
      }
      destino.dias = [...new Set([...destino.dias, ...soloDias(dest)])];
      destino.horas = horasDest;
      if (accion === 'desplazar') destino.desplazamiento = desplazamientoDelTexto(t);
      if (accion === 'cambiar_duracion') {
        destino.duracion = duracionDelTexto(t);
        destino.soloFin = /\b(?:acabe|termine|acaben|terminen|alarga|acorta|hasta)\b/.test(t) && !destino.duracion;
        destino.soloInicio = /\b(?:empiece|empiecen|empieza|comience)\b/.test(t);
        if (/\bacorta/.test(t) && destino.duracion) datos.acortar = true;
        if (/\balarga/.test(t) && destino.duracion && !/\b(?:a|hasta|que dure|para que dure)\s+(?:una|un|dos|tres|cuatro|cinco|media|\d)/.test(t)) datos.alargarEn = destino.duracion;
        /* C-106: «media hora más / menos», «ponle / dale …», «quítale / réstale …»: se suma o se resta a lo que dura. */
        const rel = t.match(new RegExp(DUR_RELATIVA));
        const restar = /\b(?:quita|resta|recorta)(?:le|les|la|lo)?\b/.test(t) || (rel && rel[1] === 'menos');
        const sumar = !restar && ((rel && rel[1] === 'mas') || /\b(?:pon|da|anade|suma)(?:le|les|la|lo)?\b/.test(t));
        if (destino.duracion && restar) { datos.acortar = true; delete datos.alargarEn; }
        else if (destino.duracion && sumar) datos.alargarEn = destino.duracion;
        /* Cuánto más o menos dura una ACTIVIDAD dicha por su nombre, sin artículo («a Inglés»): todas sus clases, como
           quitarla o cambiarle el profesor (C-104). Con «la de Inglés» sigue siendo una y se pregunta cuál. */
        if ((datos.acortar || datos.alargarEn) && objetivo.alcance === 'indefinido' && objetivo.nombres.length) objetivo.alcance = 'todas';
      }
      if (accion === 'mover') {
        destino.mantenerDia = /\b(?:deja|dejando|manten|mantén|manteniendo|conserva)\w*\s+(?:el\s+)?dia\s+(?:igual|como esta)\b|\bmismo dia\b|\bel dia igual\b/.test(t);
        destino.mantenerHora = /\b(?:deja|dejando|manten|mantén|conserva)\w*\s+(?:la\s+)?hora\s+(?:igual|como esta)\b|\bmisma hora\b|\ba la misma hora\b/.test(t);
        if (/\bcambia(?:r)?\s+(?:la\s+)?hora\b/.test(t) && !destino.horas.length) datos.faltaHora = true;
        if (/\bcambia(?:r)?\s+(?:el\s+)?dia\b/.test(t) && !destino.dias.length) datos.faltaDia = true;
        const rel = t.match(RE_RELACION);
        /* «Mueve Biología después de Física»: con el nombre antes y sin «la que tengo…», es adónde va. */
        if (rel && objetivo.relacion && !destino.horas.length && objetivo.nombres.some((x) => x.desde < rel.index)
          && !/\b(?:la|el|las|los|lo)\s+(?:que|de)\b/.test(t.slice(0, rel.index))) {
          destino.relacion = objetivo.relacion;
          objetivo.relacion = null;
        }
        if (rel && !destino.horas.length && objetivo.relacion == null && !destino.relacion) {
          const sub = conocidas.filter((n) => n.desde >= rel.index + rel[0].length).slice(0, 1);
          if (sub.length) { destino.relacion = { tipo: /antes|anterior/.test(rel[2]) ? 'antes' : 'despues', nombres: sub }; objetivo.nombres = objetivo.nombres.filter((n) => n.desde < rel.index); }
        }
      }
      break;
    }
    case 'renombrar': case 'sustituir': {
      /* C-105: la referencia es todo lo que NO es el nombre nuevo (delante o detrás del verbo); sus días y horas son del
         selector. «la de las seis no es Física, es Química» · «ponle Física a Matemáticas» · «cambia el nombre de la de
         las diez a Tecnología» · «la clase del martes, cámbiale el nombre» · «en vez de Música pon Plástica». */
      const pr = renombre || { nuevo: null };
      const nv = pr.nuevo;
      const enNuevo = (pos) => Boolean(nv) && pos >= nv[0] && pos < nv[1];
      const ocup = [...ocupadoExc, ...(nv ? [nv] : [])];
      objetivo = objetivoDe(t, { finVerbo, inicioVerbo, catalogo, alias, accion: 'renombrar_ref', ocupado: ocup, diasP: diasP.filter((d) => !enNuevo(d.pos)), horas: horasP.filter((h) => !enNuevo(h.desde)) });
      /* Un nombre de referencia que no es de ninguna actividad («cambia el nombre de Qumica»): va sin resolver, para que el
         plan diga que no está (nunca se toma como «ninguna referencia»). */
      let sinRasgos = !objetivo.nombres.length && !objetivo.dias.length && !objetivo.horas.length && !objetivo.parte && !objetivo.posicion && !objetivo.relacion && !objetivo.anafora;
      /* «Llámala Coro», «renómbrala», «cámbiale el nombre» sin más: el clítico apunta a la clase de la que se habla. */
      if (sinRasgos && /\b(?:llama|renombra|cambia)(?:la|lo|las|los|le)\b/.test(t)) { objetivo.anafora = true; objetivo.anaforaClitico = true; sinRasgos = false; }
      if (sinRasgos) {
        const resto = (nv ? t.slice(0, nv[0]) + ' ' + t.slice(nv[1]) : t)
          .replace(/\b(?:cambia(?:le|r|rle|la|lo)?|cambiale|quiero|quisiera|queria|me gustaria|el|la|las|los|lo|de|del|a|al|nombre|nombres|renombra(?:r|la|lo|las|los)?|ponle|pon|poner|ponerle|que|se|llama|llame|llamala|llamalo|como|por|corrige|corregir|sustituye|reemplaza|en|vez|lugar|clase|clases|actividad|actividades|asignatura|asignaturas|todas|todos|todo|ahora|ya|no|es|sino|y|solo|solamente|una|uno|tengo|hay|mi|mis|su|sus|le|me|porfa|favor|modifica(?:r)?|esa|ese|otra|otro)\b/g, ' ')
          .replace(/[^a-z0-9ñ ]/g, ' ').replace(/\s+/g, ' ').trim();
        const palabras = resto ? resto.split(' ') : [];
        if (palabras.length >= 1 && palabras.length <= 4 && resto.length >= 3 && esPalabraDeNombre(palabras[0])) {
          const r = resolverNombre(resto, catalogo, { alias });
          objetivo.nombres.push({ ...r, nombre: r.nombre || resto, dicho: resto, desde: -1, hasta: -1 });
        }
      }
      if (accion === 'sustituir') destino.dias = [];
      /* «No se llama Inglés, se llama Biología»: el nombre estaba mal → toda la actividad, salvo que se señale una clase. */
      if (pr.correccion) { objetivo.correccion = true; if (objetivo.alcance === 'indefinido') objetivo.alcance = 'todas'; }
      /* «La actividad de las seis no es Física, es Química»: el selector es «la de las seis» (+ el nombre viejo si encaja). */
      if (/\bno es\b/.test(t) && objetivo.horas.length) objetivo.nombreViejoOpcional = true;
      if (nv && pr.contexto) datos.nombreDelContexto = true;
      else if (nv) {
        const limpio = original.slice(nv[0], nv[1]).trim().replace(/[.,;!?]+$/, '').trim();
        const r = resolverNombre(limpio, catalogo, { alias });
        datos.nombreNuevo = { ...r, nombre: r.estado === 'exacto' || r.estado === 'seguro' ? r.nombre : limpio, dicho: limpio, nuevo: !['exacto', 'seguro'].includes(r.estado) };
      }
      break;
    }
    case 'intercambiar': {
      objetivo = objetivoDe(t, { finVerbo, inicioVerbo, catalogo, alias, accion, ocupado: ocupadoExc, diasP, horas: horasP });
      break;
    }
    case 'profesor': case 'aula': {
      /* El dato («a la 2.3», «es Luis») ya está apartado (C-106): sus números no son horas. Lo de antes es el objetivo. */
      const valor = dato ? dato.valor : '';
      const pos = dato ? dato.desde : -1;
      const ocup = pos >= 0 ? [...ocupadoExc, [pos, pos + valor.length]] : ocupadoExc;
      objetivo = objetivoDe(t, { finVerbo, inicioVerbo, catalogo, alias, accion, ocupado: ocup, diasP, horas: horasP.filter((h) => pos < 0 || h.hasta <= pos) });
      if (pos >= 0) {
        const orig = original.slice(pos, pos + valor.length).replace(/[.,;!?]+$/, '').trim();
        const v = orig.replace(/^(?:el|la)\s+/i, (x) => (accion === 'aula' ? x : '')).trim();
        /* «en el aula 2.3» → el aula es «2.3» (la palabra «aula» no es parte de su nombre; C-106). */
        datos[accion === 'profesor' ? 'profesor' : 'aula'] = accion === 'profesor' ? nombreBonito(v) : v.replace(/^aula\s+(?=\S)/i, '');
      }
      if (accion === 'profesor' && datos.profesor && objetivo.nombres.some((n) => normalizarTexto(datos.profesor).includes(normalizarTexto(n.dicho)))) {
        objetivo.nombres = objetivo.nombres.filter((n) => !normalizarTexto(datos.profesor).includes(normalizarTexto(n.dicho)));
      }
      break;
    }
    case 'copiar_dia': {
      const igual = /\bigual que\b/.test(t);
      const [a, b] = diasP.map((x) => x.dia);
      datos.diaOrigen = igual ? (b ?? null) : (a ?? null);
      datos.diaDestino = igual ? (a ?? null) : (b ?? null);
      if (/\b(sustituye|sustituyendo|reemplaza|borrando lo que (?:hay|haya))\b/.test(t)) datos.sustituir = true;
      objetivo = null;
      break;
    }
    case 'organizar': {
      datos.dias = soloDias(diasP.filter((d) => d.papel !== 'excluido'));
      datos.excluidos = soloDias(diasTodos.filter((d) => d.papel === 'excluido'));
      const hs = t.match(/\b(\d{1,2}(?:[.,]5)?|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez)\s+horas?(?:\s+y\s+media)?\b(?=[^.]*\b(?:a la semana|semanales|por semana|de\b|en\b|a\b))/);
      if (hs && !/\bdura|cada (?:sesion|vez|una)\b/.test(t.slice(Math.max(0, hs.index - 12), hs.index))) datos.horasSemana = numero(hs[1]) + (/y media/.test(hs[0]) ? 0.5 : 0);
      const ses = t.match(/\b(\d|dos|tres|cuatro|cinco|seis|siete)\s+(?:dias|veces|sesiones|ratos)\b/) || t.match(/\ben\s+(\d|dos|tres|cuatro|cinco|seis|siete)\s+(?:dias|veces|sesiones)\b/);
      if (ses) datos.sesiones = numero(ses[1]);
      const tSin = datos.horasSemana && hs ? t.replace(hs[0], ' ') : t;
      const d = duracionDelTexto(tSin);
      if (d) datos.duracion = d;
      datos.parteDelDia = parteDelDiaDe(t);
      const conocida = conocidas[0];
      if (conocida) datos.nombre = conocida;
      else {
        const de = original.match(/\bhoras?\s+(?:y\s+media\s+)?(?:a la semana\s+)?de\s+([^,.]+?)(?=$|,|\.|\s+(?:por|los|el|en|entre|cada|repartid|a la)\b)/i)
          || original.match(/\b(?:quiero(?: tener)?|reparte|organiza(?:me)?|distribuye|encaja)\s+(?:las horas de\s+)?([^\d,.]+?)(?=\s+(?:\d|una|dos|tres|cuatro|cinco|seis|siete|en|entre|por|los|el|a)\b|$)/i);
        if (de) datos.nombre = { nombre: de[1].trim(), estado: 'ninguno', nuevo: true, dicho: de[1].trim() };
      }
      if (datos.nombre) datos.nombre.nombre = String(datos.nombre.nombre).replace(/^\s*(?:\d+|una|dos|tres|cuatro|cinco)\s+horas?\s+(?:y\s+media\s+)?(?:de\s+)?/i, '').trim();
      objetivo = null;
      break;
    }
    case 'deshacer': case 'cancelar':
      objetivo = null;
      break;
    default:
      objetivo = objetivoDe(t, { finVerbo, inicioVerbo, catalogo, alias, accion, ocupado: ocupadoExc, diasP, horas: horasP });
  }
  /* «si no cabe el jueves, prueba el viernes»: los días de después del «si no» son una alternativa del destino. */
  if (['anadir', 'mover', 'duplicar', 'repetir', 'desplazar'].includes(accion)) {
    const sino = t.match(new RegExp(`\\bsi no (?:cabe|puede|hay sitio|hay hueco|se puede|va|entra)(?:\\s+(?:el|los)\\s+(${DIA})s?)?\\b`));
    if (sino) {
      const fin = sino.index + sino[0].length;
      const alt = diasP.filter((d) => d.pos >= fin);
      let cond = soloDias(diasP.filter((d) => d.pos >= sino.index && d.pos < fin));
      /* «Pon Inglés el lunes, y si no cabe el martes»: sin nada detrás, el día del «si no» es la alternativa (no la
         condición), salvo que sea el mismo día que ya se ha dicho antes. */
      const antesDelSino = soloDias(diasP.filter((d) => d.pos < sino.index));
      const altDeCond = !alt.length && cond.length && !cond.some((d) => antesDelSino.includes(d));
      if (alt.length || altDeCond) {
        const altDias = altDeCond ? cond : soloDias(alt);
        if (altDeCond) cond = [];
        const origen = soloDias(diasP.filter((d) => d.papel === 'origen'));
        destino.dias = destino.dias.filter((d) => !altDias.includes(d) || cond.includes(d));
        if (objetivo) objetivo.dias = objetivo.dias.filter((d) => origen.includes(d) || (!altDias.includes(d) && !cond.includes(d)));
        destino.alternativas = [{ dias: altDias }];
      }
    }
  }
  if (objetivo) objetivo.excepto = excepto;
  /* C-106 · «las tres de Matemáticas»: cuántas se dicen (el plan comprueba que cuadra) y que son todas esas. */
  if (objetivo && cantidades.length) { objetivo.cantidad = cantidades[0].n; objetivo.alcance = 'todas'; }
  /* C-105 (R4): «solo la del viernes», «cambia solamente esa», «una, no todas»: corrige el alcance de la orden anterior. */
  if (/\b(?:solo|solamente|unicamente)\s+(?:a\s+|de\s+)?(?:la|el|una|uno|esa|ese|esta|este)\b|\buna\s*,?\s+no\s+(?:de\s+|a\s+)?todas\b|\bno\s+(?:de\s+|a\s+)?todas\b/.test(t)) {
    datos.restringe = true;
    if (objetivo && /\buna\b/.test(t) && !lista(objetivo.dias).length && !lista(objetivo.horas).length && !objetivo.posicion) { objetivo.sinTodas = true; objetivo.alcance = 'uno'; }
  }
  if (accion === 'mover' && /\bcambia(?:la|lo|las|los|le|r|rle)?\b/.test(t) && !/\b(?:mueve|muevela|pasa|traslada|lleva)\w*\b/.test(t)) datos.cambiaSinMas = true;
  return { accion, objetivo, destino, datos, texto: original, original: crudo, fragmento: false };
}

/* ── Consultas ──────────────────────────────────────────────────────────── */

function entenderConsulta(original, t, { catalogo, alias, hoy }) {
  const diasP = diasConPapel(t);
  const horas = horasEnTexto(t);
  const nombres = nombresEnTexto(t, catalogo, { alias });
  let consulta = 'semana';
  if (/\b(?:coinciden|se solapan|solapan|choques?|se pisan|coincide algo)\b/.test(t)) consulta = 'coinciden';
  else if (/\bcuant[ao]s?\s+(?:horas|tiempo|clases|veces|dias)\b.*\b(?:libre|libres)\b|\bcuanto tiempo libre\b|\btiempo libre\b|\bhuecos?\b|\blibres?\b|\bsin nada\b/.test(t)) consulta = 'huecos';
  else if (/\bcuant[ao]s?\s+(?:horas|clases|veces|dias|sesiones)\b/.test(t) && nombres.length) consulta = 'cuanto';
  else if (/\ba que hora\s+(?:acabo|termino|salgo|acaba|termina)\b|\bcuando (?:acabo|termino|salgo)\b/.test(t)) consulta = 'acabo';
  else if (/\ba que hora\s+(?:empiezo|entro|empieza|comienzo)\b|\bcuando (?:empiezo|entro)\b/.test(t)) consulta = 'empiezo';
  else if (/\b(?:despues de|antes de|tras)\b/.test(t) && nombres.length) consulta = 'relacion';
  else if (horas.length) consulta = 'hora';
  else if (/^\s*(?:cuando|a que hora|que dias|en que dias|que dia)\b/.test(t) && nombres.length) consulta = 'actividad';
  else if (nombres.length && /\b(?:tengo|hay|toca)\b/.test(t)) consulta = 'actividad';
  else if (diasP.length) consulta = 'dia';
  let dias = soloDias(diasP);
  /* «mañana», «hoy», «pasado mañana»: en una consulta se responden con su día de la semana (y se dice). */
  let fecha = null;
  const tSin = t.replace(/\b(?:por|en|de|a)\s+(?:la|las)\s+mananas?\b/g, ' ').replace(/\b\d{1,2}(?:[:.]\d{2})?\s+de la manana\b/g, ' ');
  const rel = /\bpasado manana\b/.test(tSin) ? 2 : /\bmanana\b/.test(tSin) ? 1 : /\bhoy\b/.test(tSin) ? 0 : null;
  if (rel !== null && /^\d{4}-\d{2}-\d{2}$/.test(String(hoy))) {
    const d = new Date(`${hoy}T12:00:00`); d.setDate(d.getDate() + rel);
    const dia = d.getDay() === 0 ? 7 : d.getDay();
    fecha = { relativa: rel, dia };
    if (!dias.length) dias = [dia];
    if (consulta === 'semana') consulta = 'dia';
  }
  const relM = t.match(/\b(despues de|antes de|tras)\b/);
  return {
    accion: 'consultar',
    objetivo: { nombres, dias, horas, parte: horas.length ? '' : parteDelDiaDe(t), posicion: null, relacion: null, alcance: 'todas', excepto: [], anafora: RE_ANAFORA.test(t), otra: false, demas: false, diaNeutro: null },
    destino: vacioDestino(),
    datos: { consulta, fecha, relacion: relM ? (/antes/.test(relM[1]) ? 'antes' : 'despues') : null },
  };
}

/** ¿Este texto suelto es una orden nueva (con verbo de orden) o un dato para completar la anterior? */
export const esOrdenCompleta = (texto) => {
  const t = normalizarTexto(limpiarDictado(texto));
  return REGLAS.some(([id, re]) => id !== 'cancelar' && re.test(t));
};
export { diaDeForma };
