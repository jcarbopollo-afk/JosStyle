// scripts/test-cuadricula-horario.mjs — la cuadrícula semanal del horario importado y su tema (Josué, 2026-12-08;
// `docs/22` §14, C-98). Motor puro: maqueta, texto sin cortar, colores, tema, de dónde salen las piezas (borrador y
// agenda), el tema en el borrador (Deshacer) y en la importación, la exportación de la semana y la compatibilidad.
// Uso: node --import ./scripts/resolver-vite.mjs scripts/test-cuadricula-horario.mjs
import {
  TEMAS_CUADRICULA, normalizarTema, normalizarPresentacion, temaDeHorario, temaDeHorarios, paletaDeCuadricula, coloresDePieza,
  claveDeAsignatura, coloresDeAsignaturas, medirAprox, lineasDeTexto, cortesDePalabra, textoDeCelda, maquetaSemana,
  anchosDeColumnas, escalaDeCuadricula, piezasDelBorrador, piezasDeLaSemana, LETRA, TINTES,
  geometriaDeFilas, etiquetasDelEje, tituloDeHorarios,
} from '../src/lib/cuadriculaHorario.js';
import { normalizarHorarioTop, normalizarHorarioObj } from '../src/lib/horario.js';
import { PALETA_ACTIVIDADES, sugerencias } from '../src/lib/horarioEditor.js';
import { actividadesOrdenadas } from '../src/lib/actividades.js';
import { COLORS_CLARO, COLORS_OSCURO } from '../src/tokens.js';
import { contrastRatio } from '../src/lib/colorEngine.js';
import {
  abrirBorrador, aplicarEnBorrador, deshacerEnBorrador, rehacerEnBorrador, hayCambiosEnBorrador, diferenciasDelBorrador,
  semanaDelBorrador, franjasDelBorrador, temaDelBorrador, elegirTemaEnBorrador, confirmarBorradorEnEstado, anadirActividadEnDias,
} from '../src/lib/borradorHorario.js';
import { prepararImportacion, incorporarImportacion, elegirTemaDeImportacion } from '../src/lib/importacionHorario.js';
import { semanaDeLaAgenda } from '../src/lib/semanaHorario.js';
import { planDeLaSemana, pintarPlan, escribirPdf } from '../src/lib/exportacionVisualHorario.js';
import { textoCanonico } from '../src/lib/guardiaHorario.js';

let n = 0; let fallos = 0;
const ok = (c, m, d = '') => { n += 1; if (c) console.log(`  ✓ ${m}`); else { fallos += 1; console.log(`  ✗ ${m}${d ? ` — ${d}` : ''}`); } };
const seccion = (t) => console.log(`\n── ${t} ──`);
const HOY = '2027-01-13'; // miércoles, octubre a mayo
const col = (p, dias = [1, 2, 3, 4, 5, 6, 7]) => dias.map((dia) => ({ id: `${p}${dia}`, dia, posicion: dia - 1 }));
const LARGO = 'MATEMÁTICAS APLICADAS A LAS CIENCIAS SOCIALES';
const TEMPORADAS = [{ id: 'principal', nombre: 'Octubre a mayo', meses: [10, 11, 12, 1, 2, 3, 4, 5], principal: true }, { id: 'sep_jun', nombre: 'Septiembre y junio', meses: [9, 6], principal: false }];
const BASE = (extra = {}) => ({
  version: 1,
  testigo: { revision: 'r-1', base: 'r-0' },
  horarios: [{
    id: 'col', nombre: '1HCS', tipo: 'otro', activo: true, archivado: false, columnas: col('c'), temporadas: TEMPORADAS,
    filas: [
      { id: 'f1', inicio: '08:00', fin: '09:00', posicion: 0 },
      { id: 'd1', tipo: 'separador', etiqueta: 'Descanso', inicio: '09:00', fin: '09:20', posicion: 1, enDias: [1, 2], enTemporadas: ['principal'] },
      { id: 'd2', tipo: 'separador', etiqueta: 'Descanso', inicio: '08:45', fin: '09:05', posicion: 2, enDias: [1], enTemporadas: ['sep_jun'] },
      { id: 'f2', inicio: '09:20', fin: '10:50', posicion: 3 },
    ],
    ...extra,
  }],
  actividades: [{ id: 'a-mat', nombre: LARGO, persona: 'Paula' }, { id: 'a-ing', nombre: 'Inglés' }],
  bloques: [
    { id: 'b1', horarioId: 'col', columnaId: 'c1', actividadId: 'a-mat', inicio: '08:00', fin: '09:00', horasTemporada: { sep_jun: { inicio: '08:00', fin: '08:45' } } },
    { id: 'b2', horarioId: 'col', columnaId: 'c1', actividadId: 'a-ing', inicio: '09:20', fin: '10:50', horasTemporada: { sep_jun: { inicio: '09:05', fin: '09:50' } } },
    { id: 'b3', horarioId: 'col', columnaId: 'c2', actividadId: 'a-mat', inicio: '08:00', fin: '09:00' },
    { id: 'b4', horarioId: 'col', columnaId: 'c2', actividadId: 'a-ing', inicio: '09:20', fin: '09:50' },
    { id: 'b5', horarioId: 'col', columnaId: 'c3', actividadId: 'a-ing', inicio: '11:00', fin: '12:00' },
  ],
  excepciones: [],
  completadas: [],
});
const opc = { hoy: HOY };
const abrir = (e) => { const r = abrirBorrador(e, 'col', opc); if (!r.ok) throw new Error(r.motivo); return r.borrador; };

