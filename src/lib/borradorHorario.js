/**
 * 🗂 HORARIOS · FASE 4 — EL BORRADOR DEL CONSTRUCTOR MANUAL (`docs/21`, `docs/19` §6, `docs/20` §11.2 y §11.3).
 *
 * Lo que hace, en una frase: editar un horario sobre una COPIA, sin tocar la agenda, y al final calcular —sin escribir
 * nada— el `horarioTop` que resultaría de llevar esa copia a lo de AHORA, con la misma comprobación N-1 de siempre.
 *
 *   · `abrirBorrador`        → la copia, con la foto de cómo estaba el horario al empezar (`base`).
 *   · `aplicarEnBorrador`    → cualquier operación que YA existe (`editarBloque`, `moverBloque`, `duplicarBloque`,
 *                              `eliminarBloque`, `duplicarDia`, `vaciarDia`, `crearBloqueRapido`, las franjas…) sobre la
 *                              copia, como UN paso que se puede deshacer. Si la operación toca otro horario, no se aplica.
 *   · `deshacerEnBorrador` / `rehacerEnBorrador` → los pasos del borrador (`docs/17` §7). No es el Deshacer global.
 *   · `diferenciasDelBorrador` → lo que cambia, en palabras (`docs/20` §11.3), derivado y nunca guardado (`docs/19` §6.2).
 *   · `componerBorrador`     → el `horarioTop` de AHORA con lo del borrador encima (`docs/19` §6.3). No escribe.
 *   · `confirmarBorradorEnEstado` → lo mismo, con todo lo que bloquea guardar: el horario ya no existe o está archivado,
 *                              cambió mientras tanto (sin «Sustituir por lo mío»), horas imposibles, y N-1.
 *
 * Reglas (las comprueba `scripts/test-borrador-horario.mjs`):
 *   · 🚨 **La agenda no cambia hasta confirmar** (`docs/17` §8): nada de aquí escribe; quien escribe es la confirmación
 *     protegida (copia `confirmacion` + escritor protegido), fuera de este archivo.
 *   · 🚨 **N-1** (C-92 · continuación, B-1): `comprobarCambio(ahora, después)`, la agenda ENTERA, sin excepciones. Dentro del
 *     borrador las operaciones van con `forzar` (una coincidencia a medio editar no se bloquea: se marca en la vista previa,
 *     `docs/20` §10.1), y el único bloqueo es éste, al guardar. Así no hay dos reglas de coincidencias.
 *   · 🚨 **Solo ese horario** (`docs/19` §6.1): lo de los demás horarios se toma de AHORA, nunca de la copia. Las
 *     actividades son de todos los horarios: solo se llevan las que el borrador añadió o cambió.
 *   · El borrador **no activa, no desactiva y no archiva**: el estado del horario se toma siempre de ahora.
 *   · **El borrador no se guarda en el aparato** (C-84). Dónde se guarda (o si se guarda) es la decisión F4-2 de `docs/21`.
 */
import { fechaValida as diaQueExiste, uid } from './helpers';
import {
  normalizarHorarioTop, nombreDeActividad, duracionMinutos, DIAS_SEMANA, normalizarActividad, normalizarBloque, normalizarHora,
  lunesDe, minutosDe, normalizarPresentacion,
} from './horario';
import { estadoDeHorario } from './estadosHorario';
import { comprobarCambio } from './activarHorario';
import {
  contenidoDeVersion, partesDelHorario, textoDelContenido, huellaDeContenido, versionIgual, estadoDelHistorial,
  versionesDelHorario, resumenDeContenido,
} from './versionesHorario';
import { textoCanonico } from './guardiaHorario';
import {
  crearBloqueRapido, anadirColumna, columnasDe, conflictosCon, moverBloque, editarBloque, ALCANCES, duplicarBloque,
  anadirFila, editarFila, eliminarFila, contarEnFila, filasDe, buscarActividad, buscarAsignaturaDelCatalogo,
} from './horarioEditor';
import { generarFranjas, impactoRegenerarFranjas, regenerarFranjas } from './horarioEstructura';
import {
  temporadasDe, horasEnTemporada, bloqueEnTemporada, filasEnTemporada, elegirTemporada, ponerHorasDeTemporada,
  TEXTOS_TEMPORADAS, alcanceDeFranja, normalizarEnDias,
} from './temporadasHorario';

const esObjeto = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const lista = (x) => (Array.isArray(x) ? x : []);
const copiar = (v) => JSON.parse(JSON.stringify(v));

/**
 * El texto de un contenido para COMPARAR: normalizado y sin marcas de tiempo (`actualizadoEn`). Mover una actividad y
 * volver a dejarla donde estaba cambia su `actualizadoEn`, pero no el horario: eso no es un cambio que guardar.
 */
const sinMarcas = (v) => (Array.isArray(v) ? v.map(sinMarcas)
  : esObjeto(v) ? Object.fromEntries(Object.entries(v).filter(([k]) => k !== 'actualizadoEn').map(([k, x]) => [k, sinMarcas(x)])) : v);
export const textoParaComparar = (contenido) => (esObjeto(contenido) ? textoCanonico(sinMarcas(contenido)) : '');
const contenidoNormalizado = (estado, horarioId) => contenidoDeVersion(normalizarHorarioTop(estado), horarioId);

/** Cuántos pasos se pueden deshacer dentro de un borrador. Los más viejos se olvidan (no se pierde nada del borrador). */
export const LIMITE_PASOS_BORRADOR = 100;

export const TEXTOS_BORRADOR = Object.freeze({
  datos: 'No se ha podido leer tu horario. No se ha cambiado nada.',
  no_existe: 'Ese horario ya no existe. No se ha cambiado nada.',
  archivado: 'Este horario está archivado: recupéralo del archivo para editarlo. No se ha cambiado nada.',
  fuera_del_borrador: 'Ese cambio tocaría otro horario. No se ha cambiado nada.',
  sin_cambios: 'No hay cambios que guardar.',
  cambio_mientras: 'Este horario ha cambiado desde que empezaste el borrador.',
  horas: 'Hay una actividad con horas imposibles. Corrígela para poder guardar.',
  coincide: 'No se puede guardar: algo coincidiría con otra actividad.',
  nada_que_deshacer: 'No hay nada que deshacer.',
  nada_que_rehacer: 'No hay nada que rehacer.',
});

/* ── 1 · ABRIR ──────────────────────────────────────────────────────────── */

/**
 * Abre un borrador del horario `horarioId` sobre una copia de `estado` (lo confirmado). No escribe nada.
 *   { ok: true, borrador } | { ok: false, motivo, texto }
 */
export function abrirBorrador(estado, horarioId, { hoy } = {}) {
  const no = (motivo) => ({ ok: false, motivo, texto: TEXTOS_BORRADOR[motivo] });
  if (!esObjeto(estado) || !diaQueExiste(hoy)) return no('datos');
  if (typeof horarioId !== 'string' || !horarioId) return no('no_existe');
  const e = normalizarHorarioTop(copiar(estado));
  const horario = e.horarios.find((h) => h.id === horarioId);
  if (!horario) return no('no_existe');
  if (estadoDeHorario(horario, hoy).id === 'archivado') return no('archivado');
  const base = contenidoDeVersion(e, horarioId);
  return {
    ok: true,
    borrador: {
      horarioId,
      base,
      baseTexto: textoParaComparar(base),
      /* Las actividades tal como estaban al abrir: para saber cuáles cambió el borrador (son de todos los horarios). */
      actividadesAlAbrir: copiar(e.actividades),
      estado: e,
      pasos: [],
      rehacer: [],
      asignaturasNuevas: [],
      abiertoEn: hoy,
    },
  };
}

/* ── 2 · OPERAR ─────────────────────────────────────────────────────────── */

/** Lo que NO es de `horarioId` (los demás horarios, sus bloques y sus excepciones), en texto, para comprobar que no cambia. */
function huellaDeLoAjeno(estado, horarioId) {
  const p = partesDelHorario(estado, horarioId);
  const propias = new Set(p.excepciones);
  return textoCanonico([
    lista(estado.horarios).filter((h) => !(esObjeto(h) && h.id === horarioId)),
    lista(estado.bloques).filter((b) => !(esObjeto(b) && b.horarioId === horarioId)),
    lista(estado.excepciones).filter((x) => !propias.has(x)),
  ]);
}

/**
 * Aplica una operación sobre la copia, como un paso. `operacion(estado)` es cualquiera de las funciones del editor:
 * devuelve un `horarioTop`, o `{ estado, error, … }`. No escribe nada.
 *   { borrador, aplicado, error, resultado }
 * · Si la operación da error, el borrador no cambia (y se devuelve su error, con sus datos: `conflictos`, etc.).
 * · Si toca algo de otro horario, o quita actividades, no se aplica (`fuera_del_borrador`).
 * · Si no cambia nada, no es un paso.
 * · Una asignatura nueva para Estudios (`crearBloqueRapido` en un horario de clases) se apunta en el borrador; se guarda
 *   al confirmar, en la misma operación que el horario (E3 F26).
 */
export function aplicarEnBorrador(borrador, operacion) {
  const igual = (extra = {}) => ({ borrador, aplicado: false, error: null, resultado: null, ...extra });
  if (!esObjeto(borrador) || !esObjeto(borrador.estado) || typeof operacion !== 'function') return igual({ error: TEXTOS_BORRADOR.datos });
  let r;
  try { r = operacion(copiar(borrador.estado)); } catch (e) { return igual({ error: TEXTOS_BORRADOR.datos }); }
  const resultado = esObjeto(r) && esObjeto(r.estado) ? r : { estado: r, error: null };
  if (resultado.error) return igual({ error: resultado.error, resultado });
  if (!esObjeto(resultado.estado)) return igual({ error: TEXTOS_BORRADOR.datos });
  const siguiente = normalizarHorarioTop(resultado.estado);
  if (!siguiente.horarios.some((h) => h.id === borrador.horarioId)) return igual({ error: TEXTOS_BORRADOR.fuera_del_borrador, resultado });
  if (huellaDeLoAjeno(siguiente, borrador.horarioId) !== huellaDeLoAjeno(borrador.estado, borrador.horarioId)) {
    return igual({ error: TEXTOS_BORRADOR.fuera_del_borrador, resultado });
  }
  const idsAhora = new Set(siguiente.actividades.map((a) => a.id));
  if (borrador.estado.actividades.some((a) => !idsAhora.has(a.id))) return igual({ error: TEXTOS_BORRADOR.fuera_del_borrador, resultado });
  if (textoCanonico(siguiente) === textoCanonico(borrador.estado)) return igual({ resultado });

  const pasos = [...borrador.pasos, borrador.estado].slice(-LIMITE_PASOS_BORRADOR);
  const asignaturasNuevas = resultado.asignaturaNueva && esObjeto(resultado.asignaturaNueva)
    && !borrador.asignaturasNuevas.some((a) => a.id === resultado.asignaturaNueva.id)
    ? [...borrador.asignaturasNuevas, resultado.asignaturaNueva]
    : borrador.asignaturasNuevas;
  return {
    borrador: { ...borrador, estado: siguiente, pasos, rehacer: [], asignaturasNuevas },
    aplicado: true,
    error: null,
    resultado,
  };
}

