/* ===========================================================================
   🗂 HORARIOS · FASE 5 — IMPORTAR UN HORARIO (`docs/20` §8.4, `docs/22`)
   ===========================================================================

   Se abre DENTRO del editor del borrador (`BorradorHorarioView`) del horario de destino: Josué lo elige antes de empezar
   (D-I2, desde «Importar un horario» de Mis horarios o desde el propio editor) y la pantalla lo dice arriba.

   🚨 **Nada se guarda aquí.** La importación preparada vive en memoria, como el borrador (D-I3). Lo que se confirma va
   al BORRADOR en UN paso (un Deshacer lo quita entero) y llega a la agenda solo con «Revisar y guardar», que vuelve a
   comprobar N-1 sobre todo. El motor es puro (`importacionHorario.js`); la lectura de fotos y PDF, `ocrHorario.js`
   (en el móvil, D-I1).

   Lo que decide Josué (2026-12-05) y cómo se ve:
   · C-94 — entran las filas válidas; se rechazan solo las que coinciden con el horario (N-1), cada una con su motivo.
   · D-I4 — los duplicados no se importan: se enseñan con su motivo.
   · D-I5 — las filas que coinciden ENTRE SÍ no entran hasta que él decida (corregir una o no importarla): no se elige
     ninguna por él.
   · `docs/20` §8.4 — lo dudoso se resalta con palabra, y hay que tocarlo o descartarlo antes de añadirlo.
   =========================================================================== */
import React, { useMemo, useRef, useState } from 'react';
import { ArrowLeft, Camera, ClipboardPaste, AlertTriangle, Check } from 'lucide-react';
import { COLORS } from '../tokens';
import { hexToRgba } from '../lib/helpers';
import { Card, SectionTitle, Field, TextInput, Textarea, Select, PrimaryButton } from '../components/ui';
import { SelectorDeArchivos } from '../components/selectorArchivos';
import { GiroDeCarga } from '../components/accesibilidadMotion';
import { ACEPTA_IMAGEN_O_PDF, MB } from '../lib/seleccionArchivos';
import { DIAS_SEMANA } from '../lib/horario';
import { textoDias } from '../lib/temporadasHorario';
import {
  TEXTOS_IMPORTACION, tablaDeTexto, interpretarCeldas, cajasATabla, prepararImportacion, corregirFila, marcarFila,
  revisarImportacion, incorporarImportacion, elegirOpcion, profesorPropuesto, preguntasCompartidas,
  asignaturasDeImportacion, opcionesDeAsignaturas, ortografiasPendientes, dudasDeFila, guardarProfesores, resolverProfesores,
  cambiarProfesorDeAsignatura, cambiarProfesorDeSesion, elegirOrtografia, separarAsignatura, renombrarAsignatura,
  CONTEXTOS_HORARIO, contextoHorario, VERSIONES_HORARIAS, confirmarContexto, decidirVersiones, descansosDeImportacion,
  elegirDescanso, nombrarHorario, destinoEsNuevo, elegirTemaDeImportacion,
} from '../lib/importacionHorario';
import { temaDelBorrador } from '../lib/borradorHorario';
import { SelectorTemaCuadricula } from '../components/CuadriculaHorario';
import { leerArchivoDeHorario, TEXTOS_OCR } from '../lib/ocrHorario';

export const TEXTOS_PANTALLA_IMPORTAR = Object.freeze({
  sinDias: 'No se ha encontrado la fila de los días (ni una columna con ellos: Lunes, Dilluns, Monday…). Prueba con una foto en la que se vea entera, o pega el horario como texto.',
  sinFilas: 'No se ha encontrado ninguna actividad. Revisa que la tabla tenga los días arriba y las horas a la izquierda.',
  formato: 'Copia la tabla de una hoja de cálculo o de un documento: los días en la primera fila y las horas en la primera columna (por ejemplo, «8:00-9:00»). Separa las columnas con tabuladores o con punto y coma.',
});

/* Qué parece cada paréntesis: una propuesta, no un dato (`tipoDeParentesis`). El texto se importa tal cual. */
const TEXTOS_PARENTESIS = Object.freeze({ persona: 'profesor/a, probablemente', grupo: 'grupo o modalidad', nota: 'nota' });
const nombreDia = (d) => (DIAS_SEMANA.find((x) => x.dia === d) || {}).label || 'Sin día';
const textoFila = (f) => `${f.nombre || 'Sin nombre'} · ${f.dia ? nombreDia(f.dia).toLowerCase() : 'sin día'}${f.inicio && f.fin ? ` · ${f.inicio}–${f.fin}` : ''}`;
/* C-101 — cuándo es una sesión, para decir a qué clases vale una respuesta («lunes 08:00–08:55»). */
const cuandoFila = (f) => (f ? `${f.dia ? nombreDia(f.dia).toLowerCase() : 'sin día'}${f.inicio && f.fin ? ` ${f.inicio}–${f.fin}` : ''}` : '');

/* Las filas leídas de una o varias páginas o del texto pegado → `{ filas, error }`. */
export function filasDeLectura({ texto = null, paginas = null } = {}) {
  /* `documento`: lo que la tabla dice de sí misma (título, franjas con su otra hora, celdas vacías), de la PRIMERA tabla
     con cabecera; las celdas vacías, de todas. Lo analiza `prepararImportacion` (`analizarDocumento`). */
  if (texto !== null) {
    const r = interpretarCeldas(tablaDeTexto(texto));
    const documento = { esquina: r.esquina, encima: [], franjas: r.franjas, vacias: r.vacias };
    return r.filas.length ? { filas: r.filas, documento, error: null } : { filas: [], documento: null, error: TEXTOS_PANTALLA_IMPORTAR.sinFilas };
  }
  const todas = [];
  let documento = null;
  for (const palabras of paginas || []) {
    const t = cajasATabla(palabras);
    if (!t.cabecera) continue;
    const r = interpretarCeldas(t.tabla, { marcas: t.marcas });
    if (!documento) documento = { esquina: r.esquina, encima: t.encima || [], franjas: r.franjas, vacias: [] };
    documento.vacias.push(...r.vacias);
    todas.push(...r.filas);
  }
  if (!documento) return { filas: [], documento: null, error: TEXTOS_PANTALLA_IMPORTAR.sinDias };
  return todas.length ? { filas: todas, documento, error: null } : { filas: [], documento: null, error: TEXTOS_PANTALLA_IMPORTAR.sinFilas };
}

function Boton({ children, onClick, tono, disabled, ...resto }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} {...resto}
      className="px-2.5 py-1.5 rounded-lg text-xs font-semibold toque-44"
      style={{
        background: COLORS.surface2, border: `1px solid ${COLORS.border}`,
        color: tono === 'negativo' ? COLORS.negative : COLORS.text, opacity: disabled ? 0.45 : 1,
      }}>
      {children}
    </button>
  );
}

