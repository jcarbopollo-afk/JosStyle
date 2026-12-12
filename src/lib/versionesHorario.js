/* ===========================================================================
   🕰 HORARIOS · FASE 3 · PASO 8 — LAS VERSIONES DE UN HORARIO (MANUALES) Y RECUPERAR UNA
   ===========================================================================

   Encargo de Josué del 2026-11-29 (`docs/20` §7.3 y §11.4, `docs/19` §6.5 y §18.7, `docs/03` C-92 puntos 1 y 3).
   Lo que decide qué es una versión de un horario, qué contiene, cuál es igual a otra y qué estado sale al recuperarla.
   **Puro** (salvo la huella, que es asíncrona porque usa `crypto.subtle`): no guarda, no llama a la red y no cambia lo
   que recibe.

   🚨 **NO ES UN SEGUNDO ALMACÉN.** Las versiones viven en el historial que ya existe (`historialVersiones.js`, DEP-31:
   una fila `horarioVersiones:<aparato>` por aparato, escritura condicional, nada pendiente en el aparato). Aquí no se
   escribe nada: crear una versión es `crearVersion` de ese escritor, y el horario recuperado lo escribe el escritor
   protegido de `horarioTop` (DEP-35), por el `onCambiar` de siempre.

   🚨 **Cuatro cosas distintas que no se mezclan:**
     · una **versión** (esto): la foto de UN horario, con su contenido, en el historial;
     · una **copia automática** (`motivo` `restauracion`): la versión que se guarda sola antes de recuperar otra;
     · una **copia de conflicto** (`motivo` `conflicto`, E1): el `horarioTop` entero de un cambio que chocó. No es de un
       horario, así que aquí no sale (su contenido no tiene `formato` ni `horario`);
     · los **borradores** (`horarioBorradores`, entrega B) y la **papelera** (aplazada hasta E1-P): no se usan aquí.

   El CONTENIDO de una versión (formato 1, el que leerá la entrega B):
     { formato: 1, horario, bloques, excepciones, actividadesUsadas }
       · `horario`: el objeto del horario tal como está guardado (con sus columnas y franjas);
       · `bloques`: los suyos (`bloque.horarioId === horario.id`);
       · `excepciones`: las suyas (las que lo nombran o nombran uno de sus bloques); un día libre que no nombra ningún
         horario es de todos y no entra;
       · `actividadesUsadas`: las actividades que esos bloques y excepciones usan, para poder rehacerlas si se borraron.
   Se copia lo guardado TAL CUAL (también lo que esta versión de la app no conoce, Entrega A).
   =========================================================================== */

import { fechaValida as diaQueExiste } from './helpers';
import { normalizarHorarioTop, normalizarHorarioObj, nombreDeActividad, DIAS_SEMANA, minutosDe } from './horario';
import { estadoDeHorario } from './estadosHorario';
import { comprobarCambio } from './activarHorario';
import { textoCanonico, huellaDeHorario } from './guardiaHorario';

export const FORMATO_CONTENIDO_VERSION = 1;

const esObjeto = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const lista = (x) => (Array.isArray(x) ? x : []);
const copiar = (v) => JSON.parse(JSON.stringify(v));
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

/* ── 1 · EL CONTENIDO DE UNA VERSIÓN ─────────────────────────────────────── */

/** Lo que es de un horario dentro de `horarioTop`: el horario, sus bloques, sus excepciones y las actividades que usan. */
export function partesDelHorario(estado, horarioId) {
  const horario = lista(estado.horarios).find((h) => esObjeto(h) && h.id === horarioId) || null;
  const bloques = lista(estado.bloques).filter((b) => esObjeto(b) && b.horarioId === horarioId);
  const idsBloques = new Set(bloques.map((b) => b.id).filter(Boolean));
  const excepciones = lista(estado.excepciones)
    .filter((x) => esObjeto(x) && (x.horarioId === horarioId || (x.bloqueId && idsBloques.has(x.bloqueId))));
  return { horario, bloques, excepciones, idsBloques };
}

/**
 * La foto de un horario para guardarla como versión, o `null` si no hay un horario con ese id.
 * Lee lo GUARDADO (`horarioTop` tal cual): quien la llame tiene que asegurarse de que es lo confirmado en la cuenta.
 */
