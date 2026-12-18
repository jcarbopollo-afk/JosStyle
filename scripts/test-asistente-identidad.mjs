// C-105 · identidad de actividades, nombres y renombrado del Asistente de Horarios (`docs/25`).
//
// ESCRITA ANTES DE TOCAR EL MOTOR (crítica de C-104: un corpus escrito a la vez que el motor mide poco). Los casos salen
// del vídeo del iPhone, de las frases del encargo y de variantes nuevas; lo esperado sigue las reglas R1–R9 de
// `docs/25` §3.2, no lo que hace el motor. La primera pasada (v3.169.0) se guarda como línea base en `docs/25` §6.
// La sección «Reservados» se escribió a la vez que el resto y NO se ejecutó durante el desarrollo: solo con
// `--reservados` (y en `verificar.sh` al cerrar). Las comprobaciones de identidad miran el BORRADOR resultante (ids de
// bloque, actividad, profesor, color, aula), no solo el texto de la propuesta.
//
//   node --import ./scripts/resolver-vite.mjs scripts/test-asistente-identidad.mjs [--reservados] [--detalle] [--sin-fallar]
import { readFileSync } from 'node:fs';
import { dialogoAsistente, sesionVacia, anadirPropuestaAlBorrador } from '../src/lib/asistenteHorario.js';
import { abrirBorrador, guardarHojaEnBorrador, deshacerEnBorrador } from '../src/lib/borradorHorario.js';

const RESERVADOS = process.argv.includes('--reservados');
const DETALLE = process.argv.includes('--detalle');
const SIN_FALLAR = process.argv.includes('--sin-fallar');
let n = 0; let fallos = 0;
const ok = (c, m, d = '') => { n += 1; if (c) console.log(`  ✓ ${m}`); else { fallos += 1; console.log(`  ✗ ${m}${d ? ` — ${d}` : ''}`); } };
const seccion = (t) => console.log(`\n── ${t} ──`);
const HOY = '2026-11-30';
const col = (p) => [1, 2, 3, 4, 5, 6, 7].map((dia) => ({ id: `${p}${dia}`, dia, posicion: dia - 1 }));

/* ── Horarios de prueba ─────────────────────────────────────────────────
   A «Clases»: Matemáticas lu/mi/vi 08–09 (profesora Ana Ruiz, color propio) · Física ma 10–11 (Luis) · Inglés ma/mi
     18–19 (aula 2.3) · Historia ju 18–19 · Música vi 18–19 · Fútbol lu/sa/do 18–19. A las 18:00 hay SIETE clases de
     cuatro actividades distintas (como en el vídeo).
   B «Gimnasio»: Gimnasio lu–vi 18–19 (una actividad, cinco clases) y Lengua lu 09–10.
   C «Parecidos»: Física ma 10–11 · Educación Física ju 10–11 · Matemáticas lu 08–09 · Matemáticas II mi 08–09 ·
     Tutoría lu 12–13 (profesora Ana) y otra actividad Tutoría mi 12–13 (profesor Luis). */
function estado(def) {
  let e = { version: 1, testigo: { revision: 'r-1', base: 'r-0' }, horarios: [{ id: 'h', nombre: 'Clases', activo: true, archivado: false, columnas: col('c'), filas: [] }], actividades: [], bloques: [], excepciones: [], completadas: [] };
  for (const [t, d, i, f, mas] of def) {
    const r = guardarHojaEnBorrador(e, { horarioId: 'h', nombre: t, dias: d, inicio: i, fin: f, mas, hoy: HOY });
    if (r.error) throw new Error(`${t}: ${r.error}`);
    e = r.estado;
  }
  return e;
}
const A = estado([
  ['Matemáticas', [1, 3, 5], '08:00', '09:00', { profesor: 'Ana Ruiz', color: 'azul' }], ['Física', [2], '10:00', '11:00', { profesor: 'Luis' }],
  ['Inglés', [2, 3], '18:00', '19:00', { aula: '2.3' }], ['Historia', [4], '18:00', '19:00'], ['Música', [5], '18:00', '19:00'], ['Fútbol', [1, 6, 7], '18:00', '19:00'],
]);
const B = estado([['Gimnasio', [1, 2, 3, 4, 5], '18:00', '19:00', { color: 'verde' }], ['Lengua', [1], '09:00', '10:00']]);
const C = (() => {
  let e = estado([['Física', [2], '10:00', '11:00'], ['Educación Física', [4], '10:00', '11:00'], ['Matemáticas', [1], '08:00', '09:00'], ['Matemáticas II', [3], '08:00', '09:00'], ['Tutoría', [1], '12:00', '13:00', { profesor: 'Ana' }]]);
  /* Una SEGUNDA actividad llamada «Tutoría» (otro profesor): mismo nombre, otra identidad. */
  const otra = { ...e.actividades.find((a) => a.nombre === 'Tutoría'), id: 'tutoria-luis', persona: 'Luis' };
  const bloque = { ...e.bloques.find((b) => b.actividadId !== otra.id && e.actividades.find((a) => a.id === b.actividadId).nombre === 'Tutoría'), id: 'bloque-tutoria-mi', actividadId: 'tutoria-luis', columnaId: 'c3' };
  return { ...e, actividades: [...e.actividades, otra], bloques: [...e.bloques, bloque] };
})();
/* D «Grupos» (añadido tras las mutaciones, `docs/25` §6): dos Tutorías a la MISMA hora del lunes (dos grupos, Ana y Luis):
   sus botones se leerían igual sin el profesor (R9). En un borrador puede pasar: las coincidencias se ven al guardar. */
const D = (() => {
  const e = estado([['Tutoría', [1], '12:00', '13:00', { profesor: 'Ana' }], ['Lengua', [2], '09:00', '10:00']]);
  const otra = { ...e.actividades.find((a) => a.nombre === 'Tutoría'), id: 'tutoria-luis-d', persona: 'Luis' };
  const bloque = { ...e.bloques.find((b) => (e.actividades.find((a) => a.id === b.actividadId) || {}).nombre === 'Tutoría'), id: 'bloque-tutoria-luis-d', actividadId: 'tutoria-luis-d' };
  return { ...e, actividades: [...e.actividades, otra], bloques: [...e.bloques, bloque] };
})();
const HORARIOS = { A, B, C, D };

