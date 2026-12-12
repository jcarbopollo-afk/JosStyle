# Horarios: rediseño en 8 fases y línea técnica

> Archivo auxiliar. **No se carga solo**: se lee cuando la tarea toca Horarios. Resume en un sitio lo que estaba
> repartido entre el `CLAUDE.md` de `claude/horarios-rediseno` y su documentación. **El texto que manda es el de la rama**
> (`docs/17`, `docs/19` §17–§18.20 y `docs/03` C-80…C-91 y DEP-31…DEP-35 en `origin/claude/horarios-rediseno`). En `main`
> esos documentos están más atrasados: `docs/19` llega a §18.12 y `docs/03` no trae C-84…C-91 ni DEP-35.
>
> Copia íntegra del `CLAUDE.md` de la rama (`f5f8dfe`, 4 601 líneas, 426 260 bytes):
> `docs/claude/CLAUDE.horarios-rediseno-original-2026-11-22.md`, sha256
> `b7075cfc90c7b010190bac8f19571fa6811ce3584d1b4e6b72e6e9d47fbc319b`.

## 1. Lo único que el `CLAUDE.md` de la rama añade al de `main` (texto literal)

Son 20 líneas: el bloque de **Estado** y una excepción en «Seis cosas». Todo lo demás es idéntico al `CLAUDE.md` de
`main`, salvo que **a la rama le faltan** las 13 líneas del aviso `PushNotification` (2026-11-22), que sí están en
`docs/claude/03_contexto_operativo.md`.

> **Estado:** `package.json` **v3.164.3** (🛡 **bloque 1 de Horarios**, solo laboratorio: la instalación conjunta y la publicación segura —abajo—. Y antes, la 🧯 **corrección C-89**: Deshacer revierte SOLO lo que cambió su paso —cada paso apunta qué cambió en cada clave y se deshace su inversa sobre lo de ahora, salvo `horarioTop`—, así que ya no pisa lo guardado después fuera de los pasos ni resucita lo eliminado definitivamente; un conflicto no deshace nada y lo dice, y un paso antiguo no se deshace a ciegas —`src/lib/deshacerPorCambios.js`, CHANGELOG v3.164.2, C-89 resuelta en `docs/03`—. Y antes, la **corrección F-1 · F-2 · F-3** (v3.164.1): Imagen personal ya no vuelve a fábrica, Fitness devuelve lo borrado y las apariencias se borran de verdad. Y antes, Horarios E1, en commits **solo locales** de `claude/horarios-rediseno`:
> `docs/19` §18.14; y **E1-R · R1** —la operación protegida en el servidor, solo laboratorio local, H-18—, `docs/19` §18.15; y **R2** —el motor del
> cliente: `operacionesProtegidas.js`, `escritorOperaciones.js` y `transporteProtegido`—, §18.16; y **R3** —la integración: el horario se escribe por
> operaciones protegidas, borrar una asignatura con clases y su Deshacer son UNA operación, H-12 y H-13 (`asignaturaProtegida.js`)—, §18.17; y **R4** —Cambios apartados:
> consultar, recuperar como operación nueva sin pisar lo posterior y eliminar solo a petición (`cambiosApartados.js`)—, §18.18; y **R5** —la red de rescate (H-22, H-25) y
> las escrituras de versiones antiguas apartadas (H-23), SQL preparado y probado solo en el laboratorio, y su recuperación eligiendo elemento a elemento—, §18.19, con la que
> E1-R está completa en local). 🛟 **Bloque 1 (v3.164.3, 2026-11-18, solo laboratorio): la protección se instala con
> `supabase/horarios-instalacion.sql`** —GENERADO por `scripts/generar-instalacion-horarios.mjs`, nunca editado a mano—: R1 + la red
> de rescate (**solo `horarioTop`**, D1 b) + P4, en UNA transacción y **antes** de publicar (D3); E1-L se descarta (D2) y E1-S/E1-P
> se aplazan. ⛔ En producción, prohibidos `horarios-protegido-deshacer.sql` (borra todas las copias) e instalar
> `horarios-regla-revision.sql` (`docs/19` §18.20, `docs/03` C-90). Nada se activa en un Supabase alojado sin su autorización
> (E2-0). Vite + React 18 + Tailwind + Supabase + una función serverless en Vercel que hace de proxy a Anthropic.
> 🛡 **`horarioTop` solo lo escribe su escritor protegido** —desde R3, el de operaciones (`src/lib/escritorOperaciones.js`) contra las
> funciones del servidor—: `saveData` lo rechaza, y volver a escribirlo por otro camino rompe la protección entre aparatos (DEP-35 en
> `docs/03`). Un cambio que toque el horario Y Estudios o la papelera va en UNA operación (`guardarOperacionProtegida` de `App.jsx`).

