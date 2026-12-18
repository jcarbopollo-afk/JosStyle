// scripts/validar-horario-real.mjs — lee UN horario real con el importador de la app y dice qué ha entendido.
//
// Uso:  node scripts/validar-horario-real.mjs <foto.png|foto.jpg|horario.pdf|horario.txt> [informe.json]
//            [--contexto=colegio] [--versiones=sep_jun]
//        (las dos opciones simulan lo que Josué confirmaría en la revisión: qué horario es y qué significa la otra hora)
//
// Para validar la importación con un horario de verdad (`docs/22` §10.4) SIN tocar nada:
//  · usa el mismo código que la pantalla: `leerArchivoDeHorario` (OCR en catalán y castellano, servido desde la propia
//    app) y `filasDeLectura` de `ImportarHorarioView.jsx`, en Chromium y con el servidor de desarrollo de Vite;
//  · no abre la aplicación, no inicia sesión, no habla con Supabase y no guarda nada: solo lee y escribe un informe;
//  · bloquea y cuenta cualquier petición fuera de la propia app (tiene que salir 0: la imagen nunca viaja).
//
// El informe dice, fila a fila: día, horas, nombre, por qué hay que revisarla, las opciones de la celda (con lo que
// parece cada paréntesis) y la franja tal como venía. Lo que el horario real dice de verdad lo comprueba una persona.
import { spawn } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, extname, resolve } from 'node:path';
import { createRequire } from 'node:module';

const opciones = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('=')));
const [ruta, salida] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
if (!ruta) {
  console.error('Falta el archivo: node scripts/validar-horario-real.mjs <foto|pdf|txt> [informe.json]');
  process.exit(2);
}
const require = createRequire(resolve('package.json'));
const { chromium } = await import('playwright').catch(() => require('playwright'));
/* El mismo Chromium que el recorrido (`test-app-real.mjs`), si está. */
const CHROMIUM_FIJO = '/opt/pw-browsers/chromium';

const PUERTO = 5321;
const ORIGEN = `http://127.0.0.1:${PUERTO}`;
const ext = extname(ruta).toLowerCase();
const TIPOS = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.pdf': 'application/pdf', '.txt': 'text/plain', '.csv': 'text/plain', '.tsv': 'text/plain' };
const tipo = TIPOS[ext];
if (!tipo) {
  console.error(`Formato no admitido aquí (${ext}). HEIC: conviértela antes a JPEG o pruébala en el iPhone.`);
  process.exit(2);
}
const bytes = readFileSync(ruta);

const vite = spawn('npx', ['vite', '--port', String(PUERTO), '--host', '127.0.0.1', '--strictPort'], { stdio: 'ignore', detached: true });
const matar = () => { try { process.kill(-vite.pid, 'SIGTERM'); } catch { /* ya no estaba */ } };
process.on('exit', matar);
let listo = false;
for (let i = 0; i < 60 && !listo; i += 1) {
  try { listo = (await fetch(`${ORIGEN}/`)).ok; } catch { /* aún no */ }
  if (!listo) await new Promise((r) => setTimeout(r, 500));
}
if (!listo) { console.error('El servidor de Vite no ha arrancado.'); process.exit(1); }

const navegador = await chromium.launch(existsSync(CHROMIUM_FIJO) ? { executablePath: CHROMIUM_FIJO } : {});
const pagina = await navegador.newPage();
const fuera = [];
await pagina.route('**/*', (r) => {
  const u = r.request().url();
  if (u.startsWith(ORIGEN) || u.startsWith('data:') || u.startsWith('blob:')) return r.continue();
  fuera.push(u);
  return r.abort();
});
/* El preámbulo de `@vitejs/plugin-react` (lo que pone en el `index.html` de desarrollo), para poder importar
   `ImportarHorarioView.jsx` sin arrancar la aplicación. */
const PAGINA = `<!doctype html><meta charset="utf-8"><title>Validar</title><script type="module">
import RefreshRuntime from '/@react-refresh';
RefreshRuntime.injectIntoGlobalHook(window);
window.$RefreshReg$ = () => {};
window.$RefreshSig$ = () => (type) => type;
window.__vite_plugin_react_preamble_installed__ = true;
</script>`;
/* Una página vacía en el mismo origen: los módulos de la app se importan desde ella, sin arrancar la aplicación. */
await pagina.route(`${ORIGEN}/validar-horario.html`, (r) => r.fulfill({ contentType: 'text/html', body: PAGINA }));
await pagina.goto(`${ORIGEN}/validar-horario.html`);
await pagina.waitForFunction(() => window.__vite_plugin_react_preamble_installed__ === true);

