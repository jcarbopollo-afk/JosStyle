// ============================================================================
// HORARIOS · FASE 3 · PASO 1 — LA CAPA DE LECTURA DE «MIS HORARIOS»
//
// `src/lib/estadosHorario.js`: el estado de un horario, qué horarios cuentan en
// la agenda, los grupos de Mis horarios y las acciones de cada estado. Todo
// derivado de lo que ya se guarda (`activo`, `archivado`, `desde`, `hasta`), sin
// escribir nada (`docs/claude/horarios-fase3-paso0b-decisiones-y-orden-2026-11-28.md`
// §6, `docs/03` C-92, `docs/19` §2.3 y §3.1, `docs/20` §7.1–§7.3).
//
// 🚨 La regla de fondo: el estado y la agenda NO pueden discrepar. Por eso se
// compara contra el motor de verdad (`horarioVigente` y `resolverDia`), en un
// banco de casos y día a día durante dos años.
// ============================================================================

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ESTADOS_HORARIO, estadoDeHorario, horariosQueCuentan, GRUPOS_MIS_HORARIOS, gruposDeMisHorarios,
  ACCIONES_MIS_HORARIOS, accionesDeEstado, GRUPOS_DEL_MENU, repartoDelMenu,
} from '../src/lib/estadosHorario.js';
import { horarioVigente, resolverDia, normalizarHorarioTop, normalizarHorarioObj } from '../src/lib/horario.js';
import { misHorarios } from '../src/lib/misHorarios.js';
import { addDays } from '../src/lib/helpers.js';

let n = 0; let fallos = 0;
const ok = (c, m) => { n += 1; if (c) console.log(`  ✓ ${m}`); else { fallos += 1; console.log(`  ✗ ${m}`); } };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), `${m} — esperado ${JSON.stringify(b)}, salió ${JSON.stringify(a)}`);

const RAIZ = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const leer = (rel) => readFileSync(join(RAIZ, rel), 'utf8');
const sinComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const congelarHondo = (v) => { if (v && typeof v === 'object') { Object.values(v).forEach(congelarHondo); Object.freeze(v); } return v; };
const id = (e) => (e ? e.id : null);

/* Un horario con una clase de 8 a 9 todos los días de la semana: así, si cuenta
   un día, `resolverDia` devuelve al menos un evento suyo ese día, y si no
   cuenta, ninguno. Es lo que permite comparar las dos respuestas sin trampas. */
const DIAS = [1, 2, 3, 4, 5, 6, 7];
const horarioCompleto = (hid, extra = {}) => ({ id: hid, nombre: `H ${hid}`, columnas: DIAS.map((d) => ({ id: `${hid}-c${d}`, dia: d })), ...extra });
const clasesDe = (hid) => DIAS.map((d) => ({ id: `${hid}-b${d}`, horarioId: hid, columnaId: `${hid}-c${d}`, inicio: '08:00', fin: '09:00', titulo: `Clase ${hid}` }));

