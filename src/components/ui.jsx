import React, { useState, useMemo, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Sparkles, Loader2, ShieldCheck, Lock, Paperclip, X, FileText, Image as ImageIcon, Lightbulb, Search, Mail, Plus, Trash2, ChevronRight, CornerDownLeft, ChevronDown, Check, AlertTriangle } from 'lucide-react';
import { COLORS, CAPAS } from '../tokens';
import { hexToRgba, shade, fileToBase64 } from '../lib/helpers';
import { resolverConsulta, sugerenciasIniciales } from '../lib/indiceBusqueda';
import { askAI, askAIWithImage, AI_SYSTEM } from '../lib/ai';
import { TEXTOS_PROXIMAMENTE, estadoDeErrorIA, registrarErrorIA } from '../lib/disponibilidadIA';
import { extractPdfText } from '../lib/pdfText';
import { verificarPin } from '../lib/pin';
import { transicion } from '../lib/motion';
import { desenfoque, sombra } from '../lib/profundidad';
import { estadoDeBoton, TEXTOS_ESTADO_BOTON } from '../lib/estadosInteraccion';
import { ListaAnimada } from './layoutMotion';
import { useVacioQueLlega } from './vacioMotion';
import { SelectorDeArchivos } from './selectorArchivos';
import { eventoDeArchivos, ACEPTA_IMAGEN_O_PDF } from '../lib/seleccionArchivos';

/* 🐛 Corrección 005 — LA SUPERFICIE DEL TEMA, en un solo sitio. Es exactamente lo que `Card` ya hacía
   (FO Fases 4 y 7, SF F1): fondo con la «Opacidad de las tarjetas», borde con la «Intensidad de los
   bordes», la «Sombra de las tarjetas» y el desenfoque cuando la superficie deja ver el fondo. Se saca
   aquí para que una superficie que NO es una `Card` (las tarjetas de la portada de Imagen personal, por
   ejemplo) siga los mismos ajustes sin copiar la lógica. `nivel` 2 es el tono `surface2` —el de esas
   tarjetas— con su versión translúcida `surface2Alpha`, que `aplicarTema` ya calculaba. Al 100 % de
   opacidad, sin sombra, devuelve los colores sólidos de siempre: sin tocar Ajustes nada cambia. */
export function estiloSuperficie(nivel = 1) {
  const solido = nivel === 2 ? COLORS.surface2 : COLORS.surface;
  const fondo = (nivel === 2 ? COLORS.surface2Alpha : COLORS.surfaceAlpha) || solido;
  const translucida = fondo !== solido;
  return {
    background: fondo,
    border: `1px solid ${COLORS.borderAlpha || COLORS.border}`,
    boxShadow: COLORS.cardShadow && COLORS.cardShadow !== 'none' ? COLORS.cardShadow : undefined,
    backdropFilter: translucida ? desenfoque('medium') : undefined,
    // 🚨 SF F1 — sin la versión con prefijo, un iPhone con iOS anterior al 18 no aplica el desenfoque.
    WebkitBackdropFilter: translucida ? desenfoque('medium') : undefined,
  };
}

export function Card({ children, style, className = '', id }) {
  return (
    <div
      id={id}
      className={`rounded-3xl p-5 ${className}`}
      // FO Fase 4 (apartados 7 y 12) — `surfaceAlpha` en vez de `surface`: al 100 % es el color sólido de
      // siempre; por debajo deja ver la fotografía de fondo, con `backdropFilter` para que el texto se lea.
      // FO Fase 7 — el borde y la sombra también salen del sistema. Todo ello vive ahora en
      // `estiloSuperficie()` (justo encima), con el mismo resultado (Corrección 005).
      style={{ ...estiloSuperficie(1), ...style }}
    >
      {children}
    </div>
  );
}

// Ampliación del Dashboard — Centro de Control: tarjeta reutilizable para cualquier módulo del
// nuevo "Hoy" interactivo — icono + título arriba, valor destacado + línea secundaria debajo,
// toda la tarjeta es un único `<button>` (apartado 3: "siempre que una tarjeta represente una
// funcionalidad existente, debe poder pulsarse", apartado 14: "pulsación normal → abrir módulo").
// `vacio` cambia el cuerpo por el texto de invitación del estado vacío (apartado 12) sin dejar de
// ser pulsable — nunca una tarjeta "rota" sin nada que hacer. Sin botón de acción propio a
// propósito (apartado 13/14: la fila de "Acciones rápidas" del Dashboard cubre eso aparte, para no
// mezclar dos comportamientos distintos en el mismo elemento).
export function DashboardModuleCard({ icon: Icon, titulo, valor, sub, vacio = false, accent, onClick, style, className = '' }) {
  return (
    <button
      onClick={onClick}
      className={`w-full text-left rounded-3xl transition-transform active:scale-[0.96] ${className}`}
      style={{ background: COLORS.surface, border: `1px solid ${COLORS.border}`, padding: '0.9rem 1rem', ...style }}
    >
      <p className="text-xs font-semibold flex items-center gap-1.5 mb-1.5 min-w-0" style={{ color: COLORS.textMuted }}>
        {Icon && <Icon size={13} style={{ color: accent, flexShrink: 0 }} />}
        <span className="truncate">{titulo}</span>
      </p>
      {vacio ? (
        <p className="text-sm leading-snug" style={{ color: COLORS.textMuted }}>{sub}</p>
      ) : (
        <>
          <p className="text-base font-bold leading-snug truncate" style={{ color: COLORS.text }}>{valor}</p>
          {sub && <p className="text-xs mt-0.5 truncate" style={{ color: COLORS.textMuted }}>{sub}</p>}
        </>
      )}
    </button>
  );
}

// Ampliación del Dashboard — mini-acceso compacto para los módulos de Nivel 3 (Diario, Negocio,
// Relación, Biblioteca, Fe, Bienestar): solo icono + etiqueta, sin resumen de datos — deliberado,
// para que la fila quepa en un móvil pequeño sin desbordar ni necesitar scroll horizontal, y para
// no mostrar de refilón nada de Relación (protegida por PIN) fuera de su propia pantalla.
export function MiniAccessCard({ icon: Icon, label, accent, onClick }) {
  return (
    <button
      onClick={onClick}
      className="flex flex-col items-center justify-center gap-1.5 rounded-2xl py-3 px-1 transition-transform active:scale-95 w-full"
      style={{ background: COLORS.surface, border: `1px solid ${COLORS.border}` }}
    >
      {Icon && <Icon size={17} style={{ color: accent }} />}
      <span className="text-[11px] font-medium truncate w-full text-center leading-none" style={{ color: COLORS.textMuted }}>{label}</span>
    </button>
  );
}

// Ampliación del Dashboard — botón de la fila "Acciones rápidas" (apartado 13/14): distinto a
// propósito de `DashboardModuleCard` (icono "+" en un círculo en vez de una tarjeta rectangular)
// para que se note de un vistazo que esto ABRE UN FORMULARIO, no navega a mirar un resumen.
export function QuickActionButton({ icon: Icon, label, accent, onClick }) {
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-2 rounded-full pl-2.5 pr-3.5 py-2 flex-shrink-0 transition-transform active:scale-95"
      style={{ background: hexToRgba(accent, 0.12), border: `1px solid ${hexToRgba(accent, 0.3)}` }}
    >
      <span className="flex items-center justify-center rounded-full flex-shrink-0" style={{ width: 20, height: 20, background: accent, color: COLORS.textOnAccent }}>
        {Icon ? <Icon size={12} strokeWidth={2.5} /> : <Plus size={12} strokeWidth={2.5} />}
      </span>
      <span className="text-xs font-semibold whitespace-nowrap" style={{ color: accent }}>{label}</span>
    </button>
  );
}

// Optimización de navegación/scroll — sustituye al patrón repetido de "una Card suelta por cada
// fila de una lista" (registros de sueño, movimientos de economía, partidos, PRs...): antes cada
// fila pagaba su propio borde+esquinas+`space-y-2` entre ellas, sumando bastante alto en vertical
// cuando había varias; `ListCard` es una única tarjeta con las filas separadas por un borde fino
// interior — mismo contenido, mismo orden, la mitad (o menos) del espacio vertical. No es un
// componente nuevo de verdad: por dentro sigue siendo `Card`, solo cambia cómo se agrupan las
// filas — nada de esto quita información, solo la compacta (spec: "no eliminar funcionalidades").
export function ListCard({ children, style, className = '' }) {
  return (
    <Card className={`p-0 overflow-hidden ${className}`} style={style}>
      {children}
    </Card>
  );
}

