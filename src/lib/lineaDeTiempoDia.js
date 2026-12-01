/* ===========================================================================
   🗂 HORARIOS · FASE 3 · PASO 6 — LA LÍNEA DE TIEMPO DE LA VISTA DÍA
   ===========================================================================

   Encargo de Josué del 2026-11-29 (`docs/20` §3, §5.1–§5.3 y §12.3). Compone lo que pinta la vista Día de «Horario»
   para UNA fecha: dónde va cada actividad, cuánto mide, qué huecos se resumen, qué coincide, de qué horario es cada
   una y qué no ocurre ese día. **Pura**: no guarda, no llama a la red y no cambia lo que recibe.

   🚨 **NO ES UN SEGUNDO MOTOR.** Las actividades del día son exactamente las de `resolverDia` (`horario.js`): los
   horarios vigentes (`horarioVigente`: activos, no archivados y dentro de su `desde`–`hasta`), sus columnas visibles
   de ese día, las semanas alternas, los días libres, las cancelaciones, los cambios y lo añadido. Aquí no se decide
   qué sale y qué no: solo se coloca lo que el motor ya ha resuelto.
     · Coincidir es `seSolapan` (compartir un minuto; tocarse no es coincidir), la misma regla del paso 2 y de
       `conflictosDelDia`. Se CALCULA al pintar: no se guarda ninguna marca (C-92).
     · «Ahora» y «Después» son `ahoraMismo` y `siguiente` de `hoy.js`, los mismos de la vista Hoy, y solo hoy.
     · La chapa sale si cuentan más de un horario ese día (`horariosQueCuentan`, la regla de `resolverDia`).
     · Lo cancelado ese día («No hay este día», §5.2) sale del MISMO `resolverDia`, resuelto sin las cancelaciones de
       esa fecha: así una cancelación de un horario que no está vigente, de una semana que no toca o de una columna
       oculta tampoco aparece, porque esa actividad tampoco habría ocurrido.

   ⚠️ El modelo no tiene actividades que crucen la medianoche: `duracionMinutos` da 0 si el fin no es posterior al
   inicio. Una así se pinta en su hora de inicio con el alto mínimo y sus dos horas escritas: nunca desaparece, y no
   se le inventa una duración.

   La fecha llega siempre como parámetro (`AAAA-MM-DD` local), y «hoy» también: sin una fecha que existe no se pinta
   nada (`null`).
   =========================================================================== */

import {
  resolverDia, normalizarHorarioTop, minutosDe, duracionMinutos, seSolapan,
} from './horario';
import { horariosQueCuentan } from './estadosHorario';
import { ahoraMismo, siguiente, minutosAhora } from './hoy';
import { tituloDelDia } from './agendaDia';
import { fechaValida as diaQueExiste } from './helpers';

/** `docs/20` §5.2 — una hora mide 64 px. */
export const PX_POR_HORA = 64;
/** §5.2 — más de 90 minutos libres se resumen en una línea. */
export const HUECO_QUE_SE_RESUME = 90;
/** El alto mínimo que se dibuja (una actividad de 15 minutos mide 16 px). El área táctil se amplía aparte. */
export const ALTO_MINIMO = 16;

const pxDe = (minutos) => Math.round((minutos * PX_POR_HORA) / 60);
const aHora = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

/** Las dos letras de la chapa: las iniciales de las dos primeras palabras, o las dos primeras letras de una sola. */
export function inicialesDeHorario(nombre) {
  const palabras = String(nombre || '').trim().split(/\s+/).filter(Boolean);
  if (!palabras.length) return '';
  const letras = palabras.length > 1 ? palabras[0][0] + palabras[1][0] : palabras[0].slice(0, 2);
  return letras.toUpperCase();
}

/**
 * Las iniciales de cada horario, sin repetirse entre ellos («Conservatorio MH6» y «Curso MH6» no pueden ser los dos
 * «CM»: la chapa no distinguiría nada). Quien no comparte las suyas, las conserva; quien las comparte, toma la primera
 * variante (dos letras, tres, …) que no use nadie más. Devuelve `Map(id → iniciales)`. La usan la vista Día (con los
 * horarios de ese día) y la Semana (con los de la semana), para que una chapa no cambie de un día a otro.
 */
export function inicialesDistintas(horarios) {
  const lista = Array.isArray(horarios) ? horarios : [];
  const iniciales = new Map();
  const variantes = (n) => {
    const p = String(n || '').trim().split(/\s+/).filter(Boolean);
    const pegado = p.join('');
    return [inicialesDeHorario(n), (p[0] || '').slice(0, 2), (p[0] || '').slice(0, 3), pegado.slice(0, 3), pegado.slice(0, 4)]
      .map((v) => v.toUpperCase()).filter(Boolean);
  };
  const naturales = lista.map((h) => inicialesDeHorario(h.nombre));
  const usadas = new Set(naturales.filter((x, i) => naturales.indexOf(x) === i && naturales.lastIndexOf(x) === i));
  lista.forEach((h, i) => {
    const propia = naturales[i];
    if (naturales.indexOf(propia) === naturales.lastIndexOf(propia)) { iniciales.set(h.id, propia); return; }
    const elegida = variantes(h.nombre).find((x) => x !== propia && !usadas.has(x)) || propia;
    usadas.add(elegida);
    iniciales.set(h.id, elegida);
  });
  return iniciales;
}

