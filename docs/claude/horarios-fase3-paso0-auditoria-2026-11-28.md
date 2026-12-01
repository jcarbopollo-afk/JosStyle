# Horarios · Fase 3 · Paso 0 — Auditoría de dependencias y riesgos antes de implementar

> **Solo lectura.** Este informe no cambia código, SQL, Supabase, Vercel, variables de entorno ni ramas. No hay commit,
> push, PR, merge ni despliegue. No cierra ninguna decisión de Josué: donde algo es suyo, lo dice y propone.
>
> Fecha: 2026-11-28 · Commit auditado: `908801c8a6d44f0ed5e2ef8a55936a9e0be3ea7b` (padre `f5f8dfe`) · `package.json` 3.164.3.
>
> Fuentes leídas en esta rama (que contiene `origin/claude/horarios-rediseno` entera más el commit del `CLAUDE.md`
> compacto): `docs/claude/11_horarios.md`, `docs/17` (entero), `docs/19` (§0–§7, §12, §15, §17.2, §17.7–§17.8, §18.12,
> §18.13, §18.14 §9–§10 y §18.20), `docs/20` (§0–§17), `docs/03` (C-84…C-91, DEP-30…DEP-35) y el código citado abajo.

---

## 0. Comprobación inicial

| Comprobación | Resultado |
|---|---|
| HEAD = `908801c8a6d44f0ed5e2ef8a55936a9e0be3ea7b` | ✅ |
| Padre = `f5f8dfe1938aef186b1c3b50e7a1c67ff518dbf8` | ✅ (y `f5f8dfe` es exactamente `origin/claude/horarios-rediseno`) |
| `CLAUDE.md` compacto cargado | ✅ (223 líneas, el de `908801c`) |
| `docs/claude/11_horarios.md` leído | ✅ |
| Rama `claude/horarios-fase3-compacto` | ⚠️ **Diferencia de nombre, no de contenido**: la sesión trabaja en la rama local `claude/horarios-fase3-audit-my8pb2`, que el entorno creó para esta sesión. Apunta **al mismo commit** que `claude/horarios-fase3-compacto` (local y remota: las tres dan `908801c`). Como el trabajo es de solo lectura y el código es idéntico bit a bit, se ha seguido. No se ha tocado ninguna de las dos ramas, ni `main`, ni `claude/horarios-rediseno` |
| Árbol de trabajo | Limpio antes de este informe. El único archivo nuevo es éste |

**Limitación del entorno**: este contenedor no tiene `node_modules`. No se ha instalado nada (lo que haría `npm ci`
cambia el árbol de trabajo, aunque esté ignorado por git), así que **no se ha ejecutado `verificar.sh`**. Sí se han
ejecutado, sin escribir nada en el repositorio, las pruebas puras que no necesitan paquetes:

| Prueba | Resultado (2026-11-28) |
|---|---|
| `test-mis-horarios.mjs` | 52 ✓ · 0 ✗ |
| `test-horario.mjs` | 131 ✓ · 0 ✗ |
| `test-horario-estructura.mjs` | 121 ✓ · 0 ✗ |
| `test-papelera.mjs` | 78 ✓ · 0 ✗ |
| `test-escritor-horario.mjs` | 168 ✓ · 0 ✗ |
| `test-solapamientos-horario.mjs` | 42 ✓ · 0 ✗ |
| `test-horarios-entrega-a.mjs` | 509 ✓ · 0 ✗ |
| `test-historial-versiones.mjs` | **No se pudo ejecutar** (`ERR_MODULE_NOT_FOUND`: necesita un paquete). No es un fallo del código |

---

## 1. Jerarquía documental aplicada

1. **Decisiones de Josué del 2026-11-22 (`docs/03` C-91)** sobre todo lo anterior donde difiera.
2. **`docs/17`**: el Anexo (Parte B) prevalece sobre el Maestro (Parte A).
3. **`docs/19`** prevalece sobre `docs/20`; dentro de `docs/19`, manda lo más reciente: §18.20 > §18.19 > … > §18.13 >
   §18.12 > resto del §18 > §17 > §1–§16 (`docs/03` C-80).
4. **`docs/20`** es la referencia del diseño (no el prototipo).
5. **El código** dice lo que existe; un documento nunca hace existir algo.

---

## A. Estado real de cada pieza de la Fase 3 (B2 de C-91)

Leyenda: ✅ implementado · 🟡 parcial (existe algo, no lo del diseño) · ⬜ pendiente (no existe nada).

### A.1 Horario y vista semanal — 🟡

