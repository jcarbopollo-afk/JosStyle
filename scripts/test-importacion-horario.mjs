// ---------------------------------------------------------------------------
// HORARIOS · FASE 5 · I-1 e I-2 — EL MOTOR PURO DE LA IMPORTACIÓN (`src/lib/importacionHorario.js`, `docs/22`).
//   Horas, días y tablas a filas sin adivinar (lo que no se reconoce, dudoso con su motivo); y las filas al borrador de
//   la Fase 4 con la decisión de Josué (C-94): entran las válidas, se rechazan solo las que provocan una coincidencia
//   nueva o agravada (N-1) o que no se pueden interpretar, nunca el archivo entero. Todos los datos son DE PRUEBA.
// ---------------------------------------------------------------------------
import { readFileSync } from 'node:fs';
import {
  interpretarHora, interpretarHoras, interpretarDia, tablaDeTexto, interpretarCeldas, importarFilasEnBorrador, TEXTOS_IMPORTACION,
  cajasATabla, CONFIANZA_MINIMA, palabrasDePdf, PALABRAS_MINIMAS_PDF, ladoParaReleer, alturaTipica, ALTURA_LETRA, LADO_PRIMERA_LECTURA, LADO_TOPE, prepararImportacion, corregirFila, marcarFila, revisarImportacion, incorporarImportacion,
} from '../src/lib/importacionHorario.js';
import {
  abrirBorrador, deshacerEnBorrador, confirmarBorradorEnEstado, componerBorrador,
} from '../src/lib/borradorHorario.js';
import { resolverDia } from '../src/lib/horario.js';

let n = 0; let fallos = 0;
const ok = (c, m, d = '') => { n += 1; if (c) console.log(`  ✓ ${m}`); else { fallos += 1; console.log(`  ✗ ${m}${d ? ` — ${d}` : ''}`); } };
const seccion = (t) => console.log(`\n── ${t} ──`);
const HOY = '2026-11-30'; // lunes
const opc = { hoy: HOY };
const col = (p, dias = [1, 2, 3, 4, 5]) => dias.map((dia) => ({ id: `${p}${dia}`, dia, posicion: dia - 1 }));
const H = (id, nombre, extra = {}) => ({ id, nombre, activo: true, archivado: false, columnas: col(id[0]), filas: [], ...extra });
const B = (id, horarioId, dia, inicio, fin, actividadId) => ({ id, horarioId, columnaId: `${horarioId[0]}${dia}`, inicio, fin, actividadId });
/* Instituto (activo): Mates lunes 10–11. Conservatorio (activo): Piano lunes 12–13 y martes 16–17. Verano (desactivado). */
const BASE = () => ({
  version: 1,
  testigo: { revision: 'r-1', base: 'r-0' },
  horarios: [H('ins', 'Instituto', { tipo: 'otro' }), H('con', 'Conservatorio', { tipo: 'otro' }), H('ver', 'Verano', { activo: false })],
  actividades: [
    { id: 'a-mat', nombre: 'Mates', color: '#111111' },
    { id: 'a-pia', nombre: 'Piano', color: '#333333' },
  ],
  bloques: [B('m', 'ins', 1, '10:00', '11:00', 'a-mat'), B('p', 'con', 1, '12:00', '13:00', 'a-pia'), B('p2', 'con', 2, '16:00', '17:00', 'a-pia')],
  excepciones: [],
  completadas: [],
});
const abrir = (e, id = 'ins') => { const r = abrirBorrador(e, id, opc); if (!r.ok) throw new Error(r.motivo); return r.borrador; };
const F = (dia, inicio, fin, nombre) => ({ dia, inicio, fin, nombre });

seccion('1. Horas (docs/19 §10.1, paso 5)');
{
  const casos = [['8', '08:00'], ['08', '08:00'], ['8:00', '08:00'], ['8.00', '08:00'], ['08.00', '08:00'], ['8h', '08:00'],
    ['8 h', '08:00'], ['8h30', '08:30'], ['8:30h', '08:30'], ['23:59', '23:59']];
  for (const [t, esperado] of casos) ok(interpretarHora(t) === esperado, `«${t}» → ${esperado}`, interpretarHora(t));
  for (const t of ['', '24:00', '8:60', 'ocho', '8:5', '8,00', null, undefined, '3pm']) ok(interpretarHora(t) === '', `«${t}» no se reconoce (no se adivina)`);
  const rangos = [['8:00–9:00', '08:00', '09:00'], ['8-9', '08:00', '09:00'], ['8h–9h', '08:00', '09:00'], ['08.00 - 09.30', '08:00', '09:30'],
    ['de 8 a 9', '08:00', '09:00'], ['De 8:15 a 9:05', '08:15', '09:05'], ['8 a 9', '08:00', '09:00'], ['8:00 — 9:00', '08:00', '09:00'], ['10 hasta 11:30', '10:00', '11:30']];
  for (const [t, i, f] of rangos) { const r = interpretarHoras(t); ok(r && r.inicio === i && r.fin === f, `«${t}» → ${i}–${f}`, JSON.stringify(r)); }
  for (const t of ['9-8', '8-8', '8', '8-9-10', 'recreo', '', '23-1']) ok(interpretarHoras(t) === null, `«${t}» no es un intervalo válido (ni se reordena ni cruza la medianoche)`);
}

