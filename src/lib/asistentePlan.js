/**
 * El Asistente de Horarios · del entendimiento al plan (`docs/24` §4).
 *
 * Una orden estructurada (`asistenteEntender`) + el borrador → lo que el Asistente hace:
 *   { cambios, avisos }                          una propuesta (todavía sin revisar: la revisa `pasarPropuesta`)
 *   { pregunta: { campo, texto, botones }, orden }  hace falta UN dato (la orden vuelve con `orden.fijado`)
 *   { intencion }                                 crear / organizar / copiar: la completa el diálogo de siempre
 *   { respuesta }                                 una consulta, o algo que no se puede (con el motivo y lo que sí hay)
 *
 * Resolver QUÉ clases (selector) es el corazón: por nombre, día, hora (empieza a esa hora; las que la atraviesan se
 * nombran), intervalo, parte del día, posición, relación («después de Biología»), contexto («esa») y excepciones, con
 * el alcance dicho («la» = una; «las», «todas», «lo que haya» = todas). Las horas sin marca se resuelven con lo que hay
 * en el horario (C-104). Nunca escribe nada. Puro, sin IA (C-103).
 */
import { DIAS_SEMANA, duracionMinutos } from './horario';
import { semanaDelBorrador } from './borradorHorario';
import { resolverNombre, nombreBonito, nombreConOficiales } from './asistenteNombres';
import {
  resolverHora, resolverRango, minutosDe, sumarMinutosHora, nombreDia, PARTES_PARA_SELECCIONAR, lecturasDeHora,
} from './asistenteLenguaje';

const lista = (x) => (Array.isArray(x) ? x : []);
const esObjeto = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
const franja = (c) => `${c.inicio}–${c.fin}`;
export const etiquetaClase = (c) => `${c.nombre} · ${nombreDia(c.dia)} ${franja(c)}`;
const ordenar = (xs) => xs.slice().sort((a, b) => a.dia - b.dia || (a.inicio < b.inicio ? -1 : a.inicio > b.inicio ? 1 : 0));
const aHora = (min) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
const clave = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();

export const TEXTOS_PLAN = Object.freeze({
  cual: 'Hay varias. ¿Cuál?',
  cualHora: (a, b) => `¿A las ${a} o a las ${b}?`,
  ninguna: 'No hay ninguna clase así en este horario.',
  noEmpieza: (h) => `A las ${h} no empieza ninguna clase.`,
  atraviesa: (h) => `A las ${h} no empieza ninguna, pero a esa hora está esta. ¿Es esa?`,
  noEseDia: (n, d) => `${n} no está el ${d} en este horario.`,
  noEsta: (n) => `En este horario no hay ninguna actividad que se llame «${n}».`,
  excepcionNoEsta: (n) => `No encuentro «${n}» en este horario, y es lo que quieres dejar: no propongo nada. Dímelo con su nombre.`,
  teRefieres: (n) => `¿Te refieres a ${n}?`,
  esNuevaOExistente: (dicho, n) => `¿«${dicho}» es ${n} o una actividad nueva?`,
  queDia: '¿De qué día?',
  haciaDonde: '¿Más tarde o más pronto?',
  destino: '¿A qué día o a qué hora la paso?',
  queHora: '¿A qué hora?',
  queNombre: '¿Qué nombre le pongo?',
  quePersona: '¿Quién es el profesor o la profesora?',
  queAula: '¿En qué aula o sitio?',
  intercambioDos: 'Para intercambiar necesito dos clases concretas.',
  yaEsta: 'Ya está ahí: no hay nada que mover.',
  horasNoValen: 'Esas horas no son válidas.',
  rangoImposible: 'La hora de fin queda antes que la de inicio. ¿De qué hora a qué hora?',
  vacio: 'Este horario está vacío.',
  noHayContexto: 'No sé a qué clase te refieres. Dime cuál (por su nombre, día u hora).',
  sinNadaMas: 'No hay otras con las que hacerlo.',
  nadaQueRepetir: 'No sé qué repetir. Dime qué actividad.',
  fechaConcreta: 'Los cambios de un día concreto (una fecha) no se hacen en el horario semanal: se apuntan en la agenda, en ese día. Aquí solo cambio la semana tipo.',
  profesorDeTodos: 'El profesor es de la actividad: cambia en todos sus horarios.',
  usado: (dicho, n) => `Entiendo «${dicho}» como ${n}.`,
  alternativa: (d1, d2) => `El ${d1} coincidía con otra actividad: lo pongo el ${d2}.`,
  ningunaAlternativa: 'No cabe en ninguno de los días dichos.',
  parciales: (xs) => `No incluyo ${xs.join(', ')}: solo entra${xs.length > 1 ? 'n' : ''} en parte en esas horas.`,
  temporadas: 'Esa clase tiene horas propias en otra temporada: esas no cambian.',
  todas: (n) => `Todas (${n})`,
  masTarde: 'Más tarde', masPronto: 'Más pronto',
  unaNueva: (d) => `Una nueva: «${d}»`, ninguna2: 'Ninguna de esas',
});

/* ── Lo que hay en el borrador ──────────────────────────────────────────── */

/** Las clases del borrador por día de la semana, con lo que hace falta para entender y proponer. */
export function clasesDeVista(borrador, { asignaturas = [] } = {}) {
  return semanaDelBorrador(borrador, { asignaturas }).dias.filter((d) => d.dia)
    .flatMap((d) => d.clases.map((c) => ({
      id: c.id, dia: d.dia, columnaId: c.columnaId, inicio: c.inicio, fin: c.fin, nombre: c.nombre,
      actividadId: c.actividadId, profesor: c.profesor || '', aula: c.aula || '',
      conTemporadas: Boolean(c.horasTemporada && Object.keys(c.horasTemporada).length),
    })));
}

/** Lo que ocupa el horario (para resolver horas al crear o mover): de la primera hora a la última. */
function ventanaDe(clases, base = []) {
  /* La ventana es la del horario tal como está ANTES de esta conversación, más lo que ya se ha propuesto: si una orden
     anterior del mismo mensaje quita las clases de las 8, «pon Física a las 8» sigue siendo por la mañana. */
  clases = [...lista(clases), ...lista(base)];
  if (!clases.length) return null;
  const ini = Math.min(...clases.map((c) => minutosDe(c.inicio)));
  const fin = Math.max(...clases.map((c) => minutosDe(c.fin)));
  return { desde: aHora(ini), hasta: aHora(Math.min(fin + 60, 24 * 60 - 1)) };
}

/* ── Resolver QUÉ clases ────────────────────────────────────────────────── */

/**
 * Un selector + las clases → { ids, clases, pregunta?, respuesta?, avisos }.
 * `fijado`: lo que ya se ha elegido en una pregunta anterior ({ ids, hora, nombre }).
 */
