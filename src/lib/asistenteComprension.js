/**
 * El Asistente de Horarios · COMPRENSIÓN (C-112, `docs/26`).
 *
 * La capa que va DELANTE del entendimiento por reglas (`asistenteEntender.js`). Su trabajo es entender QUÉ quiere hacer
 * Josué aunque lo diga a su manera, y decírselo al motor de siempre con una frase que el motor ya sabe ejecutar sin
 * equivocarse (identidad de las actividades, Deshacer, nombres repetidos: C-105…C-108 siguen siendo suyos).
 *
 *   mensaje ──► 1 · léxico: erratas de verbos y días, verbos por su LEMA (no por su forma), horas «17 horas»
 *           ──► 2 · cláusulas: una por acción, aunque la segunda no lleve verbo («borra Música, y Historia al viernes»)
 *           ──► 3 · papeles de cada cláusula: actividad existente, nombre nuevo, días, horas, duración, profesor, aula,
 *                   marcas de cambio («mejor», «en vez del jueves»), de repetición («a diario») y de queja («no está bien»)
 *           ──► 4 · decisión: el MARCO (qué se hace) sale del verbo Y de los papeles Y del horario (si la actividad existe,
 *                   «Historia el viernes» es moverla; si no existe, es crearla)
 *           ──► 5 · realización: la orden canónica para el motor (o una pregunta: «¿Qué le cambio a Historia?»)
 *
 * Determinista y local, sin IA ni red (C-103, DA-09). Lo que no entiende lo deja como estaba: el motor de reglas
 * responde como siempre (nunca se inventa una orden). Solo reescribe cuando el marco que decide difiere del que leería
 * el motor o cuando el motor leería mal un papel (el nombre de una actividad nueva).
 */
import { normalizarTexto, limpiarDictado, separarOrdenes, diasConPapel, horasEnTexto, duracionDelTexto, soloDias, nombreDia } from './asistenteLenguaje';
import { nombresEnTexto, distancia, nombreBonito, resolverNombre } from './asistenteNombres';
import { entenderOrden } from './asistenteEntender';

/* ══ 1 · Léxico ════════════════════════════════════════════════════════
   Los verbos se reconocen por su LEMA: cada lema da sus formas (imperativo, infinitivo, presente, subjuntivo) y a todas
   se les pueden pegar pronombres («quítamela», «pásasela»). Un lema pertenece a un MARCO y el marco tiene su verbo
   canónico, el que entiende el motor. Añadir un verbo nuevo es añadir su lema, no sus frases. */
const MARCOS = Object.freeze({
  QUITAR: 'quita', CREAR: 'anade', MOVER: 'mueve', MODIFICAR: 'cambia', NOMBRAR: 'renombra', ALARGAR: 'alarga',
  ACORTAR: 'acorta', ADELANTAR: 'adelanta', RETRASAR: 'retrasa', IMPARTIR: '', DESHACER: 'deshaz', CANCELAR: 'cancela',
});
/* [marco, raíz, conjugación]: la conjugación genera las formas a partir de la raíz (ar: quit-a, quit-ar, quit-e…). */
const LEMAS = [
  ['QUITAR', 'quit', 'ar'], ['QUITAR', 'borr', 'ar'], ['QUITAR', 'elimin', 'ar'], ['QUITAR', 'saq|sac', 'ar'], ['QUITAR', 'suprim', 'ir'],
  ['QUITAR', 'anul', 'ar'], ['QUITAR', 'tach', 'ar'], ['QUITAR', 'carg', 'ar'], ['QUITAR', 'descart', 'ar'],
  ['CREAR', 'anad', 'ir'], ['CREAR', 'met', 'er'], ['CREAR', 'apunt', 'ar'], ['CREAR', 'agreg', 'ar'], ['CREAR', 'inclu', 'ir'],
  ['CREAR', 'cre', 'ar'], ['CREAR', 'program', 'ar'], ['CREAR', 'reserv', 'ar'], ['CREAR', 'pon|pong|pondr', 'er'],
  ['MOVER', 'muev|mov', 'er'], ['MOVER', 'pas', 'ar'], ['MOVER', 'traslad', 'ar'], ['MOVER', 'llev', 'ar'], ['MOVER', 'corr', 'er'],
  ['MOVER', 'mud', 'ar'], ['MOVER', 'recoloc', 'ar'], ['MOVER', 'reubic', 'ar'],
  ['MODIFICAR', 'cambi', 'ar'], ['MODIFICAR', 'modific', 'ar'], ['MODIFICAR', 'edit', 'ar'], ['MODIFICAR', 'retoc', 'ar'],
  ['MODIFICAR', 'arregl', 'ar'], ['MODIFICAR', 'ajust', 'ar'], ['MODIFICAR', 'actualiz', 'ar'], ['MODIFICAR', 'toc', 'ar'],
  ['NOMBRAR', 'renombr', 'ar'], ['NOMBRAR', 'llam', 'ar'], ['NOMBRAR', 'bautiz', 'ar'],
  ['ALARGAR', 'alarg', 'ar'], ['ALARGAR', 'ampli', 'ar'], ['ALARGAR', 'estir', 'ar'], ['ALARGAR', 'prolong', 'ar'], ['ALARGAR', 'extiend|extend', 'er'],
  ['ACORTAR', 'acort', 'ar'], ['ACORTAR', 'reduc|reduzc', 'ir'], ['ACORTAR', 'recort', 'ar'],
  ['ADELANTAR', 'adelant', 'ar'], ['RETRASAR', 'retras', 'ar'], ['RETRASAR', 'atras', 'ar'],
  ['IMPARTIR', 'impart', 'ir'],
];
const TERMINACIONES = {
  ar: ['a', 'ar', 'e', 'o', 'as', 'es', 'ad', 'ais', 'amos', 'emos', 'an', 'en', 'ando', 'ado', 'ada'],
  er: ['e', 'er', 'a', 'o', 'es', 'as', 'ed', 'emos', 'amos', 'en', 'an', 'iendo', 'ido', 'ida', ''],
  ir: ['e', 'ir', 'a', 'o', 'es', 'as', 'id', 'imos', 'amos', 'en', 'an', 'iendo', 'ido', 'ida', 'ye', 'ya', 'yo'],
};
/* Formas que no salen de raíz + terminación. */
const IRREGULARES = { pon: 'CREAR', poner: 'CREAR', haz: '', deshaz: 'DESHACER', deshacer: 'DESHACER', cancela: 'CANCELAR' };
const FORMAS = (() => {
  const m = new Map();
  for (const [marco, raices, conj] of LEMAS) {
    for (const raiz of raices.split('|')) for (const fin of TERMINACIONES[conj]) { const f = raiz + fin; if (f.length >= 3 && !m.has(f)) m.set(f, marco); }
  }
  for (const [f, marco] of Object.entries(IRREGULARES)) m.set(f, marco);
  /* Formas que chocan con palabras de otra clase: «pasa» sí, pero «paso», «pase», «corre(r)», «toca(r)», «llama(do)» se
     quedan solo donde su sitio dice que son verbo (lo decide `verboDe`). «carga» solo con pronombre («cárgate»). */
  ['paso', 'pasado', 'pasada', 'corro', 'corres', 'toca', 'toco', 'tocas', 'tocado', 'llamado', 'llamada', 'carga', 'cargo', 'cargas', 'cargado',
    'cree', 'creo', 'crees', 'creen', 'crea', 'pon', 'ponen', 'mete', 'llamas', 'cambio', 'cambios', 'reserva', 'programa', 'programas', 'corta', 'pase', 'pasen', 'meto']
    .forEach((f) => { if (!['pon', 'crea', 'mete'].includes(f)) m.delete(f); });
  return m;
})();
/* Formas que solo son una orden con pronombre: «cárgate Música» (sí), «carga» (no). */
const INICIALES = { programa: 'CREAR', reserva: 'CREAR', toca: 'MODIFICAR', crea: 'CREAR' };
const SOLO_CON_PRONOMBRE = { carga: 'QUITAR', toca: 'MODIFICAR', pasa: 'MOVER', llama: 'NOMBRAR' };
const CLITICOS = /(?:me|te|se|nos|os)?(?:la|lo|las|los|le|les|me|te|se|nos)?$/;

