// Buscador de habilidades de JosStyle — núcleo (Entorno 3).
//
// Funciones PURAS: no tocan la red ni el disco. Las fuentes viven en
// `fuentes.mjs` y la línea de órdenes en `buscar.mjs`. Así todo lo que decide
// —cómo se entiende una necesidad, qué licencia permite qué, cómo se puntúa—
// se prueba sin conexión (`test.mjs`).
//
// ⚠️ Esto es una herramienta de DESARROLLO. No forma parte de la aplicación:
// vive fuera de `src/`, Vite no la empaqueta y ninguna pantalla la importa.

// ───────────────────────────── Texto ─────────────────────────────

export function normalizar(texto) {
  return String(texto ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9.+#\-\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

const VACIAS = new Set(
  ('a al algo como con de del el en es esta este existe hay la las lo los me mi mis necesito ' +
   'necesitamos para pero por que quiero queremos se sea ser sin sobre su sus tener un una uno ' +
   'unos unas y o u ya buscar busca encontrar algo alguna alguno libreria herramienta solucion ' +
   'escribe escriba dice diga hace haga pueda puede poder usar usa lo que cosa cosas manera forma bien mejor ' +
   'crear generar hacer gestionar manejar trabajar ayude ayuda ayudar claude code skill skills ' +
   'the of for and to in with a an')
    .split(' '),
)

// Vocabulario español → términos de búsqueda en inglés. Determinista: es lo que
// permite escribir la necesidad «como se habla» sin una IA generativa (DA-09 no
// se aplica a una herramienta de desarrollo, pero tampoco hace falta). Cada
// entrada son las palabras (normalizadas) que la activan y lo que añade.
// ⚠️ Una entrada nueva va aquí, nunca a un `if` del buscador.
export const VOCABULARIO = [
  { si: ['lenguaje natural', 'entender frases', 'entienda', 'entender', 'comprension', 'comprender'], en: ['nlp', 'natural language understanding', 'nlu'] },
  { si: ['lematizar', 'lematizacion', 'lemas', 'raiz de las palabras', 'conjugar', 'verbos'], en: ['stemmer', 'lemmatizer'] },
  { si: ['intencion', 'intenciones'], en: ['intent classification', 'intent recognition'] },
  { si: ['asistente', 'chatbot', 'chat', 'conversacion', 'conversacional'], en: ['chatbot', 'conversational assistant'] },
  { si: ['agente', 'agentes'], en: ['ai agent', 'agent framework'] },
  { si: ['espanol', 'castellano'], en: ['spanish'], calificador: true },
  { si: ['local', 'sin conexion', 'offline', 'en el navegador', 'navegador', 'dispositivo'], en: ['browser', 'offline'], calificador: true },
  { si: ['busqueda', 'buscador', 'buscar texto'], en: ['search', 'full text search'] },
  { si: ['difusa', 'difuso', 'aproximada', 'erratas', 'faltas de ortografia', 'tolerante'], en: ['fuzzy search', 'typo tolerance'] },
  { si: ['semantica', 'semantico', 'significado', 'similitud'], en: ['semantic search', 'embeddings', 'vector search'] },
  { si: ['fechas', 'fecha', 'horas', 'hora'], en: ['date parsing', 'natural language date'] },
  { si: ['calendario', 'horario', 'horarios', 'agenda'], en: ['calendar', 'scheduler'] },
  { si: ['recurrencia', 'recurrente', 'repeticion'], en: ['rrule', 'recurrence'] },
  { si: ['grafica', 'graficas', 'grafico', 'graficos'], en: ['chart', 'charts'] },
  { si: ['animacion', 'animaciones', 'movimiento'], en: ['animation'] },
  { si: ['arrastrar', 'reordenar', 'ordenar'], en: ['drag and drop', 'sortable'] },
  { si: ['notificacion', 'notificaciones', 'avisos', 'recordatorios'], en: ['notifications', 'web push'] },
  { si: ['codigo de barras', 'escaner', 'escanear'], en: ['barcode scanner'] },
  { si: ['pdf'], en: ['pdf'] },
  { si: ['excel', 'hoja de calculo'], en: ['xlsx', 'spreadsheet'] },
  { si: ['imagen', 'imagenes', 'foto', 'fotos'], en: ['image', 'image processing'] },
  { si: ['comprimir', 'reducir'], en: ['compression', 'resize'] },
  { si: ['sin conexion', 'service worker', 'pwa'], en: ['service worker', 'pwa', 'offline'] },
  { si: ['sincronizacion', 'sincronizar', 'conflictos'], en: ['sync', 'offline first', 'crdt'] },
  { si: ['nutricion', 'alimentos', 'calorias'], en: ['nutrition', 'food database'] },
  { si: ['ejercicios', 'gimnasio', 'entrenamiento', 'fitness'], en: ['exercise database', 'workout'] },
  { si: ['sueno', 'dormir'], en: ['sleep tracking'] },
  { si: ['habitos', 'rachas'], en: ['habit tracker', 'streak'] },
  { si: ['traduccion', 'traducir', 'idiomas'], en: ['i18n', 'translation'] },
  { si: ['accesibilidad'], en: ['accessibility', 'a11y'] },
  { si: ['pruebas', 'tests'], en: ['testing'] },
  { si: ['clasificar', 'clasificacion', 'categorizar'], en: ['classification', 'classifier'] },
  { si: ['reglas', 'motor de reglas'], en: ['rules engine'] },
  { si: ['estadistica', 'estadisticas', 'tendencias', 'correlacion'], en: ['statistics', 'trend'] },
  // Necesidades de DESARROLLO (skills, servidores MCP, plugins de Claude Code).
  { si: ['presentacion', 'presentaciones', 'diapositivas', 'powerpoint'], en: ['pptx', 'slides', 'presentation'] },
  { si: ['word', 'docx', 'documento de texto'], en: ['docx', 'word document'] },
  { si: ['diseno', 'interfaz', 'maquetacion', 'frontend'], en: ['frontend design', 'ui design'] },
  { si: ['revisar codigo', 'revision de codigo', 'code review'], en: ['code review'] },
  { si: ['seguridad', 'vulnerabilidades', 'auditoria de seguridad'], en: ['security', 'security audit'] },
  { si: ['base de datos', 'sql', 'postgres'], en: ['database', 'postgres'] },
  { si: ['desplegar', 'despliegue', 'deploy'], en: ['deploy', 'deployment'] },
  { si: ['correo', 'email', 'gmail'], en: ['email'] },
  { si: ['navegador automatico', 'automatizar navegador', 'capturas de pantalla', 'playwright'], en: ['browser automation', 'playwright'] },
  { si: ['documentacion', 'documentar'], en: ['documentation', 'docs'] },
  { si: ['commits', 'git', 'pull request'], en: ['git', 'github'] },
  { si: ['rendimiento', 'optimizar', 'lento'], en: ['performance', 'optimization'] },
]

// Convierte una necesidad escrita en español en: los términos que la activan,
// las consultas en inglés que se lanzarán y las palabras sueltas que quedan
// (que se usan tal cual: un nombre propio como «react» o «supabase»).
export function entenderNecesidad(necesidad) {
  const texto = ` ${normalizar(necesidad)} `
  const activadas = []
  const terminos = []
  const conceptos = []      // grupos de términos de lo que hace la pieza
  const calificadores = []  // grupos de «dónde / en qué idioma»: acotan, no definen
  let resto = texto
  for (const e of VOCABULARIO) {
    const hit = e.si.find((p) => texto.includes(` ${p} `))
    if (hit) {
      activadas.push(hit)
      for (const t of e.en) if (!terminos.includes(t)) terminos.push(t)
      ;(e.calificador ? calificadores : conceptos).push(e.en)
      for (const p of e.si) resto = resto.split(` ${p} `).join(' ')
    }
  }
  const sueltas = resto.split(' ').filter((w) => w.length > 2 && !VACIAS.has(w))
  return { activadas, terminos, conceptos, calificadores, sueltas, consultas: construirConsultas(conceptos, calificadores, sueltas) }
}

// Pocas consultas y cortas: la búsqueda de GitHub sin clave admite 10 por
// minuto, y una consulta con diez palabras no devuelve nada. Una consulta por
// concepto (su primer término), con el calificador más útil si lo hay; un
// calificador solo («browser offline») no es una búsqueda, es ruido.
export function construirConsultas(conceptos, calificadores = [], sueltas = [], max = 3) {
  const extra = sueltas.slice(0, 2).join(' ')
  const cal = calificadores.find((g) => g[0] === 'spanish')?.[0] || ''
  const out = []
  for (const g of conceptos) {
    if (out.length >= max) break
    out.push([g[0], cal, extra].filter(Boolean).join(' '))
  }
  if (out.length < max && conceptos[0]?.[1]) out.push([conceptos[0][1], extra].filter(Boolean).join(' '))
  if (out.length === 0 && (extra || calificadores.length)) out.push([extra, ...calificadores.map((g) => g[0])].filter(Boolean).join(' '))
  return [...new Set(out)].slice(0, max)
}

// Relevancia: qué parte de los CONCEPTOS de la necesidad aparece en el nombre,
// la descripción o las palabras clave. De 0 a 1. Los calificadores suman un
// poco, pero sin ningún concepto la relevancia es 0: un paquete muy bueno de
// otra cosa no es una respuesta.
export function relevancia(c, entendida) {
  const t = ` ${normalizar([c.nombre, c.paquete, c.descripcion, ...(c.palabrasClave || [])].join(' ')).replace(/[-_/.]/g, ' ')} `
  const casa = (g) => g.some((term) => term.split(' ').every((w) => t.includes(` ${w}`)))
  const grupos = entendida.conceptos || []
  const sueltas = entendida.sueltas || []
  if (grupos.length === 0 && sueltas.length === 0) return 0
  const hits = grupos.filter(casa).length + sueltas.filter((w) => t.includes(` ${w}`)).length
  const base = hits / (grupos.length + sueltas.length)
  if (base === 0) return 0
  const cal = (entendida.calificadores || []).filter(casa).length
  return Math.min(1, Math.round((base + 0.1 * cal) * 100) / 100)
}

// ───────────────────────────── Licencias ─────────────────────────────
//
// Las tres preguntas que pide distinguir: ¿es gratis?, ¿es código abierto?,
// ¿permite uso comercial en una PWA de código cerrado? Una licencia
// desconocida o ausente NO se da por buena: sin licencia, legalmente no se
// puede usar.

export const LICENCIAS = {
  permisiva: {
    ids: ['MIT', 'MIT-0', 'ISC', '0BSD', 'BSD-2-CLAUSE', 'BSD-3-CLAUSE', 'APACHE-2.0', 'UNLICENSE', 'CC0-1.0', 'ZLIB', 'BLUEOAK-1.0.0', 'PYTHON-2.0'],
    codigoAbierto: true, comercial: 'si',
    texto: 'Permisiva: uso comercial permitido; conservar el aviso de copyright.',
  },
  copyleftDebil: {
    ids: ['LGPL-2.1', 'LGPL-2.1-ONLY', 'LGPL-2.1-OR-LATER', 'LGPL-3.0', 'LGPL-3.0-ONLY', 'LGPL-3.0-OR-LATER', 'MPL-2.0', 'EPL-2.0'],
    codigoAbierto: true, comercial: 'con_condiciones',
    texto: 'Copyleft débil: uso comercial posible, pero los cambios a ESE código se publican. Revisar antes de empaquetarlo.',
  },
  copyleftFuerte: {
    ids: ['GPL-2.0', 'GPL-2.0-ONLY', 'GPL-2.0-OR-LATER', 'GPL-3.0', 'GPL-3.0-ONLY', 'GPL-3.0-OR-LATER', 'AGPL-3.0', 'AGPL-3.0-ONLY', 'AGPL-3.0-OR-LATER'],
    codigoAbierto: true, comercial: 'incompatible',
    texto: 'Copyleft fuerte: obligaría a publicar el código de JosStyle. No apto para una aplicación cerrada.',
  },
  noComercial: {
    ids: ['CC-BY-NC-4.0', 'CC-BY-NC-SA-4.0', 'SSPL-1.0', 'BUSL-1.1', 'ELASTIC-2.0', 'COMMONS-CLAUSE', 'POLYFORM-NONCOMMERCIAL-1.0.0'],
    codigoAbierto: false, comercial: 'no',
    texto: 'Código visible pero NO abierto: prohíbe o limita el uso comercial.',
  },
}

export function clasificarLicencia(spdx) {
  const id = String(spdx ?? '').trim().toUpperCase()
  if (!id || id === 'NOASSERTION' || id === 'NONE' || id === 'UNLICENSED' || id === 'SEE LICENSE IN LICENSE') {
    return { clase: 'sin_licencia', codigoAbierto: false, comercial: 'no', texto: 'Sin licencia declarada: no se puede usar hasta aclararla.' }
  }
  // Expresiones SPDX «A OR B»: vale la más permisiva; «A AND B»: la más restrictiva.
  if (id.includes(' OR ')) {
    const partes = id.replace(/[()]/g, '').split(' OR ').map(clasificarLicencia)
    return partes.sort((a, b) => ORDEN_COMERCIAL[a.comercial] - ORDEN_COMERCIAL[b.comercial])[0]
  }
  if (id.includes(' AND ')) {
    const partes = id.replace(/[()]/g, '').split(' AND ').map(clasificarLicencia)
    return partes.sort((a, b) => ORDEN_COMERCIAL[b.comercial] - ORDEN_COMERCIAL[a.comercial])[0]
  }
  for (const [clase, l] of Object.entries(LICENCIAS)) {
    if (l.ids.includes(id)) return { clase, codigoAbierto: l.codigoAbierto, comercial: l.comercial, texto: l.texto }
  }
  return { clase: 'desconocida', codigoAbierto: null, comercial: 'revisar', texto: `Licencia «${spdx}» no catalogada: leerla antes de usar nada.` }
}

const ORDEN_COMERCIAL = { si: 0, con_condiciones: 1, revisar: 2, incompatible: 3, no: 4 }

// ───────────────────────────── Banderas ─────────────────────────────
//
// Señales para MIRAR, no veredictos: salen de la descripción y las palabras
// clave, así que pueden fallar en los dos sentidos. Cada una dice por qué.

const SEÑALES = [
  { id: 'ia_generativa', patron: /\b(openai|gpt-?\d|chatgpt|anthropic|claude|gemini|llm|langchain|ollama|mistral|llama)\b/,
    texto: 'Depende o habla de un modelo generativo: dentro de la aplicación chocaría con DA-09 (solo la IA libre Premium puede usarlo).' },
  { id: 'servicio_externo', patron: /\b(api key|apikey|saas|cloud service|hosted|requires an account|subscription)\b/,
    texto: 'Parece necesitar un servicio externo o una cuenta: coste, privacidad y disponibilidad dependen de un tercero.' },
  { id: 'solo_node', patron: /\b(node\.?js only|native addon|node-gyp|binding|cli tool|command line)\b/,
    texto: 'Puede no funcionar en el navegador (la aplicación es una PWA).' },
  { id: 'python', patron: /\b(python|pip install|pytorch|tensorflow)\b/,
    texto: 'Ecosistema Python: no se integra directamente en una PWA de JavaScript.' },
]

// Dependencias que delatan código pensado para un servidor (bases de datos,
// variables de entorno, sistema de archivos). Ampliable.
export const DEPENDENCIAS_DE_SERVIDOR = ['mongoose', 'mongodb', 'pg', 'mysql', 'mysql2', 'redis', 'ioredis', 'memjs', 'dotenv', 'sqlite3', 'better-sqlite3', 'express', 'fs-extra', 'node-gyp', 'sharp', 'canvas', 'puppeteer']

export function banderas(c) {
  const texto = normalizar([c.descripcion, ...(c.palabrasClave || [])].join(' '))
  const out = SEÑALES.filter((s) => s.patron.test(texto)).map((s) => ({ id: s.id, texto: s.texto }))
  if (c.lenguaje && !/^(javascript|typescript)$/i.test(c.lenguaje)) {
    out.push({ id: 'lenguaje', texto: `Escrito en ${c.lenguaje}: integrarlo en JosStyle exigiría reescribirlo o un servicio aparte.` })
  }
  const servidor = (c.nombresDependencias || []).filter((d) => DEPENDENCIAS_DE_SERVIDOR.includes(d))
  if (servidor.length) out.push({ id: 'dependencias_servidor', texto: `Depende de piezas de servidor (${servidor.join(', ')}): no apto tal cual para la PWA; habría que importar solo el archivo concreto o descartarlo.` })
  if (c.subpaqueteMonorrepo) out.push({ id: 'monorrepo', texto: 'Subpaquete de un monorrepo: las estrellas son del repositorio entero, no de esta pieza. Mirar sus descargas.' })
  if (c.scriptInstalacion) out.push({ id: 'script_instalacion', texto: 'Ejecuta un script al instalarse: revisar qué hace antes de añadirlo.' })
  if (c.archivado) out.push({ id: 'archivado', texto: 'Repositorio archivado: ya no se mantiene.' })
  if (c.deprecado) out.push({ id: 'deprecado', texto: 'Paquete marcado como obsoleto en npm.' })
  if (c.vulnerabilidades > 0) out.push({ id: 'vulnerabilidades', texto: `${c.vulnerabilidades} aviso(s) de seguridad conocidos en la última versión.` })
  return out
}

// ───────────────────────────── Evaluación ─────────────────────────────
//
// Seis criterios de 0 a 10, cada uno con su motivo escrito. El total es una
// media ponderada y SOLO ORDENA: la recomendación la decide quien lee las
// fichas (Entorno 3 propone, Entorno 1 decide). Nada de cajas negras.

export const PESOS = { adopcion: 2, actividad: 2, madurez: 1, seguridad: 1.5, licencia: 2, compatibilidad: 2 }

export function diasDesde(fechaISO, hoy = new Date()) {
  if (!fechaISO) return null
  const t = Date.parse(fechaISO)
  if (Number.isNaN(t)) return null
  return Math.floor((hoy.getTime() - t) / 86400000)
}

const escala = (v, pasos) => { let p = 0; for (const [umbral, puntos] of pasos) if (v >= umbral) p = puntos; return p }
export const escalaPublica = escala

// Lo que la necesidad pide y la candidata no declara. Hoy: el idioma. Una
// librería de lenguaje natural sin soporte de español no sirve a JosStyle por
// buena que sea.
const TERMINOS_DE_IDIOMA = ['nlp', 'natural language understanding', 'nlu', 'intent classification', 'intent recognition', 'date parsing', 'natural language date', 'stemmer', 'lemmatizer', 'chatbot', 'conversational assistant']

export function avisosDeNecesidad(c, entendida) {
  const pideEspanol = (entendida?.calificadores || []).some((g) => g.includes('spanish'))
  // Solo importa en piezas que dependen del idioma: una distancia de Levenshtein
  // o un buscador difuso funcionan igual en español.
  const dependeDelIdioma = (entendida?.terminos || []).some((t) => TERMINOS_DE_IDIOMA.includes(t))
  if (!pideEspanol || !dependeDelIdioma) return []
  const t = normalizar([c.nombre, c.paquete, c.descripcion, ...(c.palabrasClave || [])].join(' '))
  if (/\b(spanish|espanol|multilingual|multi-language|languages|lang-es|i18n)\b/.test(t) || /(^|[-_/])es($|[-_/])/.test(c.paquete || '')) return []
  return [{ id: 'sin_espanol', texto: 'No declara soporte de español: comprobarlo antes de nada (muchas librerías de lenguaje natural son solo de inglés).' }]
}

export function evaluar(c, hoy = new Date(), entendida = null) {
  const criterios = {}

  const estrellas = c.estrellas ?? null
  const descargas = c.descargasSemana ?? null
  if (estrellas === null && descargas === null) {
    criterios.adopcion = { puntos: null, motivo: 'Sin datos de adopción.' }
  } else {
    const pe = estrellas === null || c.subpaqueteMonorrepo ? 0 : escala(estrellas, [[0, 1], [50, 3], [300, 5], [1000, 7], [5000, 9], [20000, 10]])
    const pd = descargas === null ? 0 : escala(descargas, [[0, 1], [500, 3], [5000, 5], [50000, 7], [500000, 9], [5000000, 10]])
    criterios.adopcion = { puntos: Math.max(pe, pd), motivo: [estrellas !== null && `${estrellas} estrellas`, descargas !== null && `${descargas} descargas/semana`].filter(Boolean).join(' · ') }
  }

  const dias = diasDesde(c.ultimaActividad, hoy)
  criterios.actividad = dias === null
    ? { puntos: null, motivo: 'Sin fecha de última actividad.' }
    : { puntos: c.archivado ? 0 : escala(-dias, [[-100000, 1], [-1095, 3], [-730, 5], [-365, 7], [-180, 9], [-60, 10]]),
        motivo: c.archivado ? 'Archivado.' : `Última actividad hace ${dias} días.` }

  const edad = diasDesde(c.creado, hoy)
  criterios.madurez = edad === null
    ? { puntos: null, motivo: 'Sin fecha de creación.' }
    : { puntos: escala(edad, [[0, 2], [180, 4], [365, 6], [730, 8], [1460, 10]]), motivo: `Existe desde hace ${Math.round(edad / 365 * 10) / 10} años.` }

  const sc = c.scorecard ?? null
  const vul = c.vulnerabilidades ?? null
  if (sc === null && vul === null) {
    criterios.seguridad = { puntos: null, motivo: 'Sin OpenSSF Scorecard ni datos de avisos.' }
  } else {
    let p = sc === null ? 5 : Math.round(sc)
    if (vul > 0) p = Math.max(0, p - 4)
    criterios.seguridad = { puntos: p, motivo: [sc !== null && `Scorecard ${sc}/10`, vul !== null && `${vul} aviso(s)`].filter(Boolean).join(' · ') }
  }

  const lic = clasificarLicencia(c.licencia)
  criterios.licencia = { puntos: { si: 10, con_condiciones: 5, revisar: 2, incompatible: 0, no: 0 }[lic.comercial], motivo: `${c.licencia || 'ninguna'} — ${lic.texto}` }

  const bs = [...banderas(c), ...avisosDeNecesidad(c, entendida)]
  let compat = 10
  const malas = { ia_generativa: 6, python: 8, lenguaje: 7, solo_node: 4, servicio_externo: 4, archivado: 3, deprecado: 5, script_instalacion: 1, sin_espanol: 4, dependencias_servidor: 6 }
  for (const b of bs) compat -= malas[b.id] ?? 0
  if (c.dependencias > 20) compat -= 2
  criterios.compatibilidad = { puntos: Math.max(0, compat),
    motivo: bs.length || c.dependencias > 20
      ? [...bs.map((b) => b.id), c.dependencias > 20 && `${c.dependencias} dependencias`].filter(Boolean).join(', ')
      : 'Sin señales en contra (heurística: confirmar a mano).' }

  let suma = 0, peso = 0
  for (const [k, w] of Object.entries(PESOS)) {
    if (criterios[k].puntos !== null) { suma += criterios[k].puntos * w; peso += w }
  }
  const total = peso ? Math.round((suma / peso) * 10) / 10 : null
  // Una licencia que impide el uso comercial no puede salir recomendada por
  // muchas estrellas que tenga.
  const bloqueado = lic.comercial === 'no' || lic.comercial === 'incompatible'
  return { total, bloqueado, licencia: lic, banderas: bs, criterios }
}

// Orden final: la calidad pesa, pero escalada por lo que encaja. Con
// relevancia 0 no se ordena (no entra). Bloqueados (licencia) siempre al final.
export function ordenFinal(c) {
  const e = c.evaluacion
  if (!e) return 0
  return (e.bloqueado ? -100 : 0) + (e.total ?? 0) * (0.4 + 0.6 * (c.relevancia ?? 1))
}

// ───────────────────────────── Fusión ─────────────────────────────
//
// npm y GitHub devuelven el mismo proyecto dos veces. Se une por el
// repositorio (normalizado); si no lo hay, por el nombre del paquete.

export function claveRepo(url) {
  const m = String(url ?? '').toLowerCase().match(/github\.com[/:]([^/\s]+)\/([^/\s#?]+)/)
  return m ? `github.com/${m[1]}/${m[2].replace(/\.git$/, '')}` : null
}

// `@medusajs/search-postgres` vive en `medusajs/medusa`: si el nombre del
// paquete no se parece al del repositorio, es una pieza de un monorrepo.
export function esSubpaquete(paquete, repositorio) {
  const k = claveRepo(repositorio)
  if (!paquete || !k) return false
  const repo = k.split('/').pop().replace(/\.js$/, '')
  const nombre = paquete.replace(/^@[^/]+\//, '').replace(/\.js$/, '')
  const a = normalizar(repo).replace(/[^a-z0-9]/g, '')
  const b = normalizar(nombre).replace(/[^a-z0-9]/g, '')
  return !(a.includes(b) || b.includes(a))
}

export function fusionar(listas) {
  const porClave = new Map()
  for (const c of listas.flat()) {
    const k = claveRepo(c.repositorio) || (c.paquete ? `npm:${c.paquete}` : `nombre:${normalizar(c.nombre)}`)
    const previo = porClave.get(k)
    if (!previo) { porClave.set(k, { ...c, id: k, fuentes: [...(c.fuentes || [])] }); continue }
    for (const [campo, v] of Object.entries(c)) {
      if (campo === 'fuentes') continue
      if (previo[campo] === undefined || previo[campo] === null || previo[campo] === '') previo[campo] = v
    }
    for (const f of c.fuentes || []) if (!previo.fuentes.includes(f)) previo.fuentes.push(f)
  }
  return [...porClave.values()].map((c) => ({ ...c, subpaqueteMonorrepo: esSubpaquete(c.paquete, c.repositorio) }))
}

// ───────────────────────────── Registro ─────────────────────────────
//
// `registro.json` es la memoria entre sesiones: qué se investigó, para qué y
// qué se decidió. Buscar en él ANTES de salir a la red es lo que evita repetir.

export function buscarEnRegistro(registro, necesidad) {
  const { terminos, sueltas } = entenderNecesidad(necesidad)
  const claves = [...terminos, ...sueltas].map(normalizar)
  const puntuar = (texto) => {
    const t = normalizar(texto)
    return claves.reduce((n, k) => n + (k && t.includes(k) ? 1 : 0), 0)
  }
  const investigaciones = (registro.investigaciones || [])
    .map((inv) => ({ inv, p: puntuar([inv.necesidad, ...(inv.terminos || []), inv.conclusion].join(' ')) }))
    .filter((x) => x.p > 0).sort((a, b) => b.p - a.p).map((x) => x.inv)
  const soluciones = Object.values(registro.soluciones || {})
    .map((s) => ({ s, p: puntuar([s.nombre, s.descripcion, ...(s.usos || [])].join(' ')) }))
    .filter((x) => x.p > 0).sort((a, b) => b.p - a.p).map((x) => x.s)
  return { investigaciones, soluciones }
}

// Añade una investigación al registro SIN pisar lo que ya había: las fichas se
// actualizan con los datos nuevos pero conservan el veredicto y las notas que
// puso una persona (o un entorno) a mano.
export function anotarInvestigacion(registro, { necesidad, terminos, candidatos, fecha }) {
  const r = { version: 1, soluciones: { ...(registro.soluciones || {}) }, investigaciones: [...(registro.investigaciones || [])] }
  for (const c of candidatos) {
    const previa = r.soluciones[c.id] || {}
    r.soluciones[c.id] = {
      ...previa,
      id: c.id, nombre: c.nombre, paquete: c.paquete ?? previa.paquete ?? null, repositorio: c.repositorio ?? previa.repositorio ?? null,
      descripcion: c.descripcion ?? previa.descripcion ?? '', licencia: c.licencia ?? previa.licencia ?? null,
      datos: { estrellas: c.estrellas ?? null, descargasSemana: c.descargasSemana ?? null, ultimaActividad: c.ultimaActividad ?? null, scorecard: c.scorecard ?? null, vulnerabilidades: c.vulnerabilidades ?? null, fecha },
      evaluacion: c.evaluacion ? { total: c.evaluacion.total, bloqueado: c.evaluacion.bloqueado } : previa.evaluacion ?? null,
      usos: [...new Set([...(previa.usos || []), necesidad])],
      veredicto: previa.veredicto ?? 'sin_revisar',
      notas: previa.notas ?? '',
    }
  }
  r.investigaciones.push({ fecha, necesidad, terminos, candidatos: candidatos.map((c) => c.id), conclusion: '', estado: 'abierta' })
  return r
}

export const VEREDICTOS = ['sin_revisar', 'recomendada', 'candidata', 'descartada', 'integrada']

// ───────────────────────────── Informe ─────────────────────────────

export function informeMarkdown({ necesidad, entendida, previos, candidatos, fecha }) {
  const l = []
  l.push(`# Búsqueda: ${necesidad}`, '', `_${fecha} · Entorno 3 — Buscador de habilidades_`, '')
  l.push(`**Entendido como:** ${entendida.terminos.join(', ') || '—'}${entendida.sueltas.length ? ` · palabras sueltas: ${entendida.sueltas.join(', ')}` : ''}`)
  l.push(`**Consultas lanzadas:** ${entendida.consultas.map((q) => `\`${q}\``).join(' · ') || '—'}`, '')
  if (previos.investigaciones.length || previos.soluciones.length) {
    l.push('## Ya investigado antes', '')
    for (const inv of previos.investigaciones.slice(0, 5)) l.push(`- ${inv.fecha}: «${inv.necesidad}» — ${inv.estado}${inv.conclusion ? ` — ${inv.conclusion}` : ''}`)
    for (const s of previos.soluciones.slice(0, 8)) l.push(`- **${s.nombre}** — veredicto: ${s.veredicto}${s.notas ? ` — ${s.notas}` : ''}`)
    l.push('')
  }
  l.push('## Candidatos (por relevancia y después por calidad; los números solo ordenan)', '')
  l.push('| # | Nombre | Relevancia | Total | Licencia (uso comercial) | Adopción | Actividad | Señales |', '|---|---|---|---|---|---|---|---|')
  candidatos.forEach((c, i) => {
    const e = c.evaluacion
    l.push(`| ${i + 1} | ${c.nombre}${c.paquete && c.paquete !== c.nombre ? ` (\`${c.paquete}\`)` : ''} | ${c.relevancia ?? '—'} | ${e.bloqueado ? '⛔ ' : ''}${e.total ?? '—'} | ${c.licencia || '—'} (${e.licencia.comercial}) | ${e.criterios.adopcion.motivo || '—'} | ${e.criterios.actividad.motivo} | ${e.banderas.map((b) => b.id).join(', ') || '—'} |`)
  })
  l.push('', '## Fichas', '')
  for (const c of candidatos) {
    const e = c.evaluacion
    l.push(`### ${c.nombre}`, '')
    if (c.descripcion) l.push(`${c.descripcion}`, '')
    l.push(`- Repositorio: ${c.repositorio || '—'} · Paquete npm: ${c.paquete || '—'} · Fuentes: ${c.fuentes.join(', ')}`)
    for (const [k, v] of Object.entries(e.criterios)) l.push(`- ${k}: ${v.puntos ?? '—'}/10 — ${v.motivo}`)
    for (const b of e.banderas) l.push(`- ⚠️ ${b.texto}`)
    l.push('')
  }
  l.push('---', '_Datos de npm, GitHub y deps.dev en el momento de la búsqueda. Las señales son heurísticas: confirmar leyendo el código y la licencia antes de proponer nada a Entorno 1._')
  return l.join('\n')
}
