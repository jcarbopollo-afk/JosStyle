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

// ───────────────────────────── Capacidades ─────────────────────────────
//
// si        frases en español (normalizadas) que la activan
// consultas búsquedas en inglés para GitHub y GitLab (cortas)
// topics    topics de GitHub que la prueban (evidencia fuerte)
// fuertes   frases que, en la descripción o el README, prueban la capacidad
// debiles   frases que solo apuntan a ella
// hf        qué buscar en Hugging Face: 'spaces', 'models', ambos o nada
export const CAPACIDADES = [
  { id: 'memoria_ia', nombre: 'Memoria para una IA', si: ['memoria para una ia', 'memoria para ia', 'memoria de la ia', 'memoria a largo plazo', 'memoria persistente', 'memoria de agentes', 'sistema de memoria', 'memoria'],
    consultas: ['long-term memory llm agents', 'ai memory layer'], topics: ['agent-memory', 'long-term-memory', 'agentic-memory', 'llm-memory', 'ai-memory', 'memory-layer'],
    fuertes: ['long-term memory', 'long term memory', 'memory layer', 'persistent memory', 'agent memory', 'memory for ai', 'memory for llm', 'memory for agents', 'episodic memory', 'semantic memory', 'memory management for', 'remembers'], debiles: ['memory', 'context', 'recall', 'knowledge graph', 'vector store'] },
  { id: 'gestion_personal', nombre: 'Gestión personal', si: ['gestion personal', 'organizacion personal', 'sistema operativo personal', 'gestor personal', 'vida personal', 'productividad personal', 'gestion de la vida', 'life os', 'planificador personal'],
    consultas: ['personal life management app', 'self-hosted personal dashboard'], topics: ['personal-dashboard', 'life-management', 'productivity', 'self-hosted', 'personal-knowledge-management', 'habit-tracker', 'todo-app', 'planner', 'life-os', 'quantified-self'],
    fuertes: ['personal management', 'life management', 'personal dashboard', 'life os', 'personal os', 'productivity app', 'habit tracker', 'task manager', 'personal planner', 'track your habits', 'quantified self', 'all-in-one'], debiles: ['productivity', 'todo', 'tasks', 'habits', 'journal', 'notes', 'goals', 'self-hosted'] },
  { id: 'agente_automatizacion', nombre: 'Agente que automatiza tareas', si: ['agente que automatice', 'agente que pueda automatizar', 'automatizar tareas', 'automatice tareas', 'automatizacion de tareas', 'agente autonomo', 'agentes autonomos', 'agente', 'agentes', 'automatizar', 'automatizacion'],
    consultas: ['autonomous ai agent automate tasks', 'agent framework'], topics: ['ai-agents', 'autonomous-agents', 'llm-agent', 'agent-framework', 'workflow-automation', 'agents', 'multi-agent'],
    fuertes: ['autonomous agent', 'ai agent', 'ai agents', 'agent framework', 'automate tasks', 'task automation', 'workflow automation', 'automates', 'tool calling', 'tool use', 'multi-agent', 'browser agent', 'computer use'], debiles: ['agent', 'automation', 'workflow', 'llm', 'tools'] },
  { id: 'analisis_video', nombre: 'Análisis de vídeo', si: ['analisis de video', 'analizar video', 'analizar videos', 'analisis de videos', 'video', 'videos'],
    consultas: ['video analysis', 'video understanding'], topics: ['video-analysis', 'video-understanding', 'video-analytics', 'video-processing', 'action-recognition', 'object-tracking', 'video-summarization'],
    fuertes: ['video analysis', 'video understanding', 'video analytics', 'analyze videos', 'analyze video', 'action recognition', 'object tracking', 'video summarization', 'video captioning', 'frame extraction', 'scene detection'], debiles: ['video', 'frames', 'object detection', 'computer vision', 'transcription'], hf: 'ambos' },
  { id: 'busqueda_semantica', nombre: 'Búsqueda semántica', si: ['busqueda semantica', 'buscador semantico', 'busqueda por significado', 'busqueda vectorial', 'semantica', 'semantico', 'embeddings', 'similitud'],
    consultas: ['semantic search', 'vector search embeddings'], topics: ['semantic-search', 'vector-search', 'embeddings', 'vector-database', 'similarity-search', 'neural-search', 'rag'],
    fuertes: ['semantic search', 'vector search', 'similarity search', 'vector database', 'neural search', 'embedding search', 'search by meaning', 'nearest neighbor'], debiles: ['embeddings', 'vectors', 'retrieval', 'rag', 'search'], hf: 'models' },
  { id: 'asistente_voz', nombre: 'Asistente de voz', si: ['asistente de voz', 'asistentes de voz', 'asistente por voz', 'control por voz', 'reconocimiento de voz', 'voz', 'dictado'],
    consultas: ['open source voice assistant', 'offline voice assistant'], topics: ['voice-assistant', 'speech-recognition', 'speech-to-text', 'text-to-speech', 'wake-word', 'voice-control', 'virtual-assistant'],
    fuertes: ['voice assistant', 'speech recognition', 'speech-to-text', 'speech to text', 'text-to-speech', 'text to speech', 'wake word', 'voice control', 'voice commands', 'virtual assistant'], debiles: ['voice', 'speech', 'audio', 'stt', 'tts', 'whisper'], hf: 'spaces' },
  { id: 'asistente_conversacional', nombre: 'Asistente conversacional', si: ['asistente conversacional', 'chatbot', 'chat bot', 'conversacional', 'asistente'],
    consultas: ['open source chatbot assistant', 'conversational assistant'], topics: ['chatbot', 'conversational-ai', 'chat-assistant', 'ai-assistant', 'assistant'],
    fuertes: ['chatbot', 'conversational ai', 'conversational assistant', 'chat assistant', 'ai assistant', 'chat interface'], debiles: ['chat', 'assistant', 'conversation', 'llm'] },
  { id: 'finanzas_personales', nombre: 'Finanzas personales', si: ['finanzas personales', 'gastos', 'presupuesto', 'economia personal', 'ahorro', 'finanzas'],
    consultas: ['personal finance app', 'budget tracker'], topics: ['personal-finance', 'budgeting', 'expense-tracker', 'finance-tracker', 'money-management'],
    fuertes: ['personal finance', 'budget', 'expense tracker', 'track expenses', 'money management', 'budgeting'], debiles: ['finance', 'expenses', 'income', 'savings'] },
  { id: 'notas_conocimiento', nombre: 'Notas y conocimiento personal', si: ['segundo cerebro', 'gestor de notas', 'base de conocimiento', 'notas', 'apuntes', 'wiki personal'],
    consultas: ['personal knowledge management', 'note taking app'], topics: ['note-taking', 'personal-knowledge-management', 'second-brain', 'pkm', 'knowledge-base', 'markdown-editor'],
    fuertes: ['note taking', 'note-taking', 'personal knowledge', 'second brain', 'knowledge base', 'backlinks', 'zettelkasten'], debiles: ['notes', 'markdown', 'wiki'] },
  { id: 'habitos', nombre: 'Hábitos y rachas', si: ['habitos', 'rachas', 'seguimiento de habitos'],
    consultas: ['habit tracker', 'habit tracking streaks'], topics: ['habit-tracker', 'habit-tracking', 'habits', 'streaks'],
    fuertes: ['habit tracker', 'habit tracking', 'track habits', 'streaks', 'build habits'], debiles: ['habits', 'routine', 'goals'] },
  { id: 'nutricion', nombre: 'Nutrición', si: ['nutricion', 'calorias', 'alimentos', 'dieta', 'comidas'],
    consultas: ['nutrition tracker', 'calorie counter food database'], topics: ['nutrition', 'calorie-counter', 'food-tracker', 'diet', 'meal-planner'],
    fuertes: ['nutrition tracking', 'calorie counter', 'calorie tracking', 'food diary', 'macros', 'meal planner', 'food database'], debiles: ['nutrition', 'calories', 'food', 'diet'] },
  { id: 'entrenamiento', nombre: 'Entrenamiento', si: ['entrenamiento', 'gimnasio', 'ejercicios', 'fitness', 'calistenia', 'rutinas de ejercicio'],
    consultas: ['workout tracker', 'fitness app exercise database'], topics: ['workout-tracker', 'fitness', 'fitness-app', 'gym', 'exercise', 'workout'],
    fuertes: ['workout tracker', 'workout logging', 'fitness tracker', 'exercise database', 'track workouts', 'training log', 'progressive overload'], debiles: ['workout', 'fitness', 'exercise', 'gym'] },
  { id: 'calendario', nombre: 'Calendario y agenda', si: ['calendario', 'agenda', 'horario', 'horarios', 'citas'],
    consultas: ['calendar app', 'scheduling calendar'], topics: ['calendar', 'scheduler', 'scheduling', 'agenda', 'caldav'],
    fuertes: ['calendar app', 'event scheduling', 'scheduling', 'recurring events', 'caldav', 'ical'], debiles: ['calendar', 'events', 'schedule'] },
  { id: 'sincronizacion_offline', nombre: 'Sin conexión y sincronización', si: ['sin conexion', 'offline', 'sincronizacion', 'sincronizar', 'local first'],
    consultas: ['offline-first sync', 'local-first sync engine'], topics: ['offline-first', 'local-first', 'sync', 'crdt', 'pwa'],
    fuertes: ['offline-first', 'offline first', 'local-first', 'local first', 'sync engine', 'conflict resolution', 'crdt'], debiles: ['offline', 'sync', 'replication'] },
  { id: 'vision_imagen', nombre: 'Reconocimiento de imágenes', si: ['reconocimiento de imagenes', 'analizar fotos', 'analizar imagenes', 'vision artificial', 'detectar objetos'],
    consultas: ['image recognition', 'object detection'], topics: ['image-recognition', 'object-detection', 'computer-vision', 'image-classification'],
    fuertes: ['image recognition', 'object detection', 'image classification', 'computer vision'], debiles: ['image', 'vision', 'detection'], hf: 'ambos' },
]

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

