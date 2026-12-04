/* ===========================================================================
   🗂 HORARIOS · FASE 3 · PASO 4 — LAS ACCIONES DE GESTIÓN DE «MIS HORARIOS»
   ===========================================================================

   Encargo de Josué del 2026-11-29: Activar, Desactivar, Archivar, Recuperar y Duplicar (`docs/20` §7.3 y §10.3, `docs/03`
   C-92). Cada una es una función PURA: recibe el estado del horario y devuelve el siguiente, o el MISMO que recibió si
   no se puede hacer. **No escribe nada**: no guarda, no llama a la red y no cambia lo que recibe. Escribirlo es cosa del
   camino de siempre del horario (`snapshotAndSave({ horarioTop })` de `App.jsx` → `guardarHorario` → el escritor
   protegido, DEP-35), que es por donde entra también cada cambio del editor. Aquí no hay otro camino de escritura.

   🚨 **NADA SE DECIDE DOS VECES.** Qué acción vale en cada estado lo dice `accionesDeEstado` (`estadosHorario.js`,
   paso 1): una acción que no está en la principal ni en el `⋯` de ese estado se rechaza (`no_permitida`). Así no se
   puede editar, activar ni archivar otra vez un horario archivado, ni activar uno que ya lo está, aunque una pantalla
   vieja lo pidiera. Las coincidencias al activar son las del paso 2 (`activarHorarioComprobado`, N-1): aquí no hay
   detector propio.

   · **Activar** (desactivado → activo): N-1 de `activarHorario.js`. Si introduce coincidencias nuevas —con otro horario o
     dentro del propio—, NO se activa (`coincide`) y se devuelve la comprobación para enseñarlas. No hay «activar
     igualmente» (`docs/20` §10.1, C-92 punto 7).
   · **Desactivar** (activo → desactivado): `activo: false`. Se guarda entero (columnas, filas, clases, excepciones,
     fechas); `horarioVigente` ya no lo cuenta, así que sale de la agenda.
   · **Archivar** (activo o desactivado → archivado): `archivarHorario` de HT F4 (`activo: false`, `archivado: true`). El
     histórico se conserva entero.
   · **Recuperar** (archivado → **desactivado**): `activo: false`, `archivado: false`. NUNCA activo (`docs/20` §7.3, C-92
     punto 5): la agenda no cambia, así que no puede introducir ninguna coincidencia; la comprobación se hace cuando él lo
     active. ⚠️ No usa `archivarHorario(…, false)`, que lo devuelve activo (por eso cambian los «Restaurar» de Horario).
   · **Duplicar** (cualquier estado → una copia **desactivada**, sin fechas): `duplicarHorario` de HT F4, que ya da ids
     nuevos al horario, a sus columnas, a sus filas y a sus clases (y las clases apuntan a las columnas y filas de la
     copia). Las actividades se COMPARTEN (son las mismas asignaturas) y las excepciones NO se copian: es el modelo de
     siempre, y no se cambia. Lo único que se cambia de su resultado es el estado de la copia: `duplicarHorario` la deja
     archivada (GE F2), y C-92 punto 4 dice que los horarios nuevos, también los duplicados, nacen desactivados. El
     original no se toca.

   ⚠️ La fecha llega siempre como parámetro (`hoy`, `AAAA-MM-DD` local). Sin una fecha que existe no se decide nada.
   =========================================================================== */

import { normalizarHorarioObj } from './horario';
import { archivarHorario, duplicarHorario } from './horarioEstructura';
import { crearDesdePlantilla } from './horarioEditor';
import { estadoDeHorario, accionesDeEstado } from './estadosHorario';
import { activarHorarioComprobado, comprobarCambio } from './activarHorario';
import { impactoEliminarHorario, eliminarDeVerdad } from './misHorarios';
import { fechaValida as diaQueExiste } from './helpers';

/** Las acciones de gestión que existen. Editar no está: abre el editor de siempre, no cambia el estado. */
export const ACCIONES_DE_GESTION = Object.freeze(['activar', 'desactivar', 'archivar', 'recuperar', 'duplicar']);

