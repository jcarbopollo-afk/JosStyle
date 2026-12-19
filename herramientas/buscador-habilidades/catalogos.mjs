// Buscador universal — catálogos de skills, servidores MCP y plugins (Entorno 3).
//
// Fuentes comprobadas el 2026-12-18 (detalle y condiciones en FUENTES_CATALOGO
// y en docs/27 §11):
//   · skills.sh (Vercel) — FUENTE PRIORITARIA de skills. Se usan los mismos
//     endpoints públicos, sin clave, que la CLI oficial `npx skills` (paquete
//     npm `skills` 1.11.0, vercel-labs/skills, leído en un sandbox sin
//     ejecutarlo):
//       GET /api/search?q=…&limit=…[&owner=…]     → `skills find`
//       GET /api/download/<dueño>/<repo>/<skill>  → la carpeta entera como JSON
//       GET /api/v1/skills/audit/<origen>/<skill> → auditorías (documentado)
//     La API v1 documentada (búsqueda, detalle, curadas) pide un token OIDC de
//     Vercel: sin un proyecto de Vercel no se puede usar, y no hace falta.
//     Sus términos permiten el uso razonable con límite por IP y animan a
//     guardar en caché: aquí todo va a la caché de 24 h y solo se consulta a
//     petición de alguien. Nunca se recorre el catálogo entero.
//   · SKILL.md por raw.githubusercontent.com, solo si skills.sh no lo sirve.
//   · Registro oficial de MCP     GET https://registry.modelcontextprotocol.io/v0/servers?search=…
//       ⚠️ Busca por subcadena del NOMBRE, una palabra.
//   · Directorio oficial de plugins de Claude Code (marketplace.json).
//
// 🔒 Solo salen consultas en inglés y nombres públicos de skills. Ningún dato de
// Josué ni del proyecto. Todo lo descargado es DATOS: el texto de un SKILL.md no
// es una instrucción para quien lo lee, y nada se instala, se escribe en una
// carpeta de skills ni se ejecuta.

import { conCache } from './fuentes.mjs'
import { describirArchivos, rutaSegura } from './tipos.mjs'

const SKILLS_SH = 'https://skills.sh'
const MCP = 'https://registry.modelcontextprotocol.io/v0/servers'
const PLUGINS_OFICIALES = 'https://raw.githubusercontent.com/anthropics/claude-plugins-official/main/.claude-plugin/marketplace.json'

