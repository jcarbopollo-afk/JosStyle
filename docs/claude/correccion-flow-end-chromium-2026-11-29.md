# Corrección: `flow-end` en `tipoDeCapa` (los 7 fallos de Chromium 158) — 2026-11-29

> Encargo de Josué del 2026-11-29, en la rama `claude/horarios-fase3-compacto`. Autoriza **solo** esta corrección: que
> `tipoDeCapa` reconozca `flow-end`, con su prueba de regresión en `scripts/test-motion-f6.mjs`. Sin commit, push, PR, merge
> ni despliegue; sin SQL, Supabase, Vercel ni producción; sin tocar `package.json` ni `package-lock.json`; sin avanzar al
> Paso 3. El diagnóstico está en `docs/claude/auditoria-7-fallos-chromium-horarios-2026-11-29.md`.

---

## 1. Comprobaciones antes de cambiar nada

### 1.1 `tipoDeCapa` (`src/lib/profundidad.js`)

Decide la clase de capa con el estilo **ya calculado** del velo, por este orden: opaca y con scroll → `pantalla`; casi negra
→ `visor`; `alignItems` igual a `'flex-end'` o `'end'` → `hoja`; lo demás → `modal`. Solo la llama `useCapasMotion`
(`src/components/capasMotion.js:55` al entrar y `:133` al cambiar de tamaño); **ningún otro código** de `src/` lee un
`align-items` o `justify-content` calculado.

### 1.2 Chromium devuelve `flow-end`: comprobado otra vez

Con el Chromium del contenedor (**158.0.8127.36**), un velo `items-end` a 390×844 da `getComputedStyle(…).alignItems ===
'flow-end'` y `data-capa="modal"`; con `align-items: end`, `'end'` y `hoja` (sondas 1 y 4 de la auditoría, tres rondas
iguales). En la sección MS F6 aislada, antes de corregir: los tres fallos de siempre (`{"tipo":"modal","z":"50"}`, entrada
de 220 ms con escala y `calendarSheetIn`).

### 1.3 Qué significa `flow-end`, medido

Sonda 5 (scratchpad), mismo Chromium: el valor **especificado** y el **calculado** de cada palabra, y dónde queda una caja de
100×100 en un contenedor de 390×844.

| Contenedor | `flex-end` (calculado) | `flow-end` | `end` | `flex-start` (calculado) |
|---|---|---|---|---|
| flex por fila | `flow-end`, arriba **744** (abajo) | aceptado; **744** | 744 | `flow-start`, 0 |
| flex `wrap-reverse` | `flow-end`, **0** (arriba) | **0** | 744 | `flow-start`, 744 |
| flex en columna | `flow-end`, izquierda **290** (a la derecha) | **290** | 290 | `flow-start`, 0 |
| grid | `flow-end`, **744** | **744** | 744 | `flow-start`, 0 |

Conclusiones:
- **`flow-end` es una palabra que este Chromium acepta** como valor especificado, y es **la forma calculada de `flex-end`**:
  en los cuatro contenedores coloca **exactamente igual** que `flex-end` (incluido `wrap-reverse`, donde `flex-end` y
  `flow-end` van arriba y `end` abajo).
- Por eso debe tratarse **igual que `flex-end`**: es el mismo valor escrito de otra forma. Clasificarlo como `hoja` conserva
  lo que `tipoDeCapa` ya hacía con `flex-end` en los navegadores que lo devuelven así.
- No he citado la especificación ni la nota de versión de Chromium: el significado está **medido**, no citado.

### 1.4 Aceptar `flow-end` no clasifica mal otros casos

- **Ningún otro valor se convierte en `flow-end`:** `end`, `start`, `center`, `self-end`, `stretch`, `normal` y `baseline`
  se devuelven tal cual; `flex-start` pasa a `flow-start`, que sigue siendo ventana. `safe flex-end` se devuelve
  `safe flow-end`, y **ya antes** era ventana (no aceptaba `safe flex-end`): no se amplía.
