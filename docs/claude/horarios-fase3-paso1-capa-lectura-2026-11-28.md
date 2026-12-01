# Horarios · Fase 3 · Paso 1 — La capa de lectura de «Mis horarios»: informe

> Encargo autorizado por Josué el 2026-11-28 («Sigue… Autorizo exclusivamente el primer encargo»), en la rama
> `claude/horarios-fase3-compacto` (opción A), sobre `908801c`. **Sin commit, push, PR, merge ni despliegue; sin SQL,
> Supabase ni Vercel.** No se ha empezado la interfaz ni el siguiente encargo.
>
> Plan que se ha seguido: `docs/claude/horarios-fase3-paso0b-decisiones-y-orden-2026-11-28.md` §6, con las decisiones de
> `docs/03` C-92.

---

## 1. Qué ha cambiado

| Archivo | Cambio |
|---|---|
| `src/lib/estadosHorario.js` | **Nuevo.** Funciones puras de lectura (abajo) |
| `scripts/test-estados-horario.mjs` | **Nuevo.** Su suite: **139 comprobaciones** |
| `scripts/verificar.sh` | **+7 líneas**: la suite, justo después de la de «Mis horarios» (E3 F5) |
| `docs/claude/horarios-fase3-paso1-capa-lectura-2026-11-28.md` | **Nuevo.** Este informe |

**No se ha tocado**: `App.jsx`, `HorarioView.jsx`, `misHorarios.js`, `horario.js`, `horarioEstructura.js`, el modelo de
datos ni ningún campo; ni `package.json` ni `package-lock.json` (`npm ci` instaló las dependencias y el lock dio la
**misma suma SHA-256** antes y después: `bb31984f…`). **Ninguna pantalla usa todavía la capa** (lo comprueba la propia suite).

Los seis archivos documentales que estaban sin commit (C-92 en `docs/03`, las notas de `docs/19`, `docs/20` y
`docs/claude/11_horarios.md`, y los dos informes del Paso 0) **siguen intactos**: sus sumas coinciden con el respaldo del
scratchpad.

## 2. Lo que hace `src/lib/estadosHorario.js`

| Exporta | Qué responde | Fuente |
|---|---|---|
| `estadoDeHorario(horario, fecha)` | `{ id, icono, grupo, rotulo, frase, vigencia, desde, hasta }`, con `id` ∈ `activo`, `activo_no_vigente`, `activo_caducado`, `desactivado`, `archivado`; `null` si el horario no es un objeto o la fecha no es un día que existe | `docs/19` §2.3 (estado derivado, sin campo `estado`), `docs/20` §7.2 (rótulos, símbolos y frases) |
| `horariosQueCuentan(estado, fecha)` | Los horarios guardados que entran en la agenda esa fecha, en su orden, con **la misma regla que `resolverDia`** (`horarioVigente`) | `docs/19` §3.1 |
| `gruposDeMisHorarios(estado, fecha)` | Activos (con los no vigentes y los caducados), **Desactivados** y Archivados, con recuentos, total y el resumen «N activos» | `docs/20` §7.1, §2.1–§2.2 |
| `accionesDeEstado(id)` | `{ principal, menu }` de cada estado, como datos | `docs/20` §7.3 menos lo excluido |
| `ESTADOS_HORARIO`, `GRUPOS_MIS_HORARIOS`, `ACCIONES_MIS_HORARIOS` | Los catálogos, congelados | — |

**Acciones** (de `docs/20` §7.3): Activo (los tres) → principal **Editar**; `⋯` Cambiar nombre y fechas · Desactivar ·
Duplicar · Guardar una versión · Versiones anteriores · Archivar · Eliminar. Desactivado → **Activar**; `⋯` Editar ·
Cambiar nombre y fechas · Duplicar · Guardar una versión · Versiones anteriores · Archivar · Eliminar. Archivado →
**Recuperar**; `⋯` Versiones anteriores (solo ver) · Duplicar · Eliminar. **Fuera**: «Ver solo este» (no existe todavía),
«Exportar» (Fase 4, D-H7), toda la papelera y «Restaurar» (C-92, decisión 2) y los borradores (entrega B). «Eliminar» es el
de hoy: `destructiva` y `permanente`.

## 3. Decisiones de construcción (dentro de lo aprobado) y por qué

1. **Mismo orden de preguntas que `horarioVigente`** (archivado → desactivado → vigente → antes de `desde` → después de
   `hasta`), y la de «vigente» **es** `horarioVigente`. Así `estado === 'activo'` ⇔ `horarioVigente` por construcción, y lo
   comprueba la suite en 8 030 casos.
