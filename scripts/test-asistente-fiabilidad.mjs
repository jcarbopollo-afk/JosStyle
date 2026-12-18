// C-106 · cierre de fiabilidad del Asistente de Horarios: atributos al juntar actividades, nombre pendiente, cantidades,
// aulas y duraciones, e identidad (`docs/25` §8).
//
// ESCRITA ANTES DE TOCAR EL MOTOR (como C-105). Lo esperado sigue el encargo C-106 y las reglas de `docs/25` §8, no lo
// que hace el motor: la primera pasada (v3.170.0) es la línea base de `docs/25` §8.6. La sección «Reservados» se
// escribió a la vez que el resto y NO se ejecuta durante el desarrollo: solo con `--reservados` (y en `verificar.sh`,
// informativa). Las comprobaciones miran el BORRADOR resultante (ids de bloque y de actividad, profesor, color, aula,
// material), no solo el texto de la propuesta.
//
//   node --import ./scripts/resolver-vite.mjs scripts/test-asistente-fiabilidad.mjs [--reservados] [--detalle] [--sin-fallar]
import { readFileSync } from 'node:fs';
import { dialogoAsistente, sesionVacia, anadirPropuestaAlBorrador } from '../src/lib/asistenteHorario.js';
import { clasesDeVista } from '../src/lib/asistentePlan.js';
import { abrirBorrador, guardarHojaEnBorrador, deshacerEnBorrador, renombrarClasesEnBorrador, componerBorrador } from '../src/lib/borradorHorario.js';

const RESERVADOS = process.argv.includes('--reservados');
const DETALLE = process.argv.includes('--detalle');
const SIN_FALLAR = process.argv.includes('--sin-fallar');
let n = 0; let fallos = 0;
const ok = (c, m, d = '') => { n += 1; if (c) console.log(`  ✓ ${m}`); else { fallos += 1; console.log(`  ✗ ${m}${d ? ` — ${d}` : ''}`); } };
const seccion = (t) => console.log(`\n── ${t} ──`);
const HOY = '2026-11-30';
const col = (p) => [1, 2, 3, 4, 5, 6, 7].map((dia) => ({ id: `${p}${dia}`, dia, posicion: dia - 1 }));

/* ── Horarios de prueba ─────────────────────────────────────────────────
   A «Clases» (el de C-105): Matemáticas lu/mi/vi 08–09 (Ana Ruiz, azul) · Física ma 10–11 (Luis) · Inglés ma/mi 18–19
     (aula 2.3 en cada clase) · Historia ju 18–19 · Música vi 18–19 · Fútbol lu/sa/do 18–19. Colores automáticos salvo
     Matemáticas.
   E «Juntar»: Matemáticas lu/mi 08–09 (Ana Ruiz, azul, Calculadora) · Física ma 10–11 (Luis, rojo) · Biología ma 12–13
     (verde) · Lengua vi 09–10 (Ana Ruiz, azul, Calculadora: los MISMOS datos que Matemáticas) · Química lu 12–13 (aula
     «Lab» de la ACTIVIDAD, no de la clase; amarillo) · y un segundo horario «Tarde» con Historia ju 17–18. */
function base(horarios = [{ id: 'h', nombre: 'Clases' }]) {
  return { version: 1, testigo: { revision: 'r-1', base: 'r-0' }, horarios: horarios.map((h, k) => ({ id: h.id, nombre: h.nombre, activo: k === 0, archivado: false, columnas: col(`${h.id}c`), filas: [] })), actividades: [], bloques: [], excepciones: [], completadas: [] };
}
function poner(e, def, horarioId = 'h') {
  for (const [t, d, i, f, mas] of def) {
    const r = guardarHojaEnBorrador(e, { horarioId, nombre: t, dias: d, inicio: i, fin: f, mas, hoy: HOY });
    if (r.error) throw new Error(`${t}: ${r.error}`);
    e = r.estado;
  }
  return e;
}
const A = poner(base(), [
  ['Matemáticas', [1, 3, 5], '08:00', '09:00', { profesor: 'Ana Ruiz', color: 'azul' }], ['Física', [2], '10:00', '11:00', { profesor: 'Luis' }],
  ['Inglés', [2, 3], '18:00', '19:00', { aula: '2.3' }], ['Historia', [4], '18:00', '19:00'], ['Música', [5], '18:00', '19:00'], ['Fútbol', [1, 6, 7], '18:00', '19:00'],
]);
const E = (() => {
  let e = poner(base([{ id: 'h', nombre: 'Clases' }, { id: 'h2', nombre: 'Tarde' }]), [
    ['Matemáticas', [1, 3], '08:00', '09:00', { profesor: 'Ana Ruiz', color: 'azul', material: ['Calculadora'] }],
    ['Física', [2], '10:00', '11:00', { profesor: 'Luis', color: 'rojo' }], ['Biología', [2], '12:00', '13:00', { color: 'verde' }],
    ['Lengua', [5], '09:00', '10:00', { profesor: 'Ana Ruiz', color: 'azul', material: ['Calculadora'] }],
    ['Química', [1], '12:00', '13:00', { color: 'amarillo' }],
  ]);
  e = { ...e, actividades: e.actividades.map((a) => (a.nombre === 'Química' ? { ...a, ubicacion: 'Lab' } : a)) };
  return poner(e, [['Historia', [4], '17:00', '18:00']], 'h2');
})();
/* D (C-108): el horario E con DOS actividades «Física» distintas: la de siempre (Luis, rojo, martes 10–11) y la que era
   Matemáticas (Ana Ruiz, azul, Calculadora, lunes y miércoles 08–09). Mismo nombre, ids y datos distintos. */
const D = { ...E, actividades: E.actividades.map((a) => (a.nombre === 'Matemáticas' ? { ...a, nombre: 'Física' } : a)) };
/* DD: además, dos «Biología» (la de siempre, martes 12–13, y la que era Lengua, viernes 09–10, de Ana Ruiz). */
const DD = { ...D, actividades: D.actividades.map((a) => (a.nombre === 'Lengua' ? { ...a, nombre: 'Biología' } : a)) };
const HORARIOS = { A, E, D, DD };

/* ── La conversación ─────────────────────────────────────────────────────
   Turnos: texto · '#bN' (botón N) · '#b:etiqueta' (botón cuya etiqueta empieza así) · '#re:regex' (el primer botón cuya
   etiqueta encaja) · '#anadir' · '#deshacer' · '#horario:id' (seguir la conversación en el borrador de otro horario). */
function conversar(turnos, e) {
  let ctx = { estadoAhora: e, borrador: abrirBorrador(e, 'h', { hoy: HOY }).borrador, hoy: HOY, asignaturas: [] };
  const inicial = JSON.stringify(ctx.borrador.estado);
  let s = sesionVacia(); let r = null; const traza = [];
  const fin = (extra = {}) => ({ r, ctx, s, traza, inicial, ...extra });
  for (const t of turnos) {
    if (t === '#anadir') { const a = anadirPropuestaAlBorrador(s, ctx); ctx = { ...ctx, borrador: a.borrador }; s = a.sesion; traza.push(`[añadir ${a.aplicadas}${a.error ? ` · ${a.error}` : ''}]`); continue; }
    if (t === '#deshacer') { const d = deshacerEnBorrador(ctx.borrador); if (d.borrador) ctx = { ...ctx, borrador: d.borrador }; traza.push('[deshacer]'); continue; }
    if (t.startsWith('#horario:')) { ctx = { ...ctx, borrador: abrirBorrador(e, t.slice(9), { hoy: HOY }).borrador }; traza.push(`[horario ${t.slice(9)}]`); continue; }
    let entrada;
    if (t.startsWith('#re:') || t.startsWith('#b:') || /^#b\d+$/.test(t)) {
      const bs = (r && r.botones) || [];
      const b = t.startsWith('#re:') ? bs.find((x) => new RegExp(t.slice(4), 'i').test(x.etiqueta))
        : t.startsWith('#b:') ? bs.find((x) => x.etiqueta.toLowerCase().startsWith(t.slice(3).toLowerCase())) : bs[Number(t.slice(2))];
      if (!b) { traza.push(`[sin botón ${t}]`); r = { texto: `(no hay botón ${t}; había: ${bs.map((x) => x.etiqueta).join(' | ') || 'ninguno'})`, botones: [], propuesta: null }; return fin({ roto: true }); }
      entrada = { boton: b };
    } else entrada = { texto: t };
    const x = dialogoAsistente(s, entrada, ctx);
    s = x.sesion; r = x.respuesta;
    traza.push(`> ${t} → ${r.texto.split('\n').join(' / ')}${r.botones.length ? ` [${r.botones.map((b) => b.etiqueta).join(' | ')}]` : ''}${r.propuesta ? ` {${r.propuesta.lineas.map((l) => l.texto + (l.estado === 'ok' ? '' : `[${l.estado}]`)).join(' ; ')}}` : ''}`);
  }
  return fin();
}
const lineas = (r) => (r && r.propuesta ? r.propuesta.lineas.map((l) => l.texto + (l.estado === 'ok' ? '' : ` [${l.estado}]`)) : []);
const R = (n0, d, i, f, nuevo) => `~ ${n0} · ${d} ${i}–${f} → se llama ${nuevo}`;
const M = (n0, d, i, f, d2, i2, f2) => `~ ${n0} · ${d} ${i}–${f} → ${d2} ${i2}–${f2}`;
const AU = (n0, d, i, f, antes, a) => `~ ${n0} · ${d} ${i}–${f} · aula: ${antes} → ${a}`;
const esPregunta = (r) => Boolean(r) && !r.propuesta && ((r.botones || []).length > 0 || r.escribir === true || /\?\s*$/.test(r.texto || ''));
const etiquetas = (r) => (r && r.botones || []).map((b) => b.etiqueta);
const mismo = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
const est = (res) => res.ctx.borrador.estado;
const actPorNombre = (e, nombre) => e.actividades.filter((a) => a.nombre === nombre);
const actDe = (e, bloqueId) => { const b = e.bloques.find((x) => x.id === bloqueId); return b ? e.actividades.find((a) => a.id === b.actividadId) || null : null; };
const bloquesDe = (e, nombre) => e.bloques.filter((b) => (e.actividades.find((a) => a.id === b.actividadId) || {}).nombre === nombre);
const vista = (res) => clasesDeVista(res.ctx.borrador, { asignaturas: [] });

