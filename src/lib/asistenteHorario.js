/**
 * El Asistente de Horarios (Fase 6, `docs/23`; diseño en `docs/19` §11 y `docs/17` §6 y Anexo §1).
 *
 * Funciona con REGLAS: ni modelo generativo, ni llamadas a una API, ni coste por petición (DA-09, C-103). Entiende
 * órdenes cortas en castellano, pregunta con botones lo que falte, y PROPONE cambios línea a línea sobre el borrador de
 * un horario. Nunca escribe nada: el borrador vive en memoria y lo guarda la pantalla del borrador, como siempre.
 *
 *   interpretarOrden(texto, { actividades })      → la intención: { tipo, actividad, dias, inicio, fin, … }
 *   queFalta(intencion)                            → el primer dato que falta (o null)
 *   proponerCambios(intencion, borrador, ctx)      → { cambios, texto } o { pregunta } o { respuesta } (consultas)
 *   pasarPropuesta(estadoAhora, borrador, cambios, ctx) → cada línea revisada (ok / coincide / no_vale) y, con las que
 *                                                    valen, el borrador siguiente en UN paso (un Deshacer lo quita todo)
 *   dialogoAsistente(sesion, entrada, ctx)         → la conversación: { sesion, respuesta: { texto, botones, propuesta } }
 *
 * Reglas (`docs/19` §11): ante la duda, pregunta; nunca rellena un dato que no se ha dicho; una coincidencia se enseña,
 * no se propone (esa línea no se puede añadir); el chat no escribe (escribe la pantalla del borrador, al confirmar).
 * Puro: no importa interfaz, IA ni Supabase.
 */
import { DIAS_SEMANA, duracionMinutos, normalizarHora, normalizarHorarioTop } from './horario';
import { aplicarEnBorrador, componerBorrador, asignaturasDelBorrador, semanaDelBorrador, LIMITE_PASOS_BORRADOR } from './borradorHorario';
import { importarFilasEnBorrador } from './importacionHorario';
import { comprobarCambio } from './activarHorario';
import { anadirColumna, eliminarBloque, moverBloque } from './horarioEditor';
import { fechaValida as diaQueExiste } from './helpers';
import { organizarEnBorrador, VENTANAS_PARTE_DEL_DIA, TEXTOS_ORGANIZAR } from './organizarHorario';

const esObjeto = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
const lista = (x) => (Array.isArray(x) ? x : []);

/* ── 0 · Textos ─────────────────────────────────────────────────────────── */

export const TEXTOS_ASISTENTE = Object.freeze({
  saludo: 'Dime qué quieres cambiar en este horario. Por ejemplo: «Pon Inglés los lunes de 17 a 18», «Quita Música del martes», «Deja el viernes libre», «Copia el lunes al martes» o «¿Qué tengo el miércoles?».',
  noEntiendo: 'No he entendido qué quieres hacer. Prueba con una orden como «Pon Inglés los lunes de 17 a 18» o elige una opción.',
  queHacer: '¿Qué quieres hacer?',
  pregunta: Object.freeze({
    actividad: '¿Qué actividad?',
    dias: '¿Qué días?',
    inicio: '¿A qué hora empieza?',
    fin: '¿Hasta qué hora, o cuánto dura?',
    destino: '¿A qué día o a qué hora la paso?',
    diaOrigen: '¿Qué día copio?',
    diaDestino: '¿A qué día lo copio?',
    cualBloque: 'Hay varias. ¿Cuál?',
    cualActividad: 'Hay varias actividades con ese nombre. ¿Cuál?',
    sustituir: 'Ese día ya tiene actividades. ¿Las quito y pongo las copiadas, o lo dejo?',
    horasSemana: '¿Cuántas horas a la semana, o cuántas veces?',
    duracion: '¿Cuánto dura cada vez?',
    ventana: '¿En qué horas del día lo coloco?',
  }),
  propuesta: 'Esto es lo que propongo. Quita lo que no quieras y añádelo al borrador. No se guarda nada hasta que guardes el borrador.',
  propuestaConChoques: 'Algunas líneas coincidirían con otra actividad: se enseñan, pero no se pueden añadir.',
  nadaQueAnadir: 'Ninguna línea se puede añadir tal como está.',
  sinActividad: (n) => `En este horario no hay ninguna actividad que se llame «${n}».`,
  sinNadaEseDia: (d) => `El ${d} no hay nada en este horario.`,
  diaYaLibre: (d) => `El ${d} ya está libre en este horario.`,
  diaVacioParaCopiar: (d) => `El ${d} está vacío: no hay nada que copiar.`,
  mismoDia: 'Elige dos días distintos.',
  fechaConcreta: 'Los cambios de un día concreto (una fecha) no se hacen en el horario semanal: se apuntan en la agenda, en ese día. Aquí solo cambio la semana tipo.',
  anadido: (n) => (n === 1 ? 'Añadido al borrador. Puedes deshacerlo con «Deshacer».' : `Añadidos ${n} cambios al borrador, en un solo paso: «Deshacer» los quita todos.`),
  cancelado: 'Vale, lo dejo. No se ha cambiado nada.',
  diaNoHay: 'Ese día no está en la semana.',
});

/* ── 1 · Texto ──────────────────────────────────────────────────────────── */

/** Minúsculas y sin acentos, CARÁCTER A CARÁCTER: la posición de cada letra no cambia (así se recorta el original). */
export function normalizarTexto(texto) {
  return Array.from(String(texto ?? '')).map((ch) => {
    const n = ch.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    return n.length === 1 ? n : (n[0] || ' ');
  }).join('');
}

const NUMEROS = Object.freeze({
  un: 1, una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10,
  once: 11, doce: 12,
});
const numero = (t) => {
  const s = String(t || '').trim();
  if (/^\d+(?:[.,]\d+)?$/.test(s)) return Number(s.replace(',', '.'));
  return NUMEROS[s] ?? null;
};

/* Los días: la forma larga (con plural), y «miercoles»/«sabado» sin acento ya vienen así del normalizado. */
const DIAS_TEXTO = DIAS_SEMANA.map((d) => ({ dia: d.dia, forma: normalizarTexto(d.label) }));
const RE_DIA = new RegExp(`\\b(${DIAS_TEXTO.map((d) => d.forma).join('|')})s?\\b`, 'g');
export const nombreDia = (dia) => (DIAS_SEMANA.find((d) => d.dia === dia)?.label || '').toLowerCase();

/**
 * Los días que dice el texto (normalizado), en el orden en que aparecen, con su posición:
 * «de lunes a viernes», «entre semana», «el fin de semana», «todos los días», «lunes y miércoles».
 */
