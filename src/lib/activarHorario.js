/* ===========================================================================
   Horarios · Fase 3 · Paso 2 — la comprobación de coincidencias al activar.

   Josué (C-92, confirmado el 2026-11-29): *«antes de activar un horario,
   calcular sus coincidencias con los demás horarios activos y mostrar los
   conflictos detectados, sin guardar ni modificar nada durante ese cálculo»*.
   Es el Anexo §4 de `docs/17` («comprobar también los conflictos antes de
   activar un horario»), `docs/19` §5.4 («Activar un horario desactivado») y
   `docs/20` §10.3 («No se activa a medias»).

   🚨 **N-1: SE COMPARA EL ANTES CON EL DESPUÉS** (C-92, continuación del
   2026-11-29). La validación común de Horarios no es «hay coincidencias», es
   «esta operación introduce coincidencias que antes no había» (`docs/17`
   Anexo §4: se conservan las históricas y se bloquean las nuevas; `docs/19`
   §5.3–§5.4: lo histórico no bloquea, «Nuevo bloqueado» no se guarda nunca).
   Así que, para cada día que se mira, se calculan las coincidencias de la
   agenda de AHORA y las de la agenda que habría DESPUÉS de activar, y:
       - `nuevas`: están después y no antes. **Bloquean todas.** Pueden ser
         · `otro_horario`: una actividad del horario que se activa con una de
           otro horario («Conservatorio coincide con Instituto…»);
         · `mismo_horario`: dos actividades del propio horario. No es comparar
           el horario consigo mismo como si fueran dos horarios: son dos
           actividades que hoy no están en la agenda y después sí, así que para
           N-1 son nuevas y bloquean (Josué, decisión 1 del 2026-11-29);
         · `otra`: ninguna de las dos es del horario. Activar no debería
           crearlas nunca; si un día el motor lo hiciera, también bloquean.
       - `existentes`: están antes y después. No las introduce esta operación:
         se informan y **no bloquean**.
       - `desaparecidas`: estaban antes y después no. Solo se informan.
   Lo que se compara es la agenda de verdad: `conflictosDelDia` de `horario.js`
   (que parte de `resolverDia` y usa `seSolapan`: tocarse no es coincidir),
   con excepciones, días libres, alternas y vigencias. Este archivo no tiene
   un detector propio: solo decide **qué días mirar** y **resta** antes de
   después.

   · Días: de `hoy` en adelante (lo pasado no se puede introducir ya; una
     coincidencia que solo existió en el pasado no bloquea) y dentro de la
     vigencia real del horario. En la agenda nada cambia entre dos «fronteras»
     (un `desde`, el día después de un `hasta`, el día de una excepción y el
     siguiente), salvo las semanas alternas, que se repiten cada 14 días: basta
     con mirar 14 días a partir de cada frontera (la suite lo compara con el
     recorrido completo, día a día, del antes y el después).
   · Un horario **archivado** no se activa desde aquí: recuperarlo lo deja
     desactivado (`docs/20` §7.3, decisión 5 del 2026-11-29, paso 4) y la
     comprobación se hace cuando él decida activarlo.

   **No escribe nada**: no guarda, no llama a la red, no cambia el estado que
   recibe. `activarHorarioComprobado` devuelve el estado siguiente SOLO si la
   comprobación lo permite; escribirlo es cosa del escritor protegido (DEP-35),
   que no se llama desde aquí.
   =========================================================================== */

import {
  conflictosDelDia, normalizarHorarioObj, normalizarHorarioTop, fechaValida as formaDeFecha, DIAS_SEMANA,
} from './horario';
import { addDays, fechaValida as diaQueExiste } from './helpers';
import { cambiosDeTemporada } from './temporadasHorario';

/** Lo que tardan en repetirse las semanas alternas: dos semanas. */
export const PERIODO_DE_LA_AGENDA = 14;

