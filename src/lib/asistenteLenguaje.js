/**
 * El Asistente de Horarios · el lenguaje (`docs/24` §4): limpiar lo que llega (escrito o dictado con el teclado del
 * iPhone), separar varias órdenes en un mensaje, y encontrar días, horas, duraciones y desplazamientos con su POSICIÓN y
 * su PAPEL (del objetivo o del destino). No decide qué orden es: eso es `asistenteEntender`. Puro, local, sin IA (C-103).
 *
 *   normalizarTexto(texto)      minúsculas y sin tildes, carácter a carácter (misma longitud: se recorta el original)
 *   limpiarDictado(texto)       «alas 6 p. m.» → «a las 6 de la tarde»; muletillas; repeticiones; «el martes, no, el jueves»
 *   separarOrdenes(texto)       «añade Inglés el lunes, mueve Física al jueves y quita la del viernes» → tres órdenes
 *   diasDelTexto(t) · diasConPapel(t)    los días (con «del»/«al»/«excepto» como papel)
 *   horasDelTexto(t)            la forma de siempre { inicio, fin, duracion } (contrato de la Fase 6)
 *   horasEnTexto(t)             TODAS las menciones de hora: { tipo: 'punto'|'rango'|'intervalo', a, b, prep, desde, hasta }
 *   resolverHora(h, ctx)        06 o 18: con la marca, con lo que hay en el horario, o «hay que preguntar» (C-104)
 *   duracionDelTexto(t)         «hora y media» → 90 (sin confundir «a las 18 horas»)
 */
import { DIAS_SEMANA, normalizarHora } from './horario';

/* ── Texto ─────────────────────────────────────────────────────────────── */

/** Minúsculas y sin acentos, CARÁCTER A CARÁCTER: la posición de cada letra no cambia (así se recorta el original). */
export function normalizarTexto(texto) {
  return Array.from(String(texto ?? '')).map((ch) => {
    const n = ch.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    return n.length === 1 ? n : (n[0] || ' ');
  }).join('');
}

export const NUMEROS = Object.freeze({
  un: 1, una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10,
  once: 11, doce: 12,
});
/* 13–23, solo para horas («a las diecisiete»), y las decenas de minutos. */
const NUMEROS_ALTOS = Object.freeze({
  trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19, veinte: 20,
  veintiuna: 21, veintiuno: 21, veintidos: 22, veintitres: 23,
});
export const numero = (t) => {
  const s = String(t || '').trim();
  if (/^\d+(?:[.,]\d+)?$/.test(s)) return Number(s.replace(',', '.'));
  return NUMEROS[s] ?? NUMEROS_ALTOS[s] ?? null;
};

/**
 * Reemplaza en el ORIGINAL lo que una expresión encuentra en su forma normalizada (las dos tienen la misma longitud):
 * así se limpia sin perder las mayúsculas y tildes de los nombres.
 */
function reemplazar(original, re, fn) {
  const n = normalizarTexto(original);
  let salida = ''; let ultimo = 0;
  for (const m of n.matchAll(re)) {
    salida += original.slice(ultimo, m.index) + fn(m, original.slice(m.index, m.index + m[0].length));
    ultimo = m.index + m[0].length;
  }
  return salida + original.slice(ultimo);
}

const DIA_RE = '(?:lunes|martes|miercoles|jueves|viernes|sabado|domingo)';
const MULETILLAS = /(^|[\s,])(?:eh+|em+|mm+|ehm+|pues|oye|a ver|bueno|o sea|por favor|porfa|porfavor|venga|anda|vale)(?=[\s,.]|$)/g;

/**
 * Lo que llega (escrito o dictado) → el mismo texto, limpio. Nunca cambia un nombre: solo signos, números de hora,
 * muletillas, repeticiones y autocorrecciones de días y horas.
 */
