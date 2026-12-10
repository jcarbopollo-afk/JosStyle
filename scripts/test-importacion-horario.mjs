// ---------------------------------------------------------------------------
// HORARIOS · FASE 5 · I-1 e I-2 — EL MOTOR PURO DE LA IMPORTACIÓN (`src/lib/importacionHorario.js`, `docs/22`).
//   Horas, días y tablas a filas sin adivinar (lo que no se reconoce, dudoso con su motivo); y las filas al borrador de
//   la Fase 4 con la decisión de Josué (C-94): entran las válidas, se rechazan solo las que provocan una coincidencia
//   nueva o agravada (N-1) o que no se pueden interpretar, nunca el archivo entero. Todos los datos son DE PRUEBA.
// ---------------------------------------------------------------------------
import { readFileSync } from 'node:fs';
import {
  interpretarHora, interpretarHoras, interpretarDia, tablaDeTexto, interpretarCeldas, importarFilasEnBorrador, TEXTOS_IMPORTACION,
  cajasATabla, CONFIANZA_MINIMA, palabrasDePdf, PALABRAS_MINIMAS_PDF, ladoParaReleer, alturaTipica, ALTURA_LETRA, LADO_PRIMERA_LECTURA, LADO_TOPE, prepararImportacion, corregirFila, marcarFila, revisarImportacion, incorporarImportacion, elegirOpcion, profesorPropuesto, confirmarProfesor, quitarProfesor, notasDeAlternativas, opcionDeFila, TEXTOS_OPCIONES,
  interpretarFranja, analizarCelda, tipoDeParentesis, orientarTabla, esDescanso, DIAS_POR_IDIOMA, puntuarLectura, mejorLectura, ladoAlternativo, regionDeFranjas, sustituirRegion,
  esNombreConParentesis, tituloDelDocumento, contextoDeTitulo, CONTEXTOS_HORARIO, contextoHorario, VERSIONES_HORARIAS, versionesDeFranjas, huecosEntreFranjas,
  analizarDocumento, descansosDeImportacion, confirmarContexto, decidirVersiones, notaDeVersion, idiomaDeLectura, fusionarAcentos,
  grupoDelDocumento, elegirDescanso, nombrarHorario, destinoEsNuevo, destinoDeImportacion,
} from '../src/lib/importacionHorario.js';
import {
  abrirBorrador, deshacerEnBorrador, confirmarBorradorEnEstado, componerBorrador,
  semanaDelBorrador, franjasDelBorrador, guardarHojaEnBorrador, arrastrarEnBorrador, elegirTemporadaEnBorrador, aplicarEnBorrador,
  temporadasDelBorrador, editarFranjaEnBorrador, textoParaComparar, contenidoDelBorrador, rehacerEnBorrador, duplicarEnBorrador,
} from '../src/lib/borradorHorario.js';
import { rejillaSemana, editarBloque, ALCANCES } from '../src/lib/horarioEditor.js';
import { textoCanonico } from '../src/lib/guardiaHorario.js';
import { resolverDia, normalizarHorarioObj, normalizarHorarioTop, normalizarBloque, CAMPOS_CONOCIDOS_HORARIO } from '../src/lib/horario.js';
import {
  temporadasValidas, temporadasDe, temporadaDeFecha, horasEnTemporada, filasEnTemporada, conTemporadas, elegirTemporada,
  ponerHorasDeTemporada, cambiosDeTemporada, PLANTILLAS_TEMPORADAS, filaEnDia, textoDias,
} from '../src/lib/temporadasHorario.js';
import { diasQueMirar, comprobarCambio } from '../src/lib/activarHorario.js';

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
  for (const t of ['', 'Hora', 'Lunesx', 'mañana', '1', null]) ok(interpretarDia(t) === null, `«${t}» no es un día`);
  /* Comprobación dada la vuelta (2026-12-06, encargo de Josué: días en varios idiomas): antes «monday» NO era un día. */
  ok(interpretarDia('monday') === 1, '«monday» ahora sí es lunes (antes no lo era: el importador era solo en castellano)');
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

  /* Un PDF con texto de un instituto catalán: días en catalán, la franja doble en dos líneas y optativas con barra. */
  {
    const bytes = hacerPdf([[
      [60, 760, 'Horari 1r Batxillerat'],
      [30, 720, 'Hora'], [120, 720, 'DILLUNS'], [300, 720, 'DIMARTS'], [520, 720, 'DIMECRES'],
      [30, 690, '8:00-8:55'], [120, 690, 'FRANCÈS (CRISTINA)'], [300, 690, 'GREC (KARINA) / ECONOMIA (LOLES)'],
      [30, 676, '(8:00-8:45)'],
      [30, 640, '11:00-11:30'], [120, 640, 'PATI'], [300, 640, 'PATI'], [520, 640, 'PATI'],
      [30, 610, '11:30-12:25'], [120, 610, 'HISTÒRIA (BORJA)'], [520, 610, 'LITERAT.UNIV (GONZALO)'],
    ]]);
    const r = await leerPdf(bytes);
    const filas = r.paginas && Array.isArray(r.paginas[0]) ? filasDe(r.paginas[0]) : null;
    ok(Array.isArray(filas) && filas.length === 7, 'PDF en catalán: reconoce DILLUNS/DIMARTS/DIMECRES y saca las 7 celdas con texto', filas ? corta(filas) : JSON.stringify(r));
    const fr = filas && filas.find((f) => /FRANC/.test(f.nombre));
    ok(fr && fr.dia === 1 && fr.inicio === '08:00' && fr.fin === '08:55' && fr.dudosos.includes('hora_doble') && fr.franja.alternativas[0] === '08:00–08:45',
      'la franja «8:00-8:55» con «(8:00-8:45)» debajo: las horas del principal, la otra a la vista y dudosa', fr ? JSON.stringify([fr.inicio, fr.fin, fr.dudosos, fr.franja]) : '');
    const grec = filas && filas.find((f) => /GREC/.test(f.nombre));
    ok(grec && grec.dia === 2 && grec.dudosos.includes('alternativas') && grec.celda.opciones.length === 2, 'las optativas con barra: una fila, dudosa, con sus dos opciones');
    ok(filas && filas.filter((f) => f.dudosos.includes('descanso')).length === 3, 'el PATI es descanso en los tres días');
    ok(filas && filas.find((f) => /HIST/.test(f.nombre))?.nombre === 'HISTÒRIA (BORJA)', 'el texto se conserva tal cual, con su acento y su paréntesis');
  }
}

