/* ===========================================================================
   🗂 HORARIOS · FASE 3 · PASO 7 — LA SEMANA DE LA AGENDA CONJUNTA
   ===========================================================================

   Encargo de Josué del 2026-11-29 (`docs/20` §3, §4 y §6). Compone lo que pinta la vista Semana de «Horario» para la
   semana (lunes a domingo, TP-18) que contiene una fecha: los siete días, lo de cada uno, el mapa de la semana y la
   chapa de cada horario. **Pura**: no guarda, no llama a la red y no cambia lo que recibe.

   🚨 **NO ES UN SEGUNDO MOTOR.** Cada día es `lineaDeTiempoDelDia` (paso 6), que a su vez es `resolverDia`: la vigencia
   (`desde`–`hasta`), los horarios activos y no archivados, las semanas alternas, los días libres, lo cancelado, lo
   cambiado y lo añadido se deciden allí, una sola vez. Aquí solo se juntan los siete días y se colocan.
     · Coincidir se CALCULA (lo trae cada día, `seSolapan`): no se guarda ninguna marca (C-92).
     · La chapa sale si en la semana cuentan más de un horario, y es la MISMA los siete días (`inicialesDistintas` sobre
       los horarios de la semana): una chapa que cambiase de un día a otro no diría de qué horario es nada.
     · Sin rango de horas: la Semana es una lista por días (§6.2), así que no hay horas fijas que elegir ni nada que
       se quede fuera (la rejilla proporcional de §4 no se pinta: ver C-92 · paso 7).

   La fecha y «hoy» llegan siempre como parámetro (`AAAA-MM-DD` local): sin una fecha que existe no se pinta nada.
   =========================================================================== */

import { addDays, fechaValida as diaQueExiste } from './helpers';
import { normalizarHorarioTop, minutosDe, duracionMinutos } from './horario';
import { horariosQueCuentan } from './estadosHorario';
import { inicioDeSemana } from './semana';
import { DIAS_SEMANA } from './fechasSemana';
import { lineaDeTiempoDelDia, inicialesDistintas, inicialesDeHorario } from './lineaDeTiempoDia';

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const aHora = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const partes = (f) => f.split('-').map(Number);

/** «Semana del 23 al 29 de noviembre»; con los dos meses si los cruza; con los años si cruza el año o no es el de hoy. */
export function tituloDeLaSemana(lunes, hoy) {
  const domingo = addDays(lunes, 6);
  const [a1, m1, d1] = partes(lunes);
  const [a2, m2, d2] = partes(domingo);
  const [ah] = partes(hoy);
  if (a1 !== a2) return `Semana del ${d1} de ${MESES[m1 - 1]} de ${a1} al ${d2} de ${MESES[m2 - 1]} de ${a2}`;
  const anio = a1 !== ah ? ` de ${a1}` : '';
  if (m1 !== m2) return `Semana del ${d1} de ${MESES[m1 - 1]} al ${d2} de ${MESES[m2 - 1]}${anio}`;
  return `Semana del ${d1} al ${d2} de ${MESES[m2 - 1]}${anio}`;
}

const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

/**
 * La semana de una fecha.
 *
 *   { lunes, domingo, hoy, titulo, esEstaSemana, dias, mostrarChapa, leyenda, vacia }
 *
 * · `dias`: siete, de lunes a domingo, cada uno `{ fecha, dia, nombre, corto, numero, esHoy, linea, eventos, sinHora,
 *   cancelados, diasLibres, total, primera, ultima, ocupacion, mapa }`. `linea` es el `lineaDeTiempoDelDia` de ese día,
 *   entero; `eventos` son sus mismas actividades (ni una más ni una menos), con la chapa de la semana y su etiqueta.
 * · `leyenda`: los horarios de la semana con su chapa (solo si hay más de uno). Es una leyenda, no un filtro (§4).
 */