export function limpiarDictado(texto) {
  let s = String(texto ?? '').replace(/[ \t\r\n]+/g, ' ');
  s = s.replace(/[¿¡"“”«»()]/g, ' ').replace(/[–—]/g, '-').replace(/½/g, ' y media').replace(/…/g, '.');
  /* «p. m.», «pm», «a. m.» tras una hora. */
  s = reemplazar(s, /(\d)\s*(?:p\s?\.?\s?m\b\.?)/g, (m) => `${m[1]} de la tarde`);
  s = reemplazar(s, /(\d)\s*(?:a\s?\.\s?m\b\.?|am\b)/g, (m) => `${m[1]} de la manana`);
  s = reemplazar(s, /\bde la madrugada\b/g, () => 'de la manana');
  /* Palabras pegadas o partidas por el dictado. */
  s = reemplazar(s, /\balas\b(?=\s+(?:\d|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce))/g, () => 'a las');
  s = reemplazar(s, /\bala\b(?=\s+(?:\d|una\b))/g, () => 'a la');
  s = reemplazar(s, /\b(pon|quita|mueve|pasa|deja|apunta|mete|borra|anade|cambia)\s+me\b/g, (m) => `${m[1]}me`);
  /* «las seis en punto», «las 6:00 h» → «las 6». */
  s = reemplazar(s, /\s+en punto\b/g, () => '');
  s = reemplazar(s, /\b(\d{1,2}):00\s*h\b/g, (m) => `${m[1]}:00`);
  /* Horas en palabras de 13 a 23 («las diecisiete») → cifras. */
  s = reemplazar(s, new RegExp(`\\b(${Object.keys(NUMEROS_ALTOS).join('|')})\\b`, 'g'), (m) => String(NUMEROS_ALTOS[m[1]]));
  /* «las seis menos cuarto» → «las 5:45». */
  s = reemplazar(s, /\b(\d{1,2}|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce)\s+menos\s+cuarto\b/g, (m) => {
    const h = numero(m[1]); return h ? `${h === 1 ? 12 : h - 1}:45` : m[0];
  });
  /* Muletillas sueltas y palabras repetidas («el el lunes»). */
  s = reemplazar(s, MULETILLAS, (m) => m[1]);
  s = reemplazar(s, /\b([a-z]+)\s+\1\b/g, (m, orig) => orig.split(/\s+/)[0]);
  /* Autocorrecciones dichas: «el martes, no, el jueves» → «el jueves»; «a las 5, perdón, a las 6» → «a las 6». */
  /* «el martes, no, el jueves» corrige; «el martes, no el lunes» contrasta (vale el martes): «no» solo corrige con pausa. */
  const ARREPIENTE = '(?:no\\s*,|perdon|digo|mejor dicho|quiero decir|mejor)';
  s = reemplazar(s, new RegExp(`\\b(?:el|los|del|al)?\\s*${DIA_RE}s?\\s*,?\\s*${ARREPIENTE}\\s*,?\\s+(?=(?:el|los|del|al)?\\s*${DIA_RE})`, 'g'), () => '');
  const HORA_DICHA = '(?:\\d{1,2}(?:[:.]\\d{2})?|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce)(?:\\s+y\\s+(?:media|cuarto))?';
  s = reemplazar(s, new RegExp(`\\b(?:a|de|desde|hasta)\\s+las?\\s+${HORA_DICHA}\\s*,?\\s*(?:no|perdon|digo|mejor dicho|quiero decir)\\s*,?\\s+(?=(?:a|de|desde|hasta)\\s+las?\\s+${HORA_DICHA}\\b)`, 'g'), () => '');
  return s.replace(/\s+([,.;])/g, '$1').replace(/\s+/g, ' ').replace(/^[\s,.;]+|[\s,;]+$/g, '').trim();
}

/* ── Varias órdenes en un mensaje ───────────────────────────────────────── */

/* Verbos que empiezan una orden (con sus clíticos). Lo que viene tras «, » o « y » y empieza así es otra orden. */
export const RE_VERBO_ORDEN = /^(?:y\s+|e\s+|luego\s+|despues\s+|tambien\s+|ademas\s+)*(?:pon(?:me|la|lo|las|los|le)?|poner|anade|anadir|mete(?:me|la|lo)?|meter|quita(?:me|la|lo|las|los)?|quitar|borra(?:me|la|lo|las|los)?|borrar|elimina(?:me|la|lo|las|los)?|eliminar|saca(?:la|lo)?|mueve(?:la|lo|las|los|me)?|mover|muevela|pasa(?:la|lo|las|los|me)?|pasar|cambia(?:la|lo|le|me)?|cambiar|deja(?:me|la|lo)?|dejar|copia(?:la|lo)?|copiar|duplica(?:la|lo)?|duplicar|repite(?:la|lo)?|repetir|crea|crear|apunta(?:me|la)?|apuntar|agrega|agregar|incluye|retrasa(?:la|lo)?|atrasa(?:la|lo)?|adelanta(?:la|lo)?|intercambia|sustituye|reemplaza|renombra|corrige|organiza(?:me)?|reparte|distribuye|vacia|libera|alarga(?:la|lo)?|acorta(?:la|lo)?|haz(?:la|lo)?|deshaz|cancela)\b/;

/**
 * Un mensaje → sus órdenes (texto original de cada una). Se separa en «.», «;», «y luego», y en «,»/«y»/«e» SOLO si lo
 * que sigue empieza por un verbo de orden: «lunes y miércoles» o «Física y Química» no se rompen. «pero deja el día
 * igual» y «si no cabe…» se quedan con su orden (son una condición, no otra orden).
 */
export function separarOrdenes(texto) {
  const original = String(texto ?? '').trim();
  if (!original) return [];
  const n = normalizarTexto(original);
  const cortes = [];
  for (const m of n.matchAll(/[.;](?=\s|$)|\s+y luego\s+|\s+y despues\s+(?![a-z]+\s+de\b)|,\s*|\s+y\s+|\s+e\s+/g)) {
    const despues = n.slice(m.index + m[0].length);
    const fuerte = /^[.;]|y luego|y despues/.test(m[0].trim()) || m[0].trim() === '.' || m[0].trim() === ';';
    if (fuerte || (RE_VERBO_ORDEN.test(despues) && !/^(?:deja|dejar|mantén|manten)\b.*\b(igual|mismo|misma)\b/.test(despues))) {
      cortes.push([m.index, m.index + m[0].length]);
    }
  }
  const partes = []; let desde = 0;
  for (const [a, b] of cortes) { partes.push(original.slice(desde, a)); desde = b; }
  partes.push(original.slice(desde));
  const limpias = partes.map((p) => p.trim().replace(/^[,.;\s]+|[,.;\s]+$/g, '')).filter((p) => /[a-z0-9]/i.test(normalizarTexto(p)));
  /* «La que tengo después de Biología, muévela media hora»: un trozo SIN verbo seguido de un verbo con clítico («muévela»,
     «quítala», «cámbiale el nombre», C-105) es el objetivo de esa orden (se dice primero), no otra orden. */
  const unidas = [];
  for (const p of limpias) {
    const prev = unidas[unidas.length - 1];
    const np = normalizarTexto(p);
    if (prev && !RE_VERBO_ORDEN.test(normalizarTexto(prev)) && !RE_VERBO_EN.test(normalizarTexto(prev))
      && /^(?:y\s+)?[a-z]+(?:la|lo|las|los|le|les)\b/.test(np) && RE_VERBO_ORDEN.test(np)) {
      unidas[unidas.length - 1] = `${p} ${prev}`;
    } else unidas.push(p);
  }
  return unidas;
}
/* Un verbo de orden en cualquier sitio (no solo al principio). */
const RE_VERBO_EN = new RegExp(RE_VERBO_ORDEN.source.replace('^(?:y\\s+|e\\s+|luego\\s+|despues\\s+|tambien\\s+|ademas\\s+)*', '\\b'));

/* ── Días ──────────────────────────────────────────────────────────────── */

const DIAS_TEXTO = DIAS_SEMANA.map((d) => ({ dia: d.dia, forma: normalizarTexto(d.label) }));
const RE_DIA = new RegExp(`\\b(${DIAS_TEXTO.map((d) => d.forma).join('|')})s?\\b`, 'g');
export const nombreDia = (dia) => (DIAS_SEMANA.find((d) => d.dia === dia)?.label || '').toLowerCase();
export const diaDeForma = (f) => DIAS_TEXTO.find((d) => d.forma === f)?.dia ?? null;

/**
 * Los días que dice el texto (normalizado), en el orden en que aparecen, con su posición:
 * «de lunes a viernes», «entre semana», «el fin de semana», «todos los días», «lunes y miércoles».
 */
export function diasDelTexto(t) {
  const hallados = [];
  const rango = /\bde\s+(lunes|martes|miercoles|jueves|viernes|sabado|domingo)\s+a\s+(lunes|martes|miercoles|jueves|viernes|sabado|domingo)\b/g;
  const usados = [];
  for (const m of t.matchAll(rango)) {
    const a = diaDeForma(m[1]); const b = diaDeForma(m[2]);
    if (b > a) {
      for (let d = a; d <= b; d++) hallados.push({ dia: d, pos: m.index, fin: m.index + m[0].length });
      usados.push([m.index, m.index + m[0].length]);
    }
  }
  const fuera = (i) => !usados.some(([x, y]) => i >= x && i < y);
  const grupos = [
    [/\bentre semana\b|\bdias laborables\b|\bdias de clase\b/g, [1, 2, 3, 4, 5]],
    [/\bfin(?:es)? de semana\b/g, [6, 7]],
    [/\btodos los dias\b|\bcada dia\b|\btoda la semana\b/g, [1, 2, 3, 4, 5, 6, 7]],
  ];
  for (const [re, dias] of grupos) {
    for (const m of t.matchAll(re)) {
      if (fuera(m.index)) { dias.forEach((d) => hallados.push({ dia: d, pos: m.index, fin: m.index + m[0].length })); usados.push([m.index, m.index + m[0].length]); }
    }
  }
  for (const m of t.matchAll(RE_DIA)) {
    if (!fuera(m.index)) continue;
    hallados.push({ dia: diaDeForma(m[1]), pos: m.index, fin: m.index + m[0].length });
  }
  return hallados.sort((a, b) => a.pos - b.pos);
}
export const soloDias = (h) => [...new Set(h.map((x) => x.dia))];

/**
 * Los días con su papel por la palabra de delante: `origen` («del lunes», «desde el»), `destino` («al jueves», «para el»,
 * «hasta el»), `excluido` («excepto el», «menos los», «nunca los», «salvo»), o `neutro`.
 */
export function diasConPapel(t) {
  return diasDelTexto(t).map((d) => {
    const antes = t.slice(Math.max(0, d.pos - 32), d.pos);
    let papel = 'neutro';
    if (/\b(?:excepto|menos|salvo|nunca|sin|quitando|exceptuando|no)\s+(?:(?:el|los|la|las)\s+)?$/.test(antes) || /\b(?:excepto|menos|salvo|nunca|quitando)\s+(?:(?:el|los)\s+)?(?:lunes|martes|miercoles|jueves|viernes|sabado|domingo)s?\s+(?:ni|y|o)\s+(?:(?:el|los)\s+)?$/.test(antes)) papel = 'excluido';
    else if (/\b(?:al|a el|para el|para los|hasta el|a los)\s*$/.test(antes)) papel = 'destino';
    else if (/\b(?:del|de el|desde el|de los)\s*$/.test(antes)) papel = 'origen';
    return { ...d, papel };
  });
}

/* ── Horas ─────────────────────────────────────────────────────────────── */

/** «17», «17:30», «17.30», «17h», «5 de la tarde», «las 9 y media», «las 6 y cuarto» → 'HH:MM' o '' (contrato antiguo). */
export function horaDe(texto, contexto = '') {
  const v = horaCruda(texto, contexto);
  if (!v) return '';
  let { h } = v;
  if (v.marca === 'tarde' || v.marca === 'noche') { if (h >= 1 && h < 12) h += 12; }
  if (h > 23 || v.m > 59) return '';
  return normalizarHora(`${h}:${String(v.m).padStart(2, '0')}`);
}

/** El valor de reloj tal como se ha dicho: { h, m, marca, h24 } (h24: escrita de forma que no admite otra lectura). */
function horaCruda(texto, contexto = '') {
  const t = String(texto || '').trim();
  let m = t.match(/^(\d{1,2})(?:[:.h](\d{2}))?\s*(?:h|horas)?$/);
  let h; let min; let h24 = false;
  if (m) {
    h = Number(m[1]); min = Number(m[2] || 0);
    h24 = h === 0 || h >= 13 || /^0\d/.test(m[1]);
  } else {
    m = t.match(/^(\d{1,2}|un[ao]?|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce)(?:\s+y\s+(media|cuarto))?$/);
    if (!m) return null;
    h = numero(m[1]); min = m[2] === 'media' ? 30 : m[2] === 'cuarto' ? 15 : 0;
  }
  if (h === null || !Number.isFinite(h) || h > 23 || min > 59) return null;
  const marca = /de la tarde/.test(contexto) ? 'tarde' : /de la noche/.test(contexto) ? 'noche' : /de la manana/.test(contexto) ? 'manana' : /del mediodia/.test(contexto) ? 'mediodia' : null;
  return { h, m: min, marca, h24 };
}

const HORA = String.raw`(\d{1,2}\s+y\s+(?:media|cuarto)|\d{1,2}(?:[:.h]\d{2})?(?:\s?h\b)?|(?:un[ao]?|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce)(?:\s+y\s+(?:media|cuarto))?)`;
const SUFIJO = String.raw`(\s+(?:de la (?:manana|tarde|noche)|del mediodia))?`;

/** Las horas que dice el texto: { inicio, fin, duracion (min), pos } — cada una solo si se ha dicho (contrato de la Fase 6). */
export function horasDelTexto(t) {
  const r = { inicio: '', fin: '', duracion: null, pos: -1, posFin: -1 };
  const rango = new RegExp(String.raw`\b(?:de|desde)\s+(?:las\s+|la\s+)?${HORA}${SUFIJO}\s+(?:a|hasta)\s+(?:las\s+|la\s+)?${HORA}${SUFIJO}`);
  let m = t.match(rango);
  if (m) {
    const sufijoFin = m[4] || '';
    const i = horaDe(m[1], m[2] || sufijoFin); const f = horaDe(m[3], sufijoFin);
    if (i && f) { r.inicio = i; r.fin = f; r.pos = m.index; r.posFin = m.index + m[0].length; }
  }
  if (!r.inicio) {
    m = t.match(new RegExp(String.raw`\ba\s+(?:las|la)\s+${HORA}${SUFIJO}`));
    if (m) { const i = horaDe(m[1], m[2] || ''); if (i) { r.inicio = i; r.pos = m.index; r.posFin = m.index + m[0].length; } }
  }
  if (!r.fin) {
    m = t.match(new RegExp(String.raw`\bhasta\s+(?:las|la)\s+${HORA}${SUFIJO}`));
    if (m) { const f = horaDe(m[1], m[2] || ''); if (f) r.fin = f; }
  }
  const d = duracionDelTexto(t);
  if (d) r.duracion = d;
  return r;
}

/**
 * TODAS las menciones de hora del texto, con su posición y la palabra de delante (`prep`), sin resolver mañana/tarde:
 *   { tipo: 'rango', a, b }          «de 5 a 6», «desde las 17 hasta las 18:15», «17-18», «17:00 - 18:30»
 *   { tipo: 'intervalo', a, b }      «entre las 5 y las 7»
 *   { tipo: 'punto', a, prep }       «a las 6», «de las 6», «hasta las 7», «después de las 5», «antes de las 9», «las 6»
 * `a`/`b`: { h, m, marca, h24 }.
 */
export function horasEnTexto(t) {
  const halladas = [];
  const ocupado = (x, y) => halladas.some((h) => x < h.hasta && y > h.desde);
  const poner = (h) => { if (!ocupado(h.desde, h.hasta)) halladas.push(h); };
  const cruda = (v, suf) => horaCruda(v, suf || '');
  for (const m of t.matchAll(new RegExp(String.raw`\bentre\s+(?:las\s+|la\s+)?${HORA}${SUFIJO}\s+y\s+(?:las\s+|la\s+)?${HORA}${SUFIJO}`, 'g'))) {
    const a = cruda(m[1], m[2] || m[4]); const b = cruda(m[3], m[4]);
    if (a && b) poner({ tipo: 'intervalo', a, b, prep: 'entre', desde: m.index, hasta: m.index + m[0].length });
  }
  for (const m of t.matchAll(new RegExp(String.raw`\b(?:de|desde)\s+(?:las\s+|la\s+)?${HORA}${SUFIJO}\s+(?:a|hasta)\s+(?:las\s+|la\s+)?${HORA}${SUFIJO}`, 'g'))) {
    const a = cruda(m[1], m[2] || m[4]); const b = cruda(m[3], m[4]);
    if (a && b) poner({ tipo: 'rango', a, b, prep: 'de', desde: m.index, hasta: m.index + m[0].length });
  }
  for (const m of t.matchAll(/\b(\d{1,2}(?:[:.]\d{2})?)\s*-\s*(\d{1,2}(?:[:.]\d{2})?)(\s+de la (?:manana|tarde|noche))?\b/g)) {
    const a = cruda(m[1], m[3]); const b = cruda(m[2], m[3]);
    if (a && b) poner({ tipo: 'rango', a, b, prep: '', desde: m.index, hasta: m.index + m[0].length });
  }
  const PREP = String.raw`(despues de|antes de|a partir de|hasta|desde|para|sobre|hacia|de|a)?\s*`;
  for (const m of t.matchAll(new RegExp(String.raw`(?:\b${PREP})(?:las|la)\s+${HORA}${SUFIJO}(?!\s+(?:primer|ultim|clases|actividades|sesiones|asignaturas|horas\b|veces|dias|siguientes|anteriores|de ellas))`, 'g'))) {
    const a = cruda(m[2], m[3]);
    if (!a) continue;
    poner({ tipo: 'punto', a, prep: m[1] || '', desde: m.index, hasta: m.index + m[0].length });
  }
  /* «a las 18 horas» ya está; «18:30» suelto (sin «las») también es una hora. */
  for (const m of t.matchAll(/\b(\d{1,2}[:.]\d{2})\b/g)) {
    const a = cruda(m[1], '');
    if (a) poner({ tipo: 'punto', a, prep: '', desde: m.index, hasta: m.index + m[0].length });
  }
  return halladas.sort((x, y) => x.desde - y.desde);
}

const enMin = (h, m) => h * 60 + m;
const aHora = (min) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
export const minutosDe = (hhmm) => {
  const m = /^(\d{2}):(\d{2})$/.exec(String(hhmm || ''));
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
};

/**
 * Las lecturas posibles de una hora dicha (en minutos): con marca o en 24 h, una; si no, la de la mañana y la de la tarde.
 */
export function lecturasDeHora(v) {
  if (!v) return [];
  const { h, m, marca, h24 } = v;
  if (h24) return [enMin(h, m)];
  if (marca === 'tarde' || marca === 'noche') return [enMin(h >= 1 && h < 12 ? h + 12 : h, m)];
  if (marca === 'manana') return [enMin(h === 12 ? 0 : h, m)];
  if (marca === 'mediodia') return [enMin(h === 12 ? 12 : h + 12, m)];
  if (h === 12) return [enMin(12, m)];
  if (h === 0) return [enMin(0, m)];
  return [enMin(h, m), enMin(h + 12, m)];
}

/**
 * C-104 — una hora dicha → 'HH:MM', o la duda. `ctx`:
 *   { existentes: ['HH:MM', …] }  para SELECCIONAR: vale la lectura en la que hay alguna clase;
 *   { ventana: { desde, hasta } }  para CREAR o MOVER: vale la lectura dentro de lo que ocupa el horario.
 * → { hora, dudas: ['HH:MM', 'HH:MM'] }  (hora '' si hay que preguntar; dudas vacías si no hay ninguna lectura que valga)
 */
export function resolverHora(v, { existentes = null, ventana = null } = {}) {
  const lecturas = lecturasDeHora(v);
  if (!lecturas.length) return { hora: '', dudas: [] };
  if (lecturas.length === 1) return { hora: aHora(lecturas[0]), dudas: [] };
  if (Array.isArray(existentes)) {
    const set = new Set(existentes);
    const con = lecturas.filter((x) => set.has(aHora(x)));
    if (con.length === 1) return { hora: aHora(con[0]), dudas: [] };
    if (con.length > 1) return { hora: '', dudas: con.map(aHora) };
  }
  const v0 = ventana && minutosDe(ventana.desde) !== null ? ventana : { desde: '07:00', hasta: '22:00' };
  const a = minutosDe(v0.desde); const b = minutosDe(v0.hasta);
  const dentro = lecturas.filter((x) => x >= a && x < b);
  if (dentro.length === 1) return { hora: aHora(dentro[0]), dudas: [] };
  /* Fuera del horario las dos: la que cae en el día «normal» (07–22), si solo una. */
  if (!dentro.length) {
    const normal = lecturas.filter((x) => x >= 7 * 60 && x < 22 * 60);
    if (normal.length === 1) return { hora: aHora(normal[0]), dudas: [] };
  }
  return { hora: '', dudas: lecturas.map(aHora) };
}

/** Un rango dicho → [inicio, fin] en 'HH:MM' resolviendo los dos juntos (el fin, en la mitad que lo deja después del inicio). */
export function resolverRango(a, b, ctx = {}) {
  const ia = lecturasDeHora(a); const ib = lecturasDeHora(b);
  if (!ia.length || !ib.length) return { inicio: '', fin: '', dudas: [] };
  const pares = [];
  for (const x of ia) for (const y of ib) if (y > x && y - x <= 12 * 60) pares.push([x, y]);
  if (!pares.length) return { inicio: '', fin: '', dudas: [], imposible: true };
  if (pares.length === 1) return { inicio: aHora(pares[0][0]), fin: aHora(pares[0][1]), dudas: [] };
  /* Preferir el par más corto (de 5 a 6 = una hora, no trece) y luego el que cae en el horario. */
  const corto = Math.min(...pares.map(([x, y]) => y - x));
  let buenos = pares.filter(([x, y]) => y - x === corto);
  if (buenos.length === 1) return { inicio: aHora(buenos[0][0]), fin: aHora(buenos[0][1]), dudas: [] };
  const r = resolverHora(a, ctx);
  if (r.hora) {
    buenos = buenos.filter(([x]) => aHora(x) === r.hora);
    if (buenos.length === 1) return { inicio: aHora(buenos[0][0]), fin: aHora(buenos[0][1]), dudas: [] };
  }
  return { inicio: '', fin: '', dudas: buenos.map(([x, y]) => `${aHora(x)}–${aHora(y)}`) };
}

/* ── Duraciones y desplazamientos ──────────────────────────────────────── */

/** «durante una hora y media», «hora y media», «90 minutos», «dos horas», «de una hora», «media hora», «45 min» → minutos. */
export function duracionDelTexto(t) {
  /* «a las 18 horas» es una hora, no una duración. */
  const s = String(t).replace(/\b(?:a|de|desde|hasta)\s+las?\s+\d{1,2}\s+horas\b/g, ' ');
  let m = s.match(/\b(\d{1,3}|un[ao]?|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|quince|veinte|treinta|cuarenta|cuarenta y cinco|noventa)\s*(?:minutos|min)\b/);
  if (m) {
    const extra = { quince: 15, veinte: 20, treinta: 30, cuarenta: 40, 'cuarenta y cinco': 45, noventa: 90 };
    return extra[m[1]] ?? numero(m[1]);
  }
  m = s.match(/\b(?:(\d{1,2}(?:[.,]\d)?|un[ao]?|dos|tres|cuatro|cinco)\s+)?horas?(?:\s+y\s+(media|cuarto))?\b/);
  if (m && (m[1] || /\bhora y (media|cuarto)\b/.test(m[0]))) {
    const base = m[1] ? numero(m[1]) : 1;
    if (base === null) return null;
    return Math.round(base * 60) + (m[2] === 'media' ? 30 : m[2] === 'cuarto' ? 15 : 0);
  }
  if (/\bmedia hora\b/.test(s)) return 30;
  if (/\bun cuarto de hora\b|\bcuarto de hora\b/.test(s)) return 15;
  if (/\btres cuartos de hora\b/.test(s)) return 45;
  return null;
}

/**
 * Un desplazamiento («media hora más tarde», «retrásala una hora», «adelanta 15 min», «muévela media hora») →
 * { minutos, signo: +1 | -1 | 0 } (0: no se ha dicho hacia dónde) o null.
 */
export function desplazamientoDelTexto(t) {
  const d = duracionDelTexto(t);
  if (!d) return null;
  let signo = 0;
  if (/\b(retrasa\w*|atrasa\w*|mas tarde|despues(?!\s+de\b)|hacia delante|para adelante|mas adelante)\b/.test(t)) signo = 1;
  if (/\b(adelanta\w*|mas pronto|antes(?!\s+de\b)|hacia atras|para atras|mas temprano)\b/.test(t)) signo = signo === 1 ? 0 : -1;
  return { minutos: d, signo };
}

export const sumarMinutosHora = (hora, min) => {
  const base = minutosDe(hora);
  if (base === null) return '';
  const total = base + Number(min);
  if (!Number.isFinite(total) || total <= 0 || total >= 24 * 60) return '';
  return aHora(total);
};

/* ── Partes del día ────────────────────────────────────────────────────── */

export function parteDelDiaDe(t) {
  if (/\bpor las? mananas?\b|\bpor la manana\b|\ben la manana\b/.test(t)) return 'manana';
  if (/\bmediodia\b/.test(t) && !/\b\d{1,2}\s+del mediodia\b/.test(t)) return 'mediodia';
  if (/\bpor las? tardes?\b|\ben la tarde\b|\bpor la tarde\b/.test(t)) return 'tarde';
  if (/\bpor las? noches?\b|\ben la noche\b/.test(t)) return 'noche';
  return '';
}
/** Para SELECCIONAR («lo que haya por la tarde»): de qué hora a qué hora empieza una clase de esa parte del día. */
export const PARTES_PARA_SELECCIONAR = Object.freeze({
  manana: { desde: '00:00', hasta: '14:00' },
  mediodia: { desde: '13:00', hasta: '16:00' },
  tarde: { desde: '14:00', hasta: '21:00' },
  noche: { desde: '20:00', hasta: '24:00' },
});
