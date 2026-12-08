/* ===========================================================================
   🗓 HORARIOS · LA CUADRÍCULA SEMANAL EN PANTALLA (2026-12-08; `docs/22` §14, C-98)
   ===========================================================================
   Pinta la maqueta de `src/lib/cuadriculaHorario.js` (la misma que la exportación): días arriba, horas en punto a la
   izquierda y cada actividad en su día, con su hora y su duración. Nombre entero y «(profesor)» debajo si se conoce.

   · El texto se mide con la MISMA letra con la que se pinta (un lienzo fuera de pantalla), se parte en líneas y, si no
     cabe, crece la escala de toda la cuadrícula: nunca «…» ni un nombre cortado, y todo sigue alineado con su hora.
   · El tema (claro u oscuro) es el del horario, no el de la aplicación: sus colores salen de la paleta del tema elegido.
   · Solo lee. Tocar una actividad llama a `onAbrir` con su dato (si quien la usa lo pasa); no guarda nada.
   =========================================================================== */
import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  maquetaSemana, anchosDeColumnas, escalaDeCuadricula, paletaDeCuadricula, coloresDePieza, medirAprox,
  FUENTE_CUADRICULA, LETRA, TEMAS_CUADRICULA, normalizarTema, aHora,
} from '../lib/cuadriculaHorario';
import { COLORS } from '../tokens';
import { hexToRgba } from '../lib/helpers';

const EJE = 38;
const CABECERA = 30;

/* Medir con un lienzo y la letra de la cuadrícula; con un 4 % de margen para que el navegador no se pase al pintarla. */
function crearMedidor() {
  try {
    const ctx = typeof document !== 'undefined' ? document.createElement('canvas').getContext('2d') : null;
    if (!ctx || typeof ctx.measureText !== 'function') return medirAprox;
    return (tam, peso, s) => { ctx.font = `${peso} ${tam}px ${FUENTE_CUADRICULA}`; return ctx.measureText(String(s)).width * 1.04; };
  } catch { return medirAprox; }
}

/** «Claro · Oscuro»: cómo se ve ESTE horario. Cambiarlo es un cambio del horario (lo guarda quien lo usa). */
export function SelectorTemaCuadricula({ tema, onCambiar, accent, disabled = false }) {
  const actual = normalizarTema(tema);
  const chip = (activo) => ({
    background: activo ? hexToRgba(accent, 0.18) : COLORS.surface2,
    border: `1px solid ${activo ? accent : COLORS.border}`, color: COLORS.text,
  });
  return (
    <div role="group" aria-label="Cómo se ve este horario" className="flex flex-wrap gap-1.5" data-cuadricula-tema-selector={actual}>
      {TEMAS_CUADRICULA.map((t) => (
        <button key={t.id} type="button" disabled={disabled} aria-pressed={actual === t.id} onClick={() => onCambiar(t.id)}
          data-cuadricula-tema={t.id} className="px-2.5 py-1.5 rounded-full text-xs font-semibold toque-44" style={chip(actual === t.id)}>
          {t.label}
        </button>
      ))}
    </div>
  );
}