const t0 = Date.now();
const resultado = await pagina.evaluate(async ({ b64, tipo, nombre, contexto, versiones }) => {
  const { leerArchivoDeHorario } = await import('/src/lib/ocrHorario.js');
  const { filasDeLectura } = await import('/src/views/ImportarHorarioView.jsx');
  const { TEXTOS_IMPORTACION, profesorPropuesto, prepararImportacion, confirmarContexto, decidirVersiones, descansosDeImportacion } = await import('/src/lib/importacionHorario.js');
  const datos = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  let lectura;
  let palabras = 0;
  if (tipo === 'text/plain') {
    lectura = filasDeLectura({ texto: new TextDecoder().decode(datos) });
  } else {
    const r = await leerArchivoDeHorario(new File([datos], nombre, { type: tipo }));
    if (r.error) return { error: r.error };
    palabras = r.paginas.reduce((n, p) => n + p.length, 0);
    lectura = filasDeLectura({ paginas: r.paginas });
  }
  if (lectura.error) return { error: lectura.error, palabras };
  let prep = prepararImportacion(lectura.filas, lectura.documento);
  const leido = prep.documento;
  if (contexto) prep = confirmarContexto(prep, contexto);
  if (versiones) prep = decidirVersiones(prep, versiones);
  const filas = prep.filas.map((f) => ({
    dia: f.dia, inicio: f.inicio, fin: f.fin, nombre: f.nombre,
    dudas: f.dudosos.map((m) => TEXTOS_IMPORTACION.dudoso[m] || m),
    opciones: f.celda ? f.celda.opciones.map((o) => ({ texto: o.texto, asignatura: o.asignatura, parentesis: o.parentesis })) : [],
    franja: f.franja ? f.franja.texto : '',
    profesorPropuesto: profesorPropuesto(f)?.texto || '',
    notasVersion: f.notasVersion || '',
  }));
  /* D-I9, D-I10 y D-I11 — lo que quedaría en un horario NUEVO (vacío y activo) al añadir las filas listas al borrador,
     y la agenda que resultaría en un día de cada temporada. Simulado: no se escribe nada. */
  const { revisarImportacion, incorporarImportacion } = await import('/src/lib/importacionHorario.js');
  const { abrirBorrador, confirmarBorradorEnEstado } = await import('/src/lib/borradorHorario.js');
  const { resolverDia, normalizarHorarioTop } = await import('/src/lib/horario.js');
  const hoy = '2026-12-07';
  const vacio = { horarios: [{ id: 'nuevo', nombre: 'Horario nuevo', activo: true, archivado: false, columnas: [], filas: [] }], actividades: [], bloques: [], excepciones: [] };
  const ab = abrirBorrador(vacio, 'nuevo', { hoy });
  const rv = revisarImportacion(vacio, ab.borrador, prep, { hoy });
  const inc = incorporarImportacion(vacio, ab.borrador, prep, { hoy });
  let destino = null;
  if (!inc.error && inc.incorporadas.length) {
    const h = normalizarHorarioTop(inc.borrador.estado).horarios.find((x) => x.id === 'nuevo');
    const plan = confirmarBorradorEnEstado(vacio, inc.borrador, { hoy });
    const agenda = (f) => (plan.aplicado ? resolverDia(plan.estado, f, { horarioId: 'nuevo' }).map((x) => `${x.inicio}–${x.fin} ${x.titulo}`) : []);
    destino = {
      resumen: inc.destino, nombre: h.nombre, tipo: h.tipo, contexto: h.contexto || '', grupo: h.grupoClase || '',
      temporadas: (h.temporadas || []).map((t) => t.nombre),
      descansos: h.filas.filter((f) => f.tipo === 'separador').map((f) => `${f.etiqueta} ${f.inicio}–${f.fin}${f.enTemporadas ? ` (${f.enTemporadas.join(', ')})` : ''}${f.enDias ? ` · días ${f.enDias.join(',')}` : ' · todos los días'}`),
      clases: inc.incorporadas.length, guardable: plan.aplicado, motivo: plan.motivo || '',
      martesDiciembre: agenda('2026-12-01'), martesJunio: agenda('2027-06-01'),
    };
  }
  return { error: null, palabras, filas, cuenta: rv.cuenta, porRevisar: rv.filas.filter((f) => f.estado === 'por_revisar').map((f) => `${f.dia} ${f.inicio} ${f.nombre} · ${f.dudosos.join(',')}`), destino, documento: { leido, final: prep.documento, descansos: descansosDeImportacion(prep) } };
}, { b64: bytes.toString('base64'), tipo, nombre: basename(ruta), contexto: opciones.contexto || null, versiones: opciones.versiones || null });
const ms = Date.now() - t0;
await navegador.close();
matar();