export const puedeDeshacer = (b) => esObjeto(b) && lista(b.pasos).length > 0;
export const puedeRehacer = (b) => esObjeto(b) && lista(b.rehacer).length > 0;

/** Deshace el último paso del borrador. `{ borrador, aplicado, error }` */
export function deshacerEnBorrador(borrador) {
  if (!puedeDeshacer(borrador)) return { borrador, aplicado: false, error: TEXTOS_BORRADOR.nada_que_deshacer };
  const pasos = borrador.pasos.slice(0, -1);
  const anterior = borrador.pasos[borrador.pasos.length - 1];
  return { borrador: { ...borrador, estado: anterior, pasos, rehacer: [...borrador.rehacer, borrador.estado] }, aplicado: true, error: null };
}

/** Rehace el último paso deshecho. `{ borrador, aplicado, error }` */
export function rehacerEnBorrador(borrador) {
  if (!puedeRehacer(borrador)) return { borrador, aplicado: false, error: TEXTOS_BORRADOR.nada_que_rehacer };
  const rehacer = borrador.rehacer.slice(0, -1);
  const siguiente = borrador.rehacer[borrador.rehacer.length - 1];
  return { borrador: { ...borrador, estado: siguiente, pasos: [...borrador.pasos, borrador.estado], rehacer }, aplicado: true, error: null };
}

/**
 * Añadir una actividad en varios días a la vez (`docs/20` §11.2: «Días: siete botones… se pueden marcar varios»).
 * Es UNA operación (un solo paso del borrador) hecha con `crearBloqueRapido`, la de siempre: busca o reutiliza la
 * actividad, la vincula con Estudios si ya existe allí, y propone la asignatura nueva si es un horario de clases. Si el
 * horario no tiene ese día, lo añade (los días son los siete de la semana, `docs/20` §11.2, P2).
 * `dias`: números 1–7 (lunes = 1).
 */
export function anadirActividadEnDias(estado, { horarioId, dias = [], inicio, fin, texto = '', asignaturas = [], hoy } = {}) {
  let e = normalizarHorarioTop(estado);
  const elegidos = [...new Set(lista(dias).filter((d) => Number.isInteger(d) && d >= 1 && d <= 7))].sort((a, b) => a - b);
  if (!elegidos.length) return { estado: e, error: 'Elige al menos un día.' };
  if (!(texto || '').trim()) return { estado: e, error: 'Escribe un nombre.' };
  if (!duracionMinutos(inicio, fin)) return { estado: e, error: 'Esas horas no son válidas.' };
  if (!e.horarios.some((h) => h.id === horarioId)) return { estado: e, error: 'Ese horario no existe.' };
  let asignaturaNueva = null;
  const bloques = [];
  for (const dia of elegidos) {
    let h = e.horarios.find((x) => x.id === horarioId);
    let columna = h.columnas.find((c) => c.dia === dia);
    if (!columna) {
      const nombre = DIAS_SEMANA.find((d) => d.dia === dia)?.label || '';
      e = anadirColumna(e, horarioId, { nombre, dia, corto: nombre.slice(0, 3) });
      h = e.horarios.find((x) => x.id === horarioId);
      columna = h.columnas.find((c) => c.dia === dia);
    }
    const asignaturasConLaNueva = asignaturaNueva ? [...lista(asignaturas), asignaturaNueva] : asignaturas;
    const r = crearBloqueRapido(e, { horarioId, columnaId: columna.id, inicio, fin, texto, asignaturas: asignaturasConLaNueva, forzar: true, hoy });
    if (r.error) return { estado: normalizarHorarioTop(estado), error: r.error };
    e = r.estado;
    bloques.push(r.bloque);
    if (r.asignaturaNueva && !asignaturaNueva) asignaturaNueva = r.asignaturaNueva;
  }
  return { estado: e, bloques, asignaturaNueva, error: null };
}

/* ── 2 bis · LA HOJA DE UNA ACTIVIDAD (`docs/20` §11.2) ─────────────────── */

/** La columna del día `dia` (1–7) de ese horario; si no la tiene, la añade (los días son los siete, P2). */
function columnaDelDia(e, horarioId, dia) {
  let h = e.horarios.find((x) => x.id === horarioId);
  let columna = h.columnas.find((c) => c.dia === dia);
  if (columna) return { estado: e, columna };
  const nombre = DIAS_SEMANA.find((d) => d.dia === dia)?.label || '';
  const siguiente = anadirColumna(e, horarioId, { nombre, dia, corto: nombre.slice(0, 3) });
  h = siguiente.horarios.find((x) => x.id === horarioId);
  columna = h.columnas.find((c) => c.dia === dia);
  return { estado: siguiente, columna };
}

/** Texto de material («regla, compás» o una por línea) → la lista que guarda la actividad. */
export const materialDeTexto = (t) => String(t || '').split(/[\n,]/).map((x) => x.trim()).filter(Boolean);

/**
 * Lo que la hoja deja cambiar en `▸ Más opciones`, sobre los bloques y su actividad. Solo se toca lo que viene definido.
 *   · color, profesor y material → la ACTIVIDAD (son suyos: «Mates es azul» en todos sus días y horarios, HT F2 ap. 11).
 *   · aula y notas → los BLOQUES de esta hoja (el aula puede cambiar de un día a otro).
 *   · repetición → los bloques: «siempre» o «alternas» con la semana en que empieza (`ancla`, `normalizarRecurrencia`).
 */
function aplicarMasOpciones(e, { actividadId, bloqueIds, mas, asignaturas = [] }) {
  if (!esObjeto(mas)) return e;
  const def = (k) => Object.prototype.hasOwnProperty.call(mas, k) && mas[k] !== undefined;
  let actividades = e.actividades;
  /* «Vincular con…» (`docs/20` §9.3): la actividad pasa a ser ESA asignatura de Estudios (por `asignaturaId`; el nombre lo
     pone Estudios), o deja de serlo («Desvincular») y se queda con el nombre que tenía. Solo al elegirlo: nunca por
     coincidir el nombre aquí. Es de la actividad, así que cambia en todos sus horarios (el resumen lo dice). */
  if (actividadId && def('asignaturaId')) {
    const id = mas.asignaturaId || null;
    const asig = id ? lista(asignaturas).find((x) => x && x.id === id) : null;
    actividades = actividades.map((a) => (a.id !== actividadId ? a : normalizarActividad({
      ...a,
      nombre: asig ? asig.nombre : (nombreDeActividad(a, asignaturas) || a.nombre || ''),
      asignaturaId: asig ? asig.id : null,
    })));
  }
  if (actividadId && (def('color') || def('profesor') || def('material'))) {
    actividades = actividades.map((a) => (a.id !== actividadId ? a : normalizarActividad({
      ...a,
      ...(def('color') ? { color: String(mas.color || '') } : {}),
      ...(def('profesor') ? { persona: String(mas.profesor || ''), profesor: undefined } : {}),
      ...(def('material') ? { material: Array.isArray(mas.material) ? mas.material : materialDeTexto(mas.material) } : {}),
    })));
  }
  const ids = new Set(bloqueIds);
  const recurrencia = def('repeticion')
    ? (mas.repeticion === 'alternas' ? { clase: 'alternas', ancla: diaQueExiste(mas.ancla) ? lunesDe(mas.ancla) : '' } : { clase: 'siempre' })
    : null;
  const bloques = e.bloques.map((b) => {
    if (!ids.has(b.id)) return b;
    let x = {
      ...b,
      ...(def('aula') ? { ubicacion: String(mas.aula || '') } : {}),
      ...(def('notas') ? { notas: String(mas.notas || '') } : {}),
      ...(recurrencia ? { recurrencia: { ...(b.recurrencia || {}), ...recurrencia } } : {}),
    };
    /* D-I9 — las horas de la clase en otra temporada (`{ [id]: { inicio, fin } | null }`; null = igual que la principal).
       Ya validadas en `guardarHojaEnBorrador`. */
    if (def('horasTemporada') && esObjeto(mas.horasTemporada)) {
      for (const [tid, horas] of Object.entries(mas.horasTemporada)) x = ponerHorasDeTemporada(x, tid, horas).obj;
    }
    return normalizarBloque(x);
  });
  return { ...e, actividades, bloques };
}

export const TEXTOS_HOJA = Object.freeze({
  sin_dias: 'Elige al menos un día.',
  sin_nombre: 'Escribe un nombre.',
  horas: 'Esas horas no son válidas: la hora de fin tiene que ser después de la de inicio.',
  sin_ancla: 'Elige la semana en que empieza.',
  vinculo: 'Esa asignatura ya no está en Estudios.',
  temporada: 'Las horas de otra temporada no son válidas: la hora de fin tiene que ser después de la de inicio.',
  no_existe: 'Esa actividad ya no está en el borrador.',
  otro_horario: 'Esa actividad es de otro horario.',
  /* C-106 */
  juntar_sin_decidir: 'Ya hay una actividad con ese nombre y otros datos: hay que decidir si se unen o siguen aparte.',
});

