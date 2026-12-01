# Horarios · Fase 3 · Paso 3 — «Mis horarios» en Organización — 2026-11-29

> Encargo de Josué del 2026-11-29, en la rama `claude/horarios-fase3-compacto` (sobre `908801c`, sin commit). Autoriza
> **solo** la integración visual y funcional de «Mis horarios» en la navegación de Organización. Sin papelera, sin
> `vista`/`choques`/categorías, sin constructor, importación, asistente ni integraciones, sin versiones, sin tocar el
> motor de conflictos ni N-1, sin cambiar la activación del Paso 2. Sin SQL, Supabase, Vercel ni producción; sin
> `package.json` ni `package-lock.json`; sin commit, push, PR, merge ni despliegue.

---

## 1. Lo que había antes (comprobado en el código)

| Pieza | Hoy | Consecuencia |
|---|---|---|
| Organización | `APPS_ORGANIZACION` = Tareas, Calendario, Horario; `AgrupadorView` abre cada una con su `abierta` | Sin sitio para «Mis horarios» |
| Horario | `HorarioView`: un rótulo «Mis horarios» encima de un selector de horarios **activos** (`horariosActivos`) | Un **desactivado** (`activo: false`, sin archivar) **no sale en ninguna pantalla** y **no se puede editar**: el editor solo trabaja con activos |
| El editor | Dentro de `HorarioView`: vista **Semana** + «Editar horario» (`edicion`), con «Añadir día», «Franjas», «Opciones avanzadas» | Las funciones de edición (`horarioEditor.js`) buscan el horario por id **sin mirar si está activo**: sirven tal cual para un desactivado |
| Paso 1 | `estadosHorario.js`: estados, rótulos, frases, grupos, recuentos y acciones como datos | Ninguna pantalla lo usaba |

Lo que el diseño pide (`docs/20` §2.1, §2.2 y §7) **no coincide** del todo con lo que existe: el diseño habla de borradores,
papelera, «Ver solo este», «Crear un horario», `⋯` con Revisión y copias. Nada de eso existe todavía, así que no se pinta
(§4).

## 2. Archivos

| Archivo | Cambio |
|---|---|
| `src/views/MisHorariosView.jsx` | **Nuevo.** La pantalla. Lee `gruposDeMisHorarios`, `estadoDeHorario` y `accionesDeEstado` (Paso 1). No escribe nada |
| `src/lib/agrupadores.js` | Una línea más en `APPS_ORGANIZACION`: `mis_horarios`, **después de** `horario` (cuyo id y sitio no cambian) |
| `src/components/iconosAgrupadores.jsx` | Su icono (`CalendarDays` de Lucide, ya usado en la app) |
| `src/lib/auditoriaDist.js` | `ARBOL_DIST.dentroDe.organizacion` incluye `mis_horarios` (la auditoría de la navegación lo exige) |
| `src/views/AgrupadorView.jsx` | `panelDe(appId, { abrir })`: un panel puede abrir otra sub-app de **su** agrupadora (Horario ⇄ Mis horarios). Es el mismo estado `abierta`, no otra navegación. Solo abre ids visibles de esa agrupadora |
| `src/views/HorarioView.jsx` | Dos props opcionales: `editarHorarioId` (entra en la Semana y en edición sobre ese horario, **también desactivado**; nunca archivado, y **nunca cae en otro**) y `onIrAMisHorarios` (el acceso directo de la cabecera). Sin ellas, pinta exactamente igual que antes |
| `src/App.jsx` | `vistaHorario(extra, clave)`: **una sola** definición de `<HorarioView … />` para «Horario» y para «Editar» (las props no se copian). `case 'mis_horarios'`. La línea «N activos» de la plaquita. `renderModulo(id, nav)` |
| `scripts/test-mis-horarios-vista.jsx` | **Nuevo.** 55 comprobaciones pintadas con `react-dom/server` |
| `scripts/test-app-real.mjs` | Sección nueva al final, «Horarios F3 · Mis horarios» (46 comprobaciones en Chromium) |
| `scripts/verificar.sh` | Su línea para la suite nueva |
| `scripts/test-estados-horario.mjs`, `scripts/test-activar-horario.mjs` | Una comprobación de cada una **se da la vuelta, no se borra** (regla 6 del cambio mínimo). Decían «ninguna pantalla la usa; App.jsx y HorarioView.jsx no se han tocado», y ahora se han tocado. Ahora dicen: `estadosHorario` la lee **solo** `MisHorariosView`, y `activarHorario` sigue sin usarla **ninguna** pantalla, Mis horarios incluida. Las cifras no cambian: 139 y 128 |
| `docs/claude/horarios-fase3-paso3-mis-horarios-2026-11-29.md` | **Nuevo.** Este informe |