/* Reparte en carriles lo que coincide: dentro de cada grupo de actividades que se solapan entre sí (también de forma
   encadenada), cada una va en el primer carril libre. Nada se esconde: dos a la vez se reparten el ancho. */
function repartirEnCarriles(eventos) {
  const grupos = [];
  for (const ev of eventos) {
    const grupo = grupos.find((g) => g.some((o) => seSolapan(o.evento, ev.evento)));
    if (grupo) grupo.push(ev); else grupos.push([ev]);
  }
  /* Unir los grupos que una actividad posterior conecta (A-B y C-D unidos por E). */
  let unido = true;
  while (unido) {
    unido = false;
    for (let i = 0; i < grupos.length && !unido; i++) {
      for (let j = i + 1; j < grupos.length && !unido; j++) {
        if (grupos[i].some((a) => grupos[j].some((b) => seSolapan(a.evento, b.evento)))) {
          grupos[i].push(...grupos[j]); grupos.splice(j, 1); unido = true;
        }
      }
    }
  }
  for (const g of grupos) {
    const finDeCarril = [];
    for (const ev of [...g].sort((a, b) => a.inicio - b.inicio || a.fin - b.fin)) {
      let c = finDeCarril.findIndex((fin) => fin <= ev.inicio);
      if (c === -1) { c = finDeCarril.length; finDeCarril.push(ev.fin); } else finDeCarril[c] = ev.fin;
      ev.carril = c;
    }
    for (const ev of g) ev.carriles = finDeCarril.length;
  }
}

/**
 * La vista Día de una fecha.
 *
 *   { fecha, hoy, titulo, esHoy, eventos, tramos, sinHora, cancelados, diasLibres, mostrarChapa, horariosDelDia,
 *     coincidencias, ahora, despues, vacio }
 *
 * · `eventos`: los de `resolverDia`, en su orden, cada uno con lo que necesita para pintarse (`top`, `alto`, `carril`,
 *   `carriles`, `coincide`, `chapa`, `etiqueta`). Mismos objetos de datos: ni se quita ni se añade ninguno.
 * · `tramos`: la línea de tiempo en orden: `{ tipo: 'tramo', desde, hasta, alto, eventos, ahoraTop }` (dibujado en
 *   proporción) o `{ tipo: 'hueco', desde, hasta, ahora }` (más de 90 minutos libres, resumidos en una línea).
 * · `sinHora`: lo que el motor devuelve sin una hora válida (al final, nunca se pierde).
 * · `cancelados`: lo que habría ocurrido ese día y está cancelado («No hay este día»).
 * · `diasLibres`: los nombres de los horarios que ese día tienen un día libre.
 */