const marcador = {};
/** Un caso: { id, grupo, h, conv, espera(res) → true | 'motivo' }. */
function caso({ id, grupo, h = 'A', conv, espera }) {
  const res = conversar(conv, HORARIOS[h]);
  let v; try { v = res.roto ? `conversación rota: ${res.r.texto}` : espera(res); } catch (err) { v = `excepción: ${err.message}`; }
  const bien = v === true;
  const g = grupo || id.replace(/\d+$/, '');
  marcador[g] = marcador[g] || { bien: 0, total: 0 };
  marcador[g].total += 1; if (bien) marcador[g].bien += 1;
  ok(bien, `${id} · ${conv.filter((t) => !t.startsWith('#')).join(' ‖ ') || conv.join(' ')}`, bien ? '' : `${v}${DETALLE ? `\n      ${res.traza.join('\n      ')}` : ''}`);
}
const esperaLineas = (esperadas) => ({ r }) => (mismo(lineas(r), esperadas) ? true : `propone ${JSON.stringify(lineas(r))} (texto: ${r.texto.split('\n')[0]})`);
const esperaPregunta = (extra = () => true) => ({ r }) => (!esPregunta(r) ? `no pregunta: ${JSON.stringify(lineas(r))} ${r.texto.split('\n')[0]}` : extra(r) === true ? true : extra(r));
const sinTocar = (res) => (JSON.stringify(est(res)) === res.inicial ? true : 'el borrador ha cambiado');
const y = (...fs) => (res) => { for (const f of fs) { const v = f(res); if (v !== true) return v; } return true; };

/* ══ 1 · Juntar actividades: ningún dato se pierde sin decirlo (C-106 §2) ═════════════════════════════════ */
seccion('1. Juntar actividades: atributos');
const idMat = (e) => actPorNombre(e, 'Matemáticas')[0].id;
const bloquesMatE = E.bloques.filter((b) => b.actividadId === idMat(E)).map((b) => b.id);
caso({ id: 'J1', h: 'E', conv: ['Renombra todas las de Matemáticas como Física'],
  espera: esperaPregunta((r) => (!/Ana Ruiz/.test(r.texto) ? `no enseña lo que se perdería (Ana Ruiz): ${r.texto}`
    : !etiquetas(r).some((x) => /unir|juntar/i.test(x)) || !etiquetas(r).some((x) => /aparte|lo suyo/i.test(x)) || !etiquetas(r).some((x) => /cancelar/i.test(x))
      ? `opciones: ${etiquetas(r).join(' | ')}` : true)) });
caso({ id: 'J2', h: 'E', conv: ['Renombra todas las de Matemáticas como Física', '#re:unir|juntar', '#anadir'],
  espera: (res) => {
    const e = est(res); const fis = actPorNombre(e, 'Física');
    if (fis.length !== 1) return `${fis.length} actividades «Física»`;
    if (!bloquesMatE.every((id) => (actDe(e, id) || {}).id === fis[0].id)) return 'las clases no pasan a Física';
    if (fis[0].persona !== 'Luis' || fis[0].color !== 'rojo') return `Física cambia: ${fis[0].persona} ${fis[0].color}`;
    const vieja = e.actividades.find((a) => a.id === idMat(E));
    return vieja && vieja.persona === 'Ana Ruiz' && vieja.material.includes('Calculadora') ? true : 'la actividad de antes (con sus datos) desaparece';
  } });
caso({ id: 'J3', h: 'E', conv: ['Renombra todas las de Matemáticas como Física', '#re:aparte|lo suyo', '#anadir'],
  espera: (res) => {
    const e = est(res); const fis = actPorNombre(e, 'Física');
    if (fis.length !== 2) return `${fis.length} actividades «Física» (esperaba 2: cada una con lo suyo)`;
    const suya = e.actividades.find((a) => a.id === idMat(E));
    if (!suya || suya.nombre !== 'Física') return 'no conserva la identidad de la actividad';
    if (suya.persona !== 'Ana Ruiz' || suya.color !== 'azul' || !suya.material.includes('Calculadora')) return `pierde datos: ${suya.persona} ${suya.color} ${suya.material}`;
    return bloquesMatE.every((id) => (actDe(e, id) || {}).id === suya.id) ? true : 'las clases cambian de actividad';
  } });
caso({ id: 'J4', h: 'E', conv: ['Renombra todas las de Matemáticas como Física', '#re:cancelar'],
  espera: y(({ r }) => (r.propuesta ? `propone ${JSON.stringify(lineas(r))}` : true), sinTocar) });
caso({ id: 'J5', h: 'E', conv: ['Renombra todas las de Matemáticas como Física', '#re:unir|juntar', '#anadir', '#deshacer'], espera: sinTocar });
caso({ id: 'J6', h: 'E', conv: ['Renombra Lengua como Matemáticas', '#anadir'],
  espera: (res) => {
    const e = est(res);
    const lengua = E.bloques.find((b) => (E.actividades.find((a) => a.id === b.actividadId) || {}).nombre === 'Lengua');
    return (actDe(e, lengua.id) || {}).id === idMat(E) ? true : `con los mismos datos no se une sin preguntar: ${res.traza.join(' ')}`;
  } });
caso({ id: 'J7', h: 'E', conv: ['Cambia el nombre de las del martes a Ciencias'],
  espera: esperaPregunta((r) => (!/distint/i.test(r.texto) || !/Luis/.test(r.texto) ? `no enseña las diferencias: ${r.texto}`
    : !etiquetas(r).some((x) => /aparte|lo suyo/i.test(x)) ? `sin «cada una con lo suyo»: ${etiquetas(r).join(' | ')}` : true)) });
caso({ id: 'J8', h: 'E', conv: ['Cambia el nombre de las del martes a Ciencias', '#re:aparte|lo suyo', '#anadir'],
  espera: (res) => {
    const e = est(res); const cs = actPorNombre(e, 'Ciencias');
    if (cs.length !== 2) return `${cs.length} actividades «Ciencias»`;
    const luis = cs.find((a) => a.persona === 'Luis'); const verde = cs.find((a) => a.color === 'verde');
    return luis && luis.color === 'rojo' && verde && verde !== luis ? true : `datos: ${cs.map((a) => `${a.persona}/${a.color}`).join(', ')}`;
  } });
caso({ id: 'J9', h: 'E', conv: ['Cambia el nombre de las del martes a Ciencias', '#re:unir|juntar', '#anadir'],
  espera: (res) => {
    const e = est(res); const cs = actPorNombre(e, 'Ciencias');
    if (cs.length !== 1) return `${cs.length} actividades «Ciencias»`;
    const ids = E.bloques.filter((b) => ['Física', 'Biología'].includes((E.actividades.find((a) => a.id === b.actividadId) || {}).nombre)).map((b) => b.id);
    if (!ids.every((id) => (actDe(e, id) || {}).id === cs[0].id)) return 'no quedan juntas';
    const otra = E.actividades.filter((a) => ['Física', 'Biología'].includes(a.nombre)).find((a) => a.id !== cs[0].id);
    return otra && e.actividades.some((a) => a.id === otra.id && a.color === otra.color && a.persona === otra.persona) ? true : 'la otra actividad pierde sus datos';
  } });
caso({ id: 'J10', h: 'E', conv: ['Renombra Química como Biología', '#re:unir|juntar', '#anadir'],
  espera: (res) => {
    const q = E.bloques.find((b) => (E.actividades.find((a) => a.id === b.actividadId) || {}).nombre === 'Química');
    const c = vista(res).find((x) => x.id === q.id);
    return c && c.nombre === 'Biología' && c.aula === 'Lab' ? true : `la clase pierde su aula: ${JSON.stringify(c)}`;
  } });
