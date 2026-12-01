# Horarios · Fase 3 · Paso 2 — Las coincidencias al activar un horario: informe

> Encargo de Josué del 2026-11-29, en la rama `claude/horarios-fase3-compacto`, sobre `908801c`. **Sin commit, push, PR,
> merge ni despliegue; sin SQL, Supabase, Vercel ni producción.** No se ha empezado la interfaz ni ningún otro paso.
>
> Decisión aprobada por Josué (confirma la lectura que C-92 dejaba como propuesta): *«antes de activar un horario, calcular
> sus coincidencias con los demás horarios activos y mostrar los conflictos detectados, sin guardar ni modificar nada durante
> ese cálculo»*.

---

## 0. Revisión tras las decisiones de Josué (2026-11-29, segunda parte) — **manda sobre el resto del informe**

> Las secciones 1 a 8 son la **primera versión** del Paso 2, y se conservan tal cual (decisión 4). Donde contradigan esta
> sección, manda esta; cada una lleva su aviso 🔄.

### 0.1 Las decisiones

| | Decisión de Josué | Qué implica |
|---|---|---|
| 1 | No comparar un horario consigo mismo como si fueran dos horarios distintos, pero **tampoco ignorar** las coincidencias entre sus actividades: aplicar el criterio de N-1 | Las internas **bloquean** (0.3) |
| 2 | Comprobar de **hoy en adelante**; lo solo histórico no bloquea; respetar la vigencia real | Ya era así; ahora con pruebas de regresión (0.4) |
| 3 | **N-1 es la validación común que compara el antes con el después** y evita introducir coincidencias nuevas. Reutilizar `conflictosDelDia` no basta para cumplirla | Se corrige el núcleo (0.3) |
| 4 | Anotarlo en `docs/03` como **continuación de C-92**, sin reescribir nada; conservar este informe | Hecho (0.5) |
| 5 | Recuperar del archivo, en el Paso 4, y **desactivado**; la validación, al activar. No mantener la recuperación activa si contradice el diseño | La comprobación ya no activa un archivado (0.3) |

### 0.2 La auditoría (antes de cambiar nada)

**Lo que dicen las fuentes sobre N-1.** No hay ninguna función, prueba ni entrada que se llame «N-1» (búsqueda en `docs/`,
`src/lib/` y `scripts/`; el único «N1» de Horarios es el del normalizador de `docs/19` §0.2, que es otra cosa). El criterio
que Josué llama N-1 sí está escrito, con otras palabras:
- `docs/17` Anexo §4: «Conservar todos los conflictos históricos… Bloquear los conflictos nuevos. Comprobar también los
  conflictos antes de activar un horario».
- `docs/19` §5.3: el estado «**Nuevo bloqueado**: no se guarda nunca: la operación que lo crearía no se aplica»; §5.4: se
  bloquea al «Activar un horario desactivado», «se comprueba lo que cambia contra todo lo demás» y «los choques históricos
  no bloquean cambios que no los toquen»; §6.2: `diferencias(borrador, estadoActivo)` da «los choques nuevos»; §13.4:
  «choques nuevos ─▶ no deja confirmar».
- `docs/20` §10.1 (coincidencia nueva: se bloquea, sin «Ponerlo igualmente») y §10.3 («No se activa a medias»).
- **En el código no existe todavía** una validación común de antes y después (`choquesDelDia`, `choquesDeLaRegla`,
  `claveDeChoque` y `diferencias` de `docs/19` son diseño, no código; el registro `choques` está fuera de la Fase 3, C-92).
  Por eso este paso **no puede llamar** a una N-1 que no existe: la implementa para la activación, sin crear un detector.

**Lo que hacía la primera versión y en qué no cumplía:**

| | Primera versión | Lo aprobado | ¿Cumplía? |
|---|---|---|---|
| A | **No calculaba el antes.** Miraba solo la agenda de después y deducía qué era nuevo según qué horario participaba en cada par | Comparar el antes con el después | ❌ No lo comparaba. El resultado coincidía para las externas solo porque hoy activar únicamente añade eventos; si el motor cambiara eso, la deducción dejaría de valer sin que nada avisara |
| B | Las **internas no bloqueaban** («ya estaban guardadas») | N-1: no están en la agenda de antes y sí en la de después → nuevas | ❌ |
| C | Un **archivado** se comprobaba y volvía **activo y sin archivar** de una vez | Recuperar lo deja desactivado; se comprueba al activar | ❌ Contradecía `docs/20` §7.3 |
| D | De hoy en adelante, dentro de `desde`/`hasta` | Igual | ✅ (le faltaban pruebas de regresión de bordes) |
| E | Sin escribir nada, sin pantallas, sin segundo detector | Igual | ✅ |