/** Una palabra (normalizada) → { marco, canon, clitico } si es un verbo de orden, o null. */
export function verboDe(palabra) {
  const p = String(palabra || '');
  if (p.length < 3) return null;
  if (FORMAS.has(p)) return { marco: FORMAS.get(p), base: p, clitico: '' };
  /* Con pronombres pegados: se prueban los cortes de derecha a izquierda («quitamela» → «quita» + «mela»). */
  for (let k = 2; k <= Math.min(6, p.length - 3); k++) {
    const base = p.slice(0, -k); const cola = p.slice(-k);
    if (!CLITICOS.test(cola) || cola.replace(CLITICOS, '') !== '') continue;
    const marco = FORMAS.get(base) || SOLO_CON_PRONOMBRE[base] || null;
    if (marco !== undefined && marco !== null) return { marco, base, clitico: cola };
  }
  return null;
}

/* Las palabras que se corrigen si llegan con una errata: los días (en cualquier sitio) y los verbos (donde empieza una
   orden). Nunca un nombre de actividad nueva: el nombre que Josué escribe es el que vale (los de las existentes los
   reconoce `resolverNombre`, que ya tolera erratas). */
const DIAS = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'];
const VERBOS_CANON = ['quita', 'borra', 'elimina', 'mueve', 'pasa', 'cambia', 'anade', 'pon', 'mete', 'crea', 'apunta', 'alarga', 'acorta', 'adelanta', 'retrasa', 'renombra', 'deshaz', 'modifica', 'traslada', 'agrega'];
function corregirPalabra(p, lista, max) {
  if (p.length < 4 || lista.includes(p)) return p;
  let mejor = null; let dMejor = 99; let empate = false;
  for (const w of lista) {
    if (Math.abs(w.length - p.length) > max) continue;
    const d = distancia(p, w);
    if (d < dMejor) { mejor = w; dMejor = d; empate = false; } else if (d === dMejor) empate = true;
  }
  return mejor && dMejor <= max && !empate && mejor[0] === p[0] ? mejor : p;
}
const INICIO_ORDEN = /^(?:y|e|luego|despues|tambien|ademas|pues|vale|oye|porfa|ahora|entonces)$/;

/** Las erratas de verbos (al empezar una orden) y de días; las horas «a las 17 horas». Conserva el resto tal cual. */
export function corregirLexico(texto, { catalogo = [] } = {}) {
  const nombresCat = new Set(catalogo.flatMap((c) => normalizarTexto(c).split(/\s+/)));
  let inicio = true;
  let previa = '';
  const partes = String(texto).split(/(\s+|[,.;:]+)/);
  for (let i = 0; i < partes.length; i++) {
    const w = partes[i];
    if (!w || /^\s+$/.test(w)) continue;
    if (/^[,.;:]+$/.test(w)) { inicio = true; continue; }
    const n = normalizarTexto(w);
    if (!/^[a-zñ]+$/.test(n) || nombresCat.has(n)) { inicio = false; previa = n; continue; }
    if (INICIO_ORDEN.test(n)) { previa = n; continue; }
    /* Un día con errata solo donde va un día («el juebes», «al miercles», «cada lunse»): «las de mates» es Matemáticas. */
    const dia = /^(?:el|los|al|del|cada|este|proximo|y|hasta|desde)$/.test(previa) && !resolverNombre(n, catalogo).nombre ? corregirPalabra(n, DIAS, 1) : n;
    previa = n;
    if (dia !== n) { partes[i] = dia; inicio = false; continue; }
    if (inicio && !verboDe(n)) {
      const v = corregirPalabra(n, VERBOS_CANON, n.length >= 6 ? 2 : 1);
      if (v !== n) partes[i] = v;
    }
    inicio = false;
  }
  return partes.join('')
    /* Otras formas de decir «después de» y «antes de» («la que sigue al recreo», «la que va antes de Física»). */
    .replace(/\b(?:que\s+)?(?:sigue|va\s+justo\s+despues|viene\s+despues|viene\s+justo\s+despues)\s+(?:a|al|de|del)\b/gi, (m) => (/\b(?:al|del)$/i.test(m) ? 'que va despues del' : 'que va despues de'))
    .replace(/\b(?:que\s+)?(?:precede|va\s+justo\s+antes)\s+(?:a|al|de|del)\b/gi, (m) => (/\b(?:al|del)$/i.test(m) ? 'que va antes del' : 'que va antes de'))
    /* «ahora», «ya», «a partir de ahora» al final no son parte de un nombre («Música se llama Coro ahora»). */
    .replace(/\s*,?\s+(?:ahora|ya|desde\s+ahora|a\s+partir\s+de\s+ahora|de\s+ahora\s+en\s+adelante)\s*[.!]*$/i, '')
    /* «Deshazte de Música», «líbrate de Música»: es quitarla, no deshacer el último cambio. */
    .replace(/\b(?:desh[aá]z(?:te|me)|l[ií]brate|qu[ií]tate(?:\s+de\s+encima)?)\s+de\b/gi, 'quita')
    .replace(/\b(?:las\s+)?(?:doce|12)\s+(?:del|de\s+la)\s+mediod[ií]a\b/gi, 'las 12:00').replace(/\bal\s+mediod[ií]a\b/gi, 'a las 12:00')
    /* «una de Matemáticas», «solo una de las de…»: UNA, no todas (se pregunta cuál si hay varias). */
    .replace(/\b(?:solo\s+|solamente\s+)?(?:una|alguna)\s+de\s+(?:las\s+(?:clases\s+)?de\s+)?(?=[a-zñáéíóú])/gi, 'la de ')
    .replace(/\b((?:a|de|desde|hasta|sobre)\s+las?)\s+(\d{1,2})\s*(?:horas|h)\b/gi, '$1 $2:00')
    .replace(/\b(a|de|desde|hasta)\s+las?\s+(1[3-9]|2[0-3])\s+de\s+la\s+(?:tarde|noche)\b/gi, '$1 las $2:00');
}

/* ══ 3 · Papeles de una cláusula ════════════════════════════════════════ */

