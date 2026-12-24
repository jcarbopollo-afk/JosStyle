import React, { useState, useEffect } from 'react';
import {
  Heart, Flame, GraduationCap, Calendar, 
  Moon, Dumbbell, Target, Wallet, Apple, ListTodo, HeartPulse,
  BookOpen, Briefcase, Library, Church, Smartphone,
  Plane, Sun, Home, ClipboardList,
} from 'lucide-react';
import { ChevronDespliegue, CifraQueCambia } from '../components/motion';
import { Plegable } from '../components/layoutMotion';
import { COLORS, MODOS_APP } from '../tokens';
import { calcularDuracion, formatHoras, hexToRgba, diasHasta, formatFecha, todayISO, addDays } from '../lib/helpers';
import { resumenHabito } from '../lib/rachas';
// Entrega 3 · F6 (HC F1) — los textos y el tope del apunte, del enunciado.
import { TEXTOS_APUNTES, MAX_APUNTE } from '../lib/centroDelDia';
/* E3 F29 (PR F7, apartado 19) — el resumen de Productividad en Hoy.
   🚨 *"No convertir Hoy en otra copia de Productividad"*: son cinco líneas y un
   enlace, y cada número lo da la mini-app que lo tiene. */
import { resumenParaHoy } from '../lib/integracionPR';
/* Entrega 3 · F30 (BN) — la fórmula del IMC estaba escrita a mano aquí y en Ajustes; este
   comentario decía literalmente *"misma fórmula exacta que ya usa SettingsView"*, que es la
   forma educada de decir «hay dos». Ahora hay una, y devuelve `null` en vez de un `Infinity`
   cuando falta la altura. */
/* 🏷️ DIST F1 — el nombre del módulo se LEE del catálogo, no se escribe a mano.
   Aquí ponía `titulo="Mi salud"` a pelo, y es exactamente el fallo que la E3 F30
   pagó caro: un renombrado a medias dejó dos botones con el mismo nombre en la
   misma pantalla y solo lo vio Chromium. Con la constante importada, el próximo
   renombrado llega solo. */
import { imcDe, NOMBRE_MODULO as NOMBRE_SALUD } from '../lib/salud';
import { calidadDe, ultimaNoche } from '../lib/sueno';
import { ResumenRachaHoy } from './RachasView';
import { resumenDelDia, eventosDelDia } from '../lib/calendario';
import { estadoExamen, diasHastaLocal } from '../lib/fechasAcademicas';
import { puntuacionDelDia, mensajePuntuacion } from '../lib/puntuacion';
import { saludoCompleto } from '../lib/fotoPerfil';
import { CirculoAvatar } from '../components/avatarPerfil';
import { Card, AIPanel, ScoreGauge, DashboardModuleCard, MiniAccessCard, QuickActionButton, TextInput, PrimaryButton, BotonBorrar } from '../components/ui';
// Fase A4 — Notificaciones reales: los tres avisos automáticos de "Hoy" (Fase 20) son el primer
// caso de uso real de src/lib/notificaciones.js — si Josué activa el permiso del sistema y la
// categoría correspondiente en Ajustes, además de la tarjeta de dentro de la app llega una
// notificación real del navegador. `notificarSiCorresponde` ya comprueba todo lo demás
// (activación global, categoría, horario de descanso, no repetir el mismo aviso el mismo día).
import { notificarSiCorresponde } from '../lib/notificaciones';
/* Entrega 3 · F11 (HC F6) — quién decide qué toca avisar. ⚠️ Mandar sigue siendo
   de `notificarSiCorresponde`: él comprueba el permiso, el interruptor global,
   la categoría y el horario de silencio de la Fase A4 (HT F10, EH F38). */
import { avisosPendientes } from '../lib/avisosPlanificacion';
// Entrega 3 · F9 (HC F4) — el ＋ que comparten Hoy, la Agenda y el Calendario.
import { QuickAdd, FormularioTarea, FormularioEvento, FormularioApunte, BotonAnadir, AvisoAccion } from '../components/quickAdd';
import { transicion } from '../lib/motion';

// Fase 12 — Relación: recordatorio en pantalla principal de la próxima fecha importante.
// Se muestra directo, sin pedir el PIN otra vez — es solo la etiqueta y la cuenta atrás,
// igual de discreto que un recordatorio de calendario; el detalle completo (nombre, lista
// entera, alta/baja) sigue detrás del PinGate en la pestaña Relación.
/* ===========================================================================
   ENTREGA 3 · FASE 6 (HC F1) — EL RESUMEN Y EL PROGRESO DEL DÍA
   ===========================================================================
   Apartado 2: *"4 tareas · 2 eventos · 5 hábitos. Los números deben proceder de
   datos reales."* Apartado 20: *"68 % completado, basado en elementos realmente
   completables"*.

   ⚠️ **Aquí no se cuenta nada**: los dos vienen de `centroDelDia.js`, derivados
   de las entidades originales. Si esta tarjeta dijera un número distinto del de
   Agenda, sería porque alguien contó por su cuenta.

   ⚠️ **Y un día sin nada no se anuncia con tres ceros** (`linea === null`): el
   bloque no se pinta. Un "0 tareas · 0 eventos" todos los domingos es ruido. */
function ResumenDelDia({ resumen, progreso, accent, onVerTodas }) {
  if (!resumen || resumen.vacio) return null;
  return (
    <Card style={{ padding: '0.85rem 1.1rem' }}>
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-wide" style={{ color: COLORS.textMuted }}>Hoy</p>
          <p className="text-sm font-semibold mt-0.5" style={{ color: COLORS.text }}>{resumen.linea}</p>
        </div>
        {/* Apartado 20 — solo si hay algo completable. Sin nada que completar no
            hay porcentaje: un 0 % de un día en el que no tocaba nada es un
            reproche (la lección de EH F8). */}
        {progreso?.porcentaje !== null && progreso?.porcentaje !== undefined && (
          <div className="text-right flex-shrink-0">
            <p className="text-lg font-extrabold leading-none" style={{ color: progreso.completo ? COLORS.positive : accent, fontFamily: "'Manrope', sans-serif" }}>
              <CifraQueCambia valor={progreso.porcentaje} modo="cuenta">{progreso.porcentaje}</CifraQueCambia> %
            </p>
            <p className="text-[10px] mt-0.5" style={{ color: COLORS.textMuted }}>
              <CifraQueCambia valor={progreso.hechos}>{progreso.hechos}</CifraQueCambia>/{progreso.total} hechos
            </p>
          </div>
        )}
      </div>
      {/* E3 F9, apartado 18 — *"Ver todas → abrir Agenda filtrada por tareas del
          día. No crear una nueva pantalla."* Lleva a la agenda del día, que ya
          existe desde la E3 F7. */}
      {onVerTodas && (
        <button onClick={onVerTodas} className="text-xs font-semibold mt-2 toque-44" style={{ color: accent }}>
          Ver todas →
        </button>
      )}
    </Card>
  );
}

/* ===========================================================================
   APUNTES DE HOY (apartado 17)
   ===========================================================================
   *"Escribe algo que no quieras olvidar. […] Inicialmente son simplemente
   apuntes."* Un campo y una lista, sin categoría ni prioridad: *"no obligar a
   clasificarlo antes"* (apartado 16).

   🚨 **`TextInput` reparte sus props tal cual, así que `onChange` recibe el
   EVENTO, no el valor.** `onChange={setTexto}` guarda el evento entero en el
   estado, la pantalla se pinta perfecta y no funciona. Pasó en EH F36 y F37 a la
   vez, y lo cazó Chromium. */
