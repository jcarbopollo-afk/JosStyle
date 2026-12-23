import React, { useState } from 'react';
import { Check, X, Pencil, Plus, CalendarPlus, Trash2 } from 'lucide-react';
import { COLORS } from '../tokens';
import { formatFecha } from '../lib/helpers';
import { Card, Field, TextInput, PrimaryButton, GhostBtn } from './ui';
import { Plegable } from './layoutMotion';
import { ChevronDespliegue } from './motion';
import { PRIORIDADES, PRIORIDAD_POR_DEFECTO, etiquetaDePrioridad } from '../lib/tareas';
import {
  actividadesDe, mananaDe, progreso, marcar, siguienteEstado, conActividades,
  erroresDeActividad, erroresDelDia, inicioPropuesto, crearActividad, ordenar, MAX_NOMBRE, MAX_NOTAS,
} from '../lib/tracker';

/* ───────────────────────────────────────────────────────────────────────────
   TRACKER — la tarjeta de encima de las tareas y su pantalla de edición.
   Todo sale de las piezas comunes: `Card` (la superficie del tema: opacidad,
   bordes, sombra, desenfoque), `Plegable` + `ChevronDespliegue` (abrir dentro de
   la tarjeta), `.barra-progreso` (anchura y color con los tokens de movimiento,
   respeta «Reducir» y «Sin movimiento»), y los colores `positive` / `negative`.
   ─────────────────────────────────────────────────────────────────────────── */

const colorDeEstado = (estado) => (estado === 'hecha' ? COLORS.positive : estado === 'no_hecha' ? COLORS.negative : null);
const nombreDeEstado = (estado) => (estado === 'hecha' ? 'Realizada' : estado === 'no_hecha' ? 'No realizada' : 'Sin evaluar');

