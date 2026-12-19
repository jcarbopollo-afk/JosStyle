// Buscador universal — ANÁLISIS DE package.json (Entorno 3). Funciones PURAS.
//
// Se LEE el package.json de un candidato JavaScript/TypeScript como texto: no
// se instala nada, no se ejecuta ningún script y no se resuelve ninguna
// dependencia. Lo que sale es lo que el archivo DECLARA y lo que se INFIERE de
// ello, cada cosa con su etiqueta.
//
// ⚠️ Compatibilidad tecnológica NO es integración real. Que un proyecto use
// React no quiere decir que se pueda meter en JosStyle: eso lo decide el
// diagnóstico de docs/28, y lo autoriza Entorno 1.

import { DEPENDENCIAS_DE_SERVIDOR } from './nucleo.mjs'

export const ESQUEMA_PAQUETE = 'josstyle.buscador.paquete/1'
export const MAX_PACKAGE_JSON = 512 * 1024

// Estados del análisis. Solo «analizado» trae datos; el resto dice por qué no.
export const ESTADOS_PAQUETE = {
  analizado: 'package.json leído y analizado',
  sin_package_json: 'El repositorio no tiene package.json en la raíz: el análisis técnico de JavaScript no es posible',
  no_aplica: 'No es un proyecto JavaScript/TypeScript: el análisis de package.json no aplica',
  inaccesible: 'No se pudo leer el repositorio o el archivo: el análisis técnico queda sin hacer',
  invalido: 'El package.json no es JSON válido: no se puede analizar',
  demasiado_grande: 'El package.json es demasiado grande para leerlo con seguridad',
}

// Lo que se reconoce en las dependencias. tipo: frontend, metaframework,
// build, servidor, escritorio, movil, estilos, datos, estado, pruebas, lenguaje.
const FRAMEWORKS = [
  ['react', 'React', 'frontend'], ['react-dom', 'React DOM', 'frontend'], ['preact', 'Preact', 'frontend'], ['vue', 'Vue', 'frontend'], ['svelte', 'Svelte', 'frontend'],
  ['solid-js', 'SolidJS', 'frontend'], ['@angular/core', 'Angular', 'frontend'], ['lit', 'Lit', 'frontend'],
  ['next', 'Next.js', 'metaframework'], ['nuxt', 'Nuxt', 'metaframework'], ['@remix-run/react', 'Remix', 'metaframework'], ['@sveltejs/kit', 'SvelteKit', 'metaframework'], ['astro', 'Astro', 'metaframework'], ['gatsby', 'Gatsby', 'metaframework'], ['@tanstack/react-start', 'TanStack Start', 'metaframework'],
  ['vite', 'Vite', 'build'], ['webpack', 'webpack', 'build'], ['parcel', 'Parcel', 'build'], ['esbuild', 'esbuild', 'build'], ['rollup', 'Rollup', 'build'], ['turbo', 'Turborepo', 'build'], ['nx', 'Nx', 'build'], ['lerna', 'Lerna', 'build'],
  ['express', 'Express', 'servidor'], ['fastify', 'Fastify', 'servidor'], ['koa', 'Koa', 'servidor'], ['@nestjs/core', 'NestJS', 'servidor'], ['hono', 'Hono', 'servidor'], ['@hapi/hapi', 'hapi', 'servidor'], ['socket.io', 'Socket.IO', 'servidor'],
  ['electron', 'Electron', 'escritorio'], ['@tauri-apps/api', 'Tauri', 'escritorio'],
  ['react-native', 'React Native', 'movil'], ['expo', 'Expo', 'movil'], ['@capacitor/core', 'Capacitor', 'movil'], ['@ionic/react', 'Ionic', 'movil'],
  ['tailwindcss', 'Tailwind CSS', 'estilos'], ['styled-components', 'styled-components', 'estilos'], ['@emotion/react', 'Emotion', 'estilos'], ['@mui/material', 'Material UI', 'estilos'], ['@chakra-ui/react', 'Chakra UI', 'estilos'], ['antd', 'Ant Design', 'estilos'], ['bootstrap', 'Bootstrap', 'estilos'],
  ['@supabase/supabase-js', 'Supabase', 'datos'], ['firebase', 'Firebase', 'datos'], ['prisma', 'Prisma', 'datos'], ['@prisma/client', 'Prisma', 'datos'], ['drizzle-orm', 'Drizzle', 'datos'], ['mongoose', 'Mongoose (MongoDB)', 'datos'], ['dexie', 'Dexie (IndexedDB)', 'datos'], ['pouchdb', 'PouchDB', 'datos'], ['rxdb', 'RxDB', 'datos'], ['@tanstack/react-query', 'TanStack Query', 'datos'],
  ['redux', 'Redux', 'estado'], ['@reduxjs/toolkit', 'Redux Toolkit', 'estado'], ['zustand', 'Zustand', 'estado'], ['mobx', 'MobX', 'estado'], ['jotai', 'Jotai', 'estado'],
  ['jest', 'Jest', 'pruebas'], ['vitest', 'Vitest', 'pruebas'], ['@playwright/test', 'Playwright', 'pruebas'], ['playwright', 'Playwright', 'pruebas'], ['cypress', 'Cypress', 'pruebas'], ['mocha', 'Mocha', 'pruebas'],
  ['typescript', 'TypeScript', 'lenguaje'],
]