/* «que se llame Entrene», «llamada Entrene», «de nombre Entrene», «actividad nueva: Entrene», «nueva actividad Entrene». */
const RE_INTRODUCE_NOMBRE = /\b(?:que\s+se\s+llam[ae]n?|llamad[ao]s?|que\s+llamaremos|de\s+nombre|con\s+(?:el\s+)?nombre(?:\s+de)?|(?:actividad|clase|asignatura)\s+nueva\s*:?|nueva\s+(?:actividad|clase|asignatura)\s*:?|(?:actividad|clase)\s*:|(?:una\s+)?nueva\s*:|(?:un\s+)?(?:hueco|sitio|espacio)\s+(?:para|a)(?:\s+(?:el|la))?)\s+/;
/* Lo que corta un nombre: gramática, días, horas, repetición, duración. */
const CORTE_NOMBRE = /\s+(?:(?:que|todos|todas|cada|a|al|el|los|las|la|de|del|desde|hasta|durante|por|para|y|con|en|entre|los|diariamente|diario|semanal)\b|\d)|\s*[,.;:]/;
const RE_REPITE = /\b(?:todos\s+los\s+dias|cada\s+dia|a\s+diario|diariamente|diari[oa]s?(?=\s*(?:,|de|a|desde|$))|toda\s+la\s+semana|de\s+lunes\s+a\s+domingo|los\s+siete\s+dias)\b/;
const RE_CAMBIO = /\b(?:mejor|ahora|prefiero|en\s+vez\s+del?|en\s+lugar\s+del?|y\s+no\s+(?:el|los)|que\s+sea|ya\s+no\s+(?:el|los))\b/;
const RE_QUEJA = /\b(?:no\s+esta\s+bien|esta\s+mal|hay\s+algo\s+mal|no\s+me\s+(?:cuadra|sirve|va\s+bien|vale|gusta)|hay\s+que\s+cambiar|quiero\s+cambiar|necesito\s+cambiar)\b/;
const RE_QUITAR_IDIOMA = /\b(?:ya\s+no\s*$|no\s+(?:la|lo|las|los)\s+(?:quiero|necesito|hago)|me\s+sobra|sobra|ya\s+no\s+(?:la|lo)?\s*(?:hago|tengo|voy)|olvidate\s+de|deja\s+de\s+(?:poner|hacer|ir\s+a)|fuera)\b/;

function nombreTras(original, t, desde) {
  const resto = t.slice(desde);
  const fin = resto.search(CORTE_NOMBRE);
  const n = (fin < 0 ? resto : resto.slice(0, fin)).trim();
  if (!n || n.length < 2 || /^(?:la|el|una|un)$/.test(n)) return null;
  return { nombre: original.slice(desde, desde + n.length).trim(), desde, hasta: desde + n.length };
}

/** Profesor dicho: «la da Pedro», «con Pedro», «profesor Pedro», «el profe es Pedro», «pon a Pedro de profesor». */
function profesorDe(original, t) {
  const pats = [
    /^(?:el\s+|la\s+)?([a-zñ]+(?:\s+[a-zñ]+)?)\s+(?:es|sera)\s+(?:el|la)\s+(?:nuev[oa]\s+)?(?:profe|profesor|profesora)\b/,
    /\bpon(?:le|les)?\s+a\s+([a-zñ]+(?:\s+[a-zñ]+)?)\s+(?:en|para|de\s+(?:profe|profesor|profesora)\s+(?:de|en))\s+\S/,
    /\b(?:profesor|profesora|profe)\s+(?:de\s+\S+\s+)?(?:por|a)\s+(?:el\s+|la\s+)?([a-zñ][a-zñ ]*?)\s*$/,
    /\b(?:me\s+)?la\s+(?:da|imparte|dan|lleva)\s+(?:ahora\s+)?(?:el\s+|la\s+)?([a-zñ][a-zñ ]*?)(?:\s+ahora)?\s*$/,
    /\b(?:imparte|da)\s+(?:ahora\s+)?(?:el\s+|la\s+)?([a-zñ][a-zñ ]*?)\s*$/,
    /\b(?:ahora\s+)?con\s+(?:el\s+|la\s+)?([a-zñ][a-zñ]+)\s*$/,
    /\b(?:profesor|profesora|profe)\s*:?\s+(?:es\s+|ahora\s+es\s+|sera\s+)?(?:el\s+|la\s+)?([a-zñ][a-zñ ]*?)\s*$/,
    /\b(?:profesor|profesora|profe)\s+(?:nuevo\s+)?de\s+\S+\s+(?:es|sera)\s+(?:el\s+|la\s+)?([a-zñ][a-zñ ]*?)\s*$/,
    /\ben\s+\S+\s+el\s+(?:profesor|profe)\s+es\s+([a-zñ][a-zñ ]*?)\s*$/,
  ];
  for (const re of pats) {
    const m = t.match(re);
    if (m && m[1] && !/^(?:la|el|de|del|que|es|una|un|aula|clase|profesor|profe)$/.test(m[1].trim())) {
      const desde = m.index + m[0].indexOf(m[1], m[0].search(/\S/) + (re.source.startsWith('^') ? 0 : 1));
      return { valor: nombreBonito(original.slice(desde, desde + m[1].length)), desde, hasta: desde + m[1].length };
    }
  }
  return null;
}
/** Aula dicha: «en el aula 3.1», «es en la 3.1», «la dan en la 3.1», «aula de X: 3.1», «al aula 3.1», «el aula 3.1». */
function aulaDe(t) {
  const m = t.match(/\b(?:aula|clase)\s*(?:de\s+\S+\s*)?[:,]?\s*(?:ahora\s+)?(?:es\s+|a\s+|por\s+|sera\s+)?(?:la\s+|el\s+)?(\d+(?:\.\d+)?[a-z]?)\b/)
    || t.match(/\b(?:es\s+|la\s+dan\s+|dan\s+|ahora\s+es\s+|sera\s+)?en\s+(?:el\s+aula\s+|la\s+|el\s+)(\d+\.\d+[a-z]?|\d+[a-z]?(?=\s*$))/)
    || t.match(/\b(?:en|al)\s+(?:el\s+)?(laboratorio|gimnasio|biblioteca|salon de actos|taller|pabellon)\b/);
  return m ? { valor: m[1], desde: m.index, hasta: m.index + m[0].length } : null;
}

