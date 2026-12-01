# Horarios · Fase 3 · Paso 0-bis — Decisiones de Josué, D6/D7, la rama y el orden actualizado

> Continuación del Paso 0 (`docs/claude/horarios-fase3-paso0-auditoria-2026-11-28.md`, **que se conserva sin cambios**).
> Sin código, SQL, Supabase, Vercel, commits, push, PR, merge ni cambio de rama. Fecha: 2026-11-28 · Commit `908801c`.
>
> **Documentación tocada en este paso** (solo para registrar las decisiones, como pide el encargo):
> - `docs/03`: entrada nueva **C-92**, al final (las cinco decisiones y adónde va cada uno de los tres aplazados).
> - `docs/19` y `docs/20`: una nota 🔎 en la cabecera, junto a la de C-91, que remite a C-92 (no se cambia nada anterior).
> - `docs/claude/11_horarios.md`: una línea en §3.
> - `docs/17` **no se toca**: es el texto de Josué y no autoriza cambios por sí mismo.

---

## 1. Las decisiones aprobadas (2026-11-28) y lo que cambian

| # | Decisión | Qué cambia respecto del Paso 0 |
|---|---|---|
| 1 | Versiones manuales en la Fase 3, con escritura protegida y pruebas propias | Se resuelve D-F3-1 para las versiones. Usan el historial ya protegido (`historialVersiones.js`, DEP-31) |
| 2 | Papelera de horarios aplazada hasta E1-P | Sale del orden de la Fase 3. «Eliminar» sigue como hoy (permanente y lo dice) |
| 3 | Recuperar una versión = operación protegida + copia automática `restauracion` antes | Se resuelve D-F3-2. Sin borrador: no depende de la entrega B |
| 4 | Los horarios nuevos nacen desactivados | Se resuelve D-F3-3. **Consecuencia**: el editor actual solo deja editar horarios **activos** (`horarios = horariosActivos(estado)`, `HorarioView.jsx`). Antes de crear desactivados hay que poder **editar y activar un desactivado**, o se crearían horarios que no se pueden rellenar (lo prohíbe B2 de C-91) |
| 5 | `vista`, `choques` y categorías, fuera de la Fase 3 | Se resuelve D-F3-6. Su destino, en C-92 y en §2 |

---

## 2. Adónde va cada uno de los tres aplazados (registrado en `docs/03` C-92)

Solo lo que tiene fundamento escrito; lo demás figura como **pendiente**, sin inventarlo.

| Pieza | Con fundamento | Pendiente de decidir |
|---|---|---|
| **`vista`** | Campo → **entrega B** (`docs/19` §12.3 y §2.3). «⋯ → Días» → **Fase 4** (editor del borrador, `docs/20` §11.2; B2) | «⋯ → Vista» de la agenda (rango a mano). En la Fase 3 el rango **se calcula** y nunca esconde nada |
| **`choques`** | Registro y marcado al migrar → **entrega B** (`docs/19` §12.4; `docs/17` C4: «Fases 2 y 7»). «Resolver» → borrador (B) + editor nuevo (**Fase 4**). Importación sin forzar → **Fase 5**; Asistente → **Fase 6** (`docs/19` §5.4) | La pantalla de revisión con «Mantener así»; el reparto de «el choque único y el bloqueo» (`docs/18` §15); la coincidencia nueva al editar; cuándo se quita «Ponerlo igualmente» del editor actual |
| **Categorías** | Campos → **entrega B** (`docs/19` §12.3, §2.2, §2.4). Elegirla en la hoja de la actividad → **Fase 4** («edición avanzada», `docs/20` §11.2; B2) | Crear, editar y borrar categorías (sin pantalla ni fase); la paleta a `tokens.js` (`docs/19` §2.6, pendiente desde C-91); la categoría en el detalle de actividad (sin clasificar en C-91) |

### ⚠️ Una tensión que necesita tu confirmación