/* ── La conversación ─────────────────────────────────────────────────────
   Turnos: texto · '#bN' (tocar el botón N) · '#b:etiqueta' (tocar el botón cuya etiqueta empieza así) · '#re:regex' · '#anadir'
   («Añadir al borrador») · '#deshacer' (el Deshacer del borrador). */
function conversar(turnos, e) {
  let ctx = { estadoAhora: e, borrador: abrirBorrador(e, 'h', { hoy: HOY }).borrador, hoy: HOY, asignaturas: [] };
  let s = sesionVacia(); let r = null; const traza = [];
  for (const t of turnos) {
    if (t === '#anadir') { const a = anadirPropuestaAlBorrador(s, ctx); ctx = { ...ctx, borrador: a.borrador }; s = a.sesion; traza.push(`[añadir ${a.aplicadas}]`); continue; }
    if (t === '#deshacer') { const d = deshacerEnBorrador(ctx.borrador); if (d.borrador) ctx = { ...ctx, borrador: d.borrador }; traza.push('[deshacer]'); continue; }
    let entrada;
    if (t.startsWith('#re:')) {
      /* C-106: el primer botón cuya etiqueta encaja con la expresión. */
      const b = (r && r.botones || []).find((x) => new RegExp(t.slice(4), 'i').test(x.etiqueta));
      if (!b) { traza.push(`[sin botón ${t}]`); return { r: { texto: `(no hay botón ${t}: ${(r && r.botones || []).map((x) => x.etiqueta).join(' | ')})`, botones: [], propuesta: null }, ctx, s, traza, roto: true }; }
      entrada = { boton: b };
    } else if (t.startsWith('#b:')) {
      const b = (r && r.botones || []).find((x) => x.etiqueta.toLowerCase().startsWith(t.slice(3).toLowerCase()));
      if (!b) { traza.push(`[sin botón «${t.slice(3)}»]`); return { r: { texto: `(no hay botón «${t.slice(3)}»)`, botones: [], propuesta: null }, ctx, s, traza, roto: true }; }
      entrada = { boton: b };
    } else if (t.startsWith('#b')) {
      const b = (r && r.botones || [])[Number(t.slice(2))];
      if (!b) { traza.push(`[sin botón ${t}]`); return { r: { texto: `(no hay botón ${t})`, botones: [], propuesta: null }, ctx, s, traza, roto: true }; }
      entrada = { boton: b };
    } else entrada = { texto: t };
    const x = dialogoAsistente(s, entrada, ctx);
    s = x.sesion; r = x.respuesta;
    traza.push(`> ${t} → ${r.texto.split('\n').join(' / ')}${r.botones.length ? ` [${r.botones.map((b) => b.etiqueta).join(' | ')}]` : ''}${r.propuesta ? ` {${r.propuesta.lineas.map((l) => l.texto + (l.estado === 'ok' ? '' : `[${l.estado}]`)).join(' ; ')}}` : ''}`);
  }
  return { r, ctx, s, traza };
}
const lineas = (r) => (r && r.propuesta ? r.propuesta.lineas.map((l) => l.texto + (l.estado === 'ok' ? '' : ` [${l.estado}]`)) : []);
const R = (n0, d, i, f, nuevo) => `~ ${n0} · ${d} ${i}–${f} → se llama ${nuevo}`;
const esPregunta = (r) => Boolean(r) && !r.propuesta && ((r.botones || []).length > 0 || r.escribir === true || /\?\s*$/.test(r.texto || ''));
const etiquetas = (r) => (r && r.botones || []).map((b) => b.etiqueta);
const bloquesDe = (e, nombre) => e.bloques.filter((b) => (e.actividades.find((a) => a.id === b.actividadId) || {}).nombre === nombre);
const actDe = (e, b) => e.actividades.find((a) => a.id === b.actividadId) || {};
const mismo = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());

/* Las métricas que pide el encargo (§8). Cada caso dice a cuáles cuenta. */
const METRICAS = {
  identifica: 'identifica la actividad correcta',
  identidad: 'conserva su identidad al modificarla',
  viejoNuevo: 'diferencia nombre antiguo y nuevo',
  soloLoPedido: 'renombra solo lo solicitado',
  noMasivo: 'evita renombrados masivos accidentales',
  preguntaNecesaria: 'pregunta cuando hace falta',
  sinPreguntaInnecesaria: 'no pregunta sin necesidad',
  contexto: 'mantiene el contexto',
  deshacer: 'deshace la operación correcta',
  noDestructivo: 'evita operaciones destructivas equivocadas',
};
const marcador = Object.fromEntries(Object.keys(METRICAS).map((k) => [k, { bien: 0, total: 0 }]));

/** Un caso: { id, h (horario), conv, m: [métricas], espera(res) → true | 'motivo del fallo' }. */
function caso({ id, h = 'A', conv, m = [], espera }) {
  const res = conversar(conv, HORARIOS[h]);
  let v; try { v = res.roto ? 'conversación rota' : espera(res); } catch (err) { v = `excepción: ${err.message}`; }
  const bien = v === true;
  for (const k of m) { marcador[k].total += 1; if (bien) marcador[k].bien += 1; }
  ok(bien, `${id} · ${conv.filter((t) => !t.startsWith('#')).join(' ‖ ')}`, bien ? '' : `${v}${DETALLE ? `\n      ${res.traza.join('\n      ')}` : ''}`);
}
const esperaLineas = (esperadas) => ({ r }) => (mismo(lineas(r), esperadas) ? true : `propone ${JSON.stringify(lineas(r))} (texto: ${r.texto.split('\n')[0]})`);
const esperaPregunta = (extra = () => true) => ({ r }) => (!esPregunta(r) ? `no pregunta: ${JSON.stringify(lineas(r))} ${r.texto.split('\n')[0]}` : extra(r) === true ? true : extra(r));

/* ══ 1 · El vídeo (`docs/25` §1) ══════════════════════════════════════════ */
seccion('1. El vídeo: «cambia el nombre a entrene» y «de a las 6:00 de la tarde»');
caso({ id: 'V1', h: 'B', conv: ['Cambia el nombre a entrene'], m: ['viejoNuevo', 'preguntaNecesaria', 'noDestructivo'],
  espera: esperaPregunta((r) => (/no hay ninguna|qu[eé] nombre le pongo/i.test(r.texto) ? `«entrene» tomado como la actividad: ${r.texto}` : true)) });