seccion('1. El tema: claro por defecto, guardado en el horario, sin tocar lo que no conoce');
{
  ok(TEMAS_CUADRICULA.map((t) => t.id).join() === 'claro,oscuro', 'dos temas: Claro (el de por defecto) y Oscuro');
  ok(normalizarTema('oscuro') === 'oscuro' && ['', null, undefined, 'azul', 3].every((t) => normalizarTema(t) === 'claro'), 'cualquier otra cosa es el claro');
  ok(temaDeHorario({}) === 'claro' && temaDeHorario({ presentacion: { tema: 'oscuro' } }) === 'oscuro' && temaDeHorario(null) === 'claro', 'el tema de un horario');
  ok(temaDeHorarios([{ presentacion: { tema: 'oscuro' } }, { presentacion: { tema: 'oscuro' } }]) === 'oscuro' && temaDeHorarios([{ presentacion: { tema: 'oscuro' } }, {}]) === 'claro' && temaDeHorarios([]) === 'claro',
    'varios horarios: el suyo si coinciden; si no, el claro');
  const viejo = BASE().horarios[0];
  const n0 = normalizarHorarioObj(viejo);
  ok(!('presentacion' in n0), '🚨 un horario sin tema conserva exactamente su forma (no se le añade nada)');
  ok(JSON.stringify(normalizarHorarioObj({ ...viejo, presentacion: { tema: 'oscuro', otra: 1 } }).presentacion) === '{"tema":"oscuro","otra":1}', 'lo que no se conoce dentro de la presentación se conserva');
  ok(normalizarHorarioObj({ ...viejo, presentacion: 'x' }).presentacion.tema === 'claro' && normalizarPresentacion(null).tema === 'claro', 'una presentación rota se lee como el claro, sin fallar');
  const e = normalizarHorarioTop(BASE({ presentacion: { tema: 'oscuro' } }));
  ok(e.horarios.length === 1 && e.bloques.length === 5 && e.actividades.length === 2, '🚨 el tema no duplica nada: un horario, sus actividades y sus clases');
}

seccion('2. Compatibilidad con la versión anterior (v3.167.0)');
{
  const { normalizarHorarioTop: viejoNormalizar } = await import('./compat/horario-v3.167.0/horario.js');
  const v = viejoNormalizar(BASE({ presentacion: { tema: 'oscuro' } }));
  ok(v.horarios[0].presentacion && v.horarios[0].presentacion.tema === 'oscuro', '🚨 la versión anterior conserva el tema que no conoce (no se pierde si escribe ella)');
  const nueva = normalizarHorarioTop(viejoNormalizar(BASE()));
  ok(!('presentacion' in nueva.horarios[0]) && temaDeHorario(nueva.horarios[0]) === 'claro', 'un horario guardado por la versión anterior se ve en claro, sin cambiar nada');
}

seccion('3. Colores suaves, coherentes y legibles');
{
  const m = coloresDeAsignaturas(['Inglés', 'inglés ', 'INGLES', LARGO, 'Historia', 'Física']);
  ok(m.get(claveDeAsignatura('Inglés')) === m.get(claveDeAsignatura('INGLES')), 'la misma asignatura (mayúsculas, acentos, espacios), el mismo color');
  ok(new Set(m.values()).size === m.size, 'asignaturas distintas, colores distintos (mientras quepan en la paleta)');
  const m2 = coloresDeAsignaturas(['Física', LARGO, 'Historia', 'Inglés']);
  ok([...m2].every(([k, c]) => m.get(k) === c), 'no depende del orden en que llegan');
  const muchos = coloresDeAsignaturas(Array.from({ length: 14 }, (_, i) => `Asig ${i}`));
  ok(muchos.size === 14 && new Set(muchos.values()).size === PALETA_ACTIVIDADES.length, `con más asignaturas que colores se repiten (los ${PALETA_ACTIVIDADES.length} se usan todos)`);
  ok([...muchos.values()].every((c) => PALETA_ACTIVIDADES.includes(c)), 'todos de la paleta de actividades (ni un color propio)');
  for (const tema of ['claro', 'oscuro']) {
    const pal = paletaDeCuadricula(tema);
    const base = tema === 'oscuro' ? COLORS_OSCURO : COLORS_CLARO;
    ok(pal.fondo === base.surface && pal.texto === base.text && pal.tenue === base.textMuted, `${tema}: los tokens de su tema`);
    const peores = PALETA_ACTIVIDADES.map((c) => coloresDePieza(c, pal)).filter((x) => x.contraste < 4.5);
    ok(peores.length === 0, `🚨 ${tema}: el texto llega a 4,5 : 1 sobre el tinte con los ${PALETA_ACTIVIDADES.length} colores`, JSON.stringify(peores));
    ok(PALETA_ACTIVIDADES.every((c) => coloresDePieza(c, pal).fondo !== pal.fondo), `${tema}: cada actividad se distingue del fondo (tinte ${TINTES[tema]})`);
  }
  ok(contrastRatio(paletaDeCuadricula('oscuro').tenue, paletaDeCuadricula('oscuro').descanso) >= 4.5 && contrastRatio(paletaDeCuadricula('claro').tenue, paletaDeCuadricula('claro').descanso) >= 4.5,
    'el texto del descanso se lee en los dos temas');
}

seccion('4. El texto: entero, sin «…», por palabras y, si no cabe, por sílabas');
{
  const medir = (s) => medirAprox(10, 700, s);
  const unir = (ls) => ls.map((l, i) => (l.endsWith('-') && i < ls.length - 1 ? l.slice(0, -1) : `${l} `)).join('').trim();
  for (const ancho of [20, 30, 45, 60, 90, 400]) {
    const r = lineasDeTexto(LARGO, ancho, medir);
    ok(unir(r.lineas) === LARGO && !r.lineas.some((l) => l.includes('…')), `ancho ${ancho}: unidas, las líneas son el nombre entero`, JSON.stringify(r.lineas));
  }
  ok(lineasDeTexto(LARGO, 400, medir).lineas.length === 1 && !lineasDeTexto(LARGO, 400, medir).partida, 'si cabe, una línea');
  ok(lineasDeTexto('HISTÒRIA (BORJA)', 60, medir).lineas.join('|') === 'HISTÒRIA|(BORJA)', 'por palabras antes que nada');
  ok(cortesDePalabra('INFORMÁTICA').includes(5) && !cortesDePalabra('GRACIELA').includes(7) && cortesDePalabra('ABC').length === 0, 'cortes por sílabas, nunca dejando menos de 3 letras');
  ok(lineasDeTexto('INFORMÁTICA', medirAprox(10, 700, 'INFORMÁ-'), medir).lineas.join('|') === 'INFORMÁ-|TICA', 'una palabra larga se parte por la última sílaba que cabe (INFORMÁ-TICA)');
  ok(lineasDeTexto('INFORMÁTICA', medirAprox(10, 700, 'INFOR-'), medir).lineas.join('|') === 'INFOR-|MÁTICA', '…y si cabe menos, antes (INFOR-MÁTICA), nunca a media sílaba');
  const con = textoDeCelda({ titulo: 'MATES CCSS', profesor: 'Paula' }, 80);
  ok(con.titulo.join(' ') === 'MATES CCSS' && con.profesor.join(' ') === '(Paula)', 'el nombre y, debajo, «(Paula)»');
  ok(textoDeCelda({ titulo: 'RELIGIÓ', profesor: '' }, 80).profesor.length === 0, 'sin profesor no hay paréntesis (no se inventa)');
  ok(textoDeCelda({ titulo: '' }, 80).titulo.join() === 'Sin nombre', 'sin nombre se dice');
  const t = textoDeCelda({ titulo: LARGO, profesor: 'Paula' }, 50);
  ok(t.tam >= LETRA.min && t.tam <= LETRA.max && t.alto >= t.titulo.length * t.tam * LETRA.alto, 'el alto que necesita la celda cuenta todas sus líneas');
}

