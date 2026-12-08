/* ===========================================================================
   🗂 HORARIOS · FASE 4 · F4-7 — LA HOJA «EXPORTAR» (`docs/20` §5.6, D-H7)
   ===========================================================================
   Tres decisiones y una acción: **Qué** (Este día · Esta semana), **Formato** (Imagen · PDF), **Horarios** (todos los
   activos o uno de ellos; solo si hay más de uno) y **[Compartir o guardar]** («Guardar» si el navegador no puede
   compartir archivos). Con una vista previa en miniatura del resultado, que es el mismo lienzo que se exporta.

   El dibujo y el PDF son de `src/lib/exportacionVisualHorario.js` (puros). Aquí solo se pinta en un `<canvas>`, se saca
   el archivo (`toBlob`) y se comparte (`navigator.share` con archivos) o se descarga. **No escribe nada** en la cuenta.
   Es la hoja de siempre (`Hoja` de `quickAdd.jsx`: portal, velo, asa, Escape): ningún movimiento propio. */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { COLORS } from '../tokens';
import { hexToRgba, addDays } from '../lib/helpers';
import { PrimaryButton, Field, Select } from './ui';
import { Hoja } from './quickAdd';
import {
  ALCANCES_EXPORTAR, FORMATOS_EXPORTAR, planDelDia, planDeLaSemana, pintarPlan, escribirPdf, nombreDeArchivo,
  horariosParaExportar,
} from '../lib/exportacionVisualHorario';
import { FUENTE_CUADRICULA } from '../lib/cuadriculaHorario';
import { inicioDeSemana } from '../lib/semana';

/** ¿Puede este navegador compartir un archivo? (Safari en el iPhone, sí; muchos de escritorio, no.) */
export function puedeCompartirArchivos(nav = typeof navigator !== 'undefined' ? navigator : null) {
  try {
    if (!nav || typeof nav.share !== 'function' || typeof nav.canShare !== 'function' || typeof File === 'undefined') return false;
    return nav.canShare({ files: [new File([''], 'prueba.png', { type: 'image/png' })] });
  } catch { return false; }
}

const aBlob = (lienzo, tipo, calidad) => new Promise((res, rej) => {
  lienzo.toBlob((b) => (b ? res(b) : rej(new Error('sin imagen'))), tipo, calidad);
});

/** El archivo, listo: PNG tal cual, o el JPEG del lienzo dentro de un PDF A4. */
async function archivoDe(lienzo, { formato, nombre }) {
  if (formato === 'pdf') {
    const jpeg = new Uint8Array(await (await aBlob(lienzo, 'image/jpeg', 0.92)).arrayBuffer());
    const pdf = escribirPdf(jpeg, { anchoPx: lienzo.width, altoPx: lienzo.height, titulo: 'Horario' });
    return new File([pdf], nombre, { type: 'application/pdf' });
  }
  return new File([await aBlob(lienzo, 'image/png')], nombre, { type: 'image/png' });
}