// Entrega 2 · ME Fase 4 — botón de borrar reutilizable.
//
// La auditoría de esta fase encontró que varios módulos dejaban CREAR pero no BORRAR (Sueño,
// Economía, Salud, Nutrición, partidos de fútbol y horas de estudio). Al añadirles el borrado
// hacía falta un control común: el apartado 14 de la especificación de Ajustes exige que una
// misma acción se represente siempre igual, y "eliminar un elemento de una lista" aparece ya en
// media docena de pantallas.
//
// No pide confirmación a propósito: desde ME Fase 3 lo borrado va a la papelera y se puede
// recuperar, así que una confirmación aquí sería fricción para algo reversible. La confirmación
// se reserva para el borrado definitivo, que sí es irreversible.
export function BotonBorrar({ onClick, label = 'Eliminar' }) {
  return (
    <button
      onClick={onClick}
      className="p-1.5 rounded-lg flex-shrink-0 toque-destructivo"
      style={{ background: COLORS.surface2 }}
      aria-label={label}
      title={label}
    >
      <Trash2 size={13} style={{ color: COLORS.textMuted }} />
    </button>
  );
}

/* ────────────────────────────────────────────────────────────────────────────
   Entrega 3 · Fase 1, apartado 3 — la confirmación de un borrado que NO se puede
   deshacer.

   ⚠️ Y solo de esos. El enunciado propone el texto *"Esta acción no se puede
   deshacer"* para un movimiento de Economía, pero **en esta aplicación eso sería
   mentira**: desde ME F3 un movimiento va a Eliminados recientemente y vuelve de
   ahí. El propio apartado 3 dice *"para elementos donde el sistema ya tenga una
   interacción de eliminación directa claramente establecida, mantener el
   comportamiento actual si es seguro"* y *"no añadir confirmaciones innecesarias
   por todas partes"*, así que `BotonBorrar` sigue sin preguntar nada.

   Lo que sí es irreversible, y no preguntaba, son las TRES cosas que borran un
   archivo de verdad en Supabase Storage: la foto de progreso de Salud, el vídeo
   de calistenia y el archivo de la Biblioteca. Ésas no van a la papelera —no
   pueden: quedaría una fila apuntando a un archivo que ya no existe— y un toque
   accidental se lleva la foto para siempre. Ahí es donde va la confirmación.

   Va por `createPortal` a `document.body` (regla 3): un `fixed inset-0` colgado
   dentro de `.module-enter` se ancla al contenedor de la vista, no a la
   pantalla, y aparece "abajo del todo". Ya pasó una vez.
   ──────────────────────────────────────────────────────────────────────────── */
