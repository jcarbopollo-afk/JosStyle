// ============================================================================
// ESTUDIOS — rediseño de Exámenes (2026-12-09)
//
// Josué: consultar un examen debe ser UNA interacción. Su tarjeta, cerrada, dice
// solo el nombre, la fecha debajo y los días que faltan a la derecha; al pulsarla
// se abre EN SU SITIO (crece hacia abajo y gana anchura) con todo lo que guarda,
// sin llevar a Área › Asignatura › Exámenes. Y el Home ya no esconde exámenes:
// empieza por los primeros y «Ver más» trae los siguientes hasta el último.
// Lo que se comprueba:
//
//   1. El Home: sin el tope escondido de 50, «Ver más» de 5 en 5, en orden, sin
//      duplicados ni pérdidas, con exámenes de todas las áreas.
//   2. La cuenta de la derecha (local, nunca el año siguiente) y la fecha.
//   3. Lo que se abre: cada campo que un examen puede guardar tiene su sitio, y
//      un campo vacío no deja una fila hueca.
//   4. La vista, cableada (leyendo el código): la tarjeta y sus piezas de motion.
// ============================================================================

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  panelDelHome, PASO_VER_MAS, MAX_EN_HOME, cuentaDeExamen, fechaDeExamen, detallesDeExamen, CAMPOS_DE_EXAMEN,
} from '../src/lib/cierreEstudios.js';
import { normalizarExamen, formularioDeExamen } from '../src/lib/fechasAcademicas.js';

let n = 0; let fallos = 0;
const ok = (c, m) => { n += 1; if (c) console.log(`  ✓ ${m}`); else { fallos += 1; console.log(`  ✗ ${m}`); } };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), `${m} — esperado ${JSON.stringify(b)}, salió ${JSON.stringify(a)}`);

const RAIZ = join(fileURLToPath(import.meta.url), '..', '..');
const leer = (r) => readFileSync(join(RAIZ, r), 'utf8');
const sinComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/^\s*\/\/.*$/gm, '');

const HOY = '2026-12-09';
const dia = (n) => { const d = new Date(`${HOY}T00:00:00`); d.setDate(d.getDate() + n); return d.toLocaleDateString('sv-SE'); };

// Dos áreas (Bachillerato y Musical) y una asignatura compartida.
const PROGRAMAS = [{ id: 'bach', nombre: 'Bachillerato' }, { id: 'mus', nombre: 'Musical' }];
const ASIGNATURAS = [
  { id: 'cas', nombre: 'Castellano', programaIds: ['bach'] },
  { id: 'pia', nombre: 'Piano', programaIds: ['mus'] },
  { id: 'len', nombre: 'Lenguaje musical', programaIds: ['bach', 'mus'] },
];

console.log('\n1 · El Home: todos los exámenes, de 5 en 5');
// 63 exámenes en 63 días distintos, más de 50 a propósito (el tope de antes), repartidos entre áreas.
const asigs = ['cas', 'pia', 'len'];
const MUCHOS = {
  programas: PROGRAMAS, asignaturas: ASIGNATURAS,
  examenes: Array.from({ length: 63 }, (_, i) => ({ id: `e${i}`, asignaturaId: asigs[i % 3], tema: `Tema ${i}`, fecha: dia(i + 1), estado: 'proximo' }))
    .concat([{ id: 'pasado', asignaturaId: 'cas', tema: 'Viejo', fecha: dia(-3), estado: 'realizado' }, { id: 'sinfecha', asignaturaId: 'pia', tema: 'Sin fecha', fecha: null }]),
  entregas: [], eventos: [],
};
eq(PASO_VER_MAS, MAX_EN_HOME, '«Ver más» trae de cinco en cinco, lo mismo que enseña el Home al abrir');
const inicial = panelDelHome(MUCHOS, HOY);
eq(inicial.proximas.length, 5, 'al abrir, cinco (el Home no es una lista interminable)');
eq(inicial.quedan, 58, 'y sabe cuántas quedan: 58');
const vistos = [];
let limite = PASO_VER_MAS; let pulsaciones = 0;
for (;;) {
  const p = panelDelHome(MUCHOS, HOY, { limite });
  vistos.splice(0, vistos.length, ...p.proximas.map((f) => f.id));
  if (p.quedan === 0) break;
  limite += PASO_VER_MAS; pulsaciones += 1;
  if (pulsaciones > 100) break;
}
eq(pulsaciones, 12, '🚨 pulsando «Ver más» se llega al final: doce veces');
eq(vistos.length, 63, '🚨 SIN EL TOPE DE 50: salen los 63 próximos');
eq(new Set(vistos).size, vistos.length, 'ni un examen repetido');
ok(MUCHOS.examenes.filter((e) => e.fecha && e.fecha > HOY).every((e) => vistos.includes(e.id)), 'ni uno perdido');
const fechas = vistos.map((id) => MUCHOS.examenes.find((e) => e.id === id).fecha);
ok(fechas.every((f, i) => i === 0 || fechas[i - 1] <= f), 'en orden de fecha');
ok(!vistos.includes('pasado') && !vistos.includes('sinfecha'), 'lo pasado y lo que no tiene fecha no son «próximos» (siguen en «Ver todos»)');
const asigVistas = new Set(vistos.map((id) => MUCHOS.examenes.find((e) => e.id === id).asignaturaId));
ok(asigVistas.has('cas') && asigVistas.has('pia') && asigVistas.has('len'), '🚨 de TODAS las áreas: Bachillerato, Musical y la compartida');
const ultima = panelDelHome(MUCHOS, HOY, { limite: 999 });
eq(ultima.quedan, 0, 'pedir de más no rompe nada: quedan 0');
// Lo de hoy va en su bloque y no cuenta para «Ver más».
const conHoy = { ...MUCHOS, examenes: [...MUCHOS.examenes, { id: 'hoy', asignaturaId: 'cas', tema: 'Hoy', fecha: HOY }] };
const ph = panelDelHome(conHoy, HOY);
ok(ph.hoy.some((f) => f.id === 'hoy') && !ph.proximas.some((f) => f.id === 'hoy'), 'lo de HOY sigue arriba, en su bloque, y no se repite debajo');
eq(panelDelHome({ examenes: [], entregas: [], eventos: [] }, HOY).quedan, 0, 'sin nada, nada que traer');