### 0.3 Lo corregido (solo eso)

En `src/lib/activarHorario.js`:
- **El antes y el después, de verdad.** El estado se normaliza **una sola vez** (así los ids, también los que el
  normalizador da al azar a un bloque sin id, son los mismos en las dos agendas); `antes` es ese estado y `despues` el mismo
  con el horario `activo: true`. Cada día que se mira, `conflictosDelDia(antes)` y `conflictosDelDia(despues)` se **restan
  como multiconjunto** (dos añadidos iguales el mismo día cuentan dos veces):
  - `nuevas` = después y no antes → **bloquean todas**. Cada una lleva `con`: `otro_horario` (con una actividad de otro
    horario), `mismo_horario` (dos actividades del propio horario) u `otra` (ninguna es del horario; activar no debería
    crearlas, y si el motor algún día lo hiciera, también bloquean);
  - `internas` = las nuevas `mismo_horario` (se dan aparte para la pantalla, y bloquean);
  - `existentes` = antes y después → no bloquean;
  - `desaparecidas` (nuevo) = antes y no después → solo se informan.
- **Frases.** Por cada horario con el que coincide, la de `docs/20` §10.3 («Conservatorio coincide con Instituto en 2
  momentos de la semana»); las internas, **sin** «X coincide con X»: «Conservatorio tiene actividades que coinciden entre sí
  en 1 momento de la semana». `porHorario` solo cuenta otros horarios. Siguen sin «conflicto», «choque» ni «error».
- **Archivado.** `comprobarActivacion` responde `puedeActivar: false, motivo: 'archivado'` sin calcular nada, y
  `activarHorarioComprobado` devuelve el mismo estado. Activar solo cambia `activo` (ya no toca `archivado`).
- **Sin cambios:** qué días se miran (fronteras + 14 días), la vigencia, `hoy` sin leer el reloj, la forma de devolver
  `null`, que no guarda ni lo usa ninguna pantalla, y el defecto de las fechas imposibles (sin corregir).

⚠️ **Nueva frase sin diseño propio:** la de las internas no está en `docs/20` (que solo tiene la de otro horario). Se ha
elegido con sus reglas («coincide», sin culpas); si Josué prefiere otra redacción, es una línea.

### 0.4 Pruebas

**`scripts/test-activar-horario.mjs`: 128/128** (eran 95). Lo que cambia:
- 🔄 **Dadas la vuelta, no borradas** (Cambio mínimo, punto 6):
  - «internas no bloquean» → ahora **bloquean**, con `con: 'mismo_horario'`, sin `porHorario` y con su frase;
  - «un archivado se comprueba y vuelve activo» → ahora **no se activa** (`motivo: 'archivado'`), y una vez recuperado
    (desactivado, sin archivar) se comprueba normal;
  - «solo cambia `activo` y `archivado`» → solo cambia `activo`.
- **La referencia del banco al azar (§5) es ahora N-1 de verdad**: recorre día a día, hasta el 31-12-2028, la agenda de
  antes y la de después y las resta. **160/160 iguales**; además, cada «existente» estaba también antes en la referencia
  (160/160), ninguna coincidencia desaparece al activar (160/160) y **21 casos** del banco tienen internas. 51 bloqueados y
  109 que se pueden activar; mira de media 36 días en vez de 762.
- **Sección 11 nueva, de regresión:**
  - N-1 explícito: una existente entre otros dos horarios no bloquea y una nueva sí, igual que la resta día a día;
  - una existente entre clases **sin id** sigue siendo existente (no se cuela como nueva por el id al azar);
  - interna y externa a la vez (bloquean las dos, cada una con su frase); internas que solo se tocan, en semanas alternas
    distintas o iguales; interna sin ids, determinista;
  - fechas: interna solo en el pasado (no bloquea), la misma en el futuro (bloquea, con su día), fuera de la vigencia por
    `hasta` o por `desde` (no), en el último día de vigencia (sí), con un `desde` ya pasado se mira desde hoy, hoy cuenta y
    mañana ya no, un horario que terminó ayer (no) o termina hoy (sí), vigencias contiguas (no) y que se pisan un día (sí,
    ese día).