2. **Dos validaciones de fecha, a propósito.** Para `desde`/`hasta`, la de `horario.js` (solo la forma), porque es la del
   motor: con otra, el estado y la agenda podrían discrepar. Para la fecha consultada, la de `helpers.js` (un día que
   existe): el estado de un «2026-02-30» no significa nada y se contesta `null`.
   ⚠️ **Hallazgo, no corregido** (no es de este encargo): el motor acepta en `desde`/`hasta` un día que no existe con la
   forma correcta (`'2026-13-40'`) y lo compara como texto. Aquí se sigue igual (sin inventar otra regla) y el rótulo enseña
   la fecha tal cual («Empieza el 2026-13-40») en vez de componer un día inventado.
3. **Se recorre la lista GUARDADA, sin normalizarla entera.** `normalizarHorarioObj` le pone un id aleatorio (`uid()`) a un
   horario sin id, y así dos llamadas seguidas no dirían lo mismo. Un horario sin id sale con `id: null`; una entrada que no
   es un objeto no es un horario (el motor la convertiría en uno vacío y sin columnas, que no aporta ninguna clase).
4. **`hasta` anterior a `desde`**: nunca vigente (como el motor). Antes de `desde` dice «Empieza el…» y después «Terminó
   el…». No se inventa un sexto estado.
5. **«activo: 0»** cuenta como activo, igual que el normalizador (`activo !== false`).
6. **El formato de fecha** es el de JosStyle dentro de una frase, `diaYMes` de `fechasFitness.js` («15 de septiembre»), que
   es una hoja que solo depende de `helpers.js`. Reutilizarla evita una sexta lista de meses (la lección de FIT F42).
7. **Textos**: los de `docs/20` §7.2. La única composición que el diseño no escribe literalmente es «Desde el 15 de
   septiembre» (un horario activo con solo fecha de inicio), con la misma forma que «del … al …» y «Hasta el …». Sin
   activos, el resumen es `''`: no se compone una frase que el diseño no tiene.
8. **Orden de los horarios**: el guardado. No se inventa otro.

## 4. Pruebas

### 4.1 La suite nueva — `scripts/test-estados-horario.mjs`: **139/139**

| Grupo | Qué comprueba |
|---|---|
| 1 · Estados | Los cinco estados con su rótulo, símbolo, grupo, frase y vigencia; los bordes de `desde`/`hasta` (el mismo día, el anterior y el siguiente); desactivado con fechas vigentes; activo y archivado a la vez → archivado; sin `activo` → activo; los catálogos congelados |
| 2 · Datos raros | Horarios que no son objetos (8 casos) → `null`; fechas que no existen (11 casos, incluido el 29 de febrero de un año no bisiesto) → `null`; `desde`/`hasta` vacíos, nulos o con otra forma (8 casos) → sin fecha; «2026-13-40» con la regla del motor; `hasta` < `desde`; estados sin lista (8 casos) → vacío; entradas que no son horarios; horario sin id → `null`, no aleatorio |
| 3 · Fechas | El archivo no llama a `new Date()`, `Date.now()` ni `todayISO()`; los dos cambios de hora de 2026 y el cambio de año no mueven ningún estado |
| 4 · Una sola fuente | 🚨 Un banco de 11 horarios con una clase cada día, **día a día durante 730 días** (2026 y 2027): `horariosQueCuentan` da **exactamente** los horarios con clases en `resolverDia` (730/730), y estado «activo» ⇔ `horarioVigente` en **8 030/8 030** casos. Un día libre vacía el día sin cambiar qué horarios cuentan |
| 5 · Grupos | Los tres grupos en su orden y con sus títulos; el desactivado **sí sale**; recuentos, total y «N activos» / «1 activo» / `''`; nadie en dos grupos; determinista; **control**: `misHorarios()` de E3 F5 no enseña el desactivado (no se toca ni se borra); ningún texto dice «activo: false», «columna», «choque», «conflicto», «IA» ni «Ponerlo igualmente» |
| 6 · Acciones | Cada estado contra `docs/20` §7.3 menos lo excluido; «solo ver» en las versiones del archivado; nada de papelera, restaurar, exportar, «Ver solo este» ni borradores; «Eliminar» destructivo y permanente, y es la única destructiva; sin repetidas; estados raros (incluidos `toString`, `__proto__` y `constructor`) → `null`; catálogos congelados |
| 7 · No escribe | Con el estado congelado en profundidad nada intenta escribir y lo guardado sigue idéntico; determinista; solo importa `./horario`, `./helpers` y `./fechasFitness`; no nombra nada que guarde ni la red; `fechasFitness.js` sigue siendo una hoja; App.jsx, HorarioView.jsx y misHorarios.js no la usan |

**En cuatro zonas horarias** (`Europe/Madrid`, `UTC`, `America/Los_Angeles`, `Pacific/Kiritimati`): 139/139 en las cuatro.

