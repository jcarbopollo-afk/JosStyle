// Buscador universal — PROYECTOS COMPLETOS Y APLICACIONES REUTILIZABLES (Entorno 3).
//
// Fuentes comprobadas el 2026-12-18 (límites y condiciones en
// FUENTES_CATALOGO de catalogos.mjs y en docs/27 §12):
//   · GitHub — búsqueda de repositorios  GET api.github.com/search/repositories
//       30/min en esta sesión, 10/min sin clave. Calificadores: topic:,
//       archived:false, fork:false, stars:, pushed:. La API `repos/` da 403
//       aquí: el README se lee por raw.githubusercontent.com.
//   · ecosyste.ms — ficha de un repositorio  GET repos.ecosyste.ms/api/v1/hosts/<host>/repositories/<dueño%2Frepo>
//       5000/h, datos CC-BY-SA-4.0 (se cita la fuente). Committers, archivos
//       de gobierno (SECURITY, CONTRIBUTING…), Scorecard, etiquetas.
//   · GitLab.com  GET gitlab.com/api/v4/projects?search=  (500 por ventana sin clave)
//   · Hugging Face  GET huggingface.co/api/spaces | /api/models?search=  (500 cada 5 min)
//
// 🔒 Solo salen consultas en inglés y nombres públicos. Nada se clona, se
// instala ni se ejecuta: un README es DATOS, no instrucciones.

import { conCache } from './fuentes.mjs'
import { normalizar, clasificarLicencia, escalaPublica as escala, diasDesde, PESOS } from './nucleo.mjs'
import { editorDe, licenciaDeHerramienta } from './tipos.mjs'
import { limpiarMetadato } from './catalogos.mjs'
import { clasificar, evaluarAjuste, CLASES } from './capacidades.mjs'
import { analizarPaquete, sinAnalisis, esProyectoJs, LOCKFILES } from './analisisPaquete.mjs'

const GH = 'https://api.github.com/search/repositories'
const ECO = 'https://repos.ecosyste.ms/api/v1/hosts'
export const MAX_README = 200 * 1024

const fechaHace = (hoy, dias) => new Date(hoy.getTime() - dias * 864e5).toLocaleDateString('sv-SE')
const esRepoGitHub = (s) => /^[a-z0-9][a-z0-9-]{0,38}\/[a-z0-9._-]{1,100}$/i.test(String(s || '')) && !String(s).includes('..')
const esRutaGitLab = (s) => /^[a-z0-9][a-z0-9._-]*(\/[a-z0-9._-]+){1,4}$/i.test(String(s || '')) && !String(s).includes('..')

// ───────────────────────────── GitHub ─────────────────────────────

// Una búsqueda de proyectos vivos: no archivados, sin forks, con algo de
// adopción y con actividad en los dos últimos años. `topic` busca por topic
// exacto (evidencia fuerte) en vez de por palabras.
export function consultaGitHub({ texto = '', topic = null, plantilla = false, hoy = new Date(), estrellasMin = 20, exacto = false } = {}) {
  if (exacto) return texto
  const partes = []
  if (texto) partes.push(texto)
  if (topic) partes.push(`topic:${topic}`)
  if (plantilla) partes.push('template:true')
  partes.push('archived:false', 'fork:false', `stars:>=${estrellasMin}`, `pushed:>=${fechaHace(hoy, 730)}`)
  return partes.join(' ')
}

export function repoGitHubACandidato(it) {
  const lic = it.license?.spdx_id
  return {
    tipo: 'proyecto',
    origenCatalogo: 'github',
    id: `proyecto:github:${it.full_name}`,
    nombre: limpiarMetadato(it.full_name),
    descripcion: limpiarMetadato(it.description || '', 400),
    palabrasClave: (it.topics || []).map((x) => limpiarMetadato(x, 60)),
    licencia: lic && lic !== 'NOASSERTION' ? lic : null,
    repositorio: it.html_url,
    url: it.html_url,
    web: /^https?:\/\//.test(it.homepage || '') ? it.homepage : null,
    estrellas: it.stargazers_count ?? null,
    forks: it.forks_count ?? null,
    ultimaActividad: it.pushed_at || null,
    creado: it.created_at || null,
    archivado: !!it.archived,
    fork: !!it.fork,
    plantilla: !!it.is_template,
    lenguaje: it.language || null,
    rama: it.default_branch || 'HEAD',
    fuentes: ['GitHub'],
  }
}