seccion('2. Días');
{
  const casos = [['Lunes', 1], ['lunes', 1], ['LUN', 1], ['L', 1], ['Martes', 2], ['M', 2], ['mar', 2], ['Miércoles', 3], ['miercoles', 3],
    ['Mié.', 3], ['X', 3], ['mi', 3], ['Jueves', 4], ['J', 4], ['Viernes', 5], ['V', 5], ['Sábado', 6], ['sab', 6], ['S', 6], ['Domingo', 7], ['D', 7], ['  lunes  ', 1]];
  for (const [t, d] of casos) ok(interpretarDia(t) === d, `«${t}» → ${d}`, String(interpretarDia(t)));
  for (const t of ['', 'Hora', 'Lunesx', 'monday', '1', null]) ok(interpretarDia(t) === null, `«${t}» no es un día`);
}

seccion('3. Texto pegado → tabla → filas');
{
  const pegado = 'Hora\tLunes\tMartes\tRecreo?\n8:00-9:00\tLengua\t\tAlgo\n\n9-10\t\tHistoria\t\nxx\tFísica\t\t\n';
  const t = tablaDeTexto(pegado);
  ok(t.length === 4 && t[0][1] === 'Lunes' && t[1][1] === 'Lengua', 'separa por tabuladores y quita las líneas vacías');
  ok(tablaDeTexto('Hora;Lunes\r\n8-9;Mates').length === 2 && tablaDeTexto('Hora;Lunes\r\n8-9;Mates')[1][1] === 'Mates', 'sin tabuladores, por punto y coma (y CRLF)');
  ok(tablaDeTexto('').length === 0 && tablaDeTexto(null).length === 0, 'nada → tabla vacía');
  const { filas, columnasSinDia } = interpretarCeldas(t);
  ok(columnasSinDia.length === 1 && columnasSinDia[0] === 3, 'dice qué columna no tiene un día reconocible');
  const lengua = filas.find((f) => f.nombre === 'Lengua');
  ok(lengua && lengua.dia === 1 && lengua.inicio === '08:00' && lengua.fin === '09:00' && lengua.dudosos.length === 0, 'Lengua: lunes 8–9, sin dudas');
  const historia = filas.find((f) => f.nombre === 'Historia');
  ok(historia && historia.dia === 2 && historia.inicio === '09:00', 'Historia: martes 9–10');
  const algo = filas.find((f) => f.nombre === 'Algo');
  ok(algo && algo.dia === null && algo.dudosos.includes('dia'), 'una columna sin día: no se descarta, sale dudosa por el día');
  const fisica = filas.find((f) => f.nombre === 'Física');
  ok(fisica && fisica.inicio === '' && fisica.dudosos.includes('hora'), 'una hora ilegible: sin horas inventadas, dudosa por la hora');
  ok(filas.length === 4, 'las celdas vacías no son actividades', String(filas.length));
  ok(filas.every((f) => f.origen && Number.isInteger(f.origen.fila)), 'cada fila sabe de qué celda salió (para resaltarla en la revisión)');
  ok(interpretarCeldas([]).filas.length === 0 && interpretarCeldas(null).filas.length === 0, 'tabla vacía o rota → ninguna fila');
  ok(Object.values(TEXTOS_IMPORTACION.dudoso).every((x) => /^Revisa /.test(x)), 'cada duda tiene su palabra («Revisa la hora»), no solo un color');
}