/** Lo que se le dice a Josué cuando una acción no se hace (nunca un código). `coincide` se enseña con su lista. */
export const TEXTOS_RECHAZO = Object.freeze({
  datos: 'No se ha podido leer la fecha de hoy. No se ha cambiado nada.',
  accion_desconocida: 'Esa acción no existe. No se ha cambiado nada.',
  no_existe: 'Ese horario ya no está. No se ha cambiado nada.',
  no_permitida: 'Eso no se puede hacer con un horario en este estado. No se ha cambiado nada.',
  coincide: 'No se ha activado: coincidiría con otras actividades.',
});

const esObjeto = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

/** ¿Está esa acción entre las de ese estado (`accionesDeEstado`, principal o `⋯`)? */
export function accionPermitida(estadoId, accion) {
  const a = accionesDeEstado(estadoId);
  return !!a && [a.principal, ...a.menu].some((x) => x && x.id === accion);
}

/* Solo cambia esos campos de ESE horario, sobre lo que llegó (como `activarHorarioComprobado`): nada más se mueve. */
const conCampos = (estado, horarioId, campos) => ({
  ...estado,
  horarios: estado.horarios.map((h) => (esObjeto(h) && h.id === horarioId ? { ...h, ...campos } : h)),
});

/**
 * Aplica una acción de gestión a un horario.
 *
 *   { estado, aplicado, motivo, texto, comprobacion?, horario?, copiados?, estadoHorario? }
 *
 * · `aplicado: true` → `estado` es el siguiente; `motivo: ''`.
 * · `aplicado: false` → `estado` es EL MISMO objeto que llegó (sin tocar), `motivo` dice por qué
 *   (`datos`, `accion_desconocida`, `no_existe`, `no_permitida`, `coincide`) y `texto`, en palabras.
 * · Activar devuelve siempre su `comprobacion` (la de `comprobarActivacion`), aplicada o no.
 * · Duplicar devuelve la copia (`horario`) y cuántas clases se copiaron (`copiados`).
 */
export function aplicarAccionDeGestion(estado, horarioId, accion, { hoy, asignaturas = [] } = {}) {
  const rechazo = (motivo, extra = {}) => ({ estado, aplicado: false, motivo, texto: TEXTOS_RECHAZO[motivo] || TEXTOS_RECHAZO.no_permitida, ...extra });
  if (!ACCIONES_DE_GESTION.includes(accion)) return rechazo('accion_desconocida');
  if (!esObjeto(estado) || !diaQueExiste(hoy)) return rechazo('datos');
  if (typeof horarioId !== 'string' || !horarioId) return rechazo('no_existe');
  const lista = Array.isArray(estado.horarios) ? estado.horarios : [];
  const guardado = lista.find((h) => esObjeto(h) && h.id === horarioId);
  if (!guardado) return rechazo('no_existe');
  const actual = estadoDeHorario(guardado, hoy);
  if (!actual || !accionPermitida(actual.id, accion)) return rechazo('no_permitida', { estadoHorario: actual ? actual.id : null });

  const hecho = (siguiente, extra = {}) => ({ estado: siguiente, aplicado: true, motivo: '', texto: '', estadoHorario: actual.id, ...extra });
  switch (accion) {
    case 'activar': {
      const r = activarHorarioComprobado(estado, horarioId, { hoy, asignaturas });
      if (!r.aplicado) return rechazo(r.comprobacion && r.comprobacion.motivo === 'coincide' ? 'coincide' : 'no_permitida', { comprobacion: r.comprobacion, estadoHorario: actual.id });
      return hecho(r.estado, { comprobacion: r.comprobacion });
    }
    case 'desactivar':
      return hecho(conCampos(estado, horarioId, { activo: false }));
    case 'archivar':
      return hecho(archivarHorario(estado, horarioId, true));
    case 'recuperar':
      return hecho(conCampos(estado, horarioId, { activo: false, archivado: false }));
    case 'duplicar': {
      const nombre = normalizarHorarioObj(guardado).nombre;
      const r = duplicarHorario(estado, horarioId, { nombre: `${nombre} (copia)`, hoy });
      if (r.error || !r.horario) return rechazo('no_existe');
      const copia = { ...r.horario, activo: false, archivado: false };
      const siguiente = { ...r.estado, horarios: r.estado.horarios.map((h) => (h.id === copia.id ? copia : h)) };
      return hecho(siguiente, { horario: copia, copiados: r.copiados });
    }
    default:
      return rechazo('accion_desconocida');
  }
}

