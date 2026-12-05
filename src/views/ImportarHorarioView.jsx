/* ===========================================================================
   🗂 HORARIOS · FASE 5 — IMPORTAR UN HORARIO (`docs/20` §8.4, `docs/22`)
   ===========================================================================

   Se abre DENTRO del editor del borrador (`BorradorHorarioView`) del horario de destino: Josué lo elige antes de empezar
   (D-I2, desde «Importar un horario» de Mis horarios o desde el propio editor) y la pantalla lo dice arriba.

   🚨 **Nada se guarda aquí.** La importación preparada vive en memoria, como el borrador (D-I3). Lo que se confirma va
   al BORRADOR en UN paso (un Deshacer lo quita entero) y llega a la agenda solo con «Revisar y guardar», que vuelve a
   comprobar N-1 sobre todo. El motor es puro (`importacionHorario.js`); la lectura de fotos y PDF, `ocrHorario.js`
   (en el móvil, D-I1).

   Lo que decide Josué (2026-12-05) y cómo se ve:
   · C-94 — entran las filas válidas; se rechazan solo las que coinciden con el horario (N-1), cada una con su motivo.
   · D-I4 — los duplicados no se importan: se enseñan con su motivo.
   · D-I5 — las filas que coinciden ENTRE SÍ no entran hasta que él decida (corregir una o no importarla): no se elige
     ninguna por él.
   · `docs/20` §8.4 — lo dudoso se resalta con palabra, y hay que tocarlo o descartarlo antes de añadirlo.
   =========================================================================== */
import React, { useMemo, useRef, useState } from 'react';
import { ArrowLeft, Camera, ClipboardPaste, AlertTriangle, Check } from 'lucide-react';
import { COLORS } from '../tokens';
import { hexToRgba } from '../lib/helpers';
import { Card, SectionTitle, Field, TextInput, Textarea, Select, PrimaryButton } from '../components/ui';
import { SelectorDeArchivos } from '../components/selectorArchivos';
import { GiroDeCarga } from '../components/accesibilidadMotion';
import { ACEPTA_IMAGEN_O_PDF, MB } from '../lib/seleccionArchivos';
import { DIAS_SEMANA } from '../lib/horario';
import {
  TEXTOS_IMPORTACION, tablaDeTexto, interpretarCeldas, cajasATabla, prepararImportacion, corregirFila, marcarFila,
  revisarImportacion, incorporarImportacion,
} from '../lib/importacionHorario';
import { leerArchivoDeHorario, TEXTOS_OCR } from '../lib/ocrHorario';

export const TEXTOS_PANTALLA_IMPORTAR = Object.freeze({
  sinDias: 'No se ha encontrado la fila de los días (Lunes, Martes…). Prueba con una foto en la que se vea entera, o pega el horario como texto.',
  sinFilas: 'No se ha encontrado ninguna actividad. Revisa que la tabla tenga los días arriba y las horas a la izquierda.',
  formato: 'Copia la tabla de una hoja de cálculo o de un documento: los días en la primera fila y las horas en la primera columna (por ejemplo, «8:00-9:00»). Separa las columnas con tabuladores o con punto y coma.',
});

const nombreDia = (d) => (DIAS_SEMANA.find((x) => x.dia === d) || {}).label || 'Sin día';
const textoFila = (f) => `${f.nombre || 'Sin nombre'} · ${f.dia ? nombreDia(f.dia).toLowerCase() : 'sin día'}${f.inicio && f.fin ? ` · ${f.inicio}–${f.fin}` : ''}`;

/* Las filas leídas de una o varias páginas o del texto pegado → `{ filas, error }`. */
export function filasDeLectura({ texto = null, paginas = null } = {}) {
  if (texto !== null) {
    const { filas } = interpretarCeldas(tablaDeTexto(texto));
    return filas.length ? { filas, error: null } : { filas: [], error: TEXTOS_PANTALLA_IMPORTAR.sinFilas };
  }
  const todas = [];
  let algunaCabecera = false;
  for (const palabras of paginas || []) {
    const t = cajasATabla(palabras);
    if (!t.cabecera) continue;
    algunaCabecera = true;
    todas.push(...interpretarCeldas(t.tabla, { marcas: t.marcas }).filas);
  }
  if (!algunaCabecera) return { filas: [], error: TEXTOS_PANTALLA_IMPORTAR.sinDias };
  return todas.length ? { filas: todas, error: null } : { filas: [], error: TEXTOS_PANTALLA_IMPORTAR.sinFilas };
}