| Qué pide el diseño (`docs/20` §3–§6) | Qué hay en el código |
|---|---|
| Dos apartados en Organización: «Horario» (id `horario`) y «Mis horarios» (id nuevo) | **Uno solo**: `APPS_ORGANIZACION` (`src/lib/agrupadores.js:111`) tiene `tareas`, `calendario` y `horario`. «Mis horarios» es hoy una **sección dentro** de `HorarioView` (`SECCIONES_HORARIO` de `src/lib/misHorarios.js:39`, E3 F5) |
| Vistas Día y Semana | `HorarioView.jsx` (2 523 líneas) tiene **cuatro** vistas: Hoy · Semana · Día · Agenda (`vista` en `:1987`), más el botón Hoy |
| Agenda **conjunta** de todos los horarios activos | ✅ **En el motor sí**: `resolverDia` (`src/lib/horario.js:936`) suma todos los horarios vigentes, y Día y Agenda (`vistaDia`/`vistaAgenda`, `horarioEditor.js:650/660`) la usan sin `horarioId`. Inicio, avisos y automatizaciones también. ⚠️ **La Semana no**: es la rejilla por franjas de **un** horario (`rejillaSemana(estado, activo.id)`, `HorarioView.jsx:2018`) |
| Semana **proporcional por horas**, actividad 11–13 = un bloque, nada desaparece fuera de las franjas (P3, P4) | ⬜ No existe. La rejilla actual es por franjas: una actividad fuera de ellas no se ve (P3, `docs/17` §11.6) |
| Línea de tiempo del día proporcional, chapa de procedencia, «Ahora / Después» | 🟡 Hay «ahora/siguiente» y la lista del día (HT F6, `HoyView`), sin proporción ni chapa |
| Móvil: semana en vertical con mapa (sin desplazamiento horizontal) | ⬜ La semana actual usa columnas de 92 px con desplazamiento horizontal (`docs/20` §0.1) |
| «Ver solo este», `⋯ → Vista`, Buscar, Marcar día libre, «Para hoy» plegable | 🟡 Buscar (`buscarEnHorario`), mochila, tablón, plan, avisos e informe existen dentro de la pantalla actual; «Ver solo este» y «Marcar día libre» no tienen pantalla; `horario.vista` no existe |
| Componentes nuevos (`LineaDeTiempoDia`, `BloqueActividad`, `ChapaHorario`, `RejillaSemana`, `ListaSemana`, `MapaSemana`…) | ⬜ Ninguno existe (comprobado por nombre en `src/`) |

### A.2 Mis horarios — 🟡

| Diseño (`docs/20` §7) | Código |
|---|---|
| Grupos Activos · Desactivados · Archivados · Eliminados · Versiones de eliminados · Sin terminar | `misHorarios()` (`misHorarios.js:132`) solo da **activos** y **archivados**. 🐛 **Un horario desactivado (`activo: false, archivado: false`) no aparece en ningún sitio**: `horariosActivos` exige `activo && !archivado` y `horariosArchivados` exige `archivado` (`horarioEstructura.js:395–396`) |
| Estado derivado con su frase (Activo, no vigente todavía, caducado, Desactivado, Archivado, Eliminado) | ⬜ `estadoDeHorario` no existe. `horarioVigente` (`horario.js:565`) sí: es la base |
| Tarjeta con acción principal + `⋯` según el estado (§7.3) | 🟡 `ACCIONES_HORARIO` (activar, editar, duplicar, archivar, eliminar) y `accionesDe` existen, con otra semántica (abajo) |
| «Tus asignaturas y actividades» al final | 🟡 Existe como lista bajo la rejilla, con su ficha (HT F5); hay que moverla |
| «Revisión» (coincidencias antiguas, apartados, días sin elegir, versiones sin resolver) | 🟡 Existen la pantalla de Cambios apartados (R4/R5) y el panel de la guardia; no la entrada única |

### A.3 Activar y archivar horarios — 🟡

- `archivarHorario(estado, id, archivado)` (`horarioEstructura.js:387`): archivar pone `activo: false, archivado: true`;
  **recuperar pone `activo: true`**. El diseño (§7.3) dice que Recuperar vuelve **desactivado** y se activa después con su
  comprobación. → Cambio de comportamiento que la Fase 3 tiene que hacer (decidido en el diseño; no es decisión nueva).
- **No hay «Desactivar»** como acción, ni «Activar» con comprobación de coincidencias antes (`docs/17` §3, Anexo §4,
  `docs/20` §10.3). La acción `activar` de hoy significa «restaurar del archivo».
- `duplicarHorario` (`horarioEstructura.js:312`): ya no nace activa encima del original (GE F2: archivada si no tiene
  `desde` futuro). El diseño pide **desactivada** y preguntar «desde cuándo» → ajuste.
- Todo esto escribe solo campos que ya existen (`activo`, `archivado`, `desde`, `hasta`, `nombre`): **no necesita la v2**.

### A.4 Versiones — 🟡 (motor sí, pantalla no)

- ✅ **El almacén existe y está protegido**: `horarioVersiones:<aparato>`, una fila por aparato que solo crece, con
  escritura condicional (`src/lib/historialVersiones.js`, DEP-31; probado en PostgREST local 33/33 y 34/34 con E1).
  Tiene `crearVersion`, renombrar, eliminar con confirmación, `vistaFusionadaDeVersiones` (completa/incompleta, formato
  futuro, conflictos, eliminaciones dudosas, protegidas), motivos automáticos (`confirmacion`, `restauracion`,
  `migracion`) y manuales (`manual`, `conflicto`).
