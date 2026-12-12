/* ===========================================================================
   🗂 HORARIOS · FASE 3 — «MIS HORARIOS» (`docs/20` §7)
   ===========================================================================

   Encargo de Josué del 2026-11-29: «Mis horarios» como apartado propio dentro de Organización, con TODOS los
   horarios (también los desactivados y los archivados), sus tres grupos con su recuento, sus cinco estados y «Editar»
   abriendo el editor de siempre. Nada más.

   🚨 **NO ES UN EDITOR NUEVO.** «Editar» pinta `HorarioView` (lo que `App.jsx` le pasa como `editor(id)`), el mismo
   que se abre desde «Horario», solo que entrando en la semana y en edición sobre ESE horario, aunque esté desactivado
   (C-92, decisión 4). Aquí no se escribe nada: cada cambio del editor sigue entrando por su `onCambiar`.

   🚨 **TODO SALE DE `estadosHorario.js`** (Paso 1): el estado, su rótulo, su icono, su frase, los grupos, los recuentos
   y las acciones. Esta pantalla no decide ninguno: así el rótulo de la tarjeta y la agenda no pueden discrepar.

   ⚠️ **Solo se pinta la acción que existe** (regla 8: ni controles decorativos ni «próximamente»). Del catálogo de
   `accionesDeEstado` funcionan **Editar** (paso 3) y, desde el paso 4, **Activar, Desactivar, Archivar, Recuperar y
   Duplicar** (`gestionHorarios.js`). Cambiar nombre y fechas, las versiones y Eliminar son de otros encargos: no salen
   hasta que hagan algo. Tampoco el `⋯` de la cabecera (Revisión, copias). Lo dice
   `ACCIONES_DISPONIBLES`, una sola lista, y cada acción sale solo si la pantalla tiene con qué hacerla (`editor` para
   Editar; `onCambiar` para las de gestión).

   🛡 **Las acciones de gestión no escriben aquí.** Se calcula el estado siguiente con `aplicarAccionDeGestion` (pura) y
   se entrega a `onCambiar`, que en `App.jsx` es el `snapshotAndSave({ horarioTop })` de siempre: el escritor protegido
   (DEP-35), con su paso de Deshacer. Si la acción no se puede hacer (no permitida en ese estado, o Activar coincidiría
   con algo, N-1), no se llama a `onCambiar`: no se escribe nada. Lo que conteste el guardado (solo lectura, pendiente,
   conflicto) se dice tal cual.

   🗂 **Paso 5 — «+ Crear un horario»** (`docs/20` §7.1 y §8.1: con una sola manera de crear, va directo a «Crear a
   mano»). Es el formulario de siempre de Horario (`CrearHorario`, exportado, sin cambiarlo) y la creación de siempre
   (`crearDesdePlantilla`, a través de `crearHorarioNuevo`), con el horario **desactivado** (C-92 punto 4). Se guarda
   por el mismo `onCambiar`; solo cuando el guardado ha llegado se abre el editor de siempre sobre él. Cancelar no
   escribe nada: el formulario vive en memoria. Si el guardado no llega o falla, se dice tal cual, sin «creado».

   ⚠️ La fecha llega de `App.jsx` (`hoy`, local): aquí nadie llama a `new Date()`.
   =========================================================================== */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ChevronRight, Pencil, Power, ArchiveRestore, MoreHorizontal, Plus, FileUp, MessageCircle } from 'lucide-react';
import { COLORS } from '../tokens';
import { hexToRgba, todayISO } from '../lib/helpers';
import { Card, SectionTitle, PrimaryButton, GhostBtn, Field, TextInput } from '../components/ui';
import { ChevronDespliegue } from '../components/motion';
import { Plegable } from '../components/layoutMotion';
import { normalizarHorarioTop } from '../lib/horario';
import { gruposDeMisHorarios, estadoDeHorario, accionesDeEstado, repartoDelMenu } from '../lib/estadosHorario';
import {
  ACCIONES_DE_GESTION, aplicarAccionDeGestion, textoDeHecho, crearHorarioNuevo, crearCopiaDeHorario, horariosParaCopiar,
  cambiarNombreYFechas, eliminarDesdeMisHorarios, impactoDeEliminar, fechaParaFormulario,
} from '../lib/gestionHorarios';
import { CrearHorario } from './HorarioView';
import { textoDeFalloAlGuardar } from '../lib/sincronizacion';
import { diaYMes } from '../lib/fechasFitness';
import VersionesHorarioView from './VersionesHorarioView';
import BorradorHorarioView from './BorradorHorarioView';

/* Las acciones del catálogo que ya hacen algo en esta pantalla. Cuando un encargo dé vida a otra, se añade aquí
   (y su prueba) y aparece sola donde `accionesDeEstado` la ponga. */
/* 🕰 Paso 8 — «Guardar una versión» y «Versiones anteriores» abren las versiones de ese horario (`VersionesHorarioView`). */
export const ACCIONES_DE_VERSIONES = Object.freeze(['guardar_version', 'versiones_anteriores']);
/* 🗂 Funciones finales (2026-11-30) — «Cambiar nombre y fechas» y «Eliminar» abren su panel dentro de la tarjeta (un
   formulario y una confirmación); se guardan por el `onCambiar` de siempre. */
export const ACCIONES_DE_EDICION = Object.freeze(['cambiar_nombre_y_fechas', 'eliminar']);
export const ACCIONES_DISPONIBLES = Object.freeze(['editar', ...ACCIONES_DE_GESTION, ...ACCIONES_DE_VERSIONES, ...ACCIONES_DE_EDICION]);

/** Las acciones que la tarjeta enseña para un estado: las de `accionesDeEstado` (principal y `⋯`), en ese orden,
 *  que ya existen (`disponibles`, por defecto todas las de `ACCIONES_DISPONIBLES`). Sin repetir ninguna. */
export function accionesVisibles(estadoId, { soloLectura = false, disponibles = ACCIONES_DISPONIBLES } = {}) {
  const acciones = accionesDeEstado(estadoId);
  if (!acciones || soloLectura) return [];
  const vistas = new Set();
  return [acciones.principal, ...acciones.menu]
    .filter((a) => a && ACCIONES_DISPONIBLES.includes(a.id) && disponibles.includes(a.id) && !vistas.has(a.id) && vistas.add(a.id));
}

/** La línea de la plaquita en Organización (`docs/20` §2.1: «2 activos»). Sin ninguno activo, `null`: la plaquita
 *  enseña su descripción de siempre (no se compone una frase que el diseño no escribe). */