**Mutaciones del código nuevo** (una a una, deshechas; el archivo quedó idéntico, comprobado con `diff`):

| | Mutación | En rojo |
|---|---|---|
| N1 | Las internas no bloquean (lo de la primera versión) | 3 |
| N2 | No se resta el antes (todo lo de después es nuevo) | 2 |
| N3 | Se activa un archivado | 3 |
| N4 | El antes y el después, normalizados por separado (ids al azar distintos) | 1 |
| N5 | Con `desde`, se mira desde el `desde` aunque sea pasado | 1 |
| N6 | Se ignora el `hasta` | 2 |
| N7 | Las internas, como si fueran de otro horario | 1 |
| N8 | Conjunto en vez de multiconjunto | 2 |

N4 y N5 sobrevivían en la primera tanda (0 en rojo): las dos pruebas que las cazan se añadieron entonces. Las mutaciones
M1–M10 del §4.2 son de la primera versión del código.

**`bash scripts/verificar.sh`: NO está en verde.** Pasada completa del 2026-11-29 (02:24:57 → 03:25:40), con el código
corregido: `exit=1`, **1 comprobación fallida**.
- ✓ `Coincidencias al activar un horario (Horarios F3 · paso 2) — 128 comprobaciones` y `Estados de Mis horarios (paso 1)
  — 139`. ✓ Compilación, el resto de pruebas de Node, reglas invariantes, banco de renderizado y Motion (sigue SEALED).
- ✗ «LA APLICACIÓN NO ARRANCA O NO GUARDA» (`test-app-real.mjs`): **7 de 4525**, las **mismas siete** de antes, por separado:
  MS F6 (el ＋ de Hoy es hoja · sube desde su borde · la hoja de Fitness en el iPhone), MS F15 (los 11 contextos · el
  testigo de la hoja que entra · de horizontal a vertical) y MS F19 apartado 19 (girar tres veces). Mismo síntoma (las capas
  salen `modal` en vez de `hoja` en anchura de iPhone), presentes también en la copia limpia de la base `908801c` (informe del
  paso 1, §4.4) y en la pasada anterior (§4.4). **No se atribuyen a este cambio**: no toca pantallas, CSS ni capas.
- ⏭ Omitidas: las suites contra PostgREST local (`sin HV_PGRST_URL`).
- Suites de Horario ejecutadas aparte, sin un fallo: las once del §4.3 (mismas cifras) y esta, 128.

**La verificación no está completa** y no se declara en verde.

### 0.5 Documentación

- `docs/03`: **añadida** la entrada «C-92 · continuación — 2026-11-29» al final del archivo. Las 1985 líneas anteriores
  son **idénticas** al respaldo (misma suma sha256), así que no se ha reescrito ni alterado nada aprobado.
- Este informe: sección 0 nueva y avisos 🔄 en lo sustituido; nada borrado.
- Los otros cinco documentos (`docs/19`, `docs/20`, `docs/claude/11_horarios.md` y los informes de los pasos 0 y 0-bis)
  siguen con su suma del respaldo.

### 0.6 Qué no se ha hecho

- **Nada del Paso 3** ni de la interfaz: ninguna pantalla usa la comprobación.
- Los botones de recuperar de `HorarioView` (siguen recuperando activo): **Paso 4**. El control de la suite lo documenta.
- El defecto de las fechas imposibles: sin corregir.
- Sin SQL, Supabase, Vercel ni producción; sin commit, push, PR, merge ni despliegue.

### 0.7 Decisiones que pueden necesitar tu aprobación

1. **La frase de las internas** («X tiene actividades que coinciden entre sí en N momentos de la semana»): `docs/20` no la
   tiene.
2. **Las internas de un horario que ya está guardado así**: con N-1, un horario desactivado con dos actividades que se pisan
   (puestas con «Ponerlo igualmente») **no se puede activar** hasta editarlas. Es lo que sale de tus decisiones 1 y 3; te lo
   digo porque, con el editor de hoy, la salida es «Editar» y no hay otra.