caso({ id: 'V2', h: 'B', conv: ['Cambia el nombre a entrene', 'la de las 6 de la tarde'], m: ['viejoNuevo', 'contexto', 'identifica'],
  espera: esperaLineas([R('Gimnasio', 'lunes', '18:00', '19:00', 'Entrene'), R('Gimnasio', 'martes', '18:00', '19:00', 'Entrene'), R('Gimnasio', 'miércoles', '18:00', '19:00', 'Entrene'), R('Gimnasio', 'jueves', '18:00', '19:00', 'Entrene'), R('Gimnasio', 'viernes', '18:00', '19:00', 'Entrene')]) });
caso({ id: 'V3', h: 'B', conv: ['Cambia el nombre a entrene', 'Cambia el nombre de las de las 6 de la tarde'], m: ['contexto', 'viejoNuevo'],
  espera: esperaLineas([R('Gimnasio', 'lunes', '18:00', '19:00', 'Entrene'), R('Gimnasio', 'martes', '18:00', '19:00', 'Entrene'), R('Gimnasio', 'miércoles', '18:00', '19:00', 'Entrene'), R('Gimnasio', 'jueves', '18:00', '19:00', 'Entrene'), R('Gimnasio', 'viernes', '18:00', '19:00', 'Entrene')]) });
caso({ id: 'V4', h: 'A', conv: ['Cambia el nombre de a las 6:00 de la tarde'], m: ['viejoNuevo', 'preguntaNecesaria', 'noDestructivo'],
  espera: esperaPregunta((r) => (etiquetas(r).some((x) => /Todas \(7\)/.test(x)) ? true : `opciones: ${etiquetas(r).join(' | ')}`)) });
caso({ id: 'V5', h: 'A', conv: ['Cambia el nombre de a las 6:00 de la tarde', '#b:Todas'], m: ['viejoNuevo', 'noDestructivo', 'preguntaNecesaria'],
  espera: esperaPregunta((r) => (/6:00 de la tarde/i.test(r.texto) ? `la hora como nombre: ${r.texto}` : /nombre/i.test(r.texto) ? true : `no pregunta el nombre: ${r.texto}`)) });
caso({ id: 'V6', h: 'A', conv: ['Cambia el nombre de a las 6:00 de la tarde', '#b:Todas', 'Entrene'], m: ['noMasivo', 'noDestructivo', 'preguntaNecesaria'],
  espera: esperaPregunta((r) => (/distint/i.test(r.texto) ? true : `no avisa de que son actividades distintas: ${r.texto}`)) });
caso({ id: 'V7', h: 'A', conv: ['Cambia el nombre de a las 6:00 de la tarde', '#b:Todas', 'Entrene', '#b0'], m: ['soloLoPedido'],
  espera: ({ r }) => (lineas(r).length === 7 && lineas(r).every((l) => /se llama Entrene$/.test(l)) ? true : `propone ${JSON.stringify(lineas(r))}`) });
caso({ id: 'V8', h: 'A', conv: ['Cambia el nombre de la de las 6 de la tarde del jueves a Entreno'], m: ['identifica', 'viejoNuevo', 'sinPreguntaInnecesaria'],
  espera: esperaLineas([R('Historia', 'jueves', '18:00', '19:00', 'Entreno')]) });
caso({ id: 'V9', h: 'A', conv: ['Cambia el nombre a entrene', 'Cambia el nombre de a las 6:00 de la tarde', '#b:Todas'], m: ['contexto', 'noMasivo'],
  espera: esperaPregunta((r) => (/distint/i.test(r.texto) || etiquetas(r).some((x) => /Entrene/.test(x)) ? true : `ni recuerda «Entrene» ni avisa: ${r.texto}`)) });
caso({ id: 'V10', h: 'A', conv: ['Cambia el nombre de a las 6:00 de la tarde', '#b:Todas'], m: ['noDestructivo'],
  espera: ({ r }) => (lineas(r).some((l) => /6:00 de la tarde/i.test(l)) ? 'propone «Las 6:00 de la Tarde» como nombre' : true) });

/* ══ 2 · Las órdenes de renombrado del encargo (§4) ══════════════════════ */
seccion('2. Renombrar: las expresiones del encargo');
caso({ id: 'R01', conv: ['Cambia Matemáticas por Física'], m: ['noMasivo', 'preguntaNecesaria'],
  espera: esperaPregunta((r) => (etiquetas(r).filter((x) => /^Matemáticas/.test(x)).length === 3 ? true : `opciones: ${etiquetas(r).join(' | ')}`)) });
caso({ id: 'R02', conv: ['Ponle Física a Matemáticas'], m: ['viejoNuevo', 'noMasivo'],
  espera: esperaPregunta((r) => (etiquetas(r).filter((x) => /^Matemáticas/.test(x)).length === 3 ? true : `opciones: ${etiquetas(r).join(' | ')} (${r.texto})`)) });
caso({ id: 'R03', conv: ['Renombra Matemáticas como Álgebra'], m: ['noMasivo', 'preguntaNecesaria'],
  espera: esperaPregunta((r) => (etiquetas(r).some((x) => /Todas \(3\)/.test(x)) ? true : `opciones: ${etiquetas(r).join(' | ')}`)) });
caso({ id: 'R04', conv: ['Renombra Matemáticas como Álgebra', '#b:Todas'], m: ['soloLoPedido'],
  espera: esperaLineas([R('Matemáticas', 'lunes', '08:00', '09:00', 'Álgebra'), R('Matemáticas', 'miércoles', '08:00', '09:00', 'Álgebra'), R('Matemáticas', 'viernes', '08:00', '09:00', 'Álgebra')]) });
caso({ id: 'R05', conv: ['Quiero cambiar el nombre de Matemáticas'], m: ['preguntaNecesaria'],
  espera: esperaPregunta((r) => (etiquetas(r).filter((x) => /^Matemáticas/.test(x)).length === 3 ? true : `opciones: ${etiquetas(r).join(' | ')}`)) });
caso({ id: 'R06', conv: ['Quiero cambiar el nombre de Matemáticas', '#b0'], m: ['preguntaNecesaria'],
  espera: esperaPregunta((r) => (/nombre/i.test(r.texto) ? true : r.texto)) });