const enLaSemana = (porId) => (x, y) => { const a = porId.get(x) || {}; const b = porId.get(y) || {}; return (a.dia || 9) - (b.dia || 9) || String(a.inicio || '').localeCompare(String(b.inicio || '')); };
const listaDeClases = (ids, porId) => [...ids].sort(enLaSemana(porId)).map((id) => cuandoFila(porId.get(id))).join(', ');
const enClases = (n) => `${n} ${n === 1 ? 'clase' : 'clases'}`;
const mayus = (t) => `${t.charAt(0).toUpperCase()}${t.slice(1)}`;

function Tarjeta({ children, tono, ...resto }) {
  return (
    <div className="rounded-xl px-3 py-2" {...resto}
      style={{ background: COLORS.surface, border: `1px solid ${hexToRgba(tono || COLORS.border, tono ? 0.45 : 1)}` }}>
      {children}
    </div>
  );
}

/* C-102 — una optativa: una tarjeta para todas sus clases (C-101), con «Es la mía» en cada opción. */
function TarjetaOptativa({ grupo, porId, onElegir }) {
  const f = porId.get(grupo.principal);
  if (!f || !f.celda) return null;
  return (
    <Tarjeta tono={grupo.resuelta ? null : COLORS.warning} data-importar-optativa={grupo.resuelta ? 'elegida' : 'pregunta'} data-importar-pregunta="opciones"
      data-importar-pregunta-cuantas={grupo.ids.length}>
      <p className="text-xs" style={{ color: COLORS.text }}>
        {grupo.resuelta ? 'Puedes cambiarla:' : `En esta franja hay ${f.celda.opciones.length} opciones (optativas o grupos). ¿Cuál es la tuya? Las demás no se importan como actividades: se guardan en sus notas.`}
      </p>
      {f.celda.opciones.map((o, k) => (
        <div key={k} className="flex flex-wrap items-center gap-2 mt-1" data-importar-opcion={k}>
          <span className="text-xs" style={{ color: COLORS.text }}>
            {o.asignatura || o.texto}
            {o.parentesis.map((x) => ` · ${TEXTOS_PARENTESIS[x.tipo]}: ${x.texto}`).join('')}
          </span>
          {f.opcion === k ? (
            <span className="text-xs font-semibold flex items-center gap-1" style={{ color: COLORS.positive }} data-importar-elegida={k}>
              <Check size={12} aria-hidden="true" /> La tuya
            </span>
          ) : (
            <Boton onClick={() => onElegir(f.id, k)} data-importar-elegir={k}>Es la mía</Boton>
          )}
        </div>
      ))}
      <p className="text-xs mt-1" style={{ color: COLORS.textMuted }}>{`Vale para ${grupo.ids.length === 1 ? 'su clase' : `sus ${grupo.ids.length} clases`}: ${listaDeClases(grupo.ids, porId)}.`}</p>
    </Tarjeta>
  );
}

/* C-102 — lo que de verdad queda por decidir: una tarjeta por asunto, nunca una por clase. */
function PorDecidir({ filas, porId, asigs, persona, onElegir, onOrtografia, onGuardarProfesores, onResolver }) {
  const grupos = new Map();
  for (const gs of preguntasCompartidas(filas).values()) for (const g of gs) if (g.tipo === 'opciones') grupos.set(`${g.resuelta}|${g.clave}`, g);
  const abiertas = [...grupos.values()].filter((g) => !g.resuelta);
  const elegidas = [...grupos.values()].filter((g) => g.resuelta);
  const ortos = ortografiasPendientes(filas);
  const profes = asigs.filter((a) => a.profesores.length === 1 && a.pendientes.length);
  const contra = asigs.filter((a) => a.contradiccion);
  const total = abiertas.length + ortos.length + (profes.length ? 1 : 0) + contra.length;
  return (
    <div className="space-y-2" data-importar-decidir={total}>
      <p className="text-sm font-semibold px-1" style={{ color: COLORS.text }}>{total ? `Por decidir (${total})` : 'Nada por decidir'}</p>
      {!total && <p className="text-xs px-1" style={{ color: COLORS.textMuted }}>Las asignaturas y sus clases se han reconocido sin dudas que tengas que contestar.</p>}
      {abiertas.map((g) => <TarjetaOptativa key={g.clave} grupo={g} porId={porId} onElegir={onElegir} />)}
      {ortos.map((o) => (
        <Tarjeta key={o.clave} tono={COLORS.warning} data-importar-ortografia-pregunta={o.clave}>
          <p className="text-xs" style={{ color: COLORS.text }}>
            {`Esta palabra aparece escrita de ${o.formas.length} formas en el documento. ¿Cuál es la buena? Vale para ${enClases(o.sesiones.length)}; lo leído se conserva.`}
          </p>
          <div className="flex flex-wrap gap-2 mt-1">
            {o.formas.map((w) => <Boton key={w} onClick={() => onOrtografia(o.clave, w)} data-importar-ortografia={w}>{w}</Boton>)}
          </div>
        </Tarjeta>
      ))}
      {profes.length > 0 && (
        <Tarjeta tono={COLORS.warning} data-importar-profesores-pregunta={profes.length}>
          <p className="text-xs" style={{ color: COLORS.text }}>{`Se ha reconocido el ${persona} de ${profes.length === 1 ? 'esta asignatura' : `estas ${profes.length} asignaturas`} (el paréntesis del documento):`}</p>
          <ul className="mt-1">
            {profes.map((a) => (
              <li key={a.id} className="text-xs" style={{ color: COLORS.text }} data-importar-profesor-de={a.id}>{`${a.nombre}: ${a.profesor} · ${enClases(a.sesiones.length)}`}</li>
            ))}
          </ul>
          <p className="text-xs mt-1" style={{ color: COLORS.textMuted }}>{`Si lo guardas, va aparte, como ${persona}, y la actividad se llama sin el paréntesis. Luego puedes cambiarlo en cada asignatura.`}</p>
          <div className="mt-1"><Boton onClick={onGuardarProfesores} data-importar-profesores="guardar">{`Guardar como ${persona}`}</Boton></div>
        </Tarjeta>
      )}
      {contra.map((a) => (
        <Tarjeta key={a.id} tono={COLORS.warning} data-importar-contradiccion={a.id}>
          <p className="text-xs" style={{ color: COLORS.text }}>{`${a.nombre} trae ${a.profesores.length} ${persona === 'profesor/a' ? 'profesores' : 'personas'} distintos:`}</p>
          <ul className="mt-1">
            {a.profesores.map((t) => <li key={t.texto} className="text-xs" style={{ color: COLORS.text }}>{`${t.texto}: ${listaDeClases(t.sesiones, porId)}`}</li>)}
          </ul>
          <div className="flex flex-wrap gap-2 mt-1">
            {a.profesores.map((t) => <Boton key={t.texto} onClick={() => onResolver(a.id, { todas: t.texto })} data-importar-resolver={t.texto}>{`${t.texto} en todas`}</Boton>)}
            <Boton onClick={() => onResolver(a.id, 'cada')} data-importar-resolver="cada">Cada clase con el suyo</Boton>
          </div>
        </Tarjeta>
      ))}
      {elegidas.length > 0 && <p className="text-xs font-semibold px-1 pt-1" style={{ color: COLORS.textMuted }}>{elegidas.length === 1 ? 'Optativa elegida' : `Optativas elegidas (${elegidas.length})`}</p>}
      {elegidas.map((g) => <TarjetaOptativa key={g.clave} grupo={g} porId={porId} onElegir={onElegir} />)}
    </div>
  );
}