/**
 * Guardar la hoja de una actividad en el borrador, como UNA operación (`aplicarEnBorrador`). Pura; no escribe nada.
 *   · Sin `bloqueId`: añade la actividad en los días elegidos (`anadirActividadEnDias`).
 *   · Con `bloqueId`: esa clase cambia de nombre, días y horas. Cambiar el nombre la pasa a la actividad que se llama
 *     así (o a una nueva, con la misma búsqueda que `crearBloqueRapido`); **no renombra** la actividad de antes, que es de
 *     todos sus días y horarios. Con varios días, la clase se queda en el suyo (o va al primero elegido) y en los demás
 *     se crean copias.
 *   · `mas`: lo de `▸ Más opciones` (`aplicarMasOpciones`).
 * Las coincidencias no bloquean aquí (DC-1, `docs/21` §7): se ven en el editor y bloquean al guardar (N-1).
 *   { estado, bloques, asignaturaNueva, error }
 */
export function guardarHojaEnBorrador(estado, { horarioId, bloqueId = null, nombre = '', dias = [], inicio, fin, mas = null, asignaturas = [], hoy } = {}) {
  const e0 = normalizarHorarioTop(estado);
  const fallo = (motivo) => ({ estado: e0, error: TEXTOS_HOJA[motivo] || TEXTOS_BORRADOR.datos, motivo });
  const texto = String(nombre || '').trim();
  const i = normalizarHora(inicio); const f = normalizarHora(fin);
  const elegidos = [...new Set(lista(dias).filter((d) => Number.isInteger(d) && d >= 1 && d <= 7))].sort((a, b) => a - b);
  if (!texto) return fallo('sin_nombre');
  if (!i || !f || !duracionMinutos(i, f)) return fallo('horas');
  if (esObjeto(mas) && mas.repeticion === 'alternas' && !diaQueExiste(mas.ancla)) return fallo('sin_ancla');
  if (esObjeto(mas) && mas.asignaturaId && !lista(asignaturas).some((x) => x && x.id === mas.asignaturaId)) return fallo('vinculo');
  if (esObjeto(mas) && esObjeto(mas.horasTemporada) && Object.entries(mas.horasTemporada)
    .some(([tid, h]) => h && (h.inicio || h.fin) && ponerHorasDeTemporada({ inicio: i, fin: f }, tid, h).error)) return fallo('temporada');
  if (!e0.horarios.some((h) => h.id === horarioId)) return { estado: e0, error: TEXTOS_BORRADOR.no_existe, motivo: 'no_existe' };

  if (!bloqueId) {
    if (!elegidos.length) return fallo('sin_dias');
    const r = anadirActividadEnDias(e0, { horarioId, dias: elegidos, inicio: i, fin: f, texto, asignaturas, hoy });
    if (r.error) return { ...r, estado: e0 };
    const ids = r.bloques.map((b) => b.id);
    const estadoFinal = aplicarMasOpciones(r.estado, { actividadId: r.bloques[0] && r.bloques[0].actividadId, bloqueIds: ids, mas, asignaturas });
    return { estado: estadoFinal, bloques: estadoFinal.bloques.filter((b) => ids.includes(b.id)), asignaturaNueva: r.asignaturaNueva || null, error: null };
  }

  const bloque = e0.bloques.find((b) => b.id === bloqueId);
  if (!bloque) return fallo('no_existe');
  if (bloque.horarioId !== horarioId) return fallo('otro_horario');
  const horario = e0.horarios.find((h) => h.id === horarioId);
  const columnaActual = horario.columnas.find((c) => c.id === bloque.columnaId) || null;
  /* Una clase en una columna sin día de la semana (horarios antiguos) puede quedarse donde está sin elegir día. */
  if (!elegidos.length && !(columnaActual && !columnaActual.dia)) return fallo('sin_dias');

  let e = e0;
  /* 1 · La actividad: la misma si el nombre no cambia; si cambia, la que se llama así o una nueva. */
  const actual = e.actividades.find((a) => a.id === bloque.actividadId) || null;
  const nombreActual = actual ? nombreDeActividad(actual, asignaturas) : bloque.titulo;
  let actividadId = bloque.actividadId;
  let asignaturaNueva = null;
  if (!actual || nombreActual.trim().toLowerCase() !== texto.toLowerCase()) {
    const r = crearBloqueRapido(e, { horarioId, columnaId: bloque.columnaId, inicio: i, fin: f, texto, asignaturas, forzar: true, hoy });
    if (r.error) return { ...r, estado: e0 };
    /* Solo interesa la actividad (y la asignatura nueva): el bloque de prueba se quita. */
    e = { ...r.estado, bloques: r.estado.bloques.filter((b) => b.id !== r.bloque.id) };
    actividadId = r.actividad.id;
    asignaturaNueva = r.asignaturaNueva || null;
  }

  /* 2 · Los días: la clase se queda en su día si sigue elegido; si no, va al primero. En los demás, copias. */
  let destinoPropio = bloque.columnaId;
  const copiasEn = [];
  if (elegidos.length) {
    const diaActual = columnaActual && columnaActual.dia ? columnaActual.dia : null;
    const propio = diaActual && elegidos.includes(diaActual) ? diaActual : elegidos[0];
    for (const dia of elegidos) {
      const c = columnaDelDia(e, horarioId, dia);
      e = c.estado;
      if (dia === propio) destinoPropio = c.columna.id; else copiasEn.push(c.columna.id);
    }
  }

  /* 3 · La clase y sus copias. */
  const editado = normalizarBloque({ ...bloque, actividadId, titulo: actividadId ? bloque.titulo : texto, columnaId: destinoPropio, inicio: i, fin: f, actualizadoEn: new Date().toISOString() });
  const copias = copiasEn.map((columnaId) => normalizarBloque({ ...editado, id: uid(), columnaId, creadoEn: hoy, actualizadoEn: hoy }));
  e = { ...e, bloques: [...e.bloques.map((b) => (b.id === bloqueId ? editado : b)), ...copias] };
  const ids = [editado.id, ...copias.map((c) => c.id)];
  e = aplicarMasOpciones(e, { actividadId, bloqueIds: ids, mas, asignaturas });
  return { estado: e, bloques: e.bloques.filter((b) => ids.includes(b.id)), asignaturaNueva, error: null };
}

/* ── C-106 · Juntar actividades sin perder datos (`docs/25` §8.1) ─────────────────────────────────────────
   Una clase es un bloque; lo que es de TODAS sus clases (profesor, color, material, vínculo con Estudios, notas, icono,
   alias…) es de su actividad. Juntar = que unas clases pasen a OTRA actividad: se quedan con lo de esa. Lo de la suya
   no se borra (la actividad sigue ahí, y Deshacer la devuelve tal cual), pero dejaría de verse en esas clases: por eso
   se enseña antes y se decide (unirlas o que sigan aparte), nunca en silencio. El aula es también de cada clase
   (`bloque.ubicacion` manda sobre la de la actividad): al unir, la clase conserva la que tenía. */
const CAMPOS_AL_JUNTAR = [
  ['persona', 'profesor'], ['color', 'color'], ['material', 'material'], ['asignaturaId', 'vínculo con Estudios'],
  ['notas', 'notas'], ['icono', 'icono'], ['descripcion', 'descripción'], ['alias', 'alias'], ['etiquetas', 'etiquetas'],
];
const valorDe = (a, k) => (Array.isArray(a && a[k]) ? a[k].map((x) => String(x).trim()).filter(Boolean).join(', ') : String((a && a[k]) || '').trim());
/** Lo de `origen` que dejaría de verse en sus clases si pasaran a `destino` → [{ campo, etiqueta, valor }]. Pura. */
export function diferenciasAlJuntar(origen, destino) {
  if (!esObjeto(origen) || !esObjeto(destino) || origen.id === destino.id) return [];
  return CAMPOS_AL_JUNTAR
    .filter(([k]) => valorDe(origen, k) && valorDe(origen, k).toLowerCase() !== valorDe(destino, k).toLowerCase())
    .map(([campo, etiqueta]) => ({ campo, etiqueta, valor: valorDe(origen, campo) }));
}
/** Lo que una actividad NUEVA hereda de la de sus clases al cambiarles el nombre (no el vínculo, los alias ni el origen,
 *  que son del nombre de antes). */
const HEREDABLES = ['persona', 'color', 'material', 'ubicacion', 'icono', 'tipo', 'notas', 'descripcion', 'prioridad', 'etiquetas'];
const heredado = (act) => (esObjeto(act) ? Object.fromEntries(HEREDABLES.filter((k) => act[k] !== undefined).map((k) => [k, Array.isArray(act[k]) ? [...act[k]] : act[k]])) : {});

/**
 * C-105 (`docs/25` §3.2, R6) y C-106 (§8.1) — cambiar el NOMBRE de unas clases (las de UNA actividad) sin perder su
 * identidad ni sus datos. Pura; es lo que usa el Asistente. (La hoja manual sigue con `guardarHojaEnBorrador`.)
 *   · Cada clase conserva su bloque (id, día, horas, aula, notas).
 *   · Si ya hay OTRA actividad que se llama así:
 *       modo 'unir'   → las clases pasan a ella (con sus datos); cada clase conserva su aula.
 *       modo 'aparte' → no se unen: siguen con lo suyo (habrá dos actividades con ese nombre).
 *       sin modo      → se unen solo si no se pierde nada; si se perdería algo, NO se hace (`juntar_sin_decidir`).
 *   · Si se renombran TODAS las clases de la actividad, no es de Estudios y no hay una asignatura de Estudios con ese
 *     nombre → se renombra la actividad: el mismo id y todos sus datos.
 *   · Si no → una actividad nueva que hereda todo lo de la de antes salvo el vínculo, los alias y el origen.
 *   { estado, enSitio, unida, error }
 */
