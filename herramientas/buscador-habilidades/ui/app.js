// Buscador universal — interfaz visual. Solo PINTA lo que devuelve /api/buscar
// (esquema josstyle.buscador/1): no puntúa, no filtra y no reordena.
// Todo el texto de los catálogos se escribe con textContent (es de terceros).

const $ = (sel) => document.querySelector(sel)
const el = (tag, props = {}, ...hijos) => {
  const n = document.createElement(tag)
  for (const [k, v] of Object.entries(props)) {
    if (k === 'class') n.className = v
    else if (k === 'text') n.textContent = v
    else n.setAttribute(k, v)
  }
  for (const h of hijos) if (h) n.append(h)
  return n
}
// Solo enlaces http(s): una URL de un catálogo podría ser «javascript:…».
const enlace = (url, texto) => /^https?:\/\//i.test(url || '')
  ? el('a', { href: url, target: '_blank', rel: 'noopener noreferrer', text: texto })
  : el('span', { text: texto })

const NIVEL_MALO = new Set(['exfiltracion', 'destructiva', 'servicio_externo', 'deprecado', 'sin_skill_md'])

async function cargarTipos() {
  const { tipos } = await (await fetch('/api/tipos')).json()
  const caja = $('#tipos')
  for (const [id, t] of Object.entries(tipos)) {
    const c = el('input', { type: 'checkbox', name: 'tipo', value: id })
    c.checked = true
    caja.append(el('label', { class: 'tipo', title: t.para }, c, el('span', { text: t.nombre })))
  }
  return tipos
}

function tarjeta(x) {
  const e = x.evaluacion
  const t = el('article', { class: `tarjeta${e.bloqueado ? ' bloqueada' : ''}` })
  t.append(el('div', { class: 'cab' },
    enlace(x.url, x.nombre),
    el('span', { class: 'nota', text: e.bloqueado ? '⛔ bloqueado' : `${e.total ?? '—'}/10` })))
  t.append(el('div', { class: 'meta', text: `${x.editor.conocido ? '✓ ' : ''}${x.editor.nombre} · relevancia ${x.relevancia} · licencia: ${e.licencia.comercial}${x.datos.instalaciones != null ? ` · ${x.datos.instalaciones} instalaciones` : ''}${x.datos.estrellas != null ? ` · ${x.datos.estrellas} ★` : ''}` }))
  if (x.descripcion) t.append(el('p', { class: 'desc', text: x.descripcion }))
  if (x.ajuste) {
    const ok = x.ajuste.veredicto === 'resuelve'
    t.append(el('div', { class: 'chips' },
      el('span', { class: `chip ${ok ? 'bien' : 'aviso'}`, text: `${x.ajuste.texto} · ${x.ajuste.nota}/10` }),
      x.ajuste.confianza === 'baja' ? el('span', { class: 'chip malo', title: 'No hay una capacidad del catálogo para esta petición: solo coincidencias de palabras.', text: 'poco fiable (provisional)' }) : null,
      el('span', { class: 'chip', text: x.claseNombre }),
      ...(x.stack || []).slice(0, 5).map((s) => el('span', { class: 'chip', text: s }))))
    for (const cap of x.ajuste.capacidades) for (const ci of cap.citas.slice(0, 1)) t.append(el('blockquote', { class: 'cita', text: ci.texto }))
  }
  if (e.bloqueado) t.append(el('p', { class: 'chip malo', text: e.motivoBloqueo }))
  if (e.banderas.length) {
    const chips = el('div', { class: 'chips' })
    for (const b of e.banderas) chips.append(el('span', { class: `chip ${NIVEL_MALO.has(b.id) ? 'malo' : 'aviso'}`, title: b.texto, text: b.id.replace(/_/g, ' ') }))
    t.append(chips)
  }
  const det = el('details', {}, el('summary', { text: 'Por qué esta nota' }))
  const ul = el('ul', { class: 'criterios' })
  for (const [k, v] of Object.entries(e.criterios)) ul.append(el('li', { text: `${k}: ${v.puntos ?? '—'}/10 — ${v.motivo}` }))
  for (const b of e.banderas) ul.append(el('li', { text: `⚠️ ${b.texto}` }))
  det.append(ul)
  if (x.instalacion) det.append(el('p', { class: 'meta', text: 'Instalación manual (no se ejecuta desde aquí): ' }), el('code', { text: x.instalacion.orden }), el('p', { class: 'meta', text: x.instalacion.aviso }))
  t.append(det)
  if (x.verFicha) {
    const fila = el('div', { class: 'fila' })
    const b = el('button', { type: 'button', class: 'secundario', text: 'Ver la ficha del proyecto' })
    b.addEventListener('click', () => verProyecto(x.verFicha, b))
    const c = el('input', { type: 'checkbox', name: 'comparar', value: x.verFicha, 'aria-label': `Comparar ${x.nombre}` })
    fila.append(b, el('label', { class: 'tipo' }, c, el('span', { text: 'Comparar' })))
    t.append(fila)
  }
  if (x.verSinInstalar) {
    const b = el('button', { type: 'button', class: 'secundario', text: 'Ver la skill sin instalarla' })
    b.addEventListener('click', () => verSkill(x.verSinInstalar, b))
    t.append(b)
  }
  return t
}

