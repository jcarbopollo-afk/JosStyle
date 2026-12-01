/* ===========================================================================
   🕰 HORARIOS · FASE 3 · PASO 8 — «VERSIONES ANTERIORES» DE UN HORARIO (`docs/20` §7.3 y §11.4)
   ===========================================================================

   Encargo de Josué del 2026-11-29. Se abre desde el `⋯` de una tarjeta de Mis horarios («Guardar una versión» o
   «Versiones anteriores») y enseña las versiones de ESE horario: cuáles son tuyas y cuáles automáticas, «Ver» (la
   semana de esa versión, en solo lectura) y «Recuperar esta versión».

   🚨 **Aquí no se escribe nada por cuenta propia.** Todo pasa por `versionesHorario.js` (`guardarVersionManual`,
   `recuperarVersion`), que usa el escritor del historial que ya existe (`historialVersiones.js`, DEP-31) y el guardado
   protegido de siempre del horario (`guardar`, DEP-35). Recuperar guarda ANTES una copia automática del horario de
   ahora y, si no se confirma, no se recupera nada (C-92 punto 3, `docs/19` §18.7). Sin borrador (C-92).

   ⚠️ **Ninguna se enseña como hecha sin estar confirmada** (`docs/20` §11.4): «Versión guardada» y «Recuperada» solo
   salen con la respuesta confirmada; lo que no se sabe se dice («No se ha podido confirmar…» · [Reintentar]).

   ⚠️ **Solo lo que existe** (regla 8). 🔄 Funciones finales (2026-11-30): las versiones TUYAS tienen `⋯` con «Cambiar el
   nombre» y «Eliminar esta versión» (`docs/20` §11.4), por el escritor del historial (`renombrarVersion`,
   `eliminarVersion` de `versionesHorario.js`). Las automáticas (también la copia previa a recuperar) no tienen `⋯`, y el
   escritor las rechaza igual. Mientras se guarda o se recupera algo, no se ofrece nada más (una cosa a la vez). Un
   horario archivado solo puede «Ver» (`docs/19` §6.5). Con el historial incompleto o de una versión más nueva de
   JosStyle, solo «Ver».

   Es una subpantalla de Mis horarios (como «Editar»), no una hoja: ver C-92 · paso 8 en `docs/03`.
   =========================================================================== */
import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, MoreHorizontal } from 'lucide-react';
import { COLORS } from '../tokens';
import { hexToRgba } from '../lib/helpers';
import { Card, SectionTitle, PrimaryButton, GhostBtn, Field, TextInput } from '../components/ui';
import {
  versionesDelHorario, estadoDelHistorial, semanaDeLaVersion, recuperarVersionEnEstado, resumenDeRecuperacion,
  guardarVersionManual, recuperarVersion, nombrePropuesto, TEXTOS_VERSIONES, textoDeMotivoHistorial,
  renombrarVersion, eliminarVersion,
} from '../lib/versionesHorario';

function Aviso({ aviso, onReintentar }) {
  if (!aviso) return null;
  const color = aviso.tipo === 'hecho' ? COLORS.positive : aviso.tipo === 'guardando' ? COLORS.textMuted : COLORS.warning;
  return (
    <div role="status" data-versiones-aviso={aviso.tipo} className="rounded-xl px-3 py-2 text-xs"
      style={{ background: hexToRgba(color, 0.1), border: `1px solid ${hexToRgba(color, 0.3)}`, color: COLORS.text }}>
      <p>{aviso.texto}</p>
      {onReintentar && (
        <button type="button" onClick={onReintentar} className="mt-1 text-xs font-semibold toque-44" style={{ color: COLORS.text }}>
          Reintentar
        </button>
      )}
    </div>
  );
}