seccion('5. La maqueta: días, horas en punto, duración, carriles y descansos');
{
  const piezas = [
    { clave: 'a', dia: 1, inicio: '08:00', fin: '09:00', titulo: 'A' },
    { clave: 'b', dia: 1, inicio: '09:20', fin: '10:50', titulo: 'B' },
    { clave: 'c', dia: 2, inicio: '08:00', fin: '08:30', titulo: 'C' },
    { clave: 'c2', dia: 2, inicio: '08:15', fin: '09:00', titulo: 'C2' },
    { clave: 'x', dia: 3, inicio: '10:00', fin: '09:00', titulo: 'Rota' },
    { clave: 'y', dia: 9, inicio: '10:00', fin: '11:00', titulo: 'Día raro' },
  ];
  const descansos = [{ dia: 1, inicio: '09:00', fin: '09:20' }, { dia: 2, inicio: '09:00', fin: '09:20' }, { dia: 6, inicio: '09:00', fin: '09:20' }];
  const m = maquetaSemana({ piezas, descansos });
  ok(m.columnas.map((c) => c.dia).join() === '1,2,3,4,5,6,7', 'siempre lunes a domingo');
  ok(m.columnas.filter((c) => c.peso < 1).map((c) => c.dia).join() === '3,4,5,6,7', 'los días sin nada, más estrechos (pero en su sitio)');
  /* C-99 da la vuelta a «horas en punto»: el eje son los límites reales (comienzos y finales de todo lo que se pinta). */
  ok(m.horas.join() === '08:00,08:15,08:30,09:00,09:20,10:50' && m.desde === 480 && m.hasta === 650, '🚨 el eje: las horas reales de comienzo y final (ni horas en punto ni redondeos)', `${m.horas} ${m.hasta}`);
  ok(m.piezas.length === 4 && !m.piezas.some((p) => p.clave === 'x' || p.clave === 'y'), 'lo que no tiene horas válidas o día no se pinta (no se le inventa)');
  const c = m.piezas.find((p) => p.clave === 'c'); const c2 = m.piezas.find((p) => p.clave === 'c2');
  ok(c.carriles === 2 && c2.carriles === 2 && c.carril !== c2.carril, 'dos a la vez el mismo día se reparten el ancho (nada se esconde)');
  ok(m.piezas.find((p) => p.clave === 'b').carriles === 1, '…y lo demás ocupa su columna entera');
  ok(m.descansos.map((d) => d.dia).join() === '1', '🚨 un descanso solo donde hay clase antes y después ese día (no el martes, sin nada después; no el sábado vacío)');
  const anchos = anchosDeColumnas(m, 300);
  ok(Math.abs(anchos.reduce((a, b) => a + b, 0) - 300) < 0.001, 'los anchos llenan el espacio');
  const { porMin, textos, tam } = escalaDeCuadricula(m, anchos, { base: 0.5 });
  ok(m.piezas.every((p) => textos.get(p.clave).alto + 2 <= porMin * (p.finMin - p.inicioMin) + 0.001), '🚨 la escala hace que todo el texto quepa en su duración');
  ok(new Set(m.piezas.map((p) => textos.get(p.clave).tam)).size === 1 && textos.get('a').tam === tam, 'un solo tamaño de letra en toda la cuadrícula');
  const largos = maquetaSemana({ piezas: [{ clave: 'l', dia: 1, inicio: '08:00', fin: '08:30', titulo: LARGO, profesor: 'Paula' }, { clave: 'o', dia: 2, inicio: '08:00', fin: '09:00', titulo: 'A' }] });
  const e2 = escalaDeCuadricula(largos, anchosDeColumnas(largos, 300), { base: 0.5 });
  ok(e2.porMin * 30 >= e2.textos.get('l').alto, 'un nombre largo en 30 minutos: crece la escala de TODA la cuadrícula, no se recorta');
  ok(e2.porMin * 60 / (e2.porMin * 30) === 2, '…y la duración sigue proporcional (60 min = el doble que 30)');
  ok(maquetaSemana({}).vacia && maquetaSemana({}).horas.length === 0 && maquetaSemana({}).filas.length === 0, 'vacía: se dice, sin fallar y sin inventar horas');
}

seccion('6. Las piezas del borrador: la temporada que se mira y los descansos de sus días');
{
  const b = abrir(BASE());
  const prin = piezasDelBorrador(semanaDelBorrador(b, { temporadaId: 'principal' }), franjasDelBorrador(b, { temporadaId: 'principal' }));
  ok(prin.piezas.length === 5 && prin.piezas.find((p) => p.clave === 'b1').profesor === 'Paula' && prin.piezas.find((p) => p.clave === 'b2').profesor === '', 'cinco clases, con su profesor solo si lo tiene');
  ok(prin.piezas.find((p) => p.clave === 'b1').titulo === LARGO, 'el nombre entero de la actividad');
  ok(JSON.stringify(prin.descansos.map((d) => [d.dia, d.inicio])) === '[[1,"09:00"],[2,"09:00"]]', '🚨 octubre a mayo: su descanso, lunes y martes');
  const sep = piezasDelBorrador(semanaDelBorrador(b, { temporadaId: 'sep_jun' }), franjasDelBorrador(b, { temporadaId: 'sep_jun' }));
  ok(sep.piezas.find((p) => p.clave === 'b1').fin === '08:45' && sep.piezas.find((p) => p.clave === 'b2').inicio === '09:05', '🚨 septiembre y junio: las horas de esa temporada');
  ok(JSON.stringify(sep.descansos.map((d) => [d.dia, d.inicio])) === '[[1,"08:45"]]', '…y su descanso, solo el lunes');
  ok(maquetaSemana(sep).descansos.length === 1 && maquetaSemana(prin).descansos.length === 2, 'en la maqueta, los mismos');
}