function ApuntesDeHoy({ apuntes, accent, onAdd, onDelete }) {
  const [texto, setTexto] = useState('');
  const guardar = () => { if (texto.trim()) { onAdd(texto); setTexto(''); } };
  return (
    <Card>
      <p className="text-sm font-semibold" style={{ color: COLORS.text }}>{TEXTOS_APUNTES.titulo}</p>
      <p className="text-xs mt-0.5 mb-2" style={{ color: COLORS.textMuted }}>{TEXTOS_APUNTES.invita}</p>
      <div className="flex items-center gap-2">
        <TextInput
          value={texto}
          onChange={(ev) => setTexto(ev.target.value)}
          onKeyDown={(ev) => { if (ev.key === 'Enter') guardar(); }}
          placeholder={TEXTOS_APUNTES.campo}
          maxLength={MAX_APUNTE}
          style={{ flex: 1 }}
          aria-label={TEXTOS_APUNTES.campo}
        />
        <div style={{ width: 96 }}>
          <PrimaryButton accent={accent} onClick={guardar}>{TEXTOS_APUNTES.guardar}</PrimaryButton>
        </div>
      </div>
      {apuntes.length === 0
        ? <p className="text-xs mt-2" style={{ color: COLORS.textMuted }}>{TEXTOS_APUNTES.vacio}</p>
        : (
          <div className="mt-2 space-y-1">
            {apuntes.map((a) => (
              <div key={a.id} className="flex items-start gap-2">
                <p className="text-xs flex-1 leading-relaxed" style={{ color: COLORS.text }}>{a.texto}</p>
                <BotonBorrar onClick={() => onDelete(a.id)} label="Eliminar apunte" />
              </div>
            ))}
          </div>
        )}
    </Card>
  );
}

function RecordatorioPareja({ relacion, accent }) {
  if (!relacion || relacion.fechas.length === 0) return null;
  const proxima = [...relacion.fechas].sort((a, b) => diasHasta(a.fecha) - diasHasta(b.fecha))[0];
  const dias = diasHasta(proxima.fecha);
  const cuando = dias === 0 ? 'hoy' : dias === 1 ? 'mañana' : `en ${dias} días`;
  return (
    <Card className="flex items-center gap-3" style={{ padding: '0.85rem 1.1rem' }}>
      <Heart size={16} style={{ color: accent, flexShrink: 0 }} fill={accent} />
      <p className="text-sm" style={{ color: COLORS.text }}>
        <span className="font-semibold">{proxima.etiqueta}</span> {cuando} <span style={{ color: COLORS.textMuted }}>({formatFecha(proxima.fecha)})</span>
      </p>
    </Card>
  );
}

// Ampliación del Dashboard — Acceso a Agenda: Calendario y Agenda pasan a ser dos accesos
// independientes desde "Hoy" (apartado 1/3/4 del paréntesis de la especificación — "Dashboard →
// Agenda", nunca "Dashboard → Calendario → Agenda" como sub-apartado). No se ha creado ningún
// módulo de datos ni pestaña nueva para Agenda: sigue siendo el mismo toggle Mes/Agenda que ya
// vive dentro de `CalendarView.jsx` desde la Fase 3 del Calendario Universal — lo que cambia es
// que ahora se puede llegar directamente a la vista Agenda de un solo toque desde "Hoy", vía el
// mismo mecanismo de `foco` ya usado por el resto del Dashboard (`{ vista: 'agenda' }`), sin
// tener que entrar primero al Calendario y tocar el interruptor a mano. Se muestran juntos, en
// dos mitades de una misma fila — mismo criterio de "acceso discreto, nunca invasivo" que ya
// tenía el antiguo `AccesoCalendario`, ahora repartido en dos en vez de uno solo, sin ocupar más
// alto que antes.
function AccesoCalendarioYAgenda({ calendario, derivadosCalendario, accent, onNavegar }) {
  // Fase 2 — mismo criterio que CalendarView.jsx: unión de eventos propios + derivados de solo
  // lectura (Objetivos/Estudios/Entrenamiento/Productividad), calculada en cada render. Mismo
  // límite ya aceptado desde entonces: no expande recurrencias aquí (cálculo barato de Dashboard,
  // igual que el resto de resúmenes de esta pantalla) — una serie recurrente cuenta en su fecha
  // ancla, no en cada ocurrencia futura; el propio Calendario/Agenda sí las expande de verdad.
  const eventos = [...(calendario?.eventos || []), ...(derivadosCalendario || [])];
  const resumenHoy = calendario ? resumenDelDia(eventos, todayISO()) : null;
  const pendientesHoy = eventosDelDia(eventos, todayISO()).length;
  const cardStyle = { background: COLORS.surface, border: `1px solid ${COLORS.border}`, padding: '0.75rem 0.9rem' };
  return (
    <div className="grid grid-cols-2 gap-2">
      <button onClick={() => onNavegar('calendario')} className="w-full text-left rounded-3xl transition-transform active:scale-[0.96]" style={cardStyle}>
        <p className="text-xs font-semibold flex items-center gap-1.5 mb-0.5" style={{ color: COLORS.textMuted }}>
          <Calendar size={13} style={{ color: accent, flexShrink: 0 }} /> Calendario
        </p>
        <p className="text-xs truncate" style={{ color: COLORS.text }}>{resumenHoy || 'Nada hoy'}</p>
      </button>
      <button onClick={() => onNavegar('calendario', { vista: 'agenda' })} className="w-full text-left rounded-3xl transition-transform active:scale-[0.96]" style={cardStyle}>
        <p className="text-xs font-semibold flex items-center gap-1.5 mb-0.5" style={{ color: COLORS.textMuted }}>
          <ClipboardList size={13} style={{ color: accent, flexShrink: 0 }} /> Agenda
        </p>
        <p className="text-xs truncate" style={{ color: COLORS.text }}>
          {pendientesHoy > 0 ? `${pendientesHoy} ${pendientesHoy === 1 ? 'cosa pendiente' : 'cosas pendientes'} hoy` : 'Nada pendiente hoy'}
        </p>
      </button>
    </div>
  );
}

// Fase 20 — primera de 2-3 automatizaciones fijas del Prompt Maestro original (no un motor
// genérico "si X entonces Y" todavía, solo esta regla concreta): si dormiste menos de 7h,
// sugiere una sesión más suave hoy y adelantar la hora de dormir esta noche. Se calcula al
// vuelo a partir de datos que ya existen — no guarda nada nuevo.
function AvisoSuenoCorto({ ultimoSueno, accent, notificaciones }) {
  const horas = ultimoSueno ? calcularDuracion(ultimoSueno.horaDormir, ultimoSueno.horaDespertar) : null;
  // `horas !== null` es imprescindible, no defensivo de más: en JavaScript `null < 7` es
  // `true`, así que un registro de sueño sin horas habría mostrado "Dormiste poco esta
  // noche · null h" y, peor, disparado una notificación real por un dato que no existe.
  const activo = horas !== null && horas < 7;
  useEffect(() => {
    if (!activo) return;
    notificarSiCorresponde(notificaciones, 'sueno', 'sueno-corto', 'Dormiste poco esta noche', `${horas} h — hoy quizá compense una sesión de entreno más suave.`);
  }, [activo]);
  if (!activo) return null;
  return (
    <Card style={{ padding: '0.85rem 1.1rem', border: `1px solid ${hexToRgba(accent, 0.35)}`, background: hexToRgba(accent, 0.06) }}>
      <p className="text-sm" style={{ color: COLORS.text }}>
        Anoche dormiste <span className="font-semibold">{horas} h</span> — hoy quizá compense una sesión de entreno más suave, y esta noche adelantar un poco la hora de dormir.
      </p>
    </Card>
  );
}

