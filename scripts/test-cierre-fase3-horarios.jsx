// ---------------------------------------------------------------------------
// HORARIOS · FASE 3 · PASO 9 — LA AUDITORÍA DE CIERRE: LO QUE SE HA CORREGIDO Y LO QUE SE HA COMPROBADO EN EL CÓDIGO
// (encargo de Josué del 2026-11-29).
//   1. Una clase solo se mueve o se duplica a un día de SU horario (`moverBloque`, `duplicarBloque`): desde la agenda
//      conjunta se abre una clase de cualquier horario, y un día de otro la dejaba fuera de la agenda sin borrarla.
//   2. El detalle de una clase ofrece los días de su horario, no los del horario elegido para editar.
//   3. Hoy es la agenda conjunta, como Día y Semana: el horario elegido («Horario que editas») ya no filtra lo que enseña.
//   4. «Ponlo en mi horario» (el plan de estudio) dice en qué horario.
//   5. Las protecciones, leídas en el código: nada escribe las claves de Horarios fuera de sus escritores, y solo la
//      comprobación N-1 pasa un horario a activo.
// Todos los datos son DE PRUEBA, construidos aquí.
// ---------------------------------------------------------------------------
import React from 'react';
import { renderToString } from 'react-dom/server';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import HorarioView from '../src/views/HorarioView.jsx';
import { moverBloque, duplicarBloque, ERROR_DIA_DE_OTRO_HORARIO } from '../src/lib/horarioEditor.js';
import { resolverDia, normalizarHorarioTop } from '../src/lib/horario.js';
import { contextoTemporal } from '../src/lib/hoy.js';
import { ACCENTS } from '../src/tokens.js';

let n = 0; let fallos = 0;
const comprobar = (m, c, detalle = '') => { n += 1; if (c) console.log(`  ✓ ${m}`); else { fallos += 1; console.log(`  ✗ ${m}${detalle ? ` — ${detalle}` : ''}`); } };
const texto = (h) => h.replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const leer = (r) => readFileSync(join(process.cwd(), r), 'utf8');
const sinComentarios = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');
const accent = ACCENTS[0].value;
const HOY = '2026-11-30'; // lunes
const col = (p) => [1, 2, 3, 4, 5, 6, 7].map((dia) => ({ id: `${p}${dia}`, dia, posicion: dia - 1 }));
const ESTADO = () => ({
  horarios: [
    { id: 'ins', nombre: 'Instituto', activo: true, archivado: false, columnas: col('i'), filas: [{ id: 'fi', inicio: '08:00', fin: '09:00' }] },
    { id: 'con', nombre: 'Conservatorio', activo: true, archivado: false, columnas: col('c'), filas: [{ id: 'fc', inicio: '17:00', fin: '18:00' }] },
  ],
  actividades: [],
  bloques: [
    { id: 'b-mat', horarioId: 'ins', columnaId: 'i1', filaId: 'fi', titulo: 'Matemáticas', inicio: '08:00', fin: '09:00' },
    { id: 'b-pia', horarioId: 'con', columnaId: 'c1', filaId: 'fc', titulo: 'Piano', inicio: '17:00', fin: '18:00' },
  ],
  excepciones: [],
  ajustesAvisos: { tipos: { recordatorio: false }, resumenNocturno: false, resumenMatutino: false },
});