seccion('7. Las piezas de la semana de la agenda: por fecha (temporada), cambios del día y profesor');
{
  const e = BASE();
  const s = semanaDeLaAgenda(e, HOY, { hoy: HOY });
  const p = piezasDeLaSemana(s, e);
  ok(p.piezas.length === s.dias.reduce((a, d) => a + d.eventos.length, 0) && p.piezas.length === 5, '🚨 las mismas actividades que la Semana de la pantalla');
  ok(p.piezas.filter((x) => x.profesor === 'Paula').length === 2 && p.piezas.filter((x) => x.profesor).length === 2, 'el profesor sale de su actividad, solo si lo tiene');
  ok(JSON.stringify(p.descansos.map((d) => [d.dia, d.inicio])) === '[[1,"09:00"],[2,"09:00"]]', 'enero (octubre a mayo): su descanso, lunes y martes');
  ok(p.horarios.map((h) => h.id).join() === 'col', 'los horarios que salen (para el tema)');
  const sJun = semanaDeLaAgenda(e, '2027-06-09', { hoy: '2027-06-09' });
  const pJun = piezasDeLaSemana(sJun, e);
  ok(JSON.stringify(pJun.descansos.map((d) => [d.dia, d.inicio])) === '[[1,"08:45"]]' && pJun.piezas.find((x) => x.dia === 1 && x.titulo === LARGO).fin === '08:45',
    '🚨 junio (septiembre y junio): sus horas y su descanso, por la fecha');
  const cancel = { ...e, excepciones: [{ id: 'x', horarioId: 'col', bloqueId: 'b5', fecha: HOY, tipo: 'cancelado' }] };
  ok(!piezasDeLaSemana(semanaDeLaAgenda(cancel, HOY, { hoy: HOY }), cancel).piezas.some((x) => x.dia === 3), 'lo cancelado ese día no sale');
  ok(p.piezas.every((x) => x.abrible), 'cada clase del horario se puede abrir');
}

seccion('8. El tema en el borrador: un cambio del horario, con Deshacer y en la revisión');
{
  const e = BASE();
  const b = abrir(e);
  ok(temaDelBorrador(b) === 'claro', 'sin tema, el claro');
  const r = aplicarEnBorrador(b, (s) => elegirTemaEnBorrador(s, { horarioId: 'col', tema: 'oscuro' }));
  ok(r.aplicado && temaDelBorrador(r.borrador) === 'oscuro' && hayCambiosEnBorrador(r.borrador), 'elegir «Oscuro» es un cambio del borrador');
  ok(diferenciasDelBorrador(r.borrador).otros.some((x) => x.linea === '~ El horario se verá en tema oscuro'), 'la revisión lo dice en palabras', JSON.stringify(diferenciasDelBorrador(r.borrador).otros));
  ok(!diferenciasDelBorrador(r.borrador).otros.some((x) => /otros datos/.test(x.linea)), '…y no como «otros datos»');
  const d = deshacerEnBorrador(r.borrador);
  ok(temaDelBorrador(d.borrador) === 'claro' && !hayCambiosEnBorrador(d.borrador), 'Deshacer lo quita');
  ok(temaDelBorrador(rehacerEnBorrador(d.borrador).borrador) === 'oscuro', 'Rehacer lo pone');
  ok(!aplicarEnBorrador(b, (s) => elegirTemaEnBorrador(s, { horarioId: 'col', tema: 'claro' })).aplicado, 'elegir el que ya tiene no cambia nada');
  ok(elegirTemaEnBorrador(e, { horarioId: 'no', tema: 'oscuro' }).error, 'un horario que no existe: se dice');
  const plan = confirmarBorradorEnEstado(e, r.borrador, opc);
  ok(plan.aplicado, 'pasa N-1 al confirmar');
  const h = plan.estado.horarios.find((x) => x.id === 'col');
  ok(h.presentacion.tema === 'oscuro' && plan.estado.bloques.length === 5 && plan.estado.horarios.length === 1, '🚨 al guardar: el tema, sin duplicar clases ni horarios');
  const antes = normalizarHorarioTop(e).horarios[0];
  ok(textoCanonico(h.filas) === textoCanonico(antes.filas) && textoCanonico(h.temporadas) === textoCanonico(antes.temporadas) && JSON.stringify(h.filas.find((f) => f.id === 'd1').enDias) === '[1,2]', '…y las franjas, los descansos con sus días y las temporadas, intactos');
}

seccion('9. El tema al importar: se elige en la revisión y lo deshace el mismo Deshacer');
{
  const e = BASE();
  const b = abrir(e);
  const doc = { titulo: null, grupo: null, contexto: null, contextoConfirmado: false, versiones: null, franjas: [], nombreHorario: '' };
  const prep = prepararImportacion([{ dia: 4, inicio: '15:00', fin: '16:00', nombre: 'Taller', dudosos: [] }], doc);
  const sin = incorporarImportacion(e, b, prep, opc);
  ok(!sin.error && sin.destino.tema === null && temaDelBorrador(sin.borrador) === 'claro', 'sin elegir, el tema no cambia');
  const conTema = elegirTemaDeImportacion(prep, 'oscuro');
  ok(conTema.documento.tema === 'oscuro' && elegirTemaDeImportacion(prep, 'xx').documento.tema === 'claro', 'elegir «Oscuro» (o el claro con cualquier otra cosa)');
  const inc = incorporarImportacion(e, b, conTema, opc);
  ok(!inc.error && inc.destino.tema === 'oscuro' && temaDelBorrador(inc.borrador) === 'oscuro', 'al añadir al borrador, el horario recibe el tema');
  ok(inc.borrador.estado.bloques.length === 6, '…y la actividad importada, una sola vez');
  const d = deshacerEnBorrador(inc.borrador);
  ok(temaDelBorrador(d.borrador) === 'claro' && d.borrador.estado.bloques.length === 5 && !hayCambiosEnBorrador(d.borrador), '🚨 UN Deshacer quita la importación y el tema');
  ok(elegirTemaDeImportacion(null, 'oscuro') === null && elegirTemaDeImportacion({ filas: [] }, 'oscuro').documento === undefined, 'sin documento, no hace nada (ni falla)');
}