/* ═════════════════════════════════════════════════════════════════════════ */
console.log('\n── 1. Los estados (docs/20 §7.2, derivados de docs/19 §2.3) ──');
{
  const hoy = '2026-11-28';
  const a = estadoDeHorario({ id: 'a', nombre: 'Instituto', activo: true, archivado: false }, hoy);
  eq(id(a), 'activo', 'activo sin fechas → activo');
  eq([a.rotulo, a.icono, a.grupo, a.frase, a.vigencia], ['Activo', '●', 'activos', 'Sale en tu agenda y en Hoy.', ''],
    'su rótulo, su símbolo aparte, su grupo y la frase de docs/20 §7.2 (sin fechas, sin vigencia)');

  const dentro = estadoDeHorario({ id: 'b', activo: true, desde: '2026-09-15', hasta: '2027-06-23' }, hoy);
  eq(id(dentro), 'activo', 'activo dentro de su vigencia → activo');
  eq(dentro.vigencia, 'del 15 de septiembre al 23 de junio', '…y dice sus fechas como docs/20 §7.2 («del 15 de septiembre al 23 de junio»)');
  eq(estadoDeHorario({ id: 'c', hasta: '2027-06-23' }, hoy).vigencia, 'Hasta el 23 de junio', 'solo con final: «Hasta el 23 de junio» (la tarjeta de §7.1)');
  eq(estadoDeHorario({ id: 'c', desde: '2026-09-15' }, hoy).vigencia, 'Desde el 15 de septiembre', 'solo con principio: «Desde el 15 de septiembre»');

  const pronto = estadoDeHorario({ id: 'd', activo: true, desde: '2026-12-15' }, hoy);
  eq(id(pronto), 'activo_no_vigente', 'activo con «desde» futuro → todavía no vigente');
  eq([pronto.rotulo, pronto.icono, pronto.grupo, pronto.frase], ['Empieza el 15 de diciembre', '◔', 'activos', 'Está activo, pero no sale hasta esa fecha.'],
    '…«Empieza el 15 de diciembre», en el grupo de los activos, con su frase');
  eq(pronto.vigencia, '', '…y la vigencia no se repite: el rótulo ya dice la fecha');

  const fin = estadoDeHorario({ id: 'e', activo: true, desde: '2025-09-15', hasta: '2026-06-23' }, hoy);
  eq(id(fin), 'activo_caducado', 'activo con «hasta» pasado → caducado');
  eq([fin.rotulo, fin.icono, fin.grupo, fin.frase], ['Terminó el 23 de junio', '◑', 'activos', 'Ya no sale en tu agenda. Archívalo si no lo vas a usar.'],
    '…«Terminó el 23 de junio», en los activos, con su frase');

  eq(id(estadoDeHorario({ id: 'f', desde: '2026-11-28', hasta: '2026-11-28' }, '2026-11-28')), 'activo', 'el primer y el último día de la vigencia (el mismo) cuentan como activo');
  eq(id(estadoDeHorario({ id: 'f', desde: '2026-11-28' }, '2026-11-27')), 'activo_no_vigente', 'el día antes de «desde», todavía no');
  eq(id(estadoDeHorario({ id: 'f', hasta: '2026-11-28' }, '2026-11-29')), 'activo_caducado', 'el día después de «hasta», ya no');

  const des = estadoDeHorario({ id: 'g', activo: false, archivado: false, desde: '2026-01-01' }, hoy);
  eq([id(des), des.rotulo, des.icono, des.grupo, des.frase], ['desactivado', 'Desactivado', '○', 'desactivados', 'Se guarda entero, pero no sale en tu agenda.'],
    'desactivado → «Desactivado», en su grupo, aunque tenga fechas vigentes');
  const arch = estadoDeHorario({ id: 'h', activo: false, archivado: true }, hoy);
  eq([id(arch), arch.rotulo, arch.icono, arch.grupo, arch.frase], ['archivado', 'Archivado', '▣', 'archivados', 'Guardado como recuerdo de otro curso.'],
    'archivado → «Archivado», en su grupo');
  eq(id(estadoDeHorario({ id: 'i', activo: true, archivado: true }, hoy)), 'archivado',
    '⚠️ activo y archivado a la vez → archivado (horarioVigente tampoco lo cuenta)');
  eq(id(estadoDeHorario({ id: 'j', nombre: 'Antiguo' }, hoy)), 'activo', 'sin «activo» (lo guardado antes de HT F4) → activo, como el normalizador');
  eq(id(estadoDeHorario({ id: 'k', activo: 0 }, hoy)), 'activo', '«activo: 0» no es «false»: el motor lo trata como activo, y aquí también');

  eq(ESTADOS_HORARIO.map((e) => e.id), ['activo', 'activo_no_vigente', 'activo_caducado', 'desactivado', 'archivado'],
    'los cinco estados del encargo, sin «eliminado» (la papelera está aplazada, C-92)');
  ok(ESTADOS_HORARIO.every((e) => GRUPOS_MIS_HORARIOS.some((g) => g.id === e.grupo)), 'cada estado va a un grupo que existe');
  ok(Object.isFrozen(ESTADOS_HORARIO) && ESTADOS_HORARIO.every(Object.isFrozen), 'la lista de estados no se puede cambiar desde fuera');
}