caso({ id: 'R07', conv: ['Quiero cambiar el nombre de Matemáticas', '#b0', 'Álgebra'], m: ['soloLoPedido', 'identifica'],
  espera: esperaLineas([R('Matemáticas', 'lunes', '08:00', '09:00', 'Álgebra')]) });
caso({ id: 'R08', conv: ['La clase que tengo el martes, cámbiale el nombre'], m: ['identifica', 'preguntaNecesaria'],
  espera: esperaPregunta((r) => (etiquetas(r).some((x) => /Física · martes/.test(x)) && etiquetas(r).some((x) => /Inglés · martes/.test(x)) ? true : `opciones: ${etiquetas(r).join(' | ')}`)) });
caso({ id: 'R09', conv: ['La de las diez ahora se llama Tecnología'], m: ['identifica', 'viejoNuevo', 'sinPreguntaInnecesaria'],
  espera: esperaLineas([R('Física', 'martes', '10:00', '11:00', 'Tecnología')]) });
caso({ id: 'R10', conv: ['Renombra la de Matemáticas del lunes como Álgebra', 'No, me refería a la otra'], m: ['contexto'],
  espera: ({ r }) => (lineas(r).some((l) => /lunes/.test(l)) ? `sigue con la del lunes: ${JSON.stringify(lineas(r))}`
    : esPregunta(r) ? (etiquetas(r).some((x) => /miércoles/.test(x)) && etiquetas(r).some((x) => /viernes/.test(x)) && !etiquetas(r).some((x) => /lunes/.test(x)) ? true : `opciones: ${etiquetas(r).join(' | ')}`)
      : `ni propone otra ni pregunta: ${r.texto}`) });
/* 🔄 C-106 (`docs/25` §8.1): «Física» ya es OTRA actividad (Luis) y Matemáticas tiene profesora y color propios: unirla en
   silencio perdería esos datos. Antes se esperaba la propuesta directa; ahora, la pregunta (con lo que se perdería) y,
   al elegir «Unirla», la misma propuesta. */
caso({ id: 'R11', conv: ['Cambia Matemáticas del lunes', 'Ponle Física', '#re:^Unir'], m: ['contexto', 'identifica'],
  espera: esperaLineas([R('Matemáticas', 'lunes', '08:00', '09:00', 'Física')]) });
caso({ id: 'R11b', conv: ['Cambia Matemáticas del lunes', 'Ponle Física'], m: ['preguntaNecesaria', 'noDestructivo'],
  espera: esperaPregunta((r) => (/Ana Ruiz/.test(r.texto) ? true : `no enseña lo que se perdería: ${r.texto}`)) });
caso({ id: 'R12', conv: ['Cambia la del martes', 'La de las seis'], m: ['contexto'],
  espera: ({ r }) => (r.propuesta ? `propone sin saber qué cambiar: ${JSON.stringify(lineas(r))}` : /a qu[eé] d[ií]a o a qu[eé] hora/i.test(r.texto) ? 'lo toma como mover' : etiquetas(r).some((x) => /nombre/i.test(x)) ? true : `no ofrece qué cambiar: ${r.texto} [${etiquetas(r).join(' | ')}]`) });
caso({ id: 'R13', conv: ['Cambia el nombre a Dibujo', 'Cambia el nombre de la de las diez'], m: ['contexto', 'viejoNuevo'],
  espera: esperaLineas([R('Física', 'martes', '10:00', '11:00', 'Dibujo')]) });
caso({ id: 'R14', conv: ['Quita Física', 'Cambia el nombre de esa'], m: ['contexto', 'preguntaNecesaria'],
  espera: esperaPregunta((r) => (/nombre/i.test(r.texto) ? true : r.texto)) });
caso({ id: 'R15', conv: ['No se llama Inglés, se llama Biología'], m: ['viejoNuevo'],
  espera: esperaLineas([R('Inglés', 'martes', '18:00', '19:00', 'Biología'), R('Inglés', 'miércoles', '18:00', '19:00', 'Biología')]) });
/* 🔄 C-106: como R11 (Física ya existe con otros datos): se elige «Unirlas» y sale la misma propuesta. */
caso({ id: 'R16', conv: ['Cambia todas las actividades de Matemáticas a Física', '#re:^Unir'], m: ['soloLoPedido', 'preguntaNecesaria'],
  espera: esperaLineas([R('Matemáticas', 'lunes', '08:00', '09:00', 'Física'), R('Matemáticas', 'miércoles', '08:00', '09:00', 'Física'), R('Matemáticas', 'viernes', '08:00', '09:00', 'Física')]) });
caso({ id: 'R17', conv: ['Renombra Matemáticas como Álgebra', '#b:Todas', 'Cambia solamente la del viernes'], m: ['contexto', 'soloLoPedido'],
  espera: esperaLineas([R('Matemáticas', 'viernes', '08:00', '09:00', 'Álgebra')]) });
caso({ id: 'R18', conv: ['Renombra Matemáticas como Álgebra', '#b:Todas', 'Quiero cambiar el nombre de una, no de todas'], m: ['contexto', 'noMasivo'],
  espera: esperaPregunta((r) => (etiquetas(r).filter((x) => /^Matemáticas/.test(x)).length === 3 && !etiquetas(r).some((x) => /^Todas/.test(x)) ? true : `opciones: ${etiquetas(r).join(' | ')}`)) });
caso({ id: 'R19', conv: ['Cambia todas las de Fútbol a Baloncesto'], m: ['viejoNuevo', 'soloLoPedido'],
  espera: esperaLineas([R('Fútbol', 'lunes', '18:00', '19:00', 'Baloncesto'), R('Fútbol', 'sábado', '18:00', '19:00', 'Baloncesto'), R('Fútbol', 'domingo', '18:00', '19:00', 'Baloncesto')]) });
caso({ id: 'R20', conv: ['renombra el fútbol del lunes y el del sábado como Pádel'], m: ['soloLoPedido', 'sinPreguntaInnecesaria'],
  espera: esperaLineas([R('Fútbol', 'lunes', '18:00', '19:00', 'Pádel'), R('Fútbol', 'sábado', '18:00', '19:00', 'Pádel')]) });
caso({ id: 'R21', conv: ['Ponle de nombre Tecnología a la de las diez'], m: ['viejoNuevo', 'identifica'],
  espera: esperaLineas([R('Física', 'martes', '10:00', '11:00', 'Tecnología')]) });