seccion('10. La exportación de la semana: la misma cuadrícula, en el tema del horario');
{
  for (const tema of ['claro', 'oscuro']) {
    const e = BASE({ presentacion: { tema } });
    const p = planDeLaSemana(e, HOY, { hoy: HOY });
    const pal = paletaDeCuadricula(tema);
    ok(p.tema === tema && p.fondo === pal.fondo, `${tema}: el papel en el tema del horario`);
    const textos = p.ops.filter((o) => o.t === 'texto').map((o) => o.texto);
    ok(!textos.some((t) => t.includes('…')), `${tema}: ni un «…»`);
    ok(textos.filter((t) => t === '(Paula)').length === 2, `${tema}: «(Paula)» debajo de sus dos clases`);
    ok(!p.ops.some((o) => o.t === 'texto' && o.ajustar && /\d{1,2}:\d{2}/.test(o.texto)), `${tema}: ninguna celda lleva sus horas`);
    ok(textos.filter((t) => t === 'Descanso').length === 2, `${tema}: el descanso, lunes y martes`);
    const partes = p.ops.filter((o) => o.t === 'texto' && o.ajustar && o.peso === 700).map((o) => o.texto);
    ok(partes.join(' ').replace(/- /g, '').includes(LARGO), `${tema}: el nombre largo, entero`, partes.join(' | '));
  }
  const medidas = []; const llamadas = [];
  const p = planDeLaSemana(BASE(), HOY, { hoy: HOY, medir: (tam, peso, t) => { medidas.push(t); return String(t).length * tam * 0.6; } });
  ok(medidas.length > 0 && p, 'mide con el lienzo que se le da');
  const ctx = { save() {}, restore() {}, fillRect() {}, beginPath() {}, rect() {}, roundRect() {}, fill() {}, stroke() {}, setLineDash() {}, moveTo() {}, lineTo() {},
    measureText: (t) => ({ width: String(t).length * 10 }), fillText: (...a) => llamadas.push(a) };
  pintarPlan(ctx, p);
  ok(llamadas.filter((a) => a.length === 4).length > 0 && !llamadas.some((a) => String(a[0]).includes('…')), '🚨 al pintar, lo partido se estrecha si hace falta, nunca se corta con «…»');
}

/* ════════════════════════════════════════════════════════════════════════════════════════════════════════════════
   C-99 (2026-12-09) — intervalos reales y celdas fusionadas. El ejemplo del encargo: Matemáticas, lunes 08:00–08:55;
   descanso, lunes 08:55–09:00; Inglés, martes 08:00–09:00; Historia, lunes 09:00–09:30; Biología, martes 09:00–09:30.
   ════════════════════════════════════════════════════════════════════════════════════════════════════════════════ */
const EJ = [
  { clave: 'm', dia: 1, inicio: '08:00', fin: '08:55', titulo: 'Matemáticas', profesor: 'Paula' },
  { clave: 'i', dia: 2, inicio: '08:00', fin: '09:00', titulo: 'Inglés' },
  { clave: 'h', dia: 1, inicio: '09:00', fin: '09:30', titulo: 'Historia' },
  { clave: 'b', dia: 2, inicio: '09:00', fin: '09:30', titulo: 'Biología' },
];
const EJ_DESC = [{ dia: 1, inicio: '08:55', fin: '09:00', etiqueta: 'Descanso' }];
const pz = (m, c) => m.piezas.find((p) => p.clave === c);

seccion('11. (1) Finales distintos dentro de una misma hora: los límites son los reales, comunes a la semana');
{
  const m = maquetaSemana({ piezas: EJ, descansos: EJ_DESC });
  ok(m.horas.join() === '08:00,08:55,09:00,09:30', '🚨 los límites del ejemplo: 08:00, 08:55, 09:00 y 09:30', m.horas.join());
  ok(m.filas.map((f) => `${aHoraT(f.inicioMin)}–${aHoraT(f.finMin)}`).join() === '08:00–08:55,08:55–09:00,09:00–09:30', 'tres intervalos, uno tras otro');
  ok(!m.horas.includes('09:00') || m.limites.length === 4, 'sin divisiones de 60 minutos ni de 5 minutos que nadie haya puesto');
  ok(pz(m, 'm').inicio === '08:00' && pz(m, 'm').fin === '08:55' && pz(m, 'm').finMin - pz(m, 'm').inicioMin === 55, 'las horas y la duración, sin redondear ni tocar');
  const m2 = maquetaSemana({ piezas: [{ clave: 'x', dia: 3, inicio: '08:07', fin: '08:53', titulo: 'X' }] });
  ok(m2.horas.join() === '08:07,08:53' && m2.desde === 487 && m2.hasta === 533, 'una hora cualquiera (08:07) es un límite tal cual: ni se redondea ni se rellena con horas en punto');
}
function aHoraT(m) { return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; }

seccion('12. (2–4) Celdas fusionadas: una actividad que cruza límites de otros días es UNA celda, con UNA etiqueta');
{
  const lengua = { clave: 'l', dia: 3, inicio: '08:00', fin: '09:30', titulo: 'Lengua' };
  const m = maquetaSemana({ piezas: [...EJ, lengua], descansos: EJ_DESC });
  ok(pz(m, 'i').filaInicio === 0 && pz(m, 'i').filaFin === 2 && pz(m, 'i').filas === 2, '🚨 Inglés (08:00–09:00) ocupa los dos intervalos (08:00–08:55 y 08:55–09:00) en una sola celda');
  ok(pz(m, 'l').filas === 3, '🚨 Lengua (08:00–09:30) cruza tres intervalos: una celda que ocupa los tres');
  ok(m.piezas.filter((p) => p.titulo === 'Inglés').length === 1 && m.piezas.length === 5, 'una pieza por actividad: ni se parte en trozos ni se repite');
  const anchos = anchosDeColumnas(m, 300);
  const e = escalaDeCuadricula(m, anchos, { base: 0.9 });
  ok(e.textos.size === m.piezas.length && [...e.textos.values()].every((t) => t.titulo.length >= 1), '🚨 un texto (una etiqueta) por celda: el nombre se escribe una vez aunque la celda cruce varios intervalos');
  const g = geometriaDeFilas(m, e.porMin);
  const altoI = g.filas.slice(pz(m, 'i').filaInicio, pz(m, 'i').filaFin).reduce((a, f) => a + f.alto, 0);
  ok(Math.abs(altoI - 60 * e.porMin) < 1e-6, '…y su alto es el de sus 60 minutos reales (la suma de sus intervalos)');
  ok(Math.abs(g.filas[1].alto * 11 - g.filas[0].alto) < 1e-6, 'cada intervalo, proporcional a sus minutos (55 = 11 × 5)');
  const media = maquetaSemana({ piezas: [{ clave: 'a', dia: 1, inicio: '10:00', fin: '10:30', titulo: 'A' }, { clave: 'b', dia: 2, inicio: '10:00', fin: '11:00', titulo: 'B' }] });
  const gm = geometriaDeFilas(media, 2);
  ok(gm.filas[0].alto * 2 === gm.alto, 'una de 30 minutos ocupa la mitad que una de 60');
}

