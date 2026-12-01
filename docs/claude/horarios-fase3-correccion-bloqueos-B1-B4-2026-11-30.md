# Horarios · Fase 3 — Corrección de los bloqueos B-1 a B-4 (2026-11-30)

> Encargo de Josué del 2026-11-30, que autoriza corregir y verificar B-1 a B-4 de
> `docs/claude/horarios-fase3-revision-final-bloqueos-2026-11-30.md`. Rama `claude/horarios-fase3-compacto`.
>
> **Sin** commit, push, PR, merge, despliegue, SQL ni cambios en Supabase, Vercel o producción. **Sin** las tres funciones del
> encargo siguiente («Cambiar nombre y fechas», «Eliminar» en Mis horarios, renombrar y eliminar versiones) y **sin** Fase 4
> ni Fase 5.
>
> Se conservan todos los cambios anteriores de la Fase 3, sin commit. Antes de tocar nada se hizo copia de cada archivo
> modificado en el scratchpad de la sesión (`antes-B1B4/`).

---

## 1. Estado inicial encontrado

- **La rama:** `claude/horarios-fase3-compacto`, sobre `908801c`, con los 48 archivos de los pasos 0–9 y el informe de la
  revisión, todos sin commit. El código era el que describía la revisión. Se comprobó leyendo cada camino antes de cambiarlo.
- **N-1 existía solo al activar:**
  - `comprobarActivacion` y `activarHorarioComprobado`, en `src/lib/activarHorario.js`;
  - recuperar una versión, con un cálculo propio montado sobre `comprobarActivacion` (`coincidenciasDe`, en
    `src/lib/versionesHorario.js`).
- **El editor solo miraba su mismo horario y su mismo día** (`conflictosCon`, `horarioEditor.js:248`). Tenía además
  «Ponerlo igualmente» (`forzar`). Las excepciones de un día no se comprobaban.
- **Cada camino de escritura llegaba a `snapshotAndSave` sin ninguna comprobación:**
  - las del editor, en `HorarioView`, por `onCambiar`, `onCambiarConAsignatura` y `onCrearHorario`;
  - las de Mis horarios, por su `onCambiar`.
- **Tres caminos dejaban horarios activos, contra C-92 punto 4:**
  - crear desde Horario: `crearDesdePlantilla`, activo;
  - pegar un horario: `importarHorario` dejaba el `activo` que trajera el texto;
  - «Duplicar para otro curso»: `duplicarHorario`, archivado.
- **Hallazgo nuevo de esta auditoría:** la identidad de una coincidencia (`claveDeEvento`) llevaba el `bloqueId`. Para
  activar daba igual, porque el antes y el después salen del mismo estado normalizado. Para un cambio cualquiera no:
  - cada estado se normaliza por su lado;
  - el normalizador da un id **al azar** a una clase guardada sin id;
  - una coincidencia sin cambios habría parecido nueva.

  Se corrigió (§2).

## 2. Arquitectura de la validación común

**Una sola regla: `comprobarCambio(antes, despues, { hoy, asignaturas })`, en `src/lib/activarHorario.js:406`.**

- **Es N-1, el mismo de activar.** Usa el mismo comparador de un día (`compararElDia`, `:204`), que parte de
  `conflictosDelDia`, el detector de la agenda, y los mismos días (`diasQueMirar`). No hay un segundo detector.
  `test-activar-horario.mjs` lo sigue vigilando: el archivo solo importa el motor y `helpers` y no compara horas por su
  cuenta.
- **Compara la agenda entera de antes con la de después:**
  - todos los horarios;
  - sus clases y excepciones;
  - sus vigencias y sus semanas alternas.

  No se limita al día ni a la clase que se edita.
- **Los días:** desde `hoy` y hasta 14 días después de cada «frontera» de cualquiera de los dos estados. Una frontera es
  un `desde`, el día después de un `hasta`, una excepción y el día siguiente. Lo anterior a hoy no se mira.
- **Bloquea:**
  - las coincidencias **nuevas**, internas (`mismo_horario`) o externas (`otro_horario`);
  - las **agravadas**: la misma pareja de actividades, solapándose más minutos que antes.
- **No bloquea:**
  - las que ya estaban igual o menos;
  - las que desaparecen;
  - lo que no cambia la agenda (los avisos, lo completado, la mochila). En ese caso no mira ni un día.
