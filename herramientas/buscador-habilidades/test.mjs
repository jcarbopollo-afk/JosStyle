// Pruebas del buscador de habilidades — sin red, sin disco (salvo leer el
// registro para comprobar su forma). `node herramientas/buscador-habilidades/test.mjs`
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  normalizar, entenderNecesidad, construirConsultas, clasificarLicencia, banderas, evaluar,
  relevancia, ordenFinal, fusionar, esSubpaquete, claveRepo, buscarEnRegistro, anotarInvestigacion, informeMarkdown, VEREDICTOS,
} from './nucleo.mjs'

let ok = 0, mal = 0
const t = (cond, nombre) => { if (cond) ok++; else { mal++; console.log('✖', nombre) } }
const HOY = new Date('2026-12-18T12:00:00Z')

// Texto
t(normalizar('Búsqueda  ESPAÑOL!') === 'busqueda espanol', 'normaliza acentos, mayúsculas y signos')

// Necesidad → conceptos y calificadores
const n1 = entenderNecesidad('Necesito entender la intención de lo que escribe en español, sin conexión')
t(n1.conceptos.some((g) => g.includes('intent classification')), 'intención → intent classification')
t(n1.calificadores.some((g) => g.includes('spanish')), 'español es calificador')
t(n1.calificadores.some((g) => g.includes('offline')), 'sin conexión es calificador')
t(n1.consultas.length > 0 && n1.consultas.length <= 3, 'como mucho tres consultas (cupo de GitHub)')
t(n1.consultas.every((q) => q !== 'browser offline' && q !== 'spanish'), 'un calificador solo no es una consulta')
t(n1.consultas.some((q) => q.includes('spanish')), 'el idioma acompaña a las consultas')
const n2 = entenderNecesidad('algo para supabase realtime')
t(n2.sueltas.includes('supabase') && n2.consultas[0].includes('supabase'), 'un nombre propio se busca tal cual')
t(construirConsultas([], [], []).length === 0, 'sin nada que buscar, ninguna consulta')

// Licencias: gratis ≠ código abierto ≠ uso comercial
t(clasificarLicencia('MIT').comercial === 'si', 'MIT permite uso comercial')
t(clasificarLicencia('apache-2.0').clase === 'permisiva', 'mayúsculas indiferentes')
t(clasificarLicencia('GPL-3.0').comercial === 'incompatible', 'GPL no vale para una app cerrada')
t(clasificarLicencia('AGPL-3.0-only').comercial === 'incompatible', 'AGPL tampoco')
t(clasificarLicencia('LGPL-3.0').comercial === 'con_condiciones', 'LGPL con condiciones')
t(clasificarLicencia('BUSL-1.1').codigoAbierto === false, 'BSL no es código abierto')
t(clasificarLicencia(null).clase === 'sin_licencia', 'sin licencia no se da por buena')
t(clasificarLicencia('NOASSERTION').comercial === 'no', 'NOASSERTION = sin licencia')
t(clasificarLicencia('Rarisima-1.0').comercial === 'revisar', 'una desconocida se revisa')
t(clasificarLicencia('(MIT OR GPL-3.0)').comercial === 'si', 'A OR B: la más permisiva')
t(clasificarLicencia('MIT AND GPL-3.0').comercial === 'incompatible', 'A AND B: la más restrictiva')

// Banderas
t(banderas({ descripcion: 'Chatbot powered by OpenAI GPT-4' }).some((b) => b.id === 'ia_generativa'), 'detecta IA generativa (DA-09)')
t(!banderas({ descripcion: 'Fuzzy search library' }).some((b) => b.id === 'ia_generativa'), 'sin falsos positivos de IA')
t(banderas({ descripcion: 'x', lenguaje: 'Python' }).some((b) => b.id === 'lenguaje'), 'otro lenguaje se señala')
t(!banderas({ descripcion: 'x', lenguaje: 'TypeScript' }).some((b) => b.id === 'lenguaje'), 'TypeScript vale')
t(banderas({ vulnerabilidades: 2 }).some((b) => b.id === 'vulnerabilidades'), 'avisos de seguridad se señalan')