let ultimaNecesidad = ''

// Ficha de un proyecto (GET /api/proyecto). Todo con textContent.
async function verProyecto(id, boton) {
  const caja = $('#vista')
  boton.disabled = true
  caja.replaceChildren(el('p', { class: 'meta', text: `Leyendo ${id}…` }))
  try {
    const resp = await fetch(`/api/proyecto?id=${encodeURIComponent(id)}&para=${encodeURIComponent(ultimaNecesidad)}`)
    const f = await resp.json()
    if (!resp.ok) throw new Error(f.error || `Error ${resp.status}`)
    const e = f.evaluacion
    caja.replaceChildren(
      el('h2', { text: `${f.nombre} — ${f.claseNombre}` }),
      el('p', { class: 'aviso-terceros', text: f.aviso }),
      el('p', { class: 'meta' }, enlace(f.url, f.url), el('span', { text: ` · ${f.licencia || 'sin licencia'} · ${f.datos.estrellas ?? '—'} ★ · ${f.datos.lenguaje || '—'}` })),
    )
    if (f.descripcion) caja.append(el('p', { class: 'desc', text: f.descripcion }))
    if (f.para) caja.append(el('p', { class: 'nota', text: `¿Resuelve «${f.para}»? ${f.ajuste.texto} (${f.ajuste.nota}/10)` }))
    const ul = el('ul', { class: 'criterios' })
    for (const cap of f.ajuste.capacidades) {
      ul.append(el('li', { text: `${cap.nombre}: ${cap.estado}${cap.pruebas.length ? ` — ${cap.pruebas.slice(0, 4).join(', ')}` : ''}` }))
      for (const ci of cap.citas) ul.append(el('li', { class: 'cita', text: `«${ci.texto}»` }))
    }
    for (const [k, v] of Object.entries(e.criterios)) ul.append(el('li', { text: `${k}: ${v.puntos ?? '—'}/10 — ${v.motivo}` }))
    for (const b of e.banderas) ul.append(el('li', { text: `⚠️ ${b.texto}` }))
    caja.append(ul)
    if (f.stack.length) caja.append(el('p', { class: 'meta', text: `Tecnología: ${f.stack.join(', ')}` }))
    if (f.readme?.secciones?.length) caja.append(el('p', { class: 'meta', text: `Secciones del README: ${f.readme.secciones.join(' · ')}` }))
    if (f.readme?.ordenes?.length) caja.append(el('h3', { text: 'Cómo dice el README que se arranca (para leerlo, no se ejecuta)' }), el('pre', { class: 'contenido', text: f.readme.ordenes.join('\n') }))
    if (f.valoracion) caja.append(...seccionValoracion(f.valoracion))
    if (f.paquete) caja.append(...seccionPaquete(f.paquete))
    if (f.procedencia) caja.append(...seccionProcedencia(f.procedencia))
    caja.append(el('p', { class: 'meta', text: f.instalacion.aviso }))
    caja.scrollIntoView({ behavior: 'smooth', block: 'start' })
  } catch (err) {
    caja.replaceChildren(el('p', { class: 'meta', text: `No se pudo leer el proyecto: ${err.message}` }))
  } finally { boton.disabled = false }
}

