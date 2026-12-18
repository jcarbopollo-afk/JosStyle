/* ===========================================================================
   🗂 HORARIOS · TEMPORADAS HORARIAS (D-I9, Josué 2026-12-07, `docs/22` §12)
   ===========================================================================
   *"Quiero una sola planificación con dos temporadas horarias: octubre a mayo, y septiembre y junio. La aplicación debe
   seleccionar automáticamente la temporada correspondiente según la fecha actual. También quiero poder consultar y
   cambiar manualmente la temporada. No quiero duplicar todas las actividades."*

   El modelo (lo conocen los normalizadores de `horario.js`; nada se duplica):

     horario.temporadas      [] | [{ id, nombre, meses: [1..12], principal }]
                             · UNA es la principal: sus horas son las de siempre (`bloque.inicio`/`fin`, `fila.inicio`/`fin`)
                               y le tocan los meses que no son de ninguna otra.
                             · Las demás dicen sus meses (septiembre y junio: [9, 6]) y no se pisan entre ellas.
     horario.temporadaManual '' | id   · '' = automática (por la fecha). Un id = elegida a mano hasta volver a automática.
     bloque.horasTemporada   { [id]: { inicio, fin } }   · solo donde la hora CAMBIA; sin entrada = la de la principal.
     fila.horasTemporada     igual, para las franjas (también las de «Descanso», D-I10).
     fila.enTemporadas       [] | [ids]   · en qué temporadas existe la franja; vacío = en todas. Un descanso de
                                            septiembre y junio no existe de octubre a mayo, y al revés.
     fila.enDias             [] | [1..7]  · en qué días de la semana existe la franja (1 = lunes); vacío o ausente = en
                                            todos, como siempre. Un descanso que solo hay lunes, martes y jueves (el hueco
                                            entre dos clases solo existe esos días) no aparece el miércoles ni el viernes.

   Este archivo es puro y no importa `horario.js` (que sí lo importa a él): no guarda, no llama a la red, no cambia lo
   que recibe. Lo que no entiende (unas temporadas mal formadas) NO se borra: el normalizador lo conserva y aquí se trata
   como «sin temporadas», con las horas de siempre. Así nunca se pierde una hora.
   =========================================================================== */

const esObjeto = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const lista = (x) => (Array.isArray(x) ? x : []);

/** `HH:MM` o ''. Copia mínima de `normalizarHora` de `horario.js` (no se importa para no crear un ciclo). */
function hora(h) {
  const m = String(h || '').match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return '';
  const hh = Number(m[1]); const mm = Number(m[2]);
  if (hh > 23 || mm > 59) return '';
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}
const horasValidas = (x) => esObjeto(x) && !!hora(x.inicio) && !!hora(x.fin) && hora(x.inicio) < hora(x.fin);

export const NOMBRES_MESES = Object.freeze(['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto',
  'septiembre', 'octubre', 'noviembre', 'diciembre']);

/** Las plantillas de temporadas que se conocen (D-I9). Añadir una es añadir una entrada. */
export const PLANTILLAS_TEMPORADAS = Object.freeze({
  sep_jun: Object.freeze([
    Object.freeze({ id: 'principal', nombre: 'Octubre a mayo', meses: Object.freeze([10, 11, 12, 1, 2, 3, 4, 5]), principal: true }),
    Object.freeze({ id: 'sep_jun', nombre: 'Septiembre y junio', meses: Object.freeze([9, 6]), principal: false }),
  ]),
});

export const TEXTOS_TEMPORADAS = Object.freeze({
  titulo: 'Temporadas',
  automatica: 'Automática, según la fecha',
  manual: 'Elegida a mano',
  ahora: (n) => `Ahora se usa: ${n}`,
  volver: 'Volver a automática',
  ayuda: 'Las actividades son las mismas en todas las temporadas: solo cambian sus horas.',
  igual: (n) => `Igual que en ${n}`,
  noExiste: 'Esa temporada no existe en este horario.',
  sinTemporadas: 'Este horario no tiene temporadas.',
  horas: 'La hora tiene que acabar después de empezar.',
});

