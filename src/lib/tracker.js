/* ───────────────────────────────────────────────────────────────────────────
   TRACKER — el plan del día, actividad por actividad (Gestión → Organización → Tareas)

   Decisiones de Josué (cerradas): vive dentro de Tareas; es INDEPENDIENTE de Hoy,
   la Agenda y el Calendario (sus actividades no son tareas y no aparecen ahí); el
   día cambia a las 00:00 con la fecha del calendario; «Preparar mañana» crea el del
   día siguiente y nada más lejano; sin historial ni días anteriores.

   🚨 POR QUÉ NO SE GUARDA «QUÉ TRACKER ESTÁ ACTIVO»: se guardan los días por su
   fecha (`dias['AAAA-MM-DD']`) y el de hoy se LEE con la fecha local de hoy. Así el
   cambio de las 00:00 no depende de que la aplicación esté abierta a esa hora: al
   abrirla el día 24, el preparado el 23 «para mañana» ya es el de hoy, y el del 23
   ya no se ve. Lo que no es hoy ni mañana se descarta al guardar (`podar`).

   Ni un estado se pone solo por la hora (encargo): `estado` solo lo cambia Josué.
   ─────────────────────────────────────────────────────────────────────────── */

import { addDays, fechaValida, horaValida, uid } from './helpers';
import { PRIORIDADES, PRIORIDAD_POR_DEFECTO } from './tareas';

export const VERSION_TRACKER = 1;
export const DEFAULT_TRACKER = { version: VERSION_TRACKER, dias: {} };

/** Los tres estados. `null` = sin evaluar (vacío). */
export const ESTADOS_ACTIVIDAD = [
  { id: null, nombre: 'Sin evaluar' },
  { id: 'hecha', nombre: 'Realizada', token: 'positive' },
  { id: 'no_hecha', nombre: 'No realizada', token: 'negative' },
];
const ESTADOS_VALIDOS = new Set(['hecha', 'no_hecha']);
const PRIORIDADES_VALIDAS = new Set(PRIORIDADES.map((p) => p.id));
export const MAX_NOMBRE = 80;
export const MAX_NOTAS = 500;

/** 'HH:MM' → minutos desde las 00:00; `null` si no es una hora. */
export function minutosDe(h) {
  if (!horaValida(h)) return null;
  const [hh, mm] = h.split(':').map(Number);
  return hh * 60 + mm;
}

const texto = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');

/** Una actividad sana o `null`. Lo que llega corrupto no tumba la lista. */
export function normalizarActividad(a) {
  if (!a || typeof a !== 'object') return null;
  const id = typeof a.id === 'string' && a.id ? a.id : null;
  if (!id || !horaValida(a.inicio) || !horaValida(a.fin)) return null;
  return {
    id,
    nombre: texto(a.nombre, MAX_NOMBRE),
    inicio: a.inicio,
    fin: a.fin,
    prioridad: PRIORIDADES_VALIDAS.has(a.prioridad) ? a.prioridad : PRIORIDAD_POR_DEFECTO,
    notas: texto(a.notas, MAX_NOTAS),
    estado: ESTADOS_VALIDOS.has(a.estado) ? a.estado : null,
  };
}

/** Ordenadas por hora de inicio (sin solapes, el orden es único). */
export function ordenar(actividades) {
  return [...actividades].sort((a, b) => minutosDe(a.inicio) - minutosDe(b.inicio) || minutosDe(a.fin) - minutosDe(b.fin));
}

export function normalizarTracker(t) {
  const dias = {};
  const origen = t && typeof t === 'object' && t.dias && typeof t.dias === 'object' && !Array.isArray(t.dias) ? t.dias : {};
  for (const [fecha, lista] of Object.entries(origen)) {
    if (!fechaValida(fecha) || !Array.isArray(lista)) continue;
    const vistos = new Set();
    const sanas = lista.map(normalizarActividad).filter((a) => a && !vistos.has(a.id) && vistos.add(a.id));
    dias[fecha] = ordenar(sanas);
  }
  return { version: VERSION_TRACKER, dias };
}

/* 🔒 SEPARADO DE PRODUCTIVIDAD Y DE LA IA (decisión de Josué, 2026-12-23): el Tracker vive en su
   propia clave de `app_data` (`tracker`), fuera de `productividad` y fuera de `currentState`, que es
   también el contexto de la IA. La 3.169.0 (sin publicar) lo guardaba en `productividad.tracker`:
   `separarTrackerDe` lo saca de ahí al cargar, y `migrarTracker` decide qué se queda. */
export const CLAVE_TRACKER = 'tracker';

const tieneDias = (t) => Object.keys(normalizarTracker(t).dias).length > 0;

/** Productividad sin el campo viejo, y lo que hubiera en él. */
export function separarTrackerDe(productividad) {
  if (!productividad || typeof productividad !== 'object' || !('tracker' in productividad)) {
    return { productividad, trackerViejo: null };
  }
  const { tracker: trackerViejo, ...resto } = productividad;
  return { productividad: resto, trackerViejo };
}

/**
 * Lo que vale al cargar: la clave propia si tiene algo; si no, lo que hubiera en Productividad.
 * `migrar` dice si hay que escribir la clave propia (una sola vez: luego ya tiene datos).
 */