/* C-102 — una asignatura: sus clases, su profesor (y las excepciones), su nombre, y lo agrupado. */
function TarjetaAsignatura({ a, porId, persona, separada, onRenombrar, onProfesor, onSeparar }) {
  const [editar, setEditar] = useState(null); // null | 'nombre' | 'profesor'
  const [valor, setValor] = useState('');
  const [nota, setNota] = useState('');
  const Persona = mayus(persona);
  const guardado = a.profesor && a.pendientes.length === 0;
  const aplicar = () => {
    if (editar === 'nombre') onRenombrar(a.id, valor);
    else {
      const r = onProfesor(a.id, valor);
      setNota(r && r.length ? `Se mantiene ${r.length === 1 ? 'la clase' : `las ${r.length} clases`} con su propio ${persona}: ${listaDeClases(r, porId)}.` : '');
    }
    setEditar(null);
  };
  return (
    <Tarjeta data-importar-asignatura={a.id} data-importar-asignatura-clases={a.sesiones.length}>
      <p className="text-sm font-semibold" style={{ color: COLORS.text }} data-importar-asignatura-nombre="">{a.nombre}</p>
      {a.renombrada && <p className="text-xs" style={{ color: COLORS.textMuted }}>{`Leído: «${a.leido}»`}</p>}
      <p className="text-xs" style={{ color: COLORS.textMuted }}>{`${mayus(enClases(a.sesiones.length))}: ${listaDeClases(a.sesiones, porId)}`}</p>
      <p className="text-xs mt-0.5" style={{ color: COLORS.text }} data-importar-asignatura-profesor={a.profesor || ''}>
        {a.profesor ? `${Persona}: ${a.profesor}${guardado ? '' : ' (por guardar)'}` : `Sin ${persona}`}
      </p>
      {a.excepciones.length > 0 && (
        <p className="text-xs" style={{ color: COLORS.textMuted }} data-importar-excepciones={a.excepciones.length}>
          {`Con otro ${persona}: ${a.excepciones.map((id) => `${cuandoFila(porId.get(id))} (${(porId.get(id) || {}).persona || ''})`).join(', ')}`}
        </p>
      )}
      {a.abreviaturas.map((x) => (
        <div key={x.id} className="flex flex-wrap items-center gap-2 mt-0.5" data-importar-abreviatura={x.id}>
          <span className="text-xs" style={{ color: COLORS.textMuted }}>{`Agrupada también: «${x.texto}» (${enClases(x.sesiones.length)}), parece una abreviatura`}</span>
          <Boton onClick={() => onSeparar(x.id, true)} data-importar-separar={x.id}>Separar</Boton>
        </div>
      ))}
      {separada && <div className="mt-0.5"><Boton onClick={() => onSeparar(a.id, false)} data-importar-agrupar={a.id}>Volver a agrupar</Boton></div>}
      {a.enEstudios && <p className="text-xs mt-0.5" style={{ color: COLORS.textMuted }} data-importar-estudios={a.enEstudios.id}>{`Ya está en Estudios como «${a.enEstudios.nombre}»: se enlaza con ella.`}</p>}
      {nota && <p role="status" className="text-xs mt-0.5" style={{ color: COLORS.textMuted }} data-importar-nota-asignatura="">{nota}</p>}
      {editar ? (
        <div className="mt-2 rounded-lg p-2" style={{ background: COLORS.surface2 }}>
          <Field label={editar === 'nombre' ? 'Nombre de la asignatura (todas sus clases)' : `${Persona} de la asignatura (todas sus clases)`}>
            <TextInput value={valor} onChange={(e) => setValor(e.target.value)} data-importar-campo={`asignatura-${editar}`} />
          </Field>
          <div className="flex flex-wrap gap-2">
            <Boton onClick={aplicar} data-importar-asignatura-aplicar="">Aplicar</Boton>
            <Boton onClick={() => setEditar(null)}>Cancelar</Boton>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2 mt-2">
          <Boton onClick={() => { setValor(a.nombre); setEditar('nombre'); setNota(''); }} data-importar-asignatura-renombrar="">Cambiar nombre</Boton>
          <Boton onClick={() => { setValor(a.profesor || ''); setEditar('profesor'); setNota(''); }} data-importar-asignatura-cambiar-profesor="">{`Cambiar ${persona}`}</Boton>
          {guardado && <Boton onClick={() => { const r = onProfesor(a.id, ''); setNota(r && r.length ? `Se mantiene ${r.length === 1 ? 'la clase' : `las ${r.length} clases`} con su propio ${persona}.` : ''); }} data-importar-asignatura-quitar-profesor="">{`Quitar ${persona}`}</Boton>}
        </div>
      )}
    </Tarjeta>
  );
}

