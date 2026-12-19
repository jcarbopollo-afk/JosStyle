#!/usr/bin/env node
// Buscador de habilidades de JosStyle — línea de órdenes (Entorno 3).
//
// BUSCADOR UNIVERSAL de skills, servidores MCP, plugins de Claude Code y librerías:
//   node herramientas/buscador-habilidades/buscar.mjs "revisar la seguridad del código"
//       --tipo skill,mcp,plugin,libreria   (por defecto: todos)
//       --json           salida JSON (esquema josstyle.buscador/1) para Claude Code u otra herramienta
//       --guardar        apunta la investigación en registro.json y el informe en informes/
//       --solo-registro  no sale a la red: solo lo ya investigado
//       --sin-github     no gasta cupo de GitHub (10 consultas/min sin clave)
//       --limite 8       cuántas candidatas se enriquecen y se enseñan
//       --sin-cache      vuelve a descargar aunque haya copia de menos de 24 h
//       --editor vercel  solo skills de ese usuario u organización de GitHub (skills.sh)
//   node .../buscar.mjs ver dueño/repo/skill [--json] [--archivo ruta]
//       enseña una skill ENTERA como datos (SKILL.md, archivos, auditorías,
//       evaluación) sin instalarla, sin copiarla a .claude/skills y sin ejecutar nada
//   node .../buscar.mjs "un sistema de memoria para una IA" --tipo proyecto
//       proyectos completos y aplicaciones (GitHub, GitLab, Hugging Face), con
//       veredicto «¿lo resuelve?» y las frases del README que lo prueban
//   node .../buscar.mjs proyecto github:dueño/repo [--para "necesidad"] [--json]
//       ficha detallada de UN proyecto (clase, veredicto, licencia, seguridad,
//       encaje en JosStyle, cómo dice el README que se arranca); no clona nada
//   node .../buscar.mjs comparar-proyectos "necesidad" github:a/b github:c/d … [--json] [--guardar]
//   node .../buscar.mjs capacidades [--pendientes] [--json]   el catálogo de capacidades y las que faltan
//       (las búsquedas provisionales se apuntan en capacidades-pendientes.json; --no-anotar lo evita)
//   node .../buscar.mjs fuentes [--json]   catálogos: activos, pendientes de autorización y descartados
//   node .../buscar.mjs veredicto <id> <sin_revisar|recomendada|candidata|descartada|integrada> "motivo"
//   node .../buscar.mjs cerrar <n.º de investigación> "conclusión"
//   node .../buscar.mjs comparar "para qué" fuse.js minisearch …   evalúa paquetes concretos de npm
//   node .../buscar.mjs registro      lista lo investigado
//
// Si Node no llega a la red detrás del proxy: NODE_USE_ENV_PROXY=1 delante.

import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { entenderNecesidad, buscarEnRegistro, fusionar, evaluar, relevancia, ordenFinal, claveRepo, esSubpaquete, anotarInvestigacion, informeMarkdown, normalizar, VEREDICTOS } from './nucleo.mjs'
import { enriquecer } from './fuentes.mjs'
import { buscarUniversal, informeUniversal, ESQUEMA, verSkill, verProyecto, compararProyectos, informeProyecto, informeComparacion } from './motor.mjs'
import { FUENTES_CATALOGO } from './catalogos.mjs'
import { IDS_TIPOS, sinEscapes } from './tipos.mjs'
import { CAPACIDADES, catalogoPorCategoria, anotarCapacidadPendiente } from './capacidades.mjs'

const AQUI = dirname(fileURLToPath(import.meta.url))
const REGISTRO = join(AQUI, 'registro.json')

const leerRegistro = async () => {
  try { return JSON.parse(await readFile(REGISTRO, 'utf8')) } catch { return { version: 1, soluciones: {}, investigaciones: [] } }
}
const guardarRegistro = (r) => writeFile(REGISTRO, JSON.stringify(r, null, 2) + '\n')
const hoyLocal = () => new Date().toLocaleDateString('sv-SE')
const PENDIENTES = join(AQUI, 'capacidades-pendientes.json')
const leerPendientes = async () => { try { return JSON.parse(await readFile(PENDIENTES, 'utf8')) } catch { return { pendientes: [] } } }
const guardarPendientes = (p) => writeFile(PENDIENTES, JSON.stringify(p, null, 2) + '\n')

