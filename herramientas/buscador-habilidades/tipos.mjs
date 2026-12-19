// Buscador universal — evaluación por TIPO de candidato (Entorno 3).
//
// Funciones PURAS, como `nucleo.mjs`. El buscador ya sabía evaluar librerías
// (npm y GitHub); aquí se añaden los otros tres tipos que pide el buscador
// universal, con la MISMA forma de evaluación —criterios de 0 a 10 con su
// motivo, `total`, `bloqueado`, `banderas`, `licencia`— para que la línea de
// órdenes y la interfaz visual pinten todos los tipos igual:
//
//   · skill   — una Agent Skill (carpeta con SKILL.md) del directorio skills.sh
//   · mcp     — un servidor del registro oficial de MCP
//   · plugin  — un plugin del directorio oficial de Claude Code
//   · libreria— lo de siempre: `evaluar()` de nucleo.mjs
//
// ⚠️ Ningún tipo se da por SEGURO. Una auditoría que pasa o un editor conocido
// bajan el riesgo, no lo eliminan, y el informe lo dice.

import { normalizar, clasificarLicencia, escalaPublica as escala, diasDesde, PESOS } from './nucleo.mjs'

export const TIPOS = {
  skill: { nombre: 'Skill', catalogos: ['skills.sh'], para: 'instrucciones y guiones para Claude Code (no entran en la aplicación)' },
  mcp: { nombre: 'Servidor MCP', catalogos: ['registro MCP'], para: 'herramientas externas que Claude Code puede llamar (no entran en la aplicación)' },
  plugin: { nombre: 'Plugin de Claude Code', catalogos: ['directorio oficial de plugins'], para: 'paquetes de skills, órdenes, ganchos y MCP para Claude Code' },
  libreria: { nombre: 'Librería', catalogos: ['npm', 'github'], para: 'código que se importa en JosStyle (afecta a la aplicación)' },
  proyecto: { nombre: 'Proyecto o aplicación', catalogos: ['GitHub', 'GitLab', 'Hugging Face'], para: 'proyectos completos, agentes y aplicaciones que se pueden adaptar o usar aparte' },
}
export const IDS_TIPOS = Object.keys(TIPOS)

// Editores cuya procedencia se puede comprobar (organizaciones de GitHub de
// empresas o del propio estándar). Procedencia conocida ≠ seguro: solo baja la
// probabilidad de algo malicioso. Una línea por editor, ampliable.
export const EDITORES_CONOCIDOS = {
  anthropics: 'Anthropic',
  'vercel-labs': 'Vercel',
  vercel: 'Vercel',
  openai: 'OpenAI',
  modelcontextprotocol: 'Model Context Protocol (oficial)',
  github: 'GitHub',
  microsoft: 'Microsoft',
  google: 'Google',
  googleworkspace: 'Google Workspace',
  cloudflare: 'Cloudflare',
  supabase: 'Supabase',
  'supabase-community': 'Supabase (comunidad oficial)',
}

export function editorDe(origen) {
  const s = String(origen || '').toLowerCase().trim()
  const gh = s.match(/github\.com[/:]([^/\s]+)/)
  // «dueño/repo» de GitHub; una URL que no es de GitHub no dice quién la publica.
  const dueño = gh ? gh[1] : s.includes('://') ? '' : s.split('/')[0]
  return EDITORES_CONOCIDOS[dueño] ? { id: dueño, nombre: EDITORES_CONOCIDOS[dueño], conocido: true } : { id: dueño || null, nombre: dueño || 'desconocido', conocido: false }
}

// ───────────────────────────── SKILL.md ─────────────────────────────