**No se ha tocado:** `estadosHorario.js`, `activarHorario.js`, `misHorarios.js`, `horario.js`, `horarioEditor.js`,
`horarioEstructura.js`, el escritor protegido, `saveData`, el motor de conflictos, el Motion System, `index.css`,
`tokens.js`, `package.json`, `package-lock.json`, ni la documentación de diseño (`docs/03`, `docs/17`, `docs/19`,
`docs/20`, `docs/claude/11_horarios.md`).

## 3. Cómo funciona

**Entrada.** Gestión → Organización → la plaquita **«Mis horarios»** (junto a «Horario»). Su línea dice «3 activos» si hay
alguno activo; si no, su descripción («Todos tus horarios y su estado»).

**La pantalla.**
- Cabecera: «Mis horarios», el resumen («3 activos» o «Ninguno activo») y el acceso directo **«Agenda ›»**, que lleva a Horario.
- **Activos (n)**, a la vista. **Desactivados (n)** y **Archivados (n)**, plegados con su recuento, con `ChevronDespliegue` y
  `Plegable` del Motion System.
- Cada tarjeta lleva el nombre, el estado (icono y palabra: «● Activo», «◔ Empieza el 29 de diciembre», «◑ Terminó el 30
  de octubre», «○ Desactivado», «▣ Archivado»), sus clases («2 clases», «Sin clases todavía»), su vigencia si la tiene y la
  frase del estado. El color del icono refuerza el estado (acento, `info`, `warning`, `textMuted`), **nunca va solo** y no
  hay rojos.
- Vacío: «Todavía no has creado un horario · Se crea desde Horario» con «Ir a Horario».
- En solo lectura no se ofrece «Editar», y se dice.

**«Editar».** Abre el editor de siempre, `HorarioView`, el mismo que se abre desde Horario y con las mismas props:
- entra en la Semana y en edición, sobre ese horario, aunque esté desactivado;
- encima lleva «← Mis horarios», «Editar «Nombre»» y su estado con su frase;
- se oculta el selector de los demás horarios y «Otro horario»: se edita uno, y crear es del Paso 5;
- cada cambio se guarda por el `onCambiar` de siempre (`snapshotAndSave` → escritor protegido), en ese horario y **sin
  activarlo**. En Chromium, «Añadir día» sobre un desactivado lo guarda en ese horario, que sigue `activo: false`.

Si el horario que se edita deja de poder editarse (se archiva desde «Opciones avanzadas», desaparece desde otro aparato),
Mis horarios vuelve a la lista. `HorarioView` tiene además una segunda comprobación: con un `editarHorarioId` archivado o
inexistente **no edita ningún otro en su lugar**.

**Salidas.**
- «← Mis horarios» vuelve del editor a la lista.
- «← Organización» vuelve al lanzador.
- «Agenda ›» lleva a Horario, y desde Horario, «Mis horarios ›» vuelve.
- Desde un enlace directo fuera de la agrupadora, estos accesos usan la pila de siempre (`setTab`).

## 4. Decisiones de implementación y diferencias con el diseño