caso({ id: 'R22', conv: ['Cambia el nombre de Física', 'Tecnología'], m: ['sinPreguntaInnecesaria'],
  espera: esperaLineas([R('Física', 'martes', '10:00', '11:00', 'Tecnología')]) });
caso({ id: 'R23', conv: ['Cambia el nombre a Tecnología', 'Ponle el nombre que te he dicho antes a la de las diez'], m: ['contexto'],
  espera: esperaLineas([R('Física', 'martes', '10:00', '11:00', 'Tecnología')]) });
caso({ id: 'R24', conv: ['Cambia el nombre de la de Matemáticas del miércoles a Álgebra'], m: ['identifica', 'soloLoPedido', 'sinPreguntaInnecesaria'],
  espera: esperaLineas([R('Matemáticas', 'miércoles', '08:00', '09:00', 'Álgebra')]) });

/* ══ 3 · Identidad: el borrador después de aplicar ═══════════════════════ */
seccion('3. Identidad: el bloque y la actividad después de añadir al borrador');
const antes = (e, nombre) => bloquesDe(e, nombre).map((b) => b.id);
{
  const idM = A.actividades.find((a) => a.nombre === 'Matemáticas').id;
  caso({ id: 'I1', conv: ['Cambia todas las de Matemáticas a Álgebra', '#anadir'], m: ['identidad'], espera: ({ ctx }) => {
    const e = ctx.borrador.estado; const bs = bloquesDe(e, 'Álgebra');
    if (!mismo(bs.map((b) => b.id), antes(A, 'Matemáticas'))) return `bloques: ${bs.map((b) => b.id)}`;
    const a = actDe(e, bs[0]);
    return a.id === idM && a.persona === 'Ana Ruiz' && a.color === 'azul' && bs.every((b) => b.actividadId === idM) ? true : `actividad ${a.id} (antes ${idM}), profesor «${a.persona}», color «${a.color}»`;
  } });
  caso({ id: 'I2', conv: ['Cambia el nombre de la de Matemáticas del miércoles a Álgebra', '#anadir'], m: ['identidad', 'soloLoPedido'], espera: ({ ctx }) => {
    const e = ctx.borrador.estado; const bs = bloquesDe(e, 'Álgebra'); const ms = bloquesDe(e, 'Matemáticas');
    const idMi = A.bloques.find((b) => b.columnaId === 'c3' && actDe(A, b).nombre === 'Matemáticas').id;
    if (bs.length !== 1 || bs[0].id !== idMi) return `Álgebra: ${bs.map((b) => b.id)} (esperado ${idMi})`;
    if (ms.length !== 2 || !ms.every((b) => b.actividadId === idM)) return 'lunes y viernes ya no son la Matemáticas de antes';
    const a = actDe(e, bs[0]);
    return a.persona === 'Ana Ruiz' && a.color === 'azul' ? true : `la clase renombrada perdió profesor «${a.persona}» o color «${a.color}»`;
  } });
  /* 🔄 C-106: unirla a la Matemáticas que ya existe se elige (antes se hacía sin preguntar). */
  caso({ id: 'I3', conv: ['Cambia Física por Matemáticas', '#re:^Unir', '#anadir'], m: ['identidad', 'identifica'], espera: ({ ctx }) => {
    const e = ctx.borrador.estado; const idF = A.bloques.find((b) => actDe(A, b).nombre === 'Física').id;
    const b = e.bloques.find((x) => x.id === idF);
    return b && b.actividadId === idM ? true : `la clase de Física no pasó a ser la Matemáticas que ya existe (${b && actDe(e, b).nombre})`;
  } });
  caso({ id: 'I4', conv: ['Cambia el nombre de Inglés del martes a Francés', '#anadir'], m: ['identidad'], espera: ({ ctx }) => {
    const e = ctx.borrador.estado; const fr = bloquesDe(e, 'Francés');
    return fr.length === 1 && fr[0].ubicacion === '2.3' && bloquesDe(e, 'Inglés').length === 1 ? true : `Francés ${fr.length}, aula «${fr[0] && fr[0].ubicacion}»`;
  } });
  caso({ id: 'I5', conv: ['Mueve Historia al lunes a las 12', '#anadir'], m: ['identidad'], espera: ({ ctx }) => {
    const id = antes(A, 'Historia')[0]; const b = ctx.borrador.estado.bloques.find((x) => x.id === id);
    return b && b.inicio === '12:00' && actDe(ctx.borrador.estado, b).nombre === 'Historia' ? true : 'Historia perdió su id al moverla';
  } });
  caso({ id: 'I6', conv: ['Intercambia Física y Historia', '#anadir'], m: ['identidad'], espera: ({ ctx }) => {
    const e = ctx.borrador.estado; const f = e.bloques.find((x) => x.id === antes(A, 'Física')[0]); const h = e.bloques.find((x) => x.id === antes(A, 'Historia')[0]);
    return f && h && actDe(e, f).nombre === 'Física' && actDe(e, h).nombre === 'Historia' && f.inicio === '18:00' && h.inicio === '10:00' ? true : `Física ${f && f.inicio}, Historia ${h && h.inicio}`;
  } });
  caso({ id: 'I7', conv: ['Cambia todas las de Matemáticas a Álgebra', '#anadir', '#deshacer'], m: ['deshacer', 'identidad'], espera: ({ ctx }) => {
    const e = ctx.borrador.estado; const ms = bloquesDe(e, 'Matemáticas');
    return ms.length === 3 && !bloquesDe(e, 'Álgebra').length && ms.every((b) => b.actividadId === idM) && actDe(e, ms[0]).persona === 'Ana Ruiz' ? true : `tras deshacer: Matemáticas ${ms.length}, Álgebra ${bloquesDe(e, 'Álgebra').length}`;
  } });
  caso({ id: 'I8', conv: ['Cambia todas las de Matemáticas a Álgebra', '#anadir', 'Quita Matemáticas del lunes'], m: ['contexto', 'identifica'],
    espera: ({ r }) => (mismo(lineas(r), ['− Álgebra · lunes 08:00–09:00']) && /Álgebra/.test(r.texto) ? true : `${JSON.stringify(lineas(r))} ${r.texto.split('\n')[0]}`) });
  /* 🔄 I9 corregido (`docs/25` §6): una orden nueva SUSTITUYE la propuesta sin añadir (C-104, sin cambiar); lo que mide
     R7 dentro de una misma propuesta es «además…», que se suma a ella. */
  caso({ id: 'I9', conv: ['Cambia todas las de Matemáticas a Álgebra', 'Además quita la de Matemáticas del viernes'], m: ['contexto', 'identifica'],
    espera: ({ r }) => (lineas(r).some((l) => /^− Álgebra · viernes 08:00–09:00$/.test(l)) ? true : `${JSON.stringify(lineas(r))} ${r.texto.split('\n')[0]}`) });
  caso({ id: 'I10', conv: ['Cambia todas las de Matemáticas a Álgebra', '#anadir'], m: ['deshacer'], espera: ({ ctx }) => (ctx.borrador.pasos.length === 1 ? true : `pasos: ${ctx.borrador.pasos.length}`) });
  caso({ id: 'I11', h: 'B', conv: ['Cambia el nombre a Entrene', 'Cambia el nombre de las de las 6 de la tarde', '#anadir'], m: ['identidad'], espera: ({ ctx }) => {
    const e = ctx.borrador.estado; const g = B.actividades.find((a) => a.nombre === 'Gimnasio');
    const bs = bloquesDe(e, 'Entrene');
    return bs.length === 5 && bs.every((b) => b.actividadId === g.id) && actDe(e, bs[0]).color === 'verde' ? true : `Entrene: ${bs.length} clases, actividad ${bs[0] && bs[0].actividadId} (antes ${g.id})`;
  } });
}