t(banderas({ nombresDependencias: ['underscore', 'mongoose', 'pg'] }).some((b) => b.id === 'dependencias_servidor'), 'detecta dependencias de servidor')
t(!banderas({ nombresDependencias: ['underscore'] }).some((b) => b.id === 'dependencias_servidor'), 'una dependencia normal no es de servidor')

// Evaluación
const buena = { estrellas: 20000, descargasSemana: 2e6, ultimaActividad: '2026-11-01', creado: '2015-01-01', scorecard: 7, vulnerabilidades: 0, licencia: 'MIT', dependencias: 0 }
const eb = evaluar(buena, HOY)
t(eb.total >= 9 && !eb.bloqueado, 'un proyecto sano puntúa alto')
for (const [k, v] of Object.entries(eb.criterios)) t(typeof v.motivo === 'string' && v.motivo.length > 0, `el criterio ${k} explica su motivo`)
const gpl = evaluar({ ...buena, licencia: 'GPL-3.0' }, HOY)
t(gpl.bloqueado, 'muchas estrellas no salvan una licencia incompatible')
const vieja = evaluar({ ...buena, ultimaActividad: '2021-01-01' }, HOY)
t(vieja.criterios.actividad.puntos < eb.criterios.actividad.puntos, 'abandonado puntúa menos en actividad')
const vacia = evaluar({}, HOY)
t(vacia.criterios.adopcion.puntos === null, 'sin datos es null, no cero')
t(vacia.criterios.licencia.puntos === 0, 'sin licencia, 0 en licencia')
const ia = evaluar({ ...buena, descripcion: 'LLM agent with langchain' }, HOY)
t(ia.criterios.compatibilidad.puntos < eb.criterios.compatibilidad.puntos, 'IA generativa baja la compatibilidad')
t(evaluar({ ...buena, vulnerabilidades: 1 }, HOY).criterios.seguridad.puntos < eb.criterios.seguridad.puntos, 'un aviso de seguridad baja la seguridad')
t(evaluar({ ...buena, archivado: true }, HOY).criterios.actividad.puntos === 0, 'archivado: actividad 0')

const pideEs = entenderNecesidad('entender intenciones en español')
t(evaluar({ ...buena, descripcion: 'English NLP' }, HOY, pideEs).banderas.some((b) => b.id === 'sin_espanol'), 'pide español y no lo declara → señal')
t(!evaluar({ ...buena, paquete: '@nlpjs/lang-es', descripcion: 'x' }, HOY, pideEs).banderas.some((b) => b.id === 'sin_espanol'), 'lang-es declara español')
t(!evaluar({ ...buena, descripcion: 'English NLP' }, HOY, entenderNecesidad('búsqueda difusa')).banderas.some((b) => b.id === 'sin_espanol'), 'sin pedir idioma, no hay señal')
t(!evaluar({ ...buena, descripcion: 'fast levenshtein distance' }, HOY, entenderNecesidad('corregir erratas en español')).banderas.some((b) => b.id === 'sin_espanol'), 'una pieza que no depende del idioma no lleva la señal')
t(!entenderNecesidad('lo que escribe en español').sueltas.includes('escribe'), 'verbos de relleno fuera de las consultas')

// Relevancia
const ent = entenderNecesidad('búsqueda tolerante a erratas en el navegador')
t(relevancia({ nombre: 'fuse.js', descripcion: 'Lightweight fuzzy-search, in JavaScript' }, ent) > 0, 'Fuse es relevante para búsqueda difusa')
t(relevancia({ nombre: 'md2pdf', descripcion: 'Offline Markdown to PDF converter running in the browser' }, ent) === 0, 'un calificador solo no hace relevante')
t(relevancia({ nombre: 'x' }, { conceptos: [], calificadores: [], sueltas: [] }) === 0, 'sin conceptos, relevancia 0')

const flojaRelevante = { relevancia: 1, evaluacion: { total: 3, bloqueado: false } }
const buenaParcial = { relevancia: 0.5, evaluacion: { total: 9, bloqueado: false } }
t(ordenFinal(buenaParcial) > ordenFinal(flojaRelevante), 'un repo sin uso no gana por casar todas las palabras')
t(ordenFinal({ relevancia: 1, evaluacion: { total: 10, bloqueado: true } }) < ordenFinal(flojaRelevante), 'bloqueado siempre al final')

