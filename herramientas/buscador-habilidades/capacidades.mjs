// Buscador universal — PROYECTOS: capacidades, clase de solución y veredicto
// «¿lo resuelve?» (Entorno 3). Funciones PURAS, sin red.
//
// Coincidir con las palabras no basta. Un proyecto RESUELVE una necesidad si
// su README, sus topics y su descripción traen EVIDENCIAS de la capacidad
// pedida —«long-term memory for agents», no solo «memory»—, y no es una lista,
// un tutorial, un fork o algo abandonado. Cada veredicto lleva las frases del
// README que lo prueban: se puede comprobar a mano, no es una caja negra.
//
// Sin IA generativa ni embeddings: un catálogo de capacidades, determinista y
// ampliable. ⚠️ Una capacidad nueva es UNA entrada de CAPACIDADES, nunca un
// `if` del motor.

import { normalizar, entenderNecesidad } from './nucleo.mjs'
import { CAPACIDADES, CATEGORIAS, GLOSARIO, RELLENO_PROVISIONAL } from './catalogoCapacidades.mjs'

// ───────────────────────────── Capacidades ─────────────────────────────
//
// El catálogo (datos) vive en catalogoCapacidades.mjs. Aquí se reexporta con
// `export { }` —nunca `export … from`, que no crea el nombre en este archivo—.
export { CAPACIDADES, CATEGORIAS, GLOSARIO }

// Clases de solución. Una por resultado; la decide `clasificar`.
export const CLASES = {
  skill: 'Skill de Claude Code',
  biblioteca: 'Biblioteca (código que se importa)',
  herramienta: 'Herramienta (CLI o utilidad de desarrollo)',
  agente: 'Agente o framework de agentes',
  aplicacion: 'Aplicación completa',
  plantilla: 'Plantilla o proyecto base',
  servidor_mcp: 'Servidor MCP',
  modelo: 'Modelo de IA',
  lista: 'Lista o material de aprendizaje (no es una solución)',
}

// La necesidad puede pedir una clase («una aplicación», «un agente»). Solo la
// clase: «agente» también es una capacidad (agente_automatizacion).
const PIDE_CLASE = [
  ['aplicacion', ['aplicacion', 'aplicaciones', 'app', 'apps', 'programa completo']],
  ['biblioteca', ['biblioteca', 'bibliotecas', 'libreria', 'librerias', 'paquete', 'sdk']],
  ['herramienta', ['herramienta de linea de ordenes', 'cli', 'utilidad']],
  ['agente', ['un agente', 'agentes de ia', 'framework de agentes']],
  ['plantilla', ['plantilla', 'plantillas', 'proyecto base', 'starter', 'boilerplate']],
  ['modelo', ['modelo de ia', 'modelos de ia', 'modelo entrenado']],
  ['servidor_mcp', ['servidor mcp', 'servidores mcp']],
]

// Restricciones que cambian la evaluación, no la búsqueda.
const RESTRICCIONES = [
  ['codigo_abierto', ['codigo abierto', 'open source', 'libre', 'opensource']],
  ['josstyle', ['jos style', 'josstyle', 'nuestra app', 'nuestra aplicacion', 'integrar', 'integrarlo', 'adaptar', 'podamos adaptar', 'reutilizar']],
  ['local', ['local', 'autoalojado', 'self hosted', 'self-hosted', 'en mi servidor', 'sin nube']],
  ['gratis', ['gratis', 'gratuito', 'gratuita', 'sin coste', 'sin pagar']],
]

const contiene = (texto, frase) => ` ${texto} `.includes(` ${frase} `)
// `normalizar` conserva los puntos (versiones, «node.js»): al final de una
// palabra sobran, o «vídeo.» no sería «video».
const limpio = (texto) => normalizar(texto).replace(/[.,;:!?]+(?=\s|$)/g, '').replace(/\s+/g, ' ').trim()