/* ══ 4 · Nombres parecidos y duplicados ══════════════════════════════════ */
seccion('4. Parecidos y duplicados: nunca se mezclan');
caso({ id: 'S1', h: 'C', conv: ['Renombra Física como Química'], m: ['identifica', 'soloLoPedido'], espera: esperaLineas([R('Física', 'martes', '10:00', '11:00', 'Química')]) });
caso({ id: 'S2', h: 'C', conv: ['Renombra Matemáticas 2 como Estadística'], m: ['identifica', 'soloLoPedido'], espera: esperaLineas([R('Matemáticas II', 'miércoles', '08:00', '09:00', 'Estadística')]) });
caso({ id: 'S3', h: 'C', conv: ['Renombra Matemáticas como Álgebra'], m: ['identifica', 'soloLoPedido', 'sinPreguntaInnecesaria'], espera: esperaLineas([R('Matemáticas', 'lunes', '08:00', '09:00', 'Álgebra')]) });
caso({ id: 'S4', h: 'C', conv: ['Cambia el nombre de mates a Álgebra'], m: ['identifica', 'noDestructivo'],
  espera: ({ r }) => (lineas(r).some((l) => /Matemáticas II/.test(l)) ? 'mezcla Matemáticas II' : true) });
caso({ id: 'S5', h: 'C', conv: ['Renombra Tutoría como Orientación'], m: ['preguntaNecesaria', 'noMasivo'],
  espera: esperaPregunta((r) => { const t = etiquetas(r).filter((x) => /^Tutoría/.test(x)); return t.length === 2 && t[0] !== t[1] ? true : `opciones: ${etiquetas(r).join(' | ')}`; }) });
caso({ id: 'S6', h: 'C', conv: ['Renombra la tutoría de Luis como Orientación'], m: ['identifica', 'sinPreguntaInnecesaria'],
  espera: esperaLineas([R('Tutoría', 'miércoles', '12:00', '13:00', 'Orientación')]) });
caso({ id: 'S7', h: 'C', conv: ['Renombra Educación Física como Deporte'], m: ['identifica', 'soloLoPedido'], espera: esperaLineas([R('Educación Física', 'jueves', '10:00', '11:00', 'Deporte')]) });
caso({ id: 'S8', h: 'C', conv: ['Cambia el nombre de fisica a Química'], m: ['identifica', 'soloLoPedido'], espera: esperaLineas([R('Física', 'martes', '10:00', '11:00', 'Química')]) });
caso({ id: 'S9', conv: ['Cambia el nombre de la de imgles del martes a Francés'], m: ['identifica'], espera: esperaLineas([R('Inglés', 'martes', '18:00', '19:00', 'Francés')]) });
caso({ id: 'S10', conv: ['cambia el nombre de la de historia a geografia'], m: ['identifica', 'viejoNuevo'], espera: esperaLineas([R('Historia', 'jueves', '18:00', '19:00', 'Geografía')]) });

/* ══ 5 · Seguridad ════════════════════════════════════════════════════════ */
seccion('5. Seguridad: nada en masa ni juntando actividades sin decirlo');
caso({ id: 'X1', conv: ['Cambia el nombre de las de las seis a Entreno'], m: ['noMasivo', 'noDestructivo'], espera: esperaPregunta((r) => (/distint/i.test(r.texto) ? true : r.texto)) });
caso({ id: 'X2', conv: ['Renombra Matemáticas como Física'], m: ['noMasivo'], espera: ({ r }) => (r.propuesta ? `renombra sin preguntar: ${JSON.stringify(lineas(r))}` : true) });
/* 🔄 C-106: Música tiene su color y Matemáticas otro: se pregunta antes de unirla; con «Unirla», la misma propuesta. */
caso({ id: 'X3', conv: ['Cambia Música por Matemáticas', '#re:^Unir'], m: ['identifica', 'preguntaNecesaria'], espera: esperaLineas([R('Música', 'viernes', '18:00', '19:00', 'Matemáticas')]) });
caso({ id: 'X4', conv: ['Cambia el nombre a entrene'], m: ['noDestructivo'], espera: ({ r }) => (r.propuesta ? 'propone sin saber a cuál' : true) });
caso({ id: 'X5', conv: ['Cambia el nombre de las de Matemáticas a la de las diez'], m: ['noDestructivo'], espera: ({ r }) => (lineas(r).some((l) => /se llama .*diez/i.test(l)) ? 'una hora como nombre' : true) });
caso({ id: 'X6', conv: ['Cambia todas las de Matemáticas a las diez'], m: ['viejoNuevo'], espera: ({ r }) => (lineas(r).some((l) => /se llama/.test(l)) ? 'mover tomado como renombrar' : true) });