export function lineaDeMisHorarios(horarioTop, hoy) {
  const g = gruposDeMisHorarios(horarioTop, hoy);
  return g && g.resumen ? g.resumen : null;
}

/* El color de cada estado es solo un refuerzo: la tarjeta lleva siempre su icono y su palabra (`docs/20` §1.5). Nada
   de rojos: ningún estado es una alarma (§1.7). */
const colorDeEstado = (id, accent) => ({
  activo: accent,
  activo_no_vigente: COLORS.info,
  activo_caducado: COLORS.warning,
  desactivado: COLORS.textMuted,
  archivado: COLORS.textMuted,
}[id] || COLORS.textMuted);

const clasesDe = (n) => (n === 0 ? 'Sin clases todavía' : n === 1 ? '1 clase' : `${n} clases`);

/* 🗂 Fase 6 · `docs/20` §8.1 — las maneras de crear un horario, con el mismo peso y «Crear a mano» primero. La pantalla
   solo existe con más de una (el Asistente y la importación viven en el borrador: sin él, se va directo a «Crear a mano»).
   Las tres empiezan igual (nombre y de qué es; nace desactivado) y abren el borrador del horario nuevo de una forma. */
export const MANERAS_DE_CREAR = Object.freeze([
  Object.freeze({ id: 'mano', titulo: 'Crear a mano', texto: 'Empiezas con el horario vacío y lo rellenas tú, día a día.', icono: Pencil }),
  Object.freeze({ id: 'asistente', titulo: 'Con el Asistente', texto: 'Le dices lo que quieres («Pon Inglés los lunes de 17 a 18») y te propone los cambios.', icono: MessageCircle }),
  Object.freeze({ id: 'importar', titulo: 'Importar', texto: 'Desde una foto, un PDF o una tabla pegada.', icono: FileUp }),
]);

function ElegirComoCrear({ accent, onElegir, onCancelar }) {
  return (
    <Card>
      <div data-mis-horarios-como-crear="">
        <p className="text-sm font-semibold mb-2" style={{ color: COLORS.text }}>¿Cómo quieres crearlo?</p>
        <div className="space-y-2">
          {MANERAS_DE_CREAR.map((m) => {
            const Icono = m.icono;
            return (
              <button key={m.id} type="button" onClick={() => onElegir(m.id)} data-mis-horarios-crear-como={m.id}
                className="w-full text-left rounded-xl px-3 py-3 toque-44 flex items-start gap-3"
                style={{ background: COLORS.surface2, border: `1px solid ${COLORS.border}` }}>
                <Icono size={18} aria-hidden="true" style={{ color: accent, flexShrink: 0, marginTop: 2 }} />
                <span className="flex-1 min-w-0">
                  <span className="block text-sm font-semibold" style={{ color: COLORS.text }}>{m.titulo}</span>
                  <span className="block text-xs mt-0.5" style={{ color: COLORS.textMuted }}>{m.texto}</span>
                </span>
              </button>
            );
          })}
        </div>
        <button type="button" onClick={onCancelar} className="text-xs font-semibold toque-44 mt-2" style={{ color: accent }}>Cancelar</button>
      </div>
    </Card>
  );
}

function EstadoHorario({ estado, accent }) {
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold flex-shrink-0" style={{ color: COLORS.text }}
      data-estado-horario={estado.id}>
      <span aria-hidden="true" className="text-sm leading-none" style={{ color: colorDeEstado(estado.id, accent) }}>{estado.icono}</span>
      {estado.rotulo}
    </span>
  );
}

const ICONO_PRINCIPAL = { editar: Pencil, activar: Power, recuperar: ArchiveRestore };

/* Un momento de la lista de coincidencias, en palabras (`docs/20` §10.1: «Inglés · Academia · martes de 10:00 a 11:00»).
   Lo semanal dice el día de la semana; lo de un día concreto, su fecha. */
function textoDeMomento(m) {
  const cuando = m.soloEseDia ? `el ${diaYMes(m.primeraFecha) || m.primeraFecha}` : `los ${m.dia}`;
  const lado = (x) => `${x.titulo}${x.horario ? ` (${x.horario})` : ''} de ${x.inicio} a ${x.fin}`;
  return `${cuando}: ${lado(m.propia)} coincide con ${lado(m.otra)}`;
}

const MAX_MOMENTOS = 6;

/* 🚨 Activar no se ha hecho: coincidiría con algo (N-1). Lo que pasa y la lista; las dos salidas de `docs/20` §10.3
   («Editar X», «Dejarlo desactivado»). NO hay «Activar igualmente» ni ninguna forma de saltarse el bloqueo. */
function CoincidenciasAlActivar({ nombre, comprobacion, onEditar, onDejar }) {
  const momentos = comprobacion.nuevas || [];
  return (
    <div className="mt-3 rounded-xl p-3" role="alert" data-mis-horarios-coincide=""
      style={{ background: hexToRgba(COLORS.warning, 0.1), border: `1px solid ${hexToRgba(COLORS.warning, 0.35)}` }}>
      <p className="text-xs font-semibold flex items-start gap-1.5" style={{ color: COLORS.text }}>
        <span aria-hidden="true" style={{ color: COLORS.warning }}>◌</span>
        <span>No se ha activado «{nombre}»: coincidiría con otras actividades.</span>
      </p>
      {(comprobacion.frases || []).map((f) => (
        <p key={f} className="text-xs mt-1" style={{ color: COLORS.text }}>{f}.</p>
      ))}
      <ul className="mt-1.5 space-y-0.5">
        {momentos.slice(0, MAX_MOMENTOS).map((m, i) => (
          <li key={i} className="text-xs" style={{ color: COLORS.textMuted }}>{textoDeMomento(m)}</li>
        ))}
      </ul>
      {momentos.length > MAX_MOMENTOS && (
        <p className="text-xs mt-0.5" style={{ color: COLORS.textMuted }}>{`Y ${momentos.length - MAX_MOMENTOS} más.`}</p>
      )}
      <p className="text-xs mt-1.5" style={{ color: COLORS.textMuted }}>Para activarlo, cambia esas actividades. No se ha cambiado nada.</p>
      <div className="flex flex-wrap gap-2 mt-2">
        {onEditar && (
          <button type="button" onClick={onEditar}
            className="rounded-xl px-3 py-2 text-xs font-semibold toque-44"
            style={{ background: COLORS.surface2, color: COLORS.text, border: `1px solid ${COLORS.border}` }}>
            {`Editar «${nombre}»`}
          </button>
        )}
        <button type="button" onClick={onDejar}
          className="rounded-xl px-3 py-2 text-xs font-semibold toque-44" style={{ color: COLORS.textMuted }}>
          Dejarlo desactivado
        </button>
      </div>
    </div>
  );
}

