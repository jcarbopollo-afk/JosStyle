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
import { DIAS_SEMANA, duracionMinutos, normalizarHora, normalizarHorarioTop, nombreDeActividad } from './horario';
import { aplicarEnBorrador, componerBorrador, asignaturasDelBorrador, semanaDelBorrador, guardarHojaEnBorrador, renombrarClasesEnBorrador, LIMITE_PASOS_BORRADOR } from './borradorHorario';
import { importarFilasEnBorrador } from './importacionHorario';
import { comprobarCambio } from './activarHorario';
import { anadirColumna, eliminarBloque, moverBloque } from './horarioEditor';
import { fechaValida as diaQueExiste } from './helpers';
import { organizarEnBorrador, VENTANAS_PARTE_DEL_DIA, TEXTOS_ORGANIZAR } from './organizarHorario';
import {
  normalizarTexto, diasDelTexto, horasDelTexto, duracionDelTexto, nombreDia, numero, soloDias, horaDe, limpiarDictado,
  separarOrdenes, RE_VERBO_ORDEN, horasEnTexto, resolverHora, lecturasDeHora, resolverRango, desplazamientoDelTexto,
} from './asistenteLenguaje';
import { entenderOrden } from './asistenteEntender';
import { comprenderMensaje, pareceOrden, preguntaQueCambiar, respuestaQueCambiar } from './asistenteComprension';
import { planificarOrden, resolverObjetivo, clasesDeVista, aplicarEnVista, TEXTOS_PLAN } from './asistentePlan';
import { claveNombre, resolverNombre } from './asistenteNombres';

const esObjeto = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
const lista = (x) => (Array.isArray(x) ? x : []);

/* ── 0 · Textos ─────────────────────────────────────────────────────────── */

export const TEXTOS_ASISTENTE = Object.freeze({
  saludo: 'Dime qué quieres cambiar en este horario, con tus palabras. Por ejemplo: «Pon Inglés los lunes de 17 a 18», «Borra todo lo de las seis menos Química», «Pasa la clase de Química al jueves», «Quita Música y pon Teatro el viernes a las 5» o «¿Qué tengo después de Biología?». Te enseño lo que voy a cambiar antes de tocar nada.',
  noEntiendo: 'No he entendido qué quieres hacer. Prueba con una orden como «Pon Inglés los lunes de 17 a 18» o elige una opción.',
  noHayOtra: 'No hay otra que encaje con lo que dijiste.',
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
  noLoEntiendo: 'No lo he entendido.',
  yaEnBorrador: 'Eso ya está en el borrador. Si no era así, pulsa «Deshacer» en el borrador y dímelo otra vez.',
  propuestaQuitada: 'Quito la propuesta: no se ha añadido nada.',
  deshecho: 'Deshago el último cambio del borrador.',
  nadaQueDeshacer: 'No hay nada que deshacer en el borrador.',
});

/* ── 1 · Texto (vive en `asistenteLenguaje`; se reexporta: contrato de la Fase 6) ── */