export function renombrarClasesEnBorrador(estado, { horarioId, bloqueIds = [], nombre = '', modo = null, destinoId = null, asignaturas = [], hoy } = {}) {
  const e0 = normalizarHorarioTop(estado);
  const texto = String(nombre || '').replace(/\s+/g, ' ').trim();
  if (!texto) return { estado: e0, error: TEXTOS_HOJA.sin_nombre };
  const ids = [...new Set(lista(bloqueIds))];
  const bloques = ids.map((id) => e0.bloques.find((b) => b.id === id));
  if (!ids.length || bloques.some((b) => !b)) return { estado: e0, error: TEXTOS_HOJA.no_existe };
  if (bloques.some((b) => b.horarioId !== horarioId)) return { estado: e0, error: TEXTOS_HOJA.otro_horario };
  const actIds = [...new Set(bloques.map((b) => b.actividadId))];
  if (actIds.length !== 1) return { estado: e0, error: TEXTOS_BORRADOR.datos };
  const act = e0.actividades.find((a) => a.id === actIds[0]) || null;
  if (act && nombreDeActividad(act, asignaturas).trim().toLowerCase() === texto.toLowerCase()) return { estado: e0, error: null, sinCambio: true };
  /* C-108: con varias actividades de ese nombre, la elegida (`destinoId`); sin elegir, la que encuentra el editor. */
  const elegida = destinoId ? e0.actividades.find((a) => a.id === destinoId && nombreDeActividad(a, asignaturas).trim().toLowerCase() === texto.toLowerCase()) : null;
  if (destinoId && !elegida) return { estado: e0, error: TEXTOS_HOJA.no_existe };
  const encontrada = elegida || buscarActividad(e0, texto, asignaturas);
  const existente = encontrada && (!act || encontrada.id !== act.id) ? encontrada : null;

  /* 1 · Unir a la que ya se llama así: solo si se decide, o si no se pierde nada. */
  if (existente && modo !== 'aparte') {
    const perdidas = act ? diferenciasAlJuntar(act, existente) : [];
    if (perdidas.length && modo !== 'unir') return { estado: e0, error: TEXTOS_HOJA.juntar_sin_decidir, perdidas };
    const aulaPropia = act ? String(act.ubicacion || '').trim() : '';
    const bloquesNuevos = e0.bloques.map((b) => (!ids.includes(b.id) ? b : normalizarBloque({
      ...b, actividadId: existente.id,
      /* La clase conserva su aula aunque fuera la de su actividad (el aula también es de cada clase). */
      ubicacion: b.ubicacion || (aulaPropia && aulaPropia !== String(existente.ubicacion || '').trim() ? aulaPropia : ''),
      actualizadoEn: new Date().toISOString(),
    })));
    return { estado: { ...e0, bloques: bloquesNuevos }, error: null, enSitio: false, unida: existente.id };
  }

  /* 2 · Renombrar la actividad misma (todas sus clases). */
  const todasSuyas = act && e0.bloques.filter((b) => b.actividadId === act.id).every((b) => ids.includes(b.id));
  if (act && todasSuyas && !act.asignaturaId && !buscarAsignaturaDelCatalogo(texto, asignaturas)) {
    const actividades = e0.actividades.map((a) => (a.id === act.id ? normalizarActividad({ ...a, nombre: texto }) : a));
    return { estado: { ...e0, actividades }, error: null, enSitio: true };
  }

  /* 3 · Una actividad nueva que hereda lo de la de antes. Con otra del mismo nombre y «aparte», se crea aquí (la hoja
     la uniría a la que ya existe); si no, como siempre (la hoja), y luego se completa lo heredado. */
  if (existente) {
    const nueva = normalizarActividad({ ...heredado(act), id: uid(), nombre: texto, creadoEn: hoy || null, actualizadoEn: hoy || null });
    const bloquesNuevos = e0.bloques.map((b) => (ids.includes(b.id) ? normalizarBloque({ ...b, actividadId: nueva.id, actualizadoEn: new Date().toISOString() }) : b));
    return { estado: { ...e0, actividades: [...e0.actividades, nueva], bloques: bloquesNuevos }, error: null, enSitio: false };
  }
  let e = e0;
  ids.forEach((id, k) => {
    if (e.error) return;
    const b = e.bloques.find((x) => x.id === id);
    const hereda = k === 0 && act ? { profesor: act.persona || '', color: act.color || '', material: lista(act.material) } : null;
    const col = (e.horarios.find((h) => h.id === horarioId) || { columnas: [] }).columnas.find((c) => c.id === b.columnaId);
    const r = guardarHojaEnBorrador(e, { horarioId, bloqueId: id, nombre: texto, dias: col && col.dia ? [col.dia] : [], inicio: b.inicio, fin: b.fin, mas: hereda, asignaturas, hoy });
    e = r.error ? { error: r.error } : r.estado;
  });
  if (e.error) return { estado: e0, error: e.error };
  /* La actividad nueva hereda también el aula, el icono, el tipo, las notas… (la hoja solo pone profesor, color y material). */
  const nuevaId = (e.bloques.find((b) => b.id === ids[0]) || {}).actividadId;
  if (act && nuevaId && !e0.actividades.some((a) => a.id === nuevaId)) {
    const { persona: _p, color: _c, material: _m, ...resto } = heredado(act);
    e = { ...e, actividades: e.actividades.map((a) => (a.id !== nuevaId ? a : normalizarActividad({ ...a, ...Object.fromEntries(Object.entries(resto).filter(([k, v]) => v !== '' && !(Array.isArray(v) && !v.length) && !(k === 'tipo' && a.tipo !== 'otro'))) }))) };
  }
  return { estado: e, error: null, enSitio: false };
}

/* ── 2 bis² · ARRASTRAR Y CAMBIAR LA DURACIÓN (`docs/20` §11.2, Maestro §7) ─────────────────────────────── */

/** Cuántos minutos es un píxel arrastrado, y de cuánto en cuánto se ajusta la hora (las horas «redondas» de un horario). */
export const MINUTOS_POR_PIXEL_ARRASTRE = 1;
export const PASO_ARRASTRE_MINUTOS = 5;
const ULTIMO_MINUTO = 23 * 60 + 55;
const aHora = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

/**
 * Las horas de una actividad después de arrastrarla `dy` píxeles (hacia abajo, más tarde). Pura; no escribe nada.
 *   · `mover`: la actividad entera, con la misma duración, sin salirse del día.
 *   · `duracion`: solo la hora de fin (su borde de abajo), con al menos un paso de duración.
 * Se ajusta a `PASO_ARRASTRE_MINUTOS`. `null` si las horas de partida no son válidas.
 *   { inicio, fin, cambia }
 */
export function horasTrasArrastre({ inicio, fin, dy = 0, modo = 'mover' } = {}) {
  const i = minutosDe(normalizarHora(inicio)); const f = minutosDe(normalizarHora(fin));
  if (i === null || f === null || i === undefined || f === undefined || !(f > i)) return null;
  const paso = PASO_ARRASTRE_MINUTOS;
  const delta = Math.round(((Number(dy) || 0) * MINUTOS_POR_PIXEL_ARRASTRE) / paso) * paso;
  const tope = Math.max(ULTIMO_MINUTO, f);
  if (modo === 'duracion') {
    const nf = Math.min(tope, Math.max(i + paso, f + delta));
    return { inicio: aHora(i), fin: aHora(nf), cambia: nf !== f };
  }
  const dur = f - i;
  const ni = Math.min(tope - dur, Math.max(0, i + delta));
  return { inicio: aHora(ni), fin: aHora(ni + dur), cambia: ni !== i };
}

/**
 * Aplica un arrastre a la copia del borrador: `mover` lleva la actividad (solo esa, en su día) a las horas nuevas y
 * `duracion` cambia solo su hora de fin. Las horas se calculan aquí, desde las que la actividad tiene AHORA en el
 * borrador (no desde lo que pintaba la pantalla). Como las demás operaciones del borrador, va con `forzar`: una
 * coincidencia a medio editar se marca y el único bloqueo es N-1 al guardar (cabecera). Ninguna pantalla pasa `forzar`.
 *   { estado, error }  ·  sin cambio (o sin horas válidas): el mismo estado, sin error (no es un paso)
 */
export function arrastrarEnBorrador(estado, { bloqueId, dy = 0, modo = 'mover', temporadaId = null } = {}) {
  const e = normalizarHorarioTop(estado);
  const bloque = e.bloques.find((b) => b.id === bloqueId);
  if (!bloque) return { estado: e, error: 'Ese bloque ya no existe.' };
  /* D-I9 — viendo otra temporada, se arrastran SUS horas (las de la principal no cambian). */
  const temporada = temporadaId ? temporadasDe(e.horarios.find((x) => x.id === bloque.horarioId)).find((t) => t.id === temporadaId) : null;
  if (temporada && !temporada.principal) {
    const actuales = horasEnTemporada(bloque, temporada.id);
    const ht = horasTrasArrastre({ inicio: actuales.inicio, fin: actuales.fin, dy, modo });
    if (!ht || !ht.cambia) return { estado: e, error: null };
    const r = ponerHorasDeTemporada(bloque, temporada.id, { inicio: ht.inicio, fin: ht.fin });
    if (r.error) return { estado: e, error: r.error };
    return { ...e, bloques: e.bloques.map((b) => (b.id === bloque.id ? normalizarBloque({ ...r.obj, actualizadoEn: new Date().toISOString() }) : b)) };
  }
  const h = horasTrasArrastre({ inicio: bloque.inicio, fin: bloque.fin, dy, modo });
  if (!h || !h.cambia) return { estado: e, error: null };
  return modo === 'duracion'
    ? editarBloque(e, bloque.id, { fin: h.fin }, { alcance: ALCANCES.TODOS, forzar: true })
    : moverBloque(e, bloque.id, { inicio: h.inicio, fin: h.fin, forzar: true });
}

/**
 * Duplicar una actividad en el borrador (`docs/17` §4 B, punto 4): la copia va al MISMO día, justo detrás de la original
 * y con su misma duración; si detrás ya no cabe en el día, a la misma hora (y se marca «Coincide»: se mueve después). Con
 * `forzar` dentro del motor, como las demás; N-1 al guardar. Devuelve la copia para decir dónde ha quedado.
 *   { estado, bloque, error }
 */
