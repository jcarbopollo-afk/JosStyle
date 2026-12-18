# 26 · Horarios — comprensión del Asistente: intención, no palabras clave (C-112)

> Encargo de Josué (2026-12-14): «revisión profunda del entendimiento del Asistente». El Asistente solo entendía frases
> concretas y perdía el contexto tras pocos turnos. Rama `claude/horarios-fase4-constructor`, sobre `61a6dd5` (v3.172.0).
> Resultado en v3.173.0, **sin commit ni push** (el encargo lo prohíbe). Módulo nuevo: `src/lib/asistenteComprension.js`.
> Batería: `scripts/test-asistente-comprension.mjs`. Decisiones en `docs/03` (C-112).

## 1. La evidencia: las dos capturas del iPhone

Las dos son la Preview, horario «Clases», pantalla del Asistente. Las dos respondieron
**«En este horario no hay ninguna actividad que se llame «llame»»**:

1. «Pon una actividad repita todos los días a las 17 horas que dura una hora y media que se llame entrene»
2. «Añade una actividad que se llame entrene que se haga todos los días a las 17 horas durante una hora»

Lo que Josué quería, en las dos, era **crear** «Entrene» los siete días a las 17:00 (hora y media / una hora).

## 2. Auditoría (medida en el código de v3.172.0)

### 2.1 Cómo se interpretaba un mensaje

`dialogoAsistente` → `limpiarDictado` → `separarOrdenes` (por «y», comas y verbos) → `entenderOrden` → `planificarOrden`.
`entenderOrden` recorre la lista `REGLAS` de `asistenteEntender.js` y **la primera expresión regular que casa sobre la
frase entera decide la intención**. Después, cada intención saca sus datos (nombres, días, horas) con su propia lectura.

### 2.2 Dependencia de palabras clave

- **La intención sale de una palabra, no de la estructura.** «se llama / se llame» casa con la regla de renombrar antes
  que «pon» o «añade» con la de añadir. Por eso las dos capturas fueron un renombrado, y el «nombre viejo» que buscó fue
  la palabra suelta «llame». Es la causa directa de las capturas.
- **Los verbos son listas de formas**, no lemas: «me sobra», «la da Pedro», «cárgate», «traslada», «agrégame», «deshazte
  de» no existían para el motor.
- **Las horas**: «a las 17 horas» se leía mal (una anticipación excluía «horas» tras el número; se tomaba otro trozo
  como 1:00 → 13:00).
- **Los nombres nuevos** se cortaban mal: «Entrene Todos», «Programa Entrene», «Entrene, Todos».

### 2.3 Dónde se perdía la intención

| Etapa | Pérdida | Ejemplo |
|---|---|---|
| Elegir regla | primera regex sobre toda la frase | «… que se llame entrene» → renombrar «llame» |
| Verbo | forma no listada | «me sobra música», «la da Pedro» |
| Sin verbo | actividad existente + día = «añadir» | «historia el viernes a las 5 mejor» creaba otra Historia |
| Sin decir qué | se mostraba el menú viejo de tipos | «modifícame historia» |
| Relación | `RE_RELACION` sin «después del» | «quita la que tengo después del recreo» **quitaba el Recreo** (peligroso) |
| Pregunta pendiente | un verbo desconocido se tomaba por la respuesta | «cárgate música» respondiendo a «¿Qué días?» |
| Atributo de actividad | `recientes` sin ids | «cámbiale el aula…» preguntaba entre todas las clases |

### 2.4 Cómo se guardaba el contexto y por qué fallaba

`memoria.turnos` envejecía en **cada** turno (incluidas las consultas) y caducaba a los 8 (`TURNOS_MEMORIA`); solo se
reiniciaba con una propuesta. Tras unas cuantas consultas («qué tengo el lunes», «y el martes»…), «quítala» ya no sabía
de qué se hablaba. Además, los cambios de profesor o aula (a nivel de actividad) dejaban en `recientes` entradas sin id,
de modo que «esa» no apuntaba a ninguna clase.

### 2.5 Límites del motor de entonces

Reglas por intención sobre la frase completa; sin noción de argumentos (quién, qué, cuándo); sin conocimiento del
horario al decidir la intención; sin tolerancia a erratas en verbos y días; sin pregunta para «cámbiala» sin más.

## 3. Arquitectura nueva

### 3.1 Alternativas evaluadas

| Alternativa | Veredicto |
|---|---|
| Más sinónimos y más regex por frase | Rechazada por el encargo: no generaliza, crece sin fin y rompe lo anterior. |
| Modelo estadístico local (clasificador entrenado, embeddings en el aparato) | Sin corpus real de Josué para entrenar; pesa megas en la PWA; resultados no deterministas ni explicables; exige revisar DA-09. |
| Modelo de lenguaje remoto (API de IA) | **Excluido**: DA-09 y el encargo prohíben red, claves y costes sin autorización expresa. Sería el único camino a un entendimiento «abierto»; queda anotado como límite (§7). |
| **Capa de comprensión determinista delante del motor probado** | **Elegida**: léxico por lemas y marcos semánticos, papeles, decisión con el horario, y una orden canónica que el motor de siempre (C-105 a C-108) ya ejecuta con identidad, Deshacer y nombres repetidos. |