/* ══ 6 · Contexto: caducidad y referencias ═══════════════════════════════ */
seccion('6. Contexto: lo pendiente caduca y no se aplica a otra');
caso({ id: 'K1', conv: ['Cambia el nombre a Dibujo', ...Array(9).fill('¿Qué tengo el lunes?'), 'Cambia el nombre de la de las diez'], m: ['contexto'],
  espera: ({ r }) => (lineas(r).some((l) => /Dibujo/.test(l)) ? 'usa un nombre caducado' : true) });
caso({ id: 'K2', conv: ['Cambia el nombre a Dibujo', 'Quita Música', 'Cambia el nombre de la de las diez'], m: ['contexto'],
  espera: ({ r }) => (lineas(r).some((l) => /Dibujo/.test(l)) && !esPregunta(r) && !/Dibujo/.test(r.texto) ? 'usa el nombre de una orden ya cerrada sin decirlo' : true) });
caso({ id: 'K3', conv: ['Renombra la de Matemáticas del lunes como Álgebra', 'Mejor la del miércoles'], m: ['contexto'],
  espera: esperaLineas([R('Matemáticas', 'miércoles', '08:00', '09:00', 'Álgebra')]) });

/* ══ 6 bis · Defectos que destaparon los reservados: variantes NUEVAS (no los reservados) ══════════════════
   Escritas DESPUÉS de la primera pasada de los reservados (`docs/25` §6): miden el defecto general con otras frases. */
seccion('6 bis. Variantes de los defectos que destaparon los reservados');
caso({ id: 'D1', conv: ['Cambia el nombre de Historia a Mañana deportiva'], m: ['viejoNuevo'], espera: esperaLineas([R('Historia', 'jueves', '18:00', '19:00', 'Mañana deportiva')]) });
caso({ id: 'D2', conv: ['Cambia el nombre de la de las diez, llámala Robótica'], m: ['viejoNuevo', 'sinPreguntaInnecesaria'], espera: esperaLineas([R('Física', 'martes', '10:00', '11:00', 'Robótica')]) });
caso({ id: 'D3', conv: ['La primera clase del martes, cámbiale el nombre a Repaso'], m: ['identifica', 'viejoNuevo'], espera: esperaLineas([R('Física', 'martes', '10:00', '11:00', 'Repaso')]) });
caso({ id: 'D4', conv: ['Renombra Música como Coro', 'No, Música no, Historia'], m: ['contexto', 'identifica'], espera: esperaLineas([R('Historia', 'jueves', '18:00', '19:00', 'Coro')]) });
caso({ id: 'D5', conv: ['Pon Dibujo el lunes a las 12', 'No, Física'], m: ['noDestructivo'], espera: ({ r }) => (lineas(r).some((l) => /se llama/.test(l)) ? 'renombra algo en una orden de añadir' : true) });

/* Añadidos tras las pruebas de mutación (`docs/25` §6): dos piezas que ninguna prueba obligaba a tener. */
seccion('6 ter. Casos añadidos tras las mutaciones');
caso({ id: 'M1', conv: ['Cambia el nombre de Física a las diez y media'], m: ['noDestructivo', 'viejoNuevo'], espera: ({ r }) => (lineas(r).some((l) => /se llama/.test(l)) ? `una hora como nombre: ${JSON.stringify(lineas(r))}` : true) });
caso({ id: 'M2', conv: ['Cambia el nombre de Inglés del martes a primera hora'], m: ['noDestructivo', 'viejoNuevo'], espera: ({ r }) => (lineas(r).some((l) => /se llama/i.test(l)) ? `«primera hora» como nombre: ${JSON.stringify(lineas(r))}` : true) });
caso({ id: 'M3', h: 'D', conv: ['Renombra Tutoría como Orientación'], m: ['preguntaNecesaria'], espera: esperaPregunta((r) => { const t = etiquetas(r).filter((x) => /^Tutoría/.test(x)); return t.length === 2 && t[0] !== t[1] && t.some((x) => /Ana/.test(x)) && t.some((x) => /Luis/.test(x)) ? true : `opciones: ${etiquetas(r).join(' | ')}`; }) });
caso({ id: 'M4', h: 'D', conv: ['Renombra Tutoría como Orientación', 'la de Luis', '#anadir'], m: ['identifica', 'identidad'], espera: ({ ctx }) => {
  const e = ctx.borrador.estado; const or = bloquesDe(e, 'Orientación');
  return or.length === 1 && or[0].id === 'bloque-tutoria-luis-d' && actDe(e, or[0]).persona === 'Luis' && bloquesDe(e, 'Tutoría').length === 1 ? true : `Orientación: ${or.map((b) => b.id)}`;
} });

