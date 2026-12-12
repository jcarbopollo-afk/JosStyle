/* ===========================================================================
   🗂 HORARIOS · FASE 3 · PASO 1 — LA CAPA DE LECTURA DE «MIS HORARIOS»
   ===========================================================================

   Encargo autorizado por Josué el 2026-11-28 (`docs/claude/horarios-fase3-paso0b-decisiones-y-orden-2026-11-28.md`
   §6, con las decisiones de `docs/03` C-92). **Solo lee**: ni pantallas, ni escrituras, ni campos nuevos.

   Cuatro preguntas, cada una con UNA respuesta (`docs/19` §1: «una sola fuente de verdad para cada pregunta»):

     · `estadoDeHorario(h, fecha)` — en qué estado está un horario (`docs/19` §2.3, `docs/20` §7.2). Se DERIVA de
       `activo`, `archivado`, `desde` y `hasta`: **no existe un campo `estado`** y no se crea (una segunda fuente de
       verdad acabaría diciendo otra cosa, `docs/19` §2.3).
     · `horariosQueCuentan(estado, fecha)` — qué horarios entran en la agenda esa fecha (`docs/19` §3.1). Es
       **exactamente** la regla de `resolverDia`: `horarioVigente`. `resolverDia` no se toca.
     · `gruposDeMisHorarios(estado, fecha)` — Activos, Desactivados y Archivados (`docs/20` §7.1). 🐛 Hoy un horario
       desactivado (`activo: false`, `archivado: false`) **no sale en ningún grupo**: `horariosActivos` exige
       `activo && !archivado` y `horariosArchivados` exige `archivado` (`horarioEstructura.js`). Aquí sí sale.
     · `accionesDeEstado(id)` — la acción principal y las del `⋯` de cada estado (`docs/20` §7.3), como DATOS. Ninguna
       se ejecuta aquí. Lista cerrada en el encargo (§6.1): sin nada de la papelera (C-92, decisión 2), sin «Exportar»
       (Fase 4, D-H7) y sin «Ver solo este» hasta que exista. «Eliminar» es el de hoy: permanente, con su confirmación.

   ⚠️ **La fecha llega siempre como parámetro** (texto `AAAA-MM-DD`, local). Aquí nadie llama a `new Date()` para
   saber qué día es: así el resultado no depende de la hora del aparato, y un cambio de hora no mueve ningún estado.

   ⚠️ **Dos `fechaValida` distintas, a propósito**:
     · la de `horario.js` (solo la forma `AAAA-MM-DD`) para `desde` y `hasta`, porque es la que usa `horarioVigente`:
       si aquí se usara otra, el estado y la agenda podrían discrepar;
     · la de `helpers.js` (un día que existe) para la `fecha` que se consulta: el estado de un «2026-13-45» no
       significa nada, y se contesta `null` en vez de inventar un día.

   ⚠️ Es una HOJA en la práctica: solo importa `horario.js` (el motor) y `fechasFitness.js` (el formato de fecha de
   JosStyle dentro de una frase, «15 de septiembre», que es una hoja que solo depende de `helpers.js`). No importa
   nada que guarde (`supabase.js`, `sincronizacion.js`, `escritorHorario.js`…): lo comprueba su prueba.
   =========================================================================== */

import { horarioVigente, normalizarHorarioObj, fechaValida as formaDeFecha } from './horario';
import { fechaValida as diaQueExiste } from './helpers';
import { diaYMes } from './fechasFitness';

const esObjeto = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

/* ── 1 · Los estados (`docs/20` §7.2) ─────────────────────────────────────

   Los cinco de la tabla, menos «Eliminado», que es de la papelera (aplazada hasta E1-P, C-92). «Activo, todavía no
   vigente» y «Activo, ya caducado» SON activos: `activo: true` y sin archivar; solo que esa fecha no salen en la agenda.
   El símbolo va aparte de la palabra: el color nunca va solo (`docs/20` §1.5), y la palabra tampoco depende del símbolo. */
export const ESTADOS_HORARIO = Object.freeze([
  Object.freeze({ id: 'activo', icono: '●', grupo: 'activos' }),
  Object.freeze({ id: 'activo_no_vigente', icono: '◔', grupo: 'activos' }),
  Object.freeze({ id: 'activo_caducado', icono: '◑', grupo: 'activos' }),
  Object.freeze({ id: 'desactivado', icono: '○', grupo: 'desactivados' }),
  Object.freeze({ id: 'archivado', icono: '▣', grupo: 'archivados' }),
]);