/* Una fila de la revisión: lo leído, por qué no está lista (en palabras), y corregirla, darla por buena o no importarla. */
function FilaImportada({ fila: f, porId, accent, persona = 'profesor/a', asignatura = null, onCorregir, onMarcar, onProfesorDeSesion }) {
  const [editando, setEditando] = useState(false);
  const [campos, setCampos] = useState({ dia: f.dia || '', inicio: f.inicio, fin: f.fin, nombre: f.nombre, persona: f.persona || '' });
  const color = f.estado === 'lista' ? COLORS.positive : f.estado === 'descartada' ? COLORS.textMuted : COLORS.warning;
  const otra = (id) => (porId.get(id) ? textoFila(porId.get(id)) : '');
  const Persona = `${persona.charAt(0).toUpperCase()}${persona.slice(1)}`;
  /* C-102 — las decisiones son de la asignatura y del documento (arriba, «Por decidir»): aquí solo se dicen. */
  const sinElegir = !!(f.celda && f.celda.alternativas && f.opcion == null);
  const propuesto = f.estado !== 'descartada' && !f.persona && !f.sinProfesor ? profesorPropuesto(f) : null;
  const dudas = dudasDeFila(f).filter((m) => !(sinElegir && ['alternativas', 'varias', 'partida'].includes(m)));
  const original = f.celda && f.celda.original ? String(f.celda.original).replace(/\s+/g, ' ').trim() : '';
  return (
    <div className="rounded-xl px-3 py-2" data-importar-fila={f.id} data-importar-estado={f.estado} data-importar-motivo={f.motivo || ''}
      style={{ background: COLORS.surface, border: `1px solid ${hexToRgba(color, 0.45)}` }}>
      <p className="text-sm font-semibold" style={{ color: f.estado === 'descartada' ? COLORS.textMuted : COLORS.text }}>{f.nombre || 'Sin nombre'}</p>
      <p className="text-xs" style={{ color: COLORS.textMuted }}>
        {f.dia ? nombreDia(f.dia) : 'Sin día'}{f.inicio && f.fin ? ` · ${f.inicio}–${f.fin}` : ' · sin horas'}
      </p>
      {f.franja && f.franja.alternativas && f.franja.alternativas.length > 0 && (f.notasVersion ? (
        <p className="text-xs mt-0.5" style={{ color: COLORS.textMuted }} data-importar-franja="version">{f.notasVersion}</p>
      ) : (
        <p className="text-xs mt-0.5" style={{ color: COLORS.textMuted }} data-importar-franja="">
          {f.franja.paralela
            ? `En el documento: ${f.franja.texto.replace(/\s+/g, ' ')}. Arriba puedes decir qué significa la hora entre paréntesis.`
            : `En el documento: ${f.franja.texto.replace(/\s+/g, ' ')}. La hora entre paréntesis no se ha podido leer bien: si hace falta, corrígela con «Corregir».`}
        </p>
      ))}
      {original && original !== String(f.nombre || '').trim() && (
        <p className="text-xs mt-0.5" style={{ color: COLORS.textMuted }} data-importar-original="">{`Leído en el documento: «${original}»`}</p>
      )}
      {sinElegir && f.estado !== 'descartada' && (
        <p className="text-xs mt-0.5" style={{ color: COLORS.text }} data-importar-sin-elegir="">Optativa: elige la tuya arriba, en «Por decidir».</p>
      )}
      {asignatura && f.estado !== 'descartada' && (
        <p className="text-xs mt-0.5" style={{ color: COLORS.textMuted }} data-importar-de-asignatura={asignatura.id}>
          {`Asignatura: ${asignatura.nombre}${asignatura.sesiones.length > 1 ? ` (${asignatura.sesiones.length} clases)` : ''}`}
        </p>
      )}
      {f.notas && f.estado !== 'descartada' && (
        <p className="text-xs mt-1" style={{ color: COLORS.textMuted }} data-importar-notas="">{`Notas: ${f.notas}`}</p>
      )}
      {f.persona && f.estado !== 'descartada' && (
        <p className="text-xs mt-0.5" style={{ color: COLORS.text }} data-importar-profesor-confirmado={f.personaPropia ? 'propio' : 'si'}>
          {`${Persona}: ${f.persona}${f.personaPropia ? ' (solo esta clase)' : ''}`}
        </p>
      )}
      {propuesto && !propuesto.confirmado && (
        <p className="text-xs mt-0.5" style={{ color: COLORS.textMuted }} data-importar-profesor-propuesta="">{`${Persona} reconocido: ${propuesto.texto} (se guarda arriba, en «Por decidir»)`}</p>
      )}
      {f.estado !== 'descartada' && dudas.length > 0 && !f.revisada && (
        <ul className="mt-1" data-importar-dudosos="">
          {dudas.map((m) => (
            <li key={m} className="text-xs flex items-center gap-1" style={{ color: COLORS.warning }}>
              <AlertTriangle size={12} aria-hidden="true" /> {TEXTOS_IMPORTACION.dudoso[m] || 'Revisa este dato'}
            </li>
          ))}
        </ul>
      )}
      {f.estado === 'rechazada' && (
        <div className="mt-1 text-xs" style={{ color: COLORS.text }} data-importar-por-que="">
          <p>{f.texto}</p>
          {f.de && <p style={{ color: COLORS.textMuted }}>{`Igual que: ${otra(f.de)}`}</p>}
          {f.con && f.con.length > 0 && (
            <div data-importar-con="">
              {f.con.map((id) => <p key={id} style={{ color: COLORS.textMuted }}>{`Se pisa con: ${otra(id)}`}</p>)}
            </div>
          )}
          {f.lineas && f.lineas.slice(0, 3).map((l, i) => <p key={i} style={{ color: COLORS.textMuted }}>{l}</p>)}
        </div>
      )}
      {f.estado === 'lista' && (
        <p className="mt-1 text-xs flex items-center gap-1" style={{ color: COLORS.positive }}><Check size={12} aria-hidden="true" /> Lista para añadir</p>
      )}
      {f.estado === 'descartada' && <p className="mt-1 text-xs" style={{ color: COLORS.textMuted }}>No se importa.</p>}

      {editando ? (
        <div className="mt-2 rounded-lg p-2" style={{ background: COLORS.surface2 }} data-importar-editar={f.id}>
          <Field label="Nombre"><TextInput value={campos.nombre} onChange={(e) => setCampos({ ...campos, nombre: e.target.value })} data-importar-campo="nombre" /></Field>
          <Field label="Día">
            <Select value={campos.dia} onChange={(e) => setCampos({ ...campos, dia: e.target.value })} data-importar-campo="dia">
              <option value="">Elige el día</option>
              {DIAS_SEMANA.map((d) => <option key={d.dia} value={d.dia}>{d.label}</option>)}
            </Select>
          </Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Empieza"><TextInput type="time" value={campos.inicio} onChange={(e) => setCampos({ ...campos, inicio: e.target.value })} data-importar-campo="inicio" /></Field>
            <Field label="Termina"><TextInput type="time" value={campos.fin} onChange={(e) => setCampos({ ...campos, fin: e.target.value })} data-importar-campo="fin" /></Field>
          </div>
          {/* C-102 — el profesor de ESTA clase: una excepción a su asignatura (vacío, vuelve a seguirla). */}
          <Field label={`${Persona} de esta clase`}>
            <TextInput value={campos.persona} onChange={(e) => setCampos({ ...campos, persona: e.target.value })} placeholder={asignatura && asignatura.profesor ? asignatura.profesor : ''} data-importar-campo="persona" />
          </Field>
          <div className="flex flex-wrap gap-2">
            <Boton onClick={() => {
              const { persona: p, ...resto } = campos;
              const cambia = ['dia', 'inicio', 'fin', 'nombre'].some((k) => String(resto[k] ?? '') !== String(f[k] ?? ''));
              if (cambia) onCorregir(f.id, { ...resto, dia: resto.dia ? Number(resto.dia) : null });
              if (String(p).trim() !== String(f.persona || '').trim()) onProfesorDeSesion(f.id, p);
              if (!cambia && String(p).trim() === String(f.persona || '').trim()) onCorregir(f.id, { ...resto, dia: resto.dia ? Number(resto.dia) : null });
              setEditando(false);
            }} data-importar-aplicar="">Aplicar</Boton>
            <Boton onClick={() => setEditando(false)}>Cancelar</Boton>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2 mt-2">
          {f.estado !== 'descartada' && (
            <Boton onClick={() => { setCampos({ dia: f.dia || '', inicio: f.inicio, fin: f.fin, nombre: f.nombre, persona: f.persona || '' }); setEditando(true); }} data-importar-corregir="">Corregir</Boton>
          )}
          {f.estado !== 'descartada' && dudas.length > 0 && !f.revisada && (
            <Boton onClick={() => onMarcar(f.id, { revisada: true })} data-importar-bien="">Está bien</Boton>
          )}
          {f.estado === 'descartada' ? (
            <Boton onClick={() => onMarcar(f.id, { descartada: false })} data-importar-incluir="">Volver a incluir</Boton>
          ) : (
            <Boton tono="negativo" onClick={() => onMarcar(f.id, { descartada: true })} data-importar-descartar="">No importar</Boton>
          )}
        </div>
      )}
    </div>
  );
}