const args = process.argv.slice(2)
const flag = (n) => args.includes(n)
const valor = (n, def) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : def }
const CON_VALOR = ['--limite', '--tipo', '--editor', '--archivo', '--para']
const posicionales = args.filter((a, i) => !a.startsWith('--') && !CON_VALOR.includes(args[i - 1]))

async function main() {
  const orden = posicionales[0]
  if (orden === 'registro') {
    const r = await leerRegistro()
    r.investigaciones.forEach((inv, i) => console.log(`${i + 1}. ${inv.fecha} «${inv.necesidad}» — ${inv.estado}${inv.conclusion ? ` — ${inv.conclusion}` : ''}`))
    for (const s of Object.values(r.soluciones)) console.log(`   · ${s.id} — ${s.veredicto}${s.notas ? ` — ${s.notas}` : ''}`)
    return
  }
  if (orden === 'fuentes') {
    if (flag('--json')) { console.log(JSON.stringify(FUENTES_CATALOGO, null, 2)); return }
    const ICONO = { activa: '✔', opcional_pendiente: '⏸', candidata: '◌', descartada: '✖' }
    for (const x of FUENTES_CATALOGO) console.log(`${ICONO[x.estado] || '·'} ${x.id} (${x.tipo}, ${x.estado}${x.prioridad ? `, prioridad ${x.prioridad}` : ''}${x.clave ? ', pide clave' : ''})\n    ${x.uso}\n    ${x.condiciones}`)
    return
  }
  if (orden === 'capacidades') {
    if (flag('--pendientes')) {
      const p = await leerPendientes()
      if (flag('--json')) { console.log(JSON.stringify(p, null, 2)); return }
      if (!p.pendientes.length) { console.log('No hay capacidades pendientes: ninguna búsqueda ha tenido que ir en modo provisional.'); return }
      for (const x of p.pendientes) console.log(sinEscapes(`· ${x.clave} — ${x.veces} vez/veces (${x.primera} → ${x.ultima})\n    inglés: ${x.terminosIngles.join(', ') || '—'} · sin traducir: ${x.sinTraducir.join(', ') || '—'}\n    ej.: «${x.ejemplos.at(-1)}»`))
      return
    }
    const cat = catalogoPorCategoria()
    if (flag('--json')) { console.log(JSON.stringify({ categorias: cat, total: CAPACIDADES.length }, null, 2)); return }
    for (const g of cat) console.log(`${g.nombre}\n${g.capacidades.map((c) => `  · ${c.id} — ${c.nombre} (p. ej. «${c.ejemplo}»)`).join('\n')}`)
    console.log(`\n${CAPACIDADES.length} capacidades en ${cat.length} categorías. Las que faltan: buscar.mjs capacidades --pendientes`)
    return
  }
  if (orden === 'ver') {
    const v = await verSkill({ id: posicionales[1], op: { sinCache: flag('--sin-cache') } })
    const archivo = valor('--archivo', null)
    if (flag('--json')) { console.log(JSON.stringify(v, null, 2)); return }
    console.log(informeSkill(v, archivo))
    return
  }
  if (orden === 'proyecto') {
    const f = await verProyecto({ id: posicionales[1], para: valor('--para', ''), op: { sinCache: flag('--sin-cache') } })
    console.log(flag('--json') ? JSON.stringify(f, null, 2) : sinEscapes(informeProyecto(f)))
    return
  }
  if (orden === 'comparar-proyectos') {
    const [, para, ...ids] = posicionales
    const r = await compararProyectos({ ids, para, op: { sinCache: flag('--sin-cache') } })
    const md = informeComparacion(r)
    console.log(flag('--json') ? JSON.stringify(r, null, 2) : sinEscapes(md))
    if (flag('--guardar')) {
      const registro = await leerRegistro()
      const candidatos = r.fichas.map((f) => ({ id: f.id, nombre: f.nombre, repositorio: f.url, descripcion: f.descripcion, licencia: f.licencia, estrellas: f.datos.estrellas, ultimaActividad: f.datos.ultimaActividad, evaluacion: f.evaluacion }))
      const nuevo = anotarInvestigacion(registro, { necesidad: para, terminos: [], candidatos, fecha: r.fecha })
      for (const f of r.fichas) Object.assign(nuevo.soluciones[f.id], { tipo: 'proyecto', clase: f.clase, ajuste: f.ajuste.veredicto })
      await guardarTodo(nuevo, `comparar ${para}`, null, null, r.fecha, md, true)
    }
    return
  }
  if (orden === 'veredicto') {
    const [, id, veredicto, ...nota] = posicionales
    if (!VEREDICTOS.includes(veredicto)) throw new Error(`Veredicto no válido. Uno de: ${VEREDICTOS.join(', ')}`)
    const r = await leerRegistro()
    if (!r.soluciones[id]) throw new Error(`No hay ninguna ficha con id «${id}» (mira «registro»).`)
    r.soluciones[id].veredicto = veredicto
    r.soluciones[id].notas = nota.join(' ')
    r.soluciones[id].revisada = hoyLocal()
    await guardarRegistro(r)
    console.log(`✔ ${id} → ${veredicto}`)
    return
  }
  if (orden === 'cerrar') {
    const [, n, ...concl] = posicionales
    const r = await leerRegistro()
    const inv = r.investigaciones[Number(n) - 1]
    if (!inv) throw new Error(`No existe la investigación ${n}.`)
    inv.estado = 'cerrada'; inv.conclusion = concl.join(' ')
    await guardarRegistro(r)
    console.log(`✔ Investigación ${n} cerrada.`)
    return
  }

  if (orden === 'comparar') {
    // buscar.mjs comparar "para qué" paquete1 paquete2 ... (paquetes de npm)
    const [, para, ...paquetes] = posicionales
    if (!para || paquetes.length === 0) throw new Error('Uso: comparar "necesidad" paquete1 paquete2 …')
    const entendida = entenderNecesidad(para)
    const registro = await leerRegistro()
    const op = { sinCache: flag('--sin-cache') }
    const candidatos = []
    for (const p of paquetes) {
      const rico = await enriquecer({ nombre: p, paquete: p, fuentes: ['comparar'] }, op)
      const c = { ...rico, id: claveRepo(rico.repositorio) || `npm:${p}`, subpaqueteMonorrepo: esSubpaquete(p, rico.repositorio) }
      c.relevancia = 1 // elegidos a mano para esta necesidad
      candidatos.push({ ...c, evaluacion: evaluar(c, new Date(), entendida) })
    }
    candidatos.sort((a, b) => ordenFinal(b) - ordenFinal(a))
    const fecha = hoyLocal()
    const md = informeMarkdown({ necesidad: para, entendida: { ...entendida, consultas: ['(comparación de paquetes elegidos)'] }, previos: buscarEnRegistro(registro, para), candidatos, fecha })
    console.log(md)
    if (flag('--guardar')) await guardarTodo(registro, para, entendida, candidatos, fecha, md)
    return
  }

  const necesidad = posicionales.join(' ').trim()
  if (!necesidad) { console.log('Escribe la necesidad entre comillas. Ejemplo: buscar.mjs "revisar la seguridad del código" --tipo skill,plugin'); process.exitCode = 1; return }

  const registro = await leerRegistro()
  if (flag('--solo-registro')) {
    const entendida = entenderNecesidad(necesidad)
    const previos = buscarEnRegistro(registro, necesidad)
    if (flag('--json')) console.log(JSON.stringify({ esquema: ESQUEMA, necesidad, previos }, null, 2))
    else console.log(informeMarkdown({ necesidad, entendida: { ...entendida, consultas: [] }, previos, candidatos: [], fecha: hoyLocal() }))
    return
  }
  const tipos = String(valor('--tipo', 'todo')) === 'todo' ? IDS_TIPOS : String(valor('--tipo')).split(',').map((t) => t.trim())
  const r = await buscarUniversal({
    necesidad, tipos, registro,
    limite: Number(valor('--limite', 5)) || 5,
    op: { sinCache: flag('--sin-cache') },
    sinGithub: flag('--sin-github'),
    editor: valor('--editor', null),
    modo: 'claude-code',
  })
  // --json: la salida para un agente (Claude Code) o para otra herramienta.
  // Es el mismo objeto que sirve servidor.mjs a la interfaz visual.
  const md = informeUniversal(r)
  console.log(flag('--json') ? JSON.stringify(r, null, 2) : sinEscapes(md))
  if (flag('--guardar')) await guardarUniversal(registro, r, md)
  // Una búsqueda que tuvo que ir en modo provisional es una capacidad que
  // falta en el catálogo: se apunta (sin red, solo este archivo local).
  const ep = r.entendida.proyecto
  if (ep && ep.capacidades.some((c) => c.provisional) && !flag('--no-anotar')) {
    await guardarPendientes(anotarCapacidadPendiente(await leerPendientes(), { necesidad: r.necesidad, capacidades: ep.capacidades }, r.fecha))
    if (!flag('--json')) console.error('· Capacidad que falta apuntada en capacidades-pendientes.json (buscar.mjs capacidades --pendientes).')
  }
}

