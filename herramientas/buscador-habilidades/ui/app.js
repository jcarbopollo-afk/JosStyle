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
  if (x.verSinInstalar) {
    const b = el('button', { type: 'button', class: 'secundario', text: 'Ver la skill sin instalarla' })
    b.addEventListener('click', () => verSkill(x.verSinInstalar, b))
    t.append(b)
  }
  return t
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
  for (const tipo of r.tipos) {
    const lista = r.resultados.filter((x) => x.tipo === tipo)
    const g = el('section', { class: 'grupo' }, el('h2', { text: `${tipos[tipo].nombre} (${lista.length})` }), el('p', { class: 'para', text: tipos[tipo].para }))
    if (!lista.length) g.append(el('p', { class: 'meta', text: 'Nada relevante en este catálogo.' }))
    for (const x of lista) g.append(tarjeta(x))
    caja.append(g)
  }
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
    pintar(r, tipos)
    $('#estado').textContent = `${r.resultados.length} resultados para «${r.necesidad}».`
  } catch (e) {
    $('#estado').textContent = `No se pudo buscar: ${e.message}`
  } finally {
    $('#boton').disabled = false
  }
})