export { normalizarTexto, diasDelTexto, horasDelTexto, duracionDelTexto, nombreDia };
const DIAS_TEXTO = DIAS_SEMANA.map((d) => ({ dia: d.dia, forma: normalizarTexto(d.label) }));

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
  const donde = `${nombreDia(c.dia)} ${c.inicio}–${c.fin}`;
  if (c.tipo === 'renombrar' && esObjeto(c.a)) return `~ ${c.nombre} · ${donde} → se llama ${c.a.nombre}`;
  if (c.tipo === 'profesor' && esObjeto(c.a)) return `~ ${c.nombre} · profesor: ${c.antes || '—'} → ${c.a.profesor}`;
  if (c.tipo === 'aula' && esObjeto(c.a)) return `~ ${c.nombre} · ${donde} · aula: ${c.antes || '—'} → ${c.a.aula}`;
  if (c.tipo === 'intercambiar' && esObjeto(c.otro)) return `⇄ ${c.nombre} (${donde}) ↔ ${c.otro.nombre} (${nombreDia(c.otro.dia)} ${c.otro.inicio}–${c.otro.fin})`;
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
      return { cambios: lista(i.dias).map((dia) => ({ tipo: 'anadir', nombre: i.actividad, dia, inicio: i.inicio, fin: i.fin, ...(i.actividadId ? { actividadId: i.actividadId } : {}) })) };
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
  sinCambio: 'Ya estaba así.',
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
  const hechasEnGrupo = new Map();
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
      const r = importarFilasEnBorrador(estadoAhora, actual, [{ dia: c.dia, inicio: c.inicio, fin: c.fin, nombre: c.nombre, ...(c.actividadId ? { actividadId: c.actividadId } : {}) }], { hoy, asignaturas });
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
    /* Renombrar (C-105, R6): las clases de una misma actividad que pasan al mismo nombre van JUNTAS, para que si son todas
       se renombre la actividad (mismo id, profesor y color) en vez de crear otra. La primera línea del grupo lo aplica;
       las demás ya están hechas. */
    if (c.tipo === 'renombrar' && esObjeto(c.a)) {
      const nuevo = String(c.a.nombre || '').trim();
      if (hechasEnGrupo.has(indice)) { marcar(hechasEnGrupo.get(indice)); return; }
      const actDe = (id) => (actual.estado.bloques.find((b) => b.id === id) || {}).actividadId;
      const act = actDe(c.bloqueId);
      const grupo = lista(cambios).map((x, k) => ({ x, k })).filter(({ x, k }) => !fuera.has(k) && k >= indice && x.tipo === 'renombrar' && esObjeto(x.a)
        && String(x.a.nombre || '').trim().toLowerCase() === nuevo.toLowerCase() && actDe(x.bloqueId) === act
        && !hechasEnGrupo.has(k) && actual.estado.bloques.some((b) => b.id === x.bloqueId && b.horarioId === actual.horarioId));
      const r = aplicarEnBorrador(actual, (est) => renombrarClasesEnBorrador(est, { horarioId: actual.horarioId, bloqueIds: grupo.map((g) => g.x.bloqueId), nombre: nuevo, modo: c.a.modo || null, destinoId: c.a.destinoId || null, asignaturas, hoy }));
      const resto = (estado) => grupo.filter((g) => g.k !== indice).forEach((g) => hechasEnGrupo.set(g.k, estado));
      if (r.error || !r.aplicado) {
        const est = r.error ? 'no_vale' : 'duplicado';
        resto(est);
        marcar(est, r.error ? { motivo: r.error } : { motivo: TEXTOS_LINEA.sinCambio });
        return;
      }
      const ch = comprobar(actual, r.borrador);
      if (!ch) { resto('sin_comprobar'); marcar('sin_comprobar'); return; }
      if (!ch.puedeGuardar) { resto('coincide'); marcar('coincide', { detalle: lista(ch.lineas) }); return; }
      actual = { ...r.borrador, pasos: actual.pasos, rehacer: actual.rehacer };
      resto('ok');
      marcar('ok');
      return;
    }
    /* Profesor y aula: la hoja de la actividad (como al editarla a mano), con su nombre, día y horas de ahora. */
    if (['profesor', 'aula'].includes(c.tipo) && esObjeto(c.a)) {
      const ahora = clasesDeVista(actual, { asignaturas }).find((x) => x.id === c.bloqueId);
      if (!ahora) { marcar('no_existe'); return; }
      const nombre = c.tipo === 'renombrar' ? String(c.a.nombre || '').trim() : ahora.nombre;
      const mas = c.tipo === 'profesor' ? { profesor: String(c.a.profesor || '') } : c.tipo === 'aula' ? { aula: String(c.a.aula || '') } : null;
      const r = aplicarEnBorrador(actual, (est) => guardarHojaEnBorrador(est, {
        horarioId: actual.horarioId, bloqueId: c.bloqueId, nombre, dias: [ahora.dia], inicio: ahora.inicio, fin: ahora.fin, mas, asignaturas, hoy,
      }));
      if (r.error || !r.aplicado) { marcar(r.error ? 'no_vale' : 'duplicado', r.error ? { motivo: r.error } : { motivo: TEXTOS_LINEA.sinCambio }); return; }
      const ch = comprobar(actual, r.borrador);
      if (!ch) { marcar('sin_comprobar'); return; }
      if (!ch.puedeGuardar) { marcar('coincide', { detalle: lista(ch.lineas) }); return; }
      actual = { ...r.borrador, pasos: actual.pasos, rehacer: actual.rehacer };
      marcar('ok');
      return;
    }
    /* Intercambiar: las dos a la vez (cada una a las horas y el día de la otra), y luego la revisión N-1 del conjunto. */
    if (c.tipo === 'intercambiar' && esObjeto(c.otro)) {
      const vista = clasesDeVista(actual, { asignaturas });
      const x = vista.find((v) => v.id === c.bloqueId); const y = vista.find((v) => v.id === c.otro.bloqueId);
      if (!x || !y) { marcar('no_existe'); return; }
      const r = aplicarEnBorrador(actual, (est) => {
        const dx = conDia(est, actual.horarioId, y.dia);
        const r1 = moverBloque(dx.estado, x.id, { columnaId: dx.columna.id, inicio: y.inicio, fin: y.fin, forzar: true });
        if (r1.error) return r1;
        const dy = conDia(r1.estado || r1, actual.horarioId, x.dia);
        return moverBloque(dy.estado, y.id, { columnaId: dy.columna.id, inicio: x.inicio, fin: x.fin, forzar: true });
      });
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

export const sesionVacia = () => ({
  intencion: null, pendiente: null, propuesta: null, mensajes: [],
  orden: null, pregunta: null, ordenDeIntencion: null, cola: [], hechas: [], respuestas: [], avisos: [], memoria: null, queCambiar: null,
});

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
      if (f && duracionMinutos(i.inicio, f)) return { ...i, fin: f };
      /* «hasta las 6» con la clase empezada a las 17:00: sin marca, la lectura que queda después del inicio (C-104). */
      const hs = horasEnTexto(/^(?:hasta|a)\b/.test(t) ? t : `hasta las ${t}`);
      const h = hs[0];
      if (!h || h.a.marca || h.a.h24) return null;
      const despues = lecturasDeHora(h.a).map((m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`).find((x) => duracionMinutos(i.inicio, x));
      return despues ? { ...i, fin: despues } : null;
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
const esOrdenNueva = (texto) => {
  const t = normalizarTexto(limpiarDictado(texto)).trim();
  /* «Cancelar» o «deshazlo» escrito en una pregunta también es una orden (C-106): nunca se toma como la respuesta. */
  if (/^(?:cancela(?:lo)?|cancelar|dejalo|olvidalo|olvida(?:lo)?|da igual|no hagas nada|deshaz(?:lo)?|deshacer)$/.test(t)) return true;
  return RE_VERBO_ORDEN.test(t) || VERBOS.some(([id, re]) => id !== 'consultar' && re.test(t)) || pareceOrden(texto);
};

/* ── 6 bis · Memoria de la conversación (`docs/24` §4.5) ───────────────────
   Por borrador (si cambia el horario, se olvida) y con caducidad: pasados `TURNOS_MEMORIA` turnos sin tocar nada, «esa»
   ya no apunta a nada. Las clases recientes se guardan como descripción (id, nombre, día, hora), porque al añadir al
   borrador una clase nueva su id todavía no existe. Los alias son correcciones confirmadas por Josué en esta
   conversación («imformatica» → Informática): nunca cambian el nombre oficial. */
/* C-112: 8 turnos se quedaban cortos (preguntar, contestar y consultar gastan turnos: «esa» se perdía a los pocos
   intercambios). Ahora son 20; sigue habiendo caducidad (nunca se aplica una referencia muy vieja sin volver a decirla). */
export const TURNOS_MEMORIA = 20;
export const TURNOS_NOMBRE_PENDIENTE = 8;
/* C-105: `nombrePendiente` (un nombre nuevo dicho sin saber aún a qué clase), `foco` (la clase de la que se está hablando
   en una pregunta), `otras` (las que encajaban con lo dicho y no se eligieron: «no, la otra») y `renombres` (viejo →
   nuevo, para reconocer una actividad por el nombre que tenía). */
/* C-107 · R7 recuerda también QUÉ clases se renombraron: «Matemáticas» solo vale por «Física» mientras las clases que se
   llaman Física sean exactamente esas (no si se unieron a una Física que ya tenía otras, ni si sigue aparte otra Física). */
function renombresDe(cambios) {
  const porPar = new Map();
  for (const c of cambios) {
    if (c.tipo !== 'renombrar' || !c.bloqueId) continue;
    const k = `${claveNombre(c.nombre)}→${claveNombre(c.a.nombre)}`;
    if (!porPar.has(k)) porPar.set(k, { viejo: c.nombre, nuevo: c.a.nombre, ids: [] });
    porPar.get(k).ids.push(c.bloqueId);
  }
  return [...porPar.values()];
}
/** Lo recordado y lo nuevo, sin repetir el par viejo→nuevo (sus clases se suman); los doce últimos. */
function juntarRenombres(antes, nuevos) {
  const xs = antes.map((x) => ({ ...x, ids: lista(x.ids) }));
  for (const r of nuevos) {
    const k = xs.findIndex((y) => claveNombre(y.viejo) === claveNombre(r.viejo) && claveNombre(y.nuevo) === claveNombre(r.nuevo));
    if (k < 0) { xs.push(r); continue; }
    const [viejo] = xs.splice(k, 1);
    xs.push({ ...r, ids: [...new Set([...viejo.ids, ...r.ids])] });
  }
  return xs.slice(-12);
}
const memoriaNueva = (horarioId = null) => ({ horarioId, recientes: [], candidatas: [], ultimaActividad: '', ultimaOrden: null, alias: {}, turnos: 0, nombrePendiente: '', foco: [], otras: [], renombres: [] });
function memoriaDe(s, borrador) {
  const m = s.memoria;
  const id = borrador ? borrador.horarioId : null;
  if (!esObjeto(m) || m.horarioId !== id) return memoriaNueva(id);
  if (m.turnos >= TURNOS_MEMORIA) return { ...memoriaNueva(id), alias: m.alias || {} };
  /* Un nombre nuevo a medias es más delicado que una referencia: caduca antes (los 8 turnos de siempre, C-106). */
  if (m.turnos >= TURNOS_NOMBRE_PENDIENTE && m.nombrePendiente) return { ...m, nombrePendiente: '' };
  return m;
}
function idsRecientes(m, clases) {
  return lista(m.recientes).flatMap((r) => {
    /* C-112: un cambio de la ACTIVIDAD (profesor, aula de la actividad) no tiene clase ni día: «esa» son sus clases. */
    if (!r.id && r.dia == null && r.nombre) return clases.filter((c) => claveNombre(c.nombre) === claveNombre(r.nombre)).map((c) => c.id);
    if (r.id && clases.some((c) => c.id === r.id)) return [r.id];
    const x = clases.find((c) => c.nombre === r.nombre && c.dia === r.dia && c.inicio === r.inicio);
    return x ? [x.id] : [];
  }).filter(Boolean);
}
const descripcion = (id, nombre, dia, inicio, fin) => ({ id, nombre, dia, inicio, fin });
function recientesDe(cambios) {
  return lista(cambios).flatMap((c) => {
    /* «Quita Física» + «cámbiale el nombre a esa»: la que se acaba de proponer quitar sigue siendo «esa» mientras exista. */
    if (c.tipo === 'quitar') return [descripcion(c.bloqueId, c.nombre, c.dia, c.inicio, c.fin)];
    if (c.tipo === 'anadir') return [descripcion(null, c.nombre, c.dia, c.inicio, c.fin)];
    if (c.tipo === 'mover') return [descripcion(c.bloqueId, c.nombre, c.a.dia, c.a.inicio, c.a.fin)];
    if (c.tipo === 'renombrar') return [descripcion(c.bloqueId, c.a.nombre, c.dia, c.inicio, c.fin)];
    if (c.tipo === 'intercambiar') return [descripcion(c.bloqueId, c.nombre, c.otro.dia, c.otro.inicio, c.otro.fin), descripcion(c.otro.bloqueId, c.otro.nombre, c.dia, c.inicio, c.fin)];
    return [descripcion(c.bloqueId, c.nombre, c.dia, c.inicio, c.fin)];
  });
}
function memoriaParaPlan(m, clases) {
  const nueva = lista(m.recientes).find((r) => !r.id);
  return {
    recientes: idsRecientes(m, clases), candidatas: lista(m.candidatas), ultimaActividad: m.ultimaActividad || '', ultimaOrden: m.ultimaOrden, ultimaNueva: nueva || null,
    nombrePendiente: m.nombrePendiente || '', foco: lista(m.foco), otras: lista(m.otras), renombres: lista(m.renombres),
  };
}

/* ── 6 ter · Fragmentos: «y también el miércoles», «no, el jueves», «mejor a las siete» ── */

const ACCIONES_CON_DESTINO = ['mover', 'desplazar', 'anadir', 'repetir', 'duplicar', 'cambiar_duracion'];
const unir = (a, b) => [...new Set([...lista(a), ...lista(b)])].sort((x, y) => x - y);

/** Un fragmento sobre una orden ya planificada → la orden (y la intención) corregidas, o null si no encaja. */
function corregirConFragmento(hecha, frag, { soloLoNuevo = false } = {}) {
  const dias = lista(frag.destino && frag.destino.dias);
  const horas = lista(frag.destino && frag.destino.horas);
  if (!dias.length && !horas.length) return null;
  const correccion = Boolean(frag.datos && frag.datos.correccion);
  if (hecha.intencion) {
    const i = { ...hecha.intencion };
    if (dias.length) i.dias = correccion || soloLoNuevo ? dias : unir(i.dias, dias);
    if (horas.length) {
      const r = resolverHora(horas[0].a, { ventana: null });
      const hora = r.hora || '';
      if (!hora) return null;
      const dur = i.inicio && i.fin ? duracionMinutos(i.inicio, i.fin) : null;
      i.inicio = hora; i.fin = dur ? sumar(hora, dur) : '';
    }
    return { intencion: i };
  }
  const o = hecha.orden;
  if (!esObjeto(o) || !o.accion) return null;
  const sig = { ...o, fijado: {}, objetivo: o.objetivo ? { ...o.objetivo } : o.objetivo, destino: { ...o.destino } };
  if (ACCIONES_CON_DESTINO.includes(o.accion)) {
    if (dias.length) sig.destino.dias = correccion || soloLoNuevo ? dias : unir(o.destino.dias, dias);
    if (horas.length) sig.destino.horas = horas;
  } else if (sig.objetivo) {
    if (dias.length) sig.objetivo.dias = correccion || soloLoNuevo ? dias : unir(sig.objetivo.dias, dias);
    if (horas.length) sig.objetivo.horas = horas;
  } else return null;
  return { orden: sig };
}

/* ── 6 quater · Las respuestas a una pregunta del plan ───────────────────── */

const capitalizar = (t) => {
  const x = String(t || '').replace(/\s+/g, ' ').trim().replace(/[¿?¡!.]+$/, '');
  return x ? x.charAt(0).toLocaleUpperCase('es') + x.slice(1) : '';
};
const ORDINALES = { primera: 0, primero: 0, segunda: 1, segundo: 1, tercera: 2, tercero: 2, cuarta: 3, cuarto: 3, ultima: -1, ultimo: -1 };

/** La clase o clases que se dicen al contestar «¿Cuál?» (por botón o escrito: «la del martes», «la segunda», «todas»). */
/** ¿La respuesta señala UNA clase («a la del martes», «la de las seis», «esa»)? «las del martes», «todas», «ambas», no. */
function esRespuestaSingular(t) {
  if (/\b(?:todas?|todos?|ambas|ambos|las dos|los dos)\b/.test(t)) return false;
  return /^(?:(?:a|en|de|y)\s+)?(?:la|el|una|uno|esa|ese|esta|este|aquella|aquel)\b/.test(t);
}

function idsDeRespuesta(texto, pregunta, vista, ctx) {
  let ids = lista(pregunta && pregunta.botones).filter((x) => x.campo === 'bloqueId' || x.campo === 'segunda').map((x) => x.valor);
  /* «¿A cuál le cambio el nombre?» con muchas clases (sin botones): se elige entre todas. */
  if (!ids.length && pregunta && pregunta.todas) ids = vista.map((c) => c.id);
  const t = normalizarTexto(texto).trim();
  if (/^(?:todas?|todos?|las dos|los dos|ambas|ambos|las \w+ de ellas)$/.test(t)) return ids;
  const ord = t.match(/^(?:la |el )?(primera|primero|segunda|segundo|tercera|tercero|cuarta|cuarto|ultima|ultimo)$/);
  if (ord) { const k = ORDINALES[ord[1]]; const id = k < 0 ? ids[ids.length - 1] : ids[k]; return id ? [id] : []; }
  const cand = vista.filter((c) => ids.includes(c.id));
  /* R9 · «la de Luis», «con Ana», «la del aula 2.3»: el profesor o el aula dicen cuál (C-105). */
  const palabras = new Set(t.split(/[^a-z0-9ñ.]+/).filter(Boolean));
  const porDato = cand.filter((c) => {
    const p = normalizarTexto(c.profesor || '').split(/\s+/)[0];
    return (p.length >= 3 && palabras.has(p)) || (c.aula && new RegExp(`\\baula\\s+${normalizarTexto(c.aula).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w.])`).test(t));
  });
  if (porDato.length && porDato.length < cand.length) return porDato.map((c) => c.id);
  const o = entenderOrden(`quita ${String(texto).replace(/^\s*(?:a|en)\s+(?=(?:la|el|las|los)\b)/i, '')}`, { catalogo: [...new Set(cand.map((c) => c.nombre))], hoy: ctx.hoy });
  if (!o.objetivo) return [];
  /* C-106: una respuesta sin nada reconocible («a la de Química», que no está) no elige nada (nunca todas). */
  const ob = o.objetivo;
  if (!lista(ob.nombres).length && !lista(ob.dias).length && !lista(ob.horas).length && !ob.parte && !ob.posicion && !ob.relacion) return [];
  const r = resolverObjetivo({ ...o.objetivo, alcance: 'todas' }, cand, {});
  return r.ids || [];
}

/**
 * C-108 · El botón (de actividad) que señala una respuesta escrita: «la primera», «la del lunes», «la de las doce», «la de
 * Luis». Solo si es UNO: si encaja en varios o en ninguno, no se elige (se vuelve a preguntar). Las clases que comparten
 * todos los botones (otras actividades de la misma orden) no cuentan para distinguir.
 */
function botonDeRespuesta(texto, botones, vista, ctx) {
  const t = normalizarTexto(texto).trim();
  const ord = t.match(/^(?:la |el |a la |al )?(primera|primero|segunda|segundo|tercera|tercero|cuarta|cuarto|ultima|ultimo)$/);
  if (ord) { const k = ORDINALES[ord[1]]; return (k < 0 ? botones[botones.length - 1] : botones[k]) || null; }
  const comunes = botones.map((b) => b.ids).reduce((a, x) => a.filter((id) => x.includes(id)));
  const propias = botones.map((b) => b.ids.filter((id) => !comunes.includes(id)));
  const todas = propias.flat();
  if (todas.length) {
    const ids = idsDeRespuesta(texto, { botones: todas.map((id) => ({ campo: 'bloqueId', valor: id })) }, vista, ctx);
    const tocados = botones.filter((b, k) => ids.length && ids.every((id) => propias[k].includes(id)));
    if (tocados.length === 1) return tocados[0];
  }
  /* «la de Luis» o «la que no tiene clases»: lo que dice la etiqueta del botón. */
  const porEtiqueta = botones.filter((b) => { const e = normalizarTexto(b.etiqueta); const dato = e.split(' · ')[1]; return dato && t.includes(dato); });
  return porEtiqueta.length === 1 ? porEtiqueta[0] : null;
}

/** La hora contestada (botón «18:00» o escrito «a las seis»), entre las que se ofrecían si las había. */
function horaDeRespuesta(valor, pregunta) {
  if (typeof valor === 'string' && /^\d{2}:\d{2}$/.test(valor.trim())) return valor.trim();
  const t = normalizarTexto(String(valor || '')).trim();
  const hs = horasEnTexto(/^(?:a|de|desde|hasta)\b/.test(t) ? t : `a las ${t}`);
  if (!hs.length) return '';
  const ofrecidas = lista(pregunta && pregunta.botones).map((x) => x.valor).filter((x) => typeof x === 'string');
  const r = resolverHora(hs[0].a, { existentes: ofrecidas.length ? ofrecidas : null });
  return r.hora || '';
}

/**
 * La respuesta a la pregunta pendiente de una orden del plan → la orden con ese dato fijado, o null si no se entiende.
 * Nunca se rellena lo que no se ha dicho: lo que no se entiende se vuelve a preguntar.
 */
function fijarRespuesta(orden, pregunta, campo, valor, ctx, vista, memoria) {
  const o = { ...orden, fijado: { ...(orden.fijado || {}) }, destino: { ...orden.destino }, objetivo: orden.objetivo ? { ...orden.objetivo } : orden.objetivo };
  const texto = typeof valor === 'string' ? valor : '';
  const t = normalizarTexto(texto).trim();
  /* C-108 · «¿Cuál?» entre actividades del mismo nombre, contestado por escrito: un botón y solo uno. */
  const porActividad = lista(pregunta && pregunta.botones).filter((b) => b.campo === campo && Array.isArray(b.ids));
  if (porActividad.length > 1 && typeof valor === 'string' && !porActividad.some((b) => b.valor === valor)) {
    const b = botonDeRespuesta(texto, porActividad, vista, ctx);
    if (!b) return null;
    if (campo === 'bloqueIds') { o.fijado.ids = b.valor; return { orden: o }; }
    valor = b.valor;
  }
  switch (campo) {
    case 'actividadId': case 'unirCon': {
      if (typeof valor !== 'string' || !porActividad.some((b) => b.valor === valor)) return null;
      o.fijado[campo] = valor;
      return { orden: o };
    }
    case 'bloqueId': case 'bloqueIds': {
      const escrito = !Array.isArray(valor) && !(typeof valor === 'string' && vista.some((c) => c.id === valor));
      const ids = Array.isArray(valor) ? valor : !escrito ? [valor] : idsDeRespuesta(texto, pregunta, vista, ctx);
      if (!ids.length) return null;
      /* C-106 · «a la del martes» (UNA) y encajan varias: se pregunta entre esas, sin «Todas». Si son clases de una misma
         actividad y se le cambia el nombre, es esa actividad (C-105, V2: «la de las seis» = el Gimnasio de lunes a viernes). */
      if (escrito && ids.length > 1 && esRespuestaSingular(t)) {
        const acts = new Set(vista.filter((c) => ids.includes(c.id)).map((c) => c.actividadId || c.nombre));
        if (!(['renombrar', 'sustituir'].includes(o.accion) && acts.size === 1)) {
          o.fijado = { ...o.fijado, ids: undefined, entre: ids };
          return { orden: o };
        }
      }
      o.fijado.ids = ids;
      return { orden: o };
    }
    case 'segunda': {
      const ids = typeof valor === 'string' && vista.some((c) => c.id === valor) ? [valor] : idsDeRespuesta(texto, pregunta, vista, ctx);
      if (ids.length !== 1) return null;
      o.fijado.segunda = ids[0];
      return { orden: o };
    }
    case 'nombre': {
      if (esObjeto(valor) && valor.nombre) {
        o.fijado.nombre = { dicho: valor.dicho || valor.nombre, nombre: valor.nombre };
        const alias = valor.dicho && claveNombre(valor.dicho) !== claveNombre(valor.nombre) && vista.some((c) => c.nombre === valor.nombre)
          ? { [claveNombre(valor.dicho)]: valor.nombre } : {};
        return { orden: o, alias };
      }
      const dicho = (lista(pregunta && pregunta.botones).find((x) => esObjeto(x.valor) && x.valor.dicho) || {}).valor;
      const r = resolverNombre(texto, [...new Set(vista.map((c) => c.nombre))], { alias: memoria.alias });
      if (!['exacto', 'seguro'].includes(r.estado)) return null;
      o.fijado.nombre = { dicho: dicho ? dicho.dicho : texto, nombre: r.nombre };
      return { orden: o, alias: dicho && claveNombre(dicho.dicho) !== claveNombre(r.nombre) ? { [claveNombre(dicho.dicho)]: r.nombre } : {} };
    }
    case 'hora': case 'horaDestino': {
      const h = horaDeRespuesta(valor, pregunta);
      if (!h) return null;
      o.fijado[campo] = h;
      return { orden: o };
    }
    case 'rango': case 'rangoDestino': {
      if (Array.isArray(valor) && valor.length === 2) { o.fijado[campo] = valor; return { orden: o }; }
      const hs = horasEnTexto(/^(?:de|desde|entre)\b/.test(t) ? t : `de ${t}`).filter((x) => x.b);
      if (!hs.length) return null;
      const r = resolverRango(hs[0].a, hs[0].b, {});
      const ofrecidas = lista(pregunta && pregunta.botones).map((x) => x.valor);
      const elegido = r.inicio ? [r.inicio, r.fin] : ofrecidas.find((v) => Array.isArray(v) && lista(r.dudas).some((d) => d.startsWith(v[0])));
      if (!elegido || !elegido[0]) return null;
      o.fijado[campo] = elegido;
      return { orden: o };
    }
    case 'signo': {
      const v = valor === 1 || valor === -1 ? valor : /\b(tarde|despues|retras\w*|atras\w*|delante)\b/.test(t) ? 1 : /\b(pronto|antes|adelant\w*|temprano)\b/.test(t) ? -1 : 0;
      if (!v) return null;
      o.fijado.signo = v;
      return { orden: o };
    }
    case 'dia': {
      const d = Number.isInteger(valor) ? valor : soloDias(diasDelTexto(t))[0];
      if (!d || !o.objetivo) return null;
      o.objetivo.dias = [d];
      return { orden: o };
    }
    case 'diaDestino': case 'destino': {
      if (Number.isInteger(valor)) { o.fijado.diaDestino = valor; o.destino.dias = [valor]; return { orden: o }; }
      const dias = soloDias(diasDelTexto(t));
      const hs = horasEnTexto(/^(?:a|de|desde|hasta)\b/.test(t) || dias.length ? t : `a las ${t}`);
      if (!dias.length && !hs.length) return null;
      if (dias.length) { o.destino.dias = dias; o.fijado.diaDestino = dias[0]; }
      if (hs.length) o.destino.horas = hs;
      return { orden: o };
    }
    case 'desplazamiento': {
      const minutos = Number.isFinite(valor) ? valor : (desplazamientoDelTexto(t) || {}).minutos || duracionDelTexto(t);
      if (!minutos) return null;
      const dicho = desplazamientoDelTexto(t);
      o.destino.desplazamiento = { minutos, signo: (dicho && dicho.signo) || (orden.destino.desplazamiento && orden.destino.desplazamiento.signo) || 0 };
      return { orden: o };
    }
    case 'duracion': {
      const d = Number.isFinite(valor) ? valor : duracionDelTexto(t);
      if (!d) return null;
      o.destino.duracion = d;
      return { orden: o };
    }
    case 'mezclar': {
      /* C-106: juntarlas (con lo de una) o que cada una siga con lo suyo; «no» / «solo una», elegir una. */
      const ofrecidos = lista(pregunta && pregunta.botones).filter((x) => x.campo === 'mezclar').map((x) => x.valor);
      let modo = valor === 'unir' || valor === 'aparte' ? valor : valor === true ? 'unir' : '';
      if (!modo && /\b(?:aparte|separad[ao]s?|cada una|con lo suyo|sin juntar|no las juntes)\b/.test(t) && ofrecidos.includes('aparte')) modo = 'aparte';
      else if (!modo && /^(?:si|vale|ok|de acuerdo|a todas|todas|claro|venga|juntalas|junta(?:las)?|unelas|une(?:las)?|unirlas?|juntarlas)\b/.test(t)) modo = 'unir';
      if (!modo) {
        if (/^(?:no|solo (?:a )?una|una)\b/.test(t)) return fijarRespuesta(orden, pregunta, 'soloUna', (lista(pregunta && pregunta.botones).find((x) => x.campo === 'soloUna') || {}).valor, ctx, vista, memoria);
        return null;
      }
      o.fijado.mezclar = modo;
      return { orden: o };
    }
    case 'soloUna': {
      const ids = Array.isArray(valor) ? valor : lista(o.fijado.ids);
      if (!ids.length) return null;
      o.fijado = { ...o.fijado, ids: undefined, entre: ids };
      return { orden: o };
    }
    case 'queCambiar': {
      const que = esObjeto(valor) ? valor.que : /\bnombre\b/.test(t) ? 'nombre' : /\b(?:dia|hora|horas|mover|moverla)\b/.test(t) ? 'destino' : /\bprofe/.test(t) ? 'profesor' : /\baula\b/.test(t) ? 'aula' : '';
      const ids = esObjeto(valor) ? lista(valor.ids) : lista(o.fijado.ids);
      if (!que || !ids.length) return null;
      const datos = { ...(o.datos || {}), cambiaSinMas: false };
      if (que === 'destino') return { orden: { ...o, datos, fijado: { ids } } };
      const accion = que === 'nombre' ? 'renombrar' : que;
      return { orden: { ...o, accion, datos: { fechaConcreta: false }, destino: { ...o.destino, dias: [], horas: [] }, fijado: { ids } } };
    }
    case 'nombreNuevo': {
      const n = capitalizar(texto || valor);
      if (!n) return null;
      o.fijado.nombreNuevo = n;
      return { orden: o };
    }
    case 'profesor': case 'aula': {
      const v = String(valor || '').replace(/\s+/g, ' ').trim().replace(/[.]+$/, '');
      if (!v) return null;
      o.fijado[campo] = v;
      return { orden: o };
    }
    case 'horaTexto': {
      const hs = horasEnTexto(/^(?:a|de|desde|hasta)\b/.test(t) ? t : `a las ${t}`);
      if (!hs.length) return null;
      o.destino.horas = hs;
      if (o.datos) o.datos = { ...o.datos, faltaHora: false };
      return { orden: o };
    }
    default: return null;
  }
}

/* ── 6 quinquies · El motor de la conversación ───────────────────────────── */

const cambiosDe = (hechas) => hechas.flatMap((h) => lista(h.cambios));

/** «Si no cabe, el martes»: si alguna línea nueva coincidiría, prueba los días alternativos (con la revisión N-1). */
function probarAlternativas(cambios, alternativas, previos, ctx) {
  const alt = lista(alternativas).flatMap((a) => lista(a && a.dias));
  if (!alt.length || !cambios.length) return { cambios, aviso: '' };
  const revisar = (cs) => pasarPropuesta(ctx.estadoAhora, ctx.borrador, [...previos, ...cs], { hoy: ctx.hoy, asignaturas: ctx.asignaturas }).lineas.slice(previos.length);
  const malas = (ls) => ls.some((l) => l.estado !== 'ok');
  const primera = revisar(cambios);
  if (!malas(primera)) return { cambios, aviso: '' };
  const diaDe = (c) => (c.tipo === 'mover' ? c.a.dia : c.dia);
  for (const d of alt) {
    const otros = cambios.map((c, k) => (primera[k].estado === 'ok' ? c : c.tipo === 'mover' ? { ...c, a: { ...c.a, dia: d } } : { ...c, dia: d }));
    if (!malas(revisar(otros))) {
      const antes = [...new Set(cambios.filter((c, k) => primera[k].estado !== 'ok').map(diaDe))];
      return { cambios: otros, aviso: TEXTOS_PLAN.alternativa(antes.map(nombreDia).join(' y el '), nombreDia(d)) };
    }
  }
  return { cambios, aviso: TEXTOS_PLAN.ningunaAlternativa };
}

/** Lo propuesto con lo de siempre (añadir, organizar, copiar un día, dejar un día libre) sobre el borrador de prueba. */
function proponerIntencion(intencion, hechas, ctx) {
  const previos = cambiosDe(hechas);
  const prueba = previos.length ? pasarPropuesta(ctx.estadoAhora, ctx.borrador, previos, { hoy: ctx.hoy, asignaturas: ctx.asignaturas }).borrador : ctx.borrador;
  return proponerCambios(intencion, prueba, ctx);
}

/**
 * Sigue con las órdenes que quedan en la cola hasta terminar (propuesta o respuesta) o hasta que haga falta preguntar.
 * Cada orden ve lo que han cambiado las anteriores (una propuesta, un Deshacer).
 */
function seguir(s, ctx, responder) {
  const base = clasesDeVista(ctx.borrador, { asignaturas: ctx.asignaturas });
  const cola = lista(s.cola).slice();
  const hechas = lista(s.hechas).slice();
  const respuestas = lista(s.respuestas).slice();
  const avisos = lista(s.avisos).slice();
  let memoria = s.memoria || memoriaNueva(ctx.borrador.horarioId);
  const vistaAhora = () => hechas.reduce((v, h) => aplicarEnVista(v, h.cambios), base);
  const nombresConocidos = [
    ...lista(ctx.borrador.estado && ctx.borrador.estado.actividades).map((a) => (a && a.asignaturaId ? (lista(ctx.asignaturas).find((x) => x && x.id === a.asignaturaId) || {}).nombre : a && a.nombre)),
    ...lista(ctx.asignaturas).map((x) => x && x.nombre),
  ].filter((x) => typeof x === 'string' && x.trim());
  const parar = (extra, respuesta) => responder({ ...s, cola, hechas, respuestas, avisos, memoria, propuesta: null, ...extra }, respuesta);

  while (cola.length) {
    const item = cola.shift();
    const vista = vistaAhora();
    /* Lo que se reconoce por su nombre: lo que hay en este horario y, para crear, las actividades y asignaturas que ya
       existen (Informática aunque se acabe de quitar), para no crear «imformatica» como actividad nueva. */
    const catalogo = [...new Set([...vista.map((c) => c.nombre), ...nombresConocidos])];
    /* C-112 · Se sabe la actividad pero no qué cambiarle: se pregunta, con las opciones de verdad. «Esa» pasa a ser ella. */
    if (esObjeto(item) && item.queCambiar) {
      const q = preguntaQueCambiar(item.queCambiar, item.ref);
      const ids = vista.filter((c) => claveNombre(c.nombre) === claveNombre(item.queCambiar)).map((c) => c.id);
      memoria = { ...memoria, foco: ids, ultimaActividad: item.queCambiar };
      return parar({ pendiente: 'queCambiar', queCambiar: { nombre: item.queCambiar, ref: item.ref }, orden: null, pregunta: null, intencion: null }, { texto: [...respuestas, q.texto].join('\n'), botones: q.botones, escribir: true });
    }
    let orden = typeof item === 'string' ? entenderOrden(item, { catalogo, alias: memoria.alias, hoy: ctx.hoy }) : item;

    /* «No, me refería a la otra» (C-105): la orden anterior, con las que encajaban y no se eligieron. */
    if (orden.fragmento && orden.objetivo && orden.objetivo.otra) {
      const ultima = hechas[hechas.length - 1] || (memoria.ultimaOrden && memoria.ultimaOrden.orden ? memoria.ultimaOrden : null);
      if (ultima && esObjeto(ultima.orden) && ultima.orden.objetivo) {
        if (hechas.length) hechas.pop();
        const otras = lista(memoria.otras).filter((id) => vista.some((c) => c.id === id));
        if (!otras.length) { respuestas.push(TEXTOS_ASISTENTE.noHayOtra); continue; }
        const ant = ultima.orden;
        const { ids: _i, entre: _e, mezclar: _m, ...fij } = ant.fijado || {};
        cola.unshift({ ...ant, fijado: fij, objetivo: { ...ant.objetivo, nombres: [], dias: [], horas: [], parte: '', posicion: null, relacion: null, anafora: false, otra: false, excepto: [], alcance: 'uno', soloIds: otras } });
        continue;
      }
    }
    /* «No, Historia no, Música», «no, Música» (C-105): corrige QUÉ actividad era en la orden anterior (la última nombrada). */
    if (orden.fragmento && orden.datos && orden.datos.correccion && orden.objetivo && lista(orden.objetivo.nombres).length
      && !lista(orden.destino && orden.destino.dias).length && !lista(orden.destino && orden.destino.horas).length) {
      const ultima = hechas[hechas.length - 1];
      if (ultima && esObjeto(ultima.orden) && ultima.orden.objetivo && !['anadir', 'repetir', 'duplicar', 'organizar', 'copiar_dia'].includes(ultima.orden.accion)) {
        hechas.pop();
        const nombres = lista(orden.objetivo.nombres).slice().sort((a, b) => (a.desde ?? 0) - (b.desde ?? 0));
        const ant = ultima.orden;
        const { ids: _i, entre: _e, mezclar: _m, ...fij } = ant.fijado || {};
        cola.unshift({ ...ant, fijado: fij, objetivo: { ...ant.objetivo, nombres: [nombres[nombres.length - 1]], dias: [], horas: [], parte: '', posicion: null, relacion: null, anafora: false, otra: false, soloIds: [], excluir: [] } });
        continue;
      }
    }
    /* «Cambia solamente la del viernes», «una, no todas» (C-105, R4): corrige el alcance de la propuesta que se está viendo. */
    if (!orden.fragmento && orden.datos && orden.datos.restringe && !orden.datos.nombreNuevo && hechas.length) {
      const ultima = hechas[hechas.length - 1];
      if (esObjeto(ultima.orden) && ultima.orden.objetivo) {
        hechas.pop();
        const ant = ultima.orden;
        const sel = orden.objetivo || {};
        const { ids: _i, entre: _e, mezclar: _m, ...fij } = ant.fijado || {};
        cola.unshift({
          ...ant, fijado: fij,
          objetivo: {
            ...ant.objetivo, nombres: lista(sel.nombres).some((n) => ['exacto', 'seguro'].includes(n.estado)) ? sel.nombres.filter((n) => ['exacto', 'seguro'].includes(n.estado)) : ant.objetivo.nombres, dias: lista(sel.dias), horas: lista(sel.horas),
            parte: sel.parte || '', posicion: sel.posicion || null, relacion: null, alcance: 'uno', sinTodas: Boolean(sel.sinTodas), excepto: [], soloIds: lista(ant.fijado && ant.fijado.ids),
          },
        });
        continue;
      }
    }
    /* Un fragmento corrige o amplía la orden anterior de este turno (o la última de la conversación). */
    if (orden.fragmento) {
      const ultima = hechas[hechas.length - 1];
      if (ultima) {
        const c = corregirConFragmento(ultima, orden);
        if (c) { hechas.pop(); cola.unshift(c.orden || { intencionLista: c.intencion, orden: null }); continue; }
      } else if (memoria.ultimaOrden && lista(orden.destino.dias).length + lista(orden.destino.horas).length
        && (orden.datos && orden.datos.correccion || /\b(?:tambien|ademas|igual|lo mismo)\b/.test(normalizarTexto(orden.texto || '')))) {
        if (orden.datos && orden.datos.correccion) { respuestas.push(TEXTOS_ASISTENTE.yaEnBorrador); continue; }
        const c = corregirConFragmento(memoria.ultimaOrden, orden, { soloLoNuevo: true });
        if (c) { cola.unshift(c.orden || { intencionLista: c.intencion, orden: null }); continue; }
      }
      /* Sin nada que corregir: lo de siempre (o «¿Qué quieres hacer?»). */
      const vieja = interpretarOrden(orden.original || orden.texto || '', { actividades: catalogo });
      cola.unshift({ intencionLista: vieja, orden: null });
      continue;
    }

    /* Una intención ya completa (de un fragmento o de lo de siempre): faltas → pregunta; si no, propuesta. */
    if (orden.intencionLista) {
      const i = orden.intencionLista;
      const falta = queFalta(i);
      if (falta) {
        const q = preguntaPara(falta, i, ctx.borrador, ctx);
        return parar({ intencion: i, pendiente: falta, orden: null, ordenDeIntencion: orden.orden || null }, { texto: [...respuestas, q.texto].join('\n'), botones: q.botones, escribir: Boolean(q.escribir) });
      }
      const p = proponerIntencion(i, hechas, ctx);
      if (p.pregunta) return parar({ intencion: i, pendiente: p.pregunta.campo, orden: null, ordenDeIntencion: orden.orden || null }, { texto: [...respuestas, p.pregunta.texto].join('\n'), botones: p.pregunta.botones || [], escribir: Boolean(p.pregunta.escribir) });
      if (p.respuesta) { respuestas.push(p.respuesta); continue; }
      const alt = probarAlternativas(p.cambios, i.alternativas, cambiosDe(hechas), ctx);
      if (alt.aviso) avisos.push(alt.aviso);
      if (p.aviso) avisos.push(p.aviso);
      hechas.push({ orden: orden.orden || null, intencion: i, cambios: alt.cambios });
      continue;
    }

    if (orden.accion === 'cancelar') return responder(sesionConMemoria(sinPendiente(memoria)), { texto: TEXTOS_ASISTENTE.cancelado });
    if (orden.accion === 'deshacer') {
      if (hechas.length) { hechas.pop(); continue; }
      if (s.propuestaAnterior) { respuestas.push(TEXTOS_ASISTENTE.propuestaQuitada); continue; }
      const hay = lista(ctx.borrador.pasos).length > 0;
      return responder(sesionConMemoria(sinPendiente(memoria)), { texto: hay ? TEXTOS_ASISTENTE.deshecho : TEXTOS_ASISTENTE.nadaQueDeshacer, deshacer: hay });
    }
    if (!orden.accion) {
      const vieja = interpretarOrden(orden.original || orden.texto || String(item || ''), { actividades: catalogo });
      cola.unshift({ intencionLista: vieja, orden: null });
      continue;
    }

    const r = planificarOrden(orden, { clases: vista, clasesBase: base, memoria: memoriaParaPlan(memoria, vista), alias: memoria.alias, hoy: ctx.hoy, actividades: actividadesParaPlan(ctx) });
    if (r.repetirOrden && memoria.ultimaOrden && esObjeto(memoria.ultimaOrden.orden)) {
      const ant = memoria.ultimaOrden.orden;
      const dias = lista(orden.destino.dias).length ? orden.destino.dias : lista(orden.objetivo && orden.objetivo.dias);
      const c = corregirConFragmento({ orden: ant }, { destino: { dias, horas: orden.destino.horas }, datos: {} }, { soloLoNuevo: true });
      if (c && c.orden) { cola.unshift(c.orden); continue; }
      respuestas.push(TEXTOS_PLAN.nadaQueRepetir);
      continue;
    }
    /* «Cámbiale el nombre a la de las diez, ponle Tecnología» (C-105): si lo que falta es el nombre y la orden siguiente
       solo lo dice, es la misma orden. */
    if (r.pregunta && r.pregunta.campo === 'nombreNuevo' && typeof cola[0] === 'string') {
      const sig = entenderOrden(cola[0], { catalogo, alias: memoria.alias, hoy: ctx.hoy });
      const so = sig.objetivo || {};
      const sinRef = !lista(so.nombres).length && !lista(so.dias).length && !lista(so.horas).length && !so.parte && !so.posicion && !so.relacion && !so.anafora;
      if (['renombrar', 'sustituir'].includes(sig.accion) && sig.datos && sig.datos.nombreNuevo && sinRef) {
        cola.shift();
        cola.unshift({ ...r.orden, fijado: { ...(r.orden.fijado || {}), nombreNuevo: sig.datos.nombreNuevo.nombre } });
        continue;
      }
    }
    if (r.pregunta) {
      const candidatas = lista(r.pregunta.botones).filter((x) => x.campo === 'bloqueId').map((x) => x.valor);
      memoria = candidatas.length ? { ...memoria, candidatas } : memoria;
      /* R3 · lo dicho a medias se recuerda: el nombre nuevo sin clase, y la clase de la que se pregunta. */
      const ro = r.orden || {};
      /* C-106: el nombre pendiente solo vive mientras se sigue con ESE cambio de nombre: otra pregunta lo olvida. */
      const pendiente = ['renombrar', 'sustituir'].includes(ro.accion) ? ((ro.fijado && ro.fijado.nombreNuevo) || (ro.datos && ro.datos.nombreNuevo && ro.datos.nombreNuevo.nombre) || memoria.nombrePendiente || '') : '';
      memoria = { ...memoria, nombrePendiente: pendiente || '', foco: lista(r.foco).length ? r.foco : lista(memoria.foco) };
      const previo = [...respuestas, ...lista(r.avisos)];
      return parar({ orden: r.orden, pregunta: r.pregunta, pendiente: r.pregunta.campo, intencion: null }, { texto: [...previo, r.pregunta.texto].join('\n'), botones: r.pregunta.botones || [], escribir: Boolean(r.pregunta.escribir) });
    }
    if (r.respuesta !== undefined && !r.cambios && !r.intencion) { if (r.respuesta) respuestas.push(r.respuesta); continue; }
    if (r.intencion) {
      lista(r.avisos).forEach((x) => avisos.push(x));
      cola.unshift({ intencionLista: { ...interpretarOrden('', {}), ...r.intencion }, orden });
      continue;
    }
    lista(r.avisos).forEach((x) => avisos.push(x));
    const alt = probarAlternativas(r.cambios, r.alternativas, cambiosDe(hechas), ctx);
    if (alt.aviso) avisos.push(alt.aviso);
    hechas.push({ orden, intencion: null, cambios: alt.cambios });
  }

  /* Fin de la cola: la propuesta (si hay cambios) o las respuestas. La memoria se actualiza con lo propuesto. */
  const cambios = cambiosDe(hechas);
  const ultimaHecha = hechas[hechas.length - 1];
  if (cambios.length) {
    const ultimoNombre = cambios[cambios.length - 1].nombre;
    /* «No, la otra»: las que encajaban con lo dicho (o se ofrecieron) y no se tocaron. */
    const tocadas = new Set(lista(ultimaHecha && ultimaHecha.cambios).map((c) => c.bloqueId).filter(Boolean));
    const nombresTocados = new Set(lista(ultimaHecha && ultimaHecha.cambios).map((c) => c.nombre));
    const ofrecidas = lista(memoria.candidatas).filter((id) => !tocadas.has(id));
    const otras = ofrecidas.length ? ofrecidas : base.filter((c) => nombresTocados.has(c.nombre) && !tocadas.has(c.id)).map((c) => c.id);
    const renombres = juntarRenombres(lista(memoria.renombres), renombresDe(cambios));
    memoria = { ...memoria, recientes: recientesDe(cambios), candidatas: [], ultimaActividad: ultimoNombre || memoria.ultimaActividad, ultimaOrden: ultimaHecha ? { orden: ultimaHecha.orden, intencion: ultimaHecha.intencion } : memoria.ultimaOrden, turnos: 0, nombrePendiente: '', foco: [], otras, renombres };
    const aviso = [...new Set([...respuestas, ...avisos])].join(' ');
    return mostrarPropuesta({ ...sesionConMemoria(memoria), hechas, aviso }, cambios, [], ctx, responder);
  }
  const texto = [...new Set(respuestas)].join('\n') || TEXTOS_ASISTENTE.noEntiendo;
  return responder(sesionConMemoria(sinPendiente(memoria)), { texto });
}

const sesionConMemoria = (memoria) => ({ ...sesionVacia(), memoria });
/** Los nombres que se reconocen en este borrador (sus clases y las actividades y asignaturas que ya existen). */
function catalogoDe(ctx) {
  const vista = clasesDeVista(ctx.borrador, { asignaturas: ctx.asignaturas });
  return [...new Set([...vista.map((c) => c.nombre), ...actividadesParaPlan(ctx).map((a) => a.nombre), ...lista(ctx.asignaturas).map((x) => x && x.nombre)].filter((x) => typeof x === 'string' && x.trim()))];
}
/** Las actividades del borrador con su nombre de verdad (el de Estudios si está vinculada): el plan las mira para saber
 *  si un nombre nuevo ya es de otra actividad y qué datos tiene cada una (C-106). */
const actividadesParaPlan = (ctx) => lista(ctx.borrador && ctx.borrador.estado && ctx.borrador.estado.actividades)
  .filter(esObjeto).map((a) => ({ ...a, nombre: nombreDeActividad(a, lista(ctx.asignaturas)) }));
/* C-106 · Al cancelar, al deshacer, al contestar sin proponer nada o al pasar a otra cosa, el nombre pendiente se olvida:
   nunca se aplica después a una clase por una referencia vieja. */
const sinPendiente = (m) => (esObjeto(m) ? { ...m, nombrePendiente: '' } : m);

/**
 * Un turno de la conversación.
 *   entrada: { texto } | { boton: { campo, valor } } | { quitarLinea: indice } | { devolverLinea: indice } | { cancelar: true }
 *   ctx:     { estadoAhora, borrador, hoy, asignaturas }
 * → { sesion, respuesta: { texto, botones, escribir, deshacer, propuesta: { lineas, aplicables, cambios, quitadas } | null } }
 * Un texto puede traer varias órdenes («quita Música y pon Inglés el lunes a las 5»): se entienden por orden, cada una
 * viendo lo anterior, y salen en UNA propuesta (un Deshacer lo quita todo). Nunca escribe: «Añadir al borrador» lo hace
 * la pantalla con `pasarPropuesta(…).borrador`; «deshacer» lo hace la pantalla del borrador (`respuesta.deshacer`).
 */
export function dialogoAsistente(sesion, entrada, ctx = {}) {
  const s0 = esObjeto(sesion) ? { ...sesionVacia(), ...sesion } : sesionVacia();
  const { borrador } = ctx;
  const responder = (sig, respuesta) => ({ sesion: sig, respuesta: { botones: [], escribir: false, propuesta: null, deshacer: false, ...respuesta } });
  if (!esObjeto(entrada) || entrada.cancelar) return responder(sesionConMemoria(esObjeto(borrador) ? sinPendiente(memoriaDe(s0, borrador)) : null), { texto: entrada && entrada.cancelar ? TEXTOS_ASISTENTE.cancelado : TEXTOS_ASISTENTE.saludo });
  if (!esObjeto(borrador)) return responder(sesionVacia(), { texto: TEXTOS_ASISTENTE.noEntiendo });
  const memoria = memoriaDe(s0, borrador);
  const s = { ...s0, memoria: { ...memoria, turnos: memoria.turnos + 1 } };

  /* Quitar o devolver una línea de la propuesta: se vuelve a revisar todo (una línea puede depender de otra). */
  if ((Number.isInteger(entrada.quitarLinea) || Number.isInteger(entrada.devolverLinea)) && s.propuesta) {
    const q = new Set(s.propuesta.quitadas);
    if (Number.isInteger(entrada.quitarLinea)) q.add(entrada.quitarLinea); else q.delete(entrada.devolverLinea);
    return mostrarPropuesta(s0, s.propuesta.cambios, [...q], ctx, responder);
  }

  const vista = () => clasesDeVista(borrador, { asignaturas: ctx.asignaturas });
  const conDato = (campo, valor, texto) => {
    /* Pregunta del plan (una orden con un dato por fijar). */
    if (s.orden) {
      const f = fijarRespuesta(s.orden, s.pregunta, campo, valor, ctx, cambiosDe(lista(s.hechas)).length ? lista(s.hechas).reduce((v, h) => aplicarEnVista(v, h.cambios), vista()) : vista(), s.memoria);
      if (!f) return responder(s, { texto: `${TEXTOS_ASISTENTE.noLoEntiendo} ${s.pregunta ? s.pregunta.texto : ''}`.trim(), botones: s.pregunta ? s.pregunta.botones || [] : [], escribir: Boolean(s.pregunta && s.pregunta.escribir) });
      const mem = f.alias && Object.keys(f.alias).length ? { ...s.memoria, alias: { ...s.memoria.alias, ...f.alias } } : s.memoria;
      return seguir({ ...s, memoria: mem, orden: null, pregunta: null, pendiente: null, cola: [f.orden, ...lista(s.cola)] }, ctx, responder);
    }
    /* Pregunta de lo de siempre (añadir, organizar, copiar…). */
    const base = s.intencion || { ...interpretarOrden('', {}), tipo: null };
    const sig = contestar(base, campo, valor, ctx, borrador);
    if (!sig) {
      const q = preguntaPara(s.pendiente, s.intencion, borrador, ctx);
      return responder(s, { texto: texto ? `No lo he entendido. ${q.texto}` : TEXTOS_ASISTENTE.noEntiendo, botones: q.botones, escribir: Boolean(q.escribir) });
    }
    return seguir({ ...s, intencion: null, pendiente: null, cola: [{ intencionLista: sig, orden: s.ordenDeIntencion || null }, ...lista(s.cola)] }, ctx, responder);
  };

  /* C-112 · «¿Qué le cambio a X?»: cada botón es una orden a medias que el motor completa preguntando el dato. */
  const reformular = (orden) => dialogoAsistente({ ...s, memoria: { ...s.memoria, turnos: Math.max(0, s.memoria.turnos - 1) }, pendiente: null, orden: null, pregunta: null, intencion: null, queCambiar: null }, { texto: orden }, ctx);
  if (entrada.boton && esObjeto(entrada.boton)) {
    const { campo, valor } = entrada.boton;
    if (campo === 'cancelar') return responder(sesionConMemoria(sinPendiente(s.memoria)), { texto: TEXTOS_ASISTENTE.cancelado });
    if (campo === 'reformular' && typeof valor === 'string') return reformular(valor);
    return conDato(campo, valor, '');
  }
  const texto = String(entrada.texto ?? '').trim();
  if (!texto) return responder(s0, { texto: TEXTOS_ASISTENTE.saludo });
  const catalogoAhora = catalogoDe(ctx);
  if (s.pendiente === 'queCambiar' && s.queCambiar) {
    const orden = respuestaQueCambiar(texto, s.queCambiar.ref);
    if (orden) return reformular(orden);
    if (!esOrdenNueva(texto)) {
      const q = preguntaQueCambiar(s.queCambiar.nombre, s.queCambiar.ref);
      return responder(s, { texto: `${TEXTOS_ASISTENTE.noLoEntiendo} ${q.texto}`, botones: q.botones, escribir: true });
    }
  }
  if (s.pendiente && (s.orden || s.intencion) && !esOrdenNueva(texto)) return conDato(s.pendiente, texto, texto);

  /* Una orden nueva (o varias). Si hay una propuesta sin añadir y llega un fragmento («no, el jueves»), la corrige.
     C-112: el mensaje pasa antes por la capa de comprensión (`asistenteComprension.js`): erratas, verbos por su lema,
     cláusulas sin verbo, y la decisión de qué se quiere hacer con los papeles de la frase y el horario delante. */
  const trozos = comprenderMensaje(texto, { catalogo: catalogoAhora, alias: (s.memoria || {}).alias, hoy: ctx.hoy });
  const hechasPrevias = s.propuesta && lista(s.hechas).length ? s.hechas : [];
  /* «y también el viernes», «además…» con una propuesta sin añadir: se suma a ella (no la sustituye). */
  const primero = typeof trozos[0] === 'string' ? trozos[0] : '';
  const seSuma = /^(?:y\s+|e\s+)?(?:tambien|ademas)\b/.test(normalizarTexto(primero)) || esRestriccion(primero, s, borrador, ctx);
  return seguir({ ...sesionConMemoria(s.memoria), hechas: hechasPrevias.length && (seSuma || esFragmento(primero, s, borrador, ctx)) ? hechasPrevias : [], propuestaAnterior: Boolean(s.propuesta), cola: trozos.length ? trozos : [texto] }, ctx, responder);
}

/** ¿El primer trozo corrige el alcance de la propuesta («solo la del viernes», «una, no todas»)? */
function esRestriccion(trozo, s, borrador, ctx) {
  if (!trozo || !s.propuesta) return false;
  const catalogo = [...new Set(clasesDeVista(borrador, { asignaturas: ctx.asignaturas }).map((c) => c.nombre))];
  const o = entenderOrden(trozo, { catalogo, alias: (s.memoria || {}).alias, hoy: ctx.hoy });
  return Boolean(o.datos && o.datos.restringe && !o.datos.nombreNuevo);
}

/** ¿El primer trozo es un fragmento («también el miércoles», «no, mejor a las siete»)? */
function esFragmento(trozo, s, borrador, ctx) {
  if (!trozo) return false;
  const catalogo = [...new Set(clasesDeVista(borrador, { asignaturas: ctx.asignaturas }).map((c) => c.nombre))];
  return Boolean(entenderOrden(trozo, { catalogo, alias: (s.memoria || {}).alias, hoy: ctx.hoy }).fragmento);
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
  const responder = (sig, respuesta) => ({ sesion: sig, respuesta: { botones: [], escribir: false, propuesta: null, deshacer: false, ...respuesta } });
  return mostrarPropuesta({ ...sesionVacia(), aviso }, lista(cambios), [], ctx, responder);
}

/**
 * «Añadir al borrador»: la propuesta de la sesión → el borrador siguiente (UN paso) y la sesión limpia (con la memoria:
 * «muévela» sigue apuntando a lo que se acaba de añadir). Si no hay nada que añadir, el borrador no cambia.
 */
export function anadirPropuestaAlBorrador(sesion, ctx = {}) {
  const memoria = esObjeto(sesion) && esObjeto(sesion.memoria) ? sesion.memoria : null;
  if (!esObjeto(sesion) || !esObjeto(sesion.propuesta)) return { borrador: ctx.borrador, aplicadas: 0, sesion: sesionConMemoria(memoria), texto: TEXTOS_ASISTENTE.nadaQueAnadir };
  const r = pasarPropuesta(ctx.estadoAhora, ctx.borrador, sesion.propuesta.cambios, { hoy: ctx.hoy, asignaturas: ctx.asignaturas, quitadas: sesion.propuesta.quitadas });
  if (!r.aplicables) return { borrador: ctx.borrador, aplicadas: 0, sesion: { ...sesion, propuesta: { ...sesion.propuesta, lineas: r.lineas, aplicables: 0 } }, texto: TEXTOS_ASISTENTE.nadaQueAnadir };
  return { borrador: r.borrador, aplicadas: r.aplicables, sesion: sesionConMemoria(memoria), texto: TEXTOS_ASISTENTE.anadido(r.aplicables) };
}

export { TEXTOS_ORGANIZAR };