/* Lo que el documento dice de sí mismo (Josué, 2026-12-07): su título, qué horario es, las dos versiones horarias, los
   descansos y las celdas sin clase. El contexto y el significado de la otra hora los confirma Josué; lo demás se enseña
   tal como se ha leído (nada de esto se inventa: sin título, se pregunta; un hueco dudoso se dice). */
const TEXTOS_DOCUMENTO = Object.freeze({
  titulo: (t) => `Título del documento: «${t}»`,
  sinTitulo: 'El documento no trae un título claro.',
  grupo: (g) => `Grupo o clase: ${g}. Se guarda en el horario como su grupo; no es el título.`,
  nombre: 'Nombre del horario',
  nombrePregunta: '¿Cómo quieres llamar a este horario?',
  nombreVacio: (n) => `Si lo dejas vacío, se queda «${n}».`,
  nombreNoCambia: (n) => `«${n}» ya tiene actividades: su nombre y su tipo no cambian.`,
  queEs: '¿Qué horario es?',
  parece: (x) => `Por el título, parece: ${x}. Confírmalo o elige otro.`,
  elige: 'Elige qué es: así se interpreta mejor (quién es la persona entre paréntesis, qué huecos son descansos).',
  versiones: 'Cada franja trae dos horas: una sin paréntesis y otra entre paréntesis. ¿Qué significa?',
  versionesNo: 'Algunas franjas traen otra hora entre paréntesis, pero no todas o no encajan entre sí: revísalo en cada fila.',
  descansos: 'Descansos',
  descansosAyuda: 'Se añaden como franjas «Descanso» del horario (no son actividades), solo en los días en que hay clase justo antes y justo después. Una celda vacía no es un descanso.',
  descansosParalela: 'Los de septiembre y junio se añaden solo si arriba dices que la otra hora es de septiembre y junio.',
  sinDescansos: 'No hay huecos entre franjas.',
  vacias: (n) => `Sin clase (${n}): estas celdas están vacías en el documento y no se importan.`,
});
const nombreVersion = (version, significado) => {
  const v = VERSIONES_HORARIAS[significado];
  if (version === 'paralela') return v ? v.paralela : 'Hora entre paréntesis';
  return v && v.principal ? v.principal : 'Horario principal';
};

