# Horarios · Fase 3 — Revisión final de bloqueos y clasificación (2026-11-30)

> Encargo de Josué del 2026-11-30, de **diagnóstico y clasificación**. Rama `claude/horarios-fase3-compacto`. Sin cambios de
> código, sin commit, sin push, sin SQL. Lo único que se escribe en el repositorio es este informe. La reproducción se hizo con
> un script temporal, que se ha borrado del repositorio; hay copia en el scratchpad de la sesión (`rev/reproduccion.mjs` y su
> salida, `rev/reproduccion.txt`).
>
> **Fuentes consultadas:** `docs/17` (Parte A §3, §13 y §14; Anexo §4 y §8; C4), `docs/19` §5.3, §5.4, §6.7 y §18.1, `docs/20`
> §7.3, §7.4, §10.1 y §11.4, `docs/03` C-91 y C-92 (con sus continuaciones de los pasos 4 y 5), `docs/claude/11_horarios.md`,
> los informes de los pasos 0 a 9 (en especial el 0b, con el orden aprobado de la Fase 3) y el del paso 9.
>
> **Decisiones que este informe da por cerradas** (encargo, §2): los horarios nuevos nacen desactivados; recuperar un
> archivado lo deja desactivado; activar aplica N-1, también a las coincidencias internas; N-1 compara el antes con el
> después y bloquea las nuevas o agravadas; ninguna excepción puede esquivar N-1; la papelera espera a E1-P; «Ver solo este»
> y la integración de «Próximos 7 días» con Semana quedan para su fase; la cuadrícula de escritorio no se hace ahora; el
> duplicado de Mis horarios es una copia independiente y desactivada; siguen vigentes las decisiones de C-92 sobre `vista`,
> `choques` y categorías. Aquí no se vuelven a plantear.

---

## 1. Resumen ejecutivo

**Hay un defecto crítico, reproducido:** N-1 solo protege el momento de **activar** un horario. En un horario que **ya está
activo**, ninguna escritura pasa por N-1. Por eso siete caminos meten coincidencias nuevas en la agenda conjunta sin
comprobar nada (§2 y §3). La causa es una sola: el detector del editor (`conflictosCon`, `src/lib/horarioEditor.js:248`) solo
mira **el mismo horario y el mismo día** (`x.horarioId === b.horarioId && x.columnaId === b.columnaId`). Además:

- tiene un «forzar» que la pantalla ofrece como «Ponerlo igualmente»;
- las excepciones de «solo este día» no se comprueban en absoluto.

Así, la agenda conjunta que construyó la Fase 3 (pasos 6, 7 y 9) puede llenarse de coincidencias nuevas de un horario con
otro sin ningún aviso. La comprobación de activar se esquiva con dos pasos: activar un horario que no coincide con nada y
después editarlo.

**Dos decisiones aprobadas no se cumplen en dos caminos:**

- crear desde Horario («Crear mi primer horario», «Otro horario») deja el horario **activo**;
- pegar un horario copiado (Opciones avanzadas) lo añade **activo** y puede meter clases en un horario activo que ya existe.

**El duplicado de Opciones avanzadas** deja la copia archivada. No activa nada, pero no cumple «los duplicados nacen
desactivados» (C-92 punto 4).

**Faltan tres funciones que el orden aprobado de la Fase 3 incluye** (`docs/claude/horarios-fase3-paso0b-…` §5, pasos 4 y 6)
y que ninguna decisión posterior aplaza:

- «Cambiar nombre y fechas»;
- «Eliminar» en Mis horarios;
- renombrar y eliminar **las versiones tuyas**.

Las tres se pueden construir con la arquitectura actual, sin la entrega B ni SQL. «Eliminar» y las versiones ya tienen la
lógica hecha y probada; falta ponerlas en la pantalla.

Lo demás está **aplazado** con su decisión o es una **diferencia aceptada** (tabla del §7). **No hace falta ninguna decisión
nueva de Josué** para cerrar: todo lo que queda se resuelve con lo ya decidido.

**Conclusión: B** (§11). La Fase 3 puede cerrarse después de corregir unos bloqueos concretos y de construir las tres
funciones que faltan.

---

## 2. «Ponerlo igualmente»

### 2.1 Dónde está

| Pieza | Referencia |
|---|---|
| El botón | `src/views/HorarioView.jsx:334-337`, en el panel de añadir una clase (`crear(texto, true)`) |
| Lo que llama | `onCrear` → `crearBloqueRapido(estado, { …, forzar })` (`HorarioView.jsx:2807-2808`) → `aplicarResultado` (`:2431`) → `onCambiar` → `snapshotAndSave({ horarioTop })` → escritor protegido |
| El «forzar» | `crearBloqueRapido` (`horarioEditor.js:289`, se salta el choque en `:343`); también lo tienen `editarBloque` (`:451`, `:475`), `moverBloque` (`:495`), `duplicarBloque` (`:518`, `:533`), `duplicarDia` (`:552`, `:558`, `:567`), `moverSeleccion` (`horarioEstructura.js:591`) y `aplicarImportacion` (`horarioEditor.js:733`, siempre `forzar: true`) |
| Pantallas que lo usan | Solo dos: el «Ponerlo igualmente» de añadir clase y el «Sustituir» de «Copiar día» (`MenuColumna`, `HorarioView.jsx:522`, `onDuplicarDia(…, true)`). Ninguna pantalla llama a `aplicarImportacion` (solo `scripts/test-horario-editor.mjs`) |

