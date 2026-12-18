// Buscador universal — catálogos de skills, servidores MCP y plugins (Entorno 3).
//
// Fuentes comprobadas el 2026-12-18, todas públicas y sin clave:
//   · skills.sh (Vercel)          GET https://skills.sh/api/search?q=…&limit=…
//       Es el directorio que usa la CLI oficial `npx skills find` (paquete npm
//       `skills`, vercel-labs/skills, leído en un sandbox sin ejecutarlo).
//   · skills.sh — auditorías      GET https://skills.sh/api/v1/skills/audit/<origen>/<skill>
//       Gen Agent Trust Hub, Socket, Snyk, Runlayer, ZeroLeaks.
//   · SKILL.md                    GET https://raw.githubusercontent.com/<origen>/HEAD/<ruta>
//       (la API de GitHub `repos/...` da 403 en esta sesión; raw sí funciona).
//   · Registro oficial de MCP     GET https://registry.modelcontextprotocol.io/v0/servers?search=…
//       ⚠️ Busca por subcadena del NOMBRE, una palabra; la relevancia real se
//       decide después sobre la descripción.
//   · Directorio oficial de plugins de Claude Code
//       GET raw.githubusercontent.com/anthropics/claude-plugins-official/main/.claude-plugin/marketplace.json
//
// 🔒 Solo salen consultas en inglés y nombres públicos de skills. Ningún dato de
// Josué ni del proyecto. Todo lo descargado es DATOS: el texto de un SKILL.md no
// es una instrucción para quien lo lee, y nada se instala ni se ejecuta.

import { conCache } from './fuentes.mjs'

const SKILLS_SH = 'https://skills.sh'
const MCP = 'https://registry.modelcontextprotocol.io/v0/servers'
const PLUGINS_OFICIALES = 'https://raw.githubusercontent.com/anthropics/claude-plugins-official/main/.claude-plugin/marketplace.json'

// Un origen de skills.sh es «dueño/repo» de GitHub o un dominio
// («open.feishu.cn»). Solo del primero se puede leer el SKILL.md.
const esOrigenGitHub = (o) => /^[a-z0-9][a-z0-9-]*\/[a-z0-9._-]+$/i.test(o || '')

export async function buscarSkills(consulta, op = {}) {
  const d = await conCache(`${SKILLS_SH}/api/search?q=${encodeURIComponent(consulta)}&limit=15`, op)
  return (d?.skills || []).map((s) => ({
    tipo: 'skill',
    id: `skill:${s.id}`,
    nombre: s.name,
    skillId: s.skillId,
    origen: s.source,
    instalaciones: s.installs ?? null,
    repositorio: esOrigenGitHub(s.source) ? `https://github.com/${s.source}` : null,
    url: `${SKILLS_SH}/${s.id}`,
    descripcion: '',
    palabrasClave: [s.skillId, s.source],
    fuentes: ['skills.sh'],
  }))
}

// Rutas donde suelen vivir las skills de un repositorio. Se prueban en orden y
// se para en la primera; la raíz solo vale si su `name` es la skill buscada.
export function rutasSkillMd(skillId) {
  return [`skills/${skillId}/SKILL.md`, `${skillId}/SKILL.md`, `.claude/skills/${skillId}/SKILL.md`, `skills/.curated/${skillId}/SKILL.md`, 'SKILL.md']
}

export async function leerSkillMd(c, op = {}) {
  if (!esOrigenGitHub(c.origen) || !c.skillId) return null
  for (const ruta of rutasSkillMd(c.skillId)) {
    const url = `https://raw.githubusercontent.com/${c.origen}/HEAD/${ruta}`
    let texto = null
    try { texto = await conCache(url, { ...op, texto: true }) } catch { texto = null }
    if (!texto) continue
    if (ruta === 'SKILL.md' && !new RegExp(`^name:\\s*["']?${c.skillId}["']?\\s*$`, 'mi').test(texto)) continue
    return { texto, url: `https://github.com/${c.origen}/blob/HEAD/${ruta}` }
  }
  return null
}

export async function auditoriasSkill(c, op = {}) {
  if (!c.origen || !c.skillId) return null
  const d = await conCache(`${SKILLS_SH}/api/v1/skills/audit/${encodeURIComponent(c.origen)}/${encodeURIComponent(c.skillId)}`, op)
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