El **Anexo §4 de `docs/17`** (decisión cerrada) exige *«comprobar también los conflictos antes de activar un horario»*, y
con la decisión 4 **todo horario nuevo tiene que pasar por «Activar»**. Si «choques fuera de la Fase 3» incluyera también
esa comprobación, la Fase 3 activaría horarios sin comprobar nada, contra el Anexo.

**Lectura que respeta las dos partes (propuesta, anotada en C-92):** lo que sale de la Fase 3 es el **campo** `choques`
(el registro guardado) y sus pantallas de revisión; una **comprobación calculada y sin guardar nada**, con las reglas que
ya existen, sí bloquea **al activar** y **al recuperar del archivo**, con su frase y una salida, sin «Ponerlo igualmente».
No se construye ese paso hasta que la confirmes.

---

## 3. D6 y D7

**Búsqueda** (2026-11-28): `git grep` en las seis referencias disponibles (`main`, `claude/horarios-rediseno`,
`claude/horarios-fase3-compacto`, `claude/horarios-fase3-audit-my8pb2`, local y remota), mensajes de los commits, `CHANGELOG`,
`HANDOFF`, `docs/`, `supabase/` y los scripts del bloque 1.

| Hallazgo | Qué es |
|---|---|
| `docs/19` §18.20: «D6 y D7 quedan definidas, sin construir» | **La única mención** de las D6/D7 del bloque 1. Sin contenido |
| `docs/03` C-91, `docs/claude/11_horarios.md`, `CLAUDE.md`, `CHANGELOG` (cierre del 2026-11-22) | Repiten que están abiertas y sin contenido en el repositorio |
| Commit `df57fba` (bloque 1), su entrada del CHANGELOG (v3.164.3) y su HANDOFF | Nombran **D1 b, D2, D3 y D5**. Ni D4, ni D6, ni D7 |
| «D6»/«D7» en `docs/15_asistentes/ESPECIFICACION_CHATBOTS.md` y en el CHANGELOG de los asistentes | **Otra serie**: la corrección de la auditoría de los chatbots (2026-10-24) |
| «D1 · … · D7» en `especificaciones/ORIGINAL_ENTREGA3_PULIDO_Y_MODULOS.txt` | **Otra serie**: la Entrega 3 |
| «D1…D5» de E1 (`docs/19` §18.14) | **Otra serie**: las decisiones de E1 (2026-11-16) |
| El CHANGELOG del bloque 1 dice «No construye … ni el bloque 2» | Hay un **bloque 2** del que tampoco hay contenido |

⚠️ El clon de esta sesión es **superficial** (61 commits): no se puede descartar que el texto estuviera en un commit
antiguo fuera de este historial, aunque lo lógico es que se decidiera en la conversación del bloque 1 (2026-11-18) y no
llegara al repositorio.

**¿Afectan a la Fase 3?** **No se puede saber sin su texto.** Por el contexto (la serie del bloque 1 trata de la protección
y de la publicación: red de rescate, C-84 y E1-L, orden de instalación, plazo antes de migrar), lo más probable es que
toquen la **publicación** o el **bloque 2**, no las pantallas; pero eso es una hipótesis, no un hecho. **Ninguna pieza del
orden de abajo se apoya en ellas**, y nada de la Fase 3 se publica sin tu autorización, así que **no bloquean empezar**.
Antes de **publicar** algo de esta línea hay que conocerlas.

**Qué necesito de ti**: el texto de D6 y D7 (y, si existe, de la D4 y del bloque 2), o que me digas que no tocan la Fase 3.

---

## 4. La rama: por qué estoy en `claude/horarios-fase3-audit-my8pb2`

**Por qué**: el entorno de Claude Code en la web crea, al abrir cada sesión, **una rama de trabajo propia**
(`claude/<tema>-<sufijo>`) y le da al agente la instrucción de desarrollar y subir **solo** ahí salvo permiso expreso. Esta
sesión recibió `claude/horarios-fase3-audit-my8pb2`, creada desde la punta de `claude/horarios-fase3-compacto` y ya
presente en el remoto con **el mismo commit** (`908801c`). No la elegí yo ni la elegiste tú: la pone el entorno.

