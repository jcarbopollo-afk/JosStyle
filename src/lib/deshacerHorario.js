/* ===========================================================================
   🛡 Horarios · Fase 3 — DESHACER TAMBIÉN PASA N-1, Y PUEDE SER PARCIAL (2026-11-30)
   ===========================================================================
   Encargo de Josué del 2026-11-30. La corrección B-1 a B-4 dejó Deshacer fuera de N-1 «porque devuelve estados que ya
   existieron». Josué no lo acepta: desde que se guardó la foto de un paso, otros horarios han podido cambiar, y una
   coincidencia que entonces no existía puede aparecer al deshacer. La decisión es vinculante:
     · si todo se puede deshacer, se deshace entero (caso A);
     · si solo una parte, se deshace ESA parte y la otra se queda como está, se dice qué se ha deshecho y qué no, y
       el paso SIGUE en Deshacer para volver a intentarlo (caso B);
     · si nada, no se toca nada, se dice por qué y el paso sigue (caso C).
   Sin excepción para Deshacer: es la MISMA comprobación de cualquier cambio (`comprobarCambio`, `activarHorario.js`), la
   agenda entera de ahora contra la que quedaría, de hoy en adelante.

   **Las partes (unidades) de un paso.** Un paso guarda la foto de `horarioTop` de ANTES; deshacerlo es volver de lo de
   ahora a esa foto. Se separa por HORARIO, que es la unidad mínima coherente: un horario con sus clases y sus
   excepciones. Una clase sin su horario, o una excepción sin su clase, no tiene sentido, así que nunca se separan. Si una
   clase cambió de horario en el paso, los dos horarios van juntos (una sola unidad). Lo demás de `horarioTop` que no es
   de un horario (avisos, mochila, lo completado, materiales…) es otra unidad, «el resto». Las actividades (asignaturas)
   son de todos los horarios: vuelven a como estaban en la foto, pero NUNCA se quita una que siga usando una clase que se
   queda (sin eso, deshacer a medias dejaría clases apuntando a una actividad que no existe).

   **Cómo se decide.** Primero, el paso entero: si pasa N-1, es el caso A y el resultado es la foto TAL CUAL (lo de
   siempre). Si no, unidad a unidad, en un orden fijo (por id): cada una se acepta solo si lo acumulado hasta ella, contra
   lo de AHORA, sigue pasando N-1. Así lo que se escribe al final siempre pasa N-1, contado entero, no a trozos.

   **No escribe nada.** Devuelve el estado que quedaría; escribirlo es cosa del escritor protegido (`App.jsx`).
   =========================================================================== */

import { comprobarCambio } from './activarHorario';

const esObjeto = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const lista = (x) => (Array.isArray(x) ? x : []);
const PROPIAS = new Set(['horarios', 'bloques', 'excepciones', 'actividades']);
const RESTO = '\u0000resto';

/* Las claves de horario de cada elemento, en los dos estados (una clase o una excepción puede estar en uno solo). */
function horarioDeExcepcion(x, bloquesA, bloquesB) {
  if (x.horarioId) return x.horarioId;
  const b = (x.bloqueId && (bloquesA.get(x.bloqueId) || bloquesB.get(x.bloqueId))) || null;
  return b && b.horarioId ? b.horarioId : '';
}

/** Las unidades en que se puede partir volver de `actual` a `anterior`: `[{ clave, horarios: [ids], nombre }]`, solo las
 *  que cambian, en orden fijo. «El resto» va al final. */
