// scripts/test-decisiones-importacion.mjs — C-101 (Josué, 2026-12-10): en la revisión de una importación, una decisión
// que plantean varias sesiones (la misma optativa, la misma asignatura con su profesor) se pregunta UNA vez y la
// respuesta vale para todas; cada sesión sigue siendo su clase (día, horas, notas, sus otras dudas). Decisiones
// distintas (otras opciones, otro profesor, una fila corregida a mano) se preguntan por separado. Datos DE PRUEBA.
//
//   node --import ./scripts/resolver-vite.mjs scripts/test-decisiones-importacion.mjs
import {
  tablaDeTexto, interpretarCeldas, prepararImportacion, revisarImportacion, incorporarImportacion, elegirOpcion,
  confirmarProfesor, quitarProfesor, corregirFila, marcarFila, profesorPropuesto, preguntasCompartidas, claveDeOpciones,
  claveDeProfesor, sigueLaCelda, TEXTOS_OPCIONES,
} from '../src/lib/importacionHorario.js';
import { abrirBorrador, deshacerEnBorrador, rehacerEnBorrador } from '../src/lib/borradorHorario.js';

let n = 0; let fallos = 0;
const ok = (c, m, d = '') => { n += 1; if (c) console.log(`  ✓ ${m}`); else { fallos += 1; console.log(`  ✗ ${m}${d ? ` — ${d}` : ''}`); } };
const eq = (a, b, m) => { const A = JSON.stringify(a); const B = JSON.stringify(b); ok(A === B, m, A === B ? '' : `esperado ${B}, salió ${A}`); };
const seccion = (t) => console.log(`\n── ${t} ──`);
const HOY = '2026-11-30';
const opc = { hoy: HOY };