function DocumentoImportado({ preparada, accent, onContexto, onVersiones, onDescanso, onNombre, onTema = null, temaActual = 'claro', nuevo = false, destino = '' }) {
  const d = preparada && preparada.documento;
  if (!d) return null;
  const contexto = contextoHorario(d.contexto);
  const significado = d.versiones && d.versiones.significado;
  const opcionesVersion = ['sep_jun', 'otra'].filter((id) => id === 'otra' || !contexto || contexto.versiones.includes(id));
  const descansos = descansosDeImportacion(preparada);
  const Chip = ({ activo, children, ...resto }) => (
    <button type="button" {...resto} aria-pressed={activo}
      className="px-2.5 py-1.5 rounded-full text-xs font-semibold toque-44"
      style={{ background: activo ? hexToRgba(accent || COLORS.positive, 0.18) : COLORS.surface2, border: `1px solid ${activo ? (accent || COLORS.positive) : COLORS.border}`, color: COLORS.text }}>
      {children}
    </button>
  );
  return (
    <Card>
      <div className="space-y-3" data-importar-documento="">
        <p className="text-sm font-semibold" style={{ color: COLORS.text }} data-importar-titulo={d.titulo ? d.titulo.texto : ''}>
          {d.titulo ? TEXTOS_DOCUMENTO.titulo(d.titulo.texto) : TEXTOS_DOCUMENTO.sinTitulo}
        </p>
        {d.grupo && (
          <p className="text-xs" style={{ color: COLORS.text }} data-importar-grupo={d.grupo.texto}>{TEXTOS_DOCUMENTO.grupo(d.grupo.texto)}</p>
        )}
        {nuevo ? (
          <div data-importar-nombre={d.titulo ? 'titulo' : 'pregunta'}>
            <Field label={d.titulo ? TEXTOS_DOCUMENTO.nombre : TEXTOS_DOCUMENTO.nombrePregunta}>
              <TextInput value={d.nombreHorario || ''} onChange={(e) => onNombre(e.target.value)} placeholder={destino} data-importar-campo="nombre-horario" />
            </Field>
            {!String(d.nombreHorario || '').trim() && (
              <p className="text-[11px] -mt-1" style={{ color: COLORS.textMuted }}>{TEXTOS_DOCUMENTO.nombreVacio(destino)}</p>
            )}
          </div>
        ) : (
          <p className="text-xs" style={{ color: COLORS.textMuted }} data-importar-nombre="no">{TEXTOS_DOCUMENTO.nombreNoCambia(destino)}</p>
        )}
        {/* C-98 — cómo se verá este horario (solo su cuadrícula: el tema de la aplicación no cambia). */}
        {onTema && (
          <div data-importar-tema={d.tema || temaActual}>
            <span className="block text-xs mb-1 font-medium" style={{ color: COLORS.textMuted }}>Cómo se verá el horario</span>
            <SelectorTemaCuadricula tema={d.tema || temaActual} accent={accent || COLORS.positive} onCambiar={onTema} />
          </div>
        )}

        <div data-importar-contexto={d.contexto || ''} data-importar-contexto-confirmado={d.contextoConfirmado ? 'si' : 'no'}>
          <p className="text-xs font-semibold" style={{ color: COLORS.text }}>{TEXTOS_DOCUMENTO.queEs}</p>
          {!d.contextoConfirmado && (
            <p className="text-xs" style={{ color: COLORS.textMuted }}>{contexto ? TEXTOS_DOCUMENTO.parece(contexto.label) : TEXTOS_DOCUMENTO.elige}</p>
          )}
          <div className="flex flex-wrap gap-1.5 mt-1">
            {CONTEXTOS_HORARIO.map((c) => (
              <Chip key={c.id} activo={d.contextoConfirmado && d.contexto === c.id} onClick={() => onContexto(d.contextoConfirmado && d.contexto === c.id ? null : c.id)} data-importar-contexto-elegir={c.id}>
                {d.contextoConfirmado && d.contexto === c.id ? `✓ ${c.label}` : c.label}
              </Chip>
            ))}
          </div>
        </div>

        {d.versiones && d.versiones.hay && (
          <div data-importar-versiones={significado || (d.versiones.completa && d.versiones.coherente ? 'pregunta' : 'no')}>
            {d.versiones.completa && d.versiones.coherente ? (
              <>
                <p className="text-xs" style={{ color: COLORS.text }}>{TEXTOS_DOCUMENTO.versiones}</p>
                <div className="flex flex-col gap-1.5 mt-1">
                  {opcionesVersion.map((id) => (
                    <Chip key={id} activo={significado === id} onClick={() => onVersiones(significado === id ? null : id)} data-importar-version={id}>
                      {significado === id ? `✓ ${VERSIONES_HORARIAS[id].pregunta}` : VERSIONES_HORARIAS[id].pregunta}
                    </Chip>
                  ))}
                </div>
              </>
            ) : (
              <p className="text-xs" style={{ color: COLORS.warning }}>{TEXTOS_DOCUMENTO.versionesNo}</p>
            )}
          </div>
        )}

        <div data-importar-descansos="">
          <p className="text-xs font-semibold" style={{ color: COLORS.text }}>{TEXTOS_DOCUMENTO.descansos}</p>
          {(descansos.principal.length > 0 || descansos.paralela.length > 0) && (
            <p className="text-xs" style={{ color: COLORS.textMuted }}>{TEXTOS_DOCUMENTO.descansosAyuda}</p>
          )}
          {descansos.paralela.length > 0 && significado !== 'sep_jun' && (
            <p className="text-xs" style={{ color: COLORS.textMuted }} data-importar-descansos-paralela="">{TEXTOS_DOCUMENTO.descansosParalela}</p>
          )}
          {!descansos.principal.length && !descansos.paralela.length && (
            <p className="text-xs" style={{ color: COLORS.textMuted }}>{TEXTOS_DOCUMENTO.sinDescansos}</p>
          )}
          {['principal', 'paralela'].filter((v) => descansos[v].length).map((v) => (
            <div key={v} className="mt-1">
              {descansos.paralela.length > 0 && <p className="text-xs" style={{ color: COLORS.textMuted }}>{nombreVersion(v, significado)}</p>}
              {descansos[v].map((h) => (
                <div key={h.id} className="flex flex-wrap items-center gap-2 mt-0.5" data-importar-descanso={h.id} data-clase={h.clase} data-incluido={h.incluido ? 'si' : 'no'}>
                  <p className="text-xs flex items-center gap-1" style={{ color: h.incluido ? COLORS.text : COLORS.warning }}>
                    {h.incluido ? <Check size={12} aria-hidden="true" /> : <AlertTriangle size={12} aria-hidden="true" />}
                    {h.clase === 'solapa' ? `Dos franjas se pisan · ${h.desde}–${h.hasta}: revisa las horas`
                      : h.incluido ? `Descanso · ${h.desde}–${h.hasta} · ${h.minutos} min${h.clase === 'escrito' ? ' (lo dice el documento)' : ''}`
                        : h.clase === 'revisar' ? `Hueco de ${h.minutos} min · ${h.desde}–${h.hasta}: puede ser un descanso, no es seguro`
                          : `Hueco de ${h.minutos} min · ${h.desde}–${h.hasta}: no se añade como descanso`}
                    {h.clase !== 'solapa' && h.dias.length > 0 && <span data-importar-descanso-dias={h.dias.join(',')}>{` · ${textoDias(h.dias)}`}</span>}
                  </p>
                  {h.clase !== 'solapa' && (
                    <Boton onClick={() => onDescanso(h.id, !h.incluido)} data-importar-descanso-elegir={h.incluido ? 'no' : 'si'}>
                      {h.incluido ? 'No es un descanso' : 'Es un descanso'}
                    </Boton>
                  )}
                </div>
              ))}
            </div>
          ))}
        </div>

        {d.vacias && d.vacias.length > 0 && (
          <div data-importar-vacias={d.vacias.length}>
            <p className="text-xs" style={{ color: COLORS.textMuted }}>{TEXTOS_DOCUMENTO.vacias(d.vacias.length)}</p>
            <p className="text-xs" style={{ color: COLORS.textMuted }}>
              {d.vacias.map((x) => `${nombreDia(x.dia).toLowerCase()} ${x.inicio}–${x.fin}`).join(' · ')}
            </p>
          </div>
        )}
      </div>
    </Card>
  );
}

const GRUPOS = [
  { id: 'interna', titulo: 'Coinciden entre sí', ayuda: 'Estas filas se pisan entre ellas. Corrige la hora o el día de alguna, o elige cuál no importar: ninguna se añade hasta que lo decidas.', es: (f) => f.estado === 'rechazada' && f.motivo === 'interna' },
  { id: 'revisar', titulo: 'Por revisar', ayuda: 'Algo no se ha leído con seguridad. Corrígelo o toca «Está bien».', es: (f) => f.estado === 'por_revisar' },
  { id: 'no', titulo: 'No se pueden añadir', ayuda: 'Cada una dice por qué. Puedes corregirlas.', es: (f) => f.estado === 'rechazada' && !['interna', 'duplicado', 'repetida'].includes(f.motivo) },
  { id: 'duplicadas', titulo: 'Repetidas', ayuda: 'No se importan dos veces.', es: (f) => f.estado === 'rechazada' && ['duplicado', 'repetida'].includes(f.motivo) },
  { id: 'listas', titulo: 'Listas para añadir', ayuda: null, es: (f) => f.estado === 'lista' },
  { id: 'descartadas', titulo: 'No se importan', ayuda: null, es: (f) => f.estado === 'descartada' },
];