// Cuando solo se pide «algo que podamos integrar en JosStyle», la capacidad es
// encajar con su tecnología: React + Vite, PWA, Supabase, Vercel.
export const CAPACIDAD_JOSSTYLE = {
  id: 'encaja_josstyle', nombre: 'Encaja con la tecnología de JosStyle', si: [],
  consultas: ['react supabase app', 'react pwa app'], topics: ['supabase', 'pwa', 'react-app', 'progressive-web-app', 'react', 'vite'],
  fuertes: ['react', 'supabase', 'progressive web app', 'pwa', 'vite'], debiles: ['typescript', 'javascript', 'tailwind', 'vercel', 'next.js', 'nextjs'],
}

// Entiende una necesidad de PROYECTO: qué capacidades pide (pueden ser
// varias), cuáles están cerca, qué clase de solución y con qué restricciones.
//
// Se reconoce la frase MÁS LARGA primero y se quita de la petición, para que
// «lista de la compra» no active también «tareas» ni «planificador de comidas»
// active «nutrición». Si no coincide ninguna capacidad, se fabrica una
// PROVISIONAL con las palabras traducidas por el GLOSARIO: se busca igual, pero
// su veredicto nunca pasa de «parcial» y queda marcada como poco fiable.
export const MAX_CAPACIDADES = 4

function fraseMasLarga(texto, frases) {
  let mejor = null
  for (const p of frases) if (contiene(texto, p) && (!mejor || p.length > mejor.length)) mejor = p
  return mejor
}

export function entenderProyecto(necesidad) {
  const t = limpio(necesidad)
  let resto = t
  const capacidades = []
  for (;;) {
    let elegida = null
    for (const c of CAPACIDADES) {
      if (capacidades.some((x) => x.id === c.id)) continue
      const hit = fraseMasLarga(resto, c.si)
      if (hit && (!elegida || hit.length > elegida.hit.length)) elegida = { c, hit }
    }
    if (!elegida || capacidades.length >= MAX_CAPACIDADES) break
    capacidades.push({ ...elegida.c, activadaPor: elegida.hit })
    // Se quita la frase que la activó y cualquier otra suya que quede.
    for (const p of [elegida.hit, ...elegida.c.si]) resto = ` ${resto} `.split(` ${p} `).join(' ').replace(/\s+/g, ' ').trim()
  }
  const clasePedida = PIDE_CLASE.find(([, fr]) => fr.some((f) => contiene(t, f)))?.[0] || null
  const restricciones = RESTRICCIONES.filter(([, fr]) => fr.some((f) => contiene(t, f))).map(([id]) => id)
  for (const [, fr] of [...PIDE_CLASE, ...RESTRICCIONES]) for (const f of fr) resto = ` ${resto} `.split(` ${f} `).join(' ').trim()
  const significativas = resto.split(/\s+/).filter((w) => w.length > 2 && !RELLENO_PROVISIONAL.has(w) && !VACIAS_PROYECTO.has(w))
  if (capacidades.length === 0 && restricciones.includes('josstyle') && significativas.length === 0) {
    capacidades.push({ ...CAPACIDAD_JOSSTYLE, activadaPor: 'integrar en JosStyle' })
  }
  let provisional = null
  if (capacidades.length === 0) {
    provisional = capacidadProvisional(necesidad, significativas)
    if (provisional) capacidades.push(provisional)
  }
  const principales = new Set(capacidades.map((c) => c.id))
  const relacionadas = []
  for (const c of capacidades) for (const id of c.relacionadas || []) {
    if (principales.has(id) || relacionadas.some((r) => r.id === id)) continue
    const r = CAPACIDADES.find((x) => x.id === id)
    if (r) relacionadas.push({ id: r.id, nombre: r.nombre, categoria: r.categoria, desde: c.id })
  }
  return {
    necesidad: String(necesidad).trim(),
    capacidades,
    relacionadas,
    categorias: [...new Set(capacidades.map((c) => c.categoria).filter(Boolean))].map((id) => ({ id, nombre: CATEGORIAS[id] })),
    clasePedida,
    restricciones,
    // Palabras que ninguna capacidad ha explicado: si no hay capacidad, son la
    // base de la provisional; si la hay, se enseñan por si falta otra.
    palabrasSinCapacidad: capacidades.some((c) => c.provisional) ? [] : significativas,
    confianza: capacidades.length === 0 ? 'ninguna' : capacidades.some((c) => c.provisional) ? 'baja' : 'catalogo',
  }
}