/* La semana de una versión, en solo lectura. */
function SemanaDeVersion({ semana }) {
  return (
    <div className="space-y-2" data-versiones-semana="">
      {semana.dias.map((d) => (
        <div key={d.dia}>
          <p className="text-xs font-semibold" style={{ color: COLORS.textMuted }}>{d.nombre}</p>
          {d.clases.length === 0
            ? <p className="text-xs pl-2" style={{ color: COLORS.textMuted }}>Sin clases</p>
            : d.clases.map((c) => (
              <p key={c.id} className="text-xs pl-2 break-words" style={{ color: COLORS.text }}>
                {c.inicio}{c.fin ? `–${c.fin}` : ''} · {c.titulo}
              </p>
            ))}
        </div>
      ))}
      {semana.fueraDeLosDias > 0 && (
        <p className="text-xs" style={{ color: COLORS.textMuted }}>
          {semana.fueraDeLosDias === 1 ? '1 clase está en una columna que no es un día.' : `${semana.fueraDeLosDias} clases están en columnas que no son un día.`}
        </p>
      )}
    </div>
  );
}

/**
 * @param {object}   horario      `{ id, nombre, estado }` de la tarjeta (el estado de `estadoDeHorario`).
 * @param {object}   historial    El escritor del historial (`crearEscritorDeVersiones`): `leer`, `crearVersion`, `reintentar`.
 * @param {function} leerEstado   () => `{ estado, alDia, soloLectura }` de AHORA (no del pintado anterior).
 * @param {function} guardar      (estadoSiguiente) => Promise<{ ok, pendiente?, error? }>: el guardado protegido de siempre.
 * @param {boolean}  guardarAlAbrir  Se entra con el formulario de «Guardar una versión» abierto.
 * @param {boolean}  alDia        El escritor protegido del horario no tiene nada pendiente (`escritorAlDia`): una
 *                                recuperación que quedó «pendiente» se da por hecha cuando llega, como en Mis horarios.
 */