### 0.8 Aprobación y comprobación final (2026-11-29)

**Josué aprueba las dos cuestiones del §0.7** (anotadas en `docs/03`, C-92 · continuación, puntos 6 y 7, añadidos al final
sin reescribir nada):
1. Se mantiene la frase «X tiene actividades que coinciden entre sí en N momentos de la semana».
2. **N-1 sin excepciones**: un horario desactivado con coincidencias internas nuevas respecto al estado anterior no se puede
   activar hasta corregirlas.

**Comprobación final** (sin cambios de código desde el §0.4):

| Comprobación | Resultado |
|---|---|
| Paso 2, `test-activar-horario` | **128/128**, salida 0 |
| Paso 1, `test-estados-horario` | **139/139**, salida 0 |
| Las once anteriores de Horarios | `test-mis-horarios` 52 · `test-horario` 131 · `test-horario-estructura` 121 · `test-horario-editor` 133 · `test-horario-datos` 124 · `test-hoy` 83 · `test-solapamientos-horario` 42 · `test-historial-versiones` 137 · `test-escritor-horario` 168 · `test-horarios-entrega-a` 509 — **todas sin un fallo**, salida 0 |
| Documentos conservados | `docs/19`, `docs/20`, `docs/claude/11_horarios.md` y los informes de los pasos 0 y 0-bis: **suma idéntica** al respaldo. `docs/03`: sus **1985 líneas anteriores idénticas** al respaldo; solo se ha añadido al final la continuación de C-92 |
| `package-lock.json` (y `package.json`) | **Sin cambios** (`git diff` vacío; suma `bb31984f…`) |

**La verificación global sigue pendiente.** La última pasada completa de `verificar.sh` (§0.4) da `exit=1` por los **siete
fallos conocidos de Chromium** (MS F6 ×3, MS F15 ×3, MS F19 apartado 19), que **no se han tocado ni se dan por resueltos**, y
omite las suites contra PostgREST local. `verificar.sh` **no está en verde**.

**Estado:** el Paso 2 queda cerrado en código y documentación, **sin commit**, en `claude/horarios-fase3-compacto`. No se ha
empezado el Paso 3. A la espera de la autorización de Josué.

---

## 1. Qué ha cambiado

| Archivo | Cambio |
|---|---|
| `src/lib/activarHorario.js` | **Nuevo.** Funciones puras de comprobación (abajo) |
| `scripts/test-activar-horario.mjs` | **Nuevo.** Su suite: **95 comprobaciones** en 10 grupos |
| `scripts/verificar.sh` | **+6 líneas**: la suite, justo después de la del paso 1 (el diff total del archivo, con las 7 del paso 1, es de 13) |
| `docs/claude/horarios-fase3-paso2-coincidencias-al-activar-2026-11-29.md` | **Nuevo.** Este informe |

**No se ha tocado**: `App.jsx`, `HorarioView.jsx`, `misHorarios.js`, `horario.js`, `horarioEstructura.js`,
`horarioEditor.js`, `estadosHorario.js` (paso 1), el modelo de datos ni ningún campo; ni `package.json` ni
`package-lock.json`. **Ninguna pantalla usa todavía la comprobación** (lo comprueba la suite).

Los seis documentos que estaban sin commit **siguen intactos** (sus sumas coinciden con el respaldo), y lo del paso 1 también.

## 2. La auditoría: qué había y qué se reutiliza

### 2.1 «N-1»

> 🔄 **Sustituido por §0.2**: N-1 es la validación de antes contra después (decisión 3 de Josué).

**No he encontrado una regla de conflictos llamada «N-1».** En el repositorio, «N1» es otra cosa: en `docs/19` §0.2 es el
riesgo de que el normalizador borre campos nuevos, y en `docs/02` es la fase de navegación. He tomado «la lógica N-1» como
**las reglas de conflictos que ya existen**: `docs/17` Maestro §3 y Anexo §4, `docs/19` §5.1 y §5.4, `docs/20` §10 y el
código de abajo. Si te referías a otra cosa, dímelo y lo ajusto (§6).