export function duplicarEnBorrador(estado, { bloqueId, hoy } = {}) {
  const e = normalizarHorarioTop(estado);
  const b = e.bloques.find((x) => x.id === bloqueId);
  if (!b) return { estado: e, error: 'Ese bloque ya no existe.' };
  const dur = duracionMinutos(b.inicio, b.fin);
  const f = minutosDe(b.fin);
  const cabeDetras = dur > 0 && f !== null && f !== undefined && f + dur <= 23 * 60 + 59;
  const r = duplicarBloque(e, b.id, { inicio: cabeDetras ? b.fin : b.inicio, forzar: true, hoy });
  /* D-I9 — en cada otra temporada la copia también va justo detrás de la original (con la duración de ESA temporada),
     no a la misma hora que ella: si no, de septiembre a junio la copia y la original coincidirían. */
  if (r.error || !r.bloque || !esObjeto(b.horasTemporada) || !Object.keys(b.horasTemporada).length) return r;
  const horasTemporada = {};
  for (const [tid, x] of Object.entries(b.horasTemporada)) {
    const ht = horasEnTemporada(b, tid);
    const d = duracionMinutos(ht.inicio, ht.fin);
    const fin = minutosDe(ht.fin);
    const detras = d > 0 && fin !== null && fin + d <= 23 * 60 + 59;
    horasTemporada[tid] = detras && cabeDetras
      ? { inicio: ht.fin, fin: `${String(Math.floor((fin + d) / 60)).padStart(2, '0')}:${String((fin + d) % 60).padStart(2, '0')}` }
      : x;
  }
  const copia = normalizarBloque({ ...r.bloque, horasTemporada });
  return { ...r, estado: { ...r.estado, bloques: r.estado.bloques.map((y) => (y.id === copia.id ? copia : y)) }, bloque: copia };
}

/* ── 2 bis³ · FRANJAS HORARIAS (`docs/20` §11.2: «se conserva entera», incluido «Generar franjas») ───────────── */

export const TEXTOS_FRANJAS = Object.freeze({
  horas: 'La franja tiene que acabar después de empezar.',
  no_existe: 'Esa franja ya no existe.',
  ninguna: 'Con esas horas no sale ninguna franja.',
  horario: 'Ese horario ya no está en el borrador.',
});

const horarioDe = (e, horarioId) => e.horarios.find((h) => h.id === horarioId) || null;
const horasValidas = (inicio, fin) => {
  const i = normalizarHora(inicio); const f = normalizarHora(fin);
  return Boolean(i && f && duracionMinutos(i, f) > 0);
};

/**
 * Las franjas del horario del borrador, en su orden, con cuántas actividades caen en cada una. Derivado; no se guarda.
 *   [{ id, inicio, fin, etiqueta, tipo, conHora, minutos, actividades, dias, alcance }]
 * · `dias`: los días en que existe (1 = lunes; [] = todos). `alcance`: dónde existe, en palabras («Solo Septiembre y
 *   junio · lun, mar, jue»), para que un descanso de unos días no se tome por uno de todos.
 */
export function franjasDelBorrador(borrador, { temporadaId = null } = {}) {
  if (!esObjeto(borrador) || !esObjeto(borrador.estado)) return [];
  const e = normalizarHorarioTop(borrador.estado);
  const h = horarioDe(e, borrador.horarioId);
  if (!h) return [];
  /* D-I9 y D-I10 — viendo una temporada, solo sus franjas (un descanso de septiembre y junio no existe de octubre a
     mayo) y con sus horas; las actividades se cuentan con las horas de esa temporada. */
  const temporada = temporadaId ? temporadasDe(h).find((t) => t.id === temporadaId) || null : null;
  const enT = temporada ? { ...e, bloques: e.bloques.map((b) => (b.horarioId === h.id ? bloqueEnTemporada(b, temporada) : b)) } : e;
  return filasEnTemporada(filasDe(h), temporada).map((f) => {
    const conHora = f.tipo === 'hora';
    const descanso = f.tipo === 'separador' && Boolean(f.inicio && f.fin);
    return {
      id: f.id, inicio: f.inicio, fin: f.fin, etiqueta: f.etiqueta || '', tipo: f.tipo, conHora, descanso,
      minutos: conHora || descanso ? duracionMinutos(f.inicio, f.fin) : 0,
      actividades: conHora ? contarEnFila(enT, h.id, f) : 0,
      dias: normalizarEnDias(f.enDias),
      alcance: alcanceDeFranja(f, h),
    };
  });
}

/* ── 2 bis⁴ · TEMPORADAS HORARIAS (D-I9) ───────────────────────────────────────────────────────────────────────────
   Elegir a mano la temporada (o volver a automática) es un cambio del horario como cualquier otro: va en el borrador y
   llega a la agenda con «Revisar y guardar» (N-1 sobre todo, versión automática y escritor protegido). */

/** Las temporadas del horario del borrador: `{ lista: [{ id, nombre, meses, principal }], manual }` (manual = id o ''). */
export function temporadasDelBorrador(borrador) {
  if (!esObjeto(borrador) || !esObjeto(borrador.estado)) return { lista: [], manual: '' };
  const h = horarioDe(normalizarHorarioTop(borrador.estado), borrador.horarioId);
  const t = temporadasDe(h);
  return { lista: t, manual: h && t.some((x) => x.id === h.temporadaManual) ? h.temporadaManual : '' };
}

/** Elegir a mano la temporada (`id`) o volver a automática (`''`). Operación del borrador: `{ estado, error }`. */
export function elegirTemporadaEnBorrador(estado, { horarioId, id = '' } = {}) {
  const e = normalizarHorarioTop(estado);
  const h = horarioDe(e, horarioId);
  if (!h) return { estado: e, error: TEXTOS_FRANJAS.horario };
  const r = elegirTemporada(h, id);
  if (r.error) return { estado: e, error: r.error };
  if ((h.temporadaManual || '') === (id || '')) return { estado: e, error: null };
  return { estado: { ...e, horarios: e.horarios.map((x) => (x.id === horarioId ? r.horario : x)) }, error: null };
}
export { TEXTOS_TEMPORADAS };

/* ── 2 bis⁵ · CÓMO SE VE (C-98) ─────────────────────────────────────────────────────────────────────────────────────
   El tema de la cuadrícula de ESTE horario (claro u oscuro). Es un dato del horario, como su nombre: va en el borrador,
   se deshace con Deshacer y llega a la agenda con «Revisar y guardar». No toca el tema de la aplicación. */

/** El tema del horario del borrador ('claro' si no tiene). */
export function temaDelBorrador(borrador) {
  if (!esObjeto(borrador) || !esObjeto(borrador.estado)) return 'claro';
  const h = horarioDe(normalizarHorarioTop(borrador.estado), borrador.horarioId);
  return h && h.presentacion ? normalizarPresentacion(h.presentacion).tema : 'claro';
}

/** Elegir el tema ('claro' | 'oscuro'). Operación del borrador: `{ estado, error }`. Elegir el que ya tiene no cambia nada. */
export function elegirTemaEnBorrador(estado, { horarioId, tema } = {}) {
  const e = normalizarHorarioTop(estado);
  const h = horarioDe(e, horarioId);
  if (!h) return { estado: e, error: TEXTOS_FRANJAS.horario };
  const nuevo = normalizarPresentacion({ tema }).tema;
  const actual = h.presentacion ? normalizarPresentacion(h.presentacion).tema : 'claro';
  if (nuevo === actual) return { estado: e, error: null };
  const presentacion = { ...normalizarPresentacion(h.presentacion), tema: nuevo };
  return { estado: { ...e, horarios: e.horarios.map((x) => (x.id === horarioId ? { ...x, presentacion } : x)) }, error: null };
}

/** Añadir una franja (sin horas, continúa a la última, como siempre). Con horas imposibles, se dice: no se añade. */
export function anadirFranjaEnBorrador(estado, { horarioId, inicio = '', fin = '', etiqueta = '' } = {}) {
  const e = normalizarHorarioTop(estado);
  if (!horarioDe(e, horarioId)) return { estado: e, error: TEXTOS_FRANJAS.horario };
  if ((inicio || fin) && !horasValidas(inicio, fin)) return { estado: e, error: TEXTOS_FRANJAS.horas };
  return { estado: anadirFila(e, horarioId, { inicio, fin, etiqueta }), error: null };
}

/** Cambiar las horas o el nombre de una franja. 🐛 P15: con horas imposibles AVISA (antes se ignoraba en silencio). */
export function editarFranjaEnBorrador(estado, { horarioId, filaId, inicio, fin, etiqueta, temporadaId = null } = {}) {
  const e = normalizarHorarioTop(estado);
  const h = horarioDe(e, horarioId);
  if (!h) return { estado: e, error: TEXTOS_FRANJAS.horario };
  const f = h.filas.find((x) => x.id === filaId);
  if (!f) return { estado: e, error: TEXTOS_FRANJAS.no_existe };
  const conHoras = f.tipo === 'hora' || (f.tipo === 'separador' && f.inicio && f.fin);
  /* D-I9 — viendo otra temporada, una franja que también es de otras cambia SOLO sus horas de esa temporada. */
  const temporada = temporadaId ? temporadasDe(h).find((t) => t.id === temporadaId) || null : null;
  const soloDeEsa = temporada && Array.isArray(f.enTemporadas) && f.enTemporadas.length === 1 && f.enTemporadas[0] === temporada.id;
  if (temporada && !temporada.principal && !soloDeEsa && conHoras && (inicio !== undefined || fin !== undefined)) {
    const actuales = horasEnTemporada(f, temporada.id);
    const horas = { inicio: inicio !== undefined ? inicio : actuales.inicio, fin: fin !== undefined ? fin : actuales.fin };
    if (!horasValidas(horas.inicio, horas.fin)) return { estado: e, error: TEXTOS_FRANJAS.horas };
    const r = ponerHorasDeTemporada(f, temporada.id, horas);
    const conEtiqueta = etiqueta !== undefined ? { ...r.obj, etiqueta: String(etiqueta).trim() } : r.obj;
    return { estado: { ...e, horarios: e.horarios.map((x) => (x.id !== horarioId ? x : { ...x, filas: x.filas.map((y) => (y.id === filaId ? conEtiqueta : y)) })) }, error: null };
  }
  if (conHoras && (inicio !== undefined || fin !== undefined)
    && !horasValidas(inicio !== undefined ? inicio : f.inicio, fin !== undefined ? fin : f.fin)) {
    return { estado: e, error: TEXTOS_FRANJAS.horas };
  }
  return { estado: editarFila(e, horarioId, filaId, { inicio, fin, etiqueta }), error: null };
}