/** Los papeles de una cláusula (texto ya corregido). */
export function papelesDe(clausula, { catalogo = [], alias = {} } = {}) {
  const original = String(clausula || '');
  const t = normalizarTexto(original);
  const palabras = [...t.matchAll(/[a-zñ]+/g)];
  /* El verbo: el primero que haya (al principio o al final: «la última del martes quítala»). */
  let verbo = null;
  for (const m of palabras) { const v = verboDe(m[0]); if (v) { verbo = { ...v, desde: m.index, hasta: m.index + m[0].length }; break; } }
  /* Formas que también son nombres («programa», «reserva», «toca»): verbo solo si abren la orden. */
  const p0 = palabras[0];
  if (p0 && INICIALES[p0[0]] && (!verbo || verbo.desde > p0.index)) verbo = { marco: INICIALES[p0[0]], base: p0[0], clitico: '', desde: p0.index, hasta: p0.index + p0[0].length };
  /* «quiero hacer ajedrez», «me gustaría tener…», «voy a hacer…»: un deseo de hacer algo nuevo es crearlo. */
  const deseo = t.match(/\b(?:quiero|quisiera|necesito|me\s+gustaria|voy\s+a|me\s+apetece)\s+(?:hacer|tener|apuntarme\s+a|ir\s+a)\s+/);
  if (deseo && (!verbo || verbo.desde > deseo.index)) verbo = { marco: 'CREAR', base: '', clitico: '', desde: deseo.index, hasta: deseo.index + deseo[0].length, deseo: true };
  /* «la da Pedro», «la imparte»: dar/impartir con profesor. */
  /* «una actividad nueva llamada Entrene»: varios introductores seguidos; el nombre va tras el último. */
  let intro = t.match(RE_INTRODUCE_NOMBRE);
  let finIntro = intro ? intro.index + intro[0].length : -1;
  for (let k = 0; intro && k < 3; k++) {
    const sig = t.slice(finIntro).match(RE_INTRODUCE_NOMBRE);
    if (!sig || sig.index !== 0) break;
    finIntro += sig[0].length;
  }
  const nuevo = intro ? nombreTras(original, t, finIntro) : null;
  const tapa = (s, a, b) => s.slice(0, a) + ' '.repeat(b - a) + s.slice(b);
  const sinNuevo = nuevo ? tapa(t, intro.index, nuevo.hasta) : t;
  const nombres = nombresEnTexto(sinNuevo, catalogo, { alias }).filter((n) => ['exacto', 'seguro'].includes(n.estado));
  const catN = new Set(catalogo.map((c) => normalizarTexto(c)));
  const prof0 = /\b(?:profe|profesor|profesora|imparte|la\s+da|la\s+dan|con\s+[a-z])|\bpon(?:le|les)?\s+a\s+[a-z]/.test(t) ? profesorDe(original, t) : null;
  /* Un profesor no es una actividad ni lleva preposición delante («el profesor a Música»). */
  const profesor = prof0 && !catN.has(normalizarTexto(prof0.valor)) && !/^(?:a|de|en|por|para)\s/.test(normalizarTexto(prof0.valor)) ? prof0 : null;
  const aula = aulaDe(t);
  const tapado = [profesor, aula].filter(Boolean).reduce((s, x) => tapa(s, x.desde, x.hasta), sinNuevo);
  const dias = diasConPapel(tapado);
  const horas = horasEnTexto(tapado);
  const duracion = duracionDelTexto(tapado);
  return {
    original, t, verbo, nuevo, nombres, profesor, aula, dias, horas, duracion,
    repite: RE_REPITE.test(t), cambio: RE_CAMBIO.test(t), queja: RE_QUEJA.test(t), quitarIdioma: RE_QUITAR_IDIOMA.test(t),
    otraHora: /\b(?:a\s+otra\s+hora|de\s+hora|otro\s+horario|la\s+hora)\b/.test(t) && !horas.length,
    otroDia: /\b(?:a\s+otro\s+dia|de\s+dia|el\s+dia)\b/.test(t) && !dias.length,
    hasta: /\b(?:hasta\s+las?|que\s+(?:acabe|termine)\s+a\s+las?|acabe\s+a\s+las?|termine\s+a\s+las?)\b/.test(t),
    mas: /\b(?:mas\s+larga|mas\s+corta|mas|menos)\b/.test(t) && duracion,
    anafora: /\b(?:esa|ese|esta|este|la\s+misma|ella)\b/.test(t) || Boolean(verbo && /l[aeo]s?$/.test(verbo.clitico || '')),
    posicion: /\b(?:la|el)\s+(?:ultima|primera|ultimo|primero|segunda|penultima)\b|\bdel\s+final\b|\bacaba\s+mas\s+tarde\b|\bempieza\s+(?:mas\s+pronto|antes)\b/.test(t),
    relacion: /\b(?:despues|antes|detras|tras|siguiente|anterior)\b/.test(t),
  };
}

/* ══ 4–5 · Decisión y realización ═══════════════════════════════════════ */

const DIA_TXT = (d) => nombreDia(d);
function diasCanon(dias, repite = false) {
  const ds = repite && !dias.length ? [1, 2, 3, 4, 5, 6, 7] : soloDias(dias).sort((a, b) => a - b);
  if (!ds.length) return '';
  if (ds.length === 7) return 'de lunes a domingo';
  if (ds.length === 5 && ds.join() === '1,2,3,4,5') return 'de lunes a viernes';
  return ds.map((d) => `el ${DIA_TXT(d)}`).join(' y ');
}
/** Las horas tal como se dijeron (el motor las resuelve con el borrador delante: «a las 5» con su lectura de tarde). */
const horasDichas = (p) => p.horas.map((h) => p.t.slice(h.desde, h.hasta).trim()).join(' ');
const duracionDicha = (p) => (p.duracion ? `durante ${p.duracion} minutos` : '');
const unir = (...xs) => xs.filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();

/**
 * Una cláusula → lo que hay que pedirle al motor: { texto } (la orden canónica), { queCambiar: nombre } (preguntar qué
 * cambiarle), o null (se deja tal cual: el motor ya la entiende, o no hay nada que entender).
 */
