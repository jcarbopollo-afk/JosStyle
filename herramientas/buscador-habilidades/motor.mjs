// Buscador universal de skills y proyectos — MOTOR COMPARTIDO (Entorno 3).
//
// Una sola función, `buscarUniversal`, para las dos formas de uso:
//   · modo Claude Code: `buscar.mjs … --json` (o el informe en Markdown)
//   · modo visual:      `servidor.mjs` → GET /api/buscar → la página de `ui/`
// Las dos reciben EXACTAMENTE el mismo objeto (esquema `josstyle.buscador/1`,
// validado por `validarResultado`). Ninguna capa vuelve a puntuar ni a filtrar:
// si una regla cambia, cambia aquí y la ven las dos.
//
// Las fuentes se inyectan (`fuentes`), así las pruebas recorren el motor entero
// sin red. Un catálogo que falla se apunta en `avisos` y el resto sigue.

import { entenderNecesidad, relevancia, fusionar, evaluar, ordenFinal, buscarEnRegistro, normalizar } from './nucleo.mjs'
import { IDS_TIPOS, TIPOS, evaluarPorTipo, instalacionManual, leerCabeceraSkill, editorDe } from './tipos.mjs'
import * as fuentesReales from './fuentes.mjs'
import * as catalogosReales from './catalogos.mjs'

export const ESQUEMA = 'josstyle.buscador/1'
export const FUENTES_POR_DEFECTO = { ...fuentesReales, ...catalogosReales }

async function enParalelo(items, n, fn) {
  const out = new Array(items.length)
  let i = 0
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => {
    while (i < items.length) { const k = i++; out[k] = await fn(items[k], k) }
  }))
  return out
}

// Consultas por catálogo. skills.sh entiende frases cortas (búsqueda difusa);
// el registro MCP solo subcadenas de UNA palabra del nombre.
export function consultasPara(tipo, entendida) {
  const grupos = entendida.conceptos || []
  const sueltas = entendida.sueltas || []
  if (tipo === 'libreria') return entendida.consultas
  const base = [...grupos.map((g) => g[0]), ...sueltas]
  if (tipo === 'mcp') return [...new Set([...grupos.map((g) => g[0].split(' ')[0]), ...sueltas])].slice(0, 3)
  return [...new Set(base)].slice(0, 3)
}

const conRelevancia = (lista, entendida) => lista.map((c) => ({ ...c, relevancia: relevancia(c, entendida) }))

// ───────────────────────── Un buscador por tipo ─────────────────────────

async function buscarLibrerias(entendida, ctx) {
  const { f, op, limite, avisos, hoy, sinGithub } = ctx
  const listas = []
  for (const q of consultasPara('libreria', entendida)) {
    try { listas.push(await f.buscarNpm(q, op)) } catch (e) { avisos.push(`npm «${q}»: ${e.message}`) }
    if (!sinGithub) { try { listas.push(await f.buscarGitHub(q, op)) } catch (e) { avisos.push(`GitHub «${q}»: ${e.message}`) } }
  }
  const prelim = conRelevancia(fusionar(listas), entendida).filter((c) => c.relevancia > 0)
    .map((c) => ({ ...c, evaluacion: evaluar(c, hoy, entendida) }))
    .sort((a, b) => ordenFinal(b) - ordenFinal(a)).slice(0, limite * 2)
  const ricos = await enParalelo(prelim, 4, async (c) => {
    const r = await f.enriquecer(c, op)
    if (r.fallosFuentes) avisos.push(`${c.nombre}: ${r.fallosFuentes.join('; ')}`)
    return { ...r, tipo: 'libreria', relevancia: c.relevancia }
  })
  return ricos
}