| # | Diseño (`docs/20`) | Implementado | Por qué |
|---|---|---|---|
| 1 | §7.3: principal y `⋯` por estado | **Solo «Editar»**, en los tres activos (principal) y en el desactivado (del `⋯`), como botón visible | El encargo pide no mostrar botones que aparenten funcionar sin acción real; la regla 8 prohíbe controles decorativos y «próximamente», y la 9, notas de desarrollo. La lectura que respeta las dos cosas: las acciones sin implementar **no se pintan**. Quedan diferenciadas en el código: `ACCIONES_DISPONIBLES = ['editar']` frente al catálogo entero de `accionesDeEstado`. Cuando un encargo dé vida a otra, se añade ahí y aparece sola donde el catálogo la ponga |
| 2 | Desactivado: principal **Activar** | No sale. «Editar» queda como único botón | «Activar» es del Paso 4 (con la comprobación del Paso 2), y el encargo prohíbe cambiar la activación |
| 3 | Archivado: principal **Recuperar** | Sin botones | Recuperar es del Paso 4. Hoy se sigue recuperando como antes, desde «Opciones avanzadas» del editor |
| 4 | Cabecera con `[+ Crear un horario]` y `⋯` (Revisión, Copiar, Pegar) | No salen | Crear es del Paso 5. Un `⋯` sin contenido real sería decorativo. La copia JSON sigue donde estaba |
| 5 | «Sin terminar», «Eliminados», «Versiones de horarios eliminados», «Tus asignaturas…», «Revisión» | No salen | Borradores (entrega B), papelera (E1-P, C-92) y versiones (Paso 6) no existen. «Tus asignaturas y actividades» sigue en Horario, donde estaba: moverla no es de este encargo |
| 6 | Tarjeta: «L–V · 30 actividades» y la chapa «IN» | «N clases» (bloques del horario), sin días ni chapa | Los días y la chapa necesitan piezas que no existen (la chapa es de la agenda, §5.3). «Clases» es la palabra que ya usa la confirmación de eliminar |
| 7 | Hub: «2 activos · 1 borrador» | «N activos», o la descripción si no hay ninguno | No hay borradores. Sin activos, el diseño no escribe frase y no se inventa |
| 8 | «Editar» → «Editor del borrador» (Fase 4) | El editor **actual**, en la Semana y en edición | Lo pide el encargo (C-92, decisión 4 y B2: un desactivado tiene que poder rellenarse) |
| 9 | Horario: cabecera «← Organización · Mis horarios ⋯» | Un enlace «Mis horarios ›» junto al rótulo «Planificación» | Lo mínimo para ir y volver. El resto de la cabecera nueva de Horario es del Paso 8 |
| 10 | Textos de 12 px como mínimo (§15) | Cumplido en la pantalla nueva | El editor de siempre conserva sus 10–11 px: no se rediseña aquí |

**Sin anotar en `docs/03`.** CLAUDE.md pide anotar ahí la decisión 1, pero el encargo prohíbe tocar documentación ajena a
él. Queda escrita aquí. Si quieres, la anoto como continuación de C-92 en el próximo encargo.

## 5. Pruebas

### 5.1 Nuevas

**`scripts/test-mis-horarios-vista.jsx`: 55/55.** Pinta con `react-dom/server` y comprueba:
- **Catálogo:** la línea de `APPS_ORGANIZACION`, justo después de «Horario»; su agrupadora, su icono y su sitio en `ARBOL_DIST`; la línea de la plaquita; y que el `case` existe en App.jsx.
- **Pantalla:** los tres grupos en orden y con recuento (y que coinciden con `gruposDeMisHorarios`); los plegables con `aria-expanded`; los tres estados activos pintados y los cinco estados en total.
- **Casos especiales:** un desactivado solo aparece en «Desactivados (1)»; un horario sin horarios activos dice «Ninguno activo»; también se pinta el vacío y la fecha imposible.
- **Acciones:** solo «Editar», y ninguna en los archivados, en solo lectura, en un estado desconocido o en un horario sin id. Ningún botón de una acción sin implementar, ni «Crear», ni «próximamente».
- **Editor:** `HorarioView` con `editarHorarioId` sobre un desactivado muestra la Semana en edición con sus días y su clase, sin las de otro horario y sin el selector. Sobre un activo, igual. Sobre un archivado o un id inexistente **no edita ningún otro**, y en solo lectura no entra en edición.
- **Lo de antes, igual:** una sola `<HorarioView` en App.jsx; Mis horarios no escribe; sin `editarHorarioId`, Horario sigue igual y su selector no muestra el desactivado. El acceso directo solo aparece si se le pasa la prop.
- **Reglas:** sin hex sueltos, sin desestructurar `COLORS` y sin textos de menos de 12 px.