### 2.2 Si mete coincidencias nuevas y si pasa por N-1

**Sí las mete, y no pasa por N-1.** Reproducción (estado de prueba: Instituto y Conservatorio, los dos activos; Matemáticas
el lunes a las 10:00 en Instituto y Piano el lunes a las 17:00 en Conservatorio; se cuentan los momentos que coinciden en la
agenda de los próximos 14 días, antes y después):

| Caso | Qué se hace | Resultado | Coincidencias nuevas |
|---|---|---|---|
| E2a | Añadir Física sobre Matemáticas, sin forzar | «Ahí ya hay otra cosa.» No se escribe | 0 |
| **E2b** | Lo mismo con «Ponerlo igualmente» | **Se escribe** | **2** (los dos lunes) |
| **D1b** | «Copiar día» con «Sustituir», martes → lunes (Lengua 17:00, encima de Piano) | **Se escribe** | **2** |

**Ni visualmente ni en la escritura hay N-1:**

- la pantalla dice «Ya está X de … a …» y ofrece forzar;
- lo forzado llega a `onCambiar` y de ahí al escritor protegido, que guarda lo que recibe (no es su papel validar coincidencias).

**N-1 solo existe en `comprobarActivacion` / `activarHorarioComprobado`** (`src/lib/activarHorario.js:226` y `:314`), y solo
lo llama Activar (`gestionHorarios.js`, `case 'activar'`).

**Clasificación: BLOQUEANTE (defecto crítico, vía para saltarse N-1).**

**Matiz de la protección actual.** En un horario **desactivado**, lo forzado no llega a la agenda. Al activarlo, N-1 lo
bloquea, como coincidencia interna nueva (C-92 continuación, puntos 2 y 7). Reproducido en C2b y C2c: se crea desde Mis
horarios, se le añade una clase que coincidiría y «Activar» responde `coincide`. Así que el agujero es **editar un horario
activo**.

**La contradicción documental, resuelta con la lectura que respeta las dos partes (regla 49):**

- Lo que dicen los documentos:
  - `docs/17` C4 dice que «Ponerlo igualmente» desaparece «a partir de» la migración (entrega B);
  - C-92 dejó «cuándo desaparece» como pendiente;
  - `docs/20` §10.1 y `docs/19` §5.4 lo quitan;
  - el encargo de hoy prohíbe cualquier excepción que esquive N-1.
- Lo que C4 protege son **las coincidencias que ya existen** (se marcarán al migrar, sin tocarlas). No protege que se puedan
  crear otras nuevas.
- Quitar el botón ahora no toca ninguna coincidencia guardada. Por eso no contradice C4 y no necesita decisión nueva.

### 2.3 Corrección mínima recomendada (sin aplicar)

1. Quitar «Ponerlo igualmente» de la pantalla. El editor sigue rechazando con «Ahí ya hay otra cosa.» y la lista de con qué
   coincide.
   - El «forzar» de las funciones puede quedarse, porque lo usan pruebas. Ninguna pantalla debe pasarlo.
   - Se añade la prueba al revés: ninguna `forzar` llega desde `src/views/`.
2. El «Sustituir» de «Copiar día» deja de ser una excepción: pasa por la puerta del §3.4 como cualquier otra escritura.

---

## 3. Creación y activación

### 3.1 Todos los caminos de creación

| Camino | Función | Nace | Referencia | Prueba |
|---|---|---|---|---|
| Mis horarios → «Crear un horario» | `crearHorarioNuevo` (sobre `crearDesdePlantilla`) | **desactivado** ✅ | `gestionHorarios.js:126-135` | `test-gestion-horarios.mjs` §10; recorrido «Horarios F3 · paso 5»; C2 de la reproducción |
| Mis horarios → «Duplicar» | `aplicarAccionDeGestion(…, 'duplicar')` (sobre `duplicarHorario`) | **desactivado** ✅ | `gestionHorarios.js:107` | `test-gestion-horarios.mjs`; recorrido paso 4 |
| **Horario → «Crear mi primer horario»** | `crearDesdePlantilla` | **activo** ❌ | `HorarioView.jsx:2612` | C1 de la reproducción (`activo: true`) |
| **Horario → «Otro horario»** | `crearDesdePlantilla` | **activo** ❌ | `HorarioView.jsx:2944` | igual |
| Opciones avanzadas → «Duplicar para otro curso» y «Duplicar» de un archivado | `duplicarHorario` | **archivado** (no activa; no es «desactivado») | `HorarioView.jsx:1866`, `:1931`; `horarioEstructura.js:312` | C-92 · paso 4 |
| **Opciones avanzadas → «Pegar un horario copiado»** | `importarHorario` (modo «añadir») | **lo que diga el texto pegado** (activo si venía activo) ❌ | `HorarioView.jsx:1833`; `horarioTop.js:170` | I1 e I1b de la reproducción |
| `crearDesdePlantillaPropia` | — | activo | `horarioEstructura.js:420` | **No la llama nadie.** Riesgo latente: si una pantalla la usa, nace activo |

### 3.2 Crear, editar y activar no son lo mismo, y hoy se mezclan

- **Crear** debería dejar el horario desactivado (C-92 punto 4). Desde Horario no lo hace.
- **Activar** pasa por N-1. Es el único camino con comprobación.
- **Editar** un horario activo **no pasa por N-1** (§3.3). Por eso un horario creado activo desde Horario se rellena con
  coincidencias sin ninguna comprobación. Caso C1b: un horario nuevo creado desde Horario, con una clase el lunes a las 17:00
  encima de Piano, da **2 coincidencias nuevas** y ningún error.
