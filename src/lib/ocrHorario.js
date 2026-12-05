/* ===========================================================================
   Horarios · Fase 5 · I-4 — leer un horario de una foto o un PDF EN EL MÓVIL (`docs/22`, D-I1)
   ===========================================================================
   🔒 **Nada sale del aparato.** La foto o el PDF se leen aquí mismo:
   · el reconocimiento de texto es `tesseract.js` (D-I1, autorizado por Josué el 2026-12-05) y TODO lo que necesita
     (el worker, el núcleo WebAssembly y los datos del español) se sirve desde la propia aplicación, en `/ocr/`
     (`ocrLocal` de `vite.config.js`): ni CDN ni ningún servidor de terceros, y la imagen nunca viaja;
   · `cacheMethod: 'none'`: los datos del idioma NO se guardan en el aparato (IndexedDB). Los vuelve a pedir a la propia
     aplicación cada vez (el navegador los revalida con su caché HTTP);
   · un PDF con texto se lee con `pdfjs-dist` (la instancia de `pdfText.js`, ya en la aplicación); uno escaneado, página
     a página con el OCR. `tesseract.js` y sus archivos se cargan **solo al importar** (`import()` dinámico).

   La salida son palabras con su caja, `{ texto, x0, y0, x1, y1, confianza }`, lo que espera `cajasATabla` del motor
   puro (`importacionHorario.js`). Aquí no se interpreta nada.

   ⚠️ R1: el rendimiento y la memoria en el iPhone NO están medidos (no hay iPhone en la sesión). Por eso la foto se lee
   reducida (`LADO_PRIMERA_LECTURA`, y como mucho una segunda vez a la escala buena, `ladoParaReleer`), una página o foto
   cada vez, con un solo worker que se cierra al terminar.
   =========================================================================== */
import { pdfjsLib } from './pdfText';
import { LADO_PRIMERA_LECTURA, ladoParaReleer, alturaTipica, palabrasDePdf, PALABRAS_MINIMAS_PDF } from './importacionHorario';

/** Como mucho, estas páginas de un PDF (un horario cabe en una o dos). */
export const PAGINAS_MAXIMAS = 4;
/* Una página escaneada no tiene un «tamaño original»: se pinta hasta este lado mayor como mucho (el mismo tope). */
const LADO_TOPE_PDF = 3000;

export const TEXTOS_OCR = Object.freeze({
  cargando: 'Preparando la lectura…',
  leyendo: (n, total) => (total > 1 ? `Leyendo la página ${n} de ${total}…` : 'Leyendo tu horario…'),
  privado: 'Se lee en tu móvil: no se envía a ningún sitio.',
  sinSoporte: 'Este navegador no puede leer imágenes aquí. Prueba a pegar el horario como texto.',
  noImagen: 'No se ha podido abrir esa imagen. Prueba con otra foto o con una captura de pantalla.',
  noPdf: 'No se ha podido abrir ese PDF.',
  tipo: 'Elige una foto (JPG, PNG…) o un PDF.',
  fallo: 'No se ha podido leer. Prueba con una foto más nítida y recta, o pega el horario como texto.',
});

/* El módulo mínimo de `wasm-feature-detect` (la misma comprobación que hace `tesseract.js`): ¿hay SIMD? Con SIMD,
   el núcleo rápido; sin él, el normal. Sin «relaxed SIMD» (Safari no lo tiene): un archivo menos que servir. */
const MODULO_SIMD = new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11]);
export function haySimd() {
  try { return typeof WebAssembly === 'object' && WebAssembly.validate(MODULO_SIMD); } catch { return false; }
}

export function sePuedeLeer() {
  return typeof window !== 'undefined' && typeof Worker === 'function' && typeof WebAssembly === 'object'
    && typeof document !== 'undefined';
}

const absoluta = (u) => new URL(u, window.location.href).href;