### 3.2 Las cinco capas (`asistenteComprension.js`)

1. **Léxico** (`corregirLexico`, `verboDe`):
   - verbos **por lema**: raíz + terminaciones de -ar/-er/-ir + pronombres pegados (`quítamela`, `muéveme`, `añádelo`),
     agrupados en **marcos**: QUITAR, CREAR, MOVER, MODIFICAR, NOMBRAR, ALARGAR, ACORTAR, ADELANTAR, RETRASAR, IMPARTIR;
   - erratas (distancia de Damerau-Levenshtein) **solo** en el verbo que abre la orden y en un día tras «el/los/al/cada…»,
     y nunca si la palabra es una actividad del horario («mates» no es «martes»);
   - horas: «a las 17 horas» → 17:00, «las 5 de la tarde» → 17:00, «al mediodía» → 12:00;
   - locuciones: «deshazte de / líbrate de» → quitar; «sigue al / viene después del» → «va después del».
2. **Cláusulas**: «, y Historia al viernes» (cláusula sin verbo), «…, pon a Eva» (un valor que llega en la siguiente),
   «…, bueno, mejor…» (rectificación a mitad), «Música → Coro».
3. **Papeles** (`papelesDe`): actividad existente, nombre nuevo (con introductor: «que se llame», «llamada», «actividad
   nueva:», «un hueco para»…), días, horas, duración, profesor, aula, repetición («todos los días», «a diario»,
   «diaria»), marcas de cambio («mejor», «en vez de»), queja («está mal», «no me cuadra»), locuciones de quitar («ya no
   voy», «sobra», «no la quiero», «fuera»), anáfora, posición y relación.
4. **Decisión** (`decidir`): marco + papeles + horario + lo que el motor de siempre ya ha leído. **Si el motor tiene una
   lectura concreta y completa, manda el motor** (así no se rompe lo que funcionaba); la capa interviene cuando el motor
   no tiene el dato, se ha tragado un nombre («Pedro en Física»), o ha leído un nombre que es un destino («Las 12»).
5. **Realización**: una **orden canónica** que el motor ejecuta («anade Entrene lunes martes … a las 17:00 durante 90
   minutos») o una pregunta: **«¿Qué le cambio a X?»** con botones reales (hora o día, duración, nombre, profesor, aula,
   quitarla) cuando se pide cambiar algo sin decir qué.

### 3.3 Contexto

- `TURNOS_MEMORIA` 8 → **20**: «esa» sigue siendo la última actividad de la que se habló tras muchas consultas.
- El **nombre pendiente** (C-106) sigue caducando antes, a los **8** turnos (`TURNOS_NOMBRE_PENDIENTE`), para no reabrir una
  pregunta vieja.
- Los cambios de profesor y aula dejan en `recientes` los ids de **todas las clases** de esa actividad.
- Una cláusula que empieza por «y» con un aula o un profesor y sin actividad («y en el aula 3.1») es de la actividad de
  la que se está hablando.

### 3.4 Lo que no cambia

Identidad, renombrado y nombre de antes (C-105, C-107), juntar sin perder datos (C-106), preguntar entre actividades del
mismo nombre (C-108), Deshacer, la propuesta revisable (nada se aplica sin «Añadir al borrador»), N-1, DEP-35, C-84 y
DA-09: **ni red, ni modelos, ni claves, ni guardado, ni voz, ni azar** (lo comprueban `test-asistente-comprension` y
`test-asistente-identidad`).

## 4. Pruebas: cómo se demuestra que generaliza

`scripts/test-asistente-comprension.mjs`: un horario «Clases» con ocho actividades (Matemáticas tres días, Física,
Recreo, Lengua, Inglés con aula, Historia, Música, Fútbol) y **20 intenciones** (crear diaria, crear una, quitar, mover,
mover sin hora, hora, profesor, aula, duración, renombrar, cambiar sin decir qué, otra hora, posición, relación, varias
órdenes, ambigua, corrección, referencia, contexto largo y lo que no es una orden). Cada intención tiene cuatro series:

| Serie | Cuándo se escribió | Cuándo se ejecutó |
|---|---|---|
| Desarrollo (`dev`, 99) | al principio, con las capturas | durante todo el desarrollo |
| Reservadas (`--reservados`, 81) | a la vez, al principio | por primera vez con la capa ya hecha |
| Ciegas (`--ciegas`, 76) | cuando el desarrollo ya pasaba, antes de ejecutarlas | una sola vez antes de corregir nada |
| Ciegas 2 (`--ciegas2`, 67) | tras corregir lo que destaparon las ciegas, sin probarlas antes | una sola vez antes de corregir nada |

Las expectativas son **el resultado** (las líneas exactas de la propuesta, o la pregunta con sus botones), nunca la
frase interna. Las frases de las capturas están en el desarrollo; en Chromium, el recorrido las escribe en la pantalla
de verdad y comprueba las siete líneas «+ Entrene · … 17:00–18:30 / 18:00».