- Que la creación de Horario naciera activa **no es una autorización**. C-92 · paso 5 la dejó así porque el encargo pedía no
  tocar el editor, y lo anotó «en contra del punto 4 de C-92».

### 3.3 Editar un horario activo: todos los caminos esquivan N-1

| Caso | Camino | Referencia | Coincidencias nuevas | Error |
|---|---|---|---|---|
| **E1** | Añadir una clase (sin forzar) a la hora de una clase de **otro** horario activo | `crearBloqueRapido` → `conflictosCon` (`horarioEditor.js:248-256`) | 2 | ninguno |
| **E3** | «Cambiar solo este día» (una excepción) | `editarBloque`, alcance de un día (`:456-468`): **no comprueba nada** | 1 | ninguno |
| **E4** | Editar «todos los días» a otra hora | `editarBloque` (`:470-477`) | 2 | ninguno |
| **E5** | «Mover a…» o arrastrar | `moverBloque` → `editarBloque` | 2 | ninguno |
| E2b, D1b | «Ponerlo igualmente» y «Copiar día · Sustituir» | §2 | 2 y 2 | ninguno |
| **P1** | «Ponlo en mi horario» (el plan de estudio) | `aplicarPlan`, `CREAR_BLOQUE_ESTUDIO` (`planificador.js:411-417`): crea el bloque sin mirar nada | 2 | ninguno |
| **I1** | «Pegar un horario copiado» | `importarHorario` (`horarioTop.js:170-205`) | 4 | ninguno |

Otros caminos que escriben `horarioTop` sin N-1. No se reprodujeron, pero el código lo deja ver:

- el ciclo de semanas A/B (`guardarCiclo`, `HorarioView.jsx:1753`), que cambia qué clases salen cada semana;
- **recuperar una copia apartada** (E1-R · R4/R5, `App.jsx:2461-2483`, `guardarOperacionProtegida({ tipo: 'recuperar_copia' })`).
  Se ve en Horario y en Ajustes → Datos. Solo funciona con las funciones protegidas del servidor, que en producción **no
  están instaladas**.

**Lo que sí está protegido, verificado en el código y en sus pruebas:**

- activar (N-1, `test-activar-horario.mjs`, 129);
- recuperar del archivo (vuelve desactivado, `test-gestion-horarios.mjs`);
- los «Restaurar» de Horario (`test-cierre-fase3-horarios.jsx` §5);
- recuperar una versión: N-1 solo para lo nuevo y conserva `activo` y `archivado` (`versionesHorario.js`,
  `test-versiones-horario.mjs`, 134);
- mover o duplicar a un día de otro horario (corregido en el paso 9).

Ninguna clave de Horarios se escribe fuera de sus escritores (`test-cierre-fase3-horarios.jsx` §5).

**Clasificación:**

- **BLOQUEANTE (crítico):** las escrituras sobre un horario activo no pasan N-1.
- **BLOQUEANTE:** la creación desde Horario nace activa, contra una decisión aprobada.

### 3.4 Corrección mínima recomendada (sin aplicar)

1. **Una sola comprobación de antes contra después para cualquier cambio del horario.**
   - Qué es: una función pura nueva en `activarHorario.js` (por ejemplo `comprobarCambio(antes, despues, { hoy, asignaturas })`).
     Reutiliza lo que ya usa N-1: `compararElDia` (`:186`) y `diasQueMirar` (`:112`), con las fronteras de los dos estados.
     Ni un detector nuevo.
   - Cuándo bloquea: si hay coincidencias **nuevas** de hoy en adelante.
   - Las agravadas: la clave de un par (`claveDePar`, `:152-153`) lleva la hora de cada lado. Al alargar una coincidencia que
     ya existía, cambia y cuenta como nueva.
     - ⚠️ Hay que cuidar que cambiar algo que no toca la coincidencia (por ejemplo el título) no la cuente como nueva.
       `docs/19` §5.4: «los choques históricos no bloquean cambios que no los toquen».
     - Lo seguro: comparar por `bloqueId` y por los minutos que se solapan.
2. **Aplicarla en el embudo de Horario.**
   - Dónde: `aplicar` y `aplicarResultado` (`HorarioView.jsx:2427-2438`), y en las escrituras directas que no pasan por ellos:
     - el plan (`:2545`);
     - pegar un horario (`:1834`);
     - el ciclo (`:1753`).
   - Las que no pueden meter coincidencias no necesitan la puerta:
     - las franjas no mueven clases;
     - archivar y eliminar solo quitan;
     - recuperar deja desactivado;
     - el automático de `:2579` (no la necesita si no añade clases; comprobarlo al corregir).
   - Qué se le dice: la frase del §10.1 de `docs/20`, «Esto coincidiría con otra actividad: Inglés · Academia · martes de 10:00
     a 11:00».
   - Y una prueba estática: ningún `onCambiar(` de `HorarioView` se salta la puerta.
   - La recuperación de una copia apartada (`App.jsx:2483`) pasa por la misma función antes de `guardarOperacionProtegida`.
3. **Crear desde Horario igual que desde Mis horarios.**
   - Los dos botones llaman a `crearHorarioNuevo` (desactivado) y abren el editor sobre él con `editarHorarioId`, el mismo
     mecanismo que usa «Editar» de Mis horarios (`HorarioView.jsx:2406-2413`).
   - Así no desaparece de la pantalla en la que se crea.
   - Se dice «Se ha creado «X», desactivado» (`textoDeHecho('crear')`).
   - Es la misma creación, sin una segunda.