const esObjeto = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const diasDelMes = (a, m) => new Date(a, m, 0).getDate();
const dos = (n) => String(n).padStart(2, '0');
const dos4 = (n) => String(n).padStart(4, '0');

/**
 * El primer día de verdad que el motor trata igual o después de `f`.
 *
 * ⚠️ El motor compara `desde` y `hasta` **como texto** y acepta un día que no
 * existe con la forma correcta (`'2026-13-40'`; hallazgo del paso 1, sin
 * corregir). Esto NO lo corrige: reproduce dónde cae esa frontera con la misma
 * comparación de texto, para saber qué días mirar. Quién está vigente cada día
 * lo sigue diciendo `resolverDia`.
 */
function primerDiaDesde(f) {
  if (diaQueExiste(f)) return f;
  const [a, m, d] = f.split('-').map(Number);
  if (m === 0) return `${dos4(a)}-01-01`;
  if (m > 12) return `${dos4(a + 1)}-01-01`;
  if (d === 0) return `${dos4(a)}-${dos(m)}-01`;
  if (d > diasDelMes(a, m)) return m === 12 ? `${dos4(a + 1)}-01-01` : `${dos4(a)}-${dos(m + 1)}-01`;
  return f;
}

/** Los días en los que la agenda puede cambiar, desde `inicio` y hasta `fin` (incluido). */
function fronterasDeLaAgenda(estado, inicio, fin) {
  const fronteras = new Set([inicio]);
  const anotar = (f) => { if (f > inicio && (!fin || f <= fin)) fronteras.add(f); };
  // El primer día va solo: una excepción guardada con una fecha sin forma cae en
  // el día del reloj (`normalizarExcepcion`), y si ese día es hoy, que no arrastre
  // a los 13 siguientes como si fueran como él.
  anotar(addDays(inicio, 1));
  for (const h of Array.isArray(estado?.horarios) ? estado.horarios : []) {
    if (!esObjeto(h)) continue;
    const desde = formaDeFecha(h.desde);
    const hasta = formaDeFecha(h.hasta);
    if (desde) anotar(primerDiaDesde(desde));
    if (hasta) anotar(diaQueExiste(hasta) ? addDays(hasta, 1) : primerDiaDesde(hasta));
  }
  for (const x of Array.isArray(estado?.excepciones) ? estado.excepciones : []) {
    if (!esObjeto(x) || !diaQueExiste(x.fecha)) continue;
    anotar(x.fecha);
    anotar(addDays(x.fecha, 1));
  }
  // D-I9 — con temporadas horarias, la agenda también cambia el día 1 de cada mes (septiembre y junio frente a octubre a
  // mayo): se mira cada mes de un año, para que una coincidencia que solo existe en una temporada no se escape.
  for (const f of cambiosDeTemporada(estado?.horarios, inicio, fin)) anotar(f);
  return [...fronteras].sort();
}

/**
 * Los días que hay que mirar: 14 a partir de cada frontera (o hasta la
 * siguiente, si llega antes), y nunca después de `fin`.
 */
export function diasQueMirar(estado, inicio, fin = '') {
  if (!diaQueExiste(inicio) || (fin && (!diaQueExiste(fin) || fin < inicio))) return [];
  const fronteras = fronterasDeLaAgenda(estado, inicio, fin);
  const dias = [];
  fronteras.forEach((desde, i) => {
    const siguiente = fronteras[i + 1] || '';
    let dia = desde;
    for (let n = 0; n < PERIODO_DE_LA_AGENDA; n++) {
      if ((siguiente && dia >= siguiente) || (fin && dia > fin)) break;
      dias.push(dia);
      dia = addDays(dia, 1);
    }
  });
  return dias;
}

/**
 * El horario tal como se activaría: `activo: true`. Nada más cambia: un
 * archivado no llega aquí (se recupera antes, y queda desactivado).
 */
function conElHorarioActivo(estado, horarioId) {
  return {
    ...estado,
    horarios: estado.horarios.map((h) => (esObjeto(h) && h.id === horarioId ? { ...h, activo: true } : h)),
  };
}