## 5. Resultados

| Serie | Motor anterior (v3.172.0) | **Primera pasada** de la capa | Final |
|---|---|---|---|
| Desarrollo | 52/99 (53 %) · 2/20 intenciones | — (se construyó con ella) | 99/99 |
| Reservadas | 30/81 (37 %) · 2/20 | **64/81 (79 %)** | 81/81 |
| Ciegas | 34/76 (45 %) · 2/20 | **63/76 (83 %)** | 76/76 |
| Ciegas 2 | 26/67 (39 %) · 2/20 | **59/67 (88 %)** | 67/67 |

**La medida honesta de la generalización es la primera pasada** de cada serie no vista: 79 % → 83 % → 88 %, contra
37–45 % del motor anterior. Las cifras finales del 100 % ya no son «no vistas». La subida entre series indica que las
correcciones fueron de tipo (lemas, papeles, guardas), no de frase.

Lo que destapó cada primera pasada, y cómo se corrigió (siempre por tipo):

- **Reservadas**: introductor «nueva:», verbos solo con pronombre («cárgate»), «deja de poner», motor sin dato de
  profesor/aula, «una de» = singular, «ya no» al final, «no, que sea…», «mejor el martes, no el lunes» (un «no» corrige
  solo seguido de coma), mediodía con tilde, rectificación a mitad, flecha, «le» como anáfora, `recientes` por actividad.
- **Ciegas**: un **desbordamiento de pila** en «la clase del final» (recursión sin salida: corregido con guarda),
  «hueco para», «programa» como verbo solo al abrir la orden, el verbo al final («…, añádelo»), «no la quiero»,
  la hora de origen («a las 12 en vez de a las 10»), «Pedro es el nuevo profe de…», «… ahora» al final de un nombre,
  «Música ahora es Coro», «cámbiale la hora», «la que sigue al recreo», «el aula ahora es la 3.1».
- **Ciegas 2**: «diaria» como repetición, crear sin verbo con «todos los días», «deshazte de», «cambia Física a las 12»
  (el motor lo leía como renombrar a «Las 12»), «ponle a Pedro en Física», «el profe de X por Y», «y en el aula 3.1».
  Además, **una expectativa mía era discutible**: «borra mates» se esperaba como «¿cuál?», pero sin artículo el motor
  lo lee como toda la actividad (las tres clases, en una propuesta revisable), igual que «quita Matemáticas» desde F6.
  Se cambió la frase de la serie a «borra una de mates»; se anota aquí para que no cuente como acierto escondido.

Regresiones que destaparon las baterías anteriores y se corrigieron: «quita las de mates» («mates» → «martes»),
«¿Qué tengo el martes a las seis?» (se creaba algo), «Ponle de nombre Tecnología a la de las diez», «Pon que la de las
diez se llama Tecnología» (H12 de los reservados de identidad), el nombre pendiente que caducaba antes de tiempo,
«Alarga la de Inglés del martes…», «No se llama Inglés, se llama Física», «Pon Química el jueves… y si no cabe el lunes».

Las baterías de siempre siguen en verde: entendimiento, identidad (con reservados 101/101), fiabilidad (con reservados),
horario, chatbots; y el recorrido de Chromium.

## 6. Decisiones (en `docs/03`, C-112)

1. Una actividad que ya existe + un día o una hora, **sin verbo**, es **moverla** (antes: añadir otra clase). Se propone
   («~ Historia · jueves → viernes»), no se aplica hasta «Añadir al borrador».
2. `TURNOS_MEMORIA` 20; nombre pendiente 8.
3. «no» corrige la orden anterior solo con coma detrás («no, el martes»); «el martes, no el lunes» es un contraste.
4. «Cambia / modifica X» sin decir qué → se pregunta qué, con botones (nunca se adivina).

## 7. Limitaciones (dichas, no supuestas)

- **Cobertura finita.** Es un léxico y unas reglas de papeles: entiende la estructura de muchas frases que nunca vio,
  pero una construcción realmente nueva (un verbo que no está en ningún lema, una forma de decir el día o la hora que no
  conoce) no la entiende. Cuando no entiende, **lo dice o pregunta**; no finge (la intención «no-entiende» lo comprueba).
- **Nombres nuevos sin introductor** se toman de lo que sigue al verbo; si el nombre nuevo se parece mucho a una
  actividad existente, gana la existente (es lo seguro: se ve en la propuesta).
- **«Borra mates»** sin artículo afecta a todas las clases de Matemáticas (en una propuesta que se puede recortar).
- **Sin voz real ni iPhone (R1).** El dictado real de iOS (puntuación, mayúsculas, palabras partidas) solo se ha
  simulado con frases escritas; el aspecto y el toque, en Chromium a 390 y 320 px, no en el iPhone.
- Un entendimiento abierto de cualquier frase exigiría un modelo de lenguaje, y eso es **cambiar DA-09**: lo decide
  Josué, no esta capa.