const DIAS = ['', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
console.log(`\nHorario: ${basename(ruta)} · ${ms} ms en Chromium (no es el tiempo del iPhone)`);
console.log(`Peticiones fuera de la app: ${fuera.length}${fuera.length ? ` → ${fuera.slice(0, 3).join(' | ')}` : ''}`);
if (resultado.error) {
  console.log(`No se ha podido leer: ${resultado.error}${resultado.palabras ? ` (${resultado.palabras} palabras leídas)` : ''}`);
} else {
  const dudosas = resultado.filas.filter((f) => f.dudas.length);
  console.log(`${resultado.palabras ? `${resultado.palabras} palabras leídas · ` : ''}${resultado.filas.length} filas · ${resultado.filas.length - dudosas.length} sin dudas · ${dudosas.length} por revisar\n`);
  const d = resultado.documento;
  console.log(`Título: ${d.leido?.titulo ? `«${d.leido.titulo.texto}» (${d.leido.titulo.fuente})` : 'ninguno'} · contexto por el título: ${d.leido?.contexto || 'no se sabe (se pregunta)'}${opciones.contexto ? ` · confirmado (simulado): ${d.final.contexto}` : ''}`);
  const v = d.final?.versiones;
  console.log(`Dos versiones horarias: ${v?.hay ? `sí (${v.completa ? 'en todas las franjas' : 'no en todas'}, ${v.coherente ? 'coherentes' : 'NO coherentes'})` : 'no'}${v?.significado ? ` · significado (simulado): ${v.significado}` : ''}`);
  for (const f of d.final?.franjas || []) console.log(`    franja ${f.inicio}–${f.fin}${f.paralela ? ` · otra: ${f.paralela.inicio}–${f.paralela.fin}` : ''}${f.descanso ? ' · fila de descanso' : ''}`);
  for (const [version, hs] of Object.entries(d.descansos)) for (const h of hs) console.log(`    hueco (${version}) ${h.desde}–${h.hasta} · ${h.minutos} min · ${h.clase} · días ${h.dias.map((x) => DIAS[x]).join(', ')}`);
  console.log(`Celdas vacías (sin clase): ${(d.final?.vacias || []).map((x) => `${DIAS[x.dia]} ${x.inicio}–${x.fin}`).join(' · ') || 'ninguna'}`);
  console.log(`Grupo o clase: ${d.leido?.grupo ? d.leido.grupo.texto : 'ninguno'} · nombre propuesto: ${d.leido?.nombreHorario || '(ninguno: se pregunta)'}`);
  console.log(`Revisión: ${JSON.stringify(resultado.cuenta)}`);
  for (const x of resultado.porRevisar || []) console.log(`    por revisar: ${x}`);
  const de = resultado.destino;
  if (de) {
    console.log(`En un horario NUEVO (simulado, sin escribir): ${de.clases} clases · nombre «${de.nombre}» · tipo ${de.tipo} · contexto ${de.contexto || '—'} · grupo ${de.grupo || '—'}`);
    console.log(`    temporadas: ${de.temporadas.join(' / ') || 'ninguna'} · guardable: ${de.guardable ? 'sí' : `no (${de.motivo})`}`);
    for (const x of de.descansos) console.log(`    franja: ${x}`);
    console.log(`    martes 1-12-2026: ${de.martesDiciembre.join(' · ')}`);
    console.log(`    martes 1-6-2027:  ${de.martesJunio.join(' · ')}`);
  }
  console.log('');
  for (const f of resultado.filas) {
    console.log(`· ${DIAS[f.dia] || 'sin día'} ${f.inicio && f.fin ? `${f.inicio}–${f.fin}` : 'sin horas'} — ${JSON.stringify(f.nombre)}`);
    if (f.franja && /\(/.test(f.franja)) console.log(`    franja en el documento: ${f.franja.replace(/\s+/g, ' ')}`);
    if (f.opciones.length > 1) for (const o of f.opciones) console.log(`    opción: ${o.texto}${o.parentesis.map((p) => ` [${p.tipo}: ${p.texto}]`).join('')}`);
    if (f.profesorPropuesto) console.log(`    profesor/a propuesto (sin guardar): ${f.profesorPropuesto}`);
    if (f.notasVersion) console.log(`    otra hora, a las notas: ${f.notasVersion}`);
    for (const d of f.dudas) console.log(`    ⚠ ${d}`);
  }
}
if (salida) {
  writeFileSync(salida, JSON.stringify({ archivo: basename(ruta), ms, fuera, ...resultado }, null, 2));
  console.log(`\nInforme: ${salida}`);
}
process.exit(fuera.length ? 1 : 0);