### 2.2 Los detectores que existen (la auditoría encontró cuatro, `docs/17` §11.1)

| Regla | Dónde | Qué mira | ¿Sirve para activar? |
|---|---|---|---|
| `conflictosDelDia(estado, fecha)` | `horario.js` | Los pares de la **agenda conjunta** de ese día que se solapan (`resolverDia` + `seSolapan`): todos los horarios vigentes, con excepciones, días libres y alternas; tocarse no es coincidir | **Sí.** Es lo que la agenda y Hoy enseñan como choque |
| `conflictosCon(estado, bloque)` | `horarioEditor.js` | El **mismo horario y la misma columna** | No: no ve otro horario, que es justo lo que hay que mirar |
| `celda.conflicto` | rejilla | Dos en una franja | No (desaparece al pintar por horas, `docs/19` §5.1) |
| `agendaDelDia.solapado` | `agendaDia.js` | Misma hora de inicio | No |

**Decisión: se reutiliza `conflictosDelDia` tal cual.** No hay un detector nuevo: `activarHorario.js` no compara horas ni
recorre la agenda por su cuenta. La suite comprueba que no usa `seSolapan`, `minutosDe`, `conflictosCon` ni `resolverDia(`.
Lo que se bloquea al activar es exactamente lo que la agenda enseñaría como choque después.

La regla única de `docs/19` §5.1 (`choquesDelDia` / `choquesDeLaRegla`, `claveDeChoque`) **no existe todavía** y es del
trabajo de la Fase 4 y la entrega B. No la he construido aquí: eso sí sería un sistema nuevo.

### 2.3 Activar y recuperar, hoy

- **Activar un desactivado:** hoy no hay ninguna operación que lo haga (la acción «Activar» de `misHorarios.js` solo decide si se ofrece). Llega en el paso 4.
- **Recuperar del archivo:** «Restaurar» en Mis horarios y «Recuperar «X»» en la pantalla vacía llaman a
  `archivarHorario(estado, id, false)`, que lo deja **activo sin comprobar nada**. `docs/20` §7.3 dice que Recuperar vuelve
  **desactivado** y se activa después, con esta comprobación.

## 3. Lo que hace `src/lib/activarHorario.js`

| Exporta | Qué responde |
|---|---|
| `comprobarActivacion(estado, horarioId, { hoy, asignaturas })` | Si se puede activar sin coincidencias nuevas. Devuelve `null` si el estado no es un objeto, el horario no está o `hoy` no es un día que existe. Si no, devuelve `{ horarioId, nombre, puedeActivar, motivo, nuevas, internas, existentes, porHorario, frases, desde, hasta, diasMirados }` |
| `activarHorarioComprobado(estado, horarioId, opciones)` | **No se activa a medias** (`docs/20` §10.3): o devuelve el estado siguiente, con ese horario `activo: true, archivado: false` y **nada más cambiado**, o devuelve **el mismo estado que llegó** (la misma referencia). `{ estado, aplicado, comprobacion }`. **No guarda**: escribirlo es del escritor protegido (DEP-35) |
| `diasQueMirar(estado, inicio, fin)` y `PERIODO_DE_LA_AGENDA` (14) | Qué días hay que mirar (§3.1) |

> 🔄 **Sustituido por §0.3**: ahora se resta la agenda de antes de la de después, y las internas bloquean.

**Cómo clasifica cada par que coincidiría** en la agenda resultante:

| Grupo | Qué es | ¿Bloquea? |
|---|---|---|
| `nuevas` | Un lado es del horario que se activa y el otro no | **Sí** |
| `internas` | Los dos lados son del propio horario (por ejemplo, puestos con «Ponerlo igualmente» mientras estaba desactivado) | **No**, se enseñan (§6, decisión 1) |
| `existentes` | Entre otros horarios que ya cuentan | **No**, se informan (`docs/19` §5.4: «los choques históricos no bloquean cambios que no los toquen») |

Cada **momento** lleva:
- el día de la semana (`dia`) y la primera fecha en que ocurre;
- `soloEseDia`, si viene de una excepción (añadida o «solo este día»);
- cuántas veces se ha visto;
- `propia` y `otra`, cada una con su título, horario, horas y origen.