async function buscarSkillsTipo(entendida, ctx) {
  const { f, op, limite, avisos } = ctx
  const porId = new Map()
  for (const q of consultasPara('skill', entendida)) {
    try { for (const c of await f.buscarSkills(q, op)) if (!porId.has(c.id)) porId.set(c.id, c) } catch (e) { avisos.push(`skills.sh «${q}»: ${e.message}`) }
  }
  // Antes de leer los SKILL.md solo se conoce el nombre: se ordena por
  // relevancia del nombre y después por instalaciones, y se leen los primeros.
  const prelim = conRelevancia([...porId.values()], entendida)
    .sort((a, b) => (b.relevancia - a.relevancia) || ((b.instalaciones ?? 0) - (a.instalaciones ?? 0)))
    .slice(0, limite * 2)
  return enParalelo(prelim, 4, async (c) => {
    const out = { ...c }
    try {
      const md = await f.leerSkillMd(c, op)
      if (md) {
        const { cabecera, cuerpo } = leerCabeceraSkill(md.texto)
        out.descripcion = cabecera.description || ''
        out.licencia = cabecera.license || null
        out.cuerpo = cuerpo
        out.skillMd = md.url
      }
    } catch (e) { avisos.push(`SKILL.md de ${c.nombre}: ${e.message}`) }
    try { out.auditorias = await f.auditoriasSkill(c, op) } catch (e) { avisos.push(`auditorías de ${c.nombre}: ${e.message}`) }
    // Sin `license` en la cabecera, vale la del repositorio (deps.dev).
    if (!out.licencia && c.repositorio) {
      try {
        const r = await f.enriquecer({ nombre: c.nombre, repositorio: c.repositorio, fuentes: [] }, op)
        if (r.licencia) { out.licencia = r.licencia; out.licenciaDelRepositorio = true }
        out.estrellas = r.estrellas ?? null
      } catch (e) { avisos.push(`repositorio de ${c.nombre}: ${e.message}`) }
    }
    return { ...out, relevancia: relevancia(out, entendida) }
  })
}

async function buscarMcpTipo(entendida, ctx) {
  const { f, op, limite, avisos } = ctx
  const porId = new Map()
  for (const q of consultasPara('mcp', entendida)) {
    try { for (const c of await f.buscarMcp(q, op)) if (!porId.has(c.id)) porId.set(c.id, c) } catch (e) { avisos.push(`registro MCP «${q}»: ${e.message}`) }
  }
  const prelim = conRelevancia([...porId.values()], entendida).filter((c) => c.relevancia > 0)
    .sort((a, b) => b.relevancia - a.relevancia).slice(0, limite * 2)
  return enParalelo(prelim, 4, async (c) => {
    if (!c.repositorio) return c
    const r = await f.enriquecer({ ...c, paquete: undefined }, op)
    return { ...c, estrellas: r.estrellas ?? null, scorecard: r.scorecard ?? null, licencia: c.licencia || r.licencia || null }
  })
}

async function buscarPluginsTipo(entendida, ctx) {
  const { f, op, limite, avisos } = ctx
  let todos = []
  try { todos = await f.catalogoPlugins(op) } catch (e) { avisos.push(`plugins oficiales: ${e.message}`); return [] }
  const prelim = conRelevancia(todos, entendida).filter((c) => c.relevancia > 0)
    .sort((a, b) => b.relevancia - a.relevancia).slice(0, limite * 2)
  return enParalelo(prelim, 4, async (c) => {
    if (!/github\.com/.test(c.repositorio || '')) return c
    const r = await f.enriquecer({ ...c, paquete: undefined }, op)
    return { ...c, estrellas: r.estrellas ?? null, licencia: c.licencia || r.licencia || null }
  })
}

const BUSCADORES = { libreria: buscarLibrerias, skill: buscarSkillsTipo, mcp: buscarMcpTipo, plugin: buscarPluginsTipo }

// ───────────────────────── Forma del resultado ─────────────────────────

function aResultado(c) {
  const e = c.evaluacion
  return {
    id: c.id,
    tipo: c.tipo,
    nombre: c.nombre,
    descripcion: String(c.descripcion || '').slice(0, 400),
    editor: editorDe(c.origen || c.repositorio || ''),
    url: c.url || c.repositorio || (c.paquete ? `https://www.npmjs.com/package/${c.paquete}` : null),
    repositorio: c.repositorio || null,
    paquete: c.paquete || null,
    licencia: c.licencia || null,
    relevancia: c.relevancia ?? null,
    orden: Math.round(ordenFinal(c) * 100) / 100,
    evaluacion: { total: e.total, bloqueado: e.bloqueado, motivoBloqueo: e.motivoBloqueo || null, licencia: { clase: e.licencia.clase, comercial: e.licencia.comercial, texto: e.licencia.texto }, criterios: e.criterios, banderas: e.banderas },
    datos: { instalaciones: c.instalaciones ?? null, estrellas: c.estrellas ?? null, descargasSemana: c.descargasSemana ?? null, ultimaActividad: c.ultimaActividad ?? null, skillMd: c.skillMd || null },
    instalacion: instalacionManual(c),
    fuentes: c.fuentes || [],
  }
}