export function resolverObjetivo(obj, clases, { memoria = {}, fijado = {}, accion = '', alias = {} } = {}) {
  const avisos = [];
  if (!esObjeto(obj)) return { ids: [], clases: [], respuesta: TEXTOS_PLAN.noHayContexto, avisos };
  if (lista(fijado.ids).length) {
    const xs = clases.filter((c) => fijado.ids.includes(c.id));
    return xs.length ? { ids: xs.map((c) => c.id), clases: xs, avisos } : { ids: [], clases: [], respuesta: 'Ya no está en el borrador.', avisos };
  }
  let cand = clases.slice();
  const nombresVista = [...new Set(clases.map((c) => c.nombre))];

  /* 1 · Contexto: «esa», «quítala», «la misma»; «la otra» (de la última lista); «las demás». */
  const sinRasgos = !lista(obj.nombres).length && !lista(obj.dias).length && !lista(obj.horas).length && !obj.parte && !obj.posicion && !obj.relacion;
  if (obj.otra && lista(memoria.candidatas).length) {
    cand = cand.filter((c) => memoria.candidatas.includes(c.id) && !lista(memoria.recientes).includes(c.id));
  } else if (obj.anafora && lista(memoria.recientes).length && (sinRasgos || !lista(obj.nombres).length)) {
    const recientes = cand.filter((c) => memoria.recientes.includes(c.id));
    /* «esa asignatura»: todas las de su nombre; «esa»/«quítala»: esa clase. */
    if (recientes.length && /asignatura|actividad/.test(String(obj.texto || ''))) {
      const ns = new Set(recientes.map((c) => c.nombre));
      cand = cand.filter((c) => ns.has(c.nombre));
    } else if (recientes.length) cand = sinRasgos ? recientes : cand.filter((c) => recientes.some((r) => r.nombre === c.nombre));
    else return { ids: [], clases: [], respuesta: 'Ya no está en el borrador.', avisos };
  } else if (obj.anafora && sinRasgos && !lista(memoria.recientes).length) {
    return { ids: [], clases: [], respuesta: TEXTOS_PLAN.noHayContexto, avisos };
  }
  if (obj.demas && memoria.ultimaActividad) cand = cand.filter((c) => clave(c.nombre) !== clave(memoria.ultimaActividad));

  /* 2 · Nombres: contra los nombres DE ESTE horario (lo dicho puede llegar con errores). */
  const nombres = lista(obj.nombres);
  if (nombres.length) {
    const elegidos = new Set();
    for (const n of nombres) {
      if (fijado.nombre && clave(fijado.nombre.dicho) === clave(n.dicho)) { elegidos.add(fijado.nombre.nombre); continue; }
      const r = resolverNombre(n.dicho || n.nombre, nombresVista, { alias });
      if (r.estado === 'exacto' || r.estado === 'seguro') {
        elegidos.add(r.nombre);
        if (r.estado === 'seguro') avisos.push(TEXTOS_PLAN.usado(n.dicho, r.nombre));
      } else if (r.estado === 'dudoso') {
        return {
          ids: [], clases: [], avisos,
          pregunta: {
            campo: 'nombre', texto: r.alternativas.length > 1 ? `¿Cuál de estas es «${n.dicho}»?` : TEXTOS_PLAN.teRefieres(r.nombre),
            botones: [...r.alternativas.map((x) => ({ etiqueta: x, campo: 'nombre', valor: { dicho: n.dicho, nombre: x } })), { etiqueta: TEXTOS_PLAN.ninguna2, campo: 'cancelar', valor: true }],
          },
        };
      } else {
        return { ids: [], clases: [], avisos, respuesta: TEXTOS_PLAN.noEsta(n.dicho || n.nombre) };
      }
    }
    const conNombre = cand.filter((c) => elegidos.has(c.nombre));
    if (!conNombre.length) return { ids: [], clases: [], avisos, respuesta: TEXTOS_PLAN.noEsta([...elegidos][0] || nombres[0].dicho) };
    cand = conNombre;
  }

  /* 3 · Días (y la parte del día). */
  const dias = lista(obj.dias);
  if (dias.length) {
    const conDia = cand.filter((c) => dias.includes(c.dia));
    if (!conDia.length) {
      if (nombres.length) {
        const n = cand[0] ? cand[0].nombre : nombres[0].nombre;
        return { ids: [], clases: [], avisos, respuesta: `${TEXTOS_PLAN.noEseDia(n, dias.map(nombreDia).join(' ni el '))} Está: ${ordenar(cand).map((c) => `${nombreDia(c.dia)} ${franja(c)}`).join('; ')}.`, sugerir: ordenar(cand) };
      }
      return { ids: [], clases: [], avisos, respuesta: dias.length === 1 ? `El ${nombreDia(dias[0])} no hay nada en este horario.` : 'Esos días no hay nada en este horario.' };
    }
    cand = conDia;
  }
  if (obj.parte && PARTES_PARA_SELECCIONAR[obj.parte]) {
    const p = PARTES_PARA_SELECCIONAR[obj.parte];
    cand = cand.filter((c) => c.inicio >= p.desde && c.inicio < p.hasta);
    if (!cand.length) return { ids: [], clases: [], avisos, respuesta: TEXTOS_PLAN.ninguna };
  }

  /* 4 · Horas: «a las seis» = empieza a las 18:00 (con el horario delante); «entre las 5 y las 7» = dentro. */
  for (const h of lista(obj.horas)) {
    const inicios = [...new Set(cand.map((c) => c.inicio))];
    if (h.tipo === 'punto') {
      let hora = fijado.hora || '';
      if (!hora) {
        const finesTodos = [...new Set(cand.map((c) => c.fin))];
        const r = resolverHora(h.a, { existentes: h.prep === 'hasta' || h.prep === 'antes de' ? finesTodos : inicios, ventana: ventanaDe(clases) });
        if (r.dudas.length > 1) {
          return { ids: [], clases: [], avisos, pregunta: { campo: 'hora', texto: TEXTOS_PLAN.cualHora(r.dudas[0], r.dudas[1]), botones: r.dudas.map((x) => ({ etiqueta: x, campo: 'hora', valor: x })) } };
        }
        hora = r.hora;
      }
      if (!hora) return { ids: [], clases: [], avisos, respuesta: TEXTOS_PLAN.horasNoValen };
      let conHora;
      if (h.prep === 'despues de' || h.prep === 'a partir de' || h.prep === 'desde') conHora = cand.filter((c) => c.inicio >= hora);
      else if (h.prep === 'antes de' || h.prep === 'hasta') conHora = cand.filter((c) => c.fin <= hora);
      else conHora = cand.filter((c) => c.inicio === hora);
      if (!conHora.length && !['despues de', 'a partir de', 'desde', 'antes de', 'hasta'].includes(h.prep)) {
        /* Ninguna empieza a esa hora: ¿alguna la atraviesa? Se nombra y se pregunta; nunca se toma en silencio. */
        const atraviesan = cand.filter((c) => c.inicio < hora && c.fin > hora);
        if (atraviesan.length) {
          return {
            ids: [], clases: [], avisos,
            pregunta: { campo: 'bloqueId', texto: atraviesan.length === 1 ? TEXTOS_PLAN.atraviesa(hora) : `${TEXTOS_PLAN.noEmpieza(hora)} A esa hora están estas. ¿Cuál?`, botones: [...ordenar(atraviesan).map((c) => ({ etiqueta: etiquetaClase(c), campo: 'bloqueId', valor: c.id })), { etiqueta: TEXTOS_PLAN.ninguna2, campo: 'cancelar', valor: true }] },
          };
        }
        return { ids: [], clases: [], avisos, respuesta: TEXTOS_PLAN.noEmpieza(hora) };
      }
      cand = conHora;
    } else {
      const r = fijado.rango ? { inicio: fijado.rango[0], fin: fijado.rango[1], dudas: [] } : resolverRango(h.a, h.b, { existentes: inicios, ventana: ventanaDe(clases) });
      let ini = r.inicio; let fin = r.fin;
      if (!ini) {
        /* Para seleccionar, el par en el que hay clases dentro. */
        const pares = [];
        for (const x of lecturasDeHora(h.a)) for (const y of lecturasDeHora(h.b)) if (y > x && y - x <= 12 * 60) pares.push([aHora(x), aHora(y)]);
        const conClases = pares.filter(([a, b]) => cand.some((c) => c.inicio >= a && c.inicio < b));
        if (conClases.length === 1) [ini, fin] = conClases[0];
        else if (conClases.length > 1) {
          return { ids: [], clases: [], avisos, pregunta: { campo: 'rango', texto: '¿Qué horas?', botones: conClases.map(([a, b]) => ({ etiqueta: `${a}–${b}`, campo: 'rango', valor: [a, b] })) } };
        } else return { ids: [], clases: [], avisos, respuesta: TEXTOS_PLAN.ninguna };
      }
      const dentro = cand.filter((c) => c.inicio >= ini && c.fin <= fin);
      const parte = cand.filter((c) => !dentro.includes(c) && c.inicio < fin && c.fin > ini);
      if (parte.length) avisos.push(TEXTOS_PLAN.parciales(ordenar(parte).map((c) => `${c.nombre} (${nombreDia(c.dia)} ${franja(c)})`)));
      if (!dentro.length) return { ids: [], clases: [], avisos, respuesta: `Entre las ${ini} y las ${fin} no hay ninguna clase entera.${parte.length ? ` ${avisos[avisos.length - 1]}` : ''}` };
      cand = dentro;
    }
  }

  /* 5 · Relación: «la que tengo después de Biología» = la siguiente ese día. */
  if (obj.relacion && lista(obj.relacion.nombres).length) {
    const dichoRef = obj.relacion.nombres[0].dicho || obj.relacion.nombres[0].nombre;
    let ref = resolverNombre(dichoRef, nombresVista, { alias });
    if (fijado.nombre && clave(fijado.nombre.dicho) === clave(dichoRef)) ref = { estado: 'exacto', nombre: fijado.nombre.nombre };
    if (ref.estado === 'dudoso') {
      return { ids: [], clases: [], avisos, pregunta: { campo: 'nombre', texto: ref.alternativas.length > 1 ? `¿Cuál de estas es «${dichoRef}»?` : TEXTOS_PLAN.teRefieres(ref.nombre), botones: [...ref.alternativas.map((x) => ({ etiqueta: x, campo: 'nombre', valor: { dicho: dichoRef, nombre: x } })), { etiqueta: TEXTOS_PLAN.ninguna2, campo: 'cancelar', valor: true }] } };
    }
    if (!['exacto', 'seguro'].includes(ref.estado)) return { ids: [], clases: [], avisos, respuesta: TEXTOS_PLAN.noEsta(dichoRef) };
    const refs = clases.filter((c) => c.nombre === ref.nombre && (!dias.length || dias.includes(c.dia)));
    const relacionadas = [];
    for (const r of refs) {
      const delDia = ordenar(clases.filter((c) => c.dia === r.dia && c.id !== r.id));
      const x = obj.relacion.tipo === 'despues' ? delDia.find((c) => c.inicio >= r.fin) : delDia.filter((c) => c.fin <= r.inicio).pop();
      if (x && cand.some((c) => c.id === x.id)) relacionadas.push(x);
    }
    if (!relacionadas.length) return { ids: [], clases: [], avisos, respuesta: `No hay nada ${obj.relacion.tipo === 'despues' ? 'después' : 'antes'} de ${ref.nombre} en este horario.` };
    cand = [...new Map(relacionadas.map((c) => [c.id, c])).values()];
  }

  /* 6 · Excepciones: nunca entra lo exceptuado. */
  for (const e of lista(obj.excepto)) {
    /* Lo exceptuado se reconoce contra TODO el horario (puede no estar entre las elegidas). Si no se reconoce, se para:
       ignorarlo quitaría justo lo que se quería dejar. */
    const nombresExc = [];
    for (const n of lista(e.nombres)) {
      if (fijado.nombre && clave(fijado.nombre.dicho) === clave(n.dicho)) { nombresExc.push({ ...n, estado: 'exacto', nombre: fijado.nombre.nombre }); continue; }
      const r = resolverNombre(n.dicho || n.nombre, nombresVista, { alias });
      if (r.estado === 'exacto' || r.estado === 'seguro') nombresExc.push({ ...n, estado: 'exacto', nombre: r.nombre });
      else if (r.estado === 'dudoso') {
        return { ids: [], clases: [], avisos, pregunta: { campo: 'nombre', texto: r.alternativas.length > 1 ? `¿Cuál de estas es «${n.dicho}»?` : TEXTOS_PLAN.teRefieres(r.nombre), botones: [...r.alternativas.map((x) => ({ etiqueta: x, campo: 'nombre', valor: { dicho: n.dicho, nombre: x } })), { etiqueta: TEXTOS_PLAN.ninguna2, campo: 'cancelar', valor: true }] } };
      } else return { ids: [], clases: [], avisos, respuesta: TEXTOS_PLAN.excepcionNoEsta(n.dicho || n.nombre) };
    }
    const sub = resolverObjetivo({ ...e, nombres: nombresExc.map((x) => ({ ...x, dicho: x.nombre })), alcance: 'todas', excepto: [] }, cand, { memoria: {}, accion, alias });
    if (sub.pregunta) return { ...sub, avisos };
    if (sub.ids.length) cand = cand.filter((c) => !sub.ids.includes(c.id));
  }

  /* 7 · Posición: «la primera / la última / las dos primeras» (de un día). */
  if (obj.posicion) {
    const diasCand = [...new Set(cand.map((c) => c.dia))];
    if (diasCand.length > 1 && !dias.length && !obj.relacion) {
      return { ids: [], clases: [], avisos, pregunta: { campo: 'dia', texto: TEXTOS_PLAN.queDia, botones: diasCand.sort((a, b) => a - b).map((d) => ({ etiqueta: DIAS_SEMANA.find((x) => x.dia === d).label, campo: 'dia', valor: d })) } };
    }
    const porDia = diasCand.flatMap((d) => {
      const xs = ordenar(cand.filter((c) => c.dia === d));
      const n = obj.posicion.cantidad || 1;
      if (obj.posicion.orden === 'primera') return xs.slice(0, n);
      if (obj.posicion.orden === 'ultima') return xs.slice(-n);
      if (obj.posicion.orden === -2) return xs.slice(-2, -1);
      return Number.isInteger(obj.posicion.orden) ? xs.slice(obj.posicion.orden - 1, obj.posicion.orden - 1 + n) : [];
    });
    if (!porDia.length) return { ids: [], clases: [], avisos, respuesta: TEXTOS_PLAN.ninguna };
    return { ids: porDia.map((c) => c.id), clases: porDia, avisos };
  }

  if (!cand.length) return { ids: [], clases: [], avisos, respuesta: TEXTOS_PLAN.ninguna };
  /* 8 · Alcance: una pedida y varias → se enseñan todas para elegir (y «Todas»). Sin artículo con un nombre (quitar,
     renombrar, profesor, aula) → todas las de ese nombre, como siempre. */
  const alcance = obj.alcance === 'indefinido'
    ? (['quitar', 'renombrar', 'sustituir', 'profesor', 'aula', 'dia_libre'].includes(accion) && (nombres.length || obj.anafora) ? 'todas'
      : ['quitar', 'dia_libre'].includes(accion) && (dias.length || lista(obj.horas).length || obj.parte) ? 'uno' : 'uno')
    : obj.alcance;
  if (alcance === 'uno' && cand.length > 1) {
    return {
      ids: [], clases: [], avisos, candidatas: cand.map((c) => c.id),
      pregunta: {
        campo: 'bloqueId', texto: TEXTOS_PLAN.cual,
        botones: [...ordenar(cand).map((c) => ({ etiqueta: etiquetaClase(c), campo: 'bloqueId', valor: c.id })),
          ...(cand.length <= 12 ? [{ etiqueta: TEXTOS_PLAN.todas(cand.length), campo: 'bloqueIds', valor: cand.map((c) => c.id) }] : [])],
      },
    };
  }
  return { ids: cand.map((c) => c.id), clases: ordenar(cand), avisos };
}