export function unidadesDeDeshacer(actual, anterior) {
  const a = esObjeto(actual) ? actual : {};
  const b = esObjeto(anterior) ? anterior : {};
  const bloquesA = new Map(lista(a.bloques).filter(esObjeto).map((x) => [x.id, x]));
  const bloquesB = new Map(lista(b.bloques).filter(esObjeto).map((x) => [x.id, x]));
  /* Unión de horarios que deben ir juntos (una clase que se cambió de horario). */
  const padre = new Map();
  const raiz = (k) => { if (!padre.has(k)) padre.set(k, k); let r = k; while (padre.get(r) !== r) r = padre.get(r); padre.set(k, r); return r; };
  const unir = (x, y) => { const rx = raiz(x); const ry = raiz(y); if (rx !== ry) padre.set(rx > ry ? rx : ry, rx > ry ? ry : rx); };
  for (const h of [...lista(a.horarios), ...lista(b.horarios)]) if (esObjeto(h)) raiz(h.id || '');
  for (const id of new Set([...bloquesA.keys(), ...bloquesB.keys()])) {
    const x = bloquesA.get(id); const y = bloquesB.get(id);
    const kx = x ? x.horarioId || '' : null; const ky = y ? y.horarioId || '' : null;
    if (kx !== null) raiz(kx); if (ky !== null) raiz(ky);
    if (kx !== null && ky !== null) unir(kx, ky);
  }
  for (const x of [...lista(a.excepciones), ...lista(b.excepciones)]) if (esObjeto(x)) raiz(horarioDeExcepcion(x, bloquesA, bloquesB));

  const grupos = new Map();
  for (const k of padre.keys()) { const r = raiz(k); grupos.set(r, [...(grupos.get(r) || []), k]); }
  const nombreDe = (id) => {
    const h = lista(a.horarios).find((x) => esObjeto(x) && x.id === id) || lista(b.horarios).find((x) => esObjeto(x) && x.id === id);
    return h && h.nombre ? h.nombre : '';
  };
  const unidades = [];
  for (const [r, ids] of [...grupos.entries()].sort(([x], [y]) => (x < y ? -1 : x > y ? 1 : 0))) {
    const u = { clave: r, horarios: ids.sort(), nombre: ids.map(nombreDe).filter(Boolean).join(' y ') };
    if (JSON.stringify(partesDe(a, u, bloquesA, bloquesB)) !== JSON.stringify(partesDe(b, u, bloquesA, bloquesB))) unidades.push(u);
  }
  const resto = { clave: RESTO, horarios: [], nombre: '', resto: true };
  if (JSON.stringify(restoDe(a)) !== JSON.stringify(restoDe(b))) unidades.push(resto);
  return unidades;
}

/* Lo de una unidad en un estado: sus horarios, sus clases y sus excepciones (en el orden en que estén). */
function partesDe(e, u, bloquesA, bloquesB) {
  const ids = new Set(u.horarios);
  return {
    horarios: lista(e.horarios).filter((h) => esObjeto(h) && ids.has(h.id || '')),
    bloques: lista(e.bloques).filter((x) => esObjeto(x) && ids.has(x.horarioId || '')),
    excepciones: lista(e.excepciones).filter((x) => esObjeto(x) && ids.has(horarioDeExcepcion(x, bloquesA, bloquesB))),
  };
}
const restoDe = (e) => Object.fromEntries(Object.keys(e).filter((k) => !PROPIAS.has(k)).sort().map((k) => [k, e[k]]));

/** `actual` con las unidades dadas devueltas a como estaban en `anterior`. Lo demás, como está ahora. */
export function componerDeshacer(actual, anterior, unidades) {
  const a = esObjeto(actual) ? actual : {};
  const b = esObjeto(anterior) ? anterior : {};
  const bloquesA = new Map(lista(a.bloques).filter(esObjeto).map((x) => [x.id, x]));
  const bloquesB = new Map(lista(b.bloques).filter(esObjeto).map((x) => [x.id, x]));
  const ids = new Set(unidades.flatMap((u) => u.horarios));
  const conResto = unidades.some((u) => u.resto);
  const dentro = (x) => ids.has(x.horarioId || '');
  const excDentro = (x) => ids.has(horarioDeExcepcion(x, bloquesA, bloquesB));
  /* Horarios: en el orden de ahora, cambiando los de la unidad por los de antes; los que solo estaban antes, al final. */
  const deAntes = new Map(lista(b.horarios).filter((h) => esObjeto(h) && ids.has(h.id || '')).map((h) => [h.id || '', h]));
  const horarios = [];
  for (const h of lista(a.horarios)) {
    if (!esObjeto(h) || !ids.has(h.id || '')) { horarios.push(h); continue; }
    if (deAntes.has(h.id || '')) { horarios.push(deAntes.get(h.id || '')); deAntes.delete(h.id || ''); }
  }
  horarios.push(...deAntes.values());
  const bloques = [...lista(a.bloques).filter((x) => !(esObjeto(x) && dentro(x))), ...lista(b.bloques).filter((x) => esObjeto(x) && dentro(x))];
  const excepciones = [...lista(a.excepciones).filter((x) => !(esObjeto(x) && excDentro(x))), ...lista(b.excepciones).filter((x) => esObjeto(x) && excDentro(x))];
  /* Actividades: como en la foto, más las de ahora que siga usando algo que se queda. */
  const usadas = new Set([
    ...bloques.filter(esObjeto).map((x) => x.actividadId).filter(Boolean),
    ...excepciones.filter(esObjeto).map((x) => x.cambios && x.cambios.actividadId).filter(Boolean),
  ]);
  const enLaFoto = new Set(lista(b.actividades).filter(esObjeto).map((x) => x.id));
  const actividades = [...lista(b.actividades), ...lista(a.actividades).filter((x) => esObjeto(x) && !enLaFoto.has(x.id) && usadas.has(x.id))];
  const resto = conResto ? restoDe(b) : restoDe(a);
  const salida = { ...resto, horarios, bloques, excepciones, actividades };
  /* Una clave de «el resto» que solo estaba ahora y se deshace, desaparece (como en la foto). */
  return salida;
}

