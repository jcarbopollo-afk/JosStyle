// ---------------------------------------------------------------------------
// HORARIOS · FASE 3 — «MIS HORARIOS» EN ORGANIZACIÓN, pintado con react-dom/server (encargo del 2026-11-29).
//
// Lo que se comprueba aquí (lo que se toca —desplegar, «Editar», volver, los tamaños— va en el recorrido de
// Chromium, sección «Horarios F3 · Mis horarios»):
//   1. El catálogo: «Mis horarios» es una línea de `APPS_ORGANIZACION` (D2-07), justo después de «Horario», con su
//      icono y su sitio en la auditoría de la navegación.
//   2. La pantalla: los tres grupos con su recuento, los cinco estados con su icono y su palabra, y que salen el
//      desactivado y el archivado.
//   3. Las acciones: «Editar» (paso 3) y, desde el paso 4, Activar, Desactivar, Archivar, Recuperar y Duplicar, solo
//      donde `accionesDeEstado` las pone y solo si la pantalla tiene con qué hacerlas (`editor`, `onCambiar`); nada en
//      solo lectura; ni una acción que todavía no existe (Eliminar, versiones, Cambiar nombre y fechas…).
//   4. «Editar» abre EL EDITOR DE SIEMPRE (`HorarioView`), en la semana y en edición, sobre ese horario aunque esté
//      desactivado; y nunca sobre otro.
//   5. Lo de antes no cambia: `HorarioView` sin `editarHorarioId` pinta igual que antes y su selector sigue sin el
//      desactivado.
//   6. (Paso 4) Las acciones de gestión pintadas: la principal de cada estado, el resto en el `⋯`, y el aviso tras guardar.
//   7. (Paso 5) «Crear un horario»: solo si hay con qué guardar y con qué completar, nunca en solo lectura; y es el
//      formulario de siempre de Horario. Tocarlo (crear, cancelar, fallos) va en Chromium, sección MH5.
//
// Todos los datos son DE PRUEBA, construidos aquí.
// ---------------------------------------------------------------------------
import React from 'react';
import { renderToString } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import MisHorariosView, { ACCIONES_DISPONIBLES, accionesVisibles, lineaDeMisHorarios, avisoTrasGuardar, escritorAlDia, motivoParaNoCrear, TEXTO_NO_CREAR } from '../src/views/MisHorariosView.jsx';
import HorarioView from '../src/views/HorarioView.jsx';
import { ACCENTS } from '../src/tokens.js';
import { APPS_ORGANIZACION, agrupadorDeApp } from '../src/lib/agrupadores.js';
import { ARBOL_DIST } from '../src/lib/auditoriaDist.js';
import { ICONOS_AGRUPADORES } from '../src/components/iconosAgrupadores.jsx';
import { ESTADOS_HORARIO, ACCIONES_MIS_HORARIOS, accionesDeEstado, gruposDeMisHorarios } from '../src/lib/estadosHorario.js';

const accent = ACCENTS[0].value;
let pasa = 0;
let fallos = 0;
const comprobar = (nombre, ok, detalle = '') => {
  if (ok) { pasa++; console.log(`  ✓ ${nombre}`); } else { console.error(`  ✗ ${nombre}${detalle ? ' → ' + detalle : ''}`); fallos++; }
};
const html = (el) => renderToString(el);
const texto = (h) => h.replace(/<!--.*?-->/g, '').replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/&amp;/g, '&')
  .replace(/&quot;/g, '"').replace(/\s+/g, ' ');
const botones = (h) => [...h.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)].map((m) => {
  const etiqueta = (m[1].match(/aria-label="([^"]*)"/) || [])[1];
  return (etiqueta || texto(m[2])).trim();
});
const leer = (rel) => readFileSync(join(process.cwd(), rel), 'utf8');

const HOY = '2026-11-29';
const estado = {
  horarios: [
    { id: 'a', nombre: 'Instituto', activo: true, archivado: false, columnas: [{ id: 'a-l', nombre: 'Lunes', dia: 1 }], filas: [{ id: 'a-f1', inicio: '09:00', fin: '10:00' }] },
    { id: 'b', nombre: 'Conservatorio', activo: true, archivado: false, desde: '2026-12-15' },
    { id: 'c', nombre: 'Verano', activo: true, archivado: false, hasta: '2026-09-01' },
    { id: 'd', nombre: 'Vacaciones', activo: false, archivado: false, columnas: [{ id: 'd-l', nombre: 'Lunes', dia: 1 }, { id: 'd-m', nombre: 'Martes', dia: 2 }], filas: [{ id: 'd-f1', inicio: '11:00', fin: '12:00' }] },
    { id: 'e', nombre: 'Curso antiguo', activo: false, archivado: true },
  ],
  bloques: [
    { id: 'b1', horarioId: 'a', columnaId: 'a-l', inicio: '09:00', fin: '10:00', titulo: 'Matemáticas de prueba', filaId: 'a-f1' },
    { id: 'b2', horarioId: 'd', columnaId: 'd-m', inicio: '11:00', fin: '12:00', titulo: 'Piscina de prueba', filaId: 'd-f1' },
  ],
  actividades: [], excepciones: [],
};
const editorDePrueba = (id) => <div data-editor-de-prueba={id}>EDITOR {id}</div>;