const FRASES = Object.freeze({
  activo: 'Sale en tu agenda y en Hoy.',
  activo_no_vigente: 'Está activo, pero no sale hasta esa fecha.',
  activo_caducado: 'Ya no sale en tu agenda. Archívalo si no lo vas a usar.',
  desactivado: 'Se guarda entero, pero no sale en tu agenda.',
  archivado: 'Guardado como recuerdo de otro curso.',
});

/* Una fecha dentro de una frase, con el formato de JosStyle («15 de septiembre»). `desde` y `hasta` solo se comprueban
   por su forma (la regla del motor), así que pueden traer un día que no existe («2026-13-40»): entonces no se compone
   un día inventado, se enseña tal cual está guardado. */
const enFrase = (iso) => diaYMes(iso) || iso;

/* Las fechas de un horario activo, en palabras. Las dos: «del 15 de septiembre al 23 de junio» (`docs/20` §7.2). Solo
   el final: «Hasta el 23 de junio» (la tarjeta de `docs/20` §7.1). Solo el principio: «Desde el 15 de septiembre» (la
   única composición que el diseño no escribe literalmente; la misma forma que las otras dos). */
function vigenciaEnPalabras(desde, hasta) {
  if (desde && hasta) return `del ${enFrase(desde)} al ${enFrase(hasta)}`;
  if (hasta) return `Hasta el ${enFrase(hasta)}`;
  if (desde) return `Desde el ${enFrase(desde)}`;
  return '';
}

/**
 * El estado de un horario en una fecha. Devuelve `null` si el horario no es un objeto o la fecha no es un día que
 * existe (`AAAA-MM-DD`); si no, `{ id, icono, grupo, rotulo, frase, vigencia, desde, hasta }`.
 *
 * Mismo orden de preguntas que `horarioVigente`, para que `id === 'activo'` sea EXACTAMENTE `horarioVigente(h, fecha)`:
 *   1. archivado → `archivado` (aunque diga `activo: true`: `horarioVigente` tampoco lo cuenta);
 *   2. `activo === false` → `desactivado` (sin `activo` es activo, como lo guardado antes de HT F4);
 *   3. vigente → `activo`;
 *   4. la fecha es anterior a `desde` → `activo_no_vigente`;
 *   5. si no, es posterior a `hasta` → `activo_caducado`.
 * ⚠️ Un `hasta` anterior a `desde` nunca es vigente (el motor lo trata así): antes de `desde` dice «Empieza el…», y
 * después, «Terminó el…». No se inventa un estado para ese caso.
 */
export function estadoDeHorario(horario, fecha) {
  if (!esObjeto(horario) || !diaQueExiste(fecha)) return null;
  const h = normalizarHorarioObj(horario);
  const desde = formaDeFecha(h.desde);
  const hasta = formaDeFecha(h.hasta);
  let id;
  if (h.archivado) id = 'archivado';
  else if (!h.activo) id = 'desactivado';
  else if (horarioVigente(horario, fecha)) id = 'activo';
  else if (desde && fecha < desde) id = 'activo_no_vigente';
  else id = 'activo_caducado';

  const meta = ESTADOS_HORARIO.find((e) => e.id === id);
  const rotulo = id === 'activo_no_vigente' ? `Empieza el ${enFrase(desde)}`
    : id === 'activo_caducado' ? `Terminó el ${enFrase(hasta)}`
      : id === 'activo' ? 'Activo'
        : id === 'desactivado' ? 'Desactivado' : 'Archivado';
  return {
    id, icono: meta.icono, grupo: meta.grupo, rotulo, frase: FRASES[id],
    // Las fechas solo se dicen de un horario activo y vigente: en los otros, el rótulo ya dice la que importa.
    vigencia: id === 'activo' ? vigenciaEnPalabras(desde, hasta) : '',
    desde: desde || null, hasta: hasta || null,
  };
}