/* ── Horas del destino ──────────────────────────────────────────────────── */

/**
 * Las horas dichas para CREAR o MOVER → { inicio, fin, duracion } resueltas (C-104), o la pregunta 06/18.
 * `base`: la clase que se mueve (su duración se conserva si no se dice otra).
 */
function horasDestino(destino, clases, { fijado = {}, base = null, clasesBase = [] } = {}) {
  const r = { inicio: '', fin: '', duracion: destino.duracion || null };
  const ventana = ventanaDe(clases, clasesBase);
  const h = lista(destino.horas)[0];
  if (fijado.horaDestino) r.inicio = fijado.horaDestino;
  else if (fijado.rangoDestino) [r.inicio, r.fin] = fijado.rangoDestino;
  else if (h && (h.tipo === 'rango' || h.tipo === 'intervalo')) {
    const x = resolverRango(h.a, h.b, { ventana });
    if (x.imposible) return { error: TEXTOS_PLAN.rangoImposible };
    if (!x.inicio) return { pregunta: { campo: 'rangoDestino', texto: '¿Qué horas?', botones: x.dudas.map((d) => ({ etiqueta: d, campo: 'rangoDestino', valor: d.split('–') })) } };
    r.inicio = x.inicio; r.fin = x.fin;
  } else if (h) {
    const x = resolverHora(h.a, { ventana });
    if (!x.hora) {
      if (x.dudas.length > 1) return { pregunta: { campo: 'horaDestino', texto: TEXTOS_PLAN.cualHora(x.dudas[0], x.dudas[1]), botones: x.dudas.map((d) => ({ etiqueta: d, campo: 'horaDestino', valor: d })) } };
      return { error: TEXTOS_PLAN.horasNoValen };
    }
    if (h.prep === 'hasta') { r.fin = x.hora; } else r.inicio = x.hora;
    /* «de 5 a …» con el fin en otra mención («hasta las 7»). */
    const h2 = lista(destino.horas)[1];
    if (h2 && h2.prep === 'hasta' && r.inicio) { const y = resolverHora(h2.a, { ventana }); if (y.hora) r.fin = y.hora; }
  }
  if (base && !r.duracion) r.duracion = duracionMinutos(base.inicio, base.fin);
  return r;
}