// Fase 20 — segunda automatización fija: si un hábito con racha en marcha (3+ días) no se ha
// marcado ni hoy ni ayer, un tercer día sin marcar la rompería a 1 (ver alternarHabitoHoy en
// lib/rachas.js, regla `diaria_con_gracia`) — aviso discreto para que le dé tiempo a decidir.
// Calculado al vuelo sobre productividad.habitos, nada nuevo que guardar.
function AvisoRachaEnRiesgo({ productividad, accent, notificaciones }) {
  const hoy = todayISO();
  const ayer = addDays(hoy, -1);
  // RA Fase 1 — la racha se deriva del historial; antes se leía el contador guardado,
  // que podía no cuadrar con los días realmente marcados.
  const enRiesgo = productividad
    ? productividad.habitos
        .map((h) => ({ ...h, dias: resumenHabito(h, hoy).actual }))
        .filter((h) => h.dias >= 3 && !h.historial[hoy] && !h.historial[ayer])
        .sort((a, b) => b.dias - a.dias)[0]
    : null;
  useEffect(() => {
    if (!enRiesgo) return;
    notificarSiCorresponde(notificaciones, 'productividad', `racha-riesgo-${enRiesgo.id || enRiesgo.nombre}`, 'Una racha está en riesgo', `"${enRiesgo.nombre}" (${enRiesgo.dias} días) se rompe si no la marcas hoy.`);
  }, [enRiesgo && enRiesgo.id, enRiesgo && enRiesgo.nombre]);
  if (!productividad) return null;
  if (!enRiesgo) return null;
  return (
    <Card style={{ padding: '0.85rem 1.1rem', border: `1px solid ${hexToRgba(accent, 0.35)}`, background: hexToRgba(accent, 0.06) }}>
      <p className="text-sm flex items-center gap-2" style={{ color: COLORS.text }}>
        <Flame size={15} style={{ color: accent, flexShrink: 0 }} />
        Tu racha de <span className="font-semibold">"{enRiesgo.nombre}"</span> ({enRiesgo.dias} días) se rompe si no la marcas hoy.
      </p>
    </Card>
  );
}

/* E3 F29 (PR F7, apartado 19) — *"Hoy debe poder mostrar un resumen compacto…
   Al pulsar: entrar directamente en Productividad."*

   🚨 **Ni un número se calcula aquí**: `resumenParaHoy` le pregunta a cada
   mini-app por su propia función, y devuelve **solo las líneas que tienen algo
   que decir**. Con nada que contar, no se pinta la tarjeta — nunca un cero. */
function ResumenProductividadHoy({ productividad, objetivos, accent, onNavegar }) {
  if (!productividad) return null;
  const r = resumenParaHoy({ productividad, objetivos });
  if (r.vacio) return null;
  return (
    <button
      onClick={() => onNavegar && onNavegar(r.destino)}
      aria-label="Abrir Productividad"
      className="w-full text-left rounded-3xl transition-transform active:scale-[0.96]"
    >
      <Card style={{ padding: '0.85rem 1.1rem' }}>
        <p className="text-xs font-semibold" style={{ color: COLORS.textMuted }}>PRODUCTIVIDAD</p>
        {r.lineas.map((l) => (
          <p key={l} className="text-sm mt-0.5" style={{ color: COLORS.text }}>{l}</p>
        ))}
      </Card>
    </button>
  );
}

/* 🐛 Corrección 002 — los exámenes que Hoy tiene por delante, leídos COMO LOS LEE ESTUDIOS: sin los ya
   marcados «Realizado» (su estado se guarda en el examen) y con los días contados en fecha LOCAL contra
   hoy (`diasHastaLocal`, la misma cuenta de la tarjeta de Estudios), no contra la hora del reloj. Antes
   la tarjeta «Estudios» y el aviso de horas seguían enseñando un examen ya hecho, y cada uno contaba los
   días a su manera. Un examen sin fecha no tiene días: no entra. Solo lee: no guarda nada. */
function examenesPorDelante(estudios, hoy = todayISO()) {
  return (estudios?.examenes || [])
    .filter((ex) => ex && estadoExamen(ex.estado).id !== 'realizado')
    .map((ex) => ({ ex, dias: diasHastaLocal(hoy, ex.fecha) }))
    .filter((x) => Number.isFinite(x.dias) && x.dias >= 0)
    .sort((a, b) => a.dias - b.dias || (a.ex.hora || '99:99').localeCompare(b.ex.hora || '99:99'));
}

// Fase 20 — tercera automatización fija: examen dentro de los próximos 3 días sin ninguna hora
// de estudio registrada en los últimos 7 días para esa misma asignatura. Calculado al vuelo
// sobre estudios.examenes/horas, sin guardar nada nuevo — mismo criterio que AvisoSuenoCorto.
function AvisoExamenSinHoras({ estudios, accent, notificaciones }) {
  const cutoff7 = addDays(todayISO(), -7);
  const proximo = estudios
    ? examenesPorDelante(estudios).filter((x) => x.dias <= 3)[0]
    : null;
  const horasRecientes = proximo
    ? (estudios.horas || [])
        .filter((h) => h.asignaturaId === proximo.ex.asignaturaId && h.fecha >= cutoff7)
        .reduce((s, h) => s + Number(h.horas || 0), 0)
    : 0;
  const activo = !!proximo && horasRecientes === 0;
  useEffect(() => {
    if (!activo) return;
    notificarSiCorresponde(notificaciones, 'estudios', `examen-sin-horas-${proximo.ex.id || proximo.ex.tema || proximo.ex.fecha}`, 'Examen próximo sin horas registradas', `Examen${proximo.ex.tema ? ` de "${proximo.ex.tema}"` : ''} ${proximo.dias === 0 ? 'hoy' : `en ${proximo.dias} días`} — no has registrado horas de estudio esta semana.`);
  }, [activo]);
  if (!estudios) return null;
  if (!proximo) return null;
  if (horasRecientes > 0) return null;
  return (
    <Card style={{ padding: '0.85rem 1.1rem', border: `1px solid ${hexToRgba(accent, 0.35)}`, background: hexToRgba(accent, 0.06) }}>
      <p className="text-sm flex items-center gap-2" style={{ color: COLORS.text }}>
        <GraduationCap size={15} style={{ color: accent, flexShrink: 0 }} />
        Examen{proximo.ex.tema ? ` de "${proximo.ex.tema}"` : ''} {proximo.dias === 0 ? 'hoy' : `en ${proximo.dias} días`} — todavía no has registrado horas de estudio de esa asignatura esta semana.
      </p>
    </Card>
  );
}

// Ajuste del indicador de contexto — Viaje/Vacaciones/Exámenes: antes `ModoBanner` mostraba
// siempre (cuando había un modo activo) un bloque de 2-4 líneas con todos los consejos a la vez,
// empujando el resto del Dashboard hacia abajo. Ahora es un indicador compacto tipo acordeón,
// cerrado por defecto (apartado 2: icono + estado + indicador de expansión, nada más) — igual de
// alto que cualquier otra fila compacta del Dashboard cuando está cerrado (apartado 6), y solo
// crece cuando el propio usuario lo pide (apartado 7). Mismo componente para los tres modos y
// para "Rutina normal" (apartado 5: el indicador está siempre visible, no solo cuando hay un modo
// especial activo — "Rutina normal" es un estado más, no la ausencia del componente).
const MODO_ICONOS = { viaje: Plane, vacaciones: Sun, examenes: GraduationCap };