// Entiende una necesidad de PROYECTO: qué capacidades pide, qué clase y con
// qué restricciones. Si no reconoce ninguna capacidad, cae al vocabulario
// general (nucleo.mjs) y fabrica una capacidad provisional con sus términos.
export function entenderProyecto(necesidad) {
  const t = limpio(necesidad)
  let resto = ` ${t} `
  const capacidades = []
  for (const c of CAPACIDADES) {
    const hit = c.si.find((p) => contiene(t, p))
    if (!hit) continue
    // «memoria» sola no es memoria para IA si se habla de otra cosa; las frases
    // genéricas de una palabra solo valen si no las ha cogido ya otra capacidad.
    if (hit.split(' ').length === 1 && capacidades.some((x) => x.activadaPor.split(' ').includes(hit))) continue
    capacidades.push({ ...c, activadaPor: hit })
    for (const p of c.si) resto = resto.split(` ${p} `).join(' ')
  }
  const clasePedida = PIDE_CLASE.find(([, fr]) => fr.some((f) => contiene(t, f)))?.[0] || null
  const restricciones = RESTRICCIONES.filter(([, fr]) => fr.some((f) => contiene(t, f))).map(([id]) => id)
  if (capacidades.length === 0 && restricciones.includes('josstyle')) {
    const resto2 = resto.split(' ').filter((w) => w.length > 3 && !['busca', 'buscar', 'encuentra', 'proyectos', 'proyecto', 'podamos', 'integrar', 'style', 'sistemas', 'sistema'].includes(w))
    if (resto2.length === 0) capacidades.push({ ...CAPACIDAD_JOSSTYLE, activadaPor: 'integrar en JosStyle' })
  }
  if (capacidades.length === 0) {
    const e = entenderNecesidad(necesidad)
    const terminos = [...e.terminos, ...e.sueltas]
    if (terminos.length) {
      capacidades.push({
        id: 'provisional', nombre: `«${String(necesidad).trim().slice(0, 60)}»`, activadaPor: '', provisional: true,
        consultas: e.consultas.length ? e.consultas : [terminos.slice(0, 3).join(' ')],
        topics: terminos.map((x) => x.replace(/\s+/g, '-')), fuertes: e.terminos.filter((x) => x.includes(' ')), debiles: terminos,
      })
    }
  }
  return { necesidad: String(necesidad).trim(), capacidades, clasePedida, restricciones }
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

  const media = detalle.length ? detalle.reduce((s, d) => s + Math.min(10, d.puntos), 0) / detalle.length : 0
  const tope = { resuelve: 10, parcial: 6.5, no_resuelve: 2.5, no_se_sabe: 3 }[veredicto]
  const nota = Math.round(Math.min(tope, media) * 10) / 10
  const TEXTO = { resuelve: 'Resuelve lo pedido', parcial: 'Lo resuelve en parte', no_resuelve: 'No resuelve lo pedido', no_se_sabe: 'No se sabe si lo resuelve' }
  return { veredicto, texto: TEXTO[veredicto], nota, capacidades: detalle, banderas, conReadme: !!readmeMd }
}