- 🟡 **Hoy la app solo lo usa para apartar la copia de un conflicto** (motivo `conflicto`, E1/D2-bis).
- ⬜ No hay «Guardar una versión», «Versiones anteriores», «Ver», «Recuperar esta versión» ni la hoja `HojaVersiones`.
- ⚠️ El `contenido` se guarda **tal cual** (sin formato propio): hoy sería `{ horario, reglas, excepciones }` de la v1.
- ⚠️ El diseño dice que **Recuperar crea un borrador** (`docs/19` §6.5, `docs/20` §11.4) y los borradores no se pueden
  guardar (A.6). Y las versiones **automáticas** nacen al confirmar un borrador (§6.4), circuito que no existe con el editor
  actual (cada toque escribe).

### A.5 Papelera de horarios — ⬜ (y lo de hoy es lo contrario)

- **Un horario no va a la papelera**: `CATALOGO_PAPELERA` (`src/lib/papelera.js:56`) no tiene entrada de horarios, y
  «Eliminar» borra **para siempre** con sus clases (`eliminarDeVerdad`, `misHorarios.js:122`; el texto lo dice:
  «Esta acción es permanente»). `docs/19` §7 y `docs/20` §11.5 piden lo contrario (30 días, restaurar, versiones que se
  quedan).
- La infraestructura para hacerlo **atómico existe**: la operación protegida de R1 admite `papelera` además de
  `horarioTop` (`CLAVES_POR_ELEMENTOS = ['estudios', 'papelera']`, `operacionesProtegidas.js:45`), y `App.jsx` ya la usa
  así para borrar una asignatura (`guardarOperacionProtegida`, `:2427`). `snapshotAndSave({ horarioTop, papelera })`
  **no** sería atómico (L-E1-2) y está prohibido por `CLAUDE.md` para este caso.
- `restaurarDePapelera` (`App.jsx:2110`) no tiene rama para horarios y la genérica iría por `snapshotAndSave`.

### A.6 Crear un horario — 🟡

- ✅ Existe `CrearHorario` (`HorarioView.jsx:104`) con las plantillas de HT F3 (`PLANTILLAS_HORARIO`,
  `crearDesdePlantilla`); escribe por `onCrearHorario` → `snapshotAndSave` → `guardarHorario` (protegido).
- ⚠️ El horario creado **nace activo** (`crearHorario`, `horario.js:451`, `activo: true`) y entra en la agenda al momento.
- ⬜ Plantillas propias sin pantalla (`guardarComoPlantilla` existe, `horarioEstructura.js`). ⬜ «Copiar uno de mis
  horarios» como punto de partida.
- ⛔ **El flujo del diseño (borrador → «Sin terminar» → editor del borrador) es imposible hoy**: `horarioBorradores` no tiene
  escritor y `saveData` y su cola lo rechazan (`ERROR_CLAVE_HORARIO`, DEP-35; `RUTA_SELLO.horarioBorradores = 'sello'`
  es solo el contrato). Es de la entrega B.

### A.7 Integración del editor actual — 🟡

- ✅ El editor actual funciona: modo edición sobre la rejilla de la Semana (`HorarioView.jsx:2485`, solo en la vista
  `semana`), `NuevoBloque`, `PanelBloque`, `MenuColumna`, `PanelFranjas`, `PanelAvanzado` (Ver, Buscar, **Semanas A/B**,
  Franjas, El horario, Copia). Todas sus escrituras pasan por el escritor protegido.
- ⬜ No está «integrado en la nueva interfaz»: hoy **es** la interfaz.
- ⚠️ Sigue ofreciendo **«Ponerlo igualmente»** (`HorarioView.jsx:330`, `forzar` en `horarioEditor.js:246`), que el
  diseño quita. Pero `docs/17` C4 lo liga a la migración («a partir de ahí desaparece»): quitarlo antes es una decisión.
- ⚠️ Muestra **«Semanas A/B»**; el diseño (§5.4, §12.13) dice que no se muestra mientras TP-5 esté pendiente.

---

## B. Matriz de dependencias