// Las nueve valoraciones: nivel, motivo y de dónde sale. Ningún número.
const NOMBRE_DIM = { relevancia: 'Relevancia para lo pedido', funcionalidad: 'Funcionalidad real', madurez: 'Madurez y actividad', documentacion: 'Documentación', licencia: 'Licencia', seguridad: 'Seguridad', compatibilidad: 'Compatibilidad con JosStyle', esfuerzo: 'Esfuerzo estimado de integración', dependencias: 'Dependencias externas y posibles costes' }
const NOMBRE_NIVEL = { favorable: 'Favorable', con_reservas: 'Con reservas', desfavorable: 'Desfavorable', no_se_sabe: 'No se sabe', no_aplica: 'No aplica', bajo: 'Bajo', medio: 'Medio', alto: 'Alto', muy_alto: 'Muy alto' }
const CLASE_NIVEL = { favorable: 'bien', bajo: 'bien', con_reservas: 'aviso', medio: 'aviso', desfavorable: 'malo', alto: 'malo', muy_alto: 'malo' }
function seccionValoracion(val) {
  const ul = el('ul', { class: 'criterios valoracion' })
  for (const [k, nombre] of Object.entries(NOMBRE_DIM)) {
    const x = val[k]
    if (!x) continue
    ul.append(el('li', {}, el('span', { class: `chip ${CLASE_NIVEL[x.nivel] || ''}`, text: `${nombre}: ${NOMBRE_NIVEL[x.nivel] || x.nivel}` }), el('span', { class: 'meta', text: ` [${x.procedencia}] ${x.texto}` })))
  }
  return [el('h3', { text: 'Valoración razonada (niveles con su motivo; ningún número inventado)' }), ul]
}
function seccionPaquete(a) {
  const out = [el('h3', { text: 'Análisis técnico (package.json) — nada se instala ni se ejecuta' })]
  if (a.estado !== 'analizado') { out.push(el('p', { class: 'meta', text: `${a.texto}.${a.motivo ? ` ${a.motivo}` : ''}` })); return out }
  const ul = el('ul', { class: 'criterios' })
  const li = (t) => ul.append(el('li', { text: t }))
  li(`Paquete: ${a.identidad.nombre || '—'}${a.identidad.version ? ` ${a.identidad.version}` : ''} · ${a.dependencias.produccion} dependencias de producción y ${a.dependencias.desarrollo} de desarrollo [declarado]`)
  li(`Frameworks: ${a.frameworks.lista.map((f) => `${f.nombre}${f.mayor ? ` ${f.mayor}` : ''}`).join(', ') || 'ninguno reconocido'} [inferido]`)
  if (Object.keys(a.requisitos.motores).length) li(`Requisitos: ${Object.entries(a.requisitos.motores).map(([k, v]) => `${k} ${v}`).join(', ')} [declarado]`)
  li(`Gestor de paquetes: ${a.gestor.nombre || '—'} — ${a.gestor.texto} [${a.gestor.procedencia}]`)
  li(`Servicios externos: ${a.servicios.lista.length ? a.servicios.lista.map((s) => `${s.servicio} (${s.coste})`).join(' · ') : 'ningún SDK de servicio conocido'} [inferido]`)
  for (const c of a.choques.lista) li(`Choque con JosStyle: ${c.paquete} — ${c.motivo}`)
  li(`Compatibilidad: ${a.compatibilidad.texto} [inferido]`)
  for (const x of a.compatibilidad.contra) li(`  − ${x}`)
  for (const x of a.compatibilidad.favor) li(`  + ${x}`)
  for (const x of a.señales) li(`· ${x.texto}`)
  out.push(ul, el('p', { class: 'meta', text: a.compatibilidad.aviso }))
  if (a.scripts.lista.length) out.push(el('h3', { text: 'Scripts (para leerlos: no se ejecutan)' }), el('pre', { class: 'contenido', text: a.scripts.lista.map((s) => `${s.alInstalar ? '⚠️ ' : ''}${s.nombre}: ${s.orden}${s.sospechas.length ? `   ← ${s.sospechas.join(', ')}` : ''}`).join('\n') }))
  return out
}
function seccionProcedencia(p) {
  const det = el('details', {}, el('summary', { text: 'De dónde sale cada dato (comprobado · declarado · inferido · desconocido)' }))
  for (const [k, titulo] of [['comprobado', 'Comprobado (lo hemos visto)'], ['declarado', 'Declarado (lo dicen sus autores)'], ['inferido', 'Inferido (lo deduce el buscador)'], ['desconocido', 'Desconocido o sin verificar']]) {
    det.append(el('h4', { text: titulo }))
    const ul = el('ul', { class: 'criterios' })
    for (const d of p[k]) ul.append(el('li', { text: k === 'desconocido' ? `${d.dato}: ${d.motivo}` : `${d.dato}: ${d.valor} (${d.fuente})` }))
    det.append(ul)
  }
  return [det]
}