/* ── Normalizar (lo llaman los normalizadores de `horario.js`) ─────────────────────────────────────────────────────── */

/** Las temporadas de un horario, limpias: objetos con id de texto. Lo que no es un objeto con id se descarta (no es una
    temporada); el resto se conserva aunque esté incompleto (lo valida `temporadasValidas`). */
export function normalizarTemporadas(t) {
  return lista(t).filter((x) => esObjeto(x) && typeof x.id === 'string' && x.id.trim()).map((x) => ({
    ...x,
    id: x.id.trim(),
    nombre: String(x.nombre ?? '').trim(),
    meses: [...new Set(lista(x.meses).filter((m) => Number.isInteger(m) && m >= 1 && m <= 12))],
    principal: x.principal === true,
  }));
}

/** `{ [id]: { inicio, fin } }` con horas normalizadas. Una entrada que no tiene forma de horas se conserva tal cual (no
    se pierde), pero `horasEnTemporada` no la usa. */
export function normalizarHorasTemporada(h) {
  if (!esObjeto(h)) return {};
  const salida = {};
  for (const [id, v] of Object.entries(h)) {
    if (!id) continue;
    salida[id] = esObjeto(v) ? { ...v, inicio: hora(v.inicio) || String(v.inicio ?? ''), fin: hora(v.fin) || String(v.fin ?? '') } : v;
  }
  return salida;
}

/** Los días de una franja: enteros del 1 (lunes) al 7, sin repetir y en orden. */
export const normalizarEnDias = (x) => [...new Set(lista(x).filter((d) => Number.isInteger(d) && d >= 1 && d <= 7))].sort((a, b) => a - b);

export const normalizarEnTemporadas = (x) => [...new Set(lista(x).filter((id) => typeof id === 'string' && id.trim()).map((id) => id.trim()))];

/* ── Leer ───────────────────────────────────────────────────────────────────────────────────────────────────────── */

/**
 * ¿Se pueden usar las temporadas de este horario? Al menos dos, UNA principal, ids distintos y con nombre, y cada una de
 * las demás con meses que no se pisan con los de otra. Si no, el horario se usa como siempre (sin temporadas).
 */
export function temporadasValidas(horario) {
  const t = normalizarTemporadas(esObjeto(horario) ? horario.temporadas : null);
  if (t.length < 2) return false;
  if (t.filter((x) => x.principal).length !== 1) return false;
  if (new Set(t.map((x) => x.id)).size !== t.length || t.some((x) => !x.nombre)) return false;
  const vistos = new Set();
  for (const x of t.filter((y) => !y.principal)) {
    if (!x.meses.length) return false;
    for (const m of x.meses) { if (vistos.has(m)) return false; vistos.add(m); }
  }
  return vistos.size < 12; // a la principal le tiene que quedar al menos un mes
}

/** Las temporadas de un horario en orden (la principal primero), o [] si no se pueden usar. Con los meses de la principal
    calculados (los que no son de ninguna otra). */