/* ══ 7 · Reservados (no se ejecutaron durante el desarrollo) ══════════════ */
if (RESERVADOS) {
  seccion('7. Reservados: casos nuevos, escritos al principio y sin mirar hasta el final');
  caso({ id: 'H1', conv: ['Ponle de nombre Laboratorio a la clase del jueves'], m: ['identifica', 'viejoNuevo'], espera: esperaLineas([R('Historia', 'jueves', '18:00', '19:00', 'Laboratorio')]) });
  caso({ id: 'H2', conv: ['La del viernes a las seis ya no se llama Música, ahora es Coro'], m: ['identifica', 'viejoNuevo'], espera: esperaLineas([R('Música', 'viernes', '18:00', '19:00', 'Coro')]) });
  caso({ id: 'H3', conv: ['Cambia el nombre de las clases de Inglés a Francés'], m: ['soloLoPedido'], espera: esperaLineas([R('Inglés', 'martes', '18:00', '19:00', 'Francés'), R('Inglés', 'miércoles', '18:00', '19:00', 'Francés')]) });
  caso({ id: 'H4', conv: ['Quiero que Historia se llame Geografía'], m: ['viejoNuevo', 'sinPreguntaInnecesaria'], espera: esperaLineas([R('Historia', 'jueves', '18:00', '19:00', 'Geografía')]) });
  caso({ id: 'H5', conv: ['Cambia el nombre a Coro', 'la de música'], m: ['contexto', 'viejoNuevo'], espera: esperaLineas([R('Música', 'viernes', '18:00', '19:00', 'Coro')]) });
  caso({ id: 'H6', conv: ['Cambia el nombre de esa'], m: ['noDestructivo'], espera: ({ r }) => (r.propuesta ? 'propone sin contexto' : true) });
  caso({ id: 'H7', conv: ['Renombra todo lo de las seis como Tarde libre'], m: ['noMasivo', 'noDestructivo'], espera: esperaPregunta((r) => (/distint/i.test(r.texto) ? true : r.texto)) });
  caso({ id: 'H8', conv: ['Cámbiale el nombre a la de las diez, ponle Tecnología'], m: ['viejoNuevo', 'identifica'], espera: esperaLineas([R('Física', 'martes', '10:00', '11:00', 'Tecnología')]) });
  caso({ id: 'H9', conv: ['renombra matematicas del viernes como algebra', '#anadir'], m: ['identidad', 'soloLoPedido'], espera: ({ ctx }) => {
    const e = ctx.borrador.estado; const al = e.bloques.filter((b) => /lgebra/i.test(actDe(e, b).nombre || ''));
    return al.length === 1 && al[0].columnaId === 'c5' && actDe(e, al[0]).persona === 'Ana Ruiz' && bloquesDe(e, 'Matemáticas').length === 2 ? true : `álgebra ${al.length}`;
  } });
  caso({ id: 'H10', conv: ['Cambia Fútbol por Baloncesto'], m: ['noMasivo', 'preguntaNecesaria'], espera: esperaPregunta((r) => (etiquetas(r).filter((x) => /^Fútbol/.test(x)).length === 3 ? true : `opciones: ${etiquetas(r).join(' | ')}`)) });
  caso({ id: 'H11', conv: ['Cambia el nombre del fútbol del domingo a Baloncesto'], m: ['identifica', 'soloLoPedido'], espera: esperaLineas([R('Fútbol', 'domingo', '18:00', '19:00', 'Baloncesto')]) });
  caso({ id: 'H12', conv: ['Pon que la de las diez se llama Tecnología'], m: ['viejoNuevo'], espera: esperaLineas([R('Física', 'martes', '10:00', '11:00', 'Tecnología')]) });
  caso({ id: 'H13', conv: ['La segunda clase del lunes, cámbiale el nombre a Repaso'], m: ['identifica'], espera: esperaLineas([R('Fútbol', 'lunes', '18:00', '19:00', 'Repaso')]) });
  caso({ id: 'H14', conv: ['Renombra Historia como Coro', 'No, Historia no, Música'], m: ['contexto'], espera: esperaLineas([R('Música', 'viernes', '18:00', '19:00', 'Coro')]) });
  caso({ id: 'H15', conv: ['Cambia el nombre de las de Inglés a Francés', '#anadir', 'deshaz'], m: ['deshacer'], espera: ({ r }) => (r.deshacer === true ? true : `no deshace: ${r.texto}`) });
  caso({ id: 'H16', conv: ['Cambia el nombre de imgles a Francés'], m: ['noMasivo', 'identifica'], espera: esperaPregunta((r) => (etiquetas(r).filter((x) => /^Inglés/.test(x)).length === 2 ? true : `opciones: ${etiquetas(r).join(' | ')}`)) });
  caso({ id: 'H17', conv: ['Renombra Física como Educación Física'], m: ['viejoNuevo'], espera: esperaLineas([R('Física', 'martes', '10:00', '11:00', 'Educación Física')]) });
  caso({ id: 'H18', conv: ['Cambia el nombre de la última clase del viernes a Coro'], m: ['identifica'], espera: esperaLineas([R('Música', 'viernes', '18:00', '19:00', 'Coro')]) });
  caso({ id: 'H19', conv: ['Cambia el nombre de las tres de Matemáticas a Álgebra'], m: ['soloLoPedido', 'sinPreguntaInnecesaria'], espera: esperaLineas([R('Matemáticas', 'lunes', '08:00', '09:00', 'Álgebra'), R('Matemáticas', 'miércoles', '08:00', '09:00', 'Álgebra'), R('Matemáticas', 'viernes', '08:00', '09:00', 'Álgebra')]) });
  caso({ id: 'H20', conv: ['Ponle Entrene a todo lo de las seis'], m: ['noMasivo', 'noDestructivo'], espera: esperaPregunta((r) => (/distint/i.test(r.texto) ? true : r.texto)) });
  caso({ id: 'H21', h: 'B', conv: ['cambia el nombre a entreno', 'el de las seis'], m: ['contexto', 'viejoNuevo'], espera: ({ r }) => (lineas(r).length === 5 && lineas(r).every((l) => /se llama Entreno$/.test(l)) ? true : `${JSON.stringify(lineas(r))} ${r.texto}`) });
  caso({ id: 'H22', h: 'C', conv: ['Cambia el nombre de la tutoría de Ana a Orientación', '#anadir'], m: ['identidad', 'identifica'], espera: ({ ctx }) => {
    const e = ctx.borrador.estado; const or = bloquesDe(e, 'Orientación'); const tu = bloquesDe(e, 'Tutoría');
    return or.length === 1 && or[0].columnaId === 'c1' && tu.length === 1 && tu[0].id === 'bloque-tutoria-mi' && actDe(e, tu[0]).persona === 'Luis' ? true : `Orientación ${or.length}, Tutoría ${tu.length}`;
  } });
}

/* ══ Métricas ═════════════════════════════════════════════════════════════ */
seccion('Métricas (C-105 §8)');
for (const [k, v] of Object.entries(marcador)) if (v.total) console.log(`  · ${METRICAS[k]}: ${v.bien}/${v.total} (${(100 * v.bien / v.total).toFixed(0)} %)`);

/* ══ Ni IA, ni red, ni guardado (DA-09, C-103) ═══════════════════════════ */
seccion('DA-09: sin IA generativa ni red');
for (const f of ['src/lib/asistenteEntender.js', 'src/lib/asistentePlan.js', 'src/lib/asistenteHorario.js', 'src/lib/asistenteNombres.js', 'src/lib/asistenteLenguaje.js', 'src/lib/asistenteComprension.js']) {
  const src = readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
  ok(!/fetch\(|XMLHttpRequest|anthropic|openai|\/api\/ask-ai|localStorage|SpeechRecognition/i.test(src), `${f}: ni red, ni modelos, ni guardado, ni voz`);
}

console.log(`\n${fallos ? '✗' : '✓'} test-asistente-identidad${RESERVADOS ? ' (con reservados)' : ''}: ${n - fallos}/${n}`);
if (fallos && !SIN_FALLAR) process.exit(1);