/* 🗂 Funciones finales — «Cambiar nombre y fechas» (`docs/20` §7.3). Las fechas son opcionales; en blanco, el horario
   vale siempre. Una fecha guardada que no existe («2026-13-40») no se puede enseñar en el campo de fecha: se dice y el
   campo sale vacío para elegir una de verdad. Lo que no se puede guardar (nombre vacío, fecha imposible, fin antes del
   inicio, o coincidiría con algo: N-1) se dice aquí, y no se cambia nada. */
function FormularioNombreYFechas({ horario, guardado, accent, onGuardar, onCancelar }) {
  const d0 = fechaParaFormulario(guardado && guardado.desde);
  const h0 = fechaParaFormulario(guardado && guardado.hasta);
  const [nombre, setNombre] = useState((guardado && guardado.nombre) || horario.nombre || '');
  const [desde, setDesde] = useState(d0.valor);
  const [hasta, setHasta] = useState(h0.valor);
  const [fallo, setFallo] = useState(null);
  const enviar = () => { const r = onGuardar({ nombre, desde, hasta }); setFallo(r && r.aplicado === false ? r : null); };
  const momentos = fallo && fallo.comprobacion ? [...(fallo.comprobacion.nuevas || []), ...(fallo.comprobacion.agravadas || [])] : [];
  return (
    <div className="mt-3 rounded-xl p-3" data-mis-horarios-nombre-fechas={horario.id} style={{ background: COLORS.surface2 }}>
      <Field label="Nombre">
        <TextInput value={nombre} onChange={(e) => { setNombre(e.target.value); setFallo(null); }} />
      </Field>
      <Field label="Empieza (opcional)">
        <TextInput type="date" value={desde} onChange={(e) => { setDesde(e.target.value); setFallo(null); }} />
      </Field>
      {d0.imposible && <p className="text-xs -mt-2 mb-3" style={{ color: COLORS.warning }}>{`La fecha de inicio guardada («${d0.imposible}») no existe: elige otra o déjala en blanco.`}</p>}
      <Field label="Termina (opcional)">
        <TextInput type="date" value={hasta} onChange={(e) => { setHasta(e.target.value); setFallo(null); }} />
      </Field>
      {h0.imposible && <p className="text-xs -mt-2 mb-3" style={{ color: COLORS.warning }}>{`La fecha de fin guardada («${h0.imposible}») no existe: elige otra o déjala en blanco.`}</p>}
      <p className="text-xs mb-3" style={{ color: COLORS.textMuted }}>Sin fechas, vale siempre. Las fechas deciden qué días sale en tu agenda.</p>
      {fallo && (
        <div role="alert" className="mb-3" data-mis-horarios-nombre-fechas-fallo={fallo.motivo}>
          <p className="text-xs font-semibold" style={{ color: COLORS.text }}>{fallo.texto}</p>
          {momentos.slice(0, MAX_MOMENTOS).map((m, i) => (
            <p key={i} className="text-xs" style={{ color: COLORS.textMuted }}>{textoDeMomento(m)}</p>
          ))}
          {momentos.length > MAX_MOMENTOS && <p className="text-xs" style={{ color: COLORS.textMuted }}>{`Y ${momentos.length - MAX_MOMENTOS} más.`}</p>}
          {fallo.motivo === 'coincide' && <p className="text-xs mt-1" style={{ color: COLORS.textMuted }}>Para guardarlo, cambia las fechas o revisa esas actividades. No se ha cambiado nada.</p>}
        </div>
      )}
      <div className="flex gap-2">
        <PrimaryButton accent={accent} onClick={enviar}>Guardar</PrimaryButton>
        <div style={{ width: 110, flexShrink: 0 }}><GhostBtn onClick={onCancelar}>Cancelar</GhostBtn></div>
      </div>
    </div>
  );
}

/* 🗂 Funciones finales — «Eliminar» (C-92 punto 2: permanente; la papelera sigue aplazada hasta E1-P). La frase es la
   del editor (`impactoEliminarHorario`): qué se va, que es permanente y qué se conserva. Cancelar no cambia nada. */
function ConfirmarEliminar({ horario, impacto, onEliminar, onCancelar }) {
  return (
    <div className="mt-3 rounded-xl p-3" role="alert" data-mis-horarios-eliminar={horario.id}
      style={{ background: COLORS.surface2, border: `1px solid ${COLORS.negative}` }}>
      <p className="text-sm font-semibold mb-1" style={{ color: COLORS.text }}>{`¿Eliminar «${horario.nombre}»?`}</p>
      {impacto && <p className="text-xs mb-1" style={{ color: COLORS.text }}>{impacto.texto}</p>}
      <p className="text-xs mb-1" style={{ color: COLORS.negative }}>{impacto ? impacto.aviso : 'Esta acción es permanente.'} No pasa por «Eliminados recientemente».</p>
      {impacto && <p className="text-xs mb-3" style={{ color: COLORS.textMuted }}>{impacto.seConserva}</p>}
      <div className="flex gap-2">
        <PrimaryButton accent={COLORS.negative} onClick={onEliminar}>Eliminar horario</PrimaryButton>
        <div style={{ width: 110, flexShrink: 0 }}><GhostBtn onClick={onCancelar}>Cancelar</GhostBtn></div>
      </div>
    </div>
  );
}

