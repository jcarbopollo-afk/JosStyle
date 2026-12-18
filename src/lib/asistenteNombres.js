/**
 * El Asistente de Horarios · ¿qué actividad es? (`docs/24` §4.4).
 *
 * Reconoce el nombre de una actividad aunque llegue con errores de escritura o de dictado, sin tildes, abreviado, en
 * siglas o con una palabra de más — y SIN fusionar actividades distintas: un número distinto descarta («Matemáticas 1» no
 * es «Matemáticas 2»), la exacta gana a la que la contiene («Física» no es «Educación Física»), y dos candidatas cercanas
 * se preguntan. Puro y local: ni red, ni IA (C-103).
 *
 *   claveNombre(nombre)                     → la forma de comparar (minúsculas, sin tildes, romanos → cifras)
 *   claveFonetica(texto)                    → la forma de sonar en castellano (b/v, c/z/s, ll/y, h muda, g/j, qu/k…)
 *   puntuarNombre(dicho, oficial, { alias })→ { puntos (0–1), via }
 *   resolverNombre(dicho, catalogo, opts)   → { estado: 'exacto'|'seguro'|'dudoso'|'ninguno', nombre, puntos, via, alternativas }
 *   nombresEnTexto(t, catalogo, opts)       → las menciones de actividades en un texto normalizado, con su posición
 */

const lista = (x) => (Array.isArray(x) ? x : []);

/** Minúsculas, sin tildes, sin signos, espacios simples. */
export function sinTildes(texto) {
  return String(texto ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ\s]/g, ' ')
    .replace(/ñ/g, 'n').replace(/\s+/g, ' ').trim();
}

const ROMANOS = Object.freeze({ i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6 });
/** La forma de comparar dos nombres: sin tildes y con los números romanos sueltos en cifras («Matemáticas II» → «matematicas 2»). */
export function claveNombre(nombre) {
  return sinTildes(nombre).split(' ').map((p, i) => (i > 0 && ROMANOS[p] ? String(ROMANOS[p]) : p)).join(' ');
}
const numerosDe = (clave) => clave.split(' ').filter((p) => /^\d+$/.test(p));

/** Cómo suena en castellano: lo que el dictado o la ortografía confunden se iguala. */
export function claveFonetica(texto) {
  let s = sinTildes(texto).replace(/\s+/g, '');
  s = s.replace(/ch/g, 'X').replace(/qu/g, 'k').replace(/c(?=[eiy])/g, 's').replace(/c/g, 'k').replace(/z/g, 's')
    .replace(/g(?=[eiy])/g, 'j').replace(/gu(?=[eiy])/g, 'g').replace(/ll/g, 'y').replace(/v/g, 'b').replace(/w/g, 'b')
    .replace(/h/g, '').replace(/x/g, 'ks').replace(/X/g, 'ch').replace(/n(?=[bp])/g, 'm')
    .replace(/(.)\1+/g, '$1');
  return s.replace(/s$/, '');
}