caso({ id: 'J11', h: 'E', conv: ['Cambia el nombre de la de Matemáticas del lunes a Física'],
  espera: esperaPregunta((r) => (/Ana Ruiz/.test(r.texto) ? true : `no avisa de que se uniría a otra Física: ${r.texto}`)) });
caso({ id: 'J12', h: 'E', conv: ['Cambia el nombre de la de Matemáticas del lunes a Física', '#re:aparte|lo suyo', '#anadir'],
  espera: (res) => {
    const e = est(res);
    const lu = E.bloques.find((b) => b.actividadId === idMat(E) && b.columnaId === 'hc1'); const mi = E.bloques.find((b) => b.actividadId === idMat(E) && b.columnaId === 'hc3');
    const a = actDe(e, lu.id);
    if (!a || a.nombre !== 'Física' || a.persona !== 'Ana Ruiz' || a.color !== 'azul' || !a.material.includes('Calculadora')) return `la clase del lunes: ${JSON.stringify(a && { n: a.nombre, p: a.persona, c: a.color, m: a.material })}`;
    if (a.persona === 'Luis') return 'se ha unido a la Física de Luis';
    return (actDe(e, mi.id) || {}).id === idMat(E) ? true : 'la del miércoles cambia';
  } });
{
  /* J13 · al aplicar, nunca se une sin decisión si se perdería algo (la red, aunque el plan fallara). */
  const fisB = E.bloques.find((b) => (E.actividades.find((a) => a.id === b.actividadId) || {}).nombre === 'Física');
  const r = renombrarClasesEnBorrador(E, { horarioId: 'h', bloqueIds: bloquesMatE, nombre: 'Física', asignaturas: [], hoy: HOY });
  const v = r.error ? true : (actDe(r.estado, bloquesMatE[0]) || {}).id === fisB.actividadId ? 'une sin decisión y pierde a Ana Ruiz' : (actDe(r.estado, bloquesMatE[0]) || {}).persona === 'Ana Ruiz' ? true : 'pierde datos';
  marcador.J.total += 1; if (v === true) marcador.J.bien += 1;
  ok(v === true, 'J13 · renombrarClasesEnBorrador sin decisión ante datos distintos: no une', v === true ? '' : v);
  /* J14 · una actividad nueva (renombrar una parte) hereda lo de la clase: profesor, color, material, aula, icono, notas. */
  const e0 = { ...E, actividades: E.actividades.map((a) => (a.id === idMat(E) ? { ...a, ubicacion: 'A-1', icono: 'calc', notas: 'llevar compás' } : a)) };
  const r2 = renombrarClasesEnBorrador(e0, { horarioId: 'h', bloqueIds: [bloquesMatE[0]], nombre: 'Repaso', asignaturas: [], hoy: HOY });
  const a2 = r2.error ? null : actDe(r2.estado, bloquesMatE[0]);
  const v2 = a2 && a2.nombre === 'Repaso' && a2.persona === 'Ana Ruiz' && a2.color === 'azul' && a2.material.includes('Calculadora') && a2.ubicacion === 'A-1' && a2.icono === 'calc' && a2.notas === 'llevar compás'
    ? true : `hereda: ${JSON.stringify(a2 && { p: a2.persona, c: a2.color, m: a2.material, u: a2.ubicacion, i: a2.icono, n: a2.notas })}`;
  marcador.J.total += 1; if (v2 === true) marcador.J.bien += 1;
  ok(v2 === true, 'J14 · renombrar una parte: la actividad nueva hereda todos los datos de la clase', v2 === true ? '' : v2);
}

/* ══ 2 · El nombre pendiente (C-106 §3) ═══════════════════════════════════════════════════════════════════ */
seccion('2. El nombre pendiente');
const pideNombre = esperaPregunta((r) => (/entrenamiento/i.test(r.texto) ? `usa un nombre pendiente viejo: ${r.texto}` : /nombre/i.test(r.texto) ? true : `no pregunta el nombre: ${r.texto}`));
caso({ id: 'P1', conv: ['Cámbiale el nombre a Entrenamiento', 'A la del martes'],
  espera: esperaPregunta((r) => (/distint/i.test(r.texto) || etiquetas(r).some((x) => /todas|s[ií],/i.test(x)) ? `«la del martes» (una) se toma como todas: ${r.texto} [${etiquetas(r).join(' | ')}]`
    : etiquetas(r).some((x) => /^Física · martes/.test(x)) && etiquetas(r).some((x) => /^Inglés · martes/.test(x)) ? true : `opciones: ${etiquetas(r).join(' | ')}`)) });
caso({ id: 'P2', conv: ['Cámbiale el nombre a Entrenamiento', 'A la del martes', '#b:Física'], espera: esperaLineas([R('Física', 'martes', '10:00', '11:00', 'Entrenamiento')]) });
caso({ id: 'P3', conv: ['Cámbiale el nombre a Entrenamiento', 'A la de Física'], espera: esperaLineas([R('Física', 'martes', '10:00', '11:00', 'Entrenamiento')]) });
caso({ id: 'P4', conv: ['Cámbiale el nombre a Entrenamiento', 'Cancelar', 'Cambia el nombre de la de Historia'], espera: pideNombre });
caso({ id: 'P5', conv: ['Cámbiale el nombre a Entrenamiento', 'Mueve Física', 'Cambia el nombre de la de Historia'], espera: pideNombre });
caso({ id: 'P6', conv: ['Cámbiale el nombre a Entrenamiento', '¿Qué tengo el jueves?', 'Cambia el nombre de la de Historia'], espera: pideNombre });
caso({ id: 'P7', conv: ['Cámbiale el nombre a Entrenamiento', 'Quita la de Música', 'Cambia el nombre de la de Historia'], espera: pideNombre });
caso({ id: 'P8', h: 'E', conv: ['Cámbiale el nombre a Entrenamiento', '#horario:h2', 'Cambia el nombre de la de Historia'], espera: pideNombre });
caso({ id: 'P9', conv: ['Cámbiale el nombre a Entrenamiento', 'la de las 6 de la tarde'],
  espera: esperaPregunta((r) => (/distint/i.test(r.texto) || etiquetas(r).some((x) => /todas|s[ií],/i.test(x)) ? `una se toma como todas: ${r.texto} [${etiquetas(r).join(' | ')}]` : true)) });
caso({ id: 'P10', conv: ['Cámbiale el nombre a Entrenamiento', 'Las del martes'], espera: esperaPregunta((r) => (/distint/i.test(r.texto) ? true : `las del martes (varias, distintas) no avisa: ${r.texto}`)) });
caso({ id: 'P11', conv: ['Cámbiale el nombre a Entrenamiento', 'Cambia el nombre de Historia a Teatro'], espera: esperaLineas([R('Historia', 'jueves', '18:00', '19:00', 'Teatro')]) });
caso({ id: 'P12', conv: ['Cámbiale el nombre a Entrenamiento', 'A la de Química', 'A la de Física'], espera: esperaLineas([R('Física', 'martes', '10:00', '11:00', 'Entrenamiento')]) });
caso({ id: 'P13', conv: ['Cámbiale el nombre a Entrenamiento', 'A la de Física'],
  espera: ({ r }) => (r.propuesta && /Entrenamiento/.test(r.propuesta.lineas.map((l) => l.texto).join(' ')) && /Física/.test(r.propuesta.lineas.map((l) => l.texto).join(' ')) ? true : 'la propuesta no enseña clase, nombre actual y nuevo') });
/* P14 · añadido tras el recorrido en Chromium (un horario con pocas clases): «a la del martes» volvía a preguntar
   «¿A cuál le pongo…?» con todas, en vez de entre las dos del martes. */
caso({ id: 'P14', h: 'E', conv: ['Cambia el nombre a Entrenamiento', 'A la del martes'],
  espera: esperaPregunta((r) => (etiquetas(r).length === 2 && etiquetas(r).some((x) => /^Física · martes/.test(x)) && etiquetas(r).some((x) => /^Biología · martes/.test(x)) ? true : `opciones: ${etiquetas(r).join(' | ')} (${r.texto})`)) });

/* ══ 3 · Cantidades, horas, aulas y duraciones (C-106 §4) ═════════════════════════════════════════════════ */
seccion('3. Cantidades y horas');
caso({ id: 'Q1', conv: ['Cambia el nombre de las tres de Matemáticas a Álgebra'],
  espera: esperaLineas(['lunes', 'miércoles', 'viernes'].map((d) => R('Matemáticas', d, '08:00', '09:00', 'Álgebra'))) });
caso({ id: 'Q2', conv: ['Quita las tres de Matemáticas'],
  espera: esperaLineas(['lunes', 'miércoles', 'viernes'].map((d) => `− Matemáticas · ${d} 08:00–09:00`)) });