const ladoDe = (ev) => ({
  titulo: ev.titulo, horario: ev.horarioNombre || '', inicio: ev.inicio, fin: ev.fin, origen: ev.origen,
});
const nombreDelDia = (fecha) => {
  const d = new Date(`${fecha}T00:00:00`).getDay();
  return (DIAS_SEMANA.find((x) => x.dia === ((d + 6) % 7) + 1)?.label || '').toLowerCase();
};

/* La identidad de una coincidencia en un día, para restar «antes» de
   «después». Las dos agendas salen del MISMO estado normalizado una sola vez,
   así que los ids (también los que el normalizador da a un bloque sin id) son
   los mismos en las dos. Se compara como multiconjunto: dos añadidos iguales
   el mismo día cuentan dos veces. */
/* 🛡 B-1 (2026-11-30) — la clave EXACTA de un evento ya no lleva el `bloqueId`: al comparar dos estados DISTINTOS (un
   cambio, no una activación) cada uno se normaliza por su lado, y el normalizador da un id NUEVO a un bloque guardado
   sin id; con el id en la clave, una coincidencia que no ha cambiado parecería nueva. Dos eventos con el mismo horario,
   origen, título y horas son, para la agenda, la misma cosa. */
const claveDeEvento = (ev) => [ev.horarioId, ev.origen, ev.titulo, ev.inicio, ev.fin].join('\u0001');
const claveDePar = (a, b) => [claveDeEvento(a), claveDeEvento(b)].sort().join('\u0002');
/* 🛡 B-1 — la IDENTIDAD de un evento, para reconocer la misma coincidencia cuando algo de ella cambia (la hora, el
   título): la clase (`bloqueId`) de su horario; lo añadido a mano un día, que no tiene clase, por su horario, su origen
   y su título. */
const idDeEvento = (ev) => (ev.bloqueId ? ['b', ev.horarioId, ev.bloqueId] : ['x', ev.horarioId, ev.origen, ev.titulo]).join('\u0001');
const idDePar = (a, b) => [idDeEvento(a), idDeEvento(b)].sort().join('\u0002');
const aMinutos = (h) => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(h || '')); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
/** Los minutos que se solapan dos eventos (solo se llama con pares que `seSolapan`). */
const minutosEnComun = (a, b) => Math.max(0, Math.min(aMinutos(a.fin), aMinutos(b.fin)) - Math.max(aMinutos(a.inicio), aMinutos(b.inicio)));

/* Un «momento»: lo que se repite cada semana se cuenta una vez por día de la
   semana; lo de una excepción, una vez por su fecha. */
const huella = (ev, fecha) => [
  ev.origen === 'horario' ? nombreDelDia(fecha) : fecha,
  ev.horarioNombre, ev.titulo, ev.inicio, ev.fin, ev.origen,
].join('\u0001');

function agrupar(pares) {
  const porMomento = new Map();
  for (const { fecha, propia, otra, con } of pares) {
    const clave = `${con || ''}\u0003${huella(propia, fecha)}\u0002${huella(otra, fecha)}`;
    const ya = porMomento.get(clave);
    if (ya) { ya.veces += 1; continue; }
    porMomento.set(clave, {
      ...(con ? { con } : {}),
      dia: nombreDelDia(fecha),
      primeraFecha: fecha,
      soloEseDia: propia.origen !== 'horario' || otra.origen !== 'horario',
      veces: 1,
      propia: ladoDe(propia),
      otra: ladoDe(otra),
    });
  }
  return [...porMomento.values()];
}

/**
 * N-1 en un día: las coincidencias de `despues` que no estaban en `antes` (`nuevas`), las que estaban y ahora se
 * solapan MÁS (`agravadas`, B-1), las que estaban igual o menos (`existentes`) y las que solo estaban antes
 * (`desaparecidas`).
 *
 * Se empareja en dos pasadas, como multiconjunto:
 *   1. la misma coincidencia, exacta (mismos horarios, títulos y horas): existente;
 *   2. la misma pareja de actividades (`idDePar`) con algo cambiado: si ahora se solapan más minutos, agravada; si
 *      igual o menos, existente (no la empeora). Cambiar el título de una o moverlas juntas no la vuelve nueva.
 * Lo que no empareja con nada de antes es nuevo.
 */