/* ═════════════════════════════════════════════════════════════════════════ */
console.log('\n── 2. Datos raros: ni se lanza ni se inventa ──');
{
  const hoy = '2026-11-28';
  for (const raro of [null, undefined, 0, 7, 'Instituto', [], [{ id: 'x' }], true]) {
    eq(estadoDeHorario(raro, hoy), null, `un horario que no es un objeto (${JSON.stringify(raro) ?? 'undefined'}) → null`);
  }
  eq(id(estadoDeHorario({}, hoy)), 'activo', 'un objeto vacío es un horario sin datos: activo sin fechas, como lo lee el motor');
  for (const f of ['', null, undefined, 0, 'hoy', '2026-11-31', '2026-13-01', '2026-02-29', '28/11/2026', '2026-1-1', 20261128]) {
    eq(estadoDeHorario({ id: 'a' }, f), null, `una fecha que no es un día que existe (${JSON.stringify(f) ?? 'undefined'}) → null, no se inventa hoy`);
  }
  eq(id(estadoDeHorario({ id: 'a' }, '2028-02-29')), 'activo', 'el 29 de febrero de un bisiesto sí es un día');

  // `desde` y `hasta` vacíos, nulos o mal escritos: sin fecha, igual que el motor (la `fechaValida` de horario.js).
  for (const mal of ['', null, undefined, 'ayer', '15/09/2026', 20260915, {}, []]) {
    eq(id(estadoDeHorario({ id: 'a', desde: mal, hasta: mal }, hoy)), 'activo', `«desde»/«hasta» = ${JSON.stringify(mal) ?? 'undefined'} → sin fecha: activo`);
  }
  // ⚠️ Un día que no existe pero tiene la forma («2026-13-40»): el motor lo compara como texto y aquí también.
  const imposible = { id: 'a', desde: '2026-13-40' };
  eq(id(estadoDeHorario(imposible, hoy)), horarioVigente(imposible, hoy) ? 'activo' : 'activo_no_vigente',
    '«desde: 2026-13-40» sigue la misma regla que horarioVigente (no se le da otra)');
  eq(estadoDeHorario(imposible, hoy).rotulo, 'Empieza el 2026-13-40', '…y no se compone un día inventado: se enseña tal cual está guardado');

  // `hasta` anterior a `desde`: nunca vigente, como en el motor. No hay un sexto estado.
  const alReves = { id: 'a', desde: '2026-12-01', hasta: '2026-11-01' };
  eq(id(estadoDeHorario(alReves, '2026-10-15')), 'activo_no_vigente', '«hasta» < «desde», antes de «desde» → «Empieza el…»');
  eq(id(estadoDeHorario(alReves, '2026-11-15')), 'activo_no_vigente', '…entre los dos, también antes de «desde»');
  eq(id(estadoDeHorario(alReves, '2026-12-15')), 'activo_caducado', '…después de «desde» → «Terminó el…»');
  ok(['2026-10-15', '2026-11-15', '2026-12-15'].every((f) => !horarioVigente(alReves, f)), '…y el motor no lo cuenta ningún día');

  // Un estado guardado raro: la lista de horarios no es una lista, o trae cosas que no son horarios.
  for (const e of [null, undefined, {}, { horarios: null }, { horarios: 'x' }, { horarios: {} }, [], 'x']) {
    eq(horariosQueCuentan(e, hoy), [], `horariosQueCuentan con un estado sin lista (${JSON.stringify(e) ?? 'undefined'}) → []`);
    const g = gruposDeMisHorarios(e, hoy);
    eq([g.total, g.vacio, g.resumen], [0, true, ''], '…y gruposDeMisHorarios da cero, vacío y sin resumen');
  }
  const sucio = { horarios: [null, 3, 'h', [], { id: 'ok', nombre: 'Bueno' }, undefined] };
  eq(horariosQueCuentan(sucio, hoy).map((h) => h.id), ['ok'], 'las entradas que no son horarios no cuentan');
  eq(gruposDeMisHorarios(sucio, hoy).total, 1, '…ni salen en los grupos');
  eq(horariosQueCuentan({ horarios: [{ id: 'a' }] }, '2026-02-30'), [], 'horariosQueCuentan con una fecha que no existe → []');
  eq(gruposDeMisHorarios({ horarios: [{ id: 'a' }] }, 'mañana'), null, 'gruposDeMisHorarios con una fecha que no existe → null');

  // `null` no es cero.
  const sinId = gruposDeMisHorarios({ horarios: [{ nombre: 'Sin id' }] }, hoy);
  eq(sinId.grupos[0].horarios[0].id, null, 'un horario guardado sin id sale con id null, no con uno aleatorio');
  eq(sinId.grupos[0].horarios[0].nombre, 'Sin id', '…y con su nombre');
  eq(gruposDeMisHorarios({ horarios: [{ id: 'a', nombre: '' }] }, hoy).grupos[0].horarios[0].nombre, normalizarHorarioObj({ nombre: '' }).nombre,
    'sin nombre, el que le pone el normalizador (el de su tipo: «Personalizado» si no tiene), como en el resto de Horarios');
}

