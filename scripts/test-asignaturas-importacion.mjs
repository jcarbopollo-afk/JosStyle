// scripts/test-asignaturas-importacion.mjs — C-102 (Josué, 2026-12-10): la importación reconoce las ASIGNATURAS
// (el grupo de sesiones que nombran lo mismo) y sus PROFESORES, y solo pregunta lo que no puede decidir con seguridad.
// Cada sesión sigue siendo su clase (día, horas, texto leído). Casos A–I del encargo. Datos DE PRUEBA.
//
//   node --import ./scripts/resolver-vite.mjs scripts/test-asignaturas-importacion.mjs
import {
  tablaDeTexto, interpretarCeldas, prepararImportacion, revisarImportacion, incorporarImportacion, elegirOpcion,
  asignaturasDeImportacion, decisionesPendientes, guardarProfesores, resolverProfesores, cambiarProfesorDeAsignatura,
  cambiarProfesorDeSesion, elegirOrtografia, ortografiasPendientes, separarAsignatura, dudasDeFila, aplicarOrtografia,
  marcarFila, quitarProfesor, preguntasCompartidas, renombrarAsignatura, opcionesDeAsignaturas,
} from '../src/lib/importacionHorario.js';
import { abrirBorrador } from '../src/lib/borradorHorario.js';

let n = 0; let fallos = 0;
const ok = (c, m, d = '') => { n += 1; if (c) console.log(`  ✓ ${m}`); else { fallos += 1; console.log(`  ✗ ${m}${d ? ` — ${d}` : ''}`); } };
const eq = (a, b, m) => { const A = JSON.stringify(a); const B = JSON.stringify(b); ok(A === B, m, A === B ? '' : `esperado ${B}, salió ${A}`); };
const seccion = (t) => console.log(`\n── ${t} ──`);
const HOY = '2026-11-30';
const opc = { hoy: HOY };