/**
 * El plan de Deshacer el horario de un paso: de `actual` (lo de ahora) a `anterior` (la foto del paso).
 *
 *   { tipo, estado, aplicadas, rechazadas, comprobacion }
 *   · tipo 'completo'  → `estado` ES `anterior` (la foto, tal cual): se deshace entero, como siempre.
 *   · tipo 'parcial'   → `estado` = lo de ahora con las unidades `aplicadas` devueltas; las `rechazadas` (cada una con
 *                        su `comprobacion` de N-1) se quedan como están. El paso NO se quita de Deshacer.
 *   · tipo 'nada'      → `estado` ES `actual`: no se cambia nada; el paso tampoco se quita.
 *   · tipo 'sin_cambios' → el horario ya es como la foto (nada que deshacer en él).
 *   · tipo 'sin_comprobar' → no se puede comprobar (datos que no son objetos, o un `hoy` que no existe): como 'nada'.
 */
export function planDeshacerHorario(actual, anterior, { hoy, asignaturas = [] } = {}) {
  const base = { estado: actual, aplicadas: [], rechazadas: [], comprobacion: null };
  if (!esObjeto(actual) || !esObjeto(anterior)) return { ...base, tipo: 'sin_comprobar' };
  const total = comprobarCambio(actual, anterior, { hoy, asignaturas });
  if (!total) return { ...base, tipo: 'sin_comprobar' };
  const unidades = unidadesDeDeshacer(actual, anterior);
  if (total.puedeGuardar) return { ...base, tipo: unidades.length ? 'completo' : 'sin_cambios', estado: anterior, aplicadas: unidades, comprobacion: total };
  const aplicadas = []; const rechazadas = [];
  let estado = actual;
  for (const u of unidades) {
    const prueba = componerDeshacer(actual, anterior, [...aplicadas, u]);
    const c = comprobarCambio(actual, prueba, { hoy, asignaturas });
    if (c && c.puedeGuardar) { aplicadas.push(u); estado = prueba; } else rechazadas.push({ ...u, comprobacion: c });
  }
  if (!aplicadas.length) return { ...base, tipo: 'nada', rechazadas, comprobacion: total };
  return { ...base, tipo: 'parcial', estado, aplicadas, rechazadas, comprobacion: total };
}

const nombreDeUnidad = (u) => (u.resto ? 'otros datos de tu horario' : u.nombre ? `«${u.nombre}»` : 'una parte de tu horario');
const enumerar = (xs) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs[xs.length - 1]}`);

/** El aviso de un Deshacer que no ha sido entero (`docs/20` §10.1: qué coincide, de qué horario y cuándo). */
export function avisoDeDeshacer(plan) {
  if (!plan || (plan.tipo !== 'parcial' && plan.tipo !== 'nada' && plan.tipo !== 'sin_comprobar')) return null;
  const linea = (u) => (u.comprobacion && u.comprobacion.lineas && u.comprobacion.lineas.length ? `: coincidiría con ${u.comprobacion.lineas[0]}` : '');
  const no = plan.rechazadas.map((u) => `${nombreDeUnidad(u)}${linea(u)}`);
  if (plan.tipo === 'sin_comprobar') {
    return { texto: 'No se ha deshecho: no se ha podido comprobar si coincidiría con algo. No se ha tocado nada.', deshacer: false, error: true, segundos: 8 };
  }
  if (plan.tipo === 'nada') {
    return {
      texto: `No se ha deshecho ${no.length ? enumerar(no) : 'tu último cambio: volvería a crear una coincidencia'}. No se ha tocado nada; sigue en Deshacer para cuando lo resuelvas.`,
      deshacer: false, error: true, segundos: 10,
    };
  }
  const si = plan.aplicadas.map(nombreDeUnidad);
  return {
    texto: `Deshecho a medias: ${enumerar(si)}, sí. No se ha deshecho ${enumerar(no)}; eso sigue como estaba y sigue en Deshacer.`,
    deshacer: false, error: true, segundos: 10,
  };
}

/** El aviso de una operación protegida que no se deshace por N-1 (es una sola unidad: el horario y Estudios juntos). */
export function avisoDeOperacionNoDeshecha(comprobacion) {
  const l = comprobacion && comprobacion.lineas && comprobacion.lineas.length ? `: coincidiría con ${comprobacion.lineas[0]}` : '';
  return {
    texto: `No se ha deshecho${l}. No se ha tocado nada; sigue en Deshacer para cuando lo resuelvas.`,
    deshacer: false, error: true, segundos: 10,
  };
}