export function BotonBorrarDefinitivo({
  onConfirm,
  label = 'Eliminar',
  titulo = '¿Eliminar?',
  detalle = 'No se puede deshacer.',
  className = 'p-1.5 rounded-lg flex-shrink-0 toque-destructivo',
  style,
  colorIcono,
  children,
}) {
  const [preguntando, setPreguntando] = useState(false);
  return (
    <>
      <button
        onClick={() => setPreguntando(true)}
        className={className}
        style={children ? style : { background: COLORS.surface2, ...style }}
        aria-label={label}
        title={label}
      >
        {children || <Trash2 size={13} style={{ color: colorIcono || COLORS.textMuted }} />}
      </button>
      {preguntando && createPortal(
        <div
          className="fixed inset-0 z-capa flex items-center justify-center p-6"
          style={{ background: CAPAS.veloHoja }}
          onClick={() => setPreguntando(false)}
        >
          <div
            className="rounded-2xl p-4 w-full"
            style={{ maxWidth: 300, background: COLORS.surface, border: `1px solid ${COLORS.border}` }}
            onClick={(ev) => ev.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={titulo}
          >
            <p className="text-sm font-semibold" style={{ color: COLORS.text }}>{titulo}</p>
            <p className="text-xs mt-1" style={{ color: COLORS.textMuted }}>{detalle}</p>
            <div className="flex gap-2 justify-end mt-3">
              <button
                onClick={() => setPreguntando(false)}
                className="text-xs font-semibold px-3 py-2 rounded-lg"
                style={{ color: COLORS.textMuted, background: COLORS.surface2 }}
              >
                Cancelar
              </button>
              <button
                onClick={() => { setPreguntando(false); onConfirm(); }}
                className="text-xs font-semibold px-3 py-2 rounded-lg"
                style={{ background: COLORS.negative, color: COLORS.textOnAccent }}
              >
                Eliminar
              </button>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}

export function ListRow({ children, onClick, style, className = '', last = false }) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      onClick={onClick}
      className={`w-full flex items-center justify-between gap-3 px-4 py-3 text-left ${className}`}
      style={{ borderBottom: last ? 'none' : `1px solid ${COLORS.border}`, ...style }}
    >
      {children}
    </Tag>
  );
}

export function SectionTitle({ children, sub }) {
  return (
    <div className="mb-1">
      <h2 className="text-lg font-bold" style={{ color: COLORS.text, fontFamily: "'Manrope', sans-serif" }}>{children}</h2>
      {sub && <p className="text-sm mt-0.5" style={{ color: COLORS.textMuted }}>{sub}</p>}
    </div>
  );
}

export function Field({ label, children }) {
  return (
    <label className="block mb-3">
      <span className="block text-xs mb-1.5 font-medium" style={{ color: COLORS.textMuted }}>{label}</span>
      {children}
    </label>
  );
}

// `forwardRef` desde BI Fase 2: el buscador necesita enfocar el campo al abrirse (apartado 3),
// y un componente de función normal se traga la `ref` en silencio — el foco simplemente no
// ocurriría, sin error ni aviso. Es aditivo: ningún uso anterior pasa `ref`, así que nada cambia
// para los ~60 TextInput que ya había.
export const TextInput = React.forwardRef(function TextInput(props, ref) {
  const { style, className, ...rest } = props;
  return (
    <input
      {...rest}
      ref={ref}
      className={`campo w-full rounded-xl px-3 py-2.5 text-sm outline-none ${className || ''}`}
      style={{ background: COLORS.surface2, border: `1px solid ${COLORS.border}`, color: COLORS.text, ...style }}
    />
  );
});

// Entrega 2 · AR Fase 1 — primer desplegable de verdad del proyecto.
//
// Hasta ahora no había ni un `<select>`: todas las elecciones se hacían con filas de
// botones, que funcionan bien con 3 o 4 opciones. El Armario tiene 14 categorías y 13
// colores, y catorce botones en fila son una alfombra de pastillas que no cabe en un
// iPhone. Un desplegable nativo, además, abre la rueda de iOS, que se maneja con el
// pulgar mucho mejor que una rejilla.
//
// Visualmente es un `TextInput`: mismo fondo, mismo borde, mismo radio. Solo cambia
// la flecha, que se dibuja aquí porque `appearance: none` quita la del sistema —sin
// eso, cada navegador pone la suya y el control desentona.
export function SelectInput({ children, style, className = '', ...rest }) {
  return (
    <div className="relative">
      <select
        {...rest}
        className={`campo w-full rounded-xl px-3 py-2.5 text-sm outline-none ${className}`}
        style={{
          background: COLORS.surface2,
          border: `1px solid ${COLORS.border}`,
          color: COLORS.text,
          appearance: 'none',
          WebkitAppearance: 'none',
          paddingRight: 30,
          ...style,
        }}
      >
        {children}
      </select>
      <ChevronDown
        size={14}
        style={{ color: COLORS.textMuted, position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
      />
    </div>
  );
}

// Fase 10 — Diario: primera vez que se necesita texto libre de varias líneas (hasta ahora
// TextInput cubría inputs de una sola línea). Mismo estilo visual que TextInput para que no
// desentone, solo cambia la etiqueta y que crece en altura en vez de desbordar.
/* 🚨 E3 F20 (BL F6) — con `ref`, como `TextInput`. Sin él, un `ref` que le pasen
   se pierde **en silencio**: el editor de Documentos lo usa para saber dónde está
   el cursor al poner un título o una viñeta, y sin eso la barra de formato
   escribiría siempre al principio del texto sin que nada fallara. */
export const Textarea = React.forwardRef(function Textarea(props, ref) {
  const { style, className, rows = 3, ...rest } = props;
  return (
    <textarea
      {...rest}
      ref={ref}
      rows={rows}
      className={`campo w-full rounded-xl px-3 py-2.5 text-sm outline-none resize-none ${className || ''}`}
      style={{ background: COLORS.surface2, border: `1px solid ${COLORS.border}`, color: COLORS.text, fontFamily: 'inherit', ...style }}
    />
  );
});

export function Select({ children, ...rest }) {
  return (
    <select
      {...rest}
      className="campo w-full rounded-xl px-3 py-2.5 text-sm outline-none"
      style={{ background: COLORS.surface2, border: `1px solid ${COLORS.border}`, color: COLORS.text }}
    >
      {children}
    </select>
  );
}

/* MS F9 — EL ESTADO DE UN BOTÓN QUE ESPERA (apartados 4, 6 y 7). Con `estado` (`cargando`, `hecho`,
   `fallo`), lo que se lee cambia EN SU SITIO: todas las capas están apiladas en la misma celda, así que el
   botón no cambia de ancho al pasar de «Guardar» a «Guardando…». Cargando NO se apaga —un botón a medio
   color mientras trabaja parece roto—, lleva `aria-busy` y el toque no repite la acción. El giro solo
   aparece si tarda (`RETARDO_INDICADOR`, lo pone el CSS). Sin `estado`, el botón es el de siempre. */
export function TextoDeBoton({ estado, children, icono = null, textoCargando, textoHecho, textoFallo }) {
  const { capa } = estadoDeBoton(estado);
  const t = {
    cargando: textoCargando || TEXTOS_ESTADO_BOTON.cargando,
    hecho: textoHecho || TEXTOS_ESTADO_BOTON.hecho,
    fallo: textoFallo || TEXTOS_ESTADO_BOTON.fallo,
  };
  /* El icono va DENTRO de la capa del texto, y el giro dentro de la de «cargando»: las dos ocupan lo mismo,
     así que cambiar de una a otra no mueve nada. El giro ocupa su sitio aunque todavía no se vea. */
  const capas = [
    ['texto', <>{icono}{children}</>],
    ['cargando', <><Loader2 size={14} className="animate-spin boton-giro" aria-hidden="true" />{t.cargando}</>],
  ];
  /* «Hecho» y «fallo» solo se apilan cuando tocan: su texto no tiene por qué ensanchar un botón que no los usa. */
  if (capa === 'hecho') capas.push(['hecho', <><Check size={14} aria-hidden="true" />{t.hecho}</>]);
  if (capa === 'fallo') capas.push(['fallo', <><AlertTriangle size={14} aria-hidden="true" />{t.fallo}</>]);
  return (
    <span className="boton-capas">
      {capas.map(([id, contenido]) => (
        <span key={id} className="boton-capa" data-capa-boton={id} data-visible={capa === id ? 'si' : 'no'} aria-hidden={capa === id ? undefined : true}>{contenido}</span>
      ))}
    </span>
  );
}

export function PrimaryButton({ children, onClick, accent, disabled, icon: Icon, estado, textoCargando, textoHecho, textoFallo }) {
  const conEstado = estado !== undefined;
  const { ocupado, ariaBusy } = estadoDeBoton(estado);
  const icono = Icon ? <Icon size={16} strokeWidth={2.5} /> : null;
  return (
    <button
      onClick={ocupado ? undefined : onClick}
      disabled={disabled}
      aria-busy={ariaBusy}
      data-estado={conEstado ? estadoDeBoton(estado).estado : undefined}
      className="flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-transform active:scale-95 disabled:opacity-60 w-full"
      style={{ background: accent, color: COLORS.textOnAccent }}
    >
      {conEstado
        ? <TextoDeBoton estado={estado} icono={icono} textoCargando={textoCargando} textoHecho={textoHecho} textoFallo={textoFallo}>{children}</TextoDeBoton>
        : <>{icono}{children}</>}
    </button>
  );
}

/* 🐛 `disabled` SE REPARTÍA Y NO SE USABA, y eso no lo ve nadie. `GhostBtn` solo
   recogía `onClick` e `icon`, así que el «Cancelar» de la foto de fondo —escrito
   con `disabled={subiendo}` a propósito, al lado de un `PrimaryButton` que sí lo
   honra— **seguía pulsándose mientras se subía la imagen**. Es el fallo del `ref`
   que se comía `Textarea` (E3 F20): la pantalla se pinta perfecta y la prop no
   hace nada. Mismo `disabled:opacity-60` que `PrimaryButton`, para que además se
   vea que está apagado. */
export function GhostBtn({ children, onClick, icon: Icon, disabled, estado, textoCargando, textoHecho, textoFallo }) {
  const conEstado = estado !== undefined;
  const { ocupado, ariaBusy } = estadoDeBoton(estado);
  return (
    <button
      onClick={ocupado ? undefined : onClick}
      disabled={disabled}
      aria-busy={ariaBusy}
      data-estado={conEstado ? estadoDeBoton(estado).estado : undefined}
      className="flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold disabled:opacity-60"
      style={{ background: COLORS.surface2, color: COLORS.text, border: `1px solid ${COLORS.border}` }}
    >
      {conEstado
        ? <TextoDeBoton estado={estado} icono={Icon ? <Icon size={14} /> : null} textoCargando={textoCargando} textoHecho={textoHecho} textoFallo={textoFallo}>{children}</TextoDeBoton>
        : <>{Icon && <Icon size={14} />}{children}</>}
    </button>
  );
}

/* MS F9 — UN ERROR VA DONDE SE ESPERA ENCONTRARLO (apartados 8, 20, 22 y 23): debajo de su campo, con
   un fundido corto y sin temblar. `tipo="error"` lo anuncia (`role="alert"`); `"exito"`, con calma
   (`role="status"`). Al campo se le pone `aria-invalid` —el CSS lo pinta de rojo— y `aria-describedby`
   con el `id` de este mensaje, para que VoiceOver lea los dos juntos. */
export function MensajeDeCampo({ tipo = 'error', id, children, className = '' }) {
  if (!children) return null;
  const error = tipo === 'error';
  return (
    <p
      id={id}
      className={`campo-mensaje-entra text-xs mt-1.5 flex items-start gap-1.5 ${className}`}
      style={{ color: error ? COLORS.negative : COLORS.textMuted }}
      role={error ? 'alert' : 'status'}
    >
      {error && <AlertTriangle size={13} className="flex-shrink-0 mt-px" aria-hidden="true" />}
      <span>{children}</span>
    </p>
  );
}

// Interruptor ON/OFF. El apartado 8 de la especificación de Ajustes lista el Switch como uno de
// los componentes permitidos, y el apartado 14 exige que un mismo tipo de configuración se
// represente siempre igual en toda la app — hasta ahora cada sitio resolvía el "activado/
// desactivado" a su manera (iconos de ojo, píldoras, casillas), justo lo que esa regla prohíbe.
//
// Accesible por teclado y para lectores de pantalla: es un <button> real con role="switch" y
// aria-checked, no un div con onClick.
//
// MS F3 — el interruptor de TODA la aplicación (hallazgo `tres_interruptores` de la F0).
// La pista y la bola son las clases `interruptor` e `interruptor-bola` de `index.css`: la
// bola viaja con `transform` (antes con `left`, que recalcula el diseño en cada fotograma),
// se estira un poco al pulsar y en Reducido salta a su sitio. El estado lo lee el CSS de
// `data-encendido`. `title` es para el interruptor que no se puede tocar y tiene que decir
// por qué (la protección de Relación).
// ⚠️ Los comentarios de esta función van FUERA de su cuerpo: un `{` seguido de un comentario
// de bloque lo confunde el limpiador de varias pruebas con un comentario JSX (E3 F5).
export function Switch({ checked, onChange, accent, disabled = false, label, title }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={!!checked}
      aria-label={label}
      title={title}
      disabled={disabled}
      onClick={() => !disabled && onChange(!checked)}
      data-encendido={checked ? 'true' : 'false'}
      className="interruptor disabled:opacity-40"
      style={{
        background: checked ? accent : COLORS.surface2,
        border: `1px solid ${checked ? accent : COLORS.border}`,
      }}
    >
      <span className="interruptor-bola" style={{ background: checked ? COLORS.textOnAccent : COLORS.textMuted }} />
    </button>
  );
}

/**
 * MS F3 — la pista de un interruptor que vive DENTRO de una fila que se toca entera
 * («Todo el día», «🔔 Avisarme», «Repetir cada año», «Arreglar la legibilidad sola»). Es solo
 * el dibujo: la fila es el control, con `role="switch"` y `aria-checked`, y esta pista tiene el
 * mismo movimiento que `Switch` en pequeño. Su pista apagada es el borde, no `surface2`: la
 * fila ya es `surface2`, y encima de sí misma no se vería.
 */
export function PistaInterruptor({ encendido, accent }) {
  return (
    <span
      aria-hidden="true"
      data-encendido={encendido ? 'true' : 'false'}
      className="interruptor interruptor-pequeno"
      style={{ background: encendido ? accent : COLORS.border }}
    >
      <span className="interruptor-bola" style={{ background: COLORS.textOnAccent }} />
    </span>
  );
}

// MS F3, apartado 24 — `pestana-cambia`: el color de la pestaña elegida cambia al ritmo del
// fundido de su contenido (`CambioDeContenido`, F2), como una sola acción. Y `aria-pressed`
// dice a VoiceOver cuál está elegida, que hasta ahora solo lo decía el color.
export function ToggleTab({ children, active, onClick, accent }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={!!active}
      className="pestana-cambia flex-1 rounded-xl px-3 py-2 text-sm font-semibold"
      style={active
        ? { background: accent, color: COLORS.textOnAccent }
        : { background: COLORS.surface2, color: COLORS.textMuted, border: `1px solid ${COLORS.border}` }}
    >
      {children}
    </button>
  );
}

// MS F4, apartado 14 — un vacío entra con un fundido corto (`vacio-entra`), sin ser protagonista.
// MS F16, apartado 23 — y si llega DESPUÉS del contenido (se ha borrado lo último), espera a que la
// fila que se va termine de salir (`useVacioQueLlega`).
export function EmptyHint({ text }) {
  const ref = useRef(null);
  useVacioQueLlega(ref);
  return (
    <div ref={ref} className="vacio-entra text-center py-6 rounded-2xl" style={{ border: `1px dashed ${COLORS.border}` }}>
      <p className="text-sm" style={{ color: COLORS.textMuted }}>{text}</p>
    </div>
  );
}

// Fase de Seguridad Centralizada — sustituye a PinSetter/PinGate en texto plano. `EntradaPin` es
// el único input numérico de PIN de toda la app: lo usan PinGate, VerificacionPinModal y (desde
// App.jsx) BloqueoAutomaticoGate, para que las tres pantallas que piden un PIN se vean y se
// comporten exactamente igual (apartado 8/9 de la especificación: un único sistema, nunca varios
// repartidos por la app). Verifica siempre contra el hash (src/lib/pin.js) — el PIN en claro nunca
// sale del propio input hasta que se descarta tras comprobarlo.
export function EntradaPin({ accent, onSubmit, cargando, error, autoFocus }) {
  const [value, setValue] = useState('');
  const submit = () => { if (value.length >= 4 && !cargando) onSubmit(value); };
  return (
    <div>
      <div className="flex items-center gap-2 justify-center">
        <TextInput
          type="password" inputMode="numeric" maxLength={6} placeholder="PIN" autoFocus={autoFocus}
          value={value} onChange={(e) => setValue(e.target.value.replace(/\D/g, ''))}
          onKeyDown={(e) => e.key === 'Enter' && submit()}
          style={{ textAlign: 'center', maxWidth: 120 }}
        />
        <div style={{ width: 84, flexShrink: 0 }}>
          <PrimaryButton accent={accent} disabled={value.length < 4 || cargando} onClick={submit}>
            {cargando ? '…' : 'Entrar'}
          </PrimaryButton>
        </div>
      </div>
      {error && <p className="text-xs mt-2 text-center" style={{ color: COLORS.negative }}>{error}</p>}
    </div>
  );
}

// Envuelve contenido protegido por PIN — protección "de sección", a la entrada (apartado 2).
// Componente controlado desde App.jsx: `desbloqueado` refleja el mapa centralizado de sesiones
// temporales (apartado 6), así que da igual si la sección se protegió desde Seguridad o desde
// Personalización — es el mismo desbloqueo, no dos sistemas distintos. Mensaje discreto y sin
// alarmismo si el PIN falla (apartado 5); nunca revela nada del contenido protegido.
export function PinGate({ pinHash, pinSalt, accent, desbloqueado, onDesbloquear, onOlvidoPin, children }) {
  const [error, setError] = useState('');
  const [verificando, setVerificando] = useState(false);

  if (desbloqueado) return children;

  if (!pinHash) {
    return (
      <div className="text-center py-8 rounded-2xl" style={{ border: `1px dashed ${COLORS.border}` }}>
        <Lock size={20} style={{ color: COLORS.textMuted, margin: '0 auto 8px' }} />
        <p className="text-sm px-6" style={{ color: COLORS.textMuted }}>
          Todavía no has creado un PIN. Ve a Ajustes → Seguridad → "Protección mediante PIN" para proteger esta sección.
        </p>
      </div>
    );
  }

  /* 🐛 MS F16, apartado 40 — en un `finally`: si `crypto.subtle` lanza (Safari fuera de una conexión
     segura), la entrada se quedaba «verificando» para siempre y no se podía volver a intentar. */
  const intentar = async (valor) => {
    setVerificando(true);
    let ok = false;
    try { ok = await verificarPin(valor, pinHash, pinSalt); } catch { ok = false; } finally { setVerificando(false); }
    if (ok) { setError(''); onDesbloquear(); } else setError('PIN incorrecto');
  };

  return (
    <div className="text-center py-8 rounded-2xl" style={{ border: `1px dashed ${COLORS.border}` }}>
      <Lock size={20} style={{ color: accent, margin: '0 auto 10px' }} />
      <p className="text-sm mb-3" style={{ color: COLORS.textMuted }}>Sección protegida por PIN</p>
      <EntradaPin accent={accent} onSubmit={intentar} cargando={verificando} error={error} />
      {onOlvidoPin && (
        <button onClick={onOlvidoPin} className="text-xs mt-3 font-medium" style={{ color: COLORS.textMuted }}>
          ¿No recuerdas tu PIN?
        </button>
      )}
    </div>
  );
}

// Modal de confirmación reutilizado por TODA acción sensible: cambiar el PIN, desactivarlo, o
// quitar protección de una sección/función (apartado 3, el caso crítico de Seguridad). Al ser un
// único componente, cualquier sitio nuevo que en el futuro necesite "pedir el PIN antes de hacer
// algo" lo reutiliza en vez de inventar su propia pantalla de verificación.
export function VerificacionPinModal({ seguridad, accent, motivo, onSuccess, onCancel, onOlvidoPin }) {
  const [error, setError] = useState('');
  const [verificando, setVerificando] = useState(false);

  const intentar = async (valor) => {
    setVerificando(true);
    let ok = false;
    try { ok = await verificarPin(valor, seguridad.pinHash, seguridad.pinSalt); } catch { ok = false; } finally { setVerificando(false); }
    if (ok) onSuccess(); else setError('PIN incorrecto');
  };

  // Optimización de navegación/scroll — `createPortal` saca el modal fuera de cualquier árbol con
  // `.module-enter` (transform permanente por su animación de entrada, ver App.jsx/index.css) para
  // que `fixed inset-0` se ancle siempre al viewport real, no a un contenedor de página larga.
  return createPortal(
    <div className="fixed inset-0 z-capa flex items-center justify-center px-4" style={{ background: CAPAS.veloHoja }} onClick={onCancel}>
      <div
        className="w-full max-w-sm rounded-3xl p-6 text-center"
        style={{ background: COLORS.surface, border: `1px solid ${COLORS.border}` }}
        onClick={(e) => e.stopPropagation()}
      >
        <ShieldCheck size={22} style={{ color: accent, margin: '0 auto 10px' }} />
        <p className="text-sm font-semibold mb-1" style={{ color: COLORS.text }}>Confirma tu PIN</p>
        <p className="text-xs mb-4 px-2" style={{ color: COLORS.textMuted }}>{motivo}</p>
        <EntradaPin accent={accent} onSubmit={intentar} cargando={verificando} error={error} autoFocus />
        <div className="flex items-center justify-center gap-5 mt-4">
          <button onClick={onCancel} className="text-xs font-medium" style={{ color: COLORS.textMuted }}>Cancelar</button>
          {onOlvidoPin && (
            <button onClick={onOlvidoPin} className="text-xs font-medium" style={{ color: COLORS.textMuted }}>¿No recuerdas tu PIN?</button>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}

// Modal de creación/cambio de PIN — en dos pasos (nuevo → confirmar) para evitar que un error de
// tecleo deje a Josué con un PIN distinto al que cree que puso. Se usa tanto para crear el primer
// PIN, como para cambiarlo (tras confirmar el actual con VerificacionPinModal) y como paso final
// de la recuperación por correo — en los tres casos es la misma pantalla, coherente con el resto.
export function CrearPinModal({ accent, titulo, onGuardar, onCancel, permitirCancelar = true }) {
  const [paso, setPaso] = useState(1);
  const [nuevo, setNuevo] = useState('');
  const [valor, setValor] = useState('');
  const [error, setError] = useState('');

  const continuar = () => {
    if (valor.length < 4) return;
    if (paso === 1) {
      setNuevo(valor); setValor(''); setError(''); setPaso(2);
    } else if (valor !== nuevo) {
      setError('No coincide con el PIN anterior. Empieza de nuevo.');
      setPaso(1); setNuevo(''); setValor('');
    } else {
      onGuardar(nuevo);
    }
  };

  // Optimización de navegación/scroll — mismo motivo que VerificacionPinModal: portal para anclar
  // siempre al viewport real, no a un `.module-enter` con transform permanente.
  return createPortal(
    <div className="fixed inset-0 z-capa flex items-center justify-center px-4" style={{ background: CAPAS.veloHoja }}>
      <div className="w-full max-w-sm rounded-3xl p-6 text-center" style={{ background: COLORS.surface, border: `1px solid ${COLORS.border}` }}>
        <Lock size={22} style={{ color: accent, margin: '0 auto 10px' }} />
        <p className="text-sm font-semibold mb-1" style={{ color: COLORS.text }}>{titulo || 'Crea tu PIN'}</p>
        <p className="text-xs mb-4" style={{ color: COLORS.textMuted }}>
          {paso === 1 ? 'Elige un PIN de 4 a 6 dígitos.' : 'Repite el mismo PIN para confirmarlo.'}
        </p>
        <div className="flex items-center gap-2 justify-center">
          <TextInput
            type="password" inputMode="numeric" maxLength={6} placeholder="PIN" autoFocus
            value={valor} onChange={(e) => setValor(e.target.value.replace(/\D/g, ''))}
            onKeyDown={(e) => e.key === 'Enter' && continuar()}
            style={{ textAlign: 'center', maxWidth: 120 }}
          />
          <div style={{ width: 92, flexShrink: 0 }}>
            <PrimaryButton accent={accent} disabled={valor.length < 4} onClick={continuar}>
              {paso === 1 ? 'Siguiente' : 'Guardar'}
            </PrimaryButton>
          </div>
        </div>
        {error && <p className="text-xs mt-2" style={{ color: COLORS.negative }}>{error}</p>}
        {permitirCancelar && (
          <button onClick={onCancel} className="text-xs font-medium mt-4" style={{ color: COLORS.textMuted }}>Cancelar</button>
        )}
      </div>
    </div>,
    document.body
  );
}

// "¿No recuerdas tu PIN?" — verificación de identidad real vía el sistema de recuperación de
// Supabase (nunca solo con el correo: hace falta abrir el enlace que llega a esa bandeja). Nunca
// pide ni guarda la contraseña de la cuenta de correo — solo compara el email introducido con el
// de la cuenta ya autenticada, como paso previo para no enviar el enlace a un correo cualquiera.
export function RecuperarPinModal({ accent, emailCuenta, onEnviar, onCancel }) {
  const [email, setEmail] = useState('');
  const [estado, setEstado] = useState('form'); // 'form' | 'enviando' | 'enviado'
  const [error, setError] = useState('');

  const enviar = async () => {
    setError('');
    if (email.trim().toLowerCase() !== (emailCuenta || '').toLowerCase()) {
      setError('Ese correo no coincide con el de tu cuenta.');
      return;
    }
    setEstado('enviando');
    try {
      await onEnviar(email.trim());
      setEstado('enviado');
    } catch (e) {
      setError(e.message || 'No se ha podido enviar el correo. Prueba de nuevo.');
      setEstado('form');
    }
  };

  // Optimización de navegación/scroll — mismo motivo que el resto de modales de esta fase.
  return createPortal(
    <div className="fixed inset-0 z-capa flex items-center justify-center px-4" style={{ background: CAPAS.veloHoja }} onClick={onCancel}>
      <div
        className="w-full max-w-sm rounded-3xl p-6"
        style={{ background: COLORS.surface, border: `1px solid ${COLORS.border}` }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="text-center mb-1">
          <Mail size={22} style={{ color: accent, margin: '0 auto 10px' }} />
          <p className="text-sm font-semibold" style={{ color: COLORS.text }}>Recuperar PIN</p>
        </div>
        {estado === 'enviado' ? (
          <p className="text-xs text-center mt-3 px-1" style={{ color: COLORS.textMuted }}>
            Te hemos enviado un enlace a {email}. Ábrelo desde este dispositivo — al hacerlo podrás crear un PIN nuevo aquí mismo, sin que se muestre el anterior.
          </p>
        ) : (
          <>
            <p className="text-xs text-center mb-4 px-1" style={{ color: COLORS.textMuted }}>
              Introduce el correo de tu cuenta. Te enviaremos un enlace de verificación real — nunca se te pedirá la contraseña de tu correo.
            </p>
            <TextInput
              type="email" placeholder="tu@correo.com" autoFocus
              value={email} onChange={(e) => setEmail(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && enviar()}
              style={{ textAlign: 'center' }}
            />
            {error && <p className="text-xs mt-2 text-center" style={{ color: COLORS.negative }}>{error}</p>}
            <div style={{ marginTop: 12 }}>
              <PrimaryButton accent={accent} disabled={!email.trim()} estado={estado === 'enviando' ? 'cargando' : 'reposo'} textoCargando="Enviando…" onClick={enviar}>
                Enviar enlace
              </PrimaryButton>
            </div>
          </>
        )}
        <button onClick={onCancel} className="text-xs font-medium mt-4 w-full text-center" style={{ color: COLORS.textMuted }}>
          {estado === 'enviado' ? 'Cerrar' : 'Cancelar'}
        </button>
      </div>
    </div>,
    document.body
  );
}

// Fase 18 — IA con memoria a fondo: AIPanel gana multimodalidad (foto, captura o PDF adjunto a
// la pregunta) sin tocar ninguna de las vistas que ya lo usan — buildPrompt(label, accent) sigue
// teniendo la misma firma de siempre, el adjunto es un añadido interno y opcional. Una imagen usa
// askAIWithImage (mismo mecanismo que el escaneo de comida de Nutrición); un PDF extrae su texto
// en el navegador con extractPdfText (mismo lector que Biblioteca) y se añade como contexto extra
// al prompt de texto normal — no hace falta mandar el PDF entero a la IA.
/**
 * ✨ P3 — «Estamos preparando algo nuevo.»: lo que ve quien toca una función de
 * IA que todavía no está habilitada. Una sola pieza para toda la aplicación (el
 * panel de la IA, «Explícame un concepto», el plan de repaso, la revisión de
 * objetivos, la progresión y el análisis de un vídeo de calistenia, la foto de un
 * plato): aparece en su sitio (`vacio-entra`), se lee entera con VoiceOver y se
 * cierra con «Entendido», que deja la pantalla como estaba. Ni una clave, ni una
 * variable, ni una fecha inventada.
 */
export function IAProximamente({ accent, onCerrar = null, titulo = TEXTOS_PROXIMAMENTE.titulo, texto = TEXTOS_PROXIMAMENTE.texto, className = '' }) {
  return (
    <div
      role="status" data-ia-proximamente
      className={`vacio-entra rounded-2xl p-4 ${className}`.trim()}
      style={{ background: hexToRgba(accent || COLORS.info, 0.08), border: `1px solid ${hexToRgba(accent || COLORS.info, 0.22)}` }}
    >
      <div className="flex items-start gap-3">
        <span className="flex items-center justify-center rounded-full flex-shrink-0" style={{ width: 34, height: 34, background: hexToRgba(accent || COLORS.info, 0.16) }} aria-hidden="true">
          <Sparkles size={17} style={{ color: accent || COLORS.info }} />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-bold" style={{ color: COLORS.text, fontFamily: "'Manrope', sans-serif" }}>{titulo}</p>
          <p className="text-xs mt-1 leading-relaxed" style={{ color: COLORS.textMuted }}>{texto}</p>
          {onCerrar && (
            <button onClick={onCerrar} className="mt-3 text-xs font-semibold rounded-full px-3 py-1.5 toque-44 active:scale-95" style={{ color: COLORS.text, background: COLORS.surface2, border: `1px solid ${COLORS.border}` }}>
              {TEXTOS_PROXIMAMENTE.volver}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function AIPanel({ label, accent, buildPrompt }) {
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [adjunto, setAdjunto] = useState(null); // { tipo: 'imagen' | 'pdf', file, nombre }
  const [iaPendiente, setIaPendiente] = useState(false);

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.type === 'application/pdf') setAdjunto({ tipo: 'pdf', file, nombre: file.name });
    else if (file.type.startsWith('image/')) setAdjunto({ tipo: 'imagen', file, nombre: file.name });
  };

  const handleAsk = async () => {
    setLoading(true);
    setErrorMsg('');
    setIaPendiente(false);
    try {
      const promptBase = buildPrompt();
      let text;
      if (adjunto?.tipo === 'imagen') {
        const base64 = await fileToBase64(adjunto.file);
        text = await askAIWithImage(AI_SYSTEM, promptBase, base64, adjunto.file.type || 'image/jpeg');
      } else if (adjunto?.tipo === 'pdf') {
        const texto = await extractPdfText(adjunto.file);
        const promptConPdf = texto
          ? `${promptBase}\n\nTexto extraído del PDF adjunto ("${adjunto.nombre}"):\n${texto.slice(0, 6000)}`
          : `${promptBase}\n\n(Se adjuntó el PDF "${adjunto.nombre}" pero no tiene texto extraíble, probablemente un escaneo — ignóralo si no aporta nada.)`;
        text = await askAI(AI_SYSTEM, promptConPdf);
      } else {
        text = await askAI(AI_SYSTEM, promptBase);
      }
      setResponse(text || 'No he podido generar una respuesta con estos datos todavía.');
    } catch (e) {
      // 🔓 P3 — antes se pintaba `e.message` tal cual, y con la IA sin habilitar
      // decía «Añade ANTHROPIC_API_KEY en las variables de entorno…».
      registrarErrorIA(e, 'AIPanel');
      const estado = estadoDeErrorIA(e, 'No he podido conectar con la IA ahora mismo.');
      setIaPendiente(estado.pendiente);
      setErrorMsg(estado.pendiente ? '' : estado.texto);
    } finally {
      setLoading(false);
      setAdjunto(null);
    }
  };

  return (
    <div className="rounded-2xl p-4" style={{ background: hexToRgba(accent, 0.08), border: `1px solid ${hexToRgba(accent, 0.25)}` }}>
      <div className="flex items-center justify-between gap-2">
        <button onClick={loading ? undefined : handleAsk} aria-busy={loading || undefined} className="flex items-center gap-2 text-sm font-semibold" style={{ color: accent }}>
          <TextoDeBoton estado={loading ? 'cargando' : 'reposo'} icono={<Sparkles size={16} />} textoCargando="Pensando…">{label}</TextoDeBoton>
        </button>
        <SelectorDeArchivos
          clase="imagen" accept={ACEPTA_IMAGEN_O_PDF}
          disabled={loading} onElegir={(f) => handleFile(eventoDeArchivos(f))}
        >
          {({ abrir }) => (
            <button onClick={abrir} className="flex items-center gap-1 text-xs flex-shrink-0 p-1.5 -m-1.5 toque-44" style={{ color: COLORS.textMuted }} aria-label="Adjuntar foto, captura o PDF" title="Adjuntar foto, captura o PDF">
              <Paperclip size={13} />
            </button>
          )}
        </SelectorDeArchivos>
      </div>
      {adjunto && (
        <div className="flex items-center gap-1.5 mt-2 text-xs" style={{ color: COLORS.textMuted }}>
          {adjunto.tipo === 'imagen' ? <ImageIcon size={12} /> : <FileText size={12} />}
          <span className="truncate flex-1">{adjunto.nombre}</span>
          <button onClick={() => setAdjunto(null)} aria-label="Quitar adjunto"><X size={12} /></button>
        </div>
      )}
      {iaPendiente && <IAProximamente accent={accent} onCerrar={() => setIaPendiente(false)} className="mt-3" />}
      {errorMsg && <p role="alert" className="text-xs mt-2" style={{ color: COLORS.textMuted }}>{errorMsg}</p>}
      {response && !errorMsg && <p className="text-sm mt-2 leading-relaxed" style={{ color: COLORS.text }}>{response}</p>}
    </div>
  );
}

// Fase 18 — panel de sugerencias fijo arriba a la izquierda. Nunca se dispara solo (mismo
// criterio que el resto de la IA en toda la app): el icono solo abre/cierra el panel, y dentro
// hace falta un toque explícito en "Generar sugerencias" para llamar a la IA la primera vez.
// `lado` desde BI Fase 2: la lupa se queda con la esquina izquierda (apartado 1), así que este
// panel se va a la derecha. El desplegable se alinea al mismo lado que su botón para no salirse
// de la pantalla en un móvil estrecho.
export function SuggestionsButton({ accent, buildPrompt, lado = 'izquierda' }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [asked, setAsked] = useState(false);
  const [iaPendiente, setIaPendiente] = useState(false);
  const contenedor = useRef(null);

  /* 🐛 Corrección 003 — el panel solo se cerraba con su X (12 px). Ahora también al tocar FUERA
     de él y de su bombilla. `pointerdown` vale para el dedo y para el ratón; va en captura para
     enterarse aunque lo de fuera pare la propagación, y NO cancela nada: el botón de fuera que se
     toque recibe su toque como siempre. Tocar dentro (o la propia bombilla, que ya lo alterna)
     no lo cierra. El escuchador solo existe mientras el panel está abierto y se quita al cerrar. */
  useEffect(() => {
    if (!open) return undefined;
    const alTocar = (ev) => {
      if (contenedor.current && !contenedor.current.contains(ev.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', alTocar, true);
    return () => document.removeEventListener('pointerdown', alTocar, true);
  }, [open]);

  const handleAsk = async () => {
    setLoading(true);
    setErrorMsg('');
    setIaPendiente(false);
    try {
      const text = await askAI(AI_SYSTEM, buildPrompt());
      setResponse(text || 'No tengo suficientes datos todavía para sugerir algo concreto.');
      setAsked(true);
    } catch (e) {
      // 🔓 P3 — igual que el panel de la IA: ni la frase técnica del servidor.
      registrarErrorIA(e, 'Sugerencias');
      const estado = estadoDeErrorIA(e, 'No he podido conectar con la IA ahora mismo.');
      setIaPendiente(estado.pendiente);
      setErrorMsg(estado.pendiente ? '' : estado.texto);
    } finally {
      setLoading(false);
    }
  };

  return (
    /* Entrega 3 · F1, apartado 1 — la altura la pone `accion-superior` (index.css) a partir
       de `env(safe-area-inset-top)`: en un iPhone con isla este botón caía justo encima de la
       batería. Nunca devolver aquí un `top` en línea, que ganaría a la clase. */
    <div className={`accion-superior fixed z-flotante ${lado === 'derecha' ? 'accion-derecha' : 'accion-izquierda'}`} ref={contenedor}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="toque-44 w-9 h-9 rounded-full flex items-center justify-center transition-transform active:scale-90"
        style={{ background: hexToRgba(accent, 0.15), border: `1px solid ${hexToRgba(accent, 0.3)}`, backdropFilter: desenfoque('medium'), WebkitBackdropFilter: desenfoque('medium') }}
        aria-expanded={open}
        aria-label="Sugerencias de la IA"
      >
        <Lightbulb size={16} style={{ color: accent }} />
      </button>
      {open && (
        /* MS F6, apartados 12 y 14 — el panel NACE DE SU BOTÓN: crece desde la esquina en la que está
           (`menu-entra` con su `transform-origin`), corto y discreto. Profundidad 3, sin velo. */
        <div
          className="mt-2 rounded-2xl p-3 absolute menu-entra flotante-cabe"
          style={{ width: 252, background: COLORS.surface, border: `1px solid ${COLORS.border}`, boxShadow: sombra('flotante'), transformOrigin: lado === 'derecha' ? 'top right' : 'top left', ...(lado === 'derecha' ? { right: 0 } : { left: 0 }) }}
        >
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs font-semibold" style={{ color: COLORS.text }}>Sugerencias</p>
            <button onClick={() => setOpen(false)} aria-label="Cerrar sugerencias" className="toque-44 p-1 -m-1"><X size={12} style={{ color: COLORS.textMuted }} /></button>
          </div>
          {!asked && !loading && (
            <button onClick={handleAsk} className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: accent }}>
              <Sparkles size={13} /> Generar sugerencias
            </button>
          )}
          {loading && (
            <p className="text-xs flex items-center gap-1.5" style={{ color: COLORS.textMuted }}>
              <Loader2 size={12} className="animate-spin" /> Pensando…
            </p>
          )}
          {iaPendiente && <IAProximamente accent={accent} onCerrar={() => setIaPendiente(false)} />}
          {errorMsg && <p role="alert" className="text-xs" style={{ color: COLORS.textMuted }}>{errorMsg}</p>}
          {response && !errorMsg && (
            <>
              <p className="text-xs leading-relaxed" style={{ color: COLORS.text }}>{response}</p>
              <button onClick={handleAsk} disabled={loading} className="text-xs font-semibold mt-2" style={{ color: accent }}>Actualizar</button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

// Fila de resultado. Se usa igual para los resultados de la búsqueda, para las
// sugerencias iniciales y para los accesos recientes: son la misma cosa (una entrada
// del índice que se puede abrir), así que se ven igual.
function FilaResultado({ entrada, accent, onClick }) {
  const Icono = entrada.icono;
  const ubicacion = entrada.tipo === 'ajuste' ? 'Ajustes'
    : entrada.tipo === 'accion' ? 'Acción rápida'
    : 'Módulo';
  return (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left transition-transform active:scale-[0.98]"
      style={{ background: COLORS.surface2 }}
    >
      {Icono
        ? <Icono size={15} style={{ color: accent, flexShrink: 0 }} />
        : entrada.tipo === 'accion'
          ? <Plus size={15} style={{ color: accent, flexShrink: 0 }} />
          : <Search size={15} style={{ color: accent, flexShrink: 0 }} />}
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold truncate" style={{ color: COLORS.text }}>{entrada.titulo}</span>
        <span className="block text-xs truncate" style={{ color: COLORS.textMuted }}>
          {ubicacion}{entrada.descripcion ? ` · ${entrada.descripcion}` : ''}
        </span>
      </span>
      <ChevronRight size={14} style={{ color: COLORS.textMuted, flexShrink: 0 }} />
    </button>
  );
}

// Apartado 10: la pregunta que ya ha escrito se le pasa tal cual a la IA. No se le pide
// que la vuelva a escribir, que es justo lo que la especificación prohíbe.
function BotonPreguntarIA({ query, accent, onClick }) {
  return (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left mt-3 transition-transform active:scale-[0.98]"
      style={{ background: hexToRgba(accent, 0.12), border: `1px solid ${hexToRgba(accent, 0.28)}` }}
    >
      <Sparkles size={15} style={{ color: accent, flexShrink: 0 }} />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold" style={{ color: COLORS.text }}>Preguntar a la IA</span>
        <span className="block text-xs truncate" style={{ color: COLORS.textMuted }}>{query}</span>
      </span>
      <CornerDownLeft size={14} style={{ color: COLORS.textMuted, flexShrink: 0 }} />
    </button>
  );
}

// Fase 18 + Entrega 2 · BI Fase 2 — el acceso único de búsqueda e IA.
//
// LO QUE HACÍA (Fase 18)
// Buscar en los DATOS de Josué preguntando a la IA: "¿cuántas horas dormí de media?".
// Eso sigue funcionando exactamente igual, y sigue disparándose solo a un toque.
//
// LO QUE AÑADE BI FASE 2
// Buscar FUNCIONES, PANTALLAS Y AJUSTES y abrirlos directo. Antes, para cambiar un color,
// Josué tenía que recordar que eso vive en Más → Ajustes → Apariencia. Ahora escribe
// "colores" y pulsa el resultado.
//
// POR QUÉ ES EL MISMO MODAL Y NO UNO NUEVO
// El apartado 20 lo pide literalmente: "BUSCAR → ENCONTRAR → ABRIR y también PREGUNTAR →
// IA → RESPUESTA. Todo desde el mismo acceso". Y el apartado 16 prohíbe duplicar la IA que
// ya existe. Así que se amplía este componente en vez de poner un segundo buscador al lado.
//
// CÓMO DECIDE QUÉ ENSEÑAR (apartado 11)
// No obliga a elegir entre "buscar" o "preguntar". Mientras escribe salen los resultados
// del índice; si además el texto parece una pregunta, la opción de preguntar a la IA sube
// arriba del todo. "¿cómo cambio los colores?" enseña las dos cosas.
export function UniversalSearchModal({ accent, onClose, buildContext, indice, onIr, recientes = [], onRecordar, onLimpiarRecientes }) {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const inputRef = useRef(null);

  // Apartado 3: el campo recibe el foco al abrirse. En iOS eso además levanta el teclado,
  // que es lo que Josué quiere si ha pulsado la lupa a propósito.
  useEffect(() => { inputRef.current && inputRef.current.focus(); }, []);
  // MS F6, apartado 33 — con teclado también se cierra: Escape, como el resto de capas (E3 F9,
  // FIT F39). Era la única ventana grande sin él.
  useEffect(() => {
    const alPulsar = (ev) => { if (ev.key === 'Escape') onClose(); };
    document.addEventListener('keydown', alPulsar);
    return () => document.removeEventListener('keydown', alPulsar);
  }, [onClose]);

  // Apartado 7: los resultados aparecen mientras escribe. Es una búsqueda local sobre un
  // índice de unas treinta entradas — instantánea, sin red y sin debounce que la retrase
  // (apartado 13: "VELOCIDAD > EFECTOS").
  // BI Fase 4 — toda la decisión (qué enseñar y en qué orden) vive en el motor, no
  // aquí: así los ocho casos del apartado 20 se prueban sin renderizar nada, y este
  // componente solo tiene que pintar lo que le dicen.
  const { intencion, resultados, iaPrimero, sugerencia: quizas } = useMemo(
    () => resolverConsulta(indice, query),
    [indice, query],
  );
  const hayTexto = query.trim().length > 0;

  // Apartado 17 — con el buscador vacío, atajos a funciones REALES. Salen del índice,
  // así que un módulo desactivado no puede aparecer aquí.
  const sugerencias = useMemo(() => sugerenciasIniciales(indice), [indice]);

  const abrir = (entrada) => {
    onRecordar && onRecordar(entrada);
    onIr && onIr(entrada);
    onClose();
  };

  const handleSearch = async () => {
    if (!query.trim()) return;
    setLoading(true);
    setErrorMsg('');
    setResponse('');
    try {
      const contexto = buildContext();
      const prompt =
        `Josué pregunta en lenguaje natural sobre sus propios datos guardados en la app: "${query}". ` +
        `Datos disponibles de todos sus módulos (JSON, puede venir recortado a lo más reciente): ${JSON.stringify(contexto)}. ` +
        `Responde solo con lo que puedas encontrar o calcular a partir de esos datos; si la pregunta no se puede responder con ellos, dilo abiertamente en vez de inventar.`;
      const text = await askAI(AI_SYSTEM, prompt);
      setResponse(text || 'No he encontrado nada relevante para eso en tus datos.');
    } catch (e) {
      // Apartado 15 — nada de "500 Internal Server Error". `askAI` ya devuelve
      // mensajes escritos para una persona en los casos previstos (sin clave, modelo
      // desconocido, sin conexión); cualquier otra cosa es un fallo interno y se
      // resume en una frase, sin código ni traza.
      const m = e && typeof e.message === 'string' ? e.message : '';
      const parecetecnico = !m || /\b(\d{3}|error|failed|fetch|network|undefined|null)\b/i.test(m);
      setErrorMsg(parecetecnico ? 'No he podido responder ahora mismo.' : m);
    } finally {
      setLoading(false);
    }
  };

  // Optimización de navegación/scroll — portal, mismo motivo que el resto de modales de esta fase.
  return createPortal(
    <div className="fixed inset-0 z-capa flex items-start justify-center velo-arriba px-4" style={{ background: CAPAS.veloHoja, '--velo-arriba': '5rem' }} onClick={onClose}>
      <div
        className="w-full max-w-md rounded-3xl p-4"
        style={{ background: COLORS.surface, border: `1px solid ${COLORS.border}` }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-3">
          <p className="text-sm font-semibold flex items-center gap-1.5" style={{ color: COLORS.text }}>
            <Search size={15} /> Buscar o preguntar
          </p>
          <button onClick={onClose} className="p-1.5 rounded-full" style={{ background: COLORS.surface2 }} aria-label="Cerrar buscador">
            <X size={14} style={{ color: COLORS.text }} />
          </button>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative flex-1 min-w-0">
            <TextInput
              ref={inputRef}
              placeholder="Buscar funciones, ajustes o preguntar…"
              value={query}
              onChange={(e) => { setQuery(e.target.value); setResponse(''); setErrorMsg(''); }}
              onKeyDown={(e) => {
                // Enter abre el primer resultado si lo hay; si no, pregunta a la IA. Es el
                // atajo que hace que "colores" + Enter sea todo el recorrido (apartado 12).
                if (e.key !== 'Enter') return;
                if (resultados.length > 0 && !iaPrimero) abrir(resultados[0]);
                else handleSearch();
              }}
              style={{ paddingRight: hayTexto ? 34 : undefined }}
            />
            {/* Apartado 3: botón para limpiar. Solo aparece si hay algo que limpiar. */}
            {hayTexto && (
              <button
                onClick={() => { setQuery(''); setResponse(''); setErrorMsg(''); inputRef.current && inputRef.current.focus(); }}
                className="absolute rounded-full flex items-center justify-center"
                style={{ right: 8, top: '50%', transform: 'translateY(-50%)', width: 20, height: 20, background: COLORS.surface2 }}
                aria-label="Limpiar búsqueda"
              >
                <X size={11} style={{ color: COLORS.textMuted }} />
              </button>
            )}
          </div>
          <button
            onClick={handleSearch}
            disabled={loading || !hayTexto}
            className="rounded-xl flex items-center justify-center flex-shrink-0 disabled:opacity-60"
            style={{ width: 44, height: 42, background: accent }}
            aria-label="Preguntar a la IA"
            aria-busy={loading || undefined}
          >
            {loading ? <Loader2 size={16} className="animate-spin" aria-hidden="true" style={{ color: COLORS.textOnAccent }} /> : <Sparkles size={16} style={{ color: COLORS.textOnAccent }} />}
          </button>
        </div>

        {/* Apartado 14: con el teclado abierto en un iPhone queda poca altura. La lista scrollea
            ella sola en vez de empujar el modal fuera de la pantalla. */}
        <div style={{ maxHeight: '46vh', overflowY: 'auto' }}>
          {/* Apartado 11: si parece una pregunta, la IA va primero — pero los resultados
              siguen debajo, no se le obliga a elegir. */}
          {hayTexto && iaPrimero && !response && !loading && (
            <BotonPreguntarIA query={query} accent={accent} onClick={handleSearch} />
          )}

          {/* Apartado 18 — se avisa de la errata en vez de dejarle pensando por qué sale
              algo que no ha escrito. */}
          {hayTexto && quizas && (
            <p className="text-xs mt-3" style={{ color: COLORS.textMuted }}>
              ¿Quizá buscas <span style={{ color: COLORS.text, fontWeight: 600 }}>{quizas}</span>?
            </p>
          )}

          {/* MS F10, apartado 14 — una letra más no recarga la lista: los resultados que
              siguen se quedan (su `key` es su id) y se recolocan, los nuevos entran. */}
          {hayTexto && resultados.length > 0 && (
            <ListaAnimada as="ul" className="mt-3 space-y-1">
              {resultados.map((r) => (
                <li key={r.id} data-flip-id={`r-${r.id}`}><FilaResultado entrada={r} accent={accent} onClick={() => abrir(r)} /></li>
              ))}
            </ListaAnimada>
          )}

          {/* Apartado 7 — con una función encontrada, la función manda y la IA queda
              debajo como segundo camino: "si el usuario quiere hacerlo directamente,
              Abrir; si quiere una explicación, IA". Usar la IA para algo que la app
              resuelve sola sería absurdo. */}
          {hayTexto && !iaPrimero && resultados.length > 0 && !response && !loading && (
            <BotonPreguntarIA query={query} accent={accent} onClick={handleSearch} />
          )}

          {/* Apartado 9: sin coincidencias no se deja una pantalla vacía — se ofrece la IA. */}
          {hayTexto && resultados.length === 0 && !iaPrimero && !response && !loading && (
            <div className="mt-3">
              <p className="text-sm font-semibold" style={{ color: COLORS.text }}>No hemos encontrado esa función</p>
              <p className="text-xs mt-1 mb-2" style={{ color: COLORS.textMuted }}>
                Puedes preguntárselo a la IA sobre tus propios datos.
              </p>
              <BotonPreguntarIA query={query} accent={accent} onClick={handleSearch} />
            </div>
          )}

          {/* Apartado 14 — estado de carga con nombre, no una rueda a secas. */}
          {loading && (
            <p className="text-sm mt-3 flex items-center gap-2" style={{ color: COLORS.textMuted }}>
              <Loader2 size={14} className="animate-spin" /> Pensando…
            </p>
          )}

          {/* Apartado 15 — un error no enseña nada técnico y SIEMPRE deja reintentar,
              con el buscador intacto detrás. */}
          {errorMsg && (
            <div className="mt-3">
              <p className="text-sm" style={{ color: COLORS.text }}>{errorMsg}</p>
              <button onClick={handleSearch} className="text-xs font-semibold mt-1.5" style={{ color: accent }}>
                Reintentar
              </button>
            </div>
          )}
          {response && !errorMsg && <p className="text-sm mt-3 leading-relaxed" style={{ color: COLORS.text }}>{response}</p>}
          {!hayTexto && !response && !errorMsg && !loading && (
            <>
              {/* Apartado 16 — accesos recientes. Son ids de funciones, nunca texto que
                  Josué haya escrito: un historial de búsquedas podría guardar una pregunta
                  personal, y esto no. Viven solo en este dispositivo. */}
              {recientes.length > 0 && (
                <div className="mt-3">
                  <div className="flex items-center justify-between mb-1.5">
                    <p className="text-xs font-semibold" style={{ color: COLORS.textMuted }}>Recientes</p>
                    <button onClick={onLimpiarRecientes} className="text-xs" style={{ color: COLORS.textMuted }}>Limpiar</button>
                  </div>
                  <ul className="space-y-1">
                    {recientes.map((r) => (
                      <li key={r.id}><FilaResultado entrada={r} accent={accent} onClick={() => abrir(r)} /></li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Apartado 17 — atajos a funciones reales, sacadas del índice. */}
              {sugerencias.length > 0 && (
                <div className="mt-3">
                  <p className="text-xs font-semibold mb-1.5" style={{ color: COLORS.textMuted }}>Ir rápido a</p>
                  <ul className="space-y-1">
                    {sugerencias.map((r) => (
                      <li key={r.id}><FilaResultado entrada={r} accent={accent} onClick={() => abrir(r)} /></li>
                    ))}
                  </ul>
                </div>
              )}

              <p className="text-xs mt-3" style={{ color: COLORS.textMuted }}>
                Escribe el nombre de una pantalla o un ajuste para abrirlo — "colores", "dormir", "dinero" —, o haz una pregunta sobre tus datos guardados.
              </p>
            </>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}

export function ScoreGauge({ value, accent, size = 118 }) {
  const stroke = 10;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - value / 100);
  return (
    <svg width={size} height={size} style={{ transform: 'rotate(-90deg)', flexShrink: 0 }}>
      <defs>
        <linearGradient id="gaugeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={shade(accent, 55)} />
          <stop offset="55%" stopColor={accent} />
          <stop offset="100%" stopColor={shade(accent, -45)} />
        </linearGradient>
      </defs>
      <circle cx={size / 2} cy={size / 2} r={r} stroke={COLORS.surface2} strokeWidth={stroke} fill="none" />
      <circle
        cx={size / 2} cy={size / 2} r={r}
        stroke="url(#gaugeGrad)" strokeWidth={stroke} strokeLinecap="round" fill="none"
        strokeDasharray={c} strokeDashoffset={offset}
        style={{ transition: transicion('stroke-dashoffset', 'cinematic') }}
      />
    </svg>
  );
}

/* ===========================================================================
   ENTREGA 3 · FASE 14 (HC F9) — EL ESQUELETO DE CARGA (apartados 23 y 24)
   ===========================================================================
   *"Nunca mostrar una pantalla completamente vacía mientras se cargan datos.
   Utilizar skeletons… deben respetar la forma real de las cards."*

   ⚠️ **Respetar la forma real** es lo que importa: un esqueleto que no se parece
   a lo que viene después produce un salto al cargar, que es justo lo que el
   apartado 21 pide evitar. Por eso las alturas salen de `ESQUELETOS`
   (`pulidoHC.js`), sacadas de la pantalla que imita.

   ⚠️ Y el latido vive en `index.css`, así que respeta "Reducir movimiento" solo.

   🚨 `aria-hidden` + `role="status"` en el contenedor: quien usa un lector de
   pantalla oye *"Cargando"* una vez, no cinco cajas vacías. */
export function Esqueleto({ alturas = [72, 96, 72], etiqueta = 'Cargando', quieto = false }) {
  /* MS F16, apartado 9 — `quieto`: ya ha dicho que tarda, y deja de latir (`esqueleto-quieto`). */
  return (
    <div className="space-y-3" role="status" aria-label={etiqueta}>
      {alturas.map((alto, i) => (
        <div
          key={i}
          className={quieto ? 'esqueleto esqueleto-quieto' : 'esqueleto'}
          aria-hidden="true"
          style={{ height: alto, background: COLORS.surface2, border: `1px solid ${COLORS.border}` }}
        />
      ))}
    </div>
  );
}