export function semanaDeLaAgenda(estado, fecha, { asignaturas = [], hoy, ahora = null } = {}) {
  if (!diaQueExiste(fecha) || !diaQueExiste(hoy)) return null;
  const e = normalizarHorarioTop(estado);
  const lunes = inicioDeSemana(fecha);
  const fechas = DIAS_SEMANA.map((_, i) => addDays(lunes, i));

  /* Los horarios que cuentan algún día de la semana, en su orden y sin repetir. */
  const cuentan = [];
  for (const f of fechas) for (const h of horariosQueCuentan(e, f)) if (!cuentan.some((x) => x.id === h.id)) cuentan.push(h);
  const mostrarChapa = cuentan.length > 1;
  const iniciales = mostrarChapa ? inicialesDistintas(cuentan) : new Map();
  const porId = new Map(e.horarios.map((h) => [h.id, h]));
  const chapaDe = (ev) => {
    if (!mostrarChapa) return null;
    const h = porId.get(ev.horarioId);
    if (!h) return null;
    return { horarioId: h.id, nombre: h.nombre, iniciales: iniciales.get(h.id) || inicialesDeHorario(h.nombre), icono: h.icono || '', color: h.color || '' };
  };

  const dias = fechas.map((f, i) => {
    const linea = lineaDeTiempoDelDia(e, f, { asignaturas, hoy, ahora });
    const base = DIAS_SEMANA[i];
    const numero = partes(f)[2];
    const conChapa = (ev) => ({ ...ev, chapa: chapaDe(ev) });
    const eventos = linea.eventos.map((ev) => {
      const inicioMin = minutosDe(ev.inicio);
      const dura = duracionMinutos(ev.inicio, ev.fin);
      /* Sin una duración válida (fin que no es posterior), no ocupa: no se le inventa una. */
      const finMin = dura > 0 ? inicioMin + dura : inicioMin;
      const chapa = chapaDe(ev);
      return {
        ...ev,
        fecha: f,
        chapa,
        inicioMin,
        finMin,
        etiqueta: [
          `${ev.titulo}, ${base.label} ${numero}, ${ev.fin ? `de ${ev.inicio} a ${ev.fin}` : `a las ${ev.inicio}`}`,
          chapa ? `horario ${chapa.nombre}` : '',
          ev.origen === 'modificado' ? 'cambiado este día' : ev.origen === 'anadido' ? 'añadido este día' : '',
          ev.coincide ? 'coincide con otra actividad' : '',
        ].filter(Boolean).join(', '),
      };
    });
    const sinHora = linea.sinHora.map((ev) => ({ ...conChapa(ev), fecha: f }));
    const cancelados = linea.cancelados.map((ev) => ({ ...conChapa(ev), fecha: f }));
    const total = eventos.length + sinHora.length;
    const primera = eventos.length ? eventos[0].inicio : null;
    const ultimaMin = eventos.length ? Math.max(...eventos.map((x) => x.finMin)) : null;
    const ultima = ultimaMin === null ? null : aHora(Math.min(ultimaMin, 1440));
    /* La ocupación del mapa: los minutos ocupados del día (lo que coincide cuenta una vez). */
    const tramos = [...eventos].map((x) => [x.inicioMin, x.finMin]).sort((a, b) => a[0] - b[0]);
    let ocupacion = 0; let fin = -1;
    for (const [a, b] of tramos) { if (b <= fin) continue; ocupacion += b - Math.max(a, fin); fin = b; }
    const nombre = `${base.label} ${numero}`;
    const mapa = `${nombre}${f === hoy ? ', hoy' : ''}, ${total
      ? `${plural(total, 'actividad', 'actividades')}${primera ? `, de ${primera} a ${ultima}` : ''}`
      : 'sin actividades'}`;
    return {
      fecha: f, dia: base.dia, nombre, corto: base.corto, numero, esHoy: f === hoy,
      linea, eventos, sinHora, cancelados, diasLibres: linea.diasLibres,
      total, primera, ultima, ocupacion, mapa,
    };
  });

  const maxOcupacion = Math.max(0, ...dias.map((d) => d.ocupacion));
  for (const d of dias) d.nivel = maxOcupacion ? d.ocupacion / maxOcupacion : 0;

  return {
    lunes,
    domingo: fechas[6],
    hoy,
    titulo: tituloDeLaSemana(lunes, hoy),
    esEstaSemana: lunes === inicioDeSemana(hoy),
    dias,
    mostrarChapa,
    leyenda: mostrarChapa ? cuentan.map((h) => chapaDe({ horarioId: h.id })) : [],
    vacia: dias.every((d) => d.total === 0 && d.cancelados.length === 0),
  };
}