/* ── 2 · Qué horarios cuentan (`docs/19` §3.1) ───────────────────────────

   La lista que se recorre es la GUARDADA, sin normalizarla entera: `normalizarHorarioObj` le da un id aleatorio
   (`uid()`) a una entrada sin id, y entonces dos llamadas seguidas no dirían lo mismo. Una entrada que no es un objeto
   no es un horario (el motor la convertiría en uno vacío, sin columnas: no aporta ninguna clase). */
const listaGuardada = (estado) => (esObjeto(estado) && Array.isArray(estado.horarios) ? estado.horarios : []).filter(esObjeto);

/** Los horarios guardados que entran en la agenda esa fecha, en su orden. Sin fecha válida, `[]`. */
export function horariosQueCuentan(estado, fecha) {
  if (!diaQueExiste(fecha)) return [];
  return listaGuardada(estado).filter((h) => horarioVigente(h, fecha));
}

/* ── 3 · Los grupos de Mis horarios (`docs/20` §7.1) ─────────────────────

   Cada horario en UN grupo, en el orden en que está guardado (no se inventa otro orden). `id` es el guardado: si falta,
   `null` (no uno aleatorio en cada pintado). Los borradores («Sin terminar»), los eliminados y las versiones de
   eliminados no están: son de la entrega B y de la papelera (C-92). */
export const GRUPOS_MIS_HORARIOS = Object.freeze([
  Object.freeze({ id: 'activos', titulo: 'Activos' }),
  Object.freeze({ id: 'desactivados', titulo: 'Desactivados' }),
  Object.freeze({ id: 'archivados', titulo: 'Archivados' }),
]);

/* «2 activos» (la línea del hub y la cabecera, `docs/20` §2.1 y §2.2). Con ninguno no se compone una frase que el
   diseño no escribe: `''`, y el hub ya tiene su texto de vacío (`APPS_ORGANIZACION`). */
const resumenDeActivos = (n) => (n === 1 ? '1 activo' : n > 1 ? `${n} activos` : '');

/**
 * `{ grupos: [{ id, titulo, horarios: [{ id, nombre, estado }], total }], total, activos, resumen, vacio }`.
 * Con la fecha inválida, `null` (no se sabe qué está vigente).
 */
export function gruposDeMisHorarios(estado, fecha) {
  if (!diaQueExiste(fecha)) return null;
  const porGrupo = { activos: [], desactivados: [], archivados: [] };
  for (const guardado of listaGuardada(estado)) {
    const e = estadoDeHorario(guardado, fecha);
    const h = normalizarHorarioObj(guardado);
    porGrupo[e.grupo].push({ id: guardado.id || null, nombre: h.nombre, estado: e });
  }
  const grupos = GRUPOS_MIS_HORARIOS.map((g) => ({ id: g.id, titulo: g.titulo, horarios: porGrupo[g.id], total: porGrupo[g.id].length }));
  const total = grupos.reduce((s, g) => s + g.total, 0);
  return { grupos, total, activos: porGrupo.activos.length, resumen: resumenDeActivos(porGrupo.activos.length), vacio: total === 0 };
}

/* ── 4 · Las acciones de cada estado (`docs/20` §7.3) ─────────────────────

   Los rótulos son los del diseño. Fuera, a propósito: «Ver solo este» (no existe todavía), «Exportar» (Fase 4, D-H7),
   «Restaurar» y todo lo de la papelera (C-92, decisión 2), y «Seguir» / «Descartar el borrador» (los borradores son de
   la entrega B). «Eliminar» es el de hoy (`impactoEliminarHorario` de `misHorarios.js`): permanente y destructivo, con
   su confirmación. Esto es un catálogo: la pantalla solo puede enseñar las que ya hagan algo (regla 8). */
export const ACCIONES_MIS_HORARIOS = Object.freeze({
  editar: Object.freeze({ id: 'editar', label: 'Editar', destructiva: false }),
  activar: Object.freeze({ id: 'activar', label: 'Activar', destructiva: false }),
  recuperar: Object.freeze({ id: 'recuperar', label: 'Recuperar', destructiva: false }),
  cambiar_nombre_y_fechas: Object.freeze({ id: 'cambiar_nombre_y_fechas', label: 'Cambiar nombre y fechas', destructiva: false }),
  desactivar: Object.freeze({ id: 'desactivar', label: 'Desactivar', destructiva: false }),
  duplicar: Object.freeze({ id: 'duplicar', label: 'Duplicar', destructiva: false }),
  guardar_version: Object.freeze({ id: 'guardar_version', label: 'Guardar una versión', destructiva: false }),
  versiones_anteriores: Object.freeze({ id: 'versiones_anteriores', label: 'Versiones anteriores', destructiva: false }),
  archivar: Object.freeze({ id: 'archivar', label: 'Archivar', destructiva: false }),
  eliminar: Object.freeze({ id: 'eliminar', label: 'Eliminar', destructiva: true, permanente: true }),
});