// Entrega 2 · BI Fase 1 — Rediseño del desplegable de situación.
//
// EL HUECO REAL QUE TENÍA
// El acordeón (cerrado por defecto, altura mínima, transición de `grid-template-rows` 0fr↔1fr)
// ya estaba desde v1.21.0, así que la parte de "compacto → expandido con animación fluida" no
// hacía falta rehacerla. Lo que fallaba era otra cosa, y es lo que pide el apartado 5 de la
// especificación: **al abrirlo solo se podían LEER consejos**. Para cambiar de situación había
// que salir de Inicio, ir a Más → Personalización y buscar el selector de modo. El estado
// esperado del apartado 14 muestra justo lo contrario: cada situación con sus opciones dentro
// del propio desplegable.
//
// QUÉ SE REUTILIZA (decisión D2-07: integrar, no crear un sistema nuevo)
// Ni un dato nuevo. Misma clave `personalizacion.modo`, mismo `setModoApp` de App.jsx —el que
// ya hace el toggle— y mismos textos de `MODOS_APP` en tokens.js. Desde aquí y desde
// Personalización se toca exactamente el mismo interruptor.
//
// POR QUÉ EL BOTÓN DEJA DE ENVOLVERLO TODO
// Antes el componente entero era un `<button>`. Al meter dentro los botones de situación eso
// habría dado botones anidados: HTML inválido, y en iOS el toque interior se lo come el
// exterior. Ahora la cabecera es el botón (con `aria-expanded`/`aria-controls`, apartado 10) y
// el contenido es un hermano.
function IndicadorContexto({ modo, onSetModo, accent }) {
  const [expandido, setExpandido] = useState(false);
  const activo = MODOS_APP.find((m) => m.id === modo);
  const Icono = activo ? (MODO_ICONOS[activo.id] || Plane) : Home;
  const etiqueta = activo ? activo.label : 'Rutina normal';
  const consejos = activo ? activo.tips : [];
  const idPanel = 'panel-situacion-actual';

  return (
    <div className="rounded-3xl overflow-hidden" style={{ background: COLORS.surface, border: `1px solid ${COLORS.border}` }}>
      <button
        onClick={() => setExpandido((s) => !s)}
        aria-expanded={expandido}
        aria-controls={idPanel}
        className="w-full text-left transition-transform active:scale-[0.98]"
        style={{ padding: '0.8rem 1.1rem' }}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-2 text-sm font-semibold min-w-0" style={{ color: COLORS.text }}>
            <Icono size={16} style={{ color: accent, flexShrink: 0 }} />
            <span className="truncate">{etiqueta}</span>
          </span>
          {/* Apartado 4: la flecha rota, no cambia de golpe — mismo icono y misma transición que
              ya usan SkillCard/RutinaCard/AsignaturaCard/ExamenItem, para que esto se sienta
              parte del lenguaje visual de siempre y no un componente pegado después. */}
          <ChevronDespliegue abierto={expandido} size={16} style={{ color: COLORS.textMuted }} />
        </div>
      </button>

      {/* Apartado 3 y 13: el espacio ocupado cambia FÍSICAMENTE. `grid-template-rows` 0fr↔1fr
          anima la altura real sin medirla a mano ni reservar de antemano el alto del estado
          abierto; cerrado no queda ni un píxel de hueco.

          🚨 SC F1 — `minHeight: 0` NO ES ADORNO: ES LO QUE HACÍA QUE EN EL iPHONE QUEDARA UN
          CUADRADO VACÍO DEBAJO. Un elemento de rejilla nace con `min-height: auto`, que significa
          "no te encojas por debajo de tu contenido". Con la fila a `0fr` el navegador tiene dos
          órdenes contradictorias —"mide cero" y "no bajes de tu contenido"— y Safari resuelve a
          favor de la segunda: el contenido no se VE (por el `overflow: hidden`) pero **sigue
          ocupando su alto**. Chrome resuelve a favor de la primera, y por eso en el ordenador se
          veía perfecto y en el móvil no. Esto es la causa, no un parche: no hay ni una altura fija,
          ni un `max-height`, ni un `@media` — el alto cerrado sigue siendo el del contenido
          compacto y el abierto el del contenido entero, en móvil pequeño, tablet y escritorio. */}
      <div
        id={idPanel}
        role="region"
        aria-label="Opciones de la situación actual"
        style={{ display: 'grid', gridTemplateRows: expandido ? '1fr' : '0fr', transition: transicion('grid-template-rows', 'medium') }}
      >
        <div style={{ overflow: 'hidden', minHeight: 0 }}>
          <div
            style={{
              opacity: expandido ? 1 : 0,
              transform: expandido ? 'none' : 'translateY(calc(-1 * var(--motion-dist-micro)))',
              transition: `${expandido ? transicion('opacity', 'medium', 'standard', { retraso: 'ultraFast' }) : transicion('opacity', 'ultraFast')}, ${transicion('transform', 'medium')}`,
              padding: '0 1.1rem 0.9rem',
            }}
          >
            <div style={{ borderTop: `1px solid ${COLORS.border}`, paddingTop: '0.8rem' }}>
              {/* Apartado 5: las opciones que ya existían, aquí dentro. Tocar la situación activa
                  la desactiva (vuelve a Rutina normal) — es el mismo toggle de Personalización,
                  no una segunda regla. `aria-pressed` porque son interruptores, no navegación. */}
              <div className="flex gap-2 flex-wrap">
                {MODOS_APP.map((m) => {
                  const esActivo = modo === m.id;
                  const IconoModo = MODO_ICONOS[m.id] || Plane;
                  return (
                    <button
                      key={m.id}
                      onClick={() => onSetModo(m.id)}
                      aria-pressed={esActivo}
                      className="flex items-center gap-1.5 text-xs px-3 py-2 rounded-xl font-semibold transition-transform active:scale-95"
                      style={{
                        background: esActivo ? accent : COLORS.surface2,
                        color: esActivo ? COLORS.textOnAccent : COLORS.textMuted,
                        border: `1px solid ${esActivo ? accent : COLORS.border}`,
                      }}
                    >
                      <IconoModo size={12} /> {m.label}
                    </button>
                  );
                })}
              </div>

              {consejos.length > 0 ? (
                <ul className="space-y-1 mt-3">
                  {consejos.map((t, i) => (
                    <li key={i} className="text-xs leading-relaxed" style={{ color: COLORS.textMuted }}>· {t}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs mt-3" style={{ color: COLORS.textMuted }}>
                  Estás en tu rutina normal. Activa una situación si estos días son distintos.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Puntuación del día. Sustituye a la tarjeta anterior, que mostraba un número fijo sin relación
// con el día actual (ver src/lib/puntuacion.js). Tres diferencias que importan:
//
//   1. El número cambia cada día de verdad, y sale de áreas que Josué realmente usa.
//   2. Se puede desplegar para ver EXACTAMENTE de dónde sale — misma regla de honestidad que
//      rige los paneles de IA ("cita en qué dato te apoyas"). Un número sin explicación en la
//      pantalla principal es justo lo que este proyecto evita en todas partes.
//   3. Cuando todavía no hay datos no enseña un 0 desmotivador: lo dice y ya está.
//
// Sin puntos acumulables, sin niveles y sin premios: es una foto del día que se reinicia sola
// cada mañana y no se guarda en ningún sitio (reglas 33/34 — no sobregamificar).
function TarjetaPuntuacion({ puntuacion, mensaje, accent }) {
  const [expandido, setExpandido] = useState(false);
  const fondo = { background: `radial-gradient(circle at 25% 20%, ${hexToRgba(accent, 0.16)}, ${COLORS.surface} 65%)` };

  // Usuario sin datos todavía: una sola línea honesta, sin rueda ni cifra inventada.
  if (!puntuacion.hayDatos) {
    return (
      <Card style={fondo}>
        <p className="text-sm font-semibold" style={{ color: COLORS.text }}>Tu día</p>
        <p className="text-xs mt-1" style={{ color: COLORS.textMuted }}>{mensaje}</p>
      </Card>
    );
  }

  /* 🐛 P4 (2026-10-18) — EN EL iPHONE Y EL iPAD LA TARJETA SE QUEDABA CON EL ALTO DE ABIERTA.
     El desglose vivía DENTRO del `<button>` y se plegaba con `grid-template-rows: 0fr` + opacidad 0,
     siempre montado. WebKit mide un `<button>` por el contenido de dentro, y ahí la fila a `0fr` seguía
     aportando su alto: la tarjeta salía grande con la lista invisible, y al pulsar solo cambiaba la
     opacidad (sin transición de tamaño). En Chromium la fila sí se quedaba en cero, por eso en el
     ordenador iba bien. El `minHeight: 0` de la SC F1 no bastaba aquí: el problema era el botón.
     Ahora el botón es solo la cabecera (con `aria-expanded`) y el desglose va FUERA, en `Plegable`
     (MS F10): cerrado NO ESTÁ en la página —no puede dejar hueco en ningún navegador—, se abre
     creciendo y se cierra encogiendo antes de desmontarse. Igual que `IndicadorContexto`, que ya
     tenía el desplegable fuera de su botón y no fallaba. */
  return (
    <Card style={{ ...fondo, padding: 0, overflow: 'hidden' }}>
      <button
        onClick={() => setExpandido((s) => !s)}
        aria-expanded={expandido}
        aria-controls="puntuacion-desglose"
        data-puntuacion-cabecera
        className="w-full text-left transition-transform active:scale-[0.99]"
        style={{ padding: '1.1rem 1.25rem' }}
      >
        <div className="flex items-center gap-5">
          <ScoreGauge value={puntuacion.valor} accent={accent} />
          <div className="min-w-0 flex-1">
            <p className="text-3xl font-extrabold" style={{ color: COLORS.text, fontFamily: "'Manrope', sans-serif" }}>
              {/* MS F4 — la cifra cuenta al ritmo del aro (`cinematic`): 72 → 73 se ve llegar. */}
              <CifraQueCambia valor={puntuacion.valor} modo="cuenta" duracion="cinematic">{puntuacion.valor}</CifraQueCambia><span className="text-base font-medium" style={{ color: COLORS.textMuted }}>/100</span>
            </p>
            <p className="text-xs mt-1" style={{ color: COLORS.textMuted }}>{mensaje}</p>
            <p className="text-xs mt-0.5 flex items-center gap-1" style={{ color: COLORS.textMuted, opacity: 0.75 }}>
              <CifraQueCambia valor={puntuacion.hechos}>{puntuacion.hechos}</CifraQueCambia> de {puntuacion.total} hoy
              <ChevronDespliegue abierto={expandido} size={13} />
            </p>
          </div>
        </div>
      </button>
      <Plegable abierto={expandido} id="puntuacion-desglose" data-puntuacion-desglose="" style={{ padding: '0 1.25rem 1.1rem' }}>
        {() => (
          <>
            <ul className="space-y-1">
              {puntuacion.detalle.map((d) => (
                <li key={d.id} className="text-xs flex items-center gap-2" style={{ color: d.hecho ? COLORS.text : COLORS.textMuted }}>
                  <span style={{ color: d.hecho ? COLORS.positive : COLORS.textMuted, flexShrink: 0 }}>{d.hecho ? '✓' : '·'}</span>
                  {d.etiqueta}
                </li>
              ))}
            </ul>
            <p className="text-xs mt-2.5 leading-relaxed" style={{ color: COLORS.textMuted, opacity: 0.8 }}>
              Solo cuentan las áreas en las que ya registras cosas. Se reinicia cada día.
            </p>
          </>
        )}
      </Plegable>
    </Card>
  );
}

// Ampliación del Dashboard — Centro de Control: a qué módulo pertenece cada id de "métrica
// favorita" (Fase 19) — se usa solo para que las tarjetas de favoritas, que ya existían, también
// se puedan pulsar (apartado 3: "siempre que una tarjeta represente una funcionalidad existente,
// debe poder pulsarse") sin tener que rehacer esa fase entera.
const MODULO_DE_FAVORITA = {
  peso: 'salud', hucha: 'economia', racha_habito: 'productividad',
  proximo_objetivo: 'objetivos', animo_medio: 'diario', sesiones_concentracion: 'bienestar',
};

function ultimoPorFechaLocal(lista) {
  if (!lista || lista.length === 0) return null;
  return [...lista].sort((a, b) => (a.fecha < b.fecha ? 1 : -1))[0];
}

export default function DashboardView({
  perfil, sueno, calistenia, futbol, fitness, economia, relacion, favoritas, productividad, estudios, modo, onSetModo, notificaciones,
  calendario, derivadosCalendario,
  // Ampliación del Dashboard — Centro de Control
  salud, objetivos, nutricion, negocio, diario, biblioteca, fe, bienestar, resumenes, dashboardOcultos, modulosDesactivados, onNavegar,
  rachas,
  // Entrega 3 · F6 (HC F1) — el resumen y el progreso vienen DERIVADOS de App.jsx;
  // los apuntes son lo único que se guarda, y también llegan calculados.
  resumenHoy, progresoHoy, apuntesHoy, onAddApunte, onDeleteApunte,
  /* Entrega 3 · F9 (HC F4) — el ＋ global. Desde Hoy la fecha es HOY y no se
     vuelve a preguntar (apartado 2), y lo que se crea son entidades de siempre:
     `addTarea` y `addEvento`, no una lista del Dashboard (apartados 17 y 18). */
  onAddTarea, onAddEvento,
  accent,
}) {
  /* E3 F9 — el ＋ de Hoy. `null` = cerrado; si no, el id del tipo que se está
     creando. ⚠️ Desde Hoy la fecha es HOY: el apartado 2 dice *"no obligar a
     seleccionar nuevamente la fecha"*. */
  /* Entrega 3 · F11 (HC F6) — el reloj de los avisos. Se mira cada minuto porque
     un aviso de las 16:45 no puede esperar a que Josué toque algo.
     🚨 Y `avisosPendientes` NO manda nada: devuelve qué toca, y `notificarSiCorresponde`
     decide si se puede (apartados 9, 10, 13 y 22). */
  const [minutoAvisos, setMinutoAvisos] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setMinutoAvisos((m) => m + 1), 60000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const pendientes = avisosPendientes({ calendario, productividad });
    pendientes.forEach((av) => {
      notificarSiCorresponde(notificaciones, av.categoria, av.id, av.titulo, av.cuerpo);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [minutoAvisos, calendario, productividad, notificaciones]);

  const [creandoHoy, setCreandoHoy] = useState(false);
  const [formHoy, setFormHoy] = useState(null); // null | 'tarea' | 'evento' | 'recordatorio' | 'apunte'
  const [avisoHoy, setAvisoHoy] = useState(null);

  const hora = new Date().getHours();
  // ⚠️ El saludo por hora se queda tal cual: funcionaba. Lo que cambia es de dónde
  // sale el NOMBRE. Antes esta pantalla hacía `perfil.nombre.split(' ')[0]` por su
  // cuenta, así que el campo «Nombre mostrado» de Ajustes —que existe desde la
  // Fase A2 y promete *"Se usará el nombre"*— no lo leía nadie. `saludoCompleto`
  // es la única respuesta, y sin nombre no deja la coma colgando.
  const saludo = hora < 6 ? 'Buenas noches' : hora < 12 ? 'Buenos días' : hora < 20 ? 'Buenas tardes' : 'Buenas noches';
  const fechaHoy = new Date().toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });

  /* 🐛 v3.161.3 — la última noche por su FECHA, no la última guardada: apuntar hoy una noche de la semana
     pasada la ponía en Inicio como si fuera la de anoche (y el aviso de «dormiste poco» saltaba por ella). */
  const ultimoSueno = ultimaNoche(sueno);
  const habilidadesActivas = Object.values(calistenia).filter((s) => s.nivel > 0).length;

  // Puntuación del día — ver src/lib/puntuacion.js para el porqué del cambio. Resumido: la
  // fórmula anterior sumaba puntos por tener datos "alguna vez", así que se quedaba clavada en
  // 100 para siempre mientras la etiqueta seguía diciendo "de hoy". Ahora es el porcentaje de
  // las áreas que Josué realmente usa que ha registrado HOY, y viene con su desglose para poder
  // explicarlo en vez de mostrar un número a secas.
  const puntuacion = puntuacionDelDia(
    { sueno, calistenia, futbol, fitness, nutricion, productividad, diario, estudios, salud },
    undefined,
    // Un módulo desactivado no cuenta para la puntuación (Entrega 2 · ME Fase 1): si Josué ha
    // dicho que no usa Sueño, bajarle la nota por no registrarlo sería justo lo contrario.
    modulosDesactivados || [],
  );
  const mensajeScore = mensajePuntuacion(puntuacion);

  // Qué módulos se ven en "Hoy". `oculto(id)` es el único sitio que lo decide, y consulta DOS
  // listas distintas que responden a preguntas distintas:
  //
  //   · `modulosDesactivados` (`personalizacion.ocultos`) — "no uso este apartado". Lo decide el
  //     centro de módulos (Entrega 2 · ME Fase 1) y afecta a TODA la app: hubs, Dashboard,
  //     accesos rápidos. Antes de esta fase solo filtraba los hubs, así que un módulo desactivado
  //     seguía apareciendo aquí — justo lo que la especificación prohíbe ("la interfaz debe
  //     reconstruirse automáticamente según los módulos activos").
  //
  //   · `dashboardOcultos` — "sí uso este apartado, pero no quiero verlo en Hoy". Es una
  //     preferencia de pantalla, más fina, y sigue teniendo sentido por separado.
  //
  // Se mantienen separadas a propósito: fusionarlas obligaría a elegir entre "desactivar de todo"
  // y "quitar solo de Hoy", y son dos cosas que un usuario quiere poder hacer por separado.
  const ocultos = dashboardOcultos || [];
  const desactivados = modulosDesactivados || [];
  const oculto = (id) => ocultos.includes(id) || desactivados.includes(id);

  // Catálogo de acciones rápidas, filtrado por los módulos activos. Solo entran las cuatro que
  // tienen un formulario de alta de un paso y sin ambigüedad sobre qué se crea (a diferencia de,
  // por ejemplo, "+ Entreno", que exigiría elegir antes entre 7 habilidades o un partido).
  const accionesRapidas = [
    { id: 'sueno', modulo: 'sueno', icon: Moon, label: 'Sueño', foco: { accion: 'registrar' } },
    { id: 'gasto', modulo: 'economia', icon: Wallet, label: 'Gasto', foco: { accion: 'nuevoMovimiento' } },
    { id: 'tarea', modulo: 'productividad', icon: ListTodo, label: 'Tarea', foco: { sub: 'tareas', accion: 'nueva' } },
    { id: 'objetivo', modulo: 'objetivos', icon: Target, label: 'Objetivo', foco: { accion: 'nuevo' } },
  ].filter((a) => !oculto(a.modulo));

  // ---------- Nivel 1: lo que Josué necesita saber nada más abrir la app ----------
  // Objetivo más próximo sin cumplir (apartado 4/6/22: "Dashboard → Objetivo específico", no solo
  // al módulo) — mismo orden que ya usa ObjectivesView (orden de creación), no se inventa una
  // prioridad nueva.
  const objetivoDestacado = (objetivos?.lista || []).find((o) => !o.cumplido) || null;
  const totalObjetivos = objetivos?.lista?.length || 0;
  const objetivosCumplidos = objetivos?.lista?.filter((o) => o.cumplido).length || 0;

  // Examen más próximo (apartado 6: "Examen de Biología — 3 días → abrir directamente el examen").
  const examenDestacado = examenesPorDelante(estudios)[0] || null;

  /* 🐛 Fase 1B (CX-12) — la tarjeta «Entreno» enseñaba la habilidad de calistenia «destacada»,
     que ya no se puede registrar: vacía para quien entrena a diario en Fitness y congelada para
     quien la tenía guardada. Ahora dice el último entrenamiento COMPLETADO de Fitness, con el
     mismo resumen que la tarjeta del hub de Bienestar (`resumenesHub.js`, caso `entreno`): una
     sola lectura, no dos que puedan decir cosas distintas. */
  const rEntreno = resumenes?.entreno;
  const hayEntreno = rEntreno?.estado === 'activo';

  // ---------- Nivel 2: relevante pero no crítico ----------
  // Tarea pendiente más próxima (apartado 6: "Trabajo de Biología pendiente → abrir esa tarea").
  const tareaDestacada = (productividad?.tareas || [])
    .filter((t) => !t.hecha)
    .sort((a, b) => (a.fecha || '9999').localeCompare(b.fecha || '9999'))[0] || null;

  // Salud física: peso/IMC — con el peso más reciente si existe, o el del Perfil si todavía no hay
  // ninguna medida registrada. El cálculo lo hace `imcDe` (E3 F30), que es el único sitio donde
  // vive esa fórmula.
  const ultimaMedida = ultimoPorFechaLocal(salud?.medidas);
  const pesoActual = ultimaMedida?.peso || perfil?.peso;
  const imc = imcDe(pesoActual, perfil?.altura);

  const rEconomia = resumenes?.economia;
  const rNutricion = resumenes?.nutricion;

  return (
    <div className="space-y-4 pb-4">
      {/* 2026-10-18 — su foto de perfil a la derecha del saludo: el MISMO círculo que la
          cabecera de Ajustes (`CirculoAvatar`, mismo tamaño, mismas iniciales sin foto),
          leído de `perfil.foto`. ⚠️ `min-w-0` en el texto: un nombre largo baja de línea
          en vez de empujar el círculo fuera de la pantalla. */}
      <div className="flex items-center justify-between gap-3" data-cabecera-inicio>
        <div className="min-w-0 flex-1">
          <p className="text-sm capitalize" style={{ color: COLORS.textMuted }}>{fechaHoy}</p>
          <h1 className="text-2xl font-extrabold mt-0.5 break-words" style={{ color: COLORS.text, fontFamily: "'Manrope', sans-serif" }}>
            {saludoCompleto(saludo, perfil)}
          </h1>
        </div>
        {/* Acceso directo a Ajustes → Perfil: el MISMO `foco` con categoría que usa el buscador
            (`irAResultado`), así que entra en la pantalla de Perfil y no en la lista de Ajustes.
            El botón solo envuelve el círculo: ni tamaño, ni borde, ni animación nuevos. */}
        <button
          type="button"
          onClick={() => onNavegar && onNavegar('ajustes', { categoria: 'perfil' })}
          aria-label="Abrir tu perfil en Ajustes"
          className="rounded-full flex-shrink-0"
          data-abrir-perfil
        >
          <CirculoAvatar perfil={perfil} accent={accent} lado={56} />
        </button>
      </div>

      {/* Ajuste del indicador de contexto — Viaje/Vacaciones/Exámenes/Rutina normal: cerrado por
          defecto, altura mínima y consistente con el resto de filas compactas del Dashboard
          (apartado 6) — vive fuera del grupo de avisos condicionales de abajo porque, a
          diferencia de ellos, está SIEMPRE visible (apartado 5: "Rutina normal" es un estado más,
          no la ausencia del componente). */}
      {/* Entrega 3 · F6 (HC F1, apartados 2 y 20) — el resumen del día y el progreso.
          Los dos números salen de las entidades de siempre, así que marcar una tarea
          en Agenda los mueve aquí solos: no hay copia que sincronizar (apartado 25). */}
      <ResumenDelDia
        resumen={resumenHoy} progreso={progresoHoy} accent={accent}
        onVerTodas={onNavegar ? () => onNavegar('calendario', { vista: 'dia' }) : null}
      />

      {/* Entrega 3 · F9 (HC F4, apartados 1, 2 y 28) — el ＋ global, aquí con la
          fecha de hoy ya puesta. Lo que crea son entidades de siempre, así que
          aparece a la vez en Hoy, en la Agenda y en el Calendario (apartado 29):
          no hay nada que sincronizar. */}
      <BotonAnadir accent={accent} onClick={() => setCreandoHoy(true)} fila />

      <IndicadorContexto modo={modo} onSetModo={onSetModo} accent={accent} />

      <TarjetaPuntuacion puntuacion={puntuacion} mensaje={mensajeScore} accent={accent} />

      {/* Optimización de navegación/scroll — este grupo de avisos (varios de ellos condicionales,
          nunca todos a la vez salvo mala suerte) va en su propio `space-y-2` más apretado que el
          resto de la pantalla (`space-y-4`), y cada tarjeta usa un padding más compacto — mismo
          contenido y mismas acciones, menos aire entre una y otra. */}
      <div className="space-y-2">
        {/* Entrega 2 · ME Fase 1 — cada aviso solo aparece si su módulo sigue activo. Un aviso de
            un módulo desactivado sería justo el "sigue ocupando espacio visual" que la
            especificación pide eliminar; y en el caso de Relación, además, seguiría asomando el
            nombre de la pareja en la pantalla principal de alguien que ya dijo que no usa ese
            apartado. */}
        {!oculto('calendario') && <AccesoCalendarioYAgenda calendario={calendario} derivadosCalendario={derivadosCalendario} accent={accent} onNavegar={onNavegar} />}
        {!oculto('relacion') && <RecordatorioPareja relacion={relacion} accent={accent} />}
        {!oculto('sueno') && <AvisoSuenoCorto ultimoSueno={ultimoSueno} accent={accent} notificaciones={notificaciones} />}
        {/* RA Fase 4 · apartado 3 — la racha principal en Hoy: *"visible pero sin dominar
            toda la pantalla"*. Se pinta sola solo si hay una racha viva; si no hay ninguna, no
            deja un hueco que diga "0 días" todos los días. Y sustituye al aviso de racha en
            riesgo de la Fase 20, que solo miraba los hábitos: este mira TODAS las rachas y ya
            incluye el recordatorio de día pendiente (apartado 29). */}
        {!oculto('rachas') && (
          <ResumenRachaHoy
            rachas={rachas}
            habitos={productividad?.habitos}
            accent={accent}
            onAbrir={() => onNavegar && onNavegar('rachas')}
          />
        )}
        {!oculto('productividad') && <AvisoRachaEnRiesgo productividad={productividad} accent={accent} notificaciones={notificaciones} />}
        {!oculto('productividad') && (
          <ResumenProductividadHoy productividad={productividad} objetivos={objetivos} accent={accent} onNavegar={onNavegar} />
        )}
        {!oculto('estudios') && <AvisoExamenSinHoras estudios={estudios} accent={accent} notificaciones={notificaciones} />}
      </div>

      {/* Ampliación del Dashboard — Centro de Control (Nivel 1, apartado 9): sueño, entreno,
          objetivos y estudios — lo primero que Josué necesita ver, cada tarjeta pulsable y con
          deep-link al elemento concreto cuando lo hay (apartados 3-6). Rejilla de 2 columnas,
          nunca una tarjeta grande por fila (apartado 8: "no todo tiene que ser una tarjeta
          grande"). */}
      {(!oculto('sueno') || !oculto('entreno') || !oculto('objetivos') || !oculto('estudios')) && (
        <div className="grid grid-cols-2 gap-3">
          {!oculto('sueno') && (
            <DashboardModuleCard
              icon={Moon} accent={accent} titulo="Sueño"
              vacio={!ultimoSueno}
              valor={ultimoSueno ? (calcularDuracion(ultimoSueno.horaDormir, ultimoSueno.horaDespertar) === null ? 'Sin horas' : `${formatHoras(calcularDuracion(ultimoSueno.horaDormir, ultimoSueno.horaDespertar))} h`) : undefined}
              /* Entrega 3 · F31 (SU F1) — la cara que eligió, no el número; y si esa
                 noche no contestó la calidad, se dice, nunca «Calidad null/5». */
              sub={ultimoSueno
                ? (calidadDe(ultimoSueno.calidad) ? `${calidadDe(ultimoSueno.calidad).emoji} ${calidadDe(ultimoSueno.calidad).nombre}` : 'Sin calidad anotada')
                : 'Toca para registrar tu primera noche'}
              onClick={() => onNavegar('sueno')}
            />
          )}
          {!oculto('entreno') && (
            <DashboardModuleCard
              icon={Dumbbell} accent={accent} titulo="Entreno"
              vacio={!hayEntreno}
              valor={hayEntreno ? rEntreno.linea1 : undefined}
              sub={hayEntreno ? rEntreno.linea2 : 'Toca para empezar a registrar'}
              onClick={() => onNavegar('entreno')}
            />
          )}
          {!oculto('objetivos') && (
            <DashboardModuleCard
              icon={Target} accent={accent} titulo="Objetivos"
              vacio={!objetivoDestacado}
              valor={objetivoDestacado ? objetivoDestacado.texto : undefined}
              sub={objetivoDestacado
                ? `${objetivoDestacado.plazo}${totalObjetivos ? ` · ${Math.round((objetivosCumplidos / totalObjetivos) * 100)}% completado` : ''}`
                : 'Toca para crear tu primer objetivo'}
              onClick={() => onNavegar('objetivos', objetivoDestacado ? { id: objetivoDestacado.id } : undefined)}
            />
          )}
          {!oculto('estudios') && (
            <DashboardModuleCard
              icon={GraduationCap} accent={accent} titulo="Estudios"
              vacio={!examenDestacado}
              valor={examenDestacado ? (examenDestacado.ex.tema || 'Examen') : undefined}
              sub={examenDestacado
                ? (examenDestacado.dias === 0 ? 'Hoy' : `En ${examenDestacado.dias} ${examenDestacado.dias === 1 ? 'día' : 'días'}`)
                : 'Sin exámenes próximos'}
              onClick={() => onNavegar('estudios', examenDestacado ? { examenId: examenDestacado.ex.id } : undefined)}
            />
          )}
        </div>
      )}

      {/* Optimización de navegación/scroll — las métricas favoritas (Fase 19, hasta 4) ahora
          también son pulsables (apartado 3), cada una lleva a su módulo de origen. */}
      {favoritas && favoritas.length > 0 && (
        <div className="grid grid-cols-2 gap-3">
          {favoritas.map((f) => (
            <button
              key={f.id}
              onClick={() => onNavegar(MODULO_DE_FAVORITA[f.id] || 'hoy')}
              className="w-full text-left rounded-3xl p-5 transition-transform active:scale-[0.96]"
              style={{ background: COLORS.surface, border: `1px solid ${COLORS.border}` }}
            >
              <p className="text-xs" style={{ color: COLORS.textMuted }}>{f.label}</p>
              <p className="text-lg font-bold mt-1 truncate" style={{ color: COLORS.text }}>{f.valor}</p>
            </button>
          ))}
        </div>
      )}

      {/* Ampliación del Dashboard — Centro de Control (Nivel 2, apartado 9): relevante pero no
          crítico — Economía y Nutrición reutilizan el mismo resumen ya calculado para los hubs
          (resumenesHub.js), sin duplicar ese cálculo; Productividad y Salud llevan su propio
          deep-link (tarea concreta / peso e IMC). */}
      {(!oculto('economia') || !oculto('nutricion') || !oculto('productividad') || !oculto('salud')) && (
        <div className="grid grid-cols-2 gap-3">
          {!oculto('economia') && rEconomia && (
            <DashboardModuleCard
              icon={Wallet} accent={accent} titulo="Economía"
              vacio={rEconomia.estado === 'vacio'}
              valor={rEconomia.linea1} sub={rEconomia.linea2}
              onClick={() => onNavegar('economia')}
            />
          )}
          {!oculto('nutricion') && rNutricion && (
            <DashboardModuleCard
              icon={Apple} accent={accent} titulo="Nutrición"
              vacio={rNutricion.estado === 'vacio'}
              valor={rNutricion.linea1} sub={rNutricion.linea2}
              onClick={() => onNavegar('nutricion')}
            />
          )}
          {!oculto('productividad') && (
            <DashboardModuleCard
              icon={ListTodo} accent={accent} titulo="Productividad"
              vacio={!tareaDestacada}
              valor={tareaDestacada ? tareaDestacada.texto : undefined}
              sub={tareaDestacada
                ? (tareaDestacada.fecha ? `Antes del ${tareaDestacada.fecha.split('-').reverse().join('/')}` : 'Sin fecha límite')
                : 'Sin tareas pendientes'}
              onClick={() => onNavegar('productividad', tareaDestacada ? { sub: 'tareas', tareaId: tareaDestacada.id } : { sub: 'tareas' })}
            />
          )}
          {!oculto('salud') && (
            <DashboardModuleCard
              icon={HeartPulse} accent={accent} titulo={NOMBRE_SALUD}
              vacio={!pesoActual}
              valor={pesoActual ? `${pesoActual} kg` : undefined}
              sub={imc ? `IMC ${imc.toFixed(1)}` : 'Toca para registrar una medida'}
              onClick={() => onNavegar('salud')}
            />
          )}
        </div>
      )}

      {/* Ampliación del Dashboard — Centro de Control (Nivel 3, apartado 9): accesos discretos a
          módulos secundarios — solo icono + etiqueta, sin resumen (Relación incluida a propósito:
          es solo el acceso, nunca sus datos, que siguen detrás del PinGate de siempre). */}
      <div className="grid grid-cols-3 gap-2.5">
        {!oculto('diario') && <MiniAccessCard icon={BookOpen} label="Diario" accent={accent} onClick={() => onNavegar('diario')} />}
        {!oculto('negocio') && <MiniAccessCard icon={Briefcase} label="Negocio" accent={accent} onClick={() => onNavegar('negocio')} />}
        {!oculto('relacion') && <MiniAccessCard icon={Heart} label="Relación" accent={accent} onClick={() => onNavegar('relacion')} />}
        {!oculto('biblioteca') && <MiniAccessCard icon={Library} label="Biblioteca" accent={accent} onClick={() => onNavegar('biblioteca')} />}
        {!oculto('fe') && <MiniAccessCard icon={Church} label="Fe" accent={accent} onClick={() => onNavegar('fe')} />}
        {/* Entrega 3 · F30 (BN) — «Bienestar digital», como en el menú y como en su propia
            pantalla. Con el área llamada Bienestar, un acceso llamado igual desde Hoy llevaba
            al sitio equivocado — y **lo cazó el recorrido en Chromium**, no el build. */}
        {!oculto('bienestar') && <MiniAccessCard icon={Smartphone} label="Bienestar digital" accent={accent} onClick={() => onNavegar('bienestar')} />}
      </div>

      {/* Ampliación del Dashboard — Centro de Control, apartado 13/14: "Acciones rápidas" —
          distinta a propósito de pulsar una tarjeta (esto abre un formulario, no navega a mirar un
          resumen), en su propia fila con scroll horizontal si hiciera falta en un móvil pequeño. */}
      {/* Entrega 2 · ME Fase 1 — las acciones rápidas también respetan los módulos desactivados:
          la especificación las nombra explícitamente en la lista de sitios de los que un módulo
          desactivado debe desaparecer. Si Josué desactiva los cuatro, la fila entera se va en vez
          de dejar un encabezado "Acciones rápidas" vacío. */}
      {accionesRapidas.length > 0 && (
        <div>
          <p className="text-xs font-semibold mb-2 px-1" style={{ color: COLORS.textMuted }}>Acciones rápidas</p>
          <div className="flex gap-2 overflow-x-auto pb-1" style={{ scrollbarWidth: 'none' }}>
            {accionesRapidas.map((a) => (
              <QuickActionButton key={a.id} icon={a.icon} label={a.label} accent={accent} onClick={() => onNavegar(a.modulo, a.foco)} />
            ))}
          </div>
        </div>
      )}

      {/* Apartado 17 — los apuntes del día, lo último: es captura, no acción
          pendiente, y el apartado 18 pide lo accionable arriba. */}
      <ApuntesDeHoy apuntes={apuntesHoy || []} accent={accent} onAdd={onAddApunte} onDelete={onDeleteApunte} />

      <AIPanel
        label="Consejo del día"
        accent={accent}
        buildPrompt={() => `Datos de hoy de Josué — sueño: ${ultimoSueno ? `${formatHoras(calcularDuracion(ultimoSueno.horaDormir, ultimoSueno.horaDespertar))}h, calidad ${ultimoSueno.calidad == null ? 'sin contestar' : `${ultimoSueno.calidad}/5`}` : 'sin registrar'}; habilidades de calistenia con progreso: ${habilidadesActivas}; partidos de fútbol registrados: ${futbol.length}; movimientos económicos registrados: ${economia.movimientos.length}. Dame un consejo breve y accionable para hoy.`}
      />
      {creandoHoy && (
        <QuickAdd
          pantalla="hoy"
          fecha={todayISO()}
          hoy={todayISO()}
          titulo="Hoy"
          onElegir={(tipoId) => { setCreandoHoy(false); setFormHoy(tipoId); }}
          onCerrar={() => setCreandoHoy(false)}
        />
      )}

      {formHoy === 'tarea' && (
        <FormularioTarea
          fecha={todayISO()} titulo="Hoy" accent={accent}
          onGuardar={(t) => { onAddTarea && onAddTarea(t); setFormHoy(null); setAvisoHoy('tarea_creada'); }}
          onCerrar={() => setFormHoy(null)}
        />
      )}

      {(formHoy === 'evento' || formHoy === 'recordatorio') && (
        <FormularioEvento
          fecha={todayISO()} titulo="Hoy" tipo={formHoy === 'recordatorio' ? 'recordatorio' : 'personal'} accent={accent}
          onGuardar={(ev) => {
            onAddEvento && onAddEvento(ev);
            setFormHoy(null);
            setAvisoHoy(formHoy === 'recordatorio' ? 'recordatorio_creado' : 'evento_creado');
          }}
          onCerrar={() => setFormHoy(null)}
        />
      )}

      {formHoy === 'apunte' && (
        <FormularioApunte
          titulo="Hoy" accent={accent}
          onGuardar={(texto) => { onAddApunte && onAddApunte(texto); setFormHoy(null); setAvisoHoy('apunte_creado'); }}
          onCerrar={() => setFormHoy(null)}
        />
      )}

      {/* Apartado 19 — *"mostrar feedback pequeño… no usar modales grandes"*. */}
      <AvisoAccion accion={avisoHoy} accent={accent} onCerrar={() => setAvisoHoy(null)} />

    </div>
  );
}
