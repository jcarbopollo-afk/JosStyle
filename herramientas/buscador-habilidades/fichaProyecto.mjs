// Buscador universal — FICHA DE PROYECTO: procedencia de cada dato y valoración
// razonada (Entorno 3). Funciones PURAS: reciben lo ya leído y no salen a la red.
//
// Cada dato de la ficha dice DE DÓNDE sale:
//   comprobado   lo hemos visto nosotros: existe en el catálogo, el README o el
//                package.json se han leído, ecosyste.ms ha medido colaboradores
//   declarado    lo dicen sus autores: descripción, topics, licencia, lo que
//                promete el README, lo que declara el package.json
//   inferido     lo deduce el buscador: clase, veredicto, tecnología,
//                compatibilidad, servicios y costes, esfuerzo
//   desconocido  lo que no se sabe, dicho en voz alta
//
// La valoración es por NIVELES con su motivo, nunca un número inventado. Lo
// que no se sabe es «no_se_sabe», no un 5 de relleno.

import { diasDesde } from './nucleo.mjs'

const sinPunto = (t) => String(t || '').replace(/[.\s]+$/, '')

export const NIVELES = {
  favorable: 'Favorable',
  con_reservas: 'Con reservas',
  desfavorable: 'Desfavorable',
  no_se_sabe: 'No se sabe',
  no_aplica: 'No aplica',
}
export const NIVELES_ESFUERZO = {
  bajo: 'Bajo', medio: 'Medio', alto: 'Alto', muy_alto: 'Muy alto (solo como servicio aparte o como referencia)', no_aplica: 'No aplica', no_se_sabe: 'No se sabe',
}
export const DIMENSIONES = {
  relevancia: 'Relevancia para lo pedido',
  funcionalidad: 'Funcionalidad real',
  madurez: 'Madurez y actividad',
  documentacion: 'Documentación',
  licencia: 'Licencia',
  seguridad: 'Seguridad',
  compatibilidad: 'Compatibilidad con JosStyle',
  esfuerzo: 'Esfuerzo estimado de integración',
  dependencias: 'Dependencias externas y posibles costes',
}

const v = (nivel, texto, procedencia, basadoEn = []) => ({ nivel, texto, procedencia, basadoEn })

