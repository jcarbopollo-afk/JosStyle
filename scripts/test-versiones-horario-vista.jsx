// ---------------------------------------------------------------------------
// HORARIOS · FASE 3 · PASO 8 — LA PANTALLA DE VERSIONES Y EL SELECTOR DE HORARIO (encargo de Josué del 2026-11-29).
//
// Pintado con react-dom/server y lectura del código. Lo que hay que TOCAR (abrir las versiones, guardar una, verla,
// recuperarla, el selector al editar) va en el recorrido de Chromium, sección «Horarios F3 · paso 8».
//   1. El selector de la cabecera de Horario: elige el horario que se EDITA, no filtra la agenda; no sale en ninguna
//      consulta (Hoy, Día, Semana, Agenda) y, donde sale, dice «Horario que editas».
//   2. Día y Semana de consulta no dependen del horario elegido (la agenda conjunta, sin `horarioId`).
//   3. Mis horarios ofrece las dos acciones de versiones solo si tiene el historial; el archivado, solo «Versiones
//      anteriores».
//   4. La pantalla de versiones: sin controles antes de saber si el historial se puede cambiar, sin `⋯` de renombrar ni
//      eliminar, sin textos de menos de 12 px, sin hex sueltos, sin escribir nada al pintarse.
// Todos los datos son DE PRUEBA, construidos aquí.
// ---------------------------------------------------------------------------
import React from 'react';
import { renderToString } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import HorarioView from '../src/views/HorarioView.jsx';
import MisHorariosView, { accionesVisibles, ACCIONES_DE_VERSIONES } from '../src/views/MisHorariosView.jsx';
import VersionesHorarioView from '../src/views/VersionesHorarioView.jsx';
import { lineaDeTiempoDelDia } from '../src/lib/lineaDeTiempoDia.js';
import { semanaDeLaAgenda } from '../src/lib/semanaHorario.js';
import { ACCENTS } from '../src/tokens.js';

let n = 0; let fallos = 0;
const comprobar = (m, c, detalle = '') => { n += 1; if (c) console.log(`  ✓ ${m}`); else { fallos += 1; console.log(`  ✗ ${m}${detalle ? ` — ${detalle}` : ''}`); } };
const html = (el) => renderToString(el);
const texto = (h) => h.replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const des = (s) => s.replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&');
const botones = (h) => [...h.matchAll(/<button([^>]*)>([\s\S]*?)<\/button>/g)].map((m) => { const a = /aria-label="([^"]*)"/.exec(m[1]); return des(a ? a[1] : texto(m[2])); });
const raiz = process.cwd();
const leer = (r) => readFileSync(join(raiz, r), 'utf8');
const sinComentarios = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');
const accent = ACCENTS[0].value;
const HOY = '2026-11-30';

const col = (p) => [1, 2, 3, 4, 5].map((dia) => ({ id: `${p}${dia}`, dia, posicion: dia - 1 }));
const ESTADO = {
  horarios: [
    { id: 'ins', nombre: 'Instituto', activo: true, archivado: false, columnas: col('i') },
    { id: 'aca', nombre: 'Academia', activo: true, archivado: false, columnas: col('a') },
    { id: 'des', nombre: 'Natación', activo: false, archivado: false, columnas: col('d') },
    { id: 'arc', nombre: 'Viejo', activo: false, archivado: true, columnas: col('v') },
  ],
  actividades: [],
  bloques: [
    { id: 'b1', horarioId: 'ins', columnaId: 'i1', titulo: 'Matemáticas', inicio: '08:00', fin: '09:00' },
    { id: 'b2', horarioId: 'aca', columnaId: 'a1', titulo: 'Inglés', inicio: '17:00', fin: '18:00' },
  ],
  excepciones: [],
};
const congelado = JSON.stringify(ESTADO);
let llamadas = 0;
const onCambiar = () => { llamadas += 1; return Promise.resolve({ ok: true }); };