| Pieza | Código y estructuras que usa | Depende de | ¿Necesita la v2 / entrega B? | ¿Necesita decisión de Josué? |
|---|---|---|---|---|
| **1. Capa de lectura** (estado derivado, qué horarios cuentan, grupos de Mis horarios) | `horarioVigente`, `normalizarHorarioTop`, `horariosActivos/Archivados` | Nada | No (campos de la v1) | No |
| **2. Coincidencias de solo lectura** (una regla, derivada, sin guardar marcas) | `seSolapan`, `conflictosDelDia`, `conflictosCon` (hay **cuatro reglas**, `docs/17` §11.1) | 1 | No para detectarlas; **sí** para guardar «Mantener así» (`choques.revisados`, `docs/19` §2.8) | Sí, si se quieren guardar las marcas antes de la B (C-91) |
| **3. Navegación** (Horario + Mis horarios en el hub, pila, buscador) | `APPS_ORGANIZACION` (D2-07: la lista única), `navegacion.js`, índice del buscador | 1 | No | No (decidido en `docs/20` §2.1) |
| **4. Mis horarios (pantalla) + editor actual integrado** («Editar» abre el editor de hoy) | `HorarioView` (editor), `misHorarios.js`, `ui.jsx`, `MenuElemento` | 1, 3 | No | No |
| **5. Gestión de estados** (Activar con comprobación, Desactivar, Archivar, Recuperar → desactivado, Duplicar → desactivada, Cambiar nombre y fechas) | `archivarHorario`, `duplicarHorario`, `guardarHorario` → `escritorHorario.js` → funciones del servidor | 1, 2, 4; **las funciones protegidas instaladas** (laboratorio sí; producción no) | No | No (decidido en `docs/20` §7.3 y §10.3) |
| **6. Agenda: Día** (línea de tiempo, chapa, «Para hoy», `⋯`) | `resolverDia`, `vistaDia`, `HoyView`, Motion (`CambioDeContenido`, `useDeslizarParaCambiar`) | 1, 2, 3 | No | No |
| **7. Agenda: Semana** (escritorio proporcional, móvil vertical con mapa, «Próximos 7 días», «Ver solo este») | `resolverDia` por fecha, `vistaAgenda` | 1, 2, 6 | No con rango calculado; **`horario.vista`** (rango y días ocultos personalizados) es campo nuevo | Sí, si se quiere `vista` antes de la B (C-91) |
| **8. Crear un horario** (primer paso corto + plantillas → editor actual) | `CrearHorario`, `crearDesdePlantilla`, `guardarComoPlantilla` | 4, 5 | **No** si se crea en `horarioTop`; **sí** si se quiere el borrador del diseño | **Sí**: ¿nace activo o desactivado? (abajo, D-F3-3) |
| **9. Versiones** (guardar manual, lista, ver, renombrar/eliminar manuales) | `historialVersiones.js` (DEP-31), `transporteDeVersiones`, `huellaDeHorario`/`textoCanonico` | 4, 5 | **Abierto (C-91)**; técnicamente el almacén funciona con contenido v1 | **Sí** (D-F3-1) |
| **9b. Recuperar una versión** | 9 + borrador (diseño) **o** operación protegida directa con copia `restauracion` antes | 9 | Con borrador, **sí** (B) | **Sí** (D-F3-2) |
| **10. Papelera de horarios** (eliminar, restaurar, retención, versiones de eliminados) | `CATALOGO_PAPELERA`, `MODULOS_PAPELERA`, `conArrastrados`, `guardarOperacionProtegida` con `papelera`, `restaurarDePapelera`, `purgarCaducados` | 2 (restaurar desactivado si coincidiría), 4, 5, 9 (versiones de eliminados) | **Abierto (C-91)** | **Sí** (D-F3-1 y D-F3-4) |
| Transversal: **protección y publicación** | DEP-31/34/35, C-84, `horarios-instalacion.sql` (D3) | — | — | Publicar exige la instalación en producción y su autorización (D3) |

**Qué de la Fase 2 tiene que estar antes** (D-10: diseño hecho; modelo v2, migración y adaptación pendientes):

- **Nada de la v2 es imprescindible** para las piezas 1–8 si la Fase 3 se construye sobre los campos de la v1: el motor
  (`resolverDia`) ya resuelve la agenda conjunta y el escritor protegido ya guarda `horarioTop`.
- **Sí lo es**, según el diseño escrito, para: el borrador (creación y «Recuperar»), el registro de coincidencias
  (`choques`), `vista`, las categorías y la cuarentena. Y `docs/19` §12.3 mete versiones y papelera en la B: eso es
  justo lo que C-91 deja abierto.
- **La entrega B no puede empezar ahora** aunque se quisiera: TP-4 abierta (el diagnóstico con sus datos no se ha
  demostrado ni revisado, DEP-32), TP-12 abierta (y la condición 1 de `evaluarCondicionesB` sigue siempre en «no
  verificable», `guardiaHorario.js`), `versionMinima` sin fijar, TP-5 posible, y P4 sin instalar en producción (D5 exige
  «P4 activo y comprobado» antes de migrar). **Por eso conviene que la Fase 3 no dependa de la B.**

---

## C. Riesgos y posibles regresiones

