// ---------------------------------------------------------------------------
// HORARIOS · DIAGNÓSTICO DE FECHAS DE INICIO Y FIN (R-3) Y DE EXCEPCIONES (P12 / R-1) — encargo de Josué del 2026-11-30.
//
// El diagnóstico de solo lectura (`src/lib/diagnosticoHorario.js`) clasifica, tal cual se guardaron, las fechas `desde` y
// `hasta` de cada horario (`clasificarFechaGuardada`) y señala las que la carga de hoy lee mal: sin forma de fecha
// (riesgo: «sin límite» y se pierden al guardar), imposibles (aviso), nulas (aviso) y rangos invertidos (aviso). Las
// vacías o ausentes son legítimas (las fechas son opcionales) y NO se señalan. P12 sigue con su id y su cuenta, y ahora
// dice qué hace la carga con cada una. Comprueba también que NO cambia lo que recibe y que no hay falsos positivos.
// Todos los datos son DE PRUEBA, construidos aquí.
// ---------------------------------------------------------------------------
import React from 'react';
import { renderToString } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  diagnosticoHorarios, clasificarFechaGuardada, CLASES_FECHA_GUARDADA,
} from '../src/lib/diagnosticoHorario.js';
import { DiagnosticoHorarios } from '../src/components/diagnosticoHorarioPanel.jsx';
import { normalizarHorarioObj, normalizarHorarioTop } from '../src/lib/horario.js';

let n = 0; let fallos = 0;
const ok = (c, m, d = '') => { n += 1; if (c) console.log(`  ✓ ${m}`); else { fallos += 1; console.log(`  ✗ ${m}${d ? ` — ${d}` : ''}`); } };
const seccion = (t) => console.log(`\n── ${t} ──`);
const HOY = '2026-11-30';
const congelar = (x) => { if (x && typeof x === 'object') { Object.values(x).forEach(congelar); Object.freeze(x); } return x; };
const texto = (h) => h.replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const H = (id, nombre, extra = {}) => ({ id, nombre, activo: true, archivado: false, columnas: [{ id: `${id}-c1`, dia: 1 }], filas: [], ...extra });
const ids = (d) => d.hallazgos.map((h) => h.id);
const hallazgo = (d, id) => d.hallazgos.find((h) => h.id === id);

seccion('1. La clasificación de una fecha guardada');
{
  const casos = [
    [undefined, 'ausente'], ['', 'vacia'], ['2026-09-15', 'valida'], ['2028-02-29', 'valida'],
    ['2026-13-40', 'imposible'], ['2026-02-30', 'imposible'], ['2027-02-29', 'imposible'], ['2026-00-10', 'imposible'],
    ['2027-1-5', 'mal_formada'], ['05/01/2027', 'mal_formada'], [' 2027-01-05', 'mal_formada'], ['2027-01-05T00:00', 'mal_formada'], ['mañana', 'mal_formada'],
    [null, 'nula'], [20270105, 'otro_tipo'], [{ dia: 5 }, 'otro_tipo'], [['2027-01-05'], 'otro_tipo'], [true, 'otro_tipo'],
  ];
  for (const [v, esperado] of casos) ok(clasificarFechaGuardada(v) === esperado, `${JSON.stringify(v) ?? 'undefined'} → ${esperado}`, clasificarFechaGuardada(v));
  ok(CLASES_FECHA_GUARDADA.length === 7 && casos.every(([v]) => CLASES_FECHA_GUARDADA.includes(clasificarFechaGuardada(v))), 'siete clases, y ninguna más');
  /* Dice lo que la carga de hoy hace: mal formada, nula y otro tipo pasan a vacía; imposible y válida se conservan. */
  const lee = (v) => normalizarHorarioObj({ id: 'h', hasta: v }).hasta;
  ok(['2027-1-5', null, 20270105].every((v) => lee(v) === '') && lee('2026-13-40') === '2026-13-40' && lee('2026-09-15') === '2026-09-15',
    'coincide con la carga de hoy: mal formada, nula y de otro tipo se leen vacías; imposible y válida se conservan');
}