// x: el candidato ya enriquecido (readmeTexto, eco, licencia…)
// e: su evaluación (evaluarProyecto)
// paquete: el análisis de package.json (o null si no se pidió)
// para: la necesidad (texto) o ''
// hoy: Date
export function valorarProyecto({ x, e, paquete = null, para = '', hoy = new Date(), secciones = [], ordenes = [] }) {
  // Las mismas cuentas de días que la evaluación (nucleo.mjs), para no decir
  // «hace 0 días» en un sitio y «hace 1» en otro.
  const dias = diasDesde(x.ultimaActividad, hoy)
  const edad = diasDesde(x.creado, hoy)
  const eco = x.eco || null
  const readme = typeof x.readmeTexto === 'string' ? x.readmeTexto : null
  const pa = paquete && paquete.estado === 'analizado' ? paquete : null
  const valoracion = {}

  // ── Relevancia ──
  const aj = e.ajuste
  if (!para) valoracion.relevancia = v('no_se_sabe', 'No se ha dicho para qué: pásale --para "necesidad" para medirla.', 'inferido')
  else if (aj.provisional) valoracion.relevancia = v(aj.veredicto === 'no_resuelve' ? 'desfavorable' : 'con_reservas', `${aj.texto} según coincidencias de palabras: no hay una capacidad del catálogo para esta petición, así que es poco fiable.`, 'inferido', ['README y descripción (declarado)'])
  else valoracion.relevancia = v({ resuelve: 'favorable', parcial: 'con_reservas', no_resuelve: 'desfavorable', no_se_sabe: 'no_se_sabe' }[aj.veredicto], `${aj.texto} (${aj.capacidades.map((c) => `${c.nombre}: ${c.estado}`).join('; ')})${aj.conReadme ? '' : ' — sin README, solo con la descripción y los topics'}.`, 'inferido', ['README, descripción y topics (declarado)'])

  // ── Funcionalidad real ── Nunca se ha ejecutado: no se puede afirmar.
  const prometido = []
  if (secciones.length) prometido.push(`el README tiene secciones como ${secciones.slice(0, 5).join(', ')}`)
  if (x.web) prometido.push(`declara una web o demo (${x.web})`)
  if (ordenes.length) prometido.push('explica cómo arrancarlo')
  valoracion.funcionalidad = v('no_se_sabe', `No se ha ejecutado: lo que hace de verdad solo lo comprueba una prueba aislada (docs/28). ${prometido.length ? `Lo que declara: ${prometido.join('; ')}.` : 'El README no da pistas de cómo se usa.'}`, 'desconocido', prometido.length ? ['README (declarado)'] : [])

  // ── Madurez y actividad ── Datos del catálogo y de ecosyste.ms.
  const partes = []
  if (dias !== null) partes.push(`último cambio hace ${dias} días`)
  if (edad !== null) partes.push(`creado hace ${Math.round(edad / 30)} meses`)
  if (eco?.committers != null) partes.push(`${eco.committers} personas han contribuido`)
  if (eco?.etiquetas) partes.push(`${eco.etiquetas} versiones etiquetadas`)
  if (x.archivado) valoracion.madurez = v('desfavorable', `Archivado: ya no se mantiene${partes.length ? ` (${partes.join(', ')})` : ''}.`, 'comprobado', ['catálogo'])
  else if (dias === null && eco?.committers == null) valoracion.madurez = v('no_se_sabe', 'Sin fechas ni datos de colaboradores.', 'desconocido')
  else {
    const vivo = dias !== null && dias <= 180
    const muerto = dias !== null && dias > 730
    const equipo = eco?.committers != null ? eco.committers >= 3 : null
    const viejo = edad !== null ? edad >= 365 : null
    const nivel = muerto ? 'desfavorable' : vivo && equipo !== false && viejo !== false ? 'favorable' : 'con_reservas'
    const matiz = [muerto ? 'lleva más de dos años sin cambios' : null, equipo === false ? 'lo mantienen una o dos personas' : null, viejo === false ? 'tiene menos de un año' : null, equipo === null ? 'no se sabe cuánta gente lo mantiene' : null].filter(Boolean)
    valoracion.madurez = v(nivel, `${partes.join(', ')}.${matiz.length ? ` Ojo: ${matiz.join('; ')}.` : ''}`, 'comprobado', ['catálogo', eco ? 'ecosyste.ms' : null].filter(Boolean))
  }

  // ── Documentación ── Lo que se ha leído del README.
  if (readme === null) valoracion.documentacion = v('desfavorable', 'No se ha podido leer ningún README.', 'comprobado', ['catálogo'])
  else {
    const n = readme.length
    const tiene = (re) => secciones.some((s) => re.test(s))
    const instalar = tiene(/install|instal|getting started|quick ?start|setup|empezar/i)
    const uso = tiene(/usage|uso|example|ejemplo|how to|tutorial|api|docs|documentation/i)
    const nivel = n < 300 ? 'desfavorable' : n >= 3000 && instalar && uso ? 'favorable' : 'con_reservas'
    const extra = [eco?.contribuir ? 'guía de contribución' : null, eco?.codigoConducta ? 'código de conducta' : null].filter(Boolean)
    valoracion.documentacion = v(nivel, `README de ${Math.round(n / 1000) || '<1'} KB; ${instalar ? 'explica cómo instalarlo' : 'no tiene sección de instalación'}; ${uso ? 'trae uso o ejemplos' : 'sin sección de uso ni ejemplos'}${extra.length ? `; ${extra.join(', ')}` : ''}. No se ha comprobado que lo que dice sea cierto.`, 'comprobado', ['README leído'])
  }

  // ── Licencia ── Lo declarado; el archivo LICENSE no se ha leído.
  const lic = e.licencia
  const nivelLic = lic.clase === 'sin_licencia' ? 'desfavorable' : { si: 'favorable', con_condiciones: 'con_reservas', revisar: 'con_reservas', incompatible: 'desfavorable', no: 'desfavorable' }[lic.comercial] || 'no_se_sabe'
  valoracion.licencia = v(nivelLic, `${x.licencia || 'Sin licencia declarada'} — ${sinPunto(lic.texto)}${pa?.identidad?.licenciaDeclarada && pa.identidad.licenciaDeclarada !== x.licencia ? ` (el package.json dice ${pa.identidad.licenciaDeclarada})` : ''}. Falta leer el archivo LICENSE real (docs/28 §1).`, 'declarado', ['catálogo', pa ? 'package.json' : null].filter(Boolean))

  // ── Seguridad ── Nunca «seguro»: señales a favor o en contra.
  const aFavor = []
  const enContra = []
  if (eco?.scorecard != null) (eco.scorecard >= 6 ? aFavor : enContra).push(`OpenSSF Scorecard ${eco.scorecard}/10`)
  if (eco?.seguridad) aFavor.push('tiene política de seguridad (SECURITY.md)')
  else if (eco) enContra.push('sin SECURITY.md')
  if (pa?.scripts?.alInstalar?.length) enContra.push(`ejecuta scripts al instalar (${pa.scripts.alInstalar.join(', ')})`)
  if (pa?.scripts?.sospechosos?.length) enContra.push(`scripts que hay que leer con cuidado (${pa.scripts.sospechosos.map((s) => s.nombre).join(', ')})`)
  if (pa?.señales?.some((s) => s.id === 'dependencias_por_url')) enContra.push('dependencias desde git o una URL')
  if (pa?.señales?.some((s) => s.id === 'versiones_sin_fijar')) enContra.push('dependencias sin versión fijada')
  const sabeAlgo = aFavor.length || enContra.length
  const nivelSeg = !sabeAlgo ? 'no_se_sabe' : enContra.length === 0 ? 'con_reservas' : enContra.length >= 2 || (eco?.scorecard != null && eco.scorecard < 4) ? 'desfavorable' : 'con_reservas'
  valoracion.seguridad = v(nivelSeg, `${aFavor.length ? `A favor: ${aFavor.join(', ')}. ` : ''}${enContra.length ? `En contra: ${enContra.join(', ')}. ` : ''}No se han consultado las vulnerabilidades de sus dependencias (deps.dev / OSV, docs/28) ni se ha revisado su código: nada de esto lo declara seguro.`, sabeAlgo ? 'comprobado' : 'desconocido', [eco ? 'ecosyste.ms y OpenSSF' : null, pa ? 'package.json' : null].filter(Boolean))

  // ── Compatibilidad con JosStyle ──
  if (pa) {
    const c = pa.compatibilidad
    valoracion.compatibilidad = v({ encaja_en_tecnologia: 'favorable', con_diferencias: 'con_reservas', tecnologia_distinta: 'desfavorable', raiz_sin_tecnologia: 'no_se_sabe' }[c.nivel], `${c.texto}${c.contra.length ? `: ${c.contra.slice(0, 4).join('; ')}` : ''}${c.favor.length ? `. A favor: ${c.favor.slice(0, 3).join('; ')}` : ''}. ${c.aviso}`, 'inferido', ['package.json (declarado)'])
  } else {
    const p = e.criterios.compatibilidad?.puntos
    const motivo = e.criterios.compatibilidad?.motivo || ''
    const sinPaquete = paquete ? ` Análisis técnico: ${paquete.texto.toLowerCase()}.` : ''
    valoracion.compatibilidad = v(// Sin package.json nunca es «favorable»: solo se ha visto el lenguaje.
      p == null ? 'no_se_sabe' : p >= 4 ? 'con_reservas' : 'desfavorable', `${motivo}${sinPaquete} Sin package.json solo se puede deducir del lenguaje y del README: compatibilidad tecnológica no es integración real.`, 'inferido', ['lenguaje del catálogo', 'README'])
  }

  // ── Esfuerzo de integración ──
  valoracion.esfuerzo = esfuerzoDeIntegracion({ x, e, pa, paquete })

  // ── Dependencias externas y costes ──
  const llmEnReadme = (e.stack || []).some((t) => /LLM externo/i.test(t))
  if (pa) {
    const s = pa.servicios.lista
    const ia = s.filter((z) => z.tipo === 'IA generativa')
    const texto = s.length
      ? `Depende de servicios de terceros: ${s.map((z) => `${z.servicio} (${z.tipo}; coste orientativo: ${z.coste}${z.nota ? `; ${z.nota}` : ''})`).join(' · ')}. ${pa.servicios.aviso}`
      : `Su package.json no declara SDK de servicios de pago conocidos (${pa.dependencias.produccion} dependencias de producción).${llmEnReadme ? ' Pero su README habla de un modelo de IA externo (posible coste por uso; DA-09 dentro de la app): puede llamarlo por HTTP sin SDK.' : ' Puede llamar a APIs por su cuenta: eso no se ve aquí.'}`
    valoracion.dependencias = v(ia.length ? 'desfavorable' : s.length || llmEnReadme ? 'con_reservas' : 'favorable', texto, 'inferido', ['package.json (declarado)', llmEnReadme ? 'README (declarado)' : null].filter(Boolean))
  } else {
    const llm = (e.stack || []).some((t) => /LLM externo/i.test(t))
    valoracion.dependencias = v(llm ? 'desfavorable' : 'no_se_sabe', llm ? 'El README habla de un modelo de IA externo (de pago por uso, DA-09). Sin package.json no se ven el resto de servicios.' : `Sin package.json analizado no se pueden ver sus dependencias ni sus servicios.${paquete ? ` (${paquete.texto}.)` : ''}`, llm ? 'inferido' : 'desconocido', llm ? ['README'] : [])
  }

  return { valoracion, procedencia: procedenciaDeDatos({ x, e, paquete, pa, readme, eco, dias, edad, secciones, ordenes, para }) }
}