export function diasDelTexto(t) {
  const hallados = [];
  const rango = /\bde\s+(lunes|martes|miercoles|jueves|viernes|sabado|domingo)\s+a\s+(lunes|martes|miercoles|jueves|viernes|sabado|domingo)\b/g;
  const usados = [];
  for (const m of t.matchAll(rango)) {
    const a = DIAS_TEXTO.find((d) => d.forma === m[1]).dia;
    const b = DIAS_TEXTO.find((d) => d.forma === m[2]).dia;
    if (b > a) {
      for (let d = a; d <= b; d++) hallados.push({ dia: d, pos: m.index });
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
    for (const m of t.matchAll(re)) { if (fuera(m.index)) { dias.forEach((d) => hallados.push({ dia: d, pos: m.index })); usados.push([m.index, m.index + m[0].length]); } }
  }
  for (const m of t.matchAll(RE_DIA)) {
    if (!fuera(m.index)) continue;
    hallados.push({ dia: DIAS_TEXTO.find((d) => d.forma === m[1]).dia, pos: m.index });
  }
  return hallados.sort((a, b) => a.pos - b.pos);
}
const soloDias = (h) => [...new Set(h.map((x) => x.dia))];

/** «17», «17:30», «17.30», «17h», «5 de la tarde», «las 9 y media», «las 6 y cuarto» → 'HH:MM' o ''. */
function horaDe(texto, contexto = '') {
  const t = String(texto || '').trim();
  let m = t.match(/^(\d{1,2})(?:[:.h](\d{2}))?\s*h?$/);
  let h; let min;
  if (m) { h = Number(m[1]); min = Number(m[2] || 0); } else {
    m = t.match(/^(\d{1,2}|un[ao]?|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce)(?:\s+y\s+(media|cuarto))?$/);
    if (!m) return '';
    h = numero(m[1]); min = m[2] === 'media' ? 30 : m[2] === 'cuarto' ? 15 : 0;
  }
  if (h === null || !Number.isFinite(h)) return '';
  if (/de la tarde|de la noche/.test(contexto) && h >= 1 && h < 12) h += 12;
  if (h > 23 || min > 59) return '';
  return normalizarHora(`${h}:${String(min).padStart(2, '0')}`);
}

const HORA = String.raw`(\d{1,2}\s+y\s+(?:media|cuarto)|\d{1,2}(?:[:.h]\d{2})?(?:\s?h\b)?|(?:un[ao]?|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce)(?:\s+y\s+(?:media|cuarto))?)`;
const SUFIJO = String.raw`(\s+de la (?:manana|tarde|noche))?`;

/** Las horas que dice el texto: { inicio, fin, duracion (min), pos } — cada una solo si se ha dicho. */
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

/** «durante una hora y media», «hora y media», «90 minutos», «dos horas», «de una hora», «media hora», «45 min» → minutos. */
export function duracionDelTexto(t) {
  let m = t.match(/\bmedia hora\b/);
  if (m) return 30;
  m = t.match(/\b(\d{1,3}|un[ao]?|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez)\s*(?:minutos|min)\b/);
  if (m) return numero(m[1]);
  m = t.match(/\b(?:(\d{1,2}(?:[.,]\d)?|un[ao]?|dos|tres|cuatro|cinco)\s+)?horas?(?:\s+y\s+(media|cuarto))?\b/);
  if (m && (m[1] || /\bhora y (media|cuarto)\b/.test(m[0]))) {
    const base = m[1] ? numero(m[1]) : 1;
    if (base === null) return null;
    return Math.round(base * 60) + (m[2] === 'media' ? 30 : m[2] === 'cuarto' ? 15 : 0);
  }
  return null;
}

/* ── 2 · La intención ───────────────────────────────────────────────────── */

export const TIPOS_ORDEN = Object.freeze(['anadir', 'quitar', 'mover', 'dia_libre', 'copiar_dia', 'consultar', 'organizar']);

const VERBOS = [
  ['organizar', /\b(organiza(?:me)?|reparte|repartir|distribuye|distribuir|busca(?:me)? hueco|encaja|planifica)\b/],
  ['copiar_dia', /\b(copia|copiar|duplica|duplicar)\b|\bigual que\b/],
  ['dia_libre', /\b(deja(?:me)?|dejar)\b.*\blibre\b|\bvacia\b|\bvaciar\b|\blibera\b|\bdia libre\b|\b(?:borra|borrar|quita|quitar|elimina|eliminar)(?:me)?\s+todo\b/],
  ['quitar', /\b(quita(?:me)?|quitar|borra|borrar|elimina|eliminar|saca|sacar)\b/],
  ['mover', /\b(mueve|mover|pasa|pasar|cambia|cambiar|retrasa|adelanta)\b/],
  ['anadir', /\b(pon(?:me)?|poner|anade|anadir|mete(?:me)?|meter|crea|crear|apunta(?:me)?|apuntar|agrega|agregar|incluye)\b/],
  ['consultar', /^\s*[¿]?\s*(que|cuando|cuantas?|a que hora|tengo|hay|estoy)\b|\?\s*$|\b(huecos?|libre el|libres el)\b/],
];

/* Lo que corta el nombre de la actividad: los días, las horas, «cada», «todos»… */
const CORTE_NOMBRE = /\s+(?:(?:el|los|del|al|de|desde|a|en|por|entre|cada|todos|toda|durante|hasta|y)\s+(?=lunes|martes|miercoles|jueves|viernes|sabado|domingo|las?\s|\d|semana|dias?|fin|manana|tarde|noche|mediodia|una?\s|dos\s|tres\s|media\s|hora)|(?=lunes|martes|miercoles|jueves|viernes|sabado|domingo)|(?:a|de|desde)\s+las?\s|durante\s|\d{1,2}(?:[:.h]\d{2})?\s*(?:a\s|-|–|h\b|y\s+media)|\?|,|\.)/;

function parteDelDiaDe(t) {
  if (/\bpor las? mananas?\b|\bpor la manana\b|\ben la manana\b/.test(t)) return 'manana';
  if (/\bmediodia\b/.test(t)) return 'mediodia';
  if (/\bpor las? tardes?\b|\ben la tarde\b|\bpor la tarde\b/.test(t)) return 'tarde';
  if (/\bpor las? noches?\b|\ben la noche\b/.test(t)) return 'noche';
  return '';
}

/** El nombre de una actividad conocida que aparece en el texto (la más larga), con el original. */
function actividadConocida(t, actividades) {
  let mejor = null;
  for (const nombre of lista(actividades)) {
    const n = normalizarTexto(nombre).trim();
    if (n.length < 2) continue;
    const re = new RegExp(`(^|[^a-z0-9])${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^a-z0-9])`);
    if (re.test(t) && (!mejor || n.length > mejor.n.length)) mejor = { nombre, n };
  }
  return mejor ? mejor.nombre : '';
}

/** El nombre escrito tras el verbo, recortado en el primer día u hora (con su escritura original). */
function nombreTrasVerbo(original, t, reVerbo) {
  const m = t.match(reVerbo);
  if (!m) return '';
  let desde = m.index + m[0].length;
  const resto = t.slice(desde);
  const art = resto.match(/^\s*(?:(?:la|el|las|los|un|una|unas|unos)\s+)?(?:actividad|clase|clases|sesion|sesiones)?\s*(?:de\s+)?/);
  const salto = art ? art[0].length : 0;
  desde += salto;
  const cola = t.slice(desde);
  const corte = cola.search(CORTE_NOMBRE);
  const fin = corte === -1 ? cola.length : corte;
  return original.slice(desde, desde + fin).trim().replace(/[¿?¡!.,;:]+$/, '').trim();
}

/**
 * La orden escrita → la intención. Solo lo que se ha dicho: un dato que no está, no está (`queFalta` lo pide).
 *   { tipo, actividad, dias, inicio, fin, duracion, diaOrigen, diaDestino, parteDelDia, horasSemana, sesiones,
 *     consulta, fechaConcreta, texto }
 */
export function interpretarOrden(texto, { actividades = [] } = {}) {
  const original = String(texto ?? '').replace(/\s+/g, ' ').trim();
  const t = normalizarTexto(original);
  const vacia = { tipo: null, actividad: '', dias: [], inicio: '', fin: '', duracion: null, diaOrigen: null, diaDestino: null, parteDelDia: '', horasSemana: null, sesiones: null, consulta: '', fechaConcreta: false, sustituir: null, texto: original };
  if (!t) return vacia;
  let tipo = null; let reVerbo = null;
  for (const [id, re] of VERBOS) { if (re.test(t)) { tipo = id; reVerbo = re; break; } }
  const h = horasDelTexto(t);
  const diasH = diasDelTexto(t);
  const dias = soloDias(diasH);
  const conocida = actividadConocida(t, actividades);
  /* Una orden sin verbo pero con actividad y hora («Inglés lunes de 17 a 18») es añadir. */
  if (!tipo && (h.inicio || dias.length) && conocida === '' && /[a-z]/.test(t)) tipo = 'anadir';
  const r = { ...vacia, tipo, parteDelDia: parteDelDiaDe(t) };
  /* «mañana», «hoy», «el día 14», «el 3 de marzo»: un día concreto, no la semana tipo. */
  const sinPartes = t.replace(/\b(?:por|en|de) (?:la|las) mananas?\b/g, ' ');
  r.fechaConcreta = /\b(hoy|manana|pasado manana|esta semana|la semana que viene|la proxima semana)\b|\bel dia \d{1,2}\b|\bel \d{1,2} de [a-z]+\b/.test(sinPartes);
  if (tipo === 'consultar') {
    r.dias = dias;
    if (/\bhuecos?\b|\blibres?\b|\bsin nada\b/.test(t)) r.consulta = 'huecos';
    else if (/^\s*[¿]?\s*(cuando|a que hora|que dias)\b/.test(t)) r.consulta = 'actividad';
    else r.consulta = dias.length ? 'dia' : 'semana';
    r.actividad = conocida || (r.consulta === 'actividad'
      ? original.slice(t.search(/\b(tengo|es|hay|toca)\b/) + (t.match(/\b(tengo|es|hay|toca)\b/)?.[0].length || 0)).replace(/[¿?]/g, '').trim() : '');
    if (r.consulta === 'actividad' && !r.actividad) r.consulta = 'semana';
    return r;
  }
  if (tipo === 'copiar_dia') {
    const igual = /\bigual que\b/.test(t);
    const [a, b] = diasH.map((x) => x.dia);
    if (igual) { r.diaDestino = a ?? null; r.diaOrigen = b ?? null; } else { r.diaOrigen = a ?? null; r.diaDestino = b ?? null; }
    if (/\b(sustituye|sustituyendo|reemplaza|borrando lo que (?:hay|haya))\b/.test(t)) r.sustituir = true;
    return r;
  }
  if (tipo === 'dia_libre') { r.dias = dias; return r; }
  const escrito = reVerbo ? nombreTrasVerbo(original, t, reVerbo) : nombreTrasVerbo(original, t, /^/);
  /* Lo escrito manda si es MÁS que la actividad conocida («Matemáticas 2» no es «Matemáticas»); si es la misma, la
     conocida (con su escritura: «ingles» → «Inglés»). */
  const masLargo = conocida && escrito && normalizarTexto(escrito).trim() !== normalizarTexto(conocida).trim()
    && normalizarTexto(escrito).includes(normalizarTexto(conocida).trim());
  r.actividad = masLargo ? escrito : (conocida || escrito);
  if (tipo === 'mover') {
    /* «del lunes al martes», «del lunes a las 18», «al jueves», «a las 10». */
    const del = t.match(/\b(?:del|de el|el)\s+(lunes|martes|miercoles|jueves|viernes|sabado|domingo)\b/);
    const al = t.match(/\b(?:al|a el|para el)\s+(lunes|martes|miercoles|jueves|viernes|sabado|domingo)\b/);
    const dia = (f) => DIAS_TEXTO.find((d) => d.forma === f).dia;
    if (del) r.diaOrigen = dia(del[1]);
    if (al) r.diaDestino = dia(al[1]);
    if (!del && !al && dias.length === 2) { r.diaOrigen = dias[0]; r.diaDestino = dias[1]; }
    if (!del && !al && dias.length === 1) r.diaOrigen = dias[0];
    r.inicio = h.inicio; r.fin = h.fin; r.duracion = h.duracion;
    return r;
  }
  if (tipo === 'organizar') {
    r.dias = dias;
    const hs = t.match(/\b(\d{1,2}(?:[.,]5)?|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez)\s+horas?(?:\s+y\s+media)?\b(?=[^.]*\b(?:a la semana|semanales|por semana|de\b|en\b))/);
    if (hs && !/\bdura|cada (?:sesion|vez|una)\b/.test(t.slice(Math.max(0, hs.index - 12), hs.index))) {
      r.horasSemana = numero(hs[1]) + (/y media/.test(hs[0]) ? 0.5 : 0);
    }
    const ses = t.match(/\b(\d|dos|tres|cuatro|cinco|seis|siete)\s+(?:dias|veces|sesiones|ratos)\b/) || t.match(/\ben\s+(\d|dos|tres|cuatro|cinco|seis|siete)\s+(?:dias|veces|sesiones)\b/);
    if (ses) r.sesiones = numero(ses[1]);
    /* La duración de cada vez: lo que dice el texto quitando las horas a la semana («3 horas de estudio en sesiones de
       una hora» → 60; «en dos días de una hora» → 60). */
    const tSin = r.horasSemana && hs ? t.replace(hs[0], ' ') : t;
    const d = duracionDelTexto(tSin);
    if (d) r.duracion = d;
    /* El nombre: «3 horas de estudio» → «estudio»; «reparte Inglés en dos días» → «Inglés». */
    if (!conocida) {
      const de = original.match(/\bhoras?\s+(?:y\s+media\s+)?(?:a la semana\s+)?de\s+([^,.]+?)(?=$|,|\.|\s+(?:por|los|el|en|entre|cada|repartid|a la)\b)/i);
      if (de) r.actividad = de[1].trim();
    }
    r.actividad = r.actividad.replace(/^\s*(?:\d+|una|dos|tres|cuatro|cinco)\s+horas?\s+(?:y\s+media\s+)?(?:de\s+)?/i, '').trim();
    return r;
  }
  /* añadir y quitar */
  r.dias = dias;
  r.inicio = h.inicio; r.fin = h.fin; r.duracion = h.duracion;
  if (r.inicio && !r.fin && r.duracion) r.fin = sumar(r.inicio, r.duracion);
  return r;
}

const sumar = (hora, min) => {
  const [h, m] = String(hora).split(':').map(Number);
  const total = h * 60 + m + Number(min);
  if (!Number.isFinite(total) || total <= 0 || total >= 24 * 60) return '';
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
};

/**
 * El primer dato que falta para poder proponer (en el orden en que se pregunta), o `null`. No se rellena nada: lo que
 * falta se pregunta.
 */
export function queFalta(i) {
  if (!esObjeto(i) || !i.tipo) return 'tipo';
  switch (i.tipo) {
    case 'anadir':
      if (!i.actividad) return 'actividad';
      if (!lista(i.dias).length) return 'dias';
      if (!i.inicio) return 'inicio';
      if (!i.fin || !duracionMinutos(i.inicio, i.fin)) return 'fin';
      return null;
    case 'quitar':
      return i.actividad ? null : 'actividad';
    case 'mover':
      if (!i.actividad) return 'actividad';
      if (!i.diaDestino && !i.inicio) return 'destino';
      return null;
    case 'dia_libre':
      return lista(i.dias).length ? null : 'dias';
    case 'copiar_dia':
      if (!i.diaOrigen) return 'diaOrigen';
      if (!i.diaDestino) return 'diaDestino';
      return null;
    case 'consultar':
      if (i.consulta === 'huecos' && !lista(i.dias).length) return 'dias';
      return null;
    case 'organizar':
      if (!i.actividad) return 'actividad';
      if (!i.horasSemana && !i.sesiones) return 'horasSemana';
      if (!i.duracion && !(i.horasSemana && i.sesiones)) return 'duracion';
      if (!i.ventana) return 'ventana';
      return null;
    default:
      return 'tipo';
  }
}

/* ── 3 · Lo que hay en el borrador ──────────────────────────────────────── */

/** Las clases del borrador por día de la semana: [{ id, dia, columnaId, inicio, fin, nombre, actividadId }]. */
export function clasesDelBorrador(borrador, { asignaturas = [] } = {}) {
  return semanaDelBorrador(borrador, { asignaturas }).dias.filter((d) => d.dia)
    .flatMap((d) => d.clases.map((c) => ({ id: c.id, dia: d.dia, columnaId: c.columnaId, inicio: c.inicio, fin: c.fin, nombre: c.nombre, actividadId: c.actividadId })));
}

/** Los nombres distintos de las actividades del borrador (para reconocerlas en una orden y ofrecerlas en botones). */
export function nombresDelBorrador(borrador, ctx = {}) {
  return [...new Set(clasesDelBorrador(borrador, ctx).map((c) => c.nombre))].sort((a, b) => a.localeCompare(b, 'es'));
}

const coincideNombre = (nombre, buscado) => {
  const a = normalizarTexto(nombre).trim(); const b = normalizarTexto(buscado).trim();
  return Boolean(a && b) && (a === b);
};
/** Las clases con ese nombre; si no hay ninguna exacta, las que lo contienen (solo si es de un único nombre). */
function clasesConNombre(clases, buscado) {
  const exactas = clases.filter((c) => coincideNombre(c.nombre, buscado));
  if (exactas.length) return { clases: exactas, nombres: [exactas[0].nombre] };
  const b = normalizarTexto(buscado).trim();
  if (b.length < 3) return { clases: [], nombres: [] };
  const parecidas = clases.filter((c) => normalizarTexto(c.nombre).includes(b));
  const nombres = [...new Set(parecidas.map((c) => c.nombre))];
  return { clases: nombres.length === 1 ? parecidas : [], nombres };
}

const franja = (c) => `${c.inicio}–${c.fin}`;
const textoDeClase = (c) => `${c.nombre} · ${nombreDia(c.dia)} ${franja(c)}`;

/** Los huecos de un día entre lo que hay (en este horario): antes de la primera, entre clases y después de la última. */
export function huecosDelDia(clases) {
  const xs = lista(clases).slice().sort((a, b) => (a.inicio < b.inicio ? -1 : 1));
  if (!xs.length) return { vacio: true, huecos: [], primera: '', ultima: '' };
  const huecos = [];
  let fin = xs[0].fin;
  for (const c of xs.slice(1)) {
    if (c.inicio > fin) huecos.push({ inicio: fin, fin: c.inicio });
    if (c.fin > fin) fin = c.fin;
  }
  return { vacio: false, huecos, primera: xs[0].inicio, ultima: fin };
}

/* ── 4 · De la intención a los cambios ──────────────────────────────────── */

/*
 * Un cambio es una línea de la propuesta:
 *   { tipo: 'anadir', nombre, dia, inicio, fin }
 *   { tipo: 'quitar', bloqueId, nombre, dia, inicio, fin }
 *   { tipo: 'mover',  bloqueId, nombre, dia, inicio, fin, a: { dia, inicio, fin } }
 */
export function textoDeCambio(c) {
  if (!esObjeto(c)) return '';
  if (c.tipo === 'anadir') return `+ ${c.nombre} · ${nombreDia(c.dia)} ${c.inicio}–${c.fin}`;
  if (c.tipo === 'quitar') return `− ${c.nombre} · ${nombreDia(c.dia)} ${c.inicio}–${c.fin}`;
  if (c.tipo === 'mover') return `~ ${c.nombre} · ${nombreDia(c.dia)} ${c.inicio}–${c.fin} → ${nombreDia(c.a.dia)} ${c.a.inicio}–${c.a.fin}`;
  return '';
}

const botonesDias = (campo, extra = []) => [
  ...DIAS_SEMANA.map((d) => ({ etiqueta: d.label, campo, valor: [d.dia] })),
  { etiqueta: 'De lunes a viernes', campo, valor: [1, 2, 3, 4, 5] },
  ...extra,
];
const botonesDia = (campo) => DIAS_SEMANA.map((d) => ({ etiqueta: d.label, campo, valor: d.dia }));
const DURACIONES = [30, 45, 60, 90, 120];
const etiquetaMin = (m) => (m < 60 ? `${m} min` : m % 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m / 60} ${m === 60 ? 'hora' : 'horas'}`);

/**
 * Pregunta (con botones) por `campo`. Los botones ofrecen lo que ya hay (las actividades del horario, los días); nunca
 * eligen por Josué: tocar uno es decirlo.
 */
export function preguntaPara(campo, intencion, borrador, ctx = {}) {
  const P = TEXTOS_ASISTENTE.pregunta;
  switch (campo) {
    case 'tipo':
      return {
        texto: TEXTOS_ASISTENTE.queHacer,
        botones: [
          { etiqueta: 'Añadir una actividad', campo: 'tipo', valor: 'anadir' },
          { etiqueta: 'Quitar una actividad', campo: 'tipo', valor: 'quitar' },
          { etiqueta: 'Mover una actividad', campo: 'tipo', valor: 'mover' },
          { etiqueta: 'Dejar un día libre', campo: 'tipo', valor: 'dia_libre' },
          { etiqueta: 'Copiar un día', campo: 'tipo', valor: 'copiar_dia' },
          { etiqueta: 'Organizar horas', campo: 'tipo', valor: 'organizar' },
        ],
      };
    case 'actividad': {
      const nombres = nombresDelBorrador(borrador, ctx);
      return { texto: P.actividad, botones: nombres.slice(0, 12).map((n) => ({ etiqueta: n, campo: 'actividad', valor: n })), escribir: true };
    }
    case 'dias': return { texto: P.dias, botones: botonesDias('dias') };
    case 'inicio': return { texto: P.inicio, botones: [], escribir: true };
    case 'fin': return { texto: P.fin, botones: DURACIONES.map((m) => ({ etiqueta: etiquetaMin(m), campo: 'duracion', valor: m })), escribir: true };
    case 'destino': return { texto: P.destino, botones: botonesDia('diaDestino'), escribir: true };
    case 'diaOrigen': return { texto: P.diaOrigen, botones: botonesDia('diaOrigen') };
    case 'diaDestino': return { texto: P.diaDestino, botones: botonesDia('diaDestino') };
    case 'sustituir':
      return { texto: P.sustituir, botones: [{ etiqueta: 'Quitar lo que hay y copiar', campo: 'sustituir', valor: true }, { etiqueta: 'No copiar', campo: 'cancelar', valor: true }] };
    case 'horasSemana':
      return { texto: P.horasSemana, botones: [1, 2, 3, 4, 5, 6].map((n) => ({ etiqueta: `${n} ${n === 1 ? 'hora' : 'horas'} a la semana`, campo: 'horasSemana', valor: n })), escribir: true };
    case 'duracion': return { texto: P.duracion, botones: DURACIONES.map((m) => ({ etiqueta: etiquetaMin(m), campo: 'duracion', valor: m })), escribir: true };
    case 'ventana': {
      const partes = intencion && intencion.parteDelDia ? [intencion.parteDelDia] : Object.keys(VENTANAS_PARTE_DEL_DIA);
      return {
        texto: P.ventana,
        botones: partes.map((p) => {
          const v = VENTANAS_PARTE_DEL_DIA[p];
          return { etiqueta: `${v.nombre}: de ${v.desde} a ${v.hasta}`, campo: 'ventana', valor: { desde: v.desde, hasta: v.hasta } };
        }),
        escribir: true,
      };
    }
    default: return { texto: TEXTOS_ASISTENTE.noEntiendo, botones: [] };
  }
}

/**
 * La intención (completa) → lo que el Asistente responde:
 *   { cambios: [...] }                  una propuesta (aún sin revisar)
 *   { pregunta: { campo, texto, botones } }   un dato que hay que elegir (varias clases, sustituir…)
 *   { respuesta: 'texto' }              una consulta, o algo que no se puede hacer (con el motivo)
 */
export function proponerCambios(intencion, borrador, ctx = {}) {
  const i = intencion;
  if (i.fechaConcreta && i.tipo !== 'consultar') return { respuesta: TEXTOS_ASISTENTE.fechaConcreta };
  const clases = clasesDelBorrador(borrador, ctx);
  const T = TEXTOS_ASISTENTE;
  switch (i.tipo) {
    case 'anadir':
      return { cambios: lista(i.dias).map((dia) => ({ tipo: 'anadir', nombre: i.actividad, dia, inicio: i.inicio, fin: i.fin })) };
    case 'quitar': {
      const { clases: suyas, nombres } = clasesConNombre(clases, i.actividad);
      if (!suyas.length && nombres.length > 1) return { pregunta: { campo: 'actividad', texto: T.pregunta.cualActividad, botones: nombres.map((n) => ({ etiqueta: n, campo: 'actividad', valor: n })) } };
      if (!suyas.length) return { respuesta: T.sinActividad(i.actividad) };
      let elegidas = suyas;
      if (lista(i.dias).length) elegidas = suyas.filter((c) => i.dias.includes(c.dia));
      if (i.inicio) elegidas = elegidas.filter((c) => c.inicio === i.inicio);
      if (!elegidas.length) return { respuesta: `${suyas[0].nombre} no está ${lista(i.dias).length ? `el ${i.dias.map(nombreDia).join(' ni el ')}` : 'a esa hora'} en este horario.` };
      return { cambios: elegidas.map((c) => ({ tipo: 'quitar', bloqueId: c.id, nombre: c.nombre, dia: c.dia, inicio: c.inicio, fin: c.fin })) };
    }
    case 'mover': {
      const { clases: suyas, nombres } = clasesConNombre(clases, i.actividad);
      if (!suyas.length && nombres.length > 1) return { pregunta: { campo: 'actividad', texto: T.pregunta.cualActividad, botones: nombres.map((n) => ({ etiqueta: n, campo: 'actividad', valor: n })) } };
      if (!suyas.length) return { respuesta: T.sinActividad(i.actividad) };
      let candidatas = i.diaOrigen ? suyas.filter((c) => c.dia === i.diaOrigen) : suyas;
      if (!candidatas.length) return { respuesta: `${suyas[0].nombre} no está el ${nombreDia(i.diaOrigen)} en este horario.` };
      if (i.bloqueId) candidatas = candidatas.filter((c) => c.id === i.bloqueId);
      if (candidatas.length > 1) {
        return { pregunta: { campo: 'bloqueId', texto: T.pregunta.cualBloque, botones: candidatas.map((c) => ({ etiqueta: `${nombreDia(c.dia)} ${franja(c)}`, campo: 'bloqueId', valor: c.id })) } };
      }
      const c = candidatas[0];
      const dur = duracionMinutos(c.inicio, c.fin);
      const inicio = i.inicio || c.inicio;
      const fin = i.inicio ? (i.fin || sumar(i.inicio, i.duracion || dur)) : c.fin;
      if (!fin || !duracionMinutos(inicio, fin)) return { respuesta: 'Esas horas no son válidas.' };
      const a = { dia: i.diaDestino || c.dia, inicio, fin };
      if (a.dia === c.dia && a.inicio === c.inicio && a.fin === c.fin) return { respuesta: 'Ya está ahí: no hay nada que mover.' };
      return { cambios: [{ tipo: 'mover', bloqueId: c.id, nombre: c.nombre, dia: c.dia, inicio: c.inicio, fin: c.fin, a }] };
    }
    case 'dia_libre': {
      const del = clases.filter((c) => i.dias.includes(c.dia));
      if (!del.length) return { respuesta: i.dias.length === 1 ? T.diaYaLibre(nombreDia(i.dias[0])) : 'Esos días ya están libres en este horario.' };
      return { cambios: del.map((c) => ({ tipo: 'quitar', bloqueId: c.id, nombre: c.nombre, dia: c.dia, inicio: c.inicio, fin: c.fin })) };
    }
    case 'copiar_dia': {
      if (i.diaOrigen === i.diaDestino) return { respuesta: T.mismoDia };
      const origen = clases.filter((c) => c.dia === i.diaOrigen);
      if (!origen.length) return { respuesta: T.diaVacioParaCopiar(nombreDia(i.diaOrigen)) };
      const destino = clases.filter((c) => c.dia === i.diaDestino);
      if (destino.length && i.sustituir !== true) return { pregunta: { campo: 'sustituir', ...preguntaPara('sustituir', i, borrador, ctx) } };
      return {
        cambios: [
          ...destino.map((c) => ({ tipo: 'quitar', bloqueId: c.id, nombre: c.nombre, dia: c.dia, inicio: c.inicio, fin: c.fin })),
          ...origen.map((c) => ({ tipo: 'anadir', nombre: c.nombre, dia: i.diaDestino, inicio: c.inicio, fin: c.fin })),
        ],
      };
    }
    case 'consultar':
      return { respuesta: responderConsulta(i, clases) };
    case 'organizar': {
      const r = organizarEnBorrador(ctx.estadoAhora, borrador, {
        nombre: i.actividad, horasSemana: i.horasSemana, sesiones: i.sesiones, duracion: i.duracion,
        dias: i.dias, desde: i.ventana && i.ventana.desde, hasta: i.ventana && i.ventana.hasta,
        hoy: ctx.hoy, asignaturas: ctx.asignaturas,
      });
      if (r.error) return { respuesta: r.error };
      return { cambios: r.cambios, aviso: r.aviso || '' };
    }
    default:
      return { respuesta: T.noEntiendo };
  }
}

/** Una consulta → la respuesta, en palabras, solo con lo que hay en el borrador. */
export function responderConsulta(i, clases) {
  const delDia = (d) => clases.filter((c) => c.dia === d).sort((a, b) => (a.inicio < b.inicio ? -1 : 1));
  if (i.consulta === 'actividad') {
    const { clases: suyas, nombres } = clasesConNombre(clases, i.actividad);
    if (!suyas.length && nombres.length > 1) return `Hay varias: ${nombres.join(', ')}. Dime cuál.`;
    if (!suyas.length) return TEXTOS_ASISTENTE.sinActividad(i.actividad);
    const ord = suyas.slice().sort((a, b) => a.dia - b.dia || (a.inicio < b.inicio ? -1 : 1));
    return `${ord[0].nombre}: ${ord.map((c) => `${nombreDia(c.dia)} ${franja(c)}`).join('; ')}.`;
  }
  if (i.consulta === 'huecos') {
    return i.dias.map((d) => {
      const h = huecosDelDia(delDia(d));
      if (h.vacio) return `El ${nombreDia(d)} no hay nada en este horario.`;
      const entre = h.huecos.length ? `libre de ${h.huecos.map(franja).join(', de ')}` : 'sin huecos entre clases';
      return `El ${nombreDia(d)}: ${entre}; antes de las ${h.primera} y después de las ${h.ultima} no hay nada en este horario.`;
    }).join('\n');
  }
  if (i.consulta === 'dia') {
    return i.dias.map((d) => {
      const xs = delDia(d);
      return xs.length ? `El ${nombreDia(d)}: ${xs.map((c) => `${franja(c)} ${c.nombre}`).join('; ')}.` : TEXTOS_ASISTENTE.sinNadaEseDia(nombreDia(d));
    }).join('\n');
  }
  /* semana */
  const conAlgo = DIAS_SEMANA.filter((d) => delDia(d.dia).length);
  if (!conAlgo.length) return 'Este horario está vacío.';
  return conAlgo.map((d) => `${d.label}: ${delDia(d.dia).length} ${delDia(d.dia).length === 1 ? 'actividad' : 'actividades'}, de ${delDia(d.dia)[0].inicio} a ${huecosDelDia(delDia(d.dia)).ultima}.`).join('\n');
}

/* ── 5 · Revisar y aplicar la propuesta ─────────────────────────────────── */

const columnaDe = (e, horarioId, dia) => {
  const h = e.horarios.find((x) => x.id === horarioId);
  return h ? h.columnas.find((c) => c.dia === dia) || null : null;
};
function conDia(estado, horarioId, dia) {
  let e = normalizarHorarioTop(estado);
  if (!columnaDe(e, horarioId, dia)) {
    const nombre = DIAS_SEMANA.find((d) => d.dia === dia)?.label || '';
    e = anadirColumna(e, horarioId, { nombre, dia, corto: nombre.slice(0, 3) });
  }
  return { estado: e, columna: columnaDe(e, horarioId, dia) };
}

export const TEXTOS_LINEA = Object.freeze({
  ok: '',
  coincide: 'Coincidiría con otra actividad.',
  duplicado: 'Ya está en el horario.',
  no_existe: 'Ya no está en el borrador.',
  no_vale: 'No se puede hacer.',
  sin_comprobar: 'No se ha podido comprobar si coincide con algo.',
  quitada: 'La has quitado de la propuesta.',
});

/**
 * Revisa los cambios uno a uno sobre el borrador (cada uno contando con los anteriores que valen) y devuelve:
 *   { lineas: [{ ...cambio, indice, texto, estado: 'ok'|'coincide'|'duplicado'|'no_existe'|'no_vale'|'sin_comprobar'|'quitada',
 *                motivo, detalle: [...] }],
 *     borrador,     // con TODAS las líneas 'ok', en UN paso (o el mismo borrador si ninguna vale)
 *     aplicables }  // cuántas valen
 * `quitadas`: índices que Josué ha quitado de la propuesta (no se aplican ni se comprueban).
 * N-1: un cambio que provoca una coincidencia nueva o agravada (con este u otro horario activo) no vale. Nunca se fuerza.
 */
export function pasarPropuesta(estadoAhora, borrador, cambios = [], { hoy, asignaturas = [], quitadas = [] } = {}) {
  const fuera = new Set(lista(quitadas));
  if (!esObjeto(estadoAhora) || !esObjeto(borrador) || !esObjeto(borrador.estado) || !diaQueExiste(hoy)) {
    return { lineas: lista(cambios).map((c, indice) => ({ ...c, indice, texto: textoDeCambio(c), estado: 'no_vale', motivo: TEXTOS_LINEA.no_vale, detalle: [] })), borrador, aplicables: 0 };
  }
  let actual = borrador;
  const lineas = [];
  const comprobar = (antesB, despuesB) => {
    const antes = componerBorrador(estadoAhora, antesB);
    const despues = componerBorrador(estadoAhora, despuesB);
    const todas = [...lista(asignaturas), ...asignaturasDelBorrador(despuesB)];
    return antes && despues ? comprobarCambio(antes, despues, { hoy, asignaturas: todas }) : null;
  };
  lista(cambios).forEach((c, indice) => {
    const base = { ...c, indice, texto: textoDeCambio(c), detalle: [] };
    const marcar = (estado, extra = {}) => lineas.push({ ...base, estado, motivo: TEXTOS_LINEA[estado], ...extra });
    if (fuera.has(indice)) { marcar('quitada'); return; }
    if (c.tipo === 'anadir') {
      const r = importarFilasEnBorrador(estadoAhora, actual, [{ dia: c.dia, inicio: c.inicio, fin: c.fin, nombre: c.nombre }], { hoy, asignaturas });
      if (r.error) { marcar('no_vale'); return; }
      if (r.aceptadas.length) { actual = { ...r.borrador, pasos: actual.pasos, rehacer: actual.rehacer }; marcar('ok'); return; }
      const rech = r.rechazadas[0] || {};
      if (rech.motivo === 'coincide') { marcar('coincide', { detalle: lista(rech.lineas) }); return; }
      if (rech.motivo === 'duplicado') { marcar('duplicado'); return; }
      if (rech.motivo === 'sin_comprobar') { marcar('sin_comprobar'); return; }
      marcar('no_vale', { motivo: rech.texto || TEXTOS_LINEA.no_vale });
      return;
    }
    const existe = actual.estado.bloques.some((b) => b.id === c.bloqueId && b.horarioId === actual.horarioId);
    if (!existe) { marcar('no_existe'); return; }
    if (c.tipo === 'quitar') {
      const r = aplicarEnBorrador(actual, (est) => eliminarBloque(est, c.bloqueId));
      if (r.error || !r.aplicado) { marcar('no_vale', r.error ? { motivo: r.error } : {}); return; }
      actual = { ...r.borrador, pasos: actual.pasos, rehacer: actual.rehacer };
      marcar('ok');
      return;
    }
    if (c.tipo === 'mover' && esObjeto(c.a)) {
      const r = aplicarEnBorrador(actual, (est) => {
        const d = conDia(est, actual.horarioId, c.a.dia);
        return moverBloque(d.estado, c.bloqueId, { columnaId: d.columna.id, inicio: c.a.inicio, fin: c.a.fin, forzar: false });
      });
      if (r.error && r.resultado && lista(r.resultado.conflictos).length) { marcar('coincide', { detalle: [] }); return; }
      if (r.error || !r.aplicado) { marcar('no_vale', r.error ? { motivo: r.error } : {}); return; }
      const ch = comprobar(actual, r.borrador);
      if (!ch) { marcar('sin_comprobar'); return; }
      if (!ch.puedeGuardar) { marcar('coincide', { detalle: lista(ch.lineas) }); return; }
      actual = { ...r.borrador, pasos: actual.pasos, rehacer: actual.rehacer };
      marcar('ok');
      return;
    }
    marcar('no_vale');
  });
  const aplicables = lineas.filter((l) => l.estado === 'ok').length;
  if (!aplicables) return { lineas, borrador, aplicables: 0 };
  return {
    lineas,
    borrador: { ...actual, pasos: [...lista(borrador.pasos), borrador.estado].slice(-LIMITE_PASOS_BORRADOR), rehacer: [] },
    aplicables,
  };
}

/* ── 6 · La conversación ────────────────────────────────────────────────── */

export const sesionVacia = () => ({ intencion: null, pendiente: null, propuesta: null, mensajes: [] });

/** Un dato contestado a una pregunta (escrito o con un botón) → la intención con ese dato. `null` si no se entiende. */
function contestar(intencion, campo, valor, ctx, borrador) {
  const i = { ...intencion };
  const t = typeof valor === 'string' ? normalizarTexto(valor).trim() : '';
  switch (campo) {
    case 'tipo': return TIPOS_ORDEN.includes(valor) ? { ...i, tipo: valor } : null;
    case 'actividad': {
      const v = String(valor ?? '').trim();
      if (!v) return null;
      const conocida = actividadConocida(normalizarTexto(v), nombresDelBorrador(borrador, ctx));
      return { ...i, actividad: conocida || v.replace(/[¿?¡!.]+$/, '') };
    }
    case 'dias': {
      const d = Array.isArray(valor) ? valor : soloDias(diasDelTexto(t));
      return d.length ? { ...i, dias: d } : null;
    }
    case 'inicio': {
      const h = typeof valor === 'string' ? (horaDe(t.replace(/^a\s+las?\s+/, '').replace(/\s+de la (?:manana|tarde|noche)$/, ''), t) || horasDelTexto(`de ${t}`).inicio) : '';
      if (!h) return null;
      const r = horasDelTexto(t);
      return { ...i, inicio: h, fin: r.fin || i.fin || (r.duracion ? sumar(h, r.duracion) : '') };
    }
    case 'fin': {
      if (typeof valor !== 'string') return null;
      const d = duracionDelTexto(t);
      if (d) return { ...i, fin: sumar(i.inicio, d), duracion: d };
      const f = horaDe(t.replace(/^(?:hasta\s+)?(?:las?\s+)?/, '').replace(/\s+de la (?:manana|tarde|noche)$/, ''), t);
      return f && duracionMinutos(i.inicio, f) ? { ...i, fin: f } : null;
    }
    case 'duracion': {
      const d = Number.isFinite(valor) ? valor : duracionDelTexto(t);
      if (!d) return null;
      if (i.tipo === 'organizar') return { ...i, duracion: d };
      const fin = sumar(i.inicio, d);
      return fin ? { ...i, fin, duracion: d } : null;
    }
    case 'destino': {
      const dia = soloDias(diasDelTexto(t))[0];
      const h = horasDelTexto(t.startsWith('a ') || t.startsWith('de ') ? t : `a las ${t}`);
      if (!dia && !h.inicio) return null;
      return { ...i, diaDestino: dia || i.diaDestino, inicio: h.inicio || i.inicio, fin: h.fin || i.fin };
    }
    case 'diaDestino': case 'diaOrigen': {
      const d = Number.isInteger(valor) ? valor : soloDias(diasDelTexto(t))[0];
      return d ? { ...i, [campo]: d } : null;
    }
    case 'bloqueId': return typeof valor === 'string' && valor ? { ...i, bloqueId: valor } : null;
    case 'sustituir': return { ...i, sustituir: true };
    case 'horasSemana': {
      if (Number.isFinite(valor)) return { ...i, horasSemana: valor };
      const n = t.match(/(\d+(?:[.,]5)?|una|dos|tres|cuatro|cinco|seis|siete|ocho)\s*(horas?|veces|dias|sesiones)?/);
      if (!n) return null;
      const num = numero(n[1]);
      if (!num) return null;
      return /veces|dias|sesiones/.test(n[2] || '') ? { ...i, sesiones: num } : { ...i, horasSemana: num };
    }
    case 'ventana': {
      if (esObjeto(valor) && valor.desde && valor.hasta) return { ...i, ventana: { desde: valor.desde, hasta: valor.hasta } };
      const h = horasDelTexto(t.startsWith('de ') || t.startsWith('desde ') ? t : `de ${t}`);
      return h.inicio && h.fin ? { ...i, ventana: { desde: h.inicio, hasta: h.fin } } : null;
    }
    default: return null;
  }
}

/** ¿Este texto es una orden nueva (con verbo) y no la respuesta a la pregunta? */
const esOrdenNueva = (texto) => VERBOS.some(([id, re]) => id !== 'consultar' && re.test(normalizarTexto(texto)));

/**
 * Un turno de la conversación.
 *   entrada: { texto } | { boton: { campo, valor } } | { quitarLinea: indice } | { devolverLinea: indice } | { cancelar: true }
 *   ctx:     { estadoAhora, borrador, hoy, asignaturas }
 * → { sesion, respuesta: { texto, botones, escribir, propuesta: { lineas, aplicables, cambios, quitadas } | null } }
 * Nunca escribe: «Añadir al borrador» lo hace la pantalla con `pasarPropuesta(…).borrador`.
 */
export function dialogoAsistente(sesion, entrada, ctx = {}) {
  const s = esObjeto(sesion) ? { ...sesionVacia(), ...sesion } : sesionVacia();
  const { borrador } = ctx;
  const responder = (sig, respuesta) => ({ sesion: sig, respuesta: { botones: [], escribir: false, propuesta: null, ...respuesta } });
  if (!esObjeto(entrada) || entrada.cancelar) return responder(sesionVacia(), { texto: entrada && entrada.cancelar ? TEXTOS_ASISTENTE.cancelado : TEXTOS_ASISTENTE.saludo });
  if (!esObjeto(borrador)) return responder(sesionVacia(), { texto: TEXTOS_ASISTENTE.noEntiendo });

  /* Quitar o devolver una línea de la propuesta: se vuelve a revisar todo (una línea puede depender de otra). */
  if ((Number.isInteger(entrada.quitarLinea) || Number.isInteger(entrada.devolverLinea)) && s.propuesta) {
    const q = new Set(s.propuesta.quitadas);
    if (Number.isInteger(entrada.quitarLinea)) q.add(entrada.quitarLinea); else q.delete(entrada.devolverLinea);
    return mostrarPropuesta(s, s.propuesta.cambios, [...q], ctx, responder);
  }

  let intencion = s.intencion;
  let pendiente = s.pendiente;
  if (entrada.boton && esObjeto(entrada.boton)) {
    const { campo, valor } = entrada.boton;
    if (campo === 'cancelar') return responder(sesionVacia(), { texto: TEXTOS_ASISTENTE.cancelado });
    const base = intencion || { ...interpretarOrden('', {}), tipo: null };
    const sig = contestar(base, campo, valor, ctx, borrador);
    if (!sig) return preguntar(s, intencion, pendiente, ctx, responder, TEXTOS_ASISTENTE.noEntiendo);
    intencion = sig;
  } else {
    const texto = String(entrada.texto ?? '').trim();
    if (!texto) return responder(s, { texto: TEXTOS_ASISTENTE.saludo });
    const conocidas = nombresDelBorrador(borrador, ctx);
    if (pendiente && intencion && !esOrdenNueva(texto)) {
      const sig = contestar(intencion, pendiente, texto, ctx, borrador);
      if (!sig) return preguntar(s, intencion, pendiente, ctx, responder, `No lo he entendido. ${preguntaPara(pendiente, intencion, borrador, ctx).texto}`);
      intencion = sig;
    } else {
      intencion = interpretarOrden(texto, { actividades: conocidas });
    }
  }

  const falta = queFalta(intencion);
  if (falta) return preguntar({ ...s, propuesta: null }, intencion, falta, ctx, responder);
  const p = proponerCambios(intencion, borrador, ctx);
  if (p.pregunta) {
    const sig = { ...s, intencion, pendiente: p.pregunta.campo, propuesta: null };
    return responder(sig, { texto: p.pregunta.texto, botones: p.pregunta.botones || [], escribir: Boolean(p.pregunta.escribir) });
  }
  if (p.respuesta) return responder(sesionVacia(), { texto: p.respuesta });
  return mostrarPropuesta({ ...s, intencion, pendiente: null, aviso: p.aviso || '' }, p.cambios, [], ctx, responder);
}

function preguntar(s, intencion, campo, ctx, responder, textoPrevio = '') {
  const q = preguntaPara(campo, intencion, ctx.borrador, ctx);
  return responder({ ...s, intencion, pendiente: campo }, { texto: textoPrevio || q.texto, botones: q.botones, escribir: Boolean(q.escribir) });
}

function mostrarPropuesta(s, cambios, quitadas, ctx, responder) {
  const r = pasarPropuesta(ctx.estadoAhora, ctx.borrador, cambios, { hoy: ctx.hoy, asignaturas: ctx.asignaturas, quitadas });
  const choques = r.lineas.some((l) => ['coincide', 'duplicado', 'no_existe', 'no_vale', 'sin_comprobar'].includes(l.estado));
  const texto = [
    s.aviso || '',
    r.aplicables ? TEXTOS_ASISTENTE.propuesta : TEXTOS_ASISTENTE.nadaQueAnadir,
    choques ? TEXTOS_ASISTENTE.propuestaConChoques : '',
  ].filter(Boolean).join(' ');
  const propuesta = { cambios, quitadas, lineas: r.lineas, aplicables: r.aplicables };
  return responder({ ...s, pendiente: null, propuesta }, { texto, propuesta });
}

/**
 * Una propuesta ya hecha (la de «Organizar», que tiene su propio formulario) → la misma sesión y respuesta que daría la
 * conversación: sus líneas se revisan igual, se quitan igual y se añaden igual (`anadirPropuestaAlBorrador`).
 */
export function sesionConPropuesta(cambios, ctx = {}, aviso = '') {
  const responder = (sig, respuesta) => ({ sesion: sig, respuesta: { botones: [], escribir: false, propuesta: null, ...respuesta } });
  return mostrarPropuesta({ ...sesionVacia(), aviso }, lista(cambios), [], ctx, responder);
}

/**
 * «Añadir al borrador»: la propuesta de la sesión → el borrador siguiente (UN paso) y la sesión limpia. Si no hay nada
 * que añadir, el borrador no cambia.
 */
export function anadirPropuestaAlBorrador(sesion, ctx = {}) {
  if (!esObjeto(sesion) || !esObjeto(sesion.propuesta)) return { borrador: ctx.borrador, aplicadas: 0, sesion: sesionVacia(), texto: TEXTOS_ASISTENTE.nadaQueAnadir };
  const r = pasarPropuesta(ctx.estadoAhora, ctx.borrador, sesion.propuesta.cambios, { hoy: ctx.hoy, asignaturas: ctx.asignaturas, quitadas: sesion.propuesta.quitadas });
  if (!r.aplicables) return { borrador: ctx.borrador, aplicadas: 0, sesion: { ...sesion, propuesta: { ...sesion.propuesta, lineas: r.lineas, aplicables: 0 } }, texto: TEXTOS_ASISTENTE.nadaQueAnadir };
  return { borrador: r.borrador, aplicadas: r.aplicables, sesion: sesionVacia(), texto: TEXTOS_ASISTENTE.anadido(r.aplicables) };
}

export { TEXTOS_ORGANIZAR };
