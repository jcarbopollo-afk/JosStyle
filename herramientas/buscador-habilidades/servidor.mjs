#!/usr/bin/env node
// Buscador universal — MODO VISUAL (Entorno 3).
//
//   NODE_USE_ENV_PROXY=1 node herramientas/buscador-habilidades/servidor.mjs   → http://127.0.0.1:5288
//
// Un servidor local mínimo, sin dependencias, que sirve la interfaz de `ui/` y
// la API que la alimenta. La API devuelve EXACTAMENTE lo mismo que
// `buscar.mjs --json` (el motor es uno): la interfaz no puntúa ni filtra nada.
//
// 🔒 Solo escucha en 127.0.0.1, solo admite GET y no tiene ninguna ruta que
// escriba, instale o ejecute nada. Ver una skill (/api/skill) la LEE de
// skills.sh y la devuelve como datos: no se copia a ninguna carpeta de skills.
// Las descripciones que llegan de los catálogos son texto de terceros: la página las pinta con `textContent`,
// nunca como HTML, y la política de contenido no deja cargar nada de fuera.

import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buscarUniversal, verSkill, verProyecto, compararProyectos, ESQUEMA, FUENTES_POR_DEFECTO } from './motor.mjs'
import { TIPOS, IDS_TIPOS } from './tipos.mjs'
import { CAPACIDADES, catalogoPorCategoria } from './capacidades.mjs'

const AQUI = dirname(fileURLToPath(import.meta.url))
const CABECERAS = {
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'no-referrer',
  'content-security-policy': "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
}
const ESTATICOS = { '/': ['index.html', 'text/html; charset=utf-8'], '/app.js': ['app.js', 'text/javascript; charset=utf-8'] }

const leerRegistroDisco = async () => {
  try { return JSON.parse(await readFile(join(AQUI, 'registro.json'), 'utf8')) } catch { return { version: 1, soluciones: {}, investigaciones: [] } }
}

export function crearServidor({ fuentes = FUENTES_POR_DEFECTO, leerRegistro = leerRegistroDisco, hoy = () => new Date() } = {}) {
  return createServer(async (req, res) => {
    const enviar = (estado, tipo, cuerpo) => { res.writeHead(estado, { 'content-type': tipo, ...CABECERAS }); res.end(cuerpo) }
    const json = (estado, datos) => enviar(estado, 'application/json; charset=utf-8', JSON.stringify(datos))
    try {
      if (req.method !== 'GET') return json(405, { error: 'Solo lectura: este servidor no admite más que GET.' })
      const url = new URL(req.url, 'http://127.0.0.1')
      if (ESTATICOS[url.pathname]) {
        const [archivo, tipo] = ESTATICOS[url.pathname]
        return enviar(200, tipo, await readFile(join(AQUI, 'ui', archivo)))
      }
      if (url.pathname === '/api/tipos') return json(200, { esquema: ESQUEMA, tipos: TIPOS })
      if (url.pathname === '/api/fuentes') return json(200, { fuentes: fuentes.FUENTES_CATALOGO || [] })
      // El catálogo de capacidades y las que faltan (solo lectura: quien apunta
      // las que faltan es la CLI, no este servidor).
      if (url.pathname === '/api/capacidades') {
        let pendientes = []
        try { pendientes = JSON.parse(await readFile(join(AQUI, 'capacidades-pendientes.json'), 'utf8')).pendientes || [] } catch { /* aún no hay ninguna */ }
        return json(200, { categorias: catalogoPorCategoria(), total: CAPACIDADES.length, pendientes })
      }
      // Una skill entera como DATOS, sin instalarla (ver motor.mjs → verSkill).
      if (url.pathname === '/api/skill') {
        const id = (url.searchParams.get('id') || '').slice(0, 300)
        try {
          return json(200, await verSkill({ id, fuentes, hoy: hoy() }))
        } catch (e) {
          return json(/Identificador no válido/.test(e.message) ? 400 : 502, { error: e.message })
        }
      }
      // Ficha de un proyecto y comparación: datos, sin clonar ni instalar nada.
      if (url.pathname === '/api/proyecto') {
        const id = (url.searchParams.get('id') || '').slice(0, 300)
        const para = (url.searchParams.get('para') || '').slice(0, 300)
        try { return json(200, await verProyecto({ id, para, fuentes, hoy: hoy() })) } catch (e) { return json(/no válido/.test(e.message) ? 400 : /No se encontró/.test(e.message) ? 404 : 502, { error: e.message }) }
      }
      if (url.pathname === '/api/comparar') {
        const ids = (url.searchParams.get('ids') || '').split(',').map((x) => x.trim()).filter(Boolean).slice(0, 8)
        const para = (url.searchParams.get('para') || '').slice(0, 300)
        try { return json(200, await compararProyectos({ ids, para, fuentes, hoy: hoy() })) } catch (e) { return json(400, { error: e.message }) }
      }
      if (url.pathname === '/api/registro') {
        const r = await leerRegistro()
        return json(200, { investigaciones: r.investigaciones, soluciones: Object.values(r.soluciones) })
      }
      if (url.pathname === '/api/buscar') {
        const necesidad = (url.searchParams.get('q') || '').slice(0, 300)
        const tipos = (url.searchParams.get('tipos') || IDS_TIPOS.join(',')).split(',').filter((t) => IDS_TIPOS.includes(t))
        const limite = Math.min(10, Math.max(1, Number(url.searchParams.get('limite')) || 5))
        if (!necesidad.trim()) return json(400, { error: 'Escribe qué necesitas.' })
        if (!tipos.length) return json(400, { error: `Tipos válidos: ${IDS_TIPOS.join(', ')}` })
        const editor = (url.searchParams.get('editor') || '').trim().slice(0, 39) || null
        if (editor && !/^[a-z0-9](?:[a-z0-9-]{0,38})$/i.test(editor)) return json(400, { error: 'Editor no válido: un usuario u organización de GitHub.' })
        const r = await buscarUniversal({ necesidad, tipos, limite, registro: await leerRegistro(), fuentes, hoy: hoy(), modo: 'visual', sinGithub: url.searchParams.get('github') === '0', editor })
        return json(200, r)
      }
      return json(404, { error: 'No existe.' })
    } catch (e) {
      return json(500, { error: e.message })
    }
  })
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const puerto = Number(process.env.PUERTO_BUSCADOR) || 5288
  crearServidor().listen(puerto, '127.0.0.1', () => console.log(`Buscador universal en http://127.0.0.1:${puerto} (solo este equipo, solo lectura)`))
}