/* ===========================================================================
   🗂 PASO 5 — CREAR UN HORARIO NUEVO DESDE «MIS HORARIOS»
   ===========================================================================
   🚨 **No es una segunda creación.** Es `crearDesdePlantilla` (`horarioEditor.js`, HT F3), la MISMA que usa «Horario»
   (ids nuevos con `uid()` para el horario, sus columnas y sus filas; sin clases; el resto de horarios, intactos). Lo
   único que cambia de su resultado es el estado: C-92 punto 4 dice que los horarios nuevos nacen **desactivados**, así
   que no sale en la agenda ni puede coincidir con nada hasta que él lo active (y entonces pasa N-1). Ni un campo nuevo.
   Pura, como las demás: no escribe; escribirlo es del camino de siempre (`onCambiar` → escritor protegido). */
export function crearHorarioNuevo(estado, { nombre = '', tipo = 'escolar', plantillaId = 'colegio', hoy } = {}) {
  const rechazo = (motivo) => ({ estado, aplicado: false, motivo, texto: TEXTOS_RECHAZO[motivo] || TEXTOS_RECHAZO.no_permitida });
  if (!diaQueExiste(hoy)) return rechazo('datos');
  if (estado != null && !esObjeto(estado)) return rechazo('datos');
  const r = crearDesdePlantilla(estado || {}, { nombre, tipo, plantillaId, hoy });
  if (!r || !r.horario) return rechazo('datos');
  const horario = { ...r.horario, activo: false, archivado: false };
  const siguiente = { ...r.estado, horarios: r.estado.horarios.map((h) => (h.id === horario.id ? horario : h)) };
  return { estado: siguiente, aplicado: true, motivo: '', texto: '', horario };
}

/* ===========================================================================
   🗂 F4-6 — «COPIAR UNO DE MIS HORARIOS» EN EL PRIMER PASO DE «CREAR A MANO» (`docs/20` §8.2)
   ===========================================================================
   🚨 **No es una tercera creación.** Es `duplicarHorario` (HT F4), la misma que usa «Duplicar» de Mis horarios: ids
   nuevos, actividades compartidas, excepciones sin copiar. Lo que cambia es que él pone el nombre (vacío → «X
   (copia)», como Duplicar), y la copia nace **desactivada** y sin fechas (C-92 punto 4): no puede introducir ninguna
   coincidencia hasta que la active (y entonces pasa N-1). Se puede copiar uno de cualquier estado, también archivado
   (el curso pasado es el punto de partida típico del siguiente); el original no se toca. Pura: no escribe. */

/** Los horarios que se pueden copiar, con su nombre (lo que enseña el formulario). Datos raros, fuera. */
export function horariosParaCopiar(estado) {
  const lista = esObjeto(estado) && Array.isArray(estado.horarios) ? estado.horarios : [];
  return lista.filter((h) => esObjeto(h) && typeof h.id === 'string' && h.id)
    .map((h) => ({ id: h.id, nombre: normalizarHorarioObj(h).nombre || 'Horario' }));
}

export function crearCopiaDeHorario(estado, { horarioId, nombre = '', hoy } = {}) {
  const rechazo = (motivo) => ({ estado, aplicado: false, motivo, texto: TEXTOS_RECHAZO[motivo] || TEXTOS_RECHAZO.no_permitida });
  if (!esObjeto(estado) || !diaQueExiste(hoy)) return rechazo('datos');
  const guardado = (Array.isArray(estado.horarios) ? estado.horarios : []).find((h) => esObjeto(h) && h.id === horarioId);
  if (typeof horarioId !== 'string' || !horarioId || !guardado) return rechazo('no_existe');
  const limpio = String(nombre || '').trim();
  const r = duplicarHorario(estado, horarioId, { nombre: limpio || `${normalizarHorarioObj(guardado).nombre} (copia)`, hoy });
  if (r.error || !r.horario) return rechazo('no_existe');
  const horario = { ...r.horario, activo: false, archivado: false };
  const siguiente = { ...r.estado, horarios: r.estado.horarios.map((h) => (h.id === horario.id ? horario : h)) };
  return { estado: siguiente, aplicado: true, motivo: '', texto: '', horario, copiados: r.copiados };
}