function descargar(archivo) {
  const url = URL.createObjectURL(archivo);
  const a = document.createElement('a');
  a.href = url; a.download = archivo.name; a.rel = 'noopener';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

function Opciones({ titulo, opciones, valor, onCambiar, accent, dato }) {
  return (
    <div>
      <p className="text-xs font-semibold mb-1.5" style={{ color: COLORS.textMuted }}>{titulo}</p>
      <div className="flex gap-2" role="group" aria-label={titulo}>
        {opciones.map((o) => {
          const activa = o.id === valor;
          return (
            <button key={o.id} type="button" aria-pressed={activa} onClick={() => onCambiar(o.id)} {...{ [dato]: o.id }}
              className="flex-1 px-3 py-2 rounded-xl text-sm font-semibold toque-44 active:opacity-70"
              style={{ background: activa ? hexToRgba(accent, 0.16) : hexToRgba(COLORS.border, 0.3), border: `1px solid ${activa ? accent : 'transparent'}`, color: COLORS.text }}>
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function HojaExportarHorario({ estado, fecha, hoy, asignaturas = [], alcanceInicial = 'dia', accent, onCerrar }) {
  const [alcance, setAlcance] = useState(alcanceInicial === 'semana' ? 'semana' : 'dia');
  const [formato, setFormato] = useState('png');
  const [horarioId, setHorarioId] = useState('');
  const [estadoAccion, setEstadoAccion] = useState(null); // null | 'preparando' | { tipo, texto }
  const lienzo = useRef(null);
  const compartible = useMemo(() => puedeCompartirArchivos(), []);

  const fechas = useMemo(() => {
    if (alcance === 'dia') return [fecha];
    const lunes = inicioDeSemana(fecha);
    return Array.from({ length: 7 }, (_, i) => addDays(lunes, i));
  }, [alcance, fecha]);
  const horarios = useMemo(() => horariosParaExportar(estado, fechas), [estado, fechas]);
  const elegido = horarios.some((h) => h.id === horarioId) ? horarioId : '';

  /* C-98 — la semana se mide con el mismo lienzo y la misma letra con las que se pinta (para partir el texto en líneas). */
  const medir = useMemo(() => {
    try {
      const ctx = typeof document !== 'undefined' ? document.createElement('canvas').getContext('2d') : null;
      if (!ctx || typeof ctx.measureText !== 'function') return undefined;
      return (tam, peso, t) => { ctx.font = `${peso} ${tam}px ${FUENTE_CUADRICULA}`; return ctx.measureText(String(t)).width * 1.02; };
    } catch { return undefined; }
  }, []);
  const plan = useMemo(() => {
    const op = { asignaturas, hoy, horarioId: elegido || null, acento: accent, ...(medir ? { medir } : {}) };
    return alcance === 'semana' ? planDeLaSemana(estado, fecha, op) : planDelDia(estado, fecha, op);
  }, [alcance, estado, fecha, hoy, asignaturas, elegido, accent, medir]);

  /* La vista previa ES el lienzo que se exporta: se pinta a tamaño real y se enseña pequeño. */
  useEffect(() => {
    const c = lienzo.current;
    if (!c || !plan) return;
    c.width = plan.ancho; c.height = plan.alto;
    const ctx = c.getContext('2d');
    if (ctx) pintarPlan(ctx, plan);
  }, [plan]);

  const exportar = async () => {
    const c = lienzo.current;
    if (!c || !plan || estadoAccion === 'preparando') return;
    setEstadoAccion('preparando');
    const lunes = alcance === 'semana' ? inicioDeSemana(fecha) : fecha;
    try {
      const archivo = await archivoDe(c, { formato, nombre: nombreDeArchivo({ alcance, fecha: lunes, formato }) });
      if (compartible && navigator.canShare({ files: [archivo] })) {
        try {
          await navigator.share({ files: [archivo], title: 'Horario' });
          setEstadoAccion({ tipo: 'hecho', texto: 'Listo.' });
        } catch (err) {
          /* Cerrar la hoja de compartir no es un fallo: no se dice nada. */
          setEstadoAccion(err && err.name === 'AbortError' ? null : { tipo: 'error', texto: 'No se ha podido compartir. Prueba otra vez.' });
        }
      } else {
        descargar(archivo);
        setEstadoAccion({ tipo: 'hecho', texto: `Guardado como «${archivo.name}».` });
      }
    } catch {
      setEstadoAccion({ tipo: 'error', texto: 'No se ha podido preparar el archivo. Prueba otra vez.' });
    }
  };

  const preparando = estadoAccion === 'preparando';
  return (
    <Hoja titulo="Exportar" sub={alcance === 'semana' ? 'Esta semana' : 'Este día'} onCerrar={onCerrar}>
      <div className="space-y-3" data-exportar-hoja="">
        <Opciones titulo="Qué" opciones={ALCANCES_EXPORTAR} valor={alcance} onCambiar={(v) => { setAlcance(v); setEstadoAccion(null); }} accent={accent} dato="data-exportar-alcance" />
        <Opciones titulo="Formato" opciones={FORMATOS_EXPORTAR} valor={formato} onCambiar={(v) => { setFormato(v); setEstadoAccion(null); }} accent={accent} dato="data-exportar-formato" />
        {horarios.length > 1 && (
          <Field label="Horarios">
            <Select value={elegido} onChange={(e) => { setHorarioId(e.target.value); setEstadoAccion(null); }} data-exportar-horario="">
              <option value="">Todos los activos</option>
              {horarios.map((h) => <option key={h.id} value={h.id}>{h.nombre}</option>)}
            </Select>
          </Field>
        )}
        <div className="rounded-xl overflow-hidden mx-auto" style={{ border: `1px solid ${COLORS.border}`, width: alcance === 'semana' ? '100%' : '62%' }}>
          <canvas ref={lienzo} data-exportar-vista={alcance} role="img" aria-label={`Vista previa: ${alcance === 'semana' ? 'esta semana' : 'este día'}`}
            style={{ display: 'block', width: '100%', height: 'auto' }} />
        </div>
        {estadoAccion && estadoAccion !== 'preparando' && (
          <p role="status" data-exportar-aviso={estadoAccion.tipo} className="text-xs font-semibold"
            style={{ color: estadoAccion.tipo === 'error' ? COLORS.warning : COLORS.text }}>{estadoAccion.texto}</p>
        )}
        <div data-exportar-accion="">
          <PrimaryButton accent={accent} disabled={!plan} onClick={exportar}
            estado={preparando ? 'cargando' : 'reposo'} textoCargando="Preparando…">
            {compartible ? 'Compartir o guardar' : 'Guardar'}
          </PrimaryButton>
        </div>
      </div>
    </Hoja>
  );
}