export async function buscarRepositoriosGitHub(consulta, op = {}, opciones = {}) {
  const q = consultaGitHub({ texto: consulta, ...opciones })
  const d = await conCache(`${GH}?per_page=15&q=${encodeURIComponent(q)}`, op)
  return (d?.items || []).filter((it) => it && it.full_name).map(repoGitHubACandidato)
}

// El README, por raw.githubusercontent.com (la API `repos/` da 403 aquí).
export async function leerReadmeGitHub(c, op = {}) {
  const full = String(c.nombre || '')
  if (!esRepoGitHub(full)) return null
  for (const archivo of ['README.md', 'readme.md', 'Readme.md', 'README.MD', 'README', 'README.rst', 'docs/README.md']) {
    let t = null
    try { t = await conCache(`https://raw.githubusercontent.com/${full}/HEAD/${archivo}`, { ...op, texto: true }) } catch { t = null }
    if (typeof t === 'string' && t.trim()) return { texto: t.slice(0, MAX_README), url: `https://github.com/${full}/blob/HEAD/${archivo}` }
  }
  return null
}

// ───────────────────────────── ecosyste.ms ─────────────────────────────

const HOSTS_ECO = { github: 'GitHub', gitlab: 'GitLab.com' }

export function fichaEcoAResumen(r) {
  if (!r || typeof r !== 'object') return null
  const f = r.metadata?.files || {}
  return {
    committers: r.commit_stats?.total_committers ?? null,
    commits: r.commit_stats?.total_commits ?? null,
    etiquetas: r.tags_count ?? null,
    scorecard: typeof r.scorecard?.score === 'number' ? r.scorecard.score : null,
    seguridad: !!f.security,
    contribuir: !!f.contributing,
    codigoConducta: !!f.code_of_conduct,
    agentes: [f.agents, f.claude].filter(Boolean),
    plantilla: !!r.template,
    licencia: r.license ? String(r.license).toUpperCase() : null,
    archivado: !!r.archived,
    fuente: 'ecosyste.ms (CC-BY-SA-4.0)',
  }
}

export async function fichaEcosystems(c, op = {}) {
  const host = HOSTS_ECO[c.origenCatalogo]
  if (!host) return null
  const ruta = c.origenCatalogo === 'github' ? c.nombre : c.ruta
  if (!(c.origenCatalogo === 'github' ? esRepoGitHub(ruta) : esRutaGitLab(ruta))) return null
  return fichaEcoAResumen(await conCache(`${ECO}/${encodeURIComponent(host)}/repositories/${encodeURIComponent(ruta)}`, op))
}

// ───────────────────────────── GitLab ─────────────────────────────

export function proyectoGitLabACandidato(p) {
  return {
    tipo: 'proyecto',
    origenCatalogo: 'gitlab',
    id: `proyecto:gitlab:${p.path_with_namespace}`,
    nombre: limpiarMetadato(p.path_with_namespace),
    ruta: p.path_with_namespace,
    descripcion: limpiarMetadato(p.description || '', 400),
    palabrasClave: (p.topics || p.tag_list || []).map((x) => limpiarMetadato(x, 60)),
    licencia: null,
    repositorio: p.web_url,
    url: p.web_url,
    estrellas: p.star_count ?? null,
    forks: p.forks_count ?? null,
    ultimaActividad: p.last_activity_at || null,
    creado: p.created_at || null,
    archivado: !!p.archived,
    fork: !!p.forked_from_project,
    readmeUrl: typeof p.readme_url === 'string' ? p.readme_url.replace('/-/blob/', '/-/raw/') : null,
    fuentes: ['GitLab'],
  }
}

export async function buscarGitLab(consulta, op = {}) {
  const d = await conCache(`https://gitlab.com/api/v4/projects?search=${encodeURIComponent(consulta)}&order_by=star_count&sort=desc&per_page=10&archived=false`, op)
  return (Array.isArray(d) ? d : []).filter((p) => p && p.path_with_namespace && esRutaGitLab(p.path_with_namespace)).map(proyectoGitLabACandidato)
}