export function decidir(p, { catalogo = [], alias = {}, hoy = '' } = {}) {
  /* Una forma de decir «quitar» manda sobre el verbo que lleve dentro («deja de poner Música»), salvo «fuera» con un
     verbo de crear («ponla fuera de…» no es quitar). */
  const soloFuera = p.quitarIdioma && /\bfuera\b/.test(p.t) && !/\b(?:me\s+sobra|sobra|ya\s+no|olvidate|deja\s+de)\b/.test(p.t);
  const marco = p.quitarIdioma && !(soloFuera && p.verbo && p.verbo.marco === 'CREAR') ? 'QUITAR' : p.verbo ? p.verbo.marco : null;
  const nombre = p.nombres[0] || null;
  const ref = nombre ? p.t.slice(nombre.desde, nombre.hasta) : '';
  const motor = entenderOrden(p.original, { catalogo, alias, hoy });
  const destinoDicho = p.dias.length || p.horas.length || p.repite;
  /* Lo que el motor ya ha leído como una acción concreta (profesor, aula, duración, renombrar…) no se discute: la capa
     solo corrige la lectura de «crear con nombre», y lo que el motor no sabe leer. */
  /* «Cambia Física a las 12»: el motor lo lee como renombrar a «Las 12», pero un nombre que es una hora o un día es un destino. */
  const nuevoDicho = motor.accion === 'renombrar' && motor.datos && motor.datos.nombreNuevo ? normalizarTexto(motor.datos.nombreNuevo.dicho || '') : '';
  const renombraADestino = Boolean(nuevoDicho) && /^(?:a\s+)?(?:(?:las?|la\s+una)\s+[\d\w]|\d|(?:el|los)\s+(?:lunes|martes|miercoles|jueves|viernes|sabado|domingo)\b|(?:lunes|martes|miercoles|jueves|viernes|sabado|domingo)\b)/.test(nuevoDicho)
    && (p.horas.length > 0 || p.dias.length > 0);
  const motorConcreto = !renombraADestino && (['profesor', 'aula'].includes(motor.accion) && !(motor.datos && motor.datos[motor.accion]) ? false : true) && ['profesor', 'aula', 'renombrar', 'sustituir', 'cambiar_duracion', 'intercambiar', 'copiar_dia', 'dia_libre',
    'organizar', 'consultar', 'deshacer', 'cancelar', 'desplazar', 'repetir', 'duplicar'].includes(motor.accion);

  /* Una corrección de lo anterior dicha a su manera («perdona, el martes», «me he equivocado, era el martes»). */
  /* «mejor el martes, no el lunes», «no, que sea el martes»: un fragmento con lo nuevo y lo que deja de valer. */
  if (!nombre && !p.nuevo && !p.verbo && p.dias.length && /^(?:no|mejor|que\s+sea)\b/.test(p.t)) {
    const nuevos = p.dias.filter((d) => d.papel !== 'excluido' && !/\bno\s+(?:el|los)\s*$/.test(p.t.slice(Math.max(0, d.pos - 8), d.pos)));
    if (nuevos.length && nuevos.length < p.dias.length || /\bque\s+sea\b|^no\s*,?\s*(?:mejor|era|es)\b/.test(p.t)) {
      return { texto: unir('no,', nuevos.map((d) => `el ${DIA_TXT(d.dia)}`).join(' y '), horasDichas(p)) };
    }
  }
  if (!nombre && !p.nuevo && destinoDicho && /^(?:perdona|perdon|disculpa|me\s+he\s+equivocado|me\s+equivoque|rectifico|corrijo|en\s+realidad|quise\s+decir|queria\s+decir|uy)\b/.test(p.t)) {
    const resto = p.t.replace(/^(?:perdona|perdon|disculpa|me\s+he\s+equivocado|me\s+equivoque|rectifico|corrijo|en\s+realidad|quise\s+decir|queria\s+decir|uy)\b[\s,.:]*(?:(?:era|es|seria|digo|no|que\s+sea|mejor)\b[\s,]*)*/, '').trim();
    if (resto) return { texto: `no, ${resto}` };
  }
  /* «La que acaba más tarde», «la del final», «la que empieza antes»: la última o la primera. */
  if (p.posicion && /\b(?:(?:clase\s+)?que\s+(?:acaba|termina)\s+mas\s+tarde|del\s+final|(?:clase\s+)?que\s+(?:empieza|comienza)\s+(?:mas\s+pronto|antes))\b/.test(p.t)) {
    const t2 = p.t.replace(/\b(?:la|el)\s+(?:clase\s+)?que\s+(?:acaba|termina)\s+mas\s+tarde\b|\b(?:la|el)\s+(?:clase\s+)?del\s+final\b/, 'la ultima').replace(/\b(?:la|el)\s+(?:clase\s+)?que\s+(?:empieza|comienza)\s+(?:mas\s+pronto|antes)\b/, 'la primera');
    if (t2 === p.t) return null;
    const q = papelesDe(t2, { catalogo, alias });
    return decidir({ ...q, posicion: true }, { catalogo, alias, hoy }) || { texto: t2 };
  }
  /* «Cámbiale el aula a la 3.1», «ponle de profe a Pedro»: el «le» es la actividad de la que se está hablando. */
  if (!nombre && (p.verbo && /^les?$/.test(p.verbo.clitico || '') || /^y\s/.test(p.t)) && ['aula', 'profesor'].includes(motor.accion) && motor.datos && motor.datos[motor.accion]
    && !(motor.objetivo && (motor.objetivo.anafora || (motor.objetivo.nombres || []).length || (motor.objetivo.dias || []).length || (motor.objetivo.horas || []).length))) {
    return { texto: motor.accion === 'aula' ? `cambia el aula de esa a la ${motor.datos.aula}` : `cambia el profesor de esa a ${motor.datos.profesor}` };
  }
  /* El profesor o el aula sin decir de qué actividad: la de la que se está hablando («y ponle el aula 3.1»). */
  if (!nombre && (p.profesor || p.aula) && !p.nuevo && !destinoDicho) {
    if (p.profesor && !(motor.accion === 'profesor' && motor.datos && motor.datos.profesor) || p.aula && !(motor.accion === 'aula' && motor.datos && motor.datos.aula)) {
      return { texto: p.profesor ? `cambia el profesor de esa a ${p.profesor.valor}` : `cambia el aula de esa a la ${p.aula.valor}` };
    }
  }

  /* Una pregunta sin verbo de orden («¿Qué tengo el martes a las seis?») es una consulta: la lee el motor. */
  if (!p.verbo && !p.queja && (/\?/.test(p.original) || /^(?:que|cuando|cuant[oa]s?|tengo|hay|donde|quien|a\s+que|dime|cual(?:es)?|como|sabes)\b/.test(p.t))) return null;
  /* «Ponle de nombre Tecnología a la de las diez», «llámala Coro»: el nombre nuevo es para una clase que YA existe. */
  /* Un pronombre pegado al verbo apunta a algo que ya existe, salvo si el verbo cierra la frase («Entrene, a las 17, añádelo»):
     ahí el pronombre recoge lo que se acaba de decir. */
  const verboAlFinal = Boolean(p.verbo && p.verbo.desde > 0 && !p.t.slice(p.verbo.hasta).trim());
  const aUnaQueExiste = Boolean(p.verbo && !verboAlFinal && /^(?:le|les|la|lo|las|los)$/.test(p.verbo.clitico || '')) || /\ba\s+(?:la|el|las|los|esa|ese)\s+(?:de|del|que|clase)\b|\ba\s+(?:esa|ese|esta|este)\b/.test(p.t);
  /* Crear con nombre introducido («que se llame Entrene», «llamada Ajedrez», «actividad nueva: Ajedrez»): el nombre nuevo
     es el de la actividad que se crea, no un renombrado (salvo que haya una actividad existente a la que se le cambia). */
  if (p.nuevo && !aUnaQueExiste && !(nombre && (marco === 'NOMBRAR' || marco === 'MODIFICAR') && !destinoDicho)) {
    if (marco === null || marco === 'CREAR' || marco === 'NOMBRAR' || destinoDicho || p.repite) {
      const dias = p.dias.filter((d) => d.papel !== 'excluido');
      return { texto: unir('anade', p.nuevo.nombre, diasCanon(dias, p.repite), horasDichas(p), duracionDicha(p)), marco: 'CREAR' };
    }
  }
  /* Crear sin introductor pero con repetición («crea entrene todos los días…»): el nombre es lo que va tras el verbo. */
  /* Solo si el motor no ha sabido leer el nombre (o lo ha leído con la repetición dentro: «Entrene Todos»). */
  const nombreMotor = motor.accion === 'anadir' && motor.datos && motor.datos.nombre ? normalizarTexto(motor.datos.nombre.nombre || '') : '';
  const motorLeeNombre = nombreMotor && !(p.verbo && nombreMotor.split(' ')[0] === normalizarTexto(p.t.slice(p.verbo.desde, p.verbo.hasta))) && !verboDe((nombreMotor.match(/[a-zñ]+/) || [''])[0]) && !/[,;:]|\b(?:todos|todas|cada|diario|diariamente|actividad|nueva|llamada|hacer|a|que|se|repita|haga|dure)\b/.test(nombreMotor);
  if (marco === 'CREAR' && !nombre && (p.repite || destinoDicho) && p.verbo && !p.verbo.deseo && !aUnaQueExiste && !motorLeeNombre && motor.accion !== 'renombrar') {
    const n = nombreTras(p.original, p.t, p.verbo.hasta + (p.t.slice(p.verbo.hasta).match(/^\s+(?:a\s+)?(?:(?:una|un|la)\s+)?(?:actividad\s+|clase\s+(?:de\s+)?)?/) || [''])[0].length);
    if (n) return { texto: unir('anade', n.nombre, diasCanon(p.dias, p.repite), horasDichas(p), duracionDicha(p)), marco: 'CREAR' };
    /* «Entrene, todos los días a las 17, añádelo»: el verbo va al final y lo que se crea es lo primero que se dijo. */
    if (!p.t.slice(p.verbo.hasta).trim() && p.verbo.desde > 0) {
      const ini = (p.t.match(/^\s*(?:(?:una|un|la|el)\s+)?(?:actividad\s+|clase\s+(?:de\s+)?)?/) || [''])[0].length;
      const m0 = nombreTras(p.original, p.t, ini);
      if (m0 && m0.hasta <= p.verbo.desde) return { texto: unir('anade', m0.nombre, diasCanon(p.dias, p.repite), horasDichas(p), duracionDicha(p)), marco: 'CREAR' };
    }
  }
  /* «Apúntame a ajedrez», «quiero hacer ajedrez»: el nombre va tras «a» o tras «hacer». */
  if (marco === 'CREAR' && !nombre && destinoDicho) {
    const m = p.t.match(/\b(?:apunta(?:me)?\s+a|(?:quiero|me\s+gustaria|voy\s+a)\s+hacer|hacer)\s+/);
    if (m) { const n = nombreTras(p.original, p.t, m.index + m[0].length); if (n) return { texto: unir('anade', n.nombre, diasCanon(p.dias, p.repite), horasDichas(p), duracionDicha(p)), marco: 'CREAR' }; }
  }
  /* Sin verbo, sin actividad conocida y con día y hora («el lunes de 5 a 6 ajedrez»): crear lo que no es día ni hora. */
  if (!marco && !nombre && p.dias.length && p.horas.length && !p.profesor && !p.aula) {
    let resto = p.t;
    [...p.dias.map((d) => [d.pos, d.fin]), ...p.horas.map((h) => [h.desde, h.hasta])].forEach(([a, b]) => { resto = resto.slice(0, a) + ' '.repeat(b - a) + resto.slice(b); });
    const cand = resto.replace(RE_REPITE, ' ').replace(/\b(?:el|los|la|las|de|a|y|tengo|hay|una?|hora|horas|minutos|media|durante|que|dure|dura|todos|dias|cada|dia)\b/g, ' ').trim().split(/\s+/).filter((w) => w.length >= 3);
    if (cand.length === 1) {
      const k = resto.indexOf(cand[0]);
      return { texto: unir('anade', p.original.slice(k, k + cand[0].length), diasCanon(p.dias, p.repite), horasDichas(p), duracionDicha(p)), marco: 'CREAR' };
    }
  }
  if (!nombre && !p.anafora && !p.posicion && !p.relacion) {
    return marco && marco !== 'CREAR' && p.verbo && FORMAS.has(p.verbo.base) && !motor.accion ? { texto: canonVerbo(p, marco) } : null;
  }

  /* Profesor y aula: con la actividad y el dato, es eso aunque no haya verbo («Física la da Pedro», «Historia es en la 3.1»). */
  /* Sin dato, o con un dato que se ha tragado el nombre de la actividad («Pedro en Física»): el motor no lo ha leído bien. */
  const motorSinDato = (campo) => motor.accion !== campo || !(motor.datos && motor.datos[campo])
    || nombresEnTexto(normalizarTexto(String(motor.datos[campo])), catalogo).length > 0;
  if (nombre && p.profesor && motorSinDato('profesor')) return { texto: `cambia el profesor de ${ref} a ${p.profesor.valor}`, marco: 'PROFESOR' };
  if (nombre && p.aula && !p.profesor && motorSinDato('aula') && !destinoDicho) return { texto: `cambia el aula de ${ref} a la ${p.aula.valor}`, marco: 'AULA' };
  /* Nombrar una existente: «llama Coro a Música», «Música pasa a llamarse Coro», «que Música se llame Coro». */
  if (nombre && (marco === 'NOMBRAR' || /\bllamarse\b/.test(p.t)) && motor.accion !== 'renombrar') {
    const m = p.t.match(/\b(?:llama(?:le|la|lo)?|llamarse|se\s+llame|renombra(?:la|lo)?(?:\s+a)?|nombre\s+de)\s+/);
    const nuevo = m ? nombreTras(p.original, p.t, m.index + m[0].length) : null;
    if (nuevo && normalizarTexto(nuevo.nombre) !== ref) return { texto: `cambia el nombre de ${ref} a ${nuevo.nombre}`, marco: 'NOMBRAR' };
  }
  /* «Música ahora es Coro», «Música pasa a ser Coro»: una que existe, «es», y un nombre que no existe. */
  if (nombre && !marco && !destinoDicho && !p.profesor && !p.aula && !/\b(?:profe|profesor|profesora|aula|sala|hora|dia|duracion|nombre)\b/.test(p.t) && !['profesor', 'aula'].includes(motor.accion)) {
    const m = p.t.slice(nombre.hasta).match(/^\s+(?:ahora\s+)?(?:es|sera|pasa\s+a\s+ser|se\s+convierte\s+en)\s+/);
    const nuevo = m ? nombreTras(p.original, p.t, nombre.hasta + m[0].length) : null;
    if (nuevo && !nombresEnTexto(normalizarTexto(nuevo.nombre), catalogo).length && !/\d/.test(nuevo.nombre)) return { texto: `cambia el nombre de ${ref} a ${nuevo.nombre}`, marco: 'NOMBRAR' };
  }
  /* Duración: «hasta las 11:30», «que acabe a…», «media hora más (larga)», «amplía/estira…». */
  if (nombre && motor.accion !== 'cambiar_duracion' && (marco === 'ALARGAR' || marco === 'ACORTAR' || (!marco || marco === 'MODIFICAR') && (p.hasta || p.mas))) {
    if (p.hasta && p.horas.length) return { texto: `haz que ${ref} termine ${p.t.slice(p.horas[p.horas.length - 1].desde, p.horas[p.horas.length - 1].hasta).replace(/^(?:hasta|a)\s+/, 'a ')}`, marco: 'DURACION' };
    if (p.duracion) return { texto: `${marco === 'ACORTAR' || /\bmenos|mas\s+corta\b/.test(p.t) ? 'acorta' : 'alarga'} ${ref} ${p.duracion} minutos`, marco: 'DURACION' };
  }
  /* Quitar: el verbo de quitar (o una forma de decirlo) con lo que se quita. */
  if (marco === 'QUITAR' && motor.accion !== 'quitar' && !motorConcreto) {
    return { texto: canonQuitar(p), marco: 'QUITAR' };
  }
  /* Mover: una actividad que YA existe con un día o una hora nuevos (sin verbo, con «mejor», con «pon» sin día…). */
  if (nombre && destinoDicho && !p.nuevo && !p.profesor && !p.aula && !p.hasta && !p.mas
    && (marco === null || marco === 'MOVER' || marco === 'MODIFICAR' || (marco === 'CREAR' && (p.cambio || !p.dias.length)))
    && motor.accion !== 'mover' && (!motorConcreto || motor.accion === 'sustituir' && horaDeOrigen(p))) {
    return { texto: canonMover(p, ref), marco: 'MOVER' };
  }
  if (nombre && !destinoDicho && (p.otraHora || p.otroDia) && (motor.accion !== 'mover' || motor.datos && motor.datos.cambiaSinMas) && !p.profesor && !p.aula && !(motor.accion === 'cambiar_duracion')) {
    return { texto: p.otraHora ? `cambia la hora de ${ref}` : `cambia el dia de ${ref}`, marco: 'MOVER' };
  }
  /* Cambiar sin decir qué: se pregunta qué cambiarle, con las opciones de verdad. */
  if (nombre && (!motorConcreto || p.queja && ['consultar', null].includes(motor.accion)) && (marco === 'MODIFICAR' || p.queja) && !destinoDicho && !p.profesor && !p.aula && !p.duracion && !p.nuevo
    && !/\b(?:nombre|profesor|profe|aula|hora|dia|duracion)\b/.test(p.t)) {
    return { queCambiar: nombre.nombre, ref };
  }
  /* Un verbo de la familia que el motor no conoce («traslada», «suprime», «amplía»): se dice con el suyo. */
  if (marco && p.verbo && motor.accion == null) return { texto: canonVerbo(p, marco) };
  return null;
}