/** Lo que se le dice cuando la acción se ha hecho (`docs/20`: lo que pasa, en una frase, sin palabras técnicas). */
export function textoDeHecho(accion, nombre, { copia = '' } = {}) {
  switch (accion) {
    case 'activar': return `«${nombre}» está activo.`;
    case 'desactivar': return `«${nombre}» se ha desactivado: ya no sale en tu agenda. Se guarda entero.`;
    case 'archivar': return `«${nombre}» se ha archivado: ya no sale en tu agenda.`;
    case 'recuperar': return `«${nombre}» se ha recuperado desactivado. Actívalo cuando quieras que salga en tu agenda.`;
    case 'duplicar': return `Se ha creado «${copia}», desactivado.`;
    case 'crear': return `Se ha creado «${nombre}», desactivado: no sale en tu agenda hasta que lo actives.`;
    case 'cambiar_nombre_y_fechas': return `«${nombre}» se ha actualizado.`;
    case 'eliminar': return `«${nombre}» se ha eliminado.`;
    default: return '';
  }
}

/* ===========================================================================
   🗂 Horarios · Fase 3 · funciones finales (2026-11-30) — «CAMBIAR NOMBRE Y FECHAS» Y «ELIMINAR» DESDE MIS HORARIOS
   ===========================================================================
   Encargo de Josué del 2026-11-30 (`docs/20` §7.3). Puras, como las demás: no guardan; el estado que devuelven lo
   escribe el camino de siempre (`onCambiar` → `snapshotAndSave` → escritor protegido, DEP-35), que además pasa la red
   de N-1 de `App.jsx`. Qué estado admite cada una lo dice `accionesDeEstado` (paso 1): «Cambiar nombre y fechas» en
   activos y desactivados (un archivado no: primero se recupera), «Eliminar» en todos.

   · **Nombre:** sin espacios a los lados y no vacío. Solo cambia `nombre`; el id, las clases y lo demás, igual.
   · **Fechas** (`desde`, `hasta`, opcionales): o vacías o un día que EXISTE (`fechaValida` de `helpers.js`, no solo la
     forma). Una fecha imposible («2026-13-40») se rechaza y se dice cuál; un `hasta` anterior al `desde`, también. Así
     ningún camino de la pantalla puede volver a guardar una fecha que no existe, y una que ya estuviera guardada así se
     corrige aquí (el formulario la enseña como lo que es: una fecha que no existe).
   · 🛡 **N-1:** cambiar las fechas de un horario activo cambia la agenda (entra en días en los que no estaba). Se pasa la
     MISMA `comprobarCambio` que cualquier otro cambio: si mete coincidencias nuevas o agrava alguna, no se cambia nada
     y se devuelve la comprobación para decir con qué coincidiría. Cambiar solo el nombre no cambia la agenda: no se
     bloquea nunca por eso.
   · **Eliminar** es el de hoy (C-92 punto 2: permanente, sin papelera, que sigue aplazada hasta E1-P):
     `eliminarDeVerdad` (que sin `confirmado` no borra nada) y la frase de `impactoEliminarHorario`, las mismas que usa
     el editor. Solo se va ESE horario, con sus clases y sus excepciones; las actividades se quedan.
   =========================================================================== */

export const TEXTOS_NOMBRE_Y_FECHAS = Object.freeze({
  nombre_vacio: 'Ponle un nombre. No se ha cambiado nada.',
  fecha_imposible: (campo, valor) => `La fecha de ${campo} «${valor}» no existe. No se ha cambiado nada.`,
  rango: 'La fecha de fin es anterior a la de inicio. No se ha cambiado nada.',
  sin_cambios: 'No has cambiado nada.',
  coincide: 'No se ha cambiado: con esas fechas coincidiría con otras actividades.',
  sin_confirmacion: 'Falta confirmar. No se ha eliminado nada.',
});

/** La fecha guardada, para el formulario: la que existe tal cual; la que no, aparte (para decir que no existe). */
export function fechaParaFormulario(valor) {
  const v = typeof valor === 'string' ? valor : '';
  return diaQueExiste(v) ? { valor: v, imposible: '' } : { valor: '', imposible: v };
}

/**
 * Cambia el nombre y las fechas de un horario.
 *
 *   { estado, aplicado, motivo, texto, comprobacion?, horario? }
 *
 * `motivo`: `datos`, `no_existe`, `no_permitida`, `nombre_vacio`, `fecha_imposible`, `rango`, `sin_cambios`, `coincide`.
 * Si no se aplica, `estado` es EL MISMO objeto que llegó.
 */