// Lee la cabecera YAML sencilla de un SKILL.md (name, description, license,
// allowed-tools…). No es un analizador YAML completo y no lo necesita: las
// skills usan claves de una línea. Lo que no entiende lo deja fuera.
export function leerCabeceraSkill(texto) {
  const m = String(texto || '').match(/^\uFEFF?---\r?\n([\s\S]*?)\r?\n---/)
  if (!m) return { cabecera: {}, cuerpo: String(texto || '') }
  const cabecera = {}
  for (const linea of m[1].split(/\r?\n/)) {
    const k = linea.match(/^([A-Za-z][\w-]*):\s*(.*)$/)
    if (k) cabecera[k[1]] = k[2].replace(/^["']|["']$/g, '').trim()
  }
  return { cabecera, cuerpo: String(texto).slice(m[0].length) }
}

// Qué hace una skill según su texto y las categorías de la auditoría de
// Gen Agent Trust Hub (skills.sh). Heurística: una pista para leerla, no un
// veredicto.
const SEÑALES_SKILL = [
  { id: 'ejecuta_comandos', patron: /```(bash|sh|shell|zsh)\b|\bnpx\s|\bpip3? install\b|\bnpm (i|install)\b|\bpython3? [\w./-]+\.py\b|\bnode [\w./-]+\.m?js\b/i, texto: 'Ejecuta órdenes o guiones en la máquina: revisar cuáles antes de activarla.' },
  { id: 'red', patron: /\bcurl\s|\bwget\s|\bfetch\(|requests\.(get|post)\b|\baxios\b/i, texto: 'Hace peticiones de red: mirar a qué sitios y qué envía.' },
  { id: 'credenciales', patron: /\b(api[_ -]?key|access[_ -]?token|secret|password|contraseña|oauth)\b/i, texto: 'Pide o maneja credenciales: nunca darle las de JosStyle sin revisarla.' },
  { id: 'destructiva', patron: /\brm -rf\b|--force\b|\bgit push\b|\bdrop table\b|\bgit reset --hard\b/i, texto: 'Contiene órdenes destructivas (borrar, forzar, empujar): leerla entera.' },
]
const CATEGORIAS_AUDITORIA = {
  COMMAND_EXECUTION: 'ejecuta_comandos',
  DYNAMIC_EXECUTION: 'ejecuta_comandos',
  INDIRECT_PROMPT_INJECTION: 'inyeccion_indirecta',
  DATA_EXFILTRATION: 'exfiltracion',
  CREDENTIALS_UNSAFE: 'credenciales',
  EXTERNAL_DOWNLOADS: 'red',
}
const TEXTOS_EXTRA = {
  inyeccion_indirecta: 'Lee contenido de fuera (webs, archivos) que podría traer instrucciones escondidas.',
  exfiltracion: 'La auditoría detecta posible envío de datos fuera: no usar sin revisión a fondo.',
}

export function señalesDeSkill(cuerpo, categorias = []) {
  const out = []
  const poner = (id, texto) => { if (!out.some((b) => b.id === id)) out.push({ id, texto }) }
  for (const s of SEÑALES_SKILL) if (s.patron.test(cuerpo || '')) poner(s.id, s.texto)
  for (const cat of categorias) {
    const id = CATEGORIAS_AUDITORIA[cat]
    if (id) poner(id, SEÑALES_SKILL.find((s) => s.id === id)?.texto || TEXTOS_EXTRA[id])
  }
  return out
}

// ───────────────────────────── Auditorías ─────────────────────────────
//
// skills.sh publica, por skill, las auditorías de varios proveedores (Gen
// Agent Trust Hub, Socket, Snyk, Runlayer, ZeroLeaks). Se resumen en UNA
// lectura: el peor caso manda.

const RIESGO = { none: 0, safe: 0, low: 1, medium: 2, high: 3, critical: 4 }

// La misma regla que usa la CLI oficial (`isFlaggedAudit` de vercel-labs/skills
// 1.11.0) para avisar antes de instalar: estado warn o fail, alertas, o riesgo
// medio o mayor. Así el buscador y `npx skills add` no discrepan.
export function auditoriaMarcada(a) {
  if (!a) return false
  const estado = String(a.status || '').toLowerCase()
  const riesgo = String(a.riskLevel || a.risk || '').toLowerCase()
  return estado === 'warn' || estado === 'fail' || (a.alerts ?? 0) > 0 || ['medium', 'high', 'critical'].includes(riesgo)
}

// Página de skills.sh donde se lee el detalle de una auditoría.
export const paginaAuditoria = (origen, skillId, proveedor) => origen && skillId && proveedor
  ? `https://skills.sh/${String(origen).split('/').map(encodeURIComponent).join('/')}/${encodeURIComponent(skillId)}/security/${encodeURIComponent(proveedor)}`
  : null

export function resumirAuditorias(audits, origen = null, skillId = null) {
  if (!Array.isArray(audits) || audits.length === 0) return null
  let peor = 0
  let fallos = 0, avisos = 0
  const lineas = []
  const marcadas = []
  for (const a of audits) {
    const r = RIESGO[String(a.riskLevel || a.risk || '').toLowerCase()] ?? 0
    const estado = String(a.status || '').toLowerCase()
    if (estado === 'fail') fallos++
    if (estado === 'warn') avisos++
    peor = Math.max(peor, r, estado === 'fail' ? 3 : estado === 'warn' ? 2 : 0)
    lineas.push(`${a.provider || a.slug}: ${estado || '—'}${a.riskLevel ? ` (${a.riskLevel})` : ''}`)
    if (auditoriaMarcada(a)) marcadas.push({ proveedor: a.provider || a.slug, resumen: String(a.summary || '').slice(0, 300), revisar: paginaAuditoria(origen, skillId, a.slug) })
  }
  const nivel = ['ninguno', 'bajo', 'medio', 'alto', 'crítico'][peor]
  return { peor, nivel, fallos, avisos, proveedores: audits.length, lineas, marcada: marcadas.length > 0, marcadas, categorias: [...new Set(audits.flatMap((a) => a.categories || []))] }
}

// Lo que se pinta en la terminal no puede traer secuencias de control: un
// archivo de terceros podría borrar la pantalla o disfrazar lo que muestra.
export const sinEscapes = (t) => String(t ?? '').replace(/\u001b\[[0-?]*[ -/]*[@-~]|\u001b\][^\u0007\u001b]*(\u0007|\u001b\\)|\u001b./g, '').replace(/[\u0000-\u0008\u000b-\u001f\u007f-\u009f]/g, '')

// ─────────────────────── Archivos de una skill ───────────────────────
//
// skills.sh sirve la carpeta entera de una skill (SKILL.md, guiones, ejemplos,
// LICENSE) como datos. Esto la describe SIN ejecutar nada: qué archivos trae,
// cuáles son ejecutables y si alguna ruta intenta salirse de su carpeta.

const EXT_EJECUTABLE = /\.(sh|bash|zsh|fish|ps1|psm1|bat|cmd|py|rb|pl|php|js|mjs|cjs|ts|mts|cts|go|rs|lua|exe|dll|so|dylib|jar|bin|wasm)$/i

export function rutaSegura(ruta) {
  const r = String(ruta || '')
  return r.length > 0 && r.length <= 300 && !r.startsWith('/') && !r.includes('\\') && !r.includes('\0') && !/^[a-z]:/i.test(r) && !r.split('/').some((p) => p === '..' || p === '')
}

export function describirArchivos(files) {
  if (!Array.isArray(files)) return null
  const archivos = files.map((f) => {
    const ruta = String(f?.path || '')
    const contenido = typeof f?.contents === 'string' ? f.contents : ''
    return {
      ruta,
      bytes: Buffer.byteLength(contenido, 'utf8'),
      ejecutable: EXT_EJECUTABLE.test(ruta) || /^#!/.test(contenido),
      segura: rutaSegura(ruta),
    }
  })
  return {
    archivos,
    total: archivos.length,
    bytes: archivos.reduce((s, a) => s + a.bytes, 0),
    ejecutables: archivos.filter((a) => a.ejecutable).map((a) => a.ruta),
    rutasSospechosas: archivos.filter((a) => !a.segura).map((a) => a.ruta),
  }
}

// La licencia de un archivo LICENSE, por sus frases características. Si no se
// reconoce, `null`: mejor «revisar» que adivinar.
const FIRMAS_LICENCIA = [
  ['CC-BY-NC-4.0', /Attribution-NonCommercial/i],
  ['AGPL-3.0', /GNU AFFERO GENERAL PUBLIC LICENSE/i],
  ['LGPL-3.0', /GNU LESSER GENERAL PUBLIC LICENSE/i],
  ['GPL-3.0', /GNU GENERAL PUBLIC LICENSE\s+Version 3/i],
  ['GPL-2.0', /GNU GENERAL PUBLIC LICENSE\s+Version 2/i],
  ['Apache-2.0', /Apache License\s+Version 2\.0/i],
  ['MPL-2.0', /Mozilla Public License,?\s+(Version|v\.?)\s*2\.0/i],
  ['Unlicense', /This is free and unencumbered software released into the public domain/i],
  ['ISC', /^\s*ISC License/im],
  ['BSD-3-Clause', /Neither the name of .* nor the names of its\s+contributors/is],
  ['BSD-2-Clause', /Redistributions in binary form must reproduce/i],
  ['MIT', /Permission is hereby granted, free of charge, to any person obtaining a copy/i],
]
export function licenciaDeTexto(texto) {
  const t = String(texto || '')
  if (!t.trim()) return null
  for (const [spdx, re] of FIRMAS_LICENCIA) if (re.test(t)) return spdx
  return null
}

// ───────────────────────────── Evaluación común ─────────────────────────────

function cerrar(criterios, licencia, banderas, extraBloqueo = null) {
  let suma = 0, peso = 0
  for (const [k, w] of Object.entries({ ...PESOS, procedencia: 1.5 })) {
    if (criterios[k] && criterios[k].puntos !== null) { suma += criterios[k].puntos * w; peso += w }
  }
  const total = peso ? Math.round((suma / peso) * 10) / 10 : null
  const bloqueadoLicencia = licencia.comercial === 'no' || licencia.comercial === 'incompatible'
  return { total, bloqueado: bloqueadoLicencia || !!extraBloqueo, motivoBloqueo: extraBloqueo || (bloqueadoLicencia ? licencia.texto : null), licencia, banderas, criterios }
}

const procedencia = (editor, curado = false) => editor.conocido
  ? { puntos: 9, motivo: `Publicado por ${editor.nombre}${curado ? ' (directorio curado)' : ''}. Procedencia conocida, no garantía.` }
  : curado
    ? { puntos: 7, motivo: `Listado en un directorio curado; editor «${editor.nombre}».` }
    : { puntos: 4, motivo: `Editor «${editor.nombre}» sin verificar: leer el contenido entero.` }

// Una skill, un servidor MCP o un plugin son herramientas de DESARROLLO: no se
// empaquetan en la aplicación. Por eso una licencia copyleft no «contagia» a
// JosStyle (mientras no se copie su código dentro) y la ausencia de licencia
// no bloquea: obliga a aclararla antes de adoptarla. Lo no comercial sí bloquea.
export function licenciaDeHerramienta(spdx) {
  const l = clasificarLicencia(spdx)
  if (l.clase === 'sin_licencia') return { ...l, comercial: 'revisar', texto: 'Sin licencia declarada. No entra en la aplicación, pero sin licencia no hay permiso de copia: aclararla antes de adoptarla.' }
  if (l.clase === 'copyleftFuerte') return { ...l, comercial: 'con_condiciones', texto: 'Copyleft fuerte, pero es una herramienta de desarrollo: no afecta a JosStyle mientras no se copie su código dentro de la aplicación.' }
  return l
}

// Licencia de una skill: la cabecera `license` puede ser un SPDX («MIT»,
// «Apache-2.0») o una frase («Complete terms in LICENSE.txt»), que obliga a ir
// a leerla.
export function licenciaDeSkill(texto) {
  if (!texto) return { spdx: null, clase: licenciaDeHerramienta(null) }
  const limpio = texto.trim()
  if (/^[A-Za-z0-9.+-]+(\s+(OR|AND)\s+[A-Za-z0-9.+-]+)*$/.test(limpio)) return { spdx: limpio, clase: licenciaDeHerramienta(limpio) }
  return { spdx: null, clase: { ...clasificarLicencia(null), comercial: 'revisar', texto: `Licencia no estándar («${limpio.slice(0, 60)}»): leer el archivo de licencia del repositorio.` } }
}

export function evaluarSkill(c, hoy = new Date()) {
  const criterios = {}
  criterios.adopcion = c.instalaciones == null
    ? { puntos: null, motivo: 'Sin datos de instalaciones.' }
    : { puntos: escala(c.instalaciones, [[0, 1], [100, 3], [1000, 5], [10000, 7], [100000, 9], [1000000, 10]]), motivo: `${c.instalaciones} instalaciones (skills.sh)` }
  const dias = diasDesde(c.ultimaActividad, hoy)
  criterios.actividad = dias === null
    ? { puntos: null, motivo: 'Sin fecha de actividad (skills.sh no la publica).' }
    : { puntos: escala(-dias, [[-100000, 1], [-1095, 3], [-730, 5], [-365, 7], [-180, 9], [-60, 10]]), motivo: `Actividad hace ${dias} días.` }
  criterios.madurez = { puntos: null, motivo: 'No medible para una skill.' }

  const au = resumirAuditorias(c.auditorias, c.origen, c.skillId)
  criterios.seguridad = au === null
    ? { puntos: null, motivo: 'Sin auditorías publicadas: revisarla a mano entera.' }
    : { puntos: [9, 7, 4, 1, 0][au.peor], motivo: `${au.proveedores} auditoría(s), peor riesgo ${au.nivel}${au.marcada ? ' — la CLI oficial avisaría antes de instalarla' : ''} — ${au.lineas.join(' · ')}` }

  const lic = licenciaDeSkill(c.licencia)
  criterios.licencia = { puntos: { si: 10, con_condiciones: 5, revisar: 2, incompatible: 0, no: 0 }[lic.clase.comercial], motivo: `${c.licencia || 'ninguna'}${c.licenciaDelArchivo ? ` (leída de su archivo LICENSE${c.licenciaDeclarada ? `; la cabecera dice «${String(c.licenciaDeclarada).slice(0, 60)}»` : ''})` : c.licenciaDelRepositorio ? ' (la del repositorio)' : ''} — ${lic.clase.texto}` }

  const editor = editorDe(c.origen)
  criterios.procedencia = procedencia(editor)

  const banderas = [...señalesDeSkill(c.cuerpo, au?.categorias || [])]
  if (!c.cuerpo) banderas.push({ id: 'sin_skill_md', texto: 'No se pudo leer su SKILL.md: no se sabe qué hace. No activarla sin abrirla.' })
  const ar = c.archivos
  if (ar?.ejecutables?.length) banderas.push({ id: 'incluye_scripts', texto: `Trae ${ar.ejecutables.length} archivo(s) ejecutable(s) (${ar.ejecutables.slice(0, 4).join(', ')}${ar.ejecutables.length > 4 ? '…' : ''}): Claude podría ejecutarlos. Leerlos antes.` })
  if (ar?.rutasSospechosas?.length) banderas.push({ id: 'ruta_sospechosa', texto: `Rutas que intentan salirse de su carpeta (${ar.rutasSospechosas.slice(0, 3).join(', ')}): no usarla.` })
  let compat = 10
  const malas = { ejecuta_comandos: 2, red: 2, credenciales: 1, destructiva: 4, inyeccion_indirecta: 1, exfiltracion: 6, sin_skill_md: 4, incluye_scripts: 1, ruta_sospechosa: 6 }
  for (const b of banderas) compat -= malas[b.id] ?? 0
  criterios.compatibilidad = { puntos: Math.max(0, compat), motivo: banderas.length ? banderas.map((b) => b.id).join(', ') : 'Formato Agent Skills, válido en Claude Code. Sin señales en contra.' }

  const bloqueo = au && (au.peor >= 4 || au.fallos > 0) ? `Auditoría con fallo o riesgo crítico (${au.lineas.join(' · ')}).`
    : ar?.rutasSospechosas?.length ? 'Trae archivos con rutas que se salen de su carpeta.' : null
  return cerrar(criterios, lic.clase, banderas, bloqueo)
}

// ───────────────────────────── MCP ─────────────────────────────

export function evaluarMcp(c, hoy = new Date()) {
  const criterios = {}
  criterios.adopcion = c.estrellas == null
    ? { puntos: null, motivo: 'Sin datos de adopción (el registro MCP no los publica).' }
    : { puntos: escala(c.estrellas, [[0, 1], [50, 3], [300, 5], [1000, 7], [5000, 9], [20000, 10]]), motivo: `${c.estrellas} estrellas del repositorio` }
  const dias = diasDesde(c.ultimaActividad, hoy)
  criterios.actividad = dias === null
    ? { puntos: null, motivo: 'Sin fecha de actividad.' }
    : { puntos: escala(-dias, [[-100000, 1], [-1095, 3], [-730, 5], [-365, 7], [-180, 9], [-60, 10]]), motivo: `Última versión en el registro hace ${dias} días.` }
  const edad = diasDesde(c.creado, hoy)
  criterios.madurez = edad === null ? { puntos: null, motivo: 'Sin fecha de publicación.' } : { puntos: escala(edad, [[0, 2], [180, 4], [365, 6], [730, 8], [1460, 10]]), motivo: `En el registro desde hace ${Math.round(edad / 30)} meses.` }
  criterios.seguridad = c.scorecard == null
    ? { puntos: null, motivo: 'Sin OpenSSF Scorecard: revisar el código del servidor.' }
    : { puntos: Math.round(c.scorecard), motivo: `Scorecard ${c.scorecard}/10` }
  const lic = licenciaDeHerramienta(c.licencia)
  criterios.licencia = { puntos: { si: 10, con_condiciones: 5, revisar: 2, incompatible: 0, no: 0 }[lic.comercial], motivo: `${c.licencia || 'ninguna'} — ${lic.texto}` }
  const editor = editorDe(c.repositorio || '')
  criterios.procedencia = procedencia(editor)

  const banderas = []
  if (c.remoto) banderas.push({ id: 'servicio_externo', texto: 'Servidor remoto: lo que Claude le pase sale a un tercero. Nunca con datos de Josué.' })
  if (c.pideSecreto) banderas.push({ id: 'credenciales', texto: 'Pide una clave o token propio: crear uno de solo lectura y no reutilizar los de JosStyle.' })
  if ((c.registros || []).some((r) => r === 'pypi')) banderas.push({ id: 'python', texto: 'Se instala desde PyPI: necesita Python en la máquina.' })
  if ((c.registros || []).some((r) => r === 'oci')) banderas.push({ id: 'contenedor', texto: 'Se distribuye como contenedor (Docker).' })
  if (c.estado && c.estado !== 'active') banderas.push({ id: 'deprecado', texto: `Estado en el registro: ${c.estado}.` })
  let compat = 10
  const malas = { servicio_externo: 3, credenciales: 1, python: 1, contenedor: 2, deprecado: 6 }
  for (const b of banderas) compat -= malas[b.id] ?? 0
  criterios.compatibilidad = { puntos: Math.max(0, compat), motivo: banderas.length ? banderas.map((b) => b.id).join(', ') : 'Servidor local por npm, sin señales en contra.' }
  return cerrar(criterios, lic, banderas, c.estado === 'deleted' ? 'Retirado del registro.' : null)
}

// ───────────────────────────── Plugins ─────────────────────────────

export function evaluarPlugin(c) {
  const criterios = {
    adopcion: c.estrellas == null
      ? { puntos: null, motivo: 'El directorio no publica instalaciones.' }
      : { puntos: escala(c.estrellas, [[0, 1], [50, 3], [300, 5], [1000, 7], [5000, 9], [20000, 10]]), motivo: `${c.estrellas} estrellas del repositorio` },
    actividad: { puntos: null, motivo: 'Sin fecha en el directorio.' },
    madurez: { puntos: null, motivo: 'Sin fecha en el directorio.' },
    seguridad: c.fijado
      ? { puntos: 6, motivo: 'Versión fijada a un commit concreto en el directorio oficial (lo que se instala no cambia por detrás). Sin auditoría pública.' }
      : { puntos: null, motivo: 'Sin versión fijada ni auditoría pública: revisar el repositorio.' },
  }
  const lic = licenciaDeHerramienta(c.licencia)
  criterios.licencia = { puntos: { si: 10, con_condiciones: 5, revisar: 2, incompatible: 0, no: 0 }[lic.comercial], motivo: `${c.licencia || 'no declarada en el directorio'} — ${lic.texto}` }
  const editor = editorDe(c.repositorio || '')
  const editorConNombre = editor.conocido ? editor : { ...editor, nombre: c.autor || editor.nombre }
  criterios.procedencia = procedencia(editorConNombre, true)
  const banderas = [{ id: 'paquete_completo', texto: 'Un plugin puede traer órdenes, ganchos (hooks) y servidores MCP: revisar cada pieza, no solo la descripción.' }]
  if (c.externo) banderas.push({ id: 'repositorio_externo', texto: 'El código vive en un repositorio externo al directorio oficial.' })
  criterios.compatibilidad = { puntos: c.externo ? 7 : 8, motivo: banderas.map((b) => b.id).join(', ') }
  return cerrar(criterios, lic, banderas)
}

// Evalúa un candidato de cualquier tipo con su función. Las librerías se
// evalúan con `evaluar()` de nucleo.mjs, que el motor le pasa.
export function evaluarPorTipo(c, hoy, entendida, evaluarLibreria) {
  if (c.tipo === 'skill') return evaluarSkill(c, hoy)
  if (c.tipo === 'mcp') return evaluarMcp(c, hoy)
  if (c.tipo === 'plugin') return evaluarPlugin(c)
  return evaluarLibreria(c, hoy, entendida)
}

// Cómo se instalaría A MANO. El buscador NUNCA instala: devuelve la orden para
// que una persona la revise, y la marca como manual.
export function instalacionManual(c) {
  const aviso = 'Orden manual: el buscador no instala nada. Leer el contenido antes de ejecutarla.'
  if (c.tipo === 'skill' && c.origen && c.skillId) return { orden: `npx skills add ${c.origen} --skill ${c.skillId}`, aviso }
  if (c.tipo === 'plugin' && c.nombre) return { orden: `/plugin install ${c.nombre}@claude-plugins-official`, aviso }
  if (c.tipo === 'mcp' && c.paqueteNpm) return { orden: `claude mcp add ${normalizar(c.nombre).replace(/[^a-z0-9-]+/g, '-')} -- npx -y ${c.paqueteNpm}`, aviso }
  if (c.tipo === 'mcp' && c.paquetePypi) return { orden: `claude mcp add ${normalizar(c.nombre).replace(/[^a-z0-9-]+/g, '-')} -- uvx ${c.paquetePypi}`, aviso }
  if (c.tipo === 'mcp' && c.urlRemota) return { orden: `claude mcp add --transport http ${normalizar(c.nombre).replace(/[^a-z0-9-]+/g, '-')} ${c.urlRemota}`, aviso }
  if (c.tipo === 'libreria' && c.paquete) return { orden: `npm install ${c.paquete}`, aviso: 'Para la APLICACIÓN: no se añade sin el diagnóstico de Entorno 3 y la autorización de Entorno 1 (docs/28).' }
  return null
}