// El esfuerzo se estima con reglas que se pueden leer, nunca con un número.
export function esfuerzoDeIntegracion({ x, e, pa, paquete }) {
  const motivos = []
  if (e.clase === 'lista') return v('no_aplica', 'Es una lista o material de aprendizaje: no hay nada que integrar.', 'inferido')
  if (e.clase === 'modelo') return v('muy_alto', 'Es un modelo de IA: dentro de JosStyle choca con DA-09 y pediría un servidor propio.', 'inferido', ['clase'])
  const lg = String(x.lenguaje || '').toLowerCase()
  const js = ['javascript', 'typescript', 'vue', 'svelte', 'html', 'css'].includes(lg)
  if (lg && !js) return v('muy_alto', pa ? `Está escrito en ${x.lenguaje}: su package.json solo cubre una parte (la interfaz o los estilos). Dentro de JosStyle cabría como servicio aparte o como referencia.` : `Está escrito en ${x.lenguaje}: dentro de JosStyle (React + Vite en el navegador) solo cabría como servicio aparte o como referencia.`, 'inferido', ['lenguaje del catálogo'])
  if (!pa) return v('no_se_sabe', `Sin package.json analizado no se puede estimar${paquete ? ` (${paquete.texto.toLowerCase()})` : ''}.`, 'desconocido')
  const c = pa.compatibilidad
  if (c.nivel === 'raiz_sin_tecnologia') return v('no_se_sabe', 'Es un monorepo y su raíz no declara la tecnología: hay que mirar el paquete concreto antes de estimar nada.', 'desconocido', ['package.json (declarado)'])
  let nivel = 'medio'
  if (c.nivel === 'tecnologia_distinta') { nivel = 'alto'; motivos.push('tecnología distinta') }
  if (pa.choques.deServidor.length || pa.choques.nativos.length) { nivel = 'muy_alto'; motivos.push('necesita servidor o módulos nativos') }
  if (pa.frameworks.lista.some((f) => ['escritorio', 'movil'].includes(f.tipo))) { nivel = 'muy_alto'; motivos.push('es una aplicación de escritorio o móvil') }
  if (pa.servicios.lista.some((s) => s.tipo === 'IA generativa')) { if (nivel === 'medio') nivel = 'alto'; motivos.push('llama a IA generativa (DA-09)') }
  if (pa.choques.lista.length) { if (nivel === 'medio') nivel = 'alto'; motivos.push(`${pa.choques.lista.length} choque(s) con lo que JosStyle ya usa`) }
  if (pa.requisitos.monorepo) motivos.push('monorepo: hay que aislar el paquete que interesa')
  const deps = pa.dependencias.produccion
  if (nivel === 'medio' && c.nivel === 'encaja_en_tecnologia' && e.clase === 'biblioteca' && deps <= 5) { nivel = 'bajo'; motivos.push(`biblioteca con ${deps} dependencias y la misma tecnología`) }
  if (nivel === 'medio') motivos.push(e.clase === 'aplicacion' || e.clase === 'plantilla' ? 'es una aplicación entera: habría que extraer y adaptar la parte útil' : 'comparte tecnología, con diferencias que adaptar')
  if (deps > 40) motivos.push(`${deps} dependencias de producción`)
  return v(nivel, `${motivos.join('; ')}. Estimación orientativa: el esfuerzo real lo fija el diagnóstico de docs/28.`, 'inferido', ['package.json (declarado)', 'clase'])
}