console.log('\n── 1. El selector: elige el horario que se edita, no filtra la agenda ──');
const VISTA_H = leer('src/views/HorarioView.jsx');
const CODIGO_H = sinComentarios(VISTA_H);
const consulta = html(<HorarioView horarioTop={ESTADO} accent={accent} hoy={HOY} onCambiar={onCambiar} onCrearHorario={onCambiar} onIrAMisHorarios={() => {}} />);
comprobar('en la consulta (Horario abre en Hoy) no sale el selector', !/data-horario-selector-edicion/.test(consulta) && !/Horario que editas/.test(texto(consulta)));
comprobar('…ni el antiguo rótulo «Mis horarios» encima de unos botones con los nombres', !/>Instituto<\/button>/.test(consulta) && !/>Academia<\/button>/.test(consulta));
comprobar('el rótulo de la segunda sección (E3 F5) vive en el acceso directo «Mis horarios ›»', botones(consulta).includes('Ir a Mis horarios') && /Mis horarios/.test(texto(consulta)));
comprobar('🚨 el selector sale SOLO donde actúa: editando, en la Semana (`editandoEsteHorario`)',
  /\{horarios\.length > 1 && !editarHorarioId && editandoEsteHorario && \(/.test(CODIGO_H)
  && /const editandoEsteHorario = editandoSemana && vista === 'semana';/.test(CODIGO_H));
comprobar('…con un rótulo que dice lo que hace: «Horario que editas»', /data-horario-selector-edicion=""[\s\S]{0,300}Horario que editas/.test(CODIGO_H));
comprobar('…y dice cuál está elegido también para un lector de pantalla (`aria-pressed`)', /setHorarioId\(h\.id\)\} aria-pressed=\{h\.id === activo\?\.id\}/.test(CODIGO_H));
comprobar('el recuento de choques del horario elegido tampoco sale en la consulta (es del horario que se edita)',
  /\{editandoEsteHorario && resumen\?\.conflictos > 0 && \(/.test(CODIGO_H));
comprobar('«Editar horario» lleva a la Semana, que es donde está el editor (y el selector)',
  /onClick=\{\(\) => \{ if \(!edicion\) setVista\('semana'\); setEdicion\(!edicion\); \}\}/.test(CODIGO_H));
const editar = html(<HorarioView horarioTop={ESTADO} accent={accent} hoy={HOY} onCambiar={onCambiar} onCrearHorario={onCambiar} editarHorarioId="ins" />);
comprobar('desde Mis horarios se edita UNO: sin selector (como desde el paso 3)', !/data-horario-selector-edicion/.test(editar) && /Terminar de editar/.test(texto(editar)));
comprobar('🚨 pintar no escribe nada ni cambia el horario', llamadas === 0 && JSON.stringify(ESTADO) === congelado);

console.log('\n── 2. Día y Semana de consulta: la agenda conjunta, la misma con cualquier horario elegido ──');
comprobar('Día de consulta: `lineaDeTiempoDelDia(estado, fecha, …)` sin horario', /lineaDeTiempoDelDia\(estado, fecha, \{ asignaturas, hoy, ahora: ahoraTexto \}\)/.test(CODIGO_H));
comprobar('Semana de consulta: `semanaDeLaAgenda(estado, fecha, …)` sin horario', /semanaDeLaAgenda\(estado, fecha, \{ asignaturas, hoy, ahora: ahoraTexto \}\)/.test(CODIGO_H));
const dia = lineaDeTiempoDelDia(ESTADO, HOY, { hoy: HOY });
const semana = semanaDeLaAgenda(ESTADO, HOY, { hoy: HOY });
comprobar('el lunes, Día enseña los dos horarios activos (Matemáticas e Inglés), no solo uno', dia.eventos.map((e) => e.titulo).join('|') === 'Matemáticas|Inglés', dia.eventos.map((e) => e.titulo).join('|'));
comprobar('y la Semana, lo mismo ese lunes (coherentes)', semana.dias[0].eventos.map((e) => e.titulo).join('|') === 'Matemáticas|Inglés');
comprobar('ni el desactivado ni el archivado salen en ninguna de las dos', !semana.dias.some((d) => d.eventos.some((e) => ['des', 'arc'].includes(e.horarioId))));

console.log('\n── 3. Mis horarios: las dos acciones de versiones ──');
const todas = ['editar', 'activar', 'desactivar', 'archivar', 'recuperar', 'duplicar', ...ACCIONES_DE_VERSIONES];
comprobar('activo: «Guardar una versión» y «Versiones anteriores» en el ⋯', ['guardar_version', 'versiones_anteriores'].every((id) => accionesVisibles('activo', { disponibles: todas }).some((a) => a.id === id)));
comprobar('desactivado: también', ['guardar_version', 'versiones_anteriores'].every((id) => accionesVisibles('desactivado', { disponibles: todas }).some((a) => a.id === id)));
comprobar('🚨 archivado: solo «Versiones anteriores» (para ver), nunca «Guardar una versión»',
  accionesVisibles('archivado', { disponibles: todas }).some((a) => a.id === 'versiones_anteriores' && a.soloVer) && !accionesVisibles('archivado', { disponibles: todas }).some((a) => a.id === 'guardar_version'));
comprobar('sin el historial no se ofrecen (no se pinta lo que no haría nada)',
  /\.\.\.\(historial && typeof onCambiar === 'function' \? ACCIONES_DE_VERSIONES : \[\]\)/.test(sinComentarios(leer('src/views/MisHorariosView.jsx'))));
comprobar('en solo lectura, ninguna', accionesVisibles('activo', { soloLectura: true, disponibles: todas }).length === 0);
const historialDePrueba = { leer: () => new Promise(() => {}), crearVersion: () => { llamadas += 1; return Promise.resolve({}); }, reintentar: () => Promise.resolve({}) };
const conHist = html(<MisHorariosView horarioTop={ESTADO} hoy={HOY} accent={accent} editor={() => null} onCambiar={onCambiar} historial={historialDePrueba} />);
comprobar('la lista de Mis horarios se pinta igual con el historial (las acciones viven en el ⋯, plegado)', /Instituto/.test(texto(conHist)) && /Más acciones de «Instituto»/.test(conHist));

console.log('\n── 4. La pantalla de versiones ──');
const horario = { id: 'ins', nombre: 'Instituto', estado: { id: 'activo' } };
const leerEstado = () => ({ estado: ESTADO, alDia: true, soloLectura: false });
const vista = html(<VersionesHorarioView horario={horario} historial={historialDePrueba} leerEstado={leerEstado} guardar={onCambiar} hoy={HOY} accent={accent} onVolver={() => {}} guardarAlAbrir />);
const tv = texto(vista);
comprobar('título «Versiones anteriores · Instituto» y la vuelta a Mis horarios', /Versiones anteriores · Instituto/.test(tv) && botones(vista).includes('Volver a Mis horarios'));
comprobar('mientras se lee el historial lo dice, y no ofrece guardar ni recuperar todavía', /Cargando tus versiones/.test(tv) && !/Guardar la versión|Guardar una versión|Recuperar/.test(tv), tv);
const archivada = texto(html(<VersionesHorarioView horario={{ ...horario, estado: { id: 'archivado' } }} historial={historialDePrueba} leerEstado={leerEstado} guardar={onCambiar} hoy={HOY} accent={accent} onVolver={() => {}} />));
comprobar('un archivado dice que es solo para ver', /Archivado: solo para ver/.test(archivada));
comprobar('🚨 pintar la pantalla no escribe nada', llamadas === 0);
const FV = sinComentarios(leer('src/views/VersionesHorarioView.jsx'));
/* 🔄 Funciones finales (2026-11-30) — el `⋯` existe ya, porque renombrar y eliminar ya hacen algo (regla 8). Se da la
   vuelta sin aflojarla: SOLO en las versiones tuyas, sin nada sin resolver, con el historial modificable y sin otra cosa
   en marcha; y por las funciones de la lógica (que usan el escritor del historial), nunca por otro camino. */
comprobar('el `⋯` de renombrar y eliminar solo sale en las versiones tuyas que se pueden cambiar, y sin otra cosa en marcha (regla 8)',
  /const gestionable = sePuedeCambiar && !v\.automatica && !v\.sinResolver && !trabajando;/.test(FV) && /\{gestionable && \(\s*<button type="button" onClick=\{\(\) => \{ setRenombrando\(null\); setEliminando\(null\); setMenuDe\(menuDe === v\.id \? null : v\.id\); \}\}\s*aria-expanded=\{menuDe === v\.id\} aria-label=\{`Más acciones de la versión/.test(FV)
  && /renombrarVersion\(\{ escritor: historial,/.test(FV) && /eliminarVersion\(\{ escritor: historial, versionId: id, confirmado: true \}\)/.test(FV)
  && !/renombrarVersionManual|eliminarVersionManual/.test(FV));
comprobar('«Guardar una versión» solo sale si el historial se puede cambiar, el horario no está archivado ni en solo lectura',
  /const sePuedeCambiar = Boolean\(hist && hist\.modificable && !archivado && !soloLectura\);/.test(FV) && /\{sePuedeCambiar && formulario === null && \(/.test(FV));
comprobar('«Recuperar esta versión» solo sale con un plan aplicable (`recuperarVersionEnEstado`), y pide confirmación',
  /const plan = sePuedeCambiar && !vista\.sinResolver/.test(FV) && /\{resumen && !confirmando && \(/.test(FV) && /\{resumen && confirmando && \(/.test(FV));
comprobar('el historial incompleto o de una versión más nueva se dice con un aviso fijo', /data-versiones-historial=\{hist\.aviso\}/.test(FV) && /role="alert"/.test(FV));
comprobar('no se puede leer: «No se han podido cargar tus versiones. No se ha perdido nada.» · Reintentar', /TEXTOS_VERSIONES\.sin_cargar/.test(FV) && /onClick=\{releer\}/.test(FV));
comprobar('ni textos de menos de 12 px (`docs/20` §15), ni hex sueltos, ni desestructurar COLORS',
  !/text-\[(9|10|11)px\]/.test(FV) && !/#[0-9a-fA-F]{3,8}\b/.test(FV) && !/\{[^}]*\}\s*=\s*COLORS/.test(FV));
comprobar('sin overlays a pantalla completa (es una subpantalla, como «Editar»)', !/fixed inset-0/.test(FV));
comprobar('todo pasa por versionesHorario.js: ni saveData ni escribir por su cuenta', !/saveData|snapshotAndSave|supabase/.test(FV) && /guardarVersionManual\(/.test(FV) && /recuperarVersion\(/.test(FV));
comprobar('ni un texto de fases ni de «próximamente»', !/Fase \d|Paso \d|próximamente/i.test(FV));

console.log(`\n${fallos === 0 ? '✅' : '❌'} ${n} comprobaciones, ${fallos} fallos`);
console.log(`${n - fallos}/${n} comprobaciones`);
if (fallos) process.exit(1);