export default function VersionesHorarioView({
  horario, historial, leerEstado, guardar, hoy, asignaturas = [], accent, onVolver, guardarAlAbrir = false, alDia = false,
}) {
  const [carga, setCarga] = useState({ estado: 'cargando', vista: null });
  const [formulario, setFormulario] = useState(guardarAlAbrir ? nombrePropuesto(hoy) : null);
  const [viendo, setViendo] = useState(null);       // id de la versión que se ve
  const [confirmando, setConfirmando] = useState(false);
  const [aviso, setAviso] = useState(null);         // { tipo, texto, opId?, hechoAlConfirmar? }
  const [menuDe, setMenuDe] = useState(null);       // id de la versión con su `⋯` abierto
  const [renombrando, setRenombrando] = useState(null); // { id, nombre }
  const [eliminando, setEliminando] = useState(null);   // id de la versión que se va a eliminar (confirmación)
  const [trabajando, setTrabajando] = useState(false);  // algo se está guardando o recuperando: no se ofrece nada más
  const ocupado = useRef(false);
  const empezar = () => { ocupado.current = true; setTrabajando(true); };
  const terminar = () => { ocupado.current = false; if (montado.current) setTrabajando(false); };
  const montado = useRef(true);
  useEffect(() => { montado.current = true; return () => { montado.current = false; }; }, []);

  const releer = () => {
    setCarga((c) => ({ ...c, estado: 'cargando' }));
    return Promise.resolve()
      .then(() => historial.leer())
      .then((r) => { if (montado.current) setCarga(r && r.ok ? { estado: 'lista', vista: r.vista } : { estado: 'error', vista: null }); })
      .catch(() => { if (montado.current) setCarga({ estado: 'error', vista: null }); });
  };
  useEffect(() => { releer(); }, [historial]); // eslint-disable-line react-hooks/exhaustive-deps

  const archivado = horario.estado && horario.estado.id === 'archivado';
  const { soloLectura } = leerEstado();
  const hist = carga.estado === 'lista' ? estadoDelHistorial(carga.vista) : null;
  const sePuedeCambiar = Boolean(hist && hist.modificable && !archivado && !soloLectura);
  const versiones = carga.estado === 'lista' ? versionesDelHorario(carga.vista, horario.id) : [];
  const vista = viendo ? versiones.find((v) => v.id === viendo) || null : null;

  const tras = (r) => {
    if (!montado.current) return;
    const tipo = r.resultado === 'guardada' || r.resultado === 'recuperada' ? 'hecho'
      : r.resultado === 'sin_confirmar' || r.resultado === 'pendiente' ? 'pendiente' : 'error';
    setAviso({ tipo, texto: r.texto, opId: r.resultado === 'sin_confirmar' ? r.opId : null, hecho: r.resultado === 'pendiente' ? r.hecho : null, hechoAlConfirmar: r.hechoAlConfirmar || null });
  };
  /* Una recuperación que quedó pendiente (el horario todavía no había llegado a la cuenta): cuando el escritor protegido
     ya no tiene nada esperando, ha llegado, y es entonces cuando se dice «Recuperada» (nunca antes). */
  useEffect(() => {
    if (!aviso || aviso.tipo !== 'pendiente' || !aviso.hecho || !alDia) return;
    setAviso({ tipo: 'hecho', texto: aviso.hecho });
    setViendo(null);
    releer();
  }, [aviso, alDia]); // eslint-disable-line react-hooks/exhaustive-deps

  const guardarVersion = () => {
    if (ocupado.current || formulario === null) return;
    empezar();
    setAviso({ tipo: 'guardando', texto: 'Guardando la versión…' });
    guardarVersionManual({ escritor: historial, leerEstado, horarioId: horario.id, nombre: formulario, hoy })
      .then((r) => { tras(r); if (r.resultado === 'guardada' && montado.current) setFormulario(null); return releer(); })
      .catch(() => tras({ resultado: 'no_aplicada', texto: TEXTOS_VERSIONES.sin_cargar }))
      .finally(terminar);
  };

  /* Reintentar una operación que quedó sin confirmar, con su mismo opId. Lo que se dice al confirmarse es lo de ESA
     operación (guardar, cambiar el nombre o eliminar). */
  const reintentar = (opId, hechoAlConfirmar = 'Versión guardada.') => {
    if (ocupado.current) return;
    empezar();
    setAviso({ tipo: 'guardando', texto: 'Comprobando…' });
    Promise.resolve()
      .then(() => historial.reintentar(opId))
      .then((r) => {
        tras(r.estado === 'confirmada' ? { resultado: 'guardada', texto: hechoAlConfirmar }
          : r.estado === 'sin_confirmar' ? { resultado: 'sin_confirmar', texto: TEXTOS_VERSIONES.sin_confirmar, opId, hechoAlConfirmar }
            : { resultado: 'no_aplicada', texto: textoDeMotivoHistorial(r.motivo) });
        return releer();
      })
      .catch(() => tras({ resultado: 'no_aplicada', texto: TEXTOS_VERSIONES.sin_cargar }))
      .finally(terminar);
  };

  /* Cambiar el nombre / eliminar una versión tuya: por el escritor del historial; nada se da por hecho sin confirmar. */
  const trasGestion = (r) => tras(r.resultado === 'hecha' ? { resultado: 'guardada', texto: r.texto }
    : r.resultado === 'sin_confirmar' ? { resultado: 'sin_confirmar', texto: r.texto, opId: r.opId, hechoAlConfirmar: r.hecho }
      : { resultado: 'no_aplicada', texto: r.texto });
  const guardarNombre = () => {
    if (ocupado.current || !renombrando) return;
    const v = versiones.find((x) => x.id === renombrando.id);
    empezar();
    setAviso({ tipo: 'guardando', texto: 'Cambiando el nombre…' });
    renombrarVersion({ escritor: historial, versionId: renombrando.id, nombre: renombrando.nombre, nombreActual: v ? v.nombre : '' })
      .then((r) => { trasGestion(r); if (r.resultado !== 'no_aplicada' && montado.current) setRenombrando(null); return releer(); })
      .catch(() => tras({ resultado: 'no_aplicada', texto: TEXTOS_VERSIONES.sin_cargar }))
      .finally(terminar);
  };
  const confirmarEliminar = () => {
    if (ocupado.current || !eliminando) return;
    const id = eliminando;
    empezar();
    setEliminando(null);
    setAviso({ tipo: 'guardando', texto: 'Eliminando la versión…' });
    eliminarVersion({ escritor: historial, versionId: id, confirmado: true })
      .then((r) => { trasGestion(r); return releer(); })
      .catch(() => tras({ resultado: 'no_aplicada', texto: TEXTOS_VERSIONES.sin_cargar }))
      .finally(terminar);
  };

  const recuperar = () => {
    if (ocupado.current || !vista) return;
    empezar();
    setConfirmando(false);
    setAviso({ tipo: 'guardando', texto: 'Guardando una copia de tu horario actual…' });
    recuperarVersion({ escritor: historial, leerEstado, guardar, horarioId: horario.id, versionId: vista.id, hoy, asignaturas })
      .then((r) => { tras(r); if (r.resultado === 'recuperada' && montado.current) setViendo(null); return releer(); })
      .catch(() => tras({ resultado: 'no_aplicada', texto: TEXTOS_VERSIONES.copia_no }))
      .finally(terminar);
  };

  const volver = (
    <button type="button" onClick={vista ? () => { setViendo(null); setConfirmando(false); } : onVolver}
      className="back-bar inline-flex items-center gap-1.5 pl-2.5 pr-3.5 py-1.5 rounded-full text-sm font-semibold toque-44 active:opacity-60"
      style={{ color: COLORS.textMuted, background: hexToRgba(COLORS.border, 0.35) }}
      aria-label={vista ? 'Volver a las versiones' : 'Volver a Mis horarios'}>
      <ArrowLeft size={15} aria-hidden="true" /> {vista ? 'Versiones' : 'Mis horarios'}
    </button>
  );

  /* ── Ver una versión ── */
  if (vista) {
    const semana = semanaDeLaVersion(vista.contenido, { asignaturas });
    const { estado } = leerEstado();
    const plan = sePuedeCambiar && !vista.sinResolver
      ? recuperarVersionEnEstado(estado, horario.id, vista.id, versiones, { hoy, asignaturas }) : null;
    const resumen = plan && plan.aplicado ? resumenDeRecuperacion(plan.antes, plan.despues, vista) : null;
    return (
      <div className="space-y-3" data-versiones-ver={vista.id}>
        {volver}
        <SectionTitle sub={`${vista.fecha} · ${vista.quien}`}>{vista.nombre || vista.fecha}</SectionTitle>
        <p className="text-xs px-1" style={{ color: COLORS.textMuted }}>Así era «{semana ? semana.nombre : horario.nombre}» en esta versión. Solo para ver.</p>
        <Aviso aviso={aviso} />
        <Card>{semana ? <SemanaDeVersion semana={semana} /> : <p className="text-xs" style={{ color: COLORS.textMuted }}>Esta versión no se puede leer con esta versión de JosStyle.</p>}</Card>
        {vista.sinResolver && <p className="text-xs px-1" style={{ color: COLORS.warning }}>{vista.eliminacionDudosa ? TEXTOS_VERSIONES.eliminacion_dudosa : TEXTOS_VERSIONES.sin_resolver}</p>}
        {plan && !plan.aplicado && <p className="text-xs px-1" data-versiones-no-recuperar={plan.motivo} style={{ color: COLORS.textMuted }}>{plan.texto}</p>}
        {resumen && !confirmando && (
          <PrimaryButton accent={accent} onClick={() => { setAviso(null); setConfirmando(true); }}>Recuperar esta versión</PrimaryButton>
        )}
        {resumen && confirmando && (
          <Card>
            <div data-versiones-confirmar="">
              <p className="text-sm font-semibold mb-1" style={{ color: COLORS.text }}>{resumen.titulo}</p>
              <p className="text-xs mb-1" style={{ color: COLORS.text }}>{resumen.cambio}</p>
              <p className="text-xs mb-1" style={{ color: COLORS.text }}>{resumen.copia}</p>
              <p className="text-xs mb-3" style={{ color: COLORS.textMuted }}>{resumen.noBorra}</p>
              <div className="flex gap-2">
                <PrimaryButton accent={accent} onClick={recuperar}>Recuperar</PrimaryButton>
                <div style={{ width: 110, flexShrink: 0 }}><GhostBtn onClick={() => setConfirmando(false)}>Cancelar</GhostBtn></div>
              </div>
            </div>
          </Card>
        )}
      </div>
    );
  }

  /* ── La lista ── */
  return (
    <div className="space-y-3" data-versiones-horario={horario.id}>
      {volver}
      <SectionTitle sub={archivado ? 'Archivado: solo para ver' : null}>{`Versiones anteriores · ${horario.nombre}`}</SectionTitle>
      <Aviso aviso={aviso} onReintentar={aviso && aviso.opId && !trabajando ? () => reintentar(aviso.opId, aviso.hechoAlConfirmar || 'Versión guardada.') : null} />

      {carga.estado === 'cargando' && <p className="text-xs px-1" style={{ color: COLORS.textMuted }}>Cargando tus versiones…</p>}
      {carga.estado === 'error' && (
        <div className="px-1" data-versiones-error="">
          <p className="text-xs" style={{ color: COLORS.text }}>{TEXTOS_VERSIONES.sin_cargar}</p>
          <button type="button" onClick={releer} className="text-xs font-semibold toque-44" style={{ color: accent }}>Reintentar</button>
        </div>
      )}
      {hist && hist.aviso && (
        <div role="alert" data-versiones-historial={hist.aviso} className="rounded-xl px-3 py-2 text-xs"
          style={{ background: hexToRgba(COLORS.warning, 0.1), border: `1px solid ${hexToRgba(COLORS.warning, 0.35)}`, color: COLORS.text }}>
          <p>{hist.aviso === 'formato_nuevo' ? TEXTOS_VERSIONES.formato_nuevo : TEXTOS_VERSIONES.incompleto}</p>
          {hist.aviso === 'incompleto' && <p className="mt-1">{TEXTOS_VERSIONES.incompleto_mientras}</p>}
        </div>
      )}

      {sePuedeCambiar && formulario === null && (
        <GhostBtn onClick={() => { setAviso(null); setFormulario(nombrePropuesto(hoy)); }}>Guardar una versión</GhostBtn>
      )}
      {sePuedeCambiar && formulario !== null && (
        <Card>
          <div data-versiones-formulario="">
            <Field label="Nombre de la versión">
              <TextInput value={formulario} onChange={(e) => setFormulario(e.target.value)} placeholder={nombrePropuesto(hoy)} />
            </Field>
            <p className="text-xs mb-3" style={{ color: COLORS.textMuted }}>Se guarda tu horario tal como está ahora en tu agenda.</p>
            <div className="flex gap-2">
              <PrimaryButton accent={accent} onClick={guardarVersion}>Guardar la versión</PrimaryButton>
              <div style={{ width: 110, flexShrink: 0 }}><GhostBtn onClick={() => setFormulario(null)}>Cancelar</GhostBtn></div>
            </div>
          </div>
        </Card>
      )}

      {carga.estado === 'lista' && versiones.length === 0 && (
        <p className="text-xs px-1" data-versiones-vacia="" style={{ color: COLORS.textMuted }}>Todavía no hay versiones de este horario.</p>
      )}
      {versiones.length > 0 && (
        <Card>
          <ul className="space-y-1" data-versiones-lista="">
            {versiones.map((v) => {
              const nombreV = v.nombre || v.fecha;
              /* Solo las tuyas, sin nada sin resolver, con el historial modificable, y sin otra cosa en marcha. */
              const gestionable = sePuedeCambiar && !v.automatica && !v.sinResolver && !trabajando;
              return (
                <li key={v.id} data-version={v.id} data-version-quien={v.automatica ? 'automatica' : 'tuya'}>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold break-words" style={{ color: COLORS.text }}>{nombreV}</p>
                      <p className="text-xs" style={{ color: COLORS.textMuted }}>{v.fecha} · {v.quien}</p>
                      {v.sinResolver && <p className="text-xs" style={{ color: COLORS.warning }}>{v.eliminacionDudosa ? TEXTOS_VERSIONES.eliminacion_dudosa : TEXTOS_VERSIONES.sin_resolver}</p>}
                    </div>
                    <button type="button" onClick={() => { setAviso(null); setMenuDe(null); setViendo(v.id); }} aria-label={`Ver la versión «${nombreV}»`}
                      className="rounded-xl px-3 py-2 text-xs font-semibold toque-44 flex-shrink-0"
                      style={{ background: COLORS.surface2, color: COLORS.text, border: `1px solid ${COLORS.border}` }}>
                      Ver
                    </button>
                    {gestionable && (
                      <button type="button" onClick={() => { setRenombrando(null); setEliminando(null); setMenuDe(menuDe === v.id ? null : v.id); }}
                        aria-expanded={menuDe === v.id} aria-label={`Más acciones de la versión «${nombreV}»`}
                        className="flex items-center justify-center rounded-xl toque-44 flex-shrink-0" style={{ color: COLORS.textMuted }}>
                        <MoreHorizontal size={18} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                  {gestionable && menuDe === v.id && !renombrando && !eliminando && (
                    <div className="flex flex-col pt-1" data-version-menu={v.id}>
                      <button type="button" onClick={() => { setAviso(null); setMenuDe(null); setRenombrando({ id: v.id, nombre: v.nombre || '' }); }}
                        aria-label={`Cambiar el nombre de la versión «${nombreV}»`}
                        className="text-left text-xs font-semibold px-1 toque-44" style={{ color: COLORS.text }}>Cambiar el nombre</button>
                      <button type="button" onClick={() => { setAviso(null); setMenuDe(null); setEliminando(v.id); }}
                        aria-label={`Eliminar la versión «${nombreV}»`}
                        className="text-left text-xs font-semibold px-1 toque-44" style={{ color: COLORS.text }}>Eliminar esta versión</button>
                    </div>
                  )}
                  {gestionable && renombrando && renombrando.id === v.id && (
                    <div className="pt-2" data-version-renombrar={v.id}>
                      <Field label="Nombre de la versión">
                        <TextInput value={renombrando.nombre} onChange={(e) => setRenombrando({ id: v.id, nombre: e.target.value })} />
                      </Field>
                      <div className="flex gap-2">
                        <PrimaryButton accent={accent} onClick={guardarNombre}>Guardar el nombre</PrimaryButton>
                        <div style={{ width: 110, flexShrink: 0 }}><GhostBtn onClick={() => setRenombrando(null)}>Cancelar</GhostBtn></div>
                      </div>
                    </div>
                  )}
                  {gestionable && eliminando === v.id && (
                    <div className="mt-2 rounded-xl p-3" role="alert" data-version-eliminar={v.id}
                      style={{ background: COLORS.surface2, border: `1px solid ${COLORS.negative}` }}>
                      <p className="text-sm font-semibold mb-1" style={{ color: COLORS.text }}>{`¿Eliminar la versión «${nombreV}»?`}</p>
                      <p className="text-xs mb-3" style={{ color: COLORS.text }}>Se elimina solo esta versión. Tu horario y las demás versiones no cambian.</p>
                      <div className="flex gap-2">
                        <button type="button" onClick={confirmarEliminar}
                          className="flex-1 rounded-2xl px-3 py-2.5 text-sm font-semibold toque-44 toque-destructivo"
                          style={{ background: COLORS.negative, color: COLORS.textOnAccent }}>
                          Eliminar esta versión
                        </button>
                        <div style={{ width: 110, flexShrink: 0 }}><GhostBtn onClick={() => setEliminando(null)}>Cancelar</GhostBtn></div>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </Card>
      )}
    </div>
  );
}