function canonVerbo(p, marco) {
  const canon = MARCOS[marco];
  if (!canon || !p.verbo) return p.original;
  const cl = /(?:la|lo|las|los)$/.test(p.verbo.clitico || '') ? (p.verbo.clitico.match(/(?:la|lo|las|los)$/) || [''])[0] : '';
  return `${p.original.slice(0, p.verbo.desde)}${canon}${cl}${p.original.slice(p.verbo.hasta)}`.trim();
}
function canonQuitar(p) {
  /* Se quita la marca («me sobra», «ya no la hago», «fuera») y el verbo, y se dice «quita» + lo demás. */
  let resto = p.t.replace(RE_QUITAR_IDIOMA, ' ');
  if (p.verbo) resto = resto.slice(0, p.verbo.desde) + ' '.repeat(p.verbo.hasta - p.verbo.desde) + resto.slice(p.verbo.hasta);
  resto = resto.replace(/\b(?:ya|no|la|lo|me|quiero|del\s+horario)\b\s*$/g, ' ').replace(/^\s*(?:la|el)\s+(?=\S+\s*$)/, '').replace(/\s+/g, ' ').trim();
  const cl = p.verbo && /(?:la|lo|las|los)$/.test(p.verbo.clitico || '') ? (p.verbo.clitico.match(/(?:la|lo|las|los)$/) || [''])[0] : '';
  return resto ? `quita ${resto}` : `quita${cl || 'la'}`;
}
/** La hora que va tras «en vez de» / «en lugar de» / «y no»: es la de la clase que se mueve, no adonde va. */
function horaDeOrigen(p) {
  return p.horas.find((x) => /\b(?:en\s+vez\s+de|en\s+lugar\s+de|y\s+no)\s*$/.test(p.t.slice(Math.max(0, x.desde - 16), x.desde))) || null;
}
function canonMover(p, ref) {
  /* «a las 12 en vez de a las 10»: la hora de después de «en vez de» es la de la clase que se mueve. */
  const hOrigen = horaDeOrigen(p);
  if (hOrigen && p.horas.length === 2) {
    const hDest = p.horas.find((x) => x !== hOrigen);
    const txt = (x) => p.t.slice(x.desde, x.hasta).trim().replace(/^(?:a|de|para)\s+/, '');
    return unir('mueve la de', txt(hOrigen), 'de', ref, p.dias.length ? `al ${DIA_TXT(p.dias[0].dia)}` : '', `a ${txt(hDest)}`);
  }
  /* Origen: «en vez del jueves», «en lugar del jueves», «y no el jueves», «del jueves al viernes». */
  const origen = p.dias.filter((d) => d.papel === 'origen' || /\b(?:en\s+vez\s+del?|en\s+lugar\s+del?|y\s+no\s+(?:el|los)|ya\s+no\s+(?:el|los))\s*$/.test(p.t.slice(Math.max(0, d.pos - 20), d.pos)));
  const destino = p.dias.filter((d) => !origen.includes(d) && d.papel !== 'excluido');
  const o = origen.length ? `del ${DIA_TXT(origen[0].dia)}` : '';
  const dd = destino.length ? `al ${DIA_TXT(destino[0].dia)}` : '';
  const h = p.horas.map((x) => p.t.slice(x.desde, x.hasta).trim().replace(/^(?:de|para|sobre|hacia)\s+las?/, 'a las')).join(' ');
  const hh = h && !/^(?:a|de|desde|hasta|entre)\b/.test(h) ? `a ${h}` : h;
  return unir('mueve', ref, o, dd, hh);
}