- **Los casos raros, iguales que antes:** en columna o con `wrap-reverse`, `flow-end` no es «abajo», pero tampoco lo era
  `flex-end`, que ya era hoja. **En la aplicación no hay ninguno**: los diez `className` de velo `fixed inset-0` con
  `items-end` que encuentra la búsqueda son flex por fila (sin `flex-col` ni `wrap-reverse`), y el único `flex-col` de un
  velo (`visor-seguro`) no lleva `items-end`. (La búsqueda es por texto de `className`: un estilo armado de otra forma no
  saldría en ella.)
- **El orden de `tipoDeCapa` no cambia:** una capa opaca con scroll sigue siendo `pantalla` y una casi negra, `visor`, aunque
  esté pegada abajo.

## 2. La corrección

| Archivo | Cambio |
|---|---|
| `src/lib/profundidad.js` | En `tipoDeCapa`, la condición de hoja acepta también `'flow-end'`, con un comentario. **Una línea de código.** Nada más |
| `scripts/test-motion-f6.mjs` | **+4 comprobaciones** (86 → 90), junto a la de `flex-end`, sin tocar ninguna: `flow-end` → hoja; `end` y `flex-end` siguen siendo hoja; `flow-start`, `start`, `center`, `normal`, `stretch`, `baseline`, `self-end`, `safe flow-end` y vacío siguen siendo ventana; `pantalla` y `visor` siguen ganando |
| `docs/claude/correccion-flow-end-chromium-2026-11-29.md` | **Nuevo.** Este informe |

**No se ha tocado:** la geometría, las animaciones, las transiciones, los breakpoints, los tokens ni los contratos del Motion
System; `capasMotion.js`; `index.css`; ninguna de las siete comprobaciones de `scripts/test-app-real.mjs`. Tampoco
`package.json` ni `package-lock.json`.

**Mutación:** con la línea vuelta a como estaba, `test-motion-f6` da **1 de 90 en rojo** (`flow-end → hoja`). Restaurado y
comprobado con `diff`.

## 3. Verificación

### 3.1 Motion System

Las **21** suites (`scripts/test-motion-f0` … `f20`): **todas sin un fallo**, salida 0. `test-motion-f6`: **90/90**.
`test-motion-f20`: **«🚨 MOTION SYSTEM — SEALED: todo a cero»**.

### 3.2 Los siete casos

**Sección MS F6 aislada** (`node scripts/recorrido-parcial.mjs "/* ── MS F6 · Profundidad" 5299`), después de corregir:
**toda en verde**, sin un error en la consola. Las tres que fallaban:
- «el ＋ de Hoy es una capa de tipo hoja» → `{"tipo":"hoja","z":"50"}`;
- «…que SUBE DESDE SU BORDE … en `medium`» → `capa-entra` de **280 ms** desde su altura;
- «una hoja de Fitness en el iPhone sube desde su borde con SU entrada de CSS» → `tipo: hoja`, `hojaSubeDelBorde`.

Las cuatro de MS F15 y MS F19 se comprueban en la pasada completa (3.3), y también están en verde.

### 3.3 `bash scripts/verificar.sh` completo

**Verde: «═══ TODO CORRECTO ═══», salida 0** (de 09:45:10 a 10:48:57). En el recorrido en Chromium (`scripts/test-app-real.mjs`):
**4525 comprobaciones correctas y ninguna en rojo**. En la pasada anterior a la corrección eran «7 de 4525 comprobaciones han
fallado».

Las siete que fallaban, una por una, ahora en verde:

| # | Comprobación | Resultado ahora |
|---|---|---|
| 1 | MS F6 — el ＋ de Hoy es una capa de tipo hoja | `{"tipo":"hoja","z":"50"}` |
| 2 | MS F6 — …que sube desde su borde en `medium` | `capa-entra`, 280 ms, `translateY` de su alto |
| 3 | MS F6 — una hoja de Fitness en el iPhone sube con su entrada de CSS | `tipo: hoja`, `hojaSubeDelBorde`, `propias: 0` |
| 4 | MS F15 — los 11 contextos de la matriz | hoja hasta 640 px, ventana desde ahí |
| 5 | MS F15 — el testigo | hoja `lenta` de 364 ms, viva a los 93 ms, una sola |
| 6 | MS F15 — de horizontal a vertical | `modal` → `hoja`, quieta y dentro |
| 7 | MS F19, apartado 19 — girar tres veces con la hoja abierta | una sola, `hoja`, sin copias, dentro |