/**
 * @param {string}   destino        El nombre del horario de destino (D-I2).
 * @param {object}   borrador       El borrador abierto (Fase 4).
 * @param {function} leerEstado     () => ({ estado }): lo confirmado AHORA (N-1 se compone sobre esto).
 * @param {object}   preparada      La importación que quedó a medias (o null).
 * @param {function} onSalir        (preparada) => void: vuelve al editor sin tocar el borrador.
 * @param {function} onIncorporar   ({ borrador, preparada, incorporadas }) => void.
 */
export default function ImportarHorarioView({
  destino, borrador, leerEstado, hoy, asignaturas = [], accent, preparada: inicial = null, onSalir, onIncorporar,
}) {
  const [preparada, setPreparada] = useState(inicial && inicial.filas && inicial.filas.length ? inicial : null);
  const [paso, setPaso] = useState(preparada ? 'revision' : 'fuente'); // fuente | texto | leyendo | revision
  const [texto, setTexto] = useState('');
  const [lectura, setLectura] = useState({ texto: '', progreso: null });
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const vivo = useRef(true);
  React.useEffect(() => { vivo.current = true; return () => { vivo.current = false; }; }, []);

  const revision = useMemo(() => (preparada
    ? revisarImportacion(leerEstado().estado, borrador, preparada, { hoy, asignaturas })
    : null), [preparada, borrador, hoy, asignaturas, leerEstado]);
  const porId = useMemo(() => new Map((revision ? revision.filas : []).map((f) => [f.id, f])), [revision]);

  const empezarCon = ({ filas, documento = null, error: e }) => {
    if (e) { setError(e); setPaso('fuente'); return; }
    setError(''); setPreparada(prepararImportacion(filas, documento)); setPaso('revision');
  };

  const leerArchivo = async (archivo) => {
    setError(''); setPaso('leyendo'); setLectura({ texto: 'Preparando la lectura…', progreso: null });
    const r = await leerArchivoDeHorario(archivo, {
      onEstado: ({ texto: t, progreso }) => { if (vivo.current) setLectura((x) => ({ texto: t || x.texto, progreso })); },
    });
    if (!vivo.current) return;
    if (r.error) { setError(r.error); setPaso('fuente'); return; }
    empezarCon(filasDeLectura({ paginas: r.paginas }));
  };

  const volver = (
    <button type="button" onClick={() => onSalir(preparada)} data-importar-volver=""
      className="back-bar inline-flex items-center gap-1.5 pl-2.5 pr-3.5 py-1.5 rounded-full text-sm font-semibold toque-44 active:opacity-60"
      style={{ color: COLORS.textMuted, background: hexToRgba(COLORS.border, 0.35) }}
      aria-label="Volver al borrador">
      <ArrowLeft size={15} aria-hidden="true" /> Borrador
    </button>
  );
  const cabecera = (
    <>
      {volver}
      <SectionTitle sub={`Se añade al borrador de «${destino}». Tu agenda no cambia hasta que lo guardes.`}>Importar un horario</SectionTitle>
    </>
  );

  if (paso === 'leyendo') {
    return (
      <div className="space-y-3" data-importar="leyendo">
        {cabecera}
        <Card className="text-center">
          <GiroDeCarga texto={lectura.texto || 'Leyendo…'} size={22} color={accent} />
          <p className="text-sm font-semibold mt-2" style={{ color: COLORS.text }} data-importar-leyendo="">
            {lectura.texto}{typeof lectura.progreso === 'number' ? ` ${Math.round(lectura.progreso * 100)} %` : ''}
          </p>
          <p className="text-xs mt-1" style={{ color: COLORS.textMuted }}>{TEXTOS_OCR.privado}</p>
        </Card>
      </div>
    );
  }

  if (paso === 'revision' && revision) {
    const c = revision.cuenta;
    /* C-102 — las asignaturas, derivadas de las clases (en el orden en que se ven), y la persona de este contexto. */
    const enOrden = GRUPOS.flatMap((g) => revision.filas.filter(g.es));
    const asigs = asignaturasDeImportacion(enOrden, { ...opcionesDeAsignaturas(preparada), asignaturas });
    const asigDe = new Map(asigs.flatMap((a) => a.sesiones.map((id) => [id, a])));
    const separadas = new Set(opcionesDeAsignaturas(preparada).separadas);
    const persona = (contextoHorario(preparada.documento && preparada.documento.contexto) || {}).persona || 'profesor/a';
    const cambiar = (fn) => { setAviso(''); setPreparada(fn); };
    const sesiones = c.lista + c.por_revisar + c.rechazada;
    const profesores = new Set(asigs.flatMap((a) => a.profesores.map((t) => t.texto.toUpperCase()))).size;
    const incorporar = () => {
      const r = incorporarImportacion(leerEstado().estado, borrador, preparada, { hoy, asignaturas });
      if (r.error) { setAviso(r.error); return; }
      if (!r.incorporadas.length) { setAviso('No hay filas listas para añadir.'); return; }
      onIncorporar({ borrador: r.borrador, preparada: r.preparada.filas.length ? r.preparada : null, incorporadas: r.incorporadas, destino: r.destino || null });
    };
    return (
      <div className="space-y-3" data-importar="revision">
        {cabecera}
        {revision.error ? (
          <Card><p className="text-sm" style={{ color: COLORS.warning }}>{revision.error}</p></Card>
        ) : (
          <>
            {/* C-102 — el resumen: qué se ha reconocido y qué queda. */}
            <Card>
              <div data-importar-resumen="" data-importar-sesiones={sesiones} data-importar-asignaturas-n={asigs.length} data-importar-profesores-n={profesores}>
                <p className="text-sm font-semibold" style={{ color: COLORS.text }}>
                  {`${sesiones} ${sesiones === 1 ? 'clase' : 'clases'} · ${asigs.length} ${asigs.length === 1 ? 'asignatura' : 'asignaturas'} · ${profesores} ${persona === 'profesor/a' ? (profesores === 1 ? 'profesor/a' : 'profesores') : persona}`}
                </p>
                <p className="text-xs" style={{ color: COLORS.textMuted }} data-importar-cuenta={`${c.lista}/${c.por_revisar}/${c.rechazada}/${c.descartada}`}>
                  {`${c.lista} ${c.lista === 1 ? 'lista' : 'listas'} · ${c.por_revisar} por revisar · ${c.rechazada} sin poder añadir · ${c.descartada} sin importar`}
                </p>
              </div>
            </Card>
            <DocumentoImportado preparada={preparada} accent={accent} nuevo={destinoEsNuevo(borrador)} destino={destino}
              onDescanso={(id, si) => { setAviso(''); setPreparada((p) => elegirDescanso(p, id, si)); }}
              onNombre={(t) => { setAviso(''); setPreparada((p) => nombrarHorario(p, t)); }}
              temaActual={temaDelBorrador(borrador)}
              onTema={(t) => { setAviso(''); setPreparada((p) => elegirTemaDeImportacion(p, t)); }}
              onContexto={(id) => { setAviso(''); setPreparada((p) => confirmarContexto(p, id)); }}
              onVersiones={(v) => { setAviso(''); setPreparada((p) => decidirVersiones(p, v)); }} />
            <PorDecidir filas={enOrden} porId={porId} asigs={asigs} persona={persona}
              onElegir={(id, k) => cambiar((p) => elegirOpcion(p, id, k))}
              onOrtografia={(clave, w) => cambiar((p) => elegirOrtografia(p, clave, w))}
              onGuardarProfesores={() => cambiar((p) => guardarProfesores(p))}
              onResolver={(id, d) => cambiar((p) => resolverProfesores(p, id, d))} />
            {asigs.length > 0 && (
              <div className="space-y-2" data-importar-asignaturas={asigs.length}>
                <p className="text-sm font-semibold px-1" style={{ color: COLORS.text }}>{`Asignaturas (${asigs.length})`}</p>
                <p className="text-xs px-1" style={{ color: COLORS.textMuted }}>Cada asignatura reúne sus clases. Lo que cambies aquí vale para todas ellas.</p>
                {asigs.map((a) => (
                  <TarjetaAsignatura key={a.id} a={a} porId={porId} persona={persona} separada={separadas.has(a.id)}
                    onRenombrar={(id, t) => cambiar((p) => renombrarAsignatura(p, id, t))}
                    onSeparar={(id, si) => cambiar((p) => separarAsignatura(p, id, si))}
                    onProfesor={(id, t) => {
                      const r = cambiarProfesorDeAsignatura(preparada, id, t);
                      cambiar(() => r.preparada);
                      return r.conservadas;
                    }} />
                ))}
              </div>
            )}
            <p className="text-sm font-semibold px-1 pt-1" style={{ color: COLORS.text }}>Clases</p>
            {GRUPOS.map((g) => {
              const filas = revision.filas.filter(g.es);
              if (!filas.length) return null;
              return (
                <div key={g.id} className="space-y-2" data-importar-grupo={g.id}>
                  <p className="text-sm font-semibold px-1" style={{ color: COLORS.text }}>{`${g.titulo} (${filas.length})`}</p>
                  {g.ayuda && <p className="text-xs px-1" style={{ color: COLORS.textMuted }}>{g.ayuda}</p>}
                  {filas.map((f) => (
                    <FilaImportada key={`${f.id}-${f.dia}-${f.inicio}-${f.fin}-${f.nombre}-${f.persona || ''}`} fila={f} porId={porId} accent={accent}
                      persona={persona} asignatura={asigDe.get(f.id) || null}
                      onCorregir={(id, campos) => cambiar((p) => corregirFila(p, id, campos))}
                      onMarcar={(id, m) => cambiar((p) => marcarFila(p, id, m))}
                      onProfesorDeSesion={(id, t) => cambiar((p) => cambiarProfesorDeSesion(p, id, t))} />
                  ))}
                </div>
              );
            })}
            {aviso && <p role="status" className="text-xs px-1" style={{ color: COLORS.warning }}>{aviso}</p>}
            <div data-importar-anadir="">
              <PrimaryButton accent={accent} disabled={!c.lista} onClick={incorporar}>
                {c.lista ? `Añadir ${c.lista} al borrador` : 'Nada listo para añadir'}
              </PrimaryButton>
              {c.lista > 0 && (c.por_revisar + c.rechazada) > 0 && (
                <p className="text-xs mt-1 px-1" style={{ color: COLORS.textMuted }}>
                  Las que no están listas se quedan aquí para corregirlas: no se añaden.
                </p>
              )}
            </div>
            <button type="button" onClick={() => { setPreparada(null); setPaso('fuente'); setAviso(''); }} data-importar-otra=""
              className="text-xs font-semibold toque-44" style={{ color: accent }}>
              Empezar con otra foto o texto
            </button>
          </>
        )}
      </div>
    );
  }

  /* ── Elegir de dónde: foto o PDF, o texto pegado ── */
  return (
    <div className="space-y-3" data-importar={paso}>
      {cabecera}
      {error && (
        <div role="alert" className="rounded-xl px-3 py-2 text-xs" data-importar-error=""
          style={{ background: hexToRgba(COLORS.warning, 0.1), border: `1px solid ${hexToRgba(COLORS.warning, 0.3)}`, color: COLORS.text }}>
          {error}
        </div>
      )}
      {paso === 'texto' ? (
        <Card>
          <div data-importar-texto="">
            <Field label="Pega aquí tu horario">
              <Textarea rows={8} value={texto} onChange={(e) => { setTexto(e.target.value); setError(''); }} data-importar-campo="texto" />
            </Field>
            <p className="text-xs mb-2" style={{ color: COLORS.textMuted }}>{TEXTOS_PANTALLA_IMPORTAR.formato}</p>
            <div className="flex flex-wrap gap-2">
              <Boton disabled={!texto.trim()} onClick={() => empezarCon(filasDeLectura({ texto }))} data-importar-leer-texto="">Leer el texto</Boton>
              <Boton onClick={() => { setPaso('fuente'); setError(''); }}>Cancelar</Boton>
            </div>
          </div>
        </Card>
      ) : (
        <div className="space-y-2">
          <SelectorDeArchivos clase="imagen" accept={ACEPTA_IMAGEN_O_PDF} maxBytes={25 * MB} onElegir={(l) => { if (l[0]) leerArchivo(l[0]); }}>
            {({ abrir }) => (
              <button type="button" onClick={abrir} data-importar-foto=""
                className="w-full text-left rounded-xl px-3 py-3 toque-44" style={{ background: COLORS.surface, border: `1px solid ${COLORS.border}` }}>
                <span className="flex items-center gap-2 text-sm font-semibold" style={{ color: COLORS.text }}><Camera size={16} aria-hidden="true" /> Desde una foto o un PDF</span>
                <span className="block text-xs mt-0.5" style={{ color: COLORS.textMuted }}>{TEXTOS_OCR.privado}</span>
              </button>
            )}
          </SelectorDeArchivos>
          <button type="button" onClick={() => { setPaso('texto'); setError(''); }} data-importar-pegar=""
            className="w-full text-left rounded-xl px-3 py-3 toque-44" style={{ background: COLORS.surface, border: `1px solid ${COLORS.border}` }}>
            <span className="flex items-center gap-2 text-sm font-semibold" style={{ color: COLORS.text }}><ClipboardPaste size={16} aria-hidden="true" /> Pegar una tabla o un texto</span>
            <span className="block text-xs mt-0.5" style={{ color: COLORS.textMuted }}>Desde una hoja de cálculo o un documento.</span>
          </button>
        </div>
      )}
    </div>
  );
}