caso({ id: 'Q3', conv: ['Quita las dos de Matemáticas'], espera: esperaPregunta((r) => (/\b(?:3|tres)\b/.test(r.texto) ? true : `no dice que hay tres: ${r.texto}`)) });
caso({ id: 'Q4', conv: ['Quita la de las tres'], espera: ({ r }) => (!r.propuesta && /15:00/.test(r.texto) ? true : `«la de las tres» deja de ser una hora: ${r.texto}`) });
caso({ id: 'Q5', conv: ['Mueve las dos de Inglés a las cinco'],
  espera: esperaLineas([M('Inglés', 'martes', '18:00', '19:00', 'martes', '17:00', '18:00'), M('Inglés', 'miércoles', '18:00', '19:00', 'miércoles', '17:00', '18:00')]) });
caso({ id: 'Q6', conv: ['Quita las tres de la tarde'], espera: ({ r }) => (!r.propuesta && /15:00/.test(r.texto) ? true : `«las tres de la tarde» no es una hora: ${r.texto}`) });
caso({ id: 'Q7', conv: ['Cambia las dos de Inglés a Francés'],
  espera: esperaLineas([R('Inglés', 'martes', '18:00', '19:00', 'Francés'), R('Inglés', 'miércoles', '18:00', '19:00', 'Francés')]) });
caso({ id: 'Q8', conv: ['Mueve la de las tres de Matemáticas al jueves'], espera: ({ r }) => (!r.propuesta && /15:00/.test(r.texto) ? true : `«la de las tres de Matemáticas» es una hora: ${r.texto}`) });
seccion('3 bis. Aulas');
caso({ id: 'U1', conv: ['Cambia el aula de Física a la 2.3'], espera: esperaLineas([AU('Física', 'martes', '10:00', '11:00', '—', '2.3')]) });
caso({ id: 'U2', conv: ['El aula de Física es la 2.3'], espera: esperaLineas([AU('Física', 'martes', '10:00', '11:00', '—', '2.3')]) });
caso({ id: 'U3', conv: ['Cambia el aula de Inglés a la 1.4'],
  espera: esperaLineas([AU('Inglés', 'martes', '18:00', '19:00', '2.3', '1.4'), AU('Inglés', 'miércoles', '18:00', '19:00', '2.3', '1.4')]) });
caso({ id: 'U4', conv: ['Cambia el aula de la de las diez a la B12'], espera: esperaLineas([AU('Física', 'martes', '10:00', '11:00', '—', 'B12')]) });
caso({ id: 'U5', conv: ['Cambia el aula de la de las seis del jueves a la 1.2'], espera: esperaLineas([AU('Historia', 'jueves', '18:00', '19:00', '—', '1.2')]) });
caso({ id: 'U6', conv: ['Cambia el aula de Física a la 10.30'], espera: esperaLineas([AU('Física', 'martes', '10:00', '11:00', '—', '10.30')]) });
/* U7 · añadido durante el desarrollo (sonda): «en el aula 3.1» guardaba «aula 3.1» como nombre del aula. */
caso({ id: 'U7', conv: ['Pon Física en el aula 3.1'], espera: esperaLineas([AU('Física', 'martes', '10:00', '11:00', '—', '3.1')]) });
seccion('3 ter. Duraciones');
caso({ id: 'T1', conv: ['Ponle media hora más a Inglés'],
  espera: esperaLineas([M('Inglés', 'martes', '18:00', '19:00', 'martes', '18:00', '19:30'), M('Inglés', 'miércoles', '18:00', '19:00', 'miércoles', '18:00', '19:30')]) });
caso({ id: 'T2', conv: ['Quítale media hora a Inglés'],
  espera: esperaLineas([M('Inglés', 'martes', '18:00', '19:00', 'martes', '18:00', '18:30'), M('Inglés', 'miércoles', '18:00', '19:00', 'miércoles', '18:00', '18:30')]) });
caso({ id: 'T3', conv: ['Dale un cuarto de hora más a Física'], espera: esperaLineas([M('Física', 'martes', '10:00', '11:00', 'martes', '10:00', '11:15')]) });
caso({ id: 'T4', conv: ['Ponle 15 minutos más a la de Física'], espera: esperaLineas([M('Física', 'martes', '10:00', '11:00', 'martes', '10:00', '11:15')]) });
caso({ id: 'T5', conv: ['Ponle media hora más tarde a Física'], espera: esperaLineas([M('Física', 'martes', '10:00', '11:00', 'martes', '10:30', '11:30')]) });
caso({ id: 'T6', conv: ['Inglés que dure media hora más'],
  espera: esperaLineas([M('Inglés', 'martes', '18:00', '19:00', 'martes', '18:00', '19:30'), M('Inglés', 'miércoles', '18:00', '19:00', 'miércoles', '18:00', '19:30')]) });
caso({ id: 'T7', conv: ['Alarga la de Inglés del martes media hora'], espera: esperaLineas([M('Inglés', 'martes', '18:00', '19:00', 'martes', '18:00', '19:30')]) });
caso({ id: 'T8', conv: ['Que Física dure dos horas'], espera: esperaLineas([M('Física', 'martes', '10:00', '11:00', 'martes', '10:00', '12:00')]) });
caso({ id: 'T9', conv: ['Ponle media hora más a la de Inglés'], espera: esperaPregunta((r) => (etiquetas(r).some((x) => /^Inglés · martes/.test(x)) ? true : `opciones: ${etiquetas(r).join(' | ')}`)) });
caso({ id: 'T10', conv: ['Acorta Matemáticas un cuarto de hora'],
  espera: esperaLineas(['lunes', 'miércoles', 'viernes'].map((d) => M('Matemáticas', d, '08:00', '09:00', d, '08:00', '08:45'))) });
caso({ id: 'T11', conv: ['Quítale media hora a Inglés'], espera: ({ r }) => (lineas(r).some((l) => l.startsWith('−')) ? `¡propone QUITAR clases!: ${JSON.stringify(lineas(r))}` : true) });

/* ══ 4 · Identidad: una actividad sigue siendo la misma después de cualquier cambio (C-106 §5) ═══════════ */
seccion('4. Identidad');
const bloqueDe = (e, nombre, colId) => e.bloques.find((b) => (e.actividades.find((a) => a.id === b.actividadId) || {}).nombre === nombre && (!colId || b.columnaId === colId));
const misma = (nombre, colId, comprobar = () => true) => (res) => {
  const b0 = bloqueDe(A, nombre, colId); const e = est(res);
  const b1 = e.bloques.find((b) => b.id === b0.id);
  if (!b1) return `la clase ${b0.id} desaparece: ${res.traza.join(' ')}`;
  return comprobar(b1, e, b0);
};
caso({ id: 'I1', conv: ['Renombra todas las de Fútbol como Pádel', '#anadir'],
  espera: (res) => { const e = est(res); const ids = A.bloques.filter((b) => b.actividadId === bloqueDe(A, 'Fútbol').actividadId).map((b) => b.id);
    return ids.every((id) => (actDe(e, id) || {}).id === bloqueDe(A, 'Fútbol').actividadId && actDe(e, id).nombre === 'Pádel') ? true : 'cambia la identidad'; } });
caso({ id: 'I2', conv: ['Ponle de profesor a Pedro en Física', '#anadir'],
  espera: misma('Física', null, (b1, e, b0) => (b1.actividadId === b0.actividadId && actDe(e, b1.id).persona === 'Pedro' ? true : `actividad ${b1.actividadId} / ${actDe(e, b1.id).persona}`)) });
caso({ id: 'I3', conv: ['Cambia el aula de Historia a la 3.2', '#anadir'],
  espera: misma('Historia', null, (b1, e, b0) => (b1.actividadId === b0.actividadId && b1.ubicacion === '3.2' ? true : `aula ${b1.ubicacion}`)) });
caso({ id: 'I4', conv: ['Mueve Historia al sábado a las diez', '#anadir'],
  espera: misma('Historia', null, (b1, e, b0) => (b1.actividadId === b0.actividadId && b1.columnaId === 'hc6' && b1.inicio === '10:00' ? true : `${b1.columnaId} ${b1.inicio}`)) });
caso({ id: 'I5', conv: ['Mueve Física a las doce', '#anadir'],
  espera: misma('Física', null, (b1, e, b0) => (b1.actividadId === b0.actividadId && b1.inicio === '12:00' ? true : b1.inicio)) });
caso({ id: 'I6', conv: ['Ponle media hora más a Física', '#anadir'],
  espera: misma('Física', null, (b1, e, b0) => (b1.actividadId === b0.actividadId && b1.fin === '11:30' ? true : b1.fin)) });
caso({ id: 'I7', conv: ['Intercambia Historia y Música', '#anadir'],
  espera: (res) => { const e = est(res); const h = bloqueDe(A, 'Historia'); const m = bloqueDe(A, 'Música');
    const h1 = e.bloques.find((b) => b.id === h.id); const m1 = e.bloques.find((b) => b.id === m.id);
    return h1 && m1 && h1.actividadId === h.actividadId && m1.actividadId === m.actividadId && h1.columnaId === m.columnaId ? true : 'el intercambio cambia identidades'; } });