seccion('2. Horarios bien configurados: ni un falso positivo');
{
  const bien = {
    horarios: [
      H('a', 'Con las dos fechas', { desde: '2026-09-15', hasta: '2027-06-23' }),
      H('b', 'Sin fechas, en blanco', { desde: '', hasta: '' }),
      H('c', 'Sin los campos'),
      H('d', 'Solo inicio', { desde: '2026-09-15', hasta: '' }),
      H('e', 'Desactivado sin fin', { activo: false, desde: '2026-01-10' }),
      H('f', 'Archivado', { activo: false, archivado: true, desde: '2025-09-15', hasta: '2026-06-20' }),
    ],
    bloques: [], actividades: [],
    excepciones: [{ id: 'x1', fecha: '2026-12-07', tipo: 'cancelado' }],
  };
  const d = diagnosticoHorarios(bien, { hoy: HOY });
  ok(!ids(d).some((x) => /^horarios_fecha|horarios_rango|excepciones_fecha/.test(x)), `ninguna fecha señalada (${ids(d).join(', ') || 'nada'})`);
  ok(d.recuentos.fechas.inicio.valida === 4 && d.recuentos.fechas.inicio.vacia === 1 && d.recuentos.fechas.inicio.ausente === 1
    && d.recuentos.fechas.fin.valida === 2 && d.recuentos.fechas.fin.vacia === 2 && d.recuentos.fechas.fin.ausente === 2,
  `los recuentos separan con fecha, en blanco y sin el campo (${JSON.stringify(d.recuentos.fechas)})`);
  ok(d.limitaciones.some((l) => /sin fecha de inicio o de fin es lo normal/.test(l)), 'y dice que no tener fecha es lo normal, y que no puede saber si se quería una');
  const sinHorarios = diagnosticoHorarios({ horarios: [], bloques: [] }, { hoy: HOY });
  ok(sinHorarios.recuentos.fechas.inicio.valida === 0 && !ids(sinHorarios).some((x) => /fecha/.test(x)), 'sin horarios: ceros, nada señalado');
  ok(diagnosticoHorarios({ horarios: 'texto' }, { hoy: HOY }).recuentos.fechas === null, 'si los horarios no se pueden leer, las fechas tampoco se cuentan (null, no 0)');
}

seccion('3. Las que se leen mal');
{
  const malo = {
    horarios: [
      H('a', 'Instituto secreto', { desde: '2026-09-15', hasta: '2026-13-40' }),
      H('b', 'Academia secreta', { hasta: '2027-1-5' }),
      H('c', 'Conservatorio secreto', { desde: null, activo: false }),
      H('d', 'Gimnasio secreto', { desde: 20270105, hasta: { dia: 5 }, archivado: true, activo: false }),
      H('e', 'Verano secreto', { desde: '2027-07-01', hasta: '2027-06-01' }),
      H('f', 'Bien', { desde: '', hasta: '' }),
    ],
    bloques: [], actividades: [], excepciones: [],
  };
  const antes = JSON.stringify(malo);
  const d = diagnosticoHorarios(congelar(malo), { hoy: HOY });
  ok(JSON.stringify(malo) === antes, '🛡 no cambia lo que recibe (congelado en profundidad, y el texto, igual)');
  const mal = hallazgo(d, 'horarios_fecha_mal_formada');
  ok(mal && mal.gravedad === 'riesgo' && mal.cantidad === 3, `sin forma de fecha (2027-1-5, un número, un objeto): RIESGO, 3 (${mal && mal.cantidad})`);
  ok(mal && /«2027-1-5»/.test(mal.detalle) && /un valor de tipo number/.test(mal.detalle) && /un objeto/.test(mal.detalle) && /sin límite/.test(mal.detalle) && /se pierde/.test(mal.detalle),
    '…dice cuáles, que se leen como «sin límite» y que se pierden al guardar');
  const imp = hallazgo(d, 'horarios_fecha_imposible');
  ok(imp && imp.gravedad === 'aviso' && imp.cantidad === 1 && /«2026-13-40»/.test(imp.detalle) && /fin del horario 1 de 6 \(activo\)/.test(imp.detalle), 'imposible (2026-13-40): AVISO, con el campo, la posición y el estado');
  const nula = hallazgo(d, 'horarios_fecha_nula');
  ok(nula && nula.gravedad === 'aviso' && nula.cantidad === 1 && /inicio del horario 3 de 6 \(desactivado\)/.test(nula.detalle), 'nula: AVISO, también en un desactivado');
  ok(/horario 4 de 6 \(archivado\)/.test(mal.detalle), '…y en un archivado');
  const inv = hallazgo(d, 'horarios_rango_invertido');
  ok(inv && inv.gravedad === 'aviso' && inv.cantidad === 1, 'termina antes de empezar: AVISO');
  ok(!d.hallazgos.some((h) => /secret/i.test(`${h.titulo} ${h.detalle}`)), '🛡 ningún nombre de horario en lo que enseña (solo posición y estado)');
  ok(d.recuentos.fechas.inicio.nula === 1 && d.recuentos.fechas.inicio.otro_tipo === 1 && d.recuentos.fechas.fin.mal_formada === 1 && d.recuentos.fechas.fin.otro_tipo === 1 && d.recuentos.fechas.fin.imposible === 1,
    'los recuentos, por clase');
  const orden = d.hallazgos.map((h) => h.gravedad);
  ok(orden.indexOf('aviso') === -1 || orden.lastIndexOf('riesgo') < orden.indexOf('aviso'), 'van ordenados: riesgos primero');
}