function compararElDia(antes, despues, fecha, asignaturas) {
  const previas = conflictosDelDia(antes, fecha, { asignaturas })
    .map((par) => ({ par, clave: claveDePar(...par), id: idDePar(...par), minutos: minutosEnComun(...par), usada: false }));
  const nuevas = []; const agravadas = []; const existentes = []; const pendientes = [];
  for (const par of conflictosDelDia(despues, fecha, { asignaturas })) {
    const clave = claveDePar(...par);
    const igual = previas.find((x) => !x.usada && x.clave === clave);
    if (igual) { igual.usada = true; existentes.push(par); } else pendientes.push(par);
  }
  for (const par of pendientes) {
    const id = idDePar(...par);
    const misma = previas.filter((x) => !x.usada && x.id === id).sort((a, b) => b.minutos - a.minutos)[0];
    if (!misma) { nuevas.push(par); continue; }
    misma.usada = true;
    if (minutosEnComun(...par) > misma.minutos) agravadas.push(par); else existentes.push(par);
  }
  const desaparecidas = previas.filter((x) => !x.usada).map((x) => x.par);
  return { nuevas, agravadas, existentes, desaparecidas };
}

const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

/**
 * ¿Se puede activar este horario sin introducir coincidencias nuevas (N-1)?
 *
 * Devuelve `null` si el estado no es un objeto, si no hay ningún horario con
 * ese id o si `hoy` no es un día que existe. Si no:
 *
 *   {
 *     horarioId, nombre,
 *     puedeActivar,         // false si hay `nuevas`, si ya está activo o si está archivado
 *     motivo,               // 'ya_activo' | 'archivado' | 'coincide' | ''
 *     nuevas,               // momentos que introduce la activación: { con, dia, primeraFecha, soloEseDia, veces, propia, otra }
 *                           //   con: 'otro_horario' | 'mismo_horario' | 'otra'
 *     internas,             // las nuevas `mismo_horario` (también bloquean)
 *     existentes,           // momentos que ya estaban antes y siguen: no bloquean
 *     desaparecidas,        // momentos que estaban antes y después no: solo se informan
 *     porHorario,           // [{ nombre, momentos }] de las nuevas con otro horario
 *     frases,               // «Conservatorio coincide con Instituto en 2 momentos de la semana» (docs/20 §10.3)
 *     desde, hasta,         // el tramo que se ha mirado ('' si no había nada que mirar)
 *     diasMirados,
 *   }
 */