| # | Riesgo | Dónde | Gravedad | Cómo se evita |
|---|---|---|---|---|
| R-1 | **Perder un horario eliminado**: si se llevara a la papelera y una pestaña antigua o desfasada escribe `papelera` a ciegas (D1 b: la papelera no tiene red de rescate hasta E1-P), su entrada desaparece y el horario con ella | Pieza 10 | **Alta** | Decisión de Josué (D-F3-4). Hoy borrar ya es permanente, así que la papelera mejora lo de hoy, pero no es «segura» |
| R-2 | **Escribir horario y papelera por separado** (dos guardados): uno sale y el otro choca → horario borrado sin entrada, o entrada sin borrar | Pieza 10 | Alta | Obligatorio por una sola `guardarOperacionProtegida` (`horarioTop` + `papelera`), también al restaurar; prueba con fallo a medias |
| R-3 | **Romper la protección** escribiendo `horarioTop`, `horarioBorradores` o `horarioVersiones:*` por otro camino (p. ej. intentar «adelantar» borradores con `saveData`) | Todas | Alta | DEP-31/35: nada nuevo escribe esas claves fuera de sus escritores; las pruebas de rechazo de `saveData` siguen en verde |
| R-4 | **Guardar algo pendiente en el aparato** (un borrador, una versión sin confirmar) | 8, 9 | Alta | C-84: lo no confirmado vive en memoria; «Sin confirmar» nunca se enseña como hecho |
| R-5 | **Normalizador que descarta campos** al añadir algo nuevo (la lección de `visible`, `archivado`, `grupos`) | Si entran `vista`, `choques`, `categorias` | Media | El normalizador ya conserva lo desconocido en el primer nivel y en cada horario (`conservarDesconocidos`, entrega A). ⚠️ Una copia **anterior a la A** los borraría (N1): con P4 instalado se aparta; **en producción no hay nada instalado** |
| R-6 | **Versiones en formato v1** guardadas antes de la v2: la migración de la B tendrá que leerlas (o recuperarlas) igual | Pieza 9 | Media | Si se aprueban antes de la B: marcar el formato del contenido y que la B lo cuente en su diseño |
| R-7 | **Cambiar lo que ve Josué sin querer**: aplicar el ciclo A/B (P1) en la agenda nueva | 6, 7 | Media | No aplicar `ciclo` (TP-5); reutilizar `resolverDia` tal cual |
| R-8 | **Actividades que desaparecen** si la semana nueva se monta sobre `rejillaSemana` (franjas) | 7 | Media | La semana nueva se calcula por horas desde `resolverDia`, nunca desde las franjas (P3, P4) |
| R-9 | **Quitar funciones útiles** al reorganizar (Hoy: mochila, tablón, plan, avisos, informe, modos; Opciones avanzadas: Buscar, Franjas, Generar franjas, Copia JSON, validación) | 4, 6 | Media | La tabla de `docs/20` §5.4 como lista de comprobación; recorrido que toque cada una |
| R-10 | **Regresión en Inicio y Calendario** (D-H3: no deben cambiar) | 6, 7 | Media | No tocar `hoy.js` ni el Calendario; comprobación 5e de `docs/20` §16.2 |
| R-11 | **Pruebas viejas que dicen lo contrario** (E3 F5 «dos secciones», «Eliminar es permanente», GE F2 «copia archivada») | 3, 5, 10 | Baja | Regla 6: se dan la vuelta, no se borran (`test-mis-horarios.mjs`, `test-app-real.mjs` ~2884, ~7224) |
| R-12 | **Sin las funciones del servidor no se guarda el horario** (`sin_protocolo`) | Todas las de escritura | Informativo | Se prueba en el laboratorio. Publicar exige `horarios-instalacion.sql` en producción antes (D3) |
| R-13 | **Contextos no seguros** (`crypto.randomUUID`, `navigator.locks`): abrir el servidor de desarrollo desde el iPhone por IP | 9 | Baja | `docs/19` §18.12 riesgo 6: `sin_candado` con su frase; en Vercel (HTTPS) no aplica |
| R-14 | **Deshacer** sobre operaciones nuevas (activar, archivar, papelera) | 5, 10 | Media | Pasar por `snapshotAndSave` / `guardarOperacionProtegida`, que ya apuntan `paso.claves` y `cambios` (C-89) |
| R-15 | **Tamaño de `HorarioView.jsx`** (2 523 líneas) y de `App.jsx` | 4, 6, 7 | Baja | Pantallas nuevas en archivos propios (`docs/20` §13.2), sin tocar `ui.jsx`; buscar nombres antes de crearlos |
| R-16 | **Motion sellado**: un componente con movimiento propio | 6, 7 | Media | Solo las piezas de `motion.js`; `test-motion-f20` en SEALED |

**Lo que las pruebas no cubren (R1)**: Supabase alojado de producción, sincronización real entre dos aparatos, Safari y
el iPhone (aspecto, gestos, la PWA que vuelve del segundo plano). Se dice, no se da por bueno.

---

## D. Bloqueos técnicos y decisiones pendientes del usuario

### D.1 Lo que ya está abierto en la documentación (no se decide aquí)

| Asunto | Estado | ¿Bloquea la Fase 3? |
|---|---|---|
| **TP-4** (diagnóstico con sus datos reales) | Abierta (C-91) | **No**, si la Fase 3 no migra ni necesita la B. Sí bloquea la B |
| **TP-12** y su choque con D5 | Abierta (C-91) | **No**, por lo mismo. Sí bloquea la B |
| **D6 y D7 del bloque 1** | `docs/19` §18.20 dice «definidas, sin construir»; **su contenido no está en el repositorio** (comprobado). Hueco de la D4 | **No se puede saber**: hay que preguntarle a Josué si alguna toca la Fase 3. Ninguna pieza de este plan se apoya en ellas |
| **TP-5** (semanas A/B) | Pendiente | Limita: ninguna pantalla nueva enseña A/B y la agenda no aplica el ciclo |
| **TP-7** (Fitness en descanso) | Pendiente | No: es de la Fase 7 |
| **«Ponerlo igualmente»** (C4 de `docs/17`) | Ligado a la migración | Hay que decidir si se quita en la Fase 3 (D-F3-5) |
| Clasificación del detalle de actividad, alcance, añadir desde la agenda y coincidencia nueva al editar | Sin clasificar (C-91) | No para las piezas 1–7; condiciona cómo se toca una actividad desde la agenda nueva (hasta decidirlo, el detalle de hoy) |
| E1-S, E1-P, E3, E2 en producción | Pendientes | E1-P condiciona la seguridad de la papelera (R-1) |