caso({ id: 'I8', conv: ['Renombra todas las de Fútbol como Pádel', '#anadir', '#deshacer'], espera: sinTocar });
caso({ id: 'I9', conv: ['Cambia el nombre de la de Matemáticas del miércoles a Repaso', '#anadir'],
  espera: (res) => { const e = est(res); const mi = bloqueDe(A, 'Matemáticas', 'hc3'); const lu = bloqueDe(A, 'Matemáticas', 'hc1');
    const a = actDe(e, mi.id);
    if (!a || a.nombre !== 'Repaso' || a.persona !== 'Ana Ruiz' || a.color !== 'azul') return `la del miércoles: ${JSON.stringify(a && { n: a.nombre, p: a.persona, c: a.color })}`;
    return (actDe(e, lu.id) || {}).nombre === 'Matemáticas' && actDe(e, lu.id).id === lu.actividadId ? true : 'cambian las otras'; } });
caso({ id: 'I10', conv: ['Renombra todas las de Fútbol como Pádel', '#anadir', 'Quita la de Fútbol del sábado'], espera: esperaLineas(['− Pádel · sábado 18:00–19:00']) });
caso({ id: 'I11', conv: ['No se llama Inglés, se llama Física'],
  espera: esperaPregunta((r) => (/Física/.test(r.texto) ? true : `corrige a un nombre que ya existe sin decirlo: ${r.texto}`)) });
caso({ id: 'I12', conv: ['Quita Física', 'Cambia el nombre de esa a Mecánica'], espera: esperaLineas([R('Física', 'martes', '10:00', '11:00', 'Mecánica')]) });
caso({ id: 'I13', conv: ['Renombra Matemáticas como Álgebra', 'Solo la del miércoles'], espera: esperaLineas([R('Matemáticas', 'miércoles', '08:00', '09:00', 'Álgebra')]) });
caso({ id: 'I14', conv: ['Cambia el nombre de Inglés a Francés', 'No, me refería a la otra'],
  espera: ({ r }) => (r.propuesta ? `«la otra» sin una antes propone: ${JSON.stringify(lineas(r))}` : true) });
caso({ id: 'I15', conv: ['Ponle de profesor a Pedro en Física', '#anadir', 'Cambia el nombre de Física a Mecánica', '#anadir'],
  espera: misma('Física', null, (b1, e, b0) => (b1.actividadId === b0.actividadId && actDe(e, b1.id).nombre === 'Mecánica' && actDe(e, b1.id).persona === 'Pedro' ? true : `${actDe(e, b1.id).nombre}/${actDe(e, b1.id).persona}`)) });

/* ══ 4 bis · Variantes escritas DESPUÉS de la primera pasada de los reservados (`docs/25` §8.6) ═══════════════
   Z16 («… a Libre») falló: una palabra de contenido que no sirve para buscar (libre, hueco) no se aceptaba como nombre
   nuevo. Se arregla la regla (no el caso) y se miden variantes nuevas, y que «libre» y «hueco» sigan siendo lo que eran
   fuera del sitio del nombre. */
seccion('4 bis. Variantes tras los reservados');
/* D1 se escribió esperando las tres líneas sin preguntar; eso contradice R4 de C-105 (un nombre solo con varias clases
   pregunta cuál, con «Todas»), que sigue vigente: se pide «Todas» y se miden las tres. */
caso({ id: 'D1', conv: ['Renombra Fútbol como Hueco', '#b:Todas'], espera: esperaLineas(['lunes', 'sábado', 'domingo'].map((d) => R('Fútbol', d, '18:00', '19:00', 'Hueco'))) });
caso({ id: 'D2', conv: ['Cambia el nombre de la de Historia a Libre'], espera: esperaLineas([R('Historia', 'jueves', '18:00', '19:00', 'Libre')]) });
caso({ id: 'D3', conv: ['Déjame libre el lunes'], espera: ({ r }) => (lineas(r).length && lineas(r).every((l) => /^− .* · lunes /.test(l)) ? true : `«déjame libre» ya no deja el día libre: ${JSON.stringify(lineas(r))} ${r.texto}`) });
caso({ id: 'D4', conv: ['Busca un hueco para Inglés'], espera: ({ r }) => (lineas(r).some((l) => /se llama/.test(l)) ? `«hueco» tomado como nombre: ${JSON.stringify(lineas(r))}` : true) });

/* ══ 4 ter · Escritos DESPUÉS de las mutaciones (`docs/25` §8.6): tres piezas se podían romper sin que nada fallara ══ */
seccion('4 ter. Tras las mutaciones');
/* M1 · el dato de una orden se aparta entero: un profesor llamado «Domingo» no es el domingo. */
caso({ id: 'M1', conv: ['El profesor de Física es Domingo Pérez'], espera: esperaLineas(['~ Física · profesor: Luis → Domingo Pérez']) });
/* M2 · «la de Fútbol» (UNA) contestando a «¿Cuál?» de quitar: se pregunta entre las tres de Fútbol, sin «Todas». */
caso({ id: 'M2', conv: ['Quita la de las seis de la tarde', 'la de Fútbol'],
  espera: esperaPregunta((r) => (etiquetas(r).length === 3 && etiquetas(r).every((x) => /^Fútbol · /.test(x)) ? true : `opciones: ${etiquetas(r).join(' | ')} (${r.texto})`)) });
/* M3 · una respuesta sin nada reconocible («a la otra», sin otra antes) no elige todas las clases. */
caso({ id: 'M3', conv: ['Cámbiale el nombre a Entrenamiento', 'A la otra'],
  espera: ({ r }) => (r.propuesta || /distint/i.test(r.texto) ? `elige todas: ${r.texto} ${JSON.stringify(lineas(r))}` : true) });
/* M7–M8 · «la que sea» / «una» no dicen cuál: no se aplica a todas ni se elige una al azar. */
for (const [id, resp] of [['M7', 'La que sea'], ['M8', 'Una']]) {
  caso({ id, conv: ['Cámbiale el nombre a Entrenamiento', resp],
    espera: ({ r }) => (r.propuesta ? `propone sin saber cuál: ${JSON.stringify(lineas(r))}` : true) });
}
/* M5 · lo mismo al quitar: «la que sea» entre tres clases no quita las tres. */
caso({ id: 'M5', conv: ['Quita la de las seis de la tarde', 'La que sea'],
  espera: ({ r }) => (r.propuesta ? `propone sin saber cuál: ${JSON.stringify(lineas(r))}` : true) });
/* M9–M10 · una respuesta que no empieza por «la/una» y no dice cuál tampoco vale por todas. */
for (const [id, resp] of [['M9', 'Me da lo mismo'], ['M10', 'Pues no sé']]) {
  caso({ id, conv: ['Quita la de las seis de la tarde', resp],
    espera: ({ r }) => (r.propuesta ? `propone sin saber cuál: ${JSON.stringify(lineas(r))}` : true) });
}

/* ══ 4 quater · C-107: auditoría (`docs/25` §9). Escritos al encontrar cada defecto con sondas; no son reservados ══ */
seccion('4 quater. C-107: unir, Deshacer encadenado y contexto');
const UNIR_MAT = ['Renombra todas las de Matemáticas como Física', '#re:^unir', '#anadir'];
const fisicaE = (e) => e.actividades.find((a) => a.id === actPorNombre(E, 'Física')[0].id);
const bloqueFisE = E.bloques.find((b) => b.actividadId === actPorNombre(E, 'Física')[0].id).id;
/* K1–K2 · tras unir Matemáticas a Física, «Matemáticas» ya no es un nombre de Física: ni se quita la Física de Luis ni se
   le cambia el profesor (antes, R7 de C-105 lo traducía a TODAS las clases de Física). */
caso({ id: 'K1', h: 'E', conv: [...UNIR_MAT, 'Quita Matemáticas'],
  espera: ({ r }) => (lineas(r).some((l) => /martes 10:00/.test(l)) ? `quitaría la Física de Luis: ${JSON.stringify(lineas(r))}` : r.propuesta ? `propone: ${JSON.stringify(lineas(r))}` : true) });
caso({ id: 'K2', h: 'E', conv: [...UNIR_MAT, 'Cambia el profesor de Matemáticas a Pedro', '#anadir'],
  espera: (res) => (fisicaE(est(res)).persona !== 'Luis' ? `cambia el profesor de Física: ${fisicaE(est(res)).persona}` : lineas(res.r).length ? `propone: ${JSON.stringify(lineas(res.r))}` : true) });
/* K3 · con «Que sigan aparte» hay dos Física: tampoco vale «Matemáticas» por ninguna de las dos en bloque. */
caso({ id: 'K3', h: 'E', conv: ['Renombra todas las de Matemáticas como Física', '#re:aparte', '#anadir', 'Quita Matemáticas'],
  espera: ({ r }) => (lineas(r).some((l) => /martes 10:00/.test(l)) ? `quitaría la Física de Luis: ${JSON.stringify(lineas(r))}` : true) });
/* K4 · R7 sigue valiendo cuando el nombre nuevo es exactamente lo renombrado, también en dos pasos (las clases se suman). */
caso({ id: 'K4', h: 'E', conv: ['Renombra todas las de Biología como Naturales', '#anadir', 'Quita Biología'],
  espera: esperaLineas(['− Naturales · martes 12:00–13:00']) });