export function comprobarActivacion(estado, horarioId, { hoy, asignaturas = [] } = {}) {
  if (!esObjeto(estado) || !diaQueExiste(hoy) || typeof horarioId !== 'string' || !horarioId) return null;
  const lista = Array.isArray(estado.horarios) ? estado.horarios : [];
  const guardado = lista.find((h) => esObjeto(h) && h.id === horarioId);
  if (!guardado) return null;

  const nombre = normalizarHorarioObj(guardado).nombre;
  const base = {
    horarioId, nombre, nuevas: [], internas: [], existentes: [], desaparecidas: [], porHorario: [], frases: [], desde: '', hasta: '', diasMirados: 0,
  };

  // Archivado: primero se recupera, y recuperar lo deja desactivado (docs/20
  // §7.3, paso 4). La comprobación se hace cuando él decida activarlo.
  if (guardado.archivado) return { ...base, puedeActivar: false, motivo: 'archivado' };
  if (guardado.activo !== false) return { ...base, puedeActivar: false, motivo: 'ya_activo' };

  // El tramo: desde hoy (o desde su `desde`, si es después) hasta su `hasta`.
  // Fuera de él el horario no sale en la agenda: el antes y el después son
  // iguales y no se puede introducir nada.
  const desde = formaDeFecha(guardado.desde);
  const hasta = formaDeFecha(guardado.hasta);
  const inicioPropio = desde ? primerDiaDesde(desde) : '';
  const inicio = inicioPropio && inicioPropio > hoy ? inicioPropio : hoy;
  // Último día en que el motor lo da por vigente: `fecha > hasta` lo apaga.
  const fin = !hasta ? '' : diaQueExiste(hasta) ? hasta : addDays(primerDiaDesde(hasta), -1);
  const dias = fin && fin < inicio ? [] : diasQueMirar(estado, inicio, fin);

  // El antes y el después, del MISMO estado normalizado una vez.
  const antes = normalizarHorarioTop(estado);
  const despues = conElHorarioActivo(antes, horarioId);

  const nuevas = []; const existentes = []; const desaparecidas = [];
  const orientar = ([a, b]) => (b.horarioId === horarioId && a.horarioId !== horarioId ? [b, a] : [a, b]);
  for (const fecha of dias) {
    const r = compararElDia(antes, despues, fecha, asignaturas);
    for (const par of [...r.nuevas, ...r.agravadas]) {
      const [propia, otra] = orientar(par);
      const deP = propia.horarioId === horarioId; const deO = otra.horarioId === horarioId;
      const con = deP && deO ? 'mismo_horario' : deP || deO ? 'otro_horario' : 'otra';
      nuevas.push({ fecha, propia, otra, con });
    }
    for (const [a, b] of r.existentes) existentes.push({ fecha, propia: a, otra: b });
    for (const [a, b] of r.desaparecidas) desaparecidas.push({ fecha, propia: a, otra: b });
  }

  const momentosNuevos = agrupar(nuevas);
  const porNombre = new Map();
  for (const m of momentosNuevos.filter((x) => x.con === 'otro_horario')) {
    const otro = m.otra.horario || m.otra.titulo;
    porNombre.set(otro, (porNombre.get(otro) || 0) + 1);
  }
  const porHorario = [...porNombre.entries()].map(([n, momentos]) => ({ nombre: n, momentos }));
  const internas = momentosNuevos.filter((m) => m.con === 'mismo_horario');
  const otras = momentosNuevos.filter((m) => m.con === 'otra');
  const enLaSemana = (n) => `en ${plural(n, 'momento', 'momentos')} de la semana`;
  const frases = [
    ...porHorario.map((p) => `${nombre} coincide con ${p.nombre} ${enLaSemana(p.momentos)}`),
    ...(internas.length ? [`${nombre} tiene actividades que coinciden entre sí ${enLaSemana(internas.length)}`] : []),
    ...(otras.length ? [`Al activar ${nombre} coincidirían otras actividades ${enLaSemana(otras.length)}`] : []),
  ];

  return {
    ...base,
    puedeActivar: momentosNuevos.length === 0,
    motivo: momentosNuevos.length ? 'coincide' : '',
    nuevas: momentosNuevos,
    internas,
    existentes: agrupar(existentes),
    desaparecidas: agrupar(desaparecidas),
    porHorario,
    frases,
    desde: dias[0] || '',
    hasta: dias[dias.length - 1] || '',
    diasMirados: dias.length,
  };
}

/**
 * Activar, solo si la comprobación lo permite. **No se activa a medias**
 * (`docs/20` §10.3): o el estado siguiente con ESE horario activo —y nada más
 * cambiado—, o el mismo estado que llegó, sin tocar.
 *
 *   { estado, aplicado, comprobacion }
 *
 * No guarda: el estado que devuelve lo tiene que escribir el escritor
 * protegido de `horarioTop` (DEP-35). Se aplica sobre lo que llegó (no sobre lo
 * normalizado): así no cambia nada que la comprobación no haya decidido.
 */