**Mutaciones** (aplicadas y deshechas, con `diff` limpio después):

| Mutación | En rojo |
|---|---|
| `ACCIONES_DISPONIBLES` con «activar» | 2 |
| editar un archivado (quitar `!h.archivado`) | 1 |
| con un id que no vale, caer en otro horario | 2 |
| Desactivados y Archivados sin plegar | 4 |
| ofrecer «Editar» a un horario sin id | 1 |

**Chromium, sección «Horarios F3 · Mis horarios»: 49/49 en la pasada parcial** (46 de la sección + 3 de arranque propias de `recorrido-parcial.mjs`: puerto libre, servidor arrancado, y que sea el de esa pasada), tocando la pantalla:
- **Organización:** la plaquita va justo después de «Horario» y dice «3 activos».
- **Lista:** los tres grupos con sus recuentos (3, 1 y 1); dos empiezan plegados y se despliegan; aparecen los cinco horarios con sus cinco estados, frases y clases; los iconos de los tres activos tienen colores distintos.
- **Acciones:** solo «Editar», nada en el archivado y ninguna acción de otro encargo.
- **Editor:** «Editar» sobre el desactivado abre el editor de siempre («Terminar de editar», «Añadir día», «Planificación») sobre ese horario, sin el selector. «Añadir día» **se guarda en ese horario, que sigue desactivado**, y el activo no se toca.
- **Navegación:** «← Mis horarios» vuelve a la lista; «Editar» sobre un activo muestra sus clases; «Agenda ›» lleva a Horario, con el selector de siempre sin el desactivado ni el archivado; «Mis horarios ›» vuelve; «← Organización» vuelve al lanzador.
- **Tamaños:** a **320, 390, 768 y 1280 px** nada se sale de lado y se ven las cinco tarjetas.
- **Consola:** ni un error.

He mirado capturas a 390 px de la lista y del editor. Los iconos de estado eran demasiado pequeños y los he subido a 14 px.

### 5.2 Las de antes

| Suite | Resultado |
|---|---|
| Paso 1 · `test-estados-horario` | 139/139 |
| Paso 2 · `test-activar-horario` | 128/128 |
| `test-mis-horarios` | 52, 0 fallos |
| `test-horario` | 131 ✓, 0 ✗ |
| `test-horario-estructura` | 121 ✓, 0 ✗ |
| `test-horario-editor` | 133 ✓, 0 ✗ |
| `test-horario-datos` | 124 ✓, 0 ✗ |
| `test-hoy` | 83 ✓, 0 ✗ |
| `test-solapamientos-horario` | 42 ✓, 0 ✗ |
| `test-historial-versiones` | 137 ✓, 0 ✗ |
| `test-escritor-horario` | 168 ✓, 0 ✗ |
| `test-horarios-entrega-a` | 509 ✓, 0 ✗ |
| `test-horarios-solo-lectura.jsx` (pintada) | salida 0 |
| Navegación: `test-auditoria-dist` 65 · `test-numeros-navegacion` 65 · `test-buscador` 139 · `comprobar-navegacion` | 0 ✗ |
| Banco de renderizado (`smoke.mjs`) | salida 0 |
| **Motion System**, las 21 suites (f0 … f20) | **todas 0 ✗**. f20: «🚨 MOTION SYSTEM — SEALED: todo a cero» |

### 5.3 `bash scripts/verificar.sh` completo

Ejecutado de verdad, completo, en segundo plano: de 11:14:14 a 12:17:52, **salida 0**, y termina con **«═══ TODO CORRECTO ═══»**.