/** Quitar una franja. Las actividades que caían en ella NO se borran ni se mueven: conservan su hora (HT F2). */
export function quitarFranjaEnBorrador(estado, { horarioId, filaId } = {}) {
  const e = normalizarHorarioTop(estado);
  const h = horarioDe(e, horarioId);
  if (!h) return { estado: e, error: TEXTOS_FRANJAS.horario };
  if (!h.filas.some((x) => x.id === filaId)) return { estado: e, error: TEXTOS_FRANJAS.no_existe };
  return { estado: eliminarFila(e, horarioId, filaId), error: null };
}

/**
 * «Generar franjas»: sustituye las del horario por unas regulares (desde, hasta, cada y descanso). Antes de aplicar se
 * mira el impacto (`impactoRegenerarFranjas`, el aviso de siempre): si alguna actividad quedaría fuera de todas, no se
 * aplica sin `confirmado` y se devuelve la `pregunta` (con el mismo estado: no es un paso). Las actividades no se tocan.
 *   { estado, error, pregunta?: { bloques, huerfanos }, franjas }
 */
export function generarFranjasEnBorrador(estado, { horarioId, desde, hasta, intervalo = 60, descanso = 0, confirmado = false } = {}) {
  const e = normalizarHorarioTop(estado);
  if (!horarioDe(e, horarioId)) return { estado: e, error: TEXTOS_FRANJAS.horario, franjas: [] };
  if (!horasValidas(desde, hasta)) return { estado: e, error: TEXTOS_FRANJAS.horas, franjas: [] };
  const franjas = generarFranjas({ desde: normalizarHora(desde), hasta: normalizarHora(hasta), intervalo, descanso });
  if (!franjas.length) return { estado: e, error: TEXTOS_FRANJAS.ninguna, franjas };
  const impacto = impactoRegenerarFranjas(e, horarioId, franjas);
  if (!impacto.seguro && !confirmado) return { estado: e, error: null, pregunta: { bloques: impacto.bloques, huerfanos: impacto.huerfanos }, franjas };
  return { estado: regenerarFranjas(e, horarioId, franjas), error: null, franjas };
}

/** Las franjas con hora de un día que están libres en el borrador (para «crear rápido» tocándolas, `docs/20` §11.2). */
export function franjasLibresDelDia(franjas, clases) {
  const ocupada = (f) => lista(clases).some((c) => c.inicio < f.fin && f.inicio < c.fin);
  return lista(franjas).filter((f) => f.conHora && f.minutos > 0 && !ocupada(f));
}

/* ── 2 ter · LO QUE SE VE EN EL EDITOR ─────────────────────────────────── */

/**
 * La semana del borrador, para pintarla (`docs/20` §11.2: «la misma agenda, solo de este horario»). Derivado; no se
 * guarda. Los siete días de lunes a domingo siempre (TP-18: no se reordenan), y detrás las columnas sin día de la semana
 * (horarios antiguos), con su nombre. Cada clase con su nombre, color, aula y si coincide con otra de este horario.
 *   { dias: [{ clave, dia, nombre, corto, columnaId, clases: [...] }], total }
 */
export function semanaDelBorrador(borrador, { asignaturas = [], temporadaId = null } = {}) {
  if (!esObjeto(borrador) || !esObjeto(borrador.estado)) return { dias: [], total: 0 };
  const e = borrador.estado;
  const horario = e.horarios.find((h) => h.id === borrador.horarioId);
  if (!horario) return { dias: [], total: 0 };
  const todas = [...lista(asignaturas), ...lista(borrador.asignaturasNuevas)];
  /* D-I9 — viendo una temporada, cada clase con sus horas de esa temporada (y las coincidencias, con esas horas). Las
     clases son las mismas: no se duplica nada. `horasTemporada` (las guardadas) va a la hoja para poder cambiarlas. */
  const temporadas = temporadasDe(horario);
  const temporada = temporadaId ? temporadas.find((t) => t.id === temporadaId) || null : null;
  const originales = new Map(e.bloques.filter((b) => b.horarioId === horario.id).map((b) => [b.id, b]));
  const propias = [...originales.values()].map((b) => bloqueEnTemporada(b, temporada));
  const columnas = columnasDe(horario);
  const decorar = (b) => {
    const act = e.actividades.find((a) => a.id === b.actividadId) || null;
    const choques = conflictosCon({ ...e, bloques: propias }, b, { ignorarId: b.id });
    return {
      id: b.id, inicio: b.inicio, fin: b.fin, columnaId: b.columnaId,
      nombre: (act ? nombreDeActividad(act, todas) : '') || b.titulo || 'Sin nombre',
      color: b.colorPropio || (act && act.color) || '',
      aula: b.ubicacion || (act && act.ubicacion) || '',
      profesor: (act && act.persona) || '',
      material: act ? act.material : [],
      notas: b.notas || '',
      actividadId: b.actividadId,
      /* El vínculo con Estudios (`docs/20` §9.3): su asignatura, y si todavía existe. */
      asignaturaId: (act && act.asignaturaId) || null,
      vinculoExiste: Boolean(act && act.asignaturaId && todas.some((x) => x && x.id === act.asignaturaId)),
      recurrencia: b.recurrencia,
      coincide: choques.length > 0,
      /* D-I9 — las horas de siempre (las de la temporada principal) y las de las demás temporadas. */
      horasPrincipal: { inicio: originales.get(b.id).inicio, fin: originales.get(b.id).fin },
      horasTemporada: temporadas.filter((t) => !t.principal).reduce((acc, t) => {
        const g = originales.get(b.id).horasTemporada;
        if (g && g[t.id]) acc[t.id] = horasEnTemporada(originales.get(b.id), t.id);
        return acc;
      }, {}),
    };
  };
  const ordenar = (xs) => xs.slice().sort((a, b) => (a.inicio < b.inicio ? -1 : a.inicio > b.inicio ? 1 : a.fin < b.fin ? -1 : 1));
  const dias = DIAS_SEMANA.map((d) => {
    const cols = columnas.filter((c) => c.dia === d.dia);
    const ids = new Set(cols.map((c) => c.id));
    return {
      clave: `dia-${d.dia}`, dia: d.dia, nombre: d.label, corto: d.label.slice(0, 3),
      columnaId: cols[0] ? cols[0].id : null,
      clases: ordenar(propias.filter((b) => ids.has(b.columnaId)).map(decorar)),
    };
  });
  for (const c of columnas.filter((x) => !DIAS_SEMANA.some((d) => d.dia === x.dia))) {
    dias.push({ clave: `col-${c.id}`, dia: null, nombre: c.nombre || 'Sin día', corto: (c.corto || c.nombre || '').slice(0, 3), columnaId: c.id, clases: ordenar(propias.filter((b) => b.columnaId === c.id).map(decorar)) });
  }
  return { dias, total: propias.length };
}

/** Copiar un día del borrador a otro (`docs/20` §11.2: «Copiar este día a…»; con `sustituir`, lo que había se va). */
export function copiarDiaEnBorrador(estado, { horarioId, origenColumnaId, diaDestino, sustituir = false, hoy } = {}) {
  let e = normalizarHorarioTop(estado);
  if (!e.horarios.some((h) => h.id === horarioId)) return { estado: e, error: TEXTOS_BORRADOR.no_existe };
  if (!Number.isInteger(diaDestino) || diaDestino < 1 || diaDestino > 7) return { estado: e, error: TEXTOS_HOJA.sin_dias };
  const c = columnaDelDia(e, horarioId, diaDestino);
  if (c.columna.id === origenColumnaId) return { estado: e, error: 'Elige otro día.' };
  const origen = e.bloques.filter((b) => b.horarioId === horarioId && b.columnaId === origenColumnaId);
  if (!origen.length) return { estado: e, error: 'Ese día está vacío.' };
  const yaHay = e.bloques.filter((b) => b.horarioId === horarioId && b.columnaId === c.columna.id);
  if (yaHay.length && !sustituir) return { estado: e, error: `Ese día ya tiene ${yaHay.length} ${yaHay.length === 1 ? 'actividad' : 'actividades'}.`, existentes: yaHay.length };
  e = c.estado;
  const quitar = new Set(yaHay.map((b) => b.id));
  const copias = origen.map((b) => normalizarBloque({ ...b, id: uid(), columnaId: c.columna.id, creadoEn: hoy, actualizadoEn: hoy }));
  return {
    estado: {
      ...e,
      bloques: [...e.bloques.filter((b) => !quitar.has(b.id)), ...copias],
      excepciones: e.excepciones.filter((x) => !x.bloqueId || !quitar.has(x.bloqueId)),
    },
    copiados: copias.length, error: null,
  };
}

/* ── 3 · LO QUE CAMBIA (en palabras) ─────────────────────────────────────── */

const nombreDelDia = (horario, columnaId) => {
  const c = lista(horario && horario.columnas).find((x) => x.id === columnaId);
  if (!c) return 'un día sin elegir';
  const d = DIAS_SEMANA.find((x) => x.dia === c.dia);
  return d ? d.label.toLowerCase() : (c.nombre || 'un día sin elegir');
};
const nombreDelBloque = (b, actividades, asignaturas) => {
  const a = lista(actividades).find((x) => x.id === b.actividadId);
  return (a ? nombreDeActividad(a, asignaturas) : '') || b.titulo || 'Sin nombre';
};
const fechaLegible = (f) => {
  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  return diaQueExiste(f) ? `${Number(f.slice(8, 10))} de ${MESES[Number(f.slice(5, 7)) - 1]}` : 'un día';
};

/**
 * Lo que cambia entre dos contenidos de un horario (`contenidoDeVersion`), en palabras y agrupado (`docs/20` §11.3):
 *   { total, anadidas, cambiadas, quitadas, dias, otros, lineas }
 * Cada línea empieza por «+», «~» o «−». Derivado: no se guarda nunca (`docs/19` §6.2).
 */