console.log('\n2 · La derecha: los días que faltan, y la fecha');
eq(cuentaDeExamen(dia(12), HOY), { dias: 12, cifra: '12', texto: 'días' }, 'dentro de 12 días: la cifra y «días»');
eq(cuentaDeExamen(dia(1), HOY).texto, 'Mañana', 'mañana');
eq(cuentaDeExamen(HOY, HOY).texto, 'Hoy', 'hoy');
eq(cuentaDeExamen(dia(-5), HOY), { dias: -5, cifra: null, texto: 'Pasado' }, '🚨 uno pasado dice «Pasado», no los días hasta el año que viene (el `diasHasta` de cumpleaños)');
eq(cuentaDeExamen(null, HOY).texto, 'Sin fecha', 'sin fecha, lo dice');
eq(cuentaDeExamen('2026-02-30', HOY).texto, 'Sin fecha', 'una fecha imposible no inventa días');
eq(fechaDeExamen('2026-12-21'), '21 diciembre 2026', 'la fecha larga de siempre (F8)');
eq(fechaDeExamen(null), 'Sin fecha', 'y sin fecha, «Sin fecha»');

console.log('\n3 · Lo que se abre: nada se pierde, nada sobra');
const COMPLETO = normalizarExamen({
  id: 'x', asignaturaId: 'len', tema: 'Intervalos', fecha: dia(4), hora: '09:30', estado: 'proximo',
  notas: 'Llevar lápiz', notaObjetivo: '8,5', notaObtenida: '9', planRepaso: [{ id: 'p', texto: 'Repasar', hecho: false }],
});
const det = detallesDeExamen(COMPLETO, { asignaturas: ASIGNATURAS, programas: PROGRAMAS, conTema: true });
const ids = det.filas.map((f) => f.id);
eq(ids, ['categoria', 'asignatura', 'tema', 'fecha', 'hora', 'estado', 'notaObjetivo', 'notaObtenida'], 'todas las filas, en orden');
eq(det.filas.find((f) => f.id === 'categoria'), { id: 'categoria', etiqueta: 'Áreas', valor: 'Bachillerato · Musical' }, '🚨 una asignatura compartida dice sus DOS áreas');
eq(det.notas, 'Llevar lápiz', 'las notas, aparte');
// Cada campo que puede guardar un examen tiene dónde verse: en una fila, en las notas, o en el plan de repaso.
const cubiertos = new Set([...ids.map((i) => ({ categoria: 'asignaturaId', asignatura: 'asignaturaId' }[i] || i)), 'notas', 'planRepaso']);
ok(CAMPOS_DE_EXAMEN.every((c) => cubiertos.has(c)), `🚨 TODO LO QUE GUARDA UN EXAMEN TIENE SU SITIO (${CAMPOS_DE_EXAMEN.join(', ')})`);
const delFormulario = Object.keys(formularioDeExamen(COMPLETO)).map((k) => (k === 'nombre' ? 'tema' : k));
ok(delFormulario.every((k) => CAMPOS_DE_EXAMEN.includes(k)), 'y la lista incluye todo lo que el formulario puede escribir');
const MINIMO = detallesDeExamen({ id: 'm', asignaturaId: 'cas', tema: '', fecha: null, notas: '', notaObjetivo: '  ' }, { asignaturas: ASIGNATURAS, programas: PROGRAMAS, conTema: true });
eq(MINIMO.filas.map((f) => f.id), ['categoria', 'asignatura', 'estado'], '⚠️ lo vacío no tiene fila (ni tema, ni fecha, ni nota en blanco)');
eq(MINIMO.notas, null, 'ni párrafo de notas');
eq(detallesDeExamen(COMPLETO, { asignaturas: ASIGNATURAS, programas: PROGRAMAS, conTema: false }).filas.some((f) => f.id === 'tema'), false,
  'donde el título ya es el tema (la asignatura), no se repite');