seccion('3 bis. Palabras con su caja → tabla (docs/19 §10.1, paso 4)');
{
  /* Un horario de prueba «fotografiado»: columnas cada 200 px, filas cada 60 px, palabras de 20 px de alto. */
  const W = (texto, x, y, confianza = 95) => ({ texto, x0: x, y0: y, x1: x + texto.length * 10, y1: y + 20, confianza });
  const X = { h: 20, 1: 220, 2: 420, 3: 620 };
  const palabras = [
    W('IES', 220, -80), W('Horario', 260, -80), W('1ºB', 350, -80), // título: no entra
    W('Hora', X.h, 0), W('Lunes', X[1], 2), W('Martes', X[2], -2), W('Miércoles', X[3], 1),
    W('8:00', X.h, 60), W('-', X.h + 45, 60), W('9:00', X.h + 60, 60), W('Matemáticas', X[1], 61), W('Lengua', X[3], 59),
    W('9:00-10:00', X.h, 120), W('Educación', X[2], 120), W('Física', X[2] + 100, 121),
    W('Ciencias', X[1], 145), // segunda línea de una celda de la fila de las 9 (sin hora): continuación
    W('10-11', X.h, 200), W('Hstoria', X[1], 200, 40), W('Música', X[3], 200),
  ];
  const r = cajasATabla(palabras);
  ok(r.cabecera && r.tabla.length === 4, 'reconoce la cabecera de días y tres filas (el título no entra)', JSON.stringify(r.tabla));
  ok(r.tabla[0].slice(1).join() === 'Lunes,Martes,Miércoles' && r.tabla[0][0] === 'Hora', 'las columnas salen de los días de la cabecera');
  ok(r.tabla[1][0] === '8:00 - 9:00' && r.tabla[1][1] === 'Matemáticas' && r.tabla[1][2] === '' && r.tabla[1][3] === 'Lengua', 'cada celda en la columna de su día (y la vacía, vacía)', JSON.stringify(r.tabla[1]));
  ok(r.tabla[2][2] === 'Educación Física', 'dos palabras juntas son una celda');
  ok(r.tabla[2][1] === 'Ciencias' && (r.marcas['2,1'] || []).includes('partida'), 'una línea sin hora continúa la fila de arriba, marcada «partida»', JSON.stringify(r.marcas));
  ok((r.marcas['3,1'] || []).includes('confianza') && !r.marcas['3,3'], 'una palabra poco segura marca su celda (y solo la suya)');
  const { filas } = interpretarCeldas(r.tabla, { marcas: r.marcas });
  const hist = filas.find((f) => f.nombre === 'Hstoria');
  ok(hist && hist.dia === 1 && hist.inicio === '10:00' && hist.dudosos.includes('confianza'), 'la duda de la lectura llega a la fila, para revisarla');
  ok(filas.find((f) => f.nombre === 'Lengua')?.dia === 3 && filas.find((f) => f.nombre === 'Educación Física')?.inicio === '09:00', 'y lo demás, a su día y su hora');
  ok(filas.filter((f) => f.dudosos.length === 0).length === 4, 'las demás, sin dudas', JSON.stringify(filas.map((f) => [f.nombre, f.dudosos])));
  ok(Number.isFinite(CONFIANZA_MINIMA) && CONFIANZA_MINIMA > 0 && CONFIANZA_MINIMA < 100, 'el umbral de confianza es un número de la escala del OCR');
  const sinCab = cajasATabla([W('8:00-9:00', 0, 0), W('Mates', 200, 0)]);
  ok(!sinCab.cabecera && sinCab.tabla.length === 0, 'sin cabecera de días no se inventa una tabla');
  ok(!cajasATabla([]).cabecera && !cajasATabla(null).cabecera && !cajasATabla([{ texto: 'x' }, { texto: 'Lunes', x0: 5, y0: 5, x1: 1, y1: 1 }]).cabecera, 'cajas vacías o rotas: nada');
  /* Torcida: la foto un poco inclinada (±6 px por fila) sigue dando las mismas filas. */
  const torcida = palabras.map((p, i) => ({ ...p, y0: p.y0 + (i % 3) * 3, y1: p.y1 + (i % 3) * 3 }));
  ok(JSON.stringify(cajasATabla(torcida).tabla) === JSON.stringify(r.tabla), 'una foto algo torcida da la misma tabla');
  /* Girada de verdad (≈1,7°, como una foto hecha con el móvil): a lo ancho, la cabecera baja más de media línea. Sin
     enderezarla se partía en dos (medido con una imagen de prueba en `docs/22` §8). */
  const girada = palabras.map((p) => ({ ...p, y0: p.y0 + 0.03 * p.x0, y1: p.y1 + 0.03 * p.x0 }));
  ok(JSON.stringify(cajasATabla(girada).tabla) === JSON.stringify(r.tabla), 'una foto girada de verdad (pendiente 0,03) se endereza y da la misma tabla', JSON.stringify(cajasATabla(girada).tabla));
  const muyGirada = palabras.map((p) => ({ ...p, y0: p.y0 + 0.3 * p.x0, y1: p.y1 + 0.3 * p.x0 }));
  ok(JSON.stringify(cajasATabla(muyGirada).tabla) !== JSON.stringify(r.tabla), '…pero no se adivina un giro grande (más de unos 6°): no se endereza');
}

seccion('4. Al borrador: entran las válidas (C-94)');
{
  const e = BASE(); const antes = JSON.stringify(e);
  const b = abrir(e);
  const r = importarFilasEnBorrador(e, b, [F(2, '08:00', '09:00', 'Lengua'), F(3, '08:00', '09:00', 'Mates'), F(1, '08:00', '09:00', 'Historia')], opc);
  ok(!r.error && r.aceptadas.length === 3 && r.rechazadas.length === 0, 'tres filas válidas: las tres entran');
  ok(JSON.stringify(e) === antes && b.estado.bloques.length === 3, 'no cambia lo que recibe (ni lo confirmado ni el borrador de entrada)');
  const ins = r.borrador.estado.bloques.filter((x) => x.horarioId === 'ins');
  ok(ins.length === 4, 'el borrador tiene las tres nuevas más Mates', String(ins.length));
  ok(r.borrador.estado.actividades.filter((a) => a.nombre === 'Mates').length === 1, 'Mates del archivo reutiliza la actividad Mates (no la duplica)');
  ok(r.borrador.estado.bloques.filter((x) => x.horarioId !== 'ins').length === 2, 'no toca otros horarios');
  ok(r.borrador.pasos.length === 1, 'toda la importación es UN paso del borrador');
  const d = deshacerEnBorrador(r.borrador);
  ok(d.aplicado && d.borrador.estado.bloques.length === 3, '…y un Deshacer la quita entera');
  const c = confirmarBorradorEnEstado(e, r.borrador, opc);
  ok(c.aplicado, 'el borrador importado se puede confirmar (lo aceptado no rompe N-1)', c.motivo);
}