// SDK de servicios de terceros. coste es una INFERENCIA sobre el servicio, no
// un precio: «de pago por uso», «gratis con límites», «autoalojable»…
const SERVICIOS = [
  [/^openai$/, 'OpenAI', 'IA generativa', 'de pago por uso', 'DA-09: JosStyle no llama a modelos generativos desde la app'],
  [/^@anthropic-ai\//, 'Anthropic', 'IA generativa', 'de pago por uso', 'DA-09: JosStyle no llama a modelos generativos desde la app'],
  [/^@google\/(generative-ai|genai)$/, 'Google Gemini', 'IA generativa', 'gratis con límites, después de pago', 'DA-09'],
  [/^(langchain|@langchain\/)/, 'LangChain (llama a modelos de terceros)', 'IA generativa', 'depende del modelo que use', 'DA-09'],
  [/^(ai|@ai-sdk\/)/, 'Vercel AI SDK (llama a modelos de terceros)', 'IA generativa', 'depende del modelo que use', 'DA-09'],
  [/^(replicate|@huggingface\/inference|cohere-ai|@mistralai\/)/, 'API de modelos', 'IA generativa', 'de pago por uso', 'DA-09'],
  [/^(stripe|@stripe\/)/, 'Stripe', 'pagos', 'comisión por cobro', null],
  [/^(@paypal\/|paypal-)/, 'PayPal', 'pagos', 'comisión por cobro', null],
  [/^firebase(-admin)?$/, 'Firebase (Google)', 'base de datos y cuentas', 'gratis con límites, después de pago', 'JosStyle ya usa Supabase'],
  [/^@aws-sdk\//, 'Amazon Web Services', 'nube', 'de pago por uso', null],
  [/^@google-cloud\//, 'Google Cloud', 'nube', 'de pago por uso', null],
  [/^@azure\//, 'Microsoft Azure', 'nube', 'de pago por uso', null],
  [/^twilio$/, 'Twilio', 'SMS y llamadas', 'de pago por uso', null],
  [/^(@sendgrid\/|resend$|postmark$|mailgun)/, 'Envío de correo', 'correo', 'gratis con límites, después de pago', null],
  [/^nodemailer$/, 'SMTP (servidor de correo propio o de terceros)', 'correo', 'depende del proveedor SMTP', null],
  [/^(pusher|pusher-js|ably)$/, 'Tiempo real gestionado', 'tiempo real', 'gratis con límites, después de pago', null],
  [/^(algoliasearch|@algolia\/)/, 'Algolia', 'búsqueda', 'gratis con límites, después de pago', null],
  [/^(@clerk\/|@auth0\/|auth0$|@kinde)/, 'Cuentas gestionadas', 'autenticación', 'gratis con límites, después de pago', 'JosStyle ya usa Supabase Auth'],
  [/^(mapbox-gl|@mapbox\/|@googlemaps\/|@react-google-maps\/)/, 'Mapas de terceros', 'mapas', 'gratis con límites, después de pago', null],
  [/^(@sentry\/|posthog-js|mixpanel|@amplitude\/|@segment\/)/, 'Analítica o errores', 'analítica', 'gratis con límites, después de pago', 'datos de uso salen a un tercero'],
  [/^(@vercel\/(kv|postgres|blob|edge-config))$/, 'Almacenamiento de Vercel', 'nube', 'gratis con límites, después de pago', null],
  [/^(@upstash\/|@planetscale\/|@neondatabase\/)/, 'Base de datos gestionada', 'base de datos', 'gratis con límites, después de pago', null],
  [/^(cloudinary|@uploadthing\/|uploadthing)$/, 'Archivos gestionados', 'archivos', 'gratis con límites, después de pago', null],
]

// Lo que JosStyle prohíbe o ya resuelve con otra pieza: aparecer es un choque.
const CHOQUES_JOSSTYLE = [
  [/^(framer-motion|motion|gsap|react-spring|@react-spring\/web|animejs|popmotion)$/, 'librería de animación', 'El Motion System de JosStyle prohíbe librerías de animación (F0): el movimiento vive en index.css y motion.js.'],
  [/^(chart\.js|react-chartjs-2|apexcharts|react-apexcharts|echarts|echarts-for-react|nivo|@nivo\/|victory|highcharts)/, 'otra librería de gráficas', 'JosStyle usa Recharts: dos librerías de gráficas para lo mismo.'],
  [/^(react-icons|@heroicons\/react|@fortawesome\/|@mui\/icons-material|@tabler\/icons-react|phosphor-react)/, 'otro juego de iconos', 'JosStyle usa lucide-react.'],
  [/^(react-router|react-router-dom|@tanstack\/react-router|wouter)$/, 'un enrutador', 'JosStyle navega con estado de React (pila propia), sin rutas.'],
  [/^(styled-components|@emotion\/react|@emotion\/styled|sass|node-sass|less)$/, 'otro sistema de estilos', 'JosStyle usa Tailwind y tokens.js (un solo sistema de tokens).'],
  [/^(moment|dayjs|date-fns|luxon)$/, 'una librería de fechas', 'JosStyle trabaja las fechas en local con sus ayudantes (helpers.js): revisar antes de sumar otra.'],
]

// Versiones mayores de JosStyle (de su package.json; si no se da, éstas).
export const STACK_JOSSTYLE_POR_DEFECTO = { react: '^18.3.1', 'react-dom': '^18.3.1', vite: '^5.3.1', tailwindcss: '^3.4.4', '@supabase/supabase-js': '^2.45.0', node: '22' }

// Scripts que npm ejecuta SOLO por instalar: son los peligrosos de verdad.
const SCRIPTS_DE_INSTALACION = ['preinstall', 'install', 'postinstall', 'prepare', 'prepublish', 'preprepare', 'postprepare']
const PATRONES_SOSPECHOSOS = [
  [/\b(curl|wget)\b[^|]*\|\s*(sh|bash|node)\b/, 'descarga algo de internet y lo ejecuta'],
  [/\bnode\s+-e\b|\beval\b/, 'ejecuta código escrito dentro del propio script'],
  [/\b(powershell|cmd\s*\/c)\b/i, 'llama a la consola de Windows'],
  [/\brm\s+-rf\s+[~/]/, 'borra carpetas fuera del proyecto'],
  [/\bchmod\s+\+x\b|\bsudo\b/, 'cambia permisos o pide superusuario'],
  // Una dirección de internet solo preocupa en un script que corre al instalar.
  [/https?:\/\//, 'contacta con una dirección de internet', 'soloAlInstalar'],
  [/\bbase64\b/, 'decodifica contenido en base64'],
]

// Paquetes que avisan de mantenimiento flojo (obsoletos o retirados).
const OBSOLETOS = {
  request: 'retirado desde 2020', 'node-sass': 'retirado: usar sass', tslint: 'retirado: usar ESLint', 'babel-eslint': 'retirado', 'react-scripts': 'Create React App ya no se mantiene',
  moment: 'en modo mantenimiento', 'core-js@2': 'versión antigua', bower: 'retirado', gulp: 'poco mantenido', 'left-pad': 'retirado',
}

// Gestores de paquetes por archivo de bloqueo.
export const LOCKFILES = { 'package-lock.json': 'npm', 'npm-shrinkwrap.json': 'npm', 'yarn.lock': 'Yarn', 'pnpm-lock.yaml': 'pnpm', 'bun.lockb': 'Bun', 'bun.lock': 'Bun', 'deno.lock': 'Deno' }

const LENGUAJES_JS = ['javascript', 'typescript', 'vue', 'svelte', 'astro', 'html', 'css', 'mdx']

// Versión mayor de un rango semver declarado («^18.3.1» → 18, «~5» → 5,
// «latest», «workspace:*» o un enlace git → null: no se sabe).
export function mayorDe(rango) {
  const r = String(rango || '').trim()
  if (!r || /^(latest|next|\*|x|workspace:|link:|file:|git|github:|http)/i.test(r)) return null
  const m = r.match(/(\d+)(?:\.(\d+|x|\*))?/)
  if (!m) return null
  const n = Number(m[1])
  // «0.x»: en semver, la menor manda.
  return n === 0 && m[2] && /^\d+$/.test(m[2]) ? `0.${m[2]}` : String(n)
}

// ¿Es un proyecto JavaScript? Por su lenguaje principal (si se sabe).
export function esProyectoJs(lenguaje) {
  if (!lenguaje) return null
  return LENGUAJES_JS.includes(String(lenguaje).toLowerCase())
}

export function sinAnalisis(estado, extra = {}) {
  return { esquema: ESQUEMA_PAQUETE, estado, aplicable: false, texto: ESTADOS_PAQUETE[estado], ...extra }
}

// Analiza el TEXTO de un package.json. Opciones:
//   lockfiles   nombres de archivos de bloqueo vistos en el repositorio (o null
//               si no se sabe; [] si se sabe que no hay ninguno)
//   josstyle    el package.json de JosStyle (objeto), para comparar versiones
//   ruta        de dónde salió (para citarlo)
export function analizarPaquete(texto, { lockfiles = null, josstyle = null, ruta = 'package.json', otrosManifiestos = null, lenguaje = null } = {}) {
  if (texto == null) return sinAnalisis('sin_package_json')
  if (String(texto).length > MAX_PACKAGE_JSON) return sinAnalisis('demasiado_grande')
  let p
  try { p = JSON.parse(texto) } catch (e) { return sinAnalisis('invalido', { error: String(e.message).slice(0, 160) }) }
  if (!p || typeof p !== 'object' || Array.isArray(p)) return sinAnalisis('invalido', { error: 'no es un objeto' })

  const obj = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {})
  const deps = obj(p.dependencies)
  const dev = obj(p.devDependencies)
  const peer = obj(p.peerDependencies)
  const opt = obj(p.optionalDependencies)
  const todas = { ...opt, ...peer, ...dev, ...deps }
  const nombres = Object.keys(todas)
  const texto80 = (v) => String(v ?? '').slice(0, 300)

  // ── Lo que declara ──
  const scripts = Object.entries(obj(p.scripts)).slice(0, 60).map(([nombre, orden]) => {
    const o = texto80(orden)
    const alInstalar = SCRIPTS_DE_INSTALACION.includes(nombre)
    const sospechas = PATRONES_SOSPECHOSOS.filter(([re, , solo]) => re.test(o) && (!solo || alInstalar)).map(([, t]) => t)
    return { nombre: texto80(nombre).slice(0, 60), orden: o, alInstalar, sospechas }
  })
  const motores = Object.fromEntries(Object.entries(obj(p.engines)).map(([k, v]) => [texto80(k).slice(0, 30), texto80(v).slice(0, 60)]))
  const workspaces = Array.isArray(p.workspaces) ? p.workspaces : Array.isArray(p.workspaces?.packages) ? p.workspaces.packages : null
  const gestorDeclarado = typeof p.packageManager === 'string' ? p.packageManager.slice(0, 60) : null

  // ── Lo que se infiere ──
  const frameworks = []
  for (const [pkg, nombre, tipo] of FRAMEWORKS) {
    if (todas[pkg] && !frameworks.some((f) => f.nombre === nombre)) frameworks.push({ nombre, paquete: pkg, tipo, version: texto80(todas[pkg]).slice(0, 40), mayor: mayorDe(todas[pkg]), enProduccion: pkg in deps })
  }
  const servicios = []
  for (const n of nombres) {
    for (const [re, servicio, tipo, coste, nota] of SERVICIOS) {
      if (re.test(n) && !servicios.some((s) => s.servicio === servicio)) servicios.push({ servicio, tipo, coste, nota, paquete: n })
    }
  }
  const choques = []
  for (const n of nombres) for (const [re, que, motivo] of CHOQUES_JOSSTYLE) if (re.test(n) && !choques.some((c) => c.paquete === n)) choques.push({ paquete: n, que, motivo })
  const prod = Object.keys(deps)
  // Servidor y módulos nativos solo cuentan en producción: en desarrollo suelen ser herramientas de construcción.
  const deServidor = prod.filter((n) => DEPENDENCIAS_DE_SERVIDOR.includes(n) || ['express', 'fastify', 'koa', '@nestjs/core', 'hono', 'pg', 'mysql2', 'mongodb', 'mongoose', 'redis', 'ioredis', 'bullmq'].includes(n))
  const nativos = prod.filter((n) => ['node-gyp', 'sharp', 'canvas', 'better-sqlite3', 'sqlite3', 'bcrypt', 'node-pty', 'robotjs', 'serialport', '@tensorflow/tfjs-node', 'onnxruntime-node', 'koffi', 'ffi-napi', 'node-hid', 'usb'].includes(n))
  const obsoletos = nombres.filter((n) => OBSOLETOS[n]).map((n) => ({ paquete: n, motivo: OBSOLETOS[n] }))

  // Gestor de paquetes: lo declarado manda; si no, el archivo de bloqueo.
  const locks = Array.isArray(lockfiles) ? lockfiles.filter((l) => LOCKFILES[l]) : null
  const gestores = locks ? [...new Set(locks.map((l) => LOCKFILES[l]))] : []
  const gestor = gestorDeclarado
    ? { nombre: gestorDeclarado.split('@')[0], procedencia: 'declarado', texto: `packageManager: ${gestorDeclarado}` }
    : gestores.length === 1 ? { nombre: gestores[0], procedencia: 'comprobado', texto: `archivo de bloqueo ${locks.join(', ')}` }
    : gestores.length > 1 ? { nombre: gestores.join(' + '), procedencia: 'comprobado', texto: `varios archivos de bloqueo (${locks.join(', ')}): no se sabe cuál usan` }
    : { nombre: null, procedencia: locks ? 'comprobado' : 'desconocido', texto: locks ? 'sin archivo de bloqueo: las versiones instaladas pueden cambiar de un día a otro' : 'no se sabe si hay archivo de bloqueo' }

  const compat = compatibilidadConJosStyle({ frameworks, motores, deServidor, nativos, choques, servicios, workspaces, josstyle, tieneTodas: todas, lenguaje })
  const señales = señalesDeMantenimiento({ p, deps, dev, scripts, obsoletos, workspaces, locks, frameworks })

  return {
    esquema: ESQUEMA_PAQUETE,
    estado: 'analizado',
    aplicable: true,
    texto: ESTADOS_PAQUETE.analizado,
    ruta,
    identidad: { nombre: typeof p.name === 'string' ? p.name.slice(0, 120) : null, version: typeof p.version === 'string' ? p.version.slice(0, 40) : null, privado: p.private === true, tipoModulo: p.type === 'module' ? 'ESM' : 'CommonJS (por defecto)', licenciaDeclarada: typeof p.license === 'string' ? p.license.slice(0, 60) : null, procedencia: 'declarado' },
    dependencias: {
      procedencia: 'declarado',
      produccion: Object.keys(deps).length, desarrollo: Object.keys(dev).length, pares: Object.keys(peer).length, opcionales: Object.keys(opt).length,
      lista: { produccion: lista(deps), desarrollo: lista(dev), pares: lista(peer) },
    },
    frameworks: { procedencia: 'inferido', lista: frameworks },
    scripts: { procedencia: 'declarado', aviso: 'Se enseñan para LEERLOS: ninguno se ejecuta desde aquí.', lista: scripts, alInstalar: scripts.filter((s) => s.alInstalar).map((s) => s.nombre), sospechosos: scripts.filter((s) => s.sospechas.length) },
    requisitos: { procedencia: 'declarado', motores, gestorDeclarado, workspaces: workspaces ? workspaces.slice(0, 20).map((w) => texto80(w).slice(0, 80)) : null, monorepo: !!workspaces || (Array.isArray(otrosManifiestos) && otrosManifiestos.length > 1) },
    gestor,
    lockfiles: locks,
    servicios: { procedencia: 'inferido', aviso: 'Inferido por el nombre de los SDK. El coste es orientativo y no es un precio: hay que mirarlo en cada servicio.', lista: servicios },
    choques: { procedencia: 'inferido', lista: choques, deServidor, nativos },
    compatibilidad: compat,
    señales,
  }
}

function lista(o) {
  return Object.entries(o).slice(0, 80).map(([n, v]) => ({ nombre: String(n).slice(0, 100), version: String(v ?? '').slice(0, 60) }))
}

// Compara con JosStyle. Devuelve el nivel (encaja_en_tecnologia, con_diferencias,
// tecnologia_distinta) con sus motivos, y SIEMPRE el recordatorio de que esto
// no es una integración.
export function compatibilidadConJosStyle({ frameworks, motores, deServidor, nativos, choques, servicios, workspaces, josstyle, tieneTodas, lenguaje = null }) {
  const ref = { ...STACK_JOSSTYLE_POR_DEFECTO, ...(josstyle ? { ...josstyle.dependencies, ...josstyle.devDependencies } : {}) }
  const favor = []
  const contra = []
  const nombresFw = frameworks.map((f) => f.paquete)
  const comparar = (pkg, nombre) => {
    if (!tieneTodas[pkg]) return
    const suya = mayorDe(tieneTodas[pkg])
    const nuestra = mayorDe(ref[pkg])
    if (!suya || !nuestra) favor.push(`usa ${nombre} (versión no comparable: ${tieneTodas[pkg]})`)
    else if (suya === nuestra) favor.push(`usa ${nombre} ${suya}, la misma versión mayor que JosStyle`)
    else contra.push(`usa ${nombre} ${suya} y JosStyle ${nuestra}: versión mayor distinta, habría que adaptar`)
  }
  comparar('react', 'React')
  comparar('vite', 'Vite')
  comparar('tailwindcss', 'Tailwind CSS')
  comparar('@supabase/supabase-js', 'Supabase')
  const distintos = frameworks.filter((f) => ['vue', 'svelte', 'solid-js', '@angular/core', 'lit', 'preact'].includes(f.paquete))
  if (distintos.length) contra.push(`está hecho con ${distintos.map((f) => f.nombre).join(', ')}, no con React`)
  const meta = frameworks.filter((f) => f.tipo === 'metaframework')
  if (meta.length) contra.push(`depende de ${meta.map((f) => f.nombre).join(', ')}; JosStyle es Vite sin metaframework: no se incorpora tal cual`)
  if (frameworks.some((f) => ['webpack', 'parcel'].includes(f.paquete)) && !nombresFw.includes('vite')) contra.push('se construye con otro empaquetador (no Vite)')
  if (frameworks.some((f) => ['escritorio', 'movil'].includes(f.tipo))) contra.push(`es una aplicación de ${frameworks.filter((f) => ['escritorio', 'movil'].includes(f.tipo)).map((f) => f.nombre).join(', ')}, no una web`)
  if (deServidor.length) contra.push(`necesita un servidor propio (${deServidor.slice(0, 5).join(', ')}): JosStyle no tiene más servidor que una función de Vercel`)
  if (nativos.length) contra.push(`trae módulos nativos (${nativos.join(', ')}) que no funcionan en el navegador`)
  for (const c of choques) contra.push(`${c.paquete}: ${c.motivo}`)
  if (servicios.some((s) => s.tipo === 'IA generativa')) contra.push('llama a modelos de IA generativa: choca con DA-09 dentro de la app')
  if (workspaces) contra.push('es un monorepo: habría que localizar el paquete concreto que interesa')
  const nodeDeclarado = motores.node
  if (nodeDeclarado) {
    const n = mayorDe(nodeDeclarado)
    const nuestra = Number(mayorDe(ref.node) || 22)
    if (n && Number(n) > nuestra) contra.push(`pide Node ${nodeDeclarado} y el entorno usa Node ${nuestra}`)
    else favor.push(`pide Node ${nodeDeclarado}`)
  }
  const esApp = frameworks.some((f) => ['escritorio', 'movil'].includes(f.tipo))
  // Si el proyecto está escrito en otro lenguaje, su package.json es solo una
  // parte (la interfaz, los estilos): no describe el proyecto.
  const otroLenguaje = esProyectoJs(lenguaje) === false
  if (otroLenguaje) contra.push(`su lenguaje principal es ${lenguaje}: el package.json solo cubre una parte del proyecto`)
  const raizMuda = !!workspaces && !frameworks.some((f) => ['frontend', 'metaframework', 'servidor', 'escritorio', 'movil'].includes(f.tipo))
  if (raizMuda) contra.push('la raíz del monorepo no declara la tecnología de la interfaz: hay que mirar el package.json de cada paquete')
  else if (!tieneTodas.react && !distintos.length && !meta.length && !deServidor.length && !nativos.length && !esApp && !otroLenguaje) favor.push('no depende de ningún framework de interfaz: podría ser una biblioteca reutilizable')
  const nivel = otroLenguaje || distintos.length || meta.length || deServidor.length || nativos.length || frameworks.some((f) => ['escritorio', 'movil'].includes(f.tipo))
    ? 'tecnologia_distinta'
    : raizMuda ? 'raiz_sin_tecnologia'
    : contra.length ? 'con_diferencias' : 'encaja_en_tecnologia'
  const TEXTO = { encaja_en_tecnologia: 'Su tecnología declarada encaja con la de JosStyle', con_diferencias: 'Comparte tecnología con JosStyle, con diferencias que habría que resolver', tecnologia_distinta: 'Su tecnología es distinta de la de JosStyle', raiz_sin_tecnologia: 'No se sabe: la raíz del monorepo no declara su tecnología' }
  return {
    procedencia: 'inferido', nivel, texto: TEXTO[nivel], favor, contra,
    aviso: 'Compatibilidad tecnológica no es integración real: que use React no quiere decir que se pueda incorporar. Eso lo decide el diagnóstico de docs/28 y lo autoriza Entorno 1.',
  }
}

// Señales de mantenimiento, complejidad y riesgo que salen del archivo.
function señalesDeMantenimiento({ p, deps, dev, scripts, obsoletos, workspaces, locks, frameworks }) {
  const out = []
  const total = Object.keys(deps).length + Object.keys(dev).length
  if (total > 80) out.push({ id: 'muchas_dependencias', tipo: 'complejidad', texto: `${total} dependencias declaradas: superficie grande que mantener y auditar.` })
  else if (total <= 10) out.push({ id: 'pocas_dependencias', tipo: 'complejidad', texto: `${total} dependencias declaradas: superficie pequeña.` })
  const alInstalar = scripts.filter((s) => s.alInstalar)
  if (alInstalar.length) out.push({ id: 'scripts_al_instalar', tipo: 'riesgo', texto: `Ejecuta scripts al instalar (${alInstalar.map((s) => s.nombre).join(', ')}): en una prueba aislada, instalar siempre con --ignore-scripts (docs/28).` })
  const sosp = scripts.filter((s) => s.sospechas.length)
  if (sosp.length) out.push({ id: 'scripts_sospechosos', tipo: 'riesgo', texto: `Scripts que conviene leer con cuidado: ${sosp.map((s) => `${s.nombre} (${s.sospechas.join(', ')})`).join('; ')}.` })
  if (obsoletos.length) out.push({ id: 'dependencias_obsoletas', tipo: 'mantenimiento', texto: `Dependencias obsoletas: ${obsoletos.map((o) => `${o.paquete} (${o.motivo})`).join(', ')}.` })
  const nombres = scripts.map((s) => s.nombre)
  if (nombres.some((n) => /^test/.test(n)) || frameworks.some((f) => f.tipo === 'pruebas')) out.push({ id: 'tiene_pruebas', tipo: 'mantenimiento', texto: 'Declara pruebas (script o herramienta de test). No se han ejecutado.' })
  else out.push({ id: 'sin_pruebas_declaradas', tipo: 'mantenimiento', texto: 'No declara pruebas en package.json.' })
  if (nombres.some((n) => /lint/.test(n))) out.push({ id: 'tiene_lint', tipo: 'mantenimiento', texto: 'Declara un linter.' })
  if (workspaces) out.push({ id: 'monorepo', tipo: 'complejidad', texto: `Monorepo con ${workspaces.length} patrones de paquetes.` })
  if (Array.isArray(locks) && locks.length === 0) out.push({ id: 'sin_lockfile', tipo: 'riesgo', texto: 'No se ha encontrado archivo de bloqueo en la raíz: las versiones instaladas no serían reproducibles.' })
  if (Object.values({ ...deps, ...dev }).some((v) => /^(git|github:|https?:)/.test(String(v)))) out.push({ id: 'dependencias_por_url', tipo: 'riesgo', texto: 'Alguna dependencia apunta a git o a una URL, no al registro de npm.' })
  if (Object.values({ ...deps, ...dev }).some((v) => /^(\*|latest)$/.test(String(v).trim()))) out.push({ id: 'versiones_sin_fijar', tipo: 'riesgo', texto: 'Alguna dependencia acepta cualquier versión («*» o «latest»).' })
  if (p.private === true) out.push({ id: 'privado', tipo: 'informacion', texto: 'Marcado como privado: no se publica en npm (normal en una aplicación).' })
  return out
}

// Resumen de una línea para tablas.
export function resumenPaquete(a) {
  if (!a) return 'sin analizar'
  if (a.estado !== 'analizado') return a.texto
  const fw = a.frameworks.lista.filter((f) => ['frontend', 'metaframework', 'servidor', 'escritorio', 'movil'].includes(f.tipo)).map((f) => `${f.nombre}${f.mayor ? ` ${f.mayor}` : ''}`)
  return `${fw.join(', ') || 'sin framework de interfaz'} · ${a.dependencias.produccion} deps + ${a.dependencias.desarrollo} dev · ${a.compatibilidad.texto}`
}