// Palabras vacías propias de una petición de proyecto (además de las del
// glosario de relleno): no describen ninguna capacidad.
const VACIAS_PROYECTO = new Set(['de', 'la', 'el', 'en', 'y', 'o', 'a', 'al', 'un', 'lo', 'se', 'como', 'sea', 'pueda', 'puedan', 'hacer', 'tenga', 'sirva', 'nos', 'mas', 'muy', 'todo', 'todos', 'esto', 'eso', 'tipo', 'cosas', 'cosa'])

// La capacidad provisional: términos en inglés (glosario + vocabulario general
// de nucleo.mjs), lo que no se ha podido traducir se dice, y se marca como
// poco fiable. Nunca se presenta como una capacidad del catálogo.
export function capacidadProvisional(necesidad, palabras = null) {
  const e = entenderNecesidad(necesidad)
  const base = palabras || limpio(necesidad).split(/\s+/).filter((w) => w.length > 2 && !RELLENO_PROVISIONAL.has(w) && !VACIAS_PROYECTO.has(w))
  const traducidas = []
  const sinTraducir = []
  for (const w of base) {
    if (GLOSARIO[w]) { if (!traducidas.includes(GLOSARIO[w])) traducidas.push(GLOSARIO[w]) } else if (!e.activadas.some((a) => a.split(' ').includes(w))) sinTraducir.push(w)
  }
  const ingles = [...new Set([...e.terminos, ...traducidas])]
  const terminos = ingles.length ? ingles : sinTraducir
  if (!terminos.length) return null
  // Solo en inglés: una consulta con palabras en español devuelve ruido.
  const consulta = (ingles.length ? [...traducidas, ...e.terminos] : sinTraducir).slice(0, 3).join(' ')
  const segunda = e.terminos.length && traducidas.length ? e.terminos.slice(0, 2).join(' ') : null
  return {
    id: 'provisional', categoria: null, nombre: `Provisional: «${String(necesidad).trim().slice(0, 60)}»`, activadaPor: '', provisional: true,
    consultas: [...new Set([consulta, segunda])].filter(Boolean).slice(0, 2),
    topics: terminos.map((x) => x.replace(/\s+/g, '-')),
    fuertes: [consulta].filter((x) => x.includes(' ')),
    debiles: terminos,
    traducidas, sinTraducir, relacionadas: [],
  }
}

// Apunta en la lista de capacidades que faltan una búsqueda que tuvo que ir en
// modo provisional. Pura: recibe la lista y devuelve otra; quien la guarda es
// buscar.mjs (el servidor visual es de solo lectura).
export function anotarCapacidadPendiente(pendientes, entendida, fecha) {
  const lista = Array.isArray(pendientes?.pendientes) ? [...pendientes.pendientes] : []
  const prov = (entendida?.capacidades || []).find((c) => c.provisional)
  if (!prov) return { esquema: 'josstyle.buscador.capacidades-pendientes/1', pendientes: lista }
  // La clave son los términos traducidos (los verbos sueltos cambian de una
  // forma de decirlo a otra); sin ninguno, las palabras sin traducir.
  const clave = (prov.traducidas?.length ? [...prov.traducidas] : [...(prov.sinTraducir || [])]).sort().join(' ') || normalizar(entendida.necesidad)
  const i = lista.findIndex((p) => p.clave === clave)
  if (i >= 0) {
    const p = lista[i]
    lista[i] = { ...p, veces: (p.veces || 1) + 1, ultima: fecha, ejemplos: [...new Set([...(p.ejemplos || []), entendida.necesidad])].slice(-5) }
  } else {
    lista.push({ clave, ejemplos: [entendida.necesidad], terminosIngles: prov.traducidas || [], sinTraducir: prov.sinTraducir || [], veces: 1, primera: fecha, ultima: fecha })
  }
  lista.sort((a, b) => (b.veces - a.veces) || a.clave.localeCompare(b.clave))
  return { esquema: 'josstyle.buscador.capacidades-pendientes/1', pendientes: lista }
}