4. **El duplicado de Opciones avanzadas**, por `aplicarAccionDeGestion(…, 'duplicar')`: copia desactivada.
5. **Pruebas que habría que dar la vuelta** (no borrar):
   - las que esperan que la creación de Horario nazca activa;
   - las que esperan que «Duplicar para otro curso» deje la copia archivada;
   - las que fuerzan desde la pantalla.

   Las de `forzar` en `test-horario-editor.mjs`, `test-horario-estructura.mjs` y `test-actividades.mjs` prueban la función,
   no la pantalla, y se quedan.

---

## 4. Importación JSON

### 4.1 Lo que hay hoy

| Ruta | Pantalla | ¿Escribe en horarios activos sin validar? |
|---|---|---|
| `importarHorario(estado, paquete)` en modo «añadir» (`horarioTop.js:170`, sin `modo`) | **Sí**: Opciones avanzadas → «Pegar un horario copiado» → «Añadirlo a mi horario» (`HorarioView.jsx:1820-1836`) | **Sí.** Se cuelan dos cosas: el horario pegado, que entra con el `activo` del texto, y las clases pegadas cuyo `horarioId` sea de un horario que ya existe (se suman por id, `:189-202`). Reproducido en I1: 4 coincidencias nuevas, ninguna comprobación |
| `importarHorario(…, { modo: 'sustituir' })` (`:174-188`) | **Ninguna** (comprobado: nadie lo llama con `sustituir`) | Lo haría: cambia el horario entero. No está expuesto |
| `previsualizarImportacion` / `aplicarImportacion` (`horarioEditor.js:697-737`) | **Ninguna** (solo `scripts/test-horario-editor.mjs`) | `aplicarImportacion` fuerza siempre (`forzar: true`) |

La importación de verdad es de la **Fase 5** (`docs/17` §13; Anexo §2: genera un **borrador**; `docs/19` §5.4: «Importar:
`aplicarImportacion` deja de forzar»). **No se ha implementado ni adelantado nada.**

### 4.2 Lo que tendrá que cumplir la importación de la Fase 5 para respetar N-1

1. **Nunca escribe en la agenda directamente.** Genera un borrador (Anexo §2) o, sin borrador, un horario **desactivado**.
2. Un horario importado **nace desactivado**, diga lo que diga el archivo (C-92 punto 4). Se activa después con N-1.
3. Si la importación toca un horario que **ya existe** (añadir clases a uno activo), el resultado pasa por la comprobación de
   antes contra después (§3.4). Si hay coincidencias nuevas, **no se aplica nada**: ni a medias, ni forzado (`docs/20` §10.3).
4. `aplicarImportacion` deja de forzar (`docs/19` §5.4). Una clase que coincide se marca en la revisión, sin forzarla.
5. Lo que ya existe no se toca: la importación no cambia, mueve ni borra clases que ya estaban (Anexo §4).
6. Se escribe por el escritor protegido (DEP-35), en una sola operación.

### 4.3 Hasta la Fase 5

El pegado de Opciones avanzadas es una vía abierta. **Clasificación: BLOQUEANTE (crítico).**

Corrección mínima recomendada (sin aplicar, y sin construir importación):

- `importarHorario` en modo «añadir» deja **desactivado** todo horario que añade;
- su resultado pasa por la misma puerta del §3.4: si mete coincidencias nuevas en la agenda, no se importa nada y se dice con
  qué coincide.

La otra salida sería quitar el pegado hasta la Fase 5, pero eso elimina una función que existe, y la primera no la elimina.

---

## 5. «Cambiar nombre y fechas» y «Eliminar» en Mis horarios

### 5.1 ¿Son de la Fase 3?

| Pregunta | «Cambiar nombre y fechas» | «Eliminar» |
|---|---|---|
| ¿Requisito expreso? | **Sí.** `docs/17` §3 (Fechas: inicio y fin opcionales, «activación según fechas») y §13 (Fase 3: «gestión de cada horario») | **Sí.** `docs/17` §13 («gestión de cada horario»); el borrado real ya lo pidió la Entrega 3 · F5 |
| ¿En `docs/20`? | §7.3: en el `⋯` de activo y desactivado. §8.2: el tipo «va en Cambiar nombre y fechas» | §7.3: en el `⋯` de los tres estados |
| ¿Decisión posterior que lo cambie? | **No.** El orden aprobado lo pone en el paso 4 (`paso0b` §5). El encargo del paso 4 no lo incluyó (informe del paso 4, l. 251-252), sin aplazarlo | **Sí, solo el «cómo»:** C-92 punto 2 aplaza la papelera; «Eliminar» sigue **como hoy, permanente y con su aviso**. El orden aprobado lo incluye así (`paso0b` §6.1, punto 4) |
| ¿Qué significa eliminar? | — | **Borrado permanente**, con la confirmación de `impactoEliminarHorario` (dice qué se va y qué se conserva) y `eliminarDeVerdad(…, { confirmado: true })`. Sin «se ha movido a Eliminados» ni «Restaurar». Lo cubre el Deshacer global de la sesión. Las versiones del horario se quedan en el historial, que solo crece |
| ¿Qué hay hoy? | **Nada.** El nombre se pone al crear y **no se puede cambiar en ningún sitio**, ni en Mis horarios ni en el editor (comprobado: el único campo «Nombre» de `HorarioView.jsx:1560` es el de una actividad). Las fechas `desde` y `hasta` existen en el modelo (`horario.js:451-464`), pero ninguna pantalla las edita | **La lógica existe y se puede usar desde el editor:** Opciones avanzadas → «Eliminar» del horario que se edita (`HorarioView.jsx:1868` y `:1886-1906`) y «Eliminar» de cada archivado (`:1937-1955`). Desde Mis horarios se llega a cualquier desactivado o activo con «Editar», y a los archivados por esa lista. **Falta en el `⋯` de Mis horarios** |
| ¿Puede alterar la agenda y crear coincidencias? | **Sí.** Adelantar el `desde` o retrasar el `hasta` de un horario activo lo mete en días donde no estaba. **Tiene que pasar la comprobación de antes contra después** (§3.4); las fronteras de fechas ya las calcula `diasQueMirar` | No: eliminar solo quita. No puede introducir coincidencias |
| ¿Se puede con la arquitectura actual? | **Sí.** Campos de la v1, por el escritor protegido, sin entrega B ni SQL. Al guardarlo hay que validar que la fecha existe: el defecto de las fechas imposibles (`'2026-13-40'`) sigue abierto (C-92 continuación, punto 3) y la pantalla no debe dejar escribirlas | **Sí.** Es poner en el `⋯` lo que ya existe y pasarlo por `onCambiar` |

