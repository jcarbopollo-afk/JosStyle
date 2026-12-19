// Buscador de habilidades — fuentes externas (Entorno 3).
//
// Solo APIs públicas y sin clave:
//   · npm:      registry.npmjs.org (búsqueda, ficha) y api.npmjs.org (descargas)
//   · GitHub:   api.github.com/search/repositories, SIN autenticar (10 consultas
//               por minuto). ⚠️ `gh api search/...` de esta sesión solo ve los
//               repositorios de Josué: no sirve para descubrir proyectos ajenos.
//   · deps.dev: estrellas, licencia, OpenSSF Scorecard y avisos de seguridad
//               (Google, gratis, sin clave). Evita gastar el cupo de GitHub.
//
// 🔒 Nunca se envía nada de Josué ni del proyecto: lo único que sale es la
// consulta en inglés que construye `entenderNecesidad` y nombres de paquetes.
// Todo lo descargado se trata como DATOS: una descripción de un paquete no es
// una instrucción.

import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const AQUI = dirname(fileURLToPath(import.meta.url))
const CACHE = join(AQUI, '.cache')
const HORAS_CACHE = 24
const UA = 'josstyle-buscador-habilidades'

// `sinGuardar`: no escribe en la caché (las pruebas con respuestas falsas).
export async function conCache(url, { fetchImpl = fetch, sinCache = false, texto = false, sinGuardar = false } = {}) {
  const archivo = join(CACHE, createHash('sha1').update(url).digest('hex') + '.json')
  if (!sinCache) {
    try {
      const g = JSON.parse(await readFile(archivo, 'utf8'))
      if (Date.now() - g.t < HORAS_CACHE * 3600e3) return g.datos
    } catch { /* sin caché: se descarga */ }
  }
  const r = await fetchImpl(url, { headers: { 'user-agent': UA, accept: texto ? 'text/plain' : 'application/json' } })
  if (r.status === 404) return null
  if (!r.ok) throw new Error(`${r.status} en ${new URL(url).host}`)
  const datos = texto ? await r.text() : await r.json()
  if (sinGuardar) return datos
  await mkdir(CACHE, { recursive: true })
  await writeFile(archivo, JSON.stringify({ t: Date.now(), datos }))
  return datos
}

export async function buscarNpm(consulta, op = {}) {
  const d = await conCache(`https://registry.npmjs.org/-/v1/search?size=10&text=${encodeURIComponent(consulta)}`, op)
  return (d?.objects || []).map((o) => ({
    nombre: o.package.name,
    paquete: o.package.name,
    descripcion: o.package.description || '',
    palabrasClave: o.package.keywords || [],
    licencia: o.package.license || null,
    repositorio: o.package.links?.repository || null,
    descargasSemana: o.downloads?.weekly ?? null,
    ultimaActividad: o.package.date || null,
    fuentes: ['npm'],
  }))
}

export async function buscarGitHub(consulta, op = {}) {
  const q = encodeURIComponent(`${consulta} archived:false`)
  const d = await conCache(`https://api.github.com/search/repositories?per_page=10&sort=stars&q=${q}`, op)
  return (d?.items || []).map((it) => ({
    nombre: it.full_name,
    descripcion: it.description || '',
    palabrasClave: it.topics || [],
    licencia: it.license?.spdx_id || null,
    repositorio: it.html_url,
    estrellas: it.stargazers_count,
    ultimaActividad: it.pushed_at,
    creado: it.created_at,
    archivado: it.archived,
    lenguaje: it.language,
    fuentes: ['github'],
  }))
}

// Completa una candidata con lo que falte: ficha de npm (obsoleto,
// dependencias, repositorio), descargas, y deps.dev (estrellas, licencia del
// repositorio, Scorecard, avisos). Cada fuente que falle se apunta y se sigue.
export async function enriquecer(c, op = {}) {
  const fallos = []
  const out = { ...c }
  if (c.paquete) {
    try {
      const f = await conCache(`https://registry.npmjs.org/${encodeURIComponent(c.paquete).replace('%40', '@')}/latest`, op)
      if (f) {
        out.version = f.version
        out.deprecado = !!f.deprecated
        out.dependencias = Object.keys(f.dependencies || {}).length
        out.nombresDependencias = Object.keys(f.dependencies || {})
        out.licencia = out.licencia || (typeof f.license === 'string' ? f.license : null)
        out.repositorio = out.repositorio || f.repository?.url || null
        out.scriptInstalacion = !!(f.scripts?.postinstall || f.scripts?.install || f.scripts?.preinstall)
        out.descripcion = out.descripcion || f.description || ''
        if (!out.palabrasClave?.length) out.palabrasClave = Array.isArray(f.keywords) ? f.keywords : []
      }
    } catch (e) { fallos.push(`npm: ${e.message}`) }
    if (out.descargasSemana == null) {
      try {
        const d = await conCache(`https://api.npmjs.org/downloads/point/last-week/${c.paquete}`, op)
        out.descargasSemana = d?.downloads ?? null
      } catch (e) { fallos.push(`descargas: ${e.message}`) }
    }
    if (out.version) {
      try {
        const v = await conCache(`https://api.deps.dev/v3/systems/npm/packages/${encodeURIComponent(c.paquete)}/versions/${encodeURIComponent(out.version)}`, op)
        if (v) {
          out.vulnerabilidades = (v.advisoryKeys || []).length
          out.ultimaActividad = out.ultimaActividad || v.publishedAt || null
          if (v.isDeprecated) out.deprecado = true
        }
      } catch (e) { fallos.push(`deps.dev versión: ${e.message}`) }
    }
  }
  if (c.paquete && !out.creado) {
    try {
      const pk = await conCache(`https://api.deps.dev/v3/systems/npm/packages/${encodeURIComponent(c.paquete)}`, op)
      const fechas = (pk?.versions || []).map((v) => v.publishedAt).filter(Boolean).sort()
      if (fechas.length) { out.creado = fechas[0]; out.ultimaActividad = out.ultimaActividad || fechas[fechas.length - 1] }
    } catch (e) { fallos.push(`deps.dev paquete: ${e.message}`) }
  }
  const m = String(out.repositorio || '').toLowerCase().match(/github\.com[/:]([^/\s]+)\/([^/\s#?]+)/)
  if (m) {
    try {
      const p = await conCache(`https://api.deps.dev/v3/projects/${encodeURIComponent(`github.com/${m[1]}/${m[2].replace(/\.git$/, '')}`)}`, op)
      if (p) {
        out.estrellas = out.estrellas ?? p.starsCount ?? null
        out.scorecard = p.scorecard?.overallScore ?? null
        if (!out.licencia || out.licencia === 'NOASSERTION') out.licencia = p.license || out.licencia
      }
    } catch (e) { fallos.push(`deps.dev proyecto: ${e.message}`) }
  }
  if (fallos.length) out.fallosFuentes = fallos
  return out
}

// El package.json de JosStyle (dos carpetas más arriba), para comparar
// versiones con los candidatos. Solo se lee; sin red.
export async function leerPaqueteJosStyle() {
  try { return JSON.parse(await readFile(join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'package.json'), 'utf8')) } catch { return null }
}