/* ══ 2 · Cláusulas y entrada principal ══════════════════════════════════ */

/**
 * Un mensaje → sus órdenes para el motor: [string | { queCambiar, ref }]. Primero el léxico; luego las cláusulas: las de
 * `separarOrdenes` (por verbos) y, dentro de cada una, «, y Historia al viernes»: una segunda actividad con su propio
 * destino tras una coma o una «y» es otra orden aunque no lleve verbo.
 */
export function comprenderMensaje(texto, { catalogo = [], alias = {}, hoy = '' } = {}) {
  /* «quiero entrenar todos los días… bueno, ponme entrene a las 17»: Josué vuelve a empezar la frase. Vale lo último, con
     lo que ya había dicho de los días si no lo repite. */
  const crudo = String(texto ?? '');
  const reinicio = [...crudo.matchAll(/(?:\.\.\.|…|,)\s*(?:bueno|mejor dicho|o sea|digo|espera)\s*,?\s+/gi)].pop();
  if (reinicio) {
    const antes = normalizarTexto(crudo.slice(0, reinicio.index));
    const despues = crudo.slice(reinicio.index + reinicio[0].length);
    const repite = RE_REPITE.test(antes) && !RE_REPITE.test(normalizarTexto(despues)) && !diasConPapel(normalizarTexto(despues)).length;
    texto = repite ? `${despues} todos los dias` : despues;
  }
  /* «Música → Coro»: el nombre de la izquierda pasa a ser el de la derecha. */
  const flecha = String(texto).match(/^\s*(.+?)\s*(?:→|->|=>)\s*([^,.;]+?)\s*(?:[,.;].*)?$/);
  if (flecha && nombresEnTexto(normalizarTexto(flecha[1]), catalogo).length && !nombresEnTexto(normalizarTexto(flecha[2]), catalogo).length) {
    return [`cambia el nombre de ${flecha[1].trim()} a ${flecha[2].trim()}`];
  }
  const limpio = corregirLexico(limpiarDictado(texto), { catalogo });
  const trozos = juntarValor(separarOrdenes(limpio).flatMap((tr) => partirSinVerbo(tr, { catalogo, alias })), { catalogo, alias });
  return trozos.map((tr) => {
    const p = papelesDe(tr, { catalogo, alias });
    const d = decidir(p, { catalogo, alias, hoy });
    if (!d) return tr;
    if (d.queCambiar) return { queCambiar: d.queCambiar, ref: d.ref, texto: tr };
    return d.texto || tr;
  });
}