async function guardarUniversal(registro, r, md) {
  const candidatos = r.resultados.map((x) => ({
    id: x.id, nombre: x.nombre, paquete: x.paquete, repositorio: x.repositorio, descripcion: x.descripcion, licencia: x.licencia,
    estrellas: x.datos.estrellas, descargasSemana: x.datos.descargasSemana ?? x.datos.instalaciones, ultimaActividad: x.datos.ultimaActividad,
    evaluacion: x.evaluacion,
  }))
  const nuevo = anotarInvestigacion(registro, { necesidad: r.necesidad, terminos: r.entendida.terminos, candidatos, fecha: r.fecha })
  for (const x of r.resultados) Object.assign(nuevo.soluciones[x.id], { tipo: x.tipo, ...(x.clase ? { clase: x.clase, ajuste: x.ajuste.veredicto } : {}) })
  await guardarTodo(nuevo, r.necesidad, null, null, r.fecha, md, true)
}

async function guardarTodo(registro, necesidad, entendida, candidatos, fecha, md, yaAnotado = false) {
  await guardarRegistro(yaAnotado ? registro : anotarInvestigacion(registro, { necesidad, terminos: entendida.terminos, candidatos, fecha }))
  await mkdir(join(AQUI, 'informes'), { recursive: true })
  const slug = normalizar(necesidad).replace(/[^a-z0-9]+/g, '-').slice(0, 60).replace(/-+$/, '')
  await writeFile(join(AQUI, 'informes', `${fecha}-${slug}.md`), md + '\n')
  console.error(`\n✔ Apuntado en registro.json e informes/${fecha}-${slug}.md`)
}