**Estado ahora**: las dos ramas apuntan a `908801c`. En el árbol de trabajo hay, **sin commit**: los dos informes
(`docs/claude/horarios-fase3-paso0-…` y este) y los cambios de C-92 en `docs/03`, `docs/19`, `docs/20` y
`docs/claude/11_horarios.md`.

**Cómo garantizar que lo próximo vaya a la rama autorizada** — elige una:

| Opción | Qué haría | A favor | En contra |
|---|---|---|---|
| **A (recomendada)** | Con tu «autorizo trabajar y subir en `claude/horarios-fase3-compacto`»: `git switch claude/horarios-fase3-compacto` (mismo commit: los cambios sin commit pasan tal cual, no se pierde nada) y desde ahí todo; el push, **solo ahí** y solo cuando lo autorices | Es la rama que nombraste; nada que fusionar después | Necesita tu permiso expreso para subir a una rama que no es la de la sesión |
| B | Seguir en `claude/horarios-fase3-audit-my8pb2` y, al final, llevar `compacto` hasta ella (avance rápido) con tu autorización | No cambia nada ahora | Dos ramas con el mismo trabajo; un paso más al final |

**En cualquier caso**, cada encargo empezará con estas comprobaciones, y si alguna no coincide me paro y te lo digo:
1. `git branch --show-current` es la rama autorizada.
2. `git rev-parse HEAD` es el commit esperado (el último que hayas visto).
3. `git fetch origin <rama>` y la rama local no va por detrás ni ha divergido del remoto.
4. `git status` solo enseña lo que el encargo esperaba.

Y en una **sesión nueva** el entorno volverá a crear otra rama `claude/…`: conviene que el encargo diga cuál es la
autorizada y si se puede cambiar a ella.

---

## 5. Orden de implementación actualizado

Un paso por encargo, cada uno con tu autorización; ninguno publica.

| Paso | Contenido | Por qué aquí | Decisión pendiente |
|---|---|---|---|
| **1** | **Capa de lectura de Mis horarios** (§6) | Todo lo demás la usa; no cambia datos ni pantallas | — |
| **2** | **Comprobación calculada de coincidencias** (pura, sin guardar nada), para activar y recuperar del archivo | La exige el Anexo §4 al activar, y con la decisión 4 se activa siempre | **Tu confirmación** (§2) |
| **3** | **Navegación y Mis horarios**: segunda línea de `APPS_ORGANIZACION` (D2-07), pantalla con los grupos (Activos, Desactivados, Archivados), y «Editar» que abre el **editor actual**, también sobre un horario **desactivado** | Sin esto, un horario que nace desactivado no se podría rellenar (B2) | — |
| **4** | **Estados**: Activar (con el paso 2), Desactivar, Archivar, Recuperar → desactivado, Duplicar → desactivada con «desde cuándo», Cambiar nombre y fechas | Campos de la v1, por el escritor protegido | Activar depende del paso 2 |
| **5** | **Crear un horario**: primer paso corto (nombre + plantillas, también las propias) → nace **desactivado** → editor actual → «Activar» cuando esté listo | Necesita 3 y 4 | — |
| **6** | **Versiones manuales**: «Guardar una versión» (captura lo confirmado), «Versiones anteriores», Ver (solo lectura), renombrar y eliminar **solo las manuales**, estados del historial (incompleto, formato futuro, sin resolver, sin confirmar) | Decisión 1. Mis horarios ya existe para colgarla del `⋯`. Fija el formato del contenido v1 para la B | — |
| **7** | **Recuperar una versión**: copia `restauracion` antes (si falla o no se puede comprobar, no se hace nada) → hoja de resumen y confirmación → operación protegida sobre `horarioTop` | Decisión 3. Necesita 6 | — |
| **8** | **Agenda Día**: línea de tiempo proporcional, chapa (más de un activo), «Ahora / Después», `▸ Para hoy`, `⋯` con lo que había en Hoy | La principal en el móvil; reorganiza sin perder nada | — |
| **9** | **Agenda Semana**: escritorio proporcional y móvil vertical con mapa, «Próximos 7 días», «Ver solo este»; **rango calculado** (sin `⋯ → Vista`) | Necesita 8 | — |
| **10** | **Cierre de lo construido**: quitar lo duplicado de la pantalla antigua, «Semanas A/B» oculta (TP-5) con su configuración intacta, barridos de texto, recorrido completo, `verificar.sh` | Solo cuando todo se ve y se usa | Si la Fase 3 **se cierra sin papelera** o espera a E1-P |