console.log('\n── 1. El catálogo de Organización ──');
const ids = APPS_ORGANIZACION.map((a) => a.id);
comprobar('«Mis horarios» es una línea de APPS_ORGANIZACION (la lista única, D2-07)', ids.includes('mis_horarios'), JSON.stringify(ids));
comprobar('…justo después de «Horario», que no cambia de id ni de sitio', ids.indexOf('mis_horarios') === ids.indexOf('horario') + 1 && ids.indexOf('horario') === 2, JSON.stringify(ids));
comprobar('…y es de Organización (para volver y para el área)', agrupadorDeApp('mis_horarios') === 'organizacion');
comprobar('…con su icono', typeof ICONOS_AGRUPADORES.mis_horarios === 'function' || typeof ICONOS_AGRUPADORES.mis_horarios === 'object');
comprobar('…y en el árbol que audita la navegación (DIST)', ARBOL_DIST.dentroDe.organizacion.includes('mis_horarios'));
comprobar('su nombre visible es «Mis horarios»', APPS_ORGANIZACION.find((a) => a.id === 'mis_horarios')?.nombre === 'Mis horarios');
comprobar('la línea de la plaquita sale de estadosHorario («3 activos»)', lineaDeMisHorarios(estado, HOY) === '3 activos', lineaDeMisHorarios(estado, HOY));
comprobar('…y sin ninguno activo, no se inventa una frase (la plaquita usa su descripción)', lineaDeMisHorarios({ horarios: [estado.horarios[3]] }, HOY) === null);
comprobar('App.jsx tiene su `case` y le pasa la línea a la agrupadora', /case 'mis_horarios':/.test(leer('src/App.jsx')) && /lineaDeMisHorarios\(horarioTop, todayISO\(\)\)/.test(leer('src/App.jsx')));

console.log('\n── 2. La pantalla: grupos, recuentos y estados ──');
const lista = html(<MisHorariosView horarioTop={estado} hoy={HOY} accent={accent} editor={editorDePrueba} />);
const tl = texto(lista);
const grupos = [...lista.matchAll(/data-mis-horarios-grupo="([^"]+)" data-total="(\d+)"/g)].map((m) => [m[1], Number(m[2])]);
comprobar('los TRES grupos, en su orden y con su recuento', JSON.stringify(grupos) === JSON.stringify([['activos', 3], ['desactivados', 1], ['archivados', 1]]), JSON.stringify(grupos));
comprobar('…que coinciden con gruposDeMisHorarios (una sola fuente)',
  JSON.stringify(grupos) === JSON.stringify(gruposDeMisHorarios(estado, HOY).grupos.map((g) => [g.id, g.total])));
comprobar('el recuento se lee en cada grupo', /Activos \(3\)/.test(tl) && /Desactivados \(1\)/.test(tl) && /Archivados \(1\)/.test(tl), tl.slice(0, 300));
comprobar('el resumen de la cabecera («3 activos»)', /Mis horarios 3 activos/.test(tl));
comprobar('Activos, a la vista; Desactivados y Archivados, plegados (sus tarjetas no se pintan hasta abrirlos)',
  /Instituto/.test(tl) && /Conservatorio/.test(tl) && /Verano/.test(tl) && !/Vacaciones/.test(tl) && !/Curso antiguo/.test(tl));
const plegables = [...lista.matchAll(/<button[^>]*aria-expanded="(true|false)"/g)].map((m) => m[1]);
comprobar('…y se despliegan con un botón con `aria-expanded` (dos, cerrados)', JSON.stringify(plegables) === JSON.stringify(['false', 'false']), JSON.stringify(plegables));
const estadosActivos = [...lista.matchAll(/data-estado-horario="([^"]+)"/g)].map((m) => m[1]);
comprobar('los tres estados activos, cada uno en su tarjeta', JSON.stringify(estadosActivos) === JSON.stringify(['activo', 'activo_no_vigente', 'activo_caducado']), JSON.stringify(estadosActivos));
comprobar('● Activo, con su frase', /● Activo/.test(tl) && /Sale en tu agenda y en Hoy\./.test(tl));
comprobar('◔ Empieza el 15 de diciembre', /◔ Empieza el 15 de diciembre/.test(tl) && /no sale hasta esa fecha/.test(tl));
comprobar('◑ Terminó el 1 de septiembre', /◑ Terminó el 1 de septiembre/.test(tl) && /Archívalo si no lo vas a usar/.test(tl));
comprobar('las clases de cada uno («1 clase», «Sin clases todavía»)', /1 clase/.test(tl) && /Sin clases todavía/.test(tl));

/* Los cinco, con todo desplegado: la misma pantalla sin plegar nada (cada grupo pintado como el de Activos). */
const todos = ESTADOS_HORARIO.map((e) => e.id);
const conTodos = gruposDeMisHorarios(estado, HOY).grupos.flatMap((g) => g.horarios.map((h) => h.estado.id));
comprobar('🚨 salen los CINCO horarios, también el desactivado y el archivado, cada uno con su estado',
  JSON.stringify(conTodos) === JSON.stringify(todos), JSON.stringify(conTodos));