seccion('12 · Horarios reales: idiomas, franjas dobles, celdas con varias cosas, optativas, recreos y estructura (2026-12-06)');
{
  /* Días en varios idiomas, con y sin acentos, abreviados y con errores de OCR. */
  const dias = [
    ['DILLUNS', 1], ['Dimarts', 2], ['dimecres', 3], ['DIJOUS', 4], ['Divendres', 5], ['Dissabte', 6], ['Diumenge', 7], // catalán y valenciano
    ['Dl.', 1], ['dt', 2], ['DC', 3], ['dj', 4], ['dv', 5],
    ['Monday', 1], ['TUESDAY', 2], ['wed', 3], ['Thu', 4], ['Friday', 5], // inglés
    ['Lundi', 1], ['MARDI', 2], ['Mercredi', 3], ['jeudi', 4], ['Vendredi', 5], // francés
    ['Luns', 1], ['Mércores', 3], ['Xoves', 4], ['Venres', 5], // gallego
    ['Astelehena', 1], ['Osteguna', 4], // euskera
    ['Lunedì', 1], ['Giovedì', 4], ['Segunda-feira', 1], ['Quinta', 4], ['Montag', 1], ['Donnerstag', 4], // italiano, portugués, alemán
    ['MIÉRCOLES', 3], ['Miercoles', 3], ['X', 3], ['V', 5], // castellano sigue igual
    ['DIJ0US', 4], ['DILLUN5', 1], ['Mi6rcoles', 3], ['Vendred1', 5], ['DIMECRE', 3], // OCR: una letra mal
    ['Dimecres 15/09', 3], ['LUNES 12', 1], ['Dijous, 18-09-2026', 4], // con fecha
  ];
  for (const [t, d] of dias) ok(interpretarDia(t) === d, `día «${t}» → ${d}`, String(interpretarDia(t)));
  for (const t of ['Matemàtiques', 'FRANCÉS', 'Recreo', 'Dimars y mas', 'Hora', 'Tutoria', 'grup A', 'lunesmartes', 'xx']) ok(interpretarDia(t) === null, `«${t}» no es un día`);
  ok(Object.keys(DIAS_POR_IDIOMA).length >= 8 && Object.values(DIAS_POR_IDIOMA).every((l) => l.length === 7), 'los idiomas están en un solo diccionario extensible, siete días cada uno');

  /* Franjas. */
  const fr = (t) => interpretarFranja(t);
  ok(fr('8:00-8:55').inicio === '08:00' && fr('8:00-8:55').fin === '08:55' && fr('8:00-8:55').alternativas.length === 0, 'franja simple');
  for (const t of ['8.00 - 8.55', '08:00 a 08:55', '8:00–8:55', '08:00:00-08:55:00', 'De 8:00 a 8:55']) ok(fr(t) && fr(t).inicio === '08:00' && fr(t).fin === '08:55', `«${t}» → 08:00–08:55`, JSON.stringify(fr(t)));
  const doble = fr('8:00-8:55 (8:00-8:45)');
  ok(doble && doble.inicio === '08:00' && doble.fin === '08:55' && doble.alternativas.join() === '08:00–08:45', 'franja doble: el principal da las horas; el de entre paréntesis se conserva, sin decidir qué es');
  ok(fr('8:00-8:55\n(8:00-8:45)')?.alternativas.length === 1 && fr('8:00-8:55 [8:00-8:45]')?.alternativas.length === 1 && fr('8:00-8:55 (8:00-8:45')?.alternativas.length === 1, 'en dos líneas, con corchetes o con el paréntesis sin cerrar (OCR)');
  ok(fr('(8:00-8:45)') === null, 'solo el de entre paréntesis: no se toma como principal');
  ok(fr('8:00-8:55 9:00-9:55') === null && fr('8-9 9-10') === null, 'dos intervalos sin paréntesis: no se elige uno');
  ok(fr('1a 8:00-8:55')?.etiqueta === '1a' && fr('Recreo 11:00-11:30')?.inicio === '11:00', 'con una etiqueta al lado («1a», «Recreo»): las horas y la etiqueta aparte');
  ok(fr('1a 8 a 9') === null && fr('') === null && fr(null) === null && fr('8:00-8:60') === null, '«1a 8 a 9» no se toma por «de 1 a 8»; vacío o imposible, nada');
  ok(interpretarHoras('8:00-8:55 (8:00-8:45)') === null, '`interpretarHoras` no cambia: un solo intervalo o nada');

  /* Qué hay entre paréntesis. */
  for (const [t, tipo] of [['CRISTINA', 'persona'], ['Borja', 'persona'], ['Mª José', 'persona'], ['M. ROSA', 'persona'], ['2n B', 'grupo'], ['A', 'grupo'],
    ['grup 1', 'grupo'], ['desdoble', 'grupo'], ['Aula 12', 'grupo'], ['Lab', 'grupo'], ['online', 'grupo'], ['veure nota', 'nota'], ['', 'nota'],
    ['només alumnes de ciències', 'grupo'], ['cada 15 dies', 'grupo']]) ok(tipoDeParentesis(t) === tipo, `paréntesis «${t}» → ${tipo}`, tipoDeParentesis(t));

  /* Lo que hay en una celda. */
  const c1 = analizarCelda('FRANCÉS (CRISTINA)');
  ok(c1.opciones.length === 1 && c1.opciones[0].asignatura === 'FRANCÉS' && c1.opciones[0].parentesis[0].tipo === 'persona' && !c1.alternativas, 'asignatura con su profesora entre paréntesis');
  const c2 = analizarCelda('MATES CCSS (PAULA) / LLATÍ (GRACIELA)');
  ok(c2.alternativas && c2.opciones.map((o) => o.asignatura).join('|') === 'MATES CCSS|LLATÍ', 'dos optativas con barra: dos opciones, alternativas');
  const c3 = analizarCelda('MATES CCSS (PAULA)\nLLATÍ (GRACIELA)\nGREC (KARINA)\nECONOMIA (LOLES)');
  ok(c3.alternativas && c3.opciones.length === 4, 'cuatro líneas, cada una con su paréntesis: cuatro opciones (el lunes a primera hora del horario de referencia)');
  const c4 = analizarCelda('LITERAT.UNIV\n(GONZALO)');
  ok(!c4.alternativas && c4.opciones.length === 1 && c4.opciones[0].asignatura === 'LITERAT.UNIV' && c4.opciones[0].parentesis[0].texto === 'GONZALO', 'el profesor en la línea de abajo va con su asignatura (y la abreviatura se conserva)');
  const c5 = analizarCelda('Educación\nfísica');
  ok(!c5.alternativas && c5.opciones.length === 1 && c5.opciones[0].asignatura === 'Educación física', 'un nombre partido en dos líneas no son dos asignaturas');
  const c6 = analizarCelda('TUTORIA (grup A) / ORIENTACIÓ (grup B)');
  ok(c6.alternativas && c6.opciones.every((o) => o.parentesis[0].tipo === 'grupo'), 'subgrupos: alternativas con su grupo, no profesores');
  const c8 = analizarCelda('MATES CCSS (PAULA)\nREO RACINDO\nECONOMIA (LOLES)');
  ok(c8.alternativas && c8.opciones.length === 3, 'OCR estropeado en una línea: con dos opciones con paréntesis sigue siendo una celda de opciones (y la estropeada, a la vista)');
  ok(analizarCelda('ECONOMÍA LOLES)').incompleta && !analizarCelda('ECONOMIA (LOLES)').incompleta, 'un paréntesis sin pareja: incompleta (el OCR se ha comido algo)');
  ok(interpretarCeldas([['', 'Lunes'], ['8-9', 'ECONOMÍA LOLES)']]).filas[0].dudosos.includes('confianza'), '…y la fila queda dudosa, no lista');
  const c7 = analizarCelda('BIO (Aula 3/4)');
  ok(!c7.alternativas && c7.opciones[0].parentesis[0].texto === 'Aula 3/4', 'una barra DENTRO de un paréntesis no separa opciones');

  /* Una tabla como la del horario de referencia (inventada con su forma: catalán, franja doble, optativas, PATI). */
  const ref = [
    ['', 'DILLUNS', 'DIMARTS', 'DIMECRES', 'DIJOUS', 'DIVENDRES'],
    ['8:00-8:55\n(8:00-8:45)', 'MATES CCSS (PAULA)\nLLATÍ (GRACIELA)\nGREC (KARINA)\nECONOMIA (LOLES)', 'FRANCÉS (CRISTINA)', '', 'HISTÒRIA (BORJA)', 'GREC (KARINA) / ECONOMIA (LOLES)'],
    ['8:55-9:50', 'LITERAT.UNIV (GONZALO)', 'Educación física', 'Matemàtiques', '', 'Lengua castellana'],
    ['11:00-11:30', 'PATI', 'PATI', 'PATI', 'PATI', 'PATI'],
  ];
  const { filas } = interpretarCeldas(ref);
  ok(filas.length === 13, 'trece celdas con texto: ninguna inventada ni perdida (las vacías no cuentan)', String(filas.length));
  const lun8 = filas.find((f) => f.dia === 1 && f.inicio === '08:00');
  ok(lun8 && lun8.celda.opciones.length === 4 && lun8.dudosos.includes('alternativas') && lun8.dudosos.includes('hora_doble'),
    'lunes a primera hora: UNA fila con las cuatro opciones, dudosa por las optativas y por la franja doble', lun8 ? JSON.stringify(lun8.dudosos) : '');
  ok(filas.filter((f) => f.dia === 1 && f.inicio === '08:00').length === 1, 'las cuatro optativas no se parten en cuatro actividades');
  ok(filas.find((f) => f.nombre === 'Matemàtiques')?.dudosos.length === 0 && filas.find((f) => f.nombre === 'Lengua castellana')?.dudosos.length === 0, 'mezcla de idiomas: asignaturas en catalán y en castellano, tal cual y sin dudas');
  ok(filas.filter((f) => f.dudosos.includes('descanso')).length === 5, 'los cinco PATI, descanso');
  ok(filas.every((f) => f.dudosos.includes('hora_doble') === (f.inicio === '08:00')), 'solo la franja doble queda dudosa por la hora');

  /* De punta a punta con la revisión: lo dudoso no entra, y las optativas no crean coincidencias falsas. */
  const e = BASE(); const b = abrir(e, 'ver');
  const prep = prepararImportacion(filas);
  const rev = revisarImportacion(e, b, prep, opc);
  ok(!rev.error && rev.cuenta.rechazada === 0, 'ninguna rechazada: ni coincidencias internas falsas entre optativas ni con el horario', JSON.stringify(rev.cuenta));
  const listas = rev.filas.filter((f) => f.estado === 'lista').map((f) => f.nombre).sort();
  /* Listas: solo las cuatro de la franja clara (8:55–9:50). HISTÒRIA y FRANCÉS van en la franja doble: por revisar. */
  ok(listas.join('|') === ['Educación física', 'LITERAT.UNIV (GONZALO)', 'Lengua castellana', 'Matemàtiques'].sort().join('|'),
    'listas solo las celdas claras de una franja clara', JSON.stringify(listas));
  ok(rev.filas.filter((f) => /GREC|FRANC|HIST|PATI/.test(f.nombre)).every((f) => f.estado === 'por_revisar'), 'optativas, franja doble y recreos: por revisar, nunca dentro solas');
  const inc = incorporarImportacion(e, b, prep, opc);
  ok(inc.incorporadas.length === 4 && inc.preparada.filas.length === 9, 'se añaden las 4 listas; las 9 por revisar siguen en la importación', `${inc.incorporadas.length} / ${inc.preparada.filas.length}`);
  /* Elegir la opción del alumno: es corregir la fila (sin cambiar el modelo); entonces ya puede entrar. */
  const idLun = rev.filas.find((f) => f.dia === 1 && f.inicio === '08:00').id;
  const elegida = corregirFila(inc.preparada, idLun, { nombre: 'LLATÍ (GRACIELA)' });
  const rev2 = revisarImportacion(e, inc.borrador, elegida, opc);
  ok(rev2.filas.find((f) => f.id === idLun)?.estado === 'lista', 'tras elegir una opción (corregir), la fila queda lista');

  /* Días en filas y horas arriba (otra disposición), mezclando idiomas. */
  const girada = [['', '8:00-9:00', '9:00-10:00', '10:00-11:00'], ['Lunes', 'Mates', '', 'Música'], ['Dimarts', 'Lengua', 'Física', ''], ['Wednesday', '', 'Historia', 'Recreo']];
  const og = orientarTabla(girada);
  ok(og.girada && og.tabla[0].slice(1).join() === 'Lunes,Dimarts,Wednesday', 'días a la izquierda: se gira la tabla');
  const fg = interpretarCeldas(girada).filas;
  ok(fg.length === 6 && fg.find((f) => f.nombre === 'Física')?.dia === 2 && fg.find((f) => f.nombre === 'Física')?.inicio === '09:00', 'y cada celda va a su día y su hora');
  ok(fg.find((f) => f.nombre === 'Mates')?.origen.fila === 1 && fg.find((f) => f.nombre === 'Mates')?.origen.columna === 1, 'el origen señala la celda del documento original');
  ok(!orientarTabla(ref).girada, 'una tabla con los días arriba no se gira');

  /* Texto pegado con celdas de varias líneas (como copia una hoja de cálculo: entre comillas). */
  const pegado = 'Hora\tDilluns\tDimarts\n"8:00-8:55\n(8:00-8:45)"\t"MATES CCSS (PAULA)\nLLATÍ (GRACIELA)"\tFRANCÉS\n9-10\t"Educación\nfísica"\t"Dice ""hola"""\n';
  const tp = tablaDeTexto(pegado);
  ok(tp.length === 3 && tp[1][1] === 'MATES CCSS (PAULA)\nLLATÍ (GRACIELA)' && tp[2][2] === 'Dice "hola"', 'las comillas guardan los saltos de línea de la celda (y las comillas dobles)', JSON.stringify(tp));
  const fp = interpretarCeldas(tp).filas;
  ok(fp.find((f) => /MATES/.test(f.nombre))?.dudosos.includes('alternativas') && fp.find((f) => /MATES/.test(f.nombre))?.dudosos.includes('hora_doble'), 'pegado: las optativas y la franja doble se reconocen igual');
  ok(fp.find((f) => f.nombre === 'Educación física')?.dudosos.includes('partida'), 'pegado: un nombre en dos líneas sale junto, dudoso «partida»');
  ok(tablaDeTexto('a\t"sin cerrar\nb\tc').length >= 1, 'una comilla sin cerrar no rompe nada');

  /* Recreos y celdas vacías. */
  ok(esDescanso('PATI') && esDescanso('Recreo') && esDescanso('BREAK') && esDescanso('Récréation') && esDescanso('esbarjo') && !esDescanso('Patinaje') && !esDescanso('') && !esDescanso('Mates'), 'recreos en varios idiomas; no se confunden con una asignatura');
  ok(interpretarCeldas([['', 'Lunes'], ['8-9', ''], ['9-10', '   ']]).filas.length === 0, 'celdas vacías: ninguna actividad');

  /* Una foto (palabras con caja) del horario de referencia: la franja centrada en una fila alta de cuatro líneas, y su
     segunda línea entre paréntesis. Las filas del documento se separan con más aire que las líneas de dentro. */
  const W = (texto, x, y, confianza = 95) => ({ texto, x0: x, y0: y, x1: x + texto.length * 10, y1: y + 20, confianza });
  const X = { h: 10, 1: 200, 2: 460, 3: 720 };
  const foto = [
    W('DILLUNS', X[1], 0), W('DIMARTS', X[2], 0), W('DIMECRES', X[3], 0),
    // fila alta: las cuatro optativas del lunes (líneas a 24 px), la franja centrada
    W('MATES', X[1], 60), W('CCSS', X[1] + 60, 60), W('(PAULA)', X[1] + 110, 60),
    W('LLATÍ', X[1], 84), W('(GRACIELA)', X[1] + 60, 84), W('8:00-8:55', X.h, 84),
    W('GREC', X[1], 108), W('(KARINA)', X[1] + 50, 108), W('(8:00-8:45)', X.h, 108), W('FRANCÉS', X[2], 96), W('(CRISTINA)', X[2] + 80, 96),
    W('ECONOMIA', X[1], 132), W('(LOLES)', X[1] + 90, 132),
    // fila normal, separada por más aire
    W('8:55-9:50', X.h, 200), W('LITERAT.UNIV', X[1], 200), W('(GONZALO)', X[1] + 130, 200), W('Matemàtiques', X[3], 200),
    W('11:00-11:30', X.h, 260), W('PATI', X[1], 260), W('PATI', X[2], 260), W('PATI', X[3], 260),
  ];
  const rf = cajasATabla(foto);
  ok(rf.cabecera && rf.tabla.length === 4, 'foto: cabecera en catalán y tres filas (la alta no se parte en dos)', JSON.stringify(rf.tabla));
  const ff = interpretarCeldas(rf.tabla, { marcas: rf.marcas }).filas;
  const lunes = ff.find((f) => f.dia === 1 && f.inicio === '08:00');
  ok(lunes && lunes.celda.opciones.length === 4 && lunes.franja.alternativas[0] === '08:00–08:45', 'foto: las cuatro optativas del lunes en UNA fila de 8:00–8:55, con la otra franja a la vista', lunes ? JSON.stringify([lunes.nombre, lunes.franja]) : JSON.stringify(ff.map((f) => [f.dia, f.inicio, f.nombre])));
  ok(ff.find((f) => /FRANC/.test(f.nombre))?.inicio === '08:00' && ff.find((f) => /LITERAT/.test(f.nombre))?.inicio === '08:55', 'foto: cada asignatura en su franja (nada se va a la fila de arriba)');
  ok(ff.filter((f) => f.dudosos.includes('descanso')).length === 3, 'foto: los tres PATI, descanso');
  /* Sin aire entre filas (todas las líneas igual de separadas): se sigue línea a línea, como antes. */
  const apretada = [W('Lunes', 200, 0), W('Martes', 400, 0), W('8-9', 10, 30), W('Mates', 200, 30), W('9-10', 10, 60), W('Lengua', 400, 60)];
  ok(cajasATabla(apretada).tabla.length === 3, 'sin separación clara entre filas: una fila por franja, como antes');
  /* Días a la izquierda en una foto. */
  const izquierda = [W('8:00-9:00', 200, 0), W('9:00-10:00', 400, 0), W('Dilluns', 10, 40), W('Mates', 200, 40), W('Dimarts', 10, 80), W('Lengua', 400, 80)];
  const ri = cajasATabla(izquierda);
  const fi = ri.cabecera ? interpretarCeldas(ri.tabla, { marcas: ri.marcas }).filas : [];
  ok(ri.modo === 'horas' && fi.find((f) => f.nombre === 'Mates')?.dia === 1 && fi.find((f) => f.nombre === 'Lengua')?.inicio === '09:00', 'foto con los días a la izquierda: se reconoce y cada celda a su sitio', JSON.stringify(ri.tabla));
  /* Documento incompleto: sin días ni franjas. */
  ok(!cajasATabla([W('Horari', 10, 0), W('MATES', 200, 40)]).cabecera, 'sin días ni franjas: no se inventa una tabla');
  /* Perspectiva (la foto más ancha arriba que abajo y algo girada): se mantiene la misma tabla. */
  const persp = foto.map((p) => { const k = 1 - p.y0 / 4000; const dx = (p.x0 - 400) * (1 - k); return { ...p, x0: p.x0 - dx, x1: p.x1 - dx, y0: p.y0 + 0.01 * p.x0, y1: p.y1 + 0.01 * p.x0 }; });
  ok(JSON.stringify(cajasATabla(persp).tabla) === JSON.stringify(rf.tabla), 'foto con algo de perspectiva y giro: la misma tabla', JSON.stringify(cajasATabla(persp).tabla));
  /* Error de OCR en un día de la cabecera y una palabra poco segura. */
  const mal = foto.map((p) => (p.texto === 'DIMARTS' ? { ...p, texto: 'D1MARTS' } : p.texto === 'Matemàtiques' ? { ...p, confianza: 40 } : p));
  const rm = cajasATabla(mal); const fm = interpretarCeldas(rm.tabla, { marcas: rm.marcas }).filas;
  ok(rm.cabecera && fm.find((f) => /FRANC/.test(f.nombre))?.dia === 2 && fm.find((f) => f.nombre === 'Matemàtiques')?.dudosos.includes('confianza'), 'OCR: «D1MARTS» se reconoce y la palabra poco segura queda dudosa');
  ok(Object.values(TEXTOS_IMPORTACION.dudoso).every((x) => /^Revisa /.test(x)), 'las dudas nuevas también tienen su palabra');
  /* Elegir entre dos lecturas de la misma foto (D-I1): la que tiene menos problemas, y a igualdad, más reconocido. */
  const buena = puntuarLectura(foto);
  const sinFranja = puntuarLectura(foto.filter((p) => p.texto !== '8:00-8:55' && p.texto !== '(8:00-8:45)'));
  ok(buena.cabecera && buena.problemas === 0 && sinFranja.problemas > 0, 'puntuar: perder la franja en una lectura es un problema', JSON.stringify([buena, sinFranja]));
  ok(mejorLectura(sinFranja, buena) === buena && mejorLectura(buena, sinFranja) === buena && mejorLectura(null, buena) === buena, 'gana la lectura con menos problemas, en cualquier orden');
  ok(puntuarLectura([]).cabecera === false && mejorLectura(puntuarLectura([]), buena) === buena, 'una lectura sin tabla siempre pierde');
  ok(ladoAlternativo([1600], 1116) === 1116 && ladoAlternativo([1116, 2060], 1116) === 2781 && ladoAlternativo([1600, 2160], 1600) === 2916, 'otra escala: el tamaño original si no se ha leído, si no un 35 % más (con tope)', JSON.stringify([ladoAlternativo([1600], 1116), ladoAlternativo([1116, 2060], 1116), ladoAlternativo([1600, 2160], 1600)]));
  ok(ladoAlternativo([3000], 3000) === 2250 && ladoAlternativo([400], 400) === 540 && ladoAlternativo([400, 300], 400) === null && ladoAlternativo([], 0) === null, 'en el tope, más pequeña; sin ninguna escala nueva razonable, ninguna', JSON.stringify([ladoAlternativo([3000], 3000), ladoAlternativo([400], 400), ladoAlternativo([400, 300], 400)]));
  /* Releer solo la columna de las franjas: dónde está, y cambiar sus palabras por las de la relectura. */
  const perdida = foto.map((p) => (p.texto === '8:00-8:55' ? { ...p, texto: 'DEA', confianza: 3 } : p.texto === '(8:00-8:45)' ? { ...p, texto: '(0002045)', confianza: 40 } : p));
  const reg = regionDeFranjas(perdida);
  ok(reg && reg.x0 === 0 && reg.x1 > 100 && reg.x1 < X[1] && reg.y0 > 0 && reg.y1 >= 280, 'la región de las franjas: a la izquierda del primer día, debajo de la cabecera', JSON.stringify(reg));
  const relectura = [W('8:00-8:55', X.h, 84), W('(8:00-8:45)', X.h, 108), W('8:55-9:50', X.h, 200), W('11:00-11:30', X.h, 260), W('basura', 900, 900), W('LIT', X.h + 60, 200)];
  const arreglada = sustituirRegion(perdida, reg, relectura);
  ok(arreglada.length === perdida.length && !arreglada.some((p) => p.texto === 'DEA') && !arreglada.some((p) => p.texto === 'basura' || p.texto === 'LIT'), 'cambia solo lo de dentro de la región (y no mete nada de fuera, ni letras sueltas cortadas del borde)');
  ok(puntuarLectura(perdida).problemas > 0 && puntuarLectura(arreglada).problemas === 0, 'con la columna releída, la lectura ya no tiene filas sin franja');
  ok(regionDeFranjas([]) === null && sustituirRegion(foto, null, relectura) === foto || JSON.stringify(sustituirRegion(foto, null, relectura)) === JSON.stringify(foto), 'sin tabla, sin región; sin región, no cambia nada');
  /* La columna de las franjas: una celda centrada más ancha que su día no se va a la de las franjas. */
  const ancha = [W('DILLUNS', 205, 0), W('DIMARTS', 434, 0), W('8:00-8:55', 22, 40), W('ECONOMIA', 159, 40), W('(LOLES)', 260, 40), W('Mates', 434, 40)];
  ok(cajasATabla(ancha).tabla[1][1] === 'ECONOMIA (LOLES)' && cajasATabla(ancha).tabla[1][0] === '8:00-8:55', 'una celda centrada que asoma a la izquierda de su día sigue en su día', JSON.stringify(cajasATabla(ancha).tabla));
}