seccion('5. Se rechazan solo las que provocan coincidencias nuevas o agravadas');
{
  const e = BASE(); const b = abrir(e);
  const filas = [
    F(1, '12:30', '13:30', 'Dibujo'), // coincide con Piano (Conservatorio, activo): nueva → fuera
    F(1, '10:30', '11:30', 'Física'), // coincide con Mates (mismo horario): nueva → fuera
    F(2, '08:00', '09:00', 'Lengua'), // válida
    F(4, '08:00', '09:00', 'Inglés'), // válida
    F(4, '08:30', '09:30', 'Francés'), // se pisa con Inglés, del mismo archivo: D-I5, ninguna de las dos entra
    F(5, '08:00', '09:00', 'Música'), // válida
  ];
  const r = importarFilasEnBorrador(e, b, filas, opc);
  ok(!r.error, 'el archivo no se rechaza entero');
  ok(r.aceptadas.map((x) => x.indice).join() === '2,5', 'entran Lengua y Música', r.aceptadas.map((x) => x.indice).join());
  ok(r.rechazadas.map((x) => x.indice).join() === '0,1,3,4', 'se quedan fuera Dibujo, Física, Inglés y Francés', r.rechazadas.map((x) => x.indice).join());
  ok(r.rechazadas.filter((x) => x.indice < 2).every((x) => x.motivo === 'coincide'), 'Dibujo y Física, por coincidir con el horario (N-1)');
  /* D-I5 (Josué, 2026-12-05) da la vuelta a la comprobación anterior («entra la primera»): no se elige ninguna. */
  const ing = r.rechazadas.find((x) => x.indice === 3); const fra = r.rechazadas.find((x) => x.indice === 4);
  ok(ing.motivo === 'interna' && fra.motivo === 'interna', 'D-I5: Inglés y Francés se pisan entre sí y NO entra ninguna (antes entraba la primera)');
  ok(ing.con.join() === '4' && fra.con.join() === '3' && ing.texto === TEXTOS_IMPORTACION.rechazo.interna, '…cada una dice con cuál se pisa, en palabras');
  const dibujo = r.rechazadas.find((x) => x.indice === 0);
  ok(dibujo.lineas.some((l) => /Piano/.test(l)) && dibujo.texto === TEXTOS_IMPORTACION.rechazo.coincide, '…con su motivo y con qué coincidiría', JSON.stringify(dibujo.lineas));
  ok(r.rechazadas.every((x) => x.fila === filas[x.indice]), 'lo rechazado se conserva tal cual, para corregirlo (importación preparada)');
  ok(confirmarBorradorEnEstado(e, r.borrador, opc).aplicado, 'y el borrador resultante pasa N-1 al confirmar');
  /* Agravada: si el horario ya tiene una coincidencia, alargarla no entra; una fila que no la toca, sí. */
  const conPrevia = BASE();
  conPrevia.bloques.push(B('x', 'ins', 1, '12:30', '13:00', 'a-mat')); // ya coincide 30 min con Piano
  const b2 = abrir(conPrevia);
  const agr = importarFilasEnBorrador(conPrevia, b2, [F(1, '12:00', '13:00', 'Mates'), F(5, '08:00', '09:00', 'Lengua')], opc);
  ok(agr.rechazadas.length === 1 && agr.rechazadas[0].indice === 0 && agr.aceptadas.length === 1, 'una fila que agrava una coincidencia que ya había, fuera; la otra, dentro',
    JSON.stringify(agr.rechazadas.map((x) => x.motivo)));
}

seccion('6. Filas que no se pueden interpretar: fuera, una a una, con su motivo');
{
  const e = BASE(); const b = abrir(e);
  const r = importarFilasEnBorrador(e, b, [
    F(null, '08:00', '09:00', 'Sin día'), F(2, '', '', 'Sin horas'), F(2, '10:00', '09:00', 'Al revés'), F(2, '08:00', '09:00', '  '),
    'basura', null, F(8, '08:00', '09:00', 'Día 8'), F(3, '8:00', '9:00', 'Lengua'),
  ], opc);
  ok(r.aceptadas.length === 1 && r.aceptadas[0].indice === 7, 'solo entra la válida (y acepta «8:00» sin cero)');
  ok(r.rechazadas.map((x) => x.motivo).join() === 'dia,hora,hora,nombre,nombre,nombre,dia', 'cada una con su motivo', r.rechazadas.map((x) => x.motivo).join());
  ok(r.rechazadas.every((x) => typeof x.texto === 'string' && x.texto), '…en palabras');
}

seccion('7. Horario desactivado: N-1 se comprueba al activarlo (como en la Fase 4)');
{
  const e = BASE(); const b = abrir(e, 'ver');
  const r = importarFilasEnBorrador(e, b, [F(1, '12:00', '13:00', 'Piano en verano'), F(1, '13:00', '14:00', 'Otra')], opc);
  /* Un horario desactivado no está en la agenda: no coincide con nada todavía. Activarlo lo comprobará (B-1). */
  ok(r.aceptadas.length === 2, 'sin agenda, ninguna fila provoca coincidencias con el horario (la activación lo comprobará); tocarse no es pisarse');
  const entreSi = importarFilasEnBorrador(e, b, [F(1, '12:00', '13:00', 'Piano en verano'), F(1, '12:30', '13:30', 'Otra')], opc);
  ok(entreSi.aceptadas.length === 0 && entreSi.rechazadas.every((x) => x.motivo === 'interna'), '…pero dos filas que se pisan entre sí no entran tampoco aquí (D-I5)');
  ok(confirmarBorradorEnEstado(e, r.borrador, opc).aplicado, '…igual que un borrador hecho a mano de un horario desactivado');
}