### 5.2 Clasificación

**OBLIGATORIO PENDIENTE**, las dos.

- No se clasifican como «aplazadas» porque ninguna decisión las saca: el plan aprobado de la Fase 3 las tiene dentro.
- **«Eliminar» sin papelera no bloquea por la papelera**: la papelera está aplazada a E1-P y «Eliminar» se hace «como hoy».
- La duda del paso 9 («si la Fase 3 se cierra sin papelera») **queda respondida por la decisión del §2 del encargo**: la
  papelera va con E1-P, así que deja de ser asunto de la Fase 3.

---

## 6. Renombrar y eliminar versiones

| Pregunta | Respuesta | Fuente |
|---|---|---|
| ¿Obligatorio en la Fase 3? | **Sí.** El orden aprobado lo pone en el paso de versiones: «renombrar y eliminar **solo las manuales**». Es la «opción A de Josué» | `paso0b` §5, paso 6; `docs/19` §18.1 («Las manuales se renombran y se eliminan a mano, una a una, con confirmación. Las automáticas, no»); `docs/20` §11.4 |
| ¿Decisión posterior que lo aplace? | **No.** El encargo del paso 8 no lo pidió y su informe lo dice («El escritor las tiene, pero el encargo no las pide», l. 257) | Informe del paso 8 |
| ¿Qué hay hoy? | **El escritor sí; la pantalla, no.** `renombrarVersionManual` y `eliminarVersionManual` existen en `historialVersiones.js:504-520`. Eliminar exige `confirmado: true` y ninguno de los dos toca una automática. Están probados en `test-historial-versiones.mjs` (24 menciones), `test-escritor-horario.mjs`, `test-versiones-horario.mjs` y la suite de PostgREST (omitida aquí) | Código |
| ¿Problema de integridad, seguridad o recuperación sin ellas? | **No.** Ninguno de seguridad ni de recuperación: el historial solo crece, una versión igual no se repite y recuperar no borra ni cambia ninguna. Lo único: **sin eliminar, el historial solo crece** (ninguna poda está aprobada, `docs/19` §6.7 → §17.1), y las versiones mal puestas no se pueden quitar. Es un asunto de orden y de tamaño a largo plazo, no de integridad | `docs/19` §6.7, §18.1 |

**Clasificación: OBLIGATORIO PENDIENTE.**

- Lógica y pruebas ya hechas: queda el `⋯` de las versiones tuyas, la hoja de confirmación de `docs/20` §11.4 y su recorrido.
- No bloquea por integridad. Bloquea porque está en el alcance aprobado y nada lo aplaza.

---

## 7. Las diferencias conocidas