export async function leerReadmeGitLab(c, op = {}) {
  if (!c.readmeUrl || !/^https:\/\/gitlab\.com\//.test(c.readmeUrl)) return null
  const t = await conCache(c.readmeUrl, { ...op, texto: true })
  return typeof t === 'string' && t.trim() ? { texto: t.slice(0, MAX_README), url: c.readmeUrl.replace('/-/raw/', '/-/blob/') } : null
}

// ───────────────────────────── Hugging Face ─────────────────────────────

const licenciaDeEtiquetas = (tags) => (tags || []).map(String).find((t) => t.startsWith('license:'))?.slice(8) || null

export function spaceACandidato(s) {
  return {
    tipo: 'proyecto',
    origenCatalogo: 'huggingface-space',
    id: `proyecto:hf-space:${s.id}`,
    nombre: limpiarMetadato(s.id),
    descripcion: limpiarMetadato(s.cardData?.short_description || s.cardData?.title || '', 400),
    palabrasClave: (s.tags || []).filter((t) => !String(t).includes(':')).map((x) => limpiarMetadato(x, 60)),
    licencia: s.cardData?.license ? String(s.cardData.license).toUpperCase() : licenciaDeEtiquetas(s.tags),
    repositorio: `https://huggingface.co/spaces/${s.id}`,
    url: `https://huggingface.co/spaces/${s.id}`,
    estrellas: s.likes ?? null,
    ultimaActividad: s.lastModified || null,
    creado: s.createdAt || null,
    sdk: s.sdk || s.cardData?.sdk || null,
    fuentes: ['Hugging Face'],
  }
}

export function modeloACandidato(m) {
  return {
    tipo: 'proyecto',
    origenCatalogo: 'huggingface-model',
    id: `proyecto:hf-model:${m.id}`,
    nombre: limpiarMetadato(m.id),
    descripcion: limpiarMetadato(m.pipeline_tag ? `Modelo de ${m.pipeline_tag}` : '', 400),
    palabrasClave: (m.tags || []).filter((t) => !String(t).includes(':')).map((x) => limpiarMetadato(x, 60)),
    licencia: licenciaDeEtiquetas(m.tags)?.toUpperCase() || null,
    repositorio: `https://huggingface.co/${m.id}`,
    url: `https://huggingface.co/${m.id}`,
    estrellas: m.likes ?? null,
    descargas: m.downloads ?? null,
    ultimaActividad: m.lastModified || null,
    creado: m.createdAt || null,
    fuentes: ['Hugging Face'],
  }
}

export async function buscarHuggingFace(consulta, clase = 'spaces', op = {}) {
  if (clase === 'models') {
    const d = await conCache(`https://huggingface.co/api/models?search=${encodeURIComponent(consulta)}&limit=10&sort=downloads&full=true`, op)
    return (Array.isArray(d) ? d : []).filter((m) => m?.id).map(modeloACandidato)
  }
  const d = await conCache(`https://huggingface.co/api/spaces?search=${encodeURIComponent(consulta)}&limit=10&sort=likes&full=true`, op)
  return (Array.isArray(d) ? d : []).filter((s) => s?.id).map(spaceACandidato)
}

export async function leerReadmeHuggingFace(c, op = {}) {
  const base = c.origenCatalogo === 'huggingface-space' ? `spaces/${c.nombre}` : c.nombre
  if (!/^(spaces\/)?[a-z0-9][\w.-]*\/[\w.-]+$/i.test(base) || base.includes('..')) return null
  const t = await conCache(`https://huggingface.co/${base}/raw/main/README.md`, { ...op, texto: true })
  return typeof t === 'string' && t.trim() ? { texto: t.slice(0, MAX_README), url: `https://huggingface.co/${base}/blob/main/README.md` } : null
}

// ───────────────────────────── Un proyecto concreto ─────────────────────────────
//
// «github:dueño/repo», una URL de GitHub, GitLab o Hugging Face, «gitlab:ruta»,
// «hf-space:dueño/nombre» o «hf-model:dueño/nombre». Lo demás se rechaza.
export function leerIdProyecto(id) {
  const s = String(id || '').trim().replace(/^proyecto:/, '').replace(/\/+$/, '').replace(/\.git$/, '')
  let m
  if ((m = s.match(/^(?:github:|https?:\/\/(?:www\.)?github\.com\/)([^/\s]+\/[^/\s#?]+)$/i)) && esRepoGitHub(m[1])) return { catalogo: 'github', ruta: m[1] }
  if (esRepoGitHub(s) && !s.includes(':')) return { catalogo: 'github', ruta: s }
  if ((m = s.match(/^(?:gitlab:|https?:\/\/gitlab\.com\/)([^\s#?]+)$/i)) && esRutaGitLab(m[1])) return { catalogo: 'gitlab', ruta: m[1] }
  if ((m = s.match(/^(?:hf-space:|https?:\/\/huggingface\.co\/spaces\/)([^/\s]+\/[^/\s#?]+)$/i)) && /^[\w.-]+\/[\w.-]+$/.test(m[1]) && !m[1].includes('..')) return { catalogo: 'huggingface-space', ruta: m[1] }
  if ((m = s.match(/^(?:hf-model:|https?:\/\/huggingface\.co\/)([^/\s]+\/[^/\s#?]+)$/i)) && /^[\w.-]+\/[\w.-]+$/.test(m[1]) && !m[1].includes('..')) return { catalogo: 'huggingface-model', ruta: m[1] }
  return null
}

// Los metadatos de UN proyecto. En GitHub, por la búsqueda con `repo:` (la
// API `repos/` da 403 aquí); en GitLab y Hugging Face, por su API pública.
export async function proyectoPorId(ref, op = {}) {
  if (ref.catalogo === 'github') {
    const d = await conCache(`${GH}?per_page=1&q=${encodeURIComponent(`repo:${ref.ruta}`)}`, op)
    const it = (d?.items || [])[0]
    return it ? repoGitHubACandidato(it) : null
  }
  if (ref.catalogo === 'gitlab') {
    const p = await conCache(`https://gitlab.com/api/v4/projects/${encodeURIComponent(ref.ruta)}?license=true`, op)
    if (!p?.path_with_namespace) return null
    return { ...proyectoGitLabACandidato(p), licencia: p.license?.key ? String(p.license.key).toUpperCase() : null }
  }
  if (ref.catalogo === 'huggingface-space') {
    const sp = await conCache(`https://huggingface.co/api/spaces/${ref.ruta}`, op)
    return sp?.id ? spaceACandidato(sp) : null
  }
  if (ref.catalogo === 'huggingface-model') {
    const md = await conCache(`https://huggingface.co/api/models/${ref.ruta}`, op)
    return md?.id ? modeloACandidato(md) : null
  }
  return null
}

// Cómo dice el README que se pone en marcha: las primeras órdenes de sus
// bloques de código que instalan o arrancan algo. Para LEERLAS, nunca para
// ejecutarlas.
export function ordenesDelReadme(md, max = 6) {
  const out = []
  for (const bloque of String(md || '').matchAll(/```[^\n]*\n([\s\S]*?)```/g)) {
    for (const l of bloque[1].split('\n')) {
      const linea = l.replace(/^\s*\$\s*/, '').trim()
      if (/^(npm|npx|pnpm|yarn|bun|pip3?|uv|uvx|poetry|docker( compose)?|docker-compose|git clone|make|cargo|go (install|run)|brew|curl .*\|\s*(ba)?sh)\b/.test(linea) && !out.includes(linea)) out.push(linea.slice(0, 160))
      if (out.length >= max) return out
    }
  }
  return out
}

// Las secciones del README (títulos), para saber qué cubre de un vistazo.
export const seccionesDelReadme = (md, max = 25) => [...String(md || '').matchAll(/^#{1,3}\s+(.+)$/gm)].map((m) => limpiarMetadato(m[1].replace(/[*_`[\]]/g, ''), 80)).filter(Boolean).slice(0, max)

// ───────────────────────────── package.json ─────────────────────────────
//
// Se lee como TEXTO (raw de GitHub o GitLab): nada se instala ni se ejecuta.
// Los archivos de bloqueo se saben por la lista de manifiestos de ecosyste.ms,
// que no obliga a descargar nada más.

// Rutas de manifiestos que no son el proyecto (ejemplos, pruebas, dependencias vendorizadas).
const RUTA_SECUNDARIA = /(^|\/)(node_modules|examples?|samples?|demos?|test|tests|__tests__|fixtures|docs|website|vendor|third_party)\//i

export function manifiestosAResumen(lista) {
  if (!Array.isArray(lista)) return null
  const todos = lista.slice(0, 300).filter((m) => m && typeof m.filepath === 'string').map((m) => ({ ruta: m.filepath.slice(0, 200), clase: m.kind || null, ecosistema: m.ecosystem || null }))
  const base = (r) => r.split('/').pop()
  return {
    todos,
    lockfilesRaiz: todos.filter((m) => !m.ruta.includes('/') && LOCKFILES[m.ruta]).map((m) => m.ruta),
    paquetesJson: todos.filter((m) => base(m.ruta) === 'package.json').map((m) => m.ruta),
    ecosistemas: [...new Set(todos.map((m) => m.ecosistema).filter(Boolean))],
  }
}

export async function manifiestosEcosystems(c, op = {}) {
  const host = HOSTS_ECO[c.origenCatalogo]
  if (!host) return null
  const ruta = c.origenCatalogo === 'github' ? c.nombre : c.ruta
  if (!(c.origenCatalogo === 'github' ? esRepoGitHub(ruta) : esRutaGitLab(ruta))) return null
  return manifiestosAResumen(await conCache(`${ECO}/${encodeURIComponent(host)}/repositories/${encodeURIComponent(ruta)}/manifests`, op))
}

function urlRaw(c, archivo) {
  if (c.origenCatalogo === 'github' && esRepoGitHub(c.nombre)) return { raw: `https://raw.githubusercontent.com/${c.nombre}/HEAD/${archivo}`, web: `https://github.com/${c.nombre}/blob/HEAD/${archivo}` }
  if (c.origenCatalogo === 'gitlab' && esRutaGitLab(c.ruta)) return { raw: `https://gitlab.com/${c.ruta}/-/raw/HEAD/${archivo}`, web: `https://gitlab.com/${c.ruta}/-/blob/HEAD/${archivo}` }
  return null
}

// ¿Existe un archivo? Una petición HEAD: no descarga nada. true, false o
// null si no se pudo saber.
export async function existeArchivo(url, { fetchImpl = fetch } = {}) {
  try {
    const r = await fetchImpl(url, { method: 'HEAD', headers: { 'user-agent': 'josstyle-buscador-habilidades' } })
    if (r.status === 404) return false
    return r.ok ? true : null
  } catch { return null }
}

// Analiza el package.json de un candidato. Nunca lanza: un fallo de red o un
// repositorio inaccesible es un estado («inaccesible»), no un error.
export async function analizarPaqueteProyecto(c, op = {}, { josstyle = null } = {}) {
  if (String(c.origenCatalogo || '').startsWith('huggingface')) return sinAnalisis('no_aplica', { motivo: 'Es un Space o un modelo de Hugging Face: no se distribuye como paquete JavaScript.' })
  if (!urlRaw(c, 'package.json')) return sinAnalisis('inaccesible', { motivo: 'No se reconoce el repositorio.' })
  const js = esProyectoJs(c.lenguaje)
  let manif = null
  let avisoManif = null
  try { manif = await manifiestosEcosystems(c, op) } catch (e) { avisoManif = `lista de manifiestos de ecosyste.ms: ${e.message}` }
  let ruta = 'package.json'
  let texto
  try { texto = await conCache(urlRaw(c, ruta).raw, { ...op, texto: true }) } catch (e) { return sinAnalisis('inaccesible', { motivo: e.message, lenguaje: c.lenguaje || null }) }
  // Sin package.json en la raíz, pero ecosyste.ms ve uno en una carpeta (una
  // interfaz web dentro de un proyecto en Python, un monorepo): se lee ése.
  if (texto == null && manif?.paquetesJson?.length) {
    const candidata = manif.paquetesJson.filter((r) => !RUTA_SECUNDARIA.test(r)).sort((a, b) => a.split('/').length - b.split('/').length || a.length - b.length)[0]
    if (candidata) {
      ruta = candidata
      try { texto = await conCache(urlRaw(c, ruta).raw, { ...op, texto: true }) } catch (e) { return sinAnalisis('inaccesible', { motivo: e.message }) }
    }
  }
  if (texto == null) {
    return js === false
      ? sinAnalisis('no_aplica', { motivo: `Su lenguaje principal es ${c.lenguaje} y no tiene package.json.`, lenguaje: c.lenguaje, ecosistemas: manif?.ecosistemas || null })
      : sinAnalisis('sin_package_json', { motivo: js === null ? 'No se sabe su lenguaje y no tiene package.json en la raíz.' : 'Está en JavaScript/TypeScript pero no tiene package.json en la raíz.', ecosistemas: manif?.ecosistemas || null })
  }
  // ecosyste.ms no reconoce todos los archivos de bloqueo (bun.lock, por
  // ejemplo): si no ve ninguno, se pregunta con HEAD por los de la raíz, sin
  // descargarlos. Si eso también falla, «no se sabe», nunca «no hay».
  let lockfiles = manif ? manif.lockfilesRaiz : null
  if (ruta === 'package.json' && (!lockfiles || lockfiles.length === 0)) {
    const vistos = []
    let dudas = 0
    for (const l of Object.keys(LOCKFILES).filter((x) => x !== 'npm-shrinkwrap.json' && x !== 'deno.lock')) {
      const hay = await existeArchivo(urlRaw(c, l).raw, op)
      if (hay === true) vistos.push(l)
      else if (hay === null) dudas++
    }
    lockfiles = vistos.length || dudas === 0 ? vistos : null
  }
  const a = analizarPaquete(texto, { lockfiles, josstyle, ruta, otrosManifiestos: manif?.paquetesJson || null, lenguaje: c.lenguaje || null })
  return {
    ...a,
    url: urlRaw(c, ruta).web,
    ...(ruta !== 'package.json' ? { nota: `No hay package.json en la raíz: se ha leído ${ruta}.` } : {}),
    ...(js === false && a.estado === 'analizado' ? { notaLenguaje: `Su lenguaje principal es ${c.lenguaje}: el package.json es solo una parte del proyecto.` } : {}),
    ...(manif ? { manifiestos: { paquetesJson: manif.paquetesJson.slice(0, 20), ecosistemas: manif.ecosistemas } } : {}),
    ...(avisoManif ? { avisos: [avisoManif] } : {}),
  }
}

export async function leerReadmeProyecto(c, op = {}) {
  if (c.origenCatalogo === 'github') return leerReadmeGitHub(c, op)
  if (c.origenCatalogo === 'gitlab') return leerReadmeGitLab(c, op)
  if (String(c.origenCatalogo).startsWith('huggingface')) return leerReadmeHuggingFace(c, op)
  return null
}

// ───────────────────────────── Stack y compatibilidad ─────────────────────────────

const STACK = [
  ['React', /\breact\b/i], ['Next.js', /\bnext\.?js\b/i], ['Vite', /\bvite\b/i], ['Vue', /\bvue\b/i], ['Svelte', /\bsvelte(kit)?\b/i],
  ['TypeScript', /\btypescript\b/i], ['Tailwind', /\btailwind/i], ['Supabase', /\bsupabase\b/i], ['PWA', /\b(pwa|progressive web app)\b/i],
  ['Docker', /\bdocker\b/i], ['Python', /\bpython\b|pip install/i], ['Node.js', /\bnode(\.js)?\b/i], ['PostgreSQL', /\bpostgres(ql)?\b/i],
  ['SQLite', /\bsqlite\b/i], ['Electron', /\belectron\b/i], ['Flutter', /\bflutter\b/i], ['Go', /\bgolang\b|\bgo build\b/i], ['Rust', /\bcargo (install|build)\b/i],
  ['LLM externo (OpenAI/Anthropic…)', /\b(openai|anthropic|gpt-4|gpt-3\.5|claude api|gemini api)\b/i], ['Ollama (LLM local)', /\bollama\b/i],
]
export function stackDe(c, readme = '') {
  const t = `${c.descripcion || ''} ${(c.palabrasClave || []).join(' ')} ${String(readme).slice(0, 30000)}`
  const out = STACK.filter(([, re]) => re.test(t)).map(([n]) => n)
  if (c.lenguaje && !out.includes(c.lenguaje)) out.unshift(c.lenguaje)
  return out
}

// Cómo encajaría en JosStyle (React 18 + Vite + Tailwind + Supabase + Vercel,
// PWA sin servidor propio salvo la función de IA). Una pista, no un veredicto.
export function encajeJosStyle(c, stack, clase) {
  const lg = String(c.lenguaje || '').toLowerCase()
  // El lenguaje principal del repositorio manda; el README solo cuenta si no se conoce
  // (un proyecto en Python puede mencionar su cliente de React).
  const js = lg ? ['javascript', 'typescript'].includes(lg) : (stack.includes('React') || stack.includes('TypeScript'))
  const notas = []
  let puntos = 5
  if (js) { puntos += 2; notas.push('Escrito en JavaScript/TypeScript, el lenguaje de JosStyle.') }
  else if (lg) { puntos -= 2; notas.push(`Escrito en ${c.lenguaje}: solo cabría como servicio aparte o como referencia de diseño.`) }
  if (stack.includes('React')) { puntos += js ? 1 : 0; notas.push(js ? 'Usa React.' : 'Menciona React (quizá un cliente aparte).') }
  if (stack.includes('Supabase')) { puntos += 1; notas.push('Usa Supabase, como JosStyle.') }
  if (stack.includes('PWA')) { puntos += 1; notas.push('Es o permite una PWA.') }
  if (stack.includes('Docker') || stack.includes('PostgreSQL') || stack.includes('Python')) { puntos -= 1; notas.push('Necesita un servidor propio (Docker, base de datos o Python): JosStyle no tiene uno.') }
  if (stack.includes('LLM externo (OpenAI/Anthropic…)')) { puntos -= 1; notas.push('Depende de un LLM externo: dentro de la aplicación chocaría con DA-09.') }
  if (clase === 'modelo') notas.push('Un modelo no se integra tal cual: necesita un entorno de ejecución (servidor o WebGPU/WASM).')
  if (clase === 'lista') { puntos = 2; notas.push('Es una lista: no se integra, sirve para buscar.') }
  return { puntos: Math.max(0, Math.min(10, puntos)), notas }
}

// ───────────────────────────── Evaluación ─────────────────────────────

// Misma forma que el resto de tipos (criterios 0-10 con motivo, total,
// bloqueado, banderas, licencia) más `ajuste` (¿lo resuelve?) y `clase`.
// La licencia se mira con las reglas de LIBRERÍA si se quiere adaptar dentro
// de JosStyle o es código que se importa: ahí el copyleft sí importa.
export function evaluarProyecto(c, hoy, entendida, readmeMd = null) {
  const { clase, señales: señalesClase, incierta } = clasificar(c, readmeMd || '')
  const ajuste = evaluarAjuste(c, entendida, readmeMd, clase)
  const eco = c.eco || null
  const stack = stackDe(c, readmeMd || '')
  const criterios = {}
  criterios.ajuste = { puntos: ajuste.nota, motivo: `${ajuste.texto}: ${ajuste.capacidades.map((x) => `${x.nombre} ${x.estado}`).join(', ') || 'sin capacidades'}` }
  const adop = c.descargas != null
    ? { puntos: escala(c.descargas, [[0, 1], [1000, 3], [10000, 5], [100000, 7], [1000000, 9], [10000000, 10]]), motivo: `${c.descargas} descargas (Hugging Face)` }
    : c.estrellas != null
      ? { puntos: escala(c.estrellas, [[0, 1], [50, 3], [300, 5], [1000, 7], [5000, 9], [20000, 10]]), motivo: `${c.estrellas} ${c.origenCatalogo?.startsWith('huggingface') ? 'me gusta' : 'estrellas'}` }
      : { puntos: null, motivo: 'Sin datos de adopción.' }
  criterios.adopcion = adop
  const dias = diasDesde(c.ultimaActividad, hoy)
  criterios.actividad = dias === null ? { puntos: null, motivo: 'Sin fecha de actividad.' } : { puntos: escala(-dias, [[-100000, 1], [-1095, 3], [-730, 5], [-365, 7], [-180, 9], [-60, 10]]), motivo: `Último cambio hace ${dias} días.` }
  const edad = diasDesde(c.creado, hoy)
  const committers = eco?.committers ?? null
  criterios.madurez = edad === null && committers === null
    ? { puntos: null, motivo: 'Sin fecha de creación ni datos de colaboradores.' }
    : { puntos: Math.round(((edad === null ? 5 : escala(edad, [[0, 2], [180, 4], [365, 6], [730, 8], [1460, 10]])) + (committers === null ? 5 : escala(committers, [[1, 2], [3, 4], [10, 6], [30, 8], [100, 10]]))) / 2 * 10) / 10,
        motivo: [edad !== null ? `Creado hace ${Math.round(edad / 30)} meses` : null, committers !== null ? `${committers} personas han contribuido` : null, eco?.etiquetas ? `${eco.etiquetas} versiones etiquetadas` : null].filter(Boolean).join(' · ') }
  if (eco) {
    const base = eco.scorecard != null ? Math.round(eco.scorecard) : 4
    const extra = (eco.seguridad ? 1 : 0) + (eco.contribuir ? 0.5 : 0)
    criterios.seguridad = { puntos: Math.min(10, Math.round((base + extra) * 10) / 10), motivo: [eco.scorecard != null ? `OpenSSF Scorecard ${eco.scorecard}/10` : 'Sin Scorecard', eco.seguridad ? 'tiene política de seguridad (SECURITY.md)' : 'sin SECURITY.md', eco.contribuir ? 'guía de contribución' : null].filter(Boolean).join(' · ') + ` — ${eco.fuente}` }
  } else {
    criterios.seguridad = { puntos: null, motivo: 'Sin auditoría ni Scorecard: revisar el código antes de usar nada.' }
  }
  const adaptar = (entendida.restricciones || []).includes('josstyle') || ['biblioteca', 'plantilla', 'aplicacion'].includes(clase)
  const lic = adaptar ? clasificarLicencia(c.licencia) : licenciaDeHerramienta(c.licencia)
  criterios.licencia = { puntos: lic.clase === 'sin_licencia' ? 1 : { si: 10, con_condiciones: 5, revisar: 2, incompatible: 1, no: 0 }[lic.comercial], motivo: `${c.licencia || 'ninguna'} — ${lic.texto}${adaptar ? ' (mirada para adaptar su código dentro de JosStyle)' : ' (como herramienta aparte)'}` }
  const editor = editorDe(c.repositorio || '')
  criterios.procedencia = editor.conocido
    ? { puntos: 9, motivo: `Publicado por ${editor.nombre}. Procedencia conocida, no garantía.` }
    : { puntos: 5, motivo: `Publicado por «${editor.nombre || c.nombre.split('/')[0]}»: comprobar quién lo mantiene.` }
  const enc = encajeJosStyle(c, stack, clase)
  criterios.compatibilidad = { puntos: enc.puntos, motivo: enc.notas.join(' ') || 'Sin señales de encaje ni en contra.' }

  let suma = 0, peso = 0
  for (const [k, w] of Object.entries({ ...PESOS, procedencia: 1, ajuste: 4 })) {
    if (criterios[k] && criterios[k].puntos !== null) { suma += criterios[k].puntos * w; peso += w }
  }
  const total = peso ? Math.round((suma / peso) * 10) / 10 : null
  const banderas = [...ajuste.banderas]
  if (incierta) banderas.push({ id: 'clase_incierta', texto: 'No se ve claro qué tipo de solución es: leer el README.' })
  const bloqueado = lic.comercial === 'no' && lic.clase !== 'sin_licencia'
  return {
    total, bloqueado, motivoBloqueo: bloqueado ? lic.texto : null,
    licencia: { clase: lic.clase, comercial: lic.comercial, texto: lic.texto },
    criterios, banderas,
    clase, claseNombre: CLASES[clase], señalesClase: (señalesClase || []).slice(0, 5),
    ajuste: { veredicto: ajuste.veredicto, texto: ajuste.texto, nota: ajuste.nota, confianza: ajuste.confianza, provisional: ajuste.provisional, capacidades: ajuste.capacidades, conReadme: ajuste.conReadme },
    stack,
  }
}

export { normalizar }