- **Cómo se reconoce la misma coincidencia (`compararElDia`), en dos pasadas y como multiconjunto:**
  1. la coincidencia exacta: mismos horarios, orígenes, títulos y horas, sin el `bloqueId`;
  2. la misma pareja de actividades, por su clase (`bloqueId`) o, en lo añadido a mano, por horario, origen y título. Si
     ahora se solapan más minutos, está agravada; si no, sigue como estaba.
- **Si no se puede comprobar** (estados que no son objetos, o un `hoy` que no existe), devuelve `null`. Quien llama lo trata
  como **NO**.
- **Lo que devuelve:**
  - `puedeGuardar`;
  - los momentos, cada uno con su línea de `docs/20` §10.1: «Piano · Conservatorio · lunes de 17:00 a 18:00»
    (`lineaDeCoincidencia`);
  - `texto` (corto, para el aviso) y `mensaje` (con la salida: «Para guardarlo, cambia la hora o el día, o revisa la otra
    actividad. No se ha guardado nada.»).
- **Activar** sigue con su función, ahora sobre el mismo comparador: las agravadas también bloquean. Al activar no se dan,
  porque lo que se activa no estaba antes en la agenda. Las 129 comprobaciones del paso 2 siguen pasando; ahora son 130,
  con la comprobación estática que se dio la vuelta (§7).
- **Recuperar una versión** usa `comprobarCambio` (`versionesHorario.js:281`) en lugar de su cálculo propio.

**Dónde se ejecuta: siempre ANTES de guardar, en dos capas.**

1. **El embudo de `HorarioView`** (`conPuerta`, `HorarioView.jsx:2435`).
   - Dentro de la pantalla, `onCambiar`, `onCambiarConAsignatura` y `onCrearHorario` son la puerta. Las de verdad llegan
     con otro nombre (`…SinComprobar`) y solo se usan para envolverlas.
   - Si se rechaza, no se llama a `App.jsx`. Se devuelve `{ error, coincidencia }`.
   - `aplicarResultado` devuelve el estado de **antes**.
   - Se pinta el aviso `AvisoCoincidencia`, que se queda hasta pulsar «Entendido» o hasta el siguiente cambio que sí se
     guarda. Así un rechazo pedido desde un panel que no lo pinta no pasa sin verse.
2. **La red de `App.jsx`** (`rechazoDeN1`, `App.jsx:1512`). La aplican:
   - `snapshotAndSave` (`:2508`), primera línea tras la solo lectura;
   - `guardarOperacionProtegida` (`:2464`): editar con una asignatura nueva, borrar una asignatura y recuperar una copia
     apartada.

   Si rechaza, no se toca **nada** de la llamada: ni el Deshacer, ni las otras claves. Solo devuelve
   `{ ok: false, bloqueado: true, coincidencia, error: { code: 'coincide' } }`. Es lo que impide que otra pantalla (Mis
   horarios), un parámetro o un camino nuevo se la salten.

**Atomicidad:**
- Una operación con varios cambios se comprueba **entera** y se escribe en **una** llamada:
  - el plan de estudio junta todas sus sesiones antes de guardar;
  - pegar comprueba el estado pegado completo.
- Si algo coincide, no se escribe ninguna parte.
- La comprobación es pura: no cambia lo que recibe.

## 3. Rutas de escritura protegidas

