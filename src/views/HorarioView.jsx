// ============================================================================
// HT · Fase 3/12 — EL EDITOR VISUAL
//
// *"El usuario ve una cuadrícula sencilla. El sistema se encarga de toda la
// complejidad."* (apartado 1)
//
// Toda la complejidad está en `horarioEditor.js`, que es puro y tiene 132
// comprobaciones. Aquí solo se pinta y se llama. Esta pantalla **no calcula ni
// un solape ni un conflicto**: los pide.
//
// ── LAS DOS DECISIONES QUE MÁS SE NOTAN ────────────────────────────────────
//
// **1. Modo consulta y modo edición** (apartado 35). *"MODO CONSULTA: el horario
// se ve limpio, no aparecen controles innecesarios."* En un iPhone eso no es
// estética: los botones de añadir columna, mover y borrar ocupan la mitad de la
// pantalla, y el 95 % de las veces Josué solo quiere mirar qué tiene ahora.
//
// **2. La columna de horas se queda fija** (apartado 7). Con siete días no caben
// en 390 px, así que la cuadrícula se desplaza — y si la hora se fuera con ella,
// a mitad de scroll no se sabría qué franja se está mirando.
//
// ── LO QUE NO HACE, Y POR QUÉ ──────────────────────────────────────────────
//
// · **No hay botón de Guardar** (apartado 36). Cada operación entra por
//   `snapshotAndSave`, que ya guarda y ya alimenta el "Deshacer" global.
// · **No hay drag & drop.** El apartado 25 lo pide *"en dispositivos
//   compatibles"*, y el 26 exige que en móvil exista igualmente "Mover a…". Se
//   ha construido **lo segundo**, que es lo que Josué va a usar de verdad desde
//   el iPhone; el arrastre puede añadirse encima sin tocar nada, porque acaba en
//   la misma función `moverBloque`.
// ============================================================================

/* 🛡 E1-R · R3 — el motivo y las frases de Horarios sin el protocolo del servidor. */
import { MOTIVO_PROTOCOLO_HORARIO, TEXTOS_PROTOCOLO } from '../lib/escritorOperaciones';
import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Calendar, Plus, ChevronLeft, ChevronRight, ArrowLeft, Trash2, Copy,
  Pencil, Eye, EyeOff, AlertTriangle, Check, MoveRight, X, GripVertical, Star, Share,
} from 'lucide-react';
import { LatidoAlMarcar, CambioDeContenido } from '../components/motion';
import { CambiarFecha } from '../components/quickAdd';
import { lineaDeTiempoDelDia } from '../lib/lineaDeTiempoDia';
import { semanaDeLaAgenda } from '../lib/semanaHorario';
import { temporadasDe, alcanceDeFranja } from '../lib/temporadasHorario';
import { COLORS } from '../tokens';
import { hexToRgba, todayISO, addDays } from '../lib/helpers';
import { Card, SectionTitle, Field, TextInput, Select, PrimaryButton, GhostBtn, ListRow } from '../components/ui';
import { TIPOS_HORARIO, DIAS_SEMANA, diaDeFecha, duracionMinutos, normalizarHora, normalizarHorarioTop } from '../lib/horario';
import {
  PLANTILLAS_HORARIO, columnasDe, filasDe,
  contarEnColumna, contarEnFila, anadirColumna, editarColumna, alternarColumna, moverColumna,
  anadirFila, editarFila, eliminarFila,
  crearBloqueRapido, sugerencias, describirConflicto,
  ALCANCES, editarBloque, moverBloque, duplicarBloque, eliminarBloque,
  duplicarDia, vaciarDia, VISTAS_HORARIO, rejillaSemana, vistaAgenda,
  resumenEditor, PALETA_ACTIVIDADES,
} from '../lib/horarioEditor';
// Entrega 3 · F5 — la separación entre planificación y mis horarios, y el
// borrado real que faltaba (`eliminarHorario` existía y no la llamaba nadie).
import {
  seccionHorario, impactoEliminarHorario, eliminarDeVerdad, VACIO_HORARIOS,
} from '../lib/misHorarios';
// 🗂 Horarios F3 · paso 4 — recuperar del archivo lo deja DESACTIVADO (docs/20 §7.3, C-92 punto 5).
import { aplicarAccionDeGestion, crearHorarioNuevo, textoDeHecho } from '../lib/gestionHorarios';
import { comprobarCambio, TEXTOS_CAMBIO } from '../lib/activarHorario';
import {
  DENSIDADES, densidad, leerVisual, guardarVisual,
  cicloDe, guardarCiclo, semanaDelCiclo, gruposDe,
  INTERVALOS, generarFranjas, impactoRegenerarFranjas, regenerarFranjas,
  archivarHorario, horariosActivos, horariosArchivados,
  buscarEnHorario, resumenEstructura, describirProblema,
} from '../lib/horarioEstructura';
import {
  ICONOS_ACTIVIDAD, iconoDe, fichaActividad, impactoEliminarActividad, horasYMinutos,
  editarActividad, alternarFavorita, archivarActividad, duplicarActividad,
  eliminarActividadDefinitiva, actividadesOrdenadas, gruposDe as gruposDeActividades,
} from '../lib/actividades';
import { contextoTemporal, describirMinutos, opcionesReprogramar, modoHoy } from '../lib/hoy';
import {
  mochilaDeFecha, progresoMochila, marcarPreparado, prepararTodo, vaciarPreparacion,
  anadirAMano, quitarDeMochila,
} from '../lib/mochila';
import {
  tablonDelDia, marcarCompletada, previsualizar, ejecutar, deshacer, ejecutarTodo,
  historialDe, explicarAccion, puedeDeshacerse, resumenAutomatizaciones,
} from '../lib/automatizaciones';
import {
  ordenarPorPrioridad, planDeEstudio, explicarPlan, planAlternativo, compararPlanes,
  huecosParaMover, detectarSobrecarga, aplicarPlan, previsualizarPlan, describirAccion,
} from '../lib/planificador';
import {
  avisosAMandar, registrarEnviado, centroDeAvisos, marcarLeido, archivarAviso,
  marcarTodosLeidos, posponer, MINUTOS_SNOOZE, tipoAviso, resumenNocturno,
} from '../lib/avisosHorario';
import { informe, recomendaciones } from '../lib/analiticaHorario';
import { exportarHorario, revisarImportacion, importarHorario, estadoDelModulo } from '../lib/horarioTop';
import { notificarSiCorresponde } from '../lib/notificaciones';
import { DiagnosticoHorariosEntrada, AvisoSoloLecturaHorario } from '../components/diagnosticoHorarioPanel';
// 🛡 Horarios A-bis — los avisos de la guardia del horario y su pantalla de consulta (solo lectura).
import { CambiosApartadosEntrada } from '../components/cambiosApartados';
import HojaExportarHorario from '../components/exportarHorarioVisual';
import CuadriculaHorario from '../components/CuadriculaHorario';
import { piezasDeLaSemana, tituloDeHorarios, temaDeHorarios } from '../lib/cuadriculaHorario';
import { AvisoGuardiaHorario, ConsultaGuardiaHorarioEntrada, esMotivoDeGuardia, AvisoConflictoHorario, AvisoApartadaPendiente, esMotivoDeConflicto } from '../components/guardiaHorarioPanel';

const plural = (n, uno, varios) => (n === 1 ? uno : varios);
const fechaCorta = (iso) => iso.split('-').reverse().slice(0, 2).join('/');

/* ===========================================================================
   CREAR UN HORARIO (apartados 2 y 3)
   ===========================================================================
   *"Al pulsarla aparecerá una configuración inicial extremadamente sencilla."*
   Tres campos y una plantilla. Todo lo demás se cambia después.
   🗂 Horarios F3 · paso 5 — se exporta para que «Mis horarios» use ESTE formulario (no uno segundo).
   🗂 F4-6 (`docs/20` §8.2, DC-24) — «¿Desde dónde?»: las plantillas de siempre (`PLANTILLAS_HORARIO`) como botones, no
   en una lista desplegable, y, solo si quien lo usa pasa `copiables` (Mis horarios), «Copiar uno de mis horarios». Con
   la copia no se pregunta «De qué es»: es el del horario copiado. `onCrear` recibe `{ nombre, tipo, plantillaId }` o
   `{ nombre, copiarDe }`; crear y guardar siguen siendo de quien lo usa. «Una plantilla tuya» no sale: todavía no hay
   pantalla para guardarlas (regla 8, DC-23). */