Y en «Seis cosas» (Horario Top), en lugar de «…no va a Supabase (HT F2, apartado 51) y sus asignaturas son las de Estudios»:

>   Supabase** (HT F2, apartado 51) —🔓 salvo la excepción **H-18** de E1-R: las copias apartadas y el registro de operaciones
>   (`supabase/horarios-protegido.sql`, C-87)— y **sus asignaturas son las de Estudios** (apartado 25).

> ⚠️ Ese «Estado» es del 2026-11-18. Desde entonces (HANDOFF de la rama, 2026-11-22): **E2-0 está hecho** en un Supabase
> independiente de pruebas (45/45; su evidencia no está en el repositorio) y **C-91** reordenó las fases (§3). En
> producción no se ha instalado nada.

## 2. Supabase: laboratorio, pruebas y producción

| Escalón | Qué es | Quién y con qué permiso |
|---|---|---|
| Laboratorio local | Postgres + PostgREST locales, los que levantan las suites `*-postgrest.mjs` de `verificar.sh` | Claude, como parte de la verificación |
| E2-0 · Supabase independiente de pruebas | Un proyecto alojado distinto del de producción | Solo con la **autorización expresa** de Josué para ese paso. Hecho el 2026-11-22 (45/45) |
| E2 · producción | El Supabase real de Josué | **Solo Josué ejecuta el SQL**, con su autorización expresa. **Pendiente** |

- La instalación es **`supabase/horarios-instalacion.sql`**, generado por `scripts/generar-instalacion-horarios.mjs`.
  **Nunca se edita a mano**: se cambia el generador y se vuelve a generar.
- **D3**: R1 + la red de rescate + P4 se instalan **juntos, en una transacción, ANTES de publicar**. Como Vercel despliega
  desde `main`, **llevar `claude/horarios-rediseno` a `main` es publicar**: exige antes la instalación en producción y una
  autorización expresa aparte para integrar en `main`.
- **Vuelta atrás** (C-90): quitar P4 → volver a la versión anterior en Vercel → (cuando se decida) quitar la red. **R1 se queda.**
- ⛔ **Prohibidos en producción**: ejecutar `supabase/horarios-protegido-deshacer.sql` (borra las tablas con todas las
  copias y el registro) e instalar `supabase/horarios-regla-revision.sql` (la regla de E1, sustituida por P4, con el que no
  puede convivir). Los dos llevan una cabecera de prohibición.
- **H-18 / C-87**: Horarios tiene tablas propias (copias apartadas y registro de operaciones, `supabase/horarios-protegido.sql`),
  excepción a «el horario no tiene tablas propias» (HT F2, apartado 51).

## 3. Las fases (C-91, decidida por Josué el 2026-11-22)

**Las fases funcionales son las ocho de `docs/17` §13**, con sus nombres y números:

| Fase | Contenido | Estado (C-91) |
|---|---|---|
| 1. Auditoría y protección | Revisar, documentar, riesgos, regresión | Auditoría y documentación hechas; regresión en parte; la de «antes y después», pendiente |
| 2. Arquitectura y modelo de datos | Varios horarios, estados, actividades, repeticiones, versiones y borradores | **Parcial (D-10)**: diseño hecho; modelo v2, migración y adaptación, pendientes |
| **3. Nueva interfaz** | **Diseño + implementación** | **Parcial (D-11)**: diseño hecho (`docs/20`); **implementación pendiente** |
| 4. Constructor manual | Editor nuevo del borrador, arrastrar, duplicar, copiar días, deshacer/rehacer | No empezada |
| 5–8 | Importación · Asistente · Integraciones · Verificación y lanzamiento | No empezadas |

- **B2 · La Fase 3 comprende**: Horario y vista semanal; Mis horarios; activar, archivar y gestionar horarios; versiones;
  papelera de horarios; crear un horario y sus datos iniciales; y **el editor actual integrado** en la nueva interfaz.
  **La Fase 3 no puede terminar dejando horarios vacíos que no se puedan rellenar.**
- **La línea técnica es transversal** (entregas A y A-bis, E1, E1-R R1–R5, C-89, F-1…F-3, bloque 1, E2-0, E2, E3, entrega B,
  E1-S, E1-P, entrega corta C-3): **una entrega técnica no completa ninguna fase funcional**. Donde los documentos antiguos
  dicen «Fase 4» por una entrega técnica o por las pantallas de la Fase 3, se lee según C-91.
- **Metodología**: hasta terminar la Fase 3 **se trabaja de forma manual** (cada paso con su encargo y su autorización). El
  sistema de trabajo autónomo para Claude es metodología general de JosStyle y **requisito de entrada de la Fase 4**.
- `docs/17` §15: el documento **no autoriza cambios**; se trabaja por fases y con encargos concretos; antes de implementar se
  revisan dependencias y riesgos; **ni commits, push, merge, cambios en `main` ni despliegues sin autorización expresa**.
- **Abierto (no decidir por Josué)**: TP-4 (diagnóstico con sus datos reales), TP-12 y su choque con D5, D6 y D7 del bloque 1
  (sin contenido en el repositorio) y el hueco de la D4; TP-1, 2, 3, 5, 7, 11, 16; E1-S, E1-P, E3, E2 en producción; H-14,
  H-16, H-21, H-24; **si las pantallas de versiones y papelera de la Fase 3 necesitan la entrega B**; el registro de E2-0 en
  el repositorio. El plan maestro `docs/HORARIOS_PLAN_MAESTRO.md` está por redactar.
- **C-92 (Josué, 2026-11-28)**: en la Fase 3, versiones manuales (protegidas) y recuperar como operación protegida con
  copia `restauracion` antes; **papelera aplazada hasta E1-P**; horarios nuevos y duplicados **desactivados**; `vista`,
  `choques` y categorías **fuera de la Fase 3** (sus campos, en la entrega B; el resto, en C-92). Pendiente de su
  confirmación: la comprobación calculada de coincidencias al activar (Anexo §4).
  🔎 Confirmada el 2026-11-29 (continuación de C-92): activar calcula las coincidencias y no activa si hay alguna nueva (N-1).
- **Fase 3, estado tras la auditoría de cierre (paso 9, 2026-11-29, rama `claude/horarios-fase3-compacto`, sin commit):**
  **no terminada**. Hechos los pasos 1 a 8:
  - la capa de lectura y las coincidencias al activar;
  - Mis horarios, con la gestión y la creación;
  - las vistas Día y Semana conjuntas;
  - el selector «Horario que editas»;
  - las versiones manuales con recuperar protegido.
  Faltan «Cambiar nombre y fechas», «Eliminar» en Mis horarios, renombrar y eliminar versiones y el cierre de lo construido.
  Además quedan decisiones de Josué abiertas. Detalle: `docs/03` C-92 · paso 9 y
  `docs/claude/horarios-fase3-paso9-cierre-2026-11-29.md`.
