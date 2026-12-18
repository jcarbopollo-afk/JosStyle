/**
 * 🗂 Horarios Fase 6 — el Asistente y «Organizar», dentro del borrador de un horario (`docs/23`; `docs/20` §8.3).
 *
 * Una subpantalla del editor del borrador, como «Importar» (D-I2): trabaja sobre ESTE borrador y nada más. El Asistente
 * entiende órdenes cortas y pregunta con botones lo que falta; «Organizar» es un formulario que reparte sesiones en los
 * huecos libres. Los dos acaban en la misma PROPUESTA: arriba, plegable, línea a línea, cada una con «Quitar»; una
 * coincidencia se enseña y no se puede añadir. «Añadir al borrador» mete las que valen en UN paso (un Deshacer lo quita
 * todo). Nada llega a la agenda hasta «Revisar y guardar», como siempre.
 *
 * Funciona con reglas (`src/lib/asistenteHorario.js`, `src/lib/organizarHorario.js`): sin IA generativa, sin red, sin
 * coste (DA-09, C-103). La conversación vive en memoria mientras el editor está abierto.
 */
import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Send, Check, AlertTriangle } from 'lucide-react';
import { COLORS } from '../tokens';
import { hexToRgba } from '../lib/helpers';
import { Card, SectionTitle, Field, TextInput, Select, PrimaryButton } from '../components/ui';
import { Plegable } from '../components/layoutMotion';
import { ChevronDespliegue } from '../components/motion';
import { desplazarHasta } from '../lib/accesibilidadMotion';
import { DIAS_SEMANA } from '../lib/horario';
import {
  dialogoAsistente, sesionVacia, anadirPropuestaAlBorrador, sesionConPropuesta, TEXTOS_ASISTENTE,
} from '../lib/asistenteHorario';
import { organizarEnBorrador, VENTANAS_PARTE_DEL_DIA } from '../lib/organizarHorario';