export function migrarTracker(propio, viejo) {
  if (tieneDias(propio)) return { tracker: normalizarTracker(propio), migrar: false };
  if (tieneDias(viejo)) return { tracker: normalizarTracker(viejo), migrar: true };
  return { tracker: normalizarTracker(propio), migrar: false };
}

export const mananaDe = (hoy) => addDays(hoy, 1);

/** Las actividades de una fecha (siempre una lista). */
export function actividadesDe(tracker, fecha) {
  const lista = tracker && tracker.dias && tracker.dias[fecha];
  return Array.isArray(lista) ? lista : [];
}

/** Solo se guarda hoy y mañana: ni historial ni días más lejanos. */
export function podar(tracker, hoy) {
  const n = normalizarTracker(tracker);
  const dias = {};
  for (const f of [hoy, mananaDe(hoy)]) if (n.dias[f] && n.dias[f].length) dias[f] = n.dias[f];
  return { version: VERSION_TRACKER, dias };
}

/* ── Validación (real: la ejecuta el guardado, la pantalla solo la enseña) ── */

/**
 * Los fallos de UNA actividad frente a las demás del día.
 * Dos que se tocan (10:00–11:00 y 11:00–12:00) NO se solapan; los huecos valen.
 * @returns {{ nombre?: string, inicio?: string, fin?: string, solape?: string }}
 */
export function erroresDeActividad(candidata, otras = []) {
  const e = {};
  if (!candidata || !String(candidata.nombre || '').trim()) e.nombre = 'Ponle un nombre.';
  const ini = minutosDe(candidata && candidata.inicio);
  const fin = minutosDe(candidata && candidata.fin);
  if (ini === null) e.inicio = 'Elige la hora de inicio.';
  if (fin === null) e.fin = 'Elige la hora de fin.';
  if (ini !== null && fin !== null && ini >= fin) e.fin = 'El fin tiene que ser después del inicio.';
  if (!e.inicio && !e.fin) {
    const choque = otras.find((o) => o.id !== candidata.id && minutosDe(o.inicio) < fin && ini < minutosDe(o.fin));
    if (choque) e.solape = `Se solapa con «${choque.nombre || 'otra actividad'}» (${choque.inicio}–${choque.fin}).`;
  }
  return e;
}

/** La lista entera: `[]` si se puede guardar. */
export function erroresDelDia(actividades) {
  const lista = Array.isArray(actividades) ? actividades : [];
  const fallos = [];
  lista.forEach((a, i) => {
    const e = erroresDeActividad(a, lista.slice(0, i));
    if (Object.keys(e).length) fallos.push({ id: a && a.id, errores: e });
  });
  return fallos;
}

/** Inicio propuesto de la siguiente: el fin de la última (editable). La primera, manual. */
export function inicioPropuesto(actividades) {
  const lista = ordenar((actividades || []).filter((a) => horaValida(a && a.fin)));
  return lista.length ? lista[lista.length - 1].fin : '';
}

export function crearActividad({ nombre = '', inicio = '', fin = '', prioridad = PRIORIDAD_POR_DEFECTO, notas = '' } = {}) {
  return { id: uid(), nombre, inicio, fin, prioridad, notas, estado: null };
}

/**
 * Guarda la lista de un día. Devuelve el tracker nuevo, o `null` si no se puede:
 * la fecha no es hoy ni mañana, o la lista no pasa la validación.
 */
export function conActividades(tracker, fecha, actividades, hoy) {
  if (fecha !== hoy && fecha !== mananaDe(hoy)) return null;
  const limpias = (actividades || []).map((a) => normalizarActividad({ ...a, nombre: String(a.nombre || '').trim(), notas: String(a.notas || '').trim() }));
  if (limpias.some((a) => !a)) return null;
  if (erroresDelDia(limpias).length) return null;
  const base = podar(tracker, hoy);
  const dias = { ...base.dias };
  if (limpias.length) dias[fecha] = ordenar(limpias); else delete dias[fecha];
  return { version: VERSION_TRACKER, dias };
}

/** Cambia el estado de una actividad (cualquier estado a cualquier otro, cuando sea). */
export function marcar(tracker, fecha, id, estado, hoy) {
  if (fecha !== hoy && fecha !== mananaDe(hoy)) return null;
  const nuevo = ESTADOS_VALIDOS.has(estado) ? estado : null;
  const base = podar(tracker, hoy);
  const lista = actividadesDe(base, fecha);
  if (!lista.some((a) => a.id === id)) return null;
  return { version: VERSION_TRACKER, dias: { ...base.dias, [fecha]: lista.map((a) => (a.id === id ? { ...a, estado: nuevo } : a)) } };
}

/** Pulsar ✓ o ✗: la marca que ya estaba se quita (vuelve a sin evaluar). */
export const siguienteEstado = (actual, pulsado) => (actual === pulsado ? null : pulsado);

/** La barra: un segmento por actividad, por estado, nunca por la hora. */
export function progreso(actividades) {
  const lista = Array.isArray(actividades) ? actividades : [];
  const hechas = lista.filter((a) => a.estado === 'hecha').length;
  const noHechas = lista.filter((a) => a.estado === 'no_hecha').length;
  return {
    total: lista.length,
    hechas,
    noHechas,
    pendientes: lista.length - hechas - noHechas,
    segmentos: lista.map((a) => ({ id: a.id, estado: ESTADOS_VALIDOS.has(a.estado) ? a.estado : null })),
  };
}