// ─────────────────────────── Fuentes declaradas ───────────────────────────
//
// Una línea por catálogo, también los que NO se usan, con su porqué. `activa`
// se consulta; `opcional_pendiente` necesita una autorización que no hay;
// `candidata` está comprobada y no integrada; `descartada` no se integra.
// Ningún catálogo que pida clave se llama sin esa autorización.
export const FUENTES_CATALOGO = [
  { id: 'skills.sh', tipo: 'skill', estado: 'activa', prioridad: 1, clave: false,
    uso: 'Búsqueda, carpeta completa de cada skill y auditorías de cinco proveedores.',
    condiciones: 'API pública con límite por IP; los términos animan a cachear. Uso a petición, caché de 24 h, sin recorrer el catálogo.',
    url: 'https://skills.sh/docs/api' },
  { id: 'skills.sh-v1', tipo: 'skill', estado: 'opcional_pendiente', prioridad: 1, clave: true,
    uso: 'API v1 documentada: búsqueda con descripción, detalle, lista oficial curada, ranking.',
    condiciones: 'Pide un token OIDC de un proyecto de Vercel (600 peticiones/min). No hace falta: los endpoints públicos dan lo mismo para buscar y leer.',
    url: 'https://skills.sh/docs/api#authentication' },
  { id: 'registro-mcp', tipo: 'mcp', estado: 'activa', prioridad: 2, clave: false,
    uso: 'Registro oficial de servidores MCP.', condiciones: 'Público.', url: 'https://registry.modelcontextprotocol.io' },
  { id: 'plugins-oficiales', tipo: 'plugin', estado: 'activa', prioridad: 3, clave: false,
    uso: 'Directorio oficial de plugins de Claude Code.', condiciones: 'Público (repositorio de Anthropic).', url: 'https://github.com/anthropics/claude-plugins-official' },
  { id: 'npm', tipo: 'libreria', estado: 'activa', prioridad: 4, clave: false, uso: 'Paquetes npm.', condiciones: 'Público.', url: 'https://registry.npmjs.org' },
  { id: 'github', tipo: 'libreria', estado: 'activa', prioridad: 4, clave: false, uso: 'Búsqueda de repositorios.', condiciones: 'Sin clave: límite bajo por IP.', url: 'https://api.github.com' },
  { id: 'deps.dev', tipo: 'libreria', estado: 'activa', prioridad: 4, clave: false, uso: 'Licencia, estrellas y OpenSSF Scorecard.', condiciones: 'Público.', url: 'https://deps.dev' },
  { id: 'glama', tipo: 'mcp', estado: 'opcional_pendiente', prioridad: null, clave: true,
    uso: 'Directorio de servidores MCP con fichas propias.',
    condiciones: 'Pide API key (glama.ai/settings/api-keys) y su API Data License exige atribución visible a Glama en cada página que muestre sus datos y un enlace a la ficha de Glama de cada registro. No se integra sin autorización de Josué.',
    url: 'https://glama.ai/policies/terms-of-service' },
  { id: 'smithery', tipo: 'mcp', estado: 'descartada', prioridad: null, clave: false,
    uso: 'Directorio web de servidores MCP (ahora de Arcade.dev).',
    condiciones: 'Su API, su CLI, sus SDK y sus claves dejaron de funcionar el 31-10-2026; queda solo el directorio web, sin API. Consulta manual en www.smithery.ai/servers.',
    url: 'https://www.smithery.ai/servers' },
  { id: 'docker-mcp', tipo: 'mcp', estado: 'candidata', prioridad: null, clave: false,
    uso: 'Catálogo MCP de Docker (imágenes mcp/* de Docker Hub, unas 244).',
    condiciones: 'JSON público de Docker Hub con límite anónimo. Comprobado, no integrado: los servidores van en contenedores.',
    url: 'https://hub.docker.com/u/mcp' },
  { id: 'github-repos', tipo: 'proyecto', estado: 'activa', prioridad: 5, clave: false,
    uso: 'Proyectos completos: búsqueda de repositorios con topic:, archived:false, fork:false, stars: y pushed:; README por raw.githubusercontent.com.',
    condiciones: 'Búsqueda: 30/min en esta sesión, 10/min sin clave. La API repos/ da 403 aquí. Pocas consultas por búsqueda y caché de 24 h.', url: 'https://docs.github.com/rest/search/search' },
  { id: 'ecosyste.ms', tipo: 'proyecto', estado: 'activa', prioridad: 5, clave: false,
    uso: 'Ficha de los finalistas: colaboradores, versiones, SECURITY.md, CONTRIBUTING, OpenSSF Scorecard, si es plantilla.',
    condiciones: '5000 peticiones/h sin clave (el «polite pool» pide un correo: no se da). Datos CC-BY-SA-4.0: se cita la fuente en cada ficha.', url: 'https://ecosyste.ms/api' },
  { id: 'gitlab', tipo: 'proyecto', estado: 'activa', prioridad: 6, clave: false,
    uso: 'Proyectos de GitLab.com (complementaria).', condiciones: '500 peticiones por ventana sin clave. Una consulta por búsqueda.', url: 'https://docs.gitlab.com/api/projects/' },
  { id: 'huggingface', tipo: 'proyecto', estado: 'activa', prioridad: 6, clave: false,
    uso: 'Spaces (demos ejecutables) y modelos, solo para capacidades de IA (vídeo, voz, búsqueda semántica, imágenes).',
    condiciones: '500 peticiones cada 5 minutos sin clave.', url: 'https://huggingface.co/docs/hub/api' },
  { id: 'vercel-templates', tipo: 'proyecto', estado: 'descartada', prioridad: null, clave: false,
    uso: 'Plantillas de Vercel.', condiciones: 'Sin API pública (vercel.com/api/v1/templates da 404; la página es una app de Next.js). No se raspa: las plantillas se encuentran en GitHub con template:true y topic:vercel-template. api.vercel.com es la cuenta de Josué y no se usa para esto.', url: 'https://vercel.com/templates' },
  { id: 'netlify-templates', tipo: 'proyecto', estado: 'descartada', prioridad: null, clave: false,
    uso: 'Plantillas de Netlify.', condiciones: 'Sin API pública (404).', url: 'https://www.netlify.com/integrations/templates/' },
  { id: 'busqueda-semantica-local', tipo: 'proyecto', estado: 'candidata', prioridad: null, clave: false,
    uso: 'Ordenar por significado con embeddings locales.', condiciones: 'GitHub no tiene una API semántica pública. Haría falta descargar un modelo y añadir una dependencia: se aplaza. El veredicto usa el catálogo de capacidades.', url: null },
  { id: 'pulsemcp', tipo: 'mcp', estado: 'descartada', prioridad: null, clave: true,
    uso: 'Directorio de servidores MCP.', condiciones: 'La API v0beta se está retirando y la v0.1 pide clave (X-API-Key).', url: 'https://www.pulsemcp.com' },
]