/* ═════════════════════════════════════════════════════════════════════════ */
console.log('\n── 3. Las fechas, en local y como parámetro ──');
{
  const fuente = sinComentarios(leer('src/lib/estadosHorario.js'));
  ok(!/new Date\s*\(|Date\.now\s*\(|todayISO\s*\(/.test(fuente), 'el archivo no pregunta la hora a nadie: la fecha llega siempre como parámetro');
  // Los dos cambios de hora de 2026 en España (29 de marzo y 25 de octubre): los estados no se mueven.
  for (const cambio of ['2026-03-29', '2026-10-25']) {
    const h = { id: 'a', desde: cambio, hasta: cambio };
    eq([addDays(cambio, -1), cambio, addDays(cambio, 1)].map((f) => id(estadoDeHorario(h, f))),
      ['activo_no_vigente', 'activo', 'activo_caducado'], `alrededor del cambio de hora del ${cambio}: antes, ese día y después`);
  }
  eq(id(estadoDeHorario({ id: 'a', hasta: '2026-12-31' }, '2027-01-01')), 'activo_caducado', 'el cambio de año');
  ok(process.env.TZ === undefined || typeof process.env.TZ === 'string', `zona horaria de esta ejecución: ${process.env.TZ || '(la del sistema)'}`);
}

/* ═════════════════════════════════════════════════════════════════════════ */
console.log('\n── 4. Una sola fuente: el estado y la agenda dicen lo mismo que el motor ──');
{
  const horarios = [
    horarioCompleto('siempre'),
    horarioCompleto('curso', { desde: '2026-09-15', hasta: '2027-06-23' }),
    horarioCompleto('empieza', { desde: '2027-03-01' }),
    horarioCompleto('acabo', { hasta: '2026-07-31' }),
    horarioCompleto('apagado', { activo: false, archivado: false }),
    horarioCompleto('guardado', { activo: false, archivado: true }),
    horarioCompleto('raro', { activo: true, archivado: true }),
    horarioCompleto('dia', { desde: '2026-10-25', hasta: '2026-10-25' }),
    horarioCompleto('alreves', { desde: '2027-01-10', hasta: '2026-12-10' }),
    horarioCompleto('imposible', { desde: '2026-13-40' }),
    horarioCompleto('antiguo', { activo: undefined, archivado: undefined }),
  ];
  const estado = { horarios, bloques: horarios.flatMap((h) => clasesDe(h.id)), actividades: [], excepciones: [] };
  const normal = normalizarHorarioTop(estado);
  ok(normal.bloques.length === horarios.length * 7, `el banco pasa por el normalizador sin perder clases (${normal.bloques.length})`);

  let dias = 0; let igualesAgenda = 0; let igualesVigente = 0; let casos = 0;
  const distintosAgenda = []; const distintosVigente = [];
  for (let f = '2026-01-01'; f <= '2027-12-31'; f = addDays(f, 1)) {
    dias += 1;
    const cuentan = horariosQueCuentan(estado, f).map((h) => h.id).sort();
    const conClases = [...new Set(resolverDia(estado, f).map((ev) => ev.horarioId))].sort();
    if (JSON.stringify(cuentan) === JSON.stringify(conClases)) igualesAgenda += 1; else distintosAgenda.push(f);
    for (const h of horarios) {
      casos += 1;
      if ((id(estadoDeHorario(h, f)) === 'activo') === horarioVigente(h, f)) igualesVigente += 1; else distintosVigente.push(`${h.id}@${f}`);
    }
  }
  ok(dias === 730 && igualesAgenda === dias,
    `🚨 los ${dias} días de 2026 y 2027: horariosQueCuentan da exactamente los horarios con clases en resolverDia${distintosAgenda.length ? ` — distintos: ${distintosAgenda.slice(0, 5).join(', ')}` : ''}`);
  ok(igualesVigente === casos,
    `🚨 en los ${casos} casos (horario × día), estado «activo» ⇔ horarioVigente${distintosVigente.length ? ` — distintos: ${distintosVigente.slice(0, 5).join(', ')}` : ''}`);

  // Lo que cuenta, en su orden guardado y con el objeto guardado (no una copia normalizada con otro id).
  const f = '2026-11-28';
  eq(horariosQueCuentan(estado, f).map((h) => h.id), ['siempre', 'curso', 'antiguo'], `el ${f} cuentan los tres que el motor suma, en el orden guardado`);
  ok(!horariosQueCuentan(estado, f).some((h) => h.id === 'imposible') && !horarioVigente(horarios.find((h) => h.id === 'imposible'), f),
    '⚠️ «desde: 2026-13-40» se compara como texto (es posterior a 2026-11-28): no cuenta, ni aquí ni en el motor');
  ok(horariosQueCuentan(estado, f)[0] === horarios[0], '…y son los mismos objetos guardados');
  // Un día libre no cambia qué horarios CUENTAN: vacía el día, que es otra pregunta (la de resolverDia).
  const conLibre = { ...estado, excepciones: [{ id: 'x', fecha: f, tipo: 'dia_libre' }] };
  eq(resolverDia(conLibre, f).length, 0, 'con un día libre de todos, ese día no hay clases…');
  eq(horariosQueCuentan(conLibre, f).length, 3, '…pero los horarios siguen contando (su estado no cambia por un festivo)');
}

/* ═════════════════════════════════════════════════════════════════════════ */
console.log('\n── 5. Los grupos de Mis horarios (docs/20 §7.1) ──');
{
  const hoy = '2026-11-28';
  const estado = {
    horarios: [
      { id: 'ins', nombre: 'Instituto', activo: true, desde: '2026-09-15', hasta: '2027-06-23' },
      { id: 'con', nombre: 'Conservatorio', activo: true },
      { id: 'ver', nombre: 'Verano', activo: true, desde: '2027-07-01' },
      { id: 'vac', nombre: 'Vacaciones', activo: false, archivado: false },
      { id: 'c24', nombre: 'Curso 24/25', activo: false, archivado: true },
      { id: 'pas', nombre: 'Curso pasado', activo: true, hasta: '2026-06-23' },
    ],
  };
  const g = gruposDeMisHorarios(estado, hoy);
  eq(g.grupos.map((x) => x.id), ['activos', 'desactivados', 'archivados'], 'los tres grupos, en el orden de §7.1');
  eq(g.grupos.map((x) => x.titulo), ['Activos', 'Desactivados', 'Archivados'], '…con sus títulos');
  eq(g.grupos[0].horarios.map((h) => h.id), ['ins', 'con', 'ver', 'pas'], 'Activos: también los que aún no empiezan y los ya terminados, en el orden guardado');
  eq(g.grupos[0].horarios.map((h) => h.estado.id), ['activo', 'activo', 'activo_no_vigente', 'activo_caducado'], '…cada uno con su estado');
  eq(g.grupos[1].horarios.map((h) => h.id), ['vac'], '🐛 Desactivados: el horario desactivado SÍ sale');
  eq(g.grupos[2].horarios.map((h) => h.id), ['c24'], 'Archivados');
  eq(g.grupos.map((x) => x.total), [4, 1, 1], 'los recuentos de cada grupo');
  ok(g.total === estado.horarios.length && g.grupos.reduce((s, x) => s + x.total, 0) === g.total, 'la suma de los grupos es el número de horarios');
  const ids = g.grupos.flatMap((x) => x.horarios.map((h) => h.id));
  ok(new Set(ids).size === ids.length, 'ningún horario sale en dos grupos');
  eq([g.activos, g.resumen, g.vacio], [4, '4 activos', false], 'el resumen de la cabecera y del hub: «4 activos»');
  eq(gruposDeMisHorarios({ horarios: [{ id: 'a' }] }, hoy).resumen, '1 activo', 'en singular: «1 activo»');
  eq(gruposDeMisHorarios({ horarios: [{ id: 'a', activo: false }] }, hoy).resumen, '', 'sin ninguno activo no se inventa una frase: ""');
  eq(gruposDeMisHorarios({ horarios: [] }, hoy), { grupos: GRUPOS_MIS_HORARIOS.map((x) => ({ id: x.id, titulo: x.titulo, horarios: [], total: 0 })), total: 0, activos: 0, resumen: '', vacio: true },
    'sin horarios: los tres grupos vacíos y «vacio»');
  eq(gruposDeMisHorarios(estado, hoy), gruposDeMisHorarios(estado, hoy), 'dos llamadas seguidas dicen lo mismo');

  // 🔁 El control: la función de hoy (E3 F5) NO enseña al desactivado. Esa prueba no se borra: documenta por qué existe ésta.
  const hoyE3 = misHorarios(estado);
  const enE3 = [...hoyE3.activos, ...hoyE3.archivados].map((h) => h.id);
  ok(!enE3.includes('vac'), '🔁 control: misHorarios() de E3 F5 no enseña el desactivado (por eso existe esta capa; misHorarios no se toca)');

  // Los textos que se ven no usan las palabras que el diseño prohíbe (docs/20 §1.6 y §16.2-5).
  const textos = JSON.stringify([g, ESTADOS_HORARIO, Object.values(ACCIONES_MIS_HORARIOS).map((a) => a.label)]);
  ok(!/activo: ?false|columna|choque|conflicto|\bIA\b|Ponerlo igualmente/i.test(textos), 'ningún texto dice «activo: false», «columna», «choque», «conflicto», «IA» ni «Ponerlo igualmente»');
}

/* ═════════════════════════════════════════════════════════════════════════ */
console.log('\n── 6. Las acciones de cada estado (docs/20 §7.3, sin lo excluido) ──');
{
  const etiquetas = (x) => ({ principal: x.principal.label, menu: x.menu.map((a) => a.label) });
  // Lo de docs/20 §7.3, quitando: «Ver solo este» (no existe todavía), «Exportar» (Fase 4) y la papelera (C-92).
  // 🔄 C-100 (2026-12-10) — el `⋯` va en el orden de sus grupos: nombre y fechas, duplicar · versiones · desactivar,
  // archivar · eliminar (antes: Cambiar nombre y fechas, Desactivar, Duplicar, Guardar…, Versiones…, Archivar, Eliminar).
  const ACTIVO = { principal: 'Editar', menu: ['Cambiar nombre y fechas', 'Duplicar', 'Guardar una versión', 'Versiones anteriores', 'Desactivar', 'Archivar', 'Eliminar'] };
  eq(etiquetas(accionesDeEstado('activo')), ACTIVO, 'Activo: «Editar» y el ⋯ de §7.3');
  eq(etiquetas(accionesDeEstado('activo_no_vigente')), ACTIVO, 'Activo todavía no vigente: las mismas (§7.3 solo distingue «Activo»)');
  eq(etiquetas(accionesDeEstado('activo_caducado')), ACTIVO, 'Activo ya caducado: las mismas');
  eq(etiquetas(accionesDeEstado('desactivado')),
    { principal: 'Activar', menu: ['Editar', 'Cambiar nombre y fechas', 'Duplicar', 'Guardar una versión', 'Versiones anteriores', 'Archivar', 'Eliminar'] },
    'Desactivado: «Activar» como principal, y «Editar» en el ⋯');
  // 🔄 C-100 — en el orden de los grupos: duplicar, versiones (antes: versiones, duplicar).
  eq(etiquetas(accionesDeEstado('archivado')), { principal: 'Recuperar', menu: ['Duplicar', 'Versiones anteriores', 'Eliminar'] },
    'Archivado: «Recuperar», y duplicar, sus versiones y eliminar');
  ok(accionesDeEstado('archivado').menu.find((a) => a.id === 'versiones_anteriores').soloVer === true && !accionesDeEstado('activo').menu.some((a) => a.soloVer),
    '…las versiones de un archivado son solo para ver (docs/19 §6.5); las de un activo, no');
  ok(!accionesDeEstado('archivado').menu.some((a) => ['editar', 'desactivar', 'activar', 'guardar_version'].includes(a.id)),
    'un archivado no ofrece Editar, Desactivar, Activar ni Guardar una versión');
  ok(!accionesDeEstado('activo').menu.some((a) => a.id === 'activar') && !accionesDeEstado('desactivado').menu.some((a) => a.id === 'desactivar'),
    'un activo no ofrece Activar, ni un desactivado Desactivar');

  const todas = ['activo', 'activo_no_vigente', 'activo_caducado', 'desactivado', 'archivado'].flatMap((e) => {
    const x = accionesDeEstado(e); return [x.principal, ...x.menu];
  });
  ok(!todas.some((a) => /papelera|eliminados|restaurar|exportar|ver solo este|seguir|borrador/i.test(`${a.id} ${a.label}`)),
    '🚨 ninguna acción de papelera, restaurar, exportar, «Ver solo este» ni borradores');
  const eliminar = todas.filter((a) => a.id === 'eliminar');
  ok(eliminar.length === 5 && eliminar.every((a) => a.destructiva === true && a.permanente === true),
    '«Eliminar» es el de hoy en todos los estados: destructivo y permanente (no promete recuperarlo)');
  ok(todas.filter((a) => a.destructiva).every((a) => a.id === 'eliminar'), 'la única destructiva es Eliminar');
  ok(['activo', 'activo_no_vigente', 'activo_caducado', 'desactivado', 'archivado'].every((e) => {
    const x = accionesDeEstado(e); const ids = [x.principal.id, ...x.menu.map((a) => a.id)];
    return new Set(ids).size === ids.length;
  }), 'en ningún estado se repite una acción (la principal no vuelve a salir en el ⋯)');
  ok(ESTADOS_HORARIO.every((e) => accionesDeEstado(e.id)), 'cada estado tiene sus acciones');
  for (const raro of ['eliminado', 'borrador', '', null, undefined, 'toString', '__proto__', 'constructor']) {
    eq(accionesDeEstado(raro), null, `un estado que no existe (${JSON.stringify(raro) ?? 'undefined'}) → null`);
  }
  ok(Object.isFrozen(ACCIONES_MIS_HORARIOS) && Object.isFrozen(accionesDeEstado('activo')) && Object.isFrozen(accionesDeEstado('activo').menu)
    && Object.isFrozen(accionesDeEstado('activo').principal), 'el catálogo de acciones no se puede cambiar desde fuera');
}

/* ═════════════════════════════════════════════════════════════════════════ */
console.log('\n── 6 bis. C-100 — el ⋯ por grupos (repartoDelMenu) ──');
{
  const ids = (r) => ({ principal: r.principal && r.principal.id, fuera: r.fuera.map((a) => a.id), grupos: r.grupos.map((g) => g.map((a) => a.id)) });
  const de = (e) => { const x = accionesDeEstado(e); return [x.principal, ...x.menu]; };
  eq(GRUPOS_DEL_MENU.map((g) => [...g]), [['cambiar_nombre_y_fechas', 'duplicar'], ['guardar_version', 'versiones_anteriores'], ['desactivar', 'archivar'], ['eliminar']],
    'los cuatro grupos, en el orden acordado');
  ok(Object.isFrozen(GRUPOS_DEL_MENU) && GRUPOS_DEL_MENU.every((g) => Object.isFrozen(g)), 'los grupos no se pueden cambiar desde fuera');
  for (const e of ['activo', 'activo_no_vigente', 'activo_caducado']) {
    eq(ids(repartoDelMenu(de(e))), {
      principal: 'editar', fuera: [],
      grupos: [['cambiar_nombre_y_fechas', 'duplicar'], ['guardar_version', 'versiones_anteriores'], ['desactivar', 'archivar'], ['eliminar']],
    }, `${e}: «Editar» principal y fuera; el ⋯ en cuatro grupos, «Eliminar» solo en el último`);
  }
  eq(ids(repartoDelMenu(de('desactivado'))), {
    principal: 'activar', fuera: ['editar'],
    grupos: [['cambiar_nombre_y_fechas', 'duplicar'], ['guardar_version', 'versiones_anteriores'], ['archivar'], ['eliminar']],
  }, 'desactivado: «Activar» (reactivar) principal, «Editar» fuera del ⋯, a su lado; nunca dentro');
  eq(ids(repartoDelMenu(de('archivado'))), {
    principal: 'recuperar', fuera: [],
    grupos: [['duplicar'], ['versiones_anteriores'], ['eliminar']],
  }, 'archivado: «Recuperar» principal; sin grupos vacíos');
  // Ninguna acción se pierde ni se repite: lo que entra es lo que sale.
  for (const e of ['activo', 'desactivado', 'archivado']) {
    const r = repartoDelMenu(de(e));
    const salen = [r.principal, ...r.fuera, ...r.grupos.flat()].map((a) => a.id).sort();
    eq(salen, de(e).map((a) => a.id).sort(), `${e}: el reparto no quita ni repite ninguna acción`);
    ok(r.grupos.at(-1).length === 1 && r.grupos.at(-1)[0].id === 'eliminar' && r.grupos.at(-1)[0].destructiva === true,
      `${e}: «Eliminar» va solo, en el último grupo, y sigue siendo la destructiva`);
    ok(!r.grupos.flat().some((a) => a.id === 'editar'), `${e}: «Editar» nunca está dentro del ⋯`);
  }
  // Con menos acciones disponibles (las que esta pantalla sabe hacer), los grupos vacíos desaparecen.
  eq(ids(repartoDelMenu([ACCIONES_MIS_HORARIOS.editar, ACCIONES_MIS_HORARIOS.desactivar, ACCIONES_MIS_HORARIOS.eliminar])),
    { principal: 'editar', fuera: [], grupos: [['desactivar'], ['eliminar']] }, 'sin algunas acciones, sin grupos vacíos');
  // Una acción desconocida no se pierde: va en un grupo propio, antes de «Eliminar».
  const rara = { id: 'otra', label: 'Otra' };
  eq(ids(repartoDelMenu([ACCIONES_MIS_HORARIOS.editar, rara, ACCIONES_MIS_HORARIOS.eliminar])),
    { principal: 'editar', fuera: [], grupos: [['otra'], ['eliminar']] }, 'una acción fuera de los grupos no se pierde (antes de Eliminar)');
  for (const raro of [undefined, null, [], 'x', [null, {}, 3]]) {
    eq(ids(repartoDelMenu(raro)), { principal: null, fuera: [], grupos: [] }, `entrada rara (${JSON.stringify(raro) ?? 'undefined'}) → nada, sin romper`);
  }
}

/* ═════════════════════════════════════════════════════════════════════════ */
console.log('\n── 7. No escribe nada ──');
{
  const hoy = '2026-11-28';
  const estado = congelarHondo({
    horarios: [
      { id: 'a', nombre: 'A', activo: true, desde: '2026-09-01', columnas: [{ id: 'c', dia: 6 }] },
      { id: 'b', activo: false },
      { id: 'c', archivado: true },
      { nombre: 'Sin id' },
    ],
    bloques: [{ id: 'x', horarioId: 'a', columnaId: 'c', inicio: '10:00', fin: '11:00' }],
  });
  const antes = JSON.stringify(estado);
  let lanzo = null;
  try {
    estado.horarios.forEach((h) => estadoDeHorario(h, hoy));
    horariosQueCuentan(estado, hoy);
    gruposDeMisHorarios(estado, hoy);
  } catch (e) { lanzo = e; }
  ok(lanzo === null, `con todo congelado en profundidad, ninguna función intenta escribir${lanzo ? ` — ${lanzo.message}` : ''}`);
  ok(JSON.stringify(estado) === antes, 'y lo guardado sigue idéntico');
  eq(estadoDeHorario(estado.horarios[0], hoy), estadoDeHorario(estado.horarios[0], hoy), 'el mismo estado dos veces seguidas');
  eq(horariosQueCuentan(estado, hoy).map((h) => h.id), horariosQueCuentan(estado, hoy).map((h) => h.id), 'la misma lista dos veces seguidas');

  const fuente = sinComentarios(leer('src/lib/estadosHorario.js'));
  const imports = [...fuente.matchAll(/from\s+'([^']+)'/g)].map((m) => m[1]).sort();
  eq(imports, ['./fechasFitness', './helpers', './horario'], 'solo importa el motor, helpers y el formato de fecha');
  ok(!/supabase|sincronizacion|escritorHorario|escritorOperaciones|saveData|localStorage|indexedDB|fetch\s*\(/.test(fuente),
    'no nombra nada que guarde ni que hable con la red');
  // Lo que importa también es de lectura: fechasFitness solo depende de helpers.
  eq([...sinComentarios(leer('src/lib/fechasFitness.js')).matchAll(/from\s+'([^']+)'/g)].map((m) => m[1]), ['./helpers'], 'fechasFitness.js sigue siendo una hoja');
  // Y no cambia lo que no le toca.
  /* 🗂 Fase 3 (2026-11-29) — se le da la vuelta, no se borra: antes ninguna pantalla la usaba; ahora la lee UNA,
     Mis horarios, y las demás siguen sin importarla (pasan por ella). */
  ok(!/estadosHorario/.test(leer('src/App.jsx') + leer('src/views/HorarioView.jsx') + leer('src/lib/misHorarios.js'))
    && /from '\.\.\/lib\/estadosHorario'/.test(leer('src/views/MisHorariosView.jsx')),
    'la lee una sola pantalla, Mis horarios (MisHorariosView.jsx); App.jsx, HorarioView.jsx y misHorarios.js no la importan');
}

console.log(`\n${n - fallos}/${n} comprobaciones`);
if (fallos) { console.log(`✗ ${fallos} fallos`); process.exit(1); }