**Fallos restantes: ninguno.** Lo único omitido es lo de siempre, y no es un fallo: «⏭ Horarios · historial, guardia,
escritor de horarioTop, operación protegida, su cliente, R3, R4, R5 y la instalación conjunta contra PostgREST local:
omitidas (sin HV_PGRST_URL)». Hace falta el laboratorio de PostgREST, que en este contenedor no está levantado. No es nuevo
ni depende de esta corrección.

### 3.4 Horarios (pasos 1 y 2 y las once anteriores)

Cada suite se ha lanzado también por separado (`node --import ./scripts/resolver-vite.mjs scripts/<t>.mjs`). Todas acaban con
salida 0 y sin un fallo:

| Suite | Resultado |
|---|---|
| Paso 2 · `test-activar-horario` | **128/128** |
| Paso 1 · `test-estados-horario` | **139/139** |
| `test-mis-horarios` | 52, 0 fallos |
| `test-horario` | 131 ✓, 0 ✗ |
| `test-horario-estructura` | 121 ✓, 0 ✗ |
| `test-horario-editor` | 133 ✓, 0 ✗ |
| `test-horario-datos` | 124 ✓, 0 ✗ |
| `test-hoy` | 83 ✓, 0 ✗ |
| `test-solapamientos-horario` | 0 fallos (la suite imprime 41; `verificar.sh` la cuenta como 42, igual que antes) |
| `test-historial-versiones` | 137/137 |
| `test-escritor-horario` | 0 fallos (imprime 167/167; `verificar.sh`, 168, igual que antes) |
| `test-horarios-entrega-a` | 0 fallos (imprime 508/508; `verificar.sh`, 509, igual que antes) |

Son once suites de Horarios más las de los pasos 1 y 2: la lista heredada incluye `test-hoy` y cuenta las de entrega A
como una sola.

## 4. Trabajo anterior conservado

- **`git status`:** es el de antes de la corrección (`status.antes-correccion`, en el scratchpad) más tres cambios: `M
  src/lib/profundidad.js`, `M scripts/test-motion-f6.mjs` y `?? docs/claude/correccion-flow-end-chromium-2026-11-29.md`. Ningún
  otro archivo ha cambiado.
- **`package.json` y `package-lock.json`:** `git diff` vacío. El lock sigue en `bb31984f…`.
- **Documentos y su suma frente a la copia del 2026-11-28:** `docs/19`, `docs/20`, `docs/claude/11_horarios.md` y los
  informes de los pasos 0 y 0-bis dan **OK**. `docs/03` tiene 2023 líneas. Sus primeras 1985 dan `701d8b6f…`, el original.
  Sus primeras 2017 dan `d18451da…`, el archivo entero antes de añadir los puntos 6 y 7 de C-92. La última modificación es de
  las 09:08, antes de esta corrección.
- **Código y pruebas de los pasos 1 y 2** (`estadosHorario.js`, `activarHorario.js`, sus pruebas y `scripts/verificar.sh`), y los
  informes de los pasos 1 y 2 y de la auditoría: ninguno se ha modificado desde antes de la corrección. Sus pruebas siguen
  en verde (§3.4).
- Sin commit, push, PR, merge ni despliegue. Sin SQL y sin tocar Supabase, Vercel ni producción.

## 5. Lo que no cubre esta corrección

- **Safari del iPhone (R1):** sigue sin comprobar si devuelve `flex-end` o `flow-end`. Con la corrección, las dos formas dan
  `hoja`, así que el resultado es el correcto en cualquiera de los dos casos.
- No se ha probado con Chromium 151 (el que trae Playwright 1.62.1): habría que instalarlo.
- Sin commit. No se ha empezado el Paso 3.
