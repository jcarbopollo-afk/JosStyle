import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync, existsSync } from 'node:fs';
import { validateExerciseCatalog, resumenDeValidacion, cuantos } from './src/lib/validacionCatalogo.js';

/* 🚨 **La versión, dentro de la aplicación.**
   El 2026-09-07 Josué llevaba días con el sonido mudo en su iPhone y en ningún
   sitio se podía saber **qué versión estaba viendo**. En el PC y en otros dos
   móviles funcionaba; el suyo la tiene añadida a la pantalla de inicio, y en iOS
   eso puede servir la página vieja durante días. Sin este dato no hay forma de
   distinguir "el arreglo no sirve" de "el arreglo no le ha llegado", y las dos
   cosas se investigan de manera opuesta.

   ⚠️ Se lee de `package.json`, que es donde ya vive: una segunda copia escrita a
   mano se quedaría atrás justo el día que hiciera falta. */
const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

/* 🔓 FIT F35, apartado 26 — **un catálogo roto no se despliega.** Antes de
   compilar se valida el catálogo de ejercicios en bruto: con un error (un id
   repetido, un porcentaje imposible, una referencia que no existe, un ciclo de
   progresiones) el build **para** y Vercel no publica; con avisos (sin imagen,
   contenido incompleto) sigue, porque un aviso no puede parar un despliegue
   (apartado 27). Solo aquí se puede comprobar que una ruta de `public/` existe
   de verdad: el navegador no puede mirar el disco.

   ⚠️ Solo en `build` (`apply`): en desarrollo lo hace `main.jsx`, en la
   consola, sin tumbar el servidor. */
export function validarCatalogoAlCompilar({ bruto } = {}) {
  return {
    name: 'josstyle-validar-catalogo',
    apply: 'build',
    buildStart() {
      const publico = new URL('./public/', import.meta.url);
      /* `bruto` solo lo pasa la prueba, para demostrar que un catálogo roto
         PARA el build; sin él se valida el de verdad. */
      const v = validateExerciseCatalog(bruto, {
        existeRecurso: (ruta) => existsSync(new URL(`.${ruta}`, publico)),
      });
      console.log(`\n${resumenDeValidacion(v)}\n`);
      if (!v.valid) {
        this.error(`El catálogo de ejercicios tiene ${cuantos(v.errors.length, 'error', 'errores')}:\n${v.errors.map((e) => `  ✗ ${e.mensaje}`).join('\n')}`);
      }
    },
  };
}

/* 🔒 Horarios F5 · I-4 (D-I1, autorizado por Josué el 2026-12-05) — **el OCR se sirve desde la propia aplicación.**
   Importar un horario lee la foto en el móvil con `tesseract.js` (`src/lib/ocrHorario.js`). Lo que necesita (su worker,
   el núcleo WebAssembly con y sin SIMD y los datos del catalán y del español) se copia TAL CUAL de `node_modules` a `/ocr/`: al
   compilar, como archivos del despliegue; en desarrollo, servidos por Vite. Así ni la foto ni ninguna petición salen a
   un CDN o a un tercero. Nombre fijo y no `?url`: `tesseract.js` 7 pide el idioma como «directorio/spa.traineddata.gz».
   Solo se descargan al importar (no van en el arranque). ⚠️ Pesan unos 10 MB en el despliegue; cada aparato baja solo
   un núcleo (≈ 3,9 MB) y los idiomas (castellano 2,1 MB + catalán 0,6 MB, `docs/22` §10). */
export const ARCHIVOS_OCR = Object.freeze({
  'worker.min.js': 'node_modules/tesseract.js/dist/worker.min.js',
  'tesseract-core-simd-lstm.wasm.js': 'node_modules/tesseract.js-core/tesseract-core-simd-lstm.wasm.js',
  'tesseract-core-lstm.wasm.js': 'node_modules/tesseract.js-core/tesseract-core-lstm.wasm.js',
  'spa.traineddata.gz': 'node_modules/@tesseract.js-data/spa/4.0.0_best_int/spa.traineddata.gz',
  'cat.traineddata.gz': 'node_modules/@tesseract.js-data/cat/4.0.0_best_int/cat.traineddata.gz',
});
export function ocrLocal() {
  const origen = (nombre) => new URL(`./${ARCHIVOS_OCR[nombre]}`, import.meta.url);
  const tipo = (nombre) => (nombre.endsWith('.js') ? 'text/javascript; charset=utf-8' : 'application/gzip');
  return {
    name: 'josstyle-ocr-local',
    configureServer(server) {
      server.middlewares.use('/ocr', (req, res, next) => {
        const nombre = decodeURIComponent(String(req.url || '').split('?')[0].replace(/^\//, ''));
        if (!Object.prototype.hasOwnProperty.call(ARCHIVOS_OCR, nombre)) { next(); return; }
        res.setHeader('Content-Type', tipo(nombre));
        res.end(readFileSync(origen(nombre)));
      });
    },
    generateBundle() {
      for (const nombre of Object.keys(ARCHIVOS_OCR)) {
        this.emitFile({ type: 'asset', fileName: `ocr/${nombre}`, source: readFileSync(origen(nombre)) });
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), validarCatalogoAlCompilar(), ocrLocal()],
  define: {
    __JOSSTYLE_VERSION__: JSON.stringify(version),
    __JOSSTYLE_BUILD__: JSON.stringify(new Date().toISOString().slice(0, 16).replace('T', ' ')),
  },
});