### 4.2 Mutaciones (aplicadas una a una y deshechas; el archivo quedó con su suma original)

| # | Mutación | Rojas |
|---|---|---|
| M1 | Sin la regla de `desde` | 10 |
| M2 | Mirar `activo` sin mirar `archivado` | 5 |
| M3 | Un desactivado también en Activos | 7 |
| M4 | Una acción «Restaurar» de papelera | 4 |
| M5 | Una vigencia propia en vez de `horarioVigente` | 12 |
| M6 | No validar la fecha consultada | 11 |
| M7 | Id aleatorio para un horario sin id | 1 |
| M8 | Normalizar la lista entera | 5 |

### 4.3 Suites de Horario que ya existían (ejecutadas aparte, sin cambios)

`test-mis-horarios` 52 · `test-horario` 131 · `test-horario-estructura` 121 · `test-horario-editor` 133 ·
`test-horario-datos` 124 · `test-hoy` 83 · `test-historial-versiones` 137 · `test-escritor-horario` 168 ·
`test-horarios-entrega-a` 509 · `test-solapamientos-horario` 42 — **todas sin un fallo**.

### 4.4 `bash scripts/verificar.sh`

**No está en verde. La verificación NO está completa.** La pasada entera (2026-11-28 23:14 → 2026-11-29 00:15 UTC) terminó
con `exit=1` y **1 comprobación fallida** de unas 290 líneas de resultado:

| Bloque | Resultado |
|---|---|
| 1 · Compilación | ✓ `vite build` (2 893 módulos) · ✓ `api/ask-ai.js` |
| 2 · Pruebas de Node | ✓ todas las que se ejecutan, **incluida la nueva: «Estados de Mis horarios (Horarios F3 · paso 1) — 139 comprobaciones»** |
| 2 · Suites contra PostgREST local | ⏭ **Omitidas** (historial, guardia, escritor de `horarioTop`, operación protegida, su cliente, R3, R4, R5 y la instalación conjunta): falta el binario de **PostgREST** en este entorno (`HV_PGRST_URL` sin definir). Postgres 16 sí está |
| 3 · Reglas invariantes | ✓ todas menos una |
| 3 · `test-app-real` (Chromium) | ✗ **«LA APLICACIÓN NO ARRANCA O NO GUARDA»**, por 7 comprobaciones del Motion System (abajo) |

**Las 7 que fallan** son todas de capas: en anchos de iPhone la capa sale de tipo `modal` cuando se espera `hoja`
(`capaSegunAncho` de `responsiveMotion.js`, corte a 640 px):

- MS F6 ×3: el ＋ de Hoy como hoja; su entrada desde el borde; la hoja de Fitness en el iPhone.
- MS F15 ×3: la matriz de 11 contextos (fallan los 4 de iPhone); el testigo de la hoja a los 95 ms; de horizontal a vertical.
- MS F19 ×1: girar tres veces con la hoja abierta.

**No las causa este encargo. Lo prueba lo siguiente:** con una copia limpia de la base (`git archive 908801c`, sin ninguno de
los cambios de este paso ni los documentales), `test-app-real` da **los mismos 7 fallos, idénticos, de 759** (752 ✓). Además,
este paso no toca ningún archivo que cargue la aplicación (la capa no la importa nadie: lo comprueba su suite). La causa
no está determinada. La hipótesis es el entorno (Chromium 1243 / Playwright 1.62.1 de este contenedor), porque la pasada del
2026-11-22 en otro laboratorio dio 0 fallos. No se ha corregido porque queda fuera del encargo. **Que esté explicado no lo pone
en verde.**

**Para cerrar la verificación faltan:** (1) los 7 fallos de capas del recorrido, que se resuelven o se descartan en un entorno
donde la base dé verde; (2) las suites de PostgREST, que necesitan el binario de PostgREST en el laboratorio.

## 5. Lo que no se ha hecho y lo que no cubren las pruebas

- **Nada visible**: la capa no la usa ninguna pantalla. La Fase 3 sigue abierta (una fase está hecha cuando se ve y se usa).
- **R1**: nada de esto toca Supabase, la sincronización ni el iPhone; no hay pantalla que mirar.
- Sigue pendiente de Josué (no afecta a este paso): la comprobación calculada al activar (C-92), D6 y D7, y si la Fase 3 se
  cierra sin papelera.
- El hallazgo de §3.2 (fechas imposibles en `desde`/`hasta`) queda anotado aquí; no se ha corregido.

## 6. Siguiente

Nada sin autorización. El siguiente del orden (Paso 0-bis §5) sería el **paso 2, la comprobación calculada de
coincidencias**, que espera tu confirmación de la lectura de C-92.