// Quita secuencias de terminal y saltos de línea de un texto que viene de
// fuera, como hace la CLI oficial (`sanitizeMetadata`): un nombre de skill no
// puede pintar en la terminal de quien busca.
export function limpiarMetadato(v, max = 200) {
  return String(v ?? '')
    .replace(/\u001b\[[0-?]*[ -/]*[@-~]|\u001b\][^\u0007\u001b]*(\u0007|\u001b\\)|\u001b./g, '')
    .replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069]+/g, ' ')
    .replace(/\s+/g, ' ').trim().slice(0, max)
}

// Un origen de skills.sh es «dueño/repo» de GitHub o un dominio
// («open.feishu.cn»). Solo del primero se puede leer la carpeta.
export const esOrigenGitHub = (o) => /^[a-z0-9][a-z0-9-]*\/[a-z0-9._-]+$/i.test(o || '') && !String(o).includes('..')
const esEditorValido = (e) => /^[a-z0-9](?:[a-z0-9-]{0,38})$/i.test(String(e || ''))
const esIdSkill = (s) => /^[a-z0-9][a-z0-9._:-]{0,120}$/i.test(String(s || ''))

export async function buscarSkills(consulta, op = {}, { editor = null, limite = 25 } = {}) {
  const params = new URLSearchParams({ q: consulta, limit: String(limite) })
  if (editor) {
    if (!esEditorValido(editor)) throw new Error(`Editor no válido: «${editor}» (un usuario u organización de GitHub).`)
    params.set('owner', editor.toLowerCase())
  }
  const d = await conCache(`${SKILLS_SH}/api/search?${params}`, op)
  return (d?.skills || []).filter((s) => s && s.id).map((s) => {
    const origen = limpiarMetadato(s.source)
    const skillId = limpiarMetadato(s.skillId || String(s.id).split('/').pop())
    const id = limpiarMetadato(s.id)
    return {
      tipo: 'skill',
      id: `skill:${id}`,
      nombre: limpiarMetadato(s.name) || skillId,
      skillId,
      origen,
      instalaciones: Number.isFinite(s.installs) ? s.installs : null,
      repositorio: esOrigenGitHub(origen) ? `https://github.com/${origen}` : null,
      url: `${SKILLS_SH}/${id.split('/').map(encodeURIComponent).join('/')}`,
      descripcion: '',
      palabrasClave: [skillId, origen],
      tipoBusqueda: d?.searchType || null,
      fuentes: ['skills.sh'],
    }
  })
}