| # | Ruta | Por dónde guarda | Protección | Prueba |
|---|---|---|---|---|
| 1 | Añadir una clase | `crearBloqueRapido` → `aplicarResultado` | Embudo y red | A.1 y A.2; MH10 §1 y §3 |
| 2 | Cambiar solo este día | `editarBloque` (excepción) → `aplicarResultado` | Embudo y red | A.7 |
| 3 | Editar todos los días | `editarBloque` → `aplicarResultado` | Embudo y red | A.8 |
| 4 | Mover / duplicar una clase | `moverBloque`, `duplicarBloque` → `aplicarResultado` | Embudo y red | A.9 |
| 5 | «Ponerlo igualmente» | **Ya no existe** (§4) | — | B; M6 |
| 6 | Copiar día · Sustituir | `duplicarDia(…, forzar)` → `aplicarResultado` | Embudo y red. «Sustituir» solo se ofrece si lo que impide copiar es que el día ya tiene clases | A.10 |
| 7 | «Ponlo en mi horario» | `aplicarPlan` (todas las sesiones) → `onCambiar` | Embudo y red. El panel dice el rechazo (`data-plan-fallo`) | A.11 y A.14 |
| 8 | Pegar un horario copiado | `importarHorario` → `onCambiar` | Lo nuevo entra desactivado (B-3); lo que toca horarios existentes pasa el embudo y la red | A.12, C; MH10 §6 y §7 |
| 9a | Semanas A/B, franjas, archivar, eliminar, restaurar | `PanelAvanzado` → `aplicar` | Embudo y red. Lo que solo quita, o no cambia la agenda, pasa sin bloquear | A.6 (ciclo) y A.15 |
| 9b | Fechas de un horario (`desde` / `hasta`) | Ninguna pantalla las cambia hoy. Lo hará «Cambiar nombre y fechas», del encargo siguiente | Cualquier escritura que las cambie pasa la red | A.6 |
| 9c | Mis horarios: activar, desactivar, archivar, recuperar, duplicar, crear | `onCambiar` → `snapshotAndSave` | Activar, con N-1 propio; todo, con la red | C; `test-gestion-horarios.mjs` |
| 9d | Recuperar una versión | `recuperarVersionEnEstado` (con `comprobarCambio`) → `onCambiar` | La regla común y la red | B; `test-versiones-horario.mjs` |
| 9e | Crear con una asignatura nueva / borrar una asignatura / recuperar una copia apartada | `guardarOperacionProtegida` | La red | B (estático) |
| 9f | Avisos automáticos (`registrarEnviado`) | `onCambiar(…, { automatico: true })` | Embudo y red; no cambian la agenda, así que pasan sin mirar nada y sin cerrar un aviso abierto | A.5 |

**No pasan por la comprobación, a propósito:**
- **Deshacer** (`App.jsx`, `if (tocaHorario) { … guardarHorario(last.horarioTop) }`, y `deshacerOperacion`). Devuelve, paso
  a paso y en orden, estados que ya existieron en este aparato.
- **Lo que llega de la cuenta**, escrito por otro aparato. Un aparato con una versión antigua de la aplicación podría
  escribir coincidencias; eso solo se cierra con `versionMinima` y P4 (L-3 de la revisión), fuera de la Fase 3.

La prueba B lo vigila en el código: solo hay dos `guardarHorario` y dos `guardarOperacion`, los de después de la red y los
de Deshacer.

## 4. «Ponerlo igualmente»

- **El botón ya no existe.** En su lugar, el panel de añadir dice la salida: «Para guardarlo, cambia la hora o el día, o
  revisa la otra actividad.»
- **No basta con esconderlo, y no se ha escondido solo:**
  - el panel ya no tiene forma de pedir `forzar` (`crear(nombre)`);
  - ninguna pantalla pasa `forzar` a `crearBloqueRapido`, `moverBloque`, `duplicarBloque`, `moverSeleccion` ni
    `aplicarImportacion`;
  - `editarBloque` se llama con `{ ...opciones, forzar: false }`, para que nadie pueda colarlo por `opciones`.
- **El `forzar` de las funciones puras se queda.** Sus pruebas (`test-horario-editor.mjs` y otras) lo usan y no se quitan.
  Solo salta la comprobación del propio día del editor. Lo que deja pasar lo para N-1 al guardar (A.13: lo forzado se
  bloquea).
- **«Copiar día · Sustituir»** usa el `forzar` de `duplicarDia` con otro sentido: quitar lo que hay en ese día y poner la
  copia. Se queda, porque no salta ninguna coincidencia: su resultado pasa la puerta.
- **En un horario desactivado** se puede rellenar sin mirar, porque no está en la agenda. Al activarlo, N-1 lo para
  (C-92 continuación, punto 7). Comprobado en A.15.
- **Cómo cuadra con los documentos:** `docs/17` C4 ligaba la desaparición de «Ponerlo igualmente» a la migración. El encargo
  de hoy la adelanta («ninguna excepción esquiva N-1»), y no toca ninguna coincidencia guardada: las históricas siguen y no
  bloquean.

## 5. Cambios B-2, B-3 y B-4

### B-2 · Crear desde Horario

- **Las dos entradas usan `crearDesdeHorario`:** «Crear mi primer horario», con la pantalla vacía, y «Otro horario», en la
  edición.