- **Ninguna comprobación en rojo**: 0 líneas con ✗ en la salida de `verificar.sh` y 0 en `/tmp/jc_app.log`.
- **Chromium (`test-app-real.mjs`): 4571 comprobaciones correctas.** Antes de este encargo eran 4525; la diferencia, 46, es exactamente la sección nueva «Horarios F3 · Mis horarios» (de «MH3 — se entra en Organización» a «MH3 — ni un error en la consola»), todas ✓.
- La línea nueva aparece en el resumen: «Mis horarios en Organización, pintado (Horarios F3) — 55 comprobaciones», junto a las de los pasos 1 (139) y 2 (128).
- `vite build`, las suites de Node, el banco de renderizado y las reglas invariantes, dentro de esa misma pasada: en verde.

**Omitidas (no ejecutadas, no se cuentan como verdes):** una sola línea, la misma de siempre en este laboratorio:
«Horarios · historial, guardia, escritor de horarioTop, operación protegida, su cliente, R3, R4, R5 y la instalación conjunta contra PostgREST local: omitidas (sin HV_PGRST_URL)». Esas suites necesitan el Postgres + PostgREST local y no se han lanzado en esta pasada. Este encargo no toca nada de lo que prueban (ni el escritor protegido, ni Supabase, ni SQL).

**Lo que no cubre ninguna prueba (R1):** el aspecto en el iPhone real y el recorrido con el dedo, Supabase real y la sincronización entre dispositivos.

## 6. Lo que queda pendiente

- **Encargos siguientes de la Fase 3** (sin empezar; cada uno con su autorización):
  - Paso 4 · Estados: Activar con la comprobación del Paso 2, Desactivar, Archivar, Recuperar (vuelve desactivado), Duplicar, Cambiar nombre y fechas.
  - Paso 5 · Crear un horario: nace desactivado.
  - Pasos 6 y 7 · Versiones, y recuperar una versión.
  - Pasos 8 y 9 · Agenda Día y Semana.
  - Paso 10 · El cierre.
- **Pendiente en esta pantalla y en Horario:**
  - En Horario, si **todos** los horarios están desactivados, la pantalla sigue diciendo «Todavía no has creado un horario». Es anterior a este paso y no se ha tocado; desde Mis horarios sí se ven y se editan. Lo arregla el Paso 4 (Activar) o el cierre.
  - «Tus asignaturas y actividades» y la copia JSON siguen en Horario. Su traslado a Mis horarios (§7.1, §2.2) no es de este encargo.
  - La decisión 1 de §4, por anotar en `docs/03` cuando lo autorices.
- **R1, sin comprobar:** el aspecto y los toques en el iPhone (Safari), Supabase real y la sincronización entre aparatos. Lo medido es Chromium a 320–1280 px contra el laboratorio del recorrido.
- **Sin commit.** No se ha empezado el Paso 4.

## 7. Trabajo anterior conservado

- **Pasos 0, 0-bis, 1 y 2, y la corrección de `flow-end`:** sus archivos siguen sin commit y sin cambios, salvo las dos
  comprobaciones que se dan la vuelta en `test-estados-horario.mjs` y `test-activar-horario.mjs` (§2). Son `estadosHorario.js`,
  `activarHorario.js`, `profundidad.js`, `test-motion-f6.mjs`, los cinco informes y `verificar.sh`, que solo gana una línea.
  `profundidad.js` es idéntico a la copia de la corrección.
- **Documentación**, con su suma frente a la copia del 2026-11-28:
  - dan **OK** `docs/19`, `docs/20`, `docs/claude/11_horarios.md` y los informes de los pasos 0 y 0-bis;
  - `docs/03` sigue con 2023 líneas, y sus primeras 2017 dan `d18451da…`, como tras los puntos 6–7 de C-92. No se ha tocado desde las 09:08.
- **`package.json` y `package-lock.json`:** `git diff` vacío.
- Sin commit, push, PR, merge ni despliegue. Sin SQL, Supabase, Vercel ni producción.