seccion('4. P12: excepciones con fecha inválida (R-1), con su id y su cuenta de siempre');
{
  const crudo = {
    horarios: [H('a', 'A')], bloques: [], actividades: [],
    excepciones: [
      { id: 'e1', fecha: '', tipo: 'cancelado' }, { id: 'e2', fecha: '2026-1-5', tipo: 'dia_libre' },
      { id: 'e3', fecha: null, tipo: 'anadido' }, { id: 'e4', fecha: '2026-13-40', tipo: 'cancelado' },
      { id: 'e5', fecha: '2026-12-07', tipo: 'cancelado' },
    ],
  };
  const antes = JSON.stringify(crudo);
  const d = diagnosticoHorarios(congelar(crudo), { hoy: HOY });
  ok(JSON.stringify(crudo) === antes, '🛡 no cambia lo que recibe');
  const p12 = hallazgo(d, 'excepciones_fecha_invalida');
  ok(p12 && p12.gravedad === 'riesgo' && p12.cantidad === 4, `misma id, misma gravedad, cuenta las 4 inválidas (${p12 && p12.cantidad})`);
  ok(p12 && /3 no tienen forma de fecha/.test(p12.detalle) && /pasan a la fecha del día en que se abre la aplicación/.test(p12.detalle), '…y dice que 3 pasan a hoy');
  ok(p12 && /1 tiene forma de fecha pero un día que no existe: no se aplica nunca/.test(p12.detalle), '…y que 1 no se aplica nunca (antes decía que todas pasaban a hoy, y no es así)');
  /* Lo que dice coincide con la carga de hoy. */
  const norm = normalizarHorarioTop(crudo).excepciones;
  ok(norm.filter((x) => ['e1', 'e2', 'e3'].includes(x.id)).every((x) => /^\d{4}-\d{2}-\d{2}$/.test(x.fecha) && x.fecha !== '2026-13-40') && norm.find((x) => x.id === 'e4').fecha === '2026-13-40',
    '(control: la carga muda a hoy las 3 sin forma y conserva la imposible)');
  ok(!hallazgo(diagnosticoHorarios({ horarios: [], excepciones: [{ id: 'x', fecha: '2026-12-07', tipo: 'cancelado' }] }, { hoy: HOY }), 'excepciones_fecha_invalida'), 'con fechas buenas, nada');
  const soloImp = hallazgo(diagnosticoHorarios({ horarios: [], excepciones: [{ id: 'x', fecha: '2026-02-30', tipo: 'cancelado' }] }, { hoy: HOY }), 'excepciones_fecha_invalida');
  ok(soloImp && !/pasa a la fecha/.test(soloImp.detalle) && /no se aplica nunca/.test(soloImp.detalle), 'solo imposibles: no dice que pasen a hoy');
}

seccion('5. El panel lo enseña');
{
  const d = diagnosticoHorarios({
    horarios: [H('a', 'Privado', { desde: '2026-09-15', hasta: '2027-1-5' }), H('b', 'Otro', {})], bloques: [], actividades: [],
    excepciones: [{ id: 'e', fecha: '', tipo: 'cancelado' }],
  }, { hoy: HOY });
  const t = texto(renderToString(<DiagnosticoHorarios diagnostico={d} />));
  ok(/Fecha de inicio 1 con fecha · 1 sin fecha/.test(t) && /Fecha de fin 0 con fecha · 1 sin fecha · 1 no válidas/.test(t), `la fila de cada fecha: con fecha, sin fecha y no válidas (${(t.match(/Fecha de (inicio|fin)[^·]*·[^·]*(·[^A-Z]*)?/g) || []).join(' | ')})`);
  ok(/Fechas de inicio o fin que no tienen forma de fecha/.test(t) && /Cambios de un día sin una fecha válida/.test(t), 'y los hallazgos, con su título');
  ok(!/Privado|Otro/.test(t), '🛡 sin nombres de horarios');
}

seccion('6. Solo lectura, en el código');
{
  const src = readFileSync(join(process.cwd(), 'src/lib/diagnosticoHorario.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  ok(!/supabase|saveData|guardarHorario|escritor|fetch\s*\(|localStorage|indexedDB/.test(src), '🛡 el diagnóstico no nombra nada que guarde ni que hable con la red');
  const panel = readFileSync(join(process.cwd(), 'src/components/diagnosticoHorarioPanel.jsx'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');
  ok(!/onCambiar|saveData|guardarHorario|guardarOperacion|snapshotAndSave|supabase|fetch\s*\(/.test(panel) && /export function DiagnosticoHorariosEntrada\(\{ crudo, asignaturas = null, cargaFallida = false, hoy, accent \}\)/.test(panel),
    '🛡 el panel tampoco: no recibe con qué guardar (solo lo crudo, las asignaturas y la fecha)');
  const app = readFileSync(join(process.cwd(), 'src/App.jsx'), 'utf8');
  ok(/setHorarioCrudo\(hor\)/.test(app), 'mira lo crudo que la aplicación YA cargó (`horarioCrudo`), sin ninguna lectura nueva');
}

console.log(`\n${fallos === 0 ? '✅' : '❌'} ${n} comprobaciones, ${fallos} fallos`);
console.log(`${n - fallos}/${n} comprobaciones`);
if (fallos) process.exit(1);