export function CrearHorario({ accent, onCrear, onCancelar, copiables = null }) {
  const [nombre, setNombre] = useState('');
  /* B-2 — si no se ha podido crear (solo lectura, datos), se dice aquí y el formulario sigue abierto. */
  const [error, setError] = useState('');
  const [tipo, setTipo] = useState('escolar');
  const [plantillaId, setPlantillaId] = useState('colegio');
  const lista = Array.isArray(copiables) ? copiables : [];
  const [copiarDe, setCopiarDe] = useState(null);
  const copiando = copiarDe !== null && lista.some((h) => h.id === copiarDe);
  const opcion = (clave, activa, onClick, contenido, datos) => (
    <button key={clave} type="button" onClick={onClick} aria-pressed={activa} {...datos}
      className="px-3 py-2 rounded-xl text-left toque-44 active:opacity-70"
      style={{ background: activa ? hexToRgba(accent, 0.16) : hexToRgba(COLORS.border, 0.3), border: `1px solid ${activa ? accent : 'transparent'}`, color: COLORS.text }}>
      {contenido}
    </button>
  );

  return (
    <Card>
      <p className="text-sm font-semibold mb-3" style={{ color: COLORS.text }}>Nuevo horario</p>
      <Field label="Nombre">
        <TextInput value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Instituto, Gimnasio, Estudio…" />
      </Field>
      {!copiando && (
        <Field label="De qué es">
          <Select value={tipo} onChange={(e) => setTipo(e.target.value)}>
            {TIPOS_HORARIO.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
          </Select>
        </Field>
      )}
      <p className="text-xs font-semibold mb-1.5" style={{ color: COLORS.textMuted }} id="crear-horario-desde">¿Desde dónde?</p>
      <div className="flex flex-wrap gap-2 mb-2" role="group" aria-labelledby="crear-horario-desde">
        {PLANTILLAS_HORARIO.map((p) => opcion(p.id, !copiando && plantillaId === p.id, () => { setPlantillaId(p.id); setCopiarDe(null); },
          <><span className="block text-xs font-semibold">{p.label}</span><span className="block text-[10px]" style={{ color: COLORS.textMuted }}>{p.sub}</span></>,
          { 'data-crear-plantilla': p.id }))}
        {lista.length > 0 && opcion('copiar', copiando, () => setCopiarDe(copiando ? copiarDe : lista[0].id),
          <span className="block text-xs font-semibold">Copiar uno de mis horarios</span>, { 'data-crear-copiar': '' })}
      </div>
      {copiando && (
        <Field label="Cuál">
          <Select value={copiarDe} onChange={(e) => setCopiarDe(e.target.value)} data-crear-copiar-de="">
            {lista.map((h) => <option key={h.id} value={h.id}>{h.nombre}</option>)}
          </Select>
        </Field>
      )}
      <p className="text-[11px] mb-3" style={{ color: COLORS.textMuted }}>
        {copiando
          ? 'Se copian sus días, franjas y actividades; el que copias no cambia. Las fechas y los días sueltos no se copian.'
          : 'Es solo un punto de partida: los días y las horas se cambian después.'}
      </p>
      {error && <p className="text-xs mb-2" role="alert" style={{ color: COLORS.negative }}>{error}</p>}
      <div className="flex gap-2">
        <PrimaryButton accent={accent} onClick={() => {
          const r = onCrear(copiando ? { nombre, copiarDe } : { nombre, tipo, plantillaId });
          setError(r && r.error ? r.error : '');
        }}>Crear</PrimaryButton>
        <div style={{ width: 110, flexShrink: 0 }}>
          <GhostBtn onClick={onCancelar}>Cancelar</GhostBtn>
        </div>
      </div>
    </Card>
  );
}

/* ===========================================================================
   UN BLOQUE EN LA CUADRÍCULA (apartado 33)
   ===========================================================================
   *"El bloque no deberá llenarse de información. En la cuadrícula deberá
   aparecer únicamente lo importante."*

   Nombre y poco más. El aula, el profesor y el material se ven al abrirlo — con
   cinco días y seis franjas delante, una celda con cuatro líneas hace la
   cuadrícula ilegible.

   Y **el color no es lo único que lo identifica** (apartado 60): siempre hay
   nombre. Una actividad no se reconoce solo por ser roja. */
function BloqueCelda({ bloque, accent, compacto = false, onAbrir }) {
  const color = bloque.color || accent;
  return (
    <button
      onClick={onAbrir}
      className="w-full rounded-lg px-1.5 py-1 text-left"
      style={{
        background: hexToRgba(color, 0.16),
        // El borde izquierdo es lo que da el color sin teñir el texto: sobre un
        // fondo tintado, el texto del tema sigue siendo legible en claro y en
        // oscuro (apartado 61).
        borderLeft: `3px solid ${color}`,
        minHeight: compacto ? 30 : 38,
      }}
      aria-label={`${bloque.titulo}, ${bloque.inicio} a ${bloque.fin}`}
    >
      <p className="text-[10px] font-semibold leading-tight truncate" style={{ color: COLORS.text }}>{bloque.titulo}</p>
      {!compacto && bloque.aula && (
        <p className="text-[9px] truncate" style={{ color: COLORS.textMuted }}>{bloque.aula}</p>
      )}
    </button>
  );
}

/* ===========================================================================
   LA CUADRÍCULA (apartados 4, 6 y 7)
   ===========================================================================
   *"La columna de horas deberá poder permanecer fija mientras se desplazan los
   días."* Se resuelve con la hora fuera del contenedor que hace scroll, no con
   `position: sticky` — en iOS, `sticky` dentro de un scroll horizontal es
   irregular, y aquí la solución simple es además la robusta. */
function Cuadricula({ rejilla, accent, edicion, visual, onCelda, onBloque, onMenuColumna }) {
  const { columnas, celdas } = rejilla;
  if (!columnas.length) {
    return (
      <Card className="text-center">
        <p className="text-sm" style={{ color: COLORS.textMuted }}>Este horario todavía no tiene días.</p>
      </Card>
    );
  }

  const ANCHO_HORA = 46;
  // HT F4 · apartados 22, 23 y 59 — la densidad y el zoom son de ESTE aparato.
  // El alto de fila sale de la densidad; el zoom lo escala y también el ancho,
  // porque un zoom que solo estirara hacia abajo dejaría las columnas ilegibles.
  const escala = (visual?.zoom || 100) / 100;
  const ALTO = Math.round(densidad(visual?.densidad).alto * escala);
  const ANCHO_COL = columnas.length <= 5 && escala <= 1 ? 0 : Math.round(92 * escala);

  return (
    <>
    {/* D-I9 — la cuadrícula enseña y cambia las horas de la temporada principal: se dice, para que nadie corrija aquí
        una hora de septiembre y junio creyendo que es la suya. */}
    {rejilla.temporada && (
      <p className="text-[11px] mb-2" style={{ color: COLORS.textMuted }} data-rejilla-temporada={rejilla.temporada.id}>
        Horas de {rejilla.temporada.nombre}. Las de las demás temporadas se ven en Día y Semana, y se cambian en el editor de este horario.
      </p>
    )}
    <div className="flex" style={{ gap: 4 }}>
      {/* La columna de horas, fuera del scroll. */}
      <div style={{ width: ANCHO_HORA, flexShrink: 0 }}>
        <div style={{ height: 26 }} aria-hidden="true" />
        {celdas.map(({ fila }) => (
          <div key={fila.id} className="flex flex-col justify-center" style={{ height: ALTO }}>
            <p className="text-[10px] font-semibold leading-none" style={{ color: COLORS.text }}>{fila.inicio}</p>
            <p className="text-[9px] leading-none mt-0.5" style={{ color: COLORS.textMuted }}>{fila.fin}</p>
          </div>
        ))}
      </div>

      {/* Y los días, que sí se desplazan. */}
      <div className="flex-1 overflow-x-auto" style={{ WebkitOverflowScrolling: 'touch' }}>
        <div style={{ minWidth: ANCHO_COL ? columnas.length * ANCHO_COL : '100%' }}>
          <div className="flex" style={{ gap: 4, height: 26 }}>
            {columnas.map((c) => (
              <div key={c.id} className="flex-1 flex items-center justify-center gap-1" style={{ minWidth: ANCHO_COL || 0 }}>
                <p className="text-[10px] font-semibold truncate" style={{ color: COLORS.textMuted }}>
                  {c.corto || c.nombre}
                </p>
                {edicion && (
                  <button onClick={() => onMenuColumna(c)} className="p-0.5" aria-label={`Opciones de ${c.nombre}`}>
                    <GripVertical size={11} style={{ color: COLORS.textMuted }} />
                  </button>
                )}
              </div>
            ))}
          </div>

          {celdas.map(({ fila, celdas: fils }) => (
            <div key={fila.id} className="flex" style={{ gap: 4, height: ALTO }}>
              {fils.map((celda) => (
                <div key={celda.columna.id} className="flex-1 py-0.5" style={{ minWidth: ANCHO_COL || 0 }}>
                  {/* D-I10 — un descanso se ve como tal solo los días en que existe; no es un hueco donde crear nada. */}
                  {celda.descanso && celda.bloques.length === 0 ? (
                    <div className="w-full h-full rounded-lg flex items-center justify-center" style={{ background: COLORS.surface2 }} data-rejilla-descanso={celda.columna.dia || ''}>
                      <span className="text-[9px] truncate" style={{ color: COLORS.textMuted }}>{celda.descanso}</span>
                    </div>
                  ) : celda.bloques.length === 0 ? (
                    /* 🔎 Entrega A — sin `onCelda` (solo lectura) la celda vacía es un
                       hueco, no un botón que no haría nada. */
                    onCelda ? (
                      <button
                        onClick={() => onCelda(celda.columna, fila)}
                        className="w-full h-full rounded-lg"
                        style={{ border: `1px dashed ${COLORS.border}`, opacity: edicion ? 1 : 0.35 }}
                        aria-label={`Añadir en ${celda.columna.nombre} a las ${fila.inicio}`}
                      />
                    ) : (
                      <div className="w-full h-full rounded-lg" style={{ border: `1px dashed ${COLORS.border}`, opacity: 0.35 }} aria-hidden="true" />
                    )
                  ) : (
                    <div className="h-full flex flex-col" style={{ gap: 2 }}>
                      {celda.bloques.map((b) => (
                        <BloqueCelda key={b.id} bloque={b} accent={accent} compacto={celda.bloques.length > 1} onAbrir={() => onBloque(b)} />
                      ))}
                    </div>
                  )}
                  {/* Apartado 29 — el conflicto se ve sin entrar en nada. */}
                  {celda.conflicto && (
                    <p className="text-[9px] flex items-center gap-0.5 mt-0.5" style={{ color: COLORS.negative }}>
                      <AlertTriangle size={8} /> Choque
                    </p>
                  )}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
    </>
  );
}

/* ===========================================================================
   CREAR UN BLOQUE ESCRIBIENDO (apartados 15, 16 y 17)
   ===========================================================================
   *"Tocar celda → escribir «Matemáticas» → Enter."* Un campo y nada más. Los
   campos avanzados son de la fase 4; aquí lo que importa es que montar un
   horario entero sean minutos. */
function NuevoBloque({ estado, columna, fila, accent, asignaturas, onCrear, onCerrar }) {
  const [texto, setTexto] = useState('');
  const [error, setError] = useState('');
  const [conflicto, setConflicto] = useState(null);

  const sugeridas = useMemo(() => sugerencias(estado, texto, { asignaturas }), [estado, texto, asignaturas]);

  const crear = (nombre) => {
    const r = onCrear(nombre || texto);
    if (r?.error) { setError(r.error); setConflicto(r.conflictos ? describirConflicto(estado, r.conflictos, { asignaturas }) : null); return; }
    onCerrar();
  };

  return (
    <Card style={{ border: `1px solid ${accent}` }}>
      <p className="text-xs font-semibold mb-1" style={{ color: COLORS.text }}>
        {columna.nombre} · {fila.inicio}–{fila.fin}
      </p>
      <TextInput
        value={texto}
        onChange={(e) => { setTexto(e.target.value); setError(''); setConflicto(null); }}
        onKeyDown={(e) => { if (e.key === 'Enter') crear(); }}
        placeholder="Matemáticas"
        autoFocus
      />

      {/* Apartado 17 — al escribir "Mate" se sugiere lo que ya existe, para no
          crear una segunda Matemáticas. */}
      {sugeridas.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-2">
          {sugeridas.map((s) => (
            <button
              key={`${s.origen}:${s.id}`}
              onClick={() => crear(s.nombre)}
              className="px-2 py-1 rounded-lg text-[11px] font-semibold"
              style={{ background: COLORS.surface2, color: COLORS.text, border: `1px solid ${COLORS.border}` }}
            >
              {s.nombre}
              {s.origen === 'estudios' && <span className="ml-1" style={{ color: COLORS.textMuted }}>· de Estudios</span>}
            </button>
          ))}
        </div>
      )}

      {error && <p className="text-xs mt-2" style={{ color: COLORS.negative }}>{error}</p>}
      {conflicto && (
        <div className="mt-1.5">
          {conflicto.map((c) => (
            <p key={c.id} className="text-[11px]" style={{ color: COLORS.textMuted }}>
              Ya está {c.titulo} de {c.inicio} a {c.fin}.
            </p>
          ))}
          {/* 🛡 B-1 (2026-11-30) — ya no hay «Ponerlo igualmente»: una coincidencia nueva se bloquea sin forma de
              saltarla (`docs/20` §10.1, C-92 punto 7). Para guardarlo, se cambia la hora o el día. */}
          <p className="text-[11px] mt-1" style={{ color: COLORS.textMuted }}>Para guardarlo, cambia la hora o el día, o revisa la otra actividad.</p>
        </div>
      )}

      <div className="flex gap-2 mt-3">
        <PrimaryButton accent={accent} onClick={() => crear()}>Añadir</PrimaryButton>
        <div style={{ width: 110, flexShrink: 0 }}>
          <GhostBtn onClick={onCerrar}>Cancelar</GhostBtn>
        </div>
      </div>
    </Card>
  );
}

/* ===========================================================================
   EL PANEL DE UN BLOQUE (apartados 20, 41, 52 y 53)
   ===========================================================================
   Aquí vive **lo más delicado de la fase**: al cambiar la hora, hay que preguntar
   si es solo hoy o siempre. Si no se pregunta, cambiar "Matemáticas" porque hoy
   hubo un cambio se carga todos los lunes del curso.

   El editor lo impone además desde abajo: sin alcance no escribe. */
function PanelBloque({ bloque, columnas, accent, fecha, onEditar, onMover, onDuplicar, onEliminar, onAbrirActividad, onCerrar, soloLectura = false, temporada = null }) {
  const [modo, setModo] = useState(null);        // 'hora' | 'mover' | 'duplicar' | 'borrar'
  const [inicio, setInicio] = useState(bloque.inicio);
  const [fin, setFin] = useState(bloque.fin);
  const [destino, setDestino] = useState(columnas[0]?.id || '');
  const [error, setError] = useState('');

  const aplicar = (alcance) => {
    /* D-I9 — las horas se cambian en la temporada en la que se abrió la clase (la que se ve), no en otra. */
    const r = onEditar(bloque.id, { inicio, fin }, { alcance, fecha, temporadaId: temporada ? temporada.id : null });
    if (r?.error) { setError(r.error); return; }
    setModo(null); setError('');
  };

  return (
    <Card style={{ border: `1px solid ${bloque.color || accent}` }}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          {/* HT F5 · apartado 29 — el nombre abre la ficha de la actividad: es
              la puerta a su profesor, su material, sus exámenes y sus tareas. */}
          {bloque.actividadId && onAbrirActividad ? (
            <button onClick={() => onAbrirActividad(bloque.actividadId)} className="text-left">
              <p className="text-sm font-semibold truncate" style={{ color: accent }}>{bloque.titulo}</p>
            </button>
          ) : (
            <p className="text-sm font-semibold truncate" style={{ color: COLORS.text }}>{bloque.titulo}</p>
          )}
          <p className="text-xs mt-0.5" style={{ color: COLORS.textMuted }}>{bloque.inicio} – {bloque.fin}</p>
          {temporada && <p className="text-[11px]" style={{ color: COLORS.textMuted }} data-bloque-temporada={temporada.id}>Horas de {temporada.nombre}</p>}
          {/* Apartados 54 y 55 — solo si existen. Nada de filas vacías. */}
          {bloque.aula && <p className="text-[11px] mt-1" style={{ color: COLORS.textMuted }}>Aula {bloque.aula}</p>}
          {bloque.profesor && <p className="text-[11px]" style={{ color: COLORS.textMuted }}>{bloque.profesor}</p>}
        </div>
        <button onClick={onCerrar} className="p-1" aria-label="Cerrar"><X size={14} style={{ color: COLORS.textMuted }} /></button>
      </div>

      {/* 🔎 Entrega A — en solo lectura la clase se consulta: ni una acción que cambie nada. */}
      {!modo && !soloLectura && (
        <div className="flex flex-wrap gap-1.5 mt-3">
          <Accion icono={Pencil} label="Cambiar hora" onClick={() => setModo('hora')} />
          <Accion icono={MoveRight} label="Mover a…" onClick={() => setModo('mover')} />
          <Accion icono={Copy} label="Duplicar en…" onClick={() => setModo('duplicar')} />
          <Accion icono={Trash2} label="Eliminar" tono="negativo" onClick={() => setModo('borrar')} />
        </div>
      )}

      {modo === 'hora' && (
        <div className="mt-3">
          <div className="grid grid-cols-2 gap-2">
            <Field label="Desde"><TextInput value={inicio} onChange={(e) => setInicio(e.target.value)} placeholder="08:00" data-bloque-campo="inicio" /></Field>
            <Field label="Hasta"><TextInput value={fin} onChange={(e) => setFin(e.target.value)} placeholder="09:00" data-bloque-campo="fin" /></Field>
          </div>
          {temporada && (
            <p className="text-[11px] mb-2" style={{ color: COLORS.textMuted }} data-bloque-temporada-editar={temporada.id}>
              Cambias las horas de {temporada.nombre}. Las de las demás temporadas no cambian.
            </p>
          )}
          {/* LA pregunta del apartado 53. Dos botones, sin uno "por defecto". */}
          <p className="text-[11px] mb-2" style={{ color: COLORS.textMuted }}>¿Qué quieres cambiar?</p>
          <div className="flex flex-col gap-2">
            {fecha && (
              <PrimaryButton accent={accent} onClick={() => aplicar(ALCANCES.SOLO_ESTE_DIA)}>
                Solo el {fechaCorta(fecha)}
              </PrimaryButton>
            )}
            <GhostBtn onClick={() => aplicar(ALCANCES.TODOS)}>Todos los días iguales</GhostBtn>
            <GhostBtn onClick={() => { setModo(null); setError(''); }}>Cancelar</GhostBtn>
          </div>
          {error && <p className="text-xs mt-2" style={{ color: COLORS.negative }}>{error}</p>}
        </div>
      )}

      {(modo === 'mover' || modo === 'duplicar') && (
        <div className="mt-3">
          <Field label="¿A qué día?">
            <Select value={destino} onChange={(e) => setDestino(e.target.value)}>
              {columnas.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
            </Select>
          </Field>
          <div className="flex gap-2">
            <PrimaryButton accent={accent} onClick={() => {
              const r = modo === 'mover' ? onMover(bloque.id, destino) : onDuplicar(bloque.id, destino);
              if (r?.error) { setError(r.error); return; }
              setModo(null); onCerrar();
            }}>
              {modo === 'mover' ? 'Mover' : 'Duplicar'}
            </PrimaryButton>
            <div style={{ width: 110, flexShrink: 0 }}><GhostBtn onClick={() => { setModo(null); setError(''); }}>Cancelar</GhostBtn></div>
          </div>
          {error && <p className="text-xs mt-2" style={{ color: COLORS.negative }}>{error}</p>}
        </div>
      )}

      {modo === 'borrar' && (
        <div className="flex items-center gap-3 mt-3">
          <button onClick={() => { onEliminar(bloque.id); onCerrar(); }} className="text-xs font-semibold" style={{ color: COLORS.negative }}>
            Sí, eliminar
          </button>
          <button onClick={() => setModo(null)} className="text-xs font-semibold" style={{ color: COLORS.textMuted }}>Cancelar</button>
        </div>
      )}
    </Card>
  );
}

function Accion({ icono: Icono, label, onClick, tono }) {
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold"
      style={{
        background: COLORS.surface2,
        color: tono === 'negativo' ? COLORS.negative : COLORS.text,
        border: `1px solid ${COLORS.border}`,
      }}
    >
      <Icono size={12} /> {label}
    </button>
  );
}

/* ===========================================================================
   MENÚ DE UNA COLUMNA (apartados 9, 10, 23, 24 y 40)
   ===========================================================================
   *"Antes de eliminar una columna con información se deberá solicitar
   confirmación."* Y el 40: si está vacía, no hace falta. El editor da el número,
   así que aquí se puede distinguir. */
function MenuColumna({ columna, estado, horarioId, columnas, accent, onMover, onOcultar, onDuplicarDia, onVaciar, onEliminar, onCerrar }) {
  const [confirmando, setConfirmando] = useState(null);
  const [destino, setDestino] = useState(columnas.find((c) => c.id !== columna.id)?.id || '');
  const [aviso, setAviso] = useState('');
  const [sustituible, setSustituible] = useState(true);
  const n = contarEnColumna(estado, columna.id);

  return (
    <Card style={{ border: `1px solid ${accent}` }}>
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold" style={{ color: COLORS.text }}>{columna.nombre}</p>
        <button onClick={onCerrar} className="p-1" aria-label="Cerrar"><X size={14} style={{ color: COLORS.textMuted }} /></button>
      </div>
      <p className="text-[11px] mt-0.5 mb-3" style={{ color: COLORS.textMuted }}>
        {n} {plural(n, 'bloque', 'bloques')}
      </p>

      <div className="flex flex-wrap gap-1.5">
        <Accion icono={ChevronLeft} label="Izquierda" onClick={() => onMover(columna.id, 'izquierda')} />
        <Accion icono={ChevronRight} label="Derecha" onClick={() => onMover(columna.id, 'derecha')} />
        <Accion icono={columna.visible === false ? Eye : EyeOff} label={columna.visible === false ? 'Mostrar' : 'Ocultar'} onClick={() => onOcultar(columna.id)} />
        <Accion icono={Copy} label="Copiar día en…" onClick={() => setConfirmando('duplicar')} />
        {n > 0 && <Accion icono={Trash2} label="Vaciar día" tono="negativo" onClick={() => setConfirmando('vaciar')} />}
        <Accion icono={Trash2} label="Eliminar día" tono="negativo" onClick={() => setConfirmando(n > 0 ? 'eliminar' : 'eliminar_ya')} />
      </div>

      {confirmando === 'duplicar' && (
        <div className="mt-3">
          <Field label="Copiarlo en">
            <Select value={destino} onChange={(e) => setDestino(e.target.value)}>
              {columnas.filter((c) => c.id !== columna.id).map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
            </Select>
          </Field>
          <div className="flex gap-2">
            <PrimaryButton accent={accent} onClick={() => {
              const r = onDuplicarDia(columna.id, destino, false);
              /* B-1 — «Sustituir lo que hay» solo si lo que lo impide es que ese día ya tiene clases; una coincidencia
                 con otra actividad no se sustituye: se dice y no se guarda. */
              if (r?.error) { setAviso(r.error); setSustituible(!r.coincidencia); return; }
              setConfirmando(null); onCerrar();
            }}>Copiar</PrimaryButton>
            <div style={{ width: 110, flexShrink: 0 }}><GhostBtn onClick={() => { setConfirmando(null); setAviso(''); }}>Cancelar</GhostBtn></div>
          </div>
          {aviso && (
            <div className="mt-2">
              <p className="text-xs" role="alert" style={{ color: COLORS.negative }}>{aviso}</p>
              {sustituible && (
                <button onClick={() => {
                  const r = onDuplicarDia(columna.id, destino, true);
                  if (r?.error) { setAviso(r.error); setSustituible(false); return; }
                  setConfirmando(null); onCerrar();
                }}
                  className="text-[11px] font-semibold mt-1" style={{ color: accent }}>
                  Sustituir lo que hay
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {(confirmando === 'vaciar' || confirmando === 'eliminar') && (
        <div className="mt-3">
          <p className="text-xs mb-2" style={{ color: COLORS.textMuted }}>
            {confirmando === 'vaciar'
              ? `Este día tiene ${n} ${plural(n, 'bloque', 'bloques')}. ¿Los quito del horario?`
              : `Al eliminar el día se van también sus ${n} ${plural(n, 'bloque', 'bloques')}.`}
          </p>
          <div className="flex items-center gap-3">
            <button onClick={() => {
              if (confirmando === 'vaciar') onVaciar(columna.id); else onEliminar(columna.id);
              setConfirmando(null); onCerrar();
            }} className="text-xs font-semibold" style={{ color: COLORS.negative }}>
              Sí, hazlo
            </button>
            <button onClick={() => setConfirmando(null)} className="text-xs font-semibold" style={{ color: COLORS.textMuted }}>Cancelar</button>
          </div>
        </div>
      )}

      {/* Apartado 40 — una columna vacía se borra sin ceremonia. */}
      {confirmando === 'eliminar_ya' && (() => { onEliminar(columna.id); onCerrar(); return null; })()}
    </Card>
  );
}

/* ===========================================================================
   FRANJAS (apartados 11, 12 y 13)
   =========================================================================== */
function PanelFranjas({ horario, estado, accent, onAnadir, onEditar, onEliminar }) {
  const [editando, setEditando] = useState(null);
  const [inicio, setInicio] = useState('');
  const [fin, setFin] = useState('');
  const filas = filasDe(horario);

  return (
    <Card>
      <SectionTitle sub="Se pueden cambiar y no todas tienen que durar lo mismo">Franjas horarias</SectionTitle>
      {filas.map((f, i) => {
        const n = contarEnFila(estado, horario.id, f);
        return editando === f.id ? (
          <div key={f.id} className="py-2">
            <div className="grid grid-cols-2 gap-2">
              <Field label="Desde"><TextInput value={inicio} onChange={(e) => setInicio(e.target.value)} /></Field>
              <Field label="Hasta"><TextInput value={fin} onChange={(e) => setFin(e.target.value)} /></Field>
            </div>
            <div className="flex items-center gap-3">
              <button onClick={() => { onEditar(f.id, { inicio, fin }); setEditando(null); }} className="text-xs font-semibold" style={{ color: accent }}>Guardar</button>
              <button onClick={() => setEditando(null)} className="text-xs font-semibold" style={{ color: COLORS.textMuted }}>Cancelar</button>
              <button onClick={() => { onEliminar(f.id); setEditando(null); }} className="text-xs font-semibold ml-auto" style={{ color: COLORS.negative }}>
                Eliminar{n > 0 ? ` (${n} ${plural(n, 'bloque', 'bloques')} se quedan sin franja)` : ''}
              </button>
            </div>
          </div>
        ) : (
          <ListRow key={f.id} last={i === filas.length - 1} onClick={() => { setEditando(f.id); setInicio(f.inicio); setFin(f.fin); }}>
            <span className="text-xs font-semibold" style={{ color: COLORS.text }}>{f.inicio} – {f.fin}</span>
            {/* D-I9 y D-I10 — una franja de una sola temporada o de unos días lo dice: sus horas son las de ahí. */}
            {alcanceDeFranja(f, horario) && <span className="text-[11px]" style={{ color: COLORS.textMuted }} data-franja-alcance="">{f.etiqueta ? `${f.etiqueta} · ` : ''}{alcanceDeFranja(f, horario)}</span>}
            <span className="text-[11px] ml-auto" style={{ color: COLORS.textMuted }}>
              {duracionMinutos(f.inicio, f.fin)} min
            </span>
          </ListRow>
        );
      })}
      <div className="mt-2">
        <GhostBtn icon={Plus} onClick={onAnadir}>Añadir franja</GhostBtn>
      </div>
    </Card>
  );
}

/* ===========================================================================
   LA PANTALLA
   =========================================================================== */
/* ===========================================================================
   EL INFORME (HT F11)
   ===========================================================================
   *"Un sistema de aprendizaje que mejore las sugerencias **sin convertirlo en
   una caja negra**."*

   Por eso cada cifra sale **con su origen debajo**, y los patrones son frases
   que se pueden leer y comprobar: *"por la tarde confirmas menos (3 de 12)"*.

   ⚠️ **Y no se riñe.** Es la misma línea de la mochila (*"sin castigo"*) y del
   planificador (*"no castigar"*). Un 40 % es un dato, no una nota — hay una
   prueba que recorre todos los textos buscando reproches.

   ⚠️ **Si no hay datos, se dice**, en vez de enseñar un 0 % que parece un
   suspenso cuando lo que pasa es que aún no se ha confirmado nada. */
function PanelInforme({ inf, recs, accent }) {
  const [abierto, setAbierto] = useState(false);
  if (!inf) return null;

  const dato = (label, valor, origen, hay) => (
    <div className="py-1">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs" style={{ color: COLORS.text }}>{label}</span>
        <span className="text-sm font-semibold" style={{ color: hay ? accent : COLORS.textMuted }}>
          {hay ? `${valor} %` : '—'}
        </span>
      </div>
      {/* ⚠️ El origen SIEMPRE, también cuando no hay dato: es lo que impide
          que sea una caja negra. */}
      <p className="text-[10px]" style={{ color: COLORS.textMuted }}>{origen}</p>
    </div>
  );

  return (
    <Card>
      <button onClick={() => setAbierto(!abierto)} className="w-full flex items-center justify-between gap-2">
        <p className="text-[10px] font-semibold tracking-wide" style={{ color: COLORS.textMuted }}>CÓMO VA</p>
        <span className="text-[10px]" style={{ color: accent }}>{abierto ? 'Cerrar' : 'Ver'}</span>
      </button>
      <p className="text-[11px] mt-1" style={{ color: COLORS.text }}>{inf.resumen}</p>

      {abierto && (
        <>
          {dato('Actividades confirmadas', inf.cumplimiento.porcentaje, inf.cumplimiento.origen, inf.cumplimiento.suficientesDatos)}
          {dato('Tareas hechas', inf.tareas.porcentaje, inf.tareas.origen, inf.tareas.suficientesDatos)}
          {dato('Mochila completa', inf.mochila.porcentaje, inf.mochila.origen, inf.mochila.suficientesDatos)}

          <p className="text-[11px] mt-2" style={{ color: COLORS.textMuted }}>{inf.tendencia.texto}</p>

          {/* Los patrones: frases con sus números dentro. */}
          {inf.patrones.length > 0 && (
            <>
              <p className="text-[10px] font-semibold mt-3" style={{ color: COLORS.textMuted }}>LO QUE SE VE</p>
              {inf.patrones.slice(0, 4).map((p, i) => (
                <p key={`${p.tipo}-${p.clave}-${i}`} className="text-[11px] py-0.5" style={{ color: COLORS.text }}>{p.texto}</p>
              ))}
            </>
          )}

          {recs.length > 0 && (
            <>
              <p className="text-[10px] font-semibold mt-3" style={{ color: COLORS.textMuted }}>IDEAS</p>
              {recs.slice(0, 3).map((r, i) => (
                <div key={i} className="py-1">
                  <p className="text-[11px]" style={{ color: COLORS.text }}>{r.sugerencia}</p>
                  <p className="text-[10px]" style={{ color: COLORS.textMuted }}>{r.motivo}</p>
                </div>
              ))}
            </>
          )}
        </>
      )}
    </Card>
  );
}

/* ===========================================================================
   EL CENTRO DE AVISOS (HT F10 · apartados 51, 54-57, 72-75)
   ===========================================================================
   Lo que se ha avisado, sin leer primero, con las tres acciones del apartado
   57: posponer, dar por hecho y archivar.

   ⚠️ **Esta pantalla no manda notificaciones.** Las manda `notificaciones.js`
   desde la Fase A4, con su permiso, su interruptor y su horario de descanso.
   Aquí solo se ve lo que ya pasó. */
function PanelAvisos({ centro, accent, onLeer, onArchivar, onTodosLeidos, onPosponer }) {
  const [abierto, setAbierto] = useState(false);
  if (!centro.total) return null;

  return (
    <Card>
      <button onClick={() => setAbierto(!abierto)} className="w-full flex items-center justify-between gap-2">
        <p className="text-[10px] font-semibold tracking-wide" style={{ color: COLORS.textMuted }}>
          AVISOS{centro.sinLeer > 0 ? ` · ${centro.sinLeer} sin leer` : ''}
        </p>
        <span className="text-[10px]" style={{ color: accent }}>{abierto ? 'Cerrar' : 'Ver'}</span>
      </button>

      {abierto && (
        <>
          {centro.avisos.slice(0, 8).map((a) => (
            <div key={a.id} className="py-1" style={{ opacity: a.leido ? 0.6 : 1 }}>
              <div className="flex items-start gap-2">
                <span className="text-xs leading-none mt-0.5" aria-hidden="true">{tipoAviso(a.tipo).icono}</span>
                {/* 🔎 Entrega A — sin `onLeer`/`onArchivar` (solo lectura) el aviso se lee, sin botones. */}
                {onLeer ? (
                  <button onClick={() => onLeer(a.id)} className="flex-1 text-left min-w-0">
                    <p className="text-xs truncate" style={{ color: COLORS.text }}>{a.titulo}</p>
                    {a.cuerpo && <p className="text-[10px] truncate" style={{ color: COLORS.textMuted }}>{a.cuerpo}</p>}
                  </button>
                ) : (
                  <div className="flex-1 text-left min-w-0">
                    <p className="text-xs truncate" style={{ color: COLORS.text }}>{a.titulo}</p>
                    {a.cuerpo && <p className="text-[10px] truncate" style={{ color: COLORS.textMuted }}>{a.cuerpo}</p>}
                  </div>
                )}
                <span className="text-[10px] flex-shrink-0" style={{ color: COLORS.textMuted }}>{a.hora}</span>
                {onArchivar && (
                  <button onClick={() => onArchivar(a.id)} className="p-0.5 flex-shrink-0" aria-label={`Archivar ${a.titulo}`}>
                    <X size={11} style={{ color: COLORS.textMuted }} />
                  </button>
                )}
              </div>
            </div>
          ))}
          {centro.sinLeer > 0 && onTodosLeidos && (
            <button onClick={onTodosLeidos} className="text-[11px] font-semibold mt-1" style={{ color: accent }}>
              Marcar todos como leídos
            </button>
          )}
        </>
      )}
    </Card>
  );
}

/* ===========================================================================
   EL PLANIFICADOR (HT F9 · apartados 6, 7, 16-19, 36, 37 y 56)
   ===========================================================================
   La arquitectura del apartado 52 puesta en pantalla:

     DATOS → MOTOR TEMPORAL → PLANIFICADOR → **PROPUESTA** → CONFIRMACIÓN

   ⚠️ **Nada de esto escribe hasta que Josué toca "Ponlo en mi horario".** Es la
   regla 7 del proyecto: la IA —y el planificador, que es su motor— proponen; el
   cambio lo hace él. El botón dice exactamente lo que va a pasar.

   ⚠️ **Y no castiga** (apartado 19): si el plan hay que rehacerlo, se dice que
   *"necesita reajustarse"*, nunca que se ha fallado. */
function PanelPlan({ estado, examenes, accent, hoy, asignaturas, sobrecarga, onAplicar, destino = '' }) {
  const [examenId, setExamenId] = useState(examenes[0]?.id || '');
  const [alternativo, setAlternativo] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const [hecho, setHecho] = useState('');
  /* B-1 — si el plan coincidiría con algo, no se pone ninguna sesión y se dice con qué. */
  const [fallo, setFallo] = useState('');

  const examen = examenes.find((x) => x.id === examenId) || null;
  const opciones = useMemo(() => ({
    examenFecha: examen?.fecha,
    temas: (examen?.tema || '').split(/[,;]/).map((t) => t.trim()).filter(Boolean),
    titulo: examen?.asignatura || 'Estudiar',
    hoy, asignaturas,
  }), [examen, hoy, asignaturas]);

  const plan = useMemo(
    () => (examen ? (alternativo ? planAlternativo(estado, opciones) : planDeEstudio(estado, opciones)) : null),
    [estado, examen, alternativo, opciones],
  );
  const comparativa = useMemo(
    () => (examen ? compararPlanes(planDeEstudio(estado, opciones), planAlternativo(estado, opciones)) : null),
    [estado, examen, opciones],
  );

  if (!examenes.length && !sobrecarga?.hay) return null;

  return (
    <Card>
      <p className="text-[10px] font-semibold tracking-wide mb-1" style={{ color: COLORS.textMuted }}>PLANIFICAR</p>

      {/* Apartado 36 — se dice, y se ofrece la alternativa. Nada más. */}
      {sobrecarga?.hay && (
        <p className="text-[11px] mb-2" style={{ color: COLORS.textMuted }}>{sobrecarga.mensaje}</p>
      )}

      {examenes.length > 0 && (
        <>
          {examenes.length > 1 && (
            <Field label="¿Para qué examen?">
              <Select value={examenId} onChange={(e) => { setExamenId(e.target.value); setHecho(''); }}>
                {examenes.map((x) => (
                  <option key={x.id} value={x.id}>{x.asignatura || 'Examen'} · {fechaCorta(x.fecha)}</option>
                ))}
              </Select>
            </Field>
          )}

          {plan?.imposible && <p className="text-[11px] mb-2" style={{ color: COLORS.textMuted }}>{plan.aviso}</p>}

          {plan && !plan.imposible && (
            <>
              {plan.sesiones.map((s) => (
                <div key={`${s.fecha}-${s.inicio}`} className="flex items-center gap-2 py-0.5">
                  <span className="text-[11px] font-semibold" style={{ color: COLORS.textMuted, width: 62 }}>
                    {s.dia.slice(0, 3)} {s.inicio}
                  </span>
                  <span className="text-xs flex-1 truncate" style={{ color: COLORS.text }}>{s.titulo}</span>
                </div>
              ))}
              <p className="text-[11px] mt-1.5" style={{ color: COLORS.textMuted }}>{explicarPlan(plan)}</p>
              {plan.aviso && <p className="text-[11px]" style={{ color: COLORS.textMuted }}>{plan.aviso}</p>}

              {/* Apartados 68 y 69 — otra forma de repartirlo, para comparar. */}
              {comparativa && (
                <button onClick={() => setAlternativo(!alternativo)} className="text-[11px] font-semibold mt-1.5" style={{ color: accent }}>
                  {alternativo
                    ? `Ver el plan largo (${comparativa.a.sesiones} sesiones de más rato)`
                    : `Ver otro reparto (${comparativa.b.sesiones} sesiones más cortas)`}
                </button>
              )}

              {/* ⚠️ Aquí y solo aquí se escribe, y solo tras confirmar. */}
              {!hecho && onAplicar && (
                confirmando ? (
                  <div className="rounded-xl p-2 mt-2" style={{ background: COLORS.surface2 }}>
                    <p className="text-[11px] mb-2" style={{ color: COLORS.text }}>
                      {/* 🗂 Paso 9 — dice EN QUÉ horario: con varios, el selector («Horario que editas») ya no está a la vista. */}
                      Se van a crear {plan.sesiones.length} {plural(plan.sesiones.length, 'sesión', 'sesiones')} en tu horario{destino ? ` «${destino}»` : ''}.
                      Puedes cambiarlas o borrarlas después como cualquier otra clase.
                    </p>
                    <div className="flex gap-2">
                      <PrimaryButton accent={accent} onClick={() => {
                        const r = onAplicar(plan.sesiones);
                        setConfirmando(false);
                        setFallo(r?.error || '');
                        setHecho(r?.error ? '' : `Listo: ${plan.sesiones.length} ${plural(plan.sesiones.length, 'sesión añadida', 'sesiones añadidas')}.`);
                      }}>
                        Ponlo en mi horario
                      </PrimaryButton>
                      <div style={{ width: 110, flexShrink: 0 }}>
                        <GhostBtn onClick={() => setConfirmando(false)}>Cancelar</GhostBtn>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="mt-2"><Accion icono={Check} label="Ponlo en mi horario" onClick={() => setConfirmando(true)} /></div>
                )
              )}
              {hecho && <p className="text-[11px] mt-2" style={{ color: accent }}>{hecho}</p>}
              {fallo && <p className="text-xs mt-2" role="alert" data-plan-fallo style={{ color: COLORS.negative }}>{fallo}</p>}
            </>
          )}
        </>
      )}
    </Card>
  );
}

/* ===========================================================================
   UNA FILA DEL TABLÓN (HT F8 · apartados 2-9, 15 y 19)
   ===========================================================================
   ⚠️ **PASADA no es COMPLETADA.** *"La hora terminó"* y *"la actividad se
   realizó"* son cosas distintas: una clase a la que no fuiste terminó igual.

   Por eso lo pasado sale apagado pero **con una casilla**, no tachado: se puede
   confirmar después. Y confirmarlo es siempre opcional (apartado 9) — nada
   obliga a marcar nada. */
function FilaTablon({ ev, accent, onCompletar }) {
  const hecha = ev.estadoTemporal === 'completada';
  const pasada = ev.estadoTemporal === 'pasada';
  const enCurso = ev.estadoTemporal === 'en_curso';
  const proxima = ev.estadoTemporal === 'proxima';

  return (
    <div className="flex items-center gap-2 py-0.5">
      <span className="text-[11px] font-semibold" style={{ color: COLORS.textMuted, width: 40 }}>{ev.inicio}</span>
      {onCompletar && (pasada || hecha || enCurso) ? (
        <button onClick={() => onCompletar(ev, !hecha)} className="flex-shrink-0"
          aria-label={`${hecha ? 'Desmarcar' : 'Marcar como hecha'} ${ev.titulo}`}>
          <span className="block w-3.5 h-3.5 rounded flex items-center justify-center"
            style={{ border: `1.5px solid ${hecha ? accent : COLORS.border}`, background: hecha ? accent : 'transparent' }}>
            {hecha && <Check size={9} style={{ color: COLORS.textOnAccent }} />}
          </span>
        </button>
      ) : <span className="w-3.5 flex-shrink-0" aria-hidden="true" />}
      <span className="text-xs flex-1 truncate"
        style={{ color: enCurso ? accent : (pasada && !hecha) ? COLORS.textMuted : COLORS.text }}>
        {ev.titulo}
      </span>
      {enCurso && <span className="text-[10px] flex-shrink-0" style={{ color: accent }}>ahora</span>}
      {proxima && <span className="text-[10px] flex-shrink-0" style={{ color: COLORS.textMuted }}>enseguida</span>}
    </div>
  );
}

/* ===========================================================================
   LAS AUTOMATIZACIONES DEL DÍA (HT F8 · apartados 48-53)
   ===========================================================================
   *"Añadida bata automáticamente por Biología."*

   Tres cosas y ninguna más: qué haría hoy, qué ha hecho, y deshacerlo.

   ⚠️ **Lo que necesita confirmación se pregunta** (apartado 53). Ejecutarlo
   "porque estaba en el lote" sería saltarse la regla por comodidad. */
function PanelAutomatizaciones({ propuestas, historial, accent, onEjecutar, onEjecutarTodo, onDeshacer }) {
  const auto = propuestas.filter((p) => !p.confirmar);
  const preguntar = propuestas.filter((p) => p.confirmar);

  if (!propuestas.length && !historial.length) return null;

  return (
    <Card>
      <p className="text-[10px] font-semibold tracking-wide mb-1" style={{ color: COLORS.textMuted }}>AUTOMÁTICO</p>

      {auto.length > 0 && (
        <>
          {auto.map((p) => (
            <p key={p.automatizacionId} className="text-[11px] py-0.5" style={{ color: COLORS.text }}>
              {p.valor} <span style={{ color: COLORS.textMuted }}>— por {p.porQue}</span>
            </p>
          ))}
          {onEjecutarTodo && <div className="mt-1.5"><Accion icono={Check} label="Hacerlo" onClick={onEjecutarTodo} /></div>}
        </>
      )}

      {/* Apartado 53 — lo importante se pregunta, una por una. */}
      {preguntar.map((p) => (
        <div key={p.automatizacionId} className="rounded-xl p-2 mt-2" style={{ background: COLORS.surface2 }}>
          <p className="text-[11px]" style={{ color: COLORS.text }}>
            ¿{p.valor}? <span style={{ color: COLORS.textMuted }}>Por {p.porQue}.</span>
          </p>
          {onEjecutar && (
            <div className="flex gap-2 mt-1.5">
              <button onClick={() => onEjecutar(p, true)} className="text-[11px] font-semibold" style={{ color: accent }}>Sí</button>
              <button className="text-[11px] font-semibold" style={{ color: COLORS.textMuted }}>Ahora no</button>
            </div>
          )}
        </div>
      ))}

      {/* Apartados 50, 51 y 52 — qué pasó, cuándo, y deshacerlo. */}
      {historial.slice(0, 4).map((h) => (
        <div key={h.id} className="flex items-center gap-2 py-0.5">
          <span className="text-[10px] flex-shrink-0" style={{ color: COLORS.textMuted, width: 34 }}>{h.hora}</span>
          <span className="text-[11px] flex-1"
            style={{ color: h.deshecha ? COLORS.textMuted : COLORS.text, textDecoration: h.deshecha ? 'line-through' : 'none' }}>
            {explicarAccion(h)}
          </span>
          {puedeDeshacerse(h) && onDeshacer && (
            <button onClick={() => onDeshacer(h.id)} className="text-[10px] font-semibold flex-shrink-0" style={{ color: accent }}>
              Deshacer
            </button>
          )}
        </div>
      ))}
    </Card>
  );
}

/* ===========================================================================
   LA MOCHILA (HT F7 · apartados 14-23, 38, 57, 59 y 108)
   ===========================================================================
   *"Día → actividades → materiales → excepciones → mochila."*

   Nada de esta lista se ha escrito a mano: sale del horario de ese día. Lo
   único que se guarda es qué has metido ya y qué has añadido tú.

   ── LO QUE SE VE, Y POR QUÉ ────────────────────────────────────────────────
   · **Obligatorio y opcional van separados** (apartado 21): *"esto evita que el
     usuario confunda recomendaciones con necesidades reales"*.
   · **Cada cosa dice por qué está** (apartado 59). "Bata — la necesitas porque
     tienes Biología" se lee de un vistazo; una checklist muda se ignora.
   · **Lo que no tienes no se puede marcar** (apartado 38): sale tachado y con
     su motivo, porque marcarlo sería mentira.
   · **Sin castigo** (apartado 105): si faltó algo se dice qué, sin reproche. */
function PanelMochila({ mochila, progreso, accent, titulo = 'MOCHILA', onMarcar, onPrepararTodo, onVaciar, onAnadir, onQuitar }) {
  const [texto, setTexto] = useState('');
  const [abierto, setAbierto] = useState(null);
  const [error, setError] = useState('');

  const obligatorios = mochila.elementos.filter((e) => ['critico', 'obligatorio'].includes(e.prioridad));
  const opcionales = mochila.elementos.filter((e) => !['critico', 'obligatorio'].includes(e.prioridad));

  const fila = (e) => (
    <div key={e.clave} className="py-1">
      <div className="flex items-center gap-2">
        {/* 🔎 Entrega A — sin `onMarcar` (solo lectura) la casilla se ve, pero no es un botón. */}
        {(() => {
          const casilla = (
            <span className="block w-4 h-4 rounded-md flex items-center justify-center"
              style={{
                border: `1.5px solid ${e.preparado ? accent : COLORS.border}`,
                background: e.preparado ? accent : 'transparent',
                opacity: e.disponible ? 1 : 0.4,
              }}>
              {e.preparado && <Check size={10} style={{ color: COLORS.textOnAccent }} />}
            </span>
          );
          return onMarcar ? (
            <button
              onClick={() => e.disponible && onMarcar(e, !e.preparado)}
              className="flex-shrink-0"
              disabled={!e.disponible}
              aria-label={`${e.preparado ? 'Sacar' : 'Meter'} ${e.nombre}`}
            >
              {casilla}
            </button>
          ) : (
            <span className="flex-shrink-0" role="img" aria-label={`${e.nombre}: ${e.preparado ? 'en la mochila' : 'sin meter'}`}>{casilla}</span>
          );
        })()}
        <button onClick={() => setAbierto(abierto === e.clave ? null : e.clave)} className="flex-1 text-left min-w-0">
          <span className="text-xs truncate block"
            style={{ color: e.disponible ? COLORS.text : COLORS.textMuted, textDecoration: e.disponible ? 'none' : 'line-through' }}>
            {e.cantidad > 1 ? `${e.cantidad} ` : ''}{e.nombre}
          </span>
        </button>
        {!e.disponible && (
          <span className="text-[10px] flex-shrink-0" style={{ color: COLORS.negative }}>
            {e.prestadoA ? `lo tiene ${e.prestadoA}` : e.estado}
          </span>
        )}
        {e.origen === 'manual' && onQuitar && (
          <button onClick={() => onQuitar(e.nombre)} className="p-0.5 flex-shrink-0" aria-label={`Quitar ${e.nombre}`}>
            <X size={11} style={{ color: COLORS.textMuted }} />
          </button>
        )}
      </div>
      {/* Apartado 59 — la explicación, al tocarlo. */}
      {abierto === e.clave && (
        <p className="text-[10px] pl-6 mt-0.5" style={{ color: COLORS.textMuted }}>
          {e.porQueTexto}{e.ubicacion ? ` Está en: ${e.ubicacion}.` : ''}
        </p>
      )}
    </div>
  );

  return (
    <Card>
      <div className="flex items-center justify-between gap-2 mb-1">
        <p className="text-[10px] font-semibold tracking-wide" style={{ color: COLORS.textMuted }}>🎒 {titulo}</p>
        {!progreso.vacia && (
          <span className="text-[10px]" style={{ color: progreso.completa ? accent : COLORS.textMuted }}>
            {progreso.preparados}/{progreso.total}
          </span>
        )}
      </div>

      {progreso.vacia ? (
        <p className="text-[11px]" style={{ color: COLORS.textMuted }}>Nada que llevar ese día.</p>
      ) : (
        <>
          {/* Apartado 18 — la barra. Con la mochila vacía sería 0/0 y
              desaparecería, por eso el motor devuelve 100 en ese caso. */}
          <div className="h-1 rounded-full mb-2" style={{ background: COLORS.surface2 }}>
            <div className="h-1 rounded-full" style={{ width: `${progreso.porcentaje}%`, background: accent }} />
          </div>

          {obligatorios.length > 0 && (
            <>
              <p className="text-[10px] font-semibold mt-1" style={{ color: COLORS.textMuted }}>OBLIGATORIO</p>
              {obligatorios.map(fila)}
            </>
          )}
          {opcionales.length > 0 && (
            <>
              <p className="text-[10px] font-semibold mt-2" style={{ color: COLORS.textMuted }}>OPCIONAL</p>
              {opcionales.map(fila)}
            </>
          )}

          {/* Apartados 20 y 49 — qué falta, dicho con su nombre. */}
          {progreso.aviso && (
            <p className="text-[11px] mt-2 flex items-start gap-1" style={{ color: COLORS.negative }}>
              <AlertTriangle size={10} className="mt-0.5 flex-shrink-0" /> {progreso.aviso}
            </p>
          )}
          {progreso.completa && (
            <p className="text-[11px] mt-2" style={{ color: accent }}>Lo tienes todo.</p>
          )}

          <div className="flex flex-wrap gap-1.5 mt-2">
            {onPrepararTodo && !progreso.completa && <Accion icono={Check} label="Meter todo" onClick={onPrepararTodo} />}
            {onVaciar && progreso.preparados > 0 && <Accion icono={X} label="Vaciar" onClick={onVaciar} />}
          </div>
        </>
      )}

      {/* Apartado 57 — añadir algo a mano, que después no se borra solo. */}
      {onAnadir && (
        <div className="flex gap-2 mt-2">
          <TextInput value={texto} onChange={(e) => { setTexto(e.target.value); setError(''); }} placeholder="Añadir algo más…" />
          <button
            onClick={() => {
              const r = onAnadir(texto);
              if (r?.error) { setError(r.error); return; }
              setTexto('');
            }}
            className="px-2.5 rounded-xl text-[11px] font-semibold flex-shrink-0"
            style={{ background: COLORS.surface2, color: COLORS.text, border: `1px solid ${COLORS.border}` }}>
            Añadir
          </button>
        </div>
      )}
      {error && <p className="text-[11px] mt-1" style={{ color: COLORS.negative }}>{error}</p>}
    </Card>
  );
}

/* ===========================================================================
   HOY (HT F6 · apartados 1-7, 32-36, 65, 69 y 85)
   ===========================================================================
   *"HOY no será simplemente la fecha actual. Será una vista agregadora."*

   Todo lo que se pinta aquí sale de `contextoTemporal`, que **no guarda nada**:
   consulta las entidades originales (apartado 102). Completar una tarea desde
   Productividad cambia esta pantalla sin que esta pantalla se entere.

   ── LO QUE SE VE, EN ESTE ORDEN ────────────────────────────────────────────
   AHORA · SIGUIENTE · PENDIENTE · MAÑANA. Es el ejemplo del apartado 1, tal
   cual, porque ese orden es el de las preguntas que uno se hace: qué estoy
   haciendo, qué viene, qué se me olvida, qué preparo esta noche.

   ⚠️ **Un día sin nada NO es una pantalla rota** (apartado 69): dice que no hay
   nada programado y ofrece planificar, en vez de quedarse en blanco.

   ⚠️ **El contador de "termina en 23 min" se actualiza solo** (apartado 5), con
   un `setInterval` de un minuto. Sin él, el número se congela en cuanto la
   pantalla lleva un rato abierta, y decir "empieza en 42 min" cuando empezó
   hace diez es peor que no decir nada. */
export function HoyView({
  contexto, accent, modo = 'completo', onModo, onCompletarTarea, onReprogramar,
  onAbrirBloque, onIrAFecha, opcionesFecha = [],
  // HT F7 — la mochila de HOY y la de MAÑANA, que es la que de verdad importa
  // por la noche (apartado 15).
  mochilaHoy = null, mochilaManana = null, accionesMochila = null,
  // HT F8 — el tablón con estados temporales y las automatizaciones del día.
  tablon = null, onCompletar = null, automatizaciones = null,
  // HT F9 — el planificador. Propone; escribe solo cuando Josué confirma.
  planificador = null,
  // HT F10 — el centro de avisos.
  centroAvisos = null, accionesAvisos = null,
  // HT F11 — el informe. Solo en modo completo: mirar cómo va es algo que se
  // hace de vez en cuando, no cada mañana.
  analitica = null,
}) {
  const { dia, ahora, siguiente: prox, pendientes: pend, libre, conflictos, manana, agenda } = contexto;
  const [reprogramando, setReprogramando] = useState(null);
  const [verPasado, setVerPasado] = useState(false);
  const completo = modo === 'completo';

  return (
    <div className="space-y-3">
      {/* Apartado 6 — el resumen de arriba: la carga del día de un vistazo. */}
      <Card>
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-sm font-semibold" style={{ color: COLORS.text }}>
              {dia.nombreDia} {fechaCorta(dia.fecha)}
            </p>
            <p className="text-[11px]" style={{ color: COLORS.textMuted }}>
              {dia.diaLibre ? 'Día libre'
                : dia.vacio ? 'Nada programado'
                  : `${dia.actividades} ${plural(dia.actividades, 'actividad', 'actividades')}${dia.pendientes ? ` · ${dia.pendientes} ${plural(dia.pendientes, 'pendiente', 'pendientes')}` : ''}`}
            </p>
          </div>
          {onModo && (
            <button onClick={() => onModo(completo ? 'minimo' : 'completo')}
              className="text-[11px] font-semibold flex-shrink-0" style={{ color: accent }}>
              {completo ? 'Ver lo justo' : 'Ver todo'}
            </button>
          )}
        </div>
      </Card>

      {/* Apartado 39 — un choque se ve arriba, no escondido.

          🚨 **GE F2 — y ahora dice CUÁL, y de qué horarios.** Antes era el
          número a secas, así que un choque real entre el instituto y el
          gimnasio era **indistinguible** de dos copias del mismo horario
          pisándose — y eso es lo que hizo imposible entender el fallo que
          reportó Josué. El evento ya traía `horarioNombre` desde HT F1 y no lo
          usaba nadie.

          ⚠️ Y el nombre del horario solo se enseña **cuando los dos lados vienen
          de horarios distintos**: dentro de un mismo horario repetirlo en las dos
          líneas sería ruido. */}
      {conflictos.length > 0 && (
        <Card style={{ border: `1px solid ${COLORS.negative}` }}>
          <p className="text-xs font-semibold flex items-center gap-1.5" style={{ color: COLORS.negative }}>
            <AlertTriangle size={12} /> {conflictos.length} {plural(conflictos.length, 'choque', 'choques')} de horario
          </p>
          {conflictos.map(([a, b], i) => {
            const entreHorarios = a.horarioId !== b.horarioId;
            const comoSeLlama = (ev) => (entreHorarios && ev.horarioNombre ? ` (${ev.horarioNombre})` : '');
            return (
              <p key={i} className="text-[11px] mt-1" style={{ color: COLORS.textMuted }}>
                {a.titulo}{comoSeLlama(a)} {a.inicio}–{a.fin}
                {' · '}
                {b.titulo}{comoSeLlama(b)} {b.inicio}–{b.fin}
              </p>
            );
          })}
          {/* ⚠️ Y si vienen de dos horarios, se dice qué hacer: es el caso que
              Josué no podía diagnosticar. No se toca nada por su cuenta. */}
          {conflictos.some(([a, b]) => a.horarioId !== b.horarioId) && (
            <p className="text-[11px] mt-1.5" style={{ color: COLORS.textMuted }}>
              Son horarios distintos y los dos están activos. Si uno ya no lo usas, archívalo en Mis horarios.
            </p>
          )}
        </Card>
      )}

      {/* AHORA (apartados 3 y 5). */}
      {ahora && (
        <Card style={{ border: `1px solid ${ahora.color || accent}` }}>
          <p className="text-[10px] font-semibold tracking-wide" style={{ color: COLORS.textMuted }}>AHORA</p>
          <button onClick={() => ahora.bloqueId && onAbrirBloque?.(ahora)} className="text-left w-full">
            <p className="text-sm font-semibold mt-0.5" style={{ color: COLORS.text }}>{ahora.titulo}</p>
          </button>
          <p className="text-[11px] mt-0.5" style={{ color: COLORS.textMuted }}>
            {ahora.inicio}–{ahora.fin} · termina en {describirMinutos(ahora.minutosRestantes)}
          </p>
          {ahora.ubicacion && <p className="text-[11px]" style={{ color: COLORS.textMuted }}>{ahora.ubicacion}</p>}
        </Card>
      )}

      {/* SIGUIENTE (apartado 4). */}
      {prox && (
        <Card>
          <p className="text-[10px] font-semibold tracking-wide" style={{ color: COLORS.textMuted }}>SIGUIENTE</p>
          <p className="text-sm font-semibold mt-0.5" style={{ color: COLORS.text }}>{prox.titulo}</p>
          <p className="text-[11px] mt-0.5" style={{ color: COLORS.textMuted }}>
            {prox.esHoy
              ? `${prox.inicio} · empieza en ${describirMinutos(prox.minutosPara)}`
              : `${prox.inicio} · ${fechaCorta(prox.fecha)}`}
          </p>
        </Card>
      )}

      {/* PENDIENTE (apartados 32-35). */}
      {pend.length > 0 && (
        <Card>
          <p className="text-[10px] font-semibold tracking-wide mb-1" style={{ color: COLORS.textMuted }}>PENDIENTE</p>
          {pend.map((p, i) => (
            <div key={p.id} style={{ borderBottom: i === pend.length - 1 ? 'none' : `1px solid ${COLORS.border}` }} className="py-1.5">
              <div className="flex items-center gap-2">
                {/* Apartado 35 — completar sin abrir Productividad. Solo las
                    tareas: un examen no se "completa", llega. */}
                {p.tipo === 'tarea' && onCompletarTarea ? (
                  <button onClick={() => onCompletarTarea(p.refId)} className="flex-shrink-0" aria-label={`Completar ${p.titulo}`}>
                    <span className="block w-4 h-4 rounded-md" style={{ border: `1.5px solid ${COLORS.border}` }} />
                  </button>
                ) : (
                  <span className="w-4 flex-shrink-0 text-center text-[10px]" aria-hidden="true">📝</span>
                )}
                <span className="text-xs flex-1 truncate" style={{ color: COLORS.text }}>{p.titulo}</span>
                {/* Apartado 33 — vencida, con cuántos días lleva. No desaparece. */}
                {p.estado === 'vencida' && (
                  <span className="text-[10px] flex-shrink-0" style={{ color: COLORS.negative }}>
                    Vencida hace {p.diasDeRetraso} {plural(p.diasDeRetraso, 'día', 'días')}
                  </span>
                )}
                {p.estado === 'proxima' && p.fecha && (
                  <span className="text-[10px] flex-shrink-0" style={{ color: COLORS.textMuted }}>{fechaCorta(p.fecha)}</span>
                )}
              </div>
              {/* Apartado 34 — reprogramar en pocos toques. */}
              {p.tipo === 'tarea' && onReprogramar && (
                <div className="pl-6">
                  {reprogramando === p.id ? (
                    <div className="flex flex-wrap gap-1.5 mt-1">
                      {opcionesFecha.map((o) => (
                        <button key={o.id} onClick={() => { onReprogramar(p.refId, o.fecha); setReprogramando(null); }}
                          className="px-2 py-1 rounded-lg text-[10px] font-semibold"
                          style={{ background: COLORS.surface2, color: COLORS.text, border: `1px solid ${COLORS.border}` }}>
                          {o.label}
                        </button>
                      ))}
                      <button onClick={() => setReprogramando(null)} className="text-[10px]" style={{ color: COLORS.textMuted }}>Cancelar</button>
                    </div>
                  ) : (
                    <button onClick={() => setReprogramando(p.id)} className="text-[10px] mt-0.5" style={{ color: accent }}>
                      Reprogramar
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </Card>
      )}

      {/* HT F11 — cómo va, con cada cifra y su origen. */}
      {completo && analitica && (
        <PanelInforme inf={analitica.informe} recs={analitica.recomendaciones} accent={accent} />
      )}

      {/* HT F10 · apartados 72-75 — qué se ha avisado. */}
      {completo && centroAvisos && (
        <PanelAvisos
          centro={centroAvisos} accent={accent}
          onLeer={accionesAvisos?.leer} onArchivar={accionesAvisos?.archivar}
          onTodosLeidos={accionesAvisos?.todosLeidos} onPosponer={accionesAvisos?.posponer}
        />
      )}

      {/* HT F9 · apartados 16-19 y 56 — el plan de estudio, propuesto. */}
      {completo && planificador && (
        <PanelPlan
          estado={planificador.estado} examenes={planificador.examenes} accent={accent}
          hoy={planificador.hoy} asignaturas={planificador.asignaturas}
          sobrecarga={planificador.sobrecarga} onAplicar={planificador.aplicar} destino={planificador.destino}
        />
      )}

      {/* HT F8 · apartados 48-52 — qué haría hoy solo, y qué ya ha hecho. */}
      {automatizaciones && (
        <PanelAutomatizaciones
          propuestas={automatizaciones.propuestas} historial={automatizaciones.historial} accent={accent}
          onEjecutar={automatizaciones.ejecutar} onEjecutarTodo={automatizaciones.ejecutarTodo}
          onDeshacer={automatizaciones.deshacer}
        />
      )}

      {/* HT F7 · apartado 14 — la mochila de hoy. */}
      {mochilaHoy && !mochilaHoy.progreso.vacia && (
        <PanelMochila
          mochila={mochilaHoy.mochila} progreso={mochilaHoy.progreso} accent={accent} titulo="HOY"
          onMarcar={accionesMochila?.marcar} onPrepararTodo={accionesMochila?.prepararTodo}
          onVaciar={accionesMochila?.vaciar} onAnadir={accionesMochila?.anadir} onQuitar={accionesMochila?.quitar}
        />
      )}

      {/* Apartado 69 — un día sin nada NO es una pantalla rota. */}
      {dia.vacio && pend.length === 0 && (
        <Card className="text-center">
          <Calendar size={20} style={{ color: accent }} className="mx-auto mb-2" />
          <p className="text-sm font-semibold" style={{ color: COLORS.text }}>
            {dia.diaLibre ? 'Hoy es día libre' : 'No tienes nada programado'}
          </p>
          <p className="text-xs mt-1" style={{ color: COLORS.textMuted }}>
            {dia.diaLibre ? 'Disfrútalo.' : 'Puedes montar tu día desde la cuadrícula de la semana.'}
          </p>
        </Card>
      )}

      {completo && (
        <>
          {/* HT F8 · apartados 15 y 16 — el tablón. Lo terminado SALE del
              tablón principal y se consulta aparte, porque a las 20:00 lo que
              importa no es la clase de las 8. */}
          {(agenda.eventos.length > 0 || agenda.todoElDia.length > 0) && (
            <Card>
              <div className="flex items-center justify-between gap-2 mb-1">
                <p className="text-[10px] font-semibold tracking-wide" style={{ color: COLORS.textMuted }}>EL DÍA</p>
                {tablon && tablon.pasados.length > 0 && (
                  <button onClick={() => setVerPasado(!verPasado)} className="text-[10px] font-semibold" style={{ color: accent }}>
                    {verPasado ? 'Ocultar lo pasado' : `Ver lo pasado (${tablon.pasados.length})`}
                  </button>
                )}
              </div>
              {agenda.todoElDia.map((ev) => (
                <p key={ev.id} className="text-xs py-0.5" style={{ color: COLORS.text }}>
                  <span style={{ color: COLORS.textMuted }}>Todo el día · </span>{ev.titulo}
                </p>
              ))}
              {(verPasado ? tablon?.todos || [] : tablon?.activos || []).map((ev, i) => (
                <FilaTablon key={ev.clave || i} ev={ev} accent={accent} onCompletar={onCompletar} />
              ))}
              {/* Apartado 17 — el historial del día, en una línea. */}
              {tablon && tablon.terminadas > 0 && (
                <p className="text-[10px] mt-1" style={{ color: COLORS.textMuted }}>
                  {tablon.completadas > 0
                    ? `${tablon.completadas} de ${tablon.terminadas} ${plural(tablon.terminadas, 'terminada', 'terminadas')} confirmada${tablon.completadas === 1 ? '' : 's'}.`
                    : `${tablon.terminadas} ${plural(tablon.terminadas, 'ya terminó', 'ya terminaron')}.`}
                </p>
              )}
            </Card>
          )}

          {/* Tiempo libre (apartado 65) y descanso (68), que no es lo mismo. */}
          {libre.minutos > 0 && !dia.vacio && (
            <Card>
              <p className="text-xs" style={{ color: COLORS.text }}>{libre.texto}</p>
              {libre.huecos.slice(0, 3).map((h) => (
                <p key={`${h.inicio}-${h.fin}`} className="text-[11px]" style={{ color: COLORS.textMuted }}>
                  {h.inicio}–{h.fin}
                </p>
              ))}
              {libre.minutosDescanso > 0 && (
                <p className="text-[11px] mt-1" style={{ color: COLORS.textMuted }}>
                  Más {describirMinutos(libre.minutosDescanso)} de descanso ya planificados.
                </p>
              )}
            </Card>
          )}

          {/* MAÑANA (apartado 85) — para preparar la mochila por la noche. */}
          <Card>
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10px] font-semibold tracking-wide" style={{ color: COLORS.textMuted }}>MAÑANA</p>
              {onIrAFecha && (
                <button onClick={() => onIrAFecha(manana.fecha)} className="text-[10px] font-semibold" style={{ color: accent }}>Ver el día</button>
              )}
            </div>
            <p className="text-xs mt-0.5" style={{ color: COLORS.text }}>
              {manana.dia.vacio ? 'Nada programado'
                : `${manana.dia.actividades} ${plural(manana.dia.actividades, 'actividad', 'actividades')}`}
            </p>
          </Card>

          {/* HT F7 · apartado 15 — la mochila de MAÑANA, que es la que se
              prepara por la noche. Sustituye a la línea de material suelta que
              había en F6: una lista con casillas sirve; una frase, no. */}
          {mochilaManana && !mochilaManana.progreso.vacia && (
            <PanelMochila
              mochila={mochilaManana.mochila} progreso={mochilaManana.progreso} accent={accent} titulo="PARA MAÑANA"
              onMarcar={accionesMochila?.marcarManana} onPrepararTodo={accionesMochila?.prepararTodoManana}
              onVaciar={accionesMochila?.vaciarManana} onAnadir={accionesMochila?.anadirManana} onQuitar={accionesMochila?.quitarManana}
            />
          )}
        </>
      )}
    </div>
  );
}

/* ===========================================================================
   LA FICHA DE UNA ACTIVIDAD (HT F5 · apartados 29, 30, 77, 79 y 100)
   ===========================================================================
   *"«Biología» dejará de ser texto dentro de una celda: será una entidad
   reutilizable y conectada."*

   La ficha es **la puerta de entrada al resto de la información** (apartado 29):
   qué días toca, cuánto tiempo a la semana, profesor, aula, material, exámenes
   y tareas. No calcula nada: se lo pide todo a `actividades.js`.

   ── TRES DECISIONES QUE SE VEN ─────────────────────────────────────────────
   · **Las notas privadas SÍ salen aquí** (apartado 52) y **no salen en el
     contexto de la IA** (apartado 73). Esta es la pantalla privada de Josué.
   · **Las tareas se dicen como lo que son**: Productividad no tiene campo de
     asignatura, así que se enseñan las que MENCIONAN la actividad y el texto lo
     dice. Fingir un enlace sería un dato inventado (regla 8).
   · **Borrar avisa primero y recomienda archivar** (apartado 58). */
export function FichaActividad({ ficha, accent, onEditar, onFavorita, onArchivar, onDuplicar, onEliminar, impacto, onCerrar, soloLectura = false }) {
  const [modo, setModo] = useState(null);   // 'editar' | 'borrar'
  const [campos, setCampos] = useState({
    nombre: ficha.titulo, corto: ficha.corto, persona: ficha.profesor,
    ubicacion: ficha.aula, notas: ficha.notas, icono: ficha.icono,
  });

  const color = ficha.color || accent;
  return (
    <Card style={{ border: `1px solid ${color}` }}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex items-center gap-2">
          <span className="text-lg leading-none" aria-hidden="true">{ficha.icono}</span>
          <div className="min-w-0">
            <p className="text-sm font-semibold truncate" style={{ color: COLORS.text }}>{ficha.titulo}</p>
            <p className="text-[11px]" style={{ color: COLORS.textMuted }}>
              {ficha.tipo}{ficha.grupo ? ` · ${ficha.grupo.nombre}` : ''}
              {ficha.estado !== 'Activa' ? ` · ${ficha.estado}` : ''}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          {!soloLectura && (
            <button onClick={onFavorita} className="p-1" aria-label={ficha.favorita ? 'Quitar de favoritas' : 'Marcar como favorita'}>
              <LatidoAlMarcar activo={!!ficha.favorita}><Star size={14} style={{ color: ficha.favorita ? accent : COLORS.textMuted }} fill={ficha.favorita ? accent : 'none'} /></LatidoAlMarcar>
            </button>
          )}
          <button onClick={onCerrar} className="p-1" aria-label="Cerrar"><X size={14} style={{ color: COLORS.textMuted }} /></button>
        </div>
      </div>

      {!modo && (
        <>
          {/* Cuándo toca y cuánto ocupa: lo primero del apartado 77. */}
          {ficha.horario.length > 0 && (
            <div className="mt-3">
              {ficha.horario.map((h) => (
                <p key={h.bloqueId} className="text-xs" style={{ color: COLORS.text }}>
                  <span style={{ color: COLORS.textMuted }}>{h.diaLabel}</span> · {h.inicio}–{h.fin}
                </p>
              ))}
              <p className="text-[11px] mt-1" style={{ color: COLORS.textMuted }}>
                {horasYMinutos(ficha.minutosSemana)} a la semana
              </p>
            </div>
          )}
          {ficha.horario.length === 0 && (
            <p className="text-[11px] mt-3" style={{ color: COLORS.textMuted }}>Todavía no está en ningún día del horario.</p>
          )}

          {/* Solo lo que existe: nada de filas vacías (regla 8). */}
          {(ficha.profesor || ficha.aula) && (
            <p className="text-[11px] mt-2" style={{ color: COLORS.textMuted }}>
              {[ficha.profesor, ficha.aula].filter(Boolean).join(' · ')}
            </p>
          )}
          {ficha.material.length > 0 && (
            <p className="text-[11px] mt-1" style={{ color: COLORS.textMuted }}>
              Material: {ficha.material.join(', ')}
            </p>
          )}
          {ficha.etiquetas.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {ficha.etiquetas.map((t) => (
                <span key={t} className="px-1.5 py-0.5 rounded-md text-[10px]"
                  style={{ background: hexToRgba(color, 0.14), color: COLORS.text }}>{t}</span>
              ))}
            </div>
          )}

          {ficha.examenes.length > 0 && (
            <div className="mt-3">
              <p className="text-[11px] font-semibold" style={{ color: COLORS.text }}>Exámenes</p>
              {ficha.examenes.slice(0, 3).map((x) => (
                <p key={x.id} className="text-[11px]" style={{ color: x.pasado ? COLORS.textMuted : COLORS.text }}>
                  {fechaCorta(x.fecha || '')} {x.tema}
                </p>
              ))}
            </div>
          )}

          {ficha.tareas.length > 0 && (
            <div className="mt-3">
              <p className="text-[11px] font-semibold" style={{ color: COLORS.text }}>Tareas que la nombran</p>
              {ficha.tareas.slice(0, 4).map((t) => (
                <p key={t.id} className="text-[11px]" style={{ color: t.hecha ? COLORS.textMuted : COLORS.text }}>
                  {t.hecha ? '✓ ' : '· '}{t.texto}
                </p>
              ))}
              <p className="text-[10px] mt-0.5" style={{ color: COLORS.textMuted }}>
                Salen las que escribiste con su nombre: las tareas todavía no se pueden enlazar a una asignatura.
              </p>
            </div>
          )}

          {ficha.notas && (
            <div className="mt-3 rounded-xl p-2" style={{ background: COLORS.surface2 }}>
              <p className="text-[10px] font-semibold mb-0.5" style={{ color: COLORS.textMuted }}>Nota privada</p>
              <p className="text-[11px]" style={{ color: COLORS.text }}>{ficha.notas}</p>
            </div>
          )}

          {/* 🔎 Entrega A — en solo lectura la ficha se consulta: ni editar, ni duplicar, ni archivar, ni eliminar. */}
          {!soloLectura && (
          <div className="flex flex-wrap gap-1.5 mt-3">
            <Accion icono={Pencil} label="Editar" onClick={() => setModo('editar')} />
            <Accion icono={Copy} label="Duplicar" onClick={onDuplicar} />
            <Accion icono={EyeOff} label={ficha.estado === 'Archivada' ? 'Recuperar' : 'Archivar'} onClick={onArchivar} />
            <Accion icono={Trash2} label="Eliminar" tono="negativo" onClick={() => setModo('borrar')} />
          </div>
          )}
        </>
      )}

      {modo === 'editar' && (
        <div className="mt-3">
          <Field label="Nombre"><TextInput value={campos.nombre} onChange={(e) => setCampos({ ...campos, nombre: e.target.value })} /></Field>
          <Field label="Nombre corto">
            <TextInput value={campos.corto} onChange={(e) => setCampos({ ...campos, corto: e.target.value })} placeholder="BIO" />
          </Field>
          <Field label="Icono">
            <div className="flex flex-wrap gap-1">
              {ICONOS_ACTIVIDAD.map((i) => (
                <button key={i.id} onClick={() => setCampos({ ...campos, icono: i.id })}
                  className="w-8 h-8 rounded-lg text-base"
                  style={{ background: campos.icono === i.id ? hexToRgba(accent, 0.2) : COLORS.surface2, border: `1px solid ${campos.icono === i.id ? accent : COLORS.border}` }}
                  aria-label={i.etiqueta}>{i.id}</button>
              ))}
            </div>
          </Field>
          <Field label="Profesor"><TextInput value={campos.persona} onChange={(e) => setCampos({ ...campos, persona: e.target.value })} /></Field>
          <Field label="Aula"><TextInput value={campos.ubicacion} onChange={(e) => setCampos({ ...campos, ubicacion: e.target.value })} /></Field>
          <Field label="Nota privada">
            <TextInput value={campos.notas} onChange={(e) => setCampos({ ...campos, notas: e.target.value })} placeholder="Solo la ves tú" />
          </Field>
          <p className="text-[11px] mb-2" style={{ color: COLORS.textMuted }}>
            Las notas privadas se quedan aquí: no salen en tu día ni se le mandan a la IA.
          </p>
          <div className="flex gap-2">
            <PrimaryButton accent={accent} onClick={() => { onEditar(campos); setModo(null); }}>Guardar</PrimaryButton>
            <div style={{ width: 110, flexShrink: 0 }}><GhostBtn onClick={() => setModo(null)}>Cancelar</GhostBtn></div>
          </div>
        </div>
      )}

      {modo === 'borrar' && (
        <div className="mt-3 rounded-xl p-2" style={{ background: hexToRgba(COLORS.negative, 0.1) }}>
          {/* Apartado 58 — el impacto, con números, ANTES de decidir. */}
          <p className="text-[11px] font-semibold" style={{ color: COLORS.text }}>
            {ficha.titulo} está en {impacto.bloques} {plural(impacto.bloques, 'clase', 'clases')}
            {impacto.examenes ? `, ${impacto.examenes} ${plural(impacto.examenes, 'examen', 'exámenes')}` : ''}
            {impacto.tareas ? ` y ${impacto.tareas} ${plural(impacto.tareas, 'tarea', 'tareas')}` : ''}.
          </p>
          <p className="text-[11px] mt-1 mb-2" style={{ color: COLORS.textMuted }}>
            {impacto.recomendado === 'archivar'
              ? 'Archivarla lo conserva todo y la puedes recuperar. Borrarla no.'
              : 'No la usa nada, así que borrarla no se lleva nada por delante.'}
          </p>
          <div className="flex flex-col gap-2">
            {impacto.recomendado === 'archivar' && (
              <PrimaryButton accent={accent} onClick={() => { onArchivar(); setModo(null); onCerrar(); }}>Archivar</PrimaryButton>
            )}
            <button onClick={() => { onEliminar(); onCerrar(); }} className="text-xs font-semibold text-left" style={{ color: COLORS.negative }}>
              Eliminar de todos modos
            </button>
            <button onClick={() => setModo(null)} className="text-xs font-semibold text-left" style={{ color: COLORS.textMuted }}>Cancelar</button>
          </div>
        </div>
      )}
    </Card>
  );
}

/* ===========================================================================
   OPCIONES AVANZADAS (apartado 63)
   ===========================================================================
   *"Toda la potencia estará disponible, pero sin complicar la interfaz
   básica."* Por eso todo lo de esta fase vive detrás de un solo botón, dentro
   del modo edición: quien solo quiera mirar su horario no ve nada de esto.

   Los cuatro apartados que mandan aquí:

   · **30 — nada se mueve en silencio.** Regenerar las franjas puede dejar
     bloques sin fila; el impacto se calcula y se enseña ANTES de escribir.
   · **56 — archivar en vez de borrar.** Un horario archivado deja de resolver
     fechas, pero sus bloques siguen ahí.
   · **59 — el zoom es de este aparato.** Va a `localStorage`, no a Supabase:
     el iPhone y el ordenador no tienen la misma pantalla.
   · **20 — una configuración extrema no puede destruir la usabilidad.** El
     generador de franjas está topado y el zoom acotado en la propia librería. */
export function PanelAvanzado({ estado, horario, accent, asignaturas, visual, hoy, onVisual, onCambiar, onResultado }) {
  const [abierto, setAbierto] = useState(null);   // 'ver' | 'ciclo' | 'franjas' | 'buscar' | 'horario'
  const [busqueda, setBusqueda] = useState('');
  const [ciclo, setCiclo] = useState(() => cicloDe(horario));
  const [fr, setFr] = useState({ desde: '08:00', hasta: '14:00', intervalo: 60, descanso: 0 });
  const [aviso, setAviso] = useState(null);
  const [confirmando, setConfirmando] = useState(null);
  const [pegado, setPegado] = useState('');

  /* HT F12 · apartado 82 — se revisa ANTES de escribir, como todo desde F4.
     Un JSON mal pegado no puede reventar la pantalla, así que el `parse` va
     dentro de un try. */
  const revisionImportar = useMemo(() => {
    if (!pegado.trim()) return null;
    try { return revisarImportacion(JSON.parse(pegado)); } catch { return { valido: false, error: 'Eso no parece un horario copiado.' }; }
  }, [pegado]);

  const resultados = useMemo(
    () => (busqueda.trim() ? buscarEnHorario(estado, busqueda, { asignaturas }) : []),
    [estado, busqueda, asignaturas],
  );
  const nuevasFranjas = useMemo(() => generarFranjas(fr), [fr]);
  const estructura = useMemo(() => resumenEstructura(estado, horario.id), [estado, horario]);
  const archivados = horariosArchivados(estado);

  const secciones = [
    { id: 'ver', label: 'Ver' },
    { id: 'buscar', label: 'Buscar' },
    { id: 'ciclo', label: 'Semanas A/B' },
    { id: 'franjas', label: 'Franjas' },
    { id: 'horario', label: 'El horario' },
    { id: 'copia', label: 'Copia' },
  ];

  const aplicarFranjas = (forzar) => {
    const impacto = impactoRegenerarFranjas(estado, horario.id, nuevasFranjas);
    if (!impacto.seguro && !forzar) { setAviso(impacto); return; }
    setAviso(null);
    onCambiar(regenerarFranjas(estado, horario.id, nuevasFranjas));
  };

  return (
    <Card>
      <div className="flex flex-wrap gap-1.5 mb-3">
        {secciones.map((s) => (
          <button key={s.id} onClick={() => { setAbierto(abierto === s.id ? null : s.id); setAviso(null); }}
            className="px-2.5 py-1.5 rounded-xl text-[11px] font-semibold"
            style={abierto === s.id
              ? { background: accent, color: COLORS.textOnAccent }
              : { background: COLORS.surface2, color: COLORS.textMuted, border: `1px solid ${COLORS.border}` }}>
            {s.label}
          </button>
        ))}
      </div>

      {abierto === 'ver' && (
        <>
          <Field label="Tamaño de las filas">
            <Select value={visual.densidad} onChange={(e) => onVisual({ ...visual, densidad: e.target.value })}>
              {DENSIDADES.map((d) => <option key={d.id} value={d.id}>{d.label}</option>)}
            </Select>
          </Field>
          <Field label={`Zoom · ${visual.zoom} %`}>
            <input type="range" min={60} max={140} step={10} value={visual.zoom} className="w-full"
              onChange={(e) => onVisual({ ...visual, zoom: Number(e.target.value) })}
              style={{ accentColor: accent }} aria-label="Zoom de la cuadrícula" />
          </Field>
          <p className="text-[11px]" style={{ color: COLORS.textMuted }}>
            El tamaño y el zoom son solo de este aparato. En el ordenador se ven a su medida.
          </p>
        </>
      )}

      {abierto === 'buscar' && (
        <>
          <TextInput value={busqueda} onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Asignatura, aula, profesor…" />
          {busqueda.trim() && (
            <p className="text-[11px] mt-2 mb-1" style={{ color: COLORS.textMuted }}>
              {resultados.length} {plural(resultados.length, 'resultado', 'resultados')}
            </p>
          )}
          {resultados.slice(0, 12).map((b, i) => (
            <ListRow key={b.id} last={i === Math.min(resultados.length, 12) - 1}>
              <span className="text-[11px] font-semibold" style={{ color: COLORS.textMuted, width: 42 }}>{b.inicio}</span>
              <span className="text-xs font-semibold flex-1 truncate" style={{ color: COLORS.text }}>{b.titulo}</span>
              {b.ubicacion && <span className="text-[10px]" style={{ color: COLORS.textMuted }}>{b.ubicacion}</span>}
            </ListRow>
          ))}
        </>
      )}

      {abierto === 'ciclo' && (
        <>
          <p className="text-[11px] mb-2" style={{ color: COLORS.textMuted }}>
            Para horarios que alternan: una semana A y otra B. Cada columna se marca con su semana; las que no
            lleven ninguna salen todas las semanas.
          </p>
          <Field label="Semanas que se repiten">
            <Select value={ciclo.semanas} onChange={(e) => setCiclo({ ...ciclo, semanas: Number(e.target.value) })}>
              {[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n === 1 ? 'Sin alternar' : `${n} semanas`}</option>)}
            </Select>
          </Field>
          {ciclo.semanas > 1 && (
            <Field label="La semana A empieza el">
              <TextInput type="date" value={ciclo.ancla} onChange={(e) => setCiclo({ ...ciclo, ancla: e.target.value })} />
            </Field>
          )}
          {ciclo.semanas > 1 && !ciclo.ancla && (
            <p className="text-[11px] mb-2" style={{ color: COLORS.negative }}>
              Sin esa fecha no se puede saber en qué semana estamos, así que siempre se enseñará la A.
            </p>
          )}
          {ciclo.semanas > 1 && ciclo.ancla && (
            <p className="text-[11px] mb-2" style={{ color: COLORS.textMuted }}>
              Hoy toca la semana {semanaDelCiclo(ciclo, hoy)?.nombre}.
              {gruposDe(horario).length === 0 && ' Todavía no has marcado ninguna columna con su semana.'}
            </p>
          )}
          <PrimaryButton accent={accent} onClick={() => onCambiar(guardarCiclo(estado, horario.id, ciclo))}>
            Guardar
          </PrimaryButton>
        </>
      )}

      {abierto === 'franjas' && (
        <>
          <p className="text-[11px] mb-2" style={{ color: COLORS.textMuted }}>
            Crea de golpe todas las horas del día. Sustituye las que ya hay.
          </p>
          <div className="flex gap-2">
            <Field label="Desde"><TextInput type="time" value={fr.desde} onChange={(e) => setFr({ ...fr, desde: e.target.value })} /></Field>
            <Field label="Hasta"><TextInput type="time" value={fr.hasta} onChange={(e) => setFr({ ...fr, hasta: e.target.value })} /></Field>
          </div>
          <Field label="Cada">
            <Select value={fr.intervalo} onChange={(e) => setFr({ ...fr, intervalo: Number(e.target.value) })}>
              {INTERVALOS.map((n) => <option key={n} value={n}>{n} minutos</option>)}
            </Select>
          </Field>
          <Field label="Descanso entre clases">
            <Select value={fr.descanso} onChange={(e) => setFr({ ...fr, descanso: Number(e.target.value) })}>
              {[0, 5, 10, 15, 20].map((n) => <option key={n} value={n}>{n === 0 ? 'Sin descanso' : `${n} minutos`}</option>)}
            </Select>
          </Field>
          <p className="text-[11px] mb-2" style={{ color: COLORS.textMuted }}>
            Saldrían {nuevasFranjas.length} {plural(nuevasFranjas.length, 'franja', 'franjas')}
            {nuevasFranjas.length ? `, de ${nuevasFranjas[0].inicio} a ${nuevasFranjas[nuevasFranjas.length - 1].fin}` : ''}.
          </p>
          {aviso && (
            <div className="rounded-xl p-2 mb-2" style={{ background: hexToRgba(COLORS.negative, 0.1) }}>
              <p className="text-[11px] font-semibold" style={{ color: COLORS.negative }}>
                {aviso.huerfanos} {plural(aviso.huerfanos, 'clase se quedaría', 'clases se quedarían')} fuera de la rejilla nueva.
              </p>
              <p className="text-[11px] mb-2" style={{ color: COLORS.textMuted }}>
                No se borran ni se mueven: conservan su hora, pero dejarían de encajar en ninguna franja.
              </p>
              <PrimaryButton accent={accent} onClick={() => aplicarFranjas(true)}>Hacerlo igualmente</PrimaryButton>
            </div>
          )}
          {!aviso && nuevasFranjas.length > 0 && (
            <PrimaryButton accent={accent} onClick={() => aplicarFranjas(false)}>Crear las franjas</PrimaryButton>
          )}
        </>
      )}

      {abierto === 'copia' && (
        <>
          {/* HT F12 · apartados 82 y 83 — llevarse el horario y traerlo.
              ⚠️ Lo que confirmaste, los avisos ya dados y la mochila de cada día
              NO viajan: son de este curso y de este aparato. Llevárselos daría
              un histórico que no ocurrió. */}
          <p className="text-[11px] mb-2" style={{ color: COLORS.textMuted }}>
            Copia tu horario para guardarlo o pasarlo a otro sitio. Se lleva los días, las asignaturas y
            las reglas; no se lleva lo que ya hiciste ni los avisos que ya te dio.
          </p>
          <div className="flex flex-wrap gap-1.5">
            <Accion icono={Copy} label="Copiar al portapapeles" onClick={() => {
              const texto = JSON.stringify(exportarHorario(estado, { nombre: horario.nombre }));
              try { navigator.clipboard?.writeText(texto); setAviso({ copiado: true }); } catch { setAviso({ copiado: false }); }
            }} />
          </div>
          {aviso?.copiado === true && <p className="text-[11px] mt-2" style={{ color: accent }}>Copiado. Pégalo donde quieras guardarlo.</p>}
          {aviso?.copiado === false && <p className="text-[11px] mt-2" style={{ color: COLORS.negative }}>Este navegador no ha dejado copiarlo.</p>}

          <Field label="Pegar un horario copiado">
            <TextInput value={pegado} onChange={(e) => { setPegado(e.target.value); setAviso(null); }} placeholder="Pega aquí el texto" />
          </Field>
          {revisionImportar && (
            revisionImportar.valido ? (
              <div className="rounded-xl p-2 mb-2" style={{ background: COLORS.surface2 }}>
                <p className="text-[11px]" style={{ color: COLORS.text }}>
                  «{revisionImportar.nombre}»: {revisionImportar.cuenta.horarios} {plural(revisionImportar.cuenta.horarios, 'horario', 'horarios')},
                  {' '}{revisionImportar.cuenta.actividades} {plural(revisionImportar.cuenta.actividades, 'asignatura', 'asignaturas')} y
                  {' '}{revisionImportar.cuenta.bloques} {plural(revisionImportar.cuenta.bloques, 'clase', 'clases')}.
                </p>
                <p className="text-[10px] mt-1 mb-2" style={{ color: COLORS.textMuted }}>
                  Se añadirá a lo que ya tienes, desactivado. Si pegas lo mismo dos veces no se duplica nada.
                </p>
                <PrimaryButton accent={accent} onClick={() => {
                  /* B-3 — lo pegado entra desactivado (`importarHorario`), y lo que se suma a un horario que ya está en la
                     agenda pasa por el embudo (B-1): si coincidiría con algo, no se pega nada. */
                  const r = importarHorario(estado, JSON.parse(pegado));
                  if (r.error) { setAviso({ fallo: r.error }); return; }
                  const g = onCambiar(r.estado);
                  if (g && g.error) { setAviso({ fallo: g.error }); return; }
                  setPegado(''); setAviso({ importado: true });
                }}>
                  Añadirlo a mi horario
                </PrimaryButton>
              </div>
            ) : (
              <p className="text-[11px] mb-2" style={{ color: COLORS.negative }}>{revisionImportar.error}</p>
            )
          )}
          {aviso?.importado && <p className="text-[11px]" style={{ color: accent }}>Añadido, desactivado: actívalo desde Mis horarios para que salga en tu agenda.</p>}
          {aviso?.fallo && <p className="text-xs" role="alert" data-pegar-fallo style={{ color: COLORS.negative }}>{aviso.fallo}</p>}
        </>
      )}

      {abierto === 'horario' && (
        <>
          <p className="text-[11px] mb-2" style={{ color: COLORS.textMuted }}>
            {estructura?.columnas} {plural(estructura?.columnas, 'columna', 'columnas')} y {estructura?.filas} {plural(estructura?.filas, 'fila', 'filas')}
            {estructura?.sinHora ? ` (${estructura.sinHora} sin hora)` : ''}.
          </p>
          {[...new Set((estructura?.validacion.problemas || []).map(describirProblema))].map((texto, i) => (
            <p key={i} className="text-[11px] mb-1 flex items-start gap-1" style={{ color: COLORS.negative }}>
              <AlertTriangle size={10} className="mt-0.5 flex-shrink-0" /> {texto}
            </p>
          ))}
          {/* 🐛 Entrega 3 · F5, apartado 3 — *"Los horarios no se pueden eliminar
              completamente; actualmente parece que solo pueden archivarse."* Y era
              literal: `eliminarHorario` existe desde HT F2, con su borrado en
              cascada, y **ninguna pantalla la llamaba**. Aquí está el botón, y
              ⚠️ **NO sustituye a Archivar**: el enunciado lo prohíbe expresamente,
              son dos acciones distintas y las dos siguen. */}
          <div className="flex flex-wrap gap-1.5 mt-2">
            {/* 🛡 B-4 (2026-11-30) — la MISMA acción que «Duplicar» de Mis horarios (`aplicarAccionDeGestion`): una copia
                independiente y DESACTIVADA (C-92 punto 4). Antes `duplicarHorario` la dejaba archivada (GE F2). */}
            <Accion icono={Copy} label="Duplicar para otro curso"
              onClick={() => { const r = aplicarAccionDeGestion(estado, horario.id, 'duplicar', { hoy }); if (r.aplicado) { const g = onCambiar(r.estado); setAviso(g && g.error ? { fallo: g.error } : { duplicado: textoDeHecho('duplicar', '', { copia: r.horario.nombre }) }); } else setAviso({ fallo: r.texto }); }} />
            <Accion icono={EyeOff} label="Archivar" onClick={() => setConfirmando('archivar')} />
            <Accion icono={Trash2} label="Eliminar" tono={COLORS.negative} onClick={() => setConfirmando('eliminar')} />
          </div>
          {aviso?.duplicado && <p className="text-xs mt-2" role="status" data-duplicado style={{ color: accent }}>{aviso.duplicado} Actívalo desde Mis horarios cuando quieras que salga en tu agenda.</p>}
          {abierto === 'horario' && aviso?.fallo && <p className="text-xs mt-2" role="alert" style={{ color: COLORS.negative }}>{aviso.fallo}</p>}
          {confirmando === 'archivar' && (
            <div className="rounded-xl p-2 mt-2" style={{ background: COLORS.surface2 }}>
              <p className="text-[11px] mb-2" style={{ color: COLORS.text }}>
                Archivarlo lo saca de la vista y deja de aparecer en tus días, pero no se borra nada: sus clases
                siguen guardadas y puedes recuperarlo cuando quieras.
              </p>
              <div className="flex gap-2">
                <PrimaryButton accent={COLORS.negative}
                  onClick={() => { onCambiar(archivarHorario(estado, horario.id)); setConfirmando(null); }}>
                  Archivar
                </PrimaryButton>
                <div style={{ width: 110, flexShrink: 0 }}>
                  <GhostBtn onClick={() => setConfirmando(null)}>Cancelar</GhostBtn>
                </div>
              </div>
            </div>
          )}
          {confirmando === 'eliminar' && (() => {
            /* Apartado 3, punto 3: *"explicar que la acción es permanente"*. El
               impacto se calcula sobre lo que hay de verdad — nada se mueve en
               silencio (HT F4, apartado 30) — y NO promete recuperarlo, porque
               un horario no va a la papelera. */
            const imp = impactoEliminarHorario(estado, horario.id);
            if (!imp) return null;
            return (
              <div className="rounded-xl p-2 mt-2" style={{ background: COLORS.surface2, border: `1px solid ${COLORS.negative}` }}>
                <p className="text-[11px] font-semibold mb-1" style={{ color: COLORS.text }}>{imp.texto}</p>
                <p className="text-[11px] mb-1" style={{ color: COLORS.negative }}>{imp.aviso}</p>
                <p className="text-[11px] mb-2" style={{ color: COLORS.textMuted }}>{imp.seConserva}</p>
                <div className="flex gap-2">
                  <PrimaryButton accent={COLORS.negative}
                    onClick={() => { onCambiar(eliminarDeVerdad(estado, horario.id, { confirmado: true })); setConfirmando(null); }}>
                    Eliminar horario
                  </PrimaryButton>
                  <div style={{ width: 110, flexShrink: 0 }}>
                    <GhostBtn onClick={() => setConfirmando(null)}>Cancelar</GhostBtn>
                  </div>
                </div>
              </div>
            );
          })()}
          {/* Apartado 4 — los archivados, en su sección aparte y con las tres
              acciones que pide: restaurar, duplicar y eliminar definitivamente. */}
          {archivados.length > 0 && (
            <>
              <p className="text-[10px] font-bold uppercase tracking-wide mt-3 mb-1" style={{ color: COLORS.textMuted }}>
                Archivados
              </p>
              {/* 🗂 Horarios F3 · paso 4 — «Restaurar» lo devuelve DESACTIVADO, nunca activo (docs/20 §7.3, C-92 punto 5):
                  se activa después desde Mis horarios, con su comprobación de coincidencias. */}
              <p className="text-[11px] mb-1" style={{ color: COLORS.textMuted }}>
                Al restaurarlo vuelve desactivado: se activa desde Mis horarios.
              </p>
              {archivados.map((h, i) => (
                <div key={h.id} className="py-1.5" style={{ borderBottom: i === archivados.length - 1 ? 'none' : `1px solid ${COLORS.border}` }}>
                  <div className="flex items-center gap-2">
                    <span className="text-xs flex-1 truncate" style={{ color: COLORS.text }}>{h.nombre}</span>
                    <button onClick={() => { const r = aplicarAccionDeGestion(estado, h.id, 'recuperar', { hoy }); if (r.aplicado) onCambiar(r.estado); }}
                      className="text-[10px] font-semibold p-1.5 -m-1.5" style={{ color: accent }}>
                      Restaurar
                    </button>
                    <button onClick={() => { const r = aplicarAccionDeGestion(estado, h.id, 'duplicar', { hoy }); if (r.aplicado) { const g = onCambiar(r.estado); setAviso(g && g.error ? { fallo: g.error } : { duplicado: textoDeHecho('duplicar', '', { copia: r.horario.nombre }) }); } else setAviso({ fallo: r.texto }); }}
                      className="text-[10px] font-semibold p-1.5 -m-1.5" style={{ color: COLORS.textMuted }}>
                      Duplicar
                    </button>
                    <button onClick={() => setConfirmando(`eliminar:${h.id}`)}
                      className="text-[10px] font-semibold p-1.5 -m-1.5" style={{ color: COLORS.negative }}>
                      Eliminar
                    </button>
                  </div>
                  {confirmando === `eliminar:${h.id}` && (() => {
                    const imp = impactoEliminarHorario(estado, h.id);
                    if (!imp) return null;
                    return (
                      <div className="rounded-xl p-2 mt-1.5" style={{ background: COLORS.bg, border: `1px solid ${COLORS.negative}` }}>
                        <p className="text-[11px] mb-1" style={{ color: COLORS.text }}>{imp.texto}</p>
                        <p className="text-[11px] mb-2" style={{ color: COLORS.negative }}>{imp.aviso}</p>
                        <div className="flex gap-2">
                          <PrimaryButton accent={COLORS.negative}
                            onClick={() => { onCambiar(eliminarDeVerdad(estado, h.id, { confirmado: true })); setConfirmando(null); }}>
                            Eliminar horario
                          </PrimaryButton>
                          <div style={{ width: 110, flexShrink: 0 }}>
                            <GhostBtn onClick={() => setConfirmando(null)}>Cancelar</GhostBtn>
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              ))}
            </>
          )}
        </>
      )}
    </Card>
  );
}

/* ===========================================================================
   🗂 HORARIOS · FASE 3 · PASO 6 — LA VISTA DÍA (`docs/20` §3, §5.1–§5.3 y §12.3)
   ===========================================================================
   Pinta lo que compone `lineaDeTiempoDelDia` (`src/lib/lineaDeTiempoDia.js`), que sale de `resolverDia`: aquí no se
   decide qué sale ni se calcula nada del horario, solo se coloca. **No escribe nada**: cambiar de día, ir a hoy o
   elegir otra fecha solo cambian la fecha que se mira (`onCambiarFecha`). Tocar una actividad abre el detalle de
   siempre (`PanelBloque`), como antes. Lo que `docs/20` deja para más adelante (añadir desde la agenda, quitar un día
   libre, el `⋯` con lo de Hoy, el gesto de deslizar) no se pinta: ni un control decorativo (regla 8). */
function TarjetaActividadDia({ ev, accent, onAbrir }) {
  const color = ev.color || accent;
  const alto = ev.alto;
  const ancho = 100 / (ev.carriles || 1);
  const comun = {
    'data-horario-dia-actividad': ev.titulo,
    'aria-label': ev.etiqueta,
    className: `absolute rounded-lg text-left overflow-hidden ${alto < 44 ? 'toque-44' : ''}`,
    style: {
      top: ev.top,
      height: alto,
      left: `calc(${ancho * ev.carril}% + 2px)`,
      width: `calc(${ancho}% - 4px)`,
      background: hexToRgba(color, 0.16),
      borderLeft: `3px solid ${color}`,
      /* `docs/20` §15.1 — la coincidencia no es solo color: un contorno discontinuo. */
      outline: ev.coincide ? `2px dashed ${COLORS.text}` : undefined,
      outlineOffset: ev.coincide ? -2 : undefined,
      padding: alto >= 32 ? '4px 6px' : '0 6px',
    },
  };
  const contenido = (
    <>
      <span className="flex items-center gap-1 min-w-0">
        <span className="text-xs font-semibold leading-4 truncate flex-1" style={{ color: COLORS.text }}>{ev.titulo}</span>
        {ev.coincide && (
          <span className="inline-flex items-center gap-0.5 rounded-md px-1 text-xs leading-4 flex-shrink-0"
            style={{ background: COLORS.surface, border: `1px solid ${COLORS.border}`, color: COLORS.text }}>
            <AlertTriangle size={11} aria-hidden="true" style={{ color: COLORS.warning }} />
            {ev.carriles === 1 && alto >= 32 ? 'Coincide' : null}
          </span>
        )}
        {ev.chapa && (
          <span data-horario-chapa={ev.chapa.nombre} aria-hidden="true"
            className="inline-flex items-center gap-1 rounded-md px-1 text-xs leading-4 font-semibold flex-shrink-0"
            style={{ background: COLORS.surface, border: `1px solid ${COLORS.border}`, color: COLORS.text }}>
            <span className="inline-block rounded-full" style={{ width: 6, height: 6, background: ev.chapa.color || COLORS.textMuted }} />
            {ev.chapa.icono || ev.chapa.iniciales}
          </span>
        )}
      </span>
      {alto >= 32 && (
        <span className="block text-xs leading-4 truncate" style={{ color: COLORS.textMuted }}>
          {ev.fin ? `${ev.inicio}–${ev.fin}` : ev.inicio}{ev.ubicacion ? ` · ${ev.ubicacion}` : ''}
        </span>
      )}
      {alto >= 48 && ev.origen !== 'horario' && (
        <span className="flex items-center gap-1 text-xs leading-4" style={{ color: COLORS.text }}>
          <Pencil size={10} aria-hidden="true" /> {ev.origen === 'anadido' ? 'Añadido este día' : 'Cambiado este día'}
        </span>
      )}
    </>
  );
  /* Lo añadido a mano un día no tiene bloque: no hay detalle que abrir (como antes). */
  return ev.bloqueId
    ? <button type="button" onClick={() => onAbrir(ev)} {...comun}>{contenido}</button>
    : <div role="group" {...comun}>{contenido}</div>;
}

export function VistaDiaHorario({ linea, accent, onCambiarFecha, onAbrir, onExportar = null }) {
  const [eligiendo, setEligiendo] = useState(false);
  if (!linea) return null;
  const { titulo } = linea;
  const fechaTexto = titulo.etiqueta ? `${titulo.etiqueta} · ${titulo.texto}` : titulo.texto;
  const sinHorario = linea.horariosDelDia.length === 0;
  const flecha = { background: COLORS.surface2 };
  return (
    <div className="space-y-3" data-horario-dia={linea.fecha}>
      {/* §3 — ‹ › de 44 px, la fecha que se mira y «Hoy» solo fuera de hoy (§2.2: un botón que no hace nada sería decorativo). */}
      <Card style={{ padding: '0.85rem 1.1rem' }}>
        <div className="flex items-center justify-between gap-2">
          <button type="button" onClick={() => onCambiarFecha(addDays(linea.fecha, -1))} aria-label="Día anterior"
            className="p-2 rounded-full toque-44 flex-shrink-0" style={flecha}>
            <ChevronLeft size={16} aria-hidden="true" style={{ color: COLORS.text }} />
          </button>
          <div className="text-center min-w-0">
            <button type="button" onClick={() => setEligiendo(true)} aria-label={`${fechaTexto}. Elegir otra fecha`}
              data-horario-dia-fecha className="text-sm font-bold truncate max-w-full toque-44" style={{ color: COLORS.text }}>
              {fechaTexto}
            </button>
            {!titulo.esHoy && (
              <button type="button" onClick={() => onCambiarFecha(linea.hoy)} aria-label="Volver a hoy"
                className="block mx-auto text-xs font-semibold mt-0.5 toque-44" style={{ color: accent }}>
                Hoy
              </button>
            )}
          </div>
          <button type="button" onClick={() => onCambiarFecha(addDays(linea.fecha, 1))} aria-label="Día siguiente"
            className="p-2 rounded-full toque-44 flex-shrink-0" style={flecha}>
            <ChevronRight size={16} aria-hidden="true" style={{ color: COLORS.text }} />
          </button>
        </div>
        {/* 🗂 F4-7 — «Exportar» (`docs/20` §5.6). Sin `⋯` todavía: con una sola acción, el botón directo (DC-26). */}
        {onExportar && (
          <div className="flex justify-end mt-1">
            <button type="button" onClick={onExportar} data-horario-exportar="dia"
              className="inline-flex items-center gap-1 text-xs font-semibold toque-44" style={{ color: accent }}>
              <Share size={13} aria-hidden="true" /> Exportar
            </button>
          </div>
        )}
      </Card>
      {eligiendo && (
        <CambiarFecha elemento={{ titulo: 'Ver otro día' }} valor={linea.fecha} accent={accent}
          onCerrar={() => setEligiendo(false)}
          onGuardar={(f) => { setEligiendo(false); if (f) onCambiarFecha(f); }} />
      )}

      {/* MS F2 — al cambiar de día, un fundido del contenido, sin rehacer la página. */}
      <CambioDeContenido clave={linea.fecha} className="space-y-3">
        {/* §5.1 — «Ahora» y «Después», solo hoy y solo si hay algo. */}
        {linea.esHoy && (linea.ahora || linea.despues) && (
          <Card style={{ padding: '0.75rem 1.1rem' }}>
            <div data-horario-dia-ahora className="space-y-1">
              {linea.ahora && (
                <p className="text-xs" style={{ color: COLORS.text }}>
                  <span className="font-bold uppercase mr-1.5" style={{ color: accent }}>Ahora</span>
                  {linea.ahora.titulo} · hasta {linea.ahora.fin}
                </p>
              )}
              {linea.despues && (
                <p className="text-xs" style={{ color: COLORS.text }}>
                  <span className="font-bold uppercase mr-1.5" style={{ color: COLORS.textMuted }}>Después</span>
                  {linea.despues.titulo} · {linea.despues.inicio} (en {describirMinutos(linea.despues.minutosPara)})
                </p>
              )}
            </div>
          </Card>
        )}

        {/* §5.2 — un día libre se dice, no se confunde con un día vacío. */}
        {linea.diasLibres.length > 0 && (
          <Card style={{ padding: '0.75rem 1.1rem' }}>
            <p data-horario-dia-libre className="text-xs font-semibold" style={{ color: COLORS.text }}>
              Día libre · {linea.diasLibres.join(' · ')}
            </p>
          </Card>
        )}

        {/* §12.3 — un día sin nada no dibuja una línea de tiempo vacía. */}
        {linea.vacio && linea.diasLibres.length === 0 && (
          <Card style={{ padding: '0.85rem 1.1rem' }}>
            <p data-horario-dia-vacio className="text-xs text-center" style={{ color: COLORS.textMuted }}>
              {sinHorario ? 'Ningún horario activo cuenta este día.' : 'Nada en tu horario este día.'}
            </p>
          </Card>
        )}

        {linea.tramos.length > 0 && (
          <Card style={{ padding: '0.85rem 0.9rem' }}>
            <div data-horario-dia-linea>
              {linea.tramos.map((t) => (t.tipo === 'hueco' ? (
                <p key={`h-${t.desde}`} data-horario-dia-hueco className="text-xs py-2 flex items-center gap-2" style={{ color: COLORS.textMuted }}>
                  <span style={{ width: 40 }} className="text-right">{t.desde}</span>
                  <span>· libre hasta {t.hasta}</span>
                  {t.ahora && <span className="font-semibold" style={{ color: accent }}>· ahora</span>}
                </p>
              ) : (
                <div key={`t-${t.desde}`} className="relative" style={{ height: t.alto }}>
                  {[...new Map(t.eventos.map((ev) => [ev.inicio, ev.top])).entries()].map(([hora, top]) => (
                    <span key={hora} aria-hidden="true" className="absolute left-0 text-xs leading-4 text-right" style={{ top, width: 40, color: COLORS.textMuted }}>{hora}</span>
                  ))}
                  <div className="absolute top-0 bottom-0" style={{ left: 48, right: 0 }}>
                    {t.eventos.map((ev, i) => (
                      <TarjetaActividadDia key={`${ev.bloqueId || 'anadido'}-${ev.inicio}-${i}`} ev={ev} accent={accent} onAbrir={onAbrir} />
                    ))}
                  </div>
                  {/* §5.2 — la hora de ahora, solo hoy: una línea fina del acento (sin animación). */}
                  {t.ahoraTop !== null && (
                    <div data-horario-dia-ahora-linea aria-hidden="true" className="absolute pointer-events-none"
                      style={{ top: t.ahoraTop, left: 44, right: 0, height: 2, background: accent }} />
                  )}
                </div>
              )))}
            </div>
          </Card>
        )}

        {linea.sinHora.length > 0 && (
          <Card style={{ padding: '0.85rem 1.1rem' }}>
            <p className="text-xs font-bold uppercase mb-1" style={{ color: COLORS.textMuted }}>Sin hora</p>
            {linea.sinHora.map((ev, i) => (
              <p key={`${ev.bloqueId || 'sin'}-${i}`} data-horario-dia-sin-hora className="text-xs" style={{ color: COLORS.text }}>
                · {ev.titulo}{ev.chapa ? ` · ${ev.chapa.nombre}` : ''}
              </p>
            ))}
          </Card>
        )}

        {/* §5.2 — lo cancelado se ve, atenuado y tachado: no desaparece sin más. */}
        {linea.cancelados.length > 0 && (
          <Card style={{ padding: '0.85rem 1.1rem' }}>
            <p className="text-xs font-bold uppercase mb-1" style={{ color: COLORS.textMuted }}>No hay este día</p>
            {linea.cancelados.map((ev, i) => (
              <p key={`${ev.bloqueId}-${i}`} data-horario-dia-cancelado className="text-xs" style={{ color: COLORS.textMuted }}>
                <span className="line-through">{ev.inicio} {ev.titulo}</span>{ev.chapa ? ` · ${ev.chapa.nombre}` : ''}
              </p>
            ))}
          </Card>
        )}
      </CambioDeContenido>
    </div>
  );
}

/* ===========================================================================
   🗂 HORARIOS · FASE 3 · PASO 7 — LA VISTA SEMANA (`docs/20` §3, §4 y §6)
   ===========================================================================
   Pinta lo que compone `semanaDeLaAgenda` (`src/lib/semanaHorario.js`): siete veces la vista Día del paso 6, que sale
   de `resolverDia`. Aquí no se decide qué sale ni se calcula nada del horario, solo se coloca. **No escribe nada**:
   cambiar de semana o volver a esta solo cambian la fecha que se mira (`onCambiarFecha`); tocar un día lo abre en la
   vista Día (`onIrADia`); tocar una actividad abre el detalle de siempre (`PanelBloque`), con la fecha de ese día.
     · Día por día en vertical, con el mapa de la semana arriba (§6.2): nunca siete columnas comprimidas ni
       desplazamiento horizontal. **También en el escritorio**: la aplicación vive en una columna de `max-w-md` (unos
       448 px) en todos los tamaños, y ahí la rejilla de siete columnas de §4 saldría a 48 px por día, ilegible.
       Ensanchar la columna es una decisión de toda la aplicación, no de este paso (C-92 · paso 7).
     · La leyenda de las chapas no es un filtro (§4): es texto, no botones.
     · Sin `⋯ → Vista` ni rango de horas que elegir (C-92). */
function ChapaSemana({ chapa }) {
  if (!chapa) return null;
  return (
    <span data-horario-chapa={chapa.nombre} aria-hidden="true"
      className="inline-flex items-center gap-1 rounded-md px-1 text-xs leading-4 font-semibold flex-shrink-0"
      style={{ background: COLORS.surface, border: `1px solid ${COLORS.border}`, color: COLORS.text }}>
      <span className="inline-block rounded-full" style={{ width: 6, height: 6, background: chapa.color || COLORS.textMuted }} />
      {chapa.icono || chapa.iniciales}
    </span>
  );
}

function FilaActividadSemana({ ev, accent, onAbrir }) {
  const color = ev.color || accent;
  const comun = {
    'data-horario-semana-actividad': ev.titulo,
    'aria-label': ev.etiqueta,
    className: 'w-full flex items-start gap-2 rounded-lg px-2 py-1.5 text-left toque-44',
    style: {
      background: hexToRgba(color, 0.12),
      borderLeft: `3px solid ${color}`,
      outline: ev.coincide ? `2px dashed ${COLORS.text}` : undefined,
      outlineOffset: ev.coincide ? -2 : undefined,
    },
  };
  const contenido = (
    <>
      <span className="text-xs leading-5 flex-shrink-0 tabular-nums" style={{ color: COLORS.textMuted, width: 84 }}>
        {ev.fin ? `${ev.inicio}–${ev.fin}` : ev.inicio}
      </span>
      {/* §6.2 — el nombre entero, con salto de línea si hace falta: nunca «Mate…». */}
      <span className="text-xs leading-5 font-semibold flex-1 min-w-0 break-words" style={{ color: COLORS.text }}>
        {ev.titulo}
        {ev.origen !== 'horario' && (
          <span className="font-normal" style={{ color: COLORS.textMuted }}> · {ev.origen === 'anadido' ? 'añadido este día' : 'cambiado este día'}</span>
        )}
      </span>
      {ev.coincide && (
        <span className="inline-flex items-center gap-0.5 rounded-md px-1 text-xs leading-5 flex-shrink-0"
          style={{ background: COLORS.surface, border: `1px solid ${COLORS.border}`, color: COLORS.text }}>
          <AlertTriangle size={11} aria-hidden="true" style={{ color: COLORS.warning }} /> Coincide
        </span>
      )}
      <ChapaSemana chapa={ev.chapa} />
    </>
  );
  return ev.bloqueId
    ? <button type="button" onClick={() => onAbrir(ev)} {...comun}>{contenido}</button>
    : <div role="group" {...comun}>{contenido}</div>;
}

export function VistaSemanaHorario({ semana, accent, onCambiarFecha, onIrADia, onAbrir, onExportar = null, estado = null }) {
  /* C-98 — la misma semana en cuadrícula (con el tema de sus horarios). Sin `estado` (una prueba que pinta solo la
     lista), no sale. */
  if (!semana) return null;
  const cuadricula = estado ? piezasDeLaSemana(semana, estado) : null;
  const sinHorario = semana.dias.every((d) => d.linea.horariosDelDia.length === 0);
  const flecha = { background: COLORS.surface2 };
  const cabeceraDia = (d) => `${d.nombre}${d.esHoy ? ' · hoy' : ''}`;
  /* C-99 — la cabecera dice de qué horario es («Horario: 1HCS»), con el nombre real; ya no el rango de la semana (los
     días con su número siguen en el mapa de abajo). */
  const nombresSemana = cuadricula ? cuadricula.horarios.map((h) => h.nombre) : (semana.leyenda || []).filter(Boolean).map((c) => c.nombre);
  return (
    <div className="space-y-3" data-horario-semana={semana.lunes}>
      {/* §6.2 — ‹ › de 44 px y volver a esta semana solo fuera de ella (§2.2); en medio, el horario (C-99). */}
      <Card style={{ padding: '0.85rem 1.1rem' }}>
        <div className="flex items-center justify-between gap-2">
          <button type="button" onClick={() => onCambiarFecha(addDays(semana.lunes, -7))} aria-label="Semana anterior"
            className="p-2 rounded-full toque-44 flex-shrink-0" style={flecha}>
            <ChevronLeft size={16} aria-hidden="true" style={{ color: COLORS.text }} />
          </button>
          <div className="text-center min-w-0">
            <p data-horario-semana-titulo className="text-sm font-bold" style={{ color: COLORS.text }}>{tituloDeHorarios(nombresSemana)}</p>
            {!semana.esEstaSemana && (
              <button type="button" onClick={() => onCambiarFecha(semana.hoy)} aria-label="Volver a esta semana"
                className="block mx-auto text-xs font-semibold mt-0.5 toque-44" style={{ color: accent }}>
                Esta semana
              </button>
            )}
          </div>
          <button type="button" onClick={() => onCambiarFecha(addDays(semana.lunes, 7))} aria-label="Semana siguiente"
            className="p-2 rounded-full toque-44 flex-shrink-0" style={flecha}>
            <ChevronRight size={16} aria-hidden="true" style={{ color: COLORS.text }} />
          </button>
        </div>
        {onExportar && (
          <div className="flex justify-end mt-1">
            <button type="button" onClick={onExportar} data-horario-exportar="semana"
              className="inline-flex items-center gap-1 text-xs font-semibold toque-44" style={{ color: accent }}>
              <Share size={13} aria-hidden="true" /> Exportar
            </button>
          </div>
        )}
      </Card>

      <CambioDeContenido clave={semana.lunes} className="space-y-3">
        {/* §6.2 — el mapa de la semana: siete columnitas con la ocupación; tocar una abre ese día; hoy, marcado. */}
        <Card style={{ padding: '0.75rem 0.9rem' }}>
          <div className="grid grid-cols-7 gap-1" data-horario-semana-mapa>
            {semana.dias.map((d) => (
              <button key={d.fecha} type="button" onClick={() => onIrADia(d.fecha)}
                aria-label={`${d.mapa}. Abrir este día`} data-horario-semana-mapa-dia={d.fecha}
                className="flex flex-col items-center gap-0.5 rounded-lg py-1 toque-44 min-w-0"
                style={d.esHoy ? { border: `2px solid ${accent}` } : { border: '2px solid transparent' }}>
                <span className="text-xs font-bold" style={{ color: d.esHoy ? accent : COLORS.textMuted }}>{d.corto}</span>
                <span className="text-xs" style={{ color: COLORS.text }}>{d.numero}</span>
                <span aria-hidden="true" className="flex items-end justify-center rounded" style={{ height: 24, width: 14, background: COLORS.surface2 }}>
                  {d.total > 0 && (
                    <span className="block rounded" style={{ width: 14, height: Math.max(3, Math.round(d.nivel * 24)), background: accent }} />
                  )}
                </span>
              </button>
            ))}
          </div>
          {semana.mostrarChapa && (
            <p data-horario-semana-leyenda className="text-xs mt-2 flex flex-wrap items-center gap-x-2 gap-y-1" style={{ color: COLORS.textMuted }}>
              {semana.leyenda.map((c) => (
                <span key={c.horarioId} className="inline-flex items-center gap-1"><ChapaSemana chapa={c} /> {c.nombre}</span>
              ))}
            </p>
          )}
        </Card>

        {cuadricula && !sinHorario && (
          <Card style={{ padding: '0.75rem 0.6rem' }}>
            <div data-horario-semana-cuadricula="">
              <CuadriculaHorario piezas={cuadricula.piezas} descansos={cuadricula.descansos} dias={cuadricula.dias}
                tema={temaDeHorarios(cuadricula.horarios)} onAbrir={onAbrir} vacio="Sin actividades con hora esta semana." />
            </div>
          </Card>
        )}

        {sinHorario && (
          <Card style={{ padding: '0.85rem 1.1rem' }}>
            <p data-horario-semana-vacia className="text-xs text-center" style={{ color: COLORS.textMuted }}>
              Ningún horario activo cuenta esta semana.
            </p>
          </Card>
        )}

        {/* §6.2 — cada día es una lista, con la hora completa, el nombre entero y la chapa. En todos los tamaños: la
            aplicación vive en una columna de `max-w-md` también en el escritorio (ver la cabecera). */}
        <div className="space-y-3" data-horario-semana-lista>
          {semana.dias.map((d) => (
            <Card key={d.fecha} style={{ padding: '0.75rem 0.9rem' }}>
              <div data-horario-semana-dia={d.fecha} className="space-y-1.5">
                <button type="button" onClick={() => onIrADia(d.fecha)} aria-label={`${cabeceraDia(d)}. Abrir este día`}
                  data-horario-semana-abrir-dia={d.fecha}
                  className="text-xs font-bold uppercase tracking-wide text-left toque-44" style={{ color: d.esHoy ? accent : COLORS.textMuted }}>
                  {cabeceraDia(d)}
                  {d.total === 0 && d.cancelados.length === 0 && d.diasLibres.length === 0 && <span className="normal-case font-normal"> · sin actividades</span>}
                </button>
                {d.diasLibres.length > 0 && (
                  <p data-horario-semana-libre className="text-xs font-semibold" style={{ color: COLORS.text }}>Día libre · {d.diasLibres.join(' · ')}</p>
                )}
                {d.eventos.map((ev, i) => (
                  <FilaActividadSemana key={`${ev.bloqueId || 'anadido'}-${ev.inicio}-${i}`} ev={ev} accent={accent} onAbrir={onAbrir} />
                ))}
                {d.sinHora.map((ev, i) => (
                  <p key={`s-${ev.bloqueId || i}`} data-horario-semana-sin-hora className="text-xs" style={{ color: COLORS.text }}>
                    Sin hora · {ev.titulo}{ev.chapa ? ` · ${ev.chapa.nombre}` : ''}
                  </p>
                ))}
                {d.cancelados.map((ev, i) => (
                  <p key={`c-${ev.bloqueId}-${i}`} data-horario-semana-cancelado className="text-xs" style={{ color: COLORS.textMuted }}>
                    <span className="line-through">{ev.inicio} {ev.titulo}</span> · no hay este día
                  </p>
                ))}
              </div>
            </Card>
          ))}
        </div>

      </CambioDeContenido>
    </div>
  );
}

/* 🛡 B-1 (2026-11-30) — el aviso de un cambio que no se ha guardado porque coincidiría con algo (`docs/20` §10.1: lo
   que coincide, de qué horario y cuándo, y la salida). Se queda hasta que se cierra o hasta el siguiente cambio que sí
   se guarda: un cambio rechazado no puede pasar sin que se vea, aunque se pidiera desde un panel que no lo pinta. */
function AvisoCoincidencia({ coincidencia, accent, onCerrar }) {
  if (!coincidencia || coincidencia.puedeGuardar) return null;
  return createPortal(
    <div className="fixed left-0 right-0 z-aviso flex justify-center px-4" style={{ bottom: 'calc(var(--safe-bottom) + 5.5rem)' }}
      role="alert" aria-live="assertive" data-aviso-coincidencia>
      <div className="max-w-md w-full rounded-2xl px-4 py-3 shadow-lg aviso-entra" style={{ background: COLORS.surface2, border: `1px solid ${COLORS.negative}` }}>
        <p className="text-sm font-semibold flex items-start gap-2" style={{ color: COLORS.text }}>
          <AlertTriangle size={15} className="mt-0.5 flex-shrink-0" style={{ color: COLORS.negative }} aria-hidden="true" />
          <span>No se ha guardado</span>
        </p>
        <p className="text-xs mt-1" style={{ color: COLORS.text }}>{coincidencia.texto}</p>
        <p className="text-xs mt-1" style={{ color: COLORS.textMuted }}>{TEXTOS_CAMBIO.ayuda}</p>
        <div className="flex justify-end mt-1">
          <button onClick={onCerrar} className="text-xs font-semibold toque-44" style={{ color: accent }}>Entendido</button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

export default function HorarioView({
  horarioTop, asignaturas = [], accent, hoy = todayISO(), onCambiarConAsignatura: onCambiarConAsignaturaSinComprobar = null,
  // HT F5 — se LEEN, nunca se escriben: los exámenes son de Estudios y las
  // tareas de Productividad (apartado 92, "referencia única").
  estudios = null, productividad = null, calendario = null,
  // HT F10 — los ajustes de notificaciones de la Fase A4. Se LEEN: el
  // interruptor global, las categorías y el horario de descanso siguen siendo
  // suyos, y un segundo sistema daría dos avisos por lo mismo.
  notificaciones = null,
  // HT F6 · apartados 34 y 35 — completar y reprogramar SIN abrir Productividad.
  // La tarea sigue siendo suya: aquí solo se pide el cambio.
  onCompletarTarea = null, onReprogramarTarea = null,
  onCambiar: onCambiarSinComprobar, onCrearHorario: onCrearHorarioSinComprobar,
  // 🔎 Horarios · Fase 4, entrega A — la guardia de versión (`docs/19` §12.3) y el
  // diagnóstico de solo lectura (TP-4). `soloLectura` es el motivo (`version_futura`
  // o `version_ilegible`) o `null`; `horarioCrudo`, lo que llegó de la cuenta sin
  // normalizar. App.jsx no guarda ningún cambio del horario mientras `soloLectura`.
  soloLectura = null, horarioCrudo = null, cargaFallida = false,
  onRecargar = () => window.location.reload(),
  // 🛡 Horarios A-bis — la guardia del horario: lo que enseña la pantalla de consulta (`guardia`), «Reintentar»
  // cuando la comprobación no se pudo hacer y la evaluación de las cinco condiciones. Solo lectura.
  guardia = null, onReintentarGuardia = null, onEvaluarGuardia = null,
  // 🛡 E1 — el escritor protegido (`escritor`: lo que enseña), las dos salidas del conflicto de edición (D2) y las
  // tres operaciones de la entrega corta (D1). En App.jsx; aquí solo se piden.
  escritor = null, onVerLoDeAhora = null, onDescartarMiCambio = null,
  onRetirarAparato = null, onResolverIncidencias = null, onReabrirResolucion = null,
  // 🛡 E1-R · R4 — Cambios apartados: lo que la pantalla puede pedir al servidor (lo arma App.jsx).
  cambiosApartados = null,
  /* 🗂 Horarios · Fase 3 — «Mis horarios» (`docs/20` §7). `editarHorarioId`: Mis horarios abre ESTE editor (no otro)
     sobre ese horario, en la semana y en edición, aunque esté desactivado (C-92, decisión 4: un horario desactivado
     tiene que poder rellenarse). Un archivado no se edita (`accionesDeEstado`). `onIrAMisHorarios`: el acceso directo
     de la cabecera (`docs/20` §2.2); sin él, no se pinta. */
  editarHorarioId = null, onIrAMisHorarios = null,
}) {
  const estado = horarioTop;
  /* 🛡 B-1 (2026-11-30) — EL EMBUDO DE HORARIO. Todo lo que esta pantalla escribe en el horario —el editor, «Cambiar
     este día», mover, duplicar, «Copiar día», el plan de estudio, pegar un horario, el ciclo, las franjas, la gestión y
     crear— sale por `onCambiar`, `onCambiarConAsignatura` u `onCrearHorario`, y los tres son ESTOS: antes de guardar,
     `comprobarCambio` (N-1, `activarHorario.js`) compara la agenda entera de ahora con la que habría después. Si
     introduce una coincidencia nueva o alarga una que ya había, NO se llama a App.jsx: no se escribe nada, el horario
     sigue como estaba y se dice con qué coincidiría (`docs/20` §10.1). App.jsx vuelve a comprobarlo (la red de
     `snapshotAndSave`): esto es la primera puerta, que además sabe decírselo donde lo pidió. */
  const [coincidencia, setCoincidencia] = useState(null);
  const conPuerta = (guardar) => (guardar ? (nuevo, ...resto) => {
    const c = comprobarCambio(estado, nuevo, { hoy, asignaturas });
    const rechazo = c ? c : { puedeGuardar: false, texto: TEXTOS_CAMBIO.sin_comprobar, mensaje: TEXTOS_CAMBIO.sin_comprobar };
    if (!rechazo.puedeGuardar) { setCoincidencia(rechazo); return { error: rechazo.mensaje, coincidencia: rechazo }; }
    const automatico = resto[resto.length - 1] && resto[resto.length - 1].automatico;
    if (!automatico) setCoincidencia(null);
    return { error: null, guardado: guardar(nuevo, ...resto) };
  } : null);
  const onCambiar = conPuerta(onCambiarSinComprobar);
  const onCrearHorario = conPuerta(onCrearHorarioSinComprobar);
  const onCambiarConAsignatura = conPuerta(onCambiarConAsignaturaSinComprobar);
  /* 🛡 B-2 — un horario creado desde esta pantalla nace DESACTIVADO (C-92 punto 4), así que no está en la lista de los
     activos: se edita como desde Mis horarios (`editarHorarioId`), con el mismo editor y en la semana. */
  const [creadoId, setCreadoId] = useState(null);
  const [creadoAviso, setCreadoAviso] = useState('');
  const editarId = editarHorarioId || creadoId;
  const [horarioId, setHorarioId] = useState(editarHorarioId);
  // HT F6 · apartado 1 — HOY es la vista por defecto: es la pregunta que se
  // hace al abrir la app. Desde Mis horarios se entra a editar: la semana.
  const [vista, setVista] = useState(editarHorarioId ? 'semana' : 'hoy');
  const [edicion, setEdicion] = useState(Boolean(editarHorarioId) && !soloLectura);
  const [creando, setCreando] = useState(false);
  const [celda, setCelda] = useState(null);
  const [bloque, setBloque] = useState(null);
  const [menuColumna, setMenuColumna] = useState(null);
  const [fecha, setFecha] = useState(hoy);
  /* 🗂 F4-7 — la hoja «Exportar» (`docs/20` §5.6): `null` cerrada, o desde qué vista se abrió ('dia' | 'semana'). */
  const [exportando, setExportando] = useState(null);
  const [franjas, setFranjas] = useState(false);
  const [avanzado, setAvanzado] = useState(false);
  const [actividadId, setActividadId] = useState(null);
  const [listaActividades, setListaActividades] = useState(false);
  const [modoHoyId, setModoHoyId] = useState('completo');
  /* HT F6 · apartado 5 — *"el contador deberá actualizarse automáticamente sin
     recargar la página"*. Un minuto basta: el número se dice en minutos, así
     que refrescar más a menudo solo gastaría batería. */
  const [minuto, setMinuto] = useState(() => new Date().getMinutes());
  useEffect(() => {
    const t = setInterval(() => setMinuto(new Date().getMinutes()), 60000);
    return () => clearInterval(t);
  }, []);
  // Apartado 59 — las preferencias de vista son de este aparato, así que se leen
  // de `localStorage` una vez y se guardan al cambiarlas. Nunca van a Supabase.
  const [visual, setVisual] = useState(() => leerVisual());
  const cambiarVisual = (v) => setVisual(guardarVisual(v));

  // Apartado 56 — los archivados no salen en el selector, pero siguen en el
  // estado: se recuperan desde Opciones avanzadas.
  /* 🗂 Fase 3 — desde Mis horarios, el horario que se edita entra en la lista aunque esté desactivado (los
     archivados, no). Es la misma lista de siempre más ese: `horariosActivos` no cambia. */
  const horarios = useMemo(() => {
    const activos = estado ? horariosActivos(estado) : [];
    if (!estado || !editarId || activos.some((h) => h.id === editarId)) return activos;
    const objetivo = normalizarHorarioTop(estado).horarios.find((h) => h.id === editarId && !h.archivado);
    /* ⚠️ Si el horario que se pidió editar no existe o está archivado, NO se cae en «el primero»: se editaría otro
       sin decirlo. Mis horarios no llega a pedirlo (vuelve a la lista), y esto es la segunda puerta. */
    return objetivo ? [objetivo, ...activos] : [];
  }, [estado, editarId]);
  const activo = horarios.find((h) => h.id === horarioId) || (editarId ? null : horarios[0]) || null;
  const columnas = useMemo(() => (activo ? columnasDe(activo) : []), [activo]);
  const rejilla = useMemo(() => (activo ? rejillaSemana(estado, activo.id, { asignaturas }) : { columnas: [], filas: [], celdas: [] }), [estado, activo, asignaturas]);
  const resumen = useMemo(() => (activo ? resumenEditor(estado, activo.id) : null), [estado, activo]);

  /* Cada operación entra por `onCambiar`, que en App.jsx es `snapshotAndSave`:
     guarda y alimenta el "Deshacer" global. Por eso aquí no hay ni botón de
     guardar ni historial propio (apartados 36 y 38). */
  /* 🔎 Entrega A — en solo lectura, ni una operación llega a `onCambiar` (App.jsx la
     bloquearía igualmente: esto es la segunda puerta). */
  const SIN_GUARDAR = { error: 'Tu horario está en solo lectura en esta aplicación.' };
  const aplicar = (nuevo) => { if (soloLectura) return SIN_GUARDAR; return onCambiar(nuevo); };
  /* 🚨 AS F1 — si la operación ha creado una asignatura para el catálogo
     compartido, el horario y el catálogo se guardan en LA MISMA llamada: dos
     `snapshotAndSave` seguidos se pisan (E3 F26). Sin `onCambiarConAsignatura`
     —una pantalla antigua, una prueba— se cae al `onCambiar` de siempre, así
     que nunca se queda sin guardar el horario. */
  const aplicarResultado = (r) => {
    if (soloLectura) return SIN_GUARDAR;
    if (r.error) return r;
    const g = r.asignaturaNueva && onCambiarConAsignatura ? onCambiarConAsignatura(r.estado, r.asignaturaNueva) : onCambiar(r.estado);
    /* B-1 — rechazado por N-1: no se ha escrito nada; el estado que se devuelve es el de antes. */
    if (g.error) return { ...r, estado, error: g.error, coincidencia: g.coincidencia, conflictos: null };
    return r;
  };
  /* B-2 — crear, desde cualquiera de las dos entradas de esta pantalla: la MISMA creación que Mis horarios
     (`crearHorarioNuevo`: `crearDesdePlantilla` con el horario desactivado), por el mismo guardado, y el editor se abre
     sobre él. Si no se crea, no cambia nada y el formulario sigue abierto. */
  const crearDesdeHorario = (datos) => {
    if (soloLectura) return SIN_GUARDAR;
    const r = crearHorarioNuevo(estado, { ...datos, hoy });
    if (!r.aplicado) return { error: r.texto };
    const g = onCrearHorario(r.estado);
    if (g.error) return g;
    setCreadoId(r.horario.id); setHorarioId(r.horario.id); setCreando(false);
    setEdicion(true); setVista('semana');
    setCreadoAviso(textoDeHecho('crear', r.horario.nombre));
    return { error: null };
  };

  /* HT F5 — la ficha y su impacto. Los dos son derivados: se recalculan solos
     al cambiar el estado, así que "está en 6 clases" nunca dice 6 cuando
     quedan 4. */
  const ficha = useMemo(
    () => (actividadId ? fichaActividad(estado, actividadId, { asignaturas, estudios, productividad, acento: accent, hoy }) : null),
    [estado, actividadId, asignaturas, estudios, productividad, accent, hoy],
  );
  const impactoActividad = useMemo(
    () => (actividadId ? impactoEliminarActividad(estado, actividadId, { asignaturas, estudios, productividad }) : null),
    [estado, actividadId, asignaturas, estudios, productividad],
  );
  const actividades = useMemo(
    () => actividadesOrdenadas(estado, { asignaturas, incluirArchivadas: true }),
    [estado, asignaturas],
  );

  /* HT F6 · apartado 101 — UNA sola llamada responde las ocho preguntas. Si
     cada tarjeta preguntara por su cuenta, acabarían diciendo cosas distintas.
     `minuto` está en las dependencias a propósito: es lo que hace que
     "termina en 23 min" baje solo. */
  /* HT F7 — la mochila de hoy y la de mañana. Las dos son DERIVADAS: se
     recalculan al cambiar el estado, así que meter algo desde aquí y verlo
     marcado son el mismo dato, no dos. */
  const mochilaHoy = useMemo(() => {
    const m = mochilaDeFecha(estado, fecha, { asignaturas });
    return { mochila: m, progreso: progresoMochila(m) };
  }, [estado, fecha, asignaturas]);
  const fechaManana = useMemo(() => addDays(fecha, 1), [fecha]);
  const mochilaManana = useMemo(() => {
    const m = mochilaDeFecha(estado, fechaManana, { asignaturas });
    return { mochila: m, progreso: progresoMochila(m) };
  }, [estado, fechaManana, asignaturas]);

  const accionesMochila = useMemo(() => ({
    marcar: (el, v) => aplicar(marcarPreparado(estado, fecha, el, v)),
    prepararTodo: () => aplicar(prepararTodo(estado, fecha, { asignaturas })),
    vaciar: () => aplicar(vaciarPreparacion(estado, fecha)),
    anadir: (t) => aplicarResultado(anadirAMano(estado, fecha, t)),
    quitar: (n) => aplicar(quitarDeMochila(estado, fecha, n)),
    marcarManana: (el, v) => aplicar(marcarPreparado(estado, fechaManana, el, v)),
    prepararTodoManana: () => aplicar(prepararTodo(estado, fechaManana, { asignaturas })),
    vaciarManana: () => aplicar(vaciarPreparacion(estado, fechaManana)),
    anadirManana: (t) => aplicarResultado(anadirAMano(estado, fechaManana, t)),
    quitarManana: (n) => aplicar(quitarDeMochila(estado, fechaManana, n)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [estado, fecha, fechaManana, asignaturas]);

  /* HT F8 — el tablón y las automatizaciones. `minuto` está en las
     dependencias porque el estado temporal se CALCULA del reloj: sin él, a las
     11:01 la clase de las 10 seguiría diciendo "ahora". */
  const tablon = useMemo(
    () => tablonDelDia(estado, fecha, { asignaturas, hoy }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [estado, fecha, asignaturas, hoy, minuto],
  );
  const automatizaciones = useMemo(() => {
    const propuestas = previsualizar(estado, fecha, { asignaturas });
    const historial = historialDe(estado).filter((h) => h.fecha === fecha);
    if (!propuestas.length && !historial.length) return null;
    return {
      propuestas,
      historial,
      // 🔎 Entrega A — en solo lectura se ve qué haría y qué hizo, sin poder ejecutarlo ni deshacerlo.
      ejecutar: soloLectura ? null : (p, confirmada) => aplicarResultado(ejecutar(estado, p, { fecha, confirmada })),
      ejecutarTodo: soloLectura ? null : () => aplicar(ejecutarTodo(estado, fecha, { asignaturas }).estado),
      deshacer: soloLectura ? null : (id) => aplicarResultado(deshacer(estado, id)),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [estado, fecha, asignaturas, soloLectura]);

  /* HT F9 — los exámenes que vienen y la sobrecarga. Todo derivado; el plan
     se calcula dentro del panel, que es quien sabe cuál está mirando. */
  const examenesProximos = useMemo(() => (estudios?.examenes || [])
    .filter((x) => x.fecha && x.fecha >= hoy)
    .sort((a, b) => a.fecha.localeCompare(b.fecha))
    .slice(0, 5)
    .map((x) => ({
      id: x.id,
      fecha: x.fecha,
      tema: x.tema || '',
      asignatura: (estudios?.asignaturas || []).find((a) => a.id === x.asignaturaId)?.nombre || '',
    })), [estudios, hoy]);

  const planificador = useMemo(() => ({
    estado,
    examenes: examenesProximos,
    hoy,
    asignaturas,
    sobrecarga: detectarSobrecarga(estado, { desde: hoy, dias: 7, hoy, asignaturas, estudios, productividad }),
    destino: activo ? activo.nombre : '',
    /* ⚠️ ESTE es el único camino por el que un plan llega al horario, y exige
       `confirmado: true`. La pantalla lo pide con un botón que dice qué va a
       pasar (regla 7). */
    // 🔎 Entrega A — en solo lectura no hay «Ponlo en mi horario».
    aplicar: soloLectura ? null : (sesiones) => {
      if (!activo) return { error: 'No hay horario donde ponerlo.' };
      const columnaDe = (fecha) => (activo.columnas || []).find((c) => c.dia === diaDeFecha(fecha));
      let d = estado;
      for (const s of sesiones) {
        const col = columnaDe(s.fecha);
        if (!col) continue;
        d = aplicarPlan(d, [{ tipo: 'CREAR_BLOQUE_ESTUDIO', fecha: s.fecha, inicio: s.inicio, fin: s.fin, texto: s.titulo }],
          { confirmado: true, horarioId: activo.id, columnaId: col.id, hoy }).estado;
      }
      /* B-1 — todas las sesiones en UNA escritura, por el embudo: o entran todas, o ninguna. */
      const g = onCambiar(d);
      return g.error ? g : { error: null };
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [estado, examenesProximos, hoy, asignaturas, estudios, productividad, activo, soloLectura]);

  /* HT F10 — qué habría que avisar ahora, y el centro de lo ya avisado.
     `minuto` está en las dependencias porque la decisión depende de la hora. */
  const porAvisar = useMemo(
    () => avisosAMandar(estado, {
      fecha: hoy, asignaturas, estudios, productividad, hoy,
      ajustes: estado?.ajustesAvisos || null,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [estado, hoy, asignaturas, estudios, productividad, minuto],
  );
  const centroAvisos = useMemo(() => centroDeAvisos(estado), [estado]);

  /* ⚠️ El envío pasa por `notificarSiCorresponde`, que es el emisor de la Fase
     A4: él comprueba el permiso, el interruptor global, la categoría y las
     horas de descanso. Aquí solo se decide QUÉ, nunca si se puede. */
  useEffect(() => {
    if (!porAvisar.mandar.length) return;
    let nuevo = estado;
    for (const av of porAvisar.mandar) {
      notificarSiCorresponde(notificaciones, tipoAviso(av.tipo).categoria, av.clave, av.titulo, av.cuerpo);
      nuevo = registrarEnviado(nuevo, av, { fecha: hoy });
    }
    // 🐛 Incidencia #5 (E1) — solo se guarda si `registrarEnviado` ha cambiado algo DE VERDAD: si ya estaba
    // apuntado devuelve el mismo objeto, y un guardado sin cambios volvía a disparar este efecto en bucle.
    const cambio = nuevo !== estado;
    // 🔎 Entrega A — en solo lectura el aviso sale (no escribe el horario: su marca de
    // «ya avisado hoy» vive en el aparato), pero no se apunta en el horario.
    // 🛡 E1 — y es un guardado AUTOMÁTICO: si otro aparato cambió el horario, se recalcula sobre lo de ahora.
    if (cambio && !soloLectura) onCambiar(nuevo, { automatico: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [porAvisar]);

  const accionesAvisos = useMemo(() => ({
    leer: (id) => aplicar(marcarLeido(estado, id)),
    archivar: (id) => aplicar(archivarAviso(estado, id)),
    todosLeidos: () => aplicar(marcarTodosLeidos(estado)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [estado]);

  /* HT F11 — el informe. Es lo más caro que se calcula aquí (recorre cuatro
     semanas), así que va memoizado y NO depende de `minuto`: cómo fue el mes
     no cambia cada sesenta segundos. */
  const analitica = useMemo(() => {
    const inf = informe(estado, { hoy, dias: 14, asignaturas, productividad, estudios });
    return { informe: inf, recomendaciones: recomendaciones(inf) };
  }, [estado, hoy, asignaturas, productividad, estudios]);

  const contexto = useMemo(
    /* 🗂 Paso 9 — Hoy es la agenda conjunta, como Día y Semana (`docs/20` §3–§5): el horario elegido es el que se EDITA
       («Horario que editas», paso 8) y ya no filtra lo que enseña Hoy. */
    () => contextoTemporal(estado, { fecha, hoy, asignaturas, estudios, productividad, calendario, horarioId: null }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [estado, fecha, hoy, asignaturas, estudios, productividad, calendario, minuto],
  );

  // Apartado 25 — sin ningún horario, no una pantalla vacía.
  if (!horarios.length) {
    // 🗂 Horarios F3 · paso 4 — los desactivados (no salen en la agenda) se nombran aquí, con el camino a Mis horarios.
    const desactivados = normalizarHorarioTop(estado).horarios.filter((h) => !h.activo && !h.archivado).length;
    return creando && !soloLectura ? (
      <CrearHorario accent={accent} onCancelar={() => setCreando(false)}
        onCrear={crearDesdeHorario} />
    ) : (
      /* Entrega 3 · F5, apartado 7 — *"mostrar un estado vacío extremadamente
         sencillo […] no mostrar demasiadas opciones simultáneamente"*. Los
         textos son los del enunciado, en `VACIO_HORARIOS`. */
      <div className="space-y-3">
      {esMotivoDeConflicto(soloLectura)
        ? <AvisoConflictoHorario escritor={escritor} accent={accent} onVerLoDeAhora={onVerLoDeAhora} onDescartarMiCambio={onDescartarMiCambio} />
        : esMotivoDeGuardia(soloLectura)
          ? <AvisoGuardiaHorario motivo={soloLectura} guardia={guardia} accent={accent} onReintentar={onReintentarGuardia} />
          : <AvisoSoloLecturaHorario motivo={soloLectura} accent={accent} onRecargar={onRecargar} detalle={soloLectura === MOTIVO_PROTOCOLO_HORARIO && escritor ? TEXTOS_PROTOCOLO[escritor.motivo] || null : null} />}
      <AvisoApartadaPendiente escritor={escritor} />
      <Card className="text-center">
        <Calendar size={22} style={{ color: accent }} className="mx-auto mb-2" />
        <p className="text-sm font-semibold" style={{ color: COLORS.text }}>{VACIO_HORARIOS.titulo}</p>
        <p className="text-xs mt-1 mb-3" style={{ color: COLORS.textMuted }}>{VACIO_HORARIOS.explica}</p>
        {/* 🔎 Entrega A — en solo lectura no se ofrece crear ni recuperar: no se guardaría. */}
        {!soloLectura && <PrimaryButton accent={accent} icon={Plus} onClick={() => setCreando(true)}>{VACIO_HORARIOS.boton}</PrimaryButton>}
        {/* Si están todos archivados, esta pantalla sería un callejón sin salida:
            el sitio para recuperarlos está dentro del horario que no hay. */}
        {/* 🗂 Horarios F3 · paso 4 — recuperar lo deja DESACTIVADO (docs/20 §7.3, C-92 punto 5): no sale en esta
            agenda hasta que se active desde Mis horarios, con su comprobación. Por eso, si hay desactivados, se dice
            dónde están (antes esta pantalla no los nombraba en ningún sitio). */}
        {!soloLectura && horariosArchivados(estado).map((h) => (
          <button key={h.id} onClick={() => { const r = aplicarAccionDeGestion(estado, h.id, 'recuperar', { hoy }); if (r.aplicado) onCambiar(r.estado); }}
            className="text-[11px] font-semibold mt-3 block mx-auto" style={{ color: accent }}>
            Recuperar «{h.nombre}»
          </button>
        ))}
        {desactivados > 0 && (
          <p className="text-xs mt-3" style={{ color: COLORS.textMuted }} data-horario-desactivados={desactivados}>
            {desactivados === 1 ? 'Tienes 1 horario desactivado.' : `Tienes ${desactivados} horarios desactivados.`} Se activa desde Mis horarios.
          </p>
        )}
        {desactivados > 0 && onIrAMisHorarios && (
          <button type="button" onClick={onIrAMisHorarios} aria-label="Ir a Mis horarios"
            className="text-xs font-semibold mt-2 inline-flex items-center gap-0.5 toque-44" style={{ color: accent }}>
            Mis horarios <ChevronRight size={13} aria-hidden="true" />
          </button>
        )}
      </Card>
      <DiagnosticoHorariosEntrada crudo={horarioCrudo} asignaturas={asignaturas} cargaFallida={cargaFallida} hoy={hoy} accent={accent} />
      <ConsultaGuardiaHorarioEntrada guardia={guardia} onEvaluar={onEvaluarGuardia} accent={accent} onRetirar={onRetirarAparato} onResolver={onResolverIncidencias} onReabrir={onReabrirResolucion} />
      <CambiosApartadosEntrada servicio={cambiosApartados} escritor={escritor} soloLectura={Boolean(soloLectura)} accent={accent} />
      </div>
    );
  }

  /* 🗂 Fase 3 · paso 6 — la vista Día sale de `resolverDia` por `lineaDeTiempoDelDia` (solo se compone si se mira).
     La hora de ahora se lee aquí: `minuto` repinta cada minuto, así que la línea y «Ahora» no se congelan. */
  const ahoraTexto = new Date().toTimeString().slice(0, 5);
  const lineaDia = vista === 'dia' ? lineaDeTiempoDelDia(estado, fecha, { asignaturas, hoy, ahora: ahoraTexto }) : null;
  /* 🗂 Fase 3 · paso 7 — la Semana de consulta es la agenda conjunta (`docs/20` §4 y §6). La cuadrícula por franjas
     de UN horario sigue siendo el editor de siempre: sale al editar y cuando se entra desde Mis horarios a editar ese
     horario (`editarHorarioId`), para que ningún horario se quede sin poder rellenarse (C-91). */
  const editandoSemana = Boolean(editarHorarioId) || (edicion && !soloLectura);
  /* Paso 8 — dónde actúa el horario elegido (`activo`): en el editor, que es la Semana en edición. */
  const editandoEsteHorario = editandoSemana && vista === 'semana';
  /* 🗂 Paso 9 — el detalle de una clase ofrece «Mover a…» y «Duplicar en…» con los días de SU horario, no los del horario
     elegido: desde la agenda conjunta se abre una clase de cualquier horario (y `moverBloque` ya rechaza un día ajeno). */
  const horarioDelBloque = bloque && bloque.horarioId ? normalizarHorarioTop(estado).horarios.find((h) => h.id === bloque.horarioId) : null;
  const columnasDelBloque = horarioDelBloque ? columnasDe(horarioDelBloque) : columnas;
  /* D-I9 — en qué temporada se abrió la clase: la del día (Día, Semana, Hoy) o, desde la cuadrícula, la principal (que es
     la que enseña). Sin temporadas, ninguna, y todo sigue como siempre. */
  const temporadasDelBloque = horarioDelBloque ? temporadasDe(horarioDelBloque) : [];
  const temporadaDelBloque = !temporadasDelBloque.length ? null
    : (bloque && bloque.temporadaId && temporadasDelBloque.find((t) => t.id === bloque.temporadaId)) || temporadasDelBloque[0];
  const semanaAgenda = vista === 'semana' && !editandoSemana ? semanaDeLaAgenda(estado, fecha, { asignaturas, hoy, ahora: ahoraTexto }) : null;
  const agenda = vistaAgenda(estado, { desde: fecha, dias: 7, asignaturas });

  return (
    <div className="space-y-3">
      {esMotivoDeConflicto(soloLectura)
        ? <AvisoConflictoHorario escritor={escritor} accent={accent} onVerLoDeAhora={onVerLoDeAhora} onDescartarMiCambio={onDescartarMiCambio} />
        : esMotivoDeGuardia(soloLectura)
          ? <AvisoGuardiaHorario motivo={soloLectura} guardia={guardia} accent={accent} onReintentar={onReintentarGuardia} />
          : <AvisoSoloLecturaHorario motivo={soloLectura} accent={accent} onRecargar={onRecargar} detalle={soloLectura === MOTIVO_PROTOCOLO_HORARIO && escritor ? TEXTOS_PROTOCOLO[escritor.motivo] || null : null} />}
      <AvisoApartadaPendiente escritor={escritor} />
      <AvisoCoincidencia coincidencia={coincidencia} accent={accent} onCerrar={() => setCoincidencia(null)} />
      {/* 🛡 B-2 — lo recién creado está desactivado: se dice, con el camino para activarlo. */}
      {creadoAviso && (
        <div data-creado-aviso="" role="status">
          <Card>
            <p className="text-xs" style={{ color: COLORS.text }}>{creadoAviso}</p>
            <div className="flex flex-wrap gap-3 mt-2">
              {onIrAMisHorarios && <button onClick={onIrAMisHorarios} className="text-xs font-semibold toque-44" style={{ color: accent }}>Ir a Mis horarios</button>}
              <button onClick={() => setCreadoAviso('')} className="text-xs font-semibold toque-44" style={{ color: COLORS.textMuted }}>Entendido</button>
            </div>
          </Card>
        </div>
      )}
      {/* ═══ Entrega 3 · F5, apartados 1, 2, 5 y 6 ═══════════════════════════
          *"Debe existir una separación visual y conceptual evidente"* entre las
          vistas de planificación y las estructuras que las generan. Josué lo
          dice con un ejemplo: *"esto evita que el usuario confunda «Semana» con
          «Horario semanal»"*.

          Es solo un rótulo por bloque —no se rehace nada (apartado 9)—, pero es
          lo que contesta *"¿estoy viendo mi horario o mi agenda?"* de un
          vistazo. Los botones, las vistas y el selector son los de siempre. */}
      <div>
        <div className="flex items-center gap-2 mb-1.5">
          <p className="text-[10px] font-bold uppercase tracking-wide" style={{ color: COLORS.textMuted }}>
            {seccionHorario('planificacion').titulo}
          </p>
          {/* 🗂 Fase 3 — el acceso directo a Mis horarios (`docs/20` §2.2): cada una lleva a la otra. Paso 8 — es aquí
              donde vive ahora el rótulo de la segunda sección (E3 F5): «Mis horarios» es la pantalla de tus horarios. */}
          {onIrAMisHorarios && (
            <button type="button" onClick={onIrAMisHorarios} aria-label="Ir a Mis horarios"
              className="ml-auto inline-flex items-center gap-0.5 text-xs font-semibold toque-44" style={{ color: accent }}>
              {seccionHorario('mis_horarios').titulo} <ChevronRight size={13} aria-hidden="true" />
            </button>
          )}
        </div>
        {/* Vistas + HOY (apartados 49 y 50 de HT, y 6 de esta fase). */}
        <div className="flex items-center gap-1.5">
          {VISTAS_HORARIO.map((v) => (
            <button key={v.id} onClick={() => setVista(v.id)}
              className="px-2.5 py-1.5 rounded-xl text-[11px] font-semibold"
              style={v.id === vista
                ? { background: accent, color: COLORS.textOnAccent }
                : { background: COLORS.surface2, color: COLORS.textMuted, border: `1px solid ${COLORS.border}` }}>
              {v.label}
            </button>
          ))}
          {/* 🗂 Fase 3 · paso 6 — en la vista Día, ir a hoy está en su cabecera, y solo fuera de hoy (`docs/20` §2.2). */}
          {/* Paso 7 — y en la Semana de la agenda, volver a esta semana está en la suya. */}
          {vista !== 'dia' && !semanaAgenda && (
          <button onClick={() => { setFecha(hoy); setVista('dia'); }}
            className="px-2.5 py-1.5 rounded-xl text-[11px] font-semibold ml-auto"
            style={{ background: COLORS.surface2, color: COLORS.text, border: `1px solid ${COLORS.border}` }}>
            Hoy
          </button>
          )}
        </div>
      </div>

      {/* Selector de horario, solo si hay más de uno (apartado 58 de HT).
          🗂 Fase 3 · paso 8 — **elige el horario que se EDITA, no filtra la agenda.** Día y Semana de consulta son la
          agenda conjunta (`docs/20` §4 y §5) y el filtro de la agenda es «Ver solo este» (§7.4), que no existe todavía:
          por eso sale solo donde actúa —editando, en la Semana, que es donde está el editor— y con un rótulo que dice lo
          que hace (C-92 · paso 8). Las mismas reglas en Día y en Semana: en ninguna de las dos consultas aparece. */}
      {horarios.length > 1 && !editarHorarioId && editandoEsteHorario && (
        <div data-horario-selector-edicion="">
          <p className="text-[10px] font-bold uppercase tracking-wide mb-1.5" style={{ color: COLORS.textMuted }}>
            Horario que editas
          </p>
          <div className="flex flex-wrap gap-1.5">
            {horarios.map((h) => (
              <button key={h.id} onClick={() => setHorarioId(h.id)} aria-pressed={h.id === activo?.id}
                className="px-2.5 py-1.5 rounded-xl text-[11px] font-semibold"
                style={h.id === activo?.id
                  ? { background: accent, color: COLORS.textOnAccent }
                  : { background: COLORS.surface2, color: COLORS.textMuted, border: `1px solid ${COLORS.border}` }}>
                {h.nombre}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* HT F5 · apartados 18 y 30 — las actividades tienen que ser alcanzables
          sin pasar por un bloque: una asignatura archivada ya no tiene ninguno,
          y aun así hay que poder abrirla para recuperarla. */}
      {actividades.length > 0 && (
        <button onClick={() => { setListaActividades(!listaActividades); setActividadId(null); }}
          className="flex items-center gap-1.5 text-[11px] font-semibold"
          style={{ color: listaActividades ? accent : COLORS.textMuted }}>
          <Star size={12} /> {listaActividades ? 'Cerrar asignaturas' : `Tus asignaturas y actividades (${actividades.length})`}
        </button>
      )}

      {listaActividades && !ficha && (
        <Card>
          {actividades.map((a, i) => (
            <ListRow key={a.id} last={i === actividades.length - 1} onClick={() => setActividadId(a.id)}>
              <span className="text-sm leading-none" aria-hidden="true">{iconoDe(a)}</span>
              <span className="text-xs font-semibold flex-1 truncate"
                style={{ color: a.estado === 'activa' ? COLORS.text : COLORS.textMuted }}>
                {a.titulo}
              </span>
              {a.favorita && <Star size={11} style={{ color: accent }} fill={accent} />}
              <span className="text-[10px]" style={{ color: COLORS.textMuted }}>
                {a.estado === 'archivada' ? 'Archivada'
                  : a.estado === 'oculta' ? 'Oculta'
                    : a.usos ? `${a.usos} ${plural(a.usos, 'clase', 'clases')}` : 'Sin usar'}
              </span>
            </ListRow>
          ))}
        </Card>
      )}

      {/* Apartado 35 — el interruptor entre consulta y edición. */}
      <div className="flex items-center gap-2">
        {/* 🔎 Entrega A — en solo lectura no se entra a editar: nada se guardaría. */}
        {!soloLectura && (
        <button onClick={() => { if (!edicion) setVista('semana'); setEdicion(!edicion); }}
          className="flex items-center gap-1.5 text-[11px] font-semibold"
          style={{ color: edicion ? accent : COLORS.textMuted }}>
          <Pencil size={12} /> {edicion ? 'Terminar de editar' : 'Editar horario'}
        </button>
        )}
        {editandoEsteHorario && resumen?.conflictos > 0 && (
          <span className="flex items-center gap-1 text-[11px] ml-auto" style={{ color: COLORS.negative }}>
            <AlertTriangle size={11} /> {resumen.conflictos} {plural(resumen.conflictos, 'choque', 'choques')}
          </span>
        )}
      </div>

      {celda && (
        <NuevoBloque
          estado={estado} columna={celda.columna} fila={celda.fila} accent={accent} asignaturas={asignaturas}
          onCerrar={() => setCelda(null)}
          /* 🛡 B-1 — desde la pantalla no se fuerza nunca: ni «Ponerlo igualmente», ni `forzar` en ninguna llamada. */
          onCrear={(texto) => aplicarResultado(crearBloqueRapido(estado, {
            horarioId: activo.id, columnaId: celda.columna.id, filaId: celda.fila.id, texto, asignaturas, hoy,
          }))}
        />
      )}

      {/* HT F5 · apartado 29 — tocar una actividad abre su ficha entera. */}
      {ficha && impactoActividad && (
        <FichaActividad
          ficha={ficha} accent={accent} impacto={impactoActividad}
          onCerrar={() => setActividadId(null)}
          onEditar={(campos) => aplicar(editarActividad(estado, actividadId, campos))}
          onFavorita={() => aplicar(alternarFavorita(estado, actividadId))}
          onArchivar={() => aplicar(archivarActividad(estado, actividadId, ficha.estado !== 'Archivada'))}
          onDuplicar={() => aplicarResultado(duplicarActividad(estado, actividadId, { hoy }))}
          onEliminar={() => { aplicar(eliminarActividadDefinitiva(estado, actividadId)); setActividadId(null); }}
          soloLectura={!!soloLectura}
        />
      )}

      {bloque && (
        <PanelBloque
          bloque={bloque} columnas={columnasDelBloque} accent={accent} temporada={temporadaDelBloque}
          onAbrirActividad={(id) => { setBloque(null); setActividadId(id); }}
          fecha={bloque.fechaDelDia || (vista === 'semana' ? null : fecha)}
          onCerrar={() => setBloque(null)}
          onEditar={(id, cambios, opciones) => aplicarResultado(editarBloque(estado, id, cambios, { ...opciones, forzar: false }))}
          onMover={(id, columnaId) => aplicarResultado(moverBloque(estado, id, { columnaId }))}
          onDuplicar={(id, columnaId) => aplicarResultado(duplicarBloque(estado, id, { columnaId, hoy }))}
          onEliminar={(id) => aplicar(eliminarBloque(estado, id))}
          soloLectura={!!soloLectura}
        />
      )}

      {menuColumna && (
        <MenuColumna
          columna={menuColumna} estado={estado} horarioId={activo.id} columnas={columnas} accent={accent}
          onCerrar={() => setMenuColumna(null)}
          onMover={(id, dir) => aplicar(moverColumna(estado, activo.id, id, dir))}
          onOcultar={(id) => aplicar(alternarColumna(estado, activo.id, id))}
          /* «Sustituir lo que hay» (el `forzar` de `duplicarDia` quita lo de ese día y pone la copia): no salta ninguna
             coincidencia, porque el resultado pasa por el embudo (B-1) como cualquier otro cambio. */
          onDuplicarDia={(origen, destinoId, sustituir) => aplicarResultado(duplicarDia(estado, activo.id, origen, destinoId, { hoy, forzar: sustituir === true }))}
          onVaciar={(id) => aplicar(vaciarDia(estado, activo.id, id).estado)}
          onEliminar={(id) => aplicar({
            ...estado,
            horarios: estado.horarios.map((h) => (h.id === activo.id ? { ...h, columnas: h.columnas.filter((c) => c.id !== id) } : h)),
            bloques: estado.bloques.filter((b) => b.columnaId !== id),
          })}
        />
      )}

      {vista === 'hoy' && (
        <HoyView
          contexto={contexto} accent={accent} modo={modoHoyId} onModo={setModoHoyId}
          opcionesFecha={opcionesReprogramar(hoy)}
          onCompletarTarea={onCompletarTarea}
          onReprogramar={onReprogramarTarea}
          onAbrirBloque={(ev) => setBloque({ ...ev, id: ev.bloqueId })}
          onIrAFecha={(f) => { setFecha(f); setVista('dia'); }}
          mochilaHoy={mochilaHoy} mochilaManana={mochilaManana} accionesMochila={soloLectura ? null : accionesMochila}
          tablon={tablon} automatizaciones={automatizaciones} planificador={planificador}
          centroAvisos={centroAvisos} accionesAvisos={soloLectura ? null : accionesAvisos} analitica={analitica}
          onCompletar={soloLectura ? null : (ev, v) => aplicar(marcarCompletada(estado, ev, fecha, v))}
        />
      )}

      {/* 🗂 Fase 3 · paso 7 — la vista Semana de la agenda conjunta. */}
      {semanaAgenda && (
        <VistaSemanaHorario semana={semanaAgenda} accent={accent} onCambiarFecha={setFecha} estado={estado}
          onExportar={() => setExportando('semana')}
          onIrADia={(f) => { setFecha(f); setVista('dia'); }}
          onAbrir={(ev) => setBloque({ ...ev, id: ev.bloqueId, fechaDelDia: ev.fecha })} />
      )}

      {vista === 'semana' && !semanaAgenda && (
        <Card>
          <Cuadricula
            rejilla={rejilla} accent={accent} edicion={edicion && !soloLectura} visual={visual}
            onCelda={soloLectura ? null : (columna, fila) => { setBloque(null); setMenuColumna(null); setCelda({ columna, fila }); }}
            onBloque={(b) => { setCelda(null); setMenuColumna(null); setBloque(b); }}
            onMenuColumna={(c) => { setCelda(null); setBloque(null); setMenuColumna(c); }}
          />
        </Card>
      )}

      {/* 🗂 Fase 3 · paso 6 — la vista Día (`docs/20` §5): la línea de tiempo de la agenda conjunta. */}
      {vista === 'dia' && (
        <VistaDiaHorario linea={lineaDia} accent={accent} onCambiarFecha={setFecha}
          onExportar={() => setExportando('dia')}
          onAbrir={(ev) => setBloque({ ...ev, id: ev.bloqueId })} />
      )}
      {/* 🗂 F4-7 — exportar no escribe nada: la hoja solo lee el estado y la fecha que se miran. */}
      {exportando && (lineaDia || semanaAgenda) && (
        <HojaExportarHorario estado={estado} fecha={fecha} hoy={hoy} asignaturas={asignaturas} alcanceInicial={exportando}
          accent={accent} onCerrar={() => setExportando(null)} />
      )}

      {vista === 'agenda' && (
        <Card>
          {agenda.map((d) => (
            <div key={d.fecha} className="mb-2">
              <p className="text-[11px] font-semibold mb-1" style={{ color: COLORS.textMuted }}>
                {d.nombreDia} {fechaCorta(d.fecha)}
              </p>
              {d.eventos.length === 0
                ? <p className="text-[11px] pl-2" style={{ color: COLORS.textMuted, opacity: 0.6 }}>Libre</p>
                : d.eventos.map((ev, i) => (
                  <p key={`${ev.bloqueId || i}`} className="text-xs pl-2" style={{ color: COLORS.text }}>
                    {ev.inicio} — {ev.titulo}
                  </p>
                ))}
            </div>
          ))}
        </Card>
      )}

      {edicion && !soloLectura && vista === 'semana' && (
        <>
          <div className="flex flex-wrap gap-1.5">
            <Accion icono={Plus} label="Añadir día" onClick={() => aplicar(anadirColumna(estado, activo.id, { nombre: `Columna ${columnas.length + 1}` }))} />
            <Accion icono={Plus} label="Franjas" onClick={() => setFranjas(!franjas)} />
            {/* 🗂 Fase 3 — desde Mis horarios se edita UN horario: crear otro desde aquí cambiaría de horario bajo
                el título «Editar «…»». Desde el paso 5 se crea con «+ Crear un horario» de Mis horarios. */}
            {!editarHorarioId && <Accion icono={Plus} label="Otro horario" onClick={() => setCreando(true)} />}
            {/* Apartado 63 — toda la potencia detrás de un botón, para no
                complicar la cuadrícula de todos los días. */}
            <Accion icono={GripVertical} label={avanzado ? 'Cerrar opciones' : 'Opciones avanzadas'} onClick={() => setAvanzado(!avanzado)} />
          </div>
          {avanzado && (
            <PanelAvanzado
              estado={estado} horario={activo} accent={accent} asignaturas={asignaturas}
              visual={visual} hoy={hoy} onVisual={cambiarVisual}
              onCambiar={aplicar} onResultado={aplicarResultado}
            />
          )}
          {franjas && (
            <PanelFranjas
              horario={activo} estado={estado} accent={accent}
              onAnadir={() => aplicar(anadirFila(estado, activo.id))}
              onEditar={(filaId, cambios) => aplicar(editarFila(estado, activo.id, filaId, cambios))}
              onEliminar={(filaId) => aplicar(eliminarFila(estado, activo.id, filaId))}
            />
          )}
          {creando && (
            <CrearHorario accent={accent} onCancelar={() => setCreando(false)}
              onCrear={crearDesdeHorario} />
          )}
        </>
      )}

      {/* 🔎 Horarios · Fase 4, entrega A (TP-4) — el diagnóstico de solo lectura, plegado. */}
      <DiagnosticoHorariosEntrada crudo={horarioCrudo} asignaturas={asignaturas} cargaFallida={cargaFallida} hoy={hoy} accent={accent} />
      <ConsultaGuardiaHorarioEntrada guardia={guardia} onEvaluar={onEvaluarGuardia} accent={accent} onRetirar={onRetirarAparato} onResolver={onResolverIncidencias} onReabrir={onReabrirResolucion} />
      <CambiosApartadosEntrada servicio={cambiosApartados} escritor={escritor} soloLectura={Boolean(soloLectura)} accent={accent} />
    </div>
  );
}