/** Las palabras de un resultado de `tesseract.js` (bloques → párrafos → líneas → palabras). */
export function palabrasDeResultado(data) {
  const out = [];
  for (const b of (data && Array.isArray(data.blocks) ? data.blocks : [])) {
    for (const p of (b && Array.isArray(b.paragraphs) ? b.paragraphs : [])) {
      for (const l of (p && Array.isArray(p.lines) ? p.lines : [])) {
        for (const w of (l && Array.isArray(l.words) ? l.words : [])) {
          const t = String(w && w.text ? w.text : '').trim();
          const bb = w && w.bbox;
          /* Los bordes de una tabla se leen como «|», «[» o «_»: sin una letra o un número no es una palabra. */
          if (!t || !bb || !/[\p{L}\p{N}]/u.test(t)) continue;
          out.push({ texto: t, x0: bb.x0, y0: bb.y0, x1: bb.x1, y1: bb.y1, confianza: Number.isFinite(w.confidence) ? w.confidence : null });
        }
      }
    }
  }
  return out;
}

/* Una imagen (File/Blob) → algo que se puede dibujar, con su tamaño. */
async function abrirImagen(archivo) {
  let fuente = null;
  try { fuente = typeof createImageBitmap === 'function' ? await createImageBitmap(archivo) : null; } catch { fuente = null; }
  if (!fuente) {
    fuente = await new Promise((resolve, reject) => {
      const url = URL.createObjectURL(archivo);
      const img = new Image();
      img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('imagen')); };
      img.src = url;
    });
  }
  const ancho = fuente.width || fuente.naturalWidth; const alto = fuente.height || fuente.naturalHeight;
  if (!ancho || !alto) throw new Error('imagen');
  return {
    lado: Math.max(ancho, alto),
    /* Un lienzo con la foto a ese lado mayor. */
    lienzo: async (lado) => {
      const k = lado / Math.max(ancho, alto);
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(ancho * k)); c.height = Math.max(1, Math.round(alto * k));
      const g = c.getContext('2d');
      g.imageSmoothingQuality = 'high';
      g.drawImage(fuente, 0, 0, c.width, c.height);
      return c;
    },
    cerrar: () => { if (typeof fuente.close === 'function') fuente.close(); },
  };
}

/* Leer una imagen con el tamaño de letra que mejor lee Tesseract (`ladoParaReleer`): una lectura a tamaño medio y, si la
   letra ha salido demasiado grande o pequeña, otra a la escala buena. */
async function leerConEscala(fuente, lector, onEstado, texto) {
  const lado1 = Math.min(LADO_PRIMERA_LECTURA, fuente.lado);
  onEstado({ texto, progreso: 0 });
  let palabras = palabrasDeResultado((await lector.recognize(await fuente.lienzo(lado1), {}, { blocks: true })).data);
  const lado2 = ladoParaReleer(alturaTipica(palabras), lado1, fuente.lado);
  if (lado2) {
    onEstado({ texto, progreso: 0 });
    palabras = palabrasDeResultado((await lector.recognize(await fuente.lienzo(lado2), {}, { blocks: true })).data);
  }
  return palabras;
}

/* Dónde sirve la aplicación lo que necesita el OCR (`vite.config.js`, `ocrLocal`): el worker, los dos núcleos y los
   datos del español, copiados tal cual de `node_modules` con un nombre fijo. Un nombre fijo y no el `?url` de Vite
   porque `tesseract.js` 7 pide el idioma como «directorio/spa.traineddata.gz» (pasarle los datos directamente no
   funciona en la 7.0.0: los confunde con el nombre del idioma). */
export const RUTA_OCR = '/ocr';
export const ARCHIVOS_OCR = Object.freeze({
  worker: 'worker.min.js',
  coreSimd: 'tesseract-core-simd-lstm.wasm.js',
  core: 'tesseract-core-lstm.wasm.js',
  idioma: 'spa.traineddata.gz',
});
/* El modo de segmentación de página: «automático» (3). El de `tesseract.js` por defecto (6, un solo bloque) no lee una
   tabla con bordes: con una imagen de prueba leía 6 palabras de 34 (`docs/22` §8). */
export const MODO_PAGINA = '3';
/* Los mensajes de diagnóstico de Tesseract («Estimating resolution as…», porque una foto no trae su resolución) van a
   `/dev/null` del propio worker en vez de a la consola como errores. Fijar la resolución (300 ppp) los quitaba también,
   pero empeoraba la lectura: con una captura de prueba se perdía una palabra corta. */