console.log('\n── 1. Mover y duplicar: solo a un día de su horario ──');
{
  const e = ESTADO(); const antes = JSON.stringify(e);
  const r = moverBloque(e, 'b-pia', { columnaId: 'i2' });
  comprobar('🚨 mover una clase de Conservatorio a un día de Instituto se rechaza', r.error === ERROR_DIA_DE_OTRO_HORARIO, String(r.error));
  comprobar('…y no cambia nada (la clase sigue en su día)', normalizarHorarioTop(r.estado).bloques.find((b) => b.id === 'b-pia').columnaId === 'c1' && JSON.stringify(e) === antes);
  const ok = moverBloque(e, 'b-pia', { columnaId: 'c2' });
  comprobar('moverla a otro día de SU horario sigue funcionando', !ok.error && normalizarHorarioTop(ok.estado).bloques.find((b) => b.id === 'b-pia').columnaId === 'c2');
  comprobar('…y la agenda la enseña el martes', resolverDia(ok.estado, '2026-12-01').some((x) => x.titulo === 'Piano') && !resolverDia(ok.estado, HOY).some((x) => x.titulo === 'Piano'));
  const d = duplicarBloque(e, 'b-pia', { columnaId: 'i3', hoy: HOY });
  comprobar('🚨 duplicarla en un día de otro horario se rechaza', d.error === ERROR_DIA_DE_OTRO_HORARIO && normalizarHorarioTop(d.estado).bloques.length === 2);
  const d2 = duplicarBloque(e, 'b-pia', { columnaId: 'c3', hoy: HOY });
  comprobar('duplicarla en otro día suyo funciona', !d2.error && normalizarHorarioTop(d2.estado).bloques.length === 3);
  comprobar('mover sin columna (solo la hora) no se ve afectado', !moverBloque(e, 'b-mat', { inicio: '10:00' }).error);
  comprobar('mover a su misma columna, tampoco', !moverBloque(e, 'b-mat', { columnaId: 'i1', inicio: '09:00' }).error);
  comprobar('una columna que no existe en ningún horario también se rechaza', moverBloque(e, 'b-mat', { columnaId: 'zz' }).error === ERROR_DIA_DE_OTRO_HORARIO);
  /* Lo que pasaba antes: con el día de otro horario, la clase dejaba de salir en la agenda. */
  const roto = ESTADO(); roto.bloques[1].columnaId = 'i2';
  comprobar('(por qué: con un día de otro horario, la clase no sale en ningún día de la agenda)',
    [0, 1, 2, 3, 4, 5, 6].every((i) => !resolverDia(roto, `2026-12-0${i + 1}`).some((x) => x.titulo === 'Piano')));
}

console.log('\n── 2. El detalle de una clase ofrece los días de SU horario ──');
const H = sinComentarios(leer('src/views/HorarioView.jsx'));
comprobar('PanelBloque recibe `columnasDelBloque`', /<PanelBloque\s+bloque=\{bloque\} columnas=\{columnasDelBloque\}/.test(H));
comprobar('…que son las del horario de la clase (`bloque.horarioId`), y si no tiene, las del editor',
  /const horarioDelBloque = bloque && bloque\.horarioId \? normalizarHorarioTop\(estado\)\.horarios\.find\(\(h\) => h\.id === bloque\.horarioId\) : null;/.test(H)
  && /const columnasDelBloque = horarioDelBloque \? columnasDe\(horarioDelBloque\) : columnas;/.test(H));

console.log('\n── 3. Hoy es la agenda conjunta ──');
comprobar('🚨 Hoy ya no filtra por el horario elegido (`horarioId: null`)', /contextoTemporal\(estado, \{ fecha, hoy, asignaturas, estudios, productividad, calendario, horarioId: null \}\)/.test(H) && !/horarioId: activo\?\.id/.test(H));
{
  const c = contextoTemporal(ESTADO(), { fecha: HOY, hoy: HOY, horarioId: null });
  const titulos = JSON.stringify(c.linea);
  comprobar('la línea de Hoy tiene las clases de los dos horarios activos', /Matemáticas/.test(titulos) && /Piano/.test(titulos));
  const vista = texto(renderToString(<HorarioView horarioTop={ESTADO()} accent={accent} hoy={HOY} onCambiar={() => {}} onCrearHorario={() => {}} />));
  /* Lo ya terminado se pliega según la hora real («Ver lo pasado»): se mira el recuento del día, que antes era 1. */
  comprobar('pintado: la pestaña Hoy de Horario cuenta las clases de los dos horarios («2 actividades»; antes, solo el primero)', /Lunes 30\/11 2 actividades/.test(vista), vista.slice(0, 200));
  const unSolo = ESTADO(); unSolo.horarios[1].activo = false;
  const v1 = texto(renderToString(<HorarioView horarioTop={unSolo} accent={accent} hoy={HOY} onCambiar={() => {}} onCrearHorario={() => {}} />));
  comprobar('…y el desactivado no cuenta («1 actividad»)', /Lunes 30\/11 1 actividad\b/.test(v1), v1.slice(0, 200));
}