### D.2 Decisiones nuevas que esta auditoría encuentra (con alternativas y recomendación)

**D-F3-1 · ¿Versiones y papelera de la Fase 3 necesitan la entrega B?** (la abierta de C-91)
- (a) **Esperar a la B**: lo más fiel a `docs/19` §12.3, pero la B está bloqueada (TP-4, TP-12, P4) y la Fase 3 no podría
  terminar.
- (b) **Hacerlas sobre la v1**, con lo que ya existe (el historial protegido y la operación protegida con `papelera`),
  marcando el formato del contenido para la B.
- (c) **Mixto**: versiones manuales sobre la v1 ahora (el almacén ya es seguro); papelera después de E1-P.
- **Recomendación: (c)**. El historial de versiones tiene su propio escritor condicional probado; la papelera no tiene
  red (R-1). Si Josué acepta el riesgo de D1 b también aquí, (b).

**D-F3-2 · «Recuperar esta versión» sin borradores.**
- (a) Esperar a la B (recuperar = borrador + «Revisar y guardar»).
- (b) Recuperar como **una operación protegida directa**: antes, una versión automática `restauracion` del estado de
  ahora (si no se puede guardar ni comprobar, no se recupera, `docs/19` §18.7); después, una hoja de resumen y confirmación.
- **Recomendación: (b)**, con la hoja de confirmación como «resumen antes de confirmar» (`docs/17` §8).

**D-F3-3 · ¿Un horario nuevo nace activo o desactivado?** El diseño lo hace nacer en un borrador (no existe hasta la B);
el código, activo.
- (a) Activo, como hoy: vacío no cambia la agenda, pero cada clase que se añade sale en Hoy al momento.
- (b) **Desactivado**, con «Activar» (y su comprobación de coincidencias) cuando esté listo.
- **Recomendación: (b)**: respeta «la agenda no cambia hasta confirmar» (Anexo §8) con el editor actual, y es lo que el
  diseño hace con Duplicar.

**D-F3-4 · El riesgo de la papelera sin E1-P.** Aceptarlo (como D1 b para el resto) o esperar a E1-P. Recomendación:
decidirlo junto con D-F3-1; hasta entonces, «Eliminar» sigue como hoy (permanente, con su aviso que dice la verdad).

**D-F3-5 · ¿Se quita «Ponerlo igualmente» en la Fase 3?** `docs/20` lo quita; `docs/17` C4 lo liga a la migración.
- Recomendación: quitarlo **solo en lo nuevo** (activar, recuperar, restaurar: bloquean sin forzar) y dejar el editor
  actual como está hasta la Fase 4 o la B. Respeta las dos partes.

**D-F3-6 · ¿Campos nuevos antes de la B?** (`vista`, `choques`, categorías; la abierta de C-91)
- Recomendación: **ninguno en la Fase 3** salvo que haga falta: el rango de la semana se calcula (nunca esconde nada), las
  coincidencias se derivan, y las categorías no son de la Fase 3. Si Josué quiere «Mantener así» o el rango a mano, se
  decide entonces.

**D-F3-7 · Lectura de la regla 1 («una fase cada vez») con la Fase 2 parcial.** Las funciones de lectura que la Fase 3
necesita (estado derivado, agenda por horas, coincidencias derivadas) están descritas en `docs/19` como parte del modelo.
Lectura que respeta las dos partes (regla 49 matizada): **lo que lee los datos de la v1 sin cambiar su forma es de la
Fase 3; el modelo v2, la migración y la adaptación siguen en la Fase 2/B**. Se anota como propuesta para que Josué la
confirme; no se ha escrito en `docs/03`.

### D.3 Bloqueos técnicos (no son decisiones)

- **Publicar cualquier cosa de esta línea** exige antes `supabase/horarios-instalacion.sql` en producción (lo ejecuta
  Josué) y su autorización para integrar en `main` (D3). Construir y probar en el laboratorio, no.
- **`horarioBorradores` no tiene escritor**: ningún flujo de la Fase 3 puede guardar un borrador.
- **Las versiones automáticas de confirmación** no tienen sitio con el editor actual (cada toque guarda).
- El plan maestro `docs/HORARIOS_PLAN_MAESTRO.md` **no existe** (por redactar, B1).

---

## E. Orden recomendado de implementación (y por qué)

Un paso por encargo, cada uno con su autorización (C-91, `docs/17` §15). Ninguno publica.