const MAX_MENSAJE = 200;
const EJEMPLOS = ['Pon Inglés los lunes de 17 a 18', 'Quita todo lo de las seis menos Música', 'Mueve Inglés del martes al jueves', '¿Qué tengo el miércoles?'];
const DURACIONES = [30, 45, 60, 90, 120];
const enTexto = (m) => (m < 60 ? `${m} min` : m % 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m / 60} ${m === 60 ? 'hora' : 'horas'}`);

function Chip({ children, onClick, accent, activo = false, ...resto }) {
  return (
    <button type="button" onClick={onClick} {...resto}
      className="inline-flex items-center min-h-[44px] px-3 py-2 rounded-full text-xs font-semibold active:opacity-60 text-left"
      style={{
        color: COLORS.text,
        background: hexToRgba(accent, activo ? 0.3 : 0.12),
        border: `1px solid ${hexToRgba(accent, activo ? 0.7 : 0.35)}`,
      }}>
      {children}
    </button>
  );
}

const TONO_LINEA = {
  ok: () => COLORS.positive, coincide: () => COLORS.warning, duplicado: () => COLORS.textMuted, no_existe: () => COLORS.textMuted,
  no_vale: () => COLORS.warning, sin_comprobar: () => COLORS.warning, quitada: () => COLORS.textMuted,
};

/** La propuesta: arriba y plegable (`docs/20` §8.3). Cada línea con su estado y «Quitar» / «Volver a poner». */
function PanelPropuesta({ propuesta, accent, onQuitar, onDevolver, onAnadir, onDescartar }) {
  const [abierta, setAbierta] = useState(true);
  if (!propuesta) return null;
  const { lineas, aplicables } = propuesta;
  return (
    <Card style={{ padding: '0.85rem 0.9rem', border: `1px solid ${hexToRgba(accent, 0.45)}` }}>
      <div data-asistente-propuesta={aplicables}>
        <button type="button" onClick={() => setAbierta((x) => !x)} aria-expanded={abierta} data-plegable-boton=""
          className="w-full flex items-center justify-between gap-2 toque-44 text-left" data-asistente-propuesta-plegar="">
          <span className="text-sm font-semibold" style={{ color: COLORS.text }}>
            {`Propuesta · ${aplicables} ${aplicables === 1 ? 'cambio se puede añadir' : 'cambios se pueden añadir'}`}
          </span>
          <ChevronDespliegue abierto={abierta} size={16} style={{ color: COLORS.textMuted }} />
        </button>
        <Plegable abierto={abierta}>
          <ul className="space-y-1.5 mt-2">
            {lineas.map((l) => (
              <li key={l.indice} data-asistente-linea={l.estado} className="rounded-lg px-2.5 py-2 flex items-start gap-2"
                style={{ background: COLORS.surface2, opacity: l.estado === 'quitada' ? 0.6 : 1 }}>
                <span className="mt-0.5 flex-shrink-0" style={{ color: TONO_LINEA[l.estado] ? TONO_LINEA[l.estado]() : COLORS.textMuted }}>
                  {l.estado === 'ok' ? <Check size={14} aria-hidden="true" /> : <AlertTriangle size={14} aria-hidden="true" />}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm break-words" style={{ color: COLORS.text, textDecoration: l.estado === 'quitada' ? 'line-through' : 'none' }}>{l.texto}</p>
                  {l.estado !== 'ok' && l.motivo && <p className="text-xs mt-0.5" style={{ color: COLORS.textMuted }}>{l.motivo}</p>}
                  {l.detalle && l.detalle.length > 0 && (
                    <ul className="mt-0.5">
                      {l.detalle.slice(0, 3).map((d) => <li key={d} className="text-xs" style={{ color: COLORS.textMuted }}>{d}</li>)}
                    </ul>
                  )}
                </div>
                {l.estado === 'quitada' ? (
                  <button type="button" onClick={() => onDevolver(l.indice)} data-asistente-linea-devolver=""
                    className="text-xs font-semibold toque-44 flex-shrink-0" style={{ color: accent }}>Volver a poner</button>
                ) : (
                  <button type="button" onClick={() => onQuitar(l.indice)} data-asistente-linea-quitar=""
                    className="text-xs font-semibold toque-44 flex-shrink-0" style={{ color: COLORS.textMuted }}>Quitar</button>
                )}
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center gap-3 mt-3">
            <div style={{ minWidth: 190 }} data-asistente-anadir="">
              <PrimaryButton accent={accent} disabled={!aplicables} onClick={onAnadir}>
                {aplicables ? `Añadir al borrador (${aplicables})` : 'Nada que añadir'}
              </PrimaryButton>
            </div>
            <button type="button" onClick={onDescartar} data-asistente-descartar=""
              className="text-xs font-semibold toque-44" style={{ color: COLORS.textMuted }}>Descartar la propuesta</button>
          </div>
        </Plegable>
      </div>
    </Card>
  );
}

/** «Organizar»: qué, cuánto, cuánto dura cada vez, qué días y entre qué horas. Nada se supone: lo que falta se pide. */
function FormularioOrganizar({ accent, onProponer }) {
  const [nombre, setNombre] = useState('');
  const [cantidad, setCantidad] = useState('');
  const [unidad, setUnidad] = useState('horas');
  const [duracion, setDuracion] = useState('');
  const [dias, setDias] = useState([]);
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');
  const [error, setError] = useState('');
  const alternar = (d) => setDias((xs) => (xs.includes(d) ? xs.filter((x) => x !== d) : [...xs, d].sort((a, b) => a - b)));
  const proponer = () => {
    const n = Number(String(cantidad).replace(',', '.'));
    if (!nombre.trim()) { setError('Escribe qué quieres organizar.'); return; }
    if (!(n > 0)) { setError(unidad === 'horas' ? 'Di cuántas horas a la semana.' : 'Di cuántas veces a la semana.'); return; }
    if (unidad === 'veces' && !Number.isInteger(n)) { setError('Las veces tienen que ser un número entero.'); return; }
    if (!duracion && unidad === 'veces') { setError('Di cuánto dura cada vez.'); return; }
    if (!desde || !hasta) { setError('Di entre qué horas del día (o toca una parte del día).'); return; }
    const r = onProponer({
      nombre: nombre.trim(),
      horasSemana: unidad === 'horas' ? n : null,
      sesiones: unidad === 'veces' ? n : null,
      duracion: duracion ? Number(duracion) : null,
      dias, desde, hasta,
    });
    setError(r && r.error ? r.error : '');
  };
  return (
    <Card>
      <div data-organizar="">
        <p className="text-xs mb-3" style={{ color: COLORS.textMuted }}>
          Busco huecos libres en este horario y en tus otros horarios activos, y reparto las sesiones entre los días. Te lo enseño antes de añadir nada.
        </p>
        <Field label="Qué">
          <TextInput value={nombre} maxLength={60} onChange={(e) => setNombre(e.target.value)} placeholder="Por ejemplo, Estudio" data-organizar-nombre="" />
        </Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Cuánto a la semana">
            <TextInput value={cantidad} inputMode="decimal" onChange={(e) => setCantidad(e.target.value)} placeholder="3" data-organizar-cantidad="" />
          </Field>
          <Field label="En">
            <Select value={unidad} onChange={(e) => setUnidad(e.target.value)} data-organizar-unidad="">
              <option value="horas">horas</option>
              <option value="veces">veces</option>
            </Select>
          </Field>
        </div>
        <Field label="Cada vez dura">
          <Select value={duracion} onChange={(e) => setDuracion(e.target.value)} data-organizar-duracion="">
            <option value="">{unidad === 'horas' ? 'Elige (o lo calculo si dices las veces)' : 'Elige'}</option>
            {DURACIONES.map((m) => <option key={m} value={m}>{enTexto(m)}</option>)}
          </Select>
        </Field>
        <p className="text-xs mb-1.5 font-medium" style={{ color: COLORS.textMuted }}>Días (si no eliges, todos)</p>
        <div className="flex flex-wrap gap-1.5 mb-3">
          {DIAS_SEMANA.map((d) => (
            <Chip key={d.dia} accent={accent} activo={dias.includes(d.dia)} onClick={() => alternar(d.dia)} aria-pressed={dias.includes(d.dia)} data-organizar-dia={d.dia}>
              {d.label.slice(0, 3)}
            </Chip>
          ))}
        </div>
        <p className="text-xs mb-1.5 font-medium" style={{ color: COLORS.textMuted }}>Entre qué horas</p>
        <div className="flex flex-wrap gap-1.5 mb-2">
          {Object.entries(VENTANAS_PARTE_DEL_DIA).map(([id, v]) => (
            <Chip key={id} accent={accent} activo={desde === v.desde && hasta === v.hasta} data-organizar-parte={id}
              onClick={() => { setDesde(v.desde); setHasta(v.hasta); }}>
              {`${v.nombre} · ${v.desde}–${v.hasta}`}
            </Chip>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Desde"><TextInput type="time" value={desde} onChange={(e) => setDesde(e.target.value)} data-organizar-desde="" /></Field>
          <Field label="Hasta"><TextInput type="time" value={hasta} onChange={(e) => setHasta(e.target.value)} data-organizar-hasta="" /></Field>
        </div>
        {error && <p role="alert" className="text-xs mb-2" style={{ color: COLORS.warning }} data-organizar-error="">{error}</p>}
        <div data-organizar-proponer="">
          <PrimaryButton accent={accent} onClick={proponer}>Buscar huecos</PrimaryButton>
        </div>
      </div>
    </Card>
  );
}

let siguienteId = 0;
const nuevoId = () => { siguienteId += 1; return `m${siguienteId}`; };

/**
 * @param {'asistente'|'organizar'} modo
 * @param {string}   destino        el nombre del horario (el del borrador)
 * @param {object}   borrador       el borrador de la Fase 4
 * @param {function} leerEstado     () => ({ estado }): lo confirmado AHORA (N-1 se compone sobre esto)
 * @param {object}   conversacion   la conversación guardada en memoria por el editor (o null)
 * @param {function} onSalir        (conversacion) => void
 * @param {function} onAnadir       ({ borrador, aplicadas, texto }) => void
 * @param {function} onDeshacer     () => boolean · «deshaz» dicho en la conversación: deshace el último paso del borrador
 */
export default function AsistenteHorarioView({
  modo = 'asistente', destino, borrador, leerEstado, hoy, asignaturas = [], accent, conversacion = null, onSalir, onAnadir, onDeshacer,
}) {
  const [sesion, setSesion] = useState(() => (conversacion && conversacion.sesion) || sesionVacia());
  const [mensajes, setMensajes] = useState(() => (conversacion && conversacion.mensajes) || []);
  const [botones, setBotones] = useState(() => (conversacion && conversacion.botones) || []);
  const [texto, setTexto] = useState('');
  const [aviso, setAviso] = useState('');
  const finRef = useRef(null);
  const ctx = () => ({ estadoAhora: leerEstado().estado, borrador, hoy, asignaturas });
  const ultimo = mensajes.length ? mensajes[mensajes.length - 1].id : null;
  useEffect(() => {
    if (ultimo && finRef.current) desplazarHasta(finRef.current, { block: 'nearest' });
  }, [ultimo]);

  const turno = (entrada, eco) => {
    const r = dialogoAsistente(sesion, entrada, ctx());
    /* «Deshaz» con algo en el borrador: lo deshace la pantalla del borrador (el Asistente nunca escribe). */
    const deshecho = r.respuesta.deshacer ? Boolean(onDeshacer && onDeshacer()) : false;
    const dicho = r.respuesta.deshacer && !deshecho ? TEXTOS_ASISTENTE.nadaQueDeshacer : r.respuesta.texto;
    setSesion(r.sesion);
    setBotones(r.respuesta.botones || []);
    setAviso('');
    setMensajes((xs) => [
      ...xs,
      ...(eco ? [{ id: nuevoId(), rol: 'yo', texto: eco }] : []),
      ...(dicho ? [{ id: nuevoId(), rol: 'asistente', texto: dicho }] : []),
    ].slice(-40));
  };
  const enviar = (valor) => {
    const t = String(valor ?? '').trim().slice(0, MAX_MENSAJE);
    if (!t) return;
    setTexto('');
    turno({ texto: t }, t);
  };
  const anadir = () => {
    const r = anadirPropuestaAlBorrador(sesion, ctx());
    if (!r.aplicadas) { setAviso(r.texto); setSesion(r.sesion); return; }
    /* La conversación empieza de nuevo, pero recuerda lo que se acaba de añadir («muévela», «quítala»). */
    onAnadir({ borrador: r.borrador, aplicadas: r.aplicadas, texto: r.texto, conversacion: { sesion: r.sesion, mensajes: [], botones: [] } });
  };
  const proponerOrganizar = (datos) => {
    const c = ctx();
    const r = organizarEnBorrador(c.estadoAhora, borrador, { ...datos, hoy, asignaturas });
    if (r.error) return { error: r.error };
    const s = sesionConPropuesta(r.cambios, c, r.aviso);
    setSesion(s.sesion);
    setAviso(s.respuesta.texto);
    return {};
  };
  const salir = () => onSalir({ sesion, mensajes, botones });

  const propuesta = sesion.propuesta;
  return (
    <div className="space-y-3" data-asistente-horario={modo}>
      <button type="button" onClick={salir} data-asistente-volver=""
        className="back-bar inline-flex items-center gap-1.5 pl-2.5 pr-3.5 py-1.5 rounded-full text-sm font-semibold toque-44 active:opacity-60"
        style={{ color: COLORS.textMuted, background: hexToRgba(COLORS.border, 0.35) }} aria-label="Volver al borrador">
        <ArrowLeft size={15} aria-hidden="true" /> Borrador
      </button>
      <SectionTitle sub={`En «${destino}». No se guarda nada hasta que revises y guardes el borrador.`}>
        {modo === 'organizar' ? 'Organizar' : 'Asistente'}
      </SectionTitle>

      <PanelPropuesta propuesta={propuesta} accent={accent}
        onQuitar={(i) => turno({ quitarLinea: i })} onDevolver={(i) => turno({ devolverLinea: i })}
        onAnadir={anadir}
        onDescartar={() => { setSesion({ ...sesionVacia(), memoria: sesion.memoria || null }); setBotones([]); setAviso(''); }} />
      {aviso && <p role="status" className="text-xs px-1" style={{ color: COLORS.text }} data-asistente-aviso="">{aviso}</p>}

      {modo === 'organizar' ? (
        <FormularioOrganizar accent={accent} onProponer={proponerOrganizar} />
      ) : (
        <Card style={{ padding: '0.85rem 0.9rem' }}>
          <div role="log" aria-live="polite" aria-label="Conversación con el Asistente" className="space-y-3" data-asistente-mensajes={mensajes.length}>
            {mensajes.length === 0 && (
              <div className="space-y-2">
                <p className="text-sm leading-relaxed" style={{ color: COLORS.text }}>{TEXTOS_ASISTENTE.saludo}</p>
                <div className="flex flex-wrap gap-2">
                  {EJEMPLOS.map((e) => <Chip key={e} accent={accent} onClick={() => enviar(e)} data-asistente-ejemplo="">{e}</Chip>)}
                </div>
              </div>
            )}
            {mensajes.map((m) => (
              <div key={m.id} className={m.rol === 'yo' ? 'flex justify-end' : 'flex justify-start'} data-asistente-mensaje={m.rol}>
                <p className="rounded-2xl px-3 py-2 text-sm max-w-[85%] break-words whitespace-pre-line"
                  style={{ color: COLORS.text, background: m.rol === 'yo' ? hexToRgba(accent, 0.18) : COLORS.surface2 }}>
                  {m.rol === 'yo' && <span className="sr-only">Tú: </span>}{m.texto}
                </p>
              </div>
            ))}
            {botones.length > 0 && (
              <div className="flex flex-wrap gap-2" data-asistente-botones={botones.length}>
                {botones.map((b) => (
                  <Chip key={`${b.campo}-${JSON.stringify(b.valor)}`} accent={accent} data-asistente-boton={b.campo}
                    onClick={() => turno({ boton: { campo: b.campo, valor: b.valor } }, b.etiqueta)}>
                    {b.etiqueta}
                  </Chip>
                ))}
              </div>
            )}
            <div ref={finRef} aria-hidden="true" />
          </div>
          <form className="flex items-center gap-2 mt-3" onSubmit={(ev) => { ev.preventDefault(); enviar(texto); }}>
            <TextInput value={texto} onChange={(ev) => setTexto(ev.target.value)} maxLength={MAX_MENSAJE} enterKeyHint="send"
              autoComplete="off" aria-label="Escribe una orden para el Asistente" placeholder="Escribe una orden…"
              style={{ fontSize: 16 }} data-asistente-entrada="" />
            <button type="submit" aria-label="Enviar" data-asistente-enviar=""
              className="toque-44 w-11 h-11 rounded-full flex items-center justify-center flex-shrink-0 active:scale-90"
              style={{ background: accent, color: COLORS.textOnAccent }}>
              <Send size={18} aria-hidden="true" />
            </button>
          </form>
        </Card>
      )}
    </div>
  );
}