export function temporadasDe(horario) {
  if (!temporadasValidas(horario)) return [];
  const t = normalizarTemporadas(horario.temporadas);
  const otros = new Set(t.filter((x) => !x.principal).flatMap((x) => x.meses));
  const principal = t.find((x) => x.principal);
  return [
    { ...principal, meses: [10, 11, 12, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter((m) => !otros.has(m)) },
    ...t.filter((x) => !x.principal),
  ];
}

const mesDe = (fecha) => {
  const m = /^\d{4}-(\d{2})-\d{2}$/.exec(String(fecha || ''));
  const n = m ? Number(m[1]) : NaN;
  return n >= 1 && n <= 12 ? n : null;
};

/**
 * La temporada que toca en una fecha: `{ id, nombre, principal, manual }`, o `null` si el horario no tiene temporadas.
 * · Elegida a mano (`temporadaManual` con un id que existe): esa, siempre, hasta volver a automática.
 * · Automática: la que tiene el mes de la fecha; si ninguna, la principal.
 */
export function temporadaDeFecha(horario, fecha) {
  const t = temporadasDe(horario);
  if (!t.length) return null;
  const manual = typeof horario.temporadaManual === 'string' ? t.find((x) => x.id === horario.temporadaManual) : null;
  if (manual) return { id: manual.id, nombre: manual.nombre, principal: manual.principal, manual: true };
  const mes = mesDe(fecha);
  const x = (mes && t.find((y) => !y.principal && y.meses.includes(mes))) || t[0];
  return { id: x.id, nombre: x.nombre, principal: x.principal, manual: false };
}

/** La temporada principal de un horario (o null). */
export const temporadaPrincipal = (horario) => temporadasDe(horario)[0] || null;

/** Las horas de un bloque o de una franja en una temporada: las suyas si las tiene, si no las de siempre. */
export function horasEnTemporada(obj, temporadaId) {
  const base = { inicio: obj ? obj.inicio : '', fin: obj ? obj.fin : '' };
  if (!obj || !temporadaId || !esObjeto(obj.horasTemporada)) return base;
  const h = obj.horasTemporada[temporadaId];
  return horasValidas(h) ? { inicio: hora(h.inicio), fin: hora(h.fin) } : base;
}

/** ¿Existe esta franja en esa temporada? Sin lista, en todas. */
export function filaEnTemporada(fila, temporadaId) {
  const en = normalizarEnTemporadas(fila && fila.enTemporadas);
  return !temporadaId || !en.length || en.includes(temporadaId);
}

/** ¿Existe esta franja ese día de la semana (1 = lunes)? Sin lista, todos los días; sin día (una columna que no es un
    día), también. */
export function filaEnDia(fila, dia) {
  const en = normalizarEnDias(fila && fila.enDias);
  return !Number.isInteger(dia) || !en.length || en.includes(dia);
}

const DIAS_CORTOS = ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'];
/** «lun, mar, jue» ('' sin días: todos). */
export const textoDias = (dias) => normalizarEnDias(dias).map((d) => DIAS_CORTOS[d - 1]).join(', ');

/**
 * Dónde existe una franja, en palabras, para que nadie edite una creyendo que es de otra temporada u otros días:
 * «Solo Septiembre y junio · lun, mar, jue». Vacío si existe en todas las temporadas y todos los días.
 */
export function alcanceDeFranja(fila, horario) {
  const partes = [];
  const t = temporadasDe(horario);
  const en = normalizarEnTemporadas(fila && fila.enTemporadas).filter((id) => t.some((x) => x.id === id));
  if (t.length && en.length && en.length < t.length) partes.push(`Solo ${en.map((id) => t.find((x) => x.id === id).nombre).join(' y ')}`);
  const dias = normalizarEnDias(fila && fila.enDias);
  if (dias.length && dias.length < 7) partes.push(textoDias(dias));
  return partes.join(' · ');
}

/** El bloque con las horas de la temporada puestas en `inicio`/`fin` (una copia; el original no cambia). Sin temporada o
    en la principal, el mismo objeto. */
export function bloqueEnTemporada(bloque, temporada) {
  if (!bloque || !temporada || temporada.principal) return bloque;
  const h = horasEnTemporada(bloque, temporada.id);
  return h.inicio === bloque.inicio && h.fin === bloque.fin ? bloque : { ...bloque, inicio: h.inicio, fin: h.fin };
}

/** Las franjas de un horario en una temporada: solo las que existen en ella, con sus horas de esa temporada. */
export function filasEnTemporada(filas, temporada) {
  if (!temporada) return lista(filas);
  return lista(filas).filter((f) => filaEnTemporada(f, temporada.id)).map((f) => {
    if (temporada.principal) return f;
    const h = horasEnTemporada(f, temporada.id);
    return h.inicio === f.inicio && h.fin === f.fin ? f : { ...f, inicio: h.inicio, fin: h.fin };
  });
}

/** «Septiembre y junio: 08:00–08:45» para enseñar las horas de otra temporada de un bloque. */
export const textoHorasTemporada = (nombre, h) => `${nombre}: ${h.inicio}–${h.fin}`;

/**
 * Los primeros de mes en los que puede cambiar la temporada de algún horario, desde `inicio` (exclusive) hasta `fin`
 * (incluido) o, sin `fin`, un año entero (las temporadas se repiten cada año). Lo usa el motor de coincidencias
 * (`activarHorario.js`) para mirar también los días de cada temporada.
 */
export function cambiosDeTemporada(horarios, inicio, fin = '') {
  const con = lista(horarios).some((h) => esObjeto(h) && temporadasValidas(h)
    && !(typeof h.temporadaManual === 'string' && normalizarTemporadas(h.temporadas).some((x) => x.id === h.temporadaManual)));
  const m = /^(\d{4})-(\d{2})-\d{2}$/.exec(String(inicio || ''));
  if (!con || !m) return [];
  let a = Number(m[1]); let mes = Number(m[2]);
  const salida = [];
  for (let n = 0; n < 13; n++) {
    mes += 1; if (mes > 12) { mes = 1; a += 1; }
    const f = `${String(a).padStart(4, '0')}-${String(mes).padStart(2, '0')}-01`;
    if (fin && f > fin) break;
    salida.push(f);
  }
  return salida;
}

/* ── Cambiar (puro: devuelve el horario nuevo; quien lo guarda es el borrador y su confirmación protegida) ─────────── */

/** Pone las temporadas de una plantilla en un horario que no tiene. Si ya tiene unas válidas, no las toca. */
export function conTemporadas(horario, plantilla = 'sep_jun') {
  const p = PLANTILLAS_TEMPORADAS[plantilla];
  if (!esObjeto(horario) || !p) return horario;
  if (temporadasValidas(horario)) return horario;
  return { ...horario, temporadas: p.map((x) => ({ ...x, meses: [...x.meses] })), temporadaManual: '' };
}

/** La temporada de una plantilla dentro de un horario: su id real (si el horario ya tiene una con los mismos meses). */
export function idDeTemporadaDePlantilla(horario, plantilla = 'sep_jun') {
  const p = PLANTILLAS_TEMPORADAS[plantilla];
  if (!p) return null;
  const otra = p.find((x) => !x.principal);
  const t = temporadasDe(horario);
  const igual = t.find((x) => !x.principal && x.meses.length === otra.meses.length && otra.meses.every((m) => x.meses.includes(m)));
  return igual ? igual.id : null;
}

/** Elegir a mano la temporada (`id`) o volver a automática (`''`). `{ horario, error }`. */
export function elegirTemporada(horario, id = '') {
  if (!temporadasValidas(horario)) return { horario, error: TEXTOS_TEMPORADAS.sinTemporadas };
  if (id && !temporadasDe(horario).some((x) => x.id === id)) return { horario, error: TEXTOS_TEMPORADAS.noExiste };
  return { horario: { ...horario, temporadaManual: id || '' }, error: null };
}

/**
 * Las horas de un bloque (o franja) en una temporada que no es la principal. `horas` null o iguales a las de siempre =
 * quitar la entrada (vuelve a «igual que la principal»). `{ obj, error }`.
 */
export function ponerHorasDeTemporada(obj, temporadaId, horas) {
  if (!esObjeto(obj) || !temporadaId) return { obj, error: TEXTOS_TEMPORADAS.noExiste };
  const actuales = esObjeto(obj.horasTemporada) ? { ...obj.horasTemporada } : {};
  if (!horas || (!horas.inicio && !horas.fin) || (hora(horas.inicio) === obj.inicio && hora(horas.fin) === obj.fin)) {
    delete actuales[temporadaId];
    return { obj: { ...obj, horasTemporada: actuales }, error: null };
  }
  if (!horasValidas(horas)) return { obj, error: TEXTOS_TEMPORADAS.horas };
  actuales[temporadaId] = { inicio: hora(horas.inicio), fin: hora(horas.fin) };
  return { obj: { ...obj, horasTemporada: actuales }, error: null };
}