/** «Cámbiale el profesor a Música, pon a Eva»: el dato que falta en una cláusula llega en la siguiente. */
function juntarValor(trozos, ctx) {
  const out = [];
  for (const tr of trozos) {
    const prev = out[out.length - 1];
    if (typeof prev === 'string') {
      const pp = papelesDe(prev, ctx);
      const t = normalizarTexto(tr).trim();
      const m = t.match(/^(?:y\s+)?(?:pon(?:le|me)?\s+(?:a\s+)?|que\s+sea\s+|es\s+|sera\s+)(?:el\s+|la\s+)?([a-zñ0-9][a-zñ0-9. ]*)$/);
      const nombre = pp.nombres[0];
      if (m && nombre && !papelesDe(tr, ctx).nombres.length) {
        const ref = pp.t.slice(nombre.desde, nombre.hasta);
        const valor = tr.trim().slice(tr.trim().length - m[1].length);
        if (/\b(?:profesor|profesora|profe)\b/.test(pp.t) && !pp.profesor) { out[out.length - 1] = `cambia el profesor de ${ref} a ${nombreBonito(valor)}`; continue; }
        if (/\baula\b/.test(pp.t) && !pp.aula) { out[out.length - 1] = `cambia el aula de ${ref} a la ${valor}`; continue; }
      }
    }
    out.push(tr);
  }
  return out;
}

function partirSinVerbo(tr, ctx) {
  const t = normalizarTexto(tr);
  const cortes = [...t.matchAll(/\s*[,;]\s*(?:y\s+|e\s+)?|\s+y\s+(?:tambien\s+)?|\s+e\s+/g)];
  for (const m of cortes) {
    const izq = tr.slice(0, m.index); const der = tr.slice(m.index + m[0].length);
    const pi = papelesDe(izq, ctx); const pd = papelesDe(der, ctx);
    const nuevaActividad = pd.nombres.length && !pd.nombres.some((n) => pi.nombres.some((x) => x.nombre === n.nombre));
    /* La parte derecha es otra orden si no lleva verbo (o lleva uno de hacer algo, no de nombrar: «no se llama Inglés, se
       llama Física» es UNA corrección) y dice adónde va o que se quita. */
    const verboDer = !pd.verbo || ['QUITAR', 'CREAR', 'MOVER', 'ALARGAR', 'ACORTAR', 'ADELANTAR', 'RETRASAR'].includes(pd.verbo.marco);
    if ((pi.verbo || pi.quitarIdioma) && !/^no\b/.test(pi.t.trim()) && pi.nombres.length && nuevaActividad && verboDer
      && (pd.dias.length || pd.horas.length || (pd.verbo && pd.verbo.marco !== 'CREAR') || pd.quitarIdioma)) {
      return [izq.trim(), ...partirSinVerbo(der.trim(), ctx)];
    }
  }
  return [tr];
}

/** ¿El texto trae una orden (un verbo de orden por su lema, o una forma de quitar/cambiar), aunque no la entienda el motor? */
export function pareceOrden(texto, { catalogo = [] } = {}) {
  const t = normalizarTexto(corregirLexico(limpiarDictado(texto), { catalogo }));
  const primera = (t.match(/[a-zñ]+/) || [''])[0];
  return Boolean(verboDe(primera)) || RE_QUITAR_IDIOMA.test(t) || RE_QUEJA.test(t);
}

/** La pregunta «¿Qué le cambio a X?» y sus opciones: cada botón es la orden canónica a medias (el motor pregunta el dato). */
export function preguntaQueCambiar(nombre, ref) {
  const r = ref || normalizarTexto(nombre);
  return {
    texto: `¿Qué le cambio a ${nombre}?`,
    botones: [
      { etiqueta: 'La hora o el día', campo: 'reformular', valor: `mueve ${r}` },
      { etiqueta: 'La duración', campo: 'reformular', valor: `cambia la duracion de ${r}` },
      { etiqueta: 'El nombre', campo: 'reformular', valor: `cambia el nombre de ${r}` },
      { etiqueta: 'El profesor', campo: 'reformular', valor: `cambia el profesor de ${r}` },
      { etiqueta: 'El aula', campo: 'reformular', valor: `cambia el aula de ${r}` },
      { etiqueta: 'Quitarla', campo: 'reformular', valor: `quita ${r}` },
      { etiqueta: 'Cancelar', campo: 'cancelar', valor: true },
    ],
    escribir: true,
  };
}

/** Lo escrito como respuesta a «¿Qué le cambio a X?» → la orden con X («la hora, a las 7» → «mueve historia a las 7»). */
export function respuestaQueCambiar(texto, ref) {
  const t = normalizarTexto(limpiarDictado(texto)).trim();
  const resto = (re) => t.replace(re, '').replace(/^[\s,:]+|^(?:a|por|que sea|es)\s+/g, '').trim();
  if (/^(?:la\s+)?(?:hora|dia|el dia|horario|cuando)\b/.test(t)) { const r = resto(/^(?:la\s+)?(?:hora|dia|el dia|horario|cuando)\b(?:\s+o\s+el\s+dia)?/); return r ? `mueve ${ref} ${/^(?:a|al|el|de)\b/.test(r) ? r : `a ${r}`}` : `mueve ${ref}`; }
  if (/^(?:la\s+)?duracion\b|^(?:lo que dura|cuanto dura)\b/.test(t)) { const d = duracionDelTexto(t); return d ? `haz que ${ref} dure ${d} minutos` : `cambia la duracion de ${ref}`; }
  if (/^(?:el\s+)?nombre\b/.test(t)) { const r = resto(/^(?:el\s+)?nombre\b/); return r ? `cambia el nombre de ${ref} a ${r}` : `cambia el nombre de ${ref}`; }
  if (/^(?:el\s+|la\s+)?(?:profesor|profesora|profe)\b/.test(t)) { const r = resto(/^(?:el\s+|la\s+)?(?:profesor|profesora|profe)\b/); return r ? `cambia el profesor de ${ref} a ${r}` : `cambia el profesor de ${ref}`; }
  if (/^(?:el\s+)?(?:aula|sitio|lugar)\b/.test(t)) { const r = resto(/^(?:el\s+)?(?:aula|sitio|lugar)\b/); return r ? `cambia el aula de ${ref} a ${r}` : `cambia el aula de ${ref}`; }
  if (/^(?:quitar(?:la|lo)?|quita(?:la|lo)?|borrar(?:la|lo)?|borra(?:la|lo)?|eliminar(?:la|lo)?|elimina(?:la|lo)?|fuera)$/.test(t)) return `quita ${ref}`;
  return null;
}