// El mismo ranking que `skills find` (search.mjs de la CLI oficial): si la
// frase exacta da menos de 10 resultados y tiene de 2 a 6 palabras, se repite
// quitando cada vez una palabra y se añaden los que más veces salen, hasta 25.
export async function buscarSkillsRanqueado(consulta, op = {}, opciones = {}, pedir = buscarSkills) {
  const exactos = await pedir(consulta, op, opciones)
  const palabras = [...new Set(String(consulta).trim().split(/\s+/).filter(Boolean))]
  const marcar = (l, c) => l.map((x) => ({ ...x, coincidencia: c }))
  if (exactos.length >= 10 || palabras.length < 2 || palabras.length > 6) return marcar(exactos, 'exacta')
  const subconsultas = palabras.map((_, i) => palabras.filter((__, j) => j !== i).join(' '))
  const parciales = await Promise.all(subconsultas.map((q) => pedir(q, op, opciones).catch(() => [])))
  const vistos = new Set(exactos.map((x) => x.id))
  const cand = new Map()
  for (const lista of parciales) lista.forEach((x, rango) => {
    if (vistos.has(x.id)) return
    const e = cand.get(x.id)
    if (e) { e.veces++; e.mejor = Math.min(e.mejor, rango) } else cand.set(x.id, { x, veces: 1, mejor: rango })
  })
  const extra = [...cand.values()]
    .sort((a, b) => b.veces - a.veces || a.mejor - b.mejor || (b.x.instalaciones || 0) - (a.x.instalaciones || 0))
    .slice(0, Math.max(0, 25 - exactos.length)).map((e) => e.x)
  return [...marcar(exactos, 'exacta'), ...marcar(extra, 'parcial')]
}

// La carpeta ENTERA de una skill, tal como la sirve skills.sh a la CLI oficial
// cuando instala. Aquí solo se LEE: se valida cada ruta, se limita el tamaño y
// se devuelve como datos. Nada se escribe en disco salvo la caché.
export const LIMITES_SKILL = { archivos: 200, bytesArchivo: 512 * 1024, bytesTotal: 4 * 1024 * 1024 }

export async function leerSkillCompleta(c, op = {}) {
  if (!esOrigenGitHub(c.origen) || !esIdSkill(c.skillId)) return null
  const [dueño, repo] = c.origen.split('/')
  const url = `${SKILLS_SH}/api/download/${encodeURIComponent(dueño)}/${encodeURIComponent(repo)}/${encodeURIComponent(c.skillId)}`
  const d = await conCache(url, op)
  if (!d || !Array.isArray(d.files)) return null
  let total = 0
  const files = []
  for (const f of d.files.slice(0, LIMITES_SKILL.archivos)) {
    if (!f || typeof f.path !== 'string' || typeof f.contents !== 'string') continue
    const bytes = Buffer.byteLength(f.contents, 'utf8')
    const recortado = bytes > LIMITES_SKILL.bytesArchivo || total + bytes > LIMITES_SKILL.bytesTotal
    total += Math.min(bytes, LIMITES_SKILL.bytesArchivo)
    files.push({ path: f.path, contents: recortado ? '' : f.contents, recortado })
  }
  const skillMd = files.find((f) => rutaSegura(f.path) && f.path.toLowerCase() === 'skill.md')
  const licencia = files.find((f) => rutaSegura(f.path) && /^(license|licence|copying)(\.(md|txt))?$/i.test(f.path))
  return {
    files,
    hash: typeof d.hash === 'string' ? d.hash.slice(0, 128) : null,
    descripcion: describirArchivos(files),
    skillMd: skillMd?.contents || null,
    licenciaTexto: licencia?.contents || null,
    url: `${SKILLS_SH}/${c.origen}/${encodeURIComponent(c.skillId)}`,
    recortados: files.filter((f) => f.recortado).map((f) => f.path),
    descartados: Math.max(0, d.files.length - LIMITES_SKILL.archivos),
  }
}

// Rutas donde suelen vivir las skills de un repositorio (las mismas que prueba
// la CLI oficial). Respaldo para cuando skills.sh no tiene la carpeta.
export function rutasSkillMd(skillId) {
  return [`skills/${skillId}/SKILL.md`, `${skillId}/SKILL.md`, `.claude/skills/${skillId}/SKILL.md`, `skills/.curated/${skillId}/SKILL.md`, `skills/.experimental/${skillId}/SKILL.md`, 'SKILL.md']
}