**Fuera de este orden** (decisiones 2 y 5): la papelera de horarios (tras E1-P), `vista`, el registro de `choques` y las
categorías (C-92).

**Cambios respecto del Paso 0**: las versiones y recuperar suben (pasos 6–7) porque ya no esperan a nada; la papelera sale;
el paso 3 añade «editar un desactivado» por la decisión 4; el paso 2 queda condicionado a tu confirmación; la semana pierde
`⋯ → Vista`.

---

## 6. Primer encargo: sigue siendo la capa de lectura de Mis horarios

**Confirmado.** Las decisiones no lo cambian; solo ajustan dos detalles (las acciones no incluyen nada de la papelera, y
«Eliminar» se describe como hoy).

### 6.1 Qué entra

Un archivo nuevo de funciones **puras** en `src/lib/` (nombre propuesto `estadosHorario.js`; comprobado el 2026-11-28 que
no existe ni él ni ninguno de estos nombres en `src/`, `scripts/` ni `docs/`, salvo en los documentos de diseño):

1. **`estadoDeHorario(horario, fecha)`** → `{ id, rotulo, frase, desde?, hasta? }` con `id` ∈ `activo`,
   `activo_no_vigente`, `activo_caducado`, `desactivado`, `archivado` (`docs/19` §2.3, `docs/20` §7.2). Solo lee `activo`,
   `archivado`, `desde` y `hasta`; **no añade un campo `estado`**. `archivado` manda sobre `activo` (un horario con los dos a
   `true` es archivado, que es como lo trata hoy `horarioVigente`).
2. **`horariosQueCuentan(estado, fecha)`**: los horarios que entran en la agenda esa fecha, con **la misma regla** que usa
   `resolverDia` (`horarioVigente`). `resolverDia` **no se toca**.
3. **`gruposDeMisHorarios(estado, fecha)`**: Activos (con los no vigentes y los caducados, con su frase), **Desactivados**
   (que hoy no salen en ningún sitio) y Archivados, cada uno con su recuento, y la línea de resumen del hub («2 activos»).
4. **`accionesDeEstado(estadoId)`**: la acción principal y las del `⋯` de `docs/20` §7.3, **solo las que existen o se
   aprobaron** (Editar, Activar, Desactivar, Archivar, Recuperar, Duplicar, Cambiar nombre y fechas, Guardar una versión,
   Versiones anteriores, y **Eliminar tal como es hoy**: permanente, destructiva y con su confirmación, la de
   `impactoEliminarHorario`). **Sin** nada de la papelera (decisión 2: ni «se ha movido a Eliminados» ni Restaurar), **sin** «Exportar» (Fase 4, D-H7) y **sin** «Ver solo
   este» hasta que exista. Son datos: ninguna se ejecuta aquí.

### 6.2 Qué no entra

Ni pantallas, ni `App.jsx`, ni `HorarioView.jsx`, ni `misHorarios.js` (lo usan la pantalla actual y sus pruebas), ni
escrituras, ni campos nuevos, ni SQL, ni dependencias.

### 6.3 Pruebas (suite nueva `scripts/test-estados-horario.mjs`, con su línea en `verificar.sh`)