caso({ id: 'K5', h: 'A', conv: ['Renombra la de Matemáticas del lunes como Álgebra', '#anadir', 'Renombra la de Matemáticas del miércoles como Álgebra', '#anadir',
  'Renombra la de Matemáticas del viernes como Álgebra', '#anadir', 'Quita Matemáticas'],
  espera: esperaLineas(['− Álgebra · lunes 08:00–09:00', '− Álgebra · miércoles 08:00–09:00', '− Álgebra · viernes 08:00–09:00']) });
/* K6 · la cadena del encargo C-107: renombrar, deshacer, renombrar con otro nombre, profesor, deshacer, unir, deshacer,
   unir otra vez, aula de la clase unida, deshacer. Mismos bloques, ninguna actividad duplicada ni perdida, cada dato
   donde debe, y lo que se guardaría coincide con el borrador. */
caso({ id: 'K6', h: 'E', conv: ['Renombra todas las de Biología como Ciencias', '#anadir', '#deshacer', 'Renombra todas las de Biología como Naturales', '#anadir',
  'Cambia el profesor de Naturales a Marta', '#anadir', '#deshacer', 'Renombra la de Química como Física', '#re:^unir', '#anadir', '#deshacer',
  'Renombra la de Química como Física', '#re:^unir', '#anadir', 'Cambia el aula de la del lunes de las 12 a la 1.4', '#anadir', '#deshacer'],
  espera: (res) => {
    const e = est(res);
    if (!mismo(e.bloques.map((b) => b.id), E.bloques.map((b) => b.id))) return 'cambian los bloques';
    if (!mismo(e.actividades.map((a) => a.id), E.actividades.map((a) => a.id))) return `cambian las actividades: ${e.actividades.map((a) => a.nombre).join(', ')}`;
    const bio = e.actividades.find((a) => a.id === actPorNombre(E, 'Biología')[0].id);
    if (bio.nombre !== 'Naturales' || (bio.persona || '') !== '' || bio.color !== 'verde') return `Biología/Naturales: ${bio.nombre} ${bio.persona} ${bio.color}`;
    const qui = E.bloques.find((b) => b.actividadId === actPorNombre(E, 'Química')[0].id);
    const quiAhora = e.bloques.find((b) => b.id === qui.id);
    if (quiAhora.actividadId !== actPorNombre(E, 'Física')[0].id) return 'la clase de Química no está unida a Física';
    if (quiAhora.ubicacion !== 'Lab') return `el aula de la clase unida es «${quiAhora.ubicacion}» (esperaba Lab: el cambio a 1.4 se deshizo)`;
    const quimica = e.actividades.find((a) => a.id === actPorNombre(E, 'Química')[0].id);
    if (quimica.nombre !== 'Química' || quimica.ubicacion !== 'Lab' || quimica.color !== 'amarillo') return 'la actividad Química (vacía) cambió';
    if (fisicaE(e).persona !== 'Luis' || fisicaE(e).color !== 'rojo') return 'Física cambió';
    const guardado = componerBorrador(E, res.ctx.borrador);
    if (!guardado || !mismo(guardado.actividades.map((a) => a.id), E.actividades.map((a) => a.id))) return 'lo que se guardaría duplica o pierde actividades';
    const gb = guardado.bloques.find((b) => b.id === qui.id);
    return gb && gb.actividadId === quiAhora.actividadId && gb.ubicacion === 'Lab' && guardado.actividades.find((a) => a.id === bio.id).nombre === 'Naturales'
      ? true : 'lo que se guardaría no coincide con el borrador';
  } });
/* K7 · un intervalo que pisa el aula («de las 12 a la 1.4») no se lleva la hora de la referencia. */
caso({ id: 'K7', h: 'E', conv: ['Cambia el aula de la del lunes de las 12 a la 1.4'], espera: esperaLineas([AU('Química', 'lunes', '12:00', '13:00', 'Lab', '1.4')]) });
/* K8–K10 · «la otra» nunca es la última de la que se habló: sin otra, se pregunta; tras deshacer, son las que no se tocaron. */
caso({ id: 'K8', h: 'E', conv: ['Renombra la de Física como Mecánica', '#anadir', 'Quita la otra'], espera: (res) => (res.r.propuesta ? `propone: ${JSON.stringify(lineas(res.r))}` : /no sé a qué clase/i.test(res.r.texto) ? true : `no pregunta cuál: ${res.r.texto}`) });
caso({ id: 'K9', h: 'E', conv: ['Renombra la de Física como Mecánica', '#anadir', '#deshacer', 'Quita la otra'], espera: (res) => (res.r.propuesta ? `propone: ${JSON.stringify(lineas(res.r))}` : /no sé a qué clase/i.test(res.r.texto) ? true : `no pregunta cuál: ${res.r.texto}`) });
caso({ id: 'K10', h: 'A', conv: ['Quita la de Matemáticas del lunes', '#anadir', '#deshacer', 'Quita la otra'],
  espera: esperaPregunta((r) => (etiquetas(r).some((x) => /lunes/.test(x)) ? `ofrece la misma: ${etiquetas(r).join(' | ')}` : etiquetas(r).filter((x) => /^Matemáticas/.test(x)).length === 2 ? true : `opciones: ${etiquetas(r).join(' | ')}`)) });
/* K11–K13 · tras Deshacer, una referencia que ya no existe pregunta; la que sigue existiendo (mismo bloque) se usa y se enseña. */
caso({ id: 'K11', h: 'E', conv: ['Pon Física el jueves de 9 a 10', '#anadir', '#deshacer', 'Quítala'], espera: (res) => (res.r.propuesta ? `propone: ${JSON.stringify(lineas(res.r))}` : true) });
caso({ id: 'K12', h: 'E', conv: ['Renombra la de Física como Mecánica', '#anadir', '#deshacer', 'Cámbiale el nombre a Dinámica'], espera: esperaLineas([R('Física', 'martes', '10:00', '11:00', 'Dinámica')]) });
caso({ id: 'K13', h: 'E', conv: ['Renombra la de Química como Física', '#re:^unir', '#anadir', '#deshacer', 'Cancelar', 'Renombra la de Química como Laboratorio', '#anadir'],
  espera: (res) => { const e = est(res); const q = e.actividades.find((a) => a.id === actPorNombre(E, 'Química')[0].id);
    return q.nombre === 'Laboratorio' && q.ubicacion === 'Lab' && actPorNombre(e, 'Física').length === 1 && fisicaE(e).persona === 'Luis' ? true : `Química: ${q.nombre}; Física: ${actPorNombre(e, 'Física').length}`; } });
/* K14 · una actividad vacía tras unir se puede volver a usar por su nombre (añadir), con sus datos. */
caso({ id: 'K14', h: 'E', conv: [...UNIR_MAT, 'Pon Matemáticas el jueves de 8 a 9', '#anadir'],
  espera: (res) => { const e = est(res); const mats = actPorNombre(e, 'Matemáticas');
    const nueva = e.bloques.find((b) => !E.bloques.some((x) => x.id === b.id));
    return mats.length === 1 && nueva && nueva.actividadId === mats[0].id && mats[0].persona === 'Ana Ruiz' ? true : `${mats.length} Matemáticas; bloque nuevo en ${nueva && nueva.actividadId}`; } });
/* K15 · con dos actividades «Física» (que siguen aparte), añadir una clase no va con una en silencio. C-107 lo avisaba
   («va con la primera»); C-108 (decisión de Josué) lo da la vuelta: se PREGUNTA con cuál, con una opción por actividad. */
caso({ id: 'K15', h: 'E', conv: ['Renombra todas las de Matemáticas como Física', '#re:aparte', '#anadir', 'Pon Física el jueves de 10 a 11'],
  espera: esperaPregunta((r) => (/Hay 2 actividades «Física»/.test(r.texto) && etiquetas(r).filter((x) => /^Física — /.test(x)).length === 2 ? true : `no pregunta con cuál: ${r.texto} [${etiquetas(r).join(' | ')}]`)) });

/* ══ 4 quinquies · C-108: actividades distintas con el mismo nombre (`docs/25` §10) ══════════════════════════ */
seccion('4 quinquies. C-108: actividades con el mismo nombre');
const idsF = (() => { const [x, y] = D.actividades.filter((a) => a.nombre === 'Física'); return x.persona === 'Luis' ? { luis: x.id, ana: y.id } : { luis: y.id, ana: x.id }; })();
const actD = (e, id) => e.actividades.find((a) => a.id === id) || null;
const datosAct = (a) => a && JSON.stringify({ n: a.nombre, p: a.persona, c: a.color, m: a.material, u: a.ubicacion, no: a.notas });
const intactaD = (e, id) => (datosAct(actD(e, id)) === datosAct(actD(D, id)) ? true : `la otra «Física» ha cambiado: ${datosAct(actD(e, id))}`);
const mismosBloques = (e, id) => mismo(e.bloques.filter((b) => b.actividadId === id).map((b) => JSON.stringify(b)), D.bloques.filter((b) => b.actividadId === id).map((b) => JSON.stringify(b))) ? true : `las clases de ${id} han cambiado`;
const preguntaFisica = (r) => (/Hay 2 actividades «Física»/.test(r.texto) && mismo(etiquetas(r).filter((x) => /^Física — /.test(x)), ['Física — lunes, 08:00 y 1 más', 'Física — martes, 10:00']) ? true : `pregunta mal: ${r.texto} [${etiquetas(r).join(' | ')}]`);
const PROF = 'Cambia el profesor de Física a Pedro';
/* L1 · el nombre solo no dice cuál: se pregunta, con una opción por actividad (día y hora de cada una). */
caso({ id: 'L1', h: 'D', conv: [PROF], espera: esperaPregunta(preguntaFisica) });
/* L2–L4 · elegir por botón o por escrito: cambia SOLO esa; la otra conserva profesor, color, material, aula, notas,
   identidad y sus clases byte a byte (las de la elegida solo cambian su marca `actualizadoEn`, como al editarla a mano). */
