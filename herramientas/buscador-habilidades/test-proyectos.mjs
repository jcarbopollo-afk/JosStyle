// Pruebas del buscador de PROYECTOS COMPLETOS — sin red: las fuentes se
// sustituyen por dobles con la forma real (GitHub, GitLab, Hugging Face,
// ecosyste.ms) recortada.
//   node herramientas/buscador-habilidades/test-proyectos.mjs
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { CAPACIDADES, entenderProyecto, clasificar, evaluarAjuste, textoDeReadme, YA_EN_JOSSTYLE } from './capacidades.mjs'
import {
  consultaGitHub, repoGitHubACandidato, proyectoGitLabACandidato, spaceACandidato, modeloACandidato, fichaEcoAResumen,
  leerIdProyecto, ordenesDelReadme, seccionesDelReadme, stackDe, encajeJosStyle, evaluarProyecto,
} from './proyectos.mjs'
import * as proyectosReales from './proyectos.mjs'
import { buscarUniversal, validarResultado, verProyecto, compararProyectos, planProyectos, informeUniversal, informeProyecto, informeComparacion, ESQUEMA_PROYECTO } from './motor.mjs'
import { FUENTES_CATALOGO } from './catalogos.mjs'
import { crearServidor } from './servidor.mjs'

const AQUI = dirname(fileURLToPath(import.meta.url))
let ok = 0, mal = 0
const t = (cond, nombre) => { if (cond) ok++; else { mal++; console.log('✖', nombre) } }
const HOY = new Date('2026-12-19T12:00:00Z')

// ───────────── Entender la necesidad ─────────────
const casos = {
  'Encuentra un sistema de memoria para una IA.': 'memoria_ia',
  'Encuentra una aplicación de gestión personal que podamos adaptar.': 'gestion_personal',
  'Busca un agente que pueda automatizar tareas.': 'agente_automatizacion',
  'Busca proyectos de análisis de vídeo.': 'analisis_video',
  'Busca sistemas de búsqueda semántica.': 'busqueda_semantica',
  'Encuentra asistentes de voz de código abierto.': 'asistente_voz',
  'Busca proyectos que podamos integrar en Jos Style.': 'encaja_josstyle',
}
for (const [q, id] of Object.entries(casos)) t(entenderProyecto(q).capacidades[0]?.id === id, `«${q}» → ${id}`)
t(entenderProyecto('Busca proyectos de análisis de vídeo.').capacidades.length === 1, 'el punto final no rompe la frase («vídeo.»)')
t(entenderProyecto('Encuentra una aplicación de gestión personal que podamos adaptar.').clasePedida === 'aplicacion', 'detecta que se pide una aplicación')
t(entenderProyecto('Encuentra una aplicación de gestión personal que podamos adaptar.').restricciones.includes('josstyle'), '«podamos adaptar» pide que encaje en JosStyle')
t(entenderProyecto('Encuentra asistentes de voz de código abierto.').restricciones.includes('codigo_abierto'), 'detecta «código abierto»')
// Hasta esta fase «un gestor de recetas de cocina» caía en provisional: ahora
// lo reconoce el catálogo. La comprobación se da la vuelta, no se borra.
t(entenderProyecto('un gestor de recetas de cocina').capacidades[0]?.id === 'recetas' && !entenderProyecto('un gestor de recetas de cocina').capacidades[0].provisional, '«un gestor de recetas de cocina» ya es una capacidad del catálogo (antes, provisional)')
const prov = entenderProyecto('una app para cuidar mis plantas y recordar el riego')
t(prov.capacidades[0]?.provisional === true, 'sin capacidad del catálogo, una provisional (y se avisa)')
t(CAPACIDADES.every((c) => c.consultas.length && c.topics.length && c.fuertes.length), 'cada capacidad trae consultas, topics y evidencias fuertes')
t(new Set(CAPACIDADES.map((c) => c.id)).size === CAPACIDADES.length, 'ids de capacidad únicos')