| # | Diferencia | Estado actual | Qué la regula | ¿Bloquea la Fase 3? | Fase o entrega | ¿Decisión nueva? |
|---|---|---|---|---|---|---|
| 1 | Duplicar desde Mis horarios frente a Opciones avanzadas | Mis horarios: desactivada ✅. Opciones avanzadas: **archivada** | C-92 punto 4 («también los duplicados» nacen desactivados); decisión del §2 del encargo | **Sí** (incumple el punto 4; corrección de una línea, §3.4.4) | Fase 3 | No |
| 2 | Crear desde Horario frente a Mis horarios | Horario: **activo**. Mis horarios: desactivado ✅ | C-92 punto 4; decisión del §2 del encargo | **Sí** (§3) | Fase 3 | No |
| 3 | «Ver solo este» | No hecho | `docs/20` §7.4; decisión del §2 del encargo: pendiente para su fase | No | Su fase (sin fijar) | No |
| 4 | Vista con la que se entra | Hoy (como desde HT F6) | Decisiones de vista de C-92, vigentes | No | — | No |
| 5 | «Próximos 7 días» frente a Semana | La vista «Agenda» sigue aparte | Decisión del §2 del encargo: la integración queda pendiente | No | Su fase (sin fijar) | No |
| 6 | Gesto para cambiar de día | No hecho; están los botones `‹` `›` | `docs/20` §3 y §15: el gesto es un **atajo** y los botones son la forma principal (EH F50) | No | — | No |
| 7 | Cuadrícula semanal de escritorio | Lista por días en todos los tamaños | Decisión del §2 del encargo: no se hace ahora; diferencia documentada (informe del paso 7) | No | — | No |
| 8 | Papelera | No existe; «Eliminar» es permanente con su aviso | C-92 punto 2; decisión del §2 del encargo | No | E1-P | No |
| 9 | Renombrar y eliminar versiones | Escritor sí; pantalla no | Orden aprobado (`paso0b` §5, paso 6); `docs/19` §18.1; `docs/20` §11.4 | **Sí** (obligatorio pendiente, §6) | Fase 3 | No |
| 10 | «Cambiar nombre y fechas» | No existe en ningún sitio | Orden aprobado (`paso0b` §5, paso 4); `docs/17` §3; `docs/20` §7.3 | **Sí** (obligatorio pendiente, §5) | Fase 3 | No |
| — | «Eliminar» en Mis horarios | Solo desde el editor | Orden aprobado (`paso0b` §6.1); C-92 punto 2 (permanente) | **Sí** (obligatorio pendiente, §5) | Fase 3 | No |
| — | «Duplicar» no pregunta «desde cuándo» | Sin fecha y desactivada (el valor por defecto del diseño) | `docs/20` §7.3; informe del paso 4 (l. 252): preguntar la fecha es «Cambiar nombre y fechas» | No por sí solo. Con «Cambiar nombre y fechas», las fechas de la copia se pueden poner después | Fase 3 | No |
| — | El formulario de crear pregunta el tipo y dice «Crear» (no «Empezar») | Como siempre | C-92 · paso 5; `docs/20` §8.2 asume el editor del borrador (entrega B y Fase 4) | No | Fase 4 (editor nuevo) | No |
| — | Vaciar la pantalla antigua de lo duplicado («cierre de lo construido», paso 10 del `paso0b`) | Parcial: la Semana de consulta es la agenda y la cuadrícula sale al editar | `paso0b` §5, paso 10 | No: lo que queda (la vista «Agenda») es justo el #5, aplazado | — | No |

---

## 8. Clasificación de bloqueos y aplazamientos

| # | Asunto | Categoría | Por qué |
|---|---|---|---|
| B-1 | Las escrituras sobre un horario **activo** no pasan N-1: añadir, editar, solo este día, mover, «Ponerlo igualmente», «Copiar día · Sustituir», el plan de estudio, el ciclo A/B y recuperar una copia apartada | **BLOQUEANTE** (crítico) | Vía para saltarse N-1 (encargo §3.A). Contra el Anexo §4 de `docs/17` («Bloquear los conflictos nuevos»), §3 («No se permitirá incorporarla mientras exista el conflicto»), `docs/19` §5.4 y la decisión «ninguna excepción esquiva N-1». Reproducido: E1, E2b, E3, E4, E5, D1b, P1 |
| B-2 | Crear desde Horario nace activo | **BLOQUEANTE** | Incumple «los horarios nuevos nacen desactivados». Con B-1, mete coincidencias sin comprobar (C1, C1b) |
| B-3 | «Pegar un horario copiado» añade horarios activos y clases a horarios activos sin N-1 | **BLOQUEANTE** (crítico) | Vía para saltarse N-1 que existe hoy en la pantalla (I1, I1b). No es construir la importación: es cerrar la puerta |
| B-4 | «Duplicar» de Opciones avanzadas deja la copia archivada | **BLOQUEANTE** (menor) | Incumple C-92 punto 4 («también los duplicados»). No activa nada; corrección de una línea |
| O-1 | «Cambiar nombre y fechas» | **OBLIGATORIO PENDIENTE** | En el orden aprobado (paso 4) y en `docs/17` §3; nada lo aplaza. Al cambiar fechas, pasa la puerta de B-1 |
| O-2 | «Eliminar» en el `⋯` de Mis horarios | **OBLIGATORIO PENDIENTE** | En el orden aprobado, «como hoy» (permanente). Lógica hecha (`eliminarDeVerdad`, `impactoEliminarHorario`) |
| O-3 | Renombrar y eliminar versiones tuyas | **OBLIGATORIO PENDIENTE** | En el orden aprobado (paso 6) y en la opción A (`docs/19` §18.1). Lógica y pruebas hechas |
| A-1 | Papelera | **APLAZADO** | E1-P (C-92 punto 2 y encargo §2) |
| A-2 | «Ver solo este» | **APLAZADO** | Encargo §2 |
| A-3 | «Próximos 7 días» con Semana | **APLAZADO** | Encargo §2 |
| A-4 | `vista` (rango de horas a mano, `⋯ → Días`), registro `choques`, «Revisión → coincidencias antiguas», categorías | **APLAZADO** | C-92 (entrega B, Fase 4) |
| A-5 | Importación de verdad (borrador, OCR, revisión) | **APLAZADO** | Fase 5 (`docs/17` §13). Lo que tendrá que cumplir está en el §4.2 |
| A-6 | Las fechas imposibles (`'2026-13-40'`) comparadas como texto | **APLAZADO** (independiente) | C-92 continuación, punto 3. ⚠️ O-1 no debe dejar escribirlas |
| A-7 | `crearDesdePlantillaPropia` crea activo | **APLAZADO** (riesgo latente) | No la llama nadie. Si una pantalla la usa, tiene que crear desactivado |
| D-1 | Cuadrícula de escritorio | **DIFERENCIA ACEPTADA** | Encargo §2 |
| D-2 | Vista con la que se entra (Hoy) | **DIFERENCIA ACEPTADA** | Decisiones de vista de C-92 |
| D-3 | Gesto de deslizar | **DIFERENCIA ACEPTADA** | Es un atajo; los botones existen (`docs/20` §15, EH F50) |
| D-4 | «Duplicar» sin «desde cuándo»; formulario de crear con el tipo y «Crear» | **DIFERENCIA ACEPTADA** | Valor por defecto del diseño; el editor del borrador es de la Fase 4 |
| L-1 | PostgREST local (historial, guardia, escritor de `horarioTop`, operación protegida, R3, R4, R5, instalación conjunta) | **LIMITACIÓN DE VERIFICACIÓN** | Sin `HV_PGRST_URL` en este entorno: **omitidas**, no aprobadas |
| L-2 | Supabase real, sincronización entre aparatos, Safari, el iPhone de Josué, tocar la pantalla | **LIMITACIÓN DE VERIFICACIÓN** | R1. Nada de eso se ha probado |
| L-3 | Coincidencias que llegan de otro aparato con una versión antigua de la app (sin la puerta de B-1) | **LIMITACIÓN DE VERIFICACIÓN** (y riesgo) | Solo se cierra con `versionMinima` y P4 (entrega B y bloque 1), fuera de la Fase 3. Un Deshacer en el mismo aparato devuelve estados que existieron, en orden, así que no mete coincidencias nuevas por sí solo |