const soloLuisAPedro = (res) => { const e = est(res); const a = actD(e, idsF.luis);
  return a && a.persona === 'Pedro' && e.actividades.length === D.actividades.length ? y(() => intactaD(e, idsF.ana), () => mismosBloques(e, idsF.ana))(res) : `Física de Luis: ${datosAct(a)}`; };
caso({ id: 'L2', h: 'D', conv: [PROF, '#re:martes', '#anadir'], espera: soloLuisAPedro });
caso({ id: 'L3', h: 'D', conv: [PROF, 'la del martes', '#anadir'], espera: soloLuisAPedro });
caso({ id: 'L4', h: 'D', conv: [PROF, 'la del lunes', '#anadir'],
  espera: (res) => { const e = est(res); const a = actD(e, idsF.ana); return a && a.persona === 'Pedro' ? y(() => intactaD(e, idsF.luis), () => mismosBloques(e, idsF.luis))(res) : `Física de Ana: ${datosAct(a)}`; } });
caso({ id: 'L5', h: 'D', conv: [PROF, 'la primera', '#anadir'],
  espera: (res) => (actD(est(res), idsF.ana).persona === 'Pedro' && actD(est(res), idsF.luis).persona === 'Luis' ? true : 'la primera no es la del lunes') });
/* L6–L7 · una respuesta que no dice cuál vuelve a preguntar (dos veces seguidas), y luego se puede elegir. */
caso({ id: 'L6', h: 'D', conv: [PROF, 'la que sea'], espera: esperaPregunta(preguntaFisica) });
caso({ id: 'L7', h: 'D', conv: [PROF, 'la que sea', 'cualquiera', 'la del martes', '#anadir'], espera: soloLuisAPedro });
/* L8 · Cancelar: nada cambia y no queda nada pendiente. */
caso({ id: 'L8', h: 'D', conv: [PROF, '#re:cancelar'], espera: y(sinTocar, ({ r }) => (r.propuesta || (r.botones || []).length ? 'queda algo pendiente' : true)) });
/* L9 · Deshacer revierte exactamente la operación (el borrador vuelve a ser el de antes, byte a byte). */
caso({ id: 'L9', h: 'D', conv: [PROF, '#re:martes', '#anadir', '#deshacer'], espera: sinTocar });
/* L10 · cambiar el aula: se pregunta; elegida la del lunes, solo sus dos clases. */
caso({ id: 'L10', h: 'D', conv: ['Cambia el aula de Física a la 2.3'], espera: esperaPregunta(preguntaFisica) });
caso({ id: 'L11', h: 'D', conv: ['Cambia el aula de Física a la 2.3', '#re:lunes'],
  espera: esperaLineas([AU('Física', 'lunes', '08:00', '09:00', '—', '2.3'), AU('Física', 'miércoles', '08:00', '09:00', '—', '2.3')]) });
/* L12 · quitar: se pregunta; elegida la del martes, solo esa, y la otra sigue entera. */
caso({ id: 'L12', h: 'D', conv: ['Quita Física'], espera: esperaPregunta(preguntaFisica) });
caso({ id: 'L13', h: 'D', conv: ['Quita Física', '#re:martes', '#anadir'],
  espera: (res) => { const e = est(res); return !e.bloques.some((b) => b.actividadId === idsF.luis) && actD(e, idsF.luis) ? y(() => mismosBloques(e, idsF.ana), () => intactaD(e, idsF.ana))(res) : 'no quita solo la del martes'; } });
/* L14 · renombrar: no se renombran las dos; se pregunta cuál y cambia de nombre solo esa (mismo id). */
caso({ id: 'L14', h: 'D', conv: ['Cambia el nombre de Física a Ciencias'], espera: esperaPregunta() });
caso({ id: 'L15', h: 'D', conv: ['Cambia el nombre de Física a Ciencias', '#re:martes', '#anadir'],
  espera: (res) => { const e = est(res); const a = actD(e, idsF.luis); return a && a.nombre === 'Ciencias' ? y(() => intactaD(e, idsF.ana), () => mismosBloques(e, idsF.ana))(res) : `Física de Luis: ${datosAct(a)}`; } });
/* L16–L18 · cuando la orden ya dice cuál (día, hora o profesor), no se pregunta. */
caso({ id: 'L16', h: 'D', conv: ['Cambia el profesor de la Física del martes a Pedro'], espera: ({ r }) => (mismo(lineas(r), ['~ Física · profesor: Luis → Pedro']) && !esPregunta(r) ? true : `propone ${JSON.stringify(lineas(r))} (${r.texto.split('\n')[0]})`) });
caso({ id: 'L17', h: 'D', conv: ['Quita la Física del lunes a las 8'], espera: esperaLineas(['− Física · lunes 08:00–09:00']) });
caso({ id: 'L18', h: 'D', conv: ['Cambia el aula de la Física de Luis a la 3.1'], espera: esperaLineas([AU('Física', 'martes', '10:00', '11:00', '—', '3.1')]) });
/* L19 · con una sola «Física» no se pregunta nada (sin confirmaciones de más). */
caso({ id: 'L19', h: 'E', conv: [PROF], espera: ({ r }) => (lineas(r).length === 1 && !esPregunta(r) ? true : `propone ${JSON.stringify(lineas(r))} (${r.texto.split('\n')[0]})`) });
/* L20–L23 · añadir: se pregunta con cuál va; la clase nueva queda en la elegida (sin crear otra), por botón o por
   escrito («la de Luis»), y Deshacer lo devuelve todo. */
const PON = 'Pon Física el jueves de 10 a 11';
caso({ id: 'L20', h: 'D', conv: [PON], espera: esperaPregunta((r) => (/con cuál va/i.test(r.texto) ? preguntaFisica(r) : `no pregunta con cuál va: ${r.texto}`)) });
const nuevaEn = (id) => (res) => { const e = est(res); const nueva = e.bloques.find((b) => !D.bloques.some((x) => x.id === b.id));
  return nueva && nueva.actividadId === id && e.actividades.length === D.actividades.length ? y(() => intactaD(e, idsF.luis), () => intactaD(e, idsF.ana))(res) : `bloque nuevo en ${nueva && nueva.actividadId}; ${e.actividades.length} actividades`; };
caso({ id: 'L21', h: 'D', conv: [PON, '#re:lunes', '#anadir'], espera: nuevaEn(idsF.ana) });
caso({ id: 'L22', h: 'D', conv: [PON, 'la de Luis', '#anadir'], espera: nuevaEn(idsF.luis) });
caso({ id: 'L23', h: 'D', conv: [PON, '#re:martes', '#anadir', '#deshacer'], espera: sinTocar });
/* L24–L26 · unir a un nombre que tienen dos actividades: se pregunta a cuál (o que siga aparte); nunca la primera. */
caso({ id: 'L24', h: 'D', conv: ['Renombra Biología como Física'],
  espera: esperaPregunta((r) => (/a cuál la uno/i.test(r.texto) && etiquetas(r).some((x) => /aparte/.test(x)) ? preguntaFisica(r) : `no pregunta a cuál: ${r.texto} [${etiquetas(r).join(' | ')}]`)) });
const bloqueBio = E.bloques.find((b) => b.actividadId === actPorNombre(E, 'Biología')[0].id).id;
caso({ id: 'L25', h: 'D', conv: ['Renombra Biología como Física', '#re:martes', '#re:^unir', '#anadir'],
  espera: (res) => { const e = est(res); const b = e.bloques.find((x) => x.id === bloqueBio); return b && b.actividadId === idsF.luis ? y(() => intactaD(e, idsF.ana), () => mismosBloques(e, idsF.ana))(res) : `Biología unida a ${b && b.actividadId}`; } });
caso({ id: 'L26', h: 'D', conv: ['Renombra Biología como Física', '#re:aparte', '#anadir'],
  espera: (res) => { const e = est(res); const a = actDe(e, bloqueBio); return a && a.nombre === 'Física' && ![idsF.luis, idsF.ana].includes(a.id) && actPorNombre(e, 'Física').length === 3 ? y(() => intactaD(e, idsF.luis), () => intactaD(e, idsF.ana))(res) : `Biología: ${datosAct(a)}`; } });