async function crearLector(onProgreso) {
  const { createWorker } = await import('tesseract.js');
  const base = absoluta(`${RUTA_OCR}/`);
  const w = await createWorker('spa', 1, {
    workerPath: `${base}${ARCHIVOS_OCR.worker}`,
    corePath: `${base}${haySimd() ? ARCHIVOS_OCR.coreSimd : ARCHIVOS_OCR.core}`,
    langPath: base.replace(/\/$/, ''),
    workerBlobURL: false,
    cacheMethod: 'none',
    logger: (m) => { if (onProgreso && m && typeof m.progress === 'number' && m.status === 'recognizing text') onProgreso(m.progress); },
  });
  await w.setParameters({ tessedit_pageseg_mode: MODO_PAGINA, debug_file: '/dev/null' });
  return w;
}

/**
 * Lee una foto o un PDF → `{ paginas: [palabras], error }`, sin interpretar nada.
 *   onEstado({ texto, progreso }) para la pantalla «Leyendo tu horario…».
 * Nunca lanza: un fallo vuelve como `error` en palabras.
 */
export async function leerArchivoDeHorario(archivo, { onEstado = () => {} } = {}) {
  if (!archivo) return { paginas: [], error: TEXTOS_OCR.tipo };
  const tipo = String(archivo.type || '').toLowerCase();
  const nombre = String(archivo.name || '').toLowerCase();
  const esPdf = tipo === 'application/pdf' || nombre.endsWith('.pdf');
  const esImagen = tipo.startsWith('image/') || /\.(jpe?g|png|webp|gif|bmp|heic|heif)$/.test(nombre);
  if (!esPdf && !esImagen) return { paginas: [], error: TEXTOS_OCR.tipo };
  if (!sePuedeLeer()) return { paginas: [], error: TEXTOS_OCR.sinSoporte };

  let lector = null;
  const conLector = async () => {
    if (!lector) { onEstado({ texto: TEXTOS_OCR.cargando, progreso: null }); lector = await crearLector((p) => onEstado({ texto: null, progreso: p })); }
    return lector;
  };
  try {
    if (esImagen) {
      let fuente;
      try { fuente = await abrirImagen(archivo); } catch { return { paginas: [], error: TEXTOS_OCR.noImagen }; }
      try {
        const w = await conLector();
        return { paginas: [await leerConEscala(fuente, w, onEstado, TEXTOS_OCR.leyendo(1, 1))], error: null };
      } finally { fuente.cerrar(); }
    }
    /* PDF: con texto, se usa su texto; una página sin texto (escaneada) se pinta y se lee con el OCR. */
    let pdf;
    try {
      pdf = await pdfjsLib.getDocument({ data: await archivo.arrayBuffer() }).promise;
    } catch { return { paginas: [], error: TEXTOS_OCR.noPdf }; }
    const total = Math.min(pdf.numPages, PAGINAS_MAXIMAS);
    const paginas = [];
    for (let n = 1; n <= total; n++) {
      onEstado({ texto: TEXTOS_OCR.leyendo(n, total), progreso: null });
      const pagina = await pdf.getPage(n);
      const vista = pagina.getViewport({ scale: 1 });
      const contenido = await pagina.getTextContent();
      const conTexto = palabrasDePdf(contenido.items, vista.height);
      if (conTexto.length >= PALABRAS_MINIMAS_PDF) { paginas.push(conTexto); continue; }
      /* Escaneada: la página se pinta al tamaño que pida la lectura (hasta el tope), como una foto. */
      const ladoPdf = Math.max(vista.width, vista.height);
      const fuente = {
        lado: LADO_TOPE_PDF,
        lienzo: async (lado) => {
          const v = pagina.getViewport({ scale: lado / ladoPdf });
          const c = document.createElement('canvas');
          c.width = Math.round(v.width); c.height = Math.round(v.height);
          await pagina.render({ canvasContext: c.getContext('2d'), viewport: v }).promise;
          return c;
        },
      };
      const w = await conLector();
      paginas.push(await leerConEscala(fuente, w, onEstado, TEXTOS_OCR.leyendo(n, total)));
    }
    return { paginas, error: null };
  } catch {
    return { paginas: [], error: TEXTOS_OCR.fallo };
  } finally {
    if (lector) { try { await lector.terminate(); } catch { /* ya cerrado */ } }
  }
}