// ───────────── Clase de solución ─────────────
t(clasificar({ nombre: 'sindresorhus/awesome-ai-memory', descripcion: 'A curated list of AI memory projects' }).clase === 'lista', 'una lista awesome es «lista»')
t(clasificar({ nombre: 'x/curso', descripcion: 'Tutorial: build an agent', palabrasClave: ['tutorial'] }).clase === 'lista', 'un tutorial es «lista»')
t(clasificar({ nombre: 'x/home', descripcion: 'Self-hosted personal dashboard', palabrasClave: ['self-hosted'] }, 'Run with docker compose up').clase === 'aplicacion', 'autoalojada con docker → aplicación')
t(clasificar({ nombre: 'x/mem', descripcion: 'Memory layer for AI agents', palabrasClave: ['ai-agents', 'library'] }, 'npm install x-mem\nimport { Memory } from "x-mem"').clase === 'biblioteca', 'una biblioteca de memoria PARA agentes no es un agente')
t(clasificar({ nombre: 'x/agent', descripcion: 'Agent framework for autonomous agents', palabrasClave: ['agent-framework'] }).clase === 'agente', 'un framework de agentes es «agente»')
t(clasificar({ nombre: 'x/voz', descripcion: 'Voice assistant', palabrasClave: [] }, 'It also ships an MCP server and Claude skills.').clase !== 'servidor_mcp', 'mencionar un servidor MCP en el README no lo convierte en uno')
t(clasificar({ nombre: 'x/tpl', descripcion: 'Starter', plantilla: true }).clase === 'plantilla', 'marcado como plantilla → plantilla')
t(clasificar({ origenCatalogo: 'huggingface-model', nombre: 'a/b' }).clase === 'modelo' && clasificar({ origenCatalogo: 'huggingface-space', nombre: 'a/b' }).clase === 'aplicacion', 'Hugging Face: modelo o Space')