/* L28–L29 · Deshacer revierte exactamente la unión elegida y el quitar elegido. */
caso({ id: 'L28', h: 'D', conv: ['Renombra Biología como Física', '#re:martes', '#re:^unir', '#anadir', '#deshacer'], espera: sinTocar });
caso({ id: 'L29', h: 'D', conv: ['Quita Física', '#re:lunes', '#anadir', '#deshacer'], espera: sinTocar });
/* L30 · «esa asignatura» después de elegir una: solo esa clase, nunca las de la otra «Física». */
caso({ id: 'L30', h: 'D', conv: ['Cambia el profesor de la Física del martes a Pedro', '#anadir', 'Quita esa asignatura'], espera: esperaLineas(['− Física · martes 10:00–11:00']) });
/* L31 · «todas» dicho por Josué sí son todas (no es elegir en silencio): las tres clases de las dos actividades. */
caso({ id: 'L31', h: 'D', conv: ['Quita todas las de Física'], espera: esperaLineas(['− Física · lunes 08:00–09:00', '− Física · martes 10:00–11:00', '− Física · miércoles 08:00–09:00']) });
/* L32 · dos nombres repetidos a la vez: se pregunta clase a clase (nunca todas). */
caso({ id: 'L32', h: 'DD', conv: ['Quita Física y Biología'], espera: esperaPregunta() });
/* L33 · una respuesta escrita que encaja en las dos («la de por la mañana») vuelve a preguntar. */
caso({ id: 'L33', h: 'D', conv: [PROF, 'la de por la mañana'], espera: esperaPregunta(preguntaFisica) });
/* L27 · tras elegir una, «el aula de esa» sigue con ESA (no con las dos). («Cámbiale el aula a la 4.4» no se entiende ni con una
   sola Física: es anterior a C-108 y se anota en `docs/25` §10.) */
caso({ id: 'L27', h: 'D', conv: [PROF, '#re:martes', '#anadir', 'Cambia el aula de esa a la 4.4'], espera: esperaLineas([AU('Física', 'martes', '10:00', '11:00', '—', '4.4')]) });

/* ══ 5 · Reservados ════════════════════════════════════════════════════════════════════════════════════════ */
if (RESERVADOS) {
  seccion('5. Reservados: casos nuevos, escritos al principio y sin mirar hasta el final');
  const g = 'Z';
  caso({ id: 'Z1', grupo: g, conv: ['Ponle veinte minutos más a Historia'], espera: esperaLineas([M('Historia', 'jueves', '18:00', '19:00', 'jueves', '18:00', '19:20')]) });
  caso({ id: 'Z2', grupo: g, conv: ['Cambia el nombre de las dos de Inglés a Alemán'], espera: esperaLineas([R('Inglés', 'martes', '18:00', '19:00', 'Alemán'), R('Inglés', 'miércoles', '18:00', '19:00', 'Alemán')]) });
  caso({ id: 'Z3', grupo: g, conv: ['El aula de Inglés ahora es la 0.4'], espera: esperaLineas([AU('Inglés', 'martes', '18:00', '19:00', '2.3', '0.4'), AU('Inglés', 'miércoles', '18:00', '19:00', '2.3', '0.4')]) });
  caso({ id: 'Z4', grupo: g, conv: ['Quítale un cuarto de hora a Física'], espera: esperaLineas([M('Física', 'martes', '10:00', '11:00', 'martes', '10:00', '10:45')]) });
  caso({ id: 'Z5', grupo: g, conv: ['Cámbiale el nombre a Robótica', 'a la del jueves'], espera: esperaLineas([R('Historia', 'jueves', '18:00', '19:00', 'Robótica')]) });
  caso({ id: 'Z6', grupo: g, conv: ['Cámbiale el nombre a Robótica', 'Cancela', 'a la del jueves'], espera: ({ r }) => (lineas(r).some((l) => /Robótica/.test(l)) ? `aplica un nombre cancelado: ${JSON.stringify(lineas(r))}` : true) });
  caso({ id: 'Z7', grupo: g, h: 'E', conv: ['Renombra Física como Matemáticas'], espera: esperaPregunta((r) => (/Luis/.test(r.texto) ? true : `no enseña lo que se perdería: ${r.texto}`)) });
  caso({ id: 'Z8', grupo: g, h: 'E', conv: ['Renombra Física como Matemáticas', '#re:cancelar'], espera: sinTocar });
  caso({ id: 'Z9', grupo: g, conv: ['Quita las cuatro de Matemáticas'], espera: esperaPregunta() });
  caso({ id: 'Z10', grupo: g, conv: ['Mueve las tres de Matemáticas a las diez'], espera: esperaLineas(['lunes', 'miércoles', 'viernes'].map((d) => M('Matemáticas', d, '08:00', '09:00', d, '10:00', '11:00'))) });
  caso({ id: 'Z11', grupo: g, conv: ['Cambia el nombre de las de las seis del miércoles a Taller'], espera: esperaLineas([R('Inglés', 'miércoles', '18:00', '19:00', 'Taller')]) });
  caso({ id: 'Z12', grupo: g, conv: ['Ponle media hora menos a Fútbol'], espera: esperaLineas(['lunes', 'sábado', 'domingo'].map((d) => M('Fútbol', d, '18:00', '19:00', d, '18:00', '18:30'))) });
  caso({ id: 'Z13', grupo: g, conv: ['Cámbiale el nombre a Debate', 'A la del viernes'], espera: esperaPregunta((r) => (etiquetas(r).some((x) => /todas|s[ií],/i.test(x)) || /distint/i.test(r.texto) ? `una se toma como todas: ${etiquetas(r).join(' | ')}` : true)) });
  caso({ id: 'Z14', grupo: g, conv: ['Renombra Historia como Música', '#re:aparte|lo suyo', '#anadir'],
    espera: (res) => { const e = est(res); const h = bloqueDe(A, 'Historia'); const a = actDe(e, h.id); const color0 = A.actividades.find((x) => x.id === h.actividadId).color;
      return a && a.id === h.actividadId && a.nombre === 'Música' && a.color === color0 && actPorNombre(e, 'Música').length === 2 ? true : `${JSON.stringify(a && { id: a.id, n: a.nombre, c: a.color })}`; } });
  caso({ id: 'Z15', grupo: g, conv: ['Cambia el aula de Música a la 1.10'], espera: esperaLineas([AU('Música', 'viernes', '18:00', '19:00', '—', '1.10')]) });
  caso({ id: 'Z16', grupo: g, conv: ['Cambia el nombre de Música a Libre'], espera: esperaLineas([R('Música', 'viernes', '18:00', '19:00', 'Libre')]) });
  caso({ id: 'Z17', grupo: g, conv: ['cambia el nombre de las tres de matematicas a algebra'], espera: ({ r }) => (lineas(r).length === 3 && lineas(r).every((l) => /se llama [AÁ]lgebra$/.test(l)) ? true : `propone ${JSON.stringify(lineas(r))} (${r.texto.split('\n')[0]})`) });
  caso({ id: 'Z18', grupo: g, conv: ['Renombra todas las de Fútbol como Pádel', '#anadir', 'Ponle media hora más a Pádel'], espera: esperaLineas(['lunes', 'sábado', 'domingo'].map((d) => M('Pádel', d, '18:00', '19:00', d, '18:00', '19:30'))) });
  caso({ id: 'Z19', grupo: g, conv: ['Ponle media hora más a Inglés', '#anadir', '#deshacer'], espera: sinTocar });
  caso({ id: 'Z20', grupo: g, conv: ['Renombra Historia como Debate'], espera: esperaLineas([R('Historia', 'jueves', '18:00', '19:00', 'Debate')]) });
  caso({ id: 'Z21', grupo: g, conv: ['Quítale una hora a Música'], espera: ({ r }) => (lineas(r).some((l) => l.startsWith('−')) ? `propone quitar: ${JSON.stringify(lineas(r))}` : true) });
  caso({ id: 'Z22', grupo: g, h: 'E', conv: ['Cambia el nombre de las del martes a Ciencias', '#re:cancelar'], espera: sinTocar });
}

/* ══ Resumen ════════════════════════════════════════════════════════════════════════════════════════════════ */
seccion('Por grupos');
for (const [k, v] of Object.entries(marcador)) console.log(`  ${k}: ${v.bien}/${v.total}`);

/* DA-09 / C-103: por reglas, sin IA ni llamadas fuera (los mismos archivos que C-105). */
seccion('Sin IA ni llamadas externas (DA-09)');
for (const f of ['asistenteHorario.js', 'asistenteEntender.js', 'asistentePlan.js', 'asistenteLenguaje.js', 'borradorHorario.js']) {
  const src = readFileSync(new URL(`../src/lib/${f}`, import.meta.url), 'utf8');
  ok(!/\bfetch\s*\(|XMLHttpRequest|api\/ask-ai|anthropic|openai|import\(\s*['"]http/i.test(src), `${f}: sin llamadas de red ni IA`);
}

console.log(`\n${n - fallos}/${n} comprobaciones`);
if (fallos && !SIN_FALLAR) process.exit(1);
