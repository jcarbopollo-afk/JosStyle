#!/usr/bin/env node
// Buscador de habilidades de JosStyle — línea de órdenes (Entorno 3).
//
//   node herramientas/buscador-habilidades/buscar.mjs "entender lo que escribe en español sin IA"
//       --guardar        apunta la investigación en registro.json y el informe en informes/
//       --solo-registro  no sale a la red: solo lo ya investigado
//       --sin-github     no gasta cupo de GitHub (10 consultas/min sin clave)
//       --limite 8       cuántas candidatas se enriquecen y se enseñan
//       --sin-cache      vuelve a descargar aunque haya copia de menos de 24 h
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
import { buscarNpm, buscarGitHub, enriquecer } from './fuentes.mjs'

const AQUI = dirname(fileURLToPath(import.meta.url))
const REGISTRO = join(AQUI, 'registro.json')

const leerRegistro = async () => {
  try { return JSON.parse(await readFile(REGISTRO, 'utf8')) } catch { return { version: 1, soluciones: {}, investigaciones: [] } }
}
const guardarRegistro = (r) => writeFile(REGISTRO, JSON.stringify(r, null, 2) + '\n')
const hoyLocal = () => new Date().toLocaleDateString('sv-SE')

const args = process.argv.slice(2)
const flag = (n) => args.includes(n)
const valor = (n, def) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : def }
const posicionales = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--limite')

async function main() {
  const orden = posicionales[0]
  if (orden === 'registro') {
    const r = await leerRegistro()
    r.investigaciones.forEach((inv, i) => console.log(`${i + 1}. ${inv.fecha} «${inv.necesidad}» — ${inv.estado}${inv.conclusion ? ` — ${inv.conclusion}` : ''}`))
    for (const s of Object.values(r.soluciones)) console.log(`   · ${s.id} — ${s.veredicto}${s.notas ? ` — ${s.notas}` : ''}`)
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
  if (!necesidad) { console.log('Escribe la necesidad entre comillas. Ejemplo: buscar.mjs "búsqueda tolerante a erratas en el navegador"'); process.exitCode = 1; return }

  const registro = await leerRegistro()
  const entendida = entenderNecesidad(necesidad)
  const previos = buscarEnRegistro(registro, necesidad)
  const fecha = hoyLocal()

  if (flag('--solo-registro')) {
    console.log(informeMarkdown({ necesidad, entendida: { ...entendida, consultas: [] }, previos, candidatos: [], fecha }))
    return
  }

  const op = { sinCache: flag('--sin-cache') }
  const listas = []
  const avisos = []
  for (const q of entendida.consultas) {
    try { listas.push(await buscarNpm(q, op)) } catch (e) { avisos.push(`npm «${q}»: ${e.message}`) }
    if (!flag('--sin-github')) {
      try { listas.push(await buscarGitHub(q, op)) } catch (e) { avisos.push(`GitHub «${q}»: ${e.message}`) }
    }
  }
  const limite = Number(valor('--limite', 8)) || 8
  // Orden provisional (sin enriquecer) para no gastar llamadas en las peores.
  const todas = fusionar(listas).map((c) => ({ ...c, relevancia: relevancia(c, entendida) }))
  const descartadasPorRelevancia = todas.filter((c) => c.relevancia === 0).length
  const preliminar = todas
    .filter((c) => c.relevancia > 0)
    .map((c) => ({ c, e: evaluar(c, new Date(), entendida) }))
    .sort((a, b) => ordenFinal({ ...b.c, evaluacion: b.e }) - ordenFinal({ ...a.c, evaluacion: a.e }))
    .slice(0, limite * 2)
    .map((x) => x.c)

  const candidatos = []
  for (const c of preliminar) {
    const rico = await enriquecer(c, op)
    if (rico.fallosFuentes) avisos.push(`${c.nombre}: ${rico.fallosFuentes.join('; ')}`)
    candidatos.push({ ...rico, evaluacion: evaluar(rico, new Date(), entendida) })
  }
  candidatos.sort((a, b) => ordenFinal(b) - ordenFinal(a))
  if (descartadasPorRelevancia) avisos.push(`${descartadasPorRelevancia} resultado(s) descartados por no tratar de lo que se busca.`)
  const finales = candidatos.slice(0, limite)

  const md = informeMarkdown({ necesidad, entendida, previos, candidatos: finales, fecha })
  console.log(md)
  if (avisos.length) console.error('\nAvisos de las fuentes:\n- ' + avisos.join('\n- '))

  if (flag('--guardar')) await guardarTodo(registro, necesidad, entendida, finales, fecha, md)
}

async function guardarTodo(registro, necesidad, entendida, candidatos, fecha, md) {
  await guardarRegistro(anotarInvestigacion(registro, { necesidad, terminos: entendida.terminos, candidatos, fecha }))
  await mkdir(join(AQUI, 'informes'), { recursive: true })
  const slug = normalizar(necesidad).replace(/[^a-z0-9]+/g, '-').slice(0, 60).replace(/-+$/, '')
  await writeFile(join(AQUI, 'informes', `${fecha}-${slug}.md`), md + '\n')
  console.error(`\n✔ Apuntado en registro.json e informes/${fecha}-${slug}.md`)
}

main().catch((e) => { console.error('✖', e.message); process.exitCode = 1 })