- **`crearDesdeHorario` es `crearHorarioNuevo`,** la misma creación de Mis horarios: `crearDesdePlantilla` con el horario
  **desactivado**. No hay una segunda creación ni un segundo formulario; `CrearHorario` es el de siempre.
- **Se guarda por la puerta.** Como está desactivado, no puede coincidir con nada.
- **El editor se abre sobre él,** como «Editar» de Mis horarios. Un estado nuevo, `creadoId`, se suma a `editarHorarioId`, y
  el horario entra en la lista que edita aunque esté desactivado.
- **Se dice:** «Se ha creado «X», desactivado: no sale en tu agenda hasta que lo actives.», con «Ir a Mis horarios» y
  «Entendido».
- **Si no se crea** (solo lectura o datos sin una fecha válida), el formulario dice el error, sigue abierto y no se guarda
  nada.
- **Cancelar** cierra sin guardar, como antes.
- **Carga, error, sin conexión y guardado:** van por el escritor protegido de siempre (DEP-35), con sus avisos de pendiente
  y de conflicto. La pantalla muestra el horario en cuanto se pide el guardado, como hacía la creación de Horario. C-84
  sigue: nada pendiente se guarda en el aparato.

### B-3 · Pegar un horario copiado

- **`importarHorario`** (`horarioTop.js:170`, función `desactivados` en `:177`) deja **desactivado** todo horario que
  añade, diga lo que diga el texto, en los dos modos. «Sustituir» no lo usa ninguna pantalla, pero tampoco deja una puerta
  abierta.
- **Se conservan todos sus datos y su estructura:** solo cambia `activo`. Un archivado sigue archivado.
- **Los horarios que ya existían** (mismo id) no se tocan: ni se duplican ni cambian de estado. El horario de origen no
  cambia.
- **Lo que se suma a un horario existente** (clases o excepciones con su `horarioId`) pasa el embudo y la red. Si coincide,
  no se pega nada y se dice con qué.
- **El texto de la pantalla** dice «Se añadirá a lo que ya tienes, desactivado», y luego «Añadido, desactivado: actívalo
  desde Mis horarios…».
- **No es la importación de la Fase 5:** no hay borrador, OCR ni revisión nuevos.

### B-4 · Duplicar para otro curso

- **«Duplicar para otro curso» y el «Duplicar» de un archivado** (Opciones avanzadas) usan
  `aplicarAccionDeGestion(…, 'duplicar')`, la misma acción que «Duplicar» de Mis horarios.
- **La copia** es independiente (ids nuevos de horario, días, franjas y clases), lleva sus clases, sale **desactivada** y
  no está en la agenda.
- **El original** no cambia.
- **Activarla** encima del original lo para N-1.
- **Se dice:** «Se ha creado «X (copia)», desactivado. Actívalo desde Mis horarios…».
- **`duplicarHorario`** no cambia y sus pruebas siguen; la usa la acción de gestión por dentro.
- **Los dos mecanismos dan ahora el mismo resultado.**

## 6. Archivos modificados

| Archivo | Cambio |
|---|---|
| `src/lib/activarHorario.js` | `compararElDia` en dos pasadas (identidad por pareja, agravadas); `claveDeEvento` sin `bloqueId`; `comprobarCambio`, `lineaDeCoincidencia`, `TEXTOS_CAMBIO`, `sinTocar`; activar cuenta las agravadas |
| `src/lib/versionesHorario.js` | Recuperar usa `comprobarCambio`; fuera `coincidenciasDe` y `conClave` |
| `src/lib/horarioTop.js` | `importarHorario` deja desactivado lo pegado |
| `src/views/HorarioView.jsx` | El embudo; `AvisoCoincidencia`; sin «Ponerlo igualmente» ni `forzar`; «Copiar día» con «Sustituir» solo cuando toca; el plan y el pegado dicen el rechazo; `crearDesdeHorario` (B-2) y el aviso de lo creado; el duplicado por la gestión (B-4); `CrearHorario` enseña el error |
| `src/App.jsx` | La red: `rechazoDeN1` y `NO_GUARDA_COINCIDE` en `snapshotAndSave` y en `guardarOperacionProtegida` |
| `scripts/test-n1-cambios-horario.mjs` | **Nuevo** (90) |
| `scripts/test-app-real.mjs` | **Sección nueva** «Horarios F3 · B-1 a B-4» (MH10, 46) |
| `scripts/verificar.sh` | Línea de la suite nueva |
| `scripts/test-activar-horario.mjs`, `scripts/test-mis-horarios.mjs` | Dos comprobaciones dadas la vuelta (§7) |
| `docs/03_CONTRADICCIONES_DUPLICADOS_DEPENDENCIAS.md` | Entrada nueva «C-92 · B-1 a B-4», añadida al final; lo anterior, intacto (comprobado con `cmp`) |
| `docs/claude/11_horarios.md` | El estado tras B-1 a B-4 |
| Este informe | Nuevo |