export function activarHorarioComprobado(estado, horarioId, opciones = {}) {
  const comprobacion = comprobarActivacion(estado, horarioId, opciones);
  if (!comprobacion || !comprobacion.puedeActivar) return { estado, aplicado: false, comprobacion };
  return { estado: conElHorarioActivo(estado, horarioId), aplicado: true, comprobacion };
}

/* ===========================================================================
   🛡 B-1 (2026-11-30) — N-1 PARA CUALQUIER CAMBIO DEL HORARIO, NO SOLO AL ACTIVAR
   ===========================================================================
   La revisión de bloqueos del 2026-11-30 (`docs/claude/horarios-fase3-revision-final-bloqueos-2026-11-30.md`) reprodujo
   que N-1 solo protegía el momento de activar: en un horario YA activo, añadir, cambiar un día, editar todos los días,
   mover, «Ponerlo igualmente», «Copiar día · Sustituir», el plan de estudio o pegar un horario metían coincidencias
   nuevas en la agenda conjunta sin comprobar nada. Josué lo autoriza ese día (B-1).

   `comprobarCambio(antes, despues)` es la MISMA regla que al activar, con el mismo comparador (`compararElDia`) y los
   mismos días (`diasQueMirar`): no hay un segundo N-1. Compara la agenda ENTERA de antes con la de después (todos los
   horarios, todas sus clases y excepciones, sus vigencias y sus semanas alternas), de `hoy` en adelante, y:
     · bloquea las coincidencias NUEVAS (internas, del mismo horario, o externas, con otro) y las AGRAVADAS (la misma
       pareja de actividades, solapándose más minutos que antes);
     · no bloquea las que ya estaban igual o menos (no se empeoran), ni las que desaparecen;
     · lo que no cambia la agenda (los avisos, lo completado, la mochila…) pasa sin mirar nada.
   Los días: desde `hoy` y hasta 14 días después de cada «frontera» de cualquiera de los dos estados (un `desde`, el día
   después de un `hasta`, una excepción y el siguiente). Lo de antes de hoy no se mira: no se puede introducir ya.

   **No escribe nada.** Quien guarda el horario la llama ANTES de escribir, con el estado de ahora y el propuesto, y si
   `puedeGuardar` es `false` no escribe nada (`HorarioView`, su embudo; `App.jsx`, la red de `snapshotAndSave` y de la
   operación protegida). Devuelve `null` si no se puede comprobar (estados que no son objetos o un `hoy` que no
   existe): quien llama lo trata como un NO, nunca como un sí.
   =========================================================================== */

const fechaCorta = (f) => `${f.slice(8, 10)}/${f.slice(5, 7)}`;

/** ¿Es este evento una clase de siempre que ya estaba así en `antes` (misma hora, de un horario activo)? */
function sinTocar(antes, ev) {
  if (ev.origen !== 'horario' || !ev.bloqueId) return false;
  const b = antes.bloques.find((x) => x.id === ev.bloqueId);
  const h = b ? antes.horarios.find((x) => x.id === b.horarioId) : null;
  return !!b && !!h && h.activo !== false && !h.archivado && b.inicio === ev.inicio && b.fin === ev.fin;
}

/** La agenda que importa para N-1: si estas cuatro colecciones son iguales, la agenda es la misma. */
const firmaDeLaAgenda = (e) => JSON.stringify([e.horarios, e.bloques, e.excepciones, e.actividades]);

/** «Piano · Conservatorio · lunes de 17:00 a 18:00» (`docs/20` §10.1). */
export function lineaDeCoincidencia(m) {
  const otra = m.otra || {};
  const cuando = m.soloEseDia ? `el ${fechaCorta(m.primeraFecha)}` : m.dia;
  return [otra.titulo, otra.horario, `${cuando} de ${otra.inicio} a ${otra.fin}`].filter(Boolean).join(' · ');
}