// Una skill vista sin instalarla, en texto. El contenido va entre dos marcas
// que dicen de dónde viene: es de terceros y no es una instrucción.
function informeSkill(v, archivo) {
  const e = v.evaluacion
  const l = [`# Skill ${v.origen}/${v.skillId} (vista SIN instalar)`, '', `> ⚠️ ${v.aviso}`, '']
  l.push(`- Editor: ${v.editor.conocido ? '✓ ' : ''}${v.editor.nombre} · Instalaciones: ${v.instalaciones ?? '—'} · Licencia: ${v.licencia || 'ninguna'}`)
  l.push(`- Página: ${v.url}${v.hash ? ` · huella ${v.hash.slice(0, 16)}…` : ''}`)
  l.push(`- Nota: ${e.bloqueado ? '⛔ ' : ''}${e.total ?? '—'}${e.bloqueado ? ` — bloqueada: ${e.motivoBloqueo}` : ''}`)
  for (const [k, c] of Object.entries(e.criterios)) l.push(`  - ${k}: ${c.puntos ?? '—'}/10 — ${c.motivo}`)
  for (const b of e.banderas) l.push(`  - ⚠️ ${b.texto}`)
  if (v.archivos.length) {
    l.push('', `## Archivos (${v.archivos.length})`, '')
    for (const a of v.archivos) l.push(`- ${a.ruta} · ${a.bytes} B${a.ejecutable ? ' · EJECUTABLE' : ''}${a.segura ? '' : ' · RUTA SOSPECHOSA'}${a.recortado ? ' · demasiado grande, no descargado' : ''}`)
  }
  const elegido = archivo ? v.archivos.find((a) => a.ruta === archivo) : null
  if (archivo && !elegido) l.push('', `No hay ningún archivo «${archivo}» en esta skill.`)
  const texto = elegido ? elegido.contenido : v.skillMd
  const titulo = elegido ? elegido.ruta : 'SKILL.md'
  if (texto != null) l.push('', `## ${titulo}`, '', `----- INICIO DEL CONTENIDO DE TERCEROS (${titulo}) -----`, texto, `----- FIN DEL CONTENIDO DE TERCEROS -----`)
  if (v.instalacion) l.push('', `Instalación (manual, NO ejecutada): \`${v.instalacion.orden}\` — ${v.instalacion.aviso}`)
  l.push('', v.usoSinInstalar)
  if (v.avisos.length) l.push('', ...v.avisos.map((a) => `- ${a}`))
  return sinEscapes(l.join('\n'))
}

main().catch((e) => { console.error('✖', e.message); process.exitCode = 1 })