## 7. Pruebas nuevas y anteriores

**Nuevas:**
- **`scripts/test-n1-cambios-horario.mjs` (90 comprobaciones, en `verificar.sh`).**
  - **A, la regla:**
    - externa nueva e interna nueva;
    - existente que no empeora (otro cambio, cambiar el título, acortarla, moverla con el mismo solape);
    - agravada, y repetirla;
    - modificación válida, y lo que no cambia la agenda;
    - fechas: adelantar un `desde`, alargar un `hasta`, el ciclo;
    - un solo día (y libre), todos los días, mover y duplicar;
    - «Copiar día · Sustituir», el plan (y el plan con una sesión buena y otra no: se rechaza entero), pegar y forzar;
    - pura y sin escrituras a medias, y `null` sin poder comprobar;
    - desactivados, archivados, desactivar, lo anterior a hoy y lo de fuera de la vigencia (pasada y futura).
  - **B, las rutas:**
    - el embudo y sus tres salidas;
    - `aplicar`, `aplicarResultado`, el plan y el pegado;
    - nadie fuerza (ni el botón, ni `forzar` en ninguna pantalla);
    - la red de `snapshotAndSave` y de la operación protegida;
    - solo dos `guardarHorario` y dos `guardarOperacion`;
    - recuperar una versión con la regla común.
  - **C, B-2, B-3 y B-4:** estado inicial, identidad, datos, fuera de la agenda, activación con N-1 y el original sin cambiar.
  - **D:** activar y «cualquier cambio» dicen lo mismo del mismo paso.
- **MH10 en `scripts/test-app-real.mjs` (46 en Chromium, 49 en la ejecución parcial, que suma 3 de arranque), tocándolo:**
  - añadir Inglés encima de Piano: no se guarda, dice con qué, sale el aviso, sin «Ponerlo igualmente» y **ni un intento de
    escritura en la cuenta**;
  - el aviso en 320, 390, 768 y 1280 px, sin desbordar;
  - «Entendido»;
  - otro día sí se guarda;
  - «Otro horario» sale desactivado, por la operación protegida, se dice y se abre el editor sobre él;
  - «Duplicar para otro curso» sale desactivada, con identidad propia, y el original queda igual;
  - pegar sale desactivado, con su clase;
  - pegar una clase encima de Piano no pega nada ni escribe;
  - ni un error en la consola.

**Anteriores (ninguna se ha borrado ni aflojado):**
- **`test-activar-horario.mjs`:** «ninguna pantalla la llama directamente» comprobaba que el nombre `activarHorario` no
  apareciera en App, Horario ni Mis horarios. Ahora App.jsx y HorarioView.jsx importan de ese archivo la comprobación común.
  🔄 **Se dio la vuelta sin aflojarla:**
  - sigue prohibido llamar a `comprobarActivacion`, `activarHorarioComprobado` y `conElHorarioActivo` desde una pantalla;
  - se añade que lo único que una pantalla importa de ahí es `comprobarCambio` y `TEXTOS_CAMBIO`.

  Va de 129 a 130.
- **`test-mis-horarios.mjs` (E3 F5, apartado 9):** exigía que `HorarioView` nombrara `duplicarHorario`. 🔄 **Ahora exige:**
  - que la pantalla duplique por la acción de gestión;
  - que la acción de gestión duplique con `duplicarHorario`.

  Va de 52 a 52 (una sale y otra entra).