/* ── 13 · D-I7 b y D-I8 b (Josué, 2026-12-06) ─────────────────────────────────────────────────────────────────
   D-I7 b: la optativa elegida es la actividad; las demás, texto en las notas del bloque (ni actividades ni coincidencias).
   D-I8 b: el profesor va a su campo (`persona`) SOLO si Josué lo confirma en la revisión. */
console.log('\n13 · Optativas en las notas (D-I7) y profesor confirmado (D-I8)');
{
  const ref = [
    ['', 'DILLUNS', 'DIMARTS', 'DIJOUS'],
    ['8:00-8:55\n(8:00-8:45)', 'MATES CCSS (PAULA)\nLLATÍ (GRACIELA)\nGREC (KARINA)\nECONOMIA (LOLES)', 'FRANCÉS (CRISTINA)', 'Inglés (Grupo B)'],
    ['10:00-11:00', 'Física (ANNA) (MARTA)', 'FRANCÉS (PEPE)', 'Química'],
  ];
  const filas = interpretarCeldas(ref).filas;
  const e = BASE(); const b = abrir(e, 'ver');
  const prep = prepararImportacion(filas);
  const idDe = (pred) => prep.filas.find(pred).id;
  const idLun = idDe((f) => f.dia === 1 && f.inicio === '08:00');
  const idFr = idDe((f) => f.dia === 2 && f.inicio === '08:00');
  const idFr2 = idDe((f) => f.dia === 2 && f.inicio === '10:00');
  const fila = (p, id) => p.filas.find((f) => f.id === id);
  ok(prep.filas.every((f) => f.opcion === null && f.notas === '' && f.persona === ''), 'al preparar: ninguna opción elegida, sin notas ni profesor (nada se decide solo)');

  /* D-I7 · elegir */
  ok(profesorPropuesto(fila(prep, idLun)) === null && opcionDeFila(fila(prep, idLun)) === null, 'con varias opciones sin elegir, no se propone ningún profesor');
  const p1 = elegirOpcion(prep, idLun, 1);
  const f1 = fila(p1, idLun);
  ok(f1.nombre === 'LLATÍ (GRACIELA)' && f1.opcion === 1, '«Es la mía»: la fila pasa a ser esa opción, con su texto tal cual', JSON.stringify(f1.nombre));
  ok(f1.notas === `${TEXTOS_OPCIONES.notas}MATES CCSS (PAULA) · GREC (KARINA) · ECONOMIA (LOLES)`, 'las otras tres, en las notas, tal como venían', f1.notas);
  ok(!f1.dudosos.includes('alternativas') && f1.dudosos.includes('hora_doble') && !f1.revisada, 'elegir resuelve la duda de las opciones, NO la de la franja doble', JSON.stringify(f1.dudosos));
  ok(revisarImportacion(e, b, p1, opc).filas.find((f) => f.id === idLun).estado === 'por_revisar', '…así que sigue por revisar hasta mirar la franja');
  ok(JSON.stringify(elegirOpcion(prep, idLun, 9)) === JSON.stringify(prep) && JSON.stringify(elegirOpcion(prep, idLun, '1')) === JSON.stringify(prep), 'una opción que no existe no cambia nada');
  ok(notasDeAlternativas({ opciones: [{ texto: 'A' }] }, 0) === '', 'una sola opción: sin notas');
  const p2 = marcarFila(p1, idLun, { revisada: true });
  const inc = incorporarImportacion(e, b, p2, opc);
  ok(inc.incorporadas.includes(idLun) && !inc.error, 'revisada la franja, entra', JSON.stringify(inc.incorporadas));
  const est = inc.borrador.estado;
  const nuevos = est.bloques.filter((x) => !b.estado.bloques.some((y) => y.id === x.id));
  const bLun = nuevos.find((x) => est.actividades.find((a) => a.id === x.actividadId)?.nombre === 'LLATÍ (GRACIELA)');
  ok(bLun && bLun.inicio === '08:00' && bLun.notas === f1.notas, 'el bloque guarda las otras opciones en sus notas', bLun ? JSON.stringify(bLun.notas) : 'sin bloque');
  ok(!est.actividades.some((a) => /MATES|GREC|ECONOMIA/.test(a.nombre)), 'las optativas no elegidas NO son actividades');
  const rev3 = revisarImportacion(e, inc.borrador, inc.preparada, opc);
  ok(!rev3.error && rev3.cuenta.rechazada === 0, '…ni generan coincidencias', JSON.stringify(rev3.cuenta));
  ok(est.actividades.find((a) => a.nombre === 'LLATÍ (GRACIELA)')?.persona === '', 'sin confirmar, el profesor no se guarda aparte (sigue dentro del nombre)');

  /* D-I8 · confirmar el profesor */
  const pr = profesorPropuesto(fila(prep, idFr));
  ok(pr && pr.texto === 'CRISTINA' && pr.nombre === 'FRANCÉS' && pr.confirmado === false, 'una celda con un nombre propio entre paréntesis: se PROPONE, sin guardarlo', JSON.stringify(pr));
  ok(profesorPropuesto(fila(prep, idDe((f) => f.dia === 4 && f.inicio === '08:00'))) === null, '«(Grupo B)» no es un profesor: no se propone');
  ok(profesorPropuesto(fila(prep, idDe((f) => f.dia === 1 && f.inicio === '10:00'))) === null, 'dos nombres entre paréntesis: no se adivina cuál es el profesor');
  ok(profesorPropuesto(fila(prep, idDe((f) => f.nombre === 'Química'))) === null, 'sin paréntesis, nada que proponer');
  const c1 = confirmarProfesor(prep, idFr);
  ok(fila(c1, idFr).nombre === 'FRANCÉS' && fila(c1, idFr).persona === 'CRISTINA', 'confirmado: el nombre sin el paréntesis y el profesor aparte');
  ok(profesorPropuesto(fila(c1, idFr))?.confirmado === true && JSON.stringify(confirmarProfesor(c1, idFr)) === JSON.stringify(c1), 'confirmar dos veces no cambia nada');
  const q1 = quitarProfesor(c1, idFr);
  ok(fila(q1, idFr).nombre === 'FRANCÉS (CRISTINA)' && fila(q1, idFr).persona === '', '«Quitar» lo deja como venía en el documento');
  const editada = corregirFila(prep, idFr, { nombre: 'Francés' });
  ok(profesorPropuesto(fila(editada, idFr)) === null, 'si Josué cambia el nombre a mano, ya no se propone nada');
  const l1 = elegirOpcion(prep, idLun, 1);
  const l2 = confirmarProfesor(l1, idLun);
  ok(fila(l2, idLun).nombre === 'LLATÍ' && fila(l2, idLun).persona === 'GRACIELA' && fila(l2, idLun).notas === fila(l1, idLun).notas, 'con la optativa elegida, se propone el profesor de ESA opción', JSON.stringify(fila(l2, idLun)));
  ok(fila(elegirOpcion(l2, idLun, 0), idLun).persona === '' && fila(elegirOpcion(l2, idLun, 0), idLun).nombre === 'MATES CCSS (PAULA)', 'cambiar de opción quita el profesor de la otra');

  /* A la actividad del borrador. */
  /* El martes a primera hora está en la franja doble: se da por revisada (Josué la ha mirado) para que pueda entrar. */
  const c2 = marcarFila(confirmarProfesor(confirmarProfesor(prep, idFr), idFr2), idFr, { revisada: true });
  const inc2 = incorporarImportacion(e, b, c2, opc);
  const fr = inc2.borrador.estado.actividades.filter((a) => a.nombre === 'FRANCÉS');
  ok(inc2.incorporadas.includes(idFr) && inc2.incorporadas.includes(idFr2) && fr.length === 1, 'FRANCÉS el martes dos veces: UNA actividad', JSON.stringify(inc2.incorporadas));
  ok(fr[0]?.persona === 'CRISTINA', 'el profesor confirmado, en su campo de la actividad');
  ok(fr[0]?.persona !== 'PEPE', 'un segundo profesor para la misma actividad NO pisa el que ya tenía (es de todos sus días y horarios)');
  const inc3 = incorporarImportacion(e, b, marcarFila(prep, idFr, { revisada: true }), opc);
  ok(inc3.borrador.estado.actividades.filter((a) => /FRANC/.test(a.nombre)).every((a) => a.persona === ''), 'sin confirmar, ningún profesor aparte');
}