// ───────────── ¿Lo resuelve? ─────────────
const README_MEM = '# Mem\n\nMem is a long-term memory layer for AI agents. It remembers user preferences across sessions.\n\n## Features\n- Persistent memory with vector store\n- Episodic memory and semantic memory\n\n```bash\npip install mem\n```\n' + 'Más texto. '.repeat(30)
const entMem = entenderProyecto('un sistema de memoria para una IA')
const cMem = { nombre: 'x/mem', descripcion: 'Long-term memory for LLM agents', palabrasClave: ['long-term-memory'], licencia: 'MIT', lenguaje: 'Python' }
const aj = evaluarAjuste(cMem, entMem, README_MEM, 'biblioteca')
t(aj.veredicto === 'resuelve' && aj.nota >= 8, 'con topic, descripción y README que lo prueban → resuelve')
t(aj.capacidades[0].citas.some((c) => /long-term memory layer/.test(c.texto)), 'el veredicto cita la frase del README que lo prueba')
t(aj.capacidades[0].pruebas.some((p) => p.startsWith('topic')), 'dice qué topic lo prueba')
const ajPalabra = evaluarAjuste({ nombre: 'x/notas', descripcion: 'Notes app with memory usage stats', palabrasClave: [] }, entMem, '# Notes\nA notes app. Shows memory usage.' + ' Texto.'.repeat(60), 'aplicacion')
t(ajPalabra.veredicto !== 'resuelve', 'coincidir con «memory» sin evidencias fuertes NO es resolverlo')
const ajLista = evaluarAjuste(cMem, entMem, README_MEM, 'lista')
t(ajLista.veredicto !== 'resuelve' && ajLista.banderas.some((b) => b.id === 'es_una_lista'), 'una lista baja de veredicto aunque hable de lo pedido')
t(evaluarAjuste({ ...cMem, archivado: true }, entMem, README_MEM, 'biblioteca').veredicto === 'parcial', 'archivado baja un nivel')
t(evaluarAjuste({ ...cMem, descripcion: 'deprecated: no longer maintained' }, entMem, README_MEM, 'biblioteca').banderas.some((b) => b.id === 'abandonado'), 'detecta proyectos abandonados')
const ajSinReadme = evaluarAjuste(cMem, entMem, null, 'biblioteca')
t(ajSinReadme.banderas.some((b) => b.id === 'sin_readme') && !ajSinReadme.conReadme, 'sin README se dice')
t(evaluarAjuste({ nombre: 'x/y', descripcion: '', palabrasClave: [] }, entMem, null, null).veredicto === 'no_se_sabe', 'sin información: no se sabe, no «no resuelve»')
const entVoz = entenderProyecto('asistentes de voz de código abierto')
t(evaluarAjuste({ nombre: 'x/voz', descripcion: 'Voice assistant', palabrasClave: ['voice-assistant'], licencia: null }, entVoz, null, 'aplicacion').banderas.some((b) => b.id === 'sin_licencia'), 'se pide código abierto y no hay licencia → bandera')
const entApp = entenderProyecto('una aplicación de gestión personal que podamos adaptar')
const ajClase = evaluarAjuste({ nombre: 'x/lib', descripcion: 'Personal dashboard library, habit tracker', palabrasClave: ['personal-dashboard', 'habit-tracker'], lenguaje: 'Go' }, entApp, null, 'biblioteca')
t(ajClase.banderas.some((b) => b.id === 'clase_distinta') && ajClase.veredicto !== 'resuelve', 'se pedía aplicación y es biblioteca → no «resuelve» del todo')
t(ajClase.banderas.some((b) => b.id === 'otro_lenguaje'), 'para adaptar a JosStyle, otro lenguaje se avisa')
t(YA_EN_JOSSTYLE.includes('facebook/react') && evaluarAjuste({ nombre: 'facebook/react', descripcion: 'React', palabrasClave: ['react'] }, entenderProyecto('proyectos que podamos integrar en Jos Style'), null, 'biblioteca').banderas.some((b) => b.id === 'ya_en_josstyle'), 'lo que JosStyle ya usa no es un hallazgo')
t(!/```|<img|\]\(/.test(textoDeReadme('```js\nx\n```\n<img src=a> [texto](http://x) ![b](c)')), 'el texto del README sale sin código, HTML ni enlaces')

// ───────────── Fuentes (forma real recortada) ─────────────
const qGh = consultaGitHub({ texto: 'voice assistant', hoy: HOY })
t(/archived:false/.test(qGh) && /fork:false/.test(qGh) && /stars:>=20/.test(qGh) && /pushed:>=2024-12-19/.test(qGh), 'consulta de GitHub: sin archivados ni forks, con adopción y actividad de 2 años')
t(consultaGitHub({ topic: 'voice-assistant', plantilla: true, hoy: HOY }).includes('topic:voice-assistant template:true'), 'consulta por topic y por plantilla')
t(consultaGitHub({ texto: 'repo:a/b', exacto: true }) === 'repo:a/b', 'consulta exacta para la ficha')
const REPO = { full_name: 'heywillow/willow', description: 'Open source voice assistant\u001b[31m', topics: ['voice-assistant'], license: { spdx_id: 'NOASSERTION' }, html_url: 'https://github.com/heywillow/willow', homepage: 'javascript:alert(1)', stargazers_count: 3151, forks_count: 100, pushed_at: '2026-11-01T00:00:00Z', created_at: '2023-03-01T00:00:00Z', archived: false, fork: false, is_template: false, language: 'C' }
const cR = repoGitHubACandidato(REPO)
t(cR.id === 'proyecto:github:heywillow/willow' && cR.licencia === null && cR.web === null && !/\u001b/.test(cR.descripcion), 'repo de GitHub: NOASSERTION no es licencia, web no http se descarta, texto limpio')
const cG = proyectoGitLabACandidato({ path_with_namespace: 'grupo/proyecto', description: 'x', topics: ['voice'], web_url: 'https://gitlab.com/grupo/proyecto', star_count: 5, readme_url: 'https://gitlab.com/grupo/proyecto/-/blob/main/README.md' })
t(cG.readmeUrl === 'https://gitlab.com/grupo/proyecto/-/raw/main/README.md' && cG.origenCatalogo === 'gitlab', 'GitLab: README por la URL raw')
const cS = spaceACandidato({ id: 'a/video', likes: 10, cardData: { title: 'Video analysis', license: 'mit', sdk: 'gradio' }, tags: ['gradio', 'license:mit'] })
const cM = modeloACandidato({ id: 'a/emb', downloads: 1e6, likes: 5, tags: ['sentence-transformers', 'license:apache-2.0'], pipeline_tag: 'feature-extraction' })
t(cS.licencia === 'MIT' && cS.sdk === 'gradio' && cM.licencia === 'APACHE-2.0' && cM.descargas === 1e6, 'Hugging Face: licencia y datos de Spaces y modelos')
const eco = fichaEcoAResumen({ commit_stats: { total_committers: 11, total_commits: 900 }, tags_count: 26, scorecard: { score: 6.2 }, metadata: { files: { security: 'SECURITY.md', contributing: null, claude: 'CLAUDE.md' } }, template: false, license: 'apache-2.0' })
t(eco.committers === 11 && eco.seguridad && !eco.contribuir && eco.scorecard === 6.2 && eco.agentes.join() === 'CLAUDE.md' && /CC-BY-SA/.test(eco.fuente), 'ecosyste.ms: colaboradores, SECURITY.md, Scorecard y la fuente citada')
t(fichaEcoAResumen(null) === null, 'sin ficha, null')

t(leerIdProyecto('github:a/b')?.ruta === 'a/b' && leerIdProyecto('https://github.com/a/b.git')?.ruta === 'a/b' && leerIdProyecto('hf-space:a/b')?.catalogo === 'huggingface-space', 'identificadores de proyecto')
t([leerIdProyecto('../../etc'), leerIdProyecto('github:a/../b'), leerIdProyecto('javascript:alert(1)'), leerIdProyecto('https://evil.com/a/b')].every((x) => x === null), 'rechaza identificadores raros')
const ords = ordenesDelReadme('```bash\n$ git clone https://x\ncd x\nnpm install\nrm -rf /\ndocker compose up\n```')
t(ords.join('|') === 'git clone https://x|npm install|docker compose up', 'órdenes del README: solo las de instalar o arrancar (para leerlas)')
t(seccionesDelReadme('# A\n## Features\n### Install\ntexto').join() === 'A,Features,Install', 'secciones del README')

// ───────────── Encaje y evaluación ─────────────
const stPy = stackDe({ lenguaje: 'Python', descripcion: '' }, 'A React client is available. pip install x. Uses OpenAI.')
const enPy = encajeJosStyle({ lenguaje: 'Python' }, stPy, 'herramienta')
t(enPy.puntos <= 3 && !enPy.notas.some((n) => /JavaScript\/TypeScript/.test(n)), 'el lenguaje principal manda: un proyecto en Python que menciona React no pasa por JS')
t(enPy.notas.some((n) => /DA-09/.test(n)), 'depender de un LLM externo se avisa (DA-09)')
const enJs = encajeJosStyle({ lenguaje: 'TypeScript' }, stackDe({ lenguaje: 'TypeScript' }, 'React app with Supabase. PWA.'), 'aplicacion')
t(enJs.puntos >= 9, 'TypeScript + React + Supabase + PWA encaja')
const evGpl = evaluarProyecto({ ...cMem, licencia: 'GPL-3.0', lenguaje: 'TypeScript' }, HOY, entApp, README_MEM)
t(evGpl.licencia.comercial === 'incompatible', 'para adaptar dentro de JosStyle, el GPL es incompatible (reglas de librería)')
const evGplTool = evaluarProyecto({ ...cMem, licencia: 'GPL-3.0' }, HOY, entenderProyecto('un agente que pueda automatizar tareas'), '# Agent framework\nAutonomous agent framework that automates tasks.' + ' x'.repeat(200))
t(evGplTool.licencia.comercial === 'con_condiciones', 'como herramienta aparte, el copyleft no contagia')
t(evaluarProyecto({ ...cMem, licencia: 'CC-BY-NC-4.0' }, HOY, entMem, README_MEM).bloqueado, 'una licencia no comercial bloquea')
const evOk = evaluarProyecto({ ...cMem, estrellas: 5000, ultimaActividad: '2026-12-01', creado: '2024-01-01', eco }, HOY, entMem, README_MEM)
t(evOk.criterios.ajuste.puntos >= 8 && evOk.criterios.seguridad.puntos > 6 && /CC-BY-SA/.test(evOk.criterios.seguridad.motivo), 'evaluación completa: ajuste, seguridad con ecosyste.ms citado')
t(['skill', 'biblioteca', 'herramienta', 'agente', 'aplicacion', 'plantilla', 'servidor_mcp', 'modelo', 'lista'].includes(evOk.clase) && evOk.claseNombre, 'cada proyecto lleva su clase')

// ───────────── Plan de consultas (límites) ─────────────
const plan = planProyectos(entenderProyecto('Busca proyectos de análisis de vídeo.'))
t(plan.github.length <= 5 && plan.gitlab.length <= 1 && plan.hf.length <= 2 && plan.hf.length >= 1, 'pocas consultas por búsqueda (GitHub ≤ 5, GitLab 1, Hugging Face solo para IA)')
t(planProyectos(entenderProyecto('una aplicación de gestión personal que podamos adaptar')).github.some((g) => g.plantilla), 'para adaptar una aplicación se buscan también plantillas')
t(planProyectos(entenderProyecto('Busca proyectos que podamos integrar en Jos Style.')).hf.length === 0, 'sin capacidad de IA no se pregunta a Hugging Face')

// ───────────── Motor entero con fuentes falsas ─────────────
const llamadas = []
const REPOS = {
  bueno: { ...REPO, full_name: 'org/memoria', description: 'Long-term memory layer for AI agents', topics: ['long-term-memory', 'agent-memory'], license: { spdx_id: 'MIT' }, language: 'TypeScript', html_url: 'https://github.com/org/memoria' },
  lista: { ...REPO, full_name: 'x/awesome-memory', description: 'A curated list of AI memory projects', topics: ['awesome'], license: { spdx_id: 'CC0-1.0' }, html_url: 'https://github.com/x/awesome-memory' },
  ruido: { ...REPO, full_name: 'y/ram-monitor', description: 'Shows memory usage of your PC', topics: ['monitor'], license: { spdx_id: 'MIT' }, html_url: 'https://github.com/y/ram-monitor' },
}
const READMES = { 'org/memoria': README_MEM, 'x/awesome-memory': '# Awesome\nA curated list. Long-term memory projects for agents.' + ' x'.repeat(200), 'y/ram-monitor': '# RAM\nShows memory usage.' + ' x'.repeat(200) }
const FALSAS = {
  ...proyectosReales, FUENTES_CATALOGO,
  buscarRepositoriosGitHub: async (q, op, o) => { llamadas.push(['github', q, o?.topic || null]); return Object.values(REPOS).map(repoGitHubACandidato) },
  buscarGitLab: async () => { llamadas.push(['gitlab']); return [] },
  buscarHuggingFace: async () => { llamadas.push(['hf']); throw new Error('429 en huggingface.co') },
  leerReadmeProyecto: async (c) => READMES[c.nombre] ? { texto: READMES[c.nombre], url: `https://github.com/${c.nombre}/blob/HEAD/README.md` } : null,
  fichaEcosystems: async (c) => c.nombre === 'org/memoria' ? eco : null,
  proyectoPorId: async (ref) => { const r = Object.values(REPOS).find((x) => x.full_name === ref.ruta); return r ? repoGitHubACandidato(r) : null },
  // Sin red: el package.json se analiza con un texto fijo.
  analizarPaqueteProyecto: async () => ({ estado: 'sin_package_json', aplicable: false, texto: 'El repositorio no tiene package.json en la raíz: el análisis técnico de JavaScript no es posible' }),
  leerPaqueteJosStyle: async () => null,
  buscarSkills: async () => [], buscarMcp: async () => [], catalogoPlugins: async () => [], buscarNpm: async () => [], buscarGitHub: async () => [], enriquecer: async (c) => c,
}
const r = await buscarUniversal({ necesidad: 'Encuentra un sistema de memoria para una IA.', tipos: ['proyecto'], fuentes: FALSAS, hoy: HOY, limite: 5 })
t(validarResultado(r).length === 0, `el resultado cumple el contrato: ${validarResultado(r).join('; ')}`)
t(r.resultados.length === 1 && r.resultados[0].nombre === 'org/memoria', 'solo queda el que RESUELVE: fuera la lista y el que solo coincide en «memory»')
t(r.porTipo.proyecto.descartadosPorNoResolver >= 1, 'cuenta los descartados por no resolver')
const x0 = r.resultados[0]
t(x0.clase && x0.ajuste.veredicto === 'resuelve' && x0.verFicha === 'github:org/memoria' && x0.extra.eco?.committers === 11, 'el resultado lleva clase, veredicto, ficha y datos de ecosyste.ms')
t(!llamadas.some((l) => l[0] === 'hf'), 'memoria para una IA no pregunta a Hugging Face (solo capacidades de IA con hf)')
t(llamadas.filter((l) => l[0] === 'github').length <= 5, 'no más de cinco consultas a GitHub')
t(r.entendida.proyecto.capacidades[0].id === 'memoria_ia' && r.catalogos.includes('github-repos'), 'dice qué entendió y qué catálogos usó')
const md = informeUniversal(r)
t(md.includes('Resuelve lo pedido') && md.includes('buscar.mjs proyecto github:org/memoria'), 'el informe enseña el veredicto y cómo abrir la ficha')
const rVid = await buscarUniversal({ necesidad: 'Busca proyectos de análisis de vídeo.', tipos: ['proyecto'], fuentes: FALSAS, hoy: HOY })
t(rVid.avisos.some((a) => /Hugging Face/.test(a)) && validarResultado(rVid).length === 0, 'una fuente que falla (429) se avisa y no tumba la búsqueda')
const rProv = await buscarUniversal({ necesidad: 'una app para cuidar mis plantas y recordar el riego', tipos: ['proyecto'], fuentes: FALSAS, hoy: HOY })
t(rProv.avisos.some((a) => /CAPACIDADES/.test(a)), 'sin capacidad del catálogo se avisa de que el veredicto es menos fiable')

// ───────────── Ficha y comparación ─────────────
const f = await verProyecto({ id: 'github:org/memoria', para: 'un sistema de memoria para una IA', fuentes: FALSAS, hoy: HOY })
t(f.esquema === ESQUEMA_PROYECTO && f.ajuste.veredicto === 'resuelve' && f.readme.ordenes.join() === 'pip install mem', 'ficha: veredicto y órdenes del README para leer')
t(/terceros/.test(f.aviso) && f.instalacion.orden === null && /Entorno 1/.test(f.instalacion.aviso), 'ficha: nada se instala, y adaptar pasa por Entorno 1')
t(f.eco?.committers === 11 && f.stack.length > 0, 'ficha: madurez y tecnología')
const fSin = await verProyecto({ id: 'github:org/memoria', fuentes: FALSAS, hoy: HOY })
t(fSin.para === null && fSin.ajuste.veredicto === 'no_se_sabe', 'sin «para», la ficha no inventa un veredicto')
let lanzo = false
try { await verProyecto({ id: '../../etc', fuentes: FALSAS }) } catch (e) { lanzo = /no válido/.test(e.message) }
t(lanzo, 'ficha: id raro, error claro')
const cmp = await compararProyectos({ ids: ['github:y/ram-monitor', 'github:org/memoria', 'github:x/awesome-memory'], para: 'un sistema de memoria para una IA', fuentes: FALSAS, hoy: HOY })
t(cmp.fichas[0].nombre === 'org/memoria' && cmp.fichas.length === 3, 'comparar: el que resuelve va primero')
t(informeComparacion(cmp).includes('| 1 | [org/memoria]') && informeProyecto(f).includes('pip install mem'), 'informes de comparación y de ficha')
lanzo = false
try { await compararProyectos({ ids: ['github:org/memoria'], para: 'x', fuentes: FALSAS }) } catch { lanzo = true }
t(lanzo, 'comparar exige al menos dos')
lanzo = false
try { await compararProyectos({ ids: ['github:a/b', 'github:c/d'], para: '', fuentes: FALSAS }) } catch { lanzo = true }
t(lanzo, 'comparar exige la necesidad')

// ───────────── Fuentes declaradas ─────────────
const fu = Object.fromEntries(FUENTES_CATALOGO.map((x) => [x.id, x]))
t(fu['github-repos'].estado === 'activa' && fu.gitlab.estado === 'activa' && fu.huggingface.estado === 'activa' && fu['ecosyste.ms'].estado === 'activa', 'GitHub, GitLab, Hugging Face y ecosyste.ms activas')
t(/CC-BY-SA/.test(fu['ecosyste.ms'].condiciones) && /no se da/.test(fu['ecosyste.ms'].condiciones), 'ecosyste.ms: licencia de datos y que no se da ningún correo')
t(fu['vercel-templates'].estado === 'descartada' && /404/.test(fu['vercel-templates'].condiciones) && /no se usa/.test(fu['vercel-templates'].condiciones), 'plantillas de Vercel: sin API, y la cuenta de Vercel de Josué no se usa')
t(fu['busqueda-semantica-local'].estado === 'candidata', 'búsqueda semántica local: aplazada y declarada')
const src = ['proyectos.mjs', 'capacidades.mjs', 'catalogoCapacidades.mjs', 'analisisPaquete.mjs', 'fichaProyecto.mjs'].map((a) => readFileSync(join(AQUI, a), 'utf8')).join('\n')
t(!/api\.vercel\.com|child_process|spawn|exec\(|writeFile|from 'node:fs/.test(src), 'proyectos, capacidades, análisis de package.json y ficha: ni la API de Vercel, ni procesos, ni escribir en disco')
t(!/git clone/.test(src.replace(/\/\^\(npm[^\n]*/g, '').replace(/\/\/.*$/gm, '')), 'no clona nada (git clone solo aparece como orden del README que se lee)')

// ───────────── Servidor e interfaz ─────────────
const registro = JSON.parse(readFileSync(join(AQUI, 'registro.json'), 'utf8'))
const srv = crearServidor({ fuentes: FALSAS, leerRegistro: async () => registro, hoy: () => HOY })
await new Promise((res) => srv.listen(0, '127.0.0.1', res))
const base = `http://127.0.0.1:${srv.address().port}`
const rb = await (await fetch(`${base}/api/buscar?q=${encodeURIComponent('sistema de memoria para una IA')}&tipos=proyecto`)).json()
t(validarResultado(rb).length === 0 && rb.resultados[0]?.verFicha, 'la API de búsqueda devuelve proyectos con su ficha')
const rp = await fetch(`${base}/api/proyecto?id=${encodeURIComponent('github:org/memoria')}&para=${encodeURIComponent('memoria para una IA')}`)
t(rp.status === 200 && (await rp.json()).esquema === ESQUEMA_PROYECTO, 'GET /api/proyecto devuelve la ficha')
t((await fetch(`${base}/api/proyecto?id=..%2Fx`)).status === 400, '/api/proyecto rechaza ids raros')
const rc = await fetch(`${base}/api/comparar?ids=${encodeURIComponent('github:org/memoria,github:y/ram-monitor')}&para=memoria`)
t(rc.status === 200 && (await rc.json()).fichas.length === 2, 'GET /api/comparar compara')
t((await fetch(`${base}/api/comparar`, { method: 'POST' })).status === 405, 'tampoco admite escrituras')
srv.close()
const app = readFileSync(join(AQUI, 'ui', 'app.js'), 'utf8')
t(/api\/proyecto/.test(app) && /api\/comparar/.test(app) && !/innerHTML|outerHTML|insertAdjacentHTML/.test(app), 'la interfaz abre fichas y compara, sin innerHTML')

console.log(`${mal ? '✖' : '✔'} Buscador de proyectos: ${ok} correctas, ${mal} fallos`)
if (mal) process.exitCode = 1