async function compararSeleccion() {
  const ids = [...document.querySelectorAll('input[name=comparar]:checked')].map((c) => c.value)
  const caja = $('#vista')
  if (ids.length < 2) { caja.replaceChildren(el('p', { class: 'meta', text: 'Marca al menos dos proyectos para compararlos.' })); return }
  caja.replaceChildren(el('p', { class: 'meta', text: `Comparando ${ids.length} proyectos…` }))
  try {
    const resp = await fetch(`/api/comparar?ids=${encodeURIComponent(ids.join(','))}&para=${encodeURIComponent(ultimaNecesidad)}`)
    const r = await resp.json()
    if (!resp.ok) throw new Error(r.error || `Error ${resp.status}`)
    const tabla = el('table', { class: 'comparacion' })
    tabla.append(el('tr', {}, ...['#', 'Proyecto', 'Clase', '¿Resuelve?', 'Total', 'Licencia', 'Compatibilidad', 'Esfuerzo', 'Servicios externos'].map((h) => el('th', { text: h }))))
    r.fichas.forEach((f, i) => tabla.append(el('tr', {},
      el('td', { text: String(i + 1) }), el('td', {}, enlace(f.url, f.nombre)), el('td', { text: f.clase }),
      el('td', { text: `${f.ajuste.veredicto} (${f.ajuste.nota})` }), el('td', { text: f.evaluacion.bloqueado ? '⛔' : String(f.evaluacion.total ?? '—') }),
      el('td', { text: `${f.licencia || '—'} (${f.evaluacion.licencia.comercial})` }),
      el('td', { text: f.valoracion ? NOMBRE_NIVEL[f.valoracion.compatibilidad.nivel] : '—' }),
      el('td', { text: f.valoracion ? NOMBRE_NIVEL[f.valoracion.esfuerzo.nivel] : '—' }),
      el('td', { text: f.paquete?.estado === 'analizado' ? (f.paquete.servicios.lista.map((s) => s.servicio).join(', ') || 'ninguno declarado') : (f.paquete?.texto || '—') }))))
    caja.replaceChildren(el('h2', { text: `Comparación: ${r.para}` }), tabla, el('p', { class: 'meta', text: r.nota }))
    if (r.avisos.length) caja.append(el('p', { class: 'meta', text: r.avisos.join(' · ') }))
    caja.scrollIntoView({ behavior: 'smooth', block: 'start' })
  } catch (err) {
    caja.replaceChildren(el('p', { class: 'meta', text: `No se pudo comparar: ${err.message}` }))
  }
}

// Una skill entera como datos (GET /api/skill). Su texto es de terceros: va en
// un <pre> con textContent, nunca como HTML ni como Markdown interpretado.
async function verSkill(id, boton) {
  const caja = $('#vista')
  boton.disabled = true
  caja.replaceChildren(el('p', { class: 'meta', text: `Leyendo ${id} de skills.sh…` }))
  try {
    const resp = await fetch(`/api/skill?id=${encodeURIComponent(id)}`)
    const v = await resp.json()
    if (!resp.ok) throw new Error(v.error || `Error ${resp.status}`)
    const e = v.evaluacion
    caja.replaceChildren(
      el('h2', { text: `${v.origen}/${v.skillId} — vista sin instalar` }),
      el('p', { class: 'aviso-terceros', text: v.aviso }),
      el('p', { class: 'meta', text: `${v.editor.conocido ? '✓ ' : ''}${v.editor.nombre} · ${v.instalaciones ?? '—'} instalaciones · licencia ${v.licencia || 'ninguna'} · nota ${e.bloqueado ? '⛔ bloqueada' : `${e.total ?? '—'}/10`}` }),
    )
    if (e.banderas.length) {
      const ul = el('ul', { class: 'criterios' })
      for (const b of e.banderas) ul.append(el('li', { text: `⚠️ ${b.texto}` }))
      caja.append(ul)
    }
    const lista = el('ul', { class: 'criterios' })
    for (const a of v.archivos) lista.append(el('li', { text: `${a.ruta} · ${a.bytes} B${a.ejecutable ? ' · EJECUTABLE' : ''}${a.segura ? '' : ' · RUTA SOSPECHOSA'}` }))
    if (v.archivos.length) caja.append(el('h3', { text: `Archivos (${v.archivos.length})` }), lista)
    if (v.skillMd) caja.append(el('h3', { text: 'SKILL.md' }), el('pre', { class: 'contenido', text: v.skillMd }))
    caja.append(el('p', { class: 'meta', text: v.usoSinInstalar }))
    if (v.instalacion) caja.append(el('p', { class: 'meta', text: 'Instalación manual (no se ejecuta desde aquí): ' }), el('code', { text: v.instalacion.orden }))
    caja.scrollIntoView({ behavior: 'smooth', block: 'start' })
  } catch (err) {
    caja.replaceChildren(el('p', { class: 'meta', text: `No se pudo leer la skill: ${err.message}` }))
  } finally {
    boton.disabled = false
  }
}