const soloDesactivado = texto(html(<MisHorariosView horarioTop={{ ...estado, horarios: estado.horarios.slice(3, 4) }} hoy={HOY} accent={accent} editor={editorDePrueba} />));
comprobar('un horario desactivado cuenta en «Desactivados (1)» (con `misHorarios()` de E3 F5 no salía en ningún grupo)',
  /Desactivados \(1\)/.test(soloDesactivado) && /Activos \(0\)/.test(soloDesactivado) && /Ninguno activo/.test(soloDesactivado), soloDesactivado.slice(0, 200));

const vacio = texto(html(<MisHorariosView horarioTop={{ horarios: [] }} hoy={HOY} accent={accent} editor={editorDePrueba} onIrAAgenda={() => {}} />));
comprobar('sin horarios: un vacío sencillo, que lleva a Horario (donde se crean hoy)', /Todavía no has creado un horario/.test(vacio) && /Ir a Horario/.test(vacio) && !/Activos \(/.test(vacio));
comprobar('con una fecha que no existe no se inventa nada', /No se ha podido leer la fecha de hoy/.test(texto(html(<MisHorariosView horarioTop={estado} hoy="2026-13-45" accent={accent} editor={editorDePrueba} />))));

console.log('\n── 3. Las acciones ──');
/* 🔄 Paso 4 — antes, «solo existe hoy «Editar»». Ahora existen también las cinco de gestión; las demás, no.
   🔄 Paso 8 — y las dos de versiones («Guardar una versión», «Versiones anteriores»); Cambiar nombre y fechas y
   Eliminar, todavía no. */
/* 🔄 Funciones finales (2026-11-30) — y «Cambiar nombre y fechas» y «Eliminar». Sigue sin haber nada más (ni «Ver solo
   este» ni «Exportar»). */
comprobar('existen «Editar», las cinco de gestión (paso 4), las dos de versiones (paso 8) y, desde las funciones finales, «Cambiar nombre y fechas» y «Eliminar»; nada más',
  JSON.stringify(ACCIONES_DISPONIBLES) === JSON.stringify(['editar', 'activar', 'desactivar', 'archivar', 'recuperar', 'duplicar', 'guardar_version', 'versiones_anteriores', 'cambiar_nombre_y_fechas', 'eliminar']), JSON.stringify(ACCIONES_DISPONIBLES));
/* 🔄 Funciones finales — cada estado, en el orden de `accionesDeEstado`, con las dos nuevas donde el catálogo las pone.
   🔄 C-100 (2026-12-10) — el orden es el de los grupos del ⋯: nombre y fechas, duplicar · versiones · desactivar,
   archivar · eliminar (antes, desactivar iba segundo y, en el archivado, las versiones antes que duplicar). */
const esperadas = {
  activo: ['editar', 'cambiar_nombre_y_fechas', 'duplicar', 'guardar_version', 'versiones_anteriores', 'desactivar', 'archivar', 'eliminar'],
  activo_no_vigente: ['editar', 'cambiar_nombre_y_fechas', 'duplicar', 'guardar_version', 'versiones_anteriores', 'desactivar', 'archivar', 'eliminar'],
  activo_caducado: ['editar', 'cambiar_nombre_y_fechas', 'duplicar', 'guardar_version', 'versiones_anteriores', 'desactivar', 'archivar', 'eliminar'],
  desactivado: ['activar', 'editar', 'cambiar_nombre_y_fechas', 'duplicar', 'guardar_version', 'versiones_anteriores', 'archivar', 'eliminar'],
  archivado: ['recuperar', 'duplicar', 'versiones_anteriores', 'eliminar'],
};
for (const [id, lista] of Object.entries(esperadas)) {
  comprobar(`${id}: ${lista.join(', ')} (la principal primero, en el orden de accionesDeEstado)`, JSON.stringify(accionesVisibles(id).map((a) => a.id)) === JSON.stringify(lista), JSON.stringify(accionesVisibles(id).map((a) => a.id)));
}
/* 🔄 Lo del paso 3, con solo el editor: «Editar» y nada más; el archivado, ninguna. */
for (const id of ['activo', 'activo_no_vigente', 'activo_caducado', 'desactivado']) {
  comprobar(`${id}, con solo el editor: «Editar» y nada más (paso 3)`, JSON.stringify(accionesVisibles(id, { disponibles: ['editar'] }).map((a) => a.id)) === JSON.stringify(['editar']));
}
comprobar('🚨 archivado: nunca «Editar» ni «Activar» (con todo o con solo el editor)',
  !accionesVisibles('archivado').some((a) => a.id === 'editar' || a.id === 'activar') && accionesVisibles('archivado', { disponibles: ['editar'] }).length === 0);
comprobar('en solo lectura, ninguna', ['activo', 'desactivado'].every((id) => accionesVisibles(id, { soloLectura: true }).length === 0));
comprobar('un estado que no existe, ninguna', accionesVisibles('eliminado').length === 0 && accionesVisibles(undefined).length === 0);
comprobar('«Editar» sale de accionesDeEstado: principal en los activos, en el ⋯ del desactivado',
  accionesDeEstado('activo').principal.id === 'editar' && accionesDeEstado('desactivado').menu.some((a) => a.id === 'editar'));
const bLista = botones(lista);
comprobar('🚨 en la pantalla, los botones son los plegables, «Editar «…»» por cada activo y nada más',
  JSON.stringify(bLista.filter((b) => b.startsWith('Editar'))) === JSON.stringify(['Editar «Instituto»', 'Editar «Conservatorio»', 'Editar «Verano»'])
  && bLista.every((b) => b.startsWith('Editar') || /^(Desactivados|Archivados) \(\d+\)$/.test(b)), JSON.stringify(bLista));
const otrasEtiquetas = Object.values(ACCIONES_MIS_HORARIOS).filter((a) => a.id !== 'editar').map((a) => a.label);
comprobar('ni una acción que todavía no existe (Activar, Desactivar, Archivar, Recuperar, Duplicar, versiones, Eliminar…), ni «Crear»',
  !bLista.some((b) => otrasEtiquetas.some((l) => b.includes(l)) || /Crear|próximamente/i.test(b)));
comprobar('ni un texto de «próximamente» ni de fases en la pantalla', !/próximamente|Fase \d|Paso \d|pendiente de/i.test(tl));
const ro = html(<MisHorariosView horarioTop={estado} hoy={HOY} accent={accent} editor={editorDePrueba} soloLectura="version_futura" />);
comprobar('en solo lectura no se ofrece «Editar», y se dice', !botones(ro).some((b) => b.startsWith('Editar')) && /solo lectura/.test(texto(ro)));
const sinId = html(<MisHorariosView horarioTop={{ horarios: [{ nombre: 'Sin id', activo: true }] }} hoy={HOY} accent={accent} editor={editorDePrueba} />);
comprobar('un horario guardado sin id sale, pero sin «Editar» (el editor lo busca por id)', /Sin id/.test(texto(sinId)) && !botones(sinId).some((b) => b.startsWith('Editar')));
comprobar('la lista no pinta el editor', !/data-editor-de-prueba/.test(lista));

console.log('\n── 4. «Editar» abre el editor de siempre ──');
const props = { horarioTop: estado, asignaturas: [], accent, hoy: HOY, onCambiar: () => {}, onCrearHorario: () => {} };
const edD = html(<HorarioView {...props} editarHorarioId="d" />);
const tD = texto(edD);
comprobar('🚨 sobre un DESACTIVADO: la semana en edición («Terminar de editar», «Añadir día»)', /Terminar de editar/.test(tD) && /Añadir día/.test(tD), tD.slice(0, 300));
comprobar('…con SUS días (L y M) y su clase', / L M /.test(tD) && /Piscina de prueba/.test(tD), tD.slice(0, 300));
comprobar('…y no la de otro horario', !/Matemáticas de prueba/.test(tD));
comprobar('…sin el selector de los demás horarios, sin «Otro horario» y sin el panel Hoy', !/Conservatorio|Verano|Instituto/.test(tD) && !botones(edD).includes('Otro horario'));
const edA = texto(html(<HorarioView {...props} editarHorarioId="a" />));
comprobar('sobre un activo: el mismo editor con su clase', /Terminar de editar/.test(edA) && /Matemáticas de prueba/.test(edA) && !/Piscina de prueba/.test(edA));
const edE = texto(html(<HorarioView {...props} editarHorarioId="e" />));
comprobar('🚨 sobre un ARCHIVADO no edita NINGÚN otro en su lugar', !/Terminar de editar/.test(edE) && !/Matemáticas de prueba|Piscina de prueba/.test(edE), edE.slice(0, 200));
const edX = texto(html(<HorarioView {...props} editarHorarioId="no-existe" />));
comprobar('…ni sobre uno que no existe', !/Terminar de editar/.test(edX));
const edRO = botones(html(<HorarioView {...props} editarHorarioId="d" soloLectura="version_futura" />));
comprobar('en solo lectura el editor no entra en edición', !edRO.some((b) => /Terminar de editar|Añadir día/.test(b)));
comprobar('App.jsx usa UNA definición de HorarioView para Horario y para «Editar» (sin copiar sus props)',
  (leer('src/App.jsx').match(/<HorarioView\b/g) || []).length === 1 && /vistaHorario\(\{ editarHorarioId: horarioId \}, horarioId\)/.test(leer('src/App.jsx')));
/* 🔄 Paso 4 — antes, «Mis horarios no escribe nada: ni onCambiar…». Ahora entrega a `onCambiar` (el guardado de siempre)
   lo que calcula `aplicarAccionDeGestion`, y sigue sin llamar a ningún guardado por su cuenta. */
comprobar('Mis horarios no llama a ningún guardado por su cuenta (ni saveData, ni el escritor, ni snapshotAndSave)',
  !/saveData|snapshotAndSave|escritorHorario|guardarOperacionProtegida|guardarHorario/.test(leer('src/views/MisHorariosView.jsx').replace(/\/\*[\s\S]*?\*\//g, '')));
/* 🔄 Paso 5 — antes, «en un sitio». Ahora dos: las acciones (aplicarAccionDeGestion) y crear (crearHorarioNuevo).
   🔄 Paso 8 — y tres: el horario recuperado de una versión (`recuperarVersion`, que lo calcula con
   `recuperarVersionEnEstado`) se entrega también al MISMO `onCambiar`, por la prop `guardar` de las versiones. */
/* 🔄 Funciones finales — las acciones de la tarjeta (gestión, «Cambiar nombre y fechas», «Eliminar») salen por UN sitio,
   `guardarConAviso`; siguen siendo tres llamadas a onCambiar, y cada estado que llega lo ha calculado una función de la
   lógica (que comprueba lo que toca: N-1, fechas, confirmación). */
comprobar('…y solo entrega a onCambiar lo que calculan aplicarAccionDeGestion, cambiarNombreYFechas, eliminarDesdeMisHorarios, crearHorarioNuevo o crearCopiaDeHorario y recuperar una versión, en tres sitios',
  (leer('src/views/MisHorariosView.jsx').replace(/\/\*[\s\S]*?\*\//g, '').match(/onCambiar\(/g) || []).length === 3 && /onCambiar\(r\.estado\)/.test(leer('src/views/MisHorariosView.jsx'))
  && /\.then\(\(\) => onCambiar\(siguiente\)\)/.test(leer('src/views/MisHorariosView.jsx'))
  && /const r = cambiarNombreYFechas\(horarioTop, horario\.id, campos, \{ hoy, asignaturas \}\);\s*if \(!r\.aplicado\) return r;/.test(leer('src/views/MisHorariosView.jsx'))
  && /const r = eliminarDesdeMisHorarios\(horarioTop, horario\.id, \{ confirmado: true, hoy \}\);/.test(leer('src/views/MisHorariosView.jsx'))
  && /guardar=\{\(estado\) => onCambiar\(estado\)\}/.test(leer('src/views/MisHorariosView.jsx'))
  /* 🔄 F4-6 — crear calcula con crearCopiaDeHorario (copiar uno de mis horarios) o con crearHorarioNuevo, y nada más. */
  && /const r = campos && campos\.copiarDe\s*\? crearCopiaDeHorario\(horarioTop, [^)]*\)\s*: crearHorarioNuevo\(horarioTop, \{ \.\.\.campos, hoy \}\);/.test(leer('src/views/MisHorariosView.jsx')) && /const r = aplicarAccionDeGestion\(/.test(leer('src/views/MisHorariosView.jsx')));

console.log('\n── 5. Lo de antes, igual ──');
const normal = html(<HorarioView {...props} />);
const tN = texto(normal);
comprobar('Horario sin `editarHorarioId` sigue entrando en Hoy, sin editar', !/Terminar de editar/.test(tN) && /Editar horario/.test(tN));
/* 🔄 Paso 8 — antes, «su selector sigue con los activos» EN LA CONSULTA. El selector elige el horario que se edita (no
   filtra la agenda), así que ahora sale solo editando, en la Semana, como «Horario que editas» (C-92 · paso 8). Lo que
   sigue valiendo: nunca ofrece el desactivado ni el archivado. */
comprobar('…en la consulta ya no pinta el selector (no filtra la agenda: elige qué horario se edita)', !/Horario que editas/.test(tN) && !/data-horario-selector-edicion/.test(normal) && !/Vacaciones|Curso antiguo/.test(tN));
comprobar('…y sin `onIrAMisHorarios` no pinta el acceso directo', !botones(normal).includes('Ir a Mis horarios'));
comprobar('con él, sí', botones(html(<HorarioView {...props} onIrAMisHorarios={() => {}} />)).includes('Ir a Mis horarios'));
comprobar('la pantalla nueva no usa hex sueltos ni desestructura COLORS (regla 2)',
  !/#[0-9a-fA-F]{3,8}\b/.test(leer('src/views/MisHorariosView.jsx').replace(/\/\*[\s\S]*?\*\//g, '')) && !/\{[^}]*\}\s*=\s*COLORS/.test(leer('src/views/MisHorariosView.jsx')));
comprobar('ni textos de menos de 12 px (`docs/20` §15)', !/text-\[(9|10|11)px\]/.test(leer('src/views/MisHorariosView.jsx')));

console.log('\n── 6. Las acciones de gestión, pintadas (paso 4) ──');
const conGestion = html(<MisHorariosView horarioTop={estado} hoy={HOY} accent={accent} editor={editorDePrueba} onCambiar={() => Promise.resolve({ ok: true })} />);
const bG = botones(conGestion);
comprobar('los activos: «Editar» como principal y «Más acciones» (el ⋯)',
  ['Instituto', 'Conservatorio', 'Verano'].every((n) => bG.includes(`Editar «${n}»`) && bG.includes(`Más acciones de «${n}»`)), JSON.stringify(bG));
comprobar('el ⋯ empieza plegado: no se pinta Desactivar, Duplicar ni Archivar hasta abrirlo',
  !bG.some((b) => /^(Desactivar|Duplicar|Archivar) «/.test(b)), JSON.stringify(bG));
comprobar('los grupos plegados no pintan sus tarjetas (Activar y Recuperar salen al desplegar)',
  !bG.some((b) => /^(Activar|Recuperar) «/.test(b)) && !/Vacaciones|Curso antiguo/.test(texto(conGestion)));
const soloDes = botones(html(<MisHorariosView horarioTop={{ ...estado, horarios: estado.horarios.slice(3) }} hoy={HOY} accent={accent} editor={editorDePrueba} onCambiar={() => {}} />));
/* 🔄 Paso 5 — antes, tampoco «Crear». Ahora la cabecera tiene «Crear un horario» (docs/20 §7.1) y nada más. */
comprobar('sin activos, los grupos plegados siguen plegados (en la cabecera, solo «Crear un horario»)',
  !soloDes.some((b) => /^(Activar|Recuperar)/.test(b)) && soloDes.filter((b) => /^Crear/.test(b)).join('|') === 'Crear un horario', JSON.stringify(soloDes));
const etiquetasSinHacer = ['Eliminar', 'Cambiar nombre y fechas', 'Guardar una versión', 'Versiones anteriores'];
/* 🔄 Paso 5 — «Crear un horario» ya existe; las opciones que no existen (Asistente, Importar) siguen sin salir. */
comprobar('🚨 ni una acción sin implementar: ni Eliminar, ni las versiones, ni Cambiar nombre y fechas, ni Asistente/Importar, ni «igualmente»',
  !bG.some((b) => etiquetasSinHacer.some((l) => b.includes(l)) || /Asistente|Importar|igualmente|próximamente/i.test(b)) && !/igualmente|próximamente|Asistente|Importar/i.test(texto(conGestion))
  && bG.filter((b) => /Crear/.test(b)).join('|') === 'Crear un horario', JSON.stringify(bG.filter((b) => /Crear/.test(b))));
const roG = botones(html(<MisHorariosView horarioTop={estado} hoy={HOY} accent={accent} editor={editorDePrueba} onCambiar={() => {}} soloLectura="version_futura" />));
comprobar('🚨 en solo lectura, ninguna acción (ni Editar ni las de gestión), aunque haya onCambiar',
  roG.every((b) => /^(Desactivados|Archivados) \(\d+\)$/.test(b) || b === 'Ir a Horario'), JSON.stringify(roG));
const sinIdG = botones(html(<MisHorariosView horarioTop={{ horarios: [{ nombre: 'Sin id', activo: true }] }} hoy={HOY} accent={accent} editor={editorDePrueba} onCambiar={() => {}} />));
comprobar('un horario sin id no ofrece ninguna acción (todas lo buscan por id)', !sinIdG.some((b) => /Sin id/.test(b)), JSON.stringify(sinIdG));
const sinEditor = botones(html(<MisHorariosView horarioTop={estado} hoy={HOY} accent={accent} onCambiar={() => {}} />));
/* 🔄 Funciones finales — la siguiente que existe, en el orden del catálogo, es ahora «Cambiar nombre y fechas». */
comprobar('sin editor no se ofrece «Editar»: la principal de un activo pasa a ser la siguiente que existe (Cambiar nombre y fechas)',
  !sinEditor.some((b) => b.startsWith('Editar')) && sinEditor.includes('Cambiar nombre y fechas «Instituto»'), JSON.stringify(sinEditor));
const avisoOk = avisoTrasGuardar({ ok: true, error: null }, '«X» se ha archivado.');
comprobar('tras guardar bien, se dice lo hecho', avisoOk.tipo === 'hecho' && avisoOk.texto === '«X» se ha archivado.');
const roAviso = avisoTrasGuardar({ ok: false, bloqueado: true, error: { code: 'solo_lectura', message: 'Tu horario está en solo lectura en esta aplicación: no se ha guardado nada.' } }, 'hecho');
comprobar('🚨 un rechazo del guardado protegido se dice tal cual (solo lectura: «no se ha guardado nada»), no «hecho»', roAviso.tipo === 'error' && /no se ha guardado nada/.test(roAviso.texto));
const fuenteV0 = leer('src/views/MisHorariosView.jsx').replace(/\/\*[\s\S]*?\*\//g, '');
const pend = avisoTrasGuardar({ ok: false, pendiente: true, error: { code: 'sin_conexion', message: 'Tu cambio del horario todavía no ha llegado a tu cuenta.' } }, 'hecho');
comprobar('un guardado pendiente dice que todavía no ha llegado (y guarda lo hecho para cuando llegue)', pend.tipo === 'pendiente' && /todavía no ha llegado/.test(pend.texto) && pend.hecho === 'hecho');
comprobar('«al día» es: nada esperando ni en vuelo, en orden y sin conflicto',
  escritorAlDia({ estado: 'en_orden', pendiente: false, guardando: false, conflicto: null })
  && !escritorAlDia({ estado: 'pendiente', pendiente: true, guardando: false, conflicto: null })
  && !escritorAlDia({ estado: 'en_orden', pendiente: false, guardando: true, conflicto: null })
  && !escritorAlDia({ estado: 'bloqueado', pendiente: false, guardando: false, conflicto: { motivo: 'x' } })
  && !escritorAlDia(null));
comprobar('Mis horarios solo LEE la foto del escritor (escritorAlDia(escritor)): nunca guarda por él',
  /escritorAlDia\(escritor\)/.test(fuenteV0) && !/escritor\.(guardar|guardarOperacion|reintentar|descartarMiCambio|verLoDeAhora|vista|suscribir)/.test(fuenteV0));
const sinTexto = avisoTrasGuardar({ ok: false }, 'hecho');
comprobar('un fallo sin mensaje no se queda mudo (el texto común)', sinTexto.tipo === 'error' && sinTexto.texto.length > 0 && sinTexto.texto !== 'hecho');
comprobar('lo que no dice `ok: false` cuenta como hecho (la respuesta de siempre de un guardado)', avisoTrasGuardar(undefined, 'h').tipo === 'hecho');
const fuenteV = leer('src/views/MisHorariosView.jsx').replace(/\/\*[\s\S]*?\*\//g, '');
/* 🔄 Funciones finales — el rojo (`negative`) entra en la pantalla SOLO para la confirmación de «Eliminar» (lo destructivo,
   como en el editor). El aviso de coincidencias sigue sin él. */
const cuerpoCoincide = (fuenteV.match(/function CoincidenciasAlActivar[\s\S]*?\n}\n/) || [''])[0];
/* 🔄 C-100 — «Eliminar» lleva en el ⋯ el tratamiento destructivo (su rótulo, en negative, solo si la acción es
   `destructiva`): el rojo sigue siendo solo de «Eliminar», en su confirmación y en su línea del menú. */
const lineaDestructiva = /style=\{\{ minHeight: 44, color: a\.destructiva \? COLORS\.negative : COLORS\.text \}\}/;
const fueraDeEliminar = fuenteV.replace(/function ConfirmarEliminar[\s\S]*?\n}\n/, '').replace(lineaDestructiva, '');
comprobar('«Eliminar» en el ⋯: en rojo (negative) solo por ser destructiva', lineaDestructiva.test(fuenteV));
comprobar('el aviso de coincidencias usa «coincide» y el color warning, nunca danger/negative (el rojo, solo en «Eliminar»: su confirmación y su línea del ⋯)',
  /coincidiría con otras actividades/.test(fuenteV) && /COLORS\.warning/.test(cuerpoCoincide) && !/COLORS\.(danger|negative)/.test(cuerpoCoincide) && !/COLORS\.(danger|negative)/.test(fueraDeEliminar) && cuerpoCoincide.length > 0);
comprobar('🚨 el aviso de coincidencias no tiene ningún botón que active: solo «Editar» y «Dejarlo desactivado»',
  /function CoincidenciasAlActivar[\s\S]*?Dejarlo desactivado[\s\S]*?\n}\n/.test(fuenteV) && !/function CoincidenciasAlActivar[\s\S]*?(onAccion\('activar'|Activar igualmente)[\s\S]*?\n}\n/.test(fuenteV));
comprobar('el ⋯ usa Plegable (sin movimiento propio ni capas nuevas: Motion System)', /<Plegable abierto=\{menuAbierto\}>/.test(fuenteV) && !/createPortal|fixed inset-0|@keyframes|animation:/.test(fuenteV));

console.log('\n── 7. «Crear un horario» (paso 5) ──');
const guardaOk = () => Promise.resolve({ ok: true });
const conCrear = botones(conGestion);
comprobar('con onCambiar y editor: sale «Crear un horario», una vez', conCrear.filter((b) => b === 'Crear un horario').length === 1, JSON.stringify(conCrear));
comprobar('🚨 en solo lectura no se ofrece crear', !roG.includes('Crear un horario'));
comprobar('sin onCambiar (sin con qué guardar) no se ofrece crear', !botones(lista).includes('Crear un horario'));
comprobar('sin editor (sin con qué completarlo) no se ofrece crear',
  !botones(html(<MisHorariosView horarioTop={estado} hoy={HOY} accent={accent} onCambiar={guardaOk} />)).includes('Crear un horario'));
comprobar('con una fecha que no existe no se ofrece crear',
  !botones(html(<MisHorariosView horarioTop={estado} hoy="2026-13-45" accent={accent} editor={editorDePrueba} onCambiar={guardaOk} />)).includes('Crear un horario'));
const vacioCrear = html(<MisHorariosView horarioTop={{ horarios: [] }} hoy={HOY} accent={accent} editor={editorDePrueba} onCambiar={guardaOk} onIrAAgenda={() => {}} />);
comprobar('sin horarios y con con qué crear: el vacío ofrece «Crear un horario» y dice que nace desactivado (docs/20 §12.1)',
  botones(vacioCrear).filter((b) => b === 'Crear un horario').length === 1 && /nace desactivado/.test(texto(vacioCrear)) && !/Se crea desde Horario/.test(texto(vacioCrear)), JSON.stringify(botones(vacioCrear)));
comprobar('…sin con qué crear, el vacío de antes (lleva a Horario)', /Se crea desde Horario/.test(vacio) && /Ir a Horario/.test(vacio));
comprobar('sin tocar nada, el formulario no está abierto (vive en memoria, nada se crea al pintar)', !/data-mis-horarios-formulario/.test(conGestion) && !/Nuevo horario/.test(texto(conGestion)));
comprobar('motivoParaNoCrear: con el escritor al día o sin foto, se puede', motivoParaNoCrear(null) === null && motivoParaNoCrear({ estado: 'en_orden' }) === null && motivoParaNoCrear({ estado: 'pendiente', pendiente: true }) === null);
comprobar('🚨 motivoParaNoCrear: con un conflicto abierto o bloqueado, no (se escribiría encima de algo sin resolver)',
  motivoParaNoCrear({ estado: 'en_orden', conflicto: { motivo: 'x' } }) === TEXTO_NO_CREAR && motivoParaNoCrear({ estado: 'bloqueado' }) === TEXTO_NO_CREAR && motivoParaNoCrear({ estado: 'conflicto' }) === TEXTO_NO_CREAR
  && /No se ha cambiado nada/.test(TEXTO_NO_CREAR));
const fuente5 = leer('src/views/MisHorariosView.jsx').replace(/\/\*[\s\S]*?\*\//g, '');
const fuenteH = leer('src/views/HorarioView.jsx');
comprobar('🚨 es el formulario de siempre: Mis horarios importa CrearHorario de HorarioView y no tiene otro',
  /* 🔄 F4-6 (DC-24): el formulario recibe además `copiables` («Copiar uno de mis horarios»); sigue siendo EL MISMO.
     🔄 F6 (`docs/23` §6): copiar solo se ofrece al crear «A mano»; con el Asistente o Importar, el mismo formulario sin copiables. */
  /import \{ CrearHorario \} from '\.\/HorarioView'/.test(fuente5) && /<CrearHorario accent=\{accent\} onCancelar=\{\(\) => setCreando\(false\)\} onCrear=\{crear\} copiables=\{creando === 'mano' \? horariosParaCopiar\(horarioTop\) : null\} \/>/.test(fuente5)
  && (fuente5.match(/<CrearHorario /g) || []).length === 1
  && /export function CrearHorario\(\{ accent, onCrear, onCancelar, copiables = null \}\)/.test(fuenteH) && !/function CrearHorario|Nuevo horario/.test(fuente5));
comprobar('🚨 F4-6 · copiar uno de mis horarios es crearCopiaDeHorario (duplicarHorario, desactivado), no una copia a mano',
  /crearCopiaDeHorario\(horarioTop, \{ horarioId: campos\.copiarDe, nombre: campos\.nombre, hoy \}\)/.test(fuente5) && !/duplicarHorario/.test(fuente5));
comprobar('F4-6 · en Horario el formulario no ofrece copiar (no se le pasan `copiables`): solo Mis horarios',
  !/<CrearHorario[^>]*copiables/.test(fuenteH));
comprobar('🚨 la creación es crearHorarioNuevo (crearDesdePlantilla), no crearHorario ni crearDesdePlantilla a mano',
  /crearHorarioNuevo\(horarioTop/.test(fuente5) && !/crearDesdePlantilla|crearHorario\(|uid\(/.test(fuente5));
comprobar('🚨 el editor se abre SOLO cuando el guardado llegó (hecho) o, si quedó pendiente, cuando llegue',
  /if \(a\.tipo === 'pendiente'\) setAviso\(\{ \.\.\.a, abrir: id \}\);/.test(fuente5) && /else \{ setAviso\(a\); if \(a\.tipo === 'hecho'\) setEditando\(id\); \}/.test(fuente5)
  && /if \(aviso\.abrir\) setEditando\(aviso\.abrir\);/.test(fuente5));
comprobar('cancelar solo cierra el formulario (no escribe nada)', /onCancelar=\{\(\) => setCreando\(false\)\}/.test(fuente5));
/* 🔄 Horarios F3 · B-2 (2026-11-30) — el paso 5 dejaba la creación de Horario como estaba (activa, «pendiente de Josué»).
   Josué autoriza B-2: ahora sus dos sitios usan LA MISMA creación que Mis horarios (`crearHorarioNuevo`, desactivado) y el
   mismo `onCrearHorario`. La comprobación se da la vuelta: sigue exigiendo los dos sitios y una sola creación, y ahora
   que ninguno sea la vieja. */
comprobar('🔒 HorarioView: sus dos sitios de creación usan la de Mis horarios (crearHorarioNuevo, desactivado), por onCrearHorario',
  (fuenteH.match(/onCrear=\{crearDesdeHorario\}/g) || []).length === 2
  && /const r = crearHorarioNuevo\(estado, \{ \.\.\.datos, hoy \}\);/.test(fuenteH) && /const g = onCrearHorario\(r\.estado\);/.test(fuenteH)
  && !/crearDesdePlantilla\(estado, \{ \.\.\.datos, hoy \}\); onCrearHorario\(nuevo\)/.test(fuenteH));

console.log(`\n${pasa}/${pasa + fallos} comprobaciones`);
if (fallos > 0) process.exit(1);