- **`test-mis-horarios-vista.jsx` (paso 5):** «🔒 HorarioView: su creación de siempre no cambia» exigía que los dos sitios
  de creación de Horario siguieran con `crearDesdePlantilla`, es decir, activos. El paso 5 lo dejó así como «pendiente de
  Josué», y B-2 lo cambia con su autorización. 🔄 **Se dio la vuelta:** sigue exigiendo los dos sitios y una sola creación
  por `onCrearHorario`, y ahora exige que sea `crearHorarioNuevo` y que no quede la vieja. Sigue en 94.
  - ⚠️ **Esta la cazó la primera pasada completa de `verificar.sh`, no mi tanda previa de pruebas de pantalla.** Esa tanda
    buscaba en `verificar.sh` las rutas `scripts/test-….jsx`, y `verificar.sh` las llama sin el prefijo, así que se saltó
    casi todas. Por eso la única referencia válida es la pasada completa.
- **Las demás suites de Horarios y de los pasos 1–9 pasan sin cambios:** estados 139, coincidencias al activar 130, Mis
  horarios pintado 94, gestión 209, Día 93, Semana 93, versiones 134 y 34, cierre 25, editor, estructura, actividades,
  `horarioTop`, historial (137, sin PostgREST) y el resto.

## 8. Resultados de las mutaciones

Script en el scratchpad (`mutaciones.mjs`, salida en `mutaciones.txt`):
- cambia cada vez una protección;
- ejecuta seis suites (N-1, cierre del paso 9, gestión, versiones, activar y `horarioTop`);
- exige que alguna falle;
- **restaura siempre el archivo.**

Antes de mutar, las seis estaban en verde.

| # | Mutación | ¿Detectada? | Por quién |
|---|---|---|---|
| M1 | Quitar la validación N-1 (`comprobarCambio` siempre deja guardar) | ✅ | N-1 (25 ✗), versiones |
| M2 | Ignorar las agravadas | ✅ | N-1 (2 ✗) |
| M3 | Quitar el embudo de Horario | ✅ | N-1 |
| M4 | Quitar la red de `snapshotAndSave` | ✅ | N-1 |
| M5 | Quitar la red de la operación protegida | ✅ | N-1 |
| M6 | Volver a permitir «Ponerlo igualmente» | ✅ | N-1 |
| M7 | Dejar pasar el `forzar` de quien llama al editar | ✅ | N-1 |
| M8 | Horario nuevo ACTIVO (`crearHorarioNuevo`) | ✅ | N-1 (3 ✗), gestión (11 ✗) |
| M9 | Crear desde Horario con la creación vieja | ✅ | N-1 |
| M10 | Pegar y que entre ACTIVO | ✅ | N-1 (7 ✗) |
| M11 | Duplicar con la copia ACTIVA | ✅ | N-1 (4 ✗), gestión (10 ✗) |
| M12 | «Duplicar para otro curso» con `duplicarHorario` directo | ✅ | N-1 |
| M13 | Recuperar una versión sin N-1 | ✅ | N-1, versiones |

**13 de 13 detectadas.**

**Y una mutación en tiempo de ejecución, en Chromium:** se quitaron a la vez el embudo de Horario y la red de
`snapshotAndSave`, y se lanzó MH10 sola. **10 de sus 49 comprobaciones (46 de MH10 y 3 de arranque) fallaron:**
- ya no dice con qué coincidiría;
- no hay aviso, en ningún tamaño;
- **la escritura llega a la cuenta**;
- pegar encima de Piano se pega.

Los archivos se restauraron (comprobado).

## 9. Resultado de `verificar.sh`

**`bash scripts/verificar.sh`: `═══ TODO CORRECTO ═══`, salida 0** (2026-11-30, de 08:11:52 a 09:16:06).

- **Pasan:**
  - el build de Vite, el banco de renderizado y las reglas invariantes;
  - **las 21 suites del Motion System (F0–F20), con F20 SEALED**;
  - todas las de Horarios:
    - E3 F5: 52;
    - paso 1: 139;
    - paso 2: 130;
    - Mis horarios pintado: 94;
    - pasos 4 y 5: 209;
    - paso 6: 93;
    - paso 7: 93;
    - paso 8: 134 y 34;
    - paso 9: 25;
    - **B-1 a B-4: 90**;
    - el editor, la estructura, `horarioTop`, el historial sin PostgREST y el resto;
  - **el recorrido en Chromium: 4880 comprobaciones, 0 fallos**, con MH8, MH9 y la nueva MH10, sus cuatro tamaños y sus
    errores de consola.
- **Fallan:** ninguna.
- **⏭ Omitidas:** las de PostgREST local (§10). No aprobadas.