Lo semanal se cuenta una vez por día de la semana y lo de una excepción, una vez por su fecha. La frase es la de `docs/20`
§10.3: «Conservatorio coincide con Instituto en 2 momentos de la semana», una por horario. Usa «coincide», nunca
«conflicto», «choque» ni «error» (`docs/20` §10).

### 3.1 Qué días se miran

- **Desde `hoy`**, o desde su `desde` si es posterior, **hasta su `hasta`**. Lo pasado ya no puede coincidir, y fuera de su vigencia el horario no sale en la agenda.
- En la agenda nada cambia entre dos **fronteras**: un `desde`, el día después de un `hasta`, y el día de una excepción y el siguiente. La única excepción son las semanas alternas, que se repiten cada **14 días**. El ciclo A/B no lo aplica el motor (`docs/17` §11.2), así que no alarga ese periodo.
- Por eso basta con mirar **14 días desde cada frontera**. **Esto no es una regla nueva:** quién está vigente y qué ocurre cada día lo sigue diciendo `resolverDia`, dentro de `conflictosDelDia`.
- **Comprobado** contra el recorrido día a día en 160 casos al azar (§4). De media mira **36 días** en vez de 762.

### 3.2 Recuperar del archivo

> 🔄 **Sustituido por §0.3**: la comprobación ya no activa un archivado (decisión 5).

- **Cómo funciona:** `comprobarActivacion` y `activarHorarioComprobado` tratan un archivado igual que un desactivado. Lo que se comprueba es el horario «activo y sin archivar». Así sirve para `docs/19` §5.4 («Restaurarlo del archivo» bloquea) y para el diseño de `docs/20` (Recuperar → desactivado → Activar, con la comprobación).
- **Lo que no se ha cambiado:** los dos botones de hoy («Restaurar» y «Recuperar «X»») siguen recuperando activo sin comprobar.
  - Por qué: cambiarlos es tocar `HorarioView.jsx` y la operación de Recuperar, que son la interfaz y el paso 4 (Estados), fuera de este encargo.
  - La suite deja un **control** que lo documenta, para que el paso 4 tenga que darle la vuelta, no borrarlo.

## 4. Pruebas

### 4.1 La suite nueva, `scripts/test-activar-horario.mjs`: **95/95** (primera versión; ahora 128/128, §0.4)

| Grupo | Qué comprueba |
|---|---|
| 1 · Casos normales | Sin coincidencias se puede activar. Tocarse (de 8 a 9 y de 9 a 10) no es coincidir. A la misma hora pero otro día tampoco. Un horario vacío o sin otros horarios se puede activar. La activación lo deja activo y sin archivar, y la capa del paso 1 lo ve «activo» |
| 2 · Coincidencias que ya existían | Las de Instituto con Gimnasio no bloquean y se informan. Las internas del propio horario no bloquean y se enseñan. Si hay una existente y una nueva a la vez, bloquea la nueva y la existente sigue aparte |
| 3 · Coincidencias nuevas | Bloquean, con el día, cada lado, su horario y sus horas. La frase de `docs/20` §10.3, en singular y en plural, y una por horario. Contra un horario desactivado, archivado o caducado no coincide nada. Uno que empieza dentro de meses **sí** coincide. Si sus vigencias no se tocan, no. Su propio `desde` y `hasta` cuentan, y si ya terminó no se mira ningún día |
| 4 · Excepciones | Una actividad añadida un día coincide «solo ese día». Si ya pasó, no cuenta. Un día libre o una cancelación la quitan. «Solo este día» encima de otra coincide. Semanas alternas de semanas distintas no coinciden y de la misma semana sí |
| 5 · Exhaustividad | 🚨 **160 casos al azar**, con 2 a 4 horarios, vigencias, alternas, excepciones de los cuatro tipos y días libres hasta 2028. En todos da **exactamente** los momentos del recorrido día a día con `conflictosDelDia` (160/160): 39 bloqueados y 121 que se pueden activar. De media mira 36 días |
| 6 · Fechas imposibles | El defecto del paso 1 (§5), **sin corregir**. Con «desde» `2026-13-40` mira desde el 2027-01-01, igual que el motor, y lo contrasta con `horarioVigente`. Con un `hasta` `2026-12-32` en otro horario da lo mismo que el recorrido. Con su propio `hasta` `2026-11-31` mira un día. Una excepción con un día que no existe no cae en ningún día |
| 7 · Cambios parciales | Si una clase coincide y las demás no, **no se activa** y devuelve la misma referencia, sin tocar nada. Si no coincide, lo **único** que cambia es `activo`/`archivado` de ese horario. Quedan igual: los otros horarios, las clases, las excepciones, `version`, `testigo` y los campos que no conoce; las claves de primer nivel son las mismas y las listas sin cambios ni se copian. Un horario ya activo no se activa otra vez |
| 8 · Recuperar del archivo | Un archivado se comprueba igual y, si coincide, no vuelve activo. **Control**: `archivarHorario(…, false)` de hoy lo recupera activo sin comprobar, y `HorarioView` sigue llamándolo así |
| 9 · Datos raros | Si el estado no es un objeto, o hay un `hoy` imposible o un horario que no está → `null`. Listas que no son listas no rompen nada |
| 10 · No escribe | No escribe en un estado congelado en profundidad. Es determinista, también con clases sin id, y el mismo momento no se parte en varios. Solo importa `./horario` y `./helpers`, y usa `conflictosDelDia`. No hay un segundo detector. No nombra nada que guarde ni la red, no lee el reloj y no hay forma de forzar. Ninguna pantalla lo usa todavía |