/** La barra: un segmento igual por actividad, unidos; se llenan por estado. */
export function BarraTracker({ actividades, alto = 8 }) {
  const { segmentos, total, hechas, noHechas } = progreso(actividades);
  if (!total) return null;
  const ancho = `${100 / total}%`;
  return (
    <div
      role="img"
      aria-label={`${hechas} de ${total} realizadas${noHechas ? `, ${noHechas} no realizadas` : ''}`}
      data-tracker-barra=""
      className="flex flex-1 min-w-0 rounded-full overflow-hidden"
      style={{ height: alto, background: COLORS.surface2 }}
    >
      {segmentos.map((s, i) => (
        <div
          key={s.id}
          data-segmento={s.estado || 'vacio'}
          className="barra-progreso h-full"
          style={{ width: ancho, flex: '0 0 auto', paddingLeft: i ? 2 : 0 }}
        >
          <div className="h-full w-full" style={{ background: COLORS.border, borderRadius: 2, overflow: 'hidden' }}>
            <div
              className="barra-progreso h-full"
              style={{ width: s.estado ? '100%' : '0%', background: colorDeEstado(s.estado) || 'transparent' }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

/** ✓ y ✗: pulsar la marca puesta la quita; pulsar la otra la cambia. */
function BotonesDeEstado({ actividad, onCambiar }) {
  const boton = (estado, icono, etiqueta) => {
    const activo = actividad.estado === estado;
    const color = colorDeEstado(estado);
    return (
      <button
        type="button"
        onClick={() => onCambiar(siguienteEstado(actividad.estado, estado))}
        aria-pressed={activo}
        aria-label={`${etiqueta}: ${actividad.nombre}`}
        className="toque-44 rounded-full flex items-center justify-center flex-shrink-0"
        style={{
          width: 32, height: 32,
          background: activo ? color : COLORS.surface2,
          border: `1px solid ${activo ? color : COLORS.border}`,
          color: activo ? COLORS.bg : COLORS.textMuted,
        }}
      >
        {icono}
      </button>
    );
  };
  return (
    <div className="flex gap-2 flex-shrink-0">
      {boton('hecha', <Check size={16} strokeWidth={2.75} aria-hidden="true" />, 'Realizada')}
      {boton('no_hecha', <X size={16} strokeWidth={2.75} aria-hidden="true" />, 'No realizada')}
    </div>
  );
}

function PuntoDeLinea({ estado, ultimo, hueco = false }) {
  const color = colorDeEstado(estado);
  return (
    <div className="flex flex-col items-center flex-shrink-0" style={{ width: 14 }} aria-hidden="true">
      <span
        className="rounded-full barra-progreso"
        style={{
          width: 12, height: 12, marginTop: 4,
          background: hueco ? 'transparent' : color || COLORS.surface2,
          border: `2px solid ${color || COLORS.border}`,
        }}
      />
      {!ultimo && <span className="flex-1" style={{ width: 2, minHeight: 16, background: COLORS.border }} />}
    </div>
  );
}

/** Una fila de la línea temporal: punto, horario, nombre y su estado. */
function FilaActividad({ actividad, ultimo, onCambiar }) {
  const p = etiquetaDePrioridad(actividad.prioridad);
  return (
    <li className="flex gap-3" data-tracker-actividad={actividad.id} data-estado={actividad.estado || 'vacio'}>
      <PuntoDeLinea estado={actividad.estado} ultimo={ultimo} />
      <div className="flex-1 min-w-0 pb-3 flex items-start gap-2">
        <div className="flex-1 min-w-0">
          <p className="text-xs tabular-nums" style={{ color: COLORS.textMuted }}>{actividad.inicio}–{actividad.fin}</p>
          <p className="text-sm font-semibold break-words" style={{ color: COLORS.text }}>
            {p.destacada && <span aria-label={`Prioridad ${p.nombre}`} style={{ color: COLORS[p.token] || COLORS.textMuted }}>{p.icono} </span>}
            {actividad.nombre}
          </p>
          {actividad.notas && <p className="text-xs mt-0.5 break-words" style={{ color: COLORS.textMuted }}>{actividad.notas}</p>}
          <p className="text-xs mt-0.5" style={{ color: colorDeEstado(actividad.estado) || COLORS.textMuted }}>{nombreDeEstado(actividad.estado)}</p>
        </div>
        {onCambiar && <BotonesDeEstado actividad={actividad} onCambiar={onCambiar} />}
      </div>
    </li>
  );
}

/** «Preparar mañana»: siempre la última, no se borra ni se sustituye. */
function FilaPrepararManana({ preparadas, onAbrir, deshabilitada, motivo }) {
  return (
    <li className="flex gap-3" data-tracker-preparar="">
      <PuntoDeLinea estado={null} ultimo hueco />
      <div className="flex-1 min-w-0">
        <button
          type="button"
          onClick={onAbrir}
          disabled={deshabilitada}
          className="toque-44 w-full text-left rounded-xl px-3 py-2 flex items-center gap-2"
          style={{ background: COLORS.surface2, border: `1px dashed ${COLORS.border}`, color: COLORS.text, opacity: deshabilitada ? 0.6 : 1 }}
        >
          <CalendarPlus size={16} aria-hidden="true" style={{ color: COLORS.textMuted }} />
          <span className="flex-1 min-w-0">
            <span className="block text-sm font-semibold">Preparar mañana</span>
            <span className="block text-xs" style={{ color: COLORS.textMuted }}>
              {motivo || (preparadas ? `${preparadas} ${preparadas === 1 ? 'actividad preparada' : 'actividades preparadas'}` : 'Aún sin preparar')}
            </span>
          </span>
        </button>
      </div>
    </li>
  );
}

/** La tarjeta de encima de las tareas. */
export function TarjetaTracker({ tracker, hoy, onGuardar, onEditar }) {
  const [abierto, setAbierto] = useState(false);
  const actividades = actividadesDe(tracker, hoy);
  const manana = actividadesDe(tracker, mananaDe(hoy));
  const { total, hechas, noHechas } = progreso(actividades);

  const cambiar = (id, estado) => {
    const nuevo = marcar(tracker, hoy, id, estado, hoy);
    if (nuevo) onGuardar(nuevo, { deshacer: false });
  };

  return (
    <Card className="!p-4" id="tracker">
      <div className="flex items-center gap-3 min-w-0">
        <p className="text-sm font-semibold flex-shrink-0" style={{ color: COLORS.text }}>Tracker</p>
        {total ? <BarraTracker actividades={actividades} /> : <span className="flex-1" />}
      </div>
      <p className="text-xs mt-1" style={{ color: COLORS.textMuted }} aria-live="polite">
        {total
          ? `${hechas} de ${total} ${total === 1 ? 'realizada' : 'realizadas'}${noHechas ? ` · ${noHechas} no` : ''}`
          : 'Hoy no hay actividades preparadas.'}
      </p>
      <Plegable abierto={abierto}>
        <div className="pt-3">
          <ol className="list-none p-0 m-0">
            {actividades.map((a) => (
              <FilaActividad key={a.id} actividad={a} ultimo={false} onCambiar={(estado) => cambiar(a.id, estado)} />
            ))}
            <FilaPrepararManana preparadas={manana.length} onAbrir={() => onEditar(mananaDe(hoy))} />
          </ol>
          <div className="mt-2">
            <GhostBtn icon={Pencil} onClick={() => onEditar(hoy)}>{total ? 'Editar' : 'Crear el de hoy'}</GhostBtn>
          </div>
        </div>
      </Plegable>
      {/* La flecha, abajo a la derecha: gira al abrir (el mismo icono, `chevron-gira`). */}
      <div className="flex justify-end -mb-1">
        <button
          type="button"
          onClick={() => setAbierto((a) => !a)}
          aria-expanded={abierto}
          aria-label={abierto ? 'Recoger el Tracker' : 'Desplegar el Tracker'}
          className="toque-44 rounded-full flex items-center justify-center flex-shrink-0"
          style={{ width: 32, height: 32, background: COLORS.surface2, color: COLORS.text }}
        >
          <ChevronDespliegue abierto={abierto} cerrado="abajo" alAbrir="arriba" size={18} />
        </button>
      </div>
    </Card>
  );
}

const VACIO = { nombre: '', inicio: '', fin: '', prioridad: PRIORIDAD_POR_DEFECTO, notas: '' };

function FormularioActividad({ actividad, otras, accent, onAceptar, onCancelar }) {
  const [form, setForm] = useState(() => (actividad
    ? { ...VACIO, ...actividad }
    : { ...VACIO, inicio: inicioPropuesto(otras) }));
  const [tocado, setTocado] = useState(false);
  const errores = erroresDeActividad({ ...form, id: actividad ? actividad.id : '__nueva__' }, otras);
  const valido = Object.keys(errores).length === 0;
  const ver = (k) => (tocado && errores[k]) ? <p role="alert" className="text-xs mt-1" style={{ color: COLORS.negative }}>{errores[k]}</p> : null;
  const aceptar = () => {
    setTocado(true);
    if (!valido) return;
    onAceptar(actividad ? { ...actividad, ...form } : { ...crearActividad(form) });
  };
  return (
    <Card>
      <p className="text-sm font-semibold mb-3" style={{ color: COLORS.text }}>{actividad ? 'Editar actividad' : 'Nueva actividad'}</p>
      <Field label="Nombre">
        <TextInput aria-label="Nombre de la actividad" value={form.nombre} maxLength={MAX_NOMBRE}
          onChange={(ev) => setForm({ ...form, nombre: ev.target.value })} placeholder="Ej: Estudiar biología" />
        {ver('nombre')}
      </Field>
      <div className="grid grid-cols-2 gap-2">
        <Field label="Inicio">
          <TextInput type="time" aria-label="Hora de inicio" value={form.inicio}
            onChange={(ev) => setForm({ ...form, inicio: ev.target.value })} />
          {ver('inicio')}
        </Field>
        <Field label="Fin">
          <TextInput type="time" aria-label="Hora de fin" value={form.fin}
            onChange={(ev) => setForm({ ...form, fin: ev.target.value })} />
          {ver('fin')}
        </Field>
      </div>
      {ver('solape')}
      <Field label="Prioridad">
        <div className="flex gap-2">
          {PRIORIDADES.map((p) => (
            <button
              key={p.id} type="button"
              onClick={() => setForm({ ...form, prioridad: p.id })}
              aria-label={`Prioridad ${p.nombre}`} aria-pressed={form.prioridad === p.id}
              className="flex-1 min-w-0 rounded-xl py-2 text-xs font-semibold toque-44"
              style={{
                background: form.prioridad === p.id ? accent : COLORS.surface2,
                color: form.prioridad === p.id ? COLORS.textOnAccent : COLORS.text,
                border: `1px solid ${COLORS.border}`,
              }}
            >
              <span aria-hidden="true">{p.icono}</span> {p.nombre}
            </button>
          ))}
        </div>
      </Field>
      <Field label="Notas (opcional)">
        <TextInput aria-label="Notas de la actividad" value={form.notas} maxLength={MAX_NOTAS}
          onChange={(ev) => setForm({ ...form, notas: ev.target.value })} placeholder="Lo que haga falta recordar" />
      </Field>
      <div className="flex gap-2 mt-1">
        <PrimaryButton accent={accent} icon={actividad ? Pencil : Plus} onClick={aceptar}>
          {actividad ? 'Aplicar' : 'Añadir'}
        </PrimaryButton>
        <GhostBtn onClick={onCancelar}>Cancelar</GhostBtn>
      </div>
    </Card>
  );
}

/**
 * La pantalla de crear y editar (sustituye a la lista de tareas, como `FormularioTarea`).
 * Se trabaja sobre una copia: nada se guarda hasta «Guardar», y el guardado vuelve a
 * validar la lista entera (`conActividades`).
 */
export function EditorTracker({ tracker, fecha, hoy, accent, onGuardar, onCerrar, onPrepararManana }) {
  const [borrador, setBorrador] = useState(() => actividadesDe(tracker, fecha));
  const [editando, setEditando] = useState(null); // null · 'nueva' · id
  const [fallo, setFallo] = useState('');
  const original = actividadesDe(tracker, fecha);
  const cambiado = JSON.stringify(borrador) !== JSON.stringify(original);
  const esHoy = fecha === hoy;
  const fueraDePlazo = fecha !== hoy && fecha !== mananaDe(hoy);

  const guardar = () => {
    const nuevo = conActividades(tracker, fecha, borrador, hoy);
    if (!nuevo) {
      setFallo(fueraDePlazo
        ? 'Este día ya ha pasado: el Tracker cambió a las 00:00 y no se puede guardar.'
        : 'Hay actividades que no cumplen las horas. Revísalas antes de guardar.');
      return;
    }
    onGuardar(nuevo, { deshacer: true });
    onCerrar();
  };

  /* Borrar una actividad del borrador: no se guarda hasta «Guardar» (y entonces, con Deshacer). */
  const eliminar = (id) => {
    setBorrador((lista) => lista.filter((x) => x.id !== id));
    if (editando === id) setEditando(null);
  };

  const enEdicion = editando && editando !== 'nueva' ? borrador.find((a) => a.id === editando) : null;
  const fallosDelDia = erroresDelDia(borrador);

  return (
    <div className="space-y-3" data-tracker-editor={esHoy ? 'hoy' : 'manana'}>
      <Card>
        <p className="text-sm font-semibold" style={{ color: COLORS.text }}>{esHoy ? 'Tracker de hoy' : 'Tracker de mañana'}</p>
        <p className="text-xs mt-0.5" style={{ color: COLORS.textMuted }}>{formatFecha(fecha)}</p>
        {borrador.length > 0 && <div className="flex mt-3"><BarraTracker actividades={borrador} /></div>}
      </Card>

      {editando ? (
        <FormularioActividad
          key={editando}
          actividad={enEdicion}
          otras={borrador.filter((a) => a.id !== editando)}
          accent={accent}
          onCancelar={() => setEditando(null)}
          onAceptar={(a) => {
            setBorrador((b) => ordenar(enEdicion ? b.map((x) => (x.id === a.id ? a : x)) : [...b, a]));
            setEditando(null); setFallo('');
          }}
        />
      ) : (
        <PrimaryButton accent={accent} icon={Plus} onClick={() => setEditando('nueva')}>Añadir actividad</PrimaryButton>
      )}

      <Card>
        {borrador.length === 0 && (
          <p className="text-xs mb-2" style={{ color: COLORS.textMuted }}>Todavía no hay actividades. Añade la primera con su hora de inicio y de fin.</p>
        )}
        <ol className="list-none p-0 m-0">
          {borrador.map((a) => (
            <li key={a.id} className="flex items-start gap-2 py-2" style={{ borderBottom: `1px solid ${COLORS.border}` }} data-tracker-borrador={a.id}>
              <div className="flex-1 min-w-0">
                <p className="text-xs tabular-nums" style={{ color: COLORS.textMuted }}>{a.inicio}–{a.fin}</p>
                <p className="text-sm font-semibold break-words" style={{ color: COLORS.text }}>{a.nombre}</p>
                <p className="text-xs" style={{ color: colorDeEstado(a.estado) || COLORS.textMuted }}>{nombreDeEstado(a.estado)}</p>
              </div>
              <BotonesDeEstado actividad={a} onCambiar={(estado) => setBorrador((b) => b.map((x) => (x.id === a.id ? { ...x, estado } : x)))} />
              <button type="button" onClick={() => setEditando(a.id)} aria-label={`Editar ${a.nombre}`}
                className="toque-44 rounded-full flex items-center justify-center flex-shrink-0"
                style={{ width: 32, height: 32, background: COLORS.surface2, color: COLORS.text }}>
                <Pencil size={14} aria-hidden="true" />
              </button>
              <button type="button" onClick={() => eliminar(a.id)}
                aria-label={`Eliminar ${a.nombre}`}
                className="toque-44 toque-destructivo rounded-full flex items-center justify-center flex-shrink-0"
                style={{ width: 32, height: 32, background: COLORS.surface2, color: COLORS.negative }}>
                <Trash2 size={14} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ol>
        {esHoy && (
          <ol className="list-none p-0 m-0 pt-3">
            <FilaPrepararManana
              preparadas={actividadesDe(tracker, mananaDe(hoy)).length}
              deshabilitada={cambiado}
              motivo={cambiado ? 'Guarda los cambios de hoy para preparar mañana' : ''}
              onAbrir={onPrepararManana}
            />
          </ol>
        )}
      </Card>

      {(fallo || fallosDelDia.length > 0) && (
        <p role="alert" className="text-xs" style={{ color: COLORS.negative }}>{fallo || 'Hay actividades que no cumplen las horas.'}</p>
      )}

      <div className="flex gap-2">
        <PrimaryButton accent={accent} icon={Check} onClick={() => guardar()} disabled={!!editando || fallosDelDia.length > 0}>Guardar</PrimaryButton>
        <GhostBtn onClick={onCerrar}>{cambiado ? 'Descartar' : 'Volver'}</GhostBtn>
      </div>
    </div>
  );
}