// Fusión y monorrepos
t(claveRepo('git+https://github.com/Krisk/Fuse.git') === 'github.com/krisk/fuse', 'normaliza la URL del repo')
const f = fusionar([
  [{ nombre: 'fuse.js', paquete: 'fuse.js', repositorio: 'https://github.com/krisk/Fuse', descargasSemana: 10, fuentes: ['npm'] }],
  [{ nombre: 'krisk/Fuse', repositorio: 'https://github.com/krisk/Fuse', estrellas: 20000, fuentes: ['github'] }],
])
t(f.length === 1 && f[0].estrellas === 20000 && f[0].descargasSemana === 10 && f[0].fuentes.length === 2, 'npm + GitHub del mismo proyecto se unen')
t(esSubpaquete('@medusajs/search-postgres', 'https://github.com/medusajs/medusa'), 'detecta subpaquete de monorrepo')
t(!esSubpaquete('fuse.js', 'https://github.com/krisk/Fuse'), 'fuse.js no es subpaquete')
t(esSubpaquete('@nlpjs/nlu', 'https://github.com/axa-group/nlp.js'), '@nlpjs/nlu es una pieza del monorrepo nlp.js')
const mono = evaluar({ estrellas: 40000, descargasSemana: 100, subpaqueteMonorrepo: true }, HOY)
t(mono.criterios.adopcion.puntos <= 3, 'las estrellas de un monorrepo no cuentan para la pieza')

// Registro
const r0 = { version: 1, soluciones: { 'npm:x': { id: 'npm:x', nombre: 'x', veredicto: 'descartada', notas: 'GPL', usos: ['a'] } }, investigaciones: [] }
const r1 = anotarInvestigacion(r0, { necesidad: 'búsqueda difusa', terminos: ['fuzzy search'], fecha: '2026-12-18',
  candidatos: [{ id: 'npm:x', nombre: 'x', licencia: 'MIT', evaluacion: { total: 8, bloqueado: false } }, { id: 'npm:y', nombre: 'y', evaluacion: { total: 7, bloqueado: false } }] })
t(r1.soluciones['npm:x'].veredicto === 'descartada' && r1.soluciones['npm:x'].notas === 'GPL', 'anotar no pisa un veredicto humano')
t(r1.soluciones['npm:x'].usos.length === 2, 'acumula los usos')
t(r1.soluciones['npm:y'].veredicto === 'sin_revisar', 'una nueva nace sin revisar')
t(r0.investigaciones.length === 0 && r1.investigaciones.length === 1, 'no muta el registro original')
const prev = buscarEnRegistro(r1, 'necesito una búsqueda difusa')
t(prev.investigaciones.length === 1, 'encuentra lo ya investigado')
t(buscarEnRegistro(r1, 'gráficas').investigaciones.length === 0, 'no confunde necesidades distintas')

// El registro guardado tiene la forma que espera el código
const reg = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'registro.json'), 'utf8'))
t(reg.version === 1 && typeof reg.soluciones === 'object' && Array.isArray(reg.investigaciones), 'registro.json bien formado')
for (const s of Object.values(reg.soluciones)) t(VEREDICTOS.includes(s.veredicto), `veredicto válido en ${s.id}`)

// Informe
const md = informeMarkdown({ necesidad: 'n', entendida: ent, previos: { investigaciones: [], soluciones: [] }, fecha: '2026-12-18',
  candidatos: [{ nombre: 'fuse.js', fuentes: ['npm'], relevancia: 1, licencia: 'MIT', evaluacion: eb }] })
t(md.includes('ENTORNO') === false && md.includes('Entorno 3'), 'el informe firma como Entorno 3')
t(md.includes('fuse.js') && md.includes('heurísticas'), 'el informe lleva la advertencia de heurística')

console.log(`\n${mal ? '✖' : '✔'} Buscador de habilidades: ${ok} correctas, ${mal} fallos`)
process.exitCode = mal ? 1 : 0