- **Revisión de bloqueos y B-1 a B-4 (2026-11-30, misma rama, sin commit).** La revisión
  (`docs/claude/horarios-fase3-revision-final-bloqueos-2026-11-30.md`) dio conclusión B. Josué autorizó corregir B-1 a B-4,
  y está hecho (`docs/claude/horarios-fase3-correccion-bloqueos-B1-B4-2026-11-30.md`, `docs/03` C-92 · B-1 a B-4):
  - 🛡 **N-1 en cualquier cambio del horario.** Es `comprobarCambio`, en `activarHorario.js`, y es la misma regla que al
    activar.
    - Primera puerta: el embudo de `HorarioView`.
    - Red: `snapshotAndSave` y `guardarOperacionProtegida` de `App.jsx`.
    - Recuperar una versión usa la misma función.
  - Sin «Ponerlo igualmente».
  - Crear desde Horario, pegar un horario y «Duplicar para otro curso» dejan el horario **desactivado**.
  - ⚠️ Quitar el embudo, la red o volver a forzar rompe la protección. Lo vigila `scripts/test-n1-cambios-horario.mjs`.
  - Siguen pendientes, para otro encargo: «Cambiar nombre y fechas», «Eliminar» en Mis horarios y renombrar y eliminar
    versiones.
- **Deshacer con N-1 (2026-11-30, misma rama, sin commit).** Josué no acepta que Deshacer quede fuera de N-1, y está
  corregido (`docs/claude/horarios-fase3-deshacer-n1-2026-11-30.md`, `docs/03` C-92 · Deshacer con N-1):
  - `planDeshacerHorario` (`src/lib/deshacerHorario.js`), con la misma `comprobarCambio`, decide entre:
    - **completo**: la foto, tal cual;
    - **a medias**: solo los horarios que pasan; el paso **se queda** en la pila con su misma foto;
    - **nada**: no se toca nada y el paso sigue.
  - Las operaciones protegidas son una sola unidad.
  - ⚠️ Quitar el plan, descartar el paso pendiente o escribir la foto entera rompe la protección. Lo vigila
    `scripts/test-deshacer-horario.mjs`.
- **Funciones finales (2026-11-30, misma rama, sin commit).** Hechas «Cambiar nombre y fechas» (con N-1 y sin fechas
  imposibles), «Eliminar» en Mis horarios (permanente, sin papelera) y renombrar y eliminar una versión tuya
  (`docs/claude/horarios-fase3-funciones-finales-2026-11-30.md`, `docs/03` C-92 · funciones finales).
  - **La Fase 3 no está cerrada:** queda la auditoría final independiente.
  - El motor sigue leyendo como texto una fecha imposible ya guardada; solo se corrige desde el formulario.
  - Lo vigila `scripts/test-funciones-finales-horarios.mjs`.
- 🗂 **Fase 3 TERMINADA CON LIMITACIONES DOCUMENTADAS (2026-12-04, v3.165.0).** Sustituye a las líneas «La Fase 3 no está
  cerrada» de arriba, que se conservan como historia.
  - Auditoría definitiva: **conclusión B** (`docs/claude/horarios-fase3-auditoria-definitiva-2026-11-30.md`).
  - Código en `claude/horarios-fase3-compacto`, commit `26dfd1e` (autorizado por Josué el 2026-12-01), con
    `verificar.sh` en verde. **Sin integrar en `main` ni publicar.**
  - **R-1 a R-3** siguen en el código, sin corregir; el diagnóstico de solo lectura en producción (2026-12-01) no encontró
    datos afectados (`docs/claude/horarios-fase3-cierre-riesgos-R1-R3-2026-12-01.md`). Corregirlos es un encargo aparte.
  - **Sin probar:** PostgREST, Supabase real con esta rama, Safari y el iPhone. La revisión en el aparato es de Josué.
  - **Lo siguiente lo decide Josué**: la revisión en el iPhone, R-1 a R-3, la instalación en producción y la integración en
    `main`, o entrar en la Fase 4, que exige antes el sistema de trabajo autónomo (C-91). Hasta entonces se sigue en manual.
  - Detalle: `docs/03` C-92 · cierre de la Fase 3.
