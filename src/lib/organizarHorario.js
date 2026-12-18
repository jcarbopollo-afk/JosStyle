/**
 * Organización automática de Horarios (Fase 6, `docs/23` §3.4; `docs/19` §11: `organizar(peticion, estado)`).
 *
 * «3 horas de estudio por las tardes», «reparte Inglés en dos días de una hora»: busca huecos en la semana del borrador
 * (contando también lo de los demás horarios que cuentan hoy) dentro de las horas que Josué ha elegido, y reparte las
 * sesiones de forma equilibrada entre los días. Por reglas: nada generativo (DA-09, C-103).
 *
 * No escribe nada y no decide por Josué: devuelve CAMBIOS (líneas «añadir») que el Asistente enseña, se pueden quitar
 * una a una y pasan por la misma comprobación N-1 que todo lo demás (`pasarPropuesta`) antes de llegar al borrador.
 * Puro: no importa interfaz, IA ni Supabase.
 */
import { DIAS_SEMANA, duracionMinutos, normalizarHora, normalizarHorarioTop } from './horario';
import { semanaDelBorrador } from './borradorHorario';
import { horariosQueCuentan } from './estadosHorario';
import { fechaValida as diaQueExiste } from './helpers';

const esObjeto = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
const lista = (x) => (Array.isArray(x) ? x : []);

/**
 * Las horas que se OFRECEN para cada parte del día. No se aplican solas: el Asistente las enseña como botones con sus
 * horas escritas («Tarde: de 16:00 a 20:00») y Josué elige una o escribe otras (`docs/23` §6, «nunca rellenar»).
 */
export const VENTANAS_PARTE_DEL_DIA = Object.freeze({
  manana: Object.freeze({ nombre: 'Mañana', desde: '09:00', hasta: '14:00' }),
  mediodia: Object.freeze({ nombre: 'Mediodía', desde: '13:00', hasta: '16:00' }),
  tarde: Object.freeze({ nombre: 'Tarde', desde: '16:00', hasta: '20:00' }),
  noche: Object.freeze({ nombre: 'Noche', desde: '20:00', hasta: '22:00' }),
});

export const TEXTOS_ORGANIZAR = Object.freeze({
  sinNombre: 'Escribe qué quieres organizar.',
  sinCantidad: 'Di cuántas horas a la semana, o cuántas veces.',
  sinDuracion: 'Di cuánto dura cada vez.',
  ventana: 'Las horas «desde» y «hasta» no son válidas.',
  noReparte: (h, d) => `${h} no se reparte en sesiones de ${d}: elige otra duración.`,
  demasiadas: 'Son demasiadas sesiones para una semana.',
  sinHueco: 'No hay ningún hueco libre de ese tamaño en esas horas.',
  parcial: (x, y) => `Solo caben ${x} de ${y} sesiones en esas horas.`,
  todosLosDias: 'Lo reparto entre todos los días de la semana; si quieres otros, dilo (por ejemplo, «de lunes a viernes»).',
  datos: 'No se ha podido leer tu horario.',
});

const PASO = 5;
const MAX_SESIONES = 21;
const minutos = (h) => { const [a, b] = String(h).split(':').map(Number); return a * 60 + b; };
const hora = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const enTexto = (min) => (min < 60 ? `${min} min` : min % 60 ? `${Math.floor(min / 60)} h ${min % 60} min` : `${min / 60} ${min === 60 ? 'hora' : 'horas'}`);

/**
 * Lo ocupado de cada día de la semana (1–7), en minutos: lo del borrador (este horario, tal como está ahora) y lo de los
 * DEMÁS horarios que cuentan `hoy` (de lo guardado). `{ 1: [[ini, fin], …], … }`
 */
export function ocupadoPorDia(estadoAhora, borrador, { hoy, asignaturas = [] } = {}) {
  const ocupado = Object.fromEntries(DIAS_SEMANA.map((d) => [d.dia, []]));
  for (const d of semanaDelBorrador(borrador, { asignaturas }).dias) {
    if (!d.dia) continue;
    for (const c of d.clases) ocupado[d.dia].push([minutos(c.inicio), minutos(c.fin)]);
  }
  if (esObjeto(estadoAhora) && diaQueExiste(hoy)) {
    const e = normalizarHorarioTop(estadoAhora);
    const cuentan = new Set(horariosQueCuentan(estadoAhora, hoy).map((h) => h.id));
    for (const h of e.horarios) {
      if (h.id === borrador.horarioId || !cuentan.has(h.id)) continue;
      const diaDe = new Map(lista(h.columnas).map((c) => [c.id, c.dia]));
      for (const b of e.bloques) {
        if (b.horarioId !== h.id) continue;
        const dia = diaDe.get(b.columnaId);
        if (ocupado[dia] && duracionMinutos(b.inicio, b.fin)) ocupado[dia].push([minutos(b.inicio), minutos(b.fin)]);
      }
    }
  }
  return ocupado;
}

/** Los huecos libres de `ocupados` dentro de [desde, hasta) (minutos), de mayor a menor no: en orden. */
export function huecosLibres(ocupados, desde, hasta) {
  const xs = lista(ocupados).filter(([a, b]) => b > desde && a < hasta).sort((x, y) => x[0] - y[0]);
  const libres = [];
  let cursor = desde;
  for (const [a, b] of xs) {
    if (a > cursor) libres.push([cursor, Math.min(a, hasta)]);
    cursor = Math.max(cursor, b);
    if (cursor >= hasta) break;
  }
  if (cursor < hasta) libres.push([cursor, hasta]);
  return libres.filter(([a, b]) => b > a);
}