export function diferenciasEntreContenidos(antes, despues, { asignaturas = [], actividades = [] } = {}) {
  const vacio = { total: 0, anadidas: [], cambiadas: [], quitadas: [], dias: [], otros: [], lineas: [] };
  if (!esObjeto(antes) || !esObjeto(despues)) return vacio;
  const acts = [...lista(actividades), ...lista(despues.actividadesUsadas), ...lista(antes.actividadesUsadas)];
  const hA = antes.horario; const hD = despues.horario;
  const porIdA = new Map(lista(antes.bloques).map((b) => [b.id, b]));
  const porIdD = new Map(lista(despues.bloques).map((b) => [b.id, b]));
  const linea = (b, h) => `${nombreDelBloque(b, acts, asignaturas)} · ${nombreDelDia(h, b.columnaId)} ${b.inicio}–${b.fin}`;
  const anadidas = []; const cambiadas = []; const quitadas = [];
  for (const b of porIdD.values()) {
    const a = porIdA.get(b.id);
    if (!a) { anadidas.push({ id: b.id, linea: `+ ${linea(b, hD)}` }); continue; }
    if (textoParaComparar(a) === textoParaComparar(b)) continue;
    const nombre = nombreDelBloque(b, acts, asignaturas);
    const partes = [];
    if (a.columnaId !== b.columnaId) partes.push(`pasa al ${nombreDelDia(hD, b.columnaId)}`);
    if (a.inicio !== b.inicio || a.fin !== b.fin) partes.push(`${partes.length ? 'de' : 'pasa a'} ${b.inicio}–${b.fin}`);
    if (!partes.length) partes.push('cambia');
    cambiadas.push({ id: b.id, linea: `~ ${nombre} (${nombreDelDia(hA, a.columnaId)} ${a.inicio}–${a.fin}) ${partes.join(' ')}` });
  }
  for (const a of porIdA.values()) if (!porIdD.has(a.id)) quitadas.push({ id: a.id, linea: `− ${linea(a, hA)}` });

  /* Los cambios de un día (excepciones): agrupados por fecha, sin detalle técnico. */
  const exA = new Map(lista(antes.excepciones).map((x) => [x.id, textoCanonico(x)]));
  const exD = new Map(lista(despues.excepciones).map((x) => [x.id, textoCanonico(x)]));
  const fechas = new Set();
  for (const x of lista(despues.excepciones)) if (exA.get(x.id) !== exD.get(x.id)) fechas.add(x.fecha);
  for (const x of lista(antes.excepciones)) if (!exD.has(x.id)) fechas.add(x.fecha);
  const dias = [...fechas].sort().map((f) => ({ fecha: f, linea: `~ Cambios solo del ${fechaLegible(f)}` }));

  /* Lo del propio horario (nombre, franjas…) y de las actividades que el borrador cambió. */
  const otros = [];
  if (esObjeto(hA) && esObjeto(hD)) {
    if ((hA.nombre || '') !== (hD.nombre || '')) otros.push({ linea: `~ El horario pasa a llamarse «${hD.nombre || 'Horario nuevo'}»` });
    if (textoCanonico(hA.filas) !== textoCanonico(hD.filas)) otros.push({ linea: '~ Cambian las franjas horarias' });
    /* C-98 — el tema de su cuadrícula, en palabras (no es «otros datos»). */
    const temaA = hA.presentacion === undefined ? null : normalizarPresentacion(hA.presentacion).tema;
    const temaD = hD.presentacion === undefined ? null : normalizarPresentacion(hD.presentacion).tema;
    if ((temaA || 'claro') !== (temaD || 'claro')) otros.push({ linea: `~ El horario se verá en tema ${temaD === 'oscuro' ? 'oscuro' : 'claro'}` });
    /* Un día de la semana que el horario no tenía y aparece al poner algo en él no es un cambio aparte: los días son los
       siete (P2). Sí cuenta un día que cambia o desaparece, y una columna nueva sin día de la semana. */
    const idsA = new Set(lista(hA.columnas).map((c) => c && c.id));
    const sinFilasNiNombre = (h, soloLasDeAntes) => textoCanonico({
      ...h, nombre: null, filas: null, presentacion: null,
      columnas: lista(h.columnas).filter((c) => !soloLasDeAntes || !c || idsA.has(c.id) || !c.dia).map((c) => ({ ...c, posicion: null })),
    });
    if (sinFilasNiNombre(hA, false) !== sinFilasNiNombre(hD, true)) otros.push({ linea: '~ Cambian otros datos del horario' });
  }
  const actsA = new Map(lista(antes.actividadesUsadas).map((x) => [x.id, x]));
  for (const x of lista(despues.actividadesUsadas)) {
    const previa = actsA.get(x.id);
    if (previa && textoCanonico(previa) !== textoCanonico(x)) {
      otros.push({ linea: `~ ${nombreDeActividad(x, asignaturas) || 'Una actividad'} cambia en todos tus horarios` });
    }
  }

  const lineas = [...anadidas, ...cambiadas, ...quitadas, ...dias, ...otros].map((x) => x.linea);
  return { total: lineas.length, anadidas, cambiadas, quitadas, dias, otros, lineas };
}

/** El contenido del horario en el borrador (mismo formato que una versión: `contenidoDeVersion`). */
export const contenidoDelBorrador = (borrador) => (esObjeto(borrador) ? contenidoDeVersion(borrador.estado, borrador.horarioId) : null);

/** Lo que el borrador cambia respecto de cómo estaba al abrirlo. */
export function diferenciasDelBorrador(borrador, { asignaturas = [] } = {}) {
  if (!esObjeto(borrador)) return diferenciasEntreContenidos(null, null);
  return diferenciasEntreContenidos(borrador.base, contenidoDelBorrador(borrador), {
    asignaturas: [...lista(asignaturas), ...lista(borrador.asignaturasNuevas)],
    actividades: borrador.estado.actividades,
  });
}

/** ¿Tiene el borrador algo distinto de lo que había al abrirlo? (Deshacer hasta el principio lo deja sin cambios.) */
export const hayCambiosEnBorrador = (borrador) => esObjeto(borrador)
  && textoParaComparar(contenidoDelBorrador(borrador)) !== borrador.baseTexto;

/** Las asignaturas nuevas que el borrador TODAVÍA usa (si se deshizo la clase que la creó, ya no va). */
export function asignaturasDelBorrador(borrador) {
  if (!esObjeto(borrador)) return [];
  const usadas = new Set(lista(borrador.estado.actividades).map((a) => a.asignaturaId).filter(Boolean));
  return lista(borrador.asignaturasNuevas).filter((a) => usadas.has(a.id));
}

/* ── 4 · COMPONER Y CONFIRMAR (sin escribir) ─────────────────────────────── */

/**
 * El `horarioTop` de AHORA con el horario del borrador encima (`docs/19` §6.3). No escribe nada.
 * · Del horario se toma lo del borrador salvo su estado (`activo`, `archivado`) y `creadoEn`, que son los de ahora.
 * · Sus bloques y excepciones se sustituyen por los del borrador; lo de los demás horarios es lo de ahora.
 * · Actividades: las nuevas del borrador se añaden; las que el borrador cambió se llevan; las demás, las de ahora.
 * Devuelve `null` si el horario ya no existe ahora.
 */
export function componerBorrador(estadoAhora, borrador) {
  if (!esObjeto(estadoAhora) || !esObjeto(borrador) || !esObjeto(borrador.estado)) return null;
  /* Se parte de lo guardado TAL CUAL (como `recuperarVersionEnEstado`): normalizarlo aquí cambiaría campos que no son
     del borrador (el testigo de la guardia, lo que esta versión de la app no conoce). */
  const ahora = estadoAhora;
  const id = borrador.horarioId;
  const actual = lista(ahora.horarios).find((h) => esObjeto(h) && h.id === id);
  if (!actual) return null;
  const p = partesDelHorario(borrador.estado, id);
  const pa = partesDelHorario(ahora, id);
  const horario = { ...copiar(p.horario), id };
  for (const k of ['activo', 'archivado', 'creadoEn']) {
    if (actual[k] === undefined) delete horario[k]; else horario[k] = actual[k];
  }
  const alAbrir = new Map(lista(borrador.actividadesAlAbrir).map((a) => [a.id, textoCanonico(a)]));
  const delBorrador = new Map(lista(borrador.estado.actividades).map((a) => [a.id, a]));
  const cambiadas = new Set([...delBorrador.values()].filter((a) => alAbrir.has(a.id) && alAbrir.get(a.id) !== textoCanonico(a)).map((a) => a.id));
  const idsAhora = new Set(lista(ahora.actividades).filter(esObjeto).map((a) => a.id));
  const nuevas = [...delBorrador.values()].filter((a) => !alAbrir.has(a.id) && !idsAhora.has(a.id));
  const propiasAhora = new Set(pa.excepciones);
  return {
    ...ahora,
    horarios: lista(ahora.horarios).map((h) => (esObjeto(h) && h.id === id ? horario : h)),
    bloques: [...lista(ahora.bloques).filter((b) => !(esObjeto(b) && b.horarioId === id)), ...copiar(p.bloques)],
    excepciones: [...lista(ahora.excepciones).filter((x) => !propiasAhora.has(x)), ...copiar(p.excepciones)],
    actividades: [
      ...lista(ahora.actividades).map((a) => (esObjeto(a) && cambiadas.has(a.id) ? copiar(delBorrador.get(a.id)) : a)),
      ...copiar(nuevas),
    ],
  };
}

/**
 * Las coincidencias que el borrador introduciría si se guardara ahora (para marcarlas en la vista previa, `docs/20`
 * §10.1). Es la MISMA comprobación que bloquea al guardar. `null` si no se puede comprobar.
 */
export function coincidenciasDelBorrador(estadoAhora, borrador, { hoy, asignaturas = [] } = {}) {
  const siguiente = componerBorrador(estadoAhora, borrador);
  if (!siguiente) return null;
  return comprobarCambio(estadoAhora, siguiente, { hoy, asignaturas });
}