function procedenciaDeDatos({ x, e, paquete, pa, readme, eco, dias, edad, secciones, ordenes, para }) {
  const comprobado = []
  const declarado = []
  const inferido = []
  const desconocido = []
  const d = (lista, dato, valor, fuente) => lista.push({ dato, valor, fuente })

  d(comprobado, 'Existe y es público', x.url, x.origenCatalogo)
  if (x.estrellas != null) d(comprobado, x.origenCatalogo?.startsWith('huggingface') ? 'Me gusta' : 'Estrellas', String(x.estrellas), x.origenCatalogo)
  if (x.forks != null) d(comprobado, 'Forks', String(x.forks), x.origenCatalogo)
  if (x.descargas != null) d(comprobado, 'Descargas', String(x.descargas), 'Hugging Face')
  if (dias !== null) d(comprobado, 'Último cambio', `hace ${dias} días (${String(x.ultimaActividad).slice(0, 10)})`, x.origenCatalogo)
  if (edad !== null) d(comprobado, 'Creado', String(x.creado).slice(0, 10), x.origenCatalogo)
  if (x.lenguaje) d(comprobado, 'Lenguaje principal', x.lenguaje, `${x.origenCatalogo} (lo calcula el propio servicio)`)
  if (x.archivado) d(comprobado, 'Archivado', 'sí', x.origenCatalogo)
  if (readme !== null) d(comprobado, 'README leído', x.readmeUrl, 'raw')
  if (eco?.committers != null) d(comprobado, 'Personas que han contribuido', String(eco.committers), eco.fuente)
  if (eco?.scorecard != null) d(comprobado, 'OpenSSF Scorecard', `${eco.scorecard}/10`, eco.fuente)
  if (eco) d(comprobado, 'Política de seguridad (SECURITY.md)', eco.seguridad ? 'sí' : 'no', eco.fuente)
  if (pa) d(comprobado, 'package.json leído', pa.url || pa.ruta, 'raw')
  if (pa && Array.isArray(pa.lockfiles)) d(comprobado, 'Archivo de bloqueo', pa.lockfiles.length ? pa.lockfiles.join(', ') : 'ninguno en la raíz', 'ecosyste.ms y petición HEAD')

  if (x.descripcion) d(declarado, 'Descripción', String(x.descripcion).slice(0, 200), 'autores')
  if (x.palabrasClave?.length) d(declarado, 'Topics', x.palabrasClave.slice(0, 12).join(', '), 'autores')
  d(declarado, 'Licencia', x.licencia || 'ninguna', 'campo del catálogo (no el archivo LICENSE)')
  if (x.web) d(declarado, 'Web o demo', x.web, 'autores')
  if (secciones.length) d(declarado, 'Secciones del README', secciones.slice(0, 8).join(' · '), 'README')
  if (ordenes.length) d(declarado, 'Cómo dice que se arranca (no se ejecuta)', ordenes.slice(0, 3).join(' · '), 'README')
  if (pa) {
    if (pa.identidad.nombre) d(declarado, 'Paquete', `${pa.identidad.nombre}${pa.identidad.version ? `@${pa.identidad.version}` : ''}`, 'package.json')
    d(declarado, 'Dependencias', `${pa.dependencias.produccion} de producción, ${pa.dependencias.desarrollo} de desarrollo${pa.dependencias.pares ? `, ${pa.dependencias.pares} pares` : ''}`, 'package.json')
    if (Object.keys(pa.requisitos.motores).length) d(declarado, 'Requisitos (engines)', Object.entries(pa.requisitos.motores).map(([k, w]) => `${k} ${w}`).join(', '), 'package.json')
    if (pa.requisitos.gestorDeclarado) d(declarado, 'Gestor de paquetes', pa.requisitos.gestorDeclarado, 'package.json')
    if (pa.scripts.lista.length) d(declarado, 'Scripts (no se ejecutan)', pa.scripts.lista.slice(0, 8).map((s) => s.nombre).join(', '), 'package.json')
  }

  d(inferido, 'Clase de solución', e.claseNombre, 'buscador (señales del README y topics)')
  if (para) d(inferido, '¿Resuelve lo pedido?', `${e.ajuste.texto}${e.ajuste.confianza === 'baja' ? ' (poco fiable)' : ''}`, 'buscador (capacidades)')
  if (e.stack?.length) d(inferido, 'Tecnología detectada en el README', e.stack.join(', '), 'buscador')
  if (pa) {
    d(inferido, 'Frameworks', pa.frameworks.lista.map((f) => `${f.nombre}${f.mayor ? ` ${f.mayor}` : ''}`).join(', ') || 'ninguno reconocido', 'buscador (dependencias)')
    d(inferido, 'Compatibilidad tecnológica', pa.compatibilidad.texto, 'buscador (comparado con el package.json de JosStyle)')
    if (pa.servicios.lista.length) d(inferido, 'Servicios externos', pa.servicios.lista.map((s) => s.servicio).join(', '), 'buscador (nombres de SDK)')
  }

  desconocido.push({ dato: 'Si funciona de verdad', motivo: 'No se ha ejecutado nada (y no se ejecuta desde aquí).' })
  desconocido.push({ dato: 'Vulnerabilidades de sus dependencias', motivo: 'No se ha consultado deps.dev ni OSV: es un paso del diagnóstico de docs/28.' })
  desconocido.push({ dato: 'Texto real de la licencia', motivo: 'Solo se ha visto el campo declarado; hay que leer el archivo LICENSE.' })
  if (readme === null) desconocido.push({ dato: 'Qué dice su documentación', motivo: 'No se pudo leer el README.' })
  if (!eco && ['github', 'gitlab'].includes(x.origenCatalogo)) desconocido.push({ dato: 'Colaboradores y Scorecard', motivo: 'ecosyste.ms no tiene ficha de este repositorio o no contestó.' })
  if (dias === null) desconocido.push({ dato: 'Actividad reciente', motivo: 'El catálogo no da fechas.' })
  if (!pa) desconocido.push({ dato: 'Dependencias y requisitos técnicos', motivo: paquete ? paquete.texto : 'No se ha analizado el package.json.' })
  else if (pa.lockfiles === null) desconocido.push({ dato: 'Archivo de bloqueo', motivo: 'No se pudo comprobar.' })
  return { comprobado, declarado, inferido, desconocido }
}