function TarjetaHorario({ horario, clases, accent, soloLectura, disponibles, onAccion, bloqueo, onCerrarBloqueo, panel = null, guardado = null, impacto = null, onCerrarPanel, onGuardarNombre, onEliminar }) {
  const { estado } = horario;
  const [menuAbierto, setMenuAbierto] = useState(false);
  // Un horario guardado sin id no se puede abrir ni cambiar (todo lo busca por id): no se le ofrece nada.
  const acciones = horario.id ? accionesVisibles(estado.id, { soloLectura, disponibles }) : [];
  /* C-100 — «Editar» siempre fuera del `⋯` (si no es la principal, a su lado); el resto, por grupos (`repartoDelMenu`). */
  const { principal, fuera, grupos } = repartoDelMenu(acciones);
  const hayMenu = grupos.length > 0;
  const IconoPrincipal = principal ? ICONO_PRINCIPAL[principal.id] : null;
  const puedeEditar = acciones.some((a) => a.id === 'editar');
  return (
    <Card>
      <div data-mis-horarios-tarjeta={horario.id || ''}>
        <div className="flex items-start gap-2">
          <p className="text-sm font-bold flex-1 min-w-0 break-words" style={{ color: COLORS.text, fontFamily: "'Manrope', sans-serif" }}>
            {horario.nombre}
          </p>
          <EstadoHorario estado={estado} accent={accent} />
        </div>
        <p className="text-xs mt-1" style={{ color: COLORS.textMuted }}>{clasesDe(clases)}</p>
        {estado.vigencia && <p className="text-xs mt-0.5" style={{ color: COLORS.textMuted }}>{estado.vigencia}</p>}
        <p className="text-xs mt-0.5" style={{ color: COLORS.textMuted }}>{estado.frase}</p>
        {principal && (
          <div className="flex items-center gap-2 mt-3">
            <button type="button" onClick={() => onAccion(principal.id, horario)}
              aria-label={`${principal.label} «${horario.nombre}»`} data-accion={principal.id}
              className="flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold toque-44"
              style={{ background: COLORS.surface2, color: COLORS.text, border: `1px solid ${COLORS.border}` }}>
              {IconoPrincipal && <IconoPrincipal size={14} aria-hidden="true" />} {principal.label}
            </button>
            {fuera.map((a) => (
              <button key={a.id} type="button" onClick={() => onAccion(a.id, horario)}
                aria-label={`${a.label} «${horario.nombre}»`} data-accion={a.id}
                className="flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold toque-44"
                style={{ background: COLORS.surface2, color: COLORS.text, border: `1px solid ${COLORS.border}` }}>
                {ICONO_PRINCIPAL[a.id] && React.createElement(ICONO_PRINCIPAL[a.id], { size: 14, 'aria-hidden': 'true' })} {a.label}
              </button>
            ))}
            {hayMenu && (
              <button type="button" onClick={() => setMenuAbierto((v) => !v)} aria-expanded={menuAbierto}
                aria-label={`Más acciones de «${horario.nombre}»`}
                className="ml-auto flex items-center justify-center rounded-xl toque-44" style={{ color: COLORS.textMuted }}>
                <MoreHorizontal size={18} aria-hidden="true" />
              </button>
            )}
          </div>
        )}
        {hayMenu && (
          <Plegable abierto={menuAbierto}>
            {() => (
              /* C-100 — los grupos, separados por una línea fina; «Eliminar», en el suyo y en el color de lo destructivo
                 (el mismo de su confirmación). Sin fondos ni colores nuevos: el `⋯` sigue siendo una lista discreta.
                 Cada línea mide de verdad 44 px (antes, 16 px con la zona de toque de `toque-44` encima: las zonas de dos
                 líneas seguidas se pisaban). */
              <div className="pt-2 flex flex-col" data-mis-horarios-menu={horario.id}>
                {grupos.map((grupo, i) => (
                  <div key={grupo.map((a) => a.id).join('-')} role="group" data-mis-horarios-menu-grupo={i}
                    className="flex flex-col" style={i > 0 ? { borderTop: `1px solid ${COLORS.border}`, marginTop: 4, paddingTop: 4 } : undefined}>
                    {grupo.map((a) => (
                      <button key={a.id} type="button" data-accion={a.id} data-destructiva={a.destructiva ? 'si' : undefined}
                        onClick={() => { setMenuAbierto(false); onAccion(a.id, horario); }}
                        aria-label={`${a.label} «${horario.nombre}»`}
                        className="text-left text-xs font-semibold px-1 flex items-center"
                        style={{ minHeight: 44, color: a.destructiva ? COLORS.negative : COLORS.text }}>
                        {a.label}
                      </button>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </Plegable>
        )}
        {bloqueo && (
          <CoincidenciasAlActivar nombre={horario.nombre} comprobacion={bloqueo}
            onEditar={puedeEditar ? () => { onCerrarBloqueo(); onAccion('editar', horario); } : null}
            onDejar={onCerrarBloqueo} />
        )}
        {panel === 'cambiar_nombre_y_fechas' && (
          <FormularioNombreYFechas horario={horario} guardado={guardado} accent={accent}
            onGuardar={(campos) => onGuardarNombre(horario, campos)} onCancelar={onCerrarPanel} />
        )}
        {panel === 'eliminar' && (
          <ConfirmarEliminar horario={horario} impacto={impacto} onEliminar={() => onEliminar(horario)} onCancelar={onCerrarPanel} />
        )}
      </div>
    </Card>
  );
}

function ListaDeGrupo({ grupo, clasesDeHorario, bloqueo, panel, guardadoDe, impactoDe, ...resto }) {
  if (grupo.total === 0) {
    return <p className="text-xs px-1 py-1" style={{ color: COLORS.textMuted }}>Ninguno.</p>;
  }
  return (
    <div className="space-y-2">
      {grupo.horarios.map((h, i) => (
        <TarjetaHorario key={h.id || `sin-id-${i}`} horario={h} clases={clasesDeHorario(h.id)}
          bloqueo={bloqueo && h.id && bloqueo.horarioId === h.id ? bloqueo.comprobacion : null}
          panel={panel && h.id && panel.horarioId === h.id ? panel.tipo : null}
          guardado={panel && h.id && panel.horarioId === h.id ? guardadoDe(h.id) : null}
          impacto={panel && h.id && panel.horarioId === h.id && panel.tipo === 'eliminar' ? impactoDe(h.id) : null} {...resto} />
      ))}
    </div>
  );
}

/* Activos, a la vista; Desactivados y Archivados, plegados con su recuento (`docs/20` §7.1: «▸ Desactivados (1)»). */
function Grupo({ grupo, plegable, ...resto }) {
  const [abierto, setAbierto] = useState(false);
  const titulo = `${grupo.titulo} (${grupo.total})`;
  if (!plegable) {
    return (
      <section aria-label={grupo.titulo} data-mis-horarios-grupo={grupo.id} data-total={grupo.total}>
        <h3 className="text-xs font-bold uppercase tracking-wide mb-2 px-1" style={{ color: COLORS.textMuted }}>{titulo}</h3>
        <ListaDeGrupo grupo={grupo} {...resto} />
      </section>
    );
  }
  return (
    <section aria-label={grupo.titulo} data-mis-horarios-grupo={grupo.id} data-total={grupo.total}>
      <button type="button" onClick={() => setAbierto((v) => !v)} aria-expanded={abierto}
        className="w-full flex items-center gap-2 text-left toque-44 px-1">
        <span className="flex-1 text-xs font-bold uppercase tracking-wide" style={{ color: COLORS.textMuted }}>{titulo}</span>
        <ChevronDespliegue abierto={abierto} size={16} style={{ color: COLORS.textMuted }} />
      </button>
      <Plegable abierto={abierto}>{() => <div className="pt-1"><ListaDeGrupo grupo={grupo} {...resto} /></div>}</Plegable>
    </section>
  );
}

/* Lo que contesta un guardado que no ha ido bien, tal cual (solo lectura, pendiente, conflicto); sin mensaje, el texto
   común de un guardado que no ha llegado. */
const textoDeFallo = (res) => (res && res.error && res.error.message ? res.error.message : textoDeFalloAlGuardar(res));

/** El aviso tras guardar una acción: lo hecho, o lo que contestó el guardado si no fue bien (`{ ok: false, error }`).
 *  Un guardado `pendiente` (todavía no ha llegado; el escritor protegido lo seguirá intentando) se dice así, y guarda
 *  lo hecho para decirlo cuando llegue (`hecho`). */
export function avisoTrasGuardar(res, hecho) {
  if (res && res.ok === false && res.pendiente) return { tipo: 'pendiente', texto: textoDeFallo(res), hecho };
  return res && res.ok === false ? { tipo: 'error', texto: textoDeFallo(res) } : { tipo: 'hecho', texto: hecho };
}

/** ¿Ha llegado ya todo lo del escritor protegido? Nada esperando ni en vuelo, en orden y sin conflicto. */
export const escritorAlDia = (v) => !!v && !v.pendiente && !v.guardando && v.estado === 'en_orden' && !v.conflicto;

/** Paso 5 — ¿Se puede crear ahora? Hace falta con qué guardar (`onCambiar`) y con qué completarlo (`editor`), que no
 *  esté en solo lectura y que el escritor protegido no tenga un conflicto abierto ni esté bloqueado (se escribiría
 *  encima de algo sin resolver). Devuelve `null` si se puede, o el texto de por qué no. */
export const TEXTO_NO_CREAR = 'Ahora no se puede crear un horario: tu horario tiene un cambio sin resolver. No se ha cambiado nada.';
export function motivoParaNoCrear(escritor) {
  return escritor && (escritor.conflicto || escritor.estado === 'bloqueado' || escritor.estado === 'conflicto') ? TEXTO_NO_CREAR : null;
}

/**
 * @param {object}   horarioTop   El horario guardado (se lee; nunca se escribe aquí).
 * @param {string}   hoy          La fecha de hoy, `AAAA-MM-DD` local (la da `App.jsx`).
 * @param {function} editor       (horarioId) => ReactNode: el editor de siempre sobre ese horario.
 * @param {function} onIrAAgenda  Opcional: lleva a «Horario» (el acceso directo de la cabecera, `docs/20` §2.2).
 * @param {*}        soloLectura  El motivo de solo lectura del horario, o `null`: entonces no se ofrece ninguna acción.
 * @param {function} onCambiar    Opcional: (estadoSiguiente) => Promise<{ ok, error }>. El guardado de siempre del
 *                                horario (escritor protegido). Sin él no se ofrecen las acciones de gestión.
 * @param {array}    asignaturas  Las de Estudios: el nombre de una clase de asignatura, para la comprobación al activar.
 * @param {object}   escritor     Opcional: la foto del escritor protegido del horario (su `vista()`, la que `App.jsx`
 *                                renueva en cada cambio y también recibe Horario). Solo se LEE: para decir «hecho»
 *                                cuando un cambio que quedó pendiente llega a la cuenta.
 * @param {object}   historial    Opcional (paso 8): el escritor del historial de versiones (`crearEscritorDeVersiones`).
 *                                Sin él no se ofrecen «Guardar una versión» ni «Versiones anteriores».
 */
export default function MisHorariosView({
  horarioTop, hoy = todayISO(), accent, editor, onIrAAgenda = null, soloLectura = null, onCambiar = null, asignaturas = [],
  escritor = null, historial = null, onGuardarBorrador = null,
}) {
  const [editando, setEditando] = useState(null);
  const [versionesDe, setVersionesDe] = useState(null); // Paso 8: { horario, guardarAlAbrir }
  /* Paso 8 — lo de AHORA para las versiones (no lo del pintado en que se pulsó): el horario, si el escritor protegido
     ya tiene todo en la cuenta, y si está en solo lectura. Solo se lee. */
  const ahoraRef = useRef(null);
  ahoraRef.current = { estado: horarioTop, alDia: escritorAlDia(escritor), soloLectura: Boolean(soloLectura) };
  const [bloqueo, setBloqueo] = useState(null);       // { horarioId, comprobacion }: Activar no se ha hecho (N-1)
  const [panel, setPanel] = useState(null);           // { horarioId, tipo }: «Cambiar nombre y fechas» o «Eliminar» abierto
  const [aviso, setAviso] = useState(null);           // { tipo: 'guardando' | 'hecho' | 'pendiente' | 'error', texto, hecho?, abrir? }
  const [creando, setCreando] = useState(false);      // Paso 5: false | 'elegir' (Fase 6, `docs/20` §8.1) | 'mano' | 'asistente' | 'importar'
  const [eligiendoDestino, setEligiendoDestino] = useState(false); // Fase 5 · D-I2: ¿en qué horario se importa?
  const [importarAlAbrir, setImportarAlAbrir] = useState(false);
  const [asistenteAlAbrir, setAsistenteAlAbrir] = useState(false); // Fase 6: el horario nuevo se abre en el Asistente
  const ocupado = useRef(false);
  /* 🛡 C-1 — el borrador que está abierto (ver abajo): sigue abierto aunque Horarios pase a solo lectura. */
  const borradorAbiertoRef = useRef(null);
  const montado = useRef(true);
  // Se marca al montar Y al desmontar: React (StrictMode, en desarrollo) monta, desmonta y vuelve a montar.
  useEffect(() => { montado.current = true; return () => { montado.current = false; }; }, []);
  /* Un cambio que quedó pendiente: cuando el escritor ya no tiene nada esperando (ni conflicto), ha llegado. */
  /* Paso 5 — si era un horario recién creado (`abrir`), es ahora cuando ya existe en la cuenta: se abre el editor. */
  useEffect(() => {
    if (!aviso || aviso.tipo !== 'pendiente' || !escritorAlDia(escritor)) return;
    setAviso({ tipo: 'hecho', texto: aviso.hecho, ...(aviso.versiones ? { versiones: aviso.versiones } : {}) });
    if (aviso.abrir) setEditando(aviso.abrir);
  }, [aviso, escritor]);
  const datos = useMemo(() => gruposDeMisHorarios(horarioTop, hoy), [horarioTop, hoy]);
  /* Las clases de cada horario, contadas una vez por pintado (la misma cuenta que `impactoEliminarHorario`). */
  const clasesPorHorario = useMemo(() => {
    const cuenta = new Map();
    for (const b of normalizarHorarioTop(horarioTop).bloques) cuenta.set(b.horarioId, (cuenta.get(b.horarioId) || 0) + 1);
    return cuenta;
  }, [horarioTop]);
  const clasesDeHorario = (id) => (id ? clasesPorHorario.get(id) || 0 : 0);

  /* Qué acciones tienen con qué hacerse en ESTA pantalla: Editar, con el editor; las de gestión, con `onCambiar`. */
  /* 🗂 Fase 4 — con el historial y el guardado del borrador, «Editar» abre el editor del borrador (`BorradorHorarioView`,
     `docs/20` §11.2); sin ellos, el editor de siempre (`editor`). */
  const conBorrador = Boolean(historial) && typeof onGuardarBorrador === 'function';
  const disponibles = useMemo(() => [
    ...(typeof editor === 'function' || conBorrador ? ['editar'] : []),
    ...(typeof onCambiar === 'function' ? ACCIONES_DE_GESTION : []),
    ...(historial && typeof onCambiar === 'function' ? ACCIONES_DE_VERSIONES : []),
    ...(typeof onCambiar === 'function' ? ACCIONES_DE_EDICION : []),
  ], [editor, onCambiar, historial, conBorrador]);

  /* Lo guardado de un horario (sus fechas tal cual, también una que no existe) y lo que se iría al eliminarlo. */
  const guardadoDe = (id) => (Array.isArray(horarioTop?.horarios) ? horarioTop.horarios.find((h) => h && h.id === id) || null : null);
  const impactoDe = (id) => impactoDeEliminar(horarioTop, id);

  /* Guardar un estado ya calculado por el camino de siempre, con su aviso. Una cosa a la vez. */
  const guardarConAviso = (siguiente, hecho) => {
    ocupado.current = true;
    setAviso({ tipo: 'guardando', texto: 'Guardando…' });
    Promise.resolve()
      .then(() => onCambiar(siguiente))
      .then((res) => { if (montado.current) setAviso(avisoTrasGuardar(res, hecho)); })
      .catch(() => { if (montado.current) setAviso({ tipo: 'error', texto: textoDeFalloAlGuardar(null) }); })
      .finally(() => { ocupado.current = false; });
  };

  /* «Cambiar nombre y fechas»: se calcula sobre el horario de AHORA; si no se puede (también por N-1), se devuelve el
     motivo al formulario, que lo dice, y no se escribe nada. */
  const guardarNombreYFechas = (horario, campos) => {
    if (ocupado.current || typeof onCambiar !== 'function' || soloLectura) return null;
    const r = cambiarNombreYFechas(horarioTop, horario.id, campos, { hoy, asignaturas });
    if (!r.aplicado) return r;
    setPanel(null);
    guardarConAviso(r.estado, textoDeHecho('cambiar_nombre_y_fechas', r.horario ? r.horario.nombre : horario.nombre));
    return r;
  };

  /* «Eliminar», tras confirmar: ese horario (por su id), con la operación de siempre. */
  const eliminar = (horario) => {
    if (ocupado.current || typeof onCambiar !== 'function' || soloLectura) return;
    const r = eliminarDesdeMisHorarios(horarioTop, horario.id, { confirmado: true, hoy });
    setPanel(null);
    if (!r.aplicado) { setAviso({ tipo: 'error', texto: r.texto }); return; }
    guardarConAviso(r.estado, textoDeHecho('eliminar', r.horario ? r.horario.nombre : horario.nombre));
  };

  /* Una acción de la tarjeta. Se calcula sobre el horario de AHORA (no sobre el del pintado anterior); si no se puede,
     se dice por qué y no se escribe nada. Una a la vez: un segundo toque mientras se guarda la primera no hace nada. */
  const ejecutar = (accion, horario) => {
    if (accion === 'editar') { setBloqueo(null); setPanel(null); setAviso(null); setImportarAlAbrir(false); setAsistenteAlAbrir(false); setEditando(horario.id); return; }
    if (ACCIONES_DE_EDICION.includes(accion)) {
      if (typeof onCambiar !== 'function' || soloLectura) return;
      setBloqueo(null); setAviso(null);
      setPanel({ horarioId: horario.id, tipo: accion });
      return;
    }
    if (ACCIONES_DE_VERSIONES.includes(accion)) {
      if (!historial) return;
      setBloqueo(null); setPanel(null); setAviso(null);
      setVersionesDe({ horario, guardarAlAbrir: accion === 'guardar_version' });
      return;
    }
    if (ocupado.current || typeof onCambiar !== 'function' || soloLectura) return;
    const r = aplicarAccionDeGestion(horarioTop, horario.id, accion, { hoy, asignaturas });
    if (!r.aplicado) {
      if (r.motivo === 'coincide' && r.comprobacion) { setAviso(null); setBloqueo({ horarioId: horario.id, comprobacion: r.comprobacion }); return; }
      setBloqueo(null);
      setAviso({ tipo: 'error', texto: r.texto });
      return;
    }
    setBloqueo(null);
    guardarConAviso(r.estado, textoDeHecho(accion, horario.nombre, { copia: r.horario ? r.horario.nombre : '' }));
  };

  /* Paso 5 — se ofrece crear si hay con qué guardarlo y con qué completarlo, y no está en solo lectura. */
  const puedeCrear = Boolean(datos) && !soloLectura && typeof onCambiar === 'function' && typeof editor === 'function';

  /* Crear: el horario nuevo (desactivado) se entrega a `onCambiar`, el guardado de siempre. Se abre el editor sobre él
     solo cuando el guardado ha llegado; si queda pendiente, cuando llegue (efecto de arriba); si falla, no se abre y se
     dice por qué. Nunca «creado» antes de tiempo. */
  const crear = (campos) => {
    if (ocupado.current || !puedeCrear) return;
    const no = motivoParaNoCrear(escritor);
    if (no) { setCreando(false); setAviso({ tipo: 'error', texto: no }); return; }
    /* F4-6 (DC-24) — «Copiar uno de mis horarios»: la copia de siempre (`duplicarHorario`), desactivada y sin fechas. */
    const r = campos && campos.copiarDe
      ? crearCopiaDeHorario(horarioTop, { horarioId: campos.copiarDe, nombre: campos.nombre, hoy })
      : crearHorarioNuevo(horarioTop, { ...campos, hoy });
    if (!r.aplicado) { setCreando(false); setAviso({ tipo: 'error', texto: r.texto }); return; }
    setBloqueo(null);
    /* Fase 6 — cómo se abre el borrador del horario nuevo: en el Asistente, en «Importar» o vacío. */
    setImportarAlAbrir(creando === 'importar');
    setAsistenteAlAbrir(creando === 'asistente');
    setCreando(false);
    ocupado.current = true;
    setAviso({ tipo: 'guardando', texto: 'Guardando…' });
    const id = r.horario.id;
    const hecho = textoDeHecho('crear', r.horario.nombre);
    Promise.resolve()
      .then(() => onCambiar(r.estado))
      .then((res) => {
        if (!montado.current) return;
        const a = avisoTrasGuardar(res, hecho);
        if (a.tipo === 'pendiente') setAviso({ ...a, abrir: id });
        else { setAviso(a); if (a.tipo === 'hecho') setEditando(id); }
      })
      .catch(() => { if (montado.current) setAviso({ tipo: 'error', texto: textoDeFalloAlGuardar(null) }); })
      .finally(() => { ocupado.current = false; });
  };

  /* El horario que se edita, con su estado de AHORA: si mientras tanto se ha archivado o ha desaparecido (Opciones
     avanzadas, otro aparato), se vuelve a la lista en vez de editar uno que ya no se puede. */
  const guardado = editando && Array.isArray(horarioTop?.horarios) ? horarioTop.horarios.find((h) => h && h.id === editando) : null;
  const estadoEditado = guardado ? estadoDeHorario(guardado, hoy) : null;
  const sePuedeEditar = Boolean(estadoEditado && accionesVisibles(estadoEditado.id, { soloLectura, disponibles }).some((a) => a.id === 'editar'));

  /* Paso 8 — las versiones de un horario: subpantalla, como Editar. Si el horario ya no existe, vuelve a la lista. */
  const conVersiones = versionesDe && historial && !editando
    ? datos && datos.grupos.flatMap((g) => g.horarios).find((h) => h.id === versionesDe.horario.id) : null;
  if (conVersiones) {
    return (
      <VersionesHorarioView key={conVersiones.id} horario={conVersiones} historial={historial}
        leerEstado={() => ahoraRef.current} guardar={(estado) => onCambiar(estado)}
        hoy={hoy} asignaturas={asignaturas} accent={accent} guardarAlAbrir={versionesDe.guardarAlAbrir} alDia={escritorAlDia(escritor)}
        onVolver={() => setVersionesDe(null)} />
    );
  }

  /* 🗂 Fase 4 — el editor del borrador. Guardar va por la copia `confirmacion` y el guardado protegido
     (`confirmarBorrador`); al volver, el aviso ofrece «Ver la versión anterior». */
  /* 🛡 C-1 — un borrador abierto NO se cierra si Horarios pasa a solo lectura mientras se edita (un conflicto de otro
     aparato, la guardia, o la cuenta sin la protección): antes el editor desaparecía y lo hecho se perdía. Sigue abierto;
     guardar ya se niega en solo lectura sin escribir nada («Tu borrador sigue intacto», `confirmarBorrador`). Solo se
     mantiene si se abrió cuando SÍ se podía editar y el horario sigue existiendo. */
  if (!editando) borradorAbiertoRef.current = null;
  /* Fase 5 · D-I2 — dónde se puede importar: los horarios que se pueden editar con el borrador. */
  const destinosDeImportacion = conBorrador && datos && !soloLectura
    ? datos.grupos.flatMap((g) => g.horarios).filter((h) => h.id && accionesVisibles(h.estado.id, { soloLectura, disponibles }).some((a) => a.id === 'editar'))
    : [];
  if (editando && conBorrador && estadoEditado && (sePuedeEditar || borradorAbiertoRef.current === editando)) {
    borradorAbiertoRef.current = editando;
    return (
      <BorradorHorarioView key={editando} horarioId={editando} horarioTop={horarioTop} historial={historial}
        leerEstado={() => ahoraRef.current} guardar={onGuardarBorrador} hoy={hoy} asignaturas={asignaturas} accent={accent}
        avisoAlAbrir={aviso && aviso.tipo === 'hecho' ? aviso : null}
        importarAlAbrir={importarAlAbrir} asistenteAlAbrir={asistenteAlAbrir}
        onVolver={() => { setEditando(null); setImportarAlAbrir(false); setAsistenteAlAbrir(false); }}
        onGuardado={({ texto, resultado }) => {
          const h = guardado;
          setEditando(null);
          setImportarAlAbrir(false);
          setAsistenteAlAbrir(false);
          const versiones = h ? { id: h.id } : null;
          if (resultado === 'pendiente') setAviso({ tipo: 'pendiente', texto, hecho: 'Guardado en tu agenda.', versiones });
          else setAviso({ tipo: 'hecho', texto, versiones });
        }} />
    );
  }

  if (editando && sePuedeEditar && typeof editor === 'function') {
    const nombre = normalizarHorarioTop({ horarios: [guardado] }).horarios[0]?.nombre || '';
    return (
      <div className="space-y-3" data-mis-horarios-editor={editando}>
        <button type="button" onClick={() => setEditando(null)}
          className="back-bar inline-flex items-center gap-1.5 pl-2.5 pr-3.5 py-1.5 rounded-full text-sm font-semibold toque-44 active:opacity-60"
          style={{ color: COLORS.textMuted, background: hexToRgba(COLORS.border, 0.35) }}
          aria-label="Volver a Mis horarios">
          <ArrowLeft size={15} aria-hidden="true" /> Mis horarios
        </button>
        <div>
          <SectionTitle>{`Editar «${nombre}»`}</SectionTitle>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <EstadoHorario estado={estadoEditado} accent={accent} />
            <span className="text-xs" style={{ color: COLORS.textMuted }}>{estadoEditado.frase}</span>
          </div>
        </div>
        {aviso && aviso.tipo === 'hecho' && (
          <p role="status" className="text-xs px-1 font-semibold" data-mis-horarios-aviso={aviso.tipo} style={{ color: COLORS.text }}>
            {aviso.texto}
          </p>
        )}
        {editor(editando)}
      </div>
    );
  }

  return (
    <div className="space-y-4" data-mis-horarios="">
      <div className="flex items-start gap-2">
        <div className="flex-1 min-w-0">
          <SectionTitle sub={datos && !datos.vacio ? (datos.resumen || 'Ninguno activo') : null}>Mis horarios</SectionTitle>
        </div>
        {onIrAAgenda && (
          <button type="button" onClick={onIrAAgenda} aria-label="Ir a Horario"
            className="inline-flex items-center gap-0.5 text-xs font-semibold toque-44 flex-shrink-0" style={{ color: accent }}>
            Agenda <ChevronRight size={13} aria-hidden="true" />
          </button>
        )}
      </div>

      {soloLectura && (
        <p className="text-xs px-1" style={{ color: COLORS.textMuted }}>Tu horario está en solo lectura en esta aplicación.</p>
      )}

      {/* Paso 5 — la acción principal de la pantalla (`docs/20` §7.1). Con el formulario abierto, no se repite. */}
      {puedeCrear && !creando && datos && !datos.vacio && (
        <div data-mis-horarios-crear="">
          <PrimaryButton accent={accent} icon={Plus} onClick={() => { setBloqueo(null); setAviso(null); setEligiendoDestino(false); setCreando(conBorrador ? 'elegir' : 'mano'); }}>Crear un horario</PrimaryButton>
        </div>
      )}
      {/* Fase 5 · D-I2 — importar: primero se elige en qué horario (el destino), después se abre su borrador. */}
      {destinosDeImportacion.length > 0 && !creando && (
        eligiendoDestino ? (
          <Card>
            <div data-mis-horarios-destino="">
              <p className="text-sm font-semibold" style={{ color: COLORS.text }}>¿En qué horario quieres importar?</p>
              <p className="text-xs mt-0.5 mb-2" style={{ color: COLORS.textMuted }}>Lo importado se añade a su borrador. Tu agenda no cambia hasta que lo guardes.</p>
              <div className="space-y-1.5">
                {destinosDeImportacion.map((h) => (
                  <button key={h.id} type="button" data-mis-horarios-destino-opcion={h.id}
                    onClick={() => { setEligiendoDestino(false); setAviso(null); setBloqueo(null); setPanel(null); setImportarAlAbrir(true); setAsistenteAlAbrir(false); setEditando(h.id); }}
                    className="w-full text-left rounded-lg px-3 py-2 toque-44 flex items-center gap-2" style={{ background: COLORS.surface2 }}>
                    <span className="text-sm flex-1 min-w-0 truncate" style={{ color: COLORS.text }}>{h.nombre || 'Horario'}</span>
                    <EstadoHorario estado={h.estado} accent={accent} />
                  </button>
                ))}
              </div>
              <p className="text-xs mt-2" style={{ color: COLORS.textMuted }}>Para importar en uno nuevo, créalo primero con «Crear un horario».</p>
              <button type="button" onClick={() => setEligiendoDestino(false)} className="text-xs font-semibold toque-44 mt-1" style={{ color: accent }}>Cancelar</button>
            </div>
          </Card>
        ) : (
          <button type="button" onClick={() => { setBloqueo(null); setAviso(null); setEligiendoDestino(true); }} data-mis-horarios-importar=""
            className="inline-flex items-center gap-1 text-xs font-semibold toque-44" style={{ color: accent }}>
            <FileUp size={13} aria-hidden="true" /> Importar un horario
          </button>
        )
      )}
      {puedeCrear && creando === 'elegir' && (
        <ElegirComoCrear accent={accent} onElegir={(id) => setCreando(id)} onCancelar={() => setCreando(false)} />
      )}
      {puedeCrear && creando && creando !== 'elegir' && (
        <div data-mis-horarios-formulario={creando}>
          {creando !== 'mano' && (
            <p className="text-xs px-1 mb-2" style={{ color: COLORS.textMuted }}>
              {creando === 'asistente' ? 'Primero, el nombre. Después se abre su borrador con el Asistente.' : 'Primero, el nombre. Después se abre su borrador para importar.'}
            </p>
          )}
          <CrearHorario accent={accent} onCancelar={() => setCreando(false)} onCrear={crear} copiables={creando === 'mano' ? horariosParaCopiar(horarioTop) : null} />
          <p className="text-xs px-1 mt-2" style={{ color: COLORS.textMuted }}>
            Nace desactivado: no sale en tu agenda hasta que lo actives.
          </p>
        </div>
      )}

      {aviso && (
        <p role="status" className="text-xs px-1 font-semibold" data-mis-horarios-aviso={aviso.tipo}
          style={{ color: aviso.tipo === 'error' ? COLORS.warning : COLORS.text }}>
          {aviso.texto}
          {aviso.tipo === 'hecho' && aviso.versiones && historial && (() => {
            const h = datos && datos.grupos.flatMap((g) => g.horarios).find((x) => x.id === aviso.versiones.id);
            return h ? (
              <button type="button" onClick={() => { setAviso(null); setVersionesDe({ horario: h, guardarAlAbrir: false }); }}
                className="ml-2 underline toque-44" style={{ color: accent }} data-mis-horarios-ver-anterior="">
                Ver la versión anterior
              </button>
            ) : null;
          })()}
        </p>
      )}

      {!datos ? (
        <Card><p className="text-sm" style={{ color: COLORS.textMuted }}>No se ha podido leer la fecha de hoy.</p></Card>
      ) : datos.vacio ? (
        <Card className="text-center">
          <p className="text-sm font-semibold" style={{ color: COLORS.text }}>Todavía no has creado un horario</p>
          {puedeCrear ? (
            <>
              <p className="text-xs mt-1 mb-3" style={{ color: COLORS.textMuted }}>Crea uno: nace desactivado y lo activas cuando esté listo.</p>
              {!creando && (
                <div data-mis-horarios-crear="">
                  <PrimaryButton accent={accent} icon={Plus} onClick={() => { setAviso(null); setCreando(conBorrador ? 'elegir' : 'mano'); }}>Crear un horario</PrimaryButton>
                </div>
              )}
            </>
          ) : (
            <p className="text-xs mt-1" style={{ color: COLORS.textMuted }}>Se crea desde Horario. Cuando exista, lo verás aquí con su estado.</p>
          )}
          {!puedeCrear && onIrAAgenda && (
            <button type="button" onClick={onIrAAgenda}
              className="mt-3 inline-flex items-center gap-1 text-xs font-semibold toque-44" style={{ color: accent }}>
              Ir a Horario <ChevronRight size={13} aria-hidden="true" />
            </button>
          )}
        </Card>
      ) : (
        datos.grupos.map((g) => (
          <Grupo key={g.id} grupo={g} plegable={g.id !== 'activos'} clasesDeHorario={clasesDeHorario}
            accent={accent} soloLectura={Boolean(soloLectura)} disponibles={disponibles} onAccion={ejecutar}
            bloqueo={bloqueo} onCerrarBloqueo={() => setBloqueo(null)}
            panel={panel} guardadoDe={guardadoDe} impactoDe={impactoDe} onCerrarPanel={() => setPanel(null)}
            onGuardarNombre={guardarNombreYFechas} onEliminar={eliminar} />
        ))
      )}
    </div>
  );
}