// ───────────────────────── La función ─────────────────────────

export async function buscarUniversal({ necesidad, tipos = IDS_TIPOS, limite = 5, registro = null, op = {}, hoy = new Date(), fuentes = FUENTES_POR_DEFECTO, sinGithub = false, modo = 'claude-code' } = {}) {
  const texto = String(necesidad || '').trim()
  if (!texto) throw new Error('Falta la necesidad: qué quieres encontrar, en una frase.')
  const pedidos = tipos.filter((t) => IDS_TIPOS.includes(t))
  if (pedidos.length === 0) throw new Error(`Tipo desconocido. Tipos: ${IDS_TIPOS.join(', ')}`)
  const entendida = entenderNecesidad(texto)
  const avisos = []
  const ctx = { f: fuentes, op, limite, avisos, hoy, sinGithub }

  const porTipo = {}
  const resultados = []
  for (const tipo of pedidos) {
    let candidatos = []
    try { candidatos = await BUSCADORES[tipo](entendida, ctx) } catch (e) { avisos.push(`${TIPOS[tipo].nombre}: ${e.message}`) }
    const evaluados = candidatos
      .filter((c) => (c.relevancia ?? 0) > 0)
      .map((c) => ({ ...c, tipo, evaluacion: evaluarPorTipo({ ...c, tipo }, hoy, entendida, evaluar) }))
      .sort((a, b) => ordenFinal(b) - ordenFinal(a))
      .slice(0, limite)
    porTipo[tipo] = { encontrados: candidatos.length, mostrados: evaluados.length, catalogos: TIPOS[tipo].catalogos }
    resultados.push(...evaluados.map(aResultado))
  }
  resultados.sort((a, b) => b.orden - a.orden)
  if (entendida.conceptos.length === 0 && entendida.sueltas.length === 0) avisos.push('No se ha entendido ningún concepto: prueba con otras palabras o amplía VOCABULARIO en nucleo.mjs.')

  return {
    esquema: ESQUEMA,
    necesidad: texto,
    fecha: hoy.toLocaleDateString('sv-SE'),
    modo,
    tipos: pedidos,
    entendida: { terminos: entendida.terminos, sueltas: entendida.sueltas, consultas: Object.fromEntries(pedidos.map((t) => [t, consultasPara(t, entendida)])) },
    previos: registro ? resumenPrevios(buscarEnRegistro(registro, texto)) : { investigaciones: [], soluciones: [] },
    porTipo,
    resultados,
    avisos,
    nota: 'Los números solo ordenan. Nada se instala: cada orden de instalación es manual y se revisa antes. Ningún resultado se declara seguro.',
  }
}

const resumenPrevios = (p) => ({
  investigaciones: p.investigaciones.slice(0, 5).map((i) => ({ fecha: i.fecha, necesidad: i.necesidad, estado: i.estado, conclusion: i.conclusion || '' })),
  soluciones: p.soluciones.slice(0, 8).map((s) => ({ id: s.id, nombre: s.nombre, veredicto: s.veredicto, notas: s.notas || '' })),
})

// ───────────────────────── Contrato ─────────────────────────
//
// Lo que la interfaz visual (y cualquier otra capa) puede dar por hecho.
// Devuelve la lista de problemas; vacía = válido.

