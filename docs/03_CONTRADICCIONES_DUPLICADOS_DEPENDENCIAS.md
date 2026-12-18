# JosStyle — CONTRADICCIONES, DUPLICADOS Y DEPENDENCIAS

> Resultado del cruce sistemático de `HANDOFF.md` × `CHANGELOG.md` ×
> `ESPECIFICACION_AJUSTES_ENTREGA1.md` × el código real.
>
> **Leer antes de tocar Ajustes, Seguridad, Calendario, IA o el Dashboard.**
>
> **Actualizado en v1.23.0 (bloque R0):** resueltas **C-01, C-02, C-05, C-06, C-11, C-12 y C-20**;
> **C-22** parcialmente (falta la revisión periódica). El texto de cada una se conserva tal cual
> para que quede constancia del problema y de cómo se resolvió — no se borra, se marca.

---

## PARTE A — CONTRADICCIONES (28)

Formato: **qué choca con qué** → **cuál gana y por qué** → **qué hay que hacer**.
Severidad: 🔴 rompe algo hoy · 🟠 engaña a quien lea la documentación · 🟡 tensión de diseño asumida
· ⚪ histórico ya resuelto, se anota para que nadie lo reabra.

---

### ✅ C-01 — RESUELTA (v1.23.0) — La densidad de interfaz decía que funcionaba y no funcionaba

- `src/tokens.js:137` afirma: *"densidad: 'estandar' — **Fase A7: ya tiene efecto visual real
  (ver index.css)**"*.
- `src/index.css` **no tiene ni una regla `data-densidad`** (verificado por `grep`).
- `src/views/SettingsView.jsx:726` le dice al usuario: *"Se guarda tu preferencia, pero cambiar de
  verdad el espaciado de cada pantalla es trabajo pendiente — **hoy las tres densidades se ven
  igual**"*.
- El apartado **91** de la especificación la exige real (Compacta / Estándar / Cómoda).

**Gana la UI y el `grep`: la densidad NO tiene efecto.** El comentario del código es falso — se
escribió anticipando una implementación que nunca llegó.

**Acción (R0.3):** corregir el comentario de `tokens.js` **ya**, e implementar la densidad de verdad
en R6.1. Que un comentario del código mienta es peor que la función faltante: la próxima IA se fiará
de él y dará el apartado 91 por cerrado.

---

### ✅ C-02 — RESUELTA (v1.23.0) — Fase A7 construida sin registrar

- El código la cita **6 veces**: `tokens.js:58` (alto contraste), `:137` (densidad), `:141`
  (`altoContraste`), `:150` y `:158` (paletas predefinidas), y `GestionTemas.jsx:10`.
- `HANDOFF.md` §0bis lista **solo A1–A6** y declara *"con esta fase se cierra el bloque Ajustes
  completo (A1-A6)"*.
- `CHANGELOG.md` tiene un encabezado por cada fase A1–A6. **No hay ninguno de A7.**

**Gana el código: A7 existe.** Aportó, como mínimo: `altoContraste` +
`CONTRASTE_ALTO_OSCURO`/`CONTRASTE_ALTO_CLARO` (apartado 43, Accesibilidad), las 7 paletas
predefinidas originales (apartado 86) y un intento de densidad (apartado 91) que no llegó a
funcionar.

**Acción (R0.4):** documentar A7 retroactivamente en ambos archivos. Sin esto, cualquier auditoría
futura de "qué apartados de Ajustes están cubiertos" dará un resultado equivocado en dos apartados.

---

### 🔴 C-03 — El orden fijo de 14 categorías de Ajustes contra la limpieza de v1.22.0

- El **apartado 4** define un orden de **14 categorías** y dice literalmente: *"No se permite
  reordenar estas categorías automáticamente"*. Incluye **Inteligencia Artificial** (posición 6) y
  **Funciones experimentales** (posición 13).
- v1.22.0 las **retiró las dos** de `useCategorias()` — la IA porque AXION es una iniciativa aparte
  sin sitio en esa fase, y Experimental porque nunca llegó a tener contenido.
- Hoy `SettingsView.jsx` tiene **12 categorías**.

**Gana v1.22.0 a corto plazo** — la regla nº 45 ("no mostrar controles ni categorías que no hacen
nada") es más fuerte que el orden fijo cuando la categoría estaría vacía. Pero **el orden fijo sigue
vigente**: cuando AXION exista, la categoría "Inteligencia Artificial" debe reaparecer **en la
posición 6**, no al final. Lo mismo con Experimental el día que haya una función experimental real.

**Acción:** ninguna ahora. Anotado como precondición de **R10**. El orden actual ya respeta las
posiciones relativas, así que reinsertar es trivial.

---

### ✅ C-11 — RESUELTA (v1.23.0) — El modelo de IA configurado estaba obsoleto

`api/ask-ai.js:47` → `model: 'claude-sonnet-4-6'`.

Ese identificador no corresponde a ningún modelo vigente. En cuanto Josué active
`ANTHROPIC_API_KEY` en Vercel, **las 13 secciones con `AIPanel`, el buscador universal, el panel de
sugerencias, el escaneo de comida por foto y el análisis de vídeo fallarán todos** con un error de
modelo desconocido — y el síntoma que verá Josué será "la IA no funciona", sin pista de la causa.

Ha pasado desapercibido precisamente porque la clave **nunca se ha activado**: hoy la función
devuelve `503` "IA no configurada" antes de llegar a llamar a Anthropic.

**Acción (R0.1, prioridad máxima entre las baratas):** actualizar a un identificador de modelo
actual antes de que Josué active la clave. Es una línea. Considerar además leerlo de una variable de
entorno (`ANTHROPIC_MODEL`) para que un cambio futuro no requiera tocar código.

---

### ✅ C-12 — RESUELTA (v1.23.0) — La "Puntuación de hoy" no era de hoy

`DashboardView.jsx:248-252`:

```js
let score = 30;
if (ultimoSueno) score += 25;                                   // ultimoSueno = sueno[sueno.length-1]
if (habilidadesActivas > 0 || futbol.length > 0) score += 25;   // "alguna habilidad con nivel > 0, alguna vez"
if (economia.movimientos.length > 0) score += 20;               // "hay algún movimiento, alguna vez"
```

Ninguna de las tres condiciones mira la fecha de hoy. `ultimoSueno` es el **último registro
existente**, no el de anoche. El resultado: en cuanto Josué haya registrado un sueño, tenga una
habilidad con nivel > 0 y un movimiento en Economía, **la puntuación se queda en 100 para siempre**,
mientras la etiqueta debajo dice *"Puntuación de hoy — orientativa, mejora según registres más
datos"*.

Se cruza con dos cosas más:
- El TODO de `HANDOFF.md` §18: *"Revisar si la 'puntuación diaria' del Dashboard debería basarse en
  el día calendario real (heredado)"* — abierto desde la Fase 1.
- La Fase 20 del Prompt Maestro pedía un **"sistema de puntuación diaria (ese punto intermedio entre
  informativo y juego)"** que nunca se construyó (ver **C-22**).

**Acción (R0.2 / R4.1):** rehacer el cálculo sobre el día calendario real. 🔒 Sin puntos
acumulables, niveles ni monedas — mismo espíritu "no sobregamificar" que rige Bienestar y Logros.

---

### ✅ C-20 — RESUELTA (v1.23.0) — `HANDOFF.md` se contradecía a sí mismo

Es la contradicción con más impacto práctico, porque `HANDOFF.md` es **el documento que Josué pasa
de una conversación a otra**.

Los **banners `> ✅ ACTUALIZACIÓN`** de las líneas 5–59 están al día (llegan hasta v1.22.0). Pero las
**secciones numeradas** se quedaron congeladas:

| Sección | Qué dice | Realidad |
|---|---|---|
| §3 "Arquitectura actual" | *"(Fase 21, CERRADA — v1.0.0)"*; describe `PRIMARY_NAV` + hoja "Más" | La navegación es de 5 áreas desde N1 (v1.7.0); `PRIMARY_NAV` **ya no existe** |
| §3 | `personalizacion` = `{ orden, ocultos, iconos, pinExtra, favoritas }` | Faltan `modo` y `dashboardOcultos`; `pinExtra` es vestigial |
| §5 "Estructura de carpetas" | *"package.json (v0.21.0)"*, *"public/manifest.json (faltan los iconos)"* | v1.22.0; los iconos existen desde v1.0.1. Faltan 8 archivos de `lib/` y 5 vistas creados después |
| §8 "Funcionalidades implementadas" | Encabezada *"Nuevas en esta fase (Fase 19)"* | Han pasado 15 versiones |
| §9 "Funcionalidades pendientes" | *"Todo lo demás: Personalización total, Funciones transversales, Pulido final"* | Las tres están construidas |
| §10 "Estado exacto de cada fase" | Fase 20 ⏳ Pendiente, Fase 21 ⏳ Pendiente | Ambas cerradas |
| §13 "Dependencias" | *"package.json en v0.21.0"* | v1.22.0 |
| §15 "Archivos importantes" | *"Nuevos/modificados en la Fase 20"* | Congelado ahí |

**Gana lo más reciente siempre** (banners > secciones numeradas > `CHANGELOG` antiguo).

**Acción (R0.5):** sanear esas ocho secciones. Riesgo cero, valor alto — hoy una IA que lea
`HANDOFF.md` de arriba abajo y se quede con las secciones numeradas creerá que la Fase 20 está
pendiente y que la navegación es la vieja.

---

### ✅ C-05 — RESUELTA (v1.23.0) — `personalizacion.pinExtra` vestigial

- La Seguridad Centralizada (v1.18.0) migró todo a `seguridad.protectedAreas` y **abandonó**
  `pinExtra`; `PersonalizationView` lee y escribe `protectedAreas`.
- Pero `DEFAULT_PERSONALIZACION` **sigue incluyendo `pinExtra: []`** (`tokens.js:426`).
- Y `HANDOFF.md` §3, §6 y §17 siguen describiendo `pinExtra` como el mecanismo vigente:
  *"`renderTab()` envuelve el resultado en `PinGate` si `tab === 'relacion'` o si
  `personalizacion.pinExtra` incluye la pestaña activa"*.

**Gana el código de v1.18.0.** `pinExtra` solo se lee **una vez**, durante la migración, y las
banderas `migradoAreas`/`migradoAcciones` impiden que vuelva a aplicarse.

**Acción (R0.6):** dejar el campo (borrarlo rompería la migración de un usuario que aún no la haya
corrido) pero **marcarlo explícitamente como vestigial** en `tokens.js`, y corregir las tres
menciones de `HANDOFF.md`.

---

### ✅ C-06 — RESUELTA (v1.23.0) — "Josué no usa Face ID — solo PIN"

`HANDOFF.md` §11 sigue diciéndolo. Está **derogado dos veces**:
1. Josué confirmó explícitamente que **sí quiere biometría** (documentado en §0bis y en el
   CHANGELOG "Decisiones de Josué sobre la Entrega 1").
2. La **Fase A5 la construyó** (`biometria.js`, WebAuthn).

§17 ya marca la regla antigua como derogada, pero §11 no se actualizó.

**Acción:** corregir §11 en R0.5.

---

### 🟠 C-04 — Las fechas de Relación en el Calendario: excluidas y luego incluidas

- **Fase 2 del Calendario (v1.16.0)** decidió, con un aviso ⚠️ destacado: *"las fechas importantes
  de Relación quedan fuera a propósito, por privacidad"*, porque el Calendario no pide PIN.
- **v1.22.0 lo revirtió**: ahora se incluyen, pero **condicionadas** a que Relación esté desbloqueada
  en la sesión (`estaDesbloqueado('area:relacion')`) o a que no haya ningún PIN configurado.

**Gana v1.22.0.** No es un cambio de criterio de privacidad, es que apareció la pieza que faltaba: la
Seguridad Centralizada (v1.18.0) trajo el concepto de "desbloqueado en esta sesión", que permite
**condicionar** en vez de **excluir**. La solución no inventa un segundo sistema de permisos, reutiliza
la misma comprobación que ya protege la pestaña.

**Acción:** ninguna, pero **no reabrir**: si una IA futura lee el CHANGELOG de v1.16.0 aislado, creerá
que integrar Relación es una regresión de privacidad. Con la condición de desbloqueo, **no lo es**.

---

### 🟠 C-15 — Hábitos y Rutinas en el Calendario: prometidos y nunca entregados

- El **prompt del Calendario los pide explícitamente** como fuentes derivadas.
- La **Fase 2** los excluyó con un motivo válido: un hábito guarda `historial: { fecha: true }` —
  marcas de cuándo **se hizo**, no de cuándo **toca** — y una rutina no tiene fecha en absoluto.
  Integrarlos exigía un motor de recurrencia real, *"que es trabajo explícito de la Fase 3"*.
- La **Fase 3 construyó el motor** (`expandirRecurrentes`)... y **no volvió a Hábitos ni Rutinas.**

