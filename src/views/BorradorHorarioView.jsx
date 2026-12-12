/* ===========================================================================
   🗂 HORARIOS · FASE 4 — EL EDITOR DEL BORRADOR (`docs/20` §11.2 y §11.3, `docs/21`)
   ===========================================================================

   Se abre desde «Editar» (y desde «Crear un horario») de Mis horarios. Es una subpantalla, como «Versiones anteriores».

   🚨 **La agenda no cambia hasta «Guardar en mi horario».** Todo lo que se hace aquí cambia el BORRADOR, que vive en
   memoria mientras la pantalla está abierta (C-93, decisión A de Josué del 2026-12-04): ni Supabase, ni el aparato (C-84).
   Si se sale con cambios sin guardar, se pregunta antes, porque se perderían.

   🚨 **Aquí no se escribe nada por cuenta propia.** El motor es `borradorHorario.js` (puro). Guardar va por
   `confirmarBorrador`: la copia automática `confirmacion` en el historial (DEP-31) y después el guardado protegido de
   siempre (`guardar`, DEP-35), con N-1 sobre la agenda entera. Si algo no se puede comprobar, no se guarda.

   ⚠️ Solo lo que existe (regla 8): la hoja ofrece lo que el horario sabe guardar hoy. «Este día y los siguientes», la
   vigencia propia de una actividad, las categorías y los días ocultos esperan a la entrega B (C-93); no hay controles
   para ellos. Los cambios de un solo día siguen en la agenda, que es donde hay una fecha.
   =========================================================================== */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Undo2, Redo2, Plus, MoreHorizontal, AlertTriangle, Check, GripVertical, Clock, FileUp, MessageCircle, CalendarRange } from 'lucide-react';
import { useArrastrarEnVertical } from '../components/gestosMotion';
import { COLORS } from '../tokens';
import { hexToRgba, addDays } from '../lib/helpers';
import { Card, SectionTitle, Field, TextInput, Textarea, Select, PrimaryButton, GhostBtn } from '../components/ui';
import { DIAS_SEMANA, normalizarHorarioTop, duracionMinutos, tocaEsaSemana, lunesDe } from '../lib/horario';
import { sugerencias, sumarMinutos, filasDe, eliminarBloque, vaciarDia, PALETA_ACTIVIDADES } from '../lib/horarioEditor';
import { validarEstructura, describirProblema, INTERVALOS } from '../lib/horarioEstructura';
import {
  abrirBorrador, aplicarEnBorrador, deshacerEnBorrador, rehacerEnBorrador, puedeDeshacer, puedeRehacer,
  hayCambiosEnBorrador, diferenciasDelBorrador, diferenciasEntreContenidos, semanaDelBorrador, guardarHojaEnBorrador,
  copiarDiaEnBorrador, confirmarBorradorEnEstado, confirmarBorrador, materialDeTexto, horasTrasArrastre, arrastrarEnBorrador, duplicarEnBorrador,
  franjasDelBorrador, anadirFranjaEnBorrador, editarFranjaEnBorrador, quitarFranjaEnBorrador, generarFranjasEnBorrador,
  franjasLibresDelDia,
  temporadasDelBorrador, elegirTemporadaEnBorrador, TEXTOS_TEMPORADAS, temaDelBorrador, elegirTemaEnBorrador,
} from '../lib/borradorHorario';
import { temporadaDeFecha } from '../lib/temporadasHorario';
import { piezasDelBorrador, tituloDeHorarios } from '../lib/cuadriculaHorario';
import CuadriculaHorario, { SelectorTemaCuadricula } from '../components/CuadriculaHorario';
import ImportarHorarioView from './ImportarHorarioView';
import AsistenteHorarioView from './AsistenteHorarioView';

const LETRAS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

/** Las horas que se proponen al añadir en un día: la primera franja libre; si no, detrás de lo último; si no, 08:00. */
export function horasPropuestas(horario, clases) {
  const ocupada = (i, f) => clases.some((c) => c.inicio < f && i < c.fin);
  for (const fila of filasDe(horario || {})) {
    if (fila.tipo === 'hora' && duracionMinutos(fila.inicio, fila.fin) && !ocupada(fila.inicio, fila.fin)) return { inicio: fila.inicio, fin: fila.fin };
  }
  const ultima = clases.length ? clases.reduce((m, c) => (c.fin > m ? c.fin : m), '00:00') : '';
  if (ultima && ultima < '23:00') return { inicio: ultima, fin: sumarMinutos(ultima, 60) };
  return { inicio: '08:00', fin: '09:00' };
}

function Aviso({ aviso }) {
  if (!aviso) return null;
  const color = aviso.tipo === 'hecho' ? COLORS.positive : aviso.tipo === 'guardando' ? COLORS.textMuted : COLORS.warning;
  return (
    <div role="status" data-borrador-aviso={aviso.tipo} className="rounded-xl px-3 py-2 text-xs"
      style={{ background: hexToRgba(color, 0.1), border: `1px solid ${hexToRgba(color, 0.3)}`, color: COLORS.text }}>
      {aviso.texto}
    </div>
  );
}