export function contenidoDeVersion(estado, horarioId) {
  if (!esObjeto(estado) || typeof horarioId !== 'string' || !horarioId) return null;
  const { horario, bloques, excepciones } = partesDelHorario(estado, horarioId);
  if (!horario) return null;
  const usadas = new Set();
  for (const b of bloques) if (b.actividadId) usadas.add(b.actividadId);
  for (const x of excepciones) if (esObjeto(x.cambios) && x.cambios.actividadId) usadas.add(x.cambios.actividadId);
  const actividadesUsadas = lista(estado.actividades).filter((a) => esObjeto(a) && usadas.has(a.id));
  return copiar({ formato: FORMATO_CONTENIDO_VERSION, horario, bloques, excepciones, actividadesUsadas });
}

/** ¿Es el contenido de una versión de un horario que esta copia de la app entiende? */
export function contenidoLegible(contenido) {
  return esObjeto(contenido) && contenido.formato === FORMATO_CONTENIDO_VERSION && esObjeto(contenido.horario)
    && typeof contenido.horario.id === 'string' && !!contenido.horario.id
    && Array.isArray(contenido.bloques) && Array.isArray(contenido.excepciones) && Array.isArray(contenido.actividadesUsadas)
    && contenido.bloques.every((b) => esObjeto(b) && b.horarioId === contenido.horario.id);
}

/** El texto con el que se compara si dos contenidos son el mismo (claves ordenadas). */
export const textoDelContenido = (contenido) => textoCanonico(contenido);

/** La huella (SHA-256 del texto canónico): reconoce una versión idéntica. Sin `crypto.subtle`, `null`. */
export const huellaDeContenido = (contenido, crypto = globalThis.crypto) => huellaDeHorario(contenido, true, crypto);

/** Lo que se cuenta de una versión, para reconocerla sin abrir su contenido. */
export function resumenDeContenido(contenido, extra = {}) {
  return {
    horarioId: contenido.horario.id,
    horarioNombre: normalizarHorarioObj(contenido.horario).nombre,
    clases: contenido.bloques.length,
    excepciones: contenido.excepciones.length,
    ...extra,
  };
}

/** «Versión del 29 de noviembre» (`docs/20` §7.3). Sin una fecha que existe, «Versión». */
export function nombrePropuesto(hoy) {
  if (!diaQueExiste(hoy)) return 'Versión';
  const [, m, d] = hoy.split('-').map(Number);
  return `Versión del ${d} de ${MESES[m - 1]}`;
}

/* ── 2 · LAS VERSIONES DE UN HORARIO, EN LA VISTA DEL HISTORIAL ──────────── */