console.log('\n14 · El horario real 1HCS (2026-12-07): dos versiones, celdas vacías, descansos, contexto, título y acentos');
{
  /* Réplica en texto de la estructura de la foto real (las celdas, como las deja `cajasATabla`: la asignatura y, debajo,
     el profesor entre paréntesis). Lo que dice la foto lo comprueba `scripts/validar-horario-real.mjs` con la imagen. */
  const OPT4 = 'FRANCÉS (CRISTINA)\nINFORMÁTICA (DAVID)\nTECNO.INDUSTR (ADELA)\nLITERAT.UNIV (GONZALO)';
  const c = (a, p) => `${a}\n(${p})`;
  const GE = 'GREC (KARINA)\nECONOMIA (LOLES)'; const ML = 'MATES CCSS (PAULA)\nLLATÍ (GRACIELA)';
  const REAL = [
    ['1HCS', 'DILLUNS', 'DIMARTS', 'DIMECRES', 'DIJOUS', 'DIVENDRES'],
    ['8:00-8:55\n(8:00-8:45)', OPT4, c('ANGLÉS', 'GRACIELA'), c('HISTÒRIA', 'BORJA'), c('EDUCACIÓ FÍSICA', 'ALBERTO'), c('VALENCIÀ', 'KARINA')],
    ['8:55-9:50\n(8:45-9:30)', c('ANGLÉS', 'GRACIELA'), OPT4, c('EDUCACIÓ FÍSICA', 'ALBERTO'), c('CASTELLÀ', 'GONZALO'), OPT4],
    ['10:10-11:05\n(9:30-10:15)', c('CASTELLÀ', 'GONZALO'), GE, OPT4, c('FILOSOFIA', 'JOSE T'), c('FILOSOFIA', 'JOSE T')],
    ['11:05-12:00\n(10:45-11:30)', c('HISTÒRIA', 'BORJA'), c('HISTÒRIA', 'BORJA'), c('RELIGIÓ', 'PEP'), GE, GE],
    ['12:00-12:55\n(11:30-12:15)', c('EDUCACIÓ FÍSICA', 'ALBERTO'), c('VALENCIÀ', 'KARINA'), c('VALENCIÀ', 'KARINA'), c('TUTORIA', 'GONZALO'), c('ANGLÉS', 'GRACIELA')],
    ['13:15-14:10\n(12:15-13:00)', GE, c('CASTELLÀ', 'GONZALO'), ML, ML, ML],
    ['14:10-15:05\n(13:15-14:00)', ML, c('FILOSOFIA', 'JOSE T'), '', c('HISTÒRIA', 'BORJA'), ''],
  ];
  const r = interpretarCeldas(REAL);
  const de = (dia, inicio) => r.filas.filter((f) => f.dia === dia && f.inicio === inicio);

  /* Estructura: 35 celdas = 33 con algo + 2 vacías; nada inventado, nada duplicado. */
  ok(r.filas.length === 33, '33 filas: una por celda con algo (nunca una por asignatura de la celda)', String(r.filas.length));
  ok(r.vacias.length === 2 && r.vacias.every((v) => v.inicio === '14:10' && v.fin === '15:05' && [3, 5].includes(v.dia)), 'las dos celdas vacías (miércoles y viernes 14:10–15:05) se cuentan como «sin clase»', JSON.stringify(r.vacias));
  ok(de(3, '14:10').length === 0 && de(5, '14:10').length === 0, '…y no son actividades ni filas pendientes');
  ok(r.esquina === '1HCS' && !r.filas.some((f) => /1HCS/.test(f.nombre)), '«1HCS» es la esquina: nunca una asignatura');
  ok([1, 2, 3, 4, 5].every((d) => r.filas.some((f) => f.dia === d)), 'los cinco días en catalán reconocidos');
  ok(r.franjas.length === 7 && r.franjas.every((f) => f.paralela), 'las siete franjas, cada una con su otra hora', JSON.stringify(r.franjas.map((f) => f.paralela)));
  ok(de(1, '08:00')[0].fin === '08:55' && de(1, '08:00')[0].franja.paralela.fin === '08:45', 'la hora principal manda en la fila; la del paréntesis se conserva aparte (no se confunden)');
  ok(de(2, '10:10')[0].celda.opciones.length === 2 && de(1, '08:00')[0].celda.opciones.length === 4, 'GREC / ECONOMIA: 2 opciones; la celda de cuatro: 4 opciones, en UNA fila');
  ok(de(4, '13:15')[0].celda.alternativas && de(4, '13:15')[0].dudosos.includes('alternativas'), 'MATES CCSS / LLATÍ: optativas, la fila pide elegir (no se elige sola)');

  /* «ASIGNATURA» + «(PROFESOR)» debajo: no es una celda partida. */
  ok(esNombreConParentesis('ANGLÉS\n(GRACIELA)') && !esNombreConParentesis('Educación\nfísica') && !esNombreConParentesis('ANGLÉS'), 'nombre + paréntesis debajo = la forma normal de una celda');
  ok(!de(2, '08:00')[0].dudosos.includes('partida') && JSON.stringify(de(2, '08:00')[0].dudosos) === '["hora_doble"]', 'ANGLÉS (GRACIELA): solo duda por la otra hora, no por tener dos líneas', JSON.stringify(de(2, '08:00')[0].dudosos));
  ok(interpretarCeldas([['', 'Lunes'], ['8-9', 'Educación\nfísica']]).filas[0].dudosos.includes('partida'), 'un nombre partido sin paréntesis sigue dudoso «partida»');
  const cajas = cajasATabla([
    { texto: 'Lunes', x0: 200, y0: 0, x1: 260, y1: 20 }, { texto: 'Martes', x0: 400, y0: 0, x1: 470, y1: 20 },
    { texto: '8:00-9:00', x0: 0, y0: 40, x1: 90, y1: 60 }, { texto: '(8:00-8:45)', x0: 0, y0: 62, x1: 90, y1: 82 },
    { texto: 'ANGLÉS', x0: 195, y0: 40, x1: 265, y1: 60 }, { texto: '(GRACIELA)', x0: 185, y0: 62, x1: 275, y1: 82 },
    { texto: 'Física', x0: 410, y0: 40, x1: 460, y1: 60 },
  ]);
  ok(!(cajas.marcas['1,1'] || []).includes('partida') && cajas.tabla[1][1] === 'ANGLÉS\n(GRACIELA)', 'en la lectura con cajas tampoco se marca «partida»', JSON.stringify(cajas.marcas));

  /* La franja: la otra hora como `paralela`, solo si es UNA y se lee bien. */
  ok(JSON.stringify(interpretarFranja('8:00-8:55\n(8:00-8:45)').paralela) === '{"inicio":"08:00","fin":"08:45"}', 'franja «8:00-8:55 (8:00-8:45)» → otra hora 08:00–08:45');
  ok(interpretarFranja('8:00-8:55 (8:00-8:45) (9:00-9:30)').paralela === null && interpretarFranja('8:00-8:55 (grupo B)').paralela === null && interpretarFranja('8:00-9:00').paralela === null,
    'dos paréntesis, uno que no es una hora, o ninguno: sin otra hora (no se adivina)');

  /* Acentos distintos en el documento: se revisa, sin elegir por mayoría. */
  const mal = REAL.map((f) => f.map((x) => x)); mal[1][1] = OPT4.replace('INFORMÁTICA', 'INFORMÀTICA');
  const rm = interpretarCeldas(mal);
  const conAcentos = rm.filas.filter((f) => f.dudosos.includes('acentos'));
  ok(conAcentos.length === 4 && conAcentos.every((f) => /INFORM/.test(f.nombre)), 'INFORMÁTICA e INFORMÀTICA en el mismo documento: las 4 filas que la llevan, a revisar', String(conAcentos.length));
  ok(rm.filas.find((f) => f.dia === 1 && f.inicio === '08:00').nombre.includes('INFORMÀTICA') && rm.filas.find((f) => f.dia === 2 && f.inicio === '08:55').nombre.includes('INFORMÁTICA'), '…sin cambiar ninguna (nada se corrige solo)');
  ok(conAcentos[0].formas.includes('INFORMÁTICA') && conAcentos[0].formas.includes('INFORMÀTICA'), '…y se sabe qué formas hay');
  ok(!r.filas.some((f) => f.dudosos.includes('acentos')), 'con cada palabra escrita igual en todo el documento, ninguna duda de acentos');

  /* Profesor con inicial («JOSE T»). */
  ok(tipoDeParentesis('JOSE T') === 'persona' && tipoDeParentesis('T') === 'grupo' && tipoDeParentesis('GRUP B') === 'grupo' && tipoDeParentesis('T JOSE') !== 'persona', '«JOSE T» es un nombre con la inicial del apellido; «T» o «GRUP B», no');
  ok(profesorPropuesto({ ...de(4, '10:10')[0], opcion: null, persona: '' })?.texto === 'JOSE T', 'FILOSOFIA (JOSE T): se propone «JOSE T» (sin guardarlo)');

  /* Título y contexto. */
  /* D-I11 (Josué, 2026-12-07): «1HCS» es el grupo o clase, NO el título. Antes se tomaba como título: se da la vuelta. */
  ok(tituloDelDocumento({ esquina: '1HCS' }) === null, '«1HCS» (la esquina) NO es el título del horario (D-I11)');
  ok(JSON.stringify(grupoDelDocumento({ esquina: '1HCS' })) === '{"texto":"1HCS","fuente":"esquina"}', '«1HCS» se conserva como grupo o clase');
  ok(tituloDelDocumento({ esquina: '1HCS', encima: ['Horari IES Sorolla'] }).texto === 'Horari IES Sorolla', 'el título es lo de encima de la tabla');
  ok(grupoDelDocumento({ esquina: '8:00-9:00' }) === null && grupoDelDocumento({}) === null && grupoDelDocumento({ esquina: 'Hora' }) === null && grupoDelDocumento({ esquina: 'HORARI' }) === null && grupoDelDocumento({ esquina: 'Horas' }) === null, 'una franja, nada o la cabecera de las horas («Hora», «Horari») no son un grupo');
  ok(tituloDelDocumento({ esquina: '8:00-9:00' }) === null && tituloDelDocumento({ esquina: 'Lunes' }) === null && tituloDelDocumento({}) === null, 'una franja, un día o nada no son títulos (no se inventa)');
  ok(contextoDeTitulo('1HCS').propuesto === null && contextoDeTitulo('1HCS').candidatos.length === CONTEXTOS_HORARIO.length, '«1HCS» no dice qué horario es: se pregunta, con todos los contextos');
  ok(contextoDeTitulo('Horari IES Sorolla 1r ESO').propuesto === 'instituto', 'un título con «IES»/«ESO» → instituto');
  ok(contextoDeTitulo('Conservatori Professional de Música').propuesto === 'conservatorio' && contextoDeTitulo('Club Natació · entrenaments').propuesto === 'deporte' && contextoDeTitulo('Turnos de trabajo').propuesto === 'trabajo', 'conservatorio, deporte y trabajo por su título');
  const dos = contextoDeTitulo('Colegio y academia');
  ok(dos.propuesto === null && dos.candidatos.length === 2, 'dos interpretaciones posibles: no se elige, se pregunta entre esas dos', JSON.stringify(dos));
  ok(CONTEXTOS_HORARIO.every((x) => x.id && x.label && x.tipoHorario && x.persona && Array.isArray(x.senales) && Array.isArray(x.versiones)), 'el registro de contextos tiene la misma forma en todos (añadir uno es añadir una entrada)');
  ok(contextoHorario('colegio').descanso && contextoHorario('conservatorio').descanso === null && contextoHorario('trabajo').persona === 'responsable', 'cada contexto con sus reglas: un conservatorio no hereda las del colegio');

  /* Versiones horarias. */
  const v = versionesDeFranjas(r.franjas);
  ok(v.hay && v.completa && v.coherente, 'dos versiones, en todas las franjas, coherentes');
  const malas = r.franjas.map((f, i) => (i === 2 ? { ...f, paralela: { inicio: '09:00', fin: '09:40' } } : f));
  ok(!versionesDeFranjas(malas).coherente, 'si las horas del paréntesis se pisan entre sí, no son coherentes (algo se leyó mal)');
  ok(!versionesDeFranjas(r.franjas.map((f, i) => (i ? f : { ...f, paralela: null }))).completa, 'si falta en alguna franja, no está completa');

  /* Huecos y descansos. */
  const hp = huecosEntreFranjas(r.franjas, { contexto: 'colegio' });
  ok(JSON.stringify(hp.map((h) => [h.desde, h.hasta, h.minutos, h.clase])) === '[["09:50","10:10",20,"descanso"],["12:55","13:15",20,"descanso"]]', 'octubre a mayo: dos descansos de 20 min (09:50–10:10 y 12:55–13:15)', JSON.stringify(hp));
  const hs = huecosEntreFranjas(r.franjas, { contexto: 'colegio', version: 'paralela' });
  ok(JSON.stringify(hs.map((h) => [h.desde, h.hasta, h.minutos, h.clase])) === '[["10:15","10:45",30,"descanso"],["13:00","13:15",15,"revisar"]]', 'septiembre y junio: descanso de 30 min y un hueco de 15 min A REVISAR (duración dudosa)', JSON.stringify(hs));
  ok(JSON.stringify(hs[1].dias) === '[1,2,4]', 'el hueco de las 13:00 solo afecta a los días con clase después (no a miércoles ni viernes, sin clase a última hora)', JSON.stringify(hs[1].dias));
  ok(huecosEntreFranjas(r.franjas, {}).every((h) => h.clase === 'revisar') && huecosEntreFranjas(r.franjas, { contexto: 'conservatorio' }).every((h) => h.clase === 'revisar'), 'sin contexto, o en un contexto sin regla, ningún hueco se da por descanso: todos a revisar');
  ok(!hp.some((h) => h.desde === '15:05') && !hp.some((h) => h.hasta === '08:00'), 'ni el principio ni el final del día son huecos');
  const conRecreo = [{ inicio: '08:00', fin: '09:00', dias: [1] }, { inicio: '09:00', fin: '09:30', descanso: true, dias: [] }, { inicio: '09:30', fin: '10:30', dias: [1] }, { inicio: '10:20', fin: '11:00', dias: [1] }];
  const hr = huecosEntreFranjas(conRecreo, { contexto: 'colegio' });
  ok(hr.some((h) => h.clase === 'escrito' && h.desde === '09:00' && h.minutos === 30) && hr.some((h) => h.clase === 'solapa'), 'una fila «RECREO» del documento es un descanso escrito; dos franjas que se pisan, «solapa»', JSON.stringify(hr));

  /* La importación preparada: documento, contexto y versiones. */
  const doc = { esquina: r.esquina, encima: [], franjas: r.franjas, vacias: r.vacias };
  const e = BASE(); const b = abrir(e, 'ver');
  let prep = prepararImportacion(r.filas, doc);
  ok(prep.documento && prep.documento.titulo === null && prep.documento.grupo.texto === '1HCS' && prep.documento.nombreHorario === '' && prep.documento.contexto === null && !prep.documento.contextoConfirmado && prep.documento.versiones.significado === null, 'al preparar: sin título (se preguntará el nombre), grupo «1HCS», contexto sin saber y sin confirmar, versiones sin decidir');
  ok(prepararImportacion(r.filas).documento === null, 'sin documento (como antes), la importación funciona igual');
  ok(revisarImportacion(e, b, prep, opc).cuenta.lista === 0, 'sin decidir qué es la otra hora, ninguna fila con ella está lista');
  ok(JSON.stringify(descansosDeImportacion(prep).principal.map((h) => h.clase)) === '["revisar","revisar"]', 'sin contexto, los huecos se enseñan a revisar');
  prep = confirmarContexto(prep, 'colegio');
  ok(prep.documento.contexto === 'colegio' && prep.documento.contextoConfirmado, 'Josué dice «Colegio»');
  ok(JSON.stringify(descansosDeImportacion(prep).principal.map((h) => h.clase)) === '["descanso","descanso"]', '…y los huecos de 20 min pasan a ser descansos');
  ok(confirmarContexto(prep, 'nada') === prep, 'un contexto que no existe no cambia nada');
  prep = decidirVersiones(prep, 'sep_jun');
  const f8 = prep.filas.find((f) => f.dia === 2 && f.inicio === '08:00');
  ok(f8.notasVersion === 'Septiembre y junio: 08:00–08:45' && !f8.dudosos.includes('hora_doble') && f8.revisada, 'decidido UNA vez: cada fila conserva su otra hora y deja de dudar por ella', JSON.stringify(f8));
  ok(prep.filas.length === 33, 'no se duplica ninguna clase');
  const rv = revisarImportacion(e, b, prep, opc);
  ok(rv.cuenta.lista === 21 && rv.cuenta.por_revisar === 12 && rv.cuenta.rechazada === 0, 'listas 21; por revisar 12 = exactamente las celdas con optativas (no se eligen solas)', JSON.stringify(rv.cuenta));
  ok(rv.filas.filter((f) => f.estado === 'por_revisar').every((f) => f.celda.alternativas), '…todas las por revisar son de optativas');
  const deshecha = decidirVersiones(prep, null);
  ok(deshecha.filas.every((f) => f.notasVersion === '' && f.dudosos.includes('hora_doble')) && revisarImportacion(e, b, deshecha, opc).cuenta.lista === 0, 'deshacer la decisión vuelve a como se leyó');
  ok(decidirVersiones(prepararImportacion(r.filas, { ...doc, franjas: malas }), 'sep_jun').documento.versiones.significado === null, 'con horas del paréntesis incoherentes no se puede decidir para todas: cada fila se revisa');
  ok(decidirVersiones(prep, 'xx') === prep, 'un significado que no existe no cambia nada');
  ok(confirmarContexto(prep, 'conservatorio').documento.versiones.significado === null && confirmarContexto(prep, 'instituto').documento.versiones.significado === 'sep_jun', 'pasar a un contexto sin «septiembre y junio» deshace ese significado; a otro escolar, no');
  ok(notaDeVersion({ franja: { paralela: { inicio: '09:30', fin: '10:15' } } }, 'otra') === 'Otro horario: 09:30–10:15' && notaDeVersion({ franja: {} }, 'sep_jun') === '', 'la nota de «otra cosa» también conserva la hora');

  /* Al borrador: una actividad por asignatura, la otra hora en las notas, ninguna optativa como clase simultánea. */
  const idLun = prep.filas.find((f) => f.dia === 1 && f.inicio === '13:15').id;
  const elegida = elegirOpcion(prep, idLun, 1);
  const inc = incorporarImportacion(e, b, elegida, opc);
  /* 🔄 C-101 (2026-12-10) — elegir la optativa en una sesión la elige en las cuatro de GREC / ECONOMIA (la misma
     pregunta): antes entraba solo esa (22 = 21 + 1); ahora entran las cuatro (25 = 21 + 4), cada una su clase. */
  ok(!inc.error && inc.incorporadas.length === 25, '25 filas al borrador (21 listas + las cuatro sesiones de la optativa elegida una vez)', String(inc.incorporadas.length));
  const est = inc.borrador.estado;
  const nuevos = est.bloques.filter((x) => !b.estado.bloques.some((y) => y.id === x.id));
  ok(nuevos.length === 25, 'un bloque por fila: nada duplicado', String(nuevos.length));
  const ecos = nuevos.filter((x) => est.actividades.find((a) => a.id === x.actividadId)?.nombre === 'ECONOMIA (LOLES)');
  ok(ecos.length === 4 && new Set(ecos.map((x) => `${x.columnaId}-${x.inicio}`)).size === 4, '…las cuatro sesiones de ECONOMIA, cada una en su día y su hora (ninguna fusionada)', JSON.stringify(ecos.map((x) => [x.columnaId, x.inicio])));
  const eco = ecos.find((x) => x.inicio === '13:15');
  /* D-I9 (aprobado): la hora de septiembre y junio va a la clase, no a las notas (antes iba a las notas: se da la vuelta). */
  ok(eco && eco.inicio === '13:15' && eco.fin === '14:10' && eco.notas === 'Otras opciones en esta franja: GREC (KARINA)'
    && JSON.stringify(eco.horasTemporada) === '{"sep_jun":{"inicio":"12:15","fin":"13:00"}}', 'la optativa elegida, a su hora de octubre a mayo, con la de septiembre y junio EN LA CLASE y la alternativa en sus notas', eco ? JSON.stringify(eco) : 'sin bloque');
  ok(!nuevos.some((x) => /Septiembre y junio/.test(x.notas)), 'con la temporada guardada, la otra hora ya no va a las notas (no se duplica el dato)');
  ok(!est.actividades.some((a) => /^GREC|MATES CCSS|LLATÍ|FRANCÉS|INFORM/.test(a.nombre)), 'ninguna optativa sin elegir es una actividad (no hay clases simultáneas)');
  ok(est.actividades.filter((a) => a.nombre === 'HISTÒRIA (BORJA)').length === 1, 'HISTÒRIA en cuatro franjas: UNA actividad');
  ok(!est.actividades.some((a) => /descanso|patio|recreo/i.test(a.nombre)) && !nuevos.some((x) => x.inicio === '09:50'), 'los descansos no se convierten en actividades');
  ok(!nuevos.some((x) => x.inicio === '14:10' && [3, 5].includes(est.horarios.find((h) => h.id === x.horarioId)?.columnas.find((cc) => cc.id === x.columnaId)?.dia)), 'las celdas vacías no se convierten en nada');

  /* Idioma de la cabecera y acentos de la segunda lectura. */
  const P = (texto, x0, y0 = 0) => ({ texto, x0, y0, x1: x0 + 60, y1: y0 + 20 });
  ok(idiomaDeLectura([P('DILLUNS', 0), P('DIMARTS', 100), P('MATES', 0, 50)]) === 'ca' && idiomaDeLectura([P('Lunes', 0), P('Martes', 100)]) === 'es' && idiomaDeLectura([P('DILLUNS', 0)]) === null, 'el idioma de los días: catalán, castellano o, con uno solo, no se sabe');
  const prim = [P('HISTORIA', 0, 50), P('INFORMÁTICA', 200, 50), P('CASTELLA', 400, 50), P('ANGLES', 600, 50)];
  const seg = [P('HISTÒRIA', 2, 51), P('INFORMÀTICA', 201, 50), P('CASTELLÀ', 900, 50), P('ANGLÉS', 601, 50), P('MATES', 0, 300)];
  const fu = fusionarAcentos(prim, seg).map((p) => p.texto);
  ok(fu[0] === 'HISTÒRIA' && fu[3] === 'ANGLÉS', 'la segunda lectura devuelve los acentos que la primera perdió (mismas letras, mismo sitio)', JSON.stringify(fu));
  ok(fu[1] === 'INFORMÁTICA', 'un acento DISTINTO no se cambia (esa duda la marca «acentos»)');
  ok(fu[2] === 'CASTELLA', 'en otro sitio, no se toca');
  ok(fusionarAcentos([P('MATE', 0)], [P('MATÉS', 0)])[0].texto === 'MATE' && fusionarAcentos([P('HISTÒRIA', 0)], [P('HISTORIA', 0)])[0].texto === 'HISTÒRIA', 'nunca cambia letras ni quita un acento');
  ok(fusionarAcentos(prim, seg).length === prim.length && fusionarAcentos(prim, seg)[0].x0 === 0, 'las mismas palabras y en el mismo sitio (solo cambia el texto)');

  /* ═══ 15 · D-I9, D-I10 y D-I11 (Josué, 2026-12-07): temporadas, descansos como franjas, título, contexto y grupo ═══ */
  seccion('15 · Temporadas horarias (D-I9), descansos como franjas (D-I10) y título, contexto y grupo (D-I11)');
  const T = (id, extra = {}) => normalizarHorarioObj({ id, nombre: 'X', columnas: [], filas: [], ...extra });
  const plantilla = PLANTILLAS_TEMPORADAS.sep_jun.map((x) => ({ ...x, meses: [...x.meses] }));

  /* El modelo. */
  ok(temporadasValidas({ temporadas: plantilla }) && temporadasDe({ temporadas: plantilla }).map((t) => t.nombre).join('|') === 'Octubre a mayo|Septiembre y junio', 'la plantilla: dos temporadas, la principal primero');
  ok(JSON.stringify(temporadasDe({ temporadas: plantilla })[0].meses) === '[10,11,12,1,2,3,4,5,7,8]', 'a la principal le tocan los meses que no son de otra (julio y agosto incluidos: no se inventa un verano)');
  ok(!temporadasValidas({ temporadas: [plantilla[0]] }) && !temporadasValidas({ temporadas: [plantilla[0], { ...plantilla[1], principal: true }] })
    && !temporadasValidas({ temporadas: [plantilla[0], plantilla[1], { id: 'x', nombre: 'X', meses: [9] }] })
    && !temporadasValidas({ temporadas: [plantilla[0], { ...plantilla[1], meses: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] }] })
    && !temporadasValidas({ temporadas: [plantilla[0], { ...plantilla[1], nombre: '' }] }), 'unas temporadas mal formadas (una sola, dos principales, meses que se pisan, sin mes para la principal, sin nombre) no se usan');
  const hT = { temporadas: plantilla, temporadaManual: '' };
  const tf = (f, h = hT) => { const t = temporadaDeFecha(h, f); return t ? `${t.id}${t.manual ? '*' : ''}` : 'null'; };
  ok(['2026-09-01', '2026-09-30', '2026-10-01', '2026-12-15', '2027-05-31', '2027-06-01', '2027-06-30', '2027-07-01'].map((f) => tf(f)).join(',')
    === 'sep_jun,sep_jun,principal,principal,principal,sep_jun,sep_jun,principal', 'automática por la fecha: septiembre y junio, y el resto octubre a mayo (los cambios el día 1)');
  ok(tf('2026-12-15', { ...hT, temporadaManual: 'sep_jun' }) === 'sep_jun*' && tf('2026-09-15', { ...hT, temporadaManual: 'principal' }) === 'principal*', 'elegida a mano: manda sobre la fecha, y se sabe que es a mano');
  ok(tf('2026-12-15', { ...hT, temporadaManual: 'no-existe' }) === 'principal' && tf('2026-12-15', {}) === 'null' && tf('x', hT) === 'principal', 'una elegida que no existe = automática; sin temporadas, ninguna; una fecha rara, la principal');
  ok(JSON.stringify(horasEnTemporada({ inicio: '08:00', fin: '08:55', horasTemporada: { sep_jun: { inicio: '08:00', fin: '08:45' } } }, 'sep_jun')) === '{"inicio":"08:00","fin":"08:45"}'
    && JSON.stringify(horasEnTemporada({ inicio: '08:00', fin: '08:55' }, 'sep_jun')) === '{"inicio":"08:00","fin":"08:55"}'
    && JSON.stringify(horasEnTemporada({ inicio: '08:00', fin: '08:55', horasTemporada: { sep_jun: { inicio: '09:00', fin: '08:00' } } }, 'sep_jun')) === '{"inicio":"08:00","fin":"08:55"}', 'las horas de una temporada: las suyas, o las de siempre (también si las suyas no valen)');
  const viejo = { id: 'h1', nombre: 'Clases', columnas: [{ id: 'c', dia: 1 }], filas: [{ id: 'f', inicio: '08:00', fin: '09:00' }] };
  const nv = normalizarHorarioObj(viejo);
  ok(!('temporadas' in nv) && !('temporadaManual' in nv) && !('contexto' in nv) && !('grupoClase' in nv) && !('horasTemporada' in nv.filas[0]) && !('enTemporadas' in nv.filas[0]) && !('horasTemporada' in normalizarBloque({ id: 'b', horarioId: 'h1', columnaId: 'c', inicio: '08:00', fin: '09:00' })),
    'un horario de siempre conserva EXACTAMENTE su forma (ni un campo nuevo: su huella no cambia)');
  const conTodo = normalizarHorarioObj({ ...viejo, temporadas: plantilla, temporadaManual: 'sep_jun', contexto: 'colegio', grupoClase: '1HCS', filas: [{ id: 'f', tipo: 'separador', etiqueta: 'Descanso', inicio: '10:15', fin: '10:45', enTemporadas: ['sep_jun'], horasTemporada: {} }] });
  ok(JSON.stringify(normalizarHorarioObj(JSON.parse(JSON.stringify(conTodo)))) === JSON.stringify(conTodo) && conTodo.grupoClase === '1HCS' && conTodo.contexto === 'colegio' && conTodo.filas[0].inicio === '10:15' && conTodo.filas[0].enTemporadas[0] === 'sep_jun',
    'temporadas, elegida a mano, contexto, grupo y franjas de descanso sobreviven a normalizar (dos veces, igual)');
  const raras = normalizarHorarioObj({ ...viejo, temporadas: [{ id: 'a', nombre: 'A', meses: [9], principal: true, cosa: 1 }] });
  ok(raras.temporadas.length === 1 && raras.temporadas[0].cosa === 1 && temporadaDeFecha(raras, '2026-09-10') === null, 'unas temporadas que no se pueden usar NO se borran (se conservan) y el horario se usa como siempre');
  ok(['temporadas', 'temporadaManual', 'contexto', 'grupoClase'].every((k) => CAMPOS_CONOCIDOS_HORARIO.horario.includes(k)) && CAMPOS_CONOCIDOS_HORARIO.bloque.includes('horasTemporada') && ['horasTemporada', 'enTemporadas'].every((k) => CAMPOS_CONOCIDOS_HORARIO.fila.includes(k)), 'los campos nuevos son conocidos (el diagnóstico no los da por desconocidos)');
  ok(ponerHorasDeTemporada({ inicio: '08:00', fin: '08:55' }, 'sep_jun', { inicio: '09:00', fin: '08:00' }).error && !ponerHorasDeTemporada({ inicio: '08:00', fin: '08:55' }, 'sep_jun', { inicio: '08:00', fin: '08:45' }).error
    && JSON.stringify(ponerHorasDeTemporada({ inicio: '08:00', fin: '08:55', horasTemporada: { sep_jun: { inicio: '08:00', fin: '08:45' } } }, 'sep_jun', null).obj.horasTemporada) === '{}', 'poner horas de una temporada: imposibles no; vacías = igual que la principal');
  ok(elegirTemporada({ temporadas: plantilla }, 'zz').error && elegirTemporada({}, 'sep_jun').error && elegirTemporada({ temporadas: plantilla }, 'sep_jun').horario.temporadaManual === 'sep_jun', 'elegir a mano: solo una temporada que existe');
  ok(conTemporadas({ temporadas: plantilla, otra: 1 }).temporadas === plantilla && conTemporadas({}).temporadas.length === 2, 'poner la plantilla no pisa unas temporadas que ya hay');

  /* Motor de coincidencias: mira cada temporada. */
  ok(cambiosDeTemporada([hT], '2026-11-30').length === 13 && cambiosDeTemporada([hT], '2026-11-30')[0] === '2026-12-01' && cambiosDeTemporada([{}], '2026-11-30').length === 0
    && cambiosDeTemporada([hT], '2026-11-30', '2027-01-15').join(',') === '2026-12-01,2027-01-01' && cambiosDeTemporada([{ ...hT, temporadaManual: 'sep_jun' }], '2026-11-30').length === 0,
    'con temporadas (automáticas), la agenda puede cambiar el día 1 de cada mes de un año; sin ellas o elegida a mano, no');
  const dq = diasQueMirar({ horarios: [hT], excepciones: [] }, '2026-11-30', '');
  ok(dq.includes('2027-06-01') && dq.includes('2027-09-01') && dq.includes('2027-06-14'), 'los días que mira N-1 incluyen septiembre y junio (dos semanas de cada uno)');
  ok(!diasQueMirar({ horarios: [{}], excepciones: [] }, '2026-11-30', '').includes('2027-06-01'), '…y sin temporadas, como siempre');

  /* Importar en un horario NUEVO y activo. Otro horario activo tiene «Tutoría» los jueves de 09:55 a 10:05: de octubre a
     mayo cae en el descanso (09:50–10:10) y no coincide con nada; en septiembre y junio cae en FILOSOFIA (09:30–10:15). */
  const BASE15 = () => {
    const e0 = BASE();
    return { ...e0, horarios: [...e0.horarios, H('nue', 'Nuevo', { tipo: 'personalizado' })], actividades: [...e0.actividades, { id: 'a-tut', nombre: 'Tutoría' }], bloques: [B('t', 'ins', 4, '09:55', '10:05', 'a-tut')] };
  };
  const e15 = BASE15(); const b15 = abrir(e15, 'nue');
  ok(destinoEsNuevo(b15) && !destinoEsNuevo(abrir(e15, 'ins')), 'un horario sin actividades es NUEVO; uno con actividades, no');
  let p15 = decidirVersiones(confirmarContexto(prepararImportacion(r.filas, doc), 'colegio'), 'sep_jun');
  const rv15 = revisarImportacion(e15, b15, p15, opc);
  const filo = rv15.filas.find((f) => f.dia === 4 && f.inicio === '10:10');
  ok(filo && /FILOSOFIA/.test(filo.nombre) && filo.estado === 'rechazada' && filo.motivo === 'coincide', 'N-1 mira septiembre y junio: FILOSOFIA del jueves (09:30–10:15 en septiembre y junio) coincide con «Tutoría» 09:55–10:05 y NO entra', filo ? `${filo.estado}/${filo.motivo}` : 'sin fila');
  const rvOtra = revisarImportacion(e15, b15, decidirVersiones(confirmarContexto(prepararImportacion(r.filas, doc), 'colegio'), 'otra'), opc);
  ok(rvOtra.filas.find((f) => f.dia === 4 && f.inicio === '10:10').estado === 'lista', '…con «otra cosa» (sin temporadas), de octubre a mayo (10:10–11:05) no coincide: entra');
  ok(rv15.cuenta.lista === 20 && rv15.cuenta.por_revisar === 12 && rv15.cuenta.rechazada === 1, 'el resto igual: 20 listas, las 12 optativas por revisar (no se eligen solas) y esa rechazada', JSON.stringify(rv15.cuenta));

  /* D-I10 — los descansos de la importación. */
  const ds = descansosDeImportacion(p15);
  ok(JSON.stringify([...ds.principal, ...ds.paralela].map((h) => `${h.desde}-${h.hasta}:${h.clase}:${h.incluido ? 'si' : 'no'}`))
    === '["09:50-10:10:descanso:si","12:55-13:15:descanso:si","10:15-10:45:descanso:si","13:00-13:15:revisar:no"]', 'descansos: 20–30 min sí; el hueco de 15 min, a revisar y NO se añade solo', JSON.stringify([...ds.principal, ...ds.paralela]));
  ok(elegirDescanso(p15, 'paralela-13:00', true).documento.descansosElegidos['paralela-13:00'] === true && elegirDescanso(p15, 'nada', true) === p15, 'Josué puede decir que el hueco de 15 min SÍ es un descanso (y nada más cambia)');

  /* D-I11 — sin título: no se inventa el nombre. */
  const inc15 = incorporarImportacion(e15, b15, p15, opc);
  const h15 = normalizarHorarioTop(inc15.borrador.estado).horarios.find((h) => h.id === 'nue');
  ok(!inc15.error && inc15.incorporadas.length === 20, '20 filas al borrador (las listas)', String(inc15.incorporadas.length));
  ok(h15.nombre === 'Nuevo' && h15.tipo === 'escolar' && h15.contexto === 'colegio' && h15.grupoClase === '1HCS', 'horario nuevo sin título: el nombre NO se inventa (se queda «Nuevo»), tipo escolar, contexto colegio y grupo «1HCS» registrados', JSON.stringify({ n: h15.nombre, t: h15.tipo, c: h15.contexto, g: h15.grupoClase }));
  ok(JSON.stringify(inc15.destino) === '{"nuevo":true,"nombre":null,"tipo":"escolar","contexto":"colegio","grupo":"1HCS","temporadas":["Octubre a mayo","Septiembre y junio"],"descansos":3,"tema":null}', 'lo que cambia del horario, dicho (C-98: sin elegir tema, el tema no cambia)', JSON.stringify(inc15.destino));
  const conNombre = incorporarImportacion(e15, b15, nombrarHorario(p15, '  1r Batxillerat  '), opc);
  ok(normalizarHorarioTop(conNombre.borrador.estado).horarios.find((h) => h.id === 'nue').nombre === '1r Batxillerat', 'con el nombre que escribe Josué, se llama así');
  const enIns = incorporarImportacion(e15, abrir(e15, 'ins'), nombrarHorario(p15, 'Otro nombre'), opc);
  const hIns = normalizarHorarioTop(enIns.borrador.estado).horarios.find((h) => h.id === 'ins');
  ok(hIns.nombre === 'Instituto' && hIns.tipo === 'personalizado' && hIns.contexto === 'colegio' && hIns.grupoClase === '1HCS', 'en un horario CON actividades: ni el nombre ni el tipo cambian; el contexto y el grupo se registran porque no tenía', JSON.stringify({ n: hIns.nombre, t: hIns.tipo }));
  const conTit = analizarDocumento({ esquina: '1HCS', encima: ['Horari 1r Batxillerat'], franjas: r.franjas, vacias: [] });
  ok(conTit.titulo.texto === 'Horari 1r Batxillerat' && conTit.nombreHorario === 'Horari 1r Batxillerat' && conTit.grupo.texto === '1HCS', 'con título claro encima de la tabla, se propone como nombre; «1HCS» sigue siendo el grupo');

  /* D-I9 + D-I10 — lo que queda en el horario. */
  ok(JSON.stringify(temporadasDe(h15).map((t) => t.id)) === '["principal","sep_jun"]' && (h15.temporadaManual || '') === '', 'el horario tiene sus dos temporadas, en automático');
  const desc15 = h15.filas.filter((f) => f.tipo === 'separador');
  ok(JSON.stringify(desc15.map((f) => `${f.etiqueta} ${f.inicio}-${f.fin} ${f.enTemporadas.join('')}`)) === '["Descanso 09:50-10:10 principal","Descanso 12:55-13:15 principal","Descanso 10:15-10:45 sep_jun"]', 'tres franjas «Descanso», cada una en su temporada (el hueco de 15 min, no)', JSON.stringify(desc15));
  ok(!h15.filas.some((f) => /patio/i.test(f.etiqueta)), 'se llaman «Descanso», nunca «Patio»');
  const conQuince = normalizarHorarioTop(incorporarImportacion(e15, b15, elegirDescanso(p15, 'paralela-13:00', true), opc).borrador.estado).horarios.find((h) => h.id === 'nue');
  ok(conQuince.filas.filter((f) => f.tipo === 'separador').length === 4, 'si Josué lo dice, el de 15 min también');
  const sinDesc = normalizarHorarioTop(incorporarImportacion(e15, b15, elegirDescanso(p15, 'principal-09:50', false), opc).borrador.estado).horarios.find((h) => h.id === 'nue');
  ok(!sinDesc.filas.some((f) => f.inicio === '09:50'), 'y si dice que uno no es descanso, no se crea');
  ok(!h15.filas.some((f) => f.tipo === 'separador' && f.inicio === '14:10'), 'una celda vacía no es un descanso');
  const bl15 = normalizarHorarioTop(inc15.borrador.estado).bloques.filter((x) => x.horarioId === 'nue');
  ok(bl15.length === 20 && bl15.every((x) => x.horasTemporada && x.horasTemporada.sep_jun && x.horasTemporada.sep_jun.fin > x.horasTemporada.sep_jun.inicio), 'cada clase con su hora de septiembre y junio; ni una duplicada', String(bl15.length));
  ok(JSON.stringify(franjasDelBorrador(inc15.borrador, { temporadaId: 'sep_jun' }).filter((f) => f.descanso).map((f) => `${f.inicio}-${f.fin}`)) === '["10:15-10:45"]'
    && JSON.stringify(franjasDelBorrador(inc15.borrador, { temporadaId: 'principal' }).filter((f) => f.descanso).map((f) => `${f.inicio}-${f.fin}`)) === '["09:50-10:10","12:55-13:15"]', 'cada temporada ve SOLO sus descansos');
  ok(textoParaComparar(contenidoDelBorrador(deshacerEnBorrador(inc15.borrador).borrador)) === textoParaComparar(contenidoDelBorrador(b15)), 'UN Deshacer quita todo: clases, temporadas, descansos, contexto y grupo');
  ok(destinoDeImportacion(b15, p15).borrador.estado !== b15.estado && b15.estado.horarios.find((h) => h.id === 'nue').temporadas === undefined, 'preparar el destino no cambia el borrador que recibe');

  /* Guardar y usar: la agenda cambia de temporada sola, con las MISMAS clases. */
  const plan = confirmarBorradorEnEstado(e15, inc15.borrador, opc);
  ok(plan.aplicado, 'el borrador se puede guardar (N-1 sobre todo, también septiembre y junio)', plan.motivo);
  const eG = plan.estado;
  const dia = (f) => resolverDia(eG, f, { horarioId: 'nue' });
  const mar = (f) => dia(f).find((x) => /ANGL/.test(x.titulo));
  ok(mar('2026-12-01').inicio === '08:00' && mar('2026-12-01').fin === '08:55' && mar('2026-12-01').temporada === 'Octubre a mayo' && !mar('2026-12-01').temporadaManual, 'martes de diciembre: 08:00–08:55, «Octubre a mayo», automática');
  ok(mar('2027-06-01').inicio === '08:00' && mar('2027-06-01').fin === '08:45' && mar('2027-06-01').temporada === 'Septiembre y junio', 'martes de junio: 08:00–08:45, «Septiembre y junio»');
  ok(mar('2026-12-01').bloqueId === mar('2027-06-01').bloqueId && mar('2027-09-07').bloqueId === mar('2026-12-01').bloqueId, 'es la MISMA clase (mismo bloque) en las dos temporadas: nada duplicado');
  ok(dia('2026-12-01').length === dia('2027-06-01').length && dia('2026-12-02').length === dia('2027-06-02').length, 'cada día, las mismas actividades en las dos temporadas');
  const mie = (f) => dia(f).map((x) => `${x.inicio}-${x.fin}`).join(',');
  ok(mie('2027-06-02') === '08:00-08:45,08:45-09:30,10:45-11:30,11:30-12:15' && mie('2026-12-02') === '08:00-08:55,08:55-09:50,11:05-12:00,12:00-12:55', 'miércoles: HISTÒRIA, EF, RELIGIÓ y VALENCIÀ con las horas de cada temporada (las optativas sin elegir y la celda vacía, nada)', `${mie('2027-06-02')} | ${mie('2026-12-02')}`);
  ok(resolverDia(e15, '2026-12-01', { horarioId: 'ins' }).every((x) => !('temporada' in x)), 'un horario sin temporadas: sus eventos, exactamente como antes');

  /* Cambiar a mano, consultar y volver: nada se pierde. */
  const b2 = abrirBorrador(eG, 'nue', opc).borrador;
  ok(temporadasDelBorrador(b2).lista.length === 2 && temporadasDelBorrador(b2).manual === '', 'el editor ve las dos temporadas, en automático');
  const aMano = aplicarEnBorrador(b2, (s2) => elegirTemporadaEnBorrador(s2, { horarioId: 'nue', id: 'sep_jun' }));
  const pAMano = confirmarBorradorEnEstado(eG, aMano.borrador, opc);
  ok(aMano.aplicado && pAMano.aplicado, 'elegir «Septiembre y junio» a mano es un cambio del borrador, que se guarda como los demás (N-1 incluido)');
  const marM = resolverDia(pAMano.estado, '2026-12-01', { horarioId: 'nue' }).find((x) => /ANGL/.test(x.titulo));
  ok(marM.fin === '08:45' && marM.temporadaManual === true, 'elegida a mano: en diciembre se usan las horas de septiembre y junio, y se sabe que es a mano');
  const vuelta = aplicarEnBorrador(aMano.borrador, (s2) => elegirTemporadaEnBorrador(s2, { horarioId: 'nue', id: '' }));
  ok(textoParaComparar(contenidoDelBorrador(vuelta.borrador)) === textoParaComparar(contenidoDelBorrador(b2)), 'volver a automática deja el horario EXACTAMENTE como estaba: ni una hora, clase ni descanso perdido');
  ok(elegirTemporadaEnBorrador(b2.estado, { horarioId: 'nue', id: 'nada' }).error, 'una temporada que no existe no se puede elegir');
  ok(!aplicarEnBorrador(b2, (s2) => elegirTemporadaEnBorrador(s2, { horarioId: 'nue', id: '' })).aplicado, 'elegir la que ya está no es un paso');

  /* El editor: ver cada temporada, la hoja y arrastrar. */
  const sem = (tid) => semanaDelBorrador(b2, { temporadaId: tid }).dias.find((d) => d.dia === 2).clases.find((c) => /ANGL/.test(c.nombre));
  ok(sem('sep_jun').inicio === '08:00' && sem('sep_jun').fin === '08:45' && sem('sep_jun').horasPrincipal.fin === '08:55' && sem('principal').fin === '08:55' && sem('sep_jun').horasTemporada.sep_jun.fin === '08:45', 'el editor pinta cada temporada con sus horas, y la hoja recibe las dos');
  const hoja = aplicarEnBorrador(b2, (s2) => guardarHojaEnBorrador(s2, { horarioId: 'nue', bloqueId: sem('sep_jun').id, nombre: sem('sep_jun').nombre, dias: [2], inicio: '08:00', fin: '08:55', mas: { horasTemporada: { sep_jun: { inicio: '08:05', fin: '08:50' } } }, hoy: HOY }));
  const bh = normalizarHorarioTop(hoja.borrador.estado).bloques.find((x) => x.id === sem('sep_jun').id);
  ok(hoja.aplicado && bh.inicio === '08:00' && bh.fin === '08:55' && bh.horasTemporada.sep_jun.inicio === '08:05', 'la hoja cambia solo las horas de septiembre y junio (las de octubre a mayo, igual)');
  ok(guardarHojaEnBorrador(b2.estado, { horarioId: 'nue', bloqueId: sem('sep_jun').id, nombre: sem('sep_jun').nombre, dias: [2], inicio: '08:00', fin: '08:55', mas: { horasTemporada: { sep_jun: { inicio: '09:00', fin: '08:00' } } }, hoy: HOY }).motivo === 'temporada', 'unas horas de temporada imposibles se dicen y no se guardan');
  const igual = aplicarEnBorrador(b2, (s2) => guardarHojaEnBorrador(s2, { horarioId: 'nue', bloqueId: sem('sep_jun').id, nombre: sem('sep_jun').nombre, dias: [2], inicio: '08:00', fin: '08:55', mas: { horasTemporada: { sep_jun: null } }, hoy: HOY }));
  ok(!normalizarHorarioTop(igual.borrador.estado).bloques.find((x) => x.id === sem('sep_jun').id).horasTemporada.sep_jun, '«igual que en octubre a mayo» quita sus horas propias (no se pierde ninguna otra)');
  const arr = aplicarEnBorrador(b2, (s2) => arrastrarEnBorrador(s2, { bloqueId: sem('sep_jun').id, dy: 10, modo: 'mover', temporadaId: 'sep_jun' }));
  const ba = normalizarHorarioTop(arr.borrador.estado).bloques.find((x) => x.id === sem('sep_jun').id);
  ok(arr.aplicado && ba.inicio === '08:00' && ba.fin === '08:55' && ba.horasTemporada.sep_jun.inicio === '08:10' && ba.horasTemporada.sep_jun.fin === '08:55', 'arrastrar viendo septiembre y junio mueve SOLO esas horas', JSON.stringify(ba.horasTemporada));
  const arrP = aplicarEnBorrador(b2, (s2) => arrastrarEnBorrador(s2, { bloqueId: sem('sep_jun').id, dy: 10, modo: 'mover', temporadaId: 'principal' }));
  const bp = normalizarHorarioTop(arrP.borrador.estado).bloques.find((x) => x.id === sem('sep_jun').id);
  ok(bp.inicio === '08:10' && bp.horasTemporada.sep_jun.inicio === '08:00', '…y viendo octubre a mayo, solo las de octubre a mayo');
  const fsj = franjasDelBorrador(b2, { temporadaId: 'sep_jun' }).find((f) => f.descanso);
  const ed = aplicarEnBorrador(b2, (s2) => editarFranjaEnBorrador(s2, { horarioId: 'nue', filaId: fsj.id, inicio: '10:15', fin: '10:40', temporadaId: 'sep_jun' }));
  ok(ed.aplicado && franjasDelBorrador(ed.borrador, { temporadaId: 'sep_jun' }).find((f) => f.descanso).fin === '10:40' && franjasDelBorrador(ed.borrador, { temporadaId: 'principal' }).filter((f) => f.descanso).length === 2, 'un descanso de septiembre y junio se edita sin tocar los de octubre a mayo');
  ok(JSON.stringify(filasEnTemporada([{ id: 'x', inicio: '08:00', fin: '09:00', horasTemporada: { sep_jun: { inicio: '08:00', fin: '08:45' } } }], { id: 'sep_jun', principal: false })[0]) === '{"id":"x","inicio":"08:00","fin":"08:45","horasTemporada":{"sep_jun":{"inicio":"08:00","fin":"08:45"}}}', 'una franja de todas las temporadas, con sus horas en cada una');
  ok(comprobarCambio(e15, eG, opc).puedeGuardar, 'la comprobación N-1 de siempre, sobre la agenda entera, deja guardarlo');

  /* ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────
     §16 · ANTES DE LA PREVIEW (Josué, 2026-12-07): descansos por días, límites de temporada, Deshacer, compatibilidad
     con la versión anterior y la cuadrícula del editor de siempre.
     ───────────────────────────────────────────────────────────────────────────────────────────────────────────────── */
  seccion('§16.1 · Descansos por días: solo donde hay un hueco REAL entre dos clases');
  const FR = [
    { inicio: '08:00', fin: '09:00', dias: [1, 2, 3] },
    { inicio: '09:20', fin: '10:20', dias: [1, 2] },
    { inicio: '10:40', fin: '11:40', dias: [2, 3] },
    { inicio: '12:00', fin: '13:00', dias: [3] },
  ];
  const hu = huecosEntreFranjas(FR, { contexto: 'colegio' });
  ok(JSON.stringify(hu.map((h) => `${h.desde}-${h.hasta}:${h.dias.join('')}`)) === '["09:00-09:20:12","10:20-10:40:2","11:40-12:00:3"]',
    'cada hueco con SOLO los días que tienen clase justo antes y justo después (el miércoles, sin clase de 09:20 a 10:20, no tiene el hueco de 10:20)', JSON.stringify(hu));
  ok(huecosEntreFranjas([{ inicio: '08:00', fin: '09:00', dias: [1] }, { inicio: '09:20', fin: '10:20', dias: [2] }], { contexto: 'colegio' }).length === 0,
    'un hueco que ningún día está entre dos clases no se lista: no se inventa un descanso');
  ok(huecosEntreFranjas(FR, { contexto: 'colegio' }).every((h) => h.clase === 'descanso' && h.minutos === 20), 'los criterios aprobados no cambian: 20 min en colegio, descanso');
  const esc = huecosEntreFranjas([{ inicio: '08:00', fin: '09:00', dias: [1, 2, 3] }, { inicio: '09:00', fin: '09:30', dias: [], descanso: true }, { inicio: '09:30', fin: '10:30', dias: [2, 3, 4] }]);
  ok(esc.length === 1 && esc[0].clase === 'escrito' && esc[0].dias.join('') === '23', 'un descanso que escribe el documento, sin días en sus celdas: los días con clase antes y después', JSON.stringify(esc));
  const esc2 = huecosEntreFranjas([{ inicio: '08:00', fin: '09:00', dias: [1, 2, 3] }, { inicio: '09:00', fin: '09:30', dias: [3, 1], descanso: true }, { inicio: '09:30', fin: '10:30', dias: [2, 3] }]);
  ok(esc2[0].dias.join('') === '13', '…y si el documento lo escribe en unas celdas, esos días');

  const p16 = elegirDescanso(p15, 'paralela-13:00', true);
  const inc16 = incorporarImportacion(e15, b15, nombrarHorario(p16, '1r Batxillerat'), opc);
  const h16 = normalizarHorarioTop(inc16.borrador.estado).horarios.find((h) => h.id === 'nue');
  const desc16 = h16.filas.filter((f) => f.tipo === 'separador').map((f) => `${f.inicio}-${f.fin}:${f.enTemporadas.join('')}:${(f.enDias || []).join('')}`);
  ok(JSON.stringify(desc16) === '["09:50-10:10:principal:12345","12:55-13:15:principal:12345","10:15-10:45:sep_jun:12345","13:00-13:15:sep_jun:124"]',
    'la foto real: cada descanso con su temporada y sus días; el de 13:00–13:15 (si Josué lo acepta) solo lunes, martes y jueves', JSON.stringify(desc16));
  ok(h16.filas.filter((f) => f.tipo === 'separador').every((f) => f.etiqueta === 'Descanso'), 'siguen llamándose «Descanso» y siguen siendo franjas, no actividades');
  ok(!normalizarHorarioTop(inc16.borrador.estado).bloques.some((x) => x.horarioId === 'nue' && /descanso/i.test(x.titulo || '')), 'ningún descanso se ha convertido en una actividad');

  const nf = (x) => normalizarHorarioObj({ id: 'h', filas: [x] }).filas[0];
  ok(JSON.stringify(nf({ id: 'f', tipo: 'separador', inicio: '10:00', fin: '10:20', enDias: [3, 1, 1, 9, 'x', 0] }).enDias) === '[1,3]', 'el normalizador limpia los días (1–7, sin repetir, en orden)');
  ok(!('enDias' in nf({ id: 'f', inicio: '08:00', fin: '09:00' })), 'una franja de siempre no recibe `enDias` (su forma no cambia)');
  ok(JSON.stringify(nf({ id: 'f', tipo: 'separador', inicio: '10:00', fin: '10:20', enDias: [] }).enDias) === '[]', 'una lista vacía se conserva vacía (= todos los días)');
  ok(filaEnDia({ enDias: [1, 2, 4] }, 2) && !filaEnDia({ enDias: [1, 2, 4] }, 3) && filaEnDia({}, 3) && filaEnDia({ enDias: [] }, 6) && filaEnDia({ enDias: [1] }, null),
    '`filaEnDia`: sus días sí, los demás no; sin lista, todos; una columna que no es un día, siempre');
  ok(textoDias([4, 1, 2]) === 'lun, mar, jue' && textoDias([]) === '', '`textoDias`: «lun, mar, jue»');

  const f16 = franjasDelBorrador(inc16.borrador, { temporadaId: 'sep_jun' }).filter((f) => f.descanso);
  ok(JSON.stringify(f16.map((f) => [f.inicio, f.dias.join(''), f.alcance])) === '[["10:15","12345","Solo Septiembre y junio · lun, mar, mié, jue, vie"],["13:00","124","Solo Septiembre y junio · lun, mar, jue"]]',
    'el editor dice dónde existe cada descanso (temporada y días)', JSON.stringify(f16));

  /* Cambiar de temporada (a mano y vuelta) conserva los descansos, con sus días. */
  const filasDe16 = (b) => JSON.stringify(normalizarHorarioTop(b.estado).horarios.find((h) => h.id === 'nue').filas);
  const ida = aplicarEnBorrador(inc16.borrador, (s2) => elegirTemporadaEnBorrador(s2, { horarioId: 'nue', id: 'sep_jun' }));
  const vta = aplicarEnBorrador(ida.borrador, (s2) => elegirTemporadaEnBorrador(s2, { horarioId: 'nue', id: '' }));
  ok(ida.aplicado && filasDe16(ida.borrador) === filasDe16(inc16.borrador) && filasDe16(vta.borrador) === filasDe16(inc16.borrador),
    'elegir otra temporada y volver a automática no toca ni un descanso ni sus días');
  ok(JSON.stringify(franjasDelBorrador(ida.borrador, { temporadaId: 'principal' }).filter((f) => f.descanso).map((f) => f.dias.join(''))) === '["12345","12345"]',
    '…y cada temporada sigue viendo los suyos');

  /* Editar un descanso conserva sus días (en la temporada que se ve y en la de siempre). */
  const d13 = franjasDelBorrador(inc16.borrador, { temporadaId: 'sep_jun' }).find((f) => f.inicio === '13:00');
  const edD = aplicarEnBorrador(inc16.borrador, (s2) => editarFranjaEnBorrador(s2, { horarioId: 'nue', filaId: d13.id, inicio: '13:00', fin: '13:20', temporadaId: 'sep_jun' }));
  const d13b = normalizarHorarioTop(edD.borrador.estado).horarios.find((h) => h.id === 'nue').filas.find((f) => f.id === d13.id);
  ok(edD.aplicado && d13b.fin === '13:20' && d13b.enDias.join('') === '124' && d13b.enTemporadas.join('') === 'sep_jun', 'editar las horas de un descanso conserva su temporada y sus días');
  const d09 = h16.filas.find((f) => f.inicio === '09:50');
  const edP = editarFranjaEnBorrador(inc16.borrador.estado, { horarioId: 'nue', filaId: d09.id, etiqueta: 'Descanso largo' });
  ok(normalizarHorarioTop(edP.estado).horarios.find((h) => h.id === 'nue').filas.find((f) => f.id === d09.id).enDias.join('') === '12345', '…y cambiarle el nombre, también');

  /* No se repite un descanso que ya está; uno de otros días, sí es otro. */
  const otraVez = destinoDeImportacion(inc16.borrador, p16);
  ok(otraVez.resumen.descansos === 0, 'importar otra vez no duplica descansos (mismas horas, temporada y días)', String(otraVez.resumen.descansos));

  seccion('§16.2 · La cuadrícula del editor de siempre: descansos por días y temporada a la vista');
  const hG = {
    id: 'g', nombre: 'G', activo: true, archivado: false, columnas: col('g'), temporadas: PLANTILLAS_TEMPORADAS.sep_jun.map((t) => ({ ...t, meses: [...t.meses] })), temporadaManual: '',
    filas: [
      { id: 'r1', inicio: '08:00', fin: '09:00', posicion: 0 },
      { id: 'dP', tipo: 'separador', etiqueta: 'Descanso', inicio: '09:00', fin: '09:20', posicion: 1, enTemporadas: ['principal'], enDias: [1, 2, 4] },
      { id: 'r2', inicio: '09:20', fin: '10:20', posicion: 2 },
      { id: 'dS', tipo: 'separador', etiqueta: 'Descanso', inicio: '09:45', fin: '10:15', posicion: 3, enTemporadas: ['sep_jun'] },
    ],
  };
  const eGr = { horarios: [hG], actividades: [{ id: 'a1', nombre: 'Mates' }, { id: 'a2', nombre: 'Lengua' }], bloques: [
    { id: 'x1', horarioId: 'g', columnaId: 'g1', actividadId: 'a1', inicio: '08:00', fin: '09:00', horasTemporada: { sep_jun: { inicio: '08:00', fin: '08:45' } } },
    { id: 'x2', horarioId: 'g', columnaId: 'g1', actividadId: 'a2', inicio: '09:20', fin: '10:20', horasTemporada: { sep_jun: { inicio: '09:00', fin: '09:45' } } },
  ], excepciones: [] };
  const rj = rejillaSemana(eGr, 'g');
  ok(rj.temporada && rj.temporada.id === 'principal' && rj.temporada.nombre === 'Octubre a mayo', 'la cuadrícula dice qué temporada enseña y edita: la principal');
  ok(JSON.stringify(rj.celdas.map((c) => c.fila.id)) === '["r1","dP","r2"]', 'el descanso que solo es de septiembre y junio no sale en la cuadrícula de octubre a mayo');
  const filaDP = rj.celdas.find((c) => c.fila.id === 'dP');
  ok(filaDP.celdas.map((c) => (c.descanso ? c.columna.dia : '')).join('') === '124', 'el descanso de lunes, martes y jueves solo se pinta esos días');
  ok(filaDP.celdas.filter((c) => !c.descanso).every((c) => c.bloques.length === 0 && c.descanso === ''), 'los demás días esa hora es una celda normal');
  const apariciones = (id) => rj.celdas.reduce((n2, c) => n2 + c.celdas.reduce((m, k) => m + k.bloques.filter((b) => b.id === id).length, 0), 0);
  ok(apariciones('x2') === 1 && apariciones('x1') === 1, 'ninguna clase sale dos veces por culpa de un descanso de otra temporada');
  ok(rejillaSemana({ horarios: [{ ...hG, temporadas: undefined, temporadaManual: undefined }], actividades: [], bloques: [], excepciones: [] }, 'g').temporada === null, 'un horario sin temporadas: sin aviso de temporada');

  /* La hora que se corrige es la de la temporada que se ve (D-I9): el riesgo de editar otra. */
  const eT = (r2) => normalizarHorarioTop(r2.estado).bloques.find((b) => b.id === 'x1');
  const enJun = editarBloque(eGr, 'x1', { inicio: '08:00', fin: '08:50' }, { alcance: ALCANCES.TODOS, temporadaId: 'sep_jun' });
  ok(!enJun.error && eT(enJun).inicio === '08:00' && eT(enJun).fin === '09:00' && eT(enJun).horasTemporada.sep_jun.fin === '08:50',
    'abierta en septiembre y junio, «Todos los días iguales» cambia SOLO las horas de septiembre y junio', JSON.stringify(eT(enJun)));
  const enOct = editarBloque(eGr, 'x1', { inicio: '08:00', fin: '08:50' }, { alcance: ALCANCES.TODOS, temporadaId: 'principal' });
  ok(eT(enOct).fin === '08:50' && eT(enOct).horasTemporada.sep_jun.fin === '08:45', 'abierta en octubre a mayo (o desde la cuadrícula), solo las de octubre a mayo');
  const sinT = editarBloque(eGr, 'x1', { inicio: '08:00', fin: '08:50' }, { alcance: ALCANCES.TODOS });
  ok(eT(sinT).fin === '08:50' && eT(sinT).horasTemporada.sep_jun.fin === '08:45', 'sin temporada, como siempre: las de siempre, y las otras se conservan');
  const tal = editarBloque(eGr, 'x1', { inicio: '08:00', fin: '08:45' }, { alcance: ALCANCES.TODOS, temporadaId: 'sep_jun' });
  ok(JSON.stringify(eT(tal).horasTemporada) === '{"sep_jun":{"inicio":"08:00","fin":"08:45"}}' && eT(tal).fin === '09:00', 'aplicar sin tocar las horas que se ven no cambia nada');
  const choca = editarBloque(eGr, 'x1', { inicio: '08:30', fin: '09:30' }, { alcance: ALCANCES.TODOS, temporadaId: 'sep_jun' });
  ok(choca.error && choca.conflictos && choca.conflictos[0].id === 'x2', 'en septiembre y junio se mira la coincidencia con las horas de septiembre y junio (08:30–09:30 pisa Lengua 09:00–09:45)');
  ok(!editarBloque(eGr, 'x1', { inicio: '08:30', fin: '09:10' }, { alcance: ALCANCES.TODOS }).error, '…la misma hora en octubre a mayo no pisa nada (Lengua empieza a las 09:20)');
  ok(editarBloque(eGr, 'x1', { inicio: '09:00', fin: '08:00' }, { alcance: ALCANCES.TODOS, temporadaId: 'sep_jun' }).error === 'Esas horas no son válidas.', 'unas horas imposibles no se guardan');
  const unDia = editarBloque(eGr, 'x1', { inicio: '08:10', fin: '08:50' }, { alcance: ALCANCES.SOLO_ESTE_DIA, fecha: '2027-06-07', temporadaId: 'sep_jun' });
  const evJun = (e2, f2) => resolverDia(e2, f2, { horarioId: 'g' }).find((x) => x.bloqueId === 'x1');
  ok(evJun(unDia.estado, '2027-06-07').inicio === '08:10' && evJun(unDia.estado, '2027-06-14').inicio === '08:00' && eT(unDia).horasTemporada.sep_jun.fin === '08:45' && eT(unDia).fin === '09:00',
    '«Solo ese día» en junio: ese lunes a las 08:10; los demás lunes y las dos temporadas, igual');
  ok(editarBloque(eGr, 'x1', { titulo: 'Otro' }, { alcance: ALCANCES.TODOS, temporadaId: 'sep_jun' }).bloque.inicio === '08:00', 'un cambio sin horas no toca ninguna hora');

  /* Duplicar en el borrador: la copia va detrás de la original en CADA temporada. */
  const bG = abrir(eGr, 'g');
  const dup = aplicarEnBorrador(bG, (s2) => duplicarEnBorrador(s2, { bloqueId: 'x1', hoy: HOY }));
  const copia = normalizarHorarioTop(dup.borrador.estado).bloques.find((b) => b.horarioId === 'g' && !['x1', 'x2'].includes(b.id));
  ok(copia && copia.inicio === '09:00' && copia.fin === '10:00' && copia.horasTemporada.sep_jun.inicio === '08:45' && copia.horasTemporada.sep_jun.fin === '09:30',
    'duplicar: en octubre a mayo detrás (09:00–10:00) y en septiembre y junio también detrás (08:45–09:30), no encima de la original', JSON.stringify(copia));

  seccion('§16.3 · Cambios automáticos de temporada: los límites');
  const hT16 = conTemporadas({ id: 't', nombre: 'T', filas: [], columnas: [] });
  const tid = (f2, h2 = hT16) => { const t = temporadaDeFecha(h2, f2); return t ? `${t.id}${t.manual ? '*' : ''}` : 'null'; };
  const LIMITES = [
    ['2026-08-31', 'principal'], ['2026-09-01', 'sep_jun'], ['2026-09-15', 'sep_jun'], ['2026-09-30', 'sep_jun'],
    ['2026-10-01', 'principal'], ['2026-12-31', 'principal'], ['2027-01-01', 'principal'], ['2027-02-15', 'principal'],
    ['2027-05-31', 'principal'], ['2027-06-01', 'sep_jun'], ['2027-06-15', 'sep_jun'], ['2027-06-30', 'sep_jun'],
    ['2027-07-01', 'principal'], ['2027-08-15', 'principal'], ['2028-02-29', 'principal'], ['2028-09-01', 'sep_jun'],
  ];
  const malos = LIMITES.filter(([f2, t]) => tid(f2) !== t);
  ok(!malos.length, 'automática: 1 sep, 30 sep, 1 oct, 31 dic → 1 ene, 31 may, 1 jun, 30 jun, 1 jul, días intermedios y un 29 de febrero', JSON.stringify(malos.map(([f2]) => `${f2}:${tid(f2)}`)));
  const manualSJ = elegirTemporada(hT16, 'sep_jun').horario;
  const manualP = elegirTemporada(hT16, 'principal').horario;
  ok(tid('2026-12-01', manualSJ) === 'sep_jun*' && tid('2027-03-01', manualSJ) === 'sep_jun*' && tid('2027-06-01', manualP) === 'principal*' && tid('2026-09-01', manualP) === 'principal*',
    'elegida a mano, manda sobre la fecha (en diciembre septiembre y junio; en junio octubre a mayo), y se sabe que es a mano');
  const autoOtraVez = elegirTemporada(manualSJ, '').horario;
  ok(tid('2026-12-01', autoOtraVez) === 'principal' && tid('2027-06-01', autoOtraVez) === 'sep_jun' && tid('2026-09-30', autoOtraVez) === 'sep_jun' && tid('2026-10-01', autoOtraVez) === 'principal',
    'volver a automática recupera la temporada de cada fecha');
  ok(JSON.stringify(autoOtraVez.temporadas) === JSON.stringify(hT16.temporadas), '…sin tocar las temporadas');
  ok(tid('fecha-mala') === 'principal' && tid('2026-13-01') === 'principal' && tid('fecha-mala', manualSJ) === 'sep_jun*', 'una fecha que no es una fecha: la principal (o la elegida a mano); nunca se rompe');
  ok(temporadaDeFecha({ id: 'v' }, '2027-06-01') === null, 'un horario sin temporadas no tiene temporada');
  const cambios = cambiosDeTemporada([hT16], '2026-11-15');
  ok(cambios.length === 13 && cambios[0] === '2026-12-01' && cambios.includes('2027-01-01') && cambios.includes('2027-06-01') && cambios.includes('2027-09-01') && cambios[12] === '2027-12-01',
    'el motor de coincidencias mira cada 1 de mes durante un año, cruzando el cambio de año', JSON.stringify(cambios));
  ok(cambiosDeTemporada([manualSJ], '2026-11-15').length === 0 && cambiosDeTemporada([hT16], '2026-11-15', '2027-02-01').join(',') === '2026-12-01,2027-01-01,2027-02-01',
    'con la temporada elegida a mano no hay cambios que mirar; y con un fin, hasta ese día');
  /* En la agenda de verdad (el horario de la foto, guardado): las horas cambian el día justo. */
  const ev16 = (f2) => resolverDia(eG, f2, { horarioId: 'nue' })[0];
  const hor = (f2) => { const x = ev16(f2); return x ? `${x.inicio}-${x.fin}:${x.temporadaId}` : 'nada'; };
  ok(hor('2027-05-31') === '08:55-09:50:principal' && hor('2027-06-01') === '08:00-08:45:sep_jun' && hor('2026-09-30') === '08:00-08:45:sep_jun' && hor('2026-10-01') === '08:00-08:55:principal',
    'la agenda cambia de horas el día justo: 31 may (lunes, ANGLÉS 08:55–09:50) / 1 jun, 30 sep / 1 oct', `${hor('2027-05-31')} ${hor('2027-06-01')} ${hor('2026-09-30')} ${hor('2026-10-01')}`);
  ok(hor('2027-06-30') === '08:00-08:45:sep_jun' && hor('2027-07-01') === '08:00-08:55:principal', '30 jun / 1 jul (en julio, octubre a mayo: no hay temporada de verano inventada)', `${hor('2027-06-30')} ${hor('2027-07-01')}`);

  seccion('§16.4 · Deshacer: UNA vez lo quita todo, sin restos ni pérdidas');
  const canon = (e2) => textoCanonico(normalizarHorarioTop(e2));
  const des16 = deshacerEnBorrador(inc16.borrador);
  ok(des16.aplicado && canon(des16.borrador.estado) === canon(b15.estado), 'horario nuevo: un Deshacer deja el estado del borrador IDÉNTICO al de antes de importar');
  const hD = normalizarHorarioTop(des16.borrador.estado).horarios.find((h) => h.id === 'nue');
  ok(hD.nombre === 'Nuevo' && hD.tipo === 'personalizado' && !('temporadas' in hD) && !('temporadaManual' in hD) && !('contexto' in hD) && !('grupoClase' in hD) && hD.filas.length === 0,
    '…nombre y tipo de antes; ni temporadas, ni contexto, ni grupo, ni descansos', JSON.stringify(hD));
  ok(!normalizarHorarioTop(des16.borrador.estado).bloques.some((b) => b.horarioId === 'nue')
    && normalizarHorarioTop(des16.borrador.estado).actividades.length === normalizarHorarioTop(b15.estado).actividades.length, '…ni una clase ni una actividad nueva');
  ok(confirmarBorradorEnEstado(e15, des16.borrador, opc).motivo === 'sin_cambios', '…y al guardar no hay nada que guardar');
  const reh = rehacerEnBorrador(des16.borrador);
  ok(reh.aplicado && canon(reh.borrador.estado) === canon(inc16.borrador.estado), 'Rehacer lo trae todo de vuelta, igual (descansos con sus días incluidos)');
  /* Un horario que YA tenía cosas: nada de lo suyo se pierde ni se pisa, y Deshacer lo deja como estaba. */
  const ePrev = BASE15();
  const insPrev = ePrev.horarios.find((h) => h.id === 'ins');
  Object.assign(insPrev, { contexto: 'instituto', grupoClase: '2B', filas: [{ id: 'dPrev', tipo: 'separador', etiqueta: 'Recreo', inicio: '11:00', fin: '11:30', enDias: [3] }] });
  const bPrev = abrir(ePrev, 'ins');
  const incPrev = incorporarImportacion(ePrev, bPrev, nombrarHorario(p16, 'No debería'), opc);
  const hPrev = normalizarHorarioTop(incPrev.borrador.estado).horarios.find((h) => h.id === 'ins');
  ok(!incPrev.error && incPrev.incorporadas.length > 0 && hPrev.nombre === 'Instituto' && hPrev.contexto === 'instituto' && hPrev.grupoClase === '2B',
    'en un horario con datos: su nombre, su contexto y su grupo no se pisan', JSON.stringify({ n: hPrev.nombre, c: hPrev.contexto, g: hPrev.grupoClase }));
  ok(JSON.stringify(hPrev.filas.find((f) => f.id === 'dPrev')) === JSON.stringify(normalizarHorarioObj(insPrev).filas[0]), '…su descanso de antes sigue igual, con su día');
  ok(canon(deshacerEnBorrador(incPrev.borrador).borrador.estado) === canon(bPrev.estado), '…y un Deshacer lo deja exactamente como estaba (clases, horas de las dos temporadas, descansos y sus días, nombre, tipo, contexto y grupo)');

  seccion('§16.5 · Compatibilidad: la versión anterior (v3.167.0, código de verdad) no pierde nada');
  const VIEJA = await import('./compat/horario-v3.167.0/horario.js');
  const conTodoV = normalizarHorarioTop(incPrev.borrador.estado);
  const vieja = VIEJA.normalizarHorarioTop(JSON.parse(JSON.stringify(conTodoV)));
  const hV = vieja.horarios.find((h) => h.id === 'ins');
  const hN = conTodoV.horarios.find((h) => h.id === 'ins');
  ok(JSON.stringify(hV.temporadas) === JSON.stringify(hN.temporadas) && hV.temporadaManual === hN.temporadaManual && hV.contexto === hN.contexto && hV.grupoClase === hN.grupoClase,
    'la versión anterior conserva temporadas, temporada elegida, contexto y grupo');
  ok(textoCanonico(hV.filas) === textoCanonico(hN.filas) && hV.filas.some((f) => f.enDias && f.enTemporadas), '…y las franjas tal cual (mismo contenido; solo cambia el orden de las claves): descansos con su temporada, sus días y sus horas de cada temporada');
  const bV = vieja.bloques.filter((b) => b.horarioId === 'ins');
  const bN = conTodoV.bloques.filter((b) => b.horarioId === 'ins');
  ok(bV.length === bN.length && bV.every((b, i) => JSON.stringify(b.horasTemporada) === JSON.stringify(bN[i].horasTemporada)) && bN.some((b) => b.horasTemporada),
    '…y cada clase con sus horas de septiembre y junio');
  ok(canon(vieja) === canon(conTodoV), 'cargado y guardado por la versión anterior y leído por esta: el MISMO horario, sin una pérdida silenciosa');
  /* La versión anterior edita (como hace su editor: sobre el objeto, con `...`) y guarda: lo que no conoce viaja. */
  const editadoV = VIEJA.normalizarHorarioTop({ ...vieja, horarios: vieja.horarios.map((h) => (h.id === 'ins' ? { ...h, nombre: 'Instituto 2' } : h)), bloques: vieja.bloques.map((b) => ({ ...b, notas: 'cambiada en la versión vieja' })) });
  const hE = normalizarHorarioTop(editadoV).horarios.find((h) => h.id === 'ins');
  ok(hE.nombre === 'Instituto 2' && JSON.stringify(hE.temporadas) === JSON.stringify(hN.temporadas) && textoCanonico(hE.filas) === textoCanonico(hN.filas)
    && normalizarHorarioTop(editadoV).bloques.filter((b) => b.horarioId === 'ins').every((b, i) => JSON.stringify(b.horasTemporada) === JSON.stringify(bN[i].horasTemporada)),
    'editado y guardado en la versión anterior: lo nuevo sigue entero');
  /* Un horario antiguo, sin nada nuevo: exactamente la misma forma en las dos versiones. */
  const antiguo = BASE();
  ok(canon(VIEJA.normalizarHorarioTop(JSON.parse(JSON.stringify(antiguo)))) === canon(normalizarHorarioTop(antiguo)), 'un horario antiguo tiene EXACTAMENTE la misma forma con el código viejo y con el nuevo');
  ok(!JSON.stringify(normalizarHorarioTop(antiguo)).match(/temporad|enDias|grupoClase|"contexto"/), '…sin un campo nuevo añadido');
  /* Lo que la versión anterior NO sabe hacer (limitación documentada): enseña siempre las horas de octubre a mayo. */
  const viejoJun = VIEJA.resolverDia(eG, '2027-06-01', { horarioId: 'nue' }).find((x) => /ANGL/.test(x.titulo));
  ok(viejoJun && viejoJun.inicio === '08:00' && viejoJun.fin === '08:55', 'la versión anterior, en junio, enseña las horas de octubre a mayo (no se rompe; es la limitación documentada)');
}

console.log(`\n${fallos ? '✗' : '✓'} Importación de horarios (Fase 5, motor puro): ${n - fallos}/${n}`);
if (fallos) process.exit(1);