| Grupo | Comprobaciones |
|---|---|
| **Estados** | Activo sin fechas; activo dentro de `desde`–`hasta`; **no vigente** (fecha < `desde`) con la fecha en la frase; **caducado** (fecha > `hasta`); el primer y el último día de la vigencia cuentan como activos; desactivado (`activo: false`, `archivado: false`); archivado; `activo` y `archivado` a la vez → archivado; un horario sin `activo` (lo guardado antiguo) → activo, como el normalizador |
| **Datos raros** | `desde`/`hasta` vacíos, mal escritos (`'2026-13-40'`, `'ayer'`) o `null` se tratan como sin fecha (igual que `fechaValida`); `hasta` < `desde`; horario `null`, `{}`, un número o una lista → `null` sin lanzar; `fecha` inválida → `null` (no se inventa hoy); **`null` no es cero** |
| **Fechas en local** | Las comparaciones son de texto `AAAA-MM-DD`: un cambio de hora (último domingo de marzo y de octubre) no mueve ningún estado; ninguna función llama a `new Date()` por su cuenta (la fecha llega como parámetro) |
| **Una sola fuente** | En un banco de casos (varios horarios, fechas, vigencias, uno desactivado y uno archivado), `horariosQueCuentan(e, f)` da **exactamente** los horarios cuyos eventos devuelve `resolverDia(e, f)`, y `estadoDeHorario(h, f).id === 'activo'` ⇔ `horarioVigente(h, f)` |
| **Grupos** | Cada horario sale en **un solo** grupo; la suma de los recuentos es el número de horarios; un desactivado aparece en Desactivados (control: con `misHorarios()` de hoy no aparece en ninguno, y esa prueba **no se borra**); orden estable; los textos sin «`activo: false`», «columna», «choque» ni «IA» |
| **Acciones** | Para cada estado, la principal y el `⋯` coinciden con `docs/20` §7.3 menos lo excluido; **ninguna** acción de papelera, exportar ni «Ver solo este»; Archivado no ofrece Editar ni Desactivar; Desactivado ofrece Activar como principal |
| **No escribe** | Las funciones no mutan su entrada (objeto congelado en profundidad antes de llamar) y devuelven lo mismo dos veces seguidas; el archivo no importa `supabase.js`, `sincronizacion.js`, `escritorHorario.js` ni nada que guarde |
| **Mutaciones** (aplicadas y deshechas a mano, como en los bloques anteriores) | Quitar la regla de `desde` → rojo en «no vigente»; usar `activo` sin mirar `archivado` → rojo; contar un horario en dos grupos → rojo; añadir una acción de papelera → rojo |

Además, las de siempre: `verificar.sh` entero en verde (incluidas las suites de Horario, Inicio, Fitness y Sueño, sin
cambios, y `test-motion-f20` en SEALED). Lo que esta suite **no** cubre: nada visible todavía (R1 no aplica: no hay pantalla).

### 6.4 Cierre del encargo

`verificar.sh` en verde en el laboratorio, con el entorno preparado (`npm ci`; este contenedor no tiene `node_modules`).
Commit y push **solo con tu autorización** y **en la rama que autorices** (§4). No completa ninguna pieza visible: la Fase 3
sigue abierta.

---

## 7. Lo que necesito de ti

1. **La rama**: A (cambiar a `claude/horarios-fase3-compacto` y subir solo ahí) o B (seguir en la de la sesión). §4.
2. **La comprobación al activar**: ¿confirmas la lectura de §2 (calculada, sin guardar, bloquea al activar y al recuperar
   del archivo)? Sin ella, el paso 4 no puede activar.
3. **D6 y D7** (y la D4 y el bloque 2, si existen): su texto, o que no tocan la Fase 3. §3.
4. **El cierre de la Fase 3 sin papelera**: ¿se cierra sin ella (la papelera pasa a después de E1-P, fuera de la Fase 3) o la
   Fase 3 espera a E1-P? No hace falta decidirlo ya: solo condiciona el paso 10.
5. **Commit de la documentación**: los dos informes y C-92 están **sin commit** y solo existen en este contenedor.

El primer encargo (§6) **no necesita** ninguna de estas respuestas salvo la 1 (dónde se guarda) para cerrarlo.