seccion('8. Nada se escribe y nada se fuerza fuera del borrador');
{
  const e = BASE(); const b = abrir(e);
  const r = importarFilasEnBorrador(e, b, [], opc);
  ok(!r.error && r.borrador === b && r.aceptadas.length === 0, 'sin filas, el mismo borrador');
  const todas = importarFilasEnBorrador(e, b, [F(1, '12:00', '13:00', 'Dibujo')], opc);
  ok(todas.borrador === b && todas.rechazadas.length === 1, 'si no entra ninguna, el borrador no cambia (ni un paso vacío)');
  ok(importarFilasEnBorrador(e, null, [F(1, '08:00', '09:00', 'X')], opc).error, 'sin borrador, error y nada hecho');
  ok(importarFilasEnBorrador(e, b, [F(1, '08:00', '09:00', 'X')], { hoy: '2026-02-30' }).error, 'sin un día válido, error (no se comprueba a medias)');
  /* Si lo confirmado ya no tiene ese horario (lo borraron mientras), no se puede comprobar: ninguna fila entra. */
  const sinIns = { ...e, horarios: e.horarios.filter((h) => h.id !== 'ins'), bloques: e.bloques.filter((x) => x.horarioId !== 'ins') };
  const nc = importarFilasEnBorrador(sinIns, b, [F(2, '08:00', '09:00', 'Lengua')], opc);
  ok(nc.aceptadas.length === 0 && nc.rechazadas[0]?.motivo === 'sin_comprobar' && nc.borrador === b, 'sin poder comprobar N-1, la fila no entra (nunca es un sí)', JSON.stringify(nc.rechazadas.map((x) => x.motivo)));
  const fuente = readFileSync(new URL('../src/lib/importacionHorario.js', import.meta.url), 'utf8');
  ok(!/forzar\s*:\s*true/.test(fuente), 'el motor de la importación no pasa `forzar`');
  ok(!/saveData|guardarHorario|guardarOperacion|localStorage|fetch\(|https?:\/\//.test(fuente.replace(/\/\*[\s\S]*?\*\//g, '')), 'ni escribe, ni guarda, ni contacta con nada');
  const compuesto = componerBorrador(e, importarFilasEnBorrador(e, b, [F(2, '08:00', '09:00', 'Lengua')], opc).borrador);
  ok(resolverDia(compuesto, '2026-12-01').some((x) => /Lengua/.test(x.titulo || x.nombre || '')), 'lo importado aparece en la agenda del borrador compuesto (martes)');
}

seccion('3 ter. A qué tamaño se lee una foto (medido con imágenes de prueba, docs/22 §8)');
{
  const P = (h) => ({ texto: 'x', x0: 0, y0: 0, x1: 10, y1: h });
  ok(alturaTipica([P(10), P(20), P(30)]) === 20 && alturaTipica([]) === 0 && alturaTipica([null, { texto: 'x' }, P(12)]) === 12, 'la altura típica es la mediana (y lo roto no cuenta)');
  ok(alturaTipica([P(10), P(12), P(100)]) === 12, '…la mediana y no la media: un título enorme o un borde leído como letra no la cambia');
  ok(ladoParaReleer(22, 1600, 1920) === null && ladoParaReleer(ALTURA_LETRA.min, 1600, 2000) === null && ladoParaReleer(ALTURA_LETRA.max, 1600, 2000) === null, 'con la letra entre 16 y 30 px, la primera lectura vale');
  ok(ladoParaReleer(43, 1600, 2262) === Math.round(1600 * 24 / 43), 'letra grande (43 px, la foto que leía basura): se relee más pequeña, para que quede en 24 px', String(ladoParaReleer(43, 1600, 2262)));
  ok(ladoParaReleer(13, 940, 940) === Math.round(940 * 24 / 13), 'letra pequeña (13 px): se relee más grande…');
  ok(ladoParaReleer(5, 1000, 1000) === 2000 && ladoParaReleer(5, 1600, 3000) === LADO_TOPE, '…pero nunca por encima del doble del original ni del tope');
  ok(ladoParaReleer(200, 1600, 3000) === 400, '…ni por debajo de 400 px');
  ok(ladoParaReleer(10, 1000, 510) === null && ladoParaReleer(31, 1600, 2000) === Math.round(1600 * 24 / 31), 'si el tope deja un cambio de menos de 50 px, no se relee (31 px, sí)');
  /* Se da la vuelta a «sin palabras, no se relee»: medido, una foto con la letra muy grande no daba NI UNA palabra (y por
     tanto ninguna altura que medir), y a la mitad daba la tabla entera. */
  ok(ladoParaReleer(0, 933, 933) === 467 && ladoParaReleer(0, 1600, 2000) === 800, 'sin ni una palabra: se prueba una vez a la mitad (antes no se releía)');
  ok(ladoParaReleer(0, 700, 700) === null, '…pero no por debajo de 400 px');
  ok(ladoParaReleer(NaN, 1600, 2000) === null && ladoParaReleer(20, 0, 2000) === null && ladoParaReleer(undefined, 1600, 2000) === null, 'sin una altura que sea un número o sin tamaño, nada');
  ok(LADO_PRIMERA_LECTURA === 1600 && LADO_TOPE === 3000, 'la primera lectura, a 1600 px como mucho; el tope, 3000');
}

seccion('9. Duplicados (D-I4): no se importan, y se dice por qué');
{
  const e = BASE(); const b = abrir(e);
  const filas = [
    F(1, '10:00', '11:00', 'mates '), // la misma que Mates del horario (sin mayúsculas ni espacios): duplicado
    F(2, '08:00', '09:00', 'Lengua'), // válida
    F(2, '08:00', '09:00', 'LENGUA'), // repetida de la anterior: una sola vez
    F(1, '10:00', '11:00', 'Física'), // misma hora que Mates pero otra actividad: NO es duplicado, coincide (N-1)
    F(3, '08:00', '09:00', 'Lengua'), // mismo nombre, otro día: no es duplicado
  ];
  const r = importarFilasEnBorrador(e, b, filas, opc);
  ok(r.aceptadas.map((x) => x.indice).join() === '1,4', 'entran Lengua (martes) y Lengua (miércoles)', r.aceptadas.map((x) => x.indice).join());
  const m = (i) => r.rechazadas.find((x) => x.indice === i);
  ok(m(0).motivo === 'duplicado' && m(0).texto === TEXTOS_IMPORTACION.rechazo.duplicado, 'la que ya está en el horario: duplicado, con su motivo');
  ok(m(2).motivo === 'repetida' && m(2).de === 1, 'la repetida dentro de lo importado: «repetida», con cuál es la primera');
  ok(m(3).motivo === 'coincide', 'otra actividad a la misma hora no es un duplicado: es una coincidencia (N-1)');
  ok(r.borrador.estado.bloques.filter((x) => x.horarioId === 'ins').length === 3, 'en el borrador, Mates + las dos Lenguas: nada repetido');
  /* Duplicado de lo que ya está en el BORRADOR (lo hecho a mano antes de importar), no solo en lo confirmado. */
  const r1 = importarFilasEnBorrador(e, b, [F(2, '08:00', '09:00', 'Lengua')], opc);
  const r2 = importarFilasEnBorrador(e, r1.borrador, [F(2, '08:00', '09:00', 'Lengua')], opc);
  ok(r2.aceptadas.length === 0 && r2.rechazadas[0].motivo === 'duplicado' && r2.borrador === r1.borrador, 'importar dos veces lo mismo: la segunda vez, todo duplicado y el borrador no cambia');
  /* Un duplicado no cuenta como coincidencia interna con su original. */
  const r3 = importarFilasEnBorrador(e, b, [F(4, '08:00', '09:00', 'Inglés'), F(4, '08:00', '09:00', 'inglés')], opc);
  ok(r3.aceptadas.length === 1 && r3.rechazadas[0].motivo === 'repetida', 'dos copias de la misma fila: entra una, la otra «repetida» (no es un conflicto que decidir)');
}

seccion('10. La importación preparada y su revisión (pantalla): dudosos, conflictos, descartes, incorporar');
{
  const e = BASE(); const b = abrir(e);
  const leidas = [
    { ...F(2, '08:00', '09:00', 'Lengua'), dudosos: [] },
    { ...F(2, '09:00', '10:00', 'Hstoria'), dudosos: ['confianza'] },
    { ...F(3, '08:00', '09:00', 'Inglés'), dudosos: [] },
    { ...F(3, '08:30', '09:30', 'Francés'), dudosos: [] },
    { dia: null, inicio: '11:00', fin: '12:00', nombre: 'Taller', dudosos: ['dia'] },
    { ...F(1, '10:00', '11:00', 'Mates'), dudosos: [] },
  ];
  let p = prepararImportacion(leidas);
  ok(p.filas.length === 6 && p.filas.every((f, i) => f.id === `f${i + 1}` && !f.revisada && !f.descartada), 'cada fila con su id, sin revisar ni descartar');
  const est = (rev, id) => rev.filas.find((f) => f.id === id);
  let rev = revisarImportacion(e, b, p, opc);
  ok(!rev.error, 'la revisión no falla');
  ok(est(rev, 'f1').estado === 'lista', 'Lengua: lista');
  ok(est(rev, 'f2').estado === 'por_revisar', 'la dudosa por la lectura: por revisar (no entra sin tocarla)');
  ok(est(rev, 'f3').motivo === 'interna' && est(rev, 'f3').con.join() === 'f4' && est(rev, 'f4').con.join() === 'f3', 'Inglés y Francés: coinciden entre sí, con ids de fila');
  ok(est(rev, 'f5').estado === 'rechazada' && est(rev, 'f5').motivo === 'dia', 'sin día: no se puede añadir (hay que corregirla)');
  ok(est(rev, 'f6').motivo === 'duplicado', 'Mates: duplicada');
  ok(rev.cuenta.lista === 1 && rev.cuenta.por_revisar === 1 && rev.cuenta.rechazada === 4, 'la cuenta', JSON.stringify(rev.cuenta));
  /* Resolver: Francés, a otra hora (corregir es revisar); Historia, «Está bien»; Taller, su día; Mates, no importar. */
  p = corregirFila(p, 'f4', { inicio: '09:00', fin: '10:00' });
  p = marcarFila(p, 'f2', { revisada: true });
  p = corregirFila(p, 'f5', { dia: '5' });
  p = marcarFila(p, 'f6', { descartada: true });
  rev = revisarImportacion(e, b, p, opc);
  ok(['f1', 'f2', 'f3', 'f4', 'f5'].every((id) => est(rev, id).estado === 'lista'), 'resuelto todo, las cinco están listas', JSON.stringify(rev.filas.map((f) => f.estado)));
  ok(est(rev, 'f6').estado === 'descartada' && rev.cuenta.descartada === 1, 'la descartada no se importa');
  ok(p.filas.find((f) => f.id === 'f5').dia === 5 && p.filas.find((f) => f.id === 'f4').revisada, 'corregir guarda el dato y la marca revisada');
  const antesE = JSON.stringify(e); const antesB = JSON.stringify(b);
  const inc = incorporarImportacion(e, b, p, opc);
  ok(!inc.error && inc.incorporadas.join() === 'f1,f2,f3,f4,f5', 'incorporar añade las cinco listas', inc.incorporadas.join());
  ok(inc.borrador.pasos.length === 1 && deshacerEnBorrador(inc.borrador).borrador.estado.bloques.length === 3, 'en UN paso del borrador: Deshacer la quita entera');
  ok(inc.preparada.filas.map((f) => f.id).join() === 'f6', 'en la importación queda solo lo no incorporado');
  ok(JSON.stringify(e) === antesE && JSON.stringify(b) === antesB, 'no cambia ni lo confirmado ni el borrador de entrada');
  ok(confirmarBorradorEnEstado(e, inc.borrador, opc).aplicado, 'y el borrador resultante pasa N-1 al confirmar');
  /* Con algo sin resolver, solo entran las listas; lo demás se queda en la importación. */
  const p2 = prepararImportacion(leidas);
  const inc2 = incorporarImportacion(e, b, p2, opc);
  ok(inc2.incorporadas.join() === 'f1' && inc2.preparada.filas.length === 5, 'sin resolver: entra solo la lista; las otras cinco se quedan para corregirlas');
  /* La dudosa sin revisar cuenta para los conflictos internos: no se da por libre la hora de una fila sin mirar. */
  const p3 = prepararImportacion([{ ...F(4, '08:00', '09:00', 'Química'), dudosos: ['confianza'] }, { ...F(4, '08:30', '09:30', 'Física'), dudosos: [] }]);
  const rev3 = revisarImportacion(e, b, p3, opc);
  ok(rev3.filas.every((f) => f.motivo === 'interna'), 'una fila por revisar que se pisa con otra: las dos, «coinciden entre sí»');
  ok(incorporarImportacion(e, b, p3, opc).incorporadas.length === 0, '…y no entra ninguna');
  /* Resolver un conflicto interno eligiendo cuál no importar: la otra queda libre (D-I5, lo decide Josué). */
  const p4 = marcarFila(p3, 'f1', { descartada: true });
  const rev4 = revisarImportacion(e, b, p4, opc);
  ok(rev4.filas.find((f) => f.id === 'f2').estado === 'lista' && rev4.filas.find((f) => f.id === 'f1').estado === 'descartada', '«No importar» una de las dos: la otra queda lista');
  ok(incorporarImportacion(e, b, p4, opc).incorporadas.join() === 'f2', '…y entra solo esa');
  ok(revisarImportacion(e, b, marcarFila(p4, 'f1', { descartada: false }), opc).filas.every((f) => f.motivo === 'interna'), '«Volver a incluir» la devuelve al conflicto');
  /* Sin filas listas, nada cambia. */
  const nada = incorporarImportacion(e, b, prepararImportacion([F(1, '10:00', '11:00', 'Mates')]), opc);
  ok(nada.borrador === b && nada.incorporadas.length === 0, 'nada listo: el borrador, igual');
  ok(revisarImportacion(e, null, p, opc).error, 'sin borrador, la revisión da error');
  ok(prepararImportacion([null, 'x', F(1, '08:00', '09:00', 'A')]).filas.length === 1, 'lo que no es una fila no entra en la importación');
  ok(corregirFila(prepararImportacion([F(1, '08:00', '09:00', 'A')]), 'f1', { dia: 9, otro: 'x' }).filas[0].dia === null
    && !('otro' in corregirFila(prepararImportacion([F(1, '08:00', '09:00', 'A')]), 'f1', { otro: 'x' }).filas[0]), 'corregir solo admite día (1–7), horas y nombre');
}

/* ── 11 · PDF (I-4): documentos de verdad, leídos con pdf.js (la misma librería que usa la app, en su versión para
   Node). Los PDF se escriben aquí byte a byte (datos de prueba): uno con una tabla, uno con dos páginas, uno sin la fila
   de los días, una página en blanco, uno malformado y uno vacío. Lo que se comprueba es lo que hace `ocrHorario.js` con
   cada página: `getTextContent` → `palabrasDePdf` → (≥ PALABRAS_MINIMAS_PDF, si no, OCR) → `cajasATabla` →
   `interpretarCeldas`. El OCR de una página escaneada se prueba en Chromium (MH15), donde hay lienzo. */
seccion('11 · PDF de verdad (pdf.js)');
{
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const esc = (t) => [...t].map((c) => (c.charCodeAt(0) > 126 ? `\\${c.charCodeAt(0).toString(8)}` : /[()\\]/.test(c) ? `\\${c}` : c)).join('');
  /* Un PDF mínimo y válido: Helvetica, WinAnsi (las letras con acento en octal), una tabla de textos por página. */
  const hacerPdf = (paginas) => {
    const objs = [];
    const add = (cuerpo) => { objs.push(cuerpo); return objs.length; };
    const fuente = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    const raiz = add(null); const arbol = add(null);
    const hijos = [];
    for (const textos of paginas) {
      const flujo = textos.map(([x, y, t]) => `BT /F1 12 Tf ${x} ${y} Td (${esc(t)}) Tj ET`).join('\n');
      const c = add(`<< /Length ${Buffer.byteLength(flujo, 'latin1')} >>\nstream\n${flujo}\nendstream`);
      hijos.push(add(`<< /Type /Page /Parent ${arbol} 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 ${fuente} 0 R >> >> /Contents ${c} 0 R >>`));
    }
    objs[raiz - 1] = `<< /Type /Catalog /Pages ${arbol} 0 R >>`;
    objs[arbol - 1] = `<< /Type /Pages /Kids [${hijos.map((h) => `${h} 0 R`).join(' ')}] /Count ${hijos.length} >>`;
    let out = '%PDF-1.4\n'; const pos = [];
    objs.forEach((o, i) => { pos.push(Buffer.byteLength(out, 'latin1')); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
    const xref = Buffer.byteLength(out, 'latin1');
    out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${pos.map((q) => `${String(q).padStart(10, '0')} 00000 n \n`).join('')}`;
    out += `trailer\n<< /Size ${objs.length + 1} /Root ${raiz} 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
    return new Uint8Array(Buffer.from(out, 'latin1'));
  };
  /* Lo que hace `leerArchivoDeHorario` con un PDF, sin el OCR: páginas de palabras, o `escaneada` si no llega. */
  const leerPdf = async (bytes) => {
    let pdf;
    try { pdf = await pdfjs.getDocument({ data: bytes, verbosity: 0, isEvalSupported: false }).promise; } catch { return { error: 'pdf' }; }
    const paginas = [];
    for (let i = 1; i <= pdf.numPages; i++) {
      const pg = await pdf.getPage(i);
      const v = pg.getViewport({ scale: 1 });
      const pal = palabrasDePdf((await pg.getTextContent()).items, v.height);
      paginas.push(pal.length >= PALABRAS_MINIMAS_PDF ? pal : 'escaneada');
    }
    await pdf.destroy();
    return { paginas };
  };
  const filasDe = (pal) => { const t = cajasATabla(pal); return t.cabecera ? interpretarCeldas(t.tabla, { marcas: t.marcas }).filas : null; };
  const corta = (f) => f.map((x) => `${x.dia} ${x.inicio}-${x.fin} ${x.nombre}${x.dudosos && x.dudosos.length ? ' ?' : ''}`).join(' | ');
  const TABLA = [[50, 700, 'Hora'], [160, 700, 'Lunes'], [280, 700, 'Martes'], [400, 700, 'Miércoles'],
    [50, 670, '8:00-9:00'], [160, 670, 'Lengua'], [280, 670, 'Inglés'], [400, 670, 'Música'],
    [50, 640, '9:00-10:00'], [160, 640, 'Historia'], [400, 640, 'Educación física']];

  const r1 = await leerPdf(hacerPdf([TABLA]));
  ok(!r1.error && r1.paginas.length === 1 && Array.isArray(r1.paginas[0]), 'un PDF con texto se abre y su página tiene texto (no va al OCR)', JSON.stringify(r1).slice(0, 200));
  const p1 = r1.paginas[0];
  ok(p1.every((w) => w.x1 > w.x0 && w.y1 > w.y0 && w.confianza === null), 'cada palabra con su caja (y hacia abajo) y sin confianza (no es OCR)');
  ok(p1.find((w) => w.texto === 'Lunes').y0 < p1.find((w) => w.texto === 'Lengua').y0, 'la fila de arriba del PDF queda arriba');
  const f1 = filasDe(p1);
  ok(f1 && corta(f1) === '1 08:00-09:00 Lengua | 2 08:00-09:00 Inglés | 3 08:00-09:00 Música | 1 09:00-10:00 Historia | 3 09:00-10:00 Educación física',
    'la tabla del PDF da sus cinco actividades, con los acentos y el nombre de dos palabras', f1 ? corta(f1) : 'sin cabecera');

  const r2 = await leerPdf(hacerPdf([TABLA, [[50, 700, 'Hora'], [160, 700, 'Jueves'], [280, 700, 'Viernes'], [50, 670, '16:00-17:00'], [160, 670, 'Piano']]]));
  ok(r2.paginas.length === 2 && corta(filasDe(r2.paginas[1]) || []) === '4 16:00-17:00 Piano', 'dos páginas: cada una se lee por separado', JSON.stringify(r2.paginas[1]).slice(0, 120));

  const r3 = await leerPdf(hacerPdf([[[50, 700, 'Apuntes de clase'], [50, 670, 'Tema 1: los verbos'], [50, 640, 'Ejercicios para el lunes 8:00']]]));
  ok(Array.isArray(r3.paginas[0]) && filasDe(r3.paginas[0]) === null, 'un PDF con texto pero sin la fila de los días: no se inventa una tabla');

  const r4 = await leerPdf(hacerPdf([[]]));
  ok(!r4.error && r4.paginas[0] === 'escaneada', 'una página sin texto (escaneada o en blanco) va al OCR, no se da por vacía');
  const r5 = await leerPdf(hacerPdf([[[50, 700, 'Lunes'], [50, 670, 'Mates']]]));
  ok(r5.paginas[0] === 'escaneada', `con menos de ${PALABRAS_MINIMAS_PDF} palabras de texto, también al OCR`);

  ok((await leerPdf(new Uint8Array(Buffer.from('%PDF-1.4\nesto no es un PDF de verdad\n%%EOF', 'latin1')))).error === 'pdf', 'un PDF malformado: error, sin lanzar');
  ok((await leerPdf(new Uint8Array(0))).error === 'pdf', 'un archivo vacío: error, sin lanzar');
  const roto = hacerPdf([TABLA]).slice(0, 300);
  ok((await leerPdf(roto)).error === 'pdf', 'un PDF cortado a la mitad: error, sin lanzar');

  /* palabrasDePdf con datos raros: no se rompe. */
  ok(palabrasDePdf(null, 800).length === 0 && palabrasDePdf([{ str: '  ' }, { str: 'x' }, null], 800).length === 0, 'palabrasDePdf: sin elementos válidos, ninguna palabra');
  const rep = palabrasDePdf([{ str: 'Lunes Martes', transform: [12, 0, 0, 12, 100, 700], width: 120, height: 12 }], 842);
  ok(rep.length === 2 && rep[0].texto === 'Lunes' && rep[1].x0 > rep[0].x1 - 0.01 && Math.abs(rep[1].x1 - 220) < 0.01, 'un elemento con dos palabras se reparte a lo ancho', JSON.stringify(rep));
}

console.log(`\n${fallos ? '✗' : '✓'} Importación de horarios (Fase 5, motor puro): ${n - fallos}/${n}`);
if (fallos) process.exit(1);