**DECISIÓN NUEVA: ninguna.** Todo lo de arriba se resuelve con decisiones ya tomadas. La única tensión documental, «cuándo
desaparece "Ponerlo igualmente"» (`docs/17` C4 frente a `docs/20` §10.1), se resuelve con la lectura del §2.2.

---

## 9. Pruebas

### 9.1 Ejecutadas en esta revisión

| Qué | Resultado |
|---|---|
| Reproducción de los caminos de escritura (script temporal, 17 casos sobre datos de prueba) | Confirma B-1, B-2 y B-3 (tablas del §2.2, §3.3 y §4.1) y que la creación desde Mis horarios y la activación con N-1 sí protegen (C2, C2b, C2c). Salida en el scratchpad, `rev/reproduccion.txt` |
| `test-activar-horario.mjs` | 129/129 |
| `test-gestion-horarios.mjs` | 208 comprobaciones, todo correcto (en `verificar.sh` sale con la etiqueta «pasos 4 y 5») |
| `test-horario-editor.mjs` | Todo correcto |
| `test-versiones-horario.mjs` | 134/134 |
| `test-estados-horario.mjs` | 139/139 |
| `test-historial-versiones.mjs` (sin PostgREST) | 137/137 |
| `test-cierre-fase3-horarios.jsx` | 25/25 |
| `test-mis-horarios-vista.jsx` | 94/94 |
| `test-versiones-horario-vista.jsx` | 34/34 |
| `bash scripts/verificar.sh` completo (2026-11-30, 05:28 → 06:30) | **`═══ TODO CORRECTO ═══`, salida 0.** Build, renderizado, reglas invariantes, las 21 suites del Motion System (F20 SEALED), todas las de Horarios F3 y el recorrido en Chromium (4834 comprobaciones, 0 fallos). Una sola línea ⏭: las de PostgREST local, **omitidas** |

⚠️ **Que todo esté en verde no contradice el defecto crítico.** Ninguna prueba comprueba que editar un horario activo pase
N-1, porque nadie lo construyó. Las pruebas de `forzar` prueban precisamente que se puede forzar.

### 9.2 Omitidas y no disponibles

- **Omitidas (⏭):** las suites contra **PostgREST local** (sin `HV_PGRST_URL`). No se dan por aprobadas.
- **No disponibles:** Supabase real (de pruebas o de producción), sincronización entre aparatos, Safari, el iPhone de Josué y
  el recorrido tocando la pantalla. **No se ha probado nada de eso.**

---

## 10. Referencias

| Tema | Archivo y función | Prueba |
|---|---|---|
| N-1 | `src/lib/activarHorario.js`: `comprobarActivacion` (:226), `activarHorarioComprobado` (:314), `compararElDia` (:186), `diasQueMirar` (:112), `claveDePar` (:152) | `scripts/test-activar-horario.mjs` |
| Gestión | `src/lib/gestionHorarios.js`: `aplicarAccionDeGestion` (:81), `crearHorarioNuevo` (:126), duplicar (:107) | `scripts/test-gestion-horarios.mjs` |
| Detector del editor | `src/lib/horarioEditor.js`: `conflictosCon` (:248), `crearBloqueRapido` (:289), `editarBloque` (:451), `moverBloque` (:495), `duplicarBloque` (:518), `duplicarDia` (:552), `aplicarImportacion` (:728) | `scripts/test-horario-editor.mjs` |
| «Ponerlo igualmente» | `src/views/HorarioView.jsx:289-337`, `:2807`; «Sustituir» de Copiar día `:513-522`, `:2847` | — (sin prueba de pantalla) |
| Embudo de Horario | `src/views/HorarioView.jsx`: `aplicar` y `aplicarResultado` (:2427-2438); escrituras directas :1672, :1753, :1834, :1878, :1901, :1927, :1949, :2545, :2579, :2636 | `scripts/test-cierre-fase3-horarios.jsx` §5 |
| Creación | `HorarioView.jsx:2612`, `:2944` (`crearDesdePlantilla`); `horarioEditor.js:74`; `horario.js:451` (`activo: true`); `horarioEstructura.js:312` (`duplicarHorario`), `:420` (`crearDesdePlantillaPropia`) | `scripts/test-gestion-horarios.mjs` §10 |
| Plan de estudio | `src/lib/planificador.js:399` (`aplicarPlan`), `:411-417` | — |
| Importación | `src/lib/horarioTop.js:140` (`revisarImportacion`), `:170` (`importarHorario`); `HorarioView.jsx:1820-1836` | — |
| Copia apartada | `src/App.jsx:2461-2483` (`recuperarCopiaApartada`) | Suites R4 y R5 (PostgREST, omitidas) |
| Eliminar | `HorarioView.jsx:1868`, `:1886-1906`, `:1937-1955` (`impactoEliminarHorario`, `eliminarDeVerdad`) | Recorrido «Mis horarios y borrado real (E3 F5)» |
| Versiones | `src/lib/historialVersiones.js:504-520` (`eliminarVersionManual`, `renombrarVersionManual`); `src/lib/versionesHorario.js`; `src/views/VersionesHorarioView.jsx` | `scripts/test-historial-versiones.mjs`, `scripts/test-versiones-horario.mjs`, `scripts/test-versiones-horario-vista.jsx` |
| Escritura protegida | `App.jsx`: `snapshotAndSave` → `guardarHorario` → escritor protegido (DEP-35) | `scripts/test-cierre-fase3-horarios.jsx` §5 |
| Decisiones | `docs/03` C-92 (y sus continuaciones de los pasos 2, 4 y 5); `docs/17` §3, §13, Anexo §2, §4 y §8, C4; `docs/19` §5.4, §6.7, §18.1; `docs/20` §7.3, §7.4, §10.1, §11.4; `docs/claude/horarios-fase3-paso0b-decisiones-y-orden-2026-11-28.md` §5 y §6.1 | — |