**Nadie gana: es una promesa abierta.** El bloqueo técnico que justificó el aplazamiento ya no
existe, pero sigue faltando **el modelo de periodicidad** en el propio hábito/rutina ("este hábito
toca a diario", "esta rutina toca los lunes").

**Acción (R2.1):** primero añadir periodicidad al modelo de hábitos/rutinas, después conectarlos a
`eventosDerivados()`. Es la pieza que más se acerca a "cerrar el Calendario de verdad".

---

### 🟡 C-07 — "Mínimo scroll en pantallas principales" vs. "Hoy como Centro de Control"

- La especificación de **Optimización móvil** (v1.19.0) exigía que las pantallas principales se
  sintieran compactas, con el mínimo scroll posible.
- La especificación del **Dashboard Centro de Control** (v1.20.0) pidió 3 niveles de información,
  6 mini-accesos, acciones rápidas y métricas favoritas — **más contenido**, y por tanto más scroll.

**Tensión asumida y reconocida por la propia especificación nueva** (su apartado 20: *"si hay
demasiados módulos, prioriza, permite personalización, usa una sección Más"*). Se mitigó con
rejillas compactas y mini-accesos de un renglón, y se dejó `dashboardOcultos` como vía de escape.

**Acción:** **R3.1 (editor de `dashboardOcultos`) es la resolución real de esta tensión**, no un
extra. Es lo que le da a Josué la herramienta para recortar "Hoy" a lo que de verdad usa.

---

### 🟡 C-17 — El sistema de deshacer no cubre Ajustes

- El **apartado 26** exige que cualquier modificación reversible ofrezca "Deshacer" durante unos
  segundos, **con prioridad sobre los diálogos de confirmación**, citando como ejemplos exactos
  *"restablecer un color, ocultar un módulo, cambiar una configuración visual"*.
- La app tiene un deshacer de **10 pasos**, pero **solo para datos** (`snapshotAndSave`). Toda la
  configuración se guarda directo, sin deshacer, y ocultar un módulo usa **confirmación inline** —
  exactamente lo que el apartado 26 dice que hay que evitar.

**Gana el apartado 26 como objetivo, la implementación actual como estado.** El patrón de guardado
directo para configuración (regla nº 22) es correcto y no hay que tocarlo: un deshacer de Ajustes
sería un mecanismo **aparte**, de tipo toast con ventana corta, no meter la configuración en el
histórico de 10 pasos.

**Acción:** R3.11.

---

### 🟡 C-16 — Un único `AI_SYSTEM` vs. la personalidad configurable de AXION

`AIPanel` usa un system prompt único para toda la app, y hay una regla explícita de no cambiarlo
globalmente (las restricciones van dentro de `buildPrompt()`). AXION exige personalidad, nivel de
asistencia, contexto y permisos **por módulo** (apartados 203–330), más memoria y perfiles.

**No es un conflicto hoy** — es un conflicto que aparecerá **el día que se diseñe AXION**. Anotado
como restricción de entrada para esa conversación: cualquier diseño de AXION tiene que decidir si
sustituye el `AI_SYSTEM` único o lo envuelve, **sin romper la firma `buildPrompt()`** de las 13
vistas (regla nº 9).

---

### 🟡 C-18 — "Sin botones Guardar" — alcance del apartado 7

El apartado 7 dice: *"No existen botones 'Guardar', 'Aceptar' o 'Aplicar'"*. Los módulos de datos
(Sueño, Nutrición, Salud...) **sí tienen** botones de añadir/guardar en sus formularios de alta.

**No es una contradicción real: el apartado 7 pertenece a la especificación del módulo Ajustes**, no
de toda la app. Un formulario de alta de un registro no es un ajuste.

**Acción:** ninguna. Anotado para que una IA futura **no vaya a quitar los botones de alta de los
módulos** creyendo que cumple la especificación.

---

### 🟡 C-13 — Recurrencia sin edición de ocurrencia individual

La Fase 3 del Calendario avisa en el propio editor de que guardar cambia toda la serie. El prompt de
la Fase 3 es una lista abierta (*"incluirá potencialmente..."*) sin criterio de finalización, así que
esto es un **hueco declarado**, no un incumplimiento.

**Acción:** R2.4.

---

### 🟡 C-22 — PARCIALMENTE RESUELTA (v1.23.0) — La Fase 20 se cerró sin dos de sus cinco piezas

El Prompt Maestro pedía cinco cosas para la Fase 20. Se entregaron tres:

| Pedido | Estado |
|---|---|
| Centro de logros y mapa de vida | ✅ |
| **Revisión automática semanal/mensual/anual** | ❌ **nunca construida** |
| **Sistema de puntuación diaria** | ✅ **construido en v1.23.0** |
| Motor de automatizaciones empezando por 2-3 fijas | ✅ (3 fijas; el "motor" no existe, pero el texto decía "empezando por") |
| Plantillas y modos viaje/vacaciones/exámenes | ✅ |

Sin embargo, `HANDOFF.md` §11 afirma: *"Fase 20 ya construida **completa**"*, y el CHANGELOG titula
su sección *"Fase 20 — Funciones transversales avanzadas (**completa**)"*.

**Gana el Prompt Maestro: la Fase 20 no está completa.**

**Acción:** R4.1 y R4.2, y corregir la afirmación de "completa" en R0.5.

---

### ⚪ C-08 — Modo oscuro único vs. claro + oscuro + automático

La Fase 1 estableció "solo modo oscuro". La Entrega 1 (apartado 82) exige los tres modos, y Josué lo
**confirmó explícitamente**. La Fase A3 lo construyó.
**Resuelto. No reabrir.** `HANDOFF.md` §2 ya está corregido.

### ⚪ C-09 — "No implementar biometría"

Regla antigua de §17, **derogada** por decisión explícita de Josué y ya construida en A5.
**No volver a bloquear una petición de biometría citándola.**

### ⚪ C-10 — Replit vs. Vercel

`CHANGELOG.md` menciona Replit **7 veces** como entorno de Josué y describe un "atasco exponiendo el
puerto". Josué confirmó que **no usa Replit**; despliega vía **Vercel**.
**El problema nunca fue real para su flujo. No investigarlo, no mencionarlo como pendiente.** Las
menciones se conservan solo como historia.

### ⚪ C-14 — "Fase 22 en adelante"

La nota de procedencia de `ESPECIFICACION_AJUSTES_ENTREGA1.md` remite a *"el plan de fases propuesto
(Fase 22 en adelante)"*. El plan real las llamó **A1–A6** precisamente para no mezclarlas con la
numeración 1–21. Referencia cruzada obsoleta, sin impacto.

### ⚪ C-19 — Datos fósiles en `HANDOFF.md` §5 y §13

`package.json (v0.21.0)` y *"faltan los iconos"*. Absorbido por **C-20**.

---

### ✅ C-21 — Cuatro nombres para el mismo proyecto · **RESUELTA por Josué**

El proyecto llegó a acumular cinco nombres: **JC Fitness** (como lo llamaba él), **JC Lifestyle** y
**JC STYLE** (en las especificaciones de la Entrega 2), **JosStyle** (repositorio de GitHub) y
**Sistema Operativo Personal de Josué** / `sistema-personal-josue` (documentación y `package.json`).
Para rematarlo, la interfaz no usaba ninguno de los cinco: se presentaba como *"Mi Sistema Personal"*.

**Decisión de Josué (D2-08 en `docs/06`):** el nombre oficial y definitivo es **JosStyle**. Los demás
quedan como referencias históricas. Se usa en la interfaz, la documentación y el desarrollo, *salvo
que una especificación concreta indique expresamente otro nombre*.

**Qué se renombró** (v1.27.0):

| Sitio | Antes | Ahora |
|---|---|---|
| Pantalla de acceso (`Auth.jsx`) | Mi Sistema Personal | **JosStyle** |
| `<title>` de `index.html` | Mi Sistema Personal | **JosStyle** |
| Nombre en la pantalla de inicio de iOS | Mi Sistema | **JosStyle** |
| `manifest.json` (`name`, `short_name`) | Mi Sistema Personal / Sistema | **JosStyle** |
| `package.json` (`name`) | `sistema-personal-josue` | `josstyle` |

**Qué NO se ha tocado, y por qué:**

- **El nombre del proyecto en Vercel y la URL de despliegue.** Cambiarlos cambia la dirección con la
  que Josué entra a la app y puede dejar fuera de servicio la PWA que ya tiene instalada. Es una
  acción suya en el panel de Vercel, no del código.
- **El nombre del repositorio.** Ya es `JosStyle`; no hace falta tocarlo.
- **`start_url` del manifiesto.** Sigue siendo `/`: cambiarlo desvincularía la app instalada de sus
  datos guardados en el navegador.
- **Las citas literales dentro de `especificaciones/`.** Es la especificación original de Josué y es
  intocable (regla 47); allí siguen apareciendo "JC Fitness" y "JC Lifestyle" tal cual él los
  escribió.
- **El histórico de `CHANGELOG.md`.** Es historia, no documentación viva.

**Efecto visible para Josué:** la próxima vez que abra la app en el navegador verá "JosStyle" en la
pantalla de acceso y en la pestaña. **El icono que ya tiene en la pantalla de inicio del iPhone
seguirá con el nombre viejo** hasta que lo borre y lo vuelva a añadir — iOS no renombra los accesos
directos ya creados. No pierde ningún dato al hacerlo.

---

### 🟡 C-23 — RESUELTA A MEDIAS (v1.54.0) — En `ESPECIFICACION_SONIDO_Y_RACHAS.md` los títulos de fase no coinciden con su contenido

**Encontrada al empezar el bloque SR (v1.48.0).** D2-01 ya decidió lo importante —Sonido y Rachas
son **dos módulos independientes**, 5 fases y 4— pero eso no dice **qué texto pertenece a cada
fase de cada módulo**, y el archivo está intercalado de una forma que no se puede resolver leyendo:

| Línea | Título que se lee | Contenido que sigue de verdad |
|---|---|---|
| 529 | `FASE 1 — BASE DEL SISTEMA` | Rachas Fase 1 (motor: reglas, historial, idempotencia). **Coherente.** |
| 1002 | *(fin del bloque anterior)* | `Esta es la FASE 1 — ARQUITECTURA Y LÓGICA DEL SISTEMA DE RACHAS` — lo confirma |
| 1008 | `FASE 5 — PRODUCCIÓN…` | Sonido Fase 5, **pegado justo detrás** de la Fase 1 de Rachas |
| **4837** | **`FASE 1 — ARQUITECTURA + MOTOR GLOBAL DE AUDIO`** | **`PROMPT PARA CLAUDE — FASE 4 · Sistema de Rachas: interfaz…`** ← el título dice Sonido F1 y debajo hay Rachas F4 |

`docs/07` ya avisaba de esto ("la checklist las fusiona porque no hay forma automática de separarlas
con certeza"), y se ve en su propia lista: bajo el encabezado *SR · Fase 1/5+4 — Arquitectura +
motor global de audio* hay 27 apartados del **motor de rachas** seguidos de 40 de la **interfaz de
rachas**, y **ni uno solo de audio**.

**Lo que sí está claro y por eso se ha construido:** el texto de las líneas 529-1000 es, sin
ambigüedad, **Rachas Fase 1** — lo dice su propio cierre. Es una fase completa, cerrada y que no
depende de resolver nada de esto. Se ha implementado como **RA · Fase 1/4** (v1.48.0).

**Lo que está detenido hasta que Josué conteste** (regla 49: para la fase afectada, no la sesión):

1. **¿Dónde está el texto real de la Fase 1 del Sistema de Sonido** (arquitectura y motor global de
   audio)? En el archivo no aparece: donde debería estar hay una fase de Rachas.
2. **¿En qué orden van los dos módulos?** ¿Las 4 fases de Rachas primero y luego las 5 de Sonido, o
   alternándose? Sonido F3 ("eventos, feedback y recompensas sonoras") **necesita** el motor de
   rachas, así que Rachas parece ir antes, pero eso es deducción mía, no una decisión suya.

**✅ Contestado por Josué (v1.54.0).** Pasó el texto que faltaba de la Fase 1 del Sonido —el que la
especificación no contenía— así que las dos preguntas quedan resueltas: el texto existe, y el orden
ya no importa porque Rachas está entero (4/4). **SO F1 está construida.**

**⏸ Lo que sigue pendiente, y no es una contradicción sino un límite real:** el módulo de Sonido necesita
**archivos de audio** que no existen en el proyecto. El propio Josué lo escribió dentro de la
especificación: *"esto lo voy a hacer cuando la web ya tenga todos los botones activos y todo, no te
lo voy a dar aún"*. Sin los sonidos, un motor de audio sería un control decorativo — justo lo que
prohíbe la regla 8.

---

### ✅ C-25 — ¿Higiene y Cuidado corporal son UN módulo o DOS? · **RESUELTA por Josué (v2.7.0)**

**Estuvo bloqueando EH F18, F19 y F22 desde v1.67.0.** La Fase 2 los pone como **dos** módulos del
catálogo; las Fases 18 y 19 los tratan como **uno solo** llamado *"Cuerpo e higiene"*. Las dos
lecturas rompían un prompt suyo y cambiaban lo que ve en pantalla, así que se aplicó la **regla 49**:
se anotó, se siguió por lo que no dependía de ella (F20, F21, F23-F43) y se le preguntó.

**Josué preguntó *"dime en qué se diferencian aseo y cuidado corporal"*, y al contestarle se le
pusieron las tres preguntas. Sus respuestas:**

| | Pregunta | Respuesta de Josué |
|---|---|---|
| 1 | ¿Dos apartados separados o uno solo? | **Dos apartados separados**, como en la Fase 2 |
| 2 | *Cuidado de manos* y *Cuidado de pies*: ¿aquí o la Fase 22? | **Son la Fase 22.** Aquí solo se encienden |
| 3 | ¿*Higiene* o *Aseo*? | **Higiene**, como estaba |

**Lo que eso significa en código:**

- `MODULOS_EH` **no cambia**: `higiene` y `cuerpo` siguen siendo dos líneas, con sus dos
  interruptores. No se retira nada del catálogo, y el apartado 17 de la F18 —*"puede quitar 🚿
  Higiene diaria sin quitar 🧴 Cuidado corporal"*— se cumple **literalmente**.
- Las **siete casillas** del apartado 1 de la F18 se reparten entre los dos:

| Casilla | Módulo | Dónde se configura |
|---|---|---|
| Higiene diaria · Desodorante | `higiene` | F18/F19 |
| Cuidado de manos · Cuidado de pies | `higiene` | **F22** (aquí solo el interruptor) |
| Cuidado corporal · Cuidado específico · Seguimiento | `cuerpo` | F18/F19 |

- La F22 vive **dentro de `higiene`**, que es exactamente el *"🧼 Cuidado personal"* de su apartado 1
  — el módulo se llama *Higiene* y su icono ya era 🧼.

**⚠️ Y de paso se cerró un solape interno de la propia F18** que no estaba anotado: su apartado 1
lista *Desodorante*, *Cuidado de manos* y *Cuidado de pies* como casillas sueltas, pero su
apartado 3 las mete **dentro de "Higiene diaria"**. Con dos módulos y el reparto de arriba, las
cuatro son partes de `higiene` y el solape desaparece sin tener que elegir.

---

### 🟡 C-24 — "106 fases" no cuadra con el desglose por módulos · **detectada en v1.67.0, no bloquea nada**

**Encontrada al abrir el bloque EH.** Toda la documentación llama a la Entrega 2 *"las 106 fases"*,
pero el desglose por módulos de `docs/07` suma **110**:

| EH | HT | FO | SR | ME | BI | AR | **Suma** |
|---|---|---|---|---|---|---|---|
| 65 | 12 | 12 | 5+4 | 4 | 4 | 4 | **110** |

El 106 viene de `docs/06_ENTREGA2_ANALISIS.md` (línea 26, tabla TOTAL) y de ahí se copió a todos los
demás documentos. La diferencia son cuatro fases de **Estilo de Hombre**, y ahí el desglose tiene
razón: las fases de EH están numeradas ***"x/65"* dentro de la propia especificación de Josué**, y
`docs/07` contiene **65 encabezados `#### EH · Fase n/65`**, del 1/65 al 65/65, ninguno inventado.

**Por qué no la he resuelto por mi cuenta:**

- **No cambia el trabajo.** El número de fases que hay que construir es el que dice el desglose, y
  ese ya se está siguiendo: EH F1 se ha construido como *"1/65"*, no como *"1/61"*.
- **Cambiar el rótulo tocaría siete documentos** (`00`, `02`, `03`, `05`, `06`, `07`, `CLAUDE.md`,
  `HANDOFF.md`) y rompería las referencias cruzadas de todos ellos por una cifra de portada.
- **Es contabilidad, no una contradicción de especificación**, así que la regla 49 no obliga a
  detener ninguna fase. Se anota, se sigue, y se le pregunta.

**⏸ Lo que se le pregunta a Josué:** ¿se corrige el rótulo a **110 fases** en todos los documentos,
o se deja "106" como nombre histórico de la entrega —igual que *JC Fitness*— sabiendo que el
desglose real son 110?

**Mientras tanto:** los recuentos de avance se escriben con las dos cifras a la vista (*"44 de las
106"* con la nota de C-24 al lado), y el progreso por bloque —**EH 1/65**— es el que no miente.

---

### C-31 — 🔓 RESUELTA (DIST F1, v3.77.0) · Productividad no se puede repartir entre Vida y Gestión

**Dónde:** su encargo de la reorganización de áreas (2026-09-12), puntos 1 y 2.

**Qué dice.** Pide dos listas que se solapan:

- **Vida** = Objetivos, Diario, Biblioteca, Rachas, **Hábitos**
- **Gestión** = **Tareas**, Calendario, Horario, **Rutinas**, Economía, **Metas/planificación**

**El problema.** *Objetivos, Hábitos, Tareas, Rutinas y Metas no son módulos*: son **cinco de las
seis mini-apps de Productividad**, que es **una sola pantalla** construida entre la E3 F23 y la
E3 F29. Repartirlas entre dos áreas exigiría **partir ese lanzador**, y eso es exactamente lo que su
propio encargo prohíbe dos párrafos más abajo: *"No quiero rediseñar Jos Style desde cero. No
eliminar funcionalidades. No crear módulos duplicados."*

⚠️ Y él ya lo sospechaba, porque escribió: *"Revisa cómo están implementados actualmente y
mantenlos funcionales. No crees módulos duplicados."* Esto es el resultado de esa revisión.

**Lo que se ha hecho mientras tanto (NAV F1, v3.69.0):** todo lo demás de su encargo, que **no
depende de esto**. Calendario y Horario están en Gestión, el resto de Vida está como él lo quiere, y
**Productividad se queda entera en Vida**, que es donde estaba: no se parte, no se duplica y no se
mueve a medias.

**⏸ Lo que se le pregunta a Josué**, con las tres salidas reales:

1. **Productividad entera a Gestión.** Es donde caen 4 de sus 6 mini-apps (Tareas, Rutinas, Metas,
   Pomodoro). Objetivos y Hábitos se abrirían desde Gestión. Un cambio de una línea.
2. **Productividad se queda entera en Vida** (lo que hay ahora). Tareas y Rutinas se abren desde
   Vida.
3. **Partir el lanzador de verdad**: convertir las seis mini-apps en módulos independientes y
   repartirlas. Es una fase grande, deshace la E3 F23 y hay que decirlo: **no es reorganizar, es
   rediseñar**.

**No bloquea nada** (regla 49): se anota, se sigue con el resto y se le pregunta al cerrar el turno.

---

🔓 **RESUELTA POR JOSUÉ (2026-09-13, encargo «DISTRIBUCIÓN DE TODO» → DIST F1).** No eligió ninguna
de las tres salidas que se le ofrecían: dio **una cuarta, mejor**, y lo hizo con precisión.

> *"Organización — Crear este módulo como agrupador de: Tareas, Calendario, Horario. […] **Tareas
> debe quedar dentro de Organización, no dentro de Productividad**."*

> *"Productividad debe quedar preparada para contener funcionalidades como: Hábitos, Rachas,
> Objetivos, Pomodoro, y otras herramientas relacionadas con productividad. **No elimines las
> funcionalidades existentes; reorganízalas**."*

**Por qué funciona y las tres salidas de arriba no:** el problema era que repartir las mini-apps
exigía partir el lanzador. Él saca **una sola** —Tareas— y la mete en un **agrupador nuevo**
(Organización), que es una pantalla más, no un trozo del lanzador. Productividad conserva las otras
cinco **y gana Rachas**, así que sigue siendo seis y **no se parte nada**.

⚠️ **Y no había que adivinarlo.** Si en NAV F1 se hubiera elegido por él —mover Productividad entera
a Gestión, que era la opción 1 y parecía la más razonable— hoy habría que deshacerlo: Josué la quería
en Vida. La regla 49 hizo su trabajo.

**Qué se construyó:** `src/lib/agrupadores.js` declara Mente y Organización; `TareasTab` se
**exporta** desde `ProductivityView` y la pinta Organización —no se ha reescrito—; y Rachas entra en
`MINI_APPS_PR` con su `RachasView` de siempre. Ni un dato se movió.

---

### C-32 — 🔓 RESUELTA POR JOSUÉ (2026-10-17) · El zoom al tocar un campo, y el pellizco bloqueado

🔓 **Contestada por él, con la prueba hecha en su iPhone:** *"lo del zoom he hecho la prueba y va de
locos"*. Es el caso **«si no»** de abajo: al tocar un campo **no se le acerca la pantalla**, así que
**se deja como está** —campos a 14 px y el `viewport` sin tocar— y queda anotado que en su iPhone no
ocurre. ⚠️ No se reabre sin que él reporte un zoom. Lo de abajo se queda escrito como historia.

**Son dos cosas enganchadas, y por eso no se ha tocado ninguna: arreglar una sin la otra empeora
algo.** Salió al barrer el código buscando lo que Safari hace distinto (SF F1).

1. **`TextInput` usa `text-sm`, o sea 14 px.** En Safari de iOS, enfocar un campo con la letra por
   debajo de 16 px **hace zoom a la página**: tocas para escribir y toda la pantalla se te acerca,
   y hay que pellizcar para volver. Es de los detalles que más molestan en un móvil.
2. **`index.html` lleva `maximum-scale=1` en el `viewport`.** Eso es justamente lo que se pone para
   evitar ese zoom… y de paso **intenta bloquear el pellizco para ampliar**, que es un problema de
   accesibilidad — y este proyecto tiene un revisor de accesibilidad desde EH F42. ⚠️ Además,
   **Safari moderno lo ignora en parte**, así que puede que no esté ni evitando el zoom.

**Por qué no se decide solo:** subir todos los campos a 16 px es el arreglo estándar y el que quita
la causa de raíz, pero **cambia el aspecto de todos los formularios de la aplicación**, y eso no
entra en ninguna fase que él haya pedido. Quitar el `maximum-scale` sin subir la letra reintroduce
el zoom del que se quería escapar.

**La pregunta, en una línea:** *¿al tocar un campo de texto se te hace zoom a la pantalla?*

- **Si sí** → se sube la letra de los campos a 16 px y se quita `maximum-scale=1`. Queda mejor y más
  accesible, con formularios algo más grandes.
- **Si no** → se deja como está, y se anota que en su iPhone no ocurre.

⚠️ **Y esto no se puede comprobar desde aquí**: el recorrido corre en Chromium, que no hace ese zoom.
Es R1 puro.

🔓 **La FIT F38 (v3.120.0) cayó encima —sus apartados 8, 9, 26 y 27— y no hizo falta tocarla.** Los
campos que más se usan con el dedo, los del **entrenamiento en vivo**, **ya van a 16 px** (el
recorrido lo mide) y no hacen zoom; lo que añadió la fase son las props de teclado (sin
autocorrector ni autocompletado y con la tecla de Intro que toca), que no cambian el aspecto. Subir
el resto de formularios sigue siendo **su** decisión, y está declarado en `NO_EN_FIT38`.

---

### C-33 — 🔓 RESUELTA POR JOSUÉ (FIT F1, v3.83.0) · Los diez rangos de Fitness contra D2-02

**La Entrega 4 fija *"Rangos: 10 niveles"* como decisión de producto (apartado 22 de la FIT F1), y
D2-02 —decisión cerrada de Josué— dice que no hay niveles fuera de Sonido y Rachas:** *"Nada de
puntos, niveles ni monedas en Bienestar. XP y niveles solo dentro de Sonido/Rachas, sin salir de
ahí."* Fitness vive en Bienestar.

**No se ha parado la fase, y ésta es la lectura con la que se ha construido**, escrita para que él
pueda desmontarla en una línea si no le convence:

Lo que D2-02 prohíbe es **gamificar la aplicación**: puntos por usarla, monedas, niveles que suben
por abrir pantallas. Un rango de Fitness no es eso, es **una medida de lo que hace su cuerpo**,
como los estándares de fuerza que usa cualquier gimnasio:

- **no se gana usando la aplicación**, sino registrando ejercicios reales;
- **no se canjea por nada** y **no desbloquea nada**;
- **no existe hasta que hay datos**: sin ejercicios clasificados el rango es `null` y la pantalla
  dice «Sin Rango», que es lo que pide el propio enunciado;
- **ni XP, ni monedas, ni recompensas, ni premios**: hay una comprobación en `test-fitness.mjs` que
  barre todos los textos que ve Josué buscando esas palabras;
- y los diez se llaman por **lo que miden** —Iniciación, Intermedio, Avanzado, Élite—, nunca
  «Nivel 4»: hay otra comprobación para eso.

🔓 **Y LA CONTESTÓ ÉL EL MISMO DÍA (2026-09-13):** *"Tienes permiso para eso que me has preguntado.
Siempre: no me preguntes, porque si no paras el flujo."* Los diez rangos se quedan como están, con
esta lectura, y **D2-02 sigue en pie para todo lo demás**: lo que él ha autorizado es el rango como
medida física, no gamificar Bienestar.

⚠️ **Y hay una segunda cosa dicha ahí, que vale para todas las fases que quedan:** no se para a
preguntar. Una contradicción se **anota con la lectura elegida y su motivo** —como ésta— y se sigue;
la regla 49 se cumple dejándolo escrito y contándoselo al cerrar, nunca deteniendo el trabajo.

**Si algún día cambia de opinión**, se cambia `NIVELES_RANGO` en `src/lib/fitness.js` y ya está: es
un catálogo, no una arquitectura.

### C-34 — ✅ RESUELTA AL CONSTRUIR (FIT F25, v3.107.0) · La confianza del rango general

**El apartado 6 de la FIT F25 pide enseñar la confianza del rango global —*"Utilizar la confianza
real del RankEngine. No crear una puntuación de confianza nueva"*— y el apartado 35 dice, en la
misma fase, *"NO modificar el RankEngine"*. Y el rango global no devolvía su confianza**, así que
cumplir el 6 sin tocar el motor era imposible.

**La lectura con la que se ha construido, que respeta las dos:**

Lo que el apartado 35 protege es **el cálculo**: la fórmula de la puntuación, los umbrales de los
diez rangos, el peso de lo estimado frente a lo real. Nada de eso se toca — ni un score cambia, y
las ocho suites de rangos siguen en verde sin editar una sola comprobación. Lo que se ha añadido es
**una agregación** de valores que el motor ya tenía: `confianzaCombinada()` devuelve **la del
eslabón más flojo** entre los grupos que entran en la media, usando el catálogo `CONFIANZA` de la
F15 y sin inventar un cuarto nivel ni un umbral nuevo.

🔁 **Y es exactamente el precedente de la FIT F22**, que sacó `fuenteCombinada()` por el mismo
motivo: `rangoDeGrupo` agregaba puntuaciones y no procedencias, así que el historial de Espalda no
podía decir de dónde venía un cambio. La regla ya se aplicaba dentro de `rangoGlobalEfectivo`; se
escribió una vez y la llamaron los dos.

🐛 **Y por el camino apareció un fallo real, vivo desde la FIT F20.** `base()`, en
`explicacionRangos.js`, lee `r.confianza` para componer el bloque de confianza de la explicación. El
rango de un **ejercicio** la devuelve y el de un **grupo** también, pero el **global** no: así que
`confianzaExplicada(undefined)` daba `null` y **el bloque de confianza del rango general no se ha
enseñado nunca**. No fallaba: callaba — la familia de fallos que este proyecto lleva contando desde
la FIT F7 (*la FORMA de lo que devuelve una función*). Hay dos comprobaciones en
`test-resumen-rangos.mjs` que lo miden, y una tercera que exige que sin rango siga sin enseñarse.

**Si algún día se quiere otra agregación** —la media en vez del mínimo, o ponderar por cobertura—
se cambia `confianzaCombinada` en `src/lib/motorRangos.js` y ya está: son cuatro líneas, y los tres
niveles siguen siendo los de la F15.

### C-35 — ✅ RESUELTA AL CONSTRUIR (FIT F26, v3.108.0) · El PIN de las fotos de progreso

**La FIT F26 dibuja una galería de fotos en Fitness → Progreso y no menciona el PIN en ningún
apartado. Pero las fotos de progreso de Josué están detrás de `fotos_privadas`** desde la fase de
Seguridad Centralizada, porque él lo configuró así. Son **la misma lista** (`saludFotos`), así que
una galería nueva sin protección habría sido una segunda puerta a lo mismo, sin PIN.

**La lectura con la que se ha construido:** el apartado 38 de esa misma fase dice *"No exponer
fotografías públicamente"* y el 21 *"Por defecto: Private"*. Saltarse una protección que el usuario
eligió es exactamente lo contrario de lo que piden, así que la galería de Fitness lleva **la misma**,
leída **del mismo sitio**: `seguridad.protectedActions.includes('fotos_privadas')` y
`estaDesbloqueado('accion:fotos_privadas')`.

🐛 **Y LA PRIMERA IMPLEMENTACIÓN ESTABA MAL — corregida en la FIT F27 (v3.109.0).** La F26 leía
bien la decisión, pero la aplicaba pasando `onAddFoto: null`, así que con el PIN puesto la pestaña
se quedaba en el acceso mudo de la F12 **y no había forma de desbloquearla desde Fitness**. Y
`fotos_privadas` entra en `protectedActions` **en la primera carga de toda cuenta** —lo hace la
migración de Seguridad Centralizada, porque Salud ya protegía esa pestaña siempre—, o sea que la
galería **no se podía abrir nunca**: una pantalla inalcanzable es la regla 8 exacta. La sección del
recorrido llevaba **tres pasadas en rojo** diciéndolo y se achacó dos veces a las bombas de
relojería de otras secciones y una tercera a un `package.json` tocado a media pasada.

**Heredar una protección es heredarla ENTERA: la puerta y su llave.** Fitness recibe ahora las
**mismas cinco props** que `HealthView` —`protegidoFotos`, `pinHash`, `pinSalt`,
`desbloqueadoFotos`, `onDesbloquearFotos`, `onOlvidoPin`— y enseña el **mismo `PinGate`**. Con la
protección quitada se ve la galería; con ella puesta se pide el PIN, no un hueco. El recorrido lo
comprueba **por los dos lados**, que es la comprobación que faltaba.

⚠️ **Y se escribe una vez, no dos.** Un segundo criterio aquí habría sido dos decisiones de
seguridad sobre la misma lista, y el día que una cambiara dirían cosas distintas — que es cómo este
proyecto acabó con la mentira de los sonidos escrita en tres sitios.

**Si algún día quiere la galería de Fitness sin PIN**, la respuesta no es tocar esto: es quitar
`fotos_privadas` de las acciones protegidas en Ajustes, que es donde esa decisión vive.

### C-36 — ✅ RESUELTA AL CONSTRUIR (FIT F29, v3.111.0) · El «nombre histórico» de un ejercicio archivado

**El apartado 28 de la FIT F29 pide que, si un ejercicio se borra del catálogo pero existe en
sesiones guardadas, se conserven *"nombre histórico, resultados y fechas"*. Los resultados y las
fechas están. El nombre histórico NO EXISTE EN NINGUNA PARTE, y es a propósito.**

Lo decidió la **FIT F3**, y está escrito en `crearWorkoutExercise`: una línea guarda `exerciseId`
*"y nada más del ejercicio — ni el nombre, ni los músculos, ni el equipamiento"*, y
`nombreDeLinea()` **le pregunta al catálogo**. Esa decisión es la que hace que renombrar un
ejercicio lo renombre en las veinte rutinas donde esté (AS F1 con las asignaturas, exactamente lo
mismo). Y la **F11** hace `nombre: ej ? ej.nombre : exerciseId`, así que al desaparecer del catálogo
lo único que sobrevive es **el id**.

**La lectura con la que se ha construido, que respeta las dos partes:**

- Lo que ese apartado protege de verdad —*"NO eliminar los datos históricos"*— **se cumple entero**:
  los resultados, las series y las fechas siguen ahí, y el detalle se abre con normalidad. Hay
  comprobaciones que lo miden sobre un ejercicio que no está en el catálogo.
- El nombre **no se inventa**. Guardarlo ahora sería crear la segunda fuente de verdad que la F3
  quitó, y escribirle uno a posteriori sería **reescribir el pasado** (FIT F22, apartado 12).
- Se enseña **su id**, que es el único identificador que sobrevive, con la etiqueta **«Ejercicio
  archivado»** y su frase. Esconderlo dejaría varios archivados indistinguibles entre sí.

⚠️ **Por qué no se arregla guardando el nombre en la sesión.** Se podría —el snapshot de la F7 es
*"la única copia que este proyecto sí debe hacer"*—, pero cambiaría `crearWorkoutExercise`, que es
el modelo que normaliza **cada carga**, y la F3 dejó escrito por qué no lleva nombre. Hacerlo desde
una fase de *lectura* como la F29 sería cambiar cómo se guardan sus entrenamientos por la puerta de
atrás (AS F1, apartado 10). **Si algún día Josué quiere el nombre histórico**, es una fase suya: se
añade a `crearWorkoutExercise`, se normaliza y **solo vale para lo que entrene a partir de ese
día** — lo de antes ya no se puede recuperar.

🔓 **Y la FIT F39 (v3.121.0) lo matiza sin reabrirlo.** Su apartado 21 pide *"mostrar snapshot
histórico si existe"* —y no existe, por lo de arriba— y su apartado 55 prohíbe enseñar *"IDs
técnicos"*, que es justo lo que se enseñaba: «k3j9x2ab» si el ejercicio era uno propio. **La lectura
que respeta las tres cosas**: se sigue sin guardar nombre (C-36 en pie), y lo que se enseña es lo que
se **lee** del id — uno del catálogo es una ranura en español, así que *«dominada-pronada-antigua»*
se lee **«Dominada pronada antigua»** (el ejemplo del propio apartado 21); uno propio lo pone
`uid()`, no dice nada, y es **«Ejercicio no disponible»**. Vive en `nombreSinCatalogo()`
(`ejercicios.js`), y las comprobaciones de la F29 que exigían el id pelado **se dieron la vuelta**.

---

### C-37 — ✅ RESUELTA AL CONSTRUIR (FIT F30, v3.112.0) · El `completedAt` que el apartado 15 pide guardar

**El apartado 15 de la FIT F30 enumera los campos de un objetivo e incluye `completedAt`. La
FIT F14 decidió lo contrario: `fitness.objetivos` guarda SOLO el objetivo, y todo lo demás
—conseguido, porcentaje, valor actual— se deduce de las sesiones con la F11.**

Y no es una decisión suelta: es la misma que tomaron la **F15** con los rangos (*"los rangos se
calculan, no se guardan"*), la **F22** con el historial de rangos, la **F24** con la cola de
clasificación y la **F28** con la línea temporal. Cinco veces en esta entrega.

**La lectura con la que se ha construido, que respeta las dos partes:**

- **La fecha existe y se enseña**: `conseguidoEn` sale de **la sesión que superó el objetivo**, que
  es el dato que lo sostiene. Lo que pide el apartado 15 —saber cuándo se consiguió— se cumple
  entero, y se ve en el detalle y en la microcelebración.
- **No se guarda**, porque una copia **mentiría en cuanto él borrara esa sesión**: el objetivo
  seguiría diciendo «conseguido el 14 de septiembre» sin una sola marca detrás, que es exactamente
  lo que prohíbe el **apartado 17** del mismo enunciado (*"Debe existir evidencia real"*). Los dos
  apartados no pueden cumplirse a la vez con un campo guardado.
- Y de paso resuelve el **apartado 41** sin una línea: *"si se borra una sesión, recalcular"* sale
  gratis cuando no hay nada que invalidar.

⚠️ **Lo que sí se comprueba es que una sesión posterior PEOR no lo descomplete** (apartado 27, con
su ejemplo exacto): sale gratis también, porque `valorActual` devuelve la **mejor marca histórica**
y un máximo no baja al añadir. Está medido en la suite, con el ejemplo del enunciado.

### C-38 — ✅ RESUELTA AL CONSTRUIR (FIT F31, v3.113.0) · «Las mismas convenciones temporales» cuando la convención contaba un día de más

**El apartado 5 de la FIT F31 pide *"utilizar las mismas convenciones temporales del resto de
Fitness"*, y el apartado 8 pide una frase exacta: *"Entrenaste 8 de los últimos 14 días"*. Las dos
cosas no cabían juntas, porque la convención de Fitness contaba N + 1 días**: cada pantalla
calculaba el primer día de un periodo a mano con `addDays(hoy, -p.dias)` —siete veces en seis
archivos: F12, F13, F22, F28 y F29—, y eso es de hoy hacia atrás **ocho** fechas para «7 días».
Reutilizarla tal cual habría escrito *«Entrenaste 15 de los últimos 14 días»* el día que entrenara
todos.

Y había un segundo choque dentro del primero: la F29 dejó escrito que hay *"un solo catálogo de
periodos"*, y el historial de rangos de la **F22 tenía el suyo**, con **90** días para «3 meses» y
**180** para «6 meses», donde el catálogo único dice 91 y 182.

**La lectura con la que se ha construido, que respeta las dos partes:**

- **Una sola convención, y la correcta**: `inicioDePeriodo(dias, hoy)` en `progresoEjercicios.js`
  (el archivo del catálogo único), con hoy como uno de los N. **Las siete llamadas pasan a usarla**,
  así que «las mismas convenciones» se cumple **literalmente**: ya no hay dos.
- **Un solo catálogo**: `PERIODOS_HISTORIAL` es ahora un subconjunto **por ids** de `PERIODOS`.
- ⚠️ **Lo que cambia para Josué, y es poco**: en las gráficas del progreso, el progreso muscular,
  el detalle de un ejercicio y el resumen, **cada periodo empieza un día más tarde** —el día que
  sobraba—. En el historial de rangos «3 meses» **empieza el mismo día que antes** (90 días atrás),
  «6 meses» uno antes (181 en vez de 180, porque ahora vale 182 como en todas partes) y «1 año» uno
  después. Ninguna suite de las cinco fases se puso roja: ninguna comprobación medía el día de más.
- Y la **semana** (apartado 22) empieza el **lunes** porque **ya era así** (`diaDeFecha`, HT F1; la
  F10; RA F1): *"Si Jos Style ya tiene una configuración global: REUTILIZARLA"*.

⚠️ **La F31 destapó otros tres fallos de antes, que no son contradicciones sino fallos, y se
arreglaron donde nacían**: la «última sesión» del bloque de entrenamientos de la F28 era **la más
antigua** (se guardan al final de la lista); una sesión guardada **sin fecha se mudaba a hoy en cada
carga** (la fábrica ponía `todayISO()` y el normalizador la llamaba igual al cargar); y una sesión
**repetida por id contaba dos veces** (nada la quitaba en la puerta de carga). Están en el CHANGELOG
de la v3.113.0, cada uno con su comprobación.

---

### C-39 — ✅ RESUELTA AL CONSTRUIR (FIT F32, v3.114.0) · «El pasado no se reescribe» con un plan activo que solo guarda uno

**El apartado 2 de la FIT F32 pide que la planificación *"se derive de activePlan y su estructura
de días. No crear una segunda planificación independiente"*, y el apartado 22 pide que, al cambiar
de plan, *"las semanas históricas mantengan la información original. No reescribir el pasado"*.
Con lo que había, las dos cosas no cabían juntas**: `fitness.planActivo` (F5) guarda **un** plan y
desde cuándo, así que derivar la semana pasada del plan activo la reescribía con el plan nuevo en
cuanto él cambiara —justo lo que prohíbe el 22—. Y el plan que seguía antes **no se puede derivar
de nada**: es un hecho que pasó.

**La lectura con la que se ha construido, que respeta las dos partes:**

- **Lo planificado se sigue derivando del plan** —del activo desde su activación y, antes, del que
  había entonces—, sin una segunda planificación: ni una semana guardada, ni una sesión creada al
  navegar. Toda la lectura pasa por `semanaDelPlan` (F6), ampliada.
- **Lo único nuevo que se guarda es el tramo que se cierra al cambiar de plan**, en
  `fitness.planesAnteriores`: qué plan, desde y hasta cuándo, y **la estructura de sus días**
  —nombre y si descansaba—. Lo apuntan `usarPlan` y `quitarPlanActivo` (`planes.js`), las dos
  únicas puertas que cambian el plan activo, y tiene su normalizador en la puerta de carga (regla 5).
  Es la copia que este proyecto sí hace de lo que es **historia** (el snapshot de una sesión, F7):
  sin ella, un plan borrado o una plantilla editada cambiarían lo que dice el pasado.
- ⚠️ **Solo la estructura, ni un ejercicio**: lo que hizo de verdad ya lo congela cada sesión. Por
  eso de un día de un plan anterior se enseña su nombre y no se ofrece «Ver entrenamiento» ni
  «Empezar» (está declarado en `NO_EN_FIT32`).
- ⚠️ **Lo que no puede saberse, no se inventa**: antes del primer tramo apuntado —lo guardado antes
  de la F32 no tenía historial de planes— un día es `unknown` («Sin datos del plan»). Entre quitar un
  plan y poner otro sí se sabe: no había plan.

⚠️ **Y la F32 destapó un fallo de la F5 que no es una contradicción, y se arregló donde nacía:
los días de un plan de la biblioteca nacían con un id ALEATORIO en cada carga** (`crearDiaDePlan`
con `uid()`, porque el catálogo es código y no trae ids). Una sesión empezada desde el Push del
PPL guardaba en su `origen` y en su `diaDePlan` un id que al recargar ya no existía, así que el
apartado 19 —relacionar la sesión con su día por `planId + dayId`— no podía cumplirse. Ahora el id
es la ranura del día en la semana (`ppl-estetico-dia-1` es el lunes). Lo guardado antes con un id
aleatorio no se da por «otro entrenamiento»: se dice **«Entrenamiento realizado»**, porque no se
sabe qué día fue.

### C-40 — ✅ RESUELTA AL CONSTRUIR (FIT F33, v3.115.0) · El plan de una serie se congela (F7) y el peso no puede viajar al sustituto (F33)

**La FIT F7 congela lo planificado de cada serie al empezar la sesión** —su comentario lo dice con
todas las letras: *"Lo que decía el plan. No se toca nunca después de crear la sesión"*— **y la
FIT F33 manda conservar al sustituir *"series, repeticiones, descanso, notas"*** (su apartado 11),
**que deja fuera el peso a propósito**. Con el plan congelado entero, el peso de la barra seguía en
`plan.peso` de unas mancuernas, y el «+» de la F9 (su apartado 10) **parte de ese número**: sumar
2,5 kg a unas mancuernas vacías daba 62,5.

**La lectura con la que se ha construido, que respeta las dos partes:**

- **El plan sigue congelado**: las repeticiones y la duración planificadas no se tocan al sustituir.
  Si la medida cambia —un press por un L-sit—, las 10 repeticiones no se leen como 10 segundos,
  porque `textoPlanificado` lee la duración, que está vacía: la serie queda «sin planificar», que es
  la verdad (apartado 12).
- **Lo único que se quita es `plan.peso`**, porque era del otro ejercicio (la F7 ya quitaba el peso
  **registrado** por lo mismo). Lo que decía la plantilla sigue entero en `linea`, así que el
  historial no pierde nada.
- Está declarado en `DECISIONES_FIT33` y medido en `test-sustitucion.mjs` y en el recorrido.

⚠️ **Y dos cosas del mismo apartado que no son contradicciones, dichas para que nadie las reabra:**
el apartado 4 enumera *isométrico, explosivo y skill* entre los patrones y en la línea siguiente
manda *"Si el ejercicio actual ya dispone de un patrón equivalente: REUTILIZARLO"* — ya existían en
`tipos` y `explosivo`, así que son **modalidades**, no patrones nuevos. Y el apartado 3 pide
considerar *"rango de movimiento"*, que el catálogo **no guarda**: se usa lo único que sí sabe (si
el ejercicio es estático) y el límite está escrito en `CRITERIOS_COMPATIBILIDAD`, sin inventar un
recorrido que nadie ha medido (regla 8).

### C-41 — ✅ RESUELTA AL CONSTRUIR (FIT F35, v3.117.0) · Tipos estrictos (apartado 35) en un proyecto sin TypeScript, contra *"no sobreingenierizar"* (apartado 40)

**El apartado 35 pide *"tipos o interfaces claros"* para el `Exercise` —*"si el proyecto usa
TypeScript"*— y el 40 prohíbe *"sobreingenierizar"*.** JosStyle es JavaScript de principio a fin:
migrarlo cambiaría la cadena de compilación de las 70 vistas para ganar lo que ya da el editor.

**La lectura con la que se ha construido, que respeta las dos partes:** los tipos van en **JSDoc**
(`@typedef Exercise` y sus ids en `ejercicios.js`, y `@returns {Exercise}` en la fábrica). El editor
avisa de un campo mal escrito, **la compilación no cambia** y el contrato real lo hace cumplir la
validación de la F35, que es lo que el apartado quería proteger. Declarado en `NO_EN_FIT35`.

⚠️ **Y la C-36 se cierra del todo aquí:** el apartado 37 da el `isArchived` que la F29 no tenía, así
que un ejercicio que se archiva **conserva su nombre** en el historial. Lo que ya no está en el
catálogo sigue siendo «Ejercicio archivado» con su id, como decidió la C-36: inventarle un nombre
seguiría siendo reescribir el pasado.

### C-42 — ⏸ PENDIENTE DE JOSUÉ (FIT F40, v3.122.0) · Dividir el bundle en trozos (apartados 22 y 23) contra una aplicación que se publica en cada fase y se queda abierta en el iPhone

**Los apartados 22 y 23 piden *"cargar determinadas partes de Fitness bajo demanda"* y revisar el
bundle.** Revisado y medido: la aplicación es **un solo archivo de 4,4 MB** (1,18 MB comprimido),
de los que Fitness son unos **670 KB**; lo más pesado **no es Fitness**: el lector de códigos de
barras (`@zxing/library`, 408 KB, Nutrición), el de PDF (`pdfjs-dist`, 323 KB, Biblioteca) y el de
Excel (`xlsx`, 285 KB, la exportación) suman **1 MB** y se descargan aunque no se usen.

**Por qué no se hace en esta fase, sin preguntar y anotado:** partir el bundle funciona con
`import()`, y **Vercel borra los trozos de una versión al publicar la siguiente**. Josué publica en
cada fase y deja la aplicación abierta en su iPhone: la primera vez que abriera una parte partida
después de una publicación, **fallaría al descargarla** hasta recargar. Arreglarlo exige decidir qué
pasa con las versiones viejas —recargar sola, avisar, o el service worker—, que es exactamente la
**DEP-30**, y este proyecto ya perdió meses con una aplicación congelada en una versión vieja. El
apartado 66 lo dice: *"si aparece un problema que requiere una reestructuración arquitectónica: NO
resolverlo improvisando. Documentarlo."*

**Lo que sí queda hecho:** medido (`NO_EN_FIT40`), y lo que cuesta de verdad al abrir Fitness —el
cálculo de Rangos y Progreso, 6,4 s con 1 000 sesiones— arreglado. **Si Josué lo decide**, lo más
rentable es partir esas tres librerías (un `import()` en cada uno de sus tres sitios) con un aviso de
«Hay una versión nueva: recargar» cuando falle la descarga.

### C-43 — ✅ RESUELTA AL CONSTRUIR (FIT F41, v3.123.0) · «Finalizar» en la sesión reciente al volver (apartado 6) contra la F39, que lo dejó solo para la de hace horas

**El apartado 6 de la F41 pide**, al abrir la aplicación con una sesión activa, *"Continuar
entrenamiento · Finalizar · Descartar"*. **La F39 decidió** que la tarjeta de una sesión reciente no
llevara «Finalizar» —*"lo lleva la cabecera"*— y solo lo ofreciera en la que se quedó abierta horas.

**La lectura que respeta las dos:** lo que la F39 protegía era que una sesión olvidada no «durara»
72 horas y que no se decidiera nada solo; eso sigue igual. Pero **al volver a la aplicación no hay
cabecera: hay tarjeta**, y es justo el momento que describe el apartado 6. Así que la reciente también
lleva «Finalizar», que lleva al resumen de la F8 —donde él decide si se guarda—. Manda la fase que
construye esa pantalla ahora. La comprobación de la F39 **se dio la vuelta**, no se borró
(`test-robustez-fitness.mjs`).

### C-44 — ✅ RESUELTA AL CONSTRUIR (FIT F42, v3.124.0) · «Entrenamiento» y «plantilla» (apartado 57) contra los textos literales de fases anteriores que decían «sesión» y «rutina»

**El apartado 57 de la F42 pide** *"utilizar siempre los mismos términos… no alternar
arbitrariamente entre Workout, Sesión, Rutina cuando representan el mismo concepto"*. **Varias fases
anteriores dejaron textos literales de su enunciado** con esas palabras: *"Descartar sesión"* y *"Tu
sesión está en curso"* (F7), *"Se perderán los datos registrados en esta sesión"* (F8), *"Esta acción
eliminará la sesión del historial"* (F10), *"Construye tu primera rutina"* (F4), *"crea tu propia
rutina"* (F6) y *"3 / 4 sesiones planificadas"* (F31).

**La lectura que respeta las dos:** aquellos textos decían lo que había que decir en ese momento, y
la F42 es la fase que revisa el lenguaje de Fitness entero. Se conserva **lo que dice** cada uno y se
cambia **la palabra**: «entrenamiento» para lo que se entrena y queda en el historial (la pestaña, el
historial y «Empezar entrenamiento» ya lo llamaban así) y «plantilla» para lo que él se construye (la
sección ya se llamaba «Tus plantillas»). ⚠️ **Por dentro el dato sigue siendo `sesion`**: es la clave
guardada desde la F7, y un id se renombra por fuera, nunca por dentro (FIT F1). Las comprobaciones que
guardaban el texto viejo **se dieron la vuelta**, no se borraron. Y de paso se cambió un texto que
nadie había pedido: **«Cerrar la sesión»** en Tu Plan, que se leía como salir de la cuenta.

### C-45 — 📝 DOCUMENTADA (FIT F43, v3.125.0) · «Completado» en Tu Plan y «Parcial» en Actividad para el mismo día

**La F32 define** el estado «Completado» de un día como *«el plan tenía entrenamiento ese día y hay
uno guardado»*; **la F31** describe cada sesión como completa o **parcial** según las series que se
marcaron. Un día con un entrenamiento guardado a medias dice, por tanto, «Completado» en Tu Plan y
«Parcial» en Actividad. **Las dos cosas son ciertas**, y juntarlas en una etiqueta («Completado a
medias») sería un estado nuevo de la F32, que el apartado 66 de la F43 no deja añadir
(*"NO añadir: métricas nuevas"*). Queda como **P3** en `BUGS_F43`, con su motivo.

### C-46 — ✅ RESUELTA AL CONSTRUIR (FIT F43, v3.125.0) · «NO avances automáticamente a la Fase 44. ESPERA INSTRUCCIONES»

El apartado 71 de la F43 termina así, como las fases anteriores. **Josué lo dejó dicho el
2026-09-13**: *"no pares de currar… la cosa está en que literal puedas continuar sin que yo te diga
nada"*, y *"no me preguntes, porque si no paras el flujo"*. Manda lo último que ha dicho: se entrega la
F43 con la verificación en verde, se le cuenta al cerrar y se sigue con la F44.

### C-47 — ✅ RESUELTA AL CONSTRUIR (FIT F44, v3.126.0) · Componentes que pidió su fase y no pinta ninguna pantalla

**La F44** pide eliminar el código muerto (apartado 57) y **la F15, la F18, la F30 y la F39** pidieron
crear, por su nombre, piezas «reutilizables posteriormente» —`RankStatus`, `RankProgress`,
`MuscleContribution`, `GoalProgress`, `GoalEmpty`, `GoalCompletion`, `MissingData`— que al final no
pinta ninguna pantalla: lo que se ve lo pintan otros componentes. La lectura que respeta las dos:
**se quedan, pero declaradas** (`COMPONENTES_SIN_PANTALLA`, con lo que se ve en su lugar), y la suite
se pone roja con un componente nuevo en la misma situación. Unirlas con las de pantalla cambiaría el
aspecto que dejó la F42. `VacioFitness` (F1), que no pidió nadie por su nombre y ya no usaba nada, se
retira.

### C-48 — ✅ RESUELTA AL CONSTRUIR (FIT F44, v3.126.0) · «Ejecutar typecheck y lint» en un proyecto sin ninguno de los dos

El apartado 65 de la F44 (y el 41 y el 42 de la F45) piden typecheck y lint. JosStyle es JavaScript
con JSDoc (FIT F35, apartado 35) y no tiene lint; la F45 prohíbe añadir dependencias sin necesidad
(apartado 40). Se pasó ESLint **una vez, fuera del proyecto**, sobre los 84 archivos de Fitness —ni
una regla de hooks rota, 28 imports sin usar que se retiraron— y lo que se queda vigilando en cada
pasada es `importsSinUso`, más el build y las reglas de `test-imports.mjs`. En la lista del release
se dice «no aplica», con su motivo.

### C-49 — ✅ RESUELTA AL CONSTRUIR (FIT F45, v3.127.0) · «Encadenar sin parar» contra «NO continuar con otra fase»

**Josué pidió el 2026-09-13** encadenar las fases sin esperarle (*"no pares de currar… la cosa está en
que literal puedas continuar sin que yo te diga nada"*), y así se leyó el «ESPERA INSTRUCCIONES» de
las fases anteriores (C-46). **El apartado 63 de la F45** dice otra cosa, y no es la misma frase: *"NO
continuar automáticamente con otra fase. No crear una Fase 46. Si posteriormente se quieren añadir
nuevas funcionalidades: deberán tratarse como un nuevo ciclo de desarrollo."* Las dos se respetan a la
vez, porque **no hay una fase siguiente**: la entrega tiene 45. Encadenar se acaba donde se acaba el
documento; inventar una F46 —o seguir «mejorando» Fitness por cuenta propia— sería lo que el apartado
prohíbe. Se entrega la F45 con la verificación en verde, se le cuenta qué se hizo y hasta dónde, y lo
siguiente lo abre él.

### C-50 — ✅ RESUELTA AL CONSTRUIR (v3.129.1) · Cabecera «transparente como un cristal» contra la cabecera fija de la SC F1

**Josué, con un vídeo de su iPhone (2026-10-04):** *"arriba, cuando bajas para abajo, se ve como que
una parte borrosa que es un rectángulo en vez de estar transparente… quiero que sea transparente
totalmente, como un cristal"* — solo en Bienestar, Vida y Gestión, *"sin contar inicio y ajustes"*. Y
**la SC F1 (v3.80.0), también suya:** *"HEADER / CONTROLES SUPERIORES → FIJOS. CONTENIDO / TARJETAS →
SCROLL"*. La banda borrosa era justamente lo que hacía que la cabecera fija no se pisara con las
tarjetas que suben por debajo: quitarle el fondo a secas deja el título escrito encima de una tarjeta
en cuanto hay que desplazar (en un iPhone de 375 × 667, 133 px).

**Lectura que respeta las dos:** la cabecera **sigue fija** y **no pinta nada** —ni fondo ni
desenfoque: se ve su fondo de pantalla, como en Inicio—, y lo que la banda tapaba lo hacen las
tarjetas: cada una se recorta con una máscara **justo en el borde de abajo de la cabecera**, con una
rampa de 12 px (`useFundidoBajoCabecera`, `mascaraBajoCabecera`). En su iPhone (414 × 896) los tres
hubs caben enteros, así que en reposo ninguna tarjeta lleva máscara y no cambia nada más que la franja.

⚠️ **Y la otra mitad de su mensaje no es una contradicción, es un error mío que se deshace:** la
v3.127.1 cortó el rebote de la página (`overscroll-behavior-y: none`) creyendo que era la «placa» de
una captura suya. Era la banda. Con los hubs cabiendo enteros, el rebote era lo único que dejaba
moverlos: *"a mí me gustaba que podías scrollear y bajar y que se escondieran las de abajo… ahora ya
no puedo ni scrollear en las de en medio"*. Vuelve, y `condicionSF` (casilla `con_rebote`) se pone
roja si alguien lo corta otra vez.

### C-51 — ✅ RESUELTA AL CONSTRUIR (Motion System F0, v3.130.0) · El documento del Motion System trae fases repetidas, una F11 que son dos, y un plan de 25 fases contra las 20 que vienen escritas

**Josué, 2026-10-04:** *"Están desordenadas, pero ordenadlas. Y volverás y ejecutarás todas y no pares
hasta acabarlo."* El documento tiene 21 fases (F0–F20) en este orden: F16–F20, F0–F15. Además:

1. **La F2 está dos veces** (líneas 5491 y 6038). La primera se corta a media palabra (*"naveg"*);
   la segunda está entera. **Se construye la segunda.**
2. **Hay dos F11 distintas.** Una, *"Navegación global, back, routing y transiciones de sistema"*
   (12785), se corta en su apartado 41 (*"Si el proyecto"*). La otra, *"Orquestación global,
   coordinación y motion engine avanzado"* (13290), está entera, **copiada otra vez idéntica** (14128,
   comprobado con `diff`), y es a la que encadena la F10 y la que encadena con la F12. **Se construye la
   de orquestación**; lo que pedía el borrador (back, routing, swipe-back, foco al navegar) lo cubren la
   **F2** y la pila de navegación de **NAVO F1**, y la F11 lo repasa al orquestar. Nada se tira.
3. **El apartado 22 de la F0 propone 25 fases** «como mínimo» y dice que el orden se puede cambiar si el
   análisis lo justifica. Las otras veinte fases del mismo documento **son** su plan, escrito por él:
   se construyen esas, en su orden. La F0 aporta qué significa cada una en JosStyle (`ROADMAP_MOTION`).
4. **Cinco temas se pisan entre fases** (navegación F2/F7/F11, microinteracciones F3/F9, física F5/F8,
   listas y datos F4/F10/F17, lenguaje F14/F18). Se reparten por escrito en `SOLAPES_ROADMAP`
   (`src/lib/motionMapa.js`): cada fase hace su parte y no rehace la de la otra.
5. **El apartado 14 de la F0 pide «Premium» y «Ultra»** además de Sin movimiento, Reducido y Normal, y en
   la línea siguiente *"No añadas controles inútiles"*. Se respetan las dos: la arquitectura los admitiría
   (una escala global), pero **no se ofrecen** salvo que la F1 demuestre una diferencia visible que quepa
   en el presupuesto. Y **los cuatro ids que ya se guardan** (`completa`, `reducida`, `minima`,
   `desactivadas`) no se renombran: lo que cambia es que hagan algo de verdad.

### C-52 — ✅ RESUELTA AL CONSTRUIR (Motion System F1, v3.131.0) · Cuatro niveles guardados contra cinco modos pedidos, «reducir» contra «apagar», y un techo de escala que la F0 escribió una sola vez

La F1 (*"Motor de movimiento + tokens + primitivas"*) pide en su apartado 14 cinco modos —OFF, REDUCED,
NORMAL, PREMIUM y ULTRA— y Ajustes guardaba cuatro desde la A7 (`completa`, `reducida`, `minima`,
`desactivadas`), de los que tres no hacían nada (hallazgo `niveles_animacion` de la F0). Cuatro choques,
y la lectura de cada uno:

1. **«Mínima» y REDUCED son lo mismo dicho dos veces.** *"Solo el feedback imprescindible"* (lo que decía
   Ajustes) y *"solo movimiento esencial"* (el enunciado). Ofrecer los dos sería un control que no cambia
   nada visible (regla 8). **Lo guardado como `minima` no se reescribe**: se lee como Reducido
   (`GUARDADOS_ANTIGUOS`), y si él elige otro, se guarda el nuevo. Los ids de siempre siguen siendo los
   de siempre (`desactivadas`, `reducida`, `completa`); solo nacen `premium` y `ultra`.
2. **Premium y Ultra se ofrecen, porque la F1 demuestra la diferencia** que la C-51 puso como condición.
   No son *"más duración"* —el apartado 14 lo prohíbe—: son **más intensidad** (desplazamientos y escalas
   algo más amplios, recortados al presupuesto) y, en Ultra, **profundidad**: el velo de una hoja
   desenfoca lo de detrás. El recorrido de Chromium mide en una pantalla de verdad que el desplazamiento
   de entrada crece de Normal a Premium a Ultra con la misma duración.
3. **«Reducir movimiento» no es «Sin movimiento».** El apartado 15 lo dice literal (*"Reducido no
   significa eliminar toda la animación"*) y hasta hoy el interruptor de Ajustes y el del sistema dejaban
   todo a 0,01 ms. Ahora los dos llevan a **Reducido**: fundidos, sin desplazamientos ni escalas. Solo
   «Sin movimiento» apaga, y la comprobación de la FIT F37 que exigía el 0,01 ms con el sistema reducido
   **se dio la vuelta**: ahora exige que no haya transformación y sí fundido.
4. **El techo de escala de la F0 era uno y tenían que ser dos.** La F0 escribió *"nunca por encima de
   1,03"*, y la llama de una racha late a 1,35 desde la E3 F2. Las dos cosas son ciertas para cosas
   distintas: una **superficie** (tarjeta, hoja, módulo) entra desde 0,95 como poco y crece hasta 1,03
   como mucho; una **marca** pequeña (llama, ✓, estrella) puede latir hasta 1,35, porque mide 16 px y el
   pulso es el mensaje. Los dos topes viven en `TOPES_ESCALA` (`motion.js`) y la regla del presupuesto de
   la F0 los lee de ahí.

Y uno que no es choque, pero se escribe para que no se reabra: **la intensidad no toca ni el escalonado ni
la duración**. Los dos los decide la velocidad (y en Reducido el escalonado desaparece). Así un modo nunca
alarga lo que tarda la aplicación en responder.

### C-53 — ⏸ DECLARADA AL CONSTRUIR (Motion System F2, v3.132.0) · El «back» del sistema contra una aplicación sin rutas, y cinco apartados de la F2 que son de otras fases

La F2 (*"Navegación, transiciones y continuidad espacial"*) pide en su apartado 7 que **el gesto de
volver del sistema y el botón de atrás del navegador** hagan la transición de volver, y en sus apartados
10, 11, 12, 14 y 16 que se animen las ventanas, las hojas, su arrastre, el paso de una tarjeta a su
detalle y los filtros. Choca con dos cosas, y la lectura de cada una:

1. **JosStyle no tiene rutas: navega con una pila de React** (NAVO F1). Sin `history.pushState` no hay
   entradas de historial que retroceder, así que el gesto del sistema **sale de la aplicación** — es el
   mismo hueco que dejó declarado la E3 F22, y lo decide Josué. ⚠️ **Y en su iPhone no existe**: la
   aplicación se instala como `display: standalone`, sin barra de Safari ni botón de atrás. Meterlo
   ahora sería cambiar la navegación de **toda** la aplicación por la puerta de una fase de movimiento,
   y a medias sería peor que no tenerlo. **Lo que sí hace la F2** es que **la barra «← …» de la
   aplicación vuelva de verdad**: desde la izquierda, sin repetir las entradas de la pantalla de antes y
   al scroll donde la dejó.
2. **Cinco apartados son, palabra por palabra, el tema de otra fase del mismo documento**: las ventanas
   y su fondo (10) son la **F6** (capas); las hojas y su arrastre (11 y 12), la **F5** y la **F8**
   (gestos y física); tarjeta → detalle con el elemento compartido (14), la **F7**; los filtros que
   recolocan una lista (16), la **F10**. Construirlos aquí los haría dos veces. Están en `NO_EN_F2`
   (`src/lib/transicionNavegacion.js`) con la fase de cada uno, y **la F2 garantiza lo suyo**: navegar
   con una ventana abierta no la deja atrapada: se monta en `document.body` (regla 3) y se desmonta
   con la pantalla que la abrió, porque cada pantalla es un contenedor con su propia `key`. Lo que sí es de la F2 en el 16 —**las pestañas de dentro de una pantalla**— lo hace
   `CambioDeContenido`.

Y uno que no es choque, pero se escribe para que no se reabra: **el apartado 18 (error durante la
transición) se resolvió con un límite de error por pantalla**. Hasta la F2 solo Fitness tenía uno
(`AreaSegura`, FIT F36); un fallo al pintar cualquier otra pantalla dejaba la aplicación **en blanco**.
Ahora todas van dentro del mismo, con su aviso, «Reintentar» y la barra de abajo funcionando para salir.

### C-54 — ✅ RESUELTA AL CONSTRUIR (Motion System F3, v3.133.0) · «Reducir» contra la escala de Tailwind, el hover de escritorio en una aplicación de iPhone, y cuatro apartados de la F3 que son de otras fases

La F3 (*"Microinteracciones, componentes y feedback"*) pide que cada interacción tenga *"exactamente el
movimiento que necesita"*. Tres choques, y la lectura de cada uno:

1. **La escalera de pulsar (EH F50) es de Tailwind, no del motor**: `active:scale-95` escribe 0,95 a
   pelo, así que **el modo Reducido no la apagaba** —y la C-52 dice *"Reducido: sin desplazamientos ni
   escalas"*—. No se reescriben las 138 clases (la escalera sigue siendo `ESCALAS_AL_TOCAR`, y cuánto
   encoge cada cosa lo decidió su fase): una regla de `index.css` deja la escala en 1 en Reducido y
   **baja la opacidad**, que es lo que ya hacía lo destructivo de Fitness (FIT F37). Pulsar sigue teniendo
   respuesta, sin moverse.
2. **El hover de escritorio** (apartados 6 y 13: *"la card puede elevarse ligeramente"*). JosStyle se usa
   en un iPhone; Tailwind ya solo genera un `hover:` con puntero de verdad (F2), y una tarjeta que se
   eleva al pasar el ratón es, en el único sitio donde habría ratón, una cosa más que se mueve sin decir
   nada (apartado 35). **No se añade**, y el foco de teclado —que sí sirve en un escritorio— se ve ahora
   en toda la aplicación.
3. **Cuatro apartados son, palabra por palabra, el tema de otra fase**: el botón que pasa a «cargando» y
   a «Guardado» (8-10) son **estados**, y `SOLAPES_ROADMAP` los da a la **F9**; añadir, quitar y deshacer
   en una lista sin que salte (17-19), y cerrar un desplegable recolocando el resto (15), son la **F10**
   (el diseño que cambia); arrastrar y reordenar (30-31) son la **F5** y la **F8**, y hoy no hay nada
   arrastrable. Están en `NO_EN_F3` con la fase de cada uno.

Y un error de esta fase que se deja escrito: **la librería se estrenó como `microinteracciones.js`, que ya
era de la EH F50**, y la pisó. Lo cantaron seis suites al no encontrar sus exportaciones; se recuperó de
git y la de la F3 es `microinteraccionesMotion.js`. Es la E3 F9 (`accionesRapidas.js`) otra vez: **antes
de crear un archivo, mirar si ese nombre ya es de alguien.**

### C-55 — ✅ RESUELTA AL CONSTRUIR (Motion System F4, v3.134.0) · Las cifras que el plan de la F0 dio a la F17, las listas que dio a la F10, y un rollback que no existe

La F4 (*"Datos dinámicos, listas, gráficas y estados"*) pide en su apartado 3 *"crear un sistema
reutilizable"* de transiciones numéricas, y el plan de la F0 (`SOLAPES_ROADMAP`, hallazgo
`cifras_de_golpe`) había dado las cifras a la **F17**. Tres choques, y la lectura de cada uno:

1. **Las cifras: la F4 hace el sistema; la F17, la capa entera.** `CifraQueCambia` nace aquí —con sus
   dos maneras (contar y relevarse), su presupuesto y su regla de no contar nunca al aparecer— y se pone
   en las cifras principales: la puntuación y el progreso de Hoy, las calorías y macros de Nutrición y el
   saldo de Economía. Llevarla a todos los paneles y estadísticas es la F17, y el hallazgo
   `cifras_de_golpe` **sigue abierto a su nombre**.
2. **Las listas (apartados 7-12) son la F10**, palabra por palabra (*"el diseño que cambia: FLIP, listas
   que no saltan"*). La F4 comprueba lo que sí es suyo —que cada fila tenga su `id` como `key`, así que
   completar una tarea es el mismo objeto cambiando— y deja el resto donde el plan lo puso.
3. **El rollback animado de una acción optimista (apartados 36-37) no tiene qué animar**: hoy un guardado
   que falla no se deshace en la pantalla (solo Fitness lo avisa, FIT F37). Animar un rollback que no existe
   sería la regla 8; es la F16 (sincronización y errores).

Y una decisión que se escribe para que no se reabra: **una cifra que se releva ya tiene escrito el valor
nuevo** desde el primer fotograma (lo que se mueve es su llegada), y **una que cuenta acaba pintando
EXACTAMENTE el texto de siempre**. Así VoiceOver y las pruebas leen el dato, no un número a medias.

### C-56 — ✅ RESUELTA AL CONSTRUIR (Motion System F5, v3.135.0) · Deslizar para volver, la física que el plan dio a la F8 y un asa que la FIT F42 prohibió

La F5 (*"Física, gestos, touch y comportamiento táctil"*) choca con tres cosas ya decididas, y la lectura de
cada una:

1. **Deslizar desde el borde para volver (apartado 18), con la pantalla siguiendo al dedo**: *"Si la
   navegación lo permite"*. **No lo permite**: JosStyle navega con una pila de React (NAVO F1) y pinta
   **solo** la pantalla de arriba (F2: un contenedor por pantalla), así que la de debajo no existe mientras
   el dedo arrastra; seguir al dedo enseñaría un hueco. Hacerlo exige mantener montada la pantalla anterior
   y el gesto del sistema (C-53, `history.pushState`), que es de Josué. Se declara en `NO_EN_F5`.
2. **La física al soltar es de la F8 según `SOLAPES_ROADMAP`** (*"F5: el gesto en sí; F8: la física al
   soltar"*), y la F5 pide en sus apartados 5, 9, 14 y 17 velocidad, muelles y «seguir el momentum».
   Lectura que respeta las dos: **la F5 construye lo mínimo que sus apartados piden y lo deja en el motor**
   —la velocidad de las muestras, `decidirSoltar`, la vuelta con el muelle `responsive` y la salida con
   inercia—, y la F8 lo amplía (puntos de anclaje, reordenar arrastrando) **sobre las mismas funciones**,
   sin un segundo motor.
3. **La FIT F42 dejó las hojas «sin asa»** porque *"un asa promete un gesto"* que no existía (regla 8).
   **Ahora existe**, así que el asa ya no promete nada falso: la comprobación de la F42 se da la vuelta, no
   se borra (`NO_EN_FIT42`, apartado 38, lo dice con la fecha). ⚠️ Y las hojas de **Imagen personal** no
   se tocan: está congelada (EH F65). Tampoco las confirmaciones: una decisión no se tira con un gesto.

Y dos decisiones que se escriben para que no se reabran: **en Reducido el dedo sigue moviendo lo que
arrastra** (manipular no es animar) y solo desaparecen el muelle y la inercia al soltar; y **un muelle que
mueve píxeles está en reposo a un cuarto de píxel** (`reposoPx`): con el reposo genérico del motor, una
vuelta de 30 px seguía animando 900 ms y un arrastre nuevo en ese rato se peleaba con ella.

### C-57 — ✅ RESUELTA AL CONSTRUIR (Motion System F6, v3.136.0) · Cuarenta ventanas sin tocar ninguna, una hoja de Fitness que era una ventana y una escala de desenfoques que ya existía

La F6 (*"Profundidad, capas, z-index y contexto visual"*) choca con tres cosas ya decididas, y la lectura de cada
una:

1. **"Cada capa debe tener su propia animación coordinada" (apartado 8) contra "ningún componente flotante crea su
   propia lógica" (apartado 40).** Escribir una entrada y una salida en cada una de las cuarenta ventanas cumpliría
   el 8 y rompería el 40 cuarenta veces. Lectura que respeta las dos: **un solo vigilante** (`useCapasMotion`) sobre
   los hijos del `body` —toda capa es un portal, regla 3— que decide con el estilo calculado qué tipo de capa es y le
   da su entrada y su salida. La salida necesita que la capa siga viéndose cuando React ya la ha quitado: se pone una
   **copia inerte** (sin `role`, fuera de VoiceOver, sin toques) en su mismo sitio y la copia hace el camino de vuelta.
   No se copia lo que lleva vídeo (el escáner) ni lo enorme (más de 1500 nodos).
2. **Las hojas de Fitness (FIT F37/F42) entraban con la animación de una ventana** (`calendarSheetIn`: fundido, 14 px
   y escala), y el apartado 11 dice *"no utilizar una animación genérica de modal"*. Lectura: **donde es una hoja (el
   iPhone) sube desde su borde** (`hojaSubeDelBorde`), y **donde es una ventana (el escritorio, centrada) conserva la
   del Calendario**. Misma duración y curva, así que la auditoría de movimiento de la F37 sigue cuadrando; su
   comprobación de «una sola regla» se da la vuelta, no se borra.
3. **El apartado 6 pide definir los desenfoques `none/subtle/medium/strong`, y la F1 ya los había definido**
   (`DESENFOQUES_MOTION`, `--motion-blur-*`). No se crea una segunda escala: la F6 dice **cuándo** se usa cada uno y
   pasa los siete desenfoques escritos a mano (8, 10, 12, 18 y 20 px) a `medium` o `strong`.

Y dos decisiones que se escriben para que no se reabran: **los z-index conservan sus valores** —la F6 les pone
nombre, no mueve nada de sitio—, y **el velo es uno** (`CAPAS.veloHoja`, 0,55): las ventanas usaban 0,5, 0,55 y 0,6
sin motivo. ⚠️ **Imagen personal está congelada (EH F65)**: sus tres avisos cambian `z-[70]` por `z-alerta` y su velo
literal por el token —el mismo valor—, y reciben la entrada y salida comunes porque viven fuera del módulo, como el
pulsar de la F3; no se les añade nada propio.

### C-58 — ✅ RESUELTA AL CONSTRUIR (Motion System F7, v3.137.0) · Elementos compartidos sin dos pantallas vivas, qué tarjeta crece y el indicador de las pestañas

La F7 (*"Continuidad espacial, shared elements y transiciones entre vistas"*) da por hecho algo que JosStyle no
tiene, y pide cosas que otras fases ya reparten:

1. **Un elemento compartido clásico necesita las dos pantallas vivas a la vez** (el origen y el destino se cruzan),
   y JosStyle pinta UNA (F2: un contenedor por pantalla, `key={tab}`). Mantener la de antes montada es lo mismo que
   pide deslizar para volver (C-56) y es arquitectura de navegación. Lectura que respeta las dos cosas —el
   apartado 4 pide continuidad y el 37 *"no reescribir arquitectura estable"*—: **el origen se APUNTA** (su
   rectángulo, sus esquinas y su letra, al tocarlo o al desaparecer) y lo nuevo sale de él. Caduca a los 700 ms y
   se gasta al usarlo.
2. **"Auditar todas las cards clicables" y "no convertir cada card en una animación compleja"** (apartado 5). Solo
   crecen las tarjetas que **son** lo que abren —las de la portada de un área—; las de Inicio son un resumen y
   entran como cualquier pantalla (su comprobación de la F2 sigue igual). Y un elemento viaja donde es el mismo
   en los dos sitios: el nombre de un ejercicio. `AUDITORIA_F7` dice cada decisión.
3. **El indicador que viaja entre pestañas** (apartado 9) en `ToggleTab`, que usan diez vistas y que se parte en dos
   líneas cuando no cabe (GE F1), es la F10 (el diseño que cambia). La barra de abajo ya lo tiene (F2).

### C-59 — ✅ RESUELTA AL CONSTRUIR (Motion System F8, v3.138.0) · Una F8 que repite la F5, un muelle «snappy» que no es un muelle y una vibración que el iPhone sí da

La F8 (*"Física, springs, gestos e interacción directa"*) vuelve sobre lo que la F5 ya construyó —seguir al dedo,
la velocidad, la resistencia, cerrar o volver— y pide además cosas que chocan con decisiones ya tomadas:

1. **Rehacer lo de la F5 o ampliarlo.** El apartado 1 pide auditar y el 42 *"no sobreingenierizar"*; `SOLAPES_ROADMAP`
   ya repartía las dos fases (F5: el gesto en sí; F8: la física al soltar). Lectura que respeta las dos cosas:
   **no hay un segundo motor de gestos**. La F8 ordena el que hay —la jerarquía de muelles, la máquina de estados
   escrita en el mismo `data-arrastre` de la F5, el velo que responde al dedo y la regla de un solo dedo— en
   `src/lib/fisicaMotion.js`, y `AUDITORIA_F8` dice qué hacía cada pieza y qué queda.
2. **El tier «snappy» del apartado 3 es para interruptores, botones e indicadores**, y el 4 dice *"no todo debe ser
   spring"*. Son toques: no sueltan nada con velocidad. Se quedan por tiempo (F3) y «snappy» figura en la jerarquía
   **sin muelle**; un sexto muelle sería una configuración sin nadie que la use (apartado 42).
3. **"Haptic-ready" (apartado 22) y la vibración.** Mi primer borrador decía que el iPhone no deja vibrar a una web, y
   no era verdad del todo: el motor de audio ya da un toque con el interruptor nativo de iOS 17.4+ (`vibrar`). Lo
   que se hace: los puntos hápticos se declaran (`PUNTOS_HAPTICOS`) y van por el bus como todo lo demás; los del
   gesto **no se emiten**, porque cerrar una hoja con su botón no suena y un gesto no puede sentirse distinto que el
   botón que hace lo mismo.
4. **Puntos de anclaje (apartado 14).** Ninguna hoja de JosStyle tiene dos alturas; inventar una media altura sería
   un control que nadie ha pedido (regla 8). Está en `NO_EN_F8`, con `decidirSoltar` listo para cuando la haya.
5. 🐛 **Lo que la auditoría encontró**: el divisor y el zoom del comparador de fotos (FIT F27) eran un booleano que
   cualquier dedo encendía y apagaba —con dos apoyados, el divisor saltaba entre ellos (apartados 34 y 36)—; y en
   la hoja y en la tarjeta del ejercicio, un segundo dedo empezaba un gesto nuevo encima del primero y su `pointerup`
   lo soltaba. Arreglados. ⚠️ Y al proteger el gesto había que evitar el fallo contrario: un dedo que se levanta
   sin que se le oiga no puede dejar el siguiente gesto bloqueado (apartado 33), así que un gesto sin muestras en
   600 ms **y sin su puntero capturado** se da por perdido —con la captura, un dedo quieto no se confunde con uno
   que ya no está—.

### C-60 — ✅ RESUELTA AL CONSTRUIR (Motion System F9, v3.139.0) · El foco de un campo contra la C-32, un botón que carga sin apagarse y un aviso que no sabía irse

La F9 (*"Microinteracciones, estados y feedback de interfaz"*) pide que cada componente comunique su estado —foco,
cargando, éxito, error— y choca con tres cosas ya decididas:

1. **El foco de un campo y la C-32.** La C-32 (SF F1) deja a Josué decidir el tamaño de letra de los formularios y el
   `maximum-scale` del viewport, porque cambiarlos cambia el aspecto de todos. El apartado 21 pide que el foco *"no
   aparezca de manera violenta"*. Lectura que respeta las dos: **ni un píxel de letra ni de relleno cambia**; lo único
   que cambia es el COLOR del borde al enfocar (al acento, con un halo suave, `fast`) y el rojo con `aria-invalid`.
   🐛 Y era un hallazgo, no un adorno: con `outline-none` un campo enfocado no cambiaba nada fuera de Fitness (FIT F39).
2. **Un botón que carga no se apaga.** Cuatro botones decían «Guardando…» a mano y se ponían a opacidad 0,6, que es
   como se pinta un botón que no se puede pulsar. El apartado 6 pide lo contrario (*"no desactivar sin motivo"*), y
   la regla de siempre pide no repetir la acción. Las dos: `estado="cargando"` **no lo apaga**, lleva `aria-busy` y
   el toque no llama a nada mientras tanto. Los botones que cambiaban su texto a mano —Armario, Relación, Fotos,
   Nutrición, Biblioteca, Entrenamiento, Salud, Ajustes, Estudios y la entrada— pasan por `TextoDeBoton`, y una
   auditoría caza al siguiente que lo escriba a mano.
3. 🐛 **El acento no llegaba a las hojas.** `--accent` vivía en el `div` de la aplicación, y las hojas son portales
   sobre el `body` (regla 3), así que el foco de un campo dentro de una hoja caía al color del texto. Ahora también
   se pone en `documentElement`, en un efecto **antes** de los `return` condicionales (regla 4).
4. **El aviso que desaparecía de golpe.** `AvisoAccion` se montaba con `{aviso && …}`, así que al irse no había nada
   que animar. Ahora se monta siempre y sale con `toastExit`; «Deshacer» solo está mientras el aviso está vivo.

⚠️ **Lo que no se hace aquí** (`NO_EN_F9`): temblar un campo con un error, quitar un elemento de una lista con su
hueco (F10), los estados del sistema (F16), los contadores (F17) y una bandeja de notificaciones, que no existe.

### C-61 — ✅ RESUELTA AL CONSTRUIR (Motion System F10, v3.140.0) · El indicador de las pestañas que la F7 dejó aquí, un desplegable que no se calcula cerrado, las fuentes y lo que se va de una lista

La F10 (*"Layout motion, scroll, listas y contenido dinámico"*) pide que nada salte cuando el diseño cambia, y
choca con cuatro cosas:

1. **El indicador que viaja entre las pestañas de dentro** (C-58 lo dejó para aquí). El apartado 15 lo pide para
   *"tabs con indicador"*, y en el mismo apartado prohíbe las *"transformaciones extrañas"*. `ToggleTab` no tiene
   una pista: son **pastillas separadas**, cada una con su fondo y su borde, que **se parten en dos líneas** cuando no
   caben (GE F1). Un indicador tendría que cruzar los huecos y saltar en diagonal de una línea a otra. Lectura que
   respeta las dos: **no se construye**; la pestaña funde su color al ritmo del contenido (F3) y donde sí hay una pista
   —la barra de abajo— el indicador ya viaja (F2). Está en `NO_EN_F10`.
2. **Un desplegable que se anima al cerrarse tiene que seguir montado mientras se cierra**, y los veinte se
   escribían `{abierto && …}` para no calcular nada cerrados (algunos, como el de Ajustes, pintan mucho). `Plegable`
   acepta lo de dentro **como función** (`{() => …}`): cerrado no se llama, y mientras se cierra lo de dentro es
   `inert` y `aria-hidden` —se ve irse, pero ni el foco ni VoiceOver lo encuentran—. En Reducido se va en el acto.
3. **Las fuentes** (apartado 6): `display=swap` deja que el texto cambie de ancho si Manrope llega tarde, y llegaba
   justo al pintar Hoy (una fuente no se pide hasta que algo la usa, y la pantalla de carga no tiene texto). Quitar
   `swap` dejaría el texto invisible con una red lenta. Las dos: **se piden mientras se cargan los datos** y la
   aplicación espera **como mucho `TOPE_FUENTES_MS` (800 ms)**; la segunda vez ya están en la caché. ⚠️ El hook va
   antes de los `return` condicionales (regla 4).
4. **Lo que se va de una lista ya no está en React** cuando se sabe que se ha ido. En vez de retrasar el borrado del
   dato —que dejaría una tarea borrada viva unos milisegundos, también para quien la cuente—, se deja una **copia
   inerte** del DOM (sin `id`, `aria-hidden`, sin toques) que se desvanece en `fast`, y lo demás se recoloca con FLIP.
   Una comprobación del recorrido que busque «ya no está» justo después **tiene que esperar a que se vaya**: por eso
   `esperarTexto` espera a las copias (`data-capa-saliendo`, F6, y `data-lista-saliendo`).

🐛 **Y la F10 destapó tres cosas de fases anteriores**, que se arreglaron antes:
- **F7**: al volver a la biblioteca «viajaban» los veinte nombres de ejercicio, a su propio sitio. `StrictMode`
  deshace y rehace cada efecto sobre el mismo nodo, y la despedida apuntaba un origen que la vuelta tomaba. Ahora un
  origen dice qué elemento lo dejó, nadie sale del suyo, y el de una despedida dura solo ese cambio (`TTL_EFIMERO_MS`).
- **F6**: «la explicación se cierra al pasar al historial» salía roja porque `innerText` leía la copia inerte.
- **F9**: dos comprobaciones medían a mitad de una transición (las capas del botón, el borde rojo), y una comparaba
  un `rgb(…)` con el hex del token. La aplicación estaba bien en los tres.

⚠️ **Lo que no se hace aquí** (`NO_EN_F10`): una cabecera que se compacta (no hay ninguna), datos en tiempo real y
actualizaciones optimistas (no hay), el esqueleto que se funde con el contenido (F16), contadores de notificaciones
y listas virtualizadas (no hay ninguna).

### C-62 — ✅ RESUELTA AL CONSTRUIR (Motion System F11, v3.141.0) · Un «motion engine orquestado» sin un framework, la prioridad contra el dedo, y lo que se queda en CSS

La F11 (*"Orquestación global, coordinación y motion engine avanzado"*) pide un orquestador con prioridades,
conflictos, grupos, líneas de tiempo, estado global, ciclo de vida, depuración… y en el apartado 40 prohíbe
*"un framework propio gigantesco"*. Y choca con tres cosas:

1. **Coordinar todo sin un framework.** Lectura que respeta las dos: el orquestador es una **hoja** de 600 líneas
   —un registro y unas reglas sobre la Web Animations API— y **todas** las animaciones por JavaScript pasan por él
   (`animarOrquestado`): el motor de la F1, la continuidad (F7), las capas (F6), los gestos (F5/F8), las listas
   (F10) y `useFlip`. Ni una librería, ni un estado global de React (apartado 13), ni una segunda forma de animar.
2. **La prioridad del enunciado pone la navegación por encima del gesto** (apartado 7), y el apartado 14 pide que
   lo que interrumpe el usuario salga de donde está. Con la prioridad a secas, una hoja que sube (capa, que es
   navegación) mandaría sobre el dedo que la agarra. Las dos: **entre animaciones manda la prioridad; sobre el dedo
   no manda ninguna** — `tomarControl` para lo que movía la propiedad, leído antes, sea de quien sea. La F5 ya lo
   hacía con dos nombres de animación (`asa-hoja`, `capa-entra`); una con otro nombre se habría quedado.
3. **Las animaciones CSS no pasan por el orquestador.** Una clase de `index.css` ya obedece sola a los modos y a la
   velocidad (F1), y la única pareja que podía chocar con una de JavaScript —la cascada de una portada y la tarjeta
   que se posa al volver (F7)— ya la resuelve la F2 terminando las entradas al volver. Meterlas aquí sería el
   framework que el apartado 40 prohíbe. Está en `NO_EN_F11`.

🐛 **Lo que destapó al construirse**: la auditoría de limpieza (apartado 17) contaba llamadas, y un bucle de
`requestAnimationFrame` que reasigna su manejador parecía una fuga: cuenta por manejador. Y el tipo de capa
`alerta` no existe —es una capa de z-index, no un tipo—, así que lo crítico se lee del z-index real.

### C-63 — ✅ RESUELTA AL CONSTRUIR (Motion System F12, v3.142.0) · Una intensidad «minimal» que nadie puede encender, los hápticos contra Reducir, y el foco contra el desmontaje

La F12 (*"Accesibilidad, reduced motion, adaptive motion y calidad de experiencia"*) choca con tres cosas:

1. **«full, reduced, minimal, none»** (apartado 4). JosStyle tiene cinco modos en Ajustes (F1) que caen en tres
   intensidades. Una «minimal» aparte no la pediría ninguna señal fiable (apartado 37) ni la elegiría ningún ajuste:
   sería un modo que nadie puede encender (regla 8). Lo que haría —sin bucles, sin celebraciones que salten— ya lo
   hace Reducido desde esta fase. Está en `NO_EN_F12`.
2. **Reducir el movimiento contra los hápticos** (apartado 22: *"no implica eliminar todo feedback háptico"*). Ya
   eran dos preferencias —el 📳 de Ajustes y el modo de movimiento— y el motor de audio no mira el movimiento; la
   prueba lo comprueba para que siga así. Los nombres del enunciado (light… selection) se ponen sobre los patrones que
   ya existían (`PATRONES_VIBRACION`): ni uno nuevo, y warning y error no vibran (se leen, apartado 16).
3. **El foco y una animación** (apartado 24). Plegar un desplegable lo vuelve inerte (F10) y en Reducido lo desmonta
   en el acto; borrar una fila la quita del DOM. Las dos cosas mandaban el foco al `body`. No se retrasa ni el plegado
   ni el borrado: el foco se MUEVE antes (al botón que pliega) o después (a la fila que ocupa su sitio).

🐛 **Lo que destapó**: el esqueleto y el giro seguían en bucle con «Reducir movimiento»; siete desplazamientos suaves
ignoraban la preferencia; cinco giros de carga iban solos (sin texto para VoiceOver ni para cuando están quietos); y
cambiar de pantalla no le decía nada a VoiceOver.

### C-64 — ✅ RESUELTA AL CONSTRUIR (Motion System F13, v3.143.0) · Una rebaja para aparatos limitados contra lo que decidió la F12

La F13 pide (apartado 44): *"Si el sistema detecta condiciones claramente limitadas: utilizar una variante de motion
simplificada cuando sea seguro hacerlo"*, y una calidad adaptativa interna (apartado 45). La F12 ya había decidido
(`ADAPTACION`, con su apartado 37: *"no intentar adivinar demasiado"*) que **la batería, la memoria y los núcleos no
cuentan**: Safari de iOS no da los dos primeros, y adivinar castiga a quien no lo necesita.

**La lectura que respeta las dos:** se rebaja con lo que el sistema **ve**, nunca con una suposición sobre el aparato.
Las rebajas que ya se miden son la F13 de verdad (`REBAJAS_AUTOMATICAS`): demasiadas animaciones a la vez (el
presupuesto del orquestador, F11), una lista que cambia entera (el de las listas, F10), una cascada larga (los seis
escalones de la F1) y Reducir movimiento. La calidad (`CALIDADES_MOTION`: full, standard, reduced, minimal) sale del
modo de la F1, sin un ajuste visible. ⚠️ Se llegó a escribir una rebaja por núcleos y memoria (Ultra sin el
desenfoque del velo) y se retiró antes de subirla al chocar con la F12; queda en `NO_EN_F13` con este motivo.

🐛 **Lo que destapó la medida** (y se arregló): pulsar una tarjeta de la portada animaba `box-shadow` (24 pintados en
300 ms; ahora la sombra se funde, 2 momentos de pintado), el fundido bajo la cabecera leía y escribía tarjeta a
tarjeta (un recálculo forzado por tarjeta en cada fotograma de scroll), y el registro de orígenes de la F7 guardaba el
nodo desmontado de cada nombre de la biblioteca para siempre.

### C-65 — ✅ RESUELTA AL CONSTRUIR (Motion System F14, v3.144.0) · «Una sola curva» de la FIT F37 contra la jerarquía de curvas de la F14

La FIT F37 (apartado 2) dejó escrita una regla para Fitness: *una sola curva*, `--ease-premium`, y su auditoría
(`auditarMovimiento`, casilla `una_sola_curva`) se ponía roja con cualquier otra. La F14 pide lo contrario en apariencia
(apartado 3): *"crear una jerarquía semántica"* de curvas —entrada, salida, énfasis, lo que va y vuelve—, y
(apartado 53) *"si descubres que una abstracción anterior debe evolucionar: hazlo"*.

**La lectura que respeta las dos:** lo que la F37 protegía era que nadie escribiera una curva a mano (`ease-out`, un
`cubic-bezier` suelto). La F14 no la rompe: sigue sin haber una sola curva fuera de los tokens, y la jerarquía son
**los mismos seis tokens de la F1**, cada uno con un papel. La casilla de la F37 evoluciona de «solo
`--ease-premium`» a «solo los tokens de curva» (`var(--motion-curva-*)` o `--ease-premium`), y se comprueba que un
`ease-out` a mano la sigue poniendo roja.

🐛 **Lo que destapó la regresión completa de la fase** (y se arregló en su causa): dos bloques hermanos de Nutrición con
la misma clave dejaban las cifras de hoy puestas al cambiar de día (MS F10); la pantalla abierta desde su tarjeta
volvía a entrar desde la derecha al primer cambio (MS F7, la decisión se recalculaba en cada pintado); el nombre de un
ejercicio salía de la copia que no se tocó cuando estaba dos veces en la pantalla (MS F7); y el aviso de navegación
hablaba al abrir la aplicación con el doble montaje de `StrictMode` (MS F12).

## PARTE B — DUPLICADOS (15)

Dos categorías: **deliberados** (decisiones tomadas, no tocar) y **reales** (código o datos
repetidos que sí conviene resolver).

### Duplicados deliberados — 🔒 NO FUSIONAR

| # | Qué parece duplicado | Por qué no lo es |
|---|---|---|
| **D-03** | Metas cortas (Productividad) vs. Objetivos 30d–10a | Dos sistemas distintos: una meta corta es un objetivo numérico con periodo; un Objetivo es una aspiración con plazo largo. Regla explícita del Prompt Maestro |
| **D-04** | `fe.diario` vs. `diario.entradas` | Dos diarios con propósito distinto (vida en general vs. vida de fe). Josué puede querer llevarlos por separado |
| **D-05** | `fe.servicio` vs. `fe.eventos` | Responden a preguntas distintas: *"¿cuándo he servido yo?"* vs. *"¿qué evento tengo?"*. Fusionar habría forzado campos condicionales |
| **D-02** | "Agenda" en el Dashboard y en el Calendario | **Una sola implementación, dos puertas.** La Agenda es el mismo toggle de `CalendarView` desde la Fase 3; el acceso desde "Hoy" solo cambia el punto de entrada vía `foco.vista === 'agenda'` |
| **D-11** | Clave `notificaciones` separada de `ajustes` | Decisión consciente: evita agrandar el objeto que las 4 funciones de guardado de `ajustes` tienen que reenviar completo |
| **D-14** | `salud` (medidas históricas) vs. Ajustes → Perfil (cálculos corporales) | Salud registra **evolución en el tiempo**; Perfil muestra el **cálculo orientativo** del estado actual. Coexistencia intencionada desde la Fase 3 |
| **D-15** | EH F12 apartado 5 (*"¿cuánto tiempo quieres dedicar a peinarte?"*) vs. EH F7 `tiempoPelo` | **NO son dos preguntas: son la misma, y solo se hace una vez.** Ver más abajo |

### Duplicados reales — conviene resolver

| # | Duplicado | Impacto | Acción |
|---|---|---|---|
| **D-08** | `personalizacion.pinExtra` (vestigial) vs. `seguridad.protectedAreas` (real) | Confusión documental; un campo muerto en el modelo | Ver **C-05** → R0.6 |
| **D-10** | 🔴 **`perfil.peso` vs. `salud.medidas[].peso`** | El apartado 57 dice que Perfil guarda "el valor vigente de referencia global" y el historial vive en Salud. Pero **añadir un peso en Salud no actualiza `perfil.peso`**: el Dashboard ya lo parchea (usa el peso más reciente de Salud, o el de Perfil si no hay ninguno), pero BMR/TDEE en Ajustes siguen calculándose sobre un `perfil.peso` que puede llevar meses desactualizado. Rompe el principio de Single Source of Truth (ap. 50, 76, 77) | **R5.2** |
| **D-07** | Fórmula de IMC escrita dos veces: `SettingsView` (Cálculos corporales) y `DashboardView` (tarjeta Salud) | Si se corrige en un sitio y no en otro, dos pantallas dan cifras distintas | Extraer a `helpers.js`. Barato, hacerlo junto con R5.2 |
| **D-06** | 🟠 **Dos calendarios**: `fe.eventos` (Calendario de Fe) y `calendario.eventos` (Calendario Universal) | `fe.eventos` es el **único módulo con fechas reales que no llega** a `eventosDerivados()`. Objetivos, Estudios, Entrenamiento, Productividad y Relación sí. Es una inconsistencia, no una decisión documentada | **R2.2**. 🔒 Sin recurrencia anual (regla nº 29) |
| **D-09** ✅ **RESUELTO (v1.25.0)** | `ocultos` ("no uso este apartado") vs. `dashboardOcultos` ("sí lo uso, pero no en Hoy") — la especificación de ME Fase 2 confirma que son dos preguntas distintas (*"Módulo activado ≠ necesariamente visible en Dashboard"*). Ahora ambas viven en la misma pantalla, en tarjetas separadas y etiquetadas | Dos sistemas de ocultación con nombres casi idénticos, en el mismo objeto. Además el apartado 103 trata la personalización del Dashboard como parte de **Apariencia**, mientras la app la tiene en **"Pantalla principal"** | Al construir R3.1, **unificarlos en una sola pantalla** ("Pantalla principal") con dos bloques claramente etiquetados, no dos editores en categorías distintas |
| **D-13** | **Cinco mecanismos de exportación**: CSV/Excel de datos · perfil JSON · apariencia JSON · notificaciones JSON · temas JSON | Ninguno versionado, ninguno unificado. Los apartados 36 (copia de seguridad de configuración) y 194 (exportación de datos personales) piden justo lo contrario | **R3.4** + **R8.8** |
| **D-12** | **Cuatro claves para la apariencia**: `ajustes.apariencia`, `temaPersonalizado`, `temasGuardados`, `historialColor` | No es un defecto (cada una tiene motivo), pero **cualquier copia de seguridad de configuración tiene que incluir las cuatro** o restaurará un estado visual incompleto | Anotar como requisito de R3.4 |
| **D-01** | Resúmenes del Dashboard: Nivel 2 reutiliza `calcularResumenModulo`, Nivel 1 calcula lo suyo | Parcial y justificado (Nivel 1 necesita además el elemento concreto para el deep-link), pero significa que un cambio en cómo se resume Sueño o Entreno hay que hacerlo en dos sitios | Vigilar; no urgente |

---

---

### 🟢 D-15 — El apartado 5 de EH F12 ya lo preguntó EH F7 · **resuelto por la regla existente, v1.78.0**

**El apartado 5 de la Fase 12** pide preguntar *"¿Cuánto tiempo quieres dedicar a peinarte?"* con
cinco opciones: menos de 5 min, 5–10, 10–20, más de 20, me da igual.

**La Fase 7 ya hizo esa pregunta** (`tiempoPelo`, apartado 10 de su enunciado) **con esas cinco
opciones exactas**, y dejó escrito para qué servía: *"así las recomendaciones futuras no propondrán
una rutina de 20 minutos a alguien que quiere tardar 3"*. La Fase 12 la quiere justamente para eso.

**Por qué esto NO activa la regla 49:** la regla 49 detiene una fase ante una *contradicción* entre
prompts sobre la que no haya decisión tomada. Aquí no hay contradicción —los dos enunciados quieren
lo mismo— y **la decisión ya está tomada**: es el apartado 10 de EH F1 (*"no dupliques lo que ya
existe"*), que en este proyecto es código (`FUENTES_GLOBALES`, `esDatoGlobal()`, `destinoDe()`) y no
un recordatorio. Preguntarla otra vez habría dejado a Josué con **dos respuestas a la misma pregunta
y ninguna forma de saber cuál manda**, que es exactamente el fallo que esa regla existe para evitar.

**Qué se ha hecho:** `cortesPelo.js` **lee** la respuesta de la Fase 7 (`tiempoParaPeinarse()`), la
pantalla la enseña con **dónde se cambia** —*"lo dijiste en Pelo → Mi pelo, ahí se cambia"*— y hay
cuatro pruebas: que la pregunta de F7 tiene esas cinco opciones, que F12 **no** la repite, que no la
repite con otro nombre, y que lo contestado allí llega hasta aquí.

**Consecuencia visible para Josué:** el perfil de corte tiene **seis** preguntas, no siete. La
séptima no falta: ya está contestada.

## PARTE C — DEPENDENCIAS (24)

### C.1 — Dependencias entre fases ya construidas *(no romper)*

| # | Depende de | Detalle |
|---|---|---|
| DEP-01 | Calendario C2 → **Fase 17** | `eventosDerivados()` usa `prediccionObjetivo()` para estimar el plazo de un objetivo. Tocar `predicciones.js` cambia lo que aparece en el Calendario |
| DEP-02 | Calendario v1.22.0 → **Seguridad S** | La inclusión de Relación depende de `estaDesbloqueado('area:relacion')`. Si cambia el sistema de sesiones de desbloqueo, **revisar la privacidad del Calendario** |
| DEP-03 | Dashboard D → **7 vistas** | `foco`/`onFocoConsumido` está cableado en Sleep, Finance, Objectives, Training, Estudios, Productivity y Calendar. Cambiar la firma obliga a tocar las 7 |
| DEP-04 | Notificaciones A4 → **Dashboard Fase 20** | Los 3 avisos son el único disparador real conectado. Si se rehacen, las notificaciones se quedan sin caso de uso |
| DEP-05 | Biometría A5 → **PIN** | Regla dura: borrar el PIN desactiva la biometría en el mismo guardado |
| DEP-06 | Todo el color → **singleton `COLORS`** | Nunca desestructurar. `aplicarTema()` síncrona antes de los `return` condicionales |
| DEP-07 | `TemaBuilder` → `ColorPicker` → `colorEngine` | Cadena de reutilización de V2/V3. `TemaBuilder` abre el `ColorPicker` **anidado** (dos bottom-sheets) — el `stopPropagation` que evita que cerrar uno cierre el otro es frágil, no tocarlo a la ligera |
| DEP-08 | `GestionTemas` → `aplicarConjuntoTema` | 🔒 **Nunca** volver a encadenar `updateAccent` + `updateApariencia`: la segunda lee el closure sin el `setState` de la primera y pisa el acento |
| DEP-09 | `AIPanel` multimodal → `extractPdfText` (F11) + `askAIWithImage` (F4) | Reutilización, no mecanismos nuevos |
| DEP-10 | Buscador universal + sugerencias → `currentState` | Única fuente de "qué ve la IA". Si se amplía, mantener la exclusión de `relacion` |
| DEP-11 | `HubView` + Dashboard Nivel 2 → `resumenesHub` | Los 18 `case` + `default` deben devolver siempre `{ linea1, linea2, estado }` |
| DEP-12 | Overlays → `createPortal` | Consecuencia del bug de `containing block`. **Todo overlay nuevo lo necesita** |
| DEP-13 | Seguridad → `MORE_NAV` | `AREAS_PROTEGIBLES` se construye de `MORE_NAV`: un módulo nuevo se vuelve protegible solo con existir ahí |
| DEP-14 | Relación recurrente → `expandirRecurrentes` | Reutiliza el motor de C3 tal cual, aplicado indistintamente a eventos propios y derivados |
| DEP-31 | Horarios · historial de versiones → **su propio escritor condicional** (commit `017a488`, `docs/19` §18.9 y §18.12) | Las filas `horarioVersiones:<aparato>` **solo** las escribe `transporteDeVersiones` (`src/lib/supabase.js`) desde `crearEscritorDeVersiones` (`src/lib/historialVersiones.js`): una fila por aparato, `insert` la primera vez y `update … where value->>'ultimaOperacion' = <base>` después. **`saveData` y su cola rechazan esas claves** sin tocar la red (`ERROR_CLAVE_PROTEGIDA`). 🚨 Quitar ese rechazo, o escribir una de esas filas por otro camino, rompe la garantía de que una versión eliminada no reaparece. Comprobado con Postgres y PostgREST **locales** (33/33, con el código de `017a488`, el 2026-11-09); **sin probar todavía en un Supabase alojado ni en el iPhone**. Todavía sin pantalla: la app no lo usa. 🔎 **Desde la A-bis (v3.162.0, 2026-11-15)**: de `historialVersiones.js` la app usa además `almacenDelNavegador`, del que la guardia saca el id del aparato (DEP-34); el escritor y la vista siguen sin usarse. 🔎 **E1 (2026-11-16, commits locales, sin publicar)**: la app ya usa el escritor, **solo para apartar la copia de un conflicto** (motivo `conflicto`, no automático, D2-bis; DEP-35). Su nivel 3 se ha vuelto a pasar con el código de E1 en un PostgREST local (34/34) |
| DEP-34 | Horarios · la guardia de la A-bis → **su propio escritor condicional** (v3.162.0, `docs/19` §17.2 y §18.13) | Las filas `horarioGuardia:<aparato>` **solo** las escribe `transporteDeGuardia` (`src/lib/supabase.js`) desde el escritor de `src/lib/guardiaHorario.js`: una fila por aparato, `insert` la primera vez y `update … where value->>'ultimaOperacion' = <base>` después, **sin enviar nunca `updated_at`**, y una escritura solo se da por confirmada si, al releer, aparece su `id`. **`saveData` y su cola rechazan** `horarioGuardia:*`, `horarioGuardia`, `horarioAparatos` y `horarioAparatos:*` sin tocar la red. La comprobación del invariante de la fila (`cumpleInvariante`: `formato`, `aparato` y `primeraVezA` no cambian, `secuencia` sube de uno en uno y las listas solo crecen) la hace **ese escritor antes de enviar**; una escritura de esas filas por otro camino no pasaría por la comprobación de ese escritor. Probado en Node y en Chromium con un doble de Supabase; **su nivel 3 (`test-guardia-horario-postgrest.mjs`) no se ha ejecutado**, ni en Supabase alojado ni en el iPhone. 🔎 **Lo que vio Josué en su iPhone** (v3.162.0, producción): marcar una clase y recargar dio la versión 1 en el diagnóstico y «Testigo demostrado», con las condiciones 2 y 3 en «cumple» y las demás «no verificable» — el testigo queda demostrado en su cuenta. 🔎 **E1 (2026-11-16)**: su nivel 3 **ya se ha ejecutado** en un PostgREST local (19/19), y la fila lleva además las tres operaciones de la entrega corta (retirar, resolver y reabrir, D1), escritas por este mismo escritor; sigue sin probarse en Supabase alojado |
| DEP-35 | Horarios · `horarioTop` → **su escritor protegido** (E1, 2026-11-16, commits locales sin publicar; `docs/19` §18.14) | `horarioTop` **solo** lo escribe `crearEscritorDeHorario` (`src/lib/escritorHorario.js`) por `transporteDeHorario` (`src/lib/supabase.js`): `insert` la primera vez (23505 = conflicto) y `update … where value->testigo->>revision = <la que vio>` (o `is null`) después, pidiendo la fila de vuelta. **`saveData` y su cola rechazan `horarioTop` y `horarioBorradores`** sin tocar la red (`ERROR_CLAVE_HORARIO`). Todas las rutas (`snapshotAndSave`, Deshacer, avisos, planificador, mochila, automatizaciones, centro de avisos, borrar una asignatura) pasan por `guardarHorario`. Un cambio tuyo que choca **abre un conflicto**: no se escribe, sigue en pantalla, se aparta en el historial (DEP-31) y se sale con «Ver lo que hay ahora» o «Descartar mi cambio» (D2, D2-bis); uno automático adopta lo de la cuenta. Lo pendiente sin conexión queda **en memoria** (C-84) y el indicador global lo enseña. 🚨 Volver a escribir `horarioTop` por `saveData`, o por cualquier otro camino, rompe la protección. **Limitaciones**: L-E1-1 (una revisión que no se puede comparar igual en los dos lados —un objeto, un decimal— bloquea la escritura) y L-E1-2 (un guardado combinado, horario y otras claves, guarda las otras como siempre y, si la parte del horario choca, la aparta: se desvía de «entero o retenido entero», con el precedente de `deleteAsignatura` en la entrega A). 🐛 **La incidencia #5** (el bucle de guardados de avisos cerca de medianoche) queda **corregida** en el código de E1 (`registrarEnviado` devuelve el mismo objeto si no cambia nada); la incidencia de GitHub no se ha tocado. 🐛 **La auditoría global de E1 corrigió dos cosas**: Deshacer ya no puede reescribir el horario desde un paso de antes de que la pantalla adoptara lo de otro aparato (ni, al cargar, si lo último lo escribió otro aparato), y un conflicto que se abre fuera de Horarios se dice donde está. Probado en Node, en Chromium con dos aparatos y contra un PostgREST local; **sin probar en Supabase alojado ni en el iPhone** |

### C.2 — Dependencias del trabajo pendiente

| # | Tarea | Bloqueada por |
|---|---|---|
| DEP-15 | **Hábitos/Rutinas en el Calendario** (R2.1) | Falta un **modelo de periodicidad** en el propio hábito/rutina. El motor de recurrencia ya existe |
| DEP-16 | **IA en producción** | `ANTHROPIC_API_KEY` (decisión de Josué, tiene coste real) **+ arreglar el modelo obsoleto** (C-11). Las dos cosas, no una |
| DEP-17 ✅ | **Editor de `dashboardOcultos`** (R3.1) | **Resuelto en v1.25.0** (Entrega 2 · ME Fase 2) |
| DEP-18 | **Copia de seguridad de configuración** (R3.4) | Debe abarcar las 4 claves de apariencia (D-12) + perfil + notificaciones + seguridad-sin-secretos, en **formato versionado** |
| DEP-19 | **Migración entre dispositivos** (R9.6) | Requiere R3.4 primero |
| DEP-20 | **Exportación a PDF** | Librería nueva → `npm install` → el entorno de la IA no puede instalarla; hay que escribirla a ciegas o generar el PDF sin librería |
| DEP-21 | **Importación CSV del banco** | `papaparse` ya está como dependencia. Falta además **detección de duplicados** |
| DEP-22 | **Web Push** (R9.1) | Service Worker + tabla de suscripciones + función serverless de envío. **Infraestructura nueva**. 🔎 **Horarios (2026-11-08)** lo planifica para su Fase 7 (`docs/19` §9): D-H1, la estándar `web-push` 3.6.7 **solo en la función de servidor** (cero bytes en el navegador), cuya instalación necesita **autorización expresa** (TP-1); D-H2, `pg_cron` + `pg_net` como disparador, **por comprobar** en el plan gratuito al entrar en la Fase 7 (TP-2); y las claves VAPID, la clave de servicio, el secreto del cron y el SQL de las tablas, que **da o ejecuta Josué** (TP-3). Todo sigue pendiente |
| DEP-23 | **Dispositivos / sesiones / auditoría / borrado de cuenta** | Servidor con permisos de **administrador de Supabase**. No existe |
| DEP-24 | **AXION** (R10) | 🔒 **Conversación de diseño con Josué**, explícitamente pedida por él. Además, la categoría "IA" de Ajustes (C-03) y la tarjeta 🤖 IA del hub "Más" están enganchadas a esta decisión |
| DEP-32 | **Horarios · la entrega B de la Fase 4** (la versión 2: migración, borradores, versiones, papelera) | 🔎 **El diagnóstico de sus datos reales** (D-H5, TP-4 resuelta el 2026-11-09, `docs/19` §12.2): un **panel de solo lectura** dentro de la entrega A, **sin SQL en producción**. La entrega B y cualquier migración **no empiezan** hasta que ese panel se haya ejecutado con sus datos, **Josué lo haya revisado** y se hayan resuelto las incidencias que lo pidan (entre ellas TP-5, C-85, si aparecen ciclos con grupo). Además, las cinco condiciones de `docs/19` §17.2 y el margen entre la A y la B (TP-12). 🔎 **Desde la A-bis (v3.162.0, 2026-11-15, `docs/19` §18.13)**: las cinco condiciones las calcula el evaluador puro `evaluarCondicionesB`, que la B tiene que encontrar todas en «cumple»; con incidencias de pérdida (B) o ambiguas (C) registradas, la condición 2 no se cumple hasta resolverlas, y **retirar y resolver son de la entrega corta** (C-3), que va antes de la B. El margen (`margenDias`), la hora del servidor y `versionMinima` siguen sin fijarse. 🔎 **E1 (2026-11-16, sin publicar)**: la entrega corta está hecha (retirar, resolver con `conforme` / `asumida` y reabrir; `docs/19` §18.14). Lo demás de esta fila sigue igual 🔎 **2026-11-22 (C-91)**: la entrega B es una entrega técnica transversal, no de la Fase 4. Lo resuelto de TP-4 es **la forma** del diagnóstico (el panel existe desde la entrega A); el diagnóstico con sus datos reales **no se ha demostrado**, su revisión y sus incidencias están **pendientes**: **TP-4 sigue abierta**. **TP-12 sigue abierta**: D5 (C-90) quitó el plazo fijo y cómo se refleja en las condiciones está pendiente de Josué. `versionMinima`, aparte. |
| DEP-33 | **Horarios · protección de `horarioTop` y `horarioBorradores` entre aparatos** (TP-15, que incluye el TP-8) | 🔓 **Decisión aprobada por Josué el 2026-11-10: A + B + C, en ese orden** (`docs/19` §18.12, «TP-15: la decisión aprobada»). **A**: un escritor propio con escritura condicional por igualdad con la revisión leída, nunca con la hora del dispositivo; `saveData` y su cola dejan de poder escribir esas claves. **B**: una regla en el servidor **solo para las claves de Horarios**, que impide que una copia antigua escriba sin respetar la revisión vigente. **C**: recargar al volver a primer plano y al recuperar la conexión. ⏸ **Nada está implementado.** *(estado del 2026-11-10)* B **depende del SQL que ejecuta Josué**, de probarse antes con Postgres y PostgREST locales **y** en un proyecto Supabase independiente, y de su **autorización expresa** para activarla en producción; mientras no esté activa, la protección **no se da por garantizada** frente a copias antiguas. Ni una prueba con datos reales. Y A tiene que llegar a **todos** los caminos de escritura antes de que B se active, o B dejaría sin guardar a la propia aplicación. **Obligatorio**: B no se da por garantizada hasta que las pruebas demuestren que no puede eludirse con DELETE, INSERT, UPDATE, UPSERT ni ninguna otra vía, y las operaciones que tocan varias claves necesitan una recuperación segura probada con fallos a medias. 🔎 **2026-11-15**: la A-bis **no implementa el TP-15**. Su testigo ya lleva `revision` y `base` dentro de `horarioTop`, pero **no protegen nada** hasta el TP-15; usarlas o no para el escritor A es la cuestión de implementación 1 (`docs/19` §18.12), sin decidir. 🔎 **E1 (2026-11-16, commits locales en `claude/horarios-rediseno`, sin publicar; `docs/19` §18.14)**: **A y C construidas para `horarioTop`** (DEP-35), con la `revision` del testigo como condición (D3: una ruta de sello por clave; `horarioBorradores` → `sello`, todavía sin escritor). **B preparada** (`supabase/horarios-regla-revision.sql` y su vuelta atrás) y **probada solo en un PostgREST local**: para INSERT sobre una fila que existe (23505), UPDATE y UPSERT que quitan el testigo o no parten de la revisión vigente, y DELETE desde la app, y deja pasar al escritor de E1. **Sin activar en ningún entorno alojado**: eso es E2 y lo autoriza Josué. Hasta entonces, una copia anterior a E1 todavía puede pisar el horario. 🔁 **H-23 (2026-11-17, C-88)**: B pasa a **apartar** en vez de rechazar (R5, `supabase/horarios-versiones-antiguas.sql`, que quita la regla de E1), con la red de rescate antes de publicar (H-22) y el rechazo si la copia falla (H-25); preparado y probado solo en el laboratorio, sin activar 🔎 **2026-11-22 (estado comprobado en `df57fba`)**: **implementación parcial, pendiente de validación**. El código está en la rama `claude/horarios-rediseno`, **subida al remoto, sin integrar en `main` ni publicar**. **A**: hecho para `horarioTop` (`escritorHorario.js`; `saveData` y su cola rechazan la clave); **`horarioBorradores` sigue pendiente**: solo tiene su contrato de sello, sin escritor (entrega B). **B**: la regla que rechazaba (E1) se sustituyó por **P4**, que **aparta** las escrituras de versiones antiguas (H-23, C-88), solo para `horarioTop`, dentro de `horarios-instalacion.sql` (bloque 1), probada en el laboratorio local (`docs/19` §18.19 y §18.20). **C**: hecho para `horarioTop` (`App.jsx`: releer al volver a primer plano y al recuperar la conexión). **E2-0**: la instalación y sus pruebas se ejecutaron el 2026-11-22 en un Supabase independiente, con 45/45; **esa evidencia está en el scratchpad de la sesión y en las copias descargadas por Josué, no en el repositorio**. **Sin instalar en producción.** Pendiente de validación en producción, en Safari, en el iPhone y con aparatos reales. |

### C.3 — Dependencias operativas *(no de código)*

| # | Qué |
|---|---|
| DEP-25 | Los **3 bloques de `supabase/schema.sql`** (tabla + bucket `progreso` + bucket `entrenamiento-videos` + bucket `biblioteca`) los ejecuta Josué a mano en el SQL Editor. Cualquier bucket nuevo requiere un bloque nuevo **y una instrucción explícita** |
| DEP-26 | Cualquier **dependencia npm nueva** exige avisarle de que ejecute `npm install` — y el entorno de la IA **no puede verificar que funcione** |
| DEP-27 | El **permiso de cámara en Safari** es necesario para el escáner de códigos de barras (documentado en `SETUP.md`) |
| DEP-28 | Un **icono de lucide-react nuevo** debe verificarse contra la versión `0.383.0` antes de importarlo. Caso real evitado: `Palmtree` → renombrado a `TreePalm` en versiones intermedias |
| DEP-29 | ⏸ **Conectar Google Calendar y Outlook necesita a Josué** (E3 F12 / HC F7, regla 49). Hacen falta **tres** cosas que solo puede dar él: registrar JosStyle en Google Cloud Console, registrarla en el portal de Microsoft (las dos van atadas a su cuenta) y **un sitio seguro donde guardar el acceso** — el apartado 26 prohíbe expresamente el navegador y el código del frontend, y hoy hay una sola función de servidor y ninguna tabla para esto. **Mientras tanto NO se construye el botón "Conectar"**: sería un control decorativo (regla 8) y, peor, le haría creer que sus exámenes están sincronizados. Lo que sí quedó hecho y funcionando es el **archivo `.ics`**, que es la alternativa que pide el propio apartado 4 para Apple y sirve igual para los tres. Está declarado en `LO_QUE_NECESITA_JOSUE` (`src/lib/calendariosExternos.js`) y se ve en Ajustes → Integraciones. **Los apartados 19 y 20 (enviar un evento de JosStyle a Google) dependen de lo mismo.** 🕐 **Y Josué lo APLAZÓ el 2026-10-17:** *"lo de Microsoft queda profesional pero puede dar muchos problemas… qué te parece si lo quitamos y en un futuro ya lo desarrollaremos mejor"*. Se quitó de Ajustes → Integraciones la tarjeta «Conectar la cuenta entera», que le pedía registrar JosStyle en Google y en Microsoft; se queda lo que funciona hoy, **añadir el archivo `.ics`**. `LO_QUE_NECESITA_JOSUE` sigue escrito en `calendariosExternos.js` para cuando se retome, y **no se le vuelve a proponer** hasta que lo pida él. |
| DEP-30 | ⏸ **El service worker lo decide Josué** (E3 F15 / HC F10, apartado 11). Es la pieza que falta para **dos** cosas: abrir la aplicación sin conexión y los avisos con la app cerrada (E3 F11). 🚨 **Y no se añade a ciegas porque el riesgo es exactamente el fallo histórico de este proyecto:** un service worker mal configurado deja la aplicación **congelada en una versión vieja** —se abriría siempre la de antes por más código nuevo que se suba—, y JosStyle ya perdió meses con `main` sirviendo el `src/` del 11 de agosto mientras Josué decía *"la web sigue igual"*. El patrón seguro existe (red primero para el HTML, caché para los archivos con hash), pero es un cambio de arquitectura que hay que poder probar en su iPhone antes de dejarlo puesto. Declarado en `LO_QUE_DECIDE_JOSUE` (`src/lib/auditoriaPWA.js`) con su riesgo escrito. 🕐 **Y Josué decidió el 2026-10-17 dejarlo para el final, junto con lo que queda de la IA** (⚠️ la autenticación de `/api/ask-ai` ya existía desde el 2026-09-04, `HALLAZGO_ENDPOINT`; lo abierto es el límite por usuario, que vive en memoria): *"la conexión déjalo pendiente para luego como la IA, porque primero quiero que esté toda la app hecha para luego meter esos dos"*. No se construye ni se le vuelve a proponer hasta que él dé la app por terminada. 🔎 **Horarios (2026-11-09, TP-14)**: tampoco hay, en esta fase, un aviso global de «versión nueva» (`version.json`); lo decidió Josué. Sin service worker ni ese aviso, **una copia vieja de la app puede seguir abierta** (una pestaña sin recargar, la PWA del iPhone que vuelve de segundo plano), y Horarios lo trata con la guardia de versión, el testigo y la recuperación (`docs/19` §17.2) y, cuando esté activa, con la regla del servidor de DEP-33. Esto no reabre el service worker ni se le propone |

### C.4 — Contradicciones del documento de la Entrega 3

| # | Qué |
|---|---|
| C-30 | ⏸ **PARA JOSUÉ — la NU F3 pide un objetivo calórico y la regla 12 prohíbe los estrictos** (detectada al empezar la E3 F35 / NU F3, regla 49). El enunciado de la **Fase 3 de Nutrición** pide calcular **BMR (Mifflin-St Jeor) → TDEE → déficit o superávit según el objetivo**, y de ahí unos objetivos diarios de kcal, proteína, carbohidratos y grasas. Y la especificación maestra dice dos cosas: 🔒 *"Ni Salud ni Nutrición pueden **prescribir** objetivos calóricos o de peso **estrictos**"* (§7.4) y, en la regla 12, *"Nada de objetivos calóricos ni de peso estrictos en Salud ni Nutrición"*. **Leyéndolas juntas, NO se contradicen del todo:** la maestra permite expresamente **BMR/TDEE «siempre orientativos»** (§7.5, y Ajustes → Perfil ya los enseña hoy con esa frase), y lo que prohíbe es *prescribir* algo *estricto* — mientras que la NU F3 pide que los valores sean *"razonables y **configurables**"* y que permitan *"**ajustes manuales**"*, es decir, que **los ponga él**. Esa es exactamente la resolución que ya dejó escrita la **NU F1** en `NO_EN_NU1`: *"Los pondrá él"*. **Pero hay una parte que no me corresponde decidir a mí:** el apartado 4 ofrece *"Perder grasa — déficit calórico controlado"*, y **Josué tiene 16 años y está creciendo**. Un déficit calórico para un adolescente no es una decisión de diseño: es suya, y si acaso de quien le atienda. **Qué hace falta que conteste:** (a) si quiere las tres opciones —perder grasa, mantener, ganar masa— o solo mantener/ganar; (b) si el objetivo lo **calcula la app y él lo confirma y edita** (mi propuesta, con todo orientativo y nada puesto por defecto) o **lo escribe él a mano** desde cero. 🟢 **Mientras tanto Nutrición funciona sin objetivos**: la NU F1 y la NU F2 están construidas y la pantalla enseña lo consumido sin inventarse ninguna cifra. ⚠️ **Lo que sí bloquea:** las fases NU F4-F8 dan por hechos los objetivos, así que conviene contestarlo antes de seguir por ahí. |
| C-29 | 🟢 **RESUELTA EN LA PROPIA FASE — el historial de un hábito: ¿registro separado o dentro?** (detectada en E3 F24 / PR F2, regla 49). El enunciado de Hábitos pide *"un registro separado para las completaciones/historial. **No guardar todo el historial dentro de un único campo del hábito**"* y, tres párrafos después, *"utiliza el sistema de persistencia que actualmente tenga el proyecto… **No crear una segunda base de datos. No crear almacenamiento paralelo innecesario**"*. **Manda la segunda, y no es una decisión propia:** la primera describe una base de datos con tablas, y JosStyle no tiene ninguna — `app_data` guarda **una fila por (usuario, clave)** con un JSON dentro. Una "tabla" de completaciones sería otra lista dentro del **mismo** JSON, que habría que sincronizar a mano y que dejaría marcas colgando de hábitos borrados (la lección de E3 F20 con las etiquetas); y movería el suelo de `rachas.js` (RA F1), `rachasHoy.js` (E3 F2), `hoy.js` y `puntuacion.js`, que leen `habito.historial` desde la Fase 6. **Se le comenta a Josué al cerrar el turno, pero no bloquea nada.** |
| C-28 | 🟢 **RESUELTA EN LA PROPIA FASE — `collection_id` único frente a relaciones múltiples** (detectada en E3 F21 / BL F7, regla 49). La **BL F4** pidió *"preparar `collection_id` pero no implementar Colecciones todavía"*, y se guardó un `coleccionId` por guardado. La **BL F7** dice literalmente lo contrario: *"**No asumir que todos los elementos pueden tener un `collection_id` único.** Como un elemento puede pertenecer a múltiples colecciones, utilizar tablas de relación."* **No se ha decidido por cuenta propia:** la BL F4 solo dejaba un hueco para una función que aún no estaba especificada, y la BL F7 **es** esa especificación y dice cómo hacerlo. Se implementa lo que dice la BL F7 y `absorberColeccionId` migra cualquier `coleccionId` guardado a una relación de verdad, dejando el campo a `null` — hoy no mueve un solo dato de Josué, porque ninguna pantalla llegó a escribirlo. **Se le comenta a Josué al cerrar el turno, pero no bloquea nada.** |
| C-27 | 🔓 **RESUELTA POR JOSUÉ (2026-10-17, v3.151.0) · En la especificación de la Entrega 3 FALTA la Fase 3 de Biblioteca, y la Fase 6 está DUPLICADA** (detectado en E3 F16 / BL F1, regla 49). El rótulo del bloque dice *"Biblioteca 8"* y el documento va **F1, F2, F4, F5, F6, F6, F7, F8**: no hay ninguna F3, y el bloque de Documentos aparece dos veces palabra por palabra (líneas 9565 y 10076). Por el orden de las seis mini-apps, **la que falta es Notas**. 🟢 **No bloquea nada:** la BL F1 ya deja las notas funcionando, porque son los `apuntes` que la Biblioteca tiene desde la Fase 11 —se crean, se ven, se buscan y se borran—; lo que no hay es enunciado para su desarrollo completo. La F6 se construirá **una sola vez**. **Preguntar a Josué** si tiene la F3 en otro sitio o si Notas se queda como está. 🔓 **Y lo contestó él:** no tiene ese texto (*"lo de notas no sé qué texto quieres que busque"*) y dijo lo que faltaba de verdad: *"tenemos que solucionar lo de editar las notas"*. Así que la fase que faltaba se construye por lo que le faltaba a la mini-app —**editar una nota**, la única casilla en rojo de la auditoría de la BL F8— y nada más: `src/lib/notas.js` (`editarNota`, con la misma regla que crear), `updateApunte` en `App.jsx` por `snapshotAndSave` y «Editar» en la ficha de cada nota. Una nota sigue siendo un apunte de la Fase 11: mismo id, misma fecha, ni una lista nueva. |

### C-66 — ✅ RESUELTA AL CONSTRUIR (Motion System F16, v3.146.0) · «Ni una cola de escritura» de la EH F41 contra «local change → pending sync» de la F16

La EH F41 (decisión 3) dejó escrito que Estilo de hombre **no monta una cola de escritura**: una cola offline solo
vale si reintentar es idempotente, y repetir una ACCIÓN no lo es —*"añadir un perfume dos veces son dos perfumes"*—.
La F16 pide lo contrario en apariencia: *"Si una acción puede ejecutarse offline: local change → pending sync"*
(apartado 33), *"Retry: error → retrying → success"* (apartado 18) y un rollback claro si falla (apartado 16).

**La lectura que respeta las dos:** lo que la F41 prohibía era **repetir acciones**. La F16 no las repite: vuelve a
mandar **el valor entero de una clave**, el último que hay en pantalla, que es lo que `saveData` ya hacía en cada
guardado (sobrescribe, no fusiona: regla 5). Eso **sí** es idempotente —mandarlo dos veces deja la cuenta igual—, así
que no hay perfumes duplicados. Y del rollback del apartado 16 se queda la vuelta atrás que ya existe («Deshacer»):
deshacer en pantalla un cambio que solo no ha llegado a la cuenta perdería lo que él ha escrito por un fallo de red.
Lo pendiente vive en memoria —no en el dispositivo: lleva datos sensibles— y el aviso dice que se pierde si se cierra
la aplicación. La comprobación de la F41 (que `estadosEstilo.js` no tenga una cola) sigue en pie.


### C-67 — ✅ RESUELTA AL CONSTRUIR (Motion System F18, v3.148.0) · «Eliminar tokens sin uso» de la F18 contra los tokens que exige la F1

La F18 (apartado 53) pide *"Eliminar tokens sin uso"*, y su apartado 63, *"No eliminar infraestructura que siga
siendo utilizada"*. Medidos uno a uno (`tokensSinUso`: una `var()` del CSS, un valor de un preset o una llamada con su
nombre; los muelles, en los que usa alguna masa), solo tres no los usa ninguna pieza: **`duracion.instant`,
`opacidad.full` y `muelle.bouncy`**. Y los tres los **exige el enunciado de la F1** (apartado 2: las siete duraciones,
las cinco opacidades y los cinco muelles, con su prueba), y `bouncy` es además el ejemplo **medido** de la F8 —el único
que rebota—, que es lo que demuestra que `muelleSinRebote` sabe ponerse rojo.

**La lectura que respeta las dos:** se quedan, **declarados uno a uno con su motivo** en `TOKENS_DE_RESERVA`
(`src/lib/pulidoMotion.js`), y la suite de la F18 exige que los tokens sin uso sean **exactamente** esos. Lo que el
apartado 53 protege —que no se acumulen tokens muertos— queda como un trinquete: el día que otro token deje de usarse
sin declararlo, la verificación se pone roja.


### C-68 — ✅ RESUELTA AL CONSTRUIR (Motion System F19, v3.149.0) · La flecha de la arquitectura del apartado 68 contra la dirección de los imports

La F19 (apartado 68) pide comprobar una arquitectura *"Motion Tokens → Motion Engine → Motion Orchestrator → Component
/ Interaction → Layout / Data / Navigation"*, y la F11 dejó escrito —con su prueba— que **el orquestador no importa
nada**: es una hoja del árbol de imports, y el motor (`motion.js`, con los tokens dentro) lo importa a él. Leída como
«quién importa a quién», la flecha diría lo contrario: que el orquestador importe el motor.

**La lectura que respeta las dos:** la flecha es **por dónde pasa una animación**, y en JosStyle se cumple tal cual
—una pieza pide al motor un preset con sus tokens resueltos y el motor anima a través del orquestador—. Los imports
van **al revés que ese camino**, y es lo que hace que no haya ciclos: el orquestador recibe valores ya resueltos, así
que no necesita conocer los tokens. `CAPAS_MOTION` (`src/lib/qaMotion.js`) lo deja comprobado contra los imports de
verdad: hojas → motor → sistemas → piezas, nadie importa hacia arriba, las auditorías no las importa la aplicación y
un archivo de movimiento nuevo sin capa pone la suite roja (*"sin sistemas paralelos innecesarios"*).

### C-69 — ✅ RESUELTA AL CONSTRUIR (Motion System F20, v3.150.0) · «Eliminar springs que no aporten» contra los cinco muelles de la F1 y el contraejemplo de la F8

La F20 (apartado 31) pide *"Eliminar springs que no aporten. Cada spring debe tener un propósito"*, y `bouncy` no lo
usa ninguna pieza. Pero la F1 **exige** los cinco muelles (`soft`, `normal`, `responsive`, `bouncy`, `heavy`) y la F8
lo usa como **el contraejemplo medido** de lo que rebota: es lo que demuestra que `muelleSinRebote` y `sobrepasoDe`
pueden ponerse rojos (sin él, la comprobación de que ningún muelle en uso rebota no podría fallar nunca).

**La lectura que respeta las tres:** `bouncy` se queda, **con ese propósito escrito** (`TOKENS_DE_RESERVA`, F18) y
fuera de cualquier pieza (`MUELLES_EN_USO` no lo incluye y la F8 lo vigila). Lo que pide el apartado 31 se cumple
así: cada muelle tiene un papel (`JERARQUIA_MUELLES` o su reserva), ninguno tarda en reposar más de 1100 ms y los
que se usan no rebotan (`muellesSinProposito`, `src/lib/contratosMotion.js`).

### C-70 — ✅ RESUELTA AL CONSTRUIR (Motion System F20, v3.150.0) · Las cuatro prioridades del enunciado contra los siete pesos del orquestador

La F20 (apartado 19) pide asignar **P0 — interacción crítica, P1 — navegación y estado, P2 — contextual, P3 —
decorativa**, y que *"las prioridades inferiores nunca bloqueen las superiores"*. El orquestador de la F11 tiene
**siete** pesos (`critica`, `navegacion`, `gesto`, `estado`, `layout`, `micro`, `decorativa`) y decide con ellos
quién gana cuando dos animaciones quieren la misma propiedad.

**La lectura que respeta las dos:** no se cambia ni un peso; se **agrupan** (`GRUPOS_PRIORIDAD`): P0 = `critica` y
`gesto`, P1 = `navegacion` y `estado`, P2 = `layout` y `micro`, P3 = `decorativa`. La suite de la F20 comprueba con
`resolverConflicto` que lo de un grupo inferior **cede** ante el superior y que el superior lo **interrumpe**, en
todas las parejas. El gesto está en P0 aunque su peso (5) sea menor que el de la navegación (6), porque al dedo no lo
gobierna el peso: lo gobierna `tomarControl` —*"sobre el dedo no manda ninguna prioridad"* (F11)—.

### C-71 — 🔓 DECIDIDA POR JOSUÉ (2026-10-17) · «Lo pendiente no se guarda en el dispositivo» (MS F16) contra no perder un cambio al cerrar la app

La MS F16 (apartado 50) decidió no escribir en el iPhone lo que no ha llegado a la cuenta, para no dejar datos
sensibles (diario, Relación, la piel) en claro en el teléfono. La auditoría de A5 mostró el precio: si se cierra la
PWA con algo pendiente o en vuelo, ese cambio se pierde. Josué lo decide: *"yo sí que dejo que lo guarde en el
iPhone, más que nada porque si no no se guarda, y como después se elimina"*. **Se hará como fase propia**: lo
pendiente se apunta en el dispositivo, se reintenta al volver a abrir y se borra en cuanto llega. Hasta esa fase,
el comportamiento sigue siendo el de la F16.

> 🔎 **Alcance (2026-11-10, ver C-84)**: esta decisión **sigue vigente para el resto de la aplicación**. **Horarios queda
> fuera**: allí no se guarda en el aparato nada pendiente de sincronizar, por decisión de Josué. Cuando se construya la
> fase de C-71, tiene que excluir expresamente las claves de Horarios.



### C-72 — ✅ RESUELTA AL CONSTRUIR (v3.152.0, 2026-10-18) · «Activar y desactivar Cumpleaños con el mismo mecanismo que las otras secciones» cuando las otras tres secciones de Mente no tienen interruptor

Fe, Relación y Bienestar digital salieron de `MORE_NAV` en la DIST F1: lo único que se apaga es **Mente entera**. La
lectura que respeta las dos partes —«el mismo mecanismo» y «sin interruptor aparte»— es usar **el interruptor de los
módulos** (`personalizacion.ocultos`, Ajustes → Pantalla principal), con la misma fila y la misma confirmación, debajo
de Mente. La sub-app lo declara en su catálogo (`desactivable: true` en `APPS_MENTE`), así que no hay un segundo
sistema. Apagado no se pinta en Mente ni sale en el Calendario, y no se borra nada. Las otras tres no cambian.

### C-73 — ✅ RESUELTA AL CONSTRUIR (v3.152.0) · «Usar la infraestructura de recordatorios existente» cuando esa infraestructura solo avisa de cosas con hora

`avisosPendientes` mira eventos del calendario y tareas con `notificar` y una hora, y solo con la aplicación abierta.
Un cumpleaños es de todo el día, así que **no se le inventa una hora ni un aviso del sistema**: el recordatorio es su
evento en el Calendario, que sale el día que toca. Si Josué quiere un aviso a una hora, es una función nueva.

### C-74 — ✅ RESUELTA AL CONSTRUIR (v3.153.0, P1) · «Hacer una foto, fototeca y archivos» en una web, y la foto de un entrenamiento sin bucket

El prompt pide las tres opciones en cada dispositivo **y** que no se presuponga un menú igual en todos. Se resolvió con
lo que hace de verdad cada navegador (`opcionesDeSeleccion`, en `src/lib/seleccionArchivos.js`):
- **iPhone/iPad:** «Hacer una foto» (`capture`) y «Fototeca o archivos» (sin `capture`, que abre la hoja del propio iOS
  con la fototeca, la cámara y Archivos). Una tercera opción abriría la misma hoja.
- **Android:** cámara, galería (`image/*`) y archivos (por extensiones), que allí son tres selectores distintos.
- **Ordenador:** la cámara del navegador (`getUserMedia`) solo si existe y la página es segura, y un solo «Elegir»
  (la galería y los archivos son el mismo diálogo). Vídeo: solo elegir (grabar en el navegador sería otra función).
- **Documentos:** solo «Seleccionar archivo», nunca la cámara. Los importadores de datos (JSON de Ajustes y de los
  temas, el `.ics`) se quedan con su `<input>` nativo: para un documento es exactamente esa opción.

Y Fitness: la «foto o vídeo del entrenamiento» (FIT F8, `MEDIA_PENDIENTE`) estaba pendiente por falta de bucket. **La
foto ya tiene sitio sin inventar almacenamiento**: las fotos de progreso (`saludFotos`, bucket `progreso`) llevan
`createdFromWorkoutId` desde la FIT F26 y su visor abre el entrenamiento. Así que, guardado el entrenamiento, se ofrece
«Añadir una foto» que va allí, con la misma protección del PIN. **El vídeo sigue pendiente** (y `media` en `null`), y
se dice así: añadirle un selector sin dónde guardarlo lo presentaría como terminado, que es lo que el prompt prohíbe.

### C-75 — ✅ RESUELTA AL CONSTRUIR (v3.154.0, P2) · «Calcular el objetivo de agua automáticamente» y «el objetivo manual siempre tiene prioridad», sin prescribir

El prompt pide un objetivo calculado con sus datos y, a la vez, que no se presente como prescripción ni dependa de la
hipertrofia. Se resolvió así (`src/lib/aguaNutricion.js`):
- **La propuesta se calcula en el momento y no se guarda** (`objetivoAgua.ml: null`): 30 ml por kilo de su peso del
  perfil (la referencia de la EFSA, ~2 L para beber a su edad), más 0,25-0,5 L si su nivel de actividad de NU F3 es
  moderado o alto, acotado entre 1,5 y 3,5 L y en vasos enteros. Sin peso, 2 L con el aviso de añadirlo. **El objetivo
  corporal y las calorías no cuentan**, y una prueba lo comprueba.
- **El suyo se guarda** (`objetivoAgua.ml`, entre 0,5 y 6 L) y manda siempre; «Usar la propuesta» vuelve a `null`.
- Se dice que es **orientativo, no una indicación médica**, y que mide el agua **registrada**, no la hidratación total.
- El registro no cambia: el total por fecha de la Fase 4, que no puede contar un vaso dos veces al recargar.

### C-76 — ✅ RESUELTA AL CONSTRUIR (v3.155.0, P3) · «Estará disponible próximamente» contra la regla 8 («nada de próximamente»)

La regla 8 prohíbe simular una función que no existe con un «próximamente». La P3 pide, con esas palabras, que la IA
sin habilitar diga *«Estamos preparando algo nuevo… Estará disponible próximamente.»*. Encajan así: **la IA existe y
está programada** (`/api/ask-ai`, seis módulos); lo que falta es que el servidor tenga su clave. Así que el mensaje
**solo sale cuando el servidor contesta que no está habilitada** (`codigo: 'ia_no_habilitada'`, o la función sin
desplegar), nunca como un botón decorativo ni de antemano, y sin fecha. **Un fallo de verdad** (el modelo mal
configurado, el servicio, la red, la sesión, el límite) **no se esconde tras un «próximamente»**: se dice como fallo.
La comprobación de la regla 9 de Estudios (ES F1) se amplió para no contar el nombre del componente
(`IAProximamente`), no la frase: la frase vive en `disponibilidadIA.js`.

### C-77 — 🟡 RESUELTA CON LECTURA PROVISIONAL (Fitness 4/8, 2026-11-03) · Tres preguntas del cumplimiento que los documentos dejaban abiertas

La Fase 4 de Fitness tenía que cerrar PD-08, PD-10, PD-11 y PD-12 «conforme a las propuestas documentadas». Tres
de las preguntas no tenían propuesta escrita o no se habían pedido, y sin respuesta el motor no funciona. Se aplicó
la lectura que respeta lo ya decidido, como manda la regla de no parar el flujo, y se dejan **marcadas para que
Josué las confirme** (están en `DECISIONES_FASE4`, `src/lib/cumplimientoFitness.js`, y cambiarlas es un parámetro):

- **PD-08 (sin propuesta en el documento):** una sesión **parcial** deja su fecha en **amarillo verdoso y no
  pendiente**; una recuperación parcial deja así su fecha prevista. Sale del caso 10 del prompt 4 («La fecha
  aparece amarillo verdoso», no «pendiente»).
- **PD-01 (no se pidió, pero el motor la necesita):** una sesión **parcial** y una **libre** cuentan como
  «entrenamiento realizado» para la caducidad. Es la lectura literal de D-02 («dos entrenamientos realizados») y
  del caso 11, cuya única exclusión es «ninguna serie completada». `REALIZADO = { parcial, libre }`.
- **PD-02 (no se pidió):** «Completar entrenamiento» admite **hoy o un día pasado** (lo que hacía la PR #2, D-03) y
  cuenta **en esa fecha**, que es la fecha real que él declara (prompt 4 §9). ⚠️ Riesgo: completar un día pasado
  que estaba pendiente lo deja cumplido en su fecha, aunque hubiera caducado. Si Josué prefiere otra cosa (solo
  hoy, o que un día pasado cuente como recuperación), es un cambio en `completarEntrenamiento.js`.

PD-10, PD-11 y PD-12 se aplicaron con su propuesta documentada (una descartada libera la fecha; una serie
planificada omitida hace la sesión parcial; un pendiente con su plantilla en la papelera no se recupera hasta
restaurarla y su caducidad sigue contando).

### C-79 — ✅ RESUELTA (Fitness 8/8, 2026-11-06, decisión de Josué) · La racha de cumplimiento de Fitness

> 🔓 **Josué la contestó al pedir la Fase 8**: el parcial **mantiene** la racha (*"la racha mide constancia, no
> perfección"*), y *"la racha global de entrenamiento de la pantalla Rachas debe utilizar el mismo criterio que la racha
> de Fitness […] una única fuente de verdad"*. Hecho con `diasDeActividadDeEntrenamiento` y
> `proyectarRachasDeEntrenamiento` (maestro §5.7). Lo de abajo es la lectura provisional de la Fase 7, que se queda escrita.

PD-06 («¿se calcula la racha desde el cumplimiento de Fitness?») seguía abierta y el prompt 7 §10 pide rachas que
respeten los descansos. Se aplicó la lectura que respeta lo ya decidido, sin parar el flujo, y queda **escrito para que
Josué lo confirme** (`DECISIONES_FASE7` en `src/lib/disciplinaFitness.js`; cambiarlo es pequeño):

- La racha es **propia de Fitness** (`rachaDeCumplimiento`) y se **deriva** de los estados del motor de la Fase 4: la
  suman cumplido, recuperado, parcial y descanso respetado; la cortan perdido y descanso sacrificado; un pendiente
  (todavía recuperable) y hoy no la cortan ni la suman; se detiene donde empieza «sin seguimiento».
- **La racha global de Rachas no se toca** (sigue siendo la de siempre, marcada a mano): alimentarla desde aquí
  cambiaría lo que enseña la pantalla de Rachas, y eso lo decide él.
- Dudas para Josué: ¿debe sumar un parcial? ¿Debe la racha global de entrenamiento leer esta?

### C-78 — 🟡 RESUELTA CON LECTURA PROVISIONAL (Fitness 5/8, 2026-11-06) · La progresión: el modo global y el interruptor activado por defecto

La Fase 5 de Fitness tenía PD-13 pendiente («¿modo global o por plantilla? ¿una plantilla duplicada hereda el
historial?») y la arquitectura dibujaba el interruptor de cada ejercicio apagado por defecto. Se aplicó la lectura que
respeta lo ya decidido, sin parar el flujo, y queda **escrito para que Josué lo confirme** (`DECISIONES_FASE5` en
`src/lib/progresion.js`; cambiarlo es pequeño):

- **PD-13 (con propuesta escrita):** el modo es **global** (`fitness.preferencias.progresion`), y una plantilla
  **duplicada empieza su propio historial** (ids nuevos; la original conserva el suyo). Es lo que pide el prompt 5 §5
  (Push A y Push B independientes) y §10 (la copia no hereda el historial como si fueran ejecuciones propias).
- **AJ-20 (contra el dibujo de la arquitectura §5.4, que decía `false`):** una línea **sin interruptor guardado tiene
  la progresión activada**. Con `false`, elegir Progresivo o Experto no habría propuesto nada en ninguna de las 63
  plantillas predeterminadas hasta encender ejercicio por ejercicio: un modo que no hace nada (regla 8). Apagarlo
  guarda `false`.

Y dos límites de cálculo, también escritos en `ARQUITECTURA_TECNICA.md` §21: por tiempo no se propone subir (no hay
una regla fiable, prompt 5 §11) y nunca se propone subir el peso (el incremento de los discos no se sabe).

### C-80 — ✅ RESUELTA POR JOSUÉ (2026-11-08, D-H4) · La especificación de Horario Top contra el Documento Maestro del rediseño, y qué documento manda

El rediseño de Horarios tiene cuatro documentos nuevos (`docs/17` a `docs/20`) y una especificación literal anterior,
`ESPECIFICACION_HORARIO_TOP.md` (las doce fases HT, 11 614 líneas), que en algunos puntos dice otra cosa. **D-H4,
decidida por Josué**: donde choquen, **manda `docs/17`** (el Documento Maestro), y la especificación HT queda como
**documentación histórica**. No se edita: es literal, como el resto de `especificaciones/`.

**Y el orden entre los documentos del rediseño**, como lo dejan escrito ellos mismos:
- `docs/17` es el objetivo funcional, y **su Anexo prevalece**.
- `docs/19` (arquitectura) prevalece sobre `docs/20` (diseño) donde difieran. Dentro de `docs/19`, manda lo más reciente:
  **§18.12** sobre todo lo anterior; **el resto del §18** sobre el §17 y los apartados 1 a 16; y **el §17** sobre los
  apartados 1 a 16. 🔎 **2026-11-15**: por la misma regla, el **§18.13** (la entrega A y la A-bis tal como están
  implementadas) manda sobre el §18.12 y todo lo anterior donde difieran.
- Cuando una decisión de Josué recogida en `docs/19` sustituye a una frase de `docs/17` (C-81), `docs/17` no se modifica:
  la sustitución queda escrita en `docs/19`.

### C-81 — ✅ RESUELTA POR JOSUÉ (2026-11-09) · «También se conservan versiones mediante el autoguardado» (`docs/17` §8) contra un borrador que se autoguarda a los 700 ms

`docs/17` §8 decía que el autoguardado también conserva versiones, y el borrador se autoguarda a los 700 ms de dejar de
tocar (el patrón de la FIT F40). **Josué fijó la regla definitiva** (`docs/19` §18.10):
- **El autoguardado conserva el borrador** (`horarioBorradores`) y **no crea versiones históricas**.
- **Las versiones automáticas** se crean al **confirmar** cambios y en las operaciones de seguridad: **restaurar** y
  **migrar**.
- **Las versiones manuales**, solo cuando él lo pide («Guardar una versión»).
- **Nada más crea versiones**: ni los cambios de un solo día, ni exportar, ni abrir, ver o salir del editor.

`docs/17` no se modifica: manda `docs/19` §18.10 (C-80).

### C-82 — ✅ RESUELTA POR JOSUÉ (2026-11-09, TP-18) · Los días que se podían reordenar contra «de lunes a domingo» del maestro

El Horario actual ordena sus columnas por `posicion`, con los botones «Izquierda» y «Derecha» para moverlas, y el
Documento Maestro (`docs/17` §2 y §9) dibuja la semana de lunes a domingo. **Josué decidió** (`docs/19` §18.8 y §15, TP-18):
- Los días van **siempre de lunes a domingo**, en el móvil y en el escritorio, **sin ningún control para reordenarlos**.
- **`columna.posicion` se conserva intacto**: no se borra ni se modifica, ni al guardar ni en la migración. Solo deja de
  decidir el orden de los días. Dos columnas del mismo día se ordenan entre sí por `posicion` y luego por `id`.
- Las columnas nuevas reciben una `posicion` libre al final, para que una copia antigua de la app, que sí ordena por
  `posicion`, las pinte en un sitio razonable.

### C-83 — ✅ RESUELTA POR JOSUÉ (2026-11-09, TP-13) · Podar versiones y listas antiguas contra «no se borra nada sin autorización»

La arquitectura proponía topes y podas: las últimas 10 versiones por horario, `completadas` a 60 días, `podarMochila`,
choques resueltos a los 30 días, avisos enviados a los 7, y que vaciar un horario de la papelera se llevara sus versiones.
**Josué decidió conservarlo todo** (`docs/19` §17.1, §17.7 y §18.7):
- **No hay ninguna poda ni ningún borrado automático**: ni por número, ni por antigüedad, ni por espacio, ni al vaciar o
  caducar un horario en la papelera («Versiones de horarios eliminados»).
- Las versiones **manuales** solo se renombran o eliminan con una acción expresa suya; las **automáticas**, nunca desde la
  interfaz.
- El tamaño se **mide** con el diagnóstico de la entrega A. El crecimiento queda como **riesgo aceptado**; cualquier poda
  futura necesita una autorización expresa para cada caso.

### C-84 — 🔓 DECIDIDA POR JOSUÉ (2026-11-10) · «Lo pendiente se guarda en el iPhone» (C-71) contra «nada pendiente en el aparato» en Horarios

C-71 (2026-10-17) autorizó una fase propia que guarde en el dispositivo lo que no ha llegado a la cuenta, lo reintente y
lo borre al llegar. El rediseño de Horarios (`docs/19` §18.9, 2026-11-09) decidió lo contrario: **no se guarda en el
aparato nada pendiente de sincronizar**, ni versiones, ni marcas de eliminación, ni borradores, ni un diario local de
operaciones. Su redacción de entonces («tampoco en Horarios», ya corregida en `docs/19` §18.9) se podía leer como una
regla para toda la aplicación.

**Josué delimita el alcance**:
- **En Horarios**: no se guarda localmente **ninguna operación pendiente**. En el aparato solo hay identificadores y lo ya
  confirmado; lo que no se confirma en el servidor vive en memoria y no se enseña como hecho.
- **En el resto de la aplicación**: **C-71 sigue vigente**. Su fase, cuando se construya, tiene que **excluir
  expresamente** las claves de Horarios (`horarioTop`, `horarioBorradores`, `horarioVersiones:*` y las demás claves
  nuevas de Horarios; 🔎 desde la A-bis, también `horarioGuardia:*`).
- 🔎 **La A-bis la cumple** (v3.162.0, `docs/19` §18.13): en el aparato solo está su id; los registros de la guardia sin
  confirmar viven en memoria y se reconstruyen desde el servidor al volver a abrir.
- Esta delimitación **no es una regla global**: ni deroga C-71 ni amplía la de Horarios al resto de módulos.

### C-85 — ⏸ PENDIENTE DE JOSUÉ (TP-5) · Las semanas A/B que ya tengan sus horarios: aplicar el ciclo cambiaría lo que ve

La especificación HT tiene semanas A/B, y el diagnóstico puede encontrar **ciclos con grupo** en sus datos: aplicarlos
cambiaría lo que ve cada semana. **No hay decisión.** Mientras siga pendiente (`docs/19` §15 y §17.6, `docs/20` §12.13):
- **Ninguna pantalla muestra controles de semanas A/B**; la configuración del ciclo se conserva en los datos, inactiva.
- **Se decide después del diagnóstico de la entrega A, y solo si aparecen**, y antes de la entrega B (DEP-32).
- «Cada dos semanas» **no** es esto: se ve siempre y no depende de TP-5.
- No se implementa ninguna opción sin preguntarle.

### C-86 — ⏸ PENDIENTE DE JOSUÉ (TP-7) · Una actividad vinculada a Fitness en un día de descanso de su plan

Si Josué coloca en el horario una actividad vinculada a Fitness y ese día su plan dice «descanso», hay que decidir cómo
se ve. **Ninguna opción está aprobada** (`docs/19` §15 y §17.6, `docs/20` §12.13):
- **En Horarios**: (A) atenuada con «Descanso según tu plan»; o (B) igual que cualquier día, con el título que dé Fitness.
- **En Inicio**: contarla, no contarla o contarla con otra etiqueta en «N eventos».
- En todos los casos sigue contando en las coincidencias, porque sus horas son suyas.
- Se decide antes de la Fase 7. No se implementa ninguna sin preguntarle.

### C-87 — ✅ RESUELTA POR JOSUÉ (2026-11-16, H-18) · Tablas propias para Horarios contra «el horario no tiene tablas propias» (HT F2, apartado 51)

HT F2 (v1.53.0) leyó el apartado 51 de Horario Top como «ni una tabla nueva ni un SQL pendiente» y lo repite CLAUDE.md
(«el horario no tiene tablas propias en Supabase»). El texto literal del apartado no lo prohíbe: pide que, antes de crear
tablas definitivas, se comprueben nombres, ids, autenticación, RLS, fechas, usuarios, almacenamiento, los patrones de
Supabase y la sincronización, y que se adapten a la arquitectura global. Para que eliminar una copia apartada permita
recuperar espacio físico (H-10) sin compactar `app_data` entera, el diseño de E1-R propuso tablas propias para las copias y
el registro de operaciones.

**Josué lo aprueba como excepción (H-18, 2026-11-16).** Se construye en R1 (`docs/19` §18.15): `operaciones_protegidas`,
`copias_apartadas` y `operaciones_corte`, con RLS por usuario, borrado en cascada con la cuenta y una guardia que solo deja
escribirlas desde las funciones protegidas. Instalarlas en un Supabase alojado es de E2 y requiere su autorización.
⚠️ La excepción es para estas tablas; el resto de Horarios sigue en `app_data`.

### C-88 — ✅ RESUELTA POR JOSUÉ (2026-11-17, H-23) · Apartar las escrituras de versiones antiguas contra «su guardado falla» (TP-15 B)

La TP-15 B aprobada el 2026-11-10 (§18.12 de `docs/19`) decía que, con la regla del servidor activa, el guardado de una
copia antigua de la aplicación **falla**, y E1 la preparó así (`supabase/horarios-regla-revision.sql`: rechazar). El diseño
de E1-R encontró que rechazar **pierde cambios legítimos**: un rechazo deshace la transacción entera, así que no puede guardar
lo que intentaba escribir; la versión antigua lo enseña como «no se pudo guardar», lo reintenta y, al cerrarse, se pierde.

**Josué aprueba H-23 (2026-11-17, autorización de R5): apartar en vez de rechazar.** Desde P4, una escritura de `horarioTop`
que no pasa por las funciones protegidas NO se aplica y NO se rechaza: se aparta en `copias_apartadas` (tipo
`version_antigua`) con lo que intentó escribir y lo que había, y la versión antigua recibe «guardado». La nueva lo avisa y se
recupera eligiendo elemento a elemento. Si apartarla falla, la escritura sí se rechaza (nunca se descarta sin dejarla a
salvo). Se construye en R5 (`docs/19` §18.19, `supabase/horarios-versiones-antiguas.sql`), que **quita** la regla de E1 al
instalarse. Con ella, aprobadas a la vez:
- **H-22**: la red de rescate (`supabase/horarios-rescate.sql`) se instala **antes** de publicar (P1): cada escritura a
  ciegas que cambia o borra `horarioTop`, `estudios` o `papelera` deja una copia (`rescate`) de lo que había.
- **H-25**: si la copia del rescate falla, **la escritura se rechaza** (`rescate_fallido`).
⚠️ Todo está **preparado y probado solo en el laboratorio local**; activarlo en un Supabase alojado (P1 y P4) es de E2 y lo
autoriza Josué paso a paso. `estudios` (apartar, H-19) y `papelera` (fusionar, H-20) son de E1-S y E1-P.

### C-89 — ✅ RESUELTA (v3.164.2, 2026-11-17, autorizada por Josué) · Deshacer reescribía claves que también se guardan fuera de los pasos

La corrección F-1 · F-2 · F-3 (v3.164.1, autorizada tras la auditoría de E1-P) encontró la causa común: un paso de Deshacer
guarda la foto de los módulos ANTES del cambio y `undo` los vuelve a escribir **todos**, no solo los que cambió ese paso. Eso
solo es correcto para una clave si **todo** lo que la cambia pasa por un paso de Deshacer. Para `estiloHombre` se cumple (F-1:
ahora va en la foto). Para `fitness` y `temasGuardados` no, y por eso se deshacen **por cambios** (`deshacerPorCambios.js`,
F-2 y F-3). **Quedan tres claves con el mismo riesgo, fuera de lo autorizado**, y no se han tocado:
- **`productividad`**: `guardarProductividadSinDeshacer` (`App.jsx`) guarda directamente las sesiones de Pomodoro, su
  configuración, el pomodoro y la rutina en curso, y las ejecuciones de rutinas; y `completarPomodoro`, el contador. **Un
  pomodoro o una rutina hecha después de un paso se pierde al deshacer ese paso, o cualquier otro posterior de cualquier
  módulo** (Deshacer reescribe la clave entera con la foto).
- **`objetivos`**: `marcarRevisionHecha` guarda directamente `ultimaRevision` (se pierde la fecha de la última revisión).
- **`gamificacionRachas`**: `evaluarGamificacion` guarda directamente los logros conseguidos.
**Propuesta (para decidir):** que Deshacer reescriba **solo las claves que cambió ese paso** (`paso.claves`, que existe
desde R3), y que esas tres se deshagan también por cambios (añadirlas a `CLAVES_DESHACER_POR_CAMBIOS`, con su prueba). Un
paso antiguo sin `claves` seguiría como hoy. Hasta que lo decida Josué, el comportamiento de esas claves no cambia.
⚠️ Relacionado y tampoco tocado: Deshacer devuelve la papelera de la foto, así que una entrada **eliminada definitivamente**
después del paso vuelve a aparecer (no se pierde nada; reaparece). Es de E1-P (H-20/H-28).

🔓 **Resolución (v3.164.2, commit solo local; autorización «CORRECCIÓN C-89 (DESHACER SIN PÉRDIDA DE DATOS)»).** No se
añadieron tres claves a una lista: se cambió la regla para **todas**. El inventario completo de lo que se escribe fuera de
los pasos era más largo que las tres: `papelera` (eliminar definitivamente, vaciar, retención, purga al cargar), `fitness`,
`temasGuardados`, «Borrar los datos» de Privacidad (cualquier módulo), las operaciones protegidas de Estudios, la migración de
`estiloHombre` al cargar y otro aparato. Así que:
- **Cada paso apunta qué cambió en CADA clave que toca** (`cambiosDeUnPaso`, el formato de R2 con la posición de lo quitado y
  el orden de antes; si una clave no se puede por elementos, la huella del resultado). Solo `horarioTop` queda fuera
  (`CLAVES_FUERA_DE_CAMBIOS`): va por su escritor protegido, como desde E1.
- **Deshacer recorre solo `paso.claves`** y aplica la inversa **sobre lo que hay ahora** (`deshacerConCambios`): lo que no tocó
  el paso no se toca; lo ya deshecho no se repite (un reintento no cambia nada); lo que el paso cambió y se cambió después es
  un **conflicto**: no se deshace **nada** (todo se calcula antes de escribir) y se dice (`deshacer_no_seguro`).
- **La papelera también**: deshacer un borrado saca SU entrada; lo eliminado definitivamente después **no vuelve** (lo que la
  nota anterior dejaba para E1-P queda resuelto aquí, sin tocar H-20/H-28).
- **Un paso de una versión anterior** (sin `claves` o sin `cambios`) **no se deshace a ciegas**: aviso
  `deshacer_paso_antiguo` y no se escribe nada (antes, uno así podía dejar módulos a medias).
Pruebas: `test-deshacer-por-cambios.mjs` (71) y la sección «🧯 C-89» del recorrido (roja antes del arreglo: 15 de 37).

### C-90 — ✅ RESUELTA POR JOSUÉ (2026-11-18, D1 b y D3) · La red de rescate de Estudios y la papelera, y el orden de publicación, contra «P1 → publicar → P4» (`docs/19` §18.19)

El §18.19 de `docs/19` (R5) dejó dos cosas que la revisión del 2026-11-18 encontró inseguras o imposibles:
1. **La red de rescate vigilaba `horarioTop`, `estudios` y `papelera`.** Mientras Estudios y la papelera no tengan su propia
   operación protegida (E1-S, E1-P), la versión nueva también las guarda a ciegas, así que **cada guardado normal suyo**
   dejaba una copia, sin límite, y esas copias **no se pueden recuperar desde la aplicación** (`clave_sin_recuperacion`). Por
   eso el §18.19 exigía E1-S, E1-P y E1-L antes de P1.
2. **El orden P1 → publicar → aparatos → P4 deja un rato en que una versión antigua PISA el horario**: la red solo guarda una
   copia de lo pisado (se aplica igual), el siguiente cambio del aparato nuevo choca, y el rato dura hasta P4 (días, si se
   espera a que se actualicen los aparatos). Demostrado en `test-rescate-postgrest.mjs`, sección C.

**Josué decide (2026-11-18, autorización del bloque 1):**
- **D1 (b)**: la red de rescate es **solo de `horarioTop`**. Estudios y la papelera se guardan **como hoy**, sin copia, hasta
  E1-S y E1-P. La atomicidad de R1 (borrar una asignatura con sus clases, su Deshacer, una clase con una asignatura nueva) no
  depende de la red y no cambia. **Riesgo aceptado**: una pestaña antigua o desfasada puede pisar Estudios o la papelera, como
  hoy (C7: tras un borrado protegido, la asignatura vuelve sin sus clases).
- **D3 (secuencia B)**: **R1 + la red + P4 se instalan juntos, en una transacción, ANTES de publicar**
  (`supabase/horarios-instalacion.sql`, generado). Ninguna escritura antigua de `horarioTop` se aplica nunca: hasta que se
  recargan los aparatos, lo que guarde la versión antigua en el horario se **aparta** (no se pierde; se avisa y se recupera
  eligiendo). H-22 (que no haya un rato sin red) se cumple así, con más garantías que instalando la red sola.
- **Vuelta atrás**: quitar P4 → volver a la versión anterior en Vercel → (cuando se decida) quitar la red. **R1 se queda.**
- ⛔ **Prohibidos en producción**: `horarios-protegido-deshacer.sql` (borra las tablas con todas las copias y el registro) e
  instalar `horarios-regla-revision.sql` (la regla de E1, sustituida por P4 y que no puede convivir con él).
- **D2**: se mantiene C-84 (en Horarios, nada pendiente en el aparato) y **se descarta E1-L**.
- **D5**: no hay plazo fijo entre la entrega A y la B (TP-12): con P4 activo, una copia antigua ya no puede pisar el horario.
  Antes de migrar se exige un criterio comprobable (P4 activo y comprobado, respaldo, migración como operación protegida y
  condicionada, diagnóstico revisado y TP-5 si hace falta).
Construido y probado **solo en el laboratorio local** (bloque 1, v3.164.3): `docs/19` §18.20. Activarlo en un Supabase
alojado (E2-0 en uno independiente y después producción) necesita otra autorización expresa.

### C-91 — ✅ DECIDIDA POR JOSUÉ (2026-11-22, D-10, D-11, B1 y B2) · Las ocho fases de `docs/17` §13 contra las «fases» de la línea técnica, y el estado real de las fases 1 a 3 y de TP-4

La revisión de coherencia del 2026-11-22 (solo lectura sobre `df57fba`) encontró que:
1. `docs/18` §15, `docs/19` y `docs/20` llaman «Fase 4» a entregas técnicas (A, A-bis, B, E1, E1-R, el bloque 1) y a la
   implementación de la interfaz, y `docs/18` §15 llama a la Fase 3 «Diseño de interfaz».
2. Los pies de `docs/19` y `docs/20` dan por terminadas las fases 2 y 3.
3. TP-4 figura como «resuelta» cuando lo resuelto fue la forma del diagnóstico.

**Josué decide (2026-11-22):**
- **Las fases funcionales** son las ocho de `docs/17` §13, sin cambiar sus nombres, números ni objetivos.
- **Fase 1**: auditoría y documentación completadas; pruebas de regresión parcialmente implementadas; la regresión
  específica «antes y después» pendiente. La última ejecución completa registrada antes de esta revisión era la de
  `2ca9395`; 🔎 **el 2026-11-22** se ejecutó `verificar.sh` entero sobre `df57fba` más las correcciones documentales,
  en un laboratorio local aislado (nunca `main`, producción ni Supabase): 292 líneas correctas, 0 fallos y 0 omisiones
  (33 395 comprobaciones en 276 suites; las nueve de PostgREST, superadas: 421 según el recuento de `verificar.sh`,
  413 comprobaciones propias de las nueve suites, porque en ocho de ellas el verificador cuenta también la línea de
  resumen final). El detalle, en `docs/18`.
- **D-10 · Fase 2, parcialmente completada**: arquitectura y diseño terminados; la aplicación del modelo v2, la migración y
  la adaptación, pendientes.
- **D-11 · Fase 3**: comprende el diseño y la implementación de la nueva interfaz. Diseño terminado, implementación
  pendiente. No pertenece a la Fase 4.
- **B2 · La distribución**:
  - **Fase 3 (Nueva interfaz)**: Horario y vista semanal; Mis horarios; activar, archivar y gestionar horarios; versiones
    de los horarios; papelera de horarios; crear un horario y configurar sus datos iniciales; y el editor actual integrado
    en la nueva interfaz para poder rellenar los horarios. La Fase 3 no puede terminar dejando horarios vacíos que no se
    puedan rellenar: el editor actual sigue funcionando hasta que el nuevo constructor esté disponible.
  - **Fase 4 (Constructor manual)**: nuevo editor del borrador; edición avanzada de actividades; arrastrar y redimensionar;
    duplicar actividades; copiar días; deshacer y rehacer; revisar y guardar desde el nuevo constructor.
- **La línea técnica transversal**: la entrega A y la A-bis, E1 y E1-R (R1–R5), C-89 y las correcciones F-1 a F-3, el
  bloque 1, E2-0, E2 en producción, E3, la entrega B, E1-S y E1-P y la entrega corta (C-3). **Una entrega técnica no
  completa ninguna fase funcional.** Donde los documentos de Horarios dicen «Fase 4» refiriéndose a ellas o a la
  implementación de las pantallas de la Fase 3, se lee según esta entrada; el texto anterior se conserva como registro.
- **TP-4 sigue abierta**: herramienta de diagnóstico implementada, sí; diagnóstico ejecutado con sus datos reales, no
  demostrado; resultados revisados por él, pendiente; incidencias resueltas, pendiente de comprobar.
- **B1 · El plan maestro** es `docs/HORARIOS_PLAN_MAESTRO.md` (por redactar). `docs/21` sigue reservado para
  `docs/21_HORARIOS_CONSTRUCTOR_MANUAL.md` (`docs/18` §15).
- **La metodología**: hasta terminar la Fase 3 se trabaja de forma manual. Antes de desarrollar la Fase 4 se diseña,
  implanta y valida un sistema de trabajo autónomo para Claude, que es una **metodología general de JosStyle** (no una
  función de Horarios) y en el plan de Horarios aparece **solo como requisito previo de entrada a la Fase 4**. Se
  mantienen todas las restricciones de autorización sobre producción, datos reales, Supabase, Git y despliegues.

**Lo que esta entrada NO cierra** (sigue pendiente de Josué):
- **TP-12** y su choque con D5 (C-90), incluida cualquier redefinición de la condición 1 de `evaluarCondicionesB`, que
  **no está aprobada**. `versionMinima` es una decisión aparte.
- **D6 y D7 del bloque 1**: `docs/19` §18.20 dice que «quedan definidas, sin construir», y su contenido no está en el
  repositorio. Y **el hueco de la D4** en esa serie (el bloque 1 cita D1 b, D2, D3 y D5): se conserva como hueco, sin
  atribuirle contenido.
- TP-1, TP-2, TP-3, TP-5, TP-7, TP-11 y TP-16; E1-S, E1-P y E3; E2 en producción; A′ y B′ del proyecto de pruebas de E2-0;
  el tratamiento de C-89 y F-1 a F-3; H-14, H-16, H-21 y H-24; DEP-30.
- La clasificación del detalle de actividad, el alcance de un cambio, añadir desde la agenda y la coincidencia nueva al
  editar.
- **Si las pantallas de versiones y de papelera de la Fase 3 necesitan la entrega B**, que `docs/19` §12.3 incluye en ella
  («migración, campos nuevos, borradores, versiones y papelera»), y si los campos nuevos que necesita la Fase 3
  (`vista`, `choques`, categorías) pueden llegar antes. No está decidido en ningún sentido.
- **A qué fase o entrega corresponde** el resto de lo que `docs/18` §15, `docs/19` §16.2 (y su §2.6 y §18.3) y `docs/20`
  §16.2 ponían en la «Fase 4».
- **El registro de E2-0 en el repositorio**: se ejecutó el 2026-11-22 en un Supabase independiente (45/45), pero su
  evidencia está en el scratchpad de la sesión y en las copias descargadas por Josué, no en el repositorio.

### C-92 — ✅ DECIDIDA POR JOSUÉ (2026-11-28) · El alcance de la Fase 3 de Horarios sin la entrega B: versiones, papelera, recuperar, el estado de un horario nuevo, y adónde van `vista`, `choques` y las categorías

La auditoría de solo lectura del Paso 0 de la Fase 3 (`docs/claude/horarios-fase3-paso0-auditoria-2026-11-28.md`, sobre
`908801c`) encontró que la entrega B no puede empezar (TP-4 y TP-12 abiertas, `versionMinima` sin fijar, P4 sin instalar en
producción) y que dos preguntas de C-91 (si versiones y papelera necesitan la B, y si `vista`, `choques` y las categorías
pueden llegar antes) impedían ordenar la Fase 3.

**Josué decide (2026-11-28):**
1. **Versiones manuales en la Fase 3**, con su escritura protegida (el historial `horarioVersiones:<aparato>` de DEP-31) y
   pruebas específicas. Responde, para las versiones, a la pregunta de C-91: **no esperan a la entrega B**.
2. **La papelera de horarios se aplaza** hasta que E1-P permita garantizar una recuperación segura (hoy la papelera no tiene
   red de rescate: D1 b de C-90). Mientras tanto, «Eliminar» sigue como hoy (permanente, con su aviso).
3. **Recuperar una versión** es **una operación protegida**, guardando **antes** una copia automática (`restauracion`) del
   estado de ahora; si esa copia no se puede guardar o comprobar, no se recupera nada (`docs/19` §18.7). No usa borrador.
4. **Los horarios nuevos nacen desactivados** (también los duplicados, como ya decía `docs/20` §7.3).
5. **`vista`, `choques` y las categorías quedan fuera de la Fase 3** (campos nuevos y su funcionalidad). **No desaparecen**:
   su sitio es el de abajo.

**Adónde va cada una** (solo lo que tiene fundamento escrito; lo demás queda **pendiente de decidir**, sin inventarlo):

| Pieza | Con fundamento | Pendiente de decidir |
|---|---|---|
| **`vista`** (`horario.vista`: `desde`, `hasta`, `diasOcultos`) | El **campo** es de la **entrega B** («la versión 2 de verdad: migración, campos nuevos…», `docs/19` §12.3; campo NUEVO de §2.3). **«⋯ → Días»** (`diasOcultos`) está en el **editor del borrador** (`docs/20` §11.2), que es de la **Fase 4** (B2 de C-91) | **«⋯ → Vista»** de la agenda (el rango de horas elegido a mano, `docs/20` §4 y §5.4): era de la Fase 3 y sale de ella; su nueva fase no está decidida. En la Fase 3, el rango de la semana **se calcula** (de la primera a la última actividad, con margen) y nunca esconde nada |
| **`choques`** (registro `historicos` / `revisados`, `docs/19` §2.8 y §5.3) | El **registro** y el marcado de los choques existentes al migrar (`origen: 'migracion'`) son de la **entrega B** (`docs/19` §12.4; `docs/17` C4 los sitúa en las «Fases 2 y 7»). **«Resolver»** abre el borrador (`docs/20` §10.2): necesita el borrador (entrega B) y el editor nuevo (Fase 4). Que la importación deje de forzar (`docs/19` §5.4) es de la **Fase 5**, y el Asistente, de la **Fase 6** | La pantalla **«Revisión → coincidencias antiguas»** con «Mantener así» (`docs/20` §7.5 y §10.2); el reparto de «el choque único y el bloqueo» (`docs/18` §15, pendiente desde C-91); la coincidencia nueva al editar (sin clasificar en C-91); cuándo desaparece «Ponerlo igualmente» del editor actual (`docs/17` C4 lo liga a la migración). ⚠️ **Y la comprobación al activar** (abajo) |
| **Categorías** (`horarioTop.categorias`, `actividad.categoriaId`, `docs/19` §2.6 y §14.8) | Los **campos** son de la **entrega B** (`docs/19` §12.3; NUEVOS en §2.2 y §2.4). Elegir la categoría de una actividad está en la hoja del **editor del borrador** (`▸ Más opciones → Categoría`, `docs/20` §11.2): **Fase 4** («edición avanzada de actividades», B2) | **Crear, editar y borrar categorías** (Anexo §6, `docs/19` §14.8): no hay pantalla diseñada ni fase. Llevar la paleta a `tokens.js` (`docs/19` §2.6): pendiente de repartir desde C-91. La categoría en el detalle de actividad (`docs/20` §5.3 y §9.1): el detalle está sin clasificar (C-91) |

**Lo que esta entrada NO cierra** (sigue pendiente de Josué):
- ⚠️ **La comprobación de coincidencias al activar un horario.** El Anexo §4 de `docs/17` (decisión cerrada) exige
  «comprobar también los conflictos antes de activar un horario», y con el punto 4 **todo horario nuevo tiene que
  activarse**. La lectura que respeta las dos partes (regla 49): lo que sale de la Fase 3 es el **campo** `choques` y sus
  pantallas; una comprobación **calculada y sin guardar nada**, con las reglas que ya existen, sí bloquea al activar y al
  recuperar del archivo. **Se aplica esa lectura como propuesta y Josué la confirma** antes de construir el paso que activa.
- **Si la Fase 3 puede cerrarse sin la papelera** (que B2 de C-91 pone dentro de ella) o espera a E1-P.
- TP-4, TP-12, `versionMinima`, TP-5, TP-7; **D6 y D7 del bloque 1** (su contenido sigue sin estar en el repositorio:
  comprobado el 2026-11-28 en todas las ramas disponibles, en los mensajes de commit, el CHANGELOG y el HANDOFF; las D6 y D7
  que aparecen son de otras series —la corrección de los chatbots y la especificación de la Entrega 3—); E1-S, E1-P, E3 y E2
  en producción.
- El **formato** con que se guarda el contenido de una versión de la v1, para que la entrega B lo lea (se diseña en el paso de
  versiones).

#### C-92 · continuación — ✅ DECIDIDA POR JOSUÉ (2026-11-29) · La comprobación al activar un horario (Paso 2 de la Fase 3)

**Confirma la propuesta de arriba** («una comprobación calculada y sin guardar nada… sí bloquea al activar»): *«antes de
activar un horario, calcular sus coincidencias con los demás horarios activos y mostrar los conflictos detectados, sin
guardar ni modificar nada durante ese cálculo»*. Revisado el informe del Paso 2
(`docs/claude/horarios-fase3-paso2-coincidencias-al-activar-2026-11-29.md`), **Josué decide:**

1. **N-1 es la validación común de antes contra después.** No es «usar el detector que ya existe»: es comparar la situación
   **anterior** con la **posterior** a la operación y **no dejar introducir coincidencias nuevas**. Es lo que ya decían
   `docs/17` Anexo §4 (se conservan las históricas, se bloquean las nuevas) y `docs/19` §5.3–§5.4 (lo histórico no bloquea;
   «Nuevo bloqueado» no se guarda nunca). Al activar: las coincidencias de la agenda de ahora y las de la agenda que habría
   después, día a día y desde hoy; **bloquean las que están después y no antes**; las que estaban en las dos no bloquean.
   🔎 «N-1» **no es** el N1 de `docs/19` §0.2 (el normalizador que descarta campos) ni la fase N1 de navegación.
2. **Coincidencias dentro del propio horario.** No se compara un horario consigo mismo como si fueran dos horarios
   distintos (no hay «X coincide con X»), pero **tampoco se ignoran**: se aplica N-1. Dos actividades del horario que se
   activa que coinciden entre sí **no están en la agenda de antes y sí en la de después**, así que son nuevas y **bloquean**,
   con su propia frase: «X tiene actividades que coinciden entre sí en N momentos de la semana». 🔄 **Sustituye** a lo que
   proponía la primera versión del Paso 2 («las internas se enseñan y no bloquean»), que Josué no aprobó tal cual.
3. **Fechas.** Se comprueba **de hoy en adelante** y **dentro de la vigencia real** del horario (`desde`/`hasta`). Una
   coincidencia que solo existió en el pasado no bloquea. El defecto de las fechas imposibles (`'2026-13-40'`, comparación como
   texto) **sigue sin corregir**: es independiente.
4. **Esta entrada** es la continuación de C-92: no reescribe las anteriores.
5. **Recuperar del archivo se aplaza al Paso 4**, y entonces **lo deja desactivado** (`docs/20` §7.3); la comprobación de
   activación se ejecuta **cuando él decide activarlo**. No se conserva la recuperación activa que contradice el diseño:
   desde el Paso 2, la comprobación **no activa un horario archivado** (responde «archivado»). Los botones actuales de
   `HorarioView` («Restaurar», «Recuperar «X»») siguen llamando a `archivarHorario(…, false)`, que lo recupera activo; **se
   cambian en el Paso 4**, no antes.

**Dónde está:** `src/lib/activarHorario.js` (`comprobarActivacion`, `activarHorarioComprobado`), sin guardar nada y sin usarse
aún en ninguna pantalla; pruebas en `scripts/test-activar-horario.mjs` (referencia: el recorrido día a día del antes y el
después restados).

**Josué aprueba además (2026-11-29, revisión final del Paso 2):**
6. **La frase de las coincidencias internas** se mantiene: «X tiene actividades que coinciden entre sí en N momentos de la
   semana».
7. **N-1 sin excepciones**: un horario desactivado con coincidencias internas nuevas respecto al estado anterior **no se puede
   activar hasta corregirlas**. No hay forma de saltarse el bloqueo.

#### C-92 · paso 4 — 🔎 RESUELTA CON LA LECTURA QUE RESPETA LAS DOS PARTES (regla 49, 2026-11-29) · Los «Restaurar» de Horario y el «no tocar el editor»

**La contradicción.** El encargo del paso 4 (acciones de gestión) dice a la vez «no modificar el comportamiento del editor
actual» y «no permitir que horarios archivados se editen o activen directamente». El punto 5 de C-92 ya decía que los botones
«Restaurar» (Opciones avanzadas → Archivados) y «Recuperar «X»» (Horario sin ningún activo) de `HorarioView`, que llaman a
`archivarHorario(…, false)` y devuelven el horario **activo** sin comprobar nada, «se cambian en el Paso 4».

**La lectura que respeta las dos partes.** Esos dos botones son de **gestión**, no del editor (la cuadrícula, sus clases,
franjas y estructura, que no se tocan). Se cambian para que **recuperen desactivado**, con la misma función que «Recuperar»
de Mis horarios (`aplicarAccionDeGestion(…, 'recuperar')`, `src/lib/gestionHorarios.js`); la etiqueta «Restaurar» se queda (la
prueba de E3 F5 la exige) con una línea que dice que vuelve desactivado y se activa desde Mis horarios. Como Horario sin activos
ya no puede enseñar el recuperado, su pantalla vacía dice cuántos desactivados hay y lleva a Mis horarios. `archivarHorario`
**no cambia** (lo usan otras pruebas; con `false` sigue devolviéndolo activo, por eso ninguna pantalla la usa ya para recuperar).

**Lo que se queda como está (pendiente de Josué):** el «Duplicar» / «Duplicar para otro curso» de Opciones avanzadas sigue
llamando a `duplicarHorario`, que deja la copia **archivada** (GE F2). No activa nada (no choca con N-1), pero no es «desactivada»
como dice el punto 4 de C-92; el «Duplicar» de Mis horarios sí la deja desactivada. Unificarlos cambia el comportamiento de
Opciones avanzadas y queda para que él lo decida.

**Dónde está:** `src/lib/gestionHorarios.js`, `src/views/MisHorariosView.jsx`, `src/views/HorarioView.jsx`; informe
`docs/claude/horarios-fase3-paso4-gestion-2026-11-29.md`; pruebas `scripts/test-gestion-horarios.mjs`, la sección 6 de
`scripts/test-mis-horarios-vista.jsx` y la sección «Horarios F3 · paso 4» de `scripts/test-app-real.mjs`.

#### C-92 · paso 5 — 🔎 RESUELTA CON LA LECTURA QUE RESPETA LAS DOS PARTES (regla 49, 2026-11-29) · Crear desde Mis horarios sin una segunda creación ni tocar la de Horario

**La contradicción.** El punto 4 de C-92 dice que **los horarios nuevos nacen desactivados**, y el encargo del paso 5 pide crear
desde Mis horarios con un horario desactivado. Pero también dice «no introducir una segunda implementación de creación» y «no
modificar el editor actual salvo que sea imprescindible». La creación que ya existe (`CrearHorario` + `crearDesdePlantilla`, en
`HorarioView`: la pantalla vacía «Crear mi primer horario» y «Otro horario» de la edición) deja el horario **activo**, y Horario
solo enseña los activos: si naciera desactivado ahí, desaparecería de la pantalla en la que se acaba de crear.

**La lectura que respeta las dos partes.** Mis horarios usa **la misma** creación: el formulario `CrearHorario` (exportado, sin
cambiarlo) y `crearDesdePlantilla`, a través de `crearHorarioNuevo` (`src/lib/gestionHorarios.js`), que solo cambia el estado
del resultado a `activo: false, archivado: false`. Se guarda por el `onCambiar` de siempre (`snapshotAndSave({ horarioTop })` →
escritor protegido) y el editor de siempre se abre sobre él **cuando el guardado ha llegado** (si queda pendiente, cuando
llegue; si falla, no se abre). La creación de `HorarioView` **no cambia** y sigue dejándolo activo.

**Lo que se queda como está (pendiente de Josué):**
- La creación desde Horario («Crear mi primer horario», «Otro horario») sigue naciendo **activa**, en contra del punto 4 de C-92.
  Cambiarla obliga a tocar el editor (Horario dejaría de enseñar lo recién creado) y queda para que él lo decida, junto con el
  «Duplicar» de Opciones avanzadas (paso 4).
- El formulario pregunta «De qué es» (el tipo) y su botón dice «Crear»; `docs/20` §8.2 dice que el tipo no se pregunta ahí y que
  el botón es «Empezar». Es el formulario de siempre: no se ha cambiado.
- `docs/20` §8.2 abre el **editor del borrador** (§11.2); sin la entrega B no hay borradores, así que se abre el editor de
  siempre (como «Editar», paso 3) y «Sin terminar» no existe.

**Dónde está:** `src/lib/gestionHorarios.js`, `src/views/MisHorariosView.jsx`, `src/views/HorarioView.jsx` (solo `export`);
informe `docs/claude/horarios-fase3-paso5-creacion-2026-11-29.md`; pruebas: sección 10 de `scripts/test-gestion-horarios.mjs`,
sección 7 de `scripts/test-mis-horarios-vista.jsx` y la sección «Horarios F3 · paso 5» de `scripts/test-app-real.mjs`.

#### C-92 · paso 6 — 🔎 RESUELTA CON LA LECTURA QUE RESPETA LAS DOS PARTES (regla 49, 2026-11-29) · La vista Día sin segundo motor y sin adelantar lo que no está decidido

**La contradicción.** El encargo del paso 6 pide «implementar o completar la vista Día de acuerdo con `docs/20`», y `docs/20`
§5 pone en esa pantalla también cosas que el mismo encargo (o C-91/C-92) deja fuera: añadir algo desde la agenda y marcar o quitar
un día libre (§5.5, **sin clasificar en B2**, C-91), exportar (§5.6, **Fase 4**, D-H7), `⋯ → Vista` (**fuera de la Fase 3**,
C-92) y llevar a Día lo que hoy está en la vista Hoy (`▸ Para hoy`, el `⋯` con plan, avisos e informe). Y el encargo dice además
que «Hoy» siempre es la fecha actual, que no se adelanten funciones de otras fases y que no haya controles que no hagan nada
(regla 8).

**La lectura que respeta las dos partes.** Se construye la vista Día de `docs/20` §3, §5.1–§5.3 y §12.3 **con lo que ya existe**:
la línea de tiempo proporcional (64 px por hora, huecos de más de 90 minutos resumidos en «libre hasta …», la línea de ahora solo
hoy), la chapa de procedencia solo con más de un horario ese día, las coincidencias **calculadas** con `seSolapan` (contorno
discontinuo y «Coincide»; no se guarda nada), «Cambiado este día» / «Añadido este día», «No hay este día» tachado, «Día libre ·
…», «Sin hora», «Ahora» y «Después» solo hoy, la cabecera «Hoy · …» / «Mañana · …» con ‹ › de 44 px, «Hoy» solo fuera de hoy y
la fecha que se toca para elegir otro día (`CambiarFecha`). Todo sale de `resolverDia` a través de `lineaDeTiempoDelDia`
(`src/lib/lineaDeTiempoDia.js`, pura): **no hay un segundo motor** ni regla propia de vigencia. Lo que no está decidido **no se
pinta** (ni un control decorativo):
- Sin «Añadir solo este día», «Añadir al horario…», «Marcar este día como libre» ni «Quitar el día libre» (§5.5, B2): el día libre
  se ve, pero no se quita desde aquí. Tampoco se deshace una cancelación desde la lista «No hay este día».
- Sin `⋯` en la cabecera: exportar es de la Fase 4, `⋯ → Vista` está fuera, y plan, avisos, informe y `▸ Para hoy` siguen en la
  vista **Hoy**, que no cambia (es la vista por defecto, HT F6). Moverlos y quitar lo duplicado es del cierre de lo construido.
- Sin el gesto de deslizar para cambiar de día (`useDeslizarParaCambiar`, §3): `docs/20` lo da como atajo y los botones como la
  forma principal; añadir una zona de gesto nueva amplía el mapa del Motion System (sellado) y se deja para cuando se decida.
- La entrada por defecto por debajo de 1024 px sigue siendo **Hoy**, no Día (§3): cambiarla cambiaría lo que ve al abrir Horario.
- El detalle al tocar una actividad es el de siempre (`PanelBloque`): el detalle nuevo (§9.1) está sin clasificar (B2).
- Lo cancelado va en su lista aparte, tachado, y no dentro de la línea de tiempo (no ocupa sitio ni parece coincidir).

**Una diferencia que ya existía y se mantiene.** Inicio y la vista Hoy (`agendaCompleta`) esconden las actividades apagadas
«para hoy» (`visibleEn(act, 'hoy')`: oculta, archivada o con esa visibilidad apagada); Horario (Semana, Día y Agenda) enseña todo
lo que da `resolverDia`, como antes. Con todas las actividades visibles, Día e Inicio cuentan las mismas clases de hoy.

**Dónde está:** `src/lib/lineaDeTiempoDia.js`, `src/views/HorarioView.jsx` (`VistaDiaHorario`); informe
`docs/claude/horarios-fase3-paso6-vista-dia-2026-11-29.md`; pruebas: `scripts/test-vista-dia-horario.jsx` y la sección
«Horarios F3 · paso 6» de `scripts/test-app-real.mjs`.

#### C-92 · paso 7 — 🔎 RESUELTA CON LA LECTURA QUE RESPETA LAS DOS PARTES (regla 49, 2026-11-29) · La vista Semana: agenda conjunta, editor intacto y sin rejilla ilegible

**Las contradicciones.**
1. `docs/20` §0.1 y §6 dicen que la «Semana» de Horario pasa a ser la agenda: por horas y con la de todos los horarios que
   cuentan. Pero la «Semana» de hoy es la cuadrícula por franjas de **un** horario, y esa cuadrícula es también **el editor**
   («Editar horario», y lo que abre «Editar» desde Mis horarios). El encargo prohíbe tocar la creación y las acciones, y C-91
   dice que la Fase 3 no puede dejar horarios que no se puedan rellenar.
2. `docs/20` §4 pide, desde `lg`, una rejilla de siete columnas proporcional. Pero la aplicación vive en una columna de
   `max-w-md` (unos 448 px) **en todos los tamaños**: medido en Chromium a 1280 px, cada día salía de 48 px y los nombres,
   cortados a «08…». El encargo pide que la vista no resulte inutilizable y que no haya controles que aparenten funcionar.
3. §4 cuelga el rango de horas y el intervalo de `⋯ → Vista`, que está fuera de la Fase 3 (C-92), y el encargo prohíbe
   inventar un rango fijo.

**La lectura que respeta las dos partes.**
- La **Semana de consulta** es la agenda conjunta (`semanaDeLaAgenda`, `src/lib/semanaHorario.js`): siete veces la vista
  Día del paso 6 (`lineaDeTiempoDelDia` → `resolverDia`), sin segundo motor. La **cuadrícula sigue siendo el editor**: sale al
  pulsar «Editar horario» y cuando se entra desde Mis horarios a editar un horario (`editarHorarioId`), también uno
  desactivado. Nada del editor cambia.
- **Día por día en vertical, con el mapa de la semana arriba (§6.2), en todos los tamaños.** Es la representación del
  diseño que sí cabe en la columna de la aplicación. La rejilla de §4 no se pinta: ensanchar la columna en el escritorio es
  una decisión de toda la aplicación y queda para Josué.
- **Sin rango de horas**: en una lista por días no hay horas que se queden fuera ni rango que elegir. Ni `⋯ → Vista`, ni
  intervalo, ni campos nuevos (`vista`, `choques`, categorías).
- Tocar un día (en el mapa o su nombre) lo abre en la vista Día. Tocar una actividad abre el detalle de siempre, con la
  fecha de ese día para «Solo el …». ‹ › cambian de semana. «Esta semana» sale solo fuera de ella y vuelve a la de hoy.
- La chapa sale si en la semana cuenta más de un horario, y es la misma los siete días (`inicialesDistintas`, que la vista
  Día ya usaba y ahora comparten).
- La entrada por defecto sigue siendo **Hoy** (como en el paso 6): §3 («desde `lg`, Semana») cambiaría lo que se ve al abrir
  Horario y es del cierre.

**Lo que queda para decidir.** «Ver solo este» (§7.4, de Mis horarios) y «Próximos 7 días» como opción de la Semana (hoy es
la vista «Agenda», que no cambia) no se han tocado. El selector «Mis horarios» de la cabecera de Horario sigue eligiendo qué
horario se edita; en la Semana de consulta no filtra nada (la leyenda no es un filtro, §4). Quitarlo o moverlo es del cierre.

**Dónde está:** `src/lib/semanaHorario.js`, `src/views/HorarioView.jsx` (`VistaSemanaHorario`); informe
`docs/claude/horarios-fase3-paso7-vista-semana-2026-11-29.md`; pruebas: `scripts/test-vista-semana-horario.jsx` y la
sección «Horarios F3 · paso 7» de `scripts/test-app-real.mjs`.

#### C-92 · paso 8 — 🔎 RESUELTA CON LA LECTURA QUE RESPETA LAS DOS PARTES (regla 49, 2026-11-29) · El selector «Mis horarios» de Horario, y las versiones manuales sin borrador

**1 · El selector de la cabecera de Horario.** Desde los pasos 6 y 7, Día y Semana de consulta enseñan la agenda conjunta
(`docs/20` §4 y §5), pero el selector de la cabecera, rotulado «Mis horarios», seguía en pantalla y no cambiaba nada de lo
que se veía: solo elegía qué horario se edita (la cuadrícula del editor, sus franjas, «Opciones avanzadas» y el recuento de
choques). El encargo del 2026-11-29 pide quitar la ambigüedad sin inventar una decisión de producto.

**Lo que dicen los documentos:**
- La agenda es conjunta. El filtro de la agenda es **«Ver solo este»** (`docs/20` §7.4), que todavía no existe.
- La leyenda de la Semana no es un filtro (§4).
- E3 F5 pidió separar «Planificación» de «Mis horarios», y desde la Fase 3 «Mis horarios» es una pantalla propia (§7).

**Así que el selector no es un filtro, y se trata como lo que es:**
- Sale **solo donde actúa**: editando, en la Semana. Es donde está el editor, y «Editar horario» lleva ahí.
- Se rotula **«Horario que editas»**, con `aria-pressed` en el elegido.
- No sale en ninguna consulta (Hoy, Día, Semana ni Agenda), así que Día y Semana siguen las mismas reglas.
- El recuento de choques del horario elegido tampoco sale en la consulta.
- El rótulo «Mis horarios» de E3 F5 vive ahora en el acceso directo «Mis horarios ›» de la cabecera.

**No se toca:** `resolverDia`, `lineaDeTiempoDelDia`, `semanaDeLaAgenda` ni las reglas de activación. **«Ver solo este»
sigue sin hacerse**, porque su lugar y su forma son de Josué.

**2 · Versiones manuales y recuperar (C-92, puntos 1 y 3).**

**Lo que se usa:**
- **El historial que ya existía** (`historialVersiones.js`, DEP-31), sin tocarlo y sin SQL: filas `horarioVersiones:<aparato>`
  en `app_data`, con escritura condicional y nada pendiente en el aparato.
- **Para el horario, el guardado protegido de siempre** (`onCambiar` → `snapshotAndSave({ horarioTop })`, DEP-35).

**El contenido de una versión** (formato 1, para la entrega B) es:
- el objeto del horario;
- sus bloques;
- sus excepciones, incluidas las que nombran uno de sus bloques;
- las actividades que usan.

Se copia tal cual. Un día libre de todos no entra.

**Recuperar va en este orden, y cada paso exige el anterior:**
1. Lo de ahora tiene que estar confirmado en la cuenta (`escritorAlDia`).
2. El historial tiene que leerse entero y poder modificarse.
3. La versión tiene que existir, ser de ese horario, entenderse y no estar sin resolver.
4. Recuperarla no puede introducir coincidencias nuevas. Se comprueba con N-1 (`comprobarActivacion`, sin cambiarla), solo si el
   horario cuenta en la agenda.
5. Se guarda y se confirma la copia `restauracion` de lo de ahora. Si ya había una automática igual, se reutiliza.
6. Lo de ahora tiene que seguir siendo lo copiado.
7. Se escribe el horario con el guardado protegido.

Si la copia no se confirma, no se escribe nada. Si el guardado del horario no llega, el horario sigue como estaba y la copia
queda como una versión de más, inofensiva (`docs/19` §18.7, tabla).

**Al recuperar:**
- Se conservan el `id` del horario, `activo`, `archivado` y `creadoEn`: recuperar ni activa ni desactiva.
- Las actividades borradas que la versión usa se rehacen. Las que existen no se tocan.

**Diferencias con `docs/20` §11.4, y por qué:**
- **Sin borrador ni «Revisar y guardar».** Lo manda C-92, punto 3: en su lugar hay una confirmación con lo que cambia y con el
  aviso de la copia.
- **Es una subpantalla de Mis horarios y no una hoja**, como «Editar».
- **No hay renombrar ni eliminar una versión tuya.** El escritor las tiene, pero el encargo no las pide, y no se pinta lo que
  no hace nada (regla 8).
- **No hay «2 copias iguales» ni el aviso de «sin confirmar» en cada fila.** Lo sin confirmar se dice en el aviso, con
  [Reintentar].
- **Los automáticos son solo los de restauración.** No hay versiones `confirmacion` (no hay borrador que confirmar) ni
  `migracion`.
- **Las copias de conflicto (`conflicto`) no salen en las versiones de un horario.** Son el `horarioTop` entero, no un horario.

**Sigue aparte:** la papelera (E1-P), los borradores (entrega B), `vista`, `choques` y las categorías. Tampoco cambian la lógica
N-1 ni los dos «Duplicar».

**Dónde está:**
- `src/lib/versionesHorario.js`, `src/views/VersionesHorarioView.jsx`;
- `src/views/MisHorariosView.jsx`, `src/views/HorarioView.jsx` (el selector) y `src/App.jsx`;
- el informe `docs/claude/horarios-fase3-paso8-versiones-2026-11-29.md`;
- las pruebas: `scripts/test-versiones-horario.mjs`, `scripts/test-versiones-horario-vista.jsx` y la sección «Horarios F3 ·
  paso 8» de `scripts/test-app-real.mjs`.

#### C-92 · paso 9 — 🔎 AUDITORÍA DE CIERRE DE LA FASE 3 (2026-11-29) · Lo corregido, lo que falta y lo que decide Josué

**Defectos corregidos** (dentro del alcance, sin cambiar ninguna decisión):
1. **Una clase movida o duplicada a un día de OTRO horario desaparecía de la agenda.** Ocurría desde la agenda conjunta
   (pasos 6 y 7): el detalle de una clase ofrecía en «Mover a…» y «Duplicar en…» los días del horario elegido para editar,
   y `moverBloque` no lo comprobaba. Ahora:
   - el detalle ofrece los días del horario de la clase;
   - `moverBloque` y `duplicarBloque` rechazan una columna ajena (`ERROR_DIA_DE_OTRO_HORARIO`).
2. **Hoy enseñaba solo el horario elegido**, y desde el paso 8 ese horario ya no se veía. Ahora Hoy es la agenda conjunta
   (`horarioId: null`), como Día y Semana.
3. **«Ponlo en mi horario» (el plan de estudio)** no decía en qué horario ponía las sesiones. Ahora lo nombra.

**Lo que falta de la Fase 3** (B2 de C-91 y `docs/20` §7.3, §7.4 y §11.4). Ningún encargo lo ha construido:
- **«Cambiar nombre y fechas»**: no hay forma de cambiar el nombre ni la vigencia de un horario.
- **«Eliminar» en Mis horarios**: sigue solo en Opciones avanzadas del editor, permanente.
- **Renombrar y eliminar una versión tuya.**
- **El cierre de lo construido** (paso 10 del orden del paso 0b): quitar lo duplicado de la pantalla antigua (la vista
  «Agenda», el plan, los avisos y la mochila dentro de Hoy), «Semanas A/B» (TP-5) y los barridos.

**Lo que decide Josué** (sin decidir, no se inventa):
- si la Fase 3 se cierra sin la papelera (E1-P);
- la creación desde Horario, que nace activa (paso 5), y el «Duplicar» de Opciones avanzadas, que deja la copia archivada
  (paso 4);
- «Ver solo este», la vista con la que se entra, juntar «Próximos 7 días» con Semana, y el gesto;
- la rejilla de escritorio, que exige ensanchar la aplicación (paso 7);
- el formulario de crear (el tipo y «Crear» frente a «Empezar», paso 5).

**Fuera de la Fase 3, por decisión expresa:**
- `vista`, `choques`, las categorías y el rango de horas a mano (C-92);
- que la importación respete N-1 (Fase 5, C-92);
- la papelera (E1-P);
- los borradores (entrega B).

**Riesgo fuera de Horarios, sin tocar:** el indicador global de sincronización puede decir «0 cambios sin guardar» mientras
dura su tiempo mínimo a la vista. El texto se recalcula con la cuenta de ahora (`estadosAsincronos.js`, MS F16).

**Dónde está:**
- el informe `docs/claude/horarios-fase3-paso9-cierre-2026-11-29.md`;
- las pruebas `scripts/test-cierre-fase3-horarios.jsx` y la sección «Horarios F3 · paso 9» de `scripts/test-app-real.mjs`.

#### C-92 · B-1 a B-4 — ✅ AUTORIZADO POR JOSUÉ (2026-11-30) · N-1 en cualquier cambio del horario, y crear, pegar y duplicar desactivados

La revisión de bloqueos (`docs/claude/horarios-fase3-revision-final-bloqueos-2026-11-30.md`) reprodujo que N-1 solo protegía
**activar**. Josué autoriza ese día corregir B-1 a B-4 y fija como cerrado:
- los horarios nuevos nacen desactivados;
- N-1 compara el antes con el después y bloquea las coincidencias nuevas o agravadas;
- ninguna excepción esquiva N-1.

**Qué se ha hecho:**
1. **B-1 · una sola regla para cualquier cambio.**
   - Es `comprobarCambio(antes, despues)` (`src/lib/activarHorario.js`): el MISMO comparador (`compararElDia`) y los
     mismos días (`diasQueMirar`) que al activar. No hay un segundo N-1.
   - **Bloquea:**
     - las coincidencias **nuevas**, internas o externas;
     - las **agravadas**: la misma pareja de actividades, solapándose más minutos.
   - **Deja pasar:**
     - lo que ya estaba igual o menos;
     - lo que no cambia la agenda.
   - **Qué se mira:** desde hoy y dentro de la vigencia, con excepciones y semanas alternas.
   - Recuperar una versión usa esta misma función, que sustituye a su comprobación propia.
   - Activar trata también como bloqueo las agravadas. En la práctica no se dan al activar, porque lo que se activa no
     estaba antes en la agenda.
   - **Corrección de la identidad:** la clave exacta de un evento ya no lleva el `bloqueId`. Dos estados normalizados por
     separado dan ids nuevos a una clase guardada sin id. La misma coincidencia se reconoce por su pareja de clases.
2. **Dónde se aplica.**
   - **El embudo de `HorarioView`:** `onCambiar`, `onCambiarConAsignatura` y `onCrearHorario` son la puerta. Lo rechazado
     no llega a `App.jsx` y se dice con qué coincidiría (`docs/20` §10.1). Lo dice en el panel que lo pidió y en un aviso
     que se queda hasta cerrarlo.
   - **La red de `App.jsx`:** `snapshotAndSave` y `guardarOperacionProtegida` comprueban antes de tocar nada. Lo rechazado
     no escribe ninguna clave de la llamada.
   - **No pasan por la red:**
     - Deshacer, porque devuelve, paso a paso, estados que ya existieron;
     - lo que llega de la cuenta, porque lo escribió otro aparato.
3. **«Ponerlo igualmente» ya no existe.**
   - Ninguna pantalla pasa `forzar` a añadir, mover o duplicar.
   - Editar lo fuerza a `false`.
   - El `forzar` de las funciones puras se queda, porque sus pruebas lo usan. Lo que dejaría pasar lo para N-1 al guardar.
   - «Copiar día · Sustituir» se queda: no salta ninguna coincidencia, porque su resultado pasa la puerta. Solo se ofrece
     cuando lo que impide copiar es que ese día ya tiene clases.
4. **B-2 · crear desde Horario.** «Crear mi primer horario» y «Otro horario» usan `crearHorarioNuevo`, la misma creación
   que Mis horarios.
   - El horario nace **desactivado**.
   - Se abre el editor sobre él: se edita como desde Mis horarios.
   - Se dice: «Se ha creado «X», desactivado…», con el camino a Mis horarios.
   - Esto resuelve lo que C-92 · paso 5 dejó pendiente.
5. **B-3 · pegar un horario copiado.**
   - `importarHorario` deja **desactivado** todo horario que añade, en los dos modos.
   - Lo que pega en un horario que ya existía pasa la puerta.
   - No es la importación de la Fase 5.
6. **B-4 · «Duplicar para otro curso»** (y el «Duplicar» de un archivado) usa `aplicarAccionDeGestion(…, 'duplicar')`.
   - La copia es independiente y **desactivada**.
   - Esto resuelve lo que C-92 · paso 4 dejó pendiente.
   - `duplicarHorario` no cambia: sus pruebas siguen.

**Lo que no se ha hecho** (otro encargo): «Cambiar nombre y fechas», «Eliminar» en Mis horarios, renombrar y eliminar
versiones, la papelera, la Fase 4 y la Fase 5.

**Dónde está:**
- el informe `docs/claude/horarios-fase3-correccion-bloqueos-B1-B4-2026-11-30.md`;
- las pruebas `scripts/test-n1-cambios-horario.mjs` y la sección «Horarios F3 · B-1 a B-4» de `scripts/test-app-real.mjs`.

#### C-92 · Deshacer con N-1 — ✅ AUTORIZADO POR JOSUÉ (2026-11-30) · Deshacer también pasa N-1, completo, a medias o nada

La entrada «B-1 a B-4» dejaba Deshacer fuera de N-1 porque «devuelve estados que ya existieron». **Josué no acepta esa
justificación** (2026-11-30): desde que se guardó la foto de un paso, otros horarios han podido cambiar, y una coincidencia
que entonces no existía puede aparecer al deshacer. Esta entrada **corrige** ese punto de la anterior. No toca ninguna otra
decisión.

**Comportamiento decidido** (vinculante):
- **Caso A:** si todo se puede deshacer, se deshace entero.
- **Caso B:** si solo una parte, se deshace esa parte y la otra se queda intacta. Se dice qué sí y qué no, y **el paso sigue
  en Deshacer**.
- **Caso C:** si nada, no se toca nada, se dice por qué y el paso sigue.

**Qué se ha hecho:**
1. **La regla es la de siempre.** `planDeshacerHorario` (`src/lib/deshacerHorario.js`) usa `comprobarCambio`: la agenda
   entera de ahora contra la que quedaría, de hoy en adelante, con internas, externas y agravadas. No hay excepción para
   Deshacer.
2. **Las partes.** Un paso de Deshacer vuelve a la **foto** del horario guardada en él. Se parte por horario, que es la unidad
   mínima coherente: un horario con sus clases y sus excepciones.
   - Una clase que cambió de horario une los dos horarios en una sola parte.
   - «El resto» de lo que guarda el horario (avisos, mochila, lo completado…) es otra parte.
   - Las actividades vuelven como en la foto, salvo las que sigue usando una clase que se queda.
   - **Cómo se elige:** primero el paso entero. Si no pasa, parte a parte en un orden fijo; cada una se acepta solo si lo
     acumulado, contra lo de ahora, sigue pasando N-1.
3. **El paso pendiente (caso B).** El paso se queda arriba en la pila:
   - con su **misma foto** del horario, así que la próxima vez solo queda lo rechazado;
   - sin las otras claves, que ya se deshicieron.
   - En el caso C ni se toca.
4. **Las operaciones protegidas** (crear con una asignatura nueva, borrar una asignatura) son **una sola unidad**: el
   horario y Estudios van juntos en la misma operación del servidor. Se comprueban enteras; si no pasan, no se toca nada y el
   paso sigue.
5. **Los avisos** dicen qué se ha deshecho, qué no y con qué coincidiría. `avisoDe` acepta un aviso ya redactado, que se
   queda más tiempo a la vista.

**Sigue sin pasar por N-1:** lo que llega de la cuenta (lo escribió otro aparato). Y Deshacer sigue bloqueándose si otro
aparato escribió después (E1).

**Dónde está:**
- el informe `docs/claude/horarios-fase3-deshacer-n1-2026-11-30.md`;
- las pruebas `scripts/test-deshacer-horario.mjs` y la sección «Horarios F3 · Deshacer con N-1» de
  `scripts/test-app-real.mjs`.

#### C-92 · funciones finales — ✅ AUTORIZADO POR JOSUÉ (2026-11-30) · «Cambiar nombre y fechas», «Eliminar» en Mis horarios, y renombrar y eliminar versiones

Josué autoriza implementar las tres funciones que la revisión de bloqueos clasificó como obligatorias pendientes (O-1 a
O-3). **No es el cierre de la Fase 3**: después habrá una auditoría final independiente.

**Qué se ha hecho:**
1. **«Cambiar nombre y fechas»** (`cambiarNombreYFechas`, `src/lib/gestionHorarios.js`), en el `⋯` de los activos y
   desactivados, como dice `accionesDeEstado`. Un archivado no la tiene: primero se recupera.
   - **Nombre:** sin espacios a los lados y no vacío.
   - **Fechas:** vacías o un día que **existe**. Una imposible («2026-13-40») se rechaza y se dice cuál. Un fin anterior al
     inicio, también.
   - **Qué cambia:** solo `nombre`, `desde` y `hasta` de ese horario. Mismo id, mismas clases, ningún campo nuevo.
   - **N-1:** la misma `comprobarCambio`. Cambiar fechas que meten coincidencias nuevas o agravadas no se guarda; cambiar
     solo el nombre no se bloquea nunca. Después, la red de `App.jsx`.
2. **Las fechas imposibles, con la lectura que respeta las dos partes (regla 49).** El encargo pide «corregir el problema
   conocido» y a la vez «respetar el modelo de fechas y las reglas actuales de vigencia, sin cambiar el modelo».
   - **Ningún camino de la pantalla puede ya guardar una fecha imposible**, y una que ya estuviera guardada se ve y se
     corrige con el formulario («La fecha de fin guardada («2026-13-40») no existe»).
   - **El motor NO cambia cómo lee una fecha imposible ya guardada** (la compara como texto, como hasta ahora; N-1
     reproduce el mismo borde). Cambiarlo movería la agenda de ese horario sin que nadie lo pida: podría meter
     coincidencias, si la fecha pasara a «sin límite», o esconder clases, si pasara a «no vigente».
   - Queda anotado como riesgo.
3. **«Eliminar» en Mis horarios** (`eliminarDesdeMisHorarios`), en los cinco estados.
   - Es la operación del editor: `eliminarDeVerdad`, con su confirmación de `impactoEliminarHorario`.
   - **Permanente**, como decide C-92 punto 2. La confirmación lo dice, y que no pasa por «Eliminados recientemente».
   - Sin papelera, que sigue aplazada hasta E1-P.
   - Solo el horario de esa tarjeta, por su id.
   - Por el guardado de siempre, y sin decir «eliminado» antes de que llegue.
4. **Renombrar y eliminar una versión tuya** (`renombrarVersion`, `eliminarVersion`, `src/lib/versionesHorario.js`, con el
   escritor del historial que ya existía).
   - Un `⋯` solo en las versiones tuyas, sin nada sin resolver, con el historial modificable y sin otra cosa en marcha.
   - Las automáticas no se pueden renombrar ni eliminar. Tampoco la copia previa a recuperar: el escritor también lo
     rechaza.
   - La confirmación es la de `docs/20` §11.4.
   - Ninguna de las dos toca el horario.

**Lo que no cambia:** la papelera (E1-P); `vista`, `choques` y las categorías; las Fases 4 y 5.

**Dónde está:**
- el informe `docs/claude/horarios-fase3-funciones-finales-2026-11-30.md`;
- las pruebas `scripts/test-funciones-finales-horarios.mjs` y la sección «Horarios F3 · funciones finales» de
  `scripts/test-app-real.mjs`.

#### C-92 · cierre de la Fase 3 — 🗂 TERMINADA CON LIMITACIONES DOCUMENTADAS (2026-12-04) · Conclusión B, sin integrar ni publicar

**Qué se cierra:** la Fase 3 de `docs/17` §13 (Horario · Mis horarios · vista semanal · gestión de cada horario), con los
pasos 1 a 9, B-1 a B-4, Deshacer con N-1 y las funciones finales de las entradas anteriores de C-92.

**Por qué se puede cerrar:**
- la auditoría definitiva da **conclusión B** (`docs/claude/horarios-fase3-auditoria-definitiva-2026-11-30.md`);
- no queda ningún requisito obligatorio sin hacer ni ningún defecto bloqueante;
- el código está a salvo en `claude/horarios-fase3-compacto` (`26dfd1e`, autorizado por Josué el 2026-12-01), con
  `verificar.sh` en verde.

**Lectura que respeta las dos partes** (regla 49): «una fase está hecha cuando se ve y se usa en la aplicación» y «la Fase 3
termina con conclusión B». Se cierra **en código y documentación**, y se dice lo que falta sin darlo por bueno:
- la revisión en el iPhone (R1), que es de Josué;
- PostgREST, Supabase real con esta rama y Safari, sin probar;
- la publicación, que exige antes la instalación en producción y la autorización de integrar en `main`.

**R-1 a R-3:** riesgos latentes en el código, **sin corregir**. El diagnóstico de solo lectura en producción del 2026-12-01
no encontró datos afectados (`docs/claude/horarios-fase3-cierre-riesgos-R1-R3-2026-12-01.md`). No cambia ninguna decisión:
P12 y `docs/19` §2.7 y §12.4 siguen como están.

**Lo que no cambia:** C-91 (el sistema de trabajo autónomo es requisito de entrada de la Fase 4, y hasta entonces se trabaja
en manual), las decisiones D1–D5, DEP-31, DEP-34 y DEP-35, y la prohibición de `horarios-protegido-deshacer.sql` e
`horarios-regla-revision.sql` en producción.

**Versión:** 3.164.3 → **3.165.0** (documentación y versión, más la corrección de la prueba FIT F25 `scripts/test-resumen-rangos.mjs`, que ahora fija su reloj; ningún cambio en el código de la aplicación).

---

### C-93 — ⏸ ABIERTA (2026-12-04) · Inicio de la Fase 4 (Constructor manual) y dónde vive el borrador

**Inicio:** Josué abre la Fase 4 con el encargo «INICIO OFICIAL — FASE 4: CONSTRUCTOR MANUAL», que define el sistema de
trabajo autónomo exigido por C-91 como requisito de entrada: bloques largos, criterios técnicos documentados, pruebas por
bloque, registro en `docs/21_HORARIOS_CONSTRUCTOR_MANUAL.md`, aviso al móvil por bloque, y parar solo ante una decisión
funcional no documentada, una contradicción, algo irreversible, un riesgo para datos o seguridad o una autorización suya.
Commits, push, `main`, Supabase y Vercel siguen exigiendo su autorización expresa. Rama local
`claude/horarios-fase4-constructor` desde `f26da00`.

**Contradicción:** `docs/19` §6.1 y el Anexo §8 de `docs/17` quieren un borrador persistente («se conservan al salir»,
`horarioBorradores`), pero su escritor es de la entrega B, que C-92 deja sin poder empezar (TP-4, TP-12, `versionMinima`,
P4). Igual con «este día y los siguientes», la vigencia por actividad, las categorías y `diasOcultos` (modelo v2).

**Lectura provisional que respeta las dos partes:** el motor del borrador (`src/lib/borradorHorario.js`) no depende de dónde
se guarde. Se pregunta a Josué la persistencia (A en memoria, B persistente ya, C esperar a la entrega B); detalle y
recomendación en `docs/21` §6. Lo que depende del modelo v2 no se ofrece en la pantalla (regla 8).

**Lo que no cambia:** C-91, C-92, N-1, DEP-31, DEP-34, DEP-35, C-84 y las decisiones sobre fechas, vigencias y excepciones.

**Resolución (Josué, 2026-12-04): opción A, el borrador vive en memoria.** Mientras el editor está abierto; al salir con
cambios sin guardar se avisa antes. Sin SQL ni claves nuevas. La persistencia llegará con la entrega B sin rehacer el
motor. La hoja ofrece solo «Solo este día» y «Todos los días»; «este día y los siguientes», la vigencia por actividad,
las categorías y `diasOcultos` esperan a la entrega B. C-93 queda ✅ decidida.

#### C-93 · cierre de la Fase 4 — 🗂 TERMINADA CON LIMITACIONES DOCUMENTADAS (2026-12-05) · sin integrar ni publicar

La Fase 4 (Constructor manual) queda hecha en código en `claude/horarios-fase4-constructor` (v3.166.0), con todo el
alcance de `docs/21` §2 que no depende del modelo v2, y `verificar.sh` en verde. **Limitaciones que no se dan por
buenas:** lo del modelo v2 espera a la entrega B (borrador persistente, «este día y los siguientes», vigencia por
actividad, categorías, `diasOcultos`); dos cuestiones de diseño de F4-6 siguen abiertas para Josué (`docs/21` §6: cuándo
preguntar el tipo con una plantilla; «Una plantilla tuya»); R-1 a R-3 sin corregir; sin probar en el iPhone, Safari,
Supabase real ni PostgREST. Integrar en `main` exige antes la instalación en producción (C-90) y su autorización. Informe
final: `docs/21` §10.

### C-94 — ✅ RESUELTA CON LA LECTURA QUE RESPETA LAS DOS PARTES (2026-12-05) · Fase 5: ¿una importación con conflictos se bloquea entera o por filas?

**Contradicción:** la política de conflictos de `docs/19` dice «Importar: se bloquea ante un conflicto y se conserva la
importación preparada». Josué (encargo del 2026-12-05) aprueba: «Se aceptan las filas válidas. Se rechazan únicamente las
filas que provoquen coincidencias nuevas o agravadas. No se rechaza un archivo entero por contener algunas filas
incorrectas.»

**Lectura que respeta las dos partes (regla 49):** el bloqueo es **por fila**. La fila que introduce una coincidencia nueva
o agravada (N-1, `comprobarCambio`, sin tocar el motor) **no entra** en el borrador y **se conserva** en la importación
preparada con su motivo, para corregirla; las válidas entran. Seguimiento: `docs/22_HORARIOS_IMPORTACION.md`.

**Lo que no cambia:** N-1, C-92, C-93 A (borrador en memoria), la confirmación del borrador (vuelve a comprobar N-1 sobre
todo), DEP-35 y que nada se incorpora sin revisión (`docs/17` §C).

### C-95 — ✅ DECIDIDA POR JOSUÉ, CON LA LECTURA QUE RESPETA LAS DOS PARTES (2026-12-05) · Fase 5: D-I1 a D-I5 de la importación

**Decisiones de Josué («Continuación autorizada», 2026-12-05):** D-I1 OCR con `tesseract.js` dentro del aparato, sin
enviar imágenes fuera (evaluar tamaño, rendimiento, consumo e iPhone; no afirmar que está validado en iPhone sin
probarlo); D-I2 elegir el horario de destino antes de importar; D-I3 la importación preparada en memoria, como el
borrador, sin guardarse sola; D-I4 duplicados detectados, no importados y mostrados con su motivo; D-I5 coincidencias entre
filas del mismo archivo detectadas, sin elegir arbitrariamente cuál conservar, presentadas para resolverlas antes de
confirmar, respetando N-1.

**Contradicciones resueltas al aplicarlas (regla 49):**
- **D-I5 contra la lectura anterior de C-94** («de dos filas que coinciden entre sí, entra la primera»): se da la vuelta.
  Ninguna de las filas que se pisan entre sí entra; las dos se muestran («Coinciden entre sí», cada una dice con cuál) y
  Josué las resuelve corrigiendo una o con «No importar» en la que elija.
- **D-I5 («antes de confirmar la importación») contra C-94** («entran las válidas; no se rechaza el archivo entero»):
  «Añadir N al borrador» añade solo las filas listas; las que coinciden entre sí, las dudosas sin revisar y las rechazadas
  se quedan en la importación preparada para después. Ninguna se elige por él y el archivo no se rechaza entero.
- **D-I2 con un horario que aún no existe:** el destino es un horario existente que se pueda editar. Para uno nuevo, se crea
  antes con «Crear un horario» (crear escribe, y la importación no escribe por su cuenta).
- **D-I4, qué es «el mismo»:** mismo día, inicio, fin y nombre (sin mayúsculas, acentos ni espacios de más). Contra el
  horario de destino tal como está en el borrador y entre las filas del archivo (se importa una).

**Lo que no cambia:** el motor de conflictos (`comprobarCambio`), N-1, C-92, C-93 A, C-94 (por filas), DEP-35 (nada se
escribe hasta «Revisar y guardar» del borrador, por el escritor protegido) y `aplicarImportacion` (sigue sin usarse en
ninguna pantalla). Seguimiento y medidas: `docs/22_HORARIOS_IMPORTACION.md` §3.1, §5 y §8.

### C-96 — ✅ DECIDIDA POR JOSUÉ, CON LA LECTURA QUE RESPETA LAS DOS PARTES (2026-12-07) · Importación: D-I9, D-I10 y D-I11

**Decisiones de Josué (2026-12-07):**
- **D-I9 B:** una sola planificación con dos temporadas (octubre a mayo; septiembre y junio). La app elige la de la fecha,
  y se puede consultar y cambiar a mano. Sin duplicar actividades.
- **D-I10:** los descansos son franjas «Descanso». Huecos de 20–30 min, descansos; de 15 min, a revisión. Ningún descanso
  sin hueco, ni confundido con una celda vacía. Se conservan al cambiar de temporada.
- **D-I11:**
  - el contexto se usa al crear el horario nuevo;
  - el título solo si está claro; si no, se pregunta el nombre y nunca se inventa;
  - «1HCS» es el grupo o clase, no el título;
  - el tipo queda registrado.

**Contradicciones resueltas al aplicarlas (regla 49):**
- **D-I10 (minutos sin contexto) contra el encargo del 2026-12-07** («no aplicar las reglas del colegio a todo»): los
  20–30 min se aplican donde están registrados (colegio e instituto, `CONTEXTOS_HORARIO`). En otro contexto, o sin
  confirmar, todo hueco se enseña a revisar y Josué lo convierte en descanso con un toque. Nunca se crea un descanso que
  él no vea.
- **D-I11 («crear el nuevo horario») contra D-I2 (destino antes de importar):** el horario nuevo se crea vacío y después
  se importa en él. En un destino sin actividades, el nombre (el título, o el que él escriba; vacío = el que tiene) y el
  tipo se toman del documento. En uno con actividades no se cambian; el contexto y el grupo se registran solo si no los
  tiene.
- **D-I9 contra «la otra hora va a las notas»** (§11 de `docs/22`): con la temporada guardada en la clase, la otra hora
  ya no va a las notas (sería el mismo dato dos veces). Si Josué corrigió las horas de la fila, sí va a las notas, como
  antes, para no perderla.

**Lo que no cambia:**
- D-I1 a D-I8 y N-1 (que ahora mira cada temporada);
- DEP-35: elegir la temporada a mano también va por el borrador y el escritor protegido;
- C-84;
- `VERSION_HORARIO` sigue en 1 (subirla es de la entrega B).

Detalle: `docs/22_HORARIOS_IMPORTACION.md` §12.

### C-97 — ✅ RESUELTA CON LA LECTURA QUE RESPETA LAS DOS PARTES (2026-12-07) · Horarios: descansos por días y la temporada que se edita

**Encargo de Josué (2026-12-07, antes de probar la Preview):** cada descanso conserva su temporada y **los días en que
existe**; no aparece donde no hay un hueco real entre dos clases; sigue siendo independiente de las actividades; sin
inventar descansos ni cambiar los criterios aprobados; sin cambios de esquema. Y comprobar que la cuadrícula del editor de
siempre (horas de octubre a mayo) no permite cambiar sin querer las horas de otra temporada.

**Lecturas tomadas (regla 49):**
- **«Los días en los que existe» contra «no cambies los criterios de detección»:** los minutos (20–30 descanso, 15 a
  revisar, contexto) no cambian. Lo que cambia es **a qué días se asigna** un hueco: antes, a los días con clase en
  *alguna* franja antes y en *alguna* después; ahora, a los días con clase en la franja de **justo** antes y en la de
  **justo** después, que es lo que D-I10 llama «hueco entre dos clases» («horas reales de fin y de inicio»). Un hueco
  que no es real ningún día no se lista. Con la foto real el resultado no cambia (los huecos de 20 y 30 min, lunes a
  viernes; el de 15 min, lunes, martes y jueves).
- **El modelo:** `fila.enDias` (1 = lunes; vacío o ausente = todos), opcional como `enTemporadas`. Es un campo del
  horario dentro de `horarioTop`: ni tabla, ni clave de `app_data`, ni SQL, ni la entrega B. Una franja de siempre no lo
  recibe (su forma y su huella no cambian), y la versión anterior lo conserva al guardar (probado con su código, copiado
  en `scripts/compat/horario-v3.167.0/`).
- **La cuadrícula:** no se rediseña. Dice «Horas de Octubre a mayo…», no enseña las franjas de otra temporada y pinta un
  descanso solo en sus días.
- **El riesgo real encontrado:** la hoja de una clase abierta desde la agenda en septiembre o junio venía con las horas
  de septiembre y junio, pero «Todos los días iguales» las escribía como horas de octubre a mayo, en silencio. Ahora
  `editarBloque` recibe la temporada en que se abrió la clase y cambia **solo** las horas de esa temporada (y comprueba
  las coincidencias con las horas de esa temporada). La hoja lo dice: «Cambias las horas de Septiembre y junio. Las de
  las demás temporadas no cambian.». Desde la cuadrícula, la temporada es la principal, como siempre.
- **Duplicar en el borrador:** la copia iba detrás de la original solo en octubre a mayo; en septiembre y junio quedaba
  encima de ella. Ahora va detrás en cada temporada.

**Lo que no cambia:** D-I1 a D-I11, N-1, DEP-35 (todo por el borrador o el escritor protegido), C-84, `VERSION_HORARIO`
en 1, y el parche I-6a sin aplicar.

Detalle: `docs/22_HORARIOS_IMPORTACION.md` §13.

### C-98 — ✅ RESUELTA CON LA LECTURA QUE RESPETA LAS DOS PARTES (2026-12-08) · Horarios: cuadrícula semanal del horario importado y su tema

**Encargo de Josué (2026-12-08):** una cuadrícula semanal (lunes a domingo arriba, horas en punto a la izquierda, cada
actividad en su día, a su hora y con su duración, sin horas dentro de la celda), el nombre entero con «(profesor)» debajo
solo si existe, sin «…» ni recortes; colores suaves y coherentes por asignatura; tema claro u oscuro elegido al importar
(claro por defecto), guardado en ese horario, que no cambia el tema de la aplicación y no duplica nada; vistas y
exportación coherentes; sin romper temporadas, días, descansos, profesores, importación, guardado protegido ni N-1.

**Lecturas tomadas (regla 49):**
- **«Sin recortar» contra «alineada a su hora y su duración»:** la escala vertical (píxeles por minuto) es **una para toda
  la cuadrícula** y crece lo que haga falta para que quepa la celda que más texto necesita; así la duración sigue siendo
  proporcional (90 min = 3 × 30 min) y nada se corta. La letra es una sola en toda la cuadrícula; solo la baja (hasta
  8,5 px en pantalla) la celda que aun así no cabría. Una palabra que no cabe en una columna estrecha se parte por sílabas
  con guion («INFORMÀ-TICA»), nunca a menos de 3 letras: no se pierde ni una letra.
- **«El tema se elige al importar» contra «se guarda para ese horario» y DEP-35:** el tema es un campo opcional del horario,
  `horario.presentacion = { tema }`, dentro de `horarioTop`: ni tabla, ni clave, ni SQL, ni `VERSION_HORARIO` nuevo. Un
  horario sin tema no recibe el campo (conserva su forma y su huella); la versión anterior (v3.167.0) lo conserva al
  guardar (probado con su código en `scripts/compat/`). Se elige en la revisión de la importación y en el borrador; entra
  con el mismo paso del borrador que la importación (un Deshacer quita las dos cosas) y se guarda por el escritor
  protegido, con N-1.
- **La reimplementación que no se hizo:** la lista por días del borrador (para editar) y la de la Semana siguen; la
  cuadrícula se añade encima. La cuadrícula del editor de siempre (franjas) y la exportación del día no cambian.
- **Varios horarios a la vez (Semana y exportación):** el tema de esos horarios si coinciden; si no, el claro.
- **Colores:** los de `PALETA_ACTIVIDADES` (el que el usuario puso a una actividad manda); por asignatura y estable. Con
  más de 10 asignaturas se repiten. Tinte suave (15 % en claro, 26 % en oscuro) con una marca a la izquierda; el texto
  llega a 4,5 : 1 con los 10 colores en los dos temas.
- **Descansos:** se pintan solo los días en que hay clase antes y después (C-97), también en franjas antiguas sin días.

**Lo que no cambia:** D-I1 a D-I11, C-97, N-1, DEP-35, C-84, `VERSION_HORARIO` en 1, y el parche I-6a sin aplicar.

### C-99 — ✅ RESUELTA CON LA LECTURA QUE RESPETA LAS DOS PARTES (2026-12-09) · Horarios: intervalos reales y celdas fusionadas

**Encargo de Josué (2026-12-09):** la cuadrícula semanal con los intervalos reales (límites comunes a toda la semana,
sin horas en punto ni redondeos), una sola celda fusionada cuando una actividad cruza varios límites, «Horario: [nombre]»
en lugar del rango de la semana, asignaturas sin duplicados en sus listas, y la exportación con el mismo sistema.

**Lecturas tomadas (regla 49):**
- **«Las horas legibles» contra «la escala proporcional» y «sin granularidad fija»:** la escala es una y proporcional;
  para que dos horas muy cercanas no se pisen, la escala crece hasta un tope y, si aun así se pisarían, el texto baja y la
  línea no se mueve. No se añade ninguna división que no ponga una actividad o un descanso.
- **«Fusionar solo la misma actividad» contra «no fusionar actividades distintas aunque se llamen igual» y «si una
  termina y otra empieza, celdas independientes»:** «actividad» es cada clase del horario (bloque). Se fusionan los
  intervalos que cruza UNA clase; dos clases seguidas, aunque sean de la misma asignatura, son dos celdas.
- **Quitar «Semana del …» contra navegar por semanas:** se quita el texto; las flechas y «Esta semana» siguen, y el número
  de cada día sigue en el mapa. El Calendario conserva su «Semana del …».
- **Asignaturas sin duplicados:** las listas ya eran por id; no se cambian, se fijan con pruebas.

**Lo que no cambia:** C-98 (texto, colores, tema), C-97 (descansos por días), D-I1 a D-I11, N-1, DEP-35, C-84,
`VERSION_HORARIO` en 1, ni el modelo de datos (la fusión es solo de presentación), y el parche I-6a sin aplicar.

### C-100 — ✅ RESUELTA CON LA LECTURA QUE RESPETA LAS DOS PARTES (2026-12-10) · Horarios: optativas una vez en la exportación y el ⋯ de Mis horarios por grupos

**Encargo de Josué (2026-12-10):** en la exportación, cada opción de una optativa una sola vez aunque esté en varias
clases, sin quitar ni juntar ninguna clase y sin juntar dos asignaturas distintas que se llamen igual; y el `⋯` de
«Mis horarios» en cuatro grupos (nombre y fechas, duplicar · versiones · desactivar, archivar · eliminar), con «Editar»
fuera y cada acción haciendo exactamente lo de antes.

**Lecturas tomadas (regla 49):**
- **Dónde se repetían las opciones:** la exportación nunca ha escrito las notas del bloque (donde la importación guarda
  las opciones NO elegidas, D-I7 b). Lo que se repetía era el NOMBRE de una optativa que se dejó sin elegir: la
  importación lo compone con todas sus opciones («GREC (KARINA) / ECONOMIA (LOLES)») y sale entero en cada clase. Eso es
  lo que se cambia; las notas de una optativa elegida siguen sin exportarse (no se añade información que no estaba).
- **«Cada opción una vez» contra «las clases siguen en sus días y horas» y «no cambiar las actividades»:** cada clase
  sigue en su sitio, con su duración, su profesor y su temporada, y lleva «Optativa» («Optativa A», «B»… si hay varias);
  las opciones, con su profesor entre paréntesis, van una vez en «Optativas», debajo de la cuadrícula. Nada guardado
  cambia: es solo cómo se escribe en el papel.
- **«Identidad estable, no el texto»:** la optativa es la actividad (`actividadId`). Dos actividades con el mismo texto
  son dos optativas (dos letras). Qué nombre es de una optativa se decide con la regla de la importación
  (`analizarCelda`) y, para no tocar un nombre puesto a mano como «Física / Química», solo si al menos dos opciones traen
  su paréntesis.
- **«Editar fuera del menú» contra el desactivado, cuya acción principal es «Activar» (`docs/20` §7.3):** en el
  desactivado «Activar» sigue siendo la principal y «Editar» sale del `⋯` y va a su lado. En el catálogo
  (`accionesDeEstado`) «Editar» sigue en la lista del desactivado: quien la saca es la tarjeta (`repartoDelMenu`).
- **«Eliminar» con tratamiento destructivo:** su línea del `⋯` va en el color negative (el de su confirmación), en su
  propio grupo; el resto del `⋯` sigue sin colores. La confirmación, la protección y el texto no cambian.

**Lo que no cambia:** C-98 y C-99 (la cuadrícula), D-I7 (cómo se importan las optativas), la exportación del día, las
acciones y sus permisos (`ACCIONES_DISPONIBLES`, `aplicarAccionDeGestion`), N-1, DEP-35, C-84, `VERSION_HORARIO` en 1, y
el parche I-6a sin aplicar.


### C-103 — ✅ RESUELTA CON LA JERARQUÍA DOCUMENTAL (2026-12-12) · Horarios Fase 6: «organizar mediante IA» y el Asistente por reglas

**Encargo de Josué (2026-12-12):** empezar la Fase 6 («Asistente y organización automática»), «incluyendo la posible
construcción y organización de horarios mediante IA», respetando la jerarquía documental.

**Lectura:** el Anexo de `docs/17` (§1) prevalece y es una decisión cerrada: el Asistente se llama «Asistente», nunca «IA», y
funciona **por reglas, sin API generativa ni coste por petición** (DA-09). Por tanto, la Fase 6 construye y organiza
horarios con reglas deterministas (interpretar órdenes, preguntar lo que falta, buscar huecos, proponer un reparto) y nada
sale de la aplicación. Un modelo generativo sería una decisión nueva de Josué (coste, claves, privacidad), no una lectura.

**Lo que no cambia:** el Anexo, DA-09, el registro de chatbots (`ASISTENTES`), `CLAVES_QUE_NINGUN_ASISTENTE_LEE`, N-1, el
escritor protegido. Detalle en `docs/23`.

**Dónde entra «Organizar» (regla 49, 2026-12-12):** `docs/20` §8.3 lo pone en el `⋯` de Horario; `docs/19` §11 exige que el
Asistente no escriba y que todo pase por el borrador. Lectura que respeta las dos: «Organizar» vive en el **editor del
borrador**, junto a «Asistente» e «Importar», con la misma propuesta revisable y deshacible. «Crear un horario» ofrece las
tres maneras de `docs/20` §8.1 (Crear a mano primero) solo cuando el borrador está disponible. Detalle en `docs/23` §6.

### C-102 — ✅ RESUELTA CON LA LECTURA QUE RESPETA LAS DOS PARTES (2026-12-10) · Horarios: asignaturas y profesores agrupados al importar

**Encargo de Josué (2026-12-10):** que la importación reconozca las asignaturas (el grupo de sesiones que nombran lo
mismo) y sus profesores, y pregunte solo lo que no puede decidir con seguridad. Detalle en `docs/22` §18.

**Lecturas tomadas (regla 49):**
- **«La asignatura con identidad estable» contra «sin una segunda fuente de verdad»:** la asignatura de la importación es
  un grupo DERIVADO de sus sesiones (`asig:<clave>`), no se guarda; en el horario guardado ya es la actividad, y Estudios
  se enlaza por `asignaturaId`.
- **«No preguntar por el profesor de cada clase» contra D-I8 b («solo si Josué lo confirma»):** UNA confirmación para
  todo el documento, que enseña la lista de asignaturas y profesores. No confirmarla no bloquea (la sesión conserva su
  paréntesis, como antes).
- **«Agrupar variantes de escritura» contra «no normalizar el texto OCR» (C-101 opción A):** se agrupan las variantes de
  acentos que el motor marca, pero su ortografía se pregunta UNA vez por palabra; nada se elige por mayoría.
- **«Abreviaturas reconocibles» contra «no juntar lo distinto»:** solo la palabra con punto, de 4 letras o más, que
  completa UNA sola asignatura; se enseña y se puede separar.
- **«Varios profesores por asignatura» contra un solo `persona` en la actividad:** el de la mayoría va a la actividad y
  cada excepción, a las notas de su clase (antes se perdía).

**Lo que no cambia:** D-I1…D-I11, C-101, N-1, DEP-35, C-84, `VERSION_HORARIO` en 1, el escritor protegido y el parche
I-6a sin aplicar.

### C-101 — ✅ RESUELTA CON LA LECTURA QUE RESPETA LAS DOS PARTES (2026-12-10) · Horarios: una pregunta por decisión al revisar una importación

**Encargo de Josué (2026-12-10, con vídeo):** en la revisión de una importación, una decisión que plantean varias
sesiones (la optativa, el profesor) se pregunta una vez y vale para todas; cada sesión sigue siendo su actividad, con
su día, sus horas y sus datos; no se reutiliza una respuesta entre asignaturas distintas, opciones distintas, profesores
distintos o cuando una sesión tiene algo propio. Detalle en `docs/22` §17.

**Lecturas tomadas (regla 49):**
- **«Una pregunta» contra «cada sesión conserva sus datos»:** la respuesta solo cambia lo que resuelve (el nombre, la
  opción, las notas de las otras opciones, el profesor). Día, horas, franja, versión, otras dudas, «Está bien» y «No
  importar» siguen siendo de cada sesión; una sesión con una duda propia recibe la respuesta y sigue por revisar.
- **«Identificadores estables o una clave semántica, no solo el texto visible»:** la clave es la estructura de la celda
  analizada (cada opción con su asignatura y sus paréntesis con su tipo), sin importar el orden; el profesor, con su
  opción y el nombre resultante. Solo se normalizan espacios y NFC: una diferencia de letras es otra pregunta (mejor
  preguntar de más que juntar lo que quizá no es igual).
- **Una sesión corregida a mano** deja de compartir: ya no es lo que dice su celda. Pregunta lo suyo, sola, y la
  respuesta compartida no la pisa.
- **Cambiar una respuesta** se aplica a todo el grupo (también «Quitar»), para que ninguna sesión quede con la
  respuesta vieja; por eso, contestada, el control para cambiarla sale también en una sola fila.
- **Una descartada** no pregunta (no está en la importación), pero si se vuelve a incluir trae la respuesta del grupo.
- **Variantes de acentos (opción A, decidida por Josué el 2026-12-10, con el horario real):** «una letra distinta es otra
  pregunta» contra «una pregunta por optativa» (OPT4 salía dos veces porque el OCR leyó «INFORMÀTICA» e «INFORMÁTICA»).
  Se comparan sin acentos solo las palabras que el motor ya marca como escritas de varias formas en el documento (duda
  `acentos`), y solo fuera de los paréntesis; el texto de cada sesión no se corrige (conserva el suyo y su aviso de
  revisar el nombre). Otra letra, otra palabra, otra opción o un profesor distinto siguen siendo otra pregunta.

**Lo que no cambia:** D-I7 y D-I8 (qué hace elegir una optativa o confirmar un profesor en una sesión), las decisiones
de todo el documento, N-1, DEP-35, C-84, `VERSION_HORARIO` en 1, y el parche I-6a sin aplicar.

### C-104 — ✅ RESUELTA CON LA LECTURA QUE RESPETA LAS DOS PARTES (2026-12-12) · Horarios Fase 6: horas con el contexto del horario, y lo que se deduce frente a lo que se rellena

**Choque.** `docs/23` §6 (decisión técnica mía, Fase 6): «no se rellena nada; "a las 3" es las 03:00, no se adivina
tarde». El encargo de Josué del rediseño del entendimiento (2026-12-12): «elimina todas las actividades que haya a las
seis» debe entenderse como las 18:00 «según el contexto temporal», «ponme Inglés de cinco a seis» no puede acabar a las
05:00, y «no preguntes por información que ya aparece en el borrador o que puede deducirse de manera inequívoca».

**Lectura que respeta las dos.** Lo que se **deduce sin duda** del borrador o de la conversación no es «rellenar»: se usa,
y la propuesta lo escribe (la hora resuelta, «18:00»), así que Josué lo ve antes de añadir nada. Lo que tiene **dos
lecturas posibles** se sigue preguntando (con botones). Reglas de las horas (`docs/24` §4.2): marca explícita o 24 h →
esa; para seleccionar, la lectura en la que existe la clase; para crear o mover, la que cae dentro de lo que ocupa el
horario (o 07:00–22:00 si está vacío); si caben las dos, se pregunta. Igual con «Y también el miércoles» (la actividad y
la hora de la orden anterior) o «a primera hora» (la hora de la primera clase de ese día): se toma lo que ya está dicho o
escrito en el borrador, nunca un dato que no existe. `horasDelTexto` sigue leyendo el texto tal cual («a las 3» →
03:00): la resolución es una capa aparte, con el borrador delante.

**Dependencias que quedan para Josué (no bloquean):**
- **DEP-36 — reconocimiento de voz propio.** La app no tiene: Josué dicta con el teclado del iPhone, que solo entrega el
  texto final (sin alternativas ni confianza). Usar la Web Speech API de Safari exige el permiso de micrófono, envía el
  audio a Apple y contradice lo que Ajustes promete («no pide micrófono»). Solo con su decisión expresa.
- **DEP-37 — recordar alias entre sesiones.** Una corrección confirmada («imformatica» → Informática) se recuerda durante
  la conversación del borrador. Guardarla entre sesiones necesita un sitio en sus datos (y en `horarioTop` solo escribe el
  escritor protegido, DEP-35): solo con su decisión.

**Lo que no cambia:** C-103 (reglas, sin IA), N-1, la revisión línea a línea, un paso del borrador, DEP-35, C-84.

### C-105 — ✅ RESUELTA CON LA LECTURA QUE RESPETA LAS DOS PARTES (2026-12-12) · Horarios: renombrar sin perder la identidad de la actividad

**Choque.** La Fase 4 (`guardarHojaEnBorrador`, `docs/21`): cambiar el nombre de una clase la pasa a la actividad que se
llama así o a una nueva, y **no renombra la actividad de antes**, «que es de todos sus días y horarios». El encargo C-105
de Josué: una actividad tiene que «seguir siendo la misma» cuando se le cambia el nombre, y renombrar no puede llevarse
por delante lo que no se ha pedido (profesor, color…). Medido en v3.169.0: renombrar todas las Matemáticas a «Álgebra»
crea una actividad nueva y pierde la profesora y el color (`docs/25` §2.2).

**Lectura que respeta las dos** (`docs/25` §3.2, R6). El **bloque** (la clase) conserva siempre su id, día, horas, aula
y notas. La **actividad**: si ya existe una con el nombre nuevo, la clase pasa a ella (es «cambiarle la asignatura»); si
se renombran **todas** las clases de la actividad, en todos los horarios, y no es una asignatura de Estudios, se
renombra **la actividad misma** (mismo id, profesor, color y material) — no cambia nada fuera de lo pedido, que es lo que
protegía la Fase 4; en otro caso, una actividad nueva que **hereda** color, profesor y material (no el vínculo con
Estudios). La hoja de actividad del editor manual no cambia (no es del Asistente).

**Más reglas de C-105** (`docs/25` §3.2): papeles de cada trozo (R1: una hora o un día nunca es un nombre), primero la
clase y luego el nombre (R2), lo dicho a medias se recuerda (R3), renombrar con un nombre que tiene varias clases se
pregunta (R4), poner el mismo nombre a actividades distintas se confirma aparte (R5).

**Implementado (v3.170.0, `docs/25` §3.3 y §6).** Un cambio sobre el diseño, con su motivo: el nombre dicho a medias se
**usa diciéndolo** («Le pongo «Entrene», el nombre que me has dicho antes») en vez de ofrecerlo como botón; ahorra un toque
y sigue pasando por la propuesta y su revisión. Una expectativa de la batería (I9) contradecía C-104 (una orden nueva
sustituye la propuesta sin añadir): manda C-104 y la prueba se corrigió diciéndolo.

**Lo que no cambia:** C-103, C-104, N-1, la propuesta revisable, un paso del borrador, D-I8 (el profesor es de la
actividad), DEP-35 y C-84.

### C-106 — ✅ RESUELTA CON LA LECTURA QUE RESPETA LAS DOS PARTES (2026-12-13) · Horarios: juntar actividades sin perder datos en silencio

**Choque.** C-105 R6: si ya hay una actividad con el nombre nuevo, la clase pasa a ella (y R5 «Sí, a todas» juntaba
actividades distintas en la primera), sin decir qué dejaba de verse. El encargo C-106 de Josué: juntar no puede perder
profesor, aula, color, material, nombre ni identidad en silencio; nunca inventar un valor común; enseñar las diferencias
antes de confirmar; Cancelar no cambia nada y Deshacer devuelve exactamente; un renombrado no puede convertirse en una
fusión sin que se pida. C-105 a su vez protegía que «cambia Matemáticas por Física» con Física existente es cambiar de
asignatura (no crear una segunda Física).

**Lectura que respeta las dos** (`docs/25` §8.2). Se mantiene que la clase **puede** pasar a la actividad existente
(cambiar la relación, nunca fusionar entidades: la de origen se conserva guardada), pero **solo sin pérdidas o con la
decisión de Josué**: sin datos que dejen de verse se junta como en C-105 (sin pregunta de más); con diferencias se
pregunta enseñándolas, con «Unir a X» (dejan de verse, dicho) o «Que siga aparte, con lo suyo» (dos actividades con el
mismo nombre, cada una con sus datos) y Cancelar. El borrador se niega a juntar con pérdidas sin esa decisión
(`juntar_sin_decidir`). El aula de la actividad de origen pasa a la clase al unir. Cuatro expectativas de
`test-asistente-identidad` (R11, R16, I3, X3), que pedían el juntar silencioso, se dieron la vuelta (🔄) diciéndolo.

**Más de C-106** (`docs/25` §8.3–8.4): nombre pendiente atado a su borrador y su orden (se olvida al cancelar, al deshacer
o con otra pregunta; «cancela» escrito nunca es respuesta; una respuesta sin rasgos no elige nada), y un papel por trozo
antes de leer horas y días (cantidades «las tres de…», el valor del aula o del profesor y el nombre nuevo), con reglas de
duración relativa antes de quitar y añadir.

**Lo que no cambia:** C-103, C-104, C-105 (salvo R6 en lo dicho), N-1, la propuesta revisable, un paso del borrador,
la protección de coincidencias, la revisión de cambios en masa, DEP-35 y C-84.

### C-108 — ✅ DECIDIDA POR JOSUÉ (2026-12-13) · Horarios: dos actividades con el mismo nombre → se pregunta cuál

**Choque.** C-106 permite «Que sigan aparte», con dos actividades del mismo nombre. C-104 y C-105 leen un nombre sin
artículo como «todas las de ese nombre», y C-107 (D4) dejó «añadir» yendo a la primera con un aviso. Juntas, «Cambia el
profesor de Física a Pedro» tocaba las dos actividades y «Pon Física…» o unir iban a la primera.

**Decisión de Josué (encargo C-108).** Si la orden no permite distinguirlas, se pregunta cuál, con una opción por
actividad. Nunca todas, nunca la primera, nunca como si fueran la misma. Si la orden ya dice cuál, o solo hay una, no se
pregunta. Una respuesta ambigua vuelve a preguntar. Deshacer revierte exacto. «Todas», dicho por Josué, sigue siendo
todas. **Sustituye el aviso de C-107 D4** (K15 se da la vuelta). Detalle: `docs/25` §10.

**Lo que no cambia:** C-103 a C-107 (R7 exacto, «la otra», la hora junto al aula), N-1, la propuesta revisable, un paso
del borrador, DEP-35 y C-84.

### C-107 — ✅ RESUELTA CON LA LECTURA QUE RESPETA LAS DOS PARTES (2026-12-13) · Horarios: el nombre de antes y «la otra» tras unir o deshacer

**Choque.** C-105 R7: una actividad renombrada en la conversación se sigue reconociendo por su nombre de antes. C-106
añadió «Unir» (las clases pasan a una actividad que ya tiene otras) y «Que sigan aparte» (dos actividades con el mismo
nombre). Juntas, R7 traducía «Matemáticas» a TODAS las clases de Física, también la que nunca fue Matemáticas. El
encargo C-107: nunca modificar una actividad por una referencia de contexto dudosa, y no preguntar de más cuando la
referencia es inequívoca.

**Lectura que respeta las dos** (`docs/25` §9.5). R7 se mantiene, pero solo cuando el nombre nuevo designa **exactamente**
las clases renombradas (se recuerdan sus ids). Si no, el nombre de antes no se traduce y se resuelve como cualquier otro.
«La otra» nunca es la clase de la que se acaba de hablar: si no hay otra, se pregunta. Con dos actividades del mismo
nombre, añadir una clase dice a cuál va. Que pregunte cuál es una decisión pendiente de Josué (`docs/25` §9.8).

**Lo que no cambia:** C-103 a C-106, N-1, la propuesta revisable, un paso del borrador, las actividades vacías tras unir
(se conservan: el borrador nunca quita actividades y Deshacer las necesita), DEP-35 y C-84.

### C-112 — ✅ RESUELTA CON LA LECTURA QUE RESPETA LAS DOS PARTES (2026-12-14) · Horarios: entender la intención sin IA

**Choque.** El encargo C-112 pide que el Asistente entienda la intención (sinónimos, coloquial, erratas, frases
incompletas con contexto, correcciones, varias órdenes) y no palabras clave. DA-09 y el propio encargo prohíben red,
modelos de IA, claves y costes sin autorización expresa.

**Lectura que respeta las dos** (`docs/26`). Una capa de comprensión **determinista y local** delante del motor de reglas:
verbos por lema agrupados en marcos, erratas acotadas, papeles (actividad, nombre nuevo, días, horas, duración, profesor,
aula), decisión con el horario y una orden canónica que ejecuta el motor de siempre. El límite (cobertura finita de un
léxico) se dice en `docs/26` §7; pasar a un modelo de lenguaje sería cambiar DA-09 y lo decide Josué.

**Decisiones tomadas por el camino (Regla 49):**
1. Una actividad existente + día u hora, **sin verbo** («historia el viernes a las 5 mejor») = **moverla**, no añadir otra
   clase. Es una propuesta: nada se aplica sin «Añadir al borrador».
2. `TURNOS_MEMORIA` 8 → 20 (el contexto ya no caduca tras unas consultas); el nombre pendiente de C-106 sigue a 8
   (`TURNOS_NOMBRE_PENDIENTE`). La prueba de entendimiento lee la constante, no el número.
3. En el dictado, «no» rectifica solo con coma detrás («no, el martes»); «el martes, no el lunes» es un contraste.
4. «Cambia X» sin decir qué → «¿Qué le cambio a X?» con botones (hora o día, duración, nombre, profesor, aula, quitarla).
5. `RE_RELACION` acepta «después del / antes del…»: «quita la que tengo después del recreo» quitaba el Recreo.

**Lo que no cambia:** C-103 a C-108, N-1, la propuesta revisable, Deshacer, DEP-35, C-84 y DA-09.