const A = ACCIONES_MIS_HORARIOS;
/* C-100 (Josué, 2026-12-10) — el `⋯` va por grupos, en este orden: lo del propio horario (nombre y fechas, duplicar),
   sus versiones, su estado (desactivar, archivar) y, aparte, «Eliminar». El orden de cada `menu` es el de los grupos. */
const ACTIVO = Object.freeze({
  principal: A.editar,
  menu: Object.freeze([A.cambiar_nombre_y_fechas, A.duplicar, A.guardar_version, A.versiones_anteriores, A.desactivar, A.archivar, A.eliminar]),
});
const POR_ESTADO = Object.freeze({
  // Los tres estados activos tienen las mismas acciones: §7.3 solo distingue «Activo».
  activo: ACTIVO,
  activo_no_vigente: ACTIVO,
  activo_caducado: ACTIVO,
  desactivado: Object.freeze({
    principal: A.activar,
    menu: Object.freeze([A.editar, A.cambiar_nombre_y_fechas, A.duplicar, A.guardar_version, A.versiones_anteriores, A.archivar, A.eliminar]),
  }),
  // Archivado: sus versiones, solo para ver (`docs/19` §6.5); recuperar vuelve desactivado (`docs/20` §7.3).
  archivado: Object.freeze({
    principal: A.recuperar,
    menu: Object.freeze([A.duplicar, Object.freeze({ ...A.versiones_anteriores, soloVer: true }), A.eliminar]),
  }),
});

/** C-100 — los grupos del `⋯`, en su orden (ids de `ACCIONES_MIS_HORARIOS`). «Editar» no está en ninguno: va siempre
 *  fuera del menú, como botón. */
export const GRUPOS_DEL_MENU = Object.freeze([
  Object.freeze(['cambiar_nombre_y_fechas', 'duplicar']),
  Object.freeze(['guardar_version', 'versiones_anteriores']),
  Object.freeze(['desactivar', 'archivar']),
  Object.freeze(['eliminar']),
]);

/**
 * C-100 — cómo enseña la tarjeta unas acciones (`[principal, ...menú]`, las de `accionesVisibles`): `{ principal,
 * fuera, grupos }`. `principal`, la primera; `fuera`, «Editar» si no es la principal (en un desactivado la principal es
 * «Activar» y «Editar» sale a su lado, nunca dentro del `⋯`); `grupos`, las demás repartidas en `GRUPOS_DEL_MENU`, en su
 * orden, sin grupos vacíos. Una acción que no esté en ningún grupo va en uno propio antes de «Eliminar»: nunca se pierde.
 */
export function repartoDelMenu(acciones = []) {
  const lista = (Array.isArray(acciones) ? acciones : []).filter((a) => esObjeto(a) && a.id);
  const [principal = null, ...resto] = lista;
  const fuera = resto.filter((a) => a.id === 'editar');
  const menu = resto.filter((a) => a.id !== 'editar');
  const grupos = GRUPOS_DEL_MENU.map((ids) => ids.map((id) => menu.find((a) => a.id === id)).filter(Boolean));
  const sueltas = menu.filter((a) => !GRUPOS_DEL_MENU.some((ids) => ids.includes(a.id)));
  if (sueltas.length) grupos.splice(GRUPOS_DEL_MENU.length - 1, 0, sueltas);
  return { principal, fuera, grupos: grupos.filter((g) => g.length) };
}

/** `{ principal, menu }` del estado, o `null` si el estado no existe. */
export function accionesDeEstado(estadoId) {
  return Object.prototype.hasOwnProperty.call(POR_ESTADO, estadoId) ? POR_ESTADO[estadoId] : null;
}