function BotonPequeno({ children, onClick, tono, disabled, ...resto }) {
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

/* ── LA HOJA DE UNA ACTIVIDAD (`docs/20` §11.2) ──────────────────────────────────────────────────────────────────── */

function HojaActividad({ inicial, esNueva, estado, asignaturas, accent, hoy, onGuardar, onEliminar, onCancelar, onDuplicar, temporadas = [] }) {
  const [nombre, setNombre] = useState(inicial.nombre);
  /* D-I9 — las horas en las demás temporadas: vacías = «igual que en la principal». */
  const principal = temporadas.find((t) => t.principal) || null;
  const otras = temporadas.filter((t) => !t.principal);
  const [horasT, setHorasT] = useState(() => Object.fromEntries(otras.map((t) => {
    const h = (inicial.horasTemporada || {})[t.id];
    return [t.id, { inicio: h ? h.inicio : '', fin: h ? h.fin : '' }];
  })));
  const [dias, setDias] = useState(inicial.dias);
  const [inicio, setInicio] = useState(inicial.inicio);
  const [fin, setFin] = useState(inicial.fin);
  const [mas, setMas] = useState(false);
  const [color, setColor] = useState(inicial.color);
  const [aula, setAula] = useState(inicial.aula);
  const [profesor, setProfesor] = useState(inicial.profesor);
  const [material, setMaterial] = useState(inicial.material);
  const [notas, setNotas] = useState(inicial.notas);
  const [repeticion, setRepeticion] = useState(inicial.repeticion);
  const [empieza, setEmpieza] = useState(inicial.empieza);
  const [vinculo, setVinculo] = useState(inicial.asignaturaId || null);
  const [borrar, setBorrar] = useState(false);
  const [error, setError] = useState('');

  const sugeridas = useMemo(() => {
    const s = sugerencias(estado, nombre, { asignaturas });
    return s.filter((x) => x.nombre.toLowerCase() !== nombre.trim().toLowerCase());
  }, [estado, nombre, asignaturas]);

  const alternarDia = (d) => { setError(''); setDias((xs) => (xs.includes(d) ? xs.filter((x) => x !== d) : [...xs, d].sort((a, b) => a - b))); };

  const guardar = () => {
    /* Solo lo que ha cambiado: dejar un campo como estaba no es un cambio del borrador. */
    const cambios = {};
    if (color !== inicial.color) cambios.color = color;
    if (aula !== inicial.aula) cambios.aula = aula;
    if (profesor !== inicial.profesor) cambios.profesor = profesor;
    if (materialDeTexto(material).join('\n') !== materialDeTexto(inicial.material).join('\n')) cambios.material = materialDeTexto(material);
    if (notas !== inicial.notas) cambios.notas = notas;
    if ((vinculo || null) !== (inicial.asignaturaId || null)) cambios.asignaturaId = vinculo || null;
    const horasCambiadas = {};
    for (const t of otras) {
      const antes = (inicial.horasTemporada || {})[t.id] || { inicio: '', fin: '' };
      const ahora = horasT[t.id] || { inicio: '', fin: '' };
      if (antes.inicio !== ahora.inicio || antes.fin !== ahora.fin) horasCambiadas[t.id] = ahora.inicio || ahora.fin ? ahora : null;
    }
    if (Object.keys(horasCambiadas).length) cambios.horasTemporada = horasCambiadas;
    if (repeticion !== inicial.repeticion || (repeticion === 'alternas' && empieza !== inicial.empieza)) {
      cambios.repeticion = repeticion;
      cambios.ancla = repeticion === 'alternas' ? (empieza === 'siguiente' ? addDays(lunesDe(hoy), 7) : lunesDe(hoy)) : '';
    }
    const r = onGuardar({ nombre, dias, inicio, fin, mas: Object.keys(cambios).length ? cambios : null });
    if (r && r.error) setError(r.error);
  };

  return (
    <Card style={{ border: `1px solid ${accent}` }}>
      <div data-borrador-hoja={esNueva ? 'nueva' : 'editar'}>
        <p className="text-sm font-semibold mb-3" style={{ color: COLORS.text }}>{esNueva ? 'Añadir actividad' : 'Editar actividad'}</p>

        <Field label="Nombre">
          <TextInput value={nombre} onChange={(e) => { setNombre(e.target.value); setError(''); }} placeholder="Matemáticas"
            autoFocus={esNueva} data-borrador-campo="nombre" />
        </Field>
        {sugeridas.length > 0 && (
          <div className="flex flex-wrap gap-1.5 -mt-1 mb-3">
            {sugeridas.map((s) => (
              <button key={`${s.origen}:${s.id}`} type="button" onClick={() => setNombre(s.nombre)}
                className="px-2 py-1 rounded-lg text-[11px] font-semibold toque-44"
                style={{ background: COLORS.surface2, color: COLORS.text, border: `1px solid ${COLORS.border}` }}>
                {s.nombre}
                <span className="ml-1" style={{ color: COLORS.textMuted }}>{s.origen === 'estudios' ? '· de Estudios' : '· ya en tus horarios'}</span>
              </button>
            ))}
          </div>
        )}

        <span className="block text-xs mb-1.5 font-medium" style={{ color: COLORS.textMuted }}>Días</span>
        <div className="flex gap-1 mb-1" role="group" aria-label="Días">
          {DIAS_SEMANA.map((d, i) => {
            const marcado = dias.includes(d.dia);
            return (
              <button key={d.dia} type="button" onClick={() => alternarDia(d.dia)} aria-pressed={marcado} aria-label={d.label}
                data-borrador-dia-boton={d.dia}
                className="flex-1 rounded-lg py-2 text-xs font-semibold toque-44"
                style={{
                  background: marcado ? hexToRgba(accent, 0.18) : COLORS.surface2,
                  border: `1px solid ${marcado ? accent : COLORS.border}`, color: COLORS.text,
                }}>
                {LETRAS[i]}
              </button>
            );
          })}
        </div>
        <p className="text-[11px] mb-3" style={{ color: COLORS.textMuted }}>
          {esNueva ? 'Puedes marcar varios días.' : 'Marca más días para repetirla: se añade una copia en cada uno.'}
        </p>

        {principal && <span className="block text-xs mb-1 font-semibold" style={{ color: COLORS.text }} data-borrador-temporada-principal="">{principal.nombre}</span>}
        <div className="grid grid-cols-2 gap-2">
          <Field label="Empieza"><TextInput type="time" value={inicio} onChange={(e) => { setInicio(e.target.value); setError(''); }} data-borrador-campo="inicio" /></Field>
          <Field label="Termina"><TextInput type="time" value={fin} onChange={(e) => { setFin(e.target.value); setError(''); }} data-borrador-campo="fin" /></Field>
        </div>
        {otras.map((t) => {
          const h = horasT[t.id] || { inicio: '', fin: '' };
          const poner = (k, v) => { setError(''); setHorasT((x) => ({ ...x, [t.id]: { ...h, [k]: v } })); };
          return (
            <div key={t.id} data-borrador-temporada-horas={t.id}>
              <span className="block text-xs mb-1 font-semibold" style={{ color: COLORS.text }}>{t.nombre}</span>
              <div className="grid grid-cols-2 gap-2">
                <Field label="Empieza"><TextInput type="time" value={h.inicio} onChange={(e) => poner('inicio', e.target.value)} data-borrador-campo={`inicio-${t.id}`} /></Field>
                <Field label="Termina"><TextInput type="time" value={h.fin} onChange={(e) => poner('fin', e.target.value)} data-borrador-campo={`fin-${t.id}`} /></Field>
              </div>
              {h.inicio || h.fin ? (
                <button type="button" onClick={() => setHorasT((x) => ({ ...x, [t.id]: { inicio: '', fin: '' } }))}
                  className="text-[11px] font-semibold -mt-1 mb-2 toque-44" style={{ color: accent }} data-borrador-temporada-igual={t.id}>
                  {TEXTOS_TEMPORADAS.igual(principal ? principal.nombre : 'la principal')}
                </button>
              ) : (
                <p className="text-[11px] -mt-1 mb-2" style={{ color: COLORS.textMuted }}>{`Vacío: ${TEXTOS_TEMPORADAS.igual(principal ? principal.nombre : 'la principal').toLowerCase()}.`}</p>
              )}
            </div>
          );
        })}

        <button type="button" onClick={() => setMas((x) => !x)} aria-expanded={mas} data-borrador-mas=""
          className="text-xs font-semibold mb-3 toque-44" style={{ color: accent }}>
          {mas ? '▾ Menos opciones' : '▸ Más opciones'}
        </button>
        {mas && (
          <div data-borrador-mas-opciones="">
            <span className="block text-xs mb-1.5 font-medium" style={{ color: COLORS.textMuted }}>Color (en todos sus días y horarios)</span>
            <div className="flex flex-wrap gap-1.5 mb-3" role="group" aria-label="Color">
              {PALETA_ACTIVIDADES.map((c, i) => (
                <button key={c} type="button" onClick={() => setColor(c)} aria-pressed={color === c} aria-label={`Color ${i + 1}${color === c ? ', elegido' : ''}`}
                  className="w-8 h-8 rounded-full flex items-center justify-center toque-44"
                  style={{ background: c, border: `2px solid ${color === c ? COLORS.text : 'transparent'}` }}>
                  {color === c && <Check size={14} style={{ color: COLORS.surface }} aria-hidden="true" />}
                </button>
              ))}
            </div>
            <Field label="Aula"><TextInput value={aula} onChange={(e) => setAula(e.target.value)} placeholder="2B" /></Field>
            <Field label="Profesor o profesora"><TextInput value={profesor} onChange={(e) => setProfesor(e.target.value)} /></Field>
            <Field label="Material (separado por comas)"><TextInput value={material} onChange={(e) => setMaterial(e.target.value)} placeholder="Regla, compás" /></Field>
            <Field label="Notas"><Textarea value={notas} onChange={(e) => setNotas(e.target.value)} rows={2} /></Field>
            {/* «Vincular con…» (`docs/20` §9.3): solo con Estudios; solo al elegirlo, nunca por coincidir el nombre. */}
            {vinculo && vinculo === inicial.asignaturaId && !inicial.vinculoExiste ? (
              <div className="mb-3" data-borrador-vinculo="huerfano">
                <p className="text-xs mb-1" style={{ color: COLORS.text }}>Ya no existe en Estudios. Se guarda con su último nombre.</p>
                <BotonPequeno onClick={() => setVinculo(null)} data-borrador-desvincular="">Desvincular</BotonPequeno>
              </div>
            ) : (asignaturas.length > 0 || vinculo) && (
              <Field label="Vincular con…">
                <Select value={vinculo || ''} onChange={(e) => { setVinculo(e.target.value || null); setError(''); }} data-borrador-campo="vinculo">
                  <option value="">Nada (actividad independiente)</option>
                  {asignaturas.map((a) => <option key={a.id} value={a.id}>{`${a.nombre} · de Estudios`}</option>)}
                </Select>
                {vinculo && <span className="block text-[11px] mt-1" style={{ color: COLORS.textMuted }}>El nombre lo pone Estudios: al cambiarlo allí, cambia aquí.</span>}
              </Field>
            )}
            <Field label="Repetición">
              <Select value={repeticion} onChange={(e) => setRepeticion(e.target.value)} data-borrador-campo="repeticion">
                <option value="siempre">Cada semana</option>
                <option value="alternas">Cada dos semanas</option>
              </Select>
            </Field>
            {repeticion === 'alternas' && (
              <Field label="¿Qué semana empieza?">
                <Select value={empieza} onChange={(e) => setEmpieza(e.target.value)}>
                  <option value="esta">Esta semana</option>
                  <option value="siguiente">La que viene</option>
                </Select>
                <span className="block text-[11px] mt-1" style={{ color: COLORS.textMuted }}>
                  {empieza === 'esta' ? 'Toca esta semana, no la siguiente, y así cada dos semanas.' : 'Toca la semana que viene, no esta, y así cada dos semanas.'}
                </span>
              </Field>
            )}
          </div>
        )}

        {error && <p role="alert" className="text-xs mb-2" style={{ color: COLORS.negative }}>{error}</p>}

        <div className="flex gap-2">
          <PrimaryButton accent={accent} onClick={guardar}>{esNueva ? 'Añadir' : 'Aplicar'}</PrimaryButton>
          <div style={{ width: 110, flexShrink: 0 }}><GhostBtn onClick={onCancelar}>Cancelar</GhostBtn></div>
        </div>
        <p className="text-[11px] mt-2" style={{ color: COLORS.textMuted }}>Queda en el borrador: tu agenda no cambia hasta que guardes.</p>

        {!esNueva && onEliminar && (
          <div className="mt-3 pt-3" style={{ borderTop: `1px solid ${COLORS.border}` }}>
            {!borrar && onDuplicar && (
              <button type="button" onClick={() => { const r = onDuplicar(); if (r && r.error) setError(r.error); }}
                className="text-xs font-semibold toque-44 mr-4" style={{ color: accent }} data-borrador-duplicar="">
                Duplicar en este día
              </button>
            )}
            {!borrar ? (
              <button type="button" onClick={() => setBorrar(true)} className="text-xs font-semibold toque-44" style={{ color: COLORS.negative }}>
                Quitar esta actividad de este día
              </button>
            ) : (
              <div className="flex items-center gap-3">
                <button type="button" onClick={onEliminar} className="text-xs font-semibold toque-44" style={{ color: COLORS.negative }} data-borrador-quitar="">Sí, quitarla</button>
                <button type="button" onClick={() => setBorrar(false)} className="text-xs font-semibold toque-44" style={{ color: COLORS.textMuted }}>Cancelar</button>
              </div>
            )}
          </div>
        )}
      </div>
    </Card>
  );
}

/* ── EL MENÚ DE UN DÍA: copiar y vaciar (`docs/20` §11.2) ─────────────────────────────────────────────────────────── */

function MenuDia({ dia, accent, onCopiar, onVaciar, onCerrar }) {
  const otros = DIAS_SEMANA.filter((d) => d.dia !== dia.dia);
  const [destino, setDestino] = useState(otros[0] ? otros[0].dia : 1);
  const [pregunta, setPregunta] = useState(null); // { tipo: 'sustituir', existentes } | { tipo: 'vaciar' }
  const [error, setError] = useState('');
  const n = dia.clases.length;
  const copiar = (sustituir) => {
    const r = onCopiar(dia, Number(destino), sustituir);
    if (r && r.existentes && !sustituir) { setPregunta({ tipo: 'sustituir', existentes: r.existentes }); return; }
    if (r && r.error) { setError(r.error); return; }
    onCerrar();
  };
  return (
    <Card style={{ border: `1px solid ${COLORS.border}` }}>
      <div data-borrador-menu-dia={dia.clave}>
        <p className="text-xs font-semibold mb-2" style={{ color: COLORS.text }}>{dia.nombre}</p>
        {n === 0 ? (
          <p className="text-xs mb-2" style={{ color: COLORS.textMuted }}>Este día no tiene actividades.</p>
        ) : pregunta && pregunta.tipo === 'sustituir' ? (
          <div className="mb-2">
            <p className="text-xs mb-2" style={{ color: COLORS.text }}>
              {`Ese día ya tiene ${pregunta.existentes} ${pregunta.existentes === 1 ? 'actividad' : 'actividades'}.`}
            </p>
            <div className="flex gap-2">
              <BotonPequeno onClick={() => copiar(true)} data-borrador-sustituir="">Sustituir lo que hay</BotonPequeno>
              <BotonPequeno onClick={() => setPregunta(null)}>Cancelar</BotonPequeno>
            </div>
          </div>
        ) : pregunta && pregunta.tipo === 'vaciar' ? (
          <div className="mb-2">
            <p className="text-xs mb-2" style={{ color: COLORS.text }}>
              {`Este día tiene ${n} ${n === 1 ? 'actividad' : 'actividades'}. ¿${n === 1 ? 'La quitas' : 'Las quitas'} de este horario?`}
            </p>
            <div className="flex gap-2">
              <BotonPequeno tono="negativo" onClick={() => { onVaciar(dia); onCerrar(); }} data-borrador-vaciar-si="">Quitar</BotonPequeno>
              <BotonPequeno onClick={() => setPregunta(null)}>Cancelar</BotonPequeno>
            </div>
          </div>
        ) : (
          <>
            <Field label="Copiar este día a…">
              <Select value={destino} onChange={(e) => { setDestino(e.target.value); setError(''); }} data-borrador-copiar-destino="">
                {otros.map((d) => <option key={d.dia} value={d.dia}>{d.label}</option>)}
              </Select>
            </Field>
            <div className="flex flex-wrap gap-2 mb-1">
              <BotonPequeno onClick={() => copiar(false)} data-borrador-copiar="">Copiar</BotonPequeno>
              <BotonPequeno tono="negativo" onClick={() => setPregunta({ tipo: 'vaciar' })} data-borrador-vaciar="">Vaciar este día</BotonPequeno>
            </div>
          </>
        )}
        {error && <p role="alert" className="text-xs mt-1" style={{ color: COLORS.negative }}>{error}</p>}
        <button type="button" onClick={onCerrar} className="text-xs font-semibold mt-1 toque-44" style={{ color: accent }}>Cerrar</button>
      </div>
    </Card>
  );
}

/* ── TEMPORADAS HORARIAS (D-I9) ─────────────────────────────────────────────────────────────────────────────────────
   Ver: qué temporada se pinta aquí (no cambia nada). Se usa: la que usa la agenda, automática por la fecha o elegida a
   mano; cambiarla es un cambio del borrador, que llega a la agenda al guardar (N-1 incluido). */
function PanelTemporadas({ temporadas, vista, hoy, accent, onVer, onElegir }) {
  const chip = (activo) => ({
    background: activo ? hexToRgba(accent, 0.18) : COLORS.surface2,
    border: `1px solid ${activo ? accent : COLORS.border}`, color: COLORS.text,
  });
  return (
    <Card>
      <div data-borrador-temporadas={temporadas.manual || 'auto'}>
        <p className="text-sm font-semibold" style={{ color: COLORS.text }}>{TEXTOS_TEMPORADAS.titulo}</p>
        <p className="text-xs mb-2" style={{ color: COLORS.textMuted }}>{TEXTOS_TEMPORADAS.ayuda}</p>
        <span className="block text-xs mb-1 font-medium" style={{ color: COLORS.textMuted }}>Ver en el editor</span>
        <div className="flex flex-wrap gap-1.5 mb-3">
          {temporadas.lista.map((t) => (
            <button key={t.id} type="button" onClick={() => onVer(t.id)} aria-pressed={vista && vista.id === t.id}
              data-borrador-temporada-ver={t.id} className="px-2.5 py-1.5 rounded-full text-xs font-semibold toque-44" style={chip(vista && vista.id === t.id)}>
              {t.nombre}
            </button>
          ))}
        </div>
        <span className="block text-xs mb-1 font-medium" style={{ color: COLORS.textMuted }}>La que usa tu agenda</span>
        <div className="flex flex-wrap gap-1.5">
          <button type="button" onClick={() => onElegir('')} aria-pressed={!temporadas.manual} data-borrador-temporada-usar=""
            className="px-2.5 py-1.5 rounded-full text-xs font-semibold toque-44" style={chip(!temporadas.manual)}>
            {TEXTOS_TEMPORADAS.automatica}
          </button>
          {temporadas.lista.map((t) => (
            <button key={t.id} type="button" onClick={() => onElegir(t.id)} aria-pressed={temporadas.manual === t.id}
              data-borrador-temporada-usar={t.id} className="px-2.5 py-1.5 rounded-full text-xs font-semibold toque-44" style={chip(temporadas.manual === t.id)}>
              {t.nombre}
            </button>
          ))}
        </div>
        {hoy && (
          <p className="text-xs mt-2" style={{ color: COLORS.text }} data-borrador-temporada-hoy={hoy.id}>
            {`${TEXTOS_TEMPORADAS.ahora(hoy.nombre)} (${hoy.manual ? TEXTOS_TEMPORADAS.manual.toLowerCase() : 'por la fecha'}).`}
          </p>
        )}
      </div>
    </Card>
  );
}

/* ── LA SEMANA DEL BORRADOR ───────────────────────────────────────────────────────────────────────────────────────── */

/* Una actividad del borrador: tocarla abre su hoja; su asa ⋮⋮ la mueve y su borde de abajo cambia la duración
   (F4-5, `useArrastrarEnVertical`). Mientras se arrastra, la hora nueva se escribe en el DOM, no en un estado de React. */
function ClaseDelBorrador({ clase: c, accent, onAbrir, onArrastre }) {
  const zona = useRef(null);
  const hora = useRef(null);
  const original = `${c.inicio}–${c.fin}`;
  /* Se cambia el valor del MISMO nodo de texto que pinta React (no `textContent`, que lo sustituiría y React seguiría
     actualizando uno que ya no está en la pantalla). */
  const escribirHora = (t) => { const n = hora.current && hora.current.firstChild; if (n && n.nodeType === 3) n.nodeValue = t; };
  const escribir = (modo) => (dy) => {
    const h = horasTrasArrastre({ inicio: c.inicio, fin: c.fin, dy, modo });
    escribirHora(h ? `${h.inicio}–${h.fin}` : original);
  };
  const soltar = (modo) => (dy, cancelado) => {
    escribirHora(original);
    if (cancelado) return;
    const h = horasTrasArrastre({ inicio: c.inicio, fin: c.fin, dy, modo });
    if (h && h.cambia) onArrastre(c, dy, modo);
  };
  const mover = useArrastrarEnVertical(zona, { mueve: true, alMover: escribir('mover'), alSoltar: soltar('mover') });
  const durar = useArrastrarEnVertical(zona, { mueve: false, alMover: escribir('duracion'), alSoltar: soltar('duracion') });
  const color = c.color || accent;
  return (
    <div ref={zona} className="relative rounded-lg" data-borrador-tarjeta={c.id}
      style={{ background: hexToRgba(color, 0.14), borderLeft: `3px solid ${color}` }}>
      <button type="button" onClick={onAbrir} data-borrador-clase={c.id}
        aria-label={`${c.nombre}, ${c.inicio} a ${c.fin}${c.coincide ? ', coincide con otra' : ''}. Editar`}
        className="w-full text-left px-2.5 py-2 pr-9 toque-44">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold truncate" style={{ color: COLORS.text }}>{c.nombre}</p>
          <p ref={hora} className="text-[11px] flex-shrink-0" style={{ color: COLORS.textMuted }} data-borrador-hora="">{original}</p>
        </div>
        {(c.aula || c.recurrencia?.clase === 'alternas') && (
          <p className="text-[10px] truncate" style={{ color: COLORS.textMuted }}>
            {[c.aula ? `Aula ${c.aula}` : '', c.recurrencia?.clase === 'alternas' ? 'Cada dos semanas' : ''].filter(Boolean).join(' · ')}
          </p>
        )}
        {c.coincide && (
          <p className="text-[10px] flex items-center gap-1 mt-0.5" style={{ color: COLORS.negative }}>
            <AlertTriangle size={10} aria-hidden="true" /> Coincide con otra actividad
          </p>
        )}
      </button>
      {/* Las asas son un añadido para el dedo (sin nombre ni foco): la hoja tiene las horas (EH F50/F61). */}
      <div aria-hidden="true" data-borrador-asa="mover" {...mover}
        className="absolute top-0 right-0 bottom-2 w-8 flex items-center justify-center cursor-grab"
        style={{ touchAction: 'none', color: COLORS.textMuted }}>
        <GripVertical size={14} />
      </div>
      <div aria-hidden="true" data-borrador-asa="duracion" {...durar}
        className="absolute left-0 right-0 bottom-0 h-2 cursor-ns-resize"
        style={{ touchAction: 'none' }} />
    </div>
  );
}

function DiaDelBorrador({ dia, accent, menuAbierto, menu, onMenu, onClase, onAnadir, onArrastre, libres = [], onAnadirEnFranja }) {
  return (
    <div data-borrador-dia={dia.clave}>
      <div className="flex items-center justify-between gap-2 mb-1">
        <button type="button" onClick={onMenu} aria-expanded={menuAbierto} aria-label={`Opciones de ${dia.nombre}`}
          className="inline-flex items-center gap-1 text-xs font-semibold toque-44" style={{ color: COLORS.textMuted }}>
          {dia.nombre} <MoreHorizontal size={13} aria-hidden="true" />
        </button>
        {dia.dia && (
          <button type="button" onClick={onAnadir} aria-label={`Añadir actividad el ${dia.nombre.toLowerCase()}`}
            className="inline-flex items-center gap-0.5 text-xs font-semibold toque-44" style={{ color: accent }}>
            <Plus size={13} aria-hidden="true" /> Añadir
          </button>
        )}
      </div>
      {menuAbierto && <div className="mb-2">{menu}</div>}
      {dia.clases.length === 0 ? (
        <p className="text-[11px] px-1" style={{ color: COLORS.textMuted }}>Sin actividades.</p>
      ) : (
        <div className="space-y-1">
          {dia.clases.map((c) => (
            <ClaseDelBorrador key={c.id} clase={c} accent={accent} onAbrir={() => onClase(c)} onArrastre={onArrastre} />
          ))}
        </div>
      )}
      {/* Crear rápido (`docs/20` §11.2): las franjas libres de este día; tocar una propone una actividad con sus horas. */}
      {dia.dia && libres.length > 0 && (
        <div className="flex flex-wrap items-center gap-1 mt-1" data-borrador-libres={dia.clave}>
          <span className="text-[10px]" style={{ color: COLORS.textMuted }}>Libre:</span>
          {libres.map((f) => (
            <button key={f.id} type="button" onClick={() => onAnadirEnFranja(f)} data-borrador-libre={f.id}
              aria-label={`Añadir actividad el ${dia.nombre.toLowerCase()} de ${f.inicio} a ${f.fin}${f.etiqueta ? ` (${f.etiqueta})` : ''}`}
              className="px-1.5 py-0.5 rounded-md text-[10px] font-semibold toque-44"
              style={{ color: accent, border: `1px dashed ${hexToRgba(accent, 0.5)}` }}>
              {f.etiqueta ? `${f.etiqueta} ${f.inicio}` : `${f.inicio}–${f.fin}`}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ── FRANJAS HORARIAS (`docs/20` §11.2: lista, editar, quitar, «Añadir franja» y «Generar franjas») ──────────── */

function PanelFranjas({ franjas, accent, onAnadir, onEditar, onQuitar, onGenerar, onCerrar }) {
  const [editando, setEditando] = useState(null); // { id, inicio, fin, etiqueta }
  const [quitar, setQuitar] = useState(null);
  const [error, setError] = useState('');
  const [gen, setGen] = useState({ desde: '08:00', hasta: '14:00', intervalo: 60, descanso: 0 });
  const [generando, setGenerando] = useState(false);
  const [pregunta, setPregunta] = useState(null);
  const conError = (r, alAcabar) => { if (r && r.error) { setError(r.error); return; } setError(''); if (alAcabar) alAcabar(); };
  const generar = (confirmado) => {
    const r = onGenerar({ ...gen, confirmado });
    if (r && r.error) { setError(r.error); return; }
    if (r && r.pregunta) { setPregunta(r.pregunta); return; }
    setError(''); setPregunta(null); setGenerando(false);
  };
  return (
    <Card style={{ border: `1px solid ${COLORS.border}` }}>
      <div data-borrador-franjas="">
        <SectionTitle sub="Guías para crear rápido: una actividad fuera de ellas se ve igual">Franjas horarias</SectionTitle>
        {franjas.length === 0 && <p className="text-xs mb-2" style={{ color: COLORS.textMuted }}>Este horario no tiene franjas.</p>}
        <div className="space-y-1 mb-2">
          {franjas.map((f) => (editando && editando.id === f.id ? (
            <div key={f.id} className="rounded-lg p-2" style={{ background: COLORS.surface2 }} data-borrador-franja-editar={f.id}>
              {(f.conHora || f.descanso) && (
                <div className="grid grid-cols-2 gap-2">
                  <Field label="Empieza"><TextInput type="time" value={editando.inicio} onChange={(e) => { setEditando({ ...editando, inicio: e.target.value }); setError(''); }} data-borrador-franja-campo="inicio" /></Field>
                  <Field label="Termina"><TextInput type="time" value={editando.fin} onChange={(e) => { setEditando({ ...editando, fin: e.target.value }); setError(''); }} data-borrador-franja-campo="fin" /></Field>
                </div>
              )}
              <Field label="Nombre (opcional)"><TextInput value={editando.etiqueta} onChange={(e) => setEditando({ ...editando, etiqueta: e.target.value })} placeholder="Recreo" data-borrador-franja-campo="etiqueta" /></Field>
              <div className="flex flex-wrap gap-2">
                <BotonPequeno onClick={() => conError(onEditar(f.id, f.conHora || f.descanso ? { inicio: editando.inicio, fin: editando.fin, etiqueta: editando.etiqueta } : { etiqueta: editando.etiqueta }), () => setEditando(null))} data-borrador-franja-aplicar="">Aplicar</BotonPequeno>
                <BotonPequeno onClick={() => { setEditando(null); setError(''); }}>Cancelar</BotonPequeno>
              </div>
            </div>
          ) : quitar === f.id ? (
            <div key={f.id} className="rounded-lg p-2" style={{ background: COLORS.surface2 }}>
              <p className="text-xs mb-2" style={{ color: COLORS.text }}>
                {f.actividades > 0
                  ? `${f.actividades} ${f.actividades === 1 ? 'actividad cae' : 'actividades caen'} en esta franja. No se borran ni se mueven: conservan su hora.`
                  : '¿Quitas esta franja?'}
              </p>
              <div className="flex gap-2">
                <BotonPequeno tono="negativo" onClick={() => conError(onQuitar(f.id), () => setQuitar(null))} data-borrador-franja-quitar-si="">Quitar la franja</BotonPequeno>
                <BotonPequeno onClick={() => setQuitar(null)}>Cancelar</BotonPequeno>
              </div>
            </div>
          ) : (
            <div key={f.id} className="flex items-center gap-2 rounded-lg px-2.5 py-1.5" style={{ background: COLORS.surface2 }} data-borrador-franja-fila={f.id}>
              <span className="text-xs font-semibold" style={{ color: COLORS.text }}>{f.conHora || f.descanso ? `${f.inicio}–${f.fin}` : '—'}</span>
              {f.etiqueta && <span className="text-xs" style={{ color: COLORS.textMuted }} data-borrador-franja-etiqueta={f.descanso ? 'descanso' : ''}>{f.etiqueta}</span>}
              {f.alcance && <span className="text-[11px]" style={{ color: COLORS.textMuted }} data-borrador-franja-alcance={f.dias.join(',')}>{f.alcance}</span>}
              <span className="text-[11px] ml-auto" style={{ color: COLORS.textMuted }}>{f.conHora || f.descanso ? `${f.minutos} min` : ''}</span>
              <BotonPequeno onClick={() => { setQuitar(null); setError(''); setEditando({ id: f.id, inicio: f.inicio, fin: f.fin, etiqueta: f.etiqueta }); }} aria-label={`Editar la franja ${f.etiqueta || `${f.inicio}–${f.fin}`}`}>Editar</BotonPequeno>
              <BotonPequeno tono="negativo" onClick={() => { setEditando(null); setQuitar(f.id); }} aria-label={`Quitar la franja ${f.etiqueta || `${f.inicio}–${f.fin}`}`}>Quitar</BotonPequeno>
            </div>
          )))}
        </div>
        <div className="flex flex-wrap gap-2 mb-2">
          <BotonPequeno onClick={() => conError(onAnadir())} data-borrador-franja-anadir="">Añadir franja</BotonPequeno>
          <BotonPequeno onClick={() => { setGenerando((x) => !x); setPregunta(null); setError(''); }} aria-expanded={generando} data-borrador-franjas-generar="">Generar franjas</BotonPequeno>
        </div>
        {generando && (
          <div className="rounded-lg p-2 mb-2" style={{ background: COLORS.surface2 }} data-borrador-generar="">
            <p className="text-[11px] mb-2" style={{ color: COLORS.textMuted }}>Crea de golpe todas las franjas del día. Sustituye las que hay; las actividades no se mueven.</p>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Desde"><TextInput type="time" value={gen.desde} onChange={(e) => { setGen({ ...gen, desde: e.target.value }); setPregunta(null); setError(''); }} data-borrador-generar-campo="desde" /></Field>
              <Field label="Hasta"><TextInput type="time" value={gen.hasta} onChange={(e) => { setGen({ ...gen, hasta: e.target.value }); setPregunta(null); setError(''); }} data-borrador-generar-campo="hasta" /></Field>
            </div>
            <Field label="Cada">
              <Select value={gen.intervalo} onChange={(e) => { setGen({ ...gen, intervalo: Number(e.target.value) }); setPregunta(null); }} data-borrador-generar-campo="intervalo">
                {INTERVALOS.map((n) => <option key={n} value={n}>{n} minutos</option>)}
              </Select>
            </Field>
            <Field label="Descanso entre franjas">
              <Select value={gen.descanso} onChange={(e) => { setGen({ ...gen, descanso: Number(e.target.value) }); setPregunta(null); }}>
                {[0, 5, 10, 15, 20].map((n) => <option key={n} value={n}>{n === 0 ? 'Sin descanso' : `${n} minutos`}</option>)}
              </Select>
            </Field>
            {pregunta ? (
              <div data-borrador-generar-pregunta="">
                <p className="text-xs mb-2" style={{ color: COLORS.text }}>
                  {`${pregunta.huerfanos} ${pregunta.huerfanos === 1 ? 'actividad se quedaría' : 'actividades se quedarían'} fuera de las franjas nuevas. No se borran ni se mueven: conservan su hora.`}
                </p>
                <div className="flex gap-2">
                  <BotonPequeno onClick={() => generar(true)} data-borrador-generar-si="">Generarlas igualmente</BotonPequeno>
                  <BotonPequeno onClick={() => setPregunta(null)}>Cancelar</BotonPequeno>
                </div>
              </div>
            ) : (
              <BotonPequeno onClick={() => generar(false)} data-borrador-generar-aplicar="">Crear las franjas</BotonPequeno>
            )}
          </div>
        )}
        {error && <p role="alert" className="text-xs mb-2" style={{ color: COLORS.negative }}>{error}</p>}
        <p className="text-[11px] mb-1" style={{ color: COLORS.textMuted }}>Queda en el borrador: tu agenda no cambia hasta que guardes.</p>
        <button type="button" onClick={onCerrar} className="text-xs font-semibold toque-44" style={{ color: accent }} data-borrador-franjas-cerrar="">Cerrar</button>
      </div>
    </Card>
  );
}

/* ── REVISAR Y GUARDAR (`docs/20` §11.3) ──────────────────────────────────────────────────────────────────────────── */

function Revisar({ nombre, plan, base, sustituir, accent, guardando, aviso, onGuardar, onSeguir, onSustituir, onDescartar }) {
  const lineas = plan && plan.diferencias ? plan.diferencias.lineas : [];
  const problemas = useMemo(() => {
    if (!plan || !plan.aplicado) return [];
    const v = validarEstructura(plan.estado, plan.despues && plan.despues.horario ? plan.despues.horario.id : null);
    const vistos = new Set();
    return v.problemas.filter((p) => p.tipo !== 'bloque_en_conflicto' && !vistos.has(p.tipo) && vistos.add(p.tipo));
  }, [plan]);
  const cambioMientras = plan && plan.motivo === 'cambio_mientras';
  const loQueCambio = cambioMientras && plan.antes ? diferenciasEntreContenidos(base, plan.antes).lineas : [];
  const puede = Boolean(plan && plan.aplicado) && !guardando;
  return (
    <div className="space-y-3" data-borrador-revisar="">
      <SectionTitle sub="Esto es lo que va a cambiar en tu agenda:">{`Revisar cambios · ${nombre}`}</SectionTitle>
      {cambioMientras ? (
        <Card>
          <p className="text-sm font-semibold" style={{ color: COLORS.text }} data-borrador-cambio-mientras="">Este horario ha cambiado desde que empezaste el borrador.</p>
          {loQueCambio.length > 0 && (
            <div className="mt-2">
              <p className="text-xs mb-1" style={{ color: COLORS.textMuted }}>Lo que cambió mientras tanto:</p>
              {loQueCambio.map((l, i) => <p key={i} className="text-xs" style={{ color: COLORS.text }}>{l}</p>)}
            </div>
          )}
          <p className="text-[11px] mt-2" style={{ color: COLORS.textMuted }}>«Sustituir por lo mío» deja este horario como está en tu borrador.</p>
          <div className="flex flex-wrap gap-2 mt-2">
            <BotonPequeno onClick={onSustituir} data-borrador-sustituir-mio="">Sustituir por lo mío</BotonPequeno>
            <BotonPequeno tono="negativo" onClick={onDescartar} data-borrador-descartar="">Descartar mi borrador</BotonPequeno>
          </div>
        </Card>
      ) : (
        <Card>
          {lineas.length === 0 ? (
            <p className="text-sm" style={{ color: COLORS.textMuted }}>{plan && plan.texto ? plan.texto : 'No hay cambios que guardar.'}</p>
          ) : (
            <div data-borrador-lineas="">
              {lineas.map((l, i) => <p key={i} className="text-xs py-0.5" style={{ color: COLORS.text }}>{l}</p>)}
            </div>
          )}
          {sustituir && <p className="text-[11px] mt-2" style={{ color: COLORS.textMuted }}>Se sustituye lo que cambió mientras tanto por lo de tu borrador.</p>}
        </Card>
      )}
      {plan && plan.motivo === 'coincide' && (
        <div role="alert" data-borrador-coincide="" className="rounded-xl px-3 py-2 text-xs"
          style={{ background: hexToRgba(COLORS.negative, 0.08), border: `1px solid ${hexToRgba(COLORS.negative, 0.3)}`, color: COLORS.text }}>
          <p className="font-semibold mb-1">No se puede guardar todavía: algo coincidiría.</p>
          <p style={{ whiteSpace: 'pre-line' }}>{plan.mensaje}</p>
        </div>
      )}
      {plan && plan.motivo === 'horas' && <Aviso aviso={{ tipo: 'error', texto: plan.texto }} />}
      {plan && plan.aplicado && (
        <p className="text-xs flex items-center gap-1" style={{ color: COLORS.positive }} data-borrador-sin-coincidencias="">
          <Check size={13} aria-hidden="true" /> No coincide con nada
        </p>
      )}
      {problemas.length > 0 && (
        <Card>
          <p className="text-xs font-semibold mb-1" style={{ color: COLORS.text }}>Revisa esto (no impide guardar):</p>
          {problemas.map((p, i) => <p key={i} className="text-xs" style={{ color: COLORS.textMuted }}>{describirProblema(p)}</p>)}
        </Card>
      )}
      <Aviso aviso={aviso} />
      <div className="space-y-2">
        <div data-borrador-guardar="">
          <PrimaryButton accent={accent} onClick={onGuardar} disabled={!puede} estado={guardando ? 'cargando' : undefined} textoCargando="Guardando…">
            Guardar en mi horario
          </PrimaryButton>
        </div>
        <GhostBtn onClick={onSeguir}>Seguir editando</GhostBtn>
      </div>
      <p className="text-[11px]" style={{ color: COLORS.textMuted }}>Antes de guardar se hace una copia de tu horario de ahora, que verás en sus versiones.</p>
    </div>
  );
}

/* ── LA PANTALLA ──────────────────────────────────────────────────────────────────────────────────────────────────── */

/**
 * @param {string}   horarioId
 * @param {object}   horarioTop   Lo de ahora (para abrir el borrador; al guardar se vuelve a leer con `leerEstado`).
 * @param {object}   historial    El escritor del historial de versiones (`crearEscritorDeVersiones`).
 * @param {function} leerEstado   () => { estado, alDia, soloLectura }: lo de AHORA.
 * @param {function} guardar      (estado, { asignaturasNuevas }) => Promise<{ ok, pendiente?, error? }>: el guardado protegido.
 * @param {function} onVolver     () => void: salir (ya preguntado si había cambios).
 * @param {function} onGuardado   ({ texto, resultado }) => void: tras guardar (o quedar pendiente).
 * @param {object}   avisoAlAbrir Opcional: lo que se acaba de hacer al abrirlo («Se ha creado «X», desactivado»).
 * @param {boolean}  importarAlAbrir Fase 5 · D-I2: se abre directamente en «Importar un horario» (el destino es este).
 * @param {boolean}  asistenteAlAbrir Fase 6: se abre directamente en el Asistente («Crear un horario» → «Con el Asistente»).
 */
export default function BorradorHorarioView({
  horarioId, horarioTop, historial, leerEstado, guardar, hoy, asignaturas = [], accent, onVolver, onGuardado, avisoAlAbrir = null,
  importarAlAbrir = false, asistenteAlAbrir = false,
}) {
  const [apertura] = useState(() => abrirBorrador(horarioTop, horarioId, { hoy }));
  const [borrador, setBorrador] = useState(apertura.ok ? apertura.borrador : null);
  const [hoja, setHoja] = useState(null);        // { bloqueId | null, inicial }
  const [menuDia, setMenuDia] = useState(null);  // clave del día con el menú abierto
  const [revisando, setRevisando] = useState(false);
  const [sustituir, setSustituir] = useState(false);
  const [salir, setSalir] = useState(false);
  const [aviso, setAviso] = useState(avisoAlAbrir && avisoAlAbrir.texto ? { tipo: 'hecho', texto: avisoAlAbrir.texto } : null);
  const [guardando, setGuardando] = useState(false);
  const [franjasAbiertas, setFranjasAbiertas] = useState(false);
  /* Fase 5 — importar en ESTE horario (D-I2). La importación preparada vive aquí, en memoria (D-I3): lo que no se
     añadió se conserva para corregirlo mientras el editor siga abierto. */
  const [importando, setImportando] = useState(Boolean(importarAlAbrir));
  const [importacion, setImportacion] = useState(null);
  /* Fase 6 — el Asistente y «Organizar» sobre ESTE borrador (`docs/23`). La conversación vive aquí, en memoria. */
  const [asistente, setAsistente] = useState(asistenteAlAbrir ? 'asistente' : null);
  const [conversacion, setConversacion] = useState(null);
  const montado = useRef(true);
  useEffect(() => { montado.current = true; return () => { montado.current = false; }; }, []);

  const todas = useMemo(() => [...asignaturas, ...(borrador ? borrador.asignaturasNuevas : [])], [asignaturas, borrador]);
  /* D-I9 — las temporadas del horario: cuál se está VIENDO aquí (por defecto, la que toca hoy) y cuál usa la agenda. */
  const temporadas = useMemo(() => temporadasDelBorrador(borrador), [borrador]);
  const [verTemporada, setVerTemporada] = useState(null);
  const horarioAhora = borrador ? normalizarHorarioTop(borrador.estado).horarios.find((h) => h.id === horarioId) : null;
  const temporadaHoy = horarioAhora ? temporadaDeFecha(horarioAhora, hoy) : null;
  const vista = temporadas.lista.find((t) => t.id === verTemporada) || (temporadaHoy && temporadas.lista.find((t) => t.id === temporadaHoy.id)) || null;
  const semana = useMemo(() => semanaDelBorrador(borrador, { asignaturas, temporadaId: vista ? vista.id : null }), [borrador, asignaturas, vista]);
  const franjas = useMemo(() => franjasDelBorrador(borrador, { temporadaId: vista ? vista.id : null }), [borrador, vista]);
  const diferencias = useMemo(() => diferenciasDelBorrador(borrador, { asignaturas }), [borrador, asignaturas]);
  /* C-98 — la cuadrícula de la semana (la temporada que se mira) y el tema de ESTE horario. */
  const cuadricula = useMemo(() => piezasDelBorrador(semana, franjas), [semana, franjas]);
  const tema = temaDelBorrador(borrador);
  const hayCambios = hayCambiosEnBorrador(borrador);
  const horario = borrador ? normalizarHorarioTop(borrador.estado).horarios.find((h) => h.id === horarioId) : null;

  /* Cerrar la pestaña o recargar con cambios sin guardar: el navegador pregunta (el borrador solo vive en memoria). */
  useEffect(() => {
    if (!hayCambios || typeof window === 'undefined') return undefined;
    const avisar = (e) => { e.preventDefault(); e.returnValue = ''; return ''; };
    window.addEventListener('beforeunload', avisar);
    return () => window.removeEventListener('beforeunload', avisar);
  }, [hayCambios]);

  const volver = (
    <button type="button" onClick={() => { if (hayCambios && !guardando) setSalir(true); else onVolver(); }}
      className="back-bar inline-flex items-center gap-1.5 pl-2.5 pr-3.5 py-1.5 rounded-full text-sm font-semibold toque-44 active:opacity-60"
      style={{ color: COLORS.textMuted, background: hexToRgba(COLORS.border, 0.35) }}
      aria-label="Volver a Mis horarios" data-borrador-volver="">
      <ArrowLeft size={15} aria-hidden="true" /> Mis horarios
    </button>
  );

  if (!borrador || !horario) {
    return (
      <div className="space-y-3" data-borrador="no">
        {volver}
        <Card><p className="text-sm" style={{ color: COLORS.textMuted }}>{apertura.texto || 'Este horario ya no se puede editar.'}</p></Card>
      </div>
    );
  }

  const aplicar = (op) => {
    const r = aplicarEnBorrador(borrador, op);
    if (r.aplicado) { setBorrador(r.borrador); setAviso(null); }
    return r;
  };

  const abrirNueva = (dia, horas = null) => {
    const d = semana.dias.find((x) => x.dia === dia);
    const h = horas || horasPropuestas(horario, d ? d.clases : []);
    setMenuDia(null);
    setHoja({ bloqueId: null, inicial: { nombre: '', dias: dia ? [dia] : [], ...h, color: '', aula: '', profesor: '', material: '', notas: '', repeticion: 'siempre', empieza: 'esta' } });
  };
  const abrirClase = (c) => {
    const dia = semana.dias.find((d) => d.clases.some((x) => x.id === c.id));
    const alternas = c.recurrencia && c.recurrencia.clase === 'alternas';
    setMenuDia(null);
    setHoja({
      bloqueId: c.id,
      inicial: {
        nombre: c.nombre, dias: dia && dia.dia ? [dia.dia] : [],
        inicio: c.horasPrincipal ? c.horasPrincipal.inicio : c.inicio, fin: c.horasPrincipal ? c.horasPrincipal.fin : c.fin,
        horasTemporada: c.horasTemporada || {}, color: c.color || '',
        aula: c.aula || '', profesor: c.profesor || '', material: (c.material || []).join(', '), notas: c.notas || '',
        asignaturaId: c.asignaturaId || null, vinculoExiste: Boolean(c.vinculoExiste),
        repeticion: alternas ? 'alternas' : 'siempre',
        empieza: alternas && c.recurrencia.ancla && !tocaEsaSemana(c.recurrencia, hoy) ? 'siguiente' : 'esta',
      },
    });
  };

  const guardarHoja = (datos) => {
    const r = aplicar((s) => guardarHojaEnBorrador(s, { horarioId, bloqueId: hoja.bloqueId, ...datos, asignaturas: todas, hoy }));
    if (r.error) return { error: r.error };
    setHoja(null);
    return r;
  };

  /* ── El Asistente y «Organizar» (Fase 6) ── */
  if (asistente) {
    return (
      <AsistenteHorarioView key={asistente} modo={asistente} destino={horario.nombre || 'Horario'} borrador={borrador}
        leerEstado={leerEstado} hoy={hoy} asignaturas={asignaturas} accent={accent}
        conversacion={asistente === 'asistente' ? conversacion : null}
        onSalir={(c) => { if (asistente === 'asistente') setConversacion(c); setAsistente(null); }}
        onAnadir={({ borrador: b, texto, conversacion: c }) => {
          setBorrador(b); setConversacion(c); setAsistente(null);
          setAviso({ tipo: 'hecho', texto });
        }}
        onDeshacer={() => { const r = deshacerEnBorrador(borrador); if (r.aplicado) setBorrador(r.borrador); return Boolean(r.aplicado); }} />
    );
  }

  /* ── Importar (Fase 5) ── */
  if (importando) {
    return (
      <ImportarHorarioView destino={horario.nombre || 'Horario'} borrador={borrador} leerEstado={leerEstado} hoy={hoy}
        asignaturas={asignaturas} accent={accent} preparada={importacion}
        onSalir={(p) => { setImportacion(p && p.filas && p.filas.length ? p : null); setImportando(false); }}
        onIncorporar={({ borrador: b, preparada, incorporadas, destino: d }) => {
          setBorrador(b); setImportacion(preparada); setImportando(false);
          const n = incorporadas.length;
          /* D-I9, D-I10, D-I11 — lo que cambió del horario además de las actividades, en palabras. */
          const extra = [
            d && d.nombre ? `nombre «${d.nombre}»` : '',
            d && d.grupo ? `grupo ${d.grupo}` : '',
            d && d.temporadas ? `temporadas ${d.temporadas.join(' y ')}` : '',
            d && d.descansos ? `${d.descansos} ${d.descansos === 1 ? 'descanso' : 'descansos'}` : '',
            d && d.tema ? `tema ${d.tema}` : '',
          ].filter(Boolean);
          setAviso({ tipo: 'hecho', texto: `${n === 1 ? 'Añadida 1 actividad' : `Añadidas ${n} actividades`} al borrador${extra.length ? ` (y ${extra.join(', ')})` : ''}. «Deshacer» ${n === 1 ? 'la quita' : 'las quita todas'}.${preparada ? ' Lo que falta sigue en «Importar».' : ''}` });
        }} />
    );
  }

  /* ── Revisar ── */
  if (revisando) {
    const ahora = leerEstado();
    const plan = confirmarBorradorEnEstado(ahora.estado, borrador, { hoy, asignaturas, sustituir });
    const guardarYa = () => {
      if (guardando) return;
      setGuardando(true);
      setAviso({ tipo: 'guardando', texto: 'Guardando una copia de tu horario actual…' });
      confirmarBorrador({ escritor: historial, leerEstado, guardar, borrador, hoy, asignaturas, sustituir })
        .then((r) => {
          if (!montado.current) return;
          if (r.resultado === 'guardado' || r.resultado === 'pendiente') { onGuardado({ texto: r.texto, resultado: r.resultado }); return; }
          setAviso({ tipo: 'error', texto: r.texto });
        })
        .catch(() => { if (montado.current) setAviso({ tipo: 'error', texto: 'No se ha podido guardar. Tu borrador sigue intacto. Tu agenda no ha cambiado.' }); })
        .finally(() => { if (montado.current) setGuardando(false); });
    };
    return (
      <div className="space-y-3" data-borrador={horarioId}>
        <Revisar nombre={horario.nombre} plan={plan} base={borrador.base} sustituir={sustituir} accent={accent}
          guardando={guardando} aviso={aviso} onGuardar={guardarYa}
          onSeguir={() => { if (!guardando) { setRevisando(false); setAviso(null); } }}
          onSustituir={() => setSustituir(true)}
          onDescartar={() => {
            const r = abrirBorrador(ahora.estado, horarioId, { hoy });
            if (!r.ok) { onVolver(); return; }
            setBorrador(r.borrador); setSustituir(false); setRevisando(false); setAviso({ tipo: 'hecho', texto: 'Borrador descartado: ahora ves tu horario tal como está.' });
          }} />
      </div>
    );
  }

  /* ── El editor ── */
  return (
    <div className="space-y-3" data-borrador={horarioId}>
      <div className="flex items-center justify-between gap-2">
        {volver}
        <div className="flex gap-1">
          <button type="button" onClick={() => { const r = deshacerEnBorrador(borrador); if (r.aplicado) setBorrador(r.borrador); }}
            disabled={!puedeDeshacer(borrador)} aria-label="Deshacer en el borrador" data-borrador-deshacer=""
            className="p-2 rounded-full toque-44" style={{ color: COLORS.text, opacity: puedeDeshacer(borrador) ? 1 : 0.35 }}>
            <Undo2 size={17} aria-hidden="true" />
          </button>
          <button type="button" onClick={() => { const r = rehacerEnBorrador(borrador); if (r.aplicado) setBorrador(r.borrador); }}
            disabled={!puedeRehacer(borrador)} aria-label="Rehacer en el borrador" data-borrador-rehacer=""
            className="p-2 rounded-full toque-44" style={{ color: COLORS.text, opacity: puedeRehacer(borrador) ? 1 : 0.35 }}>
            <Redo2 size={17} aria-hidden="true" />
          </button>
        </div>
      </div>

      <SectionTitle>{`Borrador · ${horario.nombre || 'Horario'}`}</SectionTitle>
      <div className="rounded-xl px-3 py-2 text-xs" data-borrador-franja=""
        style={{ background: hexToRgba(COLORS.info, 0.1), border: `1px solid ${hexToRgba(COLORS.info, 0.3)}`, color: COLORS.text }}>
        Los cambios no se ven en tu agenda hasta que los guardes. Si sales sin guardar, se pierden.
      </div>

      {!hoja && (
        <div>
          <div className="flex items-center gap-3 rounded-xl px-3 py-2" style={{ background: COLORS.surface, border: `1px solid ${COLORS.border}` }}>
            <p className="text-xs flex-1" style={{ color: COLORS.textMuted }} data-borrador-cuenta={diferencias.total}>
              {hayCambios ? `${diferencias.total} ${diferencias.total === 1 ? 'cambio' : 'cambios'}` : 'Sin cambios'}
            </p>
            <div style={{ width: 170, flexShrink: 0 }} data-borrador-revisar-boton="">
              <PrimaryButton accent={accent} disabled={!hayCambios} onClick={() => { setMenuDia(null); setSalir(false); setAviso(null); setRevisando(true); }}>
                Revisar y guardar
              </PrimaryButton>
            </div>
          </div>
        </div>
      )}

      {salir && (
        <Card style={{ border: `1px solid ${COLORS.warning}` }}>
          <div data-borrador-salir="">
            <p className="text-sm font-semibold" style={{ color: COLORS.text }}>
              {`Tienes ${diferencias.total} ${diferencias.total === 1 ? 'cambio' : 'cambios'} sin guardar.`}
            </p>
            <p className="text-xs mt-1 mb-2" style={{ color: COLORS.textMuted }}>Si sales ahora, se pierden. Tu agenda sigue como estaba.</p>
            <div className="flex flex-wrap gap-2">
              <BotonPequeno tono="negativo" onClick={onVolver} data-borrador-salir-si="">Salir sin guardar</BotonPequeno>
              <BotonPequeno onClick={() => setSalir(false)}>Seguir editando</BotonPequeno>
            </div>
          </div>
        </Card>
      )}

      <Aviso aviso={aviso} />

      {hoja ? (
        <HojaActividad key={hoja.bloqueId || 'nueva'} inicial={hoja.inicial} esNueva={!hoja.bloqueId} estado={borrador.estado}
          asignaturas={todas} accent={accent} hoy={hoy} onGuardar={guardarHoja} onCancelar={() => setHoja(null)} temporadas={temporadas.lista}
          onEliminar={hoja.bloqueId ? () => { aplicar((s) => eliminarBloque(s, hoja.bloqueId)); setHoja(null); } : null}
          onDuplicar={hoja.bloqueId ? () => {
            const r = aplicar((s) => duplicarEnBorrador(s, { bloqueId: hoja.bloqueId, hoy }));
            if (r.error) return { error: r.error };
            const c = r.resultado && r.resultado.bloque;
            setHoja(null);
            if (c) setAviso({ tipo: 'hecho', texto: `Duplicada en el mismo día, de ${c.inicio} a ${c.fin}. Tócala para cambiarla.` });
            return r;
          } : null} />
      ) : (
        <>
          {temporadas.lista.length > 0 && (
            <PanelTemporadas temporadas={temporadas} vista={vista} hoy={temporadaHoy} accent={accent}
              onVer={(id) => setVerTemporada(id)}
              onElegir={(id) => aplicar((s) => elegirTemporadaEnBorrador(s, { horarioId, id }))} />
          )}
          <PrimaryButton accent={accent} icon={Plus} onClick={() => abrirNueva(null)}>Añadir actividad</PrimaryButton>
          {franjasAbiertas ? (
            <PanelFranjas franjas={franjas} accent={accent} onCerrar={() => setFranjasAbiertas(false)}
              onAnadir={() => aplicar((s) => anadirFranjaEnBorrador(s, { horarioId }))}
              onEditar={(filaId, datos) => aplicar((s) => editarFranjaEnBorrador(s, { horarioId, filaId, ...datos, temporadaId: vista ? vista.id : null }))}
              onQuitar={(filaId) => aplicar((s) => quitarFranjaEnBorrador(s, { horarioId, filaId }))}
              onGenerar={(datos) => {
                const r = aplicar((s) => generarFranjasEnBorrador(s, { horarioId, ...datos }));
                return r.error ? { error: r.error } : { pregunta: r.resultado && r.resultado.pregunta };
              }} />
          ) : (
            <button type="button" onClick={() => { setMenuDia(null); setFranjasAbiertas(true); }} data-borrador-franjas-abrir=""
              className="inline-flex items-center gap-1 text-xs font-semibold toque-44" style={{ color: accent }}>
              <Clock size={13} aria-hidden="true" /> {franjas.length ? `Franjas horarias (${franjas.length})` : 'Franjas horarias'}
            </button>
          )}
          <button type="button" onClick={() => { setMenuDia(null); setFranjasAbiertas(false); setImportando(true); }} data-borrador-importar=""
            className="inline-flex items-center gap-1 text-xs font-semibold toque-44 ml-4" style={{ color: accent }}>
            <FileUp size={13} aria-hidden="true" /> {importacion ? `Importar (${importacion.filas.length} sin añadir)` : 'Importar un horario'}
          </button>
          {/* Fase 6 — el Asistente (órdenes y preguntas) y «Organizar» (repartir horas en los huecos), sobre este borrador. */}
          <div className="flex flex-wrap gap-x-4">
            <button type="button" onClick={() => { setMenuDia(null); setFranjasAbiertas(false); setAsistente('asistente'); }} data-borrador-asistente=""
              className="inline-flex items-center gap-1 text-xs font-semibold toque-44" style={{ color: accent }}>
              <MessageCircle size={13} aria-hidden="true" /> Asistente
            </button>
            <button type="button" onClick={() => { setMenuDia(null); setFranjasAbiertas(false); setAsistente('organizar'); }} data-borrador-organizar=""
              className="inline-flex items-center gap-1 text-xs font-semibold toque-44" style={{ color: accent }}>
              <CalendarRange size={13} aria-hidden="true" /> Organizar
            </button>
          </div>
          {/* C-98 / C-99 — la semana en cuadrícula: días arriba, las horas reales a la izquierda, cada actividad en su sitio. Tocar
              una abre su hoja, como en la lista de abajo. El tema es de este horario (se guarda con «Revisar y guardar»). */}
          <Card style={{ padding: '0.75rem 0.6rem' }}>
            <div data-borrador-cuadricula={tema}>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2 px-1">
                <p className="text-sm font-semibold" style={{ color: COLORS.text }}>
                  {tituloDeHorarios([horario.nombre])}{vista ? <span className="font-normal text-xs" style={{ color: COLORS.textMuted }}>{` · ${vista.nombre}`}</span> : null}
                </p>
                <SelectorTemaCuadricula tema={tema} accent={accent}
                  onCambiar={(t) => aplicar((s) => elegirTemaEnBorrador(s, { horarioId, tema: t }))} />
              </div>
              <CuadriculaHorario piezas={cuadricula.piezas} descansos={cuadricula.descansos} tema={tema}
                onAbrir={(c) => abrirClase(c)} vacio="Todavía no hay actividades con hora." />
            </div>
          </Card>
          <p className="text-xs font-semibold px-1" style={{ color: COLORS.textMuted }}>Por días, para editar</p>
          <div className="space-y-4">
            {semana.dias.map((d) => (
              <DiaDelBorrador key={d.clave} dia={d} accent={accent} menuAbierto={menuDia === d.clave}
                onMenu={() => setMenuDia((x) => (x === d.clave ? null : d.clave))}
                onClase={abrirClase} onAnadir={() => abrirNueva(d.dia)}
                libres={franjasLibresDelDia(franjas, d.clases)}
                onAnadirEnFranja={(f) => abrirNueva(d.dia, { inicio: f.inicio, fin: f.fin })}
                onArrastre={(c, dy, modo) => aplicar((st) => arrastrarEnBorrador(st, { bloqueId: c.id, dy, modo, temporadaId: vista ? vista.id : null }))}
                menu={(
                  <MenuDia dia={d} accent={accent} onCerrar={() => setMenuDia(null)}
                    onCopiar={(dia, destino, sust) => {
                      const r = aplicar((s) => copiarDiaEnBorrador(s, { horarioId, origenColumnaId: dia.columnaId, diaDestino: destino, sustituir: sust, hoy }));
                      return r.error ? { error: r.error, existentes: r.resultado && r.resultado.existentes } : r;
                    }}
                    onVaciar={(dia) => aplicar((s) => vaciarDia(s, horarioId, dia.columnaId))} />
                )} />
            ))}
          </div>
        </>
      )}

    </div>
  );
}