**En cuatro zonas horarias** (`Europe/Madrid`, `UTC`, `America/Los_Angeles`, `Pacific/Kiritimati`): 95/95 en las cuatro.

### 4.2 Mutaciones (aplicadas una a una y deshechas; el archivo quedó con su suma original)

| # | Mutación | Rojas |
|---|---|---|
| M1 | Periodo de 7 días en vez de 14 | 3 |
| M2 | Sin fronteras (solo desde hoy) | 4 |
| M3 | Las internas bloquean | 1 |
| M4 | Las existentes bloquean | 1 |
| M5 | Activar aunque coincida | 4 |
| M6 | Sin reproducir las fechas imposibles del motor | 2 |
| M7 | Recuperar sin quitar `archivado` | 6 |
| M8 | Ignorar su `desde` | 3 |
| M9 | Ignorar su `hasta` | 3 |
| M10 | Contar cada fecha como un momento | 13 |

### 4.3 Suites de Horario que ya existían (ejecutadas aparte, sin cambios)

`test-estados-horario` 139 · `test-mis-horarios` 52 · `test-horario` 131 · `test-horario-estructura` 121 ·
`test-horario-editor` 133 · `test-horario-datos` 124 · `test-hoy` 83 · `test-solapamientos-horario` 42 ·
`test-historial-versiones` 137 · `test-escritor-horario` 168 · `test-horarios-entrega-a` 509 — **todas sin un fallo**.

### 4.4 `bash scripts/verificar.sh`

**No está en verde.** Pasada completa del 2026-11-29 (00:29:59 → 01:31:08): `exit=1`, **1 comprobación fallida**.

- ✓ `Coincidencias al activar un horario (Horarios F3 · paso 2) — 95 comprobaciones` (la línea nueva aparece y pasa).
- ✓ `Estados de Mis horarios (Horarios F3 · paso 1) — 139 comprobaciones`.
- ✓ Compilación, el resto de pruebas de Node, reglas invariantes, banco de renderizado, Motion F0–F20 (sigue SEALED)
  y las suites de Chromium de Estudios (221).
- ✗ **«LA APLICACIÓN NO ARRANCA O NO GUARDA»** (`scripts/test-app-real.mjs`): **7 de 4525** comprobaciones fallan, y
  son exactamente las siete ya observadas antes de este encargo, que se identifican una a una:
  1. MS F6 — el ＋ de Hoy es una capa de tipo hoja (sale `{"tipo":"modal","z":"50"}`).
  2. MS F6 — …que sube desde su borde en `medium` (sale `translateY(8px) scale(0.98)` con fundido).
  3. MS F6 — una hoja de Fitness en el iPhone sube con su entrada de CSS (sale `tipo: modal`).
  4. MS F15 — los 11 contextos de la matriz (los cuatro iPhone dan `capa: modal`, esperada `hoja`).
  5. MS F15 — el testigo de la hoja que entra y sigue viva a los 93 ms (`tipo: modal`).
  6. MS F15 — de horizontal a vertical, la ventana vuelve a ser hoja (sale `modal`).
  7. MS F19, apartado 19 — girar tres veces con la hoja abierta (`tipo: modal`).

  Las siete son del mismo síntoma (en anchura de iPhone las capas salen como `modal` en vez de `hoja`) y **no se
  atribuyen a este cambio**: la copia limpia de la base (`git archive 908801c`, sin ningún archivo de los pasos 1 y 2)
  da los mismos siete fallos (informe del paso 1, §4.4), y este encargo no toca ni pantallas, ni CSS, ni `motion.js`,
  ni las capas: `activarHorario.js` no lo importa ninguna pantalla (comprobado en la suite, sección 10). Siguen sin
  diagnosticar y sin corregir: no son de este encargo.