// El catálogo agrupado por categoría, para listarlo.
export function catalogoPorCategoria() {
  return Object.entries(CATEGORIAS).map(([id, nombre]) => ({
    id, nombre, capacidades: CAPACIDADES.filter((c) => c.categoria === id).map((c) => ({ id: c.id, nombre: c.nombre, ejemplo: c.si[0], relacionadas: c.relacionadas || [] })),
  })).filter((g) => g.capacidades.length)
}


// ───────────────────────────── README ─────────────────────────────

// Texto plano de un README: sin bloques de código, HTML, imágenes, insignias
// ni enlaces (se queda el texto del enlace). Es lo que se lee y se cita.
export function textoDeReadme(md) {
  return String(md || '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[!\[[^\]]*\]\([^)]*\)\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^\s{0,3}[|].*$/gm, (l) => l.replace(/[|]/g, ' '))
    .replace(/[*_`>#~]/g, ' ')
    .replace(/&[a-z]+;/gi, ' ')
    .replace(/[ \t]+/g, ' ')
}

// Frases cortas del README que contienen una evidencia, para citarlas.
function citas(textoPlano, terminos, max = 3) {
  const frases = textoPlano.split(/(?<=[.!?])\s+|\n+/).map((f) => f.trim()).filter((f) => f.length > 20 && f.length < 400)
  const out = []
  for (const f of frases) {
    const n = normalizar(f)
    const term = terminos.find((x) => contiene(n, normalizar(x)))
    if (term && !out.some((o) => o.texto === f)) out.push({ texto: f.length > 180 ? `${f.slice(0, 177)}…` : f, termino: term })
    if (out.length >= max) break
  }
  return out
}

// ───────────────────────────── Clase de solución ─────────────────────────────

const SEÑALES_CLASE = {
  lista: [/^awesome[-_ ]/i, /\bawesome list\b/i, /\ba curated list\b/i, /\blist of (awesome|resources|tools|projects)\b/i, /\b(tutorial|course|curriculum|roadmap|interview questions|cheat ?sheet|homework|bootcamp)\b/i],
  plantilla: [/\b(template|starter|boilerplate|starter kit)\b/i],
  servidor_mcp: [/\bmcp[- ]server\b/i, /\bmodel context protocol server\b/i],
  skill: [/\bSKILL\.md\b/, /\bagent skills?\b/i, /\bclaude (code )?skills?\b/i],
  agente: [/\b(autonomous agents?|agent framework|multi-agent framework|build(ing)? agents|agent that|agents that)\b/i],
  aplicacion: [/\bself[- ]hosted\b/i, /\bdocker[- ]compose\b/i, /\b(web|desktop|mobile|android|ios) app(lication)?\b/i, /\bscreenshots?\b/i, /\blive demo\b/i, /\bdeploy (to|on|with) (vercel|netlify|heroku|render|railway)\b/i, /\bpwa\b/i],
  biblioteca: [/\b(npm|yarn|pnpm) (i|install|add) [@a-z]/i, /\bpip install [a-z]/i, /\bimport .* from ['"]/i, /\brequire\(['"]/i, /\bapi reference\b/i, /\b(library|sdk)\b/i],
  herramienta: [/\bcommand[- ]line\b/i, /\bcli\b/i, /\busage: /i, /\bnpx [a-z]/i],
}
// Topics que mucha gente pone por moda («ai-agents» en una biblioteca de
// memoria PARA agentes): suman poco.
// Muchos README MENCIONAN que traen una skill, un servidor MCP o que «sirve de
// plantilla»: eso es una función más, no lo que el proyecto ES. Estas tres
// clases solo cuentan por el nombre, la descripción o los topics.
const SOLO_CABEZA = new Set(['skill', 'servidor_mcp', 'plantilla'])
const TOPICS_DEBILES_CLASE = { agente: ['ai-agents', 'agents', 'llm-agent', 'agent'], aplicacion: ['app'], herramienta: ['tool'] }
const TOPICS_CLASE = {
  lista: ['awesome', 'awesome-list', 'tutorial', 'course', 'learning', 'roadmap'],
  plantilla: ['template', 'starter', 'boilerplate', 'starter-kit', 'vercel-template', 'nextjs-template'],
  servidor_mcp: ['mcp-server', 'mcp', 'model-context-protocol'],
  skill: ['claude-skills', 'agent-skills', 'skills'],
  agente: ['autonomous-agents', 'agent-framework', 'multi-agent'],
  aplicacion: ['self-hosted', 'webapp', 'web-app', 'desktop-app', 'pwa', 'electron', 'android-app'],
  biblioteca: ['library', 'sdk', 'npm-package', 'python-library'],
  herramienta: ['cli', 'command-line', 'devtools'],
}

export function clasificar(c, readmeMd = '') {
  if (c.origenCatalogo === 'huggingface-model') return { clase: 'modelo', señales: ['modelo de Hugging Face'] }
  if (c.origenCatalogo === 'huggingface-space') return { clase: 'aplicacion', señales: ['Space de Hugging Face (demo ejecutable)'] }
  const cabeza = `${c.nombre || ''} ${c.descripcion || ''}`
  const texto = `${cabeza}\n${String(readmeMd || '').slice(0, 15000)}`
  const topics = (c.palabrasClave || []).map((x) => String(x).toLowerCase())
  const puntos = {}
  const señales = {}
  for (const [clase, res] of Object.entries(SEÑALES_CLASE)) {
    for (const re of res) {
      if (re.test(cabeza)) { puntos[clase] = (puntos[clase] || 0) + 3; (señales[clase] ||= []).push(`descripción: ${re.source}`) }
      else if (!SOLO_CABEZA.has(clase) && re.test(texto)) { puntos[clase] = (puntos[clase] || 0) + 1; (señales[clase] ||= []).push(`README: ${re.source}`) }
    }
    for (const tp of TOPICS_CLASE[clase] || []) if (topics.includes(tp)) { puntos[clase] = (puntos[clase] || 0) + 3; (señales[clase] ||= []).push(`topic ${tp}`) }
    for (const tp of TOPICS_DEBILES_CLASE[clase] || []) if (topics.includes(tp)) { puntos[clase] = (puntos[clase] || 0) + 1; (señales[clase] ||= []).push(`topic ${tp} (débil)`) }
  }
  if (c.plantilla) { puntos.plantilla = (puntos.plantilla || 0) + 5; (señales.plantilla ||= []).push('marcado como plantilla') }
  // Una lista lo es aunque hable de agentes o aplicaciones.
  if ((puntos.lista || 0) >= 3) return { clase: 'lista', señales: señales.lista }
  const orden = ['plantilla', 'servidor_mcp', 'skill', 'agente', 'aplicacion', 'biblioteca', 'herramienta']
  let mejor = null
  for (const k of orden) if ((puntos[k] || 0) > (mejor ? puntos[mejor] : 0)) mejor = k
  return mejor ? { clase: mejor, señales: señales[mejor] } : { clase: 'biblioteca', señales: ['sin señales claras: se trata como código reutilizable'] , incierta: true }
}

// ───────────────────────────── ¿Lo resuelve? ─────────────────────────────

// Lo que JosStyle ya usa (package.json): encontrarlo no es encontrar nada.
export const YA_EN_JOSSTYLE = ['facebook/react', 'react/react', 'vitejs/vite', 'supabase/supabase', 'supabase/supabase-js', 'tailwindlabs/tailwindcss', 'recharts/recharts', 'lucide-icons/lucide', 'vercel/vercel']
const ABANDONO = /\b(no longer maintained|not maintained|unmaintained|deprecated|archived|abandoned|this project is dead|looking for (a )?maintainers?)\b/i
const LENGUAJES_JOSSTYLE = ['javascript', 'typescript', 'vue', 'svelte', 'html', 'css']

// Evalúa si UN candidato resuelve la necesidad entendida. Devuelve el
// veredicto, la nota (0-10), qué capacidades cubre y cuáles no, las pruebas
// citadas y las banderas que lo bajan. `readmeMd` puede faltar: entonces solo
// cuentan descripción y topics, y se dice.
export const VEREDICTOS_AJUSTE = ['resuelve', 'parcial', 'no_resuelve', 'no_se_sabe']
// Una búsqueda provisional nunca pasa de este 5/10: ordena por debajo de
// cualquier resultado del catálogo que lo resuelva de verdad.
export const TOPE_PROVISIONAL = 5

export function evaluarAjuste(c, entendida, readmeMd = null, clase = null) {
  const caps = entendida.capacidades || []
  const desc = normalizar(c.descripcion || '')
  const topics = (c.palabrasClave || []).map((x) => String(x).toLowerCase())
  const plano = readmeMd ? textoDeReadme(readmeMd) : ''
  const readme = normalizar(plano)
  const nombre = normalizar(String(c.nombre || '').replace(/[-_/.]/g, ' '))
  const banderas = []

  const detalle = caps.map((cap) => {
    let puntos = 0
    const pruebas = []
    const tps = cap.topics.filter((tp) => topics.includes(tp))
    if (tps.length) { puntos += 4; pruebas.push(...tps.map((x) => `topic ${x}`)) }
    const fuertesDesc = cap.fuertes.filter((f) => contiene(desc, normalizar(f)) || contiene(nombre, normalizar(f)))
    if (fuertesDesc.length) { puntos += 4; pruebas.push(...fuertesDesc.map((x) => `descripción: «${x}»`)) }
    const fuertesReadme = cap.fuertes.filter((f) => contiene(readme, normalizar(f)))
    puntos += Math.min(4, fuertesReadme.length * 2)
    const debiles = cap.debiles.filter((f) => contiene(desc, normalizar(f)) || contiene(readme.slice(0, 6000), normalizar(f)))
    puntos += Math.min(2, debiles.length * 0.5)
    const estado = puntos >= 6 ? 'cubierta' : puntos >= 2.5 ? 'parcial' : 'no'
    return { id: cap.id, nombre: cap.nombre, estado, puntos: Math.round(puntos * 10) / 10, pruebas, citas: citas(plano, [...cap.fuertes, ...cap.debiles.slice(0, 2)], 2) }
  })

  const sinInfo = !readmeMd && desc.length < 20 && topics.length === 0
  if (!readmeMd) banderas.push({ id: 'sin_readme', texto: 'No se pudo leer el README: el veredicto sale solo de la descripción y los topics.' })
  else if (plano.trim().length < 300) banderas.push({ id: 'readme_pobre', texto: 'El README casi no dice nada: no se sabe bien qué hace.' })
  if (YA_EN_JOSSTYLE.includes(String(c.nombre || '').toLowerCase())) banderas.push({ id: 'ya_en_josstyle', texto: 'Es una pieza que JosStyle ya usa: no es una solución nueva.' })
  if (c.archivado) banderas.push({ id: 'archivado', texto: 'Repositorio archivado: ya no se mantiene.' })
  if (c.fork) banderas.push({ id: 'fork', texto: 'Es un fork: buscar el proyecto original.' })
  if (ABANDONO.test(`${c.descripcion || ''} ${plano.slice(0, 3000)}`)) banderas.push({ id: 'abandonado', texto: 'Dice que está abandonado, obsoleto o sin mantenimiento.' })
  if (clase === 'lista') banderas.push({ id: 'es_una_lista', texto: 'Es una lista o material de aprendizaje: sirve para encontrar proyectos, no es uno.' })
  if (entendida.clasePedida && clase && clase !== entendida.clasePedida && clase !== 'lista') banderas.push({ id: 'clase_distinta', texto: `Se pedía ${CLASES[entendida.clasePedida].toLowerCase()} y esto es ${CLASES[clase].toLowerCase()}.` })
  if ((entendida.restricciones || []).includes('codigo_abierto') && !c.licencia) banderas.push({ id: 'sin_licencia', texto: 'Se pedía código abierto y no declara licencia: sin licencia no se puede reutilizar.' })
  if ((entendida.restricciones || []).includes('josstyle')) {
    const lg = String(c.lenguaje || '').toLowerCase()
    if (lg && !LENGUAJES_JOSSTYLE.includes(lg)) banderas.push({ id: 'otro_lenguaje', texto: `Está escrito en ${c.lenguaje}: dentro de JosStyle (React + Vite) solo cabría como servicio aparte o como referencia.` })
  }

  const cubiertas = detalle.filter((d) => d.estado === 'cubierta').length
  const parciales = detalle.filter((d) => d.estado === 'parcial').length
  let veredicto
  if (caps.length === 0 || sinInfo) veredicto = 'no_se_sabe'
  else if (cubiertas === caps.length) veredicto = 'resuelve'
  else if (cubiertas + parciales > 0) veredicto = 'parcial'
  else veredicto = 'no_resuelve'
  const bajar = (v) => (v === 'resuelve' ? 'parcial' : v === 'parcial' ? 'no_resuelve' : v)
  if (banderas.some((b) => ['es_una_lista', 'archivado', 'abandonado', 'ya_en_josstyle'].includes(b.id))) veredicto = bajar(veredicto)
  if (banderas.some((b) => b.id === 'clase_distinta') && veredicto === 'resuelve') veredicto = 'parcial'
  if (banderas.some((b) => b.id === 'readme_pobre') && veredicto === 'resuelve' && cubiertas > 0 && detalle.every((d) => !d.pruebas.length)) veredicto = 'no_se_sabe'
  // Una capacidad provisional son palabras sueltas, no una capacidad probada:
  // coincidir con ellas nunca da «resuelve» (como mucho «parcial»).
  const provisional = caps.some((c) => c.provisional)
  if (provisional) {
    banderas.push({ id: 'capacidad_provisional', texto: 'No hay una capacidad del catálogo para esta petición: el veredicto sale de coincidencias de palabras y es poco fiable. Revísalo a mano.' })
    if (veredicto === 'resuelve') veredicto = 'parcial'
  }

  const media = detalle.length ? detalle.reduce((s, d) => s + Math.min(10, d.puntos), 0) / detalle.length : 0
  const tope = Math.min({ resuelve: 10, parcial: 6.5, no_resuelve: 2.5, no_se_sabe: 3 }[veredicto], provisional ? TOPE_PROVISIONAL : 10)
  const nota = Math.round(Math.min(tope, media) * 10) / 10
  // Fiabilidad del veredicto, separada de la nota: de qué está hecho.
  const confianza = provisional ? 'baja' : (!readmeMd || sinInfo) ? 'media' : 'alta'
  const TEXTO = { resuelve: 'Resuelve lo pedido', parcial: 'Lo resuelve en parte', no_resuelve: 'No resuelve lo pedido', no_se_sabe: 'No se sabe si lo resuelve' }
  return { veredicto, texto: TEXTO[veredicto], nota, confianza, provisional, capacidades: detalle, banderas, conReadme: !!readmeMd }
}