const col = (p) => [1, 2, 3, 4, 5].map((dia) => ({ id: `${p}${dia}`, dia, posicion: dia - 1 }));
const BASE = () => ({
  version: 1, testigo: { revision: 'r-1', base: 'r-0' },
  horarios: [{ id: 'ver', nombre: 'Curso', activo: false, archivado: false, columnas: col('v'), filas: [] }],
  actividades: [], bloques: [], excepciones: [], completadas: [],
});
const abrir = (e) => { const r = abrirBorrador(e, 'ver', opc); if (!r.ok) throw new Error(r.motivo); return r.borrador; };
/* Una tabla de lunes a viernes: cada fila de `celdas`, una franja de una hora desde las 08:00. */
const tabla = (celdas) => [['Hora', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'],
  ...celdas.map((r, i) => [`${String(8 + i).padStart(2, '0')}:00-${String(9 + i).padStart(2, '0')}:00`, ...r])].map((r) => r.join('\t')).join('\n');
const leer = (celdas) => prepararImportacion(interpretarCeldas(tablaDeTexto(tabla(celdas))).filas);
const asigs = (p) => asignaturasDeImportacion(p.filas, opcionesDeAsignaturas(p));
const pend = (p) => decisionesPendientes(p.filas, opcionesDeAsignaturas(p));
const revisar = (p, e = BASE()) => revisarImportacion(e, abrir(e), p, opc);
const importar = (p, e = BASE()) => incorporarImportacion(e, abrir(e), p, opc);
const actividades = (r) => r.borrador.estado.actividades;
const bloques = (r) => r.borrador.estado.bloques;
/* Las preguntas de las filas que C-101 hacía (una por grupo), para comparar. */
const preguntasC101 = (filas) => { const m = new Map(); for (const gs of preguntasCompartidas(filas).values()) for (const g of gs) if (!g.resuelta) m.set(g.clave, g); return m.size; };

seccion('A. Asignatura repetida: una asignatura, sus sesiones, ninguna pregunta');
{
  const P = leer([['MATEMÁTICAS', '', 'MATEMÁTICAS', '', ''], ['', 'MATEMÁTICAS', '', 'MATEMÁTICAS', '']]);
  const a = asigs(P);
  eq([P.filas.length, a.length, a[0].sesiones.length], [4, 1, 4], '4 sesiones → 1 asignatura con 4 sesiones');
  eq(pend(P).total, 0, '0 decisiones pendientes');
  const r = revisar(P);
  eq(r.cuenta, { lista: 4, por_revisar: 0, rechazada: 0, descartada: 0 }, 'las 4, listas sin tocar nada');
  const i = importar(P);
  eq([actividades(i).length, bloques(i).length], [1, 4], 'al importar: 1 actividad, 4 clases (ninguna sesión se pierde ni se junta)');
  eq(bloques(i).map((b) => `${b.columnaId}-${b.inicio}`).sort(), ['v1-08:00', 'v2-09:00', 'v3-08:00', 'v4-09:00'], 'cada sesión con su día y su hora');
}

seccion('B. Profesor repetido: un profesor, una sola confirmación');
{
  const P = leer([['MATEMÁTICAS (DAVID)', '', 'MATEMÁTICAS (DAVID)', '', ''], ['', 'MATEMÁTICAS (DAVID)', '', 'MATEMÁTICAS (DAVID)', '']]);
  const a = asigs(P)[0];
  eq([asigs(P).length, a.nombre, a.profesor, a.profesores.length, a.pendientes.length, a.contradiccion], [1, 'MATEMÁTICAS', 'DAVID', 1, 4, false],
    '1 asignatura MATEMÁTICAS, profesor DAVID reconocido en sus 4 sesiones, sin contradicción');
  eq(pend(P), { optativas: 0, ortografia: 0, profesores: { asignaturas: 1, sesiones: 4 }, contradicciones: 0, total: 1 }, '1 sola decisión: guardar los profesores');
  eq(revisar(P).cuenta.lista, 4, 'guardar el profesor no bloquea: las 4 sesiones ya están listas');
  const G = guardarProfesores(P);
  ok(G.filas.every((f) => f.persona === 'DAVID' && f.nombre === 'MATEMÁTICAS'), 'una confirmación: las 4 sesiones con DAVID y el nombre sin el paréntesis');
  eq(pend(G).total, 0, 'y no queda nada que confirmar');
  const i = importar(G);
  eq([actividades(i).length, actividades(i)[0].nombre, actividades(i)[0].persona, bloques(i).length], [1, 'MATEMÁTICAS', 'DAVID', 4], 'al importar: 1 actividad con su profesor, 4 clases');
  ok(bloques(i).every((b) => !String(b.notas || '').includes('DAVID')), 'sin notas repetidas del profesor');

  const Q = leer([['HISTÒRIA (BORJA)', 'HISTÒRIA', 'HISTÒRIA', 'HISTÒRIA', '']]);
  const h = asigs(Q);
  eq([h.length, h[0].sesiones.length, h[0].profesor, pend(Q).total], [1, 4, 'BORJA', 1], 'profesor en UNA sesión y no en las otras: 1 asignatura, BORJA, 1 decisión (no una por sesión)');
  const iq = importar(guardarProfesores(Q));
  eq([actividades(iq).length, actividades(iq)[0].nombre, actividades(iq)[0].persona, bloques(iq).length], [1, 'HISTÒRIA', 'BORJA', 4], 'al importar: una actividad HISTÒRIA de BORJA con las 4 clases (nada inventado: es el profesor que trae el documento)');
  const iq0 = importar(Q);
  eq(actividades(iq0).map((x) => [x.nombre, x.persona]).sort(), [['HISTÒRIA (BORJA)', ''], ['HISTÒRIA', '']], 'sin guardar el profesor, nada se da por confirmado (D-I8 b): la sesión con el paréntesis conserva su texto');
}

seccion('C. Corregir el profesor de la asignatura y de una sesión');
{
  const P = guardarProfesores(leer([['FÍSICA (DAVID)', 'FÍSICA (DAVID)', 'FÍSICA (DAVID)', 'FÍSICA (DAVID)', '']]));
  const asig = asigs(P)[0].id;
  const lunes = P.filas.find((f) => f.dia === 1).id;
  const S = cambiarProfesorDeSesion(P, lunes, 'CARLOS');
  eq(asigs(S)[0].excepciones, [lunes], 'una sesión con otro profesor: queda como excepción');
  eq(asigs(S)[0].profesor, 'DAVID', 'la asignatura sigue siendo de DAVID');
  const { preparada: T, conservadas } = cambiarProfesorDeAsignatura(S, asig, 'ANNA');
  eq(conservadas, [lunes], 'cambiar el de la asignatura avisa de la excepción que conserva');
  eq(T.filas.map((f) => f.persona), ['CARLOS', 'ANNA', 'ANNA', 'ANNA'], 'las otras 3 sesiones pasan a ANNA; la excepción CARLOS no se pisa');
  ok(T.filas.every((f) => f.nombre === 'FÍSICA') && T.filas.every((f) => f.celda.original === 'FÍSICA (DAVID)'), 'el nombre sigue siendo FÍSICA y el texto original de cada sesión se conserva');
  const i = importar(T);
  eq([actividades(i).length, actividades(i)[0].persona], [1, 'ANNA'], 'al importar: una actividad, de ANNA');
  const bl = bloques(i).find((b) => b.columnaId === 'v1');
  ok(String(bl.notas).includes('Profesor/a: CARLOS'), 'la clase del lunes lleva su profesor en sus notas (no se pierde)', bl.notas);
  ok(bloques(i).filter((b) => b.columnaId !== 'v1').every((b) => !String(b.notas || '').includes('Profesor')), 'las demás, sin nota');
  const V = cambiarProfesorDeSesion(T, lunes, '');
  eq(asigs(V)[0].excepciones, [], 'quitar la excepción: la sesión deja de tenerla');
  const { preparada: W } = cambiarProfesorDeAsignatura(T, asig, '');
  ok(W.filas.filter((f) => f.id !== lunes).every((f) => !f.persona) && W.filas.find((f) => f.id === lunes).persona === 'CARLOS', 'quitar el profesor de la asignatura: sin profesor, la excepción se conserva');
  ok(W.filas.filter((f) => f.id !== lunes).every((f) => f.nombre === 'FÍSICA (DAVID)'), '…y su nombre vuelve al texto del documento (el paréntesis no se pierde)');
  eq(pend(W).profesores.asignaturas, 0, '…y no se vuelve a proponer');
}

seccion('D. Profesores contradictorios: una incidencia agrupada');
{
  const P = leer([['QUÍMICA (DAVID)', 'QUÍMICA (DAVID)', 'QUÍMICA (DAVID)', 'QUÍMICA (CARLOS)', '']]);
  const a = asigs(P);
  eq([a.length, a[0].contradiccion, a[0].profesores.map((x) => [x.texto, x.sesiones.length])], [1, true, [['DAVID', 3], ['CARLOS', 1]]], '1 asignatura, 2 profesores (DAVID ×3, CARLOS ×1): contradicción');
  eq(pend(P), { optativas: 0, ortografia: 0, profesores: { asignaturas: 0, sesiones: 0 }, contradicciones: 1, total: 1 }, '1 incidencia, no 4 preguntas');
  ok(guardarProfesores(P).filas.every((f) => !f.persona), 'guardar los profesores no decide la contradicción por él');
  const C = resolverProfesores(P, a[0].id, 'cada');
  eq([asigs(C)[0].profesor, asigs(C)[0].excepciones.length, asigs(C)[0].contradiccion, pend(C).total], ['DAVID', 1, false, 0], '«Cada clase con el suyo»: DAVID es el de la asignatura, CARLOS la excepción; resuelto');
  const i = importar(C);
  eq([actividades(i).length, actividades(i)[0].persona], [1, 'DAVID'], 'al importar: 1 actividad de DAVID');
  ok(String(bloques(i).find((b) => b.columnaId === 'v4').notas).includes('Profesor/a: CARLOS'), 'la del jueves conserva a CARLOS en sus notas');
  const T = resolverProfesores(P, a[0].id, { todas: 'DAVID' });
  ok(T.filas.every((f) => f.persona === 'DAVID') && pend(T).total === 0, '«DAVID en todas»: resuelto en una decisión');
  ok(T.filas.find((f) => f.dia === 4).celda.original === 'QUÍMICA (CARLOS)', '…y lo leído (CARLOS) sigue en el texto original de esa sesión');
  ok(bloques(importar(T)).every((b) => !String(b.notas || '').includes('CARLOS')), '…sin nota de excepción');
  const tres = leer([['ANGLÉS (GRACIELA)', 'ANGLÉS (GRACIELA)', 'ANGLÉS (ROSER)', 'ANGLÉS (PEP)', '']]);
  eq([asigs(tres)[0].profesores.length, pend(tres).contradicciones], [3, 1], 'tres profesores: sigue siendo UNA incidencia');
}

seccion('E. Variantes de escritura');
{
  const P = leer([['INFORMÀTICA', 'INFORMÁTICA', 'INFORMÀTICA', 'INFORMÁTICA', '']]);
  ok(P.filas.every((f) => f.dudosos.includes('acentos')), 'el motor marca la palabra escrita de dos formas (C-101)');
  eq(asigs(P).length, 1, 'una sola asignatura (la variante de acentos marcada se agrupa)');
  eq([ortografiasPendientes(P.filas).length, pend(P).total], [1, 1], 'UNA pregunta de ortografía, no una por sesión');
  eq(revisar(P).cuenta.por_revisar, 4, 'sin elegir, ninguna entra: no se elige por mayoría ni se normaliza solo');
  const O = elegirOrtografia(P, 'INFORMATICA', 'INFORMÁTICA');
  ok(O.filas.every((f) => f.nombre === 'INFORMÁTICA' && dudasDeFila(f).length === 0), 'elegida: las 4 con esa ortografía y sin la duda');
  ok(O.filas.filter((f) => f.dia % 2 === 1).every((f) => f.celda.original === 'INFORMÀTICA'), 'lo leído sigue en el texto original');
  const i = importar(O);
  eq([actividades(i).length, bloques(i).length], [1, 4], 'al importar: 1 actividad, 4 clases (antes, 2 actividades por el acento)');
  eq(elegirOrtografia(P, 'INFORMATICA', 'INFORMATICO').filas, P.filas, 'una forma que no es de esa palabra no cambia nada');
  eq(aplicarOrtografia('Informàtica (Pep)', { INFORMATICA: 'INFORMÁTICA' }, ['INFORMÀTICA', 'INFORMÁTICA']), 'Informática (Pep)', 'la elección respeta la caja leída y no toca los paréntesis');

  const M = leer([['Matemáticas', 'MATEMÁTICAS', 'matemáticas', '', '']]);
  eq([asigs(M).length, pend(M).total, revisar(M).cuenta.lista], [1, 0, 3], 'solo mayúsculas distintas: 1 asignatura, 0 preguntas');

  const A = leer([['MATEMÀTIQUES', 'MATEMÀTIQUES', 'MATEMAT.', 'MATEMÀTIQUES', '']]);
  const a = asigs(A);
  eq([a.length, a[0].nombre, a[0].sesiones.length, a[0].abreviaturas.map((x) => x.texto)], [1, 'MATEMÀTIQUES', 4, ['MATEMAT.']], 'abreviatura reconocible: MATEMAT. se agrupa con MATEMÀTIQUES y se enseña');
  eq(pend(A).total, 0, 'sin preguntar');
  const ia = importar(A);
  eq([actividades(ia).length, actividades(ia)[0].nombre, bloques(ia).length], [1, 'MATEMÀTIQUES', 4], 'al importar: 1 actividad, 4 clases');
  ok(A.filas.find((f) => f.dia === 3).nombre === 'MATEMAT.', 'el texto leído de la sesión no se cambia');
  const S = separarAsignatura(A, a[0].abreviaturas[0].id);
  eq(asigs(S).length, 2, '«Separar»: vuelve a ser otra asignatura');
  eq(actividades(importar(S)).length, 2, '…y al importar, otra actividad');
  eq(asigs(separarAsignatura(S, a[0].abreviaturas[0].id, false)).length, 1, 'y se puede volver a agrupar');
}

seccion('F. Optativas');
{
  const GE = 'GREC (KARINA) / ECONOMIA (LOLES)';
  const P = leer([[GE, 'FILOSOFIA', GE, '', GE]]);
  eq([pend(P).optativas, pend(P).total], [1, 1], 'una optativa en 3 sesiones: 1 pregunta (justificada)');
  eq(asigs(P).map((x) => x.nombre), ['FILOSOFIA'], 'sin elegir, la optativa no es todavía ninguna asignatura');
  const id = P.filas.find((f) => f.celda.original.replace(/\s+/g, ' ') === GE).id;
  const E = elegirOpcion(P, id, 0);
  const g = asigs(E).find((x) => x.nombre === 'GREC');
  eq([g.sesiones.length, g.profesor, pend(E).profesores.asignaturas, pend(E).optativas], [3, 'KARINA', 1, 0], 'elegida: GREC con sus 3 sesiones y KARINA reconocida; queda 1 decisión de profesores');
  ok(E.filas.filter((f) => f.opcion === 0).every((f) => f.notas.includes('ECONOMIA (LOLES)')), 'la opción no elegida va a las notas de cada sesión');
  const i = importar(guardarProfesores(E));
  eq(actividades(i).map((x) => [x.nombre, x.persona]).sort(), [['FILOSOFIA', ''], ['GREC', 'KARINA']], 'al importar: GREC de KARINA, ECONOMIA no es una actividad');

  /* C-101 opción A: variantes de acentos marcadas en las opciones → una pregunta; y tras elegir una opción sin la
     palabra marcada, la duda de los acentos desaparece (antes pedía «Está bien» en cada sesión). */
  const OPT4 = (inf) => `FRANCÉS (CRISTINA) / ${inf} (DAVID) / TECNO.INDUSTR (ADELA)`;
  const R = leer([[OPT4('INFORMÀTICA'), OPT4('INFORMÁTICA'), OPT4('INFORMÀTICA'), OPT4('INFORMÁTICA'), '']]);
  eq(pend(R).optativas, 1, 'OPT4 real con INFORMÀTICA/INFORMÁTICA: 1 pregunta (C-101 opción A)');
  const F = elegirOpcion(R, R.filas[0].id, 0);
  ok(F.filas.every((f) => f.nombre === 'FRANCÉS (CRISTINA)'), 'FRANCÉS elegida en las 4');
  ok(F.filas.every((f) => f.dudosos.includes('acentos') && !dudasDeFila(f).includes('acentos')), 'la duda leída se conserva, pero ya no vale: FRANCÉS no tiene la palabra marcada');
  eq([revisar(F).cuenta.lista, pend(F).ortografia], [4, 0], 'las 4 listas sin ningún «Está bien»');
  const I = elegirOpcion(R, R.filas[0].id, 1);
  ok(I.filas.every((f) => dudasDeFila(f).includes('acentos')), 'eligiendo INFORMÁTICA, la duda sigue: «Revisa el nombre»');
  eq(ortografiasPendientes(I.filas).length, 1, '…y es UNA pregunta de ortografía');
  const I2 = elegirOrtografia(I, 'INFORMATICA', 'INFORMÀTICA');
  eq([revisar(I2).cuenta.lista, asigs(I2).length, asigs(I2)[0].nombre], [4, 1, 'INFORMÀTICA'], 'contestada: 4 listas, 1 asignatura');
  const I3 = elegirOpcion(I2, I2.filas[0].id, 0);
  ok(I3.filas.every((f) => f.nombre === 'FRANCÉS (CRISTINA)'), 'cambiar de opción después vuelve a valer para todas');
  const I4 = elegirOpcion(I3, I3.filas[0].id, 1);
  ok(I4.filas.every((f) => f.nombre === 'INFORMÀTICA (DAVID)'), '…y la ortografía elegida se conserva al volver a INFORMÁTICA');
}

seccion('G. Asignaturas distintas no se juntan');
{
  const P = leer([['FÍSICA (DAVID)', 'QUÍMICA (DAVID)', 'BIOLOGIA', 'BIOLOGIA I', 'MATES (G1)'], ['MATES (G2)', 'CIEN.', 'CIENCIES', 'CIENTIFIC', 'LLATÍ']]);
  const ns = asigs(P).map((x) => x.nombre).sort();
  eq(ns, ['BIOLOGIA', 'BIOLOGIA I', 'CIEN.', 'CIENCIES', 'CIENTIFIC', 'FÍSICA', 'LLATÍ', 'MATES (G1)', 'MATES (G2)', 'QUÍMICA'],
    'mismo profesor (FÍSICA y QUÍMICA de DAVID), nombres parecidos (BIOLOGIA / BIOLOGIA I), grupos distintos (G1 / G2) y una abreviatura ambigua (CIEN.): 10 asignaturas, ninguna junta');
  ok(asigs(P).every((a) => !a.abreviaturas.length), 'CIEN. podría ser CIENCIES o CIENTIFIC: no se adivina');
  const Q = leer([['LLENGUA', 'LLENGUATGE', 'LLENG.', '', '']]);
  eq(asigs(Q).length, 3, 'abreviatura con dos candidatas posibles: no se agrupa');
  const R = leer([['GEO.', 'GEOGRAFIA', '', '', '']]);
  eq(asigs(R).length, 2, 'una abreviatura de menos de 4 letras no se agrupa');
  const S = leer([['ANGLÉS', 'ANGLES', '', '', '']]);
  eq(asigs(S).length, 1, 'la variante sin acento la marca el motor: se agrupa y se pregunta su ortografía');
  eq(ortografiasPendientes(S.filas).length, 1, '…una vez');
}

seccion('H. Editar después: nombre de la asignatura');
{
  const P = leer([['GREC (KARINA)', 'GREC (KARINA)', 'GREC', '', ''], ['', '', '', 'GREC (KARINA)', '']]);
  const a = asigs(P)[0];
  const R = renombrarAsignatura(P, a.id, 'Griego');
  const r = asigs(R)[0];
  eq([asigs(R).length, r.id, r.nombre, r.leido, r.renombrada, r.sesiones.length], [1, a.id, 'Griego', 'GREC', true, 4], 'renombrar: la misma asignatura (mismo id), sus 4 clases, y lo leído se conserva');
  ok(R.filas.every((f) => f.celda.original.startsWith('GREC')), 'el texto original de cada sesión no cambia');
  eq(actividades(importar(guardarProfesores(R))).map((x) => [x.nombre, x.persona]), [['Griego', 'KARINA']], 'al importar: una actividad «Griego» de KARINA');
  eq(actividades(importar(R)).map((x) => x.nombre).sort(), ['Griego', 'Griego (KARINA)'], 'sin guardar el profesor, sus sesiones conservan el paréntesis (D-I8 b), con el nombre nuevo');
  eq(asigs(renombrarAsignatura(R, a.id, ''))[0].nombre, 'GREC', 'vacío: vuelve al nombre leído');
  const O = leer([['INFORMÀTICA', 'INFORMÁTICA', '', '', '']]);
  const Q = renombrarAsignatura(O, asigs(O)[0].id, 'Informática');
  ok(Q.filas.every((f) => dudasDeFila(f).length === 0) && ortografiasPendientes(Q.filas).length === 0, 'poner el nombre contesta la duda de su ortografía (no se pregunta otra vez)');
  eq(actividades(importar(Q)).map((x) => x.nombre), ['Informática'], '…y entra como una sola actividad');
  eq(renombrarAsignatura(O, 'asig:nada', 'X'), O, 'una asignatura que no existe no cambia nada');
}

seccion('I. Importación completa');
{
  const P = guardarProfesores(leer([['MATES (PAULA)', 'MATES (PAULA)', 'HISTÒRIA', 'HISTÒRIA', ''], ['', '', 'MATES (PAULA)', '', '']]));
  const e = BASE();
  const b = abrir(e);
  const i = incorporarImportacion(e, b, P, opc);
  eq(i.incorporadas.length, 5, 'las 5 sesiones entran');
  ok(i.borrador !== b && b.estado.bloques.length === 0, 'en memoria: el borrador de antes no cambia y nada se guarda (lo guarda Josué al revisar)');
  eq(i.borrador.pasos.length, b.pasos.length + 1, 'en UN paso del borrador (Deshacer la quita entera)');
  eq(i.preparada.filas.length, 0, 'ninguna sesión se queda por el camino');
  const otra = incorporarImportacion(e, i.borrador, P, opc);
  eq([otra.incorporadas.length, revisarImportacion(e, i.borrador, P, opc).cuenta.rechazada], [0, 5], 'importar otra vez: 0 duplicados');
  const Q = leer([['MATES', '', '', '', '']]);
  const C = { ...Q, filas: [...Q.filas, { ...Q.filas[0], id: 'f9', nombre: 'FÍSICA', inicio: '08:30', fin: '09:30', celda: null }] };
  const rc = revisarImportacion(e, abrir(e), C, opc);
  eq(rc.filas.map((f) => f.motivo), ['interna', 'interna'], 'dos sesiones que se pisan: ninguna entra (D-I5, sin cambios)');
}

seccion('Antes y después: preguntas en un horario de prueba con todo');
{
  const GE = 'GREC (KARINA) / ECONOMIA (LOLES)';
  const P = leer([
    [GE, 'ANGLÉS (GRACIELA)', GE, 'ANGLÉS (GRACIELA)', 'HISTÒRIA (BORJA)'],
    ['ANGLÉS (GRACIELA)', 'HISTÒRIA (BORJA)', 'ANGLÉS (ROSER)', 'HISTÒRIA (BORJA)', GE],
    ['FILOSOFIA (JOSE T)', 'FILOSOFIA (JOSE T)', 'MATES (PAULA)', 'MATES (PAULA)', 'MATES'],
  ]);
  const antes = preguntasC101(P.filas);
  const ahora = pend(P).total;
  console.log(`    C-101: ${antes} preguntas · C-102: ${ahora} decisiones`);
  ok(ahora < antes, `menos decisiones (${ahora}) que las preguntas de C-101 (${antes})`);
  eq(pend(P), { optativas: 1, ortografia: 0, profesores: { asignaturas: 3, sesiones: 7 }, contradicciones: 1, total: 3 }, 'quedan: la optativa, guardar los profesores (1) y la incidencia de ANGLÉS (GRACIELA y ROSER)');
}

seccion('Cosas raras');
{
  eq(asignaturasDeImportacion([]), [], 'sin filas, ninguna asignatura');
  eq(asignaturasDeImportacion([null, 7, 'x', {}]), [], 'filas rotas: nada, sin romper');
  eq(pend({ filas: [] }).total, 0, 'sin filas, nada por decidir');
  const P = leer([['MATES', '', '', '', '']]);
  eq(resolverProfesores(P, 'asig:nada', 'cada'), P, 'una asignatura que no existe no cambia nada');
  eq(cambiarProfesorDeAsignatura(P, 'asig:nada', 'X').preparada, P, '…tampoco cambiar su profesor');
  const D = marcarFila(P, P.filas[0].id, { descartada: true });
  eq(asigs(D).length, 0, 'una sesión descartada no cuenta');
  ok(quitarProfesor(P, 'nada').filas.length === 1, 'C-101 sigue funcionando (quitar en una fila que no existe)');
}

console.log(`\n${fallos ? '✗' : '✓'} Asignaturas y profesores agrupados en la importación (C-102): ${n - fallos}/${n}`);
if (fallos) process.exit(1);