export function cambiarNombreYFechas(estado, horarioId, { nombre = '', desde = '', hasta = '' } = {}, { hoy, asignaturas = [] } = {}) {
  const rechazo = (motivo, extra = {}) => ({ estado, aplicado: false, motivo, texto: TEXTOS_NOMBRE_Y_FECHAS[motivo] || TEXTOS_RECHAZO[motivo] || TEXTOS_RECHAZO.no_permitida, ...extra });
  if (!esObjeto(estado) || !diaQueExiste(hoy)) return rechazo('datos');
  if (typeof horarioId !== 'string' || !horarioId) return rechazo('no_existe');
  const lista = Array.isArray(estado.horarios) ? estado.horarios : [];
  const guardado = lista.find((h) => esObjeto(h) && h.id === horarioId);
  if (!guardado) return rechazo('no_existe');
  if (!accionPermitida(estadoDeHorario(guardado, hoy).id, 'cambiar_nombre_y_fechas')) return rechazo('no_permitida');

  const n = typeof nombre === 'string' ? nombre.trim() : '';
  if (!n) return rechazo('nombre_vacio');
  const d = typeof desde === 'string' ? desde.trim() : '';
  const h = typeof hasta === 'string' ? hasta.trim() : '';
  if (d && !diaQueExiste(d)) return rechazo('fecha_imposible', { texto: TEXTOS_NOMBRE_Y_FECHAS.fecha_imposible('inicio', d) });
  if (h && !diaQueExiste(h)) return rechazo('fecha_imposible', { texto: TEXTOS_NOMBRE_Y_FECHAS.fecha_imposible('fin', h) });
  if (d && h && h < d) return rechazo('rango');
  if (n === guardado.nombre && d === (guardado.desde || '') && h === (guardado.hasta || '')) return rechazo('sin_cambios');

  const siguiente = conCampos(estado, horarioId, { nombre: n, desde: d, hasta: h });
  /* 🛡 N-1: la misma comprobación de cualquier cambio. Sin poder comprobar, NO. */
  const comprobacion = comprobarCambio(estado, siguiente, { hoy, asignaturas });
  if (!comprobacion) return rechazo('datos');
  if (!comprobacion.puedeGuardar) return rechazo('coincide', { comprobacion });
  return { estado: siguiente, aplicado: true, motivo: '', texto: '', horario: siguiente.horarios.find((x) => esObjeto(x) && x.id === horarioId) };
}

/** Lo que se va a eliminar, para la confirmación (`impactoEliminarHorario`, la del editor). `null` si no existe. */
export function impactoDeEliminar(estado, horarioId) {
  return esObjeto(estado) && typeof horarioId === 'string' && horarioId ? impactoEliminarHorario(estado, horarioId) : null;
}

/**
 * Elimina un horario desde Mis horarios. Sin `confirmado: true` no elimina nada.
 *
 *   { estado, aplicado, motivo, texto, horario? }   (`horario`: el que se ha ido, para decirlo)
 *
 * `motivo`: `datos`, `no_existe`, `no_permitida`, `sin_confirmacion`. Si no se aplica, `estado` es el mismo que llegó.
 */
export function eliminarDesdeMisHorarios(estado, horarioId, { confirmado = false, hoy } = {}) {
  const rechazo = (motivo) => ({ estado, aplicado: false, motivo, texto: TEXTOS_NOMBRE_Y_FECHAS[motivo] || TEXTOS_RECHAZO[motivo] || TEXTOS_RECHAZO.no_permitida });
  if (!esObjeto(estado) || !diaQueExiste(hoy)) return rechazo('datos');
  if (typeof horarioId !== 'string' || !horarioId) return rechazo('no_existe');
  const lista = Array.isArray(estado.horarios) ? estado.horarios : [];
  const guardado = lista.find((h) => esObjeto(h) && h.id === horarioId);
  if (!guardado) return rechazo('no_existe');
  if (!accionPermitida(estadoDeHorario(guardado, hoy).id, 'eliminar')) return rechazo('no_permitida');
  if (confirmado !== true) return rechazo('sin_confirmacion');
  const siguiente = eliminarDeVerdad(estado, horarioId, { confirmado: true });
  return { estado: siguiente, aplicado: true, motivo: '', texto: '', horario: normalizarHorarioObj(guardado) };
}