export function validarResultado(r) {
  const p = []
  if (!r || r.esquema !== ESQUEMA) p.push(`esquema distinto de ${ESQUEMA}`)
  for (const k of ['necesidad', 'fecha', 'modo']) if (typeof r?.[k] !== 'string') p.push(`falta ${k}`)
  if (!Array.isArray(r?.tipos)) p.push('tipos no es lista')
  if (!Array.isArray(r?.resultados)) p.push('resultados no es lista')
  if (!Array.isArray(r?.avisos)) p.push('avisos no es lista')
  for (const [i, x] of (r?.resultados || []).entries()) {
    if (!IDS_TIPOS.includes(x.tipo)) p.push(`resultado ${i}: tipo ${x.tipo}`)
    if (!x.id || !x.nombre) p.push(`resultado ${i}: sin id o nombre`)
    if (!x.evaluacion || !('total' in x.evaluacion) || typeof x.evaluacion.bloqueado !== 'boolean') p.push(`resultado ${i}: evaluación incompleta`)
    for (const [k, v] of Object.entries(x.evaluacion?.criterios || {})) {
      if (!(v.puntos === null || (typeof v.puntos === 'number' && v.puntos >= 0 && v.puntos <= 10))) p.push(`resultado ${i}: ${k} fuera de 0-10`)
      if (typeof v.motivo !== 'string') p.push(`resultado ${i}: ${k} sin motivo`)
    }
    if (x.instalacion && !x.instalacion.aviso) p.push(`resultado ${i}: orden de instalación sin aviso`)
  }
  return p
}

// ───────────────────────── Informe en Markdown ─────────────────────────

export function informeUniversal(r) {
  const l = [`# Búsqueda universal: ${r.necesidad}`, '', `_${r.fecha} · Entorno 3 — Buscador universal · tipos: ${r.tipos.map((t) => TIPOS[t].nombre).join(', ')}_`, '']
  l.push(`**Entendido como:** ${r.entendida.terminos.join(', ') || '—'}${r.entendida.sueltas.length ? ` · sueltas: ${r.entendida.sueltas.join(', ')}` : ''}`, '')
  if (r.previos.investigaciones.length || r.previos.soluciones.length) {
    l.push('## Ya investigado antes', '')
    for (const i of r.previos.investigaciones) l.push(`- ${i.fecha}: «${i.necesidad}» — ${i.estado}${i.conclusion ? ` — ${i.conclusion}` : ''}`)
    for (const s of r.previos.soluciones) l.push(`- **${s.nombre}** — ${s.veredicto}${s.notas ? ` — ${s.notas}` : ''}`)
    l.push('')
  }
  for (const tipo of r.tipos) {
    const lista = r.resultados.filter((x) => x.tipo === tipo)
    l.push(`## ${TIPOS[tipo].nombre} — ${TIPOS[tipo].para}`, '', `_${r.porTipo[tipo]?.encontrados ?? 0} encontrados en ${TIPOS[tipo].catalogos.join(', ')}; ${lista.length} relevantes._`, '')
    if (!lista.length) { l.push('Nada relevante.', ''); continue }
    l.push('| # | Nombre | Editor | Rel. | Total | Seguridad | Licencia | Señales |', '|---|---|---|---|---|---|---|---|')
    lista.forEach((x, i) => {
      const e = x.evaluacion
      l.push(`| ${i + 1} | [${x.nombre}](${x.url || '#'}) | ${x.editor.conocido ? '✓ ' : ''}${x.editor.nombre} | ${x.relevancia} | ${e.bloqueado ? '⛔ ' : ''}${e.total ?? '—'} | ${e.criterios.seguridad?.puntos ?? '—'} | ${e.licencia.comercial} | ${e.banderas.map((b) => b.id).join(', ') || '—'} |`)
    })
    l.push('')
    for (const x of lista) {
      l.push(`### ${x.nombre}`, '')
      if (x.descripcion) l.push(x.descripcion, '')
      if (x.evaluacion.bloqueado) l.push(`- ⛔ **Bloqueado:** ${x.evaluacion.motivoBloqueo}`)
      for (const [k, v] of Object.entries(x.evaluacion.criterios)) l.push(`- ${k}: ${v.puntos ?? '—'}/10 — ${v.motivo}`)
      for (const b of x.evaluacion.banderas) l.push(`- ⚠️ ${b.texto}`)
      if (x.instalacion) l.push(`- Instalación (manual, NO ejecutada): \`${x.instalacion.orden}\` — ${x.instalacion.aviso}`)
      l.push('')
    }
  }
  if (r.avisos.length) l.push('## Avisos de las fuentes', '', ...r.avisos.map((a) => `- ${a}`), '')
  l.push('---', `_${r.nota}_`)
  return l.join('\n')
}

export { normalizar }