/** Elige `k` de los `n` días disponibles lo más separados posible (0, n/k, 2n/k…). */
function repartirIndices(n, k) {
  if (k >= n) return [...Array(n).keys()];
  const idx = [];
  for (let i = 0; i < k; i++) idx.push(Math.floor((i * n) / k + (n / k - 1) / 2));
  return [...new Set(idx)];
}

/**
 * La petición → las sesiones, sin escribir nada:
 *   organizarEnBorrador(estadoAhora, borrador, { nombre, horasSemana, sesiones, duracion, dias, desde, hasta, hoy, asignaturas })
 *   → { cambios: [{ tipo: 'anadir', nombre, dia, inicio, fin }], aviso, error }
 * · `horasSemana` y `duracion` → sesiones = horas ÷ duración (tiene que ser exacto); `sesiones` y `horasSemana` → duración
 *   = horas ÷ sesiones (redondeada a 5 min); `sesiones` y `duracion` → tal cual.
 * · `dias` vacío = todos los días de la semana (y se dice en el aviso).
 * · Un día recibe como mucho una sesión mientras haya días con hueco; si hay más sesiones que días, se repite.
 * · Cada sesión, en el primer hueco del día donde quepa entera. Nada se coloca sobre algo ocupado (de este horario o de
 *   otro activo). Si no caben todas, se dice cuántas caben; si no cabe ninguna, error.
 */
export function organizarEnBorrador(estadoAhora, borrador, { nombre = '', horasSemana = null, sesiones = null, duracion = null, dias = [], desde = '', hasta = '', hoy, asignaturas = [] } = {}) {
  const no = (error) => ({ cambios: [], aviso: '', error });
  if (!esObjeto(borrador) || !esObjeto(borrador.estado)) return no(TEXTOS_ORGANIZAR.datos);
  const n = String(nombre ?? '').trim();
  if (!n) return no(TEXTOS_ORGANIZAR.sinNombre);
  const ini = normalizarHora(desde); const fin = normalizarHora(hasta);
  if (!ini || !fin || !duracionMinutos(ini, fin)) return no(TEXTOS_ORGANIZAR.ventana);
  const hs = Number(horasSemana) > 0 ? Number(horasSemana) : null;
  let ses = Number.isInteger(sesiones) && sesiones > 0 ? sesiones : null;
  let dur = Number.isFinite(duracion) && duracion > 0 ? Math.round(duracion) : null;
  if (!hs && !ses) return no(TEXTOS_ORGANIZAR.sinCantidad);
  if (hs && !dur && ses) dur = Math.round((hs * 60) / ses / PASO) * PASO;
  if (!dur) return no(TEXTOS_ORGANIZAR.sinDuracion);
  if (hs && !ses) {
    const exacto = (hs * 60) / dur;
    if (!Number.isInteger(exacto)) return no(TEXTOS_ORGANIZAR.noReparte(enTexto(Math.round(hs * 60)), enTexto(dur)));
    ses = exacto;
  }
  if (ses > MAX_SESIONES) return no(TEXTOS_ORGANIZAR.demasiadas);
  const elegidos = [...new Set(lista(dias).filter((d) => Number.isInteger(d) && d >= 1 && d <= 7))].sort((a, b) => a - b);
  const candidatos = elegidos.length ? elegidos : DIAS_SEMANA.map((d) => d.dia);
  const ocupado = ocupadoPorDia(estadoAhora, borrador, { hoy, asignaturas });
  const a = minutos(ini); const b = minutos(fin);

  /* Por rondas: en cada una, una sesión como mucho por día, repartiendo entre los días que aún tienen hueco. */
  const cambios = [];
  let quedan = ses;
  for (let ronda = 0; ronda < 7 && quedan > 0; ronda++) {
    const conHueco = candidatos.filter((d) => huecosLibres(ocupado[d], a, b).some(([x, y]) => y - x >= dur));
    if (!conHueco.length) break;
    const idx = repartirIndices(conHueco.length, quedan);
    for (const i of idx) {
      const dia = conHueco[i];
      const hueco = huecosLibres(ocupado[dia], a, b).find(([x, y]) => y - x >= dur);
      if (!hueco) continue;
      const empieza = Math.ceil(hueco[0] / PASO) * PASO;
      if (empieza + dur > hueco[1]) continue;
      cambios.push({ tipo: 'anadir', nombre: n, dia, inicio: hora(empieza), fin: hora(empieza + dur) });
      ocupado[dia].push([empieza, empieza + dur]);
      quedan -= 1;
    }
  }
  if (!cambios.length) return no(TEXTOS_ORGANIZAR.sinHueco);
  cambios.sort((x, y) => x.dia - y.dia || (x.inicio < y.inicio ? -1 : 1));
  const avisos = [];
  if (!elegidos.length) avisos.push(TEXTOS_ORGANIZAR.todosLosDias);
  if (cambios.length < ses) avisos.push(TEXTOS_ORGANIZAR.parcial(cambios.length, ses));
  return { cambios, aviso: avisos.join(' '), error: null };
}