/** La duración que se deduce sin inventar: la de las clases con ese nombre si todas duran lo mismo. */
function duracionConocida(nombre, clases) {
  const ds = [...new Set(clases.filter((c) => clave(c.nombre) === clave(nombre)).map((c) => duracionMinutos(c.inicio, c.fin)))];
  return ds.length === 1 ? ds[0] : null;
}

/* ── Plan de una orden ──────────────────────────────────────────────────── */

const quitarDe = (c) => ({ tipo: 'quitar', bloqueId: c.id, nombre: c.nombre, dia: c.dia, inicio: c.inicio, fin: c.fin });
const moverDe = (c, a) => ({ tipo: 'mover', bloqueId: c.id, nombre: c.nombre, dia: c.dia, inicio: c.inicio, fin: c.fin, a });

/**
 * Una orden → { cambios, avisos } | { pregunta, orden } | { intencion } | { respuesta }.
 * `ctx`: { clases (la vista, con lo anterior ya aplicado), memoria, alias, hoy }.
 */
export function planificarOrden(orden, ctx = {}) {
  const clases = lista(ctx.clases);
  const memoria = ctx.memoria || {};
  const fijado = (orden && orden.fijado) || {};
  const o = orden || {};
  const d = o.destino || {};
  const datos = o.datos || {};
  const preguntar = (p) => ({ pregunta: p, orden: o });
  if (datos.fechaConcreta && !['consultar', 'deshacer', 'cancelar'].includes(o.accion)) return { respuesta: TEXTOS_PLAN.fechaConcreta };
  const resolver = (obj, accion = o.accion) => resolverObjetivo(obj, clases, { memoria, fijado, accion, alias: ctx.alias });

  switch (o.accion) {
    case 'quitar': case 'dia_libre': {
      if (datos.faltaDia && !lista(o.objetivo && o.objetivo.dias).length) return { intencion: { tipo: 'dia_libre', dias: [] } };
      const r = resolver(o.objetivo);
      if (r.pregunta) return preguntar(r.pregunta);
      if (r.respuesta) {
        if (o.accion === 'dia_libre' && lista(o.objetivo.dias).length && !lista(o.objetivo.nombres).length) return { respuesta: o.objetivo.dias.length === 1 ? `El ${nombreDia(o.objetivo.dias[0])} ya está libre en este horario.` : 'Esos días ya están libres en este horario.' };
        return { respuesta: r.respuesta };
      }
      return { cambios: r.clases.map(quitarDe), avisos: r.avisos, tocadas: r.ids };
    }
    case 'mover': case 'desplazar': case 'cambiar_duracion': {
      const obj = { ...o.objetivo };
      /* Un día sin «del»/«al»: si la clase no está ese día, es adónde va; si está, es cuál. */
      let diasDestino = lista(d.dias);
      if (obj.diaNeutro) {
        const sinDia = resolverObjetivo({ ...obj, dias: [], diaNeutro: null, alcance: 'todas' }, clases, { memoria, fijado, accion: o.accion, alias: ctx.alias });
        const enEse = sinDia.clases ? sinDia.clases.filter((c) => c.dia === obj.diaNeutro) : [];
        const hayMasDestino = lista(d.horas).length || d.desplazamiento || d.duracion || d.soloFin;
        if (enEse.length && (hayMasDestino || enEse.length === lista(sinDia.clases).length)) obj.dias = [obj.diaNeutro];
        else if (!enEse.length) diasDestino = [obj.diaNeutro];
        else obj.dias = [obj.diaNeutro];
      }
      const r = resolverObjetivo(obj, clases, { memoria, fijado, accion: o.accion, alias: ctx.alias });
      if (r.pregunta) return preguntar(r.pregunta);
      if (r.respuesta) return { respuesta: r.respuesta };
      const avisos = [...r.avisos];
      if (datos.faltaHora && !lista(d.horas).length && !fijado.horaDestino) return preguntar({ campo: 'horaTexto', texto: TEXTOS_PLAN.queHora, botones: [], escribir: true });
      if (o.accion === 'desplazar') {
        const desp = d.desplazamiento;
        if (!desp) return preguntar({ campo: 'desplazamiento', texto: '¿Cuánto la muevo?', botones: [15, 30, 60].map((m) => ({ etiqueta: m < 60 ? `${m} min` : '1 hora', campo: 'desplazamiento', valor: m })), escribir: true });
        const signo = fijado.signo || desp.signo;
        if (!signo) return preguntar({ campo: 'signo', texto: TEXTOS_PLAN.haciaDonde, botones: [{ etiqueta: TEXTOS_PLAN.masTarde, campo: 'signo', valor: 1 }, { etiqueta: TEXTOS_PLAN.masPronto, campo: 'signo', valor: -1 }] });
        const cambios = [];
        for (const c of r.clases) {
          const ini = sumarMinutosHora(c.inicio, signo * desp.minutos); const fin = sumarMinutosHora(c.fin, signo * desp.minutos);
          if (!ini || !fin) return { respuesta: TEXTOS_PLAN.horasNoValen };
          cambios.push(moverDe(c, { dia: c.dia, inicio: ini, fin }));
          if (c.conTemporadas) avisos.push(TEXTOS_PLAN.temporadas);
        }
        return { cambios, avisos, tocadas: r.ids };
      }
      if (o.accion === 'cambiar_duracion') {
        const cambios = [];
        for (const c of r.clases) {
          let { inicio, fin } = c;
          const hd = horasDestino(d, clases, { fijado, base: c, clasesBase: ctx.clasesBase });
          if (hd.pregunta) return preguntar(hd.pregunta);
          if (hd.error) return { respuesta: hd.error };
          if (d.soloInicio && hd.inicio) { const dur = duracionMinutos(c.inicio, c.fin); inicio = hd.inicio; fin = sumarMinutosHora(hd.inicio, dur); }
          else if (hd.fin) fin = hd.fin;
          else if (d.soloFin && hd.inicio) {
            /* «que termine a las cinco y media»: la hora dicha es el fin; sin marca, la lectura que queda después del inicio. */
            fin = duracionMinutos(c.inicio, hd.inicio) ? hd.inicio : sumarMinutosHora(hd.inicio, 12 * 60);
          }
          else if (datos.acortar && d.duracion) fin = sumarMinutosHora(c.fin, -d.duracion);
          else if (datos.alargarEn) fin = sumarMinutosHora(c.fin, datos.alargarEn);
          else if (d.duracion) fin = sumarMinutosHora(c.inicio, d.duracion);
          else return preguntar({ campo: 'duracion', texto: '¿Cuánto tiene que durar?', botones: [30, 45, 60, 90, 120].map((m) => ({ etiqueta: m < 60 ? `${m} min` : m % 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m / 60} ${m === 60 ? 'hora' : 'horas'}`, campo: 'duracion', valor: m })) });
          if (!fin || !duracionMinutos(inicio, fin)) return { respuesta: TEXTOS_PLAN.horasNoValen };
          if (inicio === c.inicio && fin === c.fin) return { respuesta: 'Ya dura eso: no hay nada que cambiar.' };
          cambios.push(moverDe(c, { dia: c.dia, inicio, fin }));
        }
        return { cambios, avisos, tocadas: r.ids };
      }
      /* mover */
      const cambios = [];
      for (const c of r.clases) {
        let destinoDia = d.mantenerDia ? c.dia : (diasDestino[0] || fijado.diaDestino || c.dia);
        let inicio = c.inicio; let fin = c.fin;
        if (d.relacion && lista(d.relacion.nombres).length) {
          const ref = resolverNombre(d.relacion.nombres[0].dicho, [...new Set(clases.map((x) => x.nombre))], { alias: ctx.alias });
          const refs = clases.filter((x) => x.nombre === ref.nombre && x.id !== c.id && (!diasDestino.length || diasDestino.includes(x.dia)));
          if (!refs.length) return { respuesta: TEXTOS_PLAN.noEsta(d.relacion.nombres[0].dicho) };
          const refC = refs.find((x) => x.dia === c.dia) || refs[0];
          const dur = duracionMinutos(c.inicio, c.fin);
          destinoDia = refC.dia;
          inicio = d.relacion.tipo === 'despues' ? refC.fin : sumarMinutosHora(refC.inicio, -dur);
          fin = d.relacion.tipo === 'despues' ? sumarMinutosHora(refC.fin, dur) : refC.inicio;
        } else {
          const hd = horasDestino(d, clases.filter((x) => x.id !== c.id), { fijado, base: c, clasesBase: ctx.clasesBase });
          if (hd.pregunta) return preguntar(hd.pregunta);
          if (hd.error) return { respuesta: hd.error };
          if (hd.inicio) { inicio = hd.inicio; fin = hd.fin || sumarMinutosHora(hd.inicio, hd.duracion); }
          else if (hd.fin) fin = hd.fin;
          if (!diasDestino.length && !hd.inicio && !hd.fin && !d.mantenerDia && !fijado.diaDestino) {
            return preguntar({ campo: 'destino', texto: TEXTOS_PLAN.destino, botones: DIAS_SEMANA.map((x) => ({ etiqueta: x.label, campo: 'diaDestino', valor: x.dia })), escribir: true });
          }
        }
        if (!inicio || !fin || !duracionMinutos(inicio, fin)) return { respuesta: TEXTOS_PLAN.horasNoValen };
        if (destinoDia === c.dia && inicio === c.inicio && fin === c.fin) {
          if (r.clases.length === 1) return { respuesta: TEXTOS_PLAN.yaEsta };
          continue;
        }
        if (c.conTemporadas) avisos.push(TEXTOS_PLAN.temporadas);
        cambios.push(moverDe(c, { dia: destinoDia, inicio, fin }));
      }
      if (!cambios.length) return { respuesta: TEXTOS_PLAN.yaEsta };
      return { cambios, avisos, tocadas: r.ids, alternativas: lista(d.alternativas) };
    }
    case 'renombrar': case 'sustituir': {
      const nuevo = nombreConOficiales(fijado.nombreNuevo || (datos.nombreNuevo && datos.nombreNuevo.nombre) || '', clases.map((c) => c.nombre));
      if (!nuevo) return preguntar({ campo: 'nombreNuevo', texto: TEXTOS_PLAN.queNombre, botones: [], escribir: true });
      if (!fijado.nombreNuevo && datos.nombreNuevo && datos.nombreNuevo.estado === 'dudoso') {
        return preguntar({ campo: 'nombreNuevo', texto: TEXTOS_PLAN.esNuevaOExistente(datos.nombreNuevo.dicho, datos.nombreNuevo.alternativas[0]), botones: [{ etiqueta: datos.nombreNuevo.alternativas[0], campo: 'nombreNuevo', valor: datos.nombreNuevo.alternativas[0] }, { etiqueta: TEXTOS_PLAN.unaNueva(datos.nombreNuevo.dicho), campo: 'nombreNuevo', valor: datos.nombreNuevo.dicho }] });
      }
      let r = resolver(o.objetivo);
      /* «La de las seis no es Física, es Química»: si con el nombre viejo no hay ninguna, vale la hora sola. */
      if (r.respuesta && o.objetivo && o.objetivo.nombreViejoOpcional) r = resolver({ ...o.objetivo, nombres: [] });
      if (r.pregunta) return preguntar(r.pregunta);
      if (r.respuesta) return { respuesta: r.respuesta };
      const cambios = r.clases.filter((c) => clave(c.nombre) !== clave(nuevo)).map((c) => ({ tipo: 'renombrar', bloqueId: c.id, nombre: c.nombre, dia: c.dia, inicio: c.inicio, fin: c.fin, a: { nombre: nuevo } }));
      if (!cambios.length) return { respuesta: `Ya se llama ${nuevo}.` };
      return { cambios, avisos: r.avisos, tocadas: r.ids };
    }
    case 'intercambiar': {
      const ns = lista(o.objetivo && o.objetivo.nombres);
      let a = null; let b = null;
      if (lista(fijado.par).length === 2) { [a, b] = fijado.par.map((id) => clases.find((c) => c.id === id)); }
      else if (ns.length >= 2) {
        const ra = resolver({ ...o.objetivo, nombres: [ns[0]], alcance: 'uno', excepto: [] });
        if (ra.pregunta) return preguntar(ra.pregunta);
        if (ra.respuesta) return { respuesta: ra.respuesta };
        const rb = resolverObjetivo({ ...o.objetivo, nombres: [ns[1]], alcance: 'uno', excepto: [] }, clases, { memoria, accion: o.accion, alias: ctx.alias, fijado: fijado.segunda ? { ids: [fijado.segunda] } : {} });
        if (rb.pregunta) return preguntar({ ...rb.pregunta, campo: 'segunda', botones: rb.pregunta.botones.filter((x) => x.campo === 'bloqueId').map((x) => ({ ...x, campo: 'segunda' })) });
        if (rb.respuesta) return { respuesta: rb.respuesta };
        [a, b] = [ra.clases[0], rb.clases[0]];
      } else {
        const r = resolver({ ...o.objetivo, alcance: 'todas' });
        if (r.pregunta) return preguntar(r.pregunta);
        if (r.ids.length === 2) [a, b] = r.clases;
      }
      if (!a || !b || a.id === b.id) return { respuesta: TEXTOS_PLAN.intercambioDos };
      return { cambios: [{ tipo: 'intercambiar', bloqueId: a.id, nombre: a.nombre, dia: a.dia, inicio: a.inicio, fin: a.fin, otro: { bloqueId: b.id, nombre: b.nombre, dia: b.dia, inicio: b.inicio, fin: b.fin } }], avisos: [], tocadas: [a.id, b.id] };
    }
    case 'profesor': case 'aula': {
      const campo = o.accion;
      const valor = fijado[campo] || datos[campo] || '';
      if (!valor) return preguntar({ campo, texto: campo === 'profesor' ? TEXTOS_PLAN.quePersona : TEXTOS_PLAN.queAula, botones: [], escribir: true });
      const r = resolver(o.objetivo);
      if (r.pregunta) return preguntar(r.pregunta);
      if (r.respuesta) return { respuesta: r.respuesta };
      const xs = campo === 'profesor' ? [...new Map(r.clases.map((c) => [c.actividadId || c.id, c])).values()] : r.clases;
      const cambios = xs.map((c) => ({ tipo: campo, bloqueId: c.id, nombre: c.nombre, dia: c.dia, inicio: c.inicio, fin: c.fin, antes: campo === 'profesor' ? c.profesor : c.aula, a: { [campo]: valor } }));
      return { cambios, avisos: [...r.avisos, ...(campo === 'profesor' ? [TEXTOS_PLAN.profesorDeTodos] : [])], tocadas: r.ids };
    }
    case 'repetir': case 'duplicar': case 'anadir': {
      /* La clase de referencia (repetir/duplicar): la dicha, o la de la conversación. */
      let ref = null;
      if (o.accion !== 'anadir') {
        const obj = o.objetivo || {};
        const conRasgos = lista(obj.nombres).length || lista(obj.dias).length || lista(obj.horas).length;
        if (datos.loMismo && memoria.ultimaOrden) return { repetirOrden: true };
        if (conRasgos || obj.anafora) {
          let r = resolver({ ...obj, alcance: 'uno' });
          /* Si todas las que encajan están a la misma hora y duran lo mismo, cualquiera vale de referencia. */
          if (r.pregunta && r.pregunta.campo === 'bloqueId') {
            const todas = resolver({ ...obj, alcance: 'todas' });
            if (todas.clases && todas.clases.length && new Set(todas.clases.map((c) => `${c.inicio}-${c.fin}`)).size === 1 && new Set(todas.clases.map((c) => c.nombre)).size === 1) r = { ...todas, clases: [todas.clases[0]], ids: [todas.ids[0]] };
          }
          if (r.pregunta) return preguntar(r.pregunta);
          if (r.respuesta && !(lista(obj.nombres).length && lista(memoria.recientes).length === 0)) return { respuesta: r.respuesta };
          ref = r.clases ? r.clases[0] : null;
        }
        if (!ref && lista(memoria.recientes).length) ref = clases.find((c) => memoria.recientes.includes(c.id)) || memoria.ultimaNueva || null;
        if (!ref && memoria.ultimaNueva) ref = memoria.ultimaNueva;
        if (!ref) return { respuesta: TEXTOS_PLAN.nadaQueRepetir };
      }
      const nombreDato = datos.nombre;
      if (o.accion === 'anadir' && nombreDato && nombreDato.estado === 'dudoso' && !fijado.nombre) {
        return preguntar({ campo: 'nombre', texto: TEXTOS_PLAN.esNuevaOExistente(nombreDato.dicho, nombreDato.alternativas[0] || nombreDato.nombre), botones: [{ etiqueta: nombreDato.alternativas[0] || nombreDato.nombre, campo: 'nombre', valor: { dicho: nombreDato.dicho, nombre: nombreDato.alternativas[0] || nombreDato.nombre } }, { etiqueta: TEXTOS_PLAN.unaNueva(nombreDato.dicho), campo: 'nombre', valor: { dicho: nombreDato.dicho, nombre: nombreDato.dicho } }] });
      }
      const actividad = fijado.nombre ? nombreBonito(fijado.nombre.nombre) : ref ? ref.nombre : nombreDato ? (nombreDato.nuevo ? nombreConOficiales(nombreDato.nombre, clases.map((c) => c.nombre)) : nombreDato.nombre) : '';
      const intencion = { tipo: 'anadir', actividad, dias: lista(d.dias), inicio: '', fin: '', duracion: d.duracion || null, alternativas: lista(d.alternativas) };
      const avisos = [];
      if (nombreDato && nombreDato.estado === 'seguro' && !ref) avisos.push(TEXTOS_PLAN.usado(nombreDato.dicho, nombreDato.nombre));
      /* Horas: las dichas; o las de la clase de referencia («a la misma hora», «también el miércoles»); o «a primera
         hora»; o justo después de otra («después de Matemáticas»). */
      const hd = horasDestino(d, clases, { fijado, clasesBase: ctx.clasesBase });
      if (hd.pregunta) return preguntar(hd.pregunta);
      if (hd.error) return { respuesta: hd.error };
      intencion.inicio = hd.inicio; intencion.fin = hd.fin;
      if (!intencion.inicio && ref && (o.accion !== 'anadir' || d.mantenerHora)) { intencion.inicio = ref.inicio; intencion.fin = ref.fin; }
      if (ref && !intencion.dias.length && o.accion === 'duplicar') intencion.dias = [ref.dia];
      if (!intencion.inicio && d.primeraHora && clases.length) {
        const primera = Math.min(...clases.map((c) => minutosDe(c.inicio)));
        intencion.inicio = aHora(primera);
        const dur = duracionConocida(actividad, clases) || (() => { const ds = [...new Set(clases.filter((c) => minutosDe(c.inicio) === primera).map((c) => duracionMinutos(c.inicio, c.fin)))]; return ds.length === 1 ? ds[0] : null; })();
        if (dur && !intencion.fin) intencion.fin = sumarMinutosHora(intencion.inicio, intencion.duracion || dur);
      }
      if (!intencion.inicio && d.ultimaHora && intencion.dias.length) {
        const delDia = clases.filter((c) => intencion.dias.includes(c.dia));
        if (delDia.length) intencion.inicio = aHora(Math.max(...delDia.map((c) => minutosDe(c.fin))));
      }
      if (!intencion.inicio && d.relacion && lista(d.relacion.nombres).length) {
        const ref2 = resolverNombre(d.relacion.nombres[0].dicho, [...new Set(clases.map((x) => x.nombre))], { alias: ctx.alias });
        const refs = ordenar(clases.filter((x) => x.nombre === ref2.nombre && (!intencion.dias.length || intencion.dias.includes(x.dia))));
        if (!refs.length) return { respuesta: TEXTOS_PLAN.noEsta(d.relacion.nombres[0].dicho) };
        const dur = intencion.duracion || duracionConocida(actividad, clases) || null;
        /* Una clase por cada día en que está la de referencia (a la misma hora relativa). */
        const porDia = new Map(); refs.forEach((x) => { if (!porDia.has(x.dia)) porDia.set(x.dia, x); });
        const huecos = [...porDia.values()].map((x) => ({ dia: x.dia, inicio: d.relacion.tipo === 'despues' ? x.fin : (dur ? sumarMinutosHora(x.inicio, -dur) : ''), fin: d.relacion.tipo === 'despues' ? (dur ? sumarMinutosHora(x.fin, dur) : '') : x.inicio }));
        if (huecos.some((x) => !x.inicio || !x.fin)) return { intencion: { ...intencion, dias: huecos.map((x) => x.dia), inicio: huecos[0].inicio, fin: '' } };
        return { cambios: huecos.map((x) => ({ tipo: 'anadir', nombre: actividad, dia: x.dia, inicio: x.inicio, fin: x.fin })), avisos };
      }
      if (intencion.inicio && !intencion.fin) {
        const dur = intencion.duracion || duracionConocida(actividad, clases) || (ref ? duracionMinutos(ref.inicio, ref.fin) : null);
        if (dur) intencion.fin = sumarMinutosHora(intencion.inicio, dur);
      }
      /* «Quita Matemáticas y pon Física el lunes a las 8»: si la hora dicha es justo la de una clase que una orden
         anterior del MISMO mensaje acaba de quitar ese día, la nueva ocupa el hueco que deja (si es el mismo en todos). */
      if (intencion.inicio && !intencion.fin && intencion.dias.length && lista(ctx.clasesBase).length) {
        const siguen = new Set(clases.map((c) => c.id));
        const fines = new Set(lista(ctx.clasesBase).filter((c) => !siguen.has(c.id) && intencion.dias.includes(c.dia) && c.inicio === intencion.inicio).map((c) => c.fin));
        const liberados = new Set(lista(ctx.clasesBase).filter((c) => !siguen.has(c.id) && intencion.dias.includes(c.dia) && c.inicio === intencion.inicio).map((c) => c.dia));
        if (fines.size === 1 && liberados.size === intencion.dias.length) intencion.fin = [...fines][0];
      }
      if (intencion.inicio && intencion.fin && !duracionMinutos(intencion.inicio, intencion.fin)) return { respuesta: TEXTOS_PLAN.rangoImposible };
      return { intencion, avisos };
    }
    case 'organizar':
      return { intencion: { tipo: 'organizar', actividad: datos.nombre ? datos.nombre.nombre : '', dias: lista(datos.dias).length ? datos.dias : (lista(datos.excluidos).length ? [1, 2, 3, 4, 5, 6, 7].filter((x) => !datos.excluidos.includes(x)) : []), horasSemana: datos.horasSemana || null, sesiones: datos.sesiones || null, duracion: datos.duracion || (datos.nombre && !datos.nombre.nuevo ? duracionConocida(datos.nombre.nombre, clases) : null), parteDelDia: datos.parteDelDia || '', excluidos: lista(datos.excluidos) } };
    case 'copiar_dia':
      return { intencion: { tipo: 'copiar_dia', diaOrigen: datos.diaOrigen || null, diaDestino: datos.diaDestino || null, sustituir: datos.sustituir || null } };
    case 'consultar':
      return { respuesta: responderConsultaNueva(o, clases, ctx) };
    default:
      return { respuesta: '' };
  }
}

/* ── Consultas ──────────────────────────────────────────────────────────── */

function huecosDe(xs) {
  const s = ordenar(xs);
  const huecos = []; let fin = s[0].fin;
  for (const c of s.slice(1)) { if (c.inicio > fin) huecos.push({ inicio: fin, fin: c.inicio }); if (c.fin > fin) fin = c.fin; }
  return { huecos, primera: s[0].inicio, ultima: fin };
}
const etiquetaMin = (m) => (m < 60 ? `${m} min` : m % 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m / 60} ${m === 60 ? 'hora' : 'horas'}`);

/** Una consulta → la respuesta en palabras, solo con lo que hay en el borrador. */
export function responderConsultaNueva(o, clases, ctx = {}) {
  const obj = o.objetivo || {};
  const dat = o.datos || {};
  const delDia = (d) => ordenar(clases.filter((c) => c.dia === d));
  const prefijoFecha = dat.fecha ? `${dat.fecha.relativa === 0 ? 'Hoy' : dat.fecha.relativa === 1 ? 'Mañana' : 'Pasado mañana'} es ${nombreDia(dat.fecha.dia)}; en la semana tipo: ` : '';
  const nombresVista = [...new Set(clases.map((c) => c.nombre))];
  const conNombre = () => {
    const n = lista(obj.nombres)[0];
    if (!n) return { xs: [], texto: '' };
    const r = resolverNombre(n.dicho || n.nombre, nombresVista, { alias: ctx.alias });
    if (r.estado === 'dudoso') return { xs: [], texto: `¿Te refieres a ${r.alternativas.join(' o ')}?` };
    if (!['exacto', 'seguro'].includes(r.estado)) return { xs: [], texto: TEXTOS_PLAN.noEsta(n.dicho || n.nombre) };
    return { xs: ordenar(clases.filter((c) => c.nombre === r.nombre)), nombre: r.nombre };
  };
  if (!clases.length) return TEXTOS_PLAN.vacio;
  switch (dat.consulta) {
    case 'actividad': case 'cuanto': {
      const r = conNombre();
      if (!r.xs.length) return r.texto;
      if (dat.consulta === 'cuanto') {
        const total = r.xs.reduce((s, c) => s + duracionMinutos(c.inicio, c.fin), 0);
        return `${r.nombre}: ${r.xs.length} ${r.xs.length === 1 ? 'clase' : 'clases'} a la semana, ${etiquetaMin(total)} en total.`;
      }
      return `${r.nombre}: ${r.xs.map((c) => `${nombreDia(c.dia)} ${franja(c)}`).join('; ')}.`;
    }
    case 'hora': {
      const dias = lista(obj.dias).length ? obj.dias : [...new Set(clases.map((c) => c.dia))];
      const h = lista(obj.horas)[0];
      const inicios = [...new Set(clases.filter((c) => dias.includes(c.dia)).map((c) => c.inicio))];
      const r = h && (h.tipo === 'rango' || h.tipo === 'intervalo') ? resolverRango(h.a, h.b, { existentes: inicios, ventana: ventanaDe(clases) }) : resolverHora(h.a, { existentes: inicios, ventana: ventanaDe(clases) });
      const hora = r.hora || r.inicio;
      if (!hora) return r.dudas && r.dudas.length > 1 ? `¿A las ${r.dudas[0]} o a las ${r.dudas[1]}?` : TEXTOS_PLAN.horasNoValen;
      const partes = dias.map((d) => {
        const xs = delDia(d).filter((c) => (r.fin ? c.inicio < r.fin && c.fin > hora : c.inicio <= hora && c.fin > hora));
        return xs.length ? `el ${nombreDia(d)}: ${xs.map((c) => `${c.nombre} (${franja(c)})`).join(', ')}` : (lista(obj.dias).length ? `el ${nombreDia(d)}, a las ${hora}, nada` : '');
      }).filter(Boolean);
      return `${prefijoFecha}${partes.length ? `${partes.join('; ')}.` : `A las ${hora} no hay nada en este horario.`}`.replace(/^el/, 'El');
    }
    case 'huecos': {
      const dias = lista(obj.dias).length ? obj.dias : [1, 2, 3, 4, 5];
      return prefijoFecha + dias.map((d) => {
        const xs = delDia(d);
        if (!xs.length) return `El ${nombreDia(d)} no hay nada en este horario.`;
        const h = huecosDe(xs);
        const libre = h.huecos.reduce((s, x) => s + duracionMinutos(x.inicio, x.fin), 0);
        return `El ${nombreDia(d)}: ${h.huecos.length ? `libre de ${h.huecos.map(franja).join(', de ')} (${etiquetaMin(libre)} entre clases)` : 'sin huecos entre clases'}; empiezas a las ${h.primera} y acabas a las ${h.ultima}.`;
      }).join('\n');
    }
    case 'coinciden': {
      const pares = [];
      for (const d of [1, 2, 3, 4, 5, 6, 7]) {
        const xs = delDia(d);
        for (let i = 0; i < xs.length; i++) for (let j = i + 1; j < xs.length; j++) if (xs[j].inicio < xs[i].fin && xs[j].fin > xs[i].inicio) pares.push(`${xs[i].nombre} y ${xs[j].nombre} (${nombreDia(d)} ${xs[j].inicio})`);
      }
      return pares.length ? `Coinciden: ${pares.join('; ')}.` : 'En este horario no coincide nada.';
    }
    case 'acabo': case 'empiezo': {
      const dias = lista(obj.dias).length ? obj.dias : [...new Set(clases.map((c) => c.dia))].sort((a, b) => a - b);
      return prefijoFecha + dias.map((d) => {
        const xs = delDia(d);
        if (!xs.length) return `El ${nombreDia(d)} no hay nada.`;
        const h = huecosDe(xs);
        return dat.consulta === 'acabo' ? `El ${nombreDia(d)} acabas a las ${h.ultima}.` : `El ${nombreDia(d)} empiezas a las ${h.primera}.`;
      }).join('\n');
    }
    case 'relacion': {
      const r = conNombre();
      if (!r.xs.length) return r.texto;
      const partes = r.xs.map((ref) => {
        const xs = delDia(ref.dia).filter((c) => c.id !== ref.id);
        const x = dat.relacion === 'antes' ? xs.filter((c) => c.fin <= ref.inicio).pop() : xs.find((c) => c.inicio >= ref.fin);
        return `el ${nombreDia(ref.dia)}, ${x ? `${x.nombre} (${franja(x)})` : 'nada'}`;
      });
      return `${dat.relacion === 'antes' ? 'Antes' : 'Después'} de ${r.nombre}: ${partes.join('; ')}.`;
    }
    case 'dia': {
      return prefijoFecha + lista(obj.dias).map((d) => {
        const xs = delDia(d);
        return xs.length ? `El ${nombreDia(d)}: ${xs.map((c) => `${franja(c)} ${c.nombre}`).join('; ')}.` : `El ${nombreDia(d)} no hay nada en este horario.`;
      }).join('\n');
    }
    default: {
      const conAlgo = DIAS_SEMANA.filter((d) => delDia(d.dia).length);
      return conAlgo.map((d) => `${d.label}: ${delDia(d.dia).length} ${delDia(d.dia).length === 1 ? 'actividad' : 'actividades'}, de ${delDia(d.dia)[0].inicio} a ${huecosDe(delDia(d.dia)).ultima}.`).join('\n');
    }
  }
}

/* ── Aplicar en la vista (para que la orden siguiente vea lo anterior) ─── */

let contadorNuevas = 0;
/** Los cambios de una orden sobre la vista de clases (solo para entender las órdenes siguientes; no escribe nada). */
export function aplicarEnVista(clases, cambios) {
  let xs = clases.slice();
  for (const c of lista(cambios)) {
    if (c.tipo === 'quitar') xs = xs.filter((x) => x.id !== c.bloqueId);
    else if (c.tipo === 'mover') xs = xs.map((x) => (x.id === c.bloqueId ? { ...x, dia: c.a.dia, inicio: c.a.inicio, fin: c.a.fin } : x));
    else if (c.tipo === 'renombrar') xs = xs.map((x) => (x.id === c.bloqueId ? { ...x, nombre: c.a.nombre } : x));
    else if (c.tipo === 'intercambiar') {
      xs = xs.map((x) => (x.id === c.bloqueId ? { ...x, dia: c.otro.dia, inicio: c.otro.inicio, fin: c.otro.fin }
        : x.id === c.otro.bloqueId ? { ...x, dia: c.dia, inicio: c.inicio, fin: c.fin } : x));
    } else if (c.tipo === 'anadir') {
      contadorNuevas += 1;
      xs.push({ id: `nueva-${contadorNuevas}`, dia: c.dia, inicio: c.inicio, fin: c.fin, nombre: c.nombre, actividadId: null, profesor: '', aula: '', nueva: true });
    }
  }
  return xs;
}