const GRECO = 'GREC (KARINA) / ECONOMIA (LOLES)';
const OCERG = 'ECONOMIA (LOLES) / GREC (KARINA)'; // las mismas opciones, en otro orden
const MLG = 'MATES (PAULA) / LLATÍ (GRACIELA)';
const MLR = 'MATES (PAULA) / LLATÍ (ROSER)'; // mismos nombres de asignatura, otra profesora: otra optativa
const GRFR = 'GREC (KARINA) / FRANCÉS (CRISTINA)'; // GREC con otras opciones: otra pregunta
const TABLA = [
  ['Hora', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'],
  ['08:00-09:00', GRECO, 'ANGLÉS (GRACIELA)', GRECO, MLG, OCERG],
  ['09:00-10:00', 'ANGLÉS (GRACIELA)', GRECO, 'ANGLÉS (GRACIELA)', 'ANGLÉS (GRACIELA)', 'ANGLÉS (GRACIELA)'],
  ['10:00-11:00', 'FILOSOFIA (JOSE T)', MLG, 'ANGLÉS (ROSER)', GRFR, MLR],
  ['11:00-12:00', 'HISTÒRIA (BORJA)', 'HISTÒRIA (BORJA)', 'HISTÒRIA (BORJA)', 'HISTÒRIA (BORJA)', ''],
].map((r) => r.join('\t')).join('\n');

const col = (p) => [1, 2, 3, 4, 5].map((dia) => ({ id: `${p}${dia}`, dia, posicion: dia - 1 }));
const BASE = () => ({
  version: 1, testigo: { revision: 'r-1', base: 'r-0' },
  horarios: [{ id: 'ver', nombre: 'Curso', activo: false, archivado: false, columnas: col('v'), filas: [] }],
  actividades: [], bloques: [], excepciones: [], completadas: [],
});
const abrir = (e) => { const r = abrirBorrador(e, 'ver', opc); if (!r.ok) throw new Error(r.motivo); return r.borrador; };
const leer = (ajustar = (fs) => fs) => prepararImportacion(ajustar(interpretarCeldas(tablaDeTexto(TABLA)).filas));
const de = (prep, nombre) => prep.filas.filter((f) => f.celda && f.celda.original.replace(/\s+/g, ' ') === nombre);
const cuando = (f) => `${f.dia}-${f.inicio}-${f.fin}`;
/* Las preguntas, una por decisión: `[{ tipo, ids }]`, sin repetir grupos. */
const preguntas = (filas) => { const vistos = new Map(); for (const gs of preguntasCompartidas(filas).values()) for (const g of gs) if (!g.resuelta) vistos.set(g.clave, g); return [...vistos.values()]; };
const grupoDe = (filas, f, tipo, resuelta = false) => (preguntasCompartidas(filas).get(f.id) || []).find((g) => g.tipo === tipo && g.resuelta === resuelta) || null;

seccion('0. Lo leído: 19 sesiones, cada una su fila');
const P0 = leer();
{
  eq(P0.filas.length, 19, '19 celdas con algo → 19 filas (ninguna se junta al leer)');
  eq([de(P0, GRECO).length + de(P0, OCERG).length, de(P0, 'ANGLÉS (GRACIELA)').length, de(P0, 'HISTÒRIA (BORJA)').length, de(P0, MLG).length], [4, 5, 4, 2],
    'GREC/ECONOMIA en 4 sesiones (una con las opciones en otro orden), ANGLÉS (GRACIELA) en 5, HISTÒRIA en 4, MATES/LLATÍ (GRACIELA) en 2');
  ok(profesorPropuesto(de(P0, 'ANGLÉS (ROSER)')[0]) && profesorPropuesto(de(P0, 'FILOSOFIA (JOSE T)')[0]), 'ROSER y JOSE T se proponen como profesor/a');
}

seccion('1. Una pregunta por decisión, no por sesión');
{
  const ps = preguntas(P0.filas);
  const opciones = ps.filter((g) => g.tipo === 'opciones'); const profesor = ps.filter((g) => g.tipo === 'profesor');
  eq(opciones.map((g) => g.ids.length).sort(), [1, 1, 2, 4], 'optativas: 4 preguntas (GREC/ECONOMIA ×4, MATES/LLATÍ de GRACIELA ×2, la de ROSER ×1, GREC/FRANCÉS ×1), no 8');
  eq(profesor.map((g) => g.ids.length).sort(), [1, 1, 4, 5], 'profesores: 4 preguntas (ANGLÉS GRACIELA ×5, HISTÒRIA ×4, FILOSOFIA ×1, ANGLÉS ROSER ×1), no 11');
  const fil = de(P0, 'FILOSOFIA (JOSE T)')[0];
  ok(grupoDe(P0.filas, fil, 'profesor').ids.length === 1 && grupoDe(P0.filas, fil, 'profesor').principal === fil.id, 'una asignatura con UNA sesión: una pregunta, en esa sesión');
  const his = de(P0, 'HISTÒRIA (BORJA)');
  const gh = grupoDe(P0.filas, his[0], 'profesor');
  ok(gh.ids.length === 4 && his.every((f) => grupoDe(P0.filas, f, 'profesor').clave === gh.clave) && gh.principal === his[0].id, 'una asignatura con CUATRO sesiones: una pregunta (en la primera), las cuatro en el mismo grupo');
  const ang = de(P0, 'ANGLÉS (GRACIELA)');
  ok(grupoDe(P0.filas, ang[0], 'profesor').ids.length === 5 && new Set(ang.map((f) => grupoDe(P0.filas, f, 'profesor').clave)).size === 1, 'una asignatura con CINCO sesiones: una pregunta');
  const tres = [ang[0], his[0], fil].map((f) => claveDeProfesor(f));
  ok(new Set(tres).size === 3, 'tres asignaturas distintas: tres decisiones independientes');
  const gre = [...de(P0, GRECO), ...de(P0, OCERG)];
  ok(new Set(gre.map(claveDeOpciones)).size === 1 && grupoDe(P0.filas, gre[0], 'opciones').ids.length === 4, 'GREC/ECONOMIA: una pregunta para sus cuatro sesiones, también la que trae las opciones en otro orden');
}

seccion('2. Lo que NO es la misma pregunta');
{
  ok(claveDeProfesor(de(P0, 'ANGLÉS (GRACIELA)')[0]) !== claveDeProfesor(de(P0, 'ANGLÉS (ROSER)')[0]), '🚨 ANGLÉS con GRACIELA y ANGLÉS con ROSER: mismo nombre, otra identidad → dos preguntas');
  ok(claveDeOpciones(de(P0, MLG)[0]) !== claveDeOpciones(de(P0, MLR)[0]), '🚨 MATES/LLATÍ con otra profesora de LLATÍ: otra optativa → otra pregunta');
  ok(claveDeOpciones(de(P0, GRECO)[0]) !== claveDeOpciones(de(P0, GRFR)[0]), '🚨 GREC con otras opciones (FRANCÉS en vez de ECONOMIA): otra pregunta');
  const acento = prepararImportacion(interpretarCeldas(tablaDeTexto(['Hora\tLunes\tMartes', '08:00-09:00\tINFORMÁTICA (DAVID)\tINFORMÀTICA (DAVID)'].join('\n'))).filas);
  /* 🔄 C-101 opción A (Josué, 2026-12-10): antes, otro acento era otra pregunta. Ahora, si el motor marcó la palabra como
     escrita de varias formas en el documento (duda «acentos»), es la misma pregunta; cada sesión conserva su texto y su
     aviso. Lo que no es solo un acento sigue aparte (sección 2 bis). */
  ok(claveDeProfesor(acento.filas[0]) === claveDeProfesor(acento.filas[1]) && acento.filas.every((f) => f.dudosos.includes('acentos')),
    '🔄 el mismo nombre con otro acento, marcado por el motor («acentos»): la misma pregunta');
  const grupo = prepararImportacion(interpretarCeldas(tablaDeTexto(['Hora\tLunes\tMartes', '08:00-09:00\tMATES (GRUPO 1) / FÍSICA (GRUPO 1)\tMATES (GRUPO 2) / FÍSICA (GRUPO 2)'].join('\n'))).filas);
  ok(claveDeOpciones(grupo.filas[0]) && claveDeOpciones(grupo.filas[0]) !== claveDeOpciones(grupo.filas[1]), 'otro grupo entre paréntesis: otra pregunta');
  /* La clave del profesor lleva la celda entera de la opción (su texto y sus paréntesis en orden), no solo la asignatura:
     con la misma asignatura, el mismo profesor y el mismo nombre resultante, una celda leída de otra forma es otra
     pregunta. (Mutación M4: cambiar la firma de la opción por la asignatura juntaba estas.) */
  const profe = (a, b) => prepararImportacion(interpretarCeldas(tablaDeTexto(['Hora\tLunes\tMartes', `08:00-09:00\t${a}\t${b}`].join('\n'))).filas).filas;
  for (const [a, b, que] of [
    ['ANGLÉS (GRACIELA) (GRUP A)', 'ANGLÉS (GRUP A) (GRACIELA)', 'los paréntesis en otro orden'],
    ['ANGLÉS (GRACIELA)', 'ANGLÉS (GRACIELA', 'un paréntesis sin cerrar (el OCR perdió uno)'],
    ['ANGLÉS (GRACIELA)', 'ANGLÉS(GRACIELA)', 'sin el espacio antes del paréntesis'],
  ]) {
    const [x, y] = profe(a, b);
    ok(claveDeProfesor(x) && claveDeProfesor(y) && claveDeProfesor(x) !== claveDeProfesor(y), `🚨 mismo profesor y misma asignatura, pero ${que}: otra pregunta`);
    const r = confirmarProfesor({ filas: [x, y] }, x.id);
    ok(r.filas[0].persona === 'GRACIELA' && r.filas[1].persona === '' && r.filas[1].nombre === y.nombre, `…confirmar una no toca la otra (${que})`);
  }
  const [x, y] = profe('ANGLÉS (GRACIELA)', 'ANGLÉS  (GRACIELA)');
  ok(claveDeProfesor(x) === claveDeProfesor(y), 'solo un espacio de más: la misma pregunta (los espacios no cuentan)');
}

seccion('2 bis. Variantes de acentos (opción A de Josué): el OPT4 del horario real');
{
  /* Lo que leyó el OCR del horario real 1HCS: el lunes «INFORMÀTICA» (grave) y las otras tres «INFORMÁTICA» (agudo). */
  const OPT4 = (inf) => `FRANCÉS (CRISTINA) / ${inf} (DAVID) / TECNO.INDUSTR (ADELA) / LITERAT.UNIV (GONZALO)`;
  const leerOpt4 = (lun = 'INFORMÀTICA', resto = 'INFORMÁTICA') => prepararImportacion(interpretarCeldas(tablaDeTexto([
    'Hora\tLunes\tMartes\tMiércoles\tJueves\tViernes',
    `08:00-08:55\t${OPT4(lun)}\tANGLÉS (GRACIELA)\tANGLÉS (GRACIELA)\tANGLÉS (GRACIELA)\tANGLÉS (GRACIELA)`,
    `08:55-09:50\tHISTÒRIA (BORJA)\t${OPT4(resto)}\tHISTÒRIA (BORJA)\tHISTÒRIA (BORJA)\t${OPT4(resto)}`,
    `10:10-11:05\tHISTÒRIA (BORJA)\tHISTÒRIA (BORJA)\t${OPT4(resto)}\tHISTÒRIA (BORJA)\tHISTÒRIA (BORJA)`,
  ].join('\n'))).filas);
  const P = leerOpt4();
  const opt = P.filas.filter((f) => /FRANCÉS/.test(f.nombre));
  const lun = opt.find((f) => f.dia === 1);
  const orig = new Map(opt.map((f) => [f.id, f.nombre]));
  ok(opt.length === 4 && lun.nombre === OPT4('INFORMÀTICA') && opt.filter((f) => f.nombre === OPT4('INFORMÁTICA')).length === 3, 'OPT4: cuatro sesiones, el lunes leído con «À» y las otras tres con «Á»');
  ok(opt.every((f) => f.dudosos.filter((m) => m === 'acentos').length === 1), 'las cuatro, con UN aviso de revisar el nombre («acentos»), ni más ni menos');
  ok(new Set(opt.map(claveDeOpciones)).size === 1, '🚨 OPT4: la misma pregunta en las cuatro sesiones');
  const g = preguntas(P.filas).filter((x) => x.tipo === 'opciones');
  ok(g.length === 1 && g[0].ids.length === 4, `🚨 OPT4: UNA pregunta para las cuatro (no dos) (${JSON.stringify(g.map((x) => x.ids.length))})`);
  ok(opt.every((f) => f.nombre === orig.get(f.id)), 'leer no corrige ni normaliza el texto: cada sesión, el suyo');
  /* Elegir INFORMÁTICA en la fila donde se pregunta: vale para las cuatro, y el lunes conserva su «INFORMÀTICA». */
  const host = P.filas.find((f) => f.id === g[0].principal);
  const kInf = host.celda.opciones.findIndex((o) => /^INFORM/.test(o.texto));
  const R = elegirOpcion(P, host.id, kInf);
  const ro = R.filas.filter((f) => orig.has(f.id));
  ok(ro.every((f) => /^INFORM.TICA \(DAVID\)$/.test(f.nombre) && Number.isInteger(f.opcion)), '🚨 elegida una vez, las cuatro sesiones quedan con INFORMÁTICA', JSON.stringify(ro.map((f) => f.nombre)));
  ok(ro.find((f) => f.id === lun.id).nombre === 'INFORMÀTICA (DAVID)' && ro.filter((f) => f.nombre === 'INFORMÁTICA (DAVID)').length === 3, '🚨 …cada una con SU texto leído (el lunes, «INFORMÀTICA»): nada se corrige solo');
  ok(ro.every((f) => f.dudosos.filter((m) => m === 'acentos').length === 1 && !f.revisada), '…y con su aviso de revisar el nombre, una vez, hasta que se revise');
  const rv = revisarImportacion(BASE(), abrir(BASE()), R, opc);
  ok(ro.every((f) => rv.filas.find((x) => x.id === f.id).estado === 'por_revisar'), '…por eso siguen «por revisar»');
  ok(ro.every((f) => f.notas.includes('FRANCÉS (CRISTINA)') && f.notas.includes('TECNO.INDUSTR (ADELA)')), '…con las otras opciones en sus notas');
  ok(!preguntas(R.filas).some((x) => x.tipo === 'opciones'), '…y no se vuelve a preguntar');
  /* El profesor de esa opción: también una pregunta para las cuatro. */
  const gp = preguntas(R.filas).filter((x) => x.tipo === 'profesor' && x.ids.some((id) => orig.has(id)));
  ok(gp.length === 1 && gp[0].ids.length === 4, `su profesor (DAVID): una pregunta para las cuatro (${JSON.stringify(gp.map((x) => x.ids.length))})`);
  const C = confirmarProfesor(R, gp[0].ids[3]);
  const co = C.filas.filter((f) => orig.has(f.id));
  ok(co.every((f) => f.persona === 'DAVID') && co.find((f) => f.id === lun.id).nombre === 'INFORMÀTICA' && co.filter((f) => f.nombre === 'INFORMÁTICA').length === 3,
    '🚨 confirmado una vez: DAVID en las cuatro, y cada nombre, el suyo sin el paréntesis');
  const Q = quitarProfesor(C, lun.id);
  ok(Q.filas.filter((f) => orig.has(f.id)).every((f) => f.persona === '' && /\(DAVID\)$/.test(f.nombre)), '«Quitar» en una: las cuatro vuelven a como venían');
  /* Elegir FRANCÉS: las cuatro iguales; las notas del lunes guardan su «INFORMÀTICA». */
  const F = elegirOpcion(P, lun.id, 0);
  const fo = F.filas.filter((f) => orig.has(f.id));
  ok(fo.every((f) => f.nombre === 'FRANCÉS (CRISTINA)'), 'elegida FRANCÉS desde la sesión del lunes: las cuatro con FRANCÉS');
  ok(fo.find((f) => f.id === lun.id).notas.includes('INFORMÀTICA (DAVID)') && fo.filter((f) => f.notas.includes('INFORMÁTICA (DAVID)')).length === 3, '…y en las notas, cada una su texto leído');
  /* Lo que NO es solo un acento: aparte. */
  const aparte = (lunes, resto, que) => {
    const X = leerOpt4(lunes, resto);
    const xs = X.filas.filter((f) => /FRANCÉS/.test(f.nombre));
    const n = preguntas(X.filas).filter((x) => x.tipo === 'opciones').length;
    ok(xs.length === 4 && n === 2, `🚨 ${que}: dos preguntas (${n})`);
  };
  aparte('INFORMATIKA', 'INFORMÁTICA', 'otra letra («INFORMATIKA»), no un acento');
  aparte('INFORMÀTIC', 'INFORMÁTICA', 'una letra de menos («INFORMÀTIC»)');
  aparte('ROBÒTICA', 'INFORMÁTICA', 'otra asignatura («ROBÒTICA»)');
  aparte('INFORMÀTICA APLICADA', 'INFORMÁTICA', 'una palabra de más («INFORMÀTICA APLICADA»)');
  const profeDistinto = prepararImportacion(interpretarCeldas(tablaDeTexto([
    'Hora\tLunes\tMartes',
    '08:00-08:55\tFRANCÉS (CRISTINA) / INFORMÁTICA (JOSÉ)\tFRANCÉS (CRISTINA) / INFORMÁTICA (JOSÈ)',
  ].join('\n'))).filas);
  ok(profeDistinto.filas.every((f) => f.dudosos.includes('acentos')) && preguntas(profeDistinto.filas).filter((x) => x.tipo === 'opciones').length === 2,
    '🚨 un acento distinto en el PROFESOR (dentro del paréntesis): dos preguntas, aunque el motor lo marque');
  const sinMarca = leerOpt4().filas.filter((f) => /FRANCÉS/.test(f.nombre)).map((f) => ({ ...f, formas: [] }));
  ok(new Set(sinMarca.map(claveDeOpciones)).size === 2, 'sin la marca del motor (`formas`), otro acento vuelve a ser otra pregunta: solo cuenta lo que él ha identificado');
  const otraMarca = leerOpt4().filas.filter((f) => /FRANCÉS/.test(f.nombre)).map((f) => ({ ...f, formas: ['HISTÒRIA', 'HISTORIA'] }));
  ok(new Set(otraMarca.map(claveDeOpciones)).size === 2, '…ni si el motor marcó OTRA palabra: solo se comparan sin acentos las palabras marcadas');
}

seccion('3. Contestar una vez: vale para todas sus sesiones, y no se vuelve a preguntar');
let P1;
{
  const gre = [...de(P0, GRECO), ...de(P0, OCERG)];
  const host = grupoDe(P0.filas, gre[0], 'opciones').principal;
  const k = P0.filas.find((f) => f.id === host).celda.opciones.findIndex((o) => o.texto === 'GREC (KARINA)');
  P1 = elegirOpcion(P0, host, k);
  const ahora = P1.filas.filter((f) => gre.some((g) => g.id === f.id));
  ok(ahora.length === 4 && ahora.every((f) => f.nombre === 'GREC (KARINA)' && f.celda.opciones[f.opcion].texto === 'GREC (KARINA)'), '🚨 las cuatro sesiones quedan con GREC (también la que lo tenía en segundo lugar)', JSON.stringify(ahora.map((f) => [f.nombre, f.opcion])));
  ok(ahora.every((f) => f.notas === `${TEXTOS_OPCIONES.notas}ECONOMIA (LOLES)`), '…cada una con la otra opción en sus notas');
  eq(ahora.map(cuando).sort(), gre.map(cuando).sort(), '…cada una en su día y su hora: ninguna se junta ni se mueve');
  ok(ahora.every((f) => !f.dudosos.includes('alternativas') && f.revisada), '…y ninguna sigue «por revisar» por las opciones');
  ok(!preguntas(P1.filas).some((g) => g.tipo === 'opciones' && g.ids.some((id) => gre.some((x) => x.id === id))), '🚨 resuelta: esa pregunta ya no se hace en ninguna sesión');
  const gr = grupoDe(P1.filas, ahora[2], 'opciones', true);
  ok(gr && gr.ids.length === 4 && ahora.every((f) => grupoDe(P1.filas, f, 'opciones', true).principal === gr.principal), 'contestada, se puede cambiar, también una sola vez: las cuatro en un grupo «resuelta», con una fila donde se cambia');
  const otras = P1.filas.filter((f) => !gre.some((g) => g.id === f.id));
  eq(otras, P0.filas.filter((f) => !gre.some((g) => g.id === f.id)), 'las demás filas, idénticas (MATES/LLATÍ, GREC/FRANCÉS… sin tocar)');
  const gk = grupoDe(P1.filas, ahora[0], 'profesor');
  ok(gk && gk.ids.length === 4, 'ahora sale UNA pregunta por su profesora (KARINA), para las cuatro');
  const P2 = confirmarProfesor(P1, gk.ids[2]);
  const conf = P2.filas.filter((f) => gk.ids.includes(f.id));
  ok(conf.every((f) => f.persona === 'KARINA' && f.nombre === 'GREC'), 'confirmada en cualquiera de ellas, vale para las cuatro');
  ok(!preguntas(P2.filas).some((g) => g.tipo === 'profesor' && g.ids.some((id) => gk.ids.includes(id))), '…y no se vuelve a preguntar');
  ok(grupoDe(P2.filas, conf[1], 'profesor', true)?.ids.length === 4, '…y «Quitar» también es uno para las cuatro (grupo resuelto)');
  const ang = de(P2, 'ANGLÉS (GRACIELA)');
  const P3 = confirmarProfesor(P2, ang[3].id);
  ok(P3.filas.filter((f) => ang.some((a) => a.id === f.id)).every((f) => f.persona === 'GRACIELA' && f.nombre === 'ANGLÉS'), 'ANGLÉS: confirmar GRACIELA una vez → las cinco');
  const roser = P3.filas.find((f) => f.id === de(P0, 'ANGLÉS (ROSER)')[0].id);
  ok(!roser.persona && roser.nombre === 'ANGLÉS (ROSER)', '🚨 …ANGLÉS (ROSER) no se toca: su pregunta sigue siendo suya');
  const llati = P3.filas.filter((f) => de(P0, MLG).some((x) => x.id === f.id));
  ok(llati.every((f) => f.opcion === null && !f.persona), '🚨 …ni las optativas donde GRACIELA da LLATÍ');
}

seccion('4. Cambiar o quitar una respuesta: ninguna sesión queda a medias');
{
  const gre = [...de(P0, GRECO), ...de(P0, OCERG)].map((f) => f.id);
  const conProf = confirmarProfesor(P1, gre[0]);
  const host = gre[1];
  const k = conProf.filas.find((f) => f.id === host).celda.opciones.findIndex((o) => o.texto === 'ECONOMIA (LOLES)');
  const cambiada = elegirOpcion(conProf, host, k);
  const fs = cambiada.filas.filter((f) => gre.includes(f.id));
  ok(fs.every((f) => f.nombre === 'ECONOMIA (LOLES)' && f.persona === '' && f.notas === `${TEXTOS_OPCIONES.notas}GREC (KARINA)`), '🚨 otra opción: las cuatro pasan a ECONOMIA, sin el profesor de la anterior y con la otra en sus notas', JSON.stringify(fs.map((f) => [f.nombre, f.persona])));
  const conf = confirmarProfesor(cambiada, gre[3]);
  ok(conf.filas.filter((f) => gre.includes(f.id)).every((f) => f.persona === 'LOLES' && f.nombre === 'ECONOMIA'), '…y su profesora se confirma una vez para las cuatro');
  const quitada = quitarProfesor(conf, gre[0]);
  ok(quitada.filas.filter((f) => gre.includes(f.id)).every((f) => f.persona === '' && f.nombre === 'ECONOMIA (LOLES)'), '«Quitar» en una: las cuatro vuelven a como venían (ninguna se queda con la respuesta vieja)');
  ok(grupoDe(quitada.filas, quitada.filas.find((f) => f.id === gre[0]), 'profesor').ids.length === 4, '…y la pregunta vuelve, una sola vez');
}

seccion('5. Lo propio de cada sesión sigue siendo suyo');
{
  const gre = [...de(P0, GRECO), ...de(P0, OCERG)];
  /* Una sesión con una duda suya (la hora), otra corregida a mano y otra descartada. */
  const conDuda = leer((fs) => fs.map((f) => (f.dia === 3 && f.inicio === '08:00' ? { ...f, dudosos: [...f.dudosos, 'hora'] } : f)));
  const gd = [...de(conDuda, GRECO), ...de(conDuda, OCERG)];
  let p = corregirFila(conDuda, gd[2].id, { nombre: 'GREC (KARINA) grupo B' });
  p = marcarFila(p, gd[3].id, { descartada: true });
  ok(!sigueLaCelda(p.filas.find((f) => f.id === gd[2].id)) && claveDeOpciones(p.filas.find((f) => f.id === gd[2].id)) === null, 'la sesión corregida a mano sale del grupo');
  const g = grupoDe(p.filas, p.filas.find((f) => f.id === gd[0].id), 'opciones');
  ok(g.ids.length === 2 && !g.ids.includes(gd[2].id) && !g.ids.includes(gd[3].id), '…y la pregunta compartida es de las dos que quedan (la descartada no pregunta)', JSON.stringify(g.ids));
  ok((preguntasCompartidas(p.filas).get(gd[2].id) || []).some((x) => x.tipo === 'opciones' && x.ids.length === 1), '…la corregida pregunta lo suyo, sola');
  const k = p.filas.find((f) => f.id === g.principal).celda.opciones.findIndex((o) => o.texto === 'GREC (KARINA)');
  const r = elegirOpcion(p, g.principal, k);
  const por = (id) => r.filas.find((f) => f.id === id);
  ok(por(gd[2].id).nombre === 'GREC (KARINA) grupo B' && por(gd[2].id).opcion === null, '🚨 la respuesta compartida no pisa la sesión corregida a mano');
  const mie = r.filas.find((f) => f.dia === 3 && f.inicio === '08:00');
  ok(mie.nombre === 'GREC (KARINA)' && mie.dudosos.includes('hora') && !mie.revisada, '🚨 la sesión con una duda suya (la hora) recibe la respuesta, pero sigue por revisar por su hora');
  const rv = revisarImportacion(BASE(), abrir(BASE()), r, opc);
  ok(rv.filas.find((f) => f.id === mie.id).estado === 'por_revisar' && rv.filas.find((f) => f.id === gd[0].id).estado === 'lista', '…las demás quedan listas');
  ok(por(gd[3].id).descartada, 'la descartada sigue descartada');
  const res = grupoDe(r.filas, por(gd[0].id), 'opciones', true);
  ok(res && res.ids.length === 2 && !res.ids.includes(gd[2].id) && !res.ids.includes(gd[3].id), '…y lo contestado se agrupa sin la corregida ni la descartada', JSON.stringify(res));
  ok(r.filas.length === 19 && gre.length === 4, 'ninguna fila se pierde ni se junta');
}

seccion('6. Importación completa: todas las sesiones, cada una su clase');
{
  let p = P0; let respuestas = 0;
  for (const g of preguntas(p.filas).filter((x) => x.tipo === 'opciones')) { p = elegirOpcion(p, g.principal, 0); respuestas += 1; }
  for (const g of preguntas(p.filas).filter((x) => x.tipo === 'profesor')) { p = confirmarProfesor(p, g.principal); respuestas += 1; }
  ok(preguntas(p.filas).length === 0 && respuestas === 10, `con ${respuestas} respuestas (4 optativas y 6 profesores; antes, 8 + 19) no queda ninguna pregunta`);
  const e = BASE(); const b = abrir(e);
  const rv = revisarImportacion(e, b, p, opc);
  eq(rv.cuenta, { lista: 19, por_revisar: 0, rechazada: 0, descartada: 0 }, 'las 19 sesiones, listas');
  const inc = incorporarImportacion(e, b, p, opc);
  
  ok(!inc.error && inc.incorporadas.length === 19, '🚨 las 19 entran en el borrador', inc.error || String(inc.incorporadas.length));
  const bs = inc.borrador.estado.bloques;
  const dia = (x) => inc.borrador.estado.horarios[0].columnas.find((c) => c.id === x.columnaId).dia;
  eq(bs.length, 19, 'un bloque por sesión: ni uno menos ni juntado');
  eq(bs.map((x) => `${dia(x)}-${x.inicio}-${x.fin}`).sort(), P0.filas.map(cuando).sort(), '…cada uno en el día y la hora de su sesión (y con su duración)');
  const act = (x) => inc.borrador.estado.actividades.find((a) => a.id === x.actividadId);
  const grecTodas = bs.filter((x) => act(x).nombre === 'GREC');
  const grec = grecTodas.filter((x) => x.notas === `${TEXTOS_OPCIONES.notas}ECONOMIA (LOLES)`);
  ok(grec.length === 4 && act(grec[0]).persona === 'KARINA', 'GREC/ECONOMIA: cuatro clases de GREC, con la otra opción en sus notas y su profesora');
  ok(grecTodas.length === 5 && grecTodas.filter((x) => x.notas === `${TEXTOS_OPCIONES.notas}FRANCÉS (CRISTINA)`).length === 1, '…y la de GREC/FRANCÉS, que se contestó aparte, es la quinta, con SUS notas');
  ok(new Set(grec.map((x) => x.actividadId)).size === 1 && bs.filter((x) => act(x).nombre === 'ANGLÉS').length === 6, 'una actividad por asignatura, una clase por sesión (ANGLÉS: las 5 de GRACIELA y la de ROSER)');
  const anglesProf = [...new Set(bs.filter((x) => act(x).nombre === 'ANGLÉS').map((x) => act(x).persona))];
  ok(anglesProf.length === 1, 'nota: dos ANGLÉS con profesores distintos van a la MISMA actividad ANGLÉS (así funciona ya la importación: la actividad es la asignatura, y su profesor no se pisa); las preguntas, en cambio, han sido dos', JSON.stringify(anglesProf));
  const atras = deshacerEnBorrador(inc.borrador);
  ok(atras.aplicado && atras.borrador.estado.bloques.length === 0 && atras.borrador.estado.actividades.length === 0, '🚨 Deshacer quita la importación entera: ninguna sesión a medias');
  ok(rehacerEnBorrador(atras.borrador).borrador.estado.bloques.length === 19, '…y Rehacer la vuelve a poner entera');
}

seccion('7. Cosas raras');
{
  eq([...preguntasCompartidas().entries()], [], 'sin filas, ninguna pregunta');
  eq([...preguntasCompartidas([null, 3, {}, { id: 'x' }]).entries()], [], 'filas rotas: nada, sin romper');
  ok(elegirOpcion(P0, 'nada', 0).filas.every((f, i) => f === P0.filas[i]) && elegirOpcion(P0, P0.filas[0].id, 99).filas.every((f, i) => f === P0.filas[i]), 'una fila o una opción que no existen no cambian nada');
  ok(confirmarProfesor(P0, 'nada').filas.every((f, i) => f === P0.filas[i]) && quitarProfesor(P0, 'nada').filas.every((f, i) => f === P0.filas[i]), '…tampoco confirmar o quitar en una fila que no existe');
  ok(claveDeOpciones(null) === null && claveDeProfesor({}) === null && sigueLaCelda(undefined) === false, 'las claves de algo que no es una fila: null');
}

console.log(fallos ? `\n✗ ${fallos} fallos (${n} comprobaciones)` : `\n✓ Una pregunta por decisión en la importación (C-101): ${n}/${n}`);
process.exit(fallos ? 1 : 0);