/**
 * El `horarioTop` que resultaría de guardar el borrador sobre lo de AHORA. No escribe nada.
 *
 *   { aplicado, estado, motivo, texto, antes, despues, diferencias, avisos, asignaturasNuevas, coincidencias? }
 *
 * Bloquea (y `estado` es EL MISMO objeto que llegó):
 *   · `datos`, `no_existe`, `archivado`;
 *   · `cambio_mientras`: el horario de ahora ya no es el del principio del borrador (`docs/20` §11.3). Con
 *     `sustituir: true` («Sustituir por lo mío») se sigue; nunca se mezcla a ciegas (`docs/19` §6.2);
 *   · `sin_cambios`;
 *   · `horas`: alguna actividad del horario con horas imposibles (`docs/19` §4.4);
 *   · `coincide`: N-1, la agenda entera de ahora contra la de después (`comprobarCambio`).
 * Los problemas de estructura que no bloquean (`validarEstructura` de siempre) los añade la pantalla.
 */
export function confirmarBorradorEnEstado(estadoAhora, borrador, { hoy, asignaturas = [], sustituir = false } = {}) {
  const no = (motivo, extra = {}) => ({ aplicado: false, estado: estadoAhora, motivo, texto: TEXTOS_BORRADOR[motivo], ...extra });
  if (!esObjeto(estadoAhora) || !esObjeto(borrador) || !esObjeto(borrador.estado) || !diaQueExiste(hoy)) return no('datos');
  const ahora = normalizarHorarioTop(estadoAhora);
  const actual = ahora.horarios.find((h) => h.id === borrador.horarioId);
  if (!actual) return no('no_existe');
  if (estadoDeHorario(actual, hoy).id === 'archivado') return no('archivado');
  /* `antes` es lo guardado TAL CUAL (lo que irá a la versión automática y lo que la confirmación protegida vuelve a leer
     para saber que no cambió); las comparaciones, normalizadas y sin marcas de tiempo. */
  const antes = contenidoDeVersion(estadoAhora, borrador.horarioId);
  if (textoParaComparar(contenidoNormalizado(estadoAhora, borrador.horarioId)) !== borrador.baseTexto && !sustituir) {
    return no('cambio_mientras', { antes, base: borrador.base });
  }
  const siguiente = componerBorrador(estadoAhora, borrador);
  if (!siguiente) return no('no_existe');
  const despues = contenidoDeVersion(siguiente, borrador.horarioId);
  const todas = [...lista(asignaturas), ...asignaturasDelBorrador(borrador)];
  const antesN = contenidoNormalizado(estadoAhora, borrador.horarioId);
  const despuesN = contenidoNormalizado(siguiente, borrador.horarioId);
  const diferencias = diferenciasEntreContenidos(antesN, despuesN, { asignaturas: todas, actividades: normalizarHorarioTop(siguiente).actividades });
  if (textoParaComparar(despuesN) === textoParaComparar(antesN)) return no('sin_cambios', { antes, despues, diferencias });
  if (despuesN.bloques.some((b) => !duracionMinutos(b.inicio, b.fin))) return no('horas', { antes, despues, diferencias });
  const cambio = comprobarCambio(estadoAhora, siguiente, { hoy, asignaturas: todas });
  if (!cambio) return no('datos');
  if (!cambio.puedeGuardar) {
    return no('coincide', { antes, despues, diferencias, coincidencias: [...cambio.nuevas, ...cambio.agravadas], mensaje: cambio.mensaje });
  }
  return {
    aplicado: true, estado: siguiente, motivo: '', texto: '', antes, despues, diferencias,
    asignaturasNuevas: asignaturasDelBorrador(borrador),
  };
}

/* ── 5 · CONFIRMAR DE VERDAD: COPIA `confirmacion` + GUARDADO PROTEGIDO (`docs/19` §6.4, §18.7 y §18.10) ───────────── */

export const TEXTOS_CONFIRMAR = Object.freeze({
  guardado: 'Guardado en tu agenda.',
  no_al_dia: 'Tu último cambio del horario todavía no ha llegado a tu cuenta. Espera a que llegue y vuelve a intentarlo. Tu borrador sigue intacto.',
  solo_lectura: 'Tu horario está en solo lectura en esta aplicación. Tu borrador sigue intacto.',
  sin_comprobar: 'No se puede comprobar que tus versiones anteriores están a salvo. Tu borrador sigue intacto. Inténtalo con conexión.',
  incompleto: 'No se puede guardar ahora: tu historial de versiones está incompleto y no se puede hacer la copia de antes del cambio. Tu borrador sigue intacto. No se ha borrado nada.',
  formato_nuevo: 'No se puede guardar ahora: tu historial se guardó con una versión más nueva de JosStyle. Recarga la aplicación. Tu borrador sigue intacto.',
  copia_no: 'No se ha guardado nada: no se ha podido guardar ni comprobar la copia de tu horario de antes. Tu borrador sigue intacto.',
  cambio_mientras: 'Tu horario ha cambiado mientras se guardaba la copia. No se ha guardado nada; tu borrador sigue intacto.',
  no_guardado: 'No se ha podido guardar. Tu borrador sigue intacto. Tu agenda no ha cambiado.',
});

/** El nombre de la copia automática de antes de guardar (`docs/20` §11.4: una automática se reconoce por su motivo). */
export const nombreDeCopiaConfirmacion = (horario) => `Antes de guardar cambios en «${(horario && horario.nombre) || 'tu horario'}»`;

/**
 * Guarda el borrador en la agenda, en este orden (y si un paso no llega, no se sigue):
 *   1. lo de ahora está confirmado en la cuenta y Horarios no está en solo lectura;
 *   2. el historial de versiones se puede leer y modificar (si no, no se guarda: `docs/20` §11.3);
 *   3. el plan (`confirmarBorradorEnEstado`): todo lo que bloquea, N-1 incluido. Si bloquea, no se escribe nada;
 *   4. la copia de lo de ahora como versión automática `confirmacion` (una idéntica ya guardada se reutiliza); si no se
 *      puede guardar o comprobar, no se sigue;
 *   5. lo de ahora sigue siendo lo copiado (si cambió, no se guarda: la copia queda, inofensiva);
 *   6. el horario, por el guardado protegido de siempre (`guardar(estado, { asignaturasNuevas })`, que lo escribe con
 *      las asignaturas nuevas en UNA operación).
 *
 *   { resultado: 'guardado' | 'pendiente' | 'no_aplicado' | 'copia_no' | 'no_guardado', texto, motivo?, plan?, copia? }
 *
 * El borrador no lo toca nunca: lo cierra quien llama, y solo con `guardado` (o `pendiente`, que el escritor dirá).
 */
export async function confirmarBorrador({
  escritor, leerEstado, guardar, borrador, hoy, asignaturas = [], sustituir = false, crypto = globalThis.crypto,
} = {}) {
  const fin = (resultado, texto, extra = {}) => ({ resultado, texto, ...extra });
  const s0 = leerEstado();
  if (s0.soloLectura) return fin('no_aplicado', TEXTOS_CONFIRMAR.solo_lectura, { motivo: 'solo_lectura' });
  if (!s0.alDia) return fin('no_aplicado', TEXTOS_CONFIRMAR.no_al_dia, { motivo: 'no_al_dia' });
  let lectura;
  try { lectura = await escritor.leer(); } catch (e) { lectura = { ok: false }; }
  if (!lectura || !lectura.ok) return fin('no_aplicado', TEXTOS_CONFIRMAR.sin_comprobar, { motivo: 'sin_comprobar' });
  const historial = estadoDelHistorial(lectura.vista);
  if (!historial.modificable) {
    return fin('no_aplicado', historial.aviso === 'formato_nuevo' ? TEXTOS_CONFIRMAR.formato_nuevo : TEXTOS_CONFIRMAR.incompleto, { motivo: historial.aviso || 'incompleto' });
  }
  const plan = confirmarBorradorEnEstado(s0.estado, borrador, { hoy, asignaturas, sustituir });
  if (!plan.aplicado) return fin('no_aplicado', plan.mensaje || plan.texto, { motivo: plan.motivo, plan });

  /* 4 · La copia de lo de ahora, antes de tocar nada. */
  const versiones = versionesDelHorario(lectura.vista, borrador.horarioId);
  const huella = await huellaDeContenido(plan.antes, crypto);
  const yaHabia = versionIgual(versiones, plan.antes, { huella, automatica: true });
  let copia;
  if (yaHabia) copia = { id: yaHabia.id, reutilizada: true };
  else {
    let r;
    try {
      r = await escritor.crearVersion({
        contenido: plan.antes, motivo: 'confirmacion', nombre: nombreDeCopiaConfirmacion(plan.antes.horario),
        resumen: resumenDeContenido(plan.antes, { antesDeConfirmar: true }), huella,
      });
    } catch (e) { r = { estado: 'error' }; }
    if (!r || r.estado !== 'confirmada') return fin('copia_no', TEXTOS_CONFIRMAR.copia_no, { copia: { estado: r && r.estado, motivo: (r && r.motivo) || null } });
    copia = { id: r.opId, reutilizada: false };
  }

  /* 5 · Lo de ahora tiene que seguir siendo lo copiado. */
  const s1 = leerEstado();
  const ahora = s1.alDia && !s1.soloLectura ? contenidoDeVersion(s1.estado, borrador.horarioId) : null;
  if (!ahora || textoDelContenido(ahora) !== textoDelContenido(plan.antes)) return fin('no_aplicado', TEXTOS_CONFIRMAR.cambio_mientras, { motivo: 'cambio_mientras', copia });
  const plan1 = confirmarBorradorEnEstado(s1.estado, borrador, { hoy, asignaturas, sustituir });
  if (!plan1.aplicado) return fin('no_aplicado', plan1.mensaje || plan1.texto, { motivo: plan1.motivo, plan: plan1, copia });

  /* 6 · El horario, por el guardado protegido de siempre (con sus asignaturas nuevas, en la misma operación). */
  let res;
  try { res = await guardar(plan1.estado, { asignaturasNuevas: plan1.asignaturasNuevas }); } catch (e) { res = { ok: false }; }
  if (res && res.ok) return fin('guardado', TEXTOS_CONFIRMAR.guardado, { copia, plan: plan1 });
  if (res && res.pendiente) return fin('pendiente', (res.error && res.error.message) || TEXTOS_CONFIRMAR.no_al_dia, { copia, plan: plan1 });
  return fin('no_guardado', (res && res.error && res.error.message) ? `${res.error.message} ${TEXTOS_CONFIRMAR.no_guardado}` : TEXTOS_CONFIRMAR.no_guardado, { copia, plan: plan1 });
}