export const TEXTOS_CAMBIO = Object.freeze({
  una: 'Esto coincidiría con otra actividad',
  varias: (n) => `Esto coincidiría con ${n} actividades`,
  agravada: 'Esto alargaría una coincidencia que ya tenías',
  ayuda: 'Para guardarlo, cambia la hora o el día, o revisa la otra actividad. No se ha guardado nada.',
  sin_comprobar: 'No se ha podido comprobar si coincide con algo. No se ha guardado nada.',
});

/**
 * ¿Se puede guardar `despues` en lugar de `antes` sin introducir coincidencias nuevas ni agravadas (N-1)?
 *
 *   null | {
 *     puedeGuardar, motivo,          // '' o 'coincide'
 *     nuevas, agravadas,             // momentos (como en `comprobarActivacion`), con `con`: 'mismo_horario' | 'otro_horario'
 *     internas,                      // las nuevas o agravadas dentro de un mismo horario
 *     lineas,                        // «Piano · Conservatorio · lunes de 17:00 a 18:00», una por momento
 *     texto,                         // la frase corta, para un aviso
 *     mensaje,                       // la frase, las líneas y la salida, para escribirlo donde se pidió el cambio
 *     desde, hasta, diasMirados,
 *   }
 */
export function comprobarCambio(antes, despues, { hoy, asignaturas = [] } = {}) {
  if (!esObjeto(antes) || !esObjeto(despues) || !diaQueExiste(hoy)) return null;
  const a = normalizarHorarioTop(antes);
  const d = normalizarHorarioTop(despues);
  const base = {
    puedeGuardar: true, motivo: '', nuevas: [], agravadas: [], internas: [], lineas: [], texto: '', mensaje: '', desde: '', hasta: '', diasMirados: 0,
  };
  if (firmaDeLaAgenda(a) === firmaDeLaAgenda(d)) return base;

  const dias = diasQueMirar({ horarios: [...a.horarios, ...d.horarios], excepciones: [...a.excepciones, ...d.excepciones] }, hoy, '');
  const nuevas = []; const agravadas = [];
  for (const fecha of dias) {
    const r = compararElDia(a, d, fecha, asignaturas);
    if (!r.nuevas.length && !r.agravadas.length) continue;
    /* Qué lado es el que cambia (solo para decirlo, no para decidir): el que no es una clase de siempre, sin tocar, de
       un horario que ya estaba activo. */
    const orientar = ([x, y]) => (sinTocar(a, x) && !sinTocar(a, y) ? [y, x] : [x, y]);
    const con = (x, y) => (x.horarioId && x.horarioId === y.horarioId ? 'mismo_horario' : 'otro_horario');
    for (const par of r.nuevas) { const [propia, otra] = orientar(par); nuevas.push({ fecha, propia, otra, con: con(propia, otra) }); }
    for (const par of r.agravadas) { const [propia, otra] = orientar(par); agravadas.push({ fecha, propia, otra, con: con(propia, otra) }); }
  }
  const momentosNuevos = agrupar(nuevas);
  const momentosAgravados = agrupar(agravadas);
  const todos = [...momentosNuevos, ...momentosAgravados];
  const salida = { ...base, desde: dias[0] || '', hasta: dias[dias.length - 1] || '', diasMirados: dias.length };
  if (!todos.length) return salida;

  const lineas = todos.map(lineaDeCoincidencia);
  const texto = momentosNuevos.length
    ? (todos.length === 1 ? TEXTOS_CAMBIO.una : TEXTOS_CAMBIO.varias(todos.length))
    : TEXTOS_CAMBIO.agravada;
  const muestra = lineas.slice(0, 3).join('; ') + (lineas.length > 3 ? ` y ${lineas.length - 3} más` : '');
  return {
    ...salida,
    puedeGuardar: false,
    motivo: 'coincide',
    nuevas: momentosNuevos,
    agravadas: momentosAgravados,
    internas: todos.filter((m) => m.con === 'mismo_horario'),
    lineas,
    texto: `${texto}: ${muestra}.`,
    mensaje: `${texto}: ${muestra}. ${TEXTOS_CAMBIO.ayuda}`,
  };
}