- ⏭ Omitidas, no aprobadas: historial, guardia, escritor de `horarioTop`, operación protegida, su cliente, R3, R4, R5 y
  la instalación conjunta contra PostgREST local (`sin HV_PGRST_URL`: no hay PostgREST en este contenedor).

**La verificación no está completa** y no se declara en verde.

## 5. El defecto de las fechas imposibles (documentado, sin corregir)

El motor (`horarioVigente` y `resolverDia`) acepta en `desde` y `hasta` un día que no existe pero tiene la forma correcta,
como `2026-13-40`, y lo compara **como texto**. Así, `2026-13-40` va después de todo 2026 y antes de 2027.

- **Qué hace la comprobación:** sigue exactamente esa comparación para saber desde y hasta qué día mirar, sin inventar otra regla. Lo comprueba el grupo 6.
- **El arreglo:** va en el motor, porque si solo cambiara aquí, la comprobación y la agenda dejarían de coincidir.
- **Otro caso del mismo motor:** una excepción guardada con una fecha **sin forma** cae en el día del reloj (`normalizarExcepcion` usa `todayISO()`). La comprobación separa el primer día del resto para que, si ese día es hoy, no se extienda a los siguientes. Como ese día lo marca el reloj y no los datos, la suite no lo puede cubrir.

## 6. Decisiones nuevas que necesitan tu aprobación

> 🔄 **Respondidas por Josué el 2026-11-29**: ver §0.1 y `docs/03` C-92 · continuación.

1. **Las coincidencias internas no bloquean.** Son las del propio horario, que ya estaban guardadas cuando estaba desactivado.
   - He aplicado la lectura de `docs/19` §5.4 («los choques históricos no bloquean»): se enseñan aparte, en `internas`.
   - La otra lectura posible: que bloqueen también, porque al activarlo aparecen por primera vez en la agenda. Entonces un horario con una coincidencia puesta con «Ponerlo igualmente» no se podría activar sin editarlo antes.
   - **¿Cuál prefieres?** El cambio es una línea, y la mutación M3 la vigila.
2. **Se mira desde hoy, no desde el pasado.** Una coincidencia en fechas ya pasadas no bloquea (no puede volver a ocurrir).
3. **«N-1»**: no he encontrado esa regla (§2.1). He usado las reglas de conflictos de `docs/17`, `docs/19` y `docs/20`. Si «N-1» era otra cosa, dímelo.
4. **Anotar en `docs/03` C-92 que confirmaste la comprobación al activar.** No lo he hecho porque `docs/03` es uno de los seis documentos que me pediste conservar intactos. Ahora mismo tu confirmación está **solo en este informe**.
5. **Los botones de recuperar de hoy** siguen recuperando activo sin comprobar (§3.2). Mi propuesta es corregirlo en el paso 4, cuando Recuperar pase a dejarlo desactivado según `docs/20` §7.3, y no ahora.

## 7. Lo que no se ha hecho y lo que no cubren las pruebas

- **Nada visible**: ninguna pantalla usa la comprobación. La Fase 3 sigue abierta.
- **R1**: no toca Supabase, la sincronización ni el iPhone; no hay pantalla que mirar.
- La regla única de `docs/19` §5.1 (`choquesDelDia`, `choquesDeLaRegla`, `claveDeChoque`), el registro `choques` y «Ponerlo igualmente» en el editor siguen como estaban: están fuera de la Fase 3 (C-92).

## 8. Siguiente

Nada sin tu autorización.