/** Distancia de edición con trasposición (Damerau–Levenshtein restringida). */
export function distancia(a, b) {
  const x = String(a); const y = String(b);
  if (x === y) return 0;
  const d = Array.from({ length: x.length + 1 }, (_, i) => [i, ...Array(y.length).fill(0)]);
  for (let j = 1; j <= y.length; j++) d[0][j] = j;
  for (let i = 1; i <= x.length; i++) {
    for (let j = 1; j <= y.length; j++) {
      const c = x[i - 1] === y[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c);
      if (i > 1 && j > 1 && x[i - 1] === y[j - 2] && x[i - 2] === y[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[x.length][y.length];
}

/*
 * Abreviaturas y nombres de uso corriente en un instituto de España → palabras que tiene que contener el nombre oficial.
 * Solo sirven si en el catálogo hay un nombre que las contiene: nunca crean una actividad.
 */
const ABREVIATURAS = Object.freeze({
  mates: ['matematicas'], mate: ['matematicas'], mat: ['matematicas'],
  lengua: ['lengua'], cast: ['castellana'], castellano: ['castellana'], lite: ['literatura'],
  edufisica: ['educacion', 'fisica'], 'edu fisica': ['educacion', 'fisica'], 'educa fisica': ['educacion', 'fisica'],
  gimnasia: ['educacion', 'fisica'], gim: ['educacion', 'fisica'], gym: ['educacion', 'fisica'],
  tecno: ['tecnologia'], info: ['informatica'], infor: ['informatica'], bio: ['biologia'], biolo: ['biologia'],
  geo: ['geografia'], histo: ['historia'], filo: ['filosofia'], eco: ['economia'], quimi: ['quimica'],
  plastica: ['plastica'], dibujo: ['dibujo'], reli: ['religion'], tuto: ['tutoria'], naturales: ['naturales'],
  sociales: ['sociales'], english: ['ingles'], frances: ['frances'], latin: ['latin'], griego: ['griego'],
});
/* Siglas habituales → palabras del nombre oficial (además de las iniciales de cada nombre del catálogo). */
const SIGLAS = Object.freeze({
  ef: ['educacion', 'fisica'], fyq: ['fisica', 'quimica'], fq: ['fisica', 'quimica'], byg: ['biologia', 'geologia'],
  gh: ['geografia', 'historia'], gyh: ['geografia', 'historia'], epv: ['plastica'], epva: ['plastica'], dt: ['dibujo', 'tecnico'],
  tic: ['tecnologias'], cn: ['naturales'], cs: ['sociales'], lcl: ['lengua'],
});
const VACIAS = new Set(['de', 'del', 'la', 'el', 'y', 'e', 'a', 'en', 'los', 'las']);
const iniciales = (clave) => clave.split(' ').filter((p) => p && !VACIAS.has(p)).map((p) => (/^\d+$/.test(p) ? p : p[0])).join('');
const contieneTodas = (clave, palabras) => palabras.every((w) => clave.split(' ').some((p) => p === w || (w.length >= 5 && p.startsWith(w))));

/**
 * Lo parecido que es lo dicho al nombre oficial: { puntos, via }.
 *   1 exacto · 0,98 alias confirmado · 0,9 abreviatura o prefijo · 0,88 sigla · 0,86 un error o misma fonética ·
 *   0,7 dos errores (nombres largos) · 0 nada.
 */
export function puntuarNombre(dicho, oficial, { alias = {} } = {}) {
  const a = claveNombre(dicho); const b = claveNombre(oficial);
  if (!a || !b) return { puntos: 0, via: '' };
  if (a === b) return { puntos: 1, via: 'exacto' };
  const nA = numerosDe(a); const nB = numerosDe(b);
  /* Un número que no coincide nunca es la misma actividad («Matemáticas 1» y «Matemáticas 2»). */
  if (nA.length && nB.length && nA.join() !== nB.join()) return { puntos: 0, via: 'numero' };
  if (nA.length && !nB.length) return { puntos: 0, via: 'numero' };
  if (alias[a] && claveNombre(alias[a]) === b) return { puntos: 0.98, via: 'alias' };
  const sinNumA = a.replace(/\s\d+$/, '');
  if (nB.length && !nA.length && sinNumA === b.replace(/\s\d+$/, '')) return { puntos: 0.6, via: 'sin_numero' };
  const abre = ABREVIATURAS[a] || ABREVIATURAS[a.replace(/\s/g, '')];
  if (abre && contieneTodas(b, abre)) return { puntos: 0.9, via: 'abreviatura' };
  const sig = SIGLAS[a.replace(/\s/g, '')];
  if (sig && contieneTodas(b, sig)) return { puntos: 0.88, via: 'sigla' };
  if (a.length >= 2 && a.length <= 5 && !a.includes(' ') && iniciales(b).length >= 2 && a === iniciales(b)) return { puntos: 0.88, via: 'sigla' };
  /* Prefijo de 3+ letras de la primera palabra («quimi», «biolo») o de todo el nombre. */
  if (a.length >= 3 && !a.includes(' ') && (b.startsWith(a) || b.split(' ')[0].startsWith(a))) return { puntos: 0.9, via: 'prefijo' };
  const fA = claveFonetica(a); const fB = claveFonetica(b);
  if (fA.length >= 4 && fA === fB) return { puntos: 0.86, via: 'fonetica' };
  const d = distancia(a, b);
  const largo = Math.max(a.length, b.length);
  if (d === 1 && largo >= 5) return { puntos: 0.86, via: 'error' };
  const dF = distancia(fA, fB);
  if (dF === 1 && Math.max(fA.length, fB.length) >= 6) return { puntos: 0.8, via: 'fonetica' };
  /* Dos errores (dos letras que faltan al dictar o escribir deprisa, «qumia»): solo dudoso, siempre se pregunta. */
  if (d === 2 && largo >= 7) return { puntos: 0.7, via: 'error' };
  /* Una palabra del nombre oficial (no vacía, 4+ letras), dicha sola: «física» frente a «Educación Física». Poco: se pregunta. */
  const palabrasB = b.split(' ').filter((p) => p.length >= 4 && !VACIAS.has(p));
  if (!a.includes(' ') && palabrasB.length > 1 && palabrasB.includes(a)) return { puntos: 0.62, via: 'parte' };
  return { puntos: 0, via: '' };
}

export const UMBRAL_SEGURO = 0.85;
export const UMBRAL_DUDOSO = 0.6;
const MARGEN = 0.1;

/**
 * Lo dicho frente a un catálogo de nombres oficiales.
 *   exacto  → ese nombre (sin tildes ni mayúsculas, o romano/cifra);
 *   seguro  → uno bien respaldado (≥ 0,85) y ninguno a menos de 0,1;
 *   dudoso  → hay candidatas, pero hay que preguntar (`alternativas` en orden);
 *   ninguno → no se parece a nada (para añadir, es un nombre nuevo).
 */
export function resolverNombre(dicho, catalogo, { alias = {} } = {}) {
  const nombres = [...new Set(lista(catalogo).map((x) => String(x || '').trim()).filter(Boolean))];
  const puntuados = nombres.map((nombre) => ({ nombre, ...puntuarNombre(dicho, nombre, { alias }) }))
    .filter((x) => x.puntos >= UMBRAL_DUDOSO).sort((x, y) => y.puntos - x.puntos || x.nombre.length - y.nombre.length);
  if (!puntuados.length) return { estado: 'ninguno', nombre: '', puntos: 0, via: '', alternativas: [] };
  const exactos = puntuados.filter((x) => x.puntos === 1);
  /* Distinta escritura, misma clave («Matemáticas II» y «Matematicas 2»): son la misma; se queda la primera. */
  if (exactos.length) return { estado: 'exacto', nombre: exactos[0].nombre, puntos: 1, via: 'exacto', alternativas: [] };
  const [mejor, segunda] = puntuados;
  const cerca = segunda && mejor.puntos - segunda.puntos < MARGEN;
  if (mejor.puntos >= UMBRAL_SEGURO && !cerca) return { estado: 'seguro', nombre: mejor.nombre, puntos: mejor.puntos, via: mejor.via, alternativas: [] };
  return { estado: 'dudoso', nombre: mejor.nombre, puntos: mejor.puntos, via: mejor.via, alternativas: puntuados.slice(0, 4).map((x) => x.nombre) };
}

/* Palabras que nunca son (ni empiezan) el nombre de una actividad: gramática, verbos, días, horas, cantidades. */
const NO_NOMBRE = new Set(`
el la los las lo un una unos unas de del al a en por para con sin y e o u que se me te le les mi mis tu su sus este esta
ese esa esos esas aquel aquella esto eso todo toda todos todas cada otra otro otras otros misma mismo mismas mismos
demas resto lunes martes miercoles jueves viernes sabado domingo hoy manana tarde noche mediodia semana dia dias fin
hora horas minuto minutos min media cuarto punto primera primer primero ultima ultimo segunda segundo tercera tercero
clase clases actividad actividades asignatura asignaturas sesion sesiones cosa cosas hueco huecos libre libres tengo
tenga hay haya tiene es son esta estan era fue sea pon ponme poner anade anadir mete meter quita quitar borra borrar
elimina eliminar mueve mover pasa pasar cambia cambiar deja dejar copia copiar duplica duplicar repite repetir crea
crear apunta apuntar agrega agregar incluye retrasa adelanta intercambia sustituye renombra corrige organiza reparte
quiero quieres necesito gustaria vez veces no si tambien pero excepto menos salvo despues antes entre desde hasta
durante sobre hacia cuando cuanto cuanta cuantas cuantos donde como cual cuales mas muy ya aun solo nada algo profesor
profesora profe aula sitio igual luego ahora entonces vale bien
`.split(/\s+/).filter(Boolean));
export const esPalabraDeNombre = (p) => Boolean(p) && !NO_NOMBRE.has(p) && !/^\d+([:.]\d+)?$/.test(p);

/**
 * Las actividades del catálogo que se mencionan en un texto ya normalizado (sin tildes, minúsculas, misma longitud que el
 * original): [{ nombre, desde, hasta, dicho, estado, puntos, via, alternativas }], sin solaparse, la mejor primero en
 * cada trozo. Busca de 1 a 4 palabras seguidas que no sean gramática.
 */
export function nombresEnTexto(t, catalogo, { alias = {}, ocupado = [] } = {}) {
  const palabras = [...String(t).matchAll(/[a-z0-9ñ]+/g)].map((m) => ({ p: m[0], desde: m.index, hasta: m.index + m[0].length }));
  const libre = (a, b) => !ocupado.some(([x, y]) => a < y && b > x);
  const candidatas = [];
  for (let i = 0; i < palabras.length; i++) {
    for (let n = 4; n >= 1; n--) {
      const trozo = palabras.slice(i, i + n);
      if (trozo.length < n) continue;
      /* Empieza y acaba en palabra con contenido; por dentro admite «de», «y» («Física y Química», «Educación Física»). */
      if (!esPalabraDeNombre(trozo[0].p) || !esPalabraDeNombre(trozo[n - 1].p) && !/^\d+$/.test(trozo[n - 1].p)) continue;
      if (trozo.some((w) => !esPalabraDeNombre(w.p) && !['de', 'y', 'e', 'del', 'la'].includes(w.p) && !/^\d+$/.test(w.p) && !ROMANOS[w.p])) continue;
      const desde = trozo[0].desde; const hasta = trozo[n - 1].hasta;
      if (!libre(desde, hasta)) continue;
      const dicho = t.slice(desde, hasta);
      const r = resolverNombre(dicho, catalogo, { alias });
      if (r.estado !== 'ninguno') candidatas.push({ ...r, desde, hasta, dicho, largo: n });
    }
  }
  /* Las mejores y más largas primero; sin solaparse. */
  candidatas.sort((a, b) => b.puntos - a.puntos || b.largo - a.largo || a.desde - b.desde);
  const elegidas = [];
  for (const c of candidatas) {
    if (elegidas.some((e) => c.desde < e.hasta && c.hasta > e.desde)) continue;
    elegidas.push(c);
  }
  return elegidas.sort((a, b) => a.desde - b.desde).map(({ largo, ...c }) => c);
}

/* Las palabras que no van con mayúscula en el nombre de una asignatura («Física y Química», «Historia del Arte»). */
const MENORES = new Set(['y', 'e', 'o', 'u', 'de', 'del', 'la', 'las', 'el', 'los', 'a', 'al', 'en', 'con', 'para', 'por']);
/**
 * Un nombre nuevo tal como lo escribiría Josué: si llega todo en minúsculas (el dictado y el teclado del iPhone lo dejan
 * así), con mayúscula en cada palabra con contenido; si ya trae alguna mayúscula, se respeta como está.
 */
export function nombreBonito(texto) {
  const x = String(texto || '').replace(/\s+/g, ' ').trim().replace(/[¿?¡!.,;:]+$/, '').trim();
  if (!x || x !== x.toLocaleLowerCase('es')) return x;
  return x.split(' ').map((p, i) => (i > 0 && MENORES.has(p) ? p : p.charAt(0).toLocaleUpperCase('es') + p.slice(1))).join(' ');
}

/**
 * Un nombre nuevo con las palabras que ya existen escritas como en el horario: «fisica y quimica» con Física y Química
 * en el horario → «Física y Química». Solo palabra por palabra y solo si coinciden sin tildes ni mayúsculas (nunca por
 * parecido: un nombre nuevo es nuevo). Lo demás, con `nombreBonito`.
 */
export function nombreConOficiales(texto, catalogo = []) {
  const oficiales = new Map();
  for (const n of catalogo) for (const p of String(n || '').split(/\s+/)) if (p.length >= 3) oficiales.set(sinTildes(p).toLowerCase(), p);
  const base = nombreBonito(texto);
  return base.split(' ').map((p) => (p.length >= 3 && oficiales.has(sinTildes(p).toLowerCase()) ? oficiales.get(sinTildes(p).toLowerCase()) : p)).join(' ');
}