seccion('13. (5) Actividades distintas con el mismo nombre, y una que acaba y otra que empieza: celdas separadas');
{
  const ps = [
    { clave: 'i1', dia: 4, inicio: '09:00', fin: '10:00', titulo: 'Inglés', dato: { actividadId: 'a-i' } },
    { clave: 'i2', dia: 4, inicio: '10:00', fin: '11:00', titulo: 'Inglés', dato: { actividadId: 'a-i2' } },
    { clave: 'm1', dia: 5, inicio: '11:00', fin: '12:00', titulo: 'Mates', dato: { actividadId: 'a-m' } },
    { clave: 'm2', dia: 5, inicio: '12:00', fin: '13:00', titulo: 'Mates', dato: { actividadId: 'a-m' } },
  ];
  const m = maquetaSemana({ piezas: ps });
  ok(m.piezas.length === 4 && m.piezas.every((p) => p.filas === 1), '🚨 dos «Inglés» seguidos (actividades distintas) son dos celdas; dos clases de Mates seguidas, también: no se fusionan');
  ok(pz(m, 'i1').filaFin === pz(m, 'i2').filaInicio, '…pegadas, una acaba donde empieza la otra');
  ok(m.piezas.map((p) => p.dato.actividadId).join() === 'a-i,a-i2,a-m,a-m', 'cada una conserva su identidad y sus datos');
}

seccion('14. (6) Los días, alineados con la misma escala');
{
  const m = maquetaSemana({ piezas: EJ, descansos: EJ_DESC });
  const { porMin } = escalaDeCuadricula(m, anchosDeColumnas(m, 300), { base: 0.9 });
  const g = geometriaDeFilas(m, porMin);
  const top = (p) => g.filas[p.filaInicio].y;
  const bajo = (p) => g.filas[p.filaFin - 1].y + g.filas[p.filaFin - 1].alto;
  ok(top(pz(m, 'm')) === top(pz(m, 'i')) && top(pz(m, 'h')) === top(pz(m, 'b')), '🚨 lo que empieza a la misma hora, a la misma altura en todos los días');
  ok(Math.abs(bajo(pz(m, 'i')) - top(pz(m, 'h'))) < 1e-9 && Math.abs(top(pz(m, 'h')) - g.yDe(540)) < 1e-9, 'Inglés acaba justo en la línea de las 09:00, donde empieza Historia');
  const et = etiquetasDelEje(m, porMin, 12);
  ok(et.map((x) => x.hora).join() === m.horas.join() && et.every((x) => Math.abs(x.y - g.yDe(x.minuto)) < 1e-9), 'cada hora del eje, en la línea de su minuto exacto');
  ok(et.every((x, i) => i === 0 || x.yTexto - et[i - 1].yTexto >= 12 - 1e-9), '…y escritas sin pisarse (08:55 y 09:00 están a 5 minutos)');
  const apretada = etiquetasDelEje(m, 0.5, 12);
  ok(apretada.every((x, i) => i === 0 || x.yTexto - apretada[i - 1].yTexto >= 12 - 1e-9) && apretada.every((x) => x.y === geometriaDeFilas(m, 0.5).yDe(x.minuto)),
    'con una escala muy apretada, el texto baja lo justo y la línea se queda en su minuto');
  const altoAp = geometriaDeFilas(m, 0.5).alto;
  ok(apretada[0].yTexto === 0 && apretada.every((x) => x.yTexto >= -6 - 1e-9 && x.yTexto <= altoAp + 6 + 1e-9) && apretada.every((x) => Math.abs(x.yTexto - x.y) <= 3 * 12)
    && apretada[2].hora === '09:00' && apretada[2].yTexto > apretada[2].y,
    '…sin salirse de la cuadrícula ni alejarse de su línea (la primera, en la suya)', JSON.stringify(apretada.map((x) => [x.hora, x.y, x.yTexto])));
  const conEt = escalaDeCuadricula(m, anchosDeColumnas(m, 300), { base: 0.9, altoEtiqueta: 12, maxPorEtiqueta: 2.4 });
  ok(conEt.porMin >= 2.4 - 1e-9 && escalaDeCuadricula(maquetaSemana({ piezas: [...EJ, { clave: 'u', dia: 6, inicio: '10:00', fin: '10:01', titulo: 'U' }] }), anchosDeColumnas(m, 300), { base: 0.9, altoEtiqueta: 12, maxPorEtiqueta: 2.4 }).porMin < 20,
    'la escala crece para que se lean las horas, con tope (un minuto no estira la semana entera)');
  const unMinuto = { columnas: [{ dia: 1, peso: 1 }], piezas: [], descansos: [], filas: [{ inicioMin: 600, finMin: 601 }] };
  ok(escalaDeCuadricula(unMinuto, [300], { base: 0.9, altoEtiqueta: 12, maxPorEtiqueta: 2.4 }).porMin === 2.4, '…el tope es el tope: un intervalo de un minuto pide 12 px/min y se queda en 2,4');
}