function Boton({ children, onClick, tono, disabled, ...resto }) {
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

/* Una fila de la revisión: lo leído, por qué no está lista (en palabras), y corregirla, darla por buena o no importarla. */
function FilaImportada({ fila: f, porId, accent, onCorregir, onMarcar }) {
  const [editando, setEditando] = useState(false);
  const [campos, setCampos] = useState({ dia: f.dia || '', inicio: f.inicio, fin: f.fin, nombre: f.nombre });
  const color = f.estado === 'lista' ? COLORS.positive : f.estado === 'descartada' ? COLORS.textMuted : COLORS.warning;
  const otra = (id) => (porId.get(id) ? textoFila(porId.get(id)) : '');
  return (
    <div className="rounded-xl px-3 py-2" data-importar-fila={f.id} data-importar-estado={f.estado} data-importar-motivo={f.motivo || ''}
      style={{ background: COLORS.surface, border: `1px solid ${hexToRgba(color, 0.45)}` }}>
      <p className="text-sm font-semibold" style={{ color: f.estado === 'descartada' ? COLORS.textMuted : COLORS.text }}>{f.nombre || 'Sin nombre'}</p>
      <p className="text-xs" style={{ color: COLORS.textMuted }}>
        {f.dia ? nombreDia(f.dia) : 'Sin día'}{f.inicio && f.fin ? ` · ${f.inicio}–${f.fin}` : ' · sin horas'}
      </p>
      {f.estado !== 'descartada' && f.dudosos.length > 0 && !f.revisada && (
        <ul className="mt-1" data-importar-dudosos="">
          {f.dudosos.map((m) => (
            <li key={m} className="text-xs flex items-center gap-1" style={{ color: COLORS.warning }}>
              <AlertTriangle size={12} aria-hidden="true" /> {TEXTOS_IMPORTACION.dudoso[m] || 'Revisa este dato'}
            </li>
          ))}
        </ul>
      )}
      {f.estado === 'rechazada' && (
        <div className="mt-1 text-xs" style={{ color: COLORS.text }} data-importar-por-que="">
          <p>{f.texto}</p>
          {f.de && <p style={{ color: COLORS.textMuted }}>{`Igual que: ${otra(f.de)}`}</p>}
          {f.con && f.con.length > 0 && (
            <div data-importar-con="">
              {f.con.map((id) => <p key={id} style={{ color: COLORS.textMuted }}>{`Se pisa con: ${otra(id)}`}</p>)}
            </div>
          )}
          {f.lineas && f.lineas.slice(0, 3).map((l, i) => <p key={i} style={{ color: COLORS.textMuted }}>{l}</p>)}
        </div>
      )}
      {f.estado === 'lista' && (
        <p className="mt-1 text-xs flex items-center gap-1" style={{ color: COLORS.positive }}><Check size={12} aria-hidden="true" /> Lista para añadir</p>
      )}
      {f.estado === 'descartada' && <p className="mt-1 text-xs" style={{ color: COLORS.textMuted }}>No se importa.</p>}

      {editando ? (
        <div className="mt-2 rounded-lg p-2" style={{ background: COLORS.surface2 }} data-importar-editar={f.id}>
          <Field label="Nombre"><TextInput value={campos.nombre} onChange={(e) => setCampos({ ...campos, nombre: e.target.value })} data-importar-campo="nombre" /></Field>
          <Field label="Día">
            <Select value={campos.dia} onChange={(e) => setCampos({ ...campos, dia: e.target.value })} data-importar-campo="dia">
              <option value="">Elige el día</option>
              {DIAS_SEMANA.map((d) => <option key={d.dia} value={d.dia}>{d.label}</option>)}
            </Select>
          </Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Empieza"><TextInput type="time" value={campos.inicio} onChange={(e) => setCampos({ ...campos, inicio: e.target.value })} data-importar-campo="inicio" /></Field>
            <Field label="Termina"><TextInput type="time" value={campos.fin} onChange={(e) => setCampos({ ...campos, fin: e.target.value })} data-importar-campo="fin" /></Field>
          </div>
          <div className="flex flex-wrap gap-2">
            <Boton onClick={() => { onCorregir(f.id, { ...campos, dia: campos.dia ? Number(campos.dia) : null }); setEditando(false); }} data-importar-aplicar="">Aplicar</Boton>
            <Boton onClick={() => setEditando(false)}>Cancelar</Boton>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2 mt-2">
          {f.estado !== 'descartada' && (
            <Boton onClick={() => { setCampos({ dia: f.dia || '', inicio: f.inicio, fin: f.fin, nombre: f.nombre }); setEditando(true); }} data-importar-corregir="">Corregir</Boton>
          )}
          {f.estado !== 'descartada' && f.dudosos.length > 0 && !f.revisada && (
            <Boton onClick={() => onMarcar(f.id, { revisada: true })} data-importar-bien="">Está bien</Boton>
          )}
          {f.estado === 'descartada' ? (
            <Boton onClick={() => onMarcar(f.id, { descartada: false })} data-importar-incluir="">Volver a incluir</Boton>
          ) : (
            <Boton tono="negativo" onClick={() => onMarcar(f.id, { descartada: true })} data-importar-descartar="">No importar</Boton>
          )}
        </div>
      )}
    </div>
  );
}

const GRUPOS = [
  { id: 'interna', titulo: 'Coinciden entre sí', ayuda: 'Estas filas se pisan entre ellas. Corrige la hora o el día de alguna, o elige cuál no importar: ninguna se añade hasta que lo decidas.', es: (f) => f.estado === 'rechazada' && f.motivo === 'interna' },
  { id: 'revisar', titulo: 'Por revisar', ayuda: 'Algo no se ha leído con seguridad. Corrígelo o toca «Está bien».', es: (f) => f.estado === 'por_revisar' },
  { id: 'no', titulo: 'No se pueden añadir', ayuda: 'Cada una dice por qué. Puedes corregirlas.', es: (f) => f.estado === 'rechazada' && !['interna', 'duplicado', 'repetida'].includes(f.motivo) },
  { id: 'duplicadas', titulo: 'Repetidas', ayuda: 'No se importan dos veces.', es: (f) => f.estado === 'rechazada' && ['duplicado', 'repetida'].includes(f.motivo) },
  { id: 'listas', titulo: 'Listas para añadir', ayuda: null, es: (f) => f.estado === 'lista' },
  { id: 'descartadas', titulo: 'No se importan', ayuda: null, es: (f) => f.estado === 'descartada' },
];

/**
 * @param {string}   destino        El nombre del horario de destino (D-I2).
 * @param {object}   borrador       El borrador abierto (Fase 4).
 * @param {function} leerEstado     () => ({ estado }): lo confirmado AHORA (N-1 se compone sobre esto).
 * @param {object}   preparada      La importación que quedó a medias (o null).
 * @param {function} onSalir        (preparada) => void: vuelve al editor sin tocar el borrador.
 * @param {function} onIncorporar   ({ borrador, preparada, incorporadas }) => void.
 */
export default function ImportarHorarioView({
  destino, borrador, leerEstado, hoy, asignaturas = [], accent, preparada: inicial = null, onSalir, onIncorporar,
}) {
  const [preparada, setPreparada] = useState(inicial && inicial.filas && inicial.filas.length ? inicial : null);
  const [paso, setPaso] = useState(preparada ? 'revision' : 'fuente'); // fuente | texto | leyendo | revision
  const [texto, setTexto] = useState('');
  const [lectura, setLectura] = useState({ texto: '', progreso: null });
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const vivo = useRef(true);
  React.useEffect(() => { vivo.current = true; return () => { vivo.current = false; }; }, []);

  const revision = useMemo(() => (preparada
    ? revisarImportacion(leerEstado().estado, borrador, preparada, { hoy, asignaturas })
    : null), [preparada, borrador, hoy, asignaturas, leerEstado]);
  const porId = useMemo(() => new Map((revision ? revision.filas : []).map((f) => [f.id, f])), [revision]);

  const empezarCon = ({ filas, error: e }) => {
    if (e) { setError(e); setPaso('fuente'); return; }
    setError(''); setPreparada(prepararImportacion(filas)); setPaso('revision');
  };

  const leerArchivo = async (archivo) => {
    setError(''); setPaso('leyendo'); setLectura({ texto: 'Preparando la lectura…', progreso: null });
    const r = await leerArchivoDeHorario(archivo, {
      onEstado: ({ texto: t, progreso }) => { if (vivo.current) setLectura((x) => ({ texto: t || x.texto, progreso })); },
    });
    if (!vivo.current) return;
    if (r.error) { setError(r.error); setPaso('fuente'); return; }
    empezarCon(filasDeLectura({ paginas: r.paginas }));
  };

  const volver = (
    <button type="button" onClick={() => onSalir(preparada)} data-importar-volver=""
      className="back-bar inline-flex items-center gap-1.5 pl-2.5 pr-3.5 py-1.5 rounded-full text-sm font-semibold toque-44 active:opacity-60"
      style={{ color: COLORS.textMuted, background: hexToRgba(COLORS.border, 0.35) }}
      aria-label="Volver al borrador">
      <ArrowLeft size={15} aria-hidden="true" /> Borrador
    </button>
  );
  const cabecera = (
    <>
      {volver}
      <SectionTitle sub={`Se añade al borrador de «${destino}». Tu agenda no cambia hasta que lo guardes.`}>Importar un horario</SectionTitle>
    </>
  );

  if (paso === 'leyendo') {
    return (
      <div className="space-y-3" data-importar="leyendo">
        {cabecera}
        <Card className="text-center">
          <GiroDeCarga texto={lectura.texto || 'Leyendo…'} size={22} color={accent} />
          <p className="text-sm font-semibold mt-2" style={{ color: COLORS.text }} data-importar-leyendo="">
            {lectura.texto}{typeof lectura.progreso === 'number' ? ` ${Math.round(lectura.progreso * 100)} %` : ''}
          </p>
          <p className="text-xs mt-1" style={{ color: COLORS.textMuted }}>{TEXTOS_OCR.privado}</p>
        </Card>
      </div>
    );
  }

  if (paso === 'revision' && revision) {
    const c = revision.cuenta;
    const incorporar = () => {
      const r = incorporarImportacion(leerEstado().estado, borrador, preparada, { hoy, asignaturas });
      if (r.error) { setAviso(r.error); return; }
      if (!r.incorporadas.length) { setAviso('No hay filas listas para añadir.'); return; }
      onIncorporar({ borrador: r.borrador, preparada: r.preparada.filas.length ? r.preparada : null, incorporadas: r.incorporadas });
    };
    return (
      <div className="space-y-3" data-importar="revision">
        {cabecera}
        {revision.error ? (
          <Card><p className="text-sm" style={{ color: COLORS.warning }}>{revision.error}</p></Card>
        ) : (
          <>
            <p className="text-xs px-1" style={{ color: COLORS.textMuted }} data-importar-cuenta={`${c.lista}/${c.por_revisar}/${c.rechazada}/${c.descartada}`}>
              {`${c.lista} ${c.lista === 1 ? 'lista' : 'listas'} · ${c.por_revisar} por revisar · ${c.rechazada} sin poder añadir · ${c.descartada} sin importar`}
            </p>
            {GRUPOS.map((g) => {
              const filas = revision.filas.filter(g.es);
              if (!filas.length) return null;
              return (
                <div key={g.id} className="space-y-2" data-importar-grupo={g.id}>
                  <p className="text-sm font-semibold px-1" style={{ color: COLORS.text }}>{`${g.titulo} (${filas.length})`}</p>
                  {g.ayuda && <p className="text-xs px-1" style={{ color: COLORS.textMuted }}>{g.ayuda}</p>}
                  {filas.map((f) => (
                    <FilaImportada key={`${f.id}-${f.dia}-${f.inicio}-${f.fin}-${f.nombre}`} fila={f} porId={porId} accent={accent}
                      onCorregir={(id, campos) => { setAviso(''); setPreparada((p) => corregirFila(p, id, campos)); }}
                      onMarcar={(id, m) => { setAviso(''); setPreparada((p) => marcarFila(p, id, m)); }} />
                  ))}
                </div>
              );
            })}
            {aviso && <p role="status" className="text-xs px-1" style={{ color: COLORS.warning }}>{aviso}</p>}
            <div data-importar-anadir="">
              <PrimaryButton accent={accent} disabled={!c.lista} onClick={incorporar}>
                {c.lista ? `Añadir ${c.lista} al borrador` : 'Nada listo para añadir'}
              </PrimaryButton>
              {c.lista > 0 && (c.por_revisar + c.rechazada) > 0 && (
                <p className="text-xs mt-1 px-1" style={{ color: COLORS.textMuted }}>
                  Las que no están listas se quedan aquí para corregirlas: no se añaden.
                </p>
              )}
            </div>
            <button type="button" onClick={() => { setPreparada(null); setPaso('fuente'); setAviso(''); }} data-importar-otra=""
              className="text-xs font-semibold toque-44" style={{ color: accent }}>
              Empezar con otra foto o texto
            </button>
          </>
        )}
      </div>
    );
  }

  /* ── Elegir de dónde: foto o PDF, o texto pegado ── */
  return (
    <div className="space-y-3" data-importar={paso}>
      {cabecera}
      {error && (
        <div role="alert" className="rounded-xl px-3 py-2 text-xs" data-importar-error=""
          style={{ background: hexToRgba(COLORS.warning, 0.1), border: `1px solid ${hexToRgba(COLORS.warning, 0.3)}`, color: COLORS.text }}>
          {error}
        </div>
      )}
      {paso === 'texto' ? (
        <Card>
          <div data-importar-texto="">
            <Field label="Pega aquí tu horario">
              <Textarea rows={8} value={texto} onChange={(e) => { setTexto(e.target.value); setError(''); }} data-importar-campo="texto" />
            </Field>
            <p className="text-xs mb-2" style={{ color: COLORS.textMuted }}>{TEXTOS_PANTALLA_IMPORTAR.formato}</p>
            <div className="flex flex-wrap gap-2">
              <Boton disabled={!texto.trim()} onClick={() => empezarCon(filasDeLectura({ texto }))} data-importar-leer-texto="">Leer el texto</Boton>
              <Boton onClick={() => { setPaso('fuente'); setError(''); }}>Cancelar</Boton>
            </div>
          </div>
        </Card>
      ) : (
        <div className="space-y-2">
          <SelectorDeArchivos clase="imagen" accept={ACEPTA_IMAGEN_O_PDF} maxBytes={25 * MB} onElegir={(l) => { if (l[0]) leerArchivo(l[0]); }}>
            {({ abrir }) => (
              <button type="button" onClick={abrir} data-importar-foto=""
                className="w-full text-left rounded-xl px-3 py-3 toque-44" style={{ background: COLORS.surface, border: `1px solid ${COLORS.border}` }}>
                <span className="flex items-center gap-2 text-sm font-semibold" style={{ color: COLORS.text }}><Camera size={16} aria-hidden="true" /> Desde una foto o un PDF</span>
                <span className="block text-xs mt-0.5" style={{ color: COLORS.textMuted }}>{TEXTOS_OCR.privado}</span>
              </button>
            )}
          </SelectorDeArchivos>
          <button type="button" onClick={() => { setPaso('texto'); setError(''); }} data-importar-pegar=""
            className="w-full text-left rounded-xl px-3 py-3 toque-44" style={{ background: COLORS.surface, border: `1px solid ${COLORS.border}` }}>
            <span className="flex items-center gap-2 text-sm font-semibold" style={{ color: COLORS.text }}><ClipboardPaste size={16} aria-hidden="true" /> Pegar una tabla o un texto</span>
            <span className="block text-xs mt-0.5" style={{ color: COLORS.textMuted }}>Desde una hoja de cálculo o un documento.</span>
          </button>
        </div>
      )}
    </div>
  );
}