export async function leerSkillMd(c, op = {}) {
  if (!esOrigenGitHub(c.origen) || !esIdSkill(c.skillId)) return null
  for (const ruta of rutasSkillMd(c.skillId)) {
    const url = `https://raw.githubusercontent.com/${c.origen}/HEAD/${ruta}`
    let texto = null
    try { texto = await conCache(url, { ...op, texto: true }) } catch { texto = null }
    if (!texto) continue
    if (ruta === 'SKILL.md' && !new RegExp(`^name:\\s*["']?${c.skillId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["']?\\s*$`, 'mi').test(texto)) continue
    return { texto, url: `https://github.com/${c.origen}/blob/HEAD/${ruta}` }
  }
  return null
}

export async function auditoriasSkill(c, op = {}) {
  if (!c.origen || !esIdSkill(c.skillId)) return null
  const d = await conCache(`${SKILLS_SH}/api/v1/skills/audit/${c.origen.split('/').map(encodeURIComponent).join('/')}/${encodeURIComponent(c.skillId)}`, op)
  return Array.isArray(d?.audits) ? d.audits : null
}

export function servidorMcpACandidato(entrada) {
  const s = entrada.server || {}
  const meta = entrada._meta?.['io.modelcontextprotocol.registry/official'] || {}
  const paquetes = s.packages || []
  const remotos = s.remotes || []
  const npm = paquetes.find((p) => p.registryType === 'npm')
  const pypi = paquetes.find((p) => p.registryType === 'pypi')
  return {
    tipo: 'mcp',
    id: `mcp:${s.name}`,
    nombre: s.title || s.name,
    nombreRegistro: s.name,
    descripcion: s.description || '',
    palabrasClave: [s.name],
    repositorio: s.repository?.url || null,
    url: s.websiteUrl || s.repository?.url || null,
    version: s.version || null,
    registros: [...new Set(paquetes.map((p) => p.registryType).filter(Boolean))],
    paqueteNpm: npm?.identifier || null,
    paquetePypi: pypi?.identifier || null,
    remoto: remotos.length > 0 && paquetes.length === 0,
    urlRemota: remotos[0]?.url || null,
    pideSecreto: [...remotos.flatMap((r) => r.headers || []), ...paquetes.flatMap((p) => p.environmentVariables || [])].some((h) => h.isSecret),
    estado: meta.status || null,
    creado: meta.publishedAt || null,
    ultimaActividad: meta.updatedAt || meta.publishedAt || null,
    fuentes: ['registro MCP'],
  }
}

export async function buscarMcp(consulta, op = {}) {
  const pedir = async (q) => (await conCache(`${MCP}?limit=30&version=latest&search=${encodeURIComponent(q)}`, op))?.servers || []
  let servidores = await pedir(consulta)
  // El registro busca por subcadena del nombre: «postgres database» no da nada
  // y «postgres» sí. Si la frase no encuentra, se prueba palabra a palabra.
  if (servidores.length === 0 && consulta.includes(' ')) {
    for (const w of consulta.split(' ').filter((x) => x.length > 3)) servidores = servidores.concat(await pedir(w))
  }
  const vistos = new Set()
  return servidores.map(servidorMcpACandidato).filter((c) => !vistos.has(c.id) && vistos.add(c.id))
}

export function pluginACandidato(p) {
  const src = p.source
  const url = typeof src === 'object' ? (src.url || (src.repo ? `https://github.com/${src.repo}` : null)) : null
  return {
    tipo: 'plugin',
    id: `plugin:${p.name}`,
    nombre: p.name,
    descripcion: p.description || '',
    palabrasClave: [p.name, p.category].filter(Boolean),
    categoria: p.category || null,
    autor: p.author?.name || null,
    repositorio: url ? url.replace(/\.git$/, '') : 'https://github.com/anthropics/claude-plugins-official',
    url: p.homepage || url || 'https://github.com/anthropics/claude-plugins-official',
    externo: typeof src === 'object',
    fijado: typeof src === 'string' || !!(src && (src.sha || src.ref)),
    licencia: p.license || null,
    fuentes: ['plugins oficiales'],
  }
}

export async function catalogoPlugins(op = {}) {
  const d = await conCache(PLUGINS_OFICIALES, op)
  return (d?.plugins || []).map(pluginACandidato)
}
