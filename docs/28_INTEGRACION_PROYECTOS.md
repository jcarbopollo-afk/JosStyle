# 28 · Integración de proyectos externos (Entorno 3 — Implementador)

> **ENTORNO 3 — IMPLEMENTADOR DE PROYECTOS.** Encargo de Josué del **2026-12-18**: localizar,
> comprender, auditar, adaptar e integrar en JosStyle proyectos de software que ya existen, en vez de
> construirlos desde cero. Prioridad: **SEGURIDAD → COMPATIBILIDAD → ESTABILIDAD → CALIDAD → VELOCIDAD.**

## 0. Reparto de los tres entornos (vigente)

| Entorno | Papel | Qué produce |
|---|---|---|
| **1 — Desarrollo principal** | El desarrollo habitual de JosStyle; decide en las áreas que lleva. | Fases, código, `docs/` del proyecto. |
| **2 — Investigador** | Busca proyectos, compara alternativas y prepara informes de compatibilidad. | Informes (ver §5, «Entrada»). |
| **3 — Implementador** | Recibe los proyectos elegidos, **hace su propia auditoría** y prepara su integración en una rama aparte. | Diagnósticos (`docs/28_integraciones/`) y ramas de integración. |

🔀 **Este reparto sustituye al del mismo día por la mañana** (en él, el Entorno 2 era «implementación
rápida y diseño» y el Entorno 3 el «buscador de habilidades»). Manda lo último que ha dicho Josué. El
buscador que construyó el Entorno 3 (`docs/27`, `herramientas/buscador-habilidades/`) **no se tira**:
queda como herramienta compartida que puede usar el investigador y que el implementador usa para
contrastar los datos de un informe. La identificación en la primera línea de cada sesión sigue igual.

⚠️ **Ningún entorno se comunica con otro automáticamente.** Lo que se pasa entre ellos son archivos
del repositorio (o lo que Josué copie de uno a otro).

## 1. Análisis obligatorio antes de tocar código

Para cada proyecto, en este orden, y queda escrito en su diagnóstico:

| # | Paso | Cómo |
|---|---|---|
| 1 | Inspeccionar JosStyle | `package.json`, `src/`, `CLAUDE.md`, `docs/04` — el repositorio es la referencia, no lo que se recuerde |
| 2 | Rama activa, cambios recientes, conflictos | `git fetch origin`, `git status`, `git log`, ramas remotas activas (`git log -1` por rama) |
| 3 | Módulos afectados | buscar quién importa/llamaría la pieza; mirar `MAPEO_EXISTENTE`, los motores y las auditorías del área |
| 4 | Funcionamiento interno del proyecto externo | leer su código publicado (`npm pack` o `git archive`) en el scratchpad |
| 5 | Licencia y condiciones | `clasificarLicencia` (§3.1 de `docs/27`) **y** el archivo LICENSE real; en modelos, también su licencia propia |
| 6 | Dependencias, versiones, requisitos | `npm view <p> dist-tags dependencies`, campos `browser`/`exports`, scripts `install`/`postinstall` |
| 7 | Vulnerabilidades y riesgos | deps.dev (`advisoryKeys`, Scorecard), OSV, llamadas de red en el código (`fetch`, `XMLHttpRequest`, `WebSocket`), `eval`/`Function` |
| 8 | ¿Directo o con adaptación? | qué parte se usa, qué se quita, peso medido en la PWA (esbuild aislado) |
| 9 | ¿Ya existe en JosStyle? | **lo primero que se mira**: la lección más repetida del proyecto (`CLAUDE.md`) |

## 2. Seguridad (no negociable)

- **El código externo nunca se ejecuta en el proyecto.** Se descarga a una carpeta nueva del
  scratchpad (`/tmp/claude-0/s/…/scratchpad/<nombre>`), se instala con `--ignore-scripts`, los scripts
  propios van en otra carpeta, y solo se ejecuta allí, en pruebas acotadas.
- Ni credenciales, ni secretos, ni datos de Josué salen hacia un proyecto o servicio externo.
- Ni configuración de producción, ni Supabase, ni Vercel, ni autenticación, ni RLS sin autorización
  expresa de Josué.
- **Las estrellas no son una prueba de seguridad.** Un diagnóstico dice qué se ha comprobado y qué no;
  nunca «es seguro».
- Una dependencia nueva solo entra si no la resuelven unas líneas, el navegador o algo del proyecto
  (`CLAUDE.md`, «Cambio mínimo y robustez», regla 2), y nunca una librería de animación (Motion System
  sellado) ni una que llame a un modelo generativo desde la app (DA-09).

## 3. Método de implementación (cuando un diagnóstico sale APTO)

1. Rama propia desde el `main` actual: `claude/integracion-<proyecto>` (nunca sobre la rama de otro
   entorno, y sin cambiar de rama con cambios pendientes).
2. Solo la parte que hace falta; adaptada a la arquitectura (motores en `src/lib/`, vistas que no
   calculan, `tokens.js`, `motion.js`, `saveData` con normalizador — regla 5).
3. Pruebas propias + `bash scripts/verificar.sh` en verde (regla de «Terminado»).
4. Documentación: el diagnóstico pasa a «integrado» y se siguen los pasos de cierre de `CLAUDE.md`.
5. **Ni merge a `main` ni despliegue sin autorización expresa.**

## 4. Formato del diagnóstico y clasificación

Plantilla: [`28_integraciones/PLANTILLA.md`](28_integraciones/PLANTILLA.md). Cada diagnóstico es un
archivo `28_integraciones/D-NNN_<proyecto>.md` y termina en una de tres clases:

- **APTO** — puede integrarse con riesgos controlados.
- **APTO CON ADAPTACIONES** — necesita modificaciones antes de incorporarlo.
- **NO RECOMENDADO** — incompatibilidades, riesgos o poco valor.

## 5. Entrada y registro

- **Entrada:** el informe del investigador (Entorno 2) en el repositorio o lo que Josué pegue
  (enlace, captura, vídeo, documentación). Propuesta para el investigador: dejar sus informes en
  `docs/28_integraciones/entrada/` y apuntar la candidata en `herramientas/buscador-habilidades/registro.json`.
- **Registro:** cada diagnóstico actualiza el veredicto de la ficha en `registro.json`
  (`buscar.mjs veredicto …`), para que nadie vuelva a investigar lo ya decidido.

## 6. Diagnósticos

| ID | Proyecto | Para qué | Clase | Fecha |
|---|---|---|---|---|
| [D-001](28_integraciones/D-001_es-compromise.md) | es-compromise | Raíz de los verbos en el Asistente de Horarios | **NO RECOMENDADO** | 2026-12-18 |

## 7. Estado

- **2026-12-18:** no ha llegado ningún proyecto ni informe del investigador (no hay archivos nuevos en
  ninguna rama). Se auditó la única candidata pendiente (D-001). **No se ha integrado nada en la
  aplicación**: `src/` no se ha tocado.