console.log('\n── 4. «Ponlo en mi horario» dice en qué horario ──');
comprobar('el plan recibe el destino (el horario que se edita)', /destino: activo \? activo\.nombre : ''/.test(H) && /onAplicar=\{planificador\.aplicar\} destino=\{planificador\.destino\}/.test(H));
comprobar('…y la confirmación lo nombra', /en tu horario\{destino \? ` «\$\{destino\}»` : ''\}\./.test(H));

console.log('\n── 5. Las protecciones, en el código ──');
const archivos = [];
const recorrer = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) recorrer(p); else if (/\.(js|jsx)$/.test(f)) archivos.push(p); } };
recorrer(join(process.cwd(), 'src'));
const fuentes = archivos.map((p) => [p.slice(process.cwd().length + 1), sinComentarios(readFileSync(p, 'utf8'))]);
comprobar('🛡 nadie llama a `saveData` con `horarioTop`, `horarioBorradores`, `horarioVersiones` ni `horarioGuardia`',
  !fuentes.some(([, s]) => /saveData\([^)]*['"`]horario(Top|Borradores|Versiones|Guardia|Aparatos)/.test(s)));
comprobar('🛡 solo `supabase.js` habla con `app_data`', fuentes.filter(([, s]) => /from\(['"]app_data['"]\)/.test(s)).map(([p]) => p).join() === 'src/lib/supabase.js');
const app = fuentes.find(([p]) => p === 'src/App.jsx')[1];
const sets = app.split('\n').filter((l) => /setHorarioTop\(/.test(l));
/* 🔄 Deshacer con N-1 (2026-11-30) — Deshacer ya no escribe la foto del paso a ciegas: escribe lo que decide
     `planDeshacerHorario` a partir de ella (la foto tal cual si todo pasa N-1, o solo las partes que pasan). Lo vigilado
     sigue: por el escritor protegido y solo si el paso tocó el horario (no en solo lectura). */
comprobar(`🛡 en App.jsx, cada \`setHorarioTop\` es la carga, lo adoptado de la cuenta o va con su escritor protegido (${sets.length})`,
  sets.length === 6 && /if \(patch\.horarioTop\) \{ setHorarioTop\(patch\.horarioTop\); guardados\.push\(guardarHorario\(/.test(app)
  && (/if \(tocaHorario\) \{ const h = planHorario\.estado; setHorarioTop\(h\); guardarHorario\(h\); \}/.test(app) && /planDeshacerHorario\(horarioTop, ultimoPaso\.horarioTop,/.test(app)));
comprobar('🛡 pasar un horario a activo: solo `conElHorarioActivo`, y solo la usa la comprobación N-1 (`activarHorario.js`)',
  fuentes.filter(([, s]) => /conElHorarioActivo\(/.test(s)).map(([p]) => p).join() === 'src/lib/activarHorario.js');
comprobar('🛡 Mis horarios activa solo con `aplicarAccionDeGestion` (que llama a `activarHorarioComprobado`)',
  /case 'activar': \{\s*const r = activarHorarioComprobado\(estado, horarioId, \{ hoy, asignaturas \}\);/.test(fuentes.find(([p]) => p === 'src/lib/gestionHorarios.js')[1]));
comprobar('🛡 los «Restaurar» de Horario devuelven desactivado (paso 4), no con `archivarHorario(…, false)`',
  !/archivarHorario\([^)]*false\)/.test(H));
comprobar('🛡 recuperar una versión no toca `activo` ni `archivado` (paso 8)',
  /activo: actual\.horario\.activo,\s*archivado: actual\.horario\.archivado,/.test(fuentes.find(([p]) => p === 'src/lib/versionesHorario.js')[1]));

console.log(`\n${fallos === 0 ? '✅' : '❌'} ${n} comprobaciones, ${fallos} fallos`);
console.log(`${n - fallos}/${n} comprobaciones`);
if (fallos) process.exit(1);