export default function CuadriculaHorario({ piezas = [], descansos = [], dias = null, tema = 'claro', onAbrir = null, vacio = 'Sin actividades con hora.' }) {
  const caja = useRef(null);
  const [ancho, setAncho] = useState(340);
  const medir = useMemo(crearMedidor, []);
  const paleta = useMemo(() => paletaDeCuadricula(tema), [tema]);
  const maqueta = useMemo(() => maquetaSemana({ piezas, descansos, dias }), [piezas, descansos, dias]);

  useLayoutEffect(() => {
    const el = caja.current;
    if (!el) return undefined;
    const leer = () => { const w = Math.floor(el.clientWidth); if (w > 0) setAncho(w); };
    leer();
    if (typeof ResizeObserver !== 'function') return undefined;
    const ro = new ResizeObserver(leer);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const anchoDias = Math.max(140, ancho - EJE);
  const anchos = anchosDeColumnas(maqueta, anchoDias);
  const izquierdas = anchos.reduce((acc, w, i) => { acc.push(i === 0 ? 0 : acc[i - 1] + anchos[i - 1]); return acc; }, []);
  const { porMin, textos } = escalaDeCuadricula(maqueta, anchos, { medir, base: 0.9 });
  const alto = Math.ceil((maqueta.hasta - maqueta.desde) * porMin);
  const y = (m) => Math.round((m - maqueta.desde) * porMin);
  const indice = new Map(maqueta.columnas.map((c, i) => [c.dia, i]));
  /* Si el nombre corto de un día no cabe en su columna, los días de ese mismo ancho van con la inicial (todos igual). */
  const iniciales = new Set(maqueta.columnas.filter((c, i) => medir(10, 700, c.corto) > anchos[i] - 2).map((c) => c.peso));

  return (
    <div ref={caja} data-cuadricula-horario={paleta.tema} data-cuadricula-escala={porMin.toFixed(3)}
      className="rounded-2xl" style={{ background: paleta.fondo, color: paleta.texto, fontFamily: FUENTE_CUADRICULA, border: `1px solid ${paleta.linea}`, padding: '6px 4px 8px' }}>
      {/* Los días, arriba. */}
      <div className="relative" style={{ height: CABECERA, marginLeft: EJE }}>
        {maqueta.columnas.map((c, i) => (
          <div key={c.dia} data-cuadricula-dia={c.dia} title={c.nombre} className="absolute flex flex-col items-center justify-center"
            style={{ left: izquierdas[i], width: anchos[i], top: 0, height: CABECERA }}>
            <span className="font-bold leading-none" style={{ fontSize: 10, color: c.esHoy ? paleta.texto : paleta.tenue, textTransform: 'uppercase', letterSpacing: 0.3 }}>
              {iniciales.has(c.peso) ? c.corto.slice(0, 1) : c.corto}
            </span>
            {c.numero && <span className="leading-none mt-0.5" style={{ fontSize: 10, color: paleta.texto, fontWeight: c.esHoy ? 800 : 500 }}>{c.numero}</span>}
          </div>
        ))}
      </div>

      {maqueta.vacia && !maqueta.descansos.length ? (
        <p className="text-center py-6" style={{ fontSize: 12, color: paleta.tenue }} data-cuadricula-vacia="">{vacio}</p>
      ) : (
        <div className="relative" style={{ height: alto + 8 }}>
          {/* Las horas en punto, a la izquierda, con su línea. */}
          {maqueta.horas.map((h) => {
            const m = Number(h.slice(0, 2)) * 60;
            return (
              <div key={h} aria-hidden="true">
                <span data-cuadricula-hora={h} className="absolute tabular-nums" style={{ left: 0, width: EJE - 6, top: y(m) - 6, fontSize: 10, lineHeight: '12px', textAlign: 'right', color: paleta.tenue }}>{h}</span>
                <div className="absolute" style={{ left: EJE - 2, right: 0, top: y(m), height: 1, background: paleta.lineaSuave }} />
              </div>
            );
          })}
          {/* Las separaciones entre días. */}
          {maqueta.columnas.slice(1).map((c, i) => (
            <div key={`sep-${c.dia}`} aria-hidden="true" className="absolute" style={{ left: EJE + izquierdas[i + 1], top: 0, height: alto, width: 1, background: paleta.lineaSuave }} />
          ))}

          {maqueta.descansos.map((d) => {
            const i = indice.get(d.dia);
            const h = Math.max(10, y(d.finMin) - y(d.inicioMin) - 2);
            return (
              <div key={`d-${d.dia}-${d.inicioMin}`} data-cuadricula-descanso={d.dia} role="note"
                aria-label={`${d.etiqueta}, de ${aHora(d.inicioMin)} a ${aHora(d.finMin)}`}
                className="absolute flex items-center justify-center rounded-md"
                style={{ left: EJE + izquierdas[i] + 1, width: anchos[i] - 2, top: y(d.inicioMin) + 1, height: h, background: paleta.descanso }}>
                {h >= 11 && <span style={{ fontSize: 9, lineHeight: 1, color: paleta.tenue }}>{d.etiqueta}</span>}
              </div>
            );
          })}

          {maqueta.piezas.map((p) => {
            const i = indice.get(p.dia);
            const carril = anchos[i] / Math.max(1, p.carriles);
            const t = textos.get(p.clave);
            const col = coloresDePieza(p.colorBase, paleta);
            const etiqueta = [p.titulo, p.profesor ? `con ${p.profesor}` : '', `de ${aHora(p.inicioMin)} a ${aHora(p.finMin)}`, p.coincide ? 'coincide con otra actividad' : ''].filter(Boolean).join(', ');
            const estilo = {
              left: EJE + izquierdas[i] + p.carril * carril + 1, width: carril - 2,
              top: y(p.inicioMin) + 1, height: Math.max(8, y(p.finMin) - y(p.inicioMin) - 2),
              background: col.fondo, borderLeft: `${LETRA.marca}px solid ${col.marca}`, borderRadius: 6,
              padding: `0 ${LETRA.relleno}px`, outline: p.coincide ? `2px dashed ${paleta.aviso}` : undefined, outlineOffset: -2,
            };
            const contenido = (
              <>
                {t.titulo.map((l, k) => <span key={`t${k}`} className="block whitespace-nowrap" style={{ fontSize: t.tam, lineHeight: LETRA.alto, fontWeight: 700 }}>{l}</span>)}
                {t.profesor.map((l, k) => <span key={`p${k}`} className="block whitespace-nowrap" data-cuadricula-profesor="" style={{ fontSize: t.tamProfesor, lineHeight: LETRA.alto, fontWeight: 400 }}>{l}</span>)}
                {t.extra.map((l, k) => <span key={`x${k}`} className="block whitespace-nowrap" style={{ fontSize: t.tamProfesor, lineHeight: LETRA.alto, fontWeight: 600 }}>{l}</span>)}
              </>
            );
            const comun = {
              'data-cuadricula-pieza': p.titulo, 'data-cuadricula-pieza-dia': p.dia, 'aria-label': etiqueta,
              className: 'absolute flex flex-col items-center justify-center text-center', style: { ...estilo, color: col.texto },
            };
            return onAbrir && p.abrible !== false
              ? <button key={p.clave} type="button" onClick={() => onAbrir(p.dato)} {...comun}>{contenido}</button>
              : <div key={p.clave} role="group" {...comun}>{contenido}</div>;
          })}
        </div>
      )}
    </div>
  );
}