| Paso | Contenido | Por qué en este orden |
|---|---|---|
| **1** | **Capa de lectura de Mis horarios** (pura, sin pantalla, sin escrituras) — ver F | Todo lo demás la usa; no cambia datos ni pantallas; arregla en el modelo el agujero de los desactivados; no necesita ninguna decisión |
| **2** | **Coincidencias de solo lectura**, una regla derivada (sin guardar marcas) | La necesitan activar, recuperar, restaurar y las marcas «Coincide» de la agenda; sin guardar nada no necesita la v2 |
| **3** | **Navegación**: «Mis horarios» como segunda línea de `APPS_ORGANIZACION` (D2-07), con su pantalla mínima de lectura (grupos y tarjetas) y «Editar» que abre el editor actual | Da el sitio donde colgar lo demás y cumple «el editor actual integrado» desde el principio, sin dejar nada sin poder rellenar |
| **4** | **Gestión de estados**: Activar (con 2), Desactivar, Archivar, Recuperar → desactivado, Duplicar → desactivada con «desde cuándo», Cambiar nombre y fechas | Solo campos de la v1, por el escritor protegido; es lo que hace útil Mis horarios |
| **5** | **Crear un horario** (primer paso corto, plantillas, plantillas propias) → editor actual | Tras D-F3-3. Necesita 3 y 4 |
| **6** | **Agenda Día**: línea de tiempo proporcional, chapa, «Ahora/Después», `▸ Para hoy`, `⋯` con lo que había en Hoy | Es la pantalla principal en el móvil; reorganiza lo existente sin perder nada (R-9) |
| **7** | **Agenda Semana**: escritorio proporcional y móvil vertical con mapa, «Próximos 7 días», «Ver solo este» | Necesita 6 (mismos bloques); la más arriesgada visualmente (R-8) |
| **8** | **Versiones** (manual, lista, ver, renombrar/eliminar) y **Recuperar** | Tras D-F3-1 y D-F3-2 |
| **9** | **Papelera de horarios** y «Versiones de horarios eliminados» | Tras D-F3-1 y D-F3-4; la de más riesgo de datos (R-1, R-2) |
| **10** | **Cierre**: retirar lo duplicado de la pantalla antigua (vista Hoy duplicada, pestañas), Semanas A/B ocultas (TP-5), barridos de texto, recorrido completo, `verificar.sh` en verde, docs | Solo cuando todo lo anterior se ve y se usa |

Las piezas con decisión abierta (8, 9 y parte de 5) van al final para que **las decisiones no paren el trabajo**: los
pasos 1–4, 6 y 7 se pueden hacer mientras Josué decide.

---

## F. Primer encargo concreto (sin decisiones importantes)

**«Horarios · Fase 3 · Paso 1 — la capa de lectura de Mis horarios»**

- **Qué**: un archivo nuevo de funciones **puras** en `src/lib/` (nombre a confirmar buscándolo antes en todo el
  proyecto; `estadoDeHorario` y `horariosQueCuentan` no existen hoy):
  1. `estadoDeHorario(horario, fecha)` → `activo` · `activo_no_vigente` (empieza el X) · `activo_caducado` (terminó el X) ·
     `desactivado` · `archivado`, derivado **solo** de `activo`, `archivado`, `desde` y `hasta` (`docs/19` §2.3, sin campo
     `estado`). Con fechas locales, y `desde`/`hasta` inválidos tratados como hoy hace `horarioVigente`.
  2. `horariosQueCuentan(estado, fecha)` = exactamente el filtro que ya usa `resolverDia` (`horarioVigente`), para que
     haya una sola fuente (`docs/19` §3.1). **`resolverDia` no se toca** en este paso.
  3. Los **grupos de Mis horarios**: Activos, Desactivados, Archivados (hoy los desactivados no salen en ningún grupo),
     con el recuento y la línea de resumen («2 activos»), y la **frase de cada estado** de `docs/20` §7.2.
  4. Las **acciones por estado** de `docs/20` §7.3 como datos, **solo las que existen hoy** (regla 8: ni versiones ni
     papelera hasta su decisión).
- **Qué no**: ni pantallas, ni escrituras, ni `App.jsx`, ni campos nuevos, ni SQL, ni tocar `misHorarios.js` (su API la
  usan la pantalla actual y sus pruebas).
- **Pruebas**: una suite nueva de Node con su línea en `verificar.sh` (cada estado, los bordes de fecha, datos corruptos,
  `null` no es cero, un horario sin fechas, uno desactivado que ahora sí aparece, que `horariosQueCuentan` coincide con lo
  que suma `resolverDia` en un banco de casos, y que nada escribe).
- **Por qué no necesita decisión**: deriva de campos existentes, no cambia lo que se ve ni lo que se guarda, y todo lo
  que define (estados, frases, acciones) está decidido en `docs/20` §7.2–§7.3 y `docs/19` §2.3.
- **Lo que no completa**: ninguna pieza visible; la Fase 3 sigue sin cerrar (una fase está hecha cuando se ve y se usa).
- **Cierre del encargo**: `verificar.sh` en verde en el laboratorio; commit y push **solo si Josué lo autoriza** (Horarios
  hasta cerrar la Fase 3 va en manual).

---

## G. Pruebas necesarias para dar cada pieza por terminada

Comunes a todas: `bash scripts/verificar.sh` en verde (build, Node, banco de renderizado, invariantes, recorrido de
Chromium, suites PostgREST del laboratorio), `test-motion-f20` en SEALED, las pruebas de rechazo de `saveData`
(`horarioTop`, `horarioBorradores`, `horarioVersiones:*`, `horarioGuardia:*`) intactas, y nada pendiente en
`localStorage`/IndexedDB (C-84). Y lo que no se prueba aquí (R1), dicho.