eq(detallesDeExamen({ id: 'h', asignaturaId: 'borrada', tema: 'T' }, { asignaturas: ASIGNATURAS, programas: PROGRAMAS }).filas.map((f) => f.id), ['tema', 'estado'],
  'con su asignatura borrada no se inventa ni área ni asignatura');

console.log('\n4 · La vista, cableada (leyendo el código)');
const VISTA = sinComentarios(leer('src/views/EstudiosView.jsx'));
const item = VISTA.slice(VISTA.indexOf('function ExamenItem('), VISTA.indexOf('function FilaAsignatura('));
const boton = item.slice(item.indexOf('<button'), item.indexOf('<Plegable'));
ok(/\{nombre\}/.test(boton) && /fechaDeExamen\(examen\.fecha\)/.test(boton) && /cuenta\.cifra/.test(boton), 'cerrada: nombre, fecha y días');
ok(!/notaObjetivo|notaObtenida|notas|PlanRepaso|Borrar/.test(boton), '🚨 y NADA MÁS: lo secundario espera a que se abra');
ok(/aria-expanded=\{abierto\}/.test(boton), 'el botón dice a VoiceOver si está abierta');
ok(/<Plegable abierto=\{abierto\}>/.test(item), 'se abre hacia abajo con `Plegable` (MS F10), no con una altura a mano');
ok(/marginLeft: abierto \? '-0\.5rem' : 0/.test(item) && /transicion\(\['margin-left', 'margin-right'\], 'medium'\)/.test(item),
  '…y gana anchura con su token de duración y su curva (MS §8), sin pasar del margen de la pantalla');
ok(/detallesDeExamen\(examen/.test(item) && /<PlanRepaso/.test(item) && /setEditando\(true\)/.test(item) && /Borrar examen/.test(item),
  'abierta: todos los datos, el plan de repaso, editar y borrar');
ok(/onEstado && \(/.test(item) && /ESTADOS_EXAMEN\.map/.test(item), 'y su estado, dentro');
ok(!/createPortal|fixed inset-0/.test(item), '🚨 ni una ventana ni una capa: la tarjeta se transforma en su sitio');
const proximo = VISTA.slice(VISTA.indexOf('function ProximoEnEstudios('), VISTA.indexOf('function TodosLosEventos('));
ok(/f\.tipo === 'examen' && pintarExamen/.test(proximo), '🚨 en el Home, un examen es su tarjeta (no la fila que navega)');
ok(/panel\.quedan > 0 && \(/.test(proximo) && /setCuantas\(\(c\) => c \+ PASO_VER_MAS\)/.test(proximo) && />Ver más</.test(proximo), '«Ver más», solo si queda algo');
ok(/<ListaAnimada/.test(proximo) && /data-flip-id=\{`\$\{f\.tipo\}-\$\{f\.id\}`\}/.test(proximo), 'lo que trae entra con `ListaAnimada`, por id (MS F10)');
const todos = VISTA.slice(VISTA.indexOf('function TodosLosEventos('), VISTA.indexOf('export default function EstudiosView('));
ok(/f\.tipo === 'examen' && pintarExamen/.test(todos), 'y en la vista completa, igual');
ok(/<FilaProxima/.test(proximo) && /onIr=\{\(\) => onIr\(f\)\}/.test(proximo), 'las entregas y los eventos siguen con su fila (no se toca lo que no es examen)');

console.log(`\n${n - fallos}/${n} comprobaciones · ${fallos} FALLOS`);
process.exit(fallos ? 1 : 0);