**Pasadas anteriores, contadas tal como fueron:**
- La primera pasada completa de este encargo (07:07 a 08:11) acabó **en rojo, con un fallo**: la comprobación del paso 5 que
  exigía la creación vieja de Horario. Se le dio la vuelta (§7) y se repitió la pasada entera.
- Las cifras de arriba son solo de la segunda.

## 10. Pruebas omitidas y limitaciones

- **⏭ Omitidas:** las suites contra **PostgREST local** (historial, guardia, escritor de `horarioTop`, operación protegida,
  su cliente, R3, R4, R5 y la instalación conjunta), porque no hay `HV_PGRST_URL` en este entorno. **No se dan por
  aprobadas.**
- **No probado:** Supabase real (de pruebas o de producción), la sincronización entre aparatos, Safari, el iPhone de Josué
  ni el recorrido tocando la pantalla con el dedo (R1). Los tamaños se han comprobado en Chromium, con el tamaño de ventana.
- **Sin conexión, de verdad:** no se ha simulado aquí. El rechazo de N-1 ocurre antes de cualquier red, así que no depende
  de ella. El guardado de lo que sí pasa es el del escritor protegido de siempre, con sus pruebas.

## 11. Riesgos o defectos que siguen abiertos

1. **Deshacer y lo que llega de otro aparato no pasan N-1** (§3). Deshacer devuelve estados que ya existieron. Lo de otro
   aparato con una versión antigua de la aplicación solo se cierra con `versionMinima` y P4 (entrega B y bloque 1).
   > 🔄 **Corregido el mismo día** (`docs/claude/horarios-fase3-deshacer-n1-2026-11-30.md`, `docs/03` C-92 · Deshacer con N-1).
   > Josué no aceptó esta excepción: ahora Deshacer pasa N-1, entero, a medias o nada, y el paso pendiente se conserva.
   > Sigue sin pasar por N-1 solo lo que llega de otro aparato.
2. **Recuperar una copia apartada** (E1-R) pasa ahora la red **contra la agenda de este aparato**. Una copia con
   coincidencias que hoy no están no se recupera, y dice por qué (`coincide`). Es lo que pide N-1. Esa ruta solo funciona con
   las funciones del servidor, que no están en producción.
3. **El aviso de rechazo** aparece abajo, encima de la barra, como los avisos de la aplicación. En un iPhone real no se ha
   visto.
4. **Las fechas imposibles** (`'2026-13-40'`) siguen sin corregirse (C-92 continuación, punto 3). Es independiente. Ninguna
   pantalla las escribe hoy; «Cambiar nombre y fechas» tendrá que impedirlas.
5. **`crearDesdePlantillaPropia`** sigue creando activo, y nadie la llama (A-7 de la revisión). Si una pantalla la usa,
   tiene que pasar por `crearHorarioNuevo`.
6. **Fuera de este encargo y pendientes:** «Cambiar nombre y fechas», «Eliminar» en Mis horarios, y renombrar y eliminar
   versiones (O-1 a O-3 de la revisión).

## Conclusión

**B-1 a B-4 corregidos y verificados.**

- **B-1:** ninguna escritura del horario (añadir, un día, todos, mover, duplicar, copiar día, el plan, pegar, el ciclo, la
  gestión, recuperar una versión, la operación protegida) puede introducir una coincidencia nueva o agravada en la agenda
  conjunta.
  - La regla es una sola (`comprobarCambio`), la misma de activar.
  - Se comprueba antes de guardar en dos capas: el embudo de Horario y la red de `App.jsx`.
  - «Ponerlo igualmente» ya no existe, ni como botón ni como parámetro desde una pantalla.
- **B-2, B-3 y B-4:** crear desde Horario, pegar un horario y «Duplicar para otro curso» dejan el horario desactivado, con su
  identidad y sus datos, fuera de la agenda. Activarlo pasa por N-1.
- **Pruebas:**
  - 90 comprobaciones nuevas en Node y 46 en Chromium;
  - tres comprobaciones antiguas dadas la vuelta, sin aflojarlas;
  - 13 de 13 mutaciones detectadas, más una en Chromium;
  - `verificar.sh` en verde.
- **Quedan fuera de lo verificado:**
  - PostgREST (omitido);
  - Supabase real, Safari y el iPhone, que no se han probado;
  - Deshacer y lo que llega de otro aparato, que no pasan N-1 a propósito (§11).