| Pieza | Pruebas que tienen que existir y pasar | Qué cubre hoy |
|---|---|---|
| 1 · Capa de lectura | Suite pura nueva (F) | `test-horario.mjs` cubre `horarioVigente`; nada de estados |
| 2 · Coincidencias | Una sola regla da lo mismo en agenda, activar y restaurar; casos de bordes (fin = inicio no coincide), varios horarios, excepciones; nada se escribe | `test-solapamientos-horario.mjs` (42) y GE F2 del recorrido cubren las reglas de hoy |
| 3 · Navegación | Dos líneas en el hub sin cuarta lista (D2-07), «← Volver» por la pila, el buscador encuentra las dos, cinco pestañas | E3 F5 y Organización del recorrido (se dan la vuelta, no se borran) |
| 4 · Estados | Activar bloquea con «Coincide con…» y una salida, sin forzar; Desactivar quita de Hoy y de Inicio; Recuperar → desactivado; Duplicar → desactivada; cada cambio por el escritor protegido (doble y PostgREST); Deshacer revierte solo lo suyo; en solo lectura nada escribe | `test-mis-horarios.mjs`, `test-horario-estructura.mjs`, `test-escritor-horario*.mjs` |
| 5 · Crear | Crear a mano con cada plantilla y vacío; el estado inicial decidido; abre el editor actual; el horario se puede rellenar (ninguno queda vacío sin salida) | `test-horario-editor.mjs` (plantillas) |
| 6 · Día | 11:00–13:00 = un elemento con el doble de alto; chapa solo con más de un activo, con `aria-label`; nada de lo de Hoy se pierde (`docs/20` §5.4); sin texto < 12 px; zonas de 44 px; sin «columna», «choque», «IA», «Ponerlo igualmente» | `test-hoy.mjs` y HT F6 del recorrido |
| 7 · Semana | A 320/375/393/430 px sin desplazamiento horizontal (`scrollWidth ≤ innerWidth`); una actividad fuera del rango sigue saliendo (P3); lunes a domingo con `posicion` desordenada (TP-18); ningún control A/B (TP-5); Calendario e Inicio sin cambios (5e) | Nada de la semana nueva |
| 8 · Versiones | La manual captura lo confirmado y no un borrador; una idéntica no se crea; renombrar y eliminar solo las manuales; eliminar quita solo esa; «Sin confirmar» con respuesta perdida; historial incompleto o de formato futuro → solo lectura; recuperar guarda antes `restauracion` y se para sin escribir si no puede comprobarlo (5c, 5g, 5j, 5k, 5l de `docs/20` §16.2) | `test-historial-versiones.mjs` y su PostgREST (el motor), no la pantalla |
| 9 · Papelera | Eliminar y restaurar en **una** operación protegida (con fallo a medias: no queda nada a medias); restaurar desactivado si coincidiría; vaciar o caducar conserva las versiones; el Deshacer de un borrado; una pestaña antigua que escribe `papelera` (lo que pasa, dicho) | `test-papelera.mjs` (78), `test-asignatura-protegida*.mjs` (el patrón) |
| 10 · Cierre | El recorrido de `docs/20` §16.2 punto 8 (salvo exportar, que es de la Fase 4); barrido de textos; la regresión «antes y después» de la Fase 1 | — |

---

## H. Contradicciones encontradas (fuentes y cuál manda)

| # | Contradicción | Manda | Lectura |
|---|---|---|---|
| H-1 | `docs/20` §8.2 «Empezar abre el editor del borrador» frente a C-91 B2 «el editor actual integrado» | C-91 | En la Fase 3, el editor actual. El borrador es de la B/Fase 4 |
| H-2 | `docs/19` §12.3 (versiones y papelera en la B) frente a C-91 (no decidido) | C-91 deja la pregunta abierta | D-F3-1, para Josué |
| H-3 | `docs/20` §7.3 «Recuperar vuelve desactivado» frente al código (`archivarHorario(…, false)` → activo) | Diseño (decidido) | Se cambia en el paso 4 |
| H-4 | `misHorarios.js` «Eliminar lo borra para siempre» frente a `docs/19` §7 / `docs/20` §11.5 (papelera) | Diseño | Pendiente de D-F3-1/D-F3-4; mientras tanto el texto actual dice la verdad |
| H-5 | `docs/19` §15 «Ninguna bloquea la Fase 3» (escrito cuando la Fase 3 era solo diseño) frente a la Fase 3 con implementación | C-91 | TP-5 sí limita la interfaz; las demás, no |
| H-6 | El editor actual enseña «Semanas A/B» frente a `docs/20` §5.4/§12.13 (oculto con TP-5 pendiente) | Diseño (corrección del 2026-11-09) | Ocultarlo en el cierre, conservando la configuración |
| H-7 | «Ponerlo igualmente»: `docs/20` lo quita; `docs/17` C4 lo quita «a partir de» la migración | Anexo + C4 de `docs/17` sobre `docs/20` | D-F3-5 |
| H-8 | Nombre de la rama pedido (`…-compacto`) frente a la de la sesión (`…-audit-my8pb2`) | — | Mismo commit; §0 |

Ninguna se ha anotado en `docs/03`: este encargo es de solo lectura y no autoriza cambiar otros documentos.

---

*Auditoría de solo lectura, 2026-11-28. No autoriza ninguna implementación: el primer encargo (F) espera la autorización
expresa de Josué («Sigue»).*