seccion('15. (7, 8) Descansos de distintas duraciones y huecos que no son descansos');
{
  const ps = [
    { clave: 'a', dia: 1, inicio: '08:00', fin: '08:55', titulo: 'A' }, { clave: 'b', dia: 1, inicio: '09:00', fin: '10:00', titulo: 'B' },
    { clave: 'c', dia: 1, inicio: '10:20', fin: '11:00', titulo: 'C' }, { clave: 'd', dia: 2, inicio: '08:00', fin: '09:00', titulo: 'D' },
    { clave: 'e', dia: 2, inicio: '10:00', fin: '11:00', titulo: 'E' },
  ];
  const ds = [{ dia: 1, inicio: '08:55', fin: '09:00', etiqueta: 'Descanso' }, { dia: 1, inicio: '10:00', fin: '10:20', etiqueta: 'Descanso' }];
  const m = maquetaSemana({ piezas: ps, descansos: ds });
  const d5 = m.descansos.find((d) => d.inicio === '08:55'); const d20 = m.descansos.find((d) => d.inicio === '10:00');
  ok(d5 && d20 && d5.finMin - d5.inicioMin === 5 && d20.finMin - d20.inicioMin === 20, '🚨 los descansos de 5 y de 20 minutos, con su intervalo exacto');
  const g = geometriaDeFilas(m, 2);
  const alto = (x) => g.filas.slice(x.filaInicio, x.filaFin).reduce((a, f) => a + f.alto, 0);
  ok(alto(d20) === 4 * alto(d5), '…proporcionales (20 min = 4 × 5 min)');
  ok(m.descansos.length === 2 && !m.descansos.some((d) => d.dia === 2), '🚨 el martes, de 09:00 a 10:00 no hay nada: se queda vacío, no se convierte en descanso');
  const hueco = m.filas.find((f) => f.inicioMin === 540 && f.finMin === 600);
  ok(hueco && !m.piezas.some((p) => p.dia === 2 && p.inicioMin < 600 && p.finMin > 540), '…su intervalo existe (lo pone el lunes) y en el martes no lo ocupa nadie');
}

seccion('16. (9) Temporadas: cada una con sus horas, sin mezclarse');
{
  const b = abrir(BASE());
  const prin = maquetaSemana(piezasDelBorrador(semanaDelBorrador(b, { temporadaId: 'principal' }), franjasDelBorrador(b, { temporadaId: 'principal' })));
  const sep = maquetaSemana(piezasDelBorrador(semanaDelBorrador(b, { temporadaId: 'sep_jun' }), franjasDelBorrador(b, { temporadaId: 'sep_jun' })));
  ok(!prin.horas.some((h) => ['08:45', '09:05'].includes(h)) && prin.horas.includes('10:50'), '🚨 octubre a mayo: sus límites, sin las horas de septiembre y junio', prin.horas.join());
  ok(sep.horas.includes('08:45') && sep.horas.includes('09:05') && !sep.horas.includes('10:50'), '🚨 septiembre y junio: los suyos, sin las de octubre a mayo', sep.horas.join());
  const e = BASE();
  const ene = maquetaSemana(piezasDeLaSemana(semanaDeLaAgenda(e, HOY, { hoy: HOY }), e));
  const jun = maquetaSemana(piezasDeLaSemana(semanaDeLaAgenda(e, '2027-06-09', { hoy: '2027-06-09' }), e));
  ok(ene.horas.join() === prin.horas.join() && jun.horas.join() === sep.horas.join(), 'en la Semana, la temporada sale de la fecha: enero como octubre a mayo, junio como septiembre y junio');
}

seccion('17. (10–12) Temas, nombres largos con profesor y exportación (PNG y PDF) con la misma cuadrícula');
const EST = (extra = {}) => ({
  version: 1,
  horarios: [{ id: 'ej', nombre: 'Ejemplo', tipo: 'otro', activo: true, archivado: false, columnas: col('e'), ...extra,
    filas: [{ id: 'g1', tipo: 'separador', etiqueta: 'Descanso', inicio: '08:55', fin: '09:00', posicion: 0, enDias: [1] }] }],
  actividades: [{ id: 'a-m', nombre: 'Matemáticas', persona: 'Paula' }, { id: 'a-i', nombre: 'Inglés' }, { id: 'a-h', nombre: 'Historia' }, { id: 'a-b', nombre: 'Biología' }, { id: 'a-l', nombre: LARGO, persona: 'Paula' }],
  bloques: [
    { id: 'm', horarioId: 'ej', columnaId: 'e1', actividadId: 'a-m', inicio: '08:00', fin: '08:55' },
    { id: 'i', horarioId: 'ej', columnaId: 'e2', actividadId: 'a-i', inicio: '08:00', fin: '09:00' },
    { id: 'h', horarioId: 'ej', columnaId: 'e1', actividadId: 'a-h', inicio: '09:00', fin: '09:30' },
    { id: 'b', horarioId: 'ej', columnaId: 'e2', actividadId: 'a-b', inicio: '09:00', fin: '09:30' },
    { id: 'l', horarioId: 'ej', columnaId: 'e3', actividadId: 'a-l', inicio: '08:00', fin: '09:30' },
  ],
  excepciones: [], completadas: [],
});
{
  for (const tema of ['claro', 'oscuro']) {
    const e = EST({ presentacion: { tema } });
    const p = planDeLaSemana(e, HOY, { hoy: HOY });
    const textos = p.ops.filter((o) => o.t === 'texto');
    ok(p.tema === tema && p.fondo === paletaDeCuadricula(tema).fondo, `${tema}: el papel en su tema`);
    ok(textos[0].texto === 'Horario: Ejemplo' && !textos.some((o) => /Semana del/.test(o.texto)), `🚨 ${tema}: el título es «Horario: Ejemplo» (sin el rango de la semana)`);
    const ejes = textos.filter((o) => o.alinear === 'right').map((o) => o.texto);
    ok(ejes.join() === '08:00,08:55,09:00,09:30', `🚨 ${tema}: el eje de la exportación son los mismos límites reales`, ejes.join());
    ok(textos.filter((o) => o.texto === 'Inglés').length === 1, `🚨 ${tema}: Inglés cruza dos intervalos y se escribe UNA vez`);
    const largo = textos.filter((o) => o.ajustar && o.peso === 700).map((o) => o.texto).join(' ').replace(/- /g, '');
    ok(largo.includes(LARGO) && textos.filter((o) => o.texto === '(Paula)').length === 2 && !textos.some((o) => o.texto.includes('…')), `${tema}: el nombre largo entero, «(Paula)» debajo, sin «…»`);
    const linea = (hh) => p.ops.find((o) => o.t === 'linea' && o.x1 !== o.x2 && textos.some((t) => t.texto === hh && Math.abs(t.y - 7 - o.y1) <= 1));
    ok(linea('08:00') && linea('09:30'), `${tema}: cada hora en la línea de su minuto`);
  }
  const p = planDeLaSemana(EST(), HOY, { hoy: HOY });
  const rects = p.ops.filter((o) => o.t === 'rect');
  const yDe = (hh) => p.ops.find((o) => o.t === 'texto' && o.texto === hh).y - 7;
  const celdaIngles = rects.find((r) => r.relleno && Math.abs(r.y - (yDe('08:00') + 2)) <= 1 && Math.abs(r.y + r.alto - (yDe('09:00') - 2)) <= 1);
  ok(!!celdaIngles, '🚨 en el papel, la celda de Inglés es UN rectángulo de 08:00 a 09:00 (fusionada, no dos)');
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0xff, 0xd9]);
  const pdf = Buffer.from(escribirPdf(jpeg, { anchoPx: p.ancho, altoPx: p.alto, titulo: 'Horario' })).toString('latin1');
  ok(pdf.startsWith('%PDF') && /\/Title \(Horario\)/.test(pdf), 'el PDF sale de esa misma imagen (A4)');
}