export function lineaDeTiempoDelDia(estado, fecha, { asignaturas = [], hoy, ahora = null } = {}) {
  if (!diaQueExiste(fecha) || !diaQueExiste(hoy)) return null;
  const e = normalizarHorarioTop(estado);
  const resueltos = resolverDia(e, fecha, { asignaturas });
  const cuentan = horariosQueCuentan(e, fecha);
  const mostrarChapa = cuentan.length > 1;
  const porId = new Map(e.horarios.map((h) => [h.id, h]));

  const iniciales = mostrarChapa ? inicialesDistintas(cuentan) : new Map();
  const chapaDe = (ev) => {
    if (!mostrarChapa) return null;
    const h = porId.get(ev.horarioId);
    if (!h) return null;
    return { horarioId: h.id, nombre: h.nombre, iniciales: iniciales.get(h.id) || inicialesDeHorario(h.nombre), icono: h.icono || '', color: h.color || '' };
  };

  const conHora = [];
  const sinHora = [];
  for (const ev of resueltos) {
    const inicio = minutosDe(ev.inicio);
    if (inicio === null) { sinHora.push({ ...ev, chapa: chapaDe(ev) }); continue; }
    const dura = duracionMinutos(ev.inicio, ev.fin);
    /* Sin fin válido (o un fin que no es posterior): el alto mínimo, sin inventar duración. */
    const fin = dura > 0 ? inicio + dura : inicio + Math.ceil((ALTO_MINIMO * 60) / PX_POR_HORA);
    conHora.push({ evento: ev, inicio, fin, sinDuracion: dura === 0 });
  }

  repartirEnCarriles(conHora);
  for (const c of conHora) c.coincide = conHora.some((o) => o !== c && seSolapan(o.evento, c.evento));

  /* Los tramos: se corta donde hay más de 90 minutos libres. */
  const tramos = [];
  let actual = null;
  for (const c of conHora) {
    if (actual && c.inicio - actual.hastaMin > HUECO_QUE_SE_RESUME) {
      tramos.push(actual);
      tramos.push({ tipo: 'hueco', desdeMin: actual.hastaMin, hastaMin: c.inicio });
      actual = null;
    }
    if (!actual) actual = { tipo: 'tramo', desdeMin: c.inicio, hastaMin: c.fin, piezas: [] };
    actual.piezas.push(c);
    actual.hastaMin = Math.max(actual.hastaMin, c.fin);
  }
  if (actual) tramos.push(actual);

  const esHoy = fecha === hoy;
  const ahoraMin = esHoy ? minutosAhora(ahora) : null;

  const eventos = [];
  const salidaTramos = tramos.map((t) => {
    if (t.tipo === 'hueco') {
      return { tipo: 'hueco', desde: aHora(t.desdeMin), hasta: aHora(t.hastaMin), ahora: ahoraMin !== null && ahoraMin >= t.desdeMin && ahoraMin < t.hastaMin };
    }
    const piezas = t.piezas.map((c) => {
      const chapa = chapaDe(c.evento);
      const pieza = {
        ...c.evento,
        top: pxDe(c.inicio - t.desdeMin),
        alto: Math.max(ALTO_MINIMO, pxDe(c.fin - c.inicio)),
        carril: c.carril,
        carriles: c.carriles,
        coincide: c.coincide,
        sinDuracion: c.sinDuracion,
        chapa,
        etiqueta: [
          `${c.evento.titulo}, ${c.evento.fin ? `de ${c.evento.inicio} a ${c.evento.fin}` : `a las ${c.evento.inicio}`}`,
          chapa ? `horario ${chapa.nombre}` : '',
          c.evento.origen === 'modificado' ? 'cambiado este día' : c.evento.origen === 'anadido' ? 'añadido este día' : '',
          c.coincide ? 'coincide con otra actividad' : '',
        ].filter(Boolean).join(', '),
      };
      eventos.push(pieza);
      return pieza;
    });
    const alto = Math.max(pxDe(t.hastaMin - t.desdeMin), ...piezas.map((p) => p.top + p.alto));
    return {
      tipo: 'tramo',
      desde: aHora(t.desdeMin),
      hasta: aHora(t.hastaMin),
      alto,
      eventos: piezas,
      ahoraTop: ahoraMin !== null && ahoraMin >= t.desdeMin && ahoraMin <= t.hastaMin ? pxDe(ahoraMin - t.desdeMin) : null,
    };
  });

  /* Lo cancelado ese día: el MISMO motor, sin las cancelaciones de esa fecha (ver la cabecera). */
  const idsCancelados = new Set(e.excepciones.filter((x) => x.fecha === fecha && x.tipo === 'cancelado' && x.bloqueId).map((x) => x.bloqueId));
  const cancelados = idsCancelados.size
    ? resolverDia({ ...e, excepciones: e.excepciones.filter((x) => !(x.fecha === fecha && x.tipo === 'cancelado')) }, fecha, { asignaturas })
      .filter((ev) => ev.bloqueId && idsCancelados.has(ev.bloqueId))
      .map((ev) => ({ ...ev, chapa: chapaDe(ev) }))
    : [];

  /* Los días libres de ese día, de los horarios que cuentan (uno sin `horarioId` los vacía todos, como el motor). */
  const libres = e.excepciones.filter((x) => x.fecha === fecha && x.tipo === 'dia_libre');
  const diasLibres = cuentan.filter((h) => libres.some((x) => !x.horarioId || x.horarioId === h.id)).map((h) => h.nombre);

  const coincidencias = [];
  for (let i = 0; i < conHora.length; i++) {
    for (let j = i + 1; j < conHora.length; j++) {
      if (seSolapan(conHora[i].evento, conHora[j].evento)) coincidencias.push([conHora[i].evento, conHora[j].evento]);
    }
  }

  const enCurso = esHoy ? ahoraMismo(e, { fecha, hoy, ahora, asignaturas }) : null;
  const despues = esHoy ? siguiente(e, { fecha, hoy, ahora, asignaturas, dias: 1 }) : null;

  return {
    fecha,
    hoy,
    titulo: tituloDelDia(fecha, hoy),
    esHoy,
    eventos,
    tramos: salidaTramos,
    sinHora,
    cancelados,
    diasLibres,
    mostrarChapa,
    horariosDelDia: cuentan.map((h) => h.id),
    coincidencias,
    ahora: enCurso,
    despues,
    vacio: resueltos.length === 0 && cancelados.length === 0,
  };
}