function pintar(r, tipos) {
  const previos = $('#previos'); previos.replaceChildren()
  if (r.previos.investigaciones.length || r.previos.soluciones.length) {
    previos.append(el('h2', { text: 'Ya investigado antes' }))
    const ul = el('ul')
    for (const i of r.previos.investigaciones) ul.append(el('li', { text: `${i.fecha}: «${i.necesidad}» — ${i.estado}${i.conclusion ? ` — ${i.conclusion}` : ''}` }))
    for (const s of r.previos.soluciones) ul.append(el('li', { text: `${s.nombre} — ${s.veredicto}${s.notas ? ` — ${s.notas}` : ''}` }))
    previos.append(ul)
  }
  $('#vista').replaceChildren()
  const caja = $('#resultados'); caja.replaceChildren()
  const ep = r.entendida?.proyecto
  if (ep) {
    const chips = el('div', { class: 'chips' })
    for (const c of ep.capacidades) chips.append(el('span', { class: `chip ${c.provisional ? 'malo' : 'bien'}`, title: c.provisional ? `Provisional: se busca con «${(c.consultas || []).join('», «')}»${c.sinTraducir?.length ? `; sin traducir: ${c.sinTraducir.join(', ')}` : ''}` : `activada por «${c.activadaPor}»`, text: c.provisional ? 'Capacidad provisional (poco fiable)' : c.nombre }))
    for (const c of ep.relacionadas) chips.append(el('span', { class: 'chip', title: 'Relacionada: se propone, no se exige', text: `relacionada: ${c.nombre}` }))
    caja.append(el('p', { class: 'meta', text: 'Capacidades entendidas para proyectos:' }), chips)
  }
  for (const tipo of r.tipos) {
    const lista = r.resultados.filter((x) => x.tipo === tipo)
    const g = el('section', { class: 'grupo' }, el('h2', { text: `${tipos[tipo].nombre} (${lista.length})` }), el('p', { class: 'para', text: tipos[tipo].para }))
    if (!lista.length) g.append(el('p', { class: 'meta', text: 'Nada relevante en este catálogo.' }))
    for (const x of lista) g.append(tarjeta(x))
    caja.append(g)
  }
  if (r.resultados.some((x) => x.verFicha)) {
    const b = el('button', { type: 'button', class: 'secundario', text: 'Comparar los proyectos marcados' })
    b.addEventListener('click', compararSeleccion)
    caja.append(b)
  }
  if (r.porTipo.proyecto?.descartadosPorNoResolver) caja.append(el('p', { class: 'meta', text: `${r.porTipo.proyecto.descartadosPorNoResolver} proyectos encontrados se han descartado porque no resuelven lo pedido (listas, tutoriales o sin pruebas en su README).` }))
  if (r.avisos.length) caja.append(el('p', { class: 'meta', text: `Avisos de las fuentes: ${r.avisos.join(' · ')}` }))
}

const tipos = await cargarTipos()
$('#form').addEventListener('submit', async (ev) => {
  ev.preventDefault()
  const q = $('#q').value.trim()
  const elegidos = [...document.querySelectorAll('input[name=tipo]:checked')].map((c) => c.value)
  if (!q || !elegidos.length) { $('#estado').textContent = 'Escribe qué necesitas y elige al menos un catálogo.'; return }
  $('#boton').disabled = true
  $('#estado').textContent = 'Buscando en los catálogos…'
  try {
    const editor = $('#editor').value.trim()
    const resp = await fetch(`/api/buscar?q=${encodeURIComponent(q)}&tipos=${elegidos.join(',')}${editor ? `&editor=${encodeURIComponent(editor)}` : ''}`)
    const r = await resp.json()
    if (!resp.ok) throw new Error(r.error || `Error ${resp.status}`)
    ultimaNecesidad = r.necesidad
    pintar(r, tipos)
    $('#estado').textContent = `${r.resultados.length} resultados para «${r.necesidad}».`
  } catch (e) {
    $('#estado').textContent = `No se pudo buscar: ${e.message}`
  } finally {
    $('#boton').disabled = false
  }
})