seccion('18. (13) Las listas de asignaturas: una vez cada una, por su identificador real');
{
  const e = {
    version: 1, horarios: [{ id: 'h', nombre: 'H', tipo: 'otro', activo: true, archivado: false, columnas: col('h') }],
    actividades: [{ id: 'a-m', nombre: 'Matemáticas' }, { id: 'a-i', nombre: 'Inglés' }, { id: 'a-i2', nombre: 'Inglés' }],
    bloques: [1, 2, 3, 4].map((d) => ({ id: `m${d}`, horarioId: 'h', columnaId: `h${d}`, actividadId: 'a-m', inicio: '08:00', fin: '09:00' }))
      .concat([{ id: 'i1', horarioId: 'h', columnaId: 'h1', actividadId: 'a-i', inicio: '09:00', fin: '10:00' }, { id: 'i2', horarioId: 'h', columnaId: 'h2', actividadId: 'a-i2', inicio: '09:00', fin: '10:00' }]),
    excepciones: [], completadas: [],
  };
  const l = actividadesOrdenadas(e, { incluirArchivadas: true });
  const mates = l.filter((a) => a.titulo === 'Matemáticas');
  ok(mates.length === 1 && mates[0].usos === 4, '🚨 Matemáticas, con cuatro clases, sale UNA vez en «Tus asignaturas» (con sus 4 clases)');
  ok(l.filter((a) => a.titulo === 'Inglés').length === 2, '…dos asignaturas distintas que se llaman igual no se fusionan (cada una con su id)');
  ok(sugerencias(e, 'Mat').length === 1, 'al escribir el nombre, Matemáticas se propone una vez');
  ok(e.bloques.length === 6, 'y las clases del horario no se tocan');
  const b = abrir({ ...e, horarios: [{ ...e.horarios[0], id: 'col' }], bloques: e.bloques.map((x) => ({ ...x, horarioId: 'col' })) });
  const doc = { titulo: null, grupo: null, contexto: null, contextoConfirmado: false, versiones: null, franjas: [], nombreHorario: '' };
  const prep = prepararImportacion([1, 2, 3, 4].map((d) => ({ dia: d, inicio: '15:00', fin: '16:00', nombre: 'Física', dudosos: [] })), doc);
  const inc = incorporarImportacion({ ...e, horarios: [{ ...e.horarios[0], id: 'col' }], bloques: e.bloques.map((x) => ({ ...x, horarioId: 'col' })) }, b, prep, opc);
  ok(!inc.error && inc.borrador.estado.actividades.filter((a) => a.nombre === 'Física').length === 1 && inc.borrador.estado.bloques.filter((x) => x.inicio === '15:00').length === 4,
    'al importar cuatro clases de Física: UNA asignatura y sus cuatro clases');
}

seccion('19. (14, 15) Horarios de antes y Deshacer/Rehacer: ni se pierde ni se duplica nada');
{
  const viejo = { ...BASE(), horarios: BASE().horarios.map((h) => ({ ...h, filas: h.filas.map(({ enDias, enTemporadas, ...f }) => f), temporadas: undefined })) };
  const s = semanaDeLaAgenda(viejo, HOY, { hoy: HOY });
  const m = maquetaSemana(piezasDeLaSemana(s, viejo));
  ok(m.piezas.length === 5 && m.horas[0] === '08:00' && m.descansos.length >= 1 && m.descansos.every((d) => m.piezas.some((p) => p.dia === d.dia && p.finMin <= d.inicioMin)),
    '🚨 un horario de antes (sin temporadas ni días en sus descansos) se pinta igual: sus clases y sus descansos donde hay clase antes y después');
  const e = EST();
  const b0 = abrirBorrador(e, 'ej', opc).borrador;
  const limites = (b) => maquetaSemana(piezasDelBorrador(semanaDelBorrador(b, {}), franjasDelBorrador(b, {}))).horas.join();
  const antes = limites(b0);
  const r = aplicarEnBorrador(b0, (st) => anadirActividadEnDias(st, { horarioId: 'ej', dias: [4], inicio: '08:20', fin: '09:10', texto: 'Química', hoy: HOY }));
  ok(r.aplicado && limites(r.borrador).includes('08:20') && limites(r.borrador).includes('09:10'), 'añadir una clase de 08:20 a 09:10 pone sus dos límites');
  const d = deshacerEnBorrador(r.borrador);
  ok(limites(d.borrador) === antes && d.borrador.estado.bloques.length === 5, '🚨 Deshacer: los límites y las clases, exactamente como antes');
  const h = rehacerEnBorrador(d.borrador);
  const mh = maquetaSemana(piezasDelBorrador(semanaDelBorrador(h.borrador, {}), franjasDelBorrador(h.borrador, {})));
  ok(h.borrador.estado.bloques.length === 6 && mh.piezas.filter((p) => p.titulo === 'Química').length === 1 && new Set(h.borrador.estado.bloques.map((x) => x.id)).size === 6,
    '🚨 Rehacer: la clase vuelve una sola vez, sin duplicados');
  ok(mh.piezas.find((p) => p.titulo === 'Inglés').filas === 3, '…y con ella, Inglés cruza ahora tres intervalos (08:00–08:20–08:55–09:00) y sigue siendo una celda');
}

seccion('20. El título: «Horario: …» con el nombre real');
{
  ok(tituloDeHorarios(['1HCS']) === 'Horario: 1HCS' && tituloDeHorarios(['A', 'B', 'A']) === 'Horarios: A · B' && tituloDeHorarios([]) === 'Horario' && tituloDeHorarios(['  ', null]) === 'Horario',
    'uno: «Horario: 1HCS»; varios: «Horarios: A · B»; ninguno: «Horario» (sin inventar nombre ni fechas)');
}

console.log(fallos ? `\n✗ ${fallos} fallos (${n} comprobaciones)` : `\n✓ Cuadrícula semanal del horario (C-98 y C-99): ${n}/${n}`);
process.exit(fallos ? 1 : 0);