- 🗂 **Fase 4 (Constructor manual) TERMINADA CON LIMITACIONES DOCUMENTADAS (2026-12-05, v3.166.0).** Hecha con el sistema
  de trabajo autónomo (C-91, C-93) en `claude/horarios-fase4-constructor`, subida bloque a bloque con autorización de Josué.
  Seguimiento, decisiones (DC-1 a DC-27), registro de pruebas e informe final: `docs/21`. Borrador en memoria (C-93 A); lo
  del modelo v2 espera a la entrega B; dos cuestiones de diseño de F4-6 abiertas (`docs/21` §6). **Sin integrar en `main`
  ni publicar; sin probar en el iPhone.** Detalle: `docs/03` C-93 · cierre de la Fase 4.

## 4. Reglas de código que no se rompen

- **DEP-35** · `horarioTop` **solo** lo escribe su escritor protegido (desde R3, `src/lib/escritorOperaciones.js` contra las
  funciones del servidor). **`saveData` y su cola rechazan `horarioTop` y `horarioBorradores`** (`ERROR_CLAVE_HORARIO`). Un
  cambio que toque el horario **y** Estudios o la papelera va en **una** operación (`guardarOperacionProtegida` de `App.jsx`).
  Un conflicto no se escribe: se aparta y se resuelve con «Ver lo que hay ahora» o «Descartar mi cambio».
- **DEP-31** · `horarioVersiones:<aparato>` solo por `transporteDeVersiones` / `crearEscritorDeVersiones`.
- **DEP-34** · `horarioGuardia:*`, `horarioGuardia`, `horarioAparatos` y `horarioAparatos:*` solo por el escritor de
  `src/lib/guardiaHorario.js`, sin enviar nunca `updated_at`.
- Quitar uno de esos rechazos de `saveData`, o escribir esas claves por otro camino, **rompe la protección entre aparatos**.
- **C-84** · En Horarios **no se guarda en el aparato nada pendiente**: solo identificadores y lo ya confirmado; lo no
  confirmado vive en memoria y no se enseña como hecho. **No es una regla global**: en el resto de la app sigue C-71, cuya fase
  futura tiene que **excluir** las claves de Horarios.
- **C-89** · Deshacer revierte solo lo que cambió su paso (`src/lib/deshacerPorCambios.js`), salvo `horarioTop`, que va por
  su operación protegida.
- **D1 b** · La red de rescate es **solo de `horarioTop`**: Estudios y la papelera se guardan como hoy hasta E1-S/E1-P (riesgo
  aceptado por Josué).

## 5. Ramas y versiones (2026-11-28)

| Rama | Versión | Qué tiene |
|---|---|---|
| `main` (`dcb649e`) | v3.162.0 | Entregas A y A-bis (PR #6). Es lo publicado |
| `claude/horarios-rediseno` (`f5f8dfe`) | v3.164.3 | 12 commits más: E1, E1-R R1–R5, F-1…F-3, C-89, bloque 1 y el cierre documental del 2026-11-22. **Sin integrar ni publicar** |
| `claude/horarios-fase3-compacto` (`26dfd1e`, 2026-12-01) | v3.164.3 → v3.165.0 con el cierre | Lo de `claude/horarios-rediseno` + el `CLAUDE.md` compacto + **la Fase 3 entera**. **Sin integrar ni publicar** |
| `claude/horarios-fase4-constructor` (desde `f26da00`, 2026-12-05) | v3.166.0 | Lo de la Fase 3 + **la Fase 4 entera** (`docs/21`). **Sin integrar ni publicar** |

Al llevar el `CLAUDE.md` compacto a `claude/horarios-rediseno`, **su `CLAUDE.md` largo se sustituye por el compacto**. Ni un
merge ni un rebase lo debe reponer: con él vuelven unos 206 000 tokens a cada arranque.