/** «29 de noviembre de 2026, 18:40» de un instante ISO, en la hora local. Sin uno válido, ''. */
export function fechaDeVersion(iso) {
  const d = typeof iso === 'string' ? new Date(iso) : null;
  if (!d || Number.isNaN(d.getTime())) return '';
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${d.getDate()} de ${MESES[d.getMonth()]} de ${d.getFullYear()}, ${hh}:${mm}`;
}

const MOTIVOS_DE_VERSION = Object.freeze({
  manual: 'tuya',
  restauracion: 'automática',
  confirmacion: 'automática',
  migracion: 'automática',
});

/** ¿Es esta versión del historial una versión de ESE horario? Por su contenido y por su resumen, los dos. */
export function esVersionDelHorario(version, horarioId) {
  if (!esObjeto(version) || typeof horarioId !== 'string' || !horarioId) return false;
  if (!contenidoLegible(version.contenido) || version.contenido.horario.id !== horarioId) return false;
  return !esObjeto(version.resumen) || version.resumen.horarioId === undefined || version.resumen.horarioId === horarioId;
}

/**
 * Las versiones de un horario en la vista fusionada del historial (`vistaFusionadaDeVersiones`), de la más nueva a la
 * más antigua, cada una con lo que la pantalla necesita decir. Las copias de conflicto y lo que no es de este horario no
 * salen. `tuya`: la creaste tú (manual). `automatica`: no se puede renombrar ni eliminar (basta una variante
 * automática: `protegida`). `sinResolver`: el historial la marca (conflicto o eliminación dudosa): solo «Ver».
 */
export function versionesDelHorario(vista, horarioId) {
  if (!esObjeto(vista) || !Array.isArray(vista.visibles)) return [];
  return vista.visibles
    .filter((v) => esVersionDelHorario(v, horarioId) && Object.prototype.hasOwnProperty.call(MOTIVOS_DE_VERSION, v.motivo))
    .map((v) => {
      const automatica = v.motivo !== 'manual' || !!v.protegida;
      return {
        id: v.id,
        motivo: v.motivo,
        nombre: typeof v.nombre === 'string' ? v.nombre : '',
        creadaEn: v.creadaEn || null,
        fecha: fechaDeVersion(v.creadaEn),
        huella: v.huella || null,
        resumen: esObjeto(v.resumen) ? v.resumen : null,
        contenido: v.contenido,
        automatica,
        quien: automatica ? 'automática' : 'tuya',
        sinResolver: !!v.afectada,
        eliminacionDudosa: Array.isArray(v.eliminacionDudosa) && v.eliminacionDudosa.length > 0,
      };
    })
    .sort((a, b) => (String(b.creadaEn || '') > String(a.creadaEn || '') ? 1 : String(b.creadaEn || '') < String(a.creadaEn || '') ? -1 : (a.id < b.id ? 1 : -1)));
}

/**
 * ¿Hay ya una versión igual? (`docs/19` §6.5, segunda revisión del 2026-11-09). Una MANUAL se compara con todas; una
 * AUTOMÁTICA solo con las automáticas (una manual la puedes eliminar, y la copia de seguridad se perdería). Se compara
 * por la huella y, si no hay huella, por el texto del contenido. Devuelve la versión igual o `null`.
 */
export function versionIgual(versiones, contenido, { huella = null, automatica = false } = {}) {
  const texto = textoDelContenido(contenido);
  return lista(versiones).find((v) => (!automatica || v.automatica) && !v.sinResolver
    && ((huella && v.huella && v.huella === huella) || textoDelContenido(v.contenido) === texto)) || null;
}

/** El estado del historial para la pantalla: qué se puede hacer con él. */
export function estadoDelHistorial(vista) {
  if (!esObjeto(vista)) return { legible: false, modificable: false, aviso: null };
  if (Array.isArray(vista.formatoFuturo) && vista.formatoFuturo.length) return { legible: true, modificable: false, aviso: 'formato_nuevo' };
  if (vista.completa === false) return { legible: true, modificable: false, aviso: 'incompleto' };
  return { legible: true, modificable: true, aviso: null };
}

/* ── 3 · LA SEMANA DE UNA VERSIÓN (solo lectura) ─────────────────────────── */

/**
 * Lo que tenía una versión, día a día de lunes a domingo (TP-18), en solo lectura: las clases de cada columna que es un
 * día, por hora. Las columnas ocultas o sin día no son un día (como en `resolverDia`): se cuentan en `fueraDeLosDias`.
 */
export function semanaDeLaVersion(contenido, { asignaturas = [] } = {}) {
  if (!contenidoLegible(contenido)) return null;
  const horario = normalizarHorarioObj(contenido.horario);
  const e = normalizarHorarioTop({ horarios: [horario], bloques: contenido.bloques, actividades: contenido.actividadesUsadas });
  const titulo = (b) => {
    const act = b.actividadId ? e.actividades.find((a) => a.id === b.actividadId) : null;
    return (act ? nombreDeActividad(act, asignaturas) : '') || b.titulo || 'Sin nombre';
  };
  const porHora = (a, b) => (minutosDe(a.inicio) ?? 9999) - (minutosDe(b.inicio) ?? 9999);
  const columnaDe = new Map(horario.columnas.map((c) => [c.id, c]));
  let fueraDeLosDias = 0;
  const dias = DIAS_SEMANA.map((d) => ({ dia: d.dia, nombre: d.label, clases: [] }));
  for (const b of e.bloques) {
    const c = columnaDe.get(b.columnaId);
    if (!c || !c.dia || c.visible === false) { fueraDeLosDias += 1; continue; }
    dias[c.dia - 1].clases.push({ id: b.id, inicio: b.inicio, fin: b.fin, titulo: titulo(b) });
  }
  for (const d of dias) d.clases.sort(porHora);
  return { nombre: horario.nombre, dias, clases: e.bloques.length, fueraDeLosDias };
}

/* ── 4 · RECUPERAR UNA VERSIÓN (el estado siguiente, sin escribirlo) ───────── */

export const TEXTOS_RECUPERAR = Object.freeze({
  datos: 'No se ha podido leer tu horario. No se ha cambiado nada.',
  no_existe: 'Ese horario ya no existe. No se ha cambiado nada.',
  archivado: 'Este horario está archivado: recupéralo del archivo antes de recuperar una versión. No se ha cambiado nada.',
  version_desconocida: 'Esa versión ya no está en tu historial. No se ha cambiado nada.',
  version_ajena: 'Esa versión es de otro horario. No se ha cambiado nada.',
  version_ilegible: 'Esa versión no se puede leer con esta versión de JosStyle. No se ha cambiado nada.',
  version_afectada: 'No se puede: esta versión está sin resolver. No se ha cambiado nada.',
  ya_es_asi: 'Tu horario ya es igual que esa versión. No se ha cambiado nada.',
  ids_repetidos: 'Esa versión usa clases que ahora son de otro horario. No se ha cambiado nada.',
  coincide: 'No se ha recuperado: con esa versión, este horario coincidiría con otras actividades. No se ha cambiado nada.',
});

/**
 * El estado de `horarioTop` con un horario devuelto a una versión. No escribe nada.
 *
 *   { aplicado, estado, motivo, texto, antes, despues, coincidencias? }
 *
 * · Valida que la versión existe en la lista que se le da (`versiones`, la de `versionesDelHorario`), que es de ESE
 *   horario, que su contenido se entiende y que no está sin resolver; que el horario existe y no está archivado.
 * · Sustituye SOLO lo de ese horario: el horario (conserva su `id`, `activo`, `archivado` y `creadoEn`: recuperar una
 *   versión no activa, no desactiva, no archiva y no cambia cuándo se creó), sus bloques y sus excepciones. Las
 *   actividades que la versión usa y ya no existen se añaden; las que existen no se tocan (son de todos los horarios).
 *   El resto de `horarioTop` (los demás horarios, lo que no se conoce) queda tal cual.
 * · 🚨 **N-1 al recuperar** (`docs/19` §18.7: «Una coincidencia nueva → bloqueado antes de escribir nada»): si el
 *   horario cuenta en la agenda, la agenda entera de antes se compara con la de después con la comprobación común
 *   (`comprobarCambio`, B-1); si la versión introduce alguna coincidencia que no estaba, o alarga una, no se recupera.
 * · `aplicado: false` → `estado` es EL MISMO objeto que llegó.
 */
export function recuperarVersionEnEstado(estado, horarioId, versionId, versiones, { hoy, asignaturas = [] } = {}) {
  const no = (motivo, extra = {}) => ({ aplicado: false, estado, motivo, texto: TEXTOS_RECUPERAR[motivo], ...extra });
  if (!esObjeto(estado) || !diaQueExiste(hoy)) return no('datos');
  if (typeof horarioId !== 'string' || !horarioId) return no('no_existe');
  const actual = partesDelHorario(estado, horarioId);
  if (!actual.horario) return no('no_existe');
  if (estadoDeHorario(actual.horario, hoy).id === 'archivado') return no('archivado');
  const version = lista(versiones).find((v) => v && v.id === versionId) || null;
  if (!version) return no('version_desconocida');
  if (!contenidoLegible(version.contenido)) return no('version_ilegible');
  if (!esVersionDelHorario(version, horarioId)) return no('version_ajena');
  if (version.sinResolver) return no('version_afectada');

  const c = version.contenido;
  const antes = contenidoDeVersion(estado, horarioId);
  /* Los bloques de la versión no pueden ser hoy de OTRO horario (un id repetido): se pisarían. */
  const ajenos = new Set(lista(estado.bloques).filter((b) => esObjeto(b) && b.horarioId !== horarioId).map((b) => b.id));
  if (c.bloques.some((b) => ajenos.has(b.id))) return no('ids_repetidos');

  const horario = {
    ...copiar(c.horario),
    id: horarioId,
    activo: actual.horario.activo,
    archivado: actual.horario.archivado,
    ...(actual.horario.creadoEn !== undefined ? { creadoEn: actual.horario.creadoEn } : {}),
  };
  if (actual.horario.activo === undefined) delete horario.activo;
  if (actual.horario.archivado === undefined) delete horario.archivado;
  const idsActividades = new Set(lista(estado.actividades).filter(esObjeto).map((a) => a.id));
  const siguiente = {
    ...estado,
    horarios: lista(estado.horarios).map((h) => (esObjeto(h) && h.id === horarioId ? horario : h)),
    bloques: [...lista(estado.bloques).filter((b) => !(esObjeto(b) && b.horarioId === horarioId)), ...copiar(c.bloques)],
    excepciones: [
      ...lista(estado.excepciones).filter((x) => !(esObjeto(x) && (x.horarioId === horarioId || (x.bloqueId && actual.idsBloques.has(x.bloqueId))))),
      ...copiar(c.excepciones),
    ],
    actividades: [...lista(estado.actividades), ...copiar(c.actividadesUsadas.filter((a) => esObjeto(a) && !idsActividades.has(a.id)))],
  };
  const despues = contenidoDeVersion(siguiente, horarioId);
  if (textoDelContenido(despues) === textoDelContenido(antes)) return no('ya_es_asi', { antes, despues });

  /* N-1: la MISMA comprobación de cualquier cambio del horario (`comprobarCambio`, B-1 del 2026-11-30), la agenda
     entera de antes contra la de después. Un desactivado no está en la agenda, así que no puede introducir nada (se
     comprobará al activarlo). Si no se puede comprobar, no se recupera. */
  const cambio = comprobarCambio(estado, siguiente, { hoy, asignaturas });
  if (!cambio) return no('datos');
  if (!cambio.puedeGuardar) return no('coincide', { antes, despues, coincidencias: [...cambio.nuevas, ...cambio.agravadas] });
  return { aplicado: true, estado: siguiente, motivo: '', texto: '', antes, despues };
}

/* ── 5 · LOS TEXTOS DEL HISTORIAL Y DEL ESCRITOR (`docs/20` §11.4) ────────── */

export const TEXTOS_VERSIONES = Object.freeze({
  sin_cargar: 'No se han podido cargar tus versiones. No se ha perdido nada.',
  incompleto: '⚠ Tu historial de versiones está incompleto. Una parte no se ha podido leer, así que esta lista puede no ser la definitiva: puede faltar alguna versión o alguna eliminación. No se ha borrado nada.',
  incompleto_mientras: 'Mientras tanto no se pueden guardar ni recuperar versiones.',
  formato_nuevo: 'Tu historial de versiones se guardó con una versión más nueva de JosStyle. Recarga la aplicación para poder cambiarlo.',
  sin_resolver: '⚠ Sin resolver: esta versión tiene algo que no se ha podido comprobar.',
  eliminacion_dudosa: '⚠ Puede que esté eliminada: hay una eliminación que no se ha podido comprobar.',
  sin_confirmar: 'No se ha podido confirmar. Puede que no se haya hecho; vuelve a mirarlo cuando tengas conexión.',
  no_al_dia: 'Tu último cambio del horario todavía no ha llegado a tu cuenta. Espera a que llegue y vuelve a intentarlo. No se ha cambiado nada.',
  solo_lectura: 'Tu horario está en solo lectura en esta aplicación. No se ha cambiado nada.',
  cambio_mientras: 'Tu horario ha cambiado mientras se guardaba la copia. No se ha recuperado nada; la copia de tu horario se ha guardado igualmente.',
  copia_no: 'No se ha recuperado nada: no se ha podido guardar ni comprobar la copia de tu horario actual.',
});

/** Lo que dice el escritor de versiones cuando no aplica una operación (`motivo` de `no_aplicada`). */
export const TEXTOS_MOTIVO_HISTORIAL = Object.freeze({
  vista_incompleta: 'No se ha hecho: tu historial de versiones está incompleto.',
  formato_nuevo: 'No se ha hecho: tu historial se guardó con una versión más nueva de JosStyle. Recarga la aplicación.',
  version_afectada: 'No se puede: esta versión está sin resolver.',
  sin_conexion: 'No se ha podido comprobar tu historial.',
  lectura: 'No se ha podido comprobar tu historial.',
  conflictos_repetidos: 'Otra pestaña u otro aparato está guardando versiones a la vez.',
  sin_candado: 'Este navegador no permite obtener el bloqueo necesario para guardar versiones de forma segura. No ha cambiado nada.',
});

export const textoDeMotivoHistorial = (motivo) => TEXTOS_MOTIVO_HISTORIAL[motivo] || 'No se ha hecho. No ha cambiado nada.';

/** «Antes de recuperar «Segundo trimestre»»: el nombre de la copia automática previa. */
export const nombreDeCopiaPrevia = (version) => `Antes de recuperar «${(version && version.nombre) || (version && version.fecha) || 'una versión'}»`;

/** La frase de la confirmación: qué cambia y qué se guarda antes. */
export function resumenDeRecuperacion(antes, despues, version) {
  const n = (x) => (x ? x.bloques.length : 0);
  const clases = (k) => `${k} ${k === 1 ? 'clase' : 'clases'}`;
  return {
    titulo: `Recuperar «${version.nombre || version.fecha}»`,
    cambio: `Ahora tiene ${clases(n(antes))}; con esta versión tendrá ${clases(n(despues))}.`,
    copia: 'Antes de cambiarlo, se guardará una copia de tu horario actual en «Versiones anteriores».',
    noBorra: 'Recuperar no borra ni cambia ninguna versión.',
  };
}


/* ── 6 · LAS DOS OPERACIONES (asíncronas, con lo que se les da) ──────────────

   No escriben nada por su cuenta: usan el escritor del historial que ya existe (`escritor`: `leer`, `crearVersion`, de
   `crearEscritorDeVersiones`) y, para el horario, el guardado protegido de siempre (`guardar`: el `onCambiar` de Mis
   horarios, `snapshotAndSave({ horarioTop })` en `App.jsx`). `leerEstado()` da lo de AHORA: `{ estado, alDia,
   soloLectura }`, con `alDia` = el escritor protegido no tiene nada pendiente, en vuelo ni en conflicto (así lo que hay
   en pantalla es lo confirmado en la cuenta).
   =========================================================================== */

const textoDeGuardado = (res) => (res && res.error && res.error.message) || 'Tu cambio del horario no se ha podido guardar.';

/** «Guardar una versión»: la foto de lo confirmado, con su nombre. Nunca se enseña como hecha sin estar confirmada. */
export async function guardarVersionManual({ escritor, leerEstado, horarioId, nombre = '', hoy, crypto = globalThis.crypto } = {}) {
  const fin = (resultado, texto, extra = {}) => ({ resultado, texto, ...extra });
  const s = leerEstado();
  if (s.soloLectura) return fin('no_aplicada', TEXTOS_VERSIONES.solo_lectura);
  if (!s.alDia) return fin('no_aplicada', TEXTOS_VERSIONES.no_al_dia);
  const guardado = esObjeto(s.estado) ? lista(s.estado.horarios).find((h) => esObjeto(h) && h.id === horarioId) : null;
  if (!guardado) return fin('no_aplicada', TEXTOS_RECUPERAR.no_existe);
  if (diaQueExiste(hoy) && estadoDeHorario(guardado, hoy).id === 'archivado') return fin('no_aplicada', 'Este horario está archivado: recupéralo del archivo antes de guardar una versión. No se ha cambiado nada.');
  const contenido = contenidoDeVersion(s.estado, horarioId);
  const lectura = await escritor.leer();
  if (!lectura.ok) return fin('no_aplicada', TEXTOS_VERSIONES.sin_cargar);
  const historial = estadoDelHistorial(lectura.vista);
  if (!historial.modificable) return fin('no_aplicada', historial.aviso === 'formato_nuevo' ? TEXTOS_MOTIVO_HISTORIAL.formato_nuevo : TEXTOS_MOTIVO_HISTORIAL.vista_incompleta);
  const huella = await huellaDeContenido(contenido, crypto);
  const igual = versionIgual(versionesDelHorario(lectura.vista, horarioId), contenido, { huella });
  if (igual) return fin('igual', `Ya tienes una versión igual: «${igual.nombre || igual.fecha}»${igual.fecha ? ` (${igual.fecha})` : ''}.`, { version: igual });
  const r = await escritor.crearVersion({
    contenido, motivo: 'manual', nombre: String(nombre || '').trim() || nombrePropuesto(hoy), resumen: resumenDeContenido(contenido), huella,
  });
  if (r.estado === 'confirmada') return fin('guardada', 'Versión guardada.', { opId: r.opId });
  if (r.estado === 'sin_confirmar') return fin('sin_confirmar', TEXTOS_VERSIONES.sin_confirmar, { opId: r.opId });
  return fin('no_aplicada', textoDeMotivoHistorial(r.motivo), { motivo: r.motivo });
}

/**
 * «Recuperar esta versión» (`docs/03` C-92 punto 3, `docs/19` §18.7). En este orden, y cada paso exige el anterior:
 *   1. lo de ahora está confirmado en la cuenta y no está en solo lectura;
 *   2. el historial se lee entero y se puede modificar;
 *   3. la versión existe, es de ESE horario, se entiende, no está sin resolver, y recuperarla no introduce coincidencias
 *      (`recuperarVersionEnEstado`);
 *   4. la COPIA AUTOMÁTICA del horario de ahora (`restauracion`) se guarda y se CONFIRMA, o ya había una automática igual;
 *      si no, no se recupera nada;
 *   5. lo de ahora sigue siendo exactamente lo que se copió (si cambió mientras, no se recupera: la copia queda, inofensiva);
 *   6. el horario recuperado se escribe con el guardado protegido de siempre (todo o nada).
 * Si 6 no llega, el horario sigue como estaba y la copia es una versión de más (`docs/19` §18.7, tabla).
 */
export async function recuperarVersion({ escritor, leerEstado, guardar, horarioId, versionId, hoy, asignaturas = [], crypto = globalThis.crypto } = {}) {
  const fin = (resultado, texto, extra = {}) => ({ resultado, texto, ...extra });
  const s0 = leerEstado();
  if (s0.soloLectura) return fin('no_aplicada', TEXTOS_VERSIONES.solo_lectura);
  if (!s0.alDia) return fin('no_aplicada', TEXTOS_VERSIONES.no_al_dia);
  const lectura = await escritor.leer();
  if (!lectura.ok) return fin('no_aplicada', TEXTOS_VERSIONES.sin_cargar);
  const historial = estadoDelHistorial(lectura.vista);
  if (!historial.modificable) return fin('no_aplicada', historial.aviso === 'formato_nuevo' ? TEXTOS_MOTIVO_HISTORIAL.formato_nuevo : TEXTOS_MOTIVO_HISTORIAL.vista_incompleta);
  const versiones = versionesDelHorario(lectura.vista, horarioId);
  const plan = recuperarVersionEnEstado(s0.estado, horarioId, versionId, versiones, { hoy, asignaturas });
  if (!plan.aplicado) return fin('no_aplicada', plan.texto, { motivo: plan.motivo, coincidencias: plan.coincidencias || null });
  const version = versiones.find((v) => v.id === versionId);

  /* 4 · La copia de lo de ahora, antes de tocar nada. */
  const huella = await huellaDeContenido(plan.antes, crypto);
  const yaHabia = versionIgual(versiones, plan.antes, { huella, automatica: true });
  let copia;
  if (yaHabia) copia = { id: yaHabia.id, reutilizada: true };
  else {
    const r = await escritor.crearVersion({
      contenido: plan.antes, motivo: 'restauracion', nombre: nombreDeCopiaPrevia(version),
      resumen: resumenDeContenido(plan.antes, { antesDeRecuperar: versionId }), huella,
    });
    if (r.estado !== 'confirmada') {
      return fin('copia_no', `${TEXTOS_VERSIONES.copia_no}${r.motivo && TEXTOS_MOTIVO_HISTORIAL[r.motivo] ? ` ${TEXTOS_MOTIVO_HISTORIAL[r.motivo]}` : ''}`, { copia: { estado: r.estado, opId: r.opId || null, motivo: r.motivo || null } });
    }
    copia = { id: r.opId, reutilizada: false };
  }

  /* 5 · Lo de ahora tiene que seguir siendo lo copiado. */
  const s1 = leerEstado();
  const ahora = s1.alDia && !s1.soloLectura ? contenidoDeVersion(s1.estado, horarioId) : null;
  if (!ahora || textoDelContenido(ahora) !== textoDelContenido(plan.antes)) return fin('no_aplicada', TEXTOS_VERSIONES.cambio_mientras, { copia });
  const plan1 = recuperarVersionEnEstado(s1.estado, horarioId, versionId, versiones, { hoy, asignaturas });
  if (!plan1.aplicado) return fin('no_aplicada', plan1.texto, { motivo: plan1.motivo, copia, coincidencias: plan1.coincidencias || null });

  /* 6 · El horario recuperado, por el guardado protegido de siempre. */
  let res;
  try { res = await guardar(plan1.estado); } catch (e) { res = { ok: false, error: { message: textoDeGuardado(null) } }; }
  const nombreVersion = version.nombre || version.fecha;
  if (res && res.ok) return fin('recuperada', `Recuperada «${nombreVersion}». Tu horario de antes está en «Versiones anteriores».`, { copia });
  if (res && res.pendiente) return fin('pendiente', textoDeGuardado(res), { copia, hecho: `Recuperada «${nombreVersion}». Tu horario de antes está en «Versiones anteriores».` });
  return fin('no_guardada', `${textoDeGuardado(res)} No se ha recuperado la versión; tu horario sigue como estaba.`, { copia });
}

/* ── 7 · RENOMBRAR Y ELIMINAR UNA VERSIÓN TUYA (`docs/20` §11.4; funciones finales del 2026-11-30) ─────────────────
   Por el escritor del historial que ya existe (`renombrarVersionManual`, `eliminarVersionManual`, DEP-31): escritura
   condicional sobre la fila de este aparato, con su candado, y SOLO sobre una versión manual, entera y sin resolver
   nada (las automáticas —también la copia previa a recuperar— no se pueden renombrar ni eliminar: el escritor lo
   rechaza aunque una pantalla lo pidiera). Renombrar no toca el contenido ni el id; eliminar solo marca ESA versión.
   Ninguna de las dos toca el horario. Nada se da por hecho sin estar confirmado. */
export const TEXTOS_GESTION_VERSION = Object.freeze({
  renombrada: 'Nombre cambiado.',
  eliminada: 'Versión eliminada.',
  nombre_vacio: 'Ponle un nombre a la versión. No se ha cambiado nada.',
  sin_cambios: 'Ese ya es su nombre.',
  sin_confirmacion: 'Falta confirmar. No se ha eliminado nada.',
  version_automatica: 'Las versiones automáticas no se pueden renombrar ni eliminar. No se ha cambiado nada.',
  version_desconocida: 'Esa versión ya no está. No se ha cambiado nada.',
  ya_eliminada: 'Esa versión ya estaba eliminada.',
});
const textoDeGestion = (motivo) => TEXTOS_GESTION_VERSION[motivo] || textoDeMotivoHistorial(motivo);
const finDeGestion = (r, hecho) => {
  if (r && r.estado === 'confirmada') return { resultado: 'hecha', texto: r.motivo === 'ya_eliminada' ? TEXTOS_GESTION_VERSION.ya_eliminada : hecho, opId: r.opId || null };
  if (r && r.estado === 'sin_confirmar') return { resultado: 'sin_confirmar', texto: TEXTOS_VERSIONES.sin_confirmar, opId: r.opId, hecho };
  return { resultado: 'no_aplicada', texto: textoDeGestion(r && r.motivo), motivo: (r && r.motivo) || null };
};

/** Renombra una versión tuya. `{ resultado: 'hecha' | 'sin_confirmar' | 'no_aplicada', texto, opId? }`. */
export async function renombrarVersion({ escritor, versionId, nombre = '', nombreActual = '' } = {}) {
  const n = typeof nombre === 'string' ? nombre.trim() : '';
  if (!n) return { resultado: 'no_aplicada', texto: TEXTOS_GESTION_VERSION.nombre_vacio, motivo: 'nombre_vacio' };
  if (n === String(nombreActual || '').trim()) return { resultado: 'no_aplicada', texto: TEXTOS_GESTION_VERSION.sin_cambios, motivo: 'sin_cambios' };
  if (!escritor || typeof versionId !== 'string' || !versionId) return { resultado: 'no_aplicada', texto: TEXTOS_GESTION_VERSION.version_desconocida, motivo: 'version_desconocida' };
  let r;
  try { r = await escritor.renombrarVersionManual(versionId, n); } catch { r = { estado: 'no_aplicada', motivo: 'lectura' }; }
  return finDeGestion(r, TEXTOS_GESTION_VERSION.renombrada);
}

/** Elimina una versión tuya. Sin `confirmado: true` no elimina nada. */
export async function eliminarVersion({ escritor, versionId, confirmado = false } = {}) {
  if (confirmado !== true) return { resultado: 'no_aplicada', texto: TEXTOS_GESTION_VERSION.sin_confirmacion, motivo: 'sin_confirmacion' };
  if (!escritor || typeof versionId !== 'string' || !versionId) return { resultado: 'no_aplicada', texto: TEXTOS_GESTION_VERSION.version_desconocida, motivo: 'version_desconocida' };
  let r;
  try { r = await escritor.eliminarVersionManual(versionId, { confirmado: true }); } catch { r = { estado: 'no_aplicada', motivo: 'lectura' }; }
  return finDeGestion(r, TEXTOS_GESTION_VERSION.eliminada);
}