---

## 11. Recomendación final

**Prioridad 1 (crítico), en un solo encargo, porque comparten la pieza (la comprobación de antes contra después):**

- B-1: la puerta N-1 para toda escritura en un horario activo;
- B-3: el pegado entra desactivado y pasa la puerta;
- B-2: crear desde Horario igual que Mis horarios;
- B-4: duplicar de Opciones avanzadas desactivado.

Alcance mínimo, sin campos nuevos, sin SQL y sin tocar el escritor protegido:

- una función pura que reutiliza `compararElDia`;
- su aplicación en el embudo de Horario y en la copia apartada;
- quitar «Ponerlo igualmente» de la pantalla;
- las dos creaciones y el duplicado por `gestionHorarios.js`;
- pruebas nuevas: la puerta, que ninguna pantalla fuerza, y el recorrido en Chromium de los caminos E1–I1;
- las pruebas viejas que esperan lo contrario, dadas la vuelta.

**Prioridad 2, otro encargo:** O-1, O-2 y O-3. Van en el `⋯` de Mis horarios y en el de las versiones tuyas, con lo que ya
existe. «Cambiar nombre y fechas» usa la puerta de la prioridad 1 al cambiar fechas, así que va después.

**Luego**, la auditoría de cierre limitada a esas piezas y `verificar.sh`.

Ninguna de las dos prioridades adelanta la Fase 4 ni la 5: no hay editor nuevo, ni borrador, ni importación nueva.

---

## Conclusión

**B. La Fase 3 puede cerrarse después de corregir unos bloqueos concretos.**

Cambios imprescindibles, con su justificación y su alcance mínimo:

1. **B-1 · N-1 en toda escritura sobre un horario activo.** Hoy N-1 solo protege al activar, y siete caminos reproducidos meten
   coincidencias nuevas en la agenda conjunta (Anexo §4, `docs/17` §3, `docs/19` §5.4 y la decisión «ninguna excepción esquiva
   N-1»).
   - Alcance: una función pura que reutiliza `compararElDia` y `diasQueMirar`, aplicada en `aplicar`, `aplicarResultado` y las
     escrituras directas de `HorarioView`, y en la recuperación de copias apartadas.
   - Se quita «Ponerlo igualmente» de la pantalla.
2. **B-2 · Crear desde Horario nace desactivado** («los horarios nuevos nacen desactivados»).
   - Alcance: los dos botones usan `crearHorarioNuevo` y abren el editor con `editarHorarioId`.
3. **B-3 · El pegado de un horario copiado no esquiva N-1.**
   - Alcance: lo añadido entra desactivado y el resultado pasa la puerta de B-1. Sin construir importación.
4. **B-4 · El duplicado de Opciones avanzadas sale desactivado** (C-92 punto 4).
   - Alcance: `aplicarAccionDeGestion(…, 'duplicar')`.
5. **O-1, O-2 y O-3 · Las tres funciones del orden aprobado:** «Cambiar nombre y fechas» (con la puerta al cambiar fechas y sin
   fechas imposibles), «Eliminar» en Mis horarios (permanente, con su aviso) y renombrar y eliminar las versiones tuyas (con la
   lógica que ya existe).

**No es C.** Lo que falta no es una función esencial sin diseñar ni algo que dependa de otra entrega. Todo se construye con la
arquitectura actual, sin SQL y sin la entrega B. Lo demás que quedaba abierto está aplazado por decisión de Josué o aceptado
como diferencia.

**No es A**, por tres motivos:

- hay un defecto crítico reproducido;
- hay dos decisiones aprobadas que no se cumplen en caminos que se usan hoy;
- faltan tres funciones del alcance aprobado.

**Límites de lo verificado:**

- No se ha probado nada contra Supabase real, Safari ni el iPhone de Josué.
- Las suites de PostgREST siguen **omitidas**.
