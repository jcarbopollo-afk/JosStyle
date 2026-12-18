# 25 · Horarios — identidad de actividades, nombres y renombrado del Asistente (C-105, C-106, C-107, C-108)

> Encargo de Josué (2026-12-12): «C-105 — Auditoría y rediseño profundo de la identidad de actividades, resolución de
> nombres y renombrado del Asistente de Horarios». Este documento es la auditoría, el diseño, el registro y los
> límites de ese trabajo. **Jerarquía:** `docs/17` y su Anexo → `docs/19` → `docs/20` → `docs/23` → `docs/24` → este.
> Amplía `docs/24` (el entendimiento, C-104); lo que aquí cambia una decisión anterior lo dice expresamente (C-105 en
> `docs/03`).
>
> **Entorno:** ENTORNO 1, rama `claude/horarios-fase4-constructor`, base `d2eee5e` (v3.169.0). Sin commit, push, PR,
> merge ni despliegue sin autorización expresa de Josué. Sigue siendo **por reglas** (C-103, DA-09).

## 1. La evidencia: el vídeo del iPhone (2026-12-12, 17:54)

Grabación de pantalla de 6 s (828 × 1792, sin voz útil): un desplazamiento por una conversación ya escrita en el
Asistente del borrador del horario **«Clases»**, en la Preview `…-git-claude-horarios-abe5ec-…` (v3.169.0). No se ve el
saludo del Asistente: la conversación empezó antes de lo que se ve, así que lo visible es su parte final. No se ve el
horario (solo el chat). Transcripción literal (U = Josué; A = Asistente; [botón] = lo tocado):

| # | Quién | Texto |
|---|---|---|
| 1 | U | Cambia el nombre a entrene |
| 2 | A | ¿Qué nombre le pongo? |
| 3 | U | Entrenamiento |
| 4 | A | En este horario no hay ninguna actividad que se llame «entrene». |
| 5 | U | Cambia el nombre de a las 6:00 de la tarde |
| 6 | A | Hay varias. ¿Cuál? |
| 7 | U | [Todas (7)] |
| 8 | A | Ya se llama Las 6:00 de la Tarde. |
| 9 | U | Cambia el nombre a entrene |
| 10 | A | ¿Qué nombre le pongo? |
| 11 | U | Entrene |
| 12 | A | En este horario no hay ninguna actividad que se llame «entrene». |
| 13 | U | Cambia el nombre de a las 6:00 de la tarde |
| 14 | A | Hay varias. ¿Cuál? |
| 15 | U | [Todas (7)] |
| 16 | A | Ya se llama Las 6:00 de la Tarde. |
| 17–24 | | Se repite una tercera vez lo de 9–16 (con «Entrene»). |

**Lo que quería Josué (reconstruido, no supuesto):** ponerle el nombre «Entrene» (o «Entrenamiento») a lo que tiene a
las seis de la tarde. Lo dijo en dos mitades que el Asistente nunca juntó: primero el nombre nuevo («cambia el nombre
**a** entrene»), después cuál («cambia el nombre **de la** de las seis de la tarde»). «de a las 6:00» es, casi seguro, el
dictado del teclado de «de la de las seis» (iOS escribe «6:00» al dictar «las seis»); no se puede oír: no hay voz.
«entrene» puede ser «Entreno» mal dictado o la palabra que quería; Josué lo confirma escribiendo «Entrene».

**Qué hizo el motor, orden por orden (reproducido con el motor de v3.169.0, `scratchpad/diag/dlgv.mjs`):**

1. «Cambia el nombre **a** entrene»: el patrón de renombrar exige «nombre (de) VIEJO a NUEVO»; con «nombre a X» no
   encaja (falta el viejo), así que **«entrene» se toma como la actividad que hay que buscar** y el nombre nuevo queda
   vacío → pregunta «¿Qué nombre le pongo?» **antes** de comprobar que existe esa actividad.
2. La respuesta («Entrenamiento» / «Entrene») se toma como nombre nuevo; entonces busca la actividad «entrene», no
   existe → «no hay ninguna». **Error de papel:** el nombre nuevo se usó como referencia. **Error de orden:** preguntó
   un dato de algo que luego no existía.
3. «Cambia el nombre de a las 6:00 de la tarde»: el patrón «nombre de (.+?) a (.+)» corta en la «a» de «a las», así que
   **«las 6:00 de la tarde» se toma como el NOMBRE NUEVO**; el selector (las clases que empiezan a las 18:00) sí sale
   bien: 7 → «Hay varias. ¿Cuál?» con «Todas (7)».
4. Tras «Todas (7)», el plan propone renombrar las 7 a «Las 6:00 de la Tarde» (con `nombreBonito`). En el vídeo dice
   **«Ya se llama Las 6:00 de la Tarde.»**: ese texto sale solo cuando **todas** las elegidas ya tienen ese nombre
   (`asistentePlan.js`, renombrar: `if (!cambios.length)`). Es decir: **en una parte anterior de la conversación (no
   visible) ya se había añadido al borrador ese renombrado**: siete actividades del horario (que podían ser distintas)
   se llamaban ya «Las 6:00 de la Tarde». Es la inferencia que cuadra con el código; el vídeo no enseña el horario.
5. Los intentos 2.º y 3.º repiten lo mismo: **ninguna orden usa lo dicho en la anterior** (ni el nombre pendiente
   «entrene», ni las 7 clases recién elegidas).

**Errores de dictado vs. errores del motor.** Del dictado: «de a las» (por «de la de las»), quizá «entrene». Del motor:
todo lo demás — el papel de cada trozo (nombre actual / nombre nuevo / hora), el orden de las preguntas, la hora como
nombre, juntar siete actividades distintas bajo un nombre sin avisar, y no enlazar las dos mitades.

## 2. Auditoría del motor de v3.169.0 (medida, no supuesta)

### 2.1 Las órdenes de renombrado del encargo

Borrador de prueba: Matemáticas lu/mi/vi 08–09 (profesora Ana Ruiz, color propio), Física ma 10–11, Inglés ma/mi 18–19
(aula 2.3). Resultado de v3.169.0:

| Orden | v3.169.0 | Correcto |
|---|---|---|
| Cambia Matemáticas por Física | renombra las 3 | ✗ alcance sin aclarar (3 clases) |
| Ponle Física a Matemáticas | «¿Qué días?» (añadir) | ✗ intención |
| Renombra Matemáticas como Física | renombra las 3 | ✗ alcance sin aclarar |
| Quiero cambiar el nombre de Matemáticas | «¿Cuál?» con las 3 y «Todas» | ✓ |
| La clase que tengo el martes, cámbiale el nombre | «¿Qué actividad?» con nombres | ✗ ofrece nombres, no clases |
| La de las diez ahora se llama Tecnología | busca «diez ahora» | ✗ referencia |
| … «No, me refería a la otra» | «¿Qué quieres hacer?» | ✗ contexto |
| Quita Física → «Cambia el nombre de esa» | «¿Qué nombre le pongo?» | ✓ (pregunta el nombre) |
| Cambia el nombre a Dibujo → «Cambia el nombre de la de las diez» | dos veces «¿Qué nombre le pongo?» | ✗ el del vídeo |
| No se llama Inglés, se llama Biología | renombra las 2 | ✓ (corrección de todas) |
| Cambia todas las actividades de Matemáticas a Física | «¿A qué día o a qué hora la paso?» | ✗ intención (mover) |
| Renombra Matemáticas como Álgebra → «Cambia solamente la del jueves» | busca «solamente la» | ✗ corrección de alcance |
| Quiero cambiar el nombre de una, no de todas | «¿A qué día…?» | ✗ intención |
| Cambia Matemáticas del lunes → «Ponle Física» | mover → añadir | ✗ intención y contexto |
| Cambia la del martes → «La de las seis» | «¿Cuál?» → «¿A qué día…?» | ✗ intención |
| Cambia el nombre de la de las 6 de la tarde a Entreno | «¿Cuál?» (2 Inglés) | ✗ alcance: «la de las 6» con nombre único |

**4 de 16 bien.** Además: «Cambia todas las de Fútbol a Baloncesto» → mover; «renombra el fútbol del lunes y el del
sábado como Pádel» → pregunta cuál (había dicho los dos).

### 2.2 Identidad: medida sobre el borrador, antes y después de aplicar

- **El modelo ya separa identidad y nombre:** `actividad` (id, nombre o `asignaturaId`, color, `persona` = profesor,
  material) y `bloque` (id, `actividadId`, columna = día, horas, `ubicacion` = aula, notas). Una actividad tiene un
  bloque por día y puede estar en varios horarios. La vista del Asistente (`clasesDeVista`) usa el **id del bloque**:
  único por clase. Mover, cambiar horas, aula, intercambiar y renombrar **conservan el id del bloque** (medido).
- **Renombrar cambia la actividad del bloque** (`guardarHojaEnBorrador`, decisión de la Fase 4: «no renombra la
  actividad de antes, que es de todos sus días y horarios»). Consecuencia medida: renombrar **todas** las Matemáticas a
  «Álgebra» crea una actividad nueva y **pierde la profesora (Ana Ruiz) y el color**; la actividad «Matemáticas» se
  queda sin clases. Renombrar una sola clase también pierde profesor y color (correcto que sea otra actividad; no que
  pierda lo que el usuario no ha pedido cambiar).
- **El profesor es de la actividad** (D-I8): «ponle de profesor a Pedro en Matemáticas del viernes» cambia el de todas
  sus clases. El Asistente ya lo avisa («El profesor es de la actividad: cambia en todos sus horarios»); la línea no
  dice a cuántas clases afecta.
- **Nada protege de juntar actividades distintas bajo un nombre** («Todas (7)» con Fútbol, Inglés, Historia y Música
  → todas «Las 6:00 de la Tarde»).

### 2.3 Dónde se pierde la información (por etapas)

| Etapa | Defecto | Causa |
|---|---|---|
| 1 · reconocimiento | ninguno nuevo (C-104 cubre faltas y tildes) | — |
| 2 · nombre contra el horario | el nombre NUEVO se busca como actividad | el patrón de renombrar no sabe qué trozo es cuál |
| 3 · qué clase | «la de las 6 de la tarde» con nombre único pregunta; «cámbiale el nombre a la del martes» ofrece nombres | el alcance no se calcula con lo dicho de la clase; la falta de nombre se trata como «¿qué actividad?» |
| 4 · identidad al operar | renombrar pierde profesor y color | se crea una actividad nueva en vez de conservar (o copiar) la de antes |
| 5 · órdenes de renombrado | «a X», «ponle X a Y», «Y ahora se llama X», «cambia X a Y» (nombre), «de una, no de todas» | gramática de un solo patrón por frase; el verbo «cambia» cae en mover |
| 6 · actual / nuevo / contexto | hora tomada como nombre nuevo; el nuevo como actual | ningún trozo se descarta por su forma (una hora nunca es un nombre) |
| 7 · el borrador tras modificar | correcto (la vista se recalcula) | — |
| 8 · tras mover / renombrar / intercambiar | ids de bloque estables ✓; renombrados de la conversación no se reconocen por su nombre de antes | la memoria no guarda «X ahora se llama Y» |
| conversación | las dos mitades del vídeo no se juntan; «ponle Física» tras «cambia Matemáticas del lunes»; «la otra» | la memoria no guarda el nombre nuevo pendiente ni la orden incompleta |
| seguridad | renombrar en masa sin aclarar; juntar actividades distintas | el alcance por defecto de renombrar con un nombre es «todas» |

## 3. Diseño

### 3.1 Alternativas

1. **Parchear los patrones de renombrar** (añadir «nombre a X», etc.). Rechazada: es lo que ya falló; no separa papeles.
2. **Gramática de renombrado por papeles + identidad por bloque + memoria de la conversación.** Elegida. Cada trozo de
   la orden recibe un papel —**referencia** (qué clase, con todo el selector de C-104), **nombre nuevo**, **alcance**—
   y una regla de forma: un trozo que es hora, día o cantidad **nunca** es un nombre. El plan resuelve primero la
   referencia y después pide lo que falte. La memoria guarda lo que quedó a medias (el nombre nuevo sin clase, la clase
   sin nombre nuevo) y los renombrados hechos.
3. **Un identificador nuevo de «clase»**. Innecesario: el id del bloque ya es estable y único (medido en §2.2).

### 3.2 Reglas (decisiones de C-105, en `docs/03`)

- **R1 · Papeles.** En «cambia el nombre **a** X», «ponle X», «llámala X», «que se llame X», «ahora se llama X», «X por
  nombre», X es el **nombre nuevo**; en «el nombre **de** Y», «renombra Y», «a Y ponle», «Y ahora se llama», Y es la
  **referencia**. Un trozo que es una hora, un día, una parte del día o una cantidad nunca es un nombre.
- **R2 · Primero la clase, luego el nombre.** Sin referencia: la de la conversación («esa», lo recién elegido o
  propuesto) o, si no hay, «¿A cuál le cambio el nombre?» con las clases. Con referencia y sin nombre nuevo:
  «¿Qué nombre le pongo?» — **después** de saber que la clase existe.
- **R3 · Lo dicho a medias se recuerda** (por borrador, con la caducidad de C-104): un nombre nuevo sin clase se usa
  al decir la clase **y se dice** («Le pongo «Entrene», el nombre que me has dicho antes»; en el diseño era un botón:
  se cambió a usarlo diciéndolo porque ahorra un toque y sigue pasando por la propuesta y su revisión); «ponle el nombre
  que te he dicho» lo usa; una clase recién elegida o de la que se pregunta es «esa». Lo pendiente se olvida en cuanto
  otra orden termina en propuesta (nunca se aplica a una orden posterior sin relación) o pasados `TURNOS_MEMORIA` turnos.
- **R4 · Alcance del renombrado.** Una clase señalada (día, hora, posición, «la», «esa») → esa. Un nombre solo con
  varias clases → **se pregunta** (las clases y «Todas (n)»): no se renombra en masa sin decirlo. «Todas», «las de»,
  «todas las clases de» → todas. «Solamente la del jueves», «una, no todas» → corrige el alcance de la orden anterior.
- **R5 · No juntar distintas.** Si las clases elegidas tienen **nombres distintos**, poner a todas el mismo nombre se
  confirma aparte («Son actividades distintas (Fútbol, Inglés…). ¿Les pongo a todas el mismo nombre?»).
- **R6 · Identidad al renombrar.** *(C-106 cambia el primer punto: con datos que dejarían de verse se pregunta — §8.2.)* Siempre se conserva el **bloque** (id, día, horas, aula, notas). La actividad:
  - si ya hay una actividad con el nombre nuevo → el bloque pasa a ella (cambiar de asignatura: «cambia Matemáticas por
    Física» con Física existente);
  - si se renombran **todas** las clases de la actividad (en todos los horarios) y no es una asignatura de Estudios →
    **se renombra la actividad** (mismo id, profesor, color, material);
  - si no → una actividad nueva que **hereda** color, profesor y material de la de antes (no el vínculo con Estudios).
- **R7 · Renombrados de la conversación.** «Quita Matemáticas» después de renombrarla a Álgebra (sin añadir o ya
  añadido) se entiende como Álgebra **y se dice**.
- **R8 · Cambiar X por Y.** «Cambia X por Y» / «cambia X a Y» con Y un nombre (no una hora ni un día) es renombrar (o
  cambiar de asignatura si Y existe): nunca mover. «Sustituye/en vez de» sigue igual.
- **R9 · Las opciones se distinguen.** Si dos opciones se leerían igual, se añade profesor o aula; la referencia puede
  usar profesor o aula («la de Matemáticas con Ana», «la del aula 2.3»).

### 3.3 Cómo quedó (arquitectura final)

Sin identificadores nuevos: la identidad de una clase es el **id de su bloque** (ya estable y único); la de una
actividad, el **id de la actividad**. Lo nuevo está en cuatro sitios:

| Pieza | Dónde | Qué hace |
|---|---|---|
| `partesRenombrar(t)` | `asistenteEntender.js` | Reparte la orden en papeles: el trozo del **nombre nuevo** (tras «a», «por», «como», «ponle», «llámala», «que se llame», «se llama», «ahora es», «en vez de… pon») y todo lo demás es **referencia** (delante o detrás del verbo). `esNombreNuevo` rechaza horas, días, partes del día, cantidades, posiciones y referencias («la de las diez»). R8: «cambia X a Y» con Y un nombre es renombrar; con hora, día, «la de…», o si se habla de profesor, aula u hora, sigue siendo lo suyo. Una orden de renombrar se reconoce por estos papeles antes que por las reglas de verbo. El nombre nuevo no cuenta como fecha («a Mañana deportiva»). |
| Plan `renombrar` | `asistentePlan.js` | R2: sin referencia → la clase de la que se habla (`foco`) o «¿A cuál le cambio el nombre? / ¿A cuál le pongo «X»?» con las clases; con referencia → se resuelve primero y después «¿Qué nombre le pongo a …?». R4: un nombre con varias clases pregunta (con «Todas (n)»); «un día por clase» («el del lunes y el del sábado») no pregunta. R5: nombres distintos → «Son actividades distintas (…). ¿Les pongo a todas el nombre «X»?» [Sí, a todas · Solo a una · Cancelar]. R7: un nombre que ya no está pero se renombró en la conversación se reconoce y se dice. R9: botones con profesor/aula si se leerían igual (`botonesDeClases`) y selección por «de Luis», «con Ana», «aula 2.3». Las tildes que pierde el dictado se reponen con las escrituras del horario y de la biblioteca de nombres de actividad (`ICONOS_ACTIVIDAD`). «Cambia Matemáticas del lunes» sin más → «¿Qué le cambio a …?» [El nombre · El día o la hora · El profesor · El aula]. |
| Conversación | `asistenteHorario.js` | Memoria por borrador: `nombrePendiente`, `foco`, `otras` (las que encajaban y no se tocaron), `renombres` (viejo → nuevo). «No, me refería a la otra» rehace la orden anterior entre `otras`; «No, Historia no, Música» la rehace con la actividad corregida (no en órdenes de añadir); «Cambia solamente la del viernes» / «una, no todas» corrigen el alcance de la propuesta que se está viendo; «…, ponle Tecnología» tras una orden que solo pide el nombre es la misma orden. «la de Luis» contesta a «¿Cuál?». |
| `renombrarClasesEnBorrador` | `borradorHorario.js` | R6. `pasarPropuesta` agrupa las líneas de renombrar por actividad y nombre nuevo y las aplica juntas, como UN paso del borrador (un Deshacer), con la revisión N-1 de siempre. La hoja manual (`guardarHojaEnBorrador`) no cambia. |

`separarOrdenes` une además «La segunda clase del lunes, cámbiale el nombre…» (clítico «le»), como ya hacía con «-la».

## 4. Pruebas: independencia (C-105, crítica de C-104)

El corpus de C-104 lo escribí a la vez que el motor. Para C-105:
1. La batería (`scripts/test-asistente-identidad.mjs`) se escribe **antes** de tocar el motor y se mide primero
   contra v3.169.0 (línea base, §6).
2. Un **conjunto reservado** (casos nuevos escritos al principio, en el mismo archivo, sección «reservados») no se
   ejecuta hasta el final; su resultado se publica tal cual, aunque falle.
3. Las comprobaciones miran el **borrador resultante** (ids de bloque, actividad, profesor, color, aula), no solo el
   texto de la propuesta.

## 5. Registro
- 2026-12-12 · C-105-1: vídeo transcrito y reproducido; auditoría §2; diseño §3.
- 2026-12-12 · C-105-2: batería escrita antes del motor; línea base contra v3.169.0 (§6.1).
- 2026-12-12 · C-105-3: motor (§3.3); batería principal en verde; sondas con frases nuevas fuera de la batería (dos
  fallos encontrados que ya existían antes de C-105 y no son de renombrar: §7).
- 2026-12-12 · C-105-4: primera pasada de los reservados (17/22, §6.2); corrección de los defectos generales que
  destaparon, con variantes nuevas (D1–D5); mutaciones (12/14 → casos M1–M4 → 14/14); recorrido en Chromium; v3.170.0.

## 6. Resultados

### 6.1 Línea base (v3.169.0, la batería escrita antes de tocar el motor)

**30/69** (25 de 64 casos de conversación + las 5 comprobaciones DA-09). Por métrica: identifica 11/21 · conserva la
identidad 5/8 · distingue nombre viejo y nuevo 4/14 · renombra solo lo pedido 6/14 · **evita renombrados masivos 0/9** ·
pregunta cuando hace falta 3/11 · no pregunta sin necesidad 5/9 · mantiene el contexto 4/16 · deshace bien 1/2 · evita
operaciones destructivas equivocadas 3/9.

### 6.2 Reservados (escritos al principio; ejecutados por primera vez al final)

**Primera pasada: 17/22**, tal cual. Fallaron:
- H7 «Renombra todo lo de las seis como Tarde libre»: «Tarde libre» no se aceptaba como nombre (palabras de gramática).
- H8 «Cámbiale el nombre a la de las diez, ponle Tecnología»: la coma partía la orden y la segunda no completaba la primera.
- H13 «La segunda clase del lunes, cámbiale el nombre a Repaso»: clase bien elegida, pero nombre «Repaso La segunda clase».
- H14 «Renombra Historia como Coro» → «No, Historia no, Música»: la corrección de la actividad no se entendía.
- H19 «Cambia el nombre de las tres de Matemáticas a Álgebra»: «las tres» se lee como una hora (15:00).

Los cuatro primeros eran defectos generales: se corrigieron (§3.3) y se añadieron **variantes nuevas** D1–D5 a la
batería principal (los reservados no se tocaron). Tras corregir: 21/22; **H19 sigue fallando** (§7). Desde ese momento los
reservados ya no son independientes: se siguen ejecutando aparte (`--reservados`, informativo en `verificar.sh`).

### 6.3 Final

| Prueba | Resultado |
|---|---|
| `test-asistente-identidad` (principal) | **78/78** (73 casos + 5 DA-09); las diez métricas al 100 % |
| `… --reservados` | 21/22 (H19, §7) |
| `test-asistente-entendimiento` (C-104) | 216/216, sin cambiar ninguna expectativa |
| `test-asistente-horario` (F6) | 169/169, sin cambiar ninguna expectativa |
| Mutaciones (14 piezas nuevas rotas a propósito) | 12/14 al principio (sobrevivían «una hora como nombre» y «etiquetas distinguibles»: la batería no las exigía) → casos M1–M4 → **14/14** |
| Chromium (`test-app-real`, «Horarios C-105») | 27/27 tocando la pantalla, a 390 y 320 px, sin escrituras en la cuenta ni errores de consola |
| `bash scripts/verificar.sh` completo | **TODO CORRECTO, FIN 0** (79 comprobaciones de identidad; las de PostgREST local se omiten sin `HV_PGRST_URL`, como siempre). El resumen contaba mal los reservados (21/24: la clase `[✓✗]` casaba bytes de otros caracteres); corregido a `grep -cE '✓\|✗'` → 21/22 |

Una expectativa de la batería se corrigió y se dice: **I9** pedía que una orden nueva se SUMARA a la propuesta sin añadir;
C-104 (que C-105 no cambia) la sustituye. I9 pasa a medir lo mismo con «Además quita…», que sí se suma. D1 se escribió
con mayúsculas que el motor no pone (respeta las que escribe Josué): se corrigió la prueba.

## 7. Limitaciones

> **C-106 (§8):** H19, el aula «2.3», «media hora más» y el «juntar» sin detallar quedaron resueltos; el resto sigue.

- **H19 · «las tres de Matemáticas»**: una cantidad seguida de «de + actividad» se lee como hora. Arreglarlo toca la
  lectura de horas de C-104 para todas las órdenes; no se hizo en C-105. Hoy contesta «A las 15:00 no empieza ninguna
  clase» (no cambia nada: no es destructivo). Se puede decir «todas las de Matemáticas».
- **Dos fallos que ya existían y no son de renombrar** (encontrados con sondas; idénticos en v3.169.0, comprobado): «Ponle
  media hora más a Inglés» pregunta «¿Qué días?» (lo toma como añadir) y «Cambia el aula de Física a la 2.3» lee «2.3»
  como hora. Fuera del alcance de C-105 (el encargo prohíbe mejoras ajenas): quedan anotados.
- **Juntar actividades** (R5 «Sí, a todas»): las clases pasan a la actividad que se renombra primero; si las demás tenían
  profesor o color propio, se quedan con los de esa. Es lo que Josué confirma, pero el aviso no detalla el profesor.
- **El nombre pendiente se usa diciéndolo** (no con un botón como decía el diseño, R3).
- **R1 · lo que no es nombre** se decide por forma (horas, días, partes del día, cantidades, posiciones, referencias): un
  nombre de actividad que sea solo una palabra de esas («Mañana») se rechaza; con dos palabras («Mañana deportiva») vale.
- **Sin probar en el iPhone** ni con voz real (R1 de siempre): el dictado del vídeo se reproduce escrito. El recorrido
  de Chromium no sustituye a tocarlo en el teléfono.

## 8. C-106 · Cierre de fiabilidad: juntar sin perder datos, nombre pendiente, cantidades, aulas y duraciones

> Encargo de Josué (2026-12-13): «Cierre de fiabilidad del Asistente: identidad, renombrados, contexto y resolución de
> referencias». Continúa C-105 sobre el mismo árbol de trabajo (C-105 sigue **sin commit**): base `d2eee5e` (v3.169.0),
> versión de trabajo v3.170.0 → **v3.171.0**. Sin commit, push, PR, merge ni despliegue (no autorizados). Por reglas
> (C-103, DA-09).

### 8.1 Auditoría (medida en el código de C-105, no en su informe)

Se escribió **primero** una batería nueva e independiente (`scripts/test-asistente-fiabilidad.mjs`, con un fixture
propio E de profesores, colores, material y aulas distintos) y se midió sobre el motor de C-105: **30/72** (J juntar 1/14,
P nombre pendiente 7/13, Q cantidades 2/8, U aulas 1/6, T duraciones 2/11, I identidad 12/15). Lo que salió:

| | Causa encontrada |
|---|---|
| **Pérdida silenciosa al juntar** | C-105 R6: si ya existía una actividad con el nombre nuevo, las clases pasaban a ella **sin preguntar**; R5 «Sí, a todas» juntaba actividades distintas en la primera. Profesor, color, material, notas, el aula de la actividad… dejaban de verse sin aviso. «Renombra Matemáticas como Física» era, de hecho, una fusión. |
| **«Quítale media hora a Inglés»** | Lo leía la regla de **quitar**: proponía borrar las dos clases de Inglés (el más grave: una orden de duración convertida en un borrado, aunque pasaba por la propuesta). |
| **«Ponle media hora más a Inglés»** | Lo leía **añadir**: «¿Qué días?». |
| **H19 «las tres de Matemáticas»** | «tres» se repartía como hora (15:00) antes de saber que era una cantidad. |
| **«Cambia el aula de Física a la 2.3»** | «2.3» se repartía como hora (2:30); además «Pon Inglés en el aula 2.3» guardaba «aula 2.3» con el prefijo. |
| **Nombre pendiente** | Un «Cancelar» escrito en una pregunta se tomaba como respuesta; el pendiente sobrevivía a una pregunta de otra orden; «A la de Química» (que no existe) elegía **todas** las clases; «A la del martes» con dos clases ese día volvía a preguntar desde cero en vez de preguntar entre esas dos (visto en Chromium). |
| **«Quita las tres de la tarde»** | «no hay ninguna actividad «tres»» (ya existía): el nombre de reserva aceptaba palabras que no pueden ser nombre. |

### 8.2 Juntar actividades: reglas (decisión C-106 en `docs/03`, sustituye el «juntar en silencio» de C-105 R6)

Se estudió si bastaba con **cambiar la relación** (la clase pasa a otra actividad) en vez de fusionar entidades: es lo
que se hace. **Nunca se fusionan actividades**: las clases (bloques) cambian de actividad y la de origen **se conserva**
guardada (con sus datos), de modo que Deshacer la recupera exacta y nada se pierde en el borrador.

- **J-1 · Antes de juntar se miran las diferencias** (`diferenciasAlJuntar`, `borradorHorario.js`): profesor, color,
  material, asignatura de Estudios, notas, icono, descripción, alias y etiquetas que **dejarían de verse**. Nunca se
  inventa un valor común ni se mezclan (no se combinan materiales ni se elige «el mejor»).
- **J-2 · Sin diferencias, sin pregunta de más:** una sola actividad que pasa a otra existente sin perder nada se junta
  directamente (solo la propuesta de siempre).
- **J-3 · Con diferencias, se pregunta y se enseñan:** «Ya hay una actividad «Física» (Luis, rojo). Si las uno, dejarán
  de verse: profesora Ana Ruiz, color azul, material Calculadora.» Botones: **«Unirla(s) a Física»**, **«Que siga(n)
  aparte, con lo suyo»** (habrá dos actividades con el mismo nombre, cada una con sus datos) y **Cancelar**. Con varias
  actividades de origen: «Juntarlas con lo de X» / «Cada una con lo suyo» / «Solo a una» / Cancelar.
- **J-4 · La decisión viaja en el cambio** (`modo: 'unir' | 'aparte'`) y el borrador **se niega** a juntar con pérdidas
  sin ella (`juntar_sin_decidir`): ninguna ruta puede juntar en silencio aunque el plan fallara.
- **J-5 · Lo que es de la clase se queda con la clase:** al unir, el aula de la actividad de origen pasa al bloque si
  difiere de la de destino (la clase sigue en su aula).
- **J-6 · Renombrar no es juntar:** sin actividad existente con el nombre nuevo se renombra en su sitio (todas sus
  clases) o se crea una nueva que hereda **todo** lo heredable (profesor, color, material, aula, icono, tipo, notas,
  descripción, prioridad, etiquetas; no el vínculo con Estudios).
- **J-7 · Cancelar no cambia nada; Deshacer devuelve exactamente** el borrador anterior (comprobado con igualdad del
  estado entero, `sinTocar`).

### 8.3 Nombre pendiente: reglas

- **NP-1** Es del borrador (`horarioId`) y de la conversación en la que se dijo; caduca con `TURNOS_MEMORIA`.
- **NP-2** Se olvida al cancelar (escrito o con botón), al deshacer, al terminar en propuesta, o cuando la pregunta en
  curso es de **otra** orden (una pregunta que no es de renombrar lo deja vacío).
- **NP-3** «Cancela», «déjalo», «olvídalo», «da igual», «no hagas nada», «deshaz» son órdenes, nunca respuestas.
- **NP-4** Una respuesta en singular («a la del martes») entre varias clases pregunta **entre esas** (sin «Todas»),
  también fuera de renombrar; una respuesta sin nada reconocible («a la de Química» si no existe, «la que sea», «una»,
  «me da lo mismo») **no elige nada**: nunca todas ni una al azar.
- **NP-5** La propuesta dice la clase (actividad, día, horas), el nombre actual y el nuevo; no hay confirmación extra
  entre la respuesta y la propuesta.

### 8.4 Cantidades, aulas y duraciones: un papel por trozo

La causa común de H19, el aula y la duración es la misma: las horas y los días se repartían **antes** de dar a cada trozo
su papel. En `entenderOrden` ahora se **reservan** primero (arquitectura común, no excepciones sueltas):

1. **Cantidades** (`cantidadesEnTexto`): «(todas) las N (clases) de + actividad conocida», N ≥ 2, no detrás de «a, desde,
   hasta, entre…, la/clase de». El objetivo lleva `cantidad` y, si no encajan tantas, se pregunta («Hay 2 que encajan,
   no 3. ¿Cuáles?»).
2. **El dato de la orden** (`datoDeOrden`): el valor de profesor o aula («a la 2.3», «es Domingo Pérez»). Se quita el
   prefijo «aula» del valor.
3. **El nombre nuevo** de un renombrado.

Solo lo que queda libre se lee como hora o día. Las duraciones relativas tienen regla propia antes de quitar y añadir:
«media hora más/menos», «quítale/réstale/recórtale X» → acortar; «ponle/dale/añade X más» → alargar; «X más tarde/pronto»
sigue siendo desplazar. Con un nombre y sin alcance, se aplica a todas sus clases (la propuesta lo enseña).

### 8.5 Expectativas cambiadas (🔄, con su motivo)

- `test-asistente-identidad` **R11, R16, I3, X3** esperaban que renombrar a un nombre existente juntara **sin preguntar**
  (C-105 R6). C-106 decide lo contrario cuando hay datos que dejarían de verse (J-3): ahora tocan «Unir…» y pasan de
  «sin pregunta innecesaria» a «pregunta necesaria». Se añadió R11b (la pregunta enseña a Ana Ruiz).
- `test-asistente-fiabilidad` **D1** (escrito tras los reservados) pedía aplicar a todas sin decirlo; R4 de C-105 exige
  preguntar: la prueba toca «Todas».

### 8.6 Resultados

| Batería | Línea base (C-105) | Final |
|---|---|---|
| `test-asistente-fiabilidad` (nueva, en `verificar.sh`) | 30/72 | **86/86** (J 14, P 14, Q 8, U 7, T 11, I 15, D 4, M 8 + 5 DA-09) |
| `… --reservados` (Z1–Z22, escritos al principio, ejecutados al final) | — | 21/22 en la primera pasada («…a Libre»: «libre» se rechazaba como nombre) → regla general + variantes D1–D4 → **22/22** |
| `test-asistente-identidad` (C-105) con reservados | 100/101 (H19) | **101/101** (4 🔄, §8.5) |
| `test-asistente-entendimiento` / `test-asistente-horario` | 216/216 · 169/169 | sin cambios, sin tocar expectativas |
| Mutaciones (26 piezas de C-106 rotas a propósito) | 23/26 (sobrevivían: el dato sin reservar, «entre» en el resolutor genérico, respuesta sin rasgos = todas) | casos M1–M10 → **26/26** |
| Chromium («Horarios C-106», nueva) | — | 32 comprobaciones tocando la pantalla, a 390 y 320 px, sin escrituras ni errores de consola |

La mutación «respuesta sin rasgos = todas» sobrevivió a cuatro casos (M3, M7, M8, M5) porque la regla de la respuesta en
singular la tapaba: solo la mata una respuesta que no empieza por artículo («me da lo mismo», M9–M10). Se deja la
comprobación como defensa en profundidad.

### 8.7 Limitaciones

- **La actividad de origen queda guardada sin clases** tras «Unir» (a propósito: Deshacer exacto y nada se borra). No se
  ve en el horario; si molesta en otras listas, limpiarla es una decisión aparte.
- **El color casi siempre difiere** entre actividades (cada una tiene el suyo automático), así que juntar dos actividades
  distintas casi siempre pregunta. Es lo correcto (dejaría de verse un color), pero es una pregunta más.
- Tras un **Deshacer** del borrador, un «cámbiale…» sin nombre sigue refiriéndose a lo último que se habló. *(C-107, §9.4: es el mismo bloque y se enseña; si ya no existe, pregunta; «la otra» ya no puede ser la misma.)*
- «Pon Física a las tres» pregunta los días (es añadir, como siempre).
- Las cantidades exigen un nombre de actividad conocido justo detrás («las tres de Mates» con un alias sí; «las tres
  de esas», no).
- **Sin probar en el iPhone ni con voz real** (R1): el recorrido de Chromium no sustituye a tocarlo en el teléfono.

## 9. C-107 · Auditoría final de C-105/C-106 y preparación para la validación en el iPhone

> Encargo de Josué (2026-12-13): «auditar el estado real de C-105 y C-106 antes de decidir si se prepara una Preview». Sin
> rediseño ni funciones nuevas: buscar lo que se les escapó a las baterías y corregirlo con el cambio mínimo. Versión de
> trabajo v3.171.0 → **v3.171.1**. Sin commit, push, PR, merge, rebase ni despliegue (no autorizados).

### 9.1 Estado inicial (para recuperar el trabajo)

- Rama `claude/horarios-fase4-constructor`, HEAD `d2eee5e` (= `origin/claude/horarios-fase4-constructor`). C-105 y C-106
  sin commit en el árbol de trabajo (14 archivos modificados + 3 nuevos). Copia de recuperación fuera del repositorio
  (`git diff` completo y los tres archivos nuevos en un tar), en el directorio temporal de la sesión.
- `origin/main` en **`13b5056`** (no `dcb649e`, como decía el informe de C-106: aquella referencia local estaba sin
  actualizar). Base común `bcac642`; la rama lleva 31 commits que `main` no tiene y `main` 2 que la rama no tiene.

### 9.2 Actividades vacías tras «Unir»

**El modelo las admite y las decisiones las exigen.** Las actividades son de todos los horarios: el borrador nunca quita
actividades (`aplicarEnBorrador` rechaza el paso con `fuera_del_borrador`) y `componerBorrador` solo sustituye las que
cambiaron. Una actividad sin clases en un horario ya existía antes de C-106: la que solo se usa en otro horario, la que
deja la hoja de la Fase 4 al cambiar una clase a un nombre que existe, o la que se crea sin clases (`resumenActividades`
las cuenta como `sinUsar`). Borrarlas rompería Deshacer exacto y la identidad. Revisado:

| Dónde | Resultado |
|---|---|
| Cuadrícula, agenda, Hoy, calendario, exportación, mochila, analítica de la semana | Salen de los bloques: la vacía no aparece. |
| «Tus asignaturas y actividades (N)» (`actividadesOrdenadas`) | Aparece con 0 usos, como cualquier actividad sin clases; se puede abrir y borrar desde ahí. No es nuevo. |
| `resumenModulo` / `resumenActividades` | Suma 1 a `total` y a `sinUsar`. Correcto por definición. |
| Colores automáticos (`horarioEditor`) | Su color cuenta como usado: una actividad nueva evita ese color. Inofensivo. |
| Importación | Los duplicados se miran por clases (bloques), no por actividades. Al crear, la actividad que se llama así se reutiliza con sus datos (`buscarActividad`), como ya pasaba con una actividad sin clases. |
| Editor manual | `buscarActividad` también la reutiliza por nombre (con sus datos): coherente con lo anterior. |
| Asistente: **«Quita Matemáticas» / «Cambia el profesor de Matemáticas» después de unir Matemáticas a Física** | ❌ **Defecto D1**: la memoria de renombrados de C-105 (R7) traducía «Matemáticas» a «Física» para TODAS las clases de Física, así que proponía quitar también la Física de Luis o cambiarle el profesor a Luis. Corregido (§9.5). |
| Asistente: «Pon Matemáticas el jueves» tras unir | Reutiliza la actividad guardada (con Ana Ruiz y su material). Correcto (K14). |

### 9.3 Deshacer e identidad en cadena

La cadena del encargo (renombrar → deshacer → renombrar con otro nombre → profesor → deshacer → unir → deshacer → unir
otra vez → aula de la clase unida → deshacer) es ahora **K6**: los mismos ids de bloque y de actividad al final, ninguna
duplicada ni perdida, Naturales con el id de Biología y sin profesor, la clase unida en Física con su aula «Lab», Química
(vacía) intacta, Física con Luis y su color, y lo que se guardaría (`componerBorrador`) coincide con el borrador. En el
camino apareció el **defecto D2**: «Cambia el aula de la del lunes de las 12 a la 1.4» perdía «las 12», porque el
intervalo «de las 12 a la 1» pisaba el aula reservada y se descartaba entero. Preguntaba entre dos clases sin
necesidad (no cambiaba nada sin confirmar).

### 9.4 Contexto después de Deshacer

| Prueba | Antes de C-107 | Ahora |
|---|---|---|
| Deshacer un renombrado y «Cámbiale el nombre a Dinámica» | Propone esa misma clase (mismo bloque), enseñándola | Igual. Se considera **inequívoca**: es el mismo bloque, existe y la propuesta dice cuál es (K12). |
| Deshacer un «añadir» y «Quítala» | Pregunta: la clase ya no existe | Igual (K11). |
| Deshacer y «Quita esa» | La última clase de la que se habló, que sigue existiendo | Igual. |
| **Deshacer y «Quita la otra»** | ❌ **Defecto D3**: proponía quitar **la misma** clase (sin lista de candidatas, «la otra» caía en la regla de «esa») | «No sé a qué clase te refieres» (K8, K9), o las que encajaban y no se tocaron (K10). |
| Deshacer, Cancelar y empezar de nuevo | Correcto | Igual (K13). |
| Deshacer una unión y renombrar | Correcto: la clase vuelve a Química y se renombra con sus datos | Igual (K13). |
| Deshacer y una orden nueva con nombre | Correcto | Igual. |

La limitación de §8.7 («tras un Deshacer, “cámbiale…” sigue refiriéndose a lo último que se habló») queda así: se
refiere al mismo bloque si sigue existiendo (y se enseña), y pregunta si ya no existe. Ninguna referencia de contexto
toca otra clase.

### 9.5 Defectos y correcciones (mínimas)

| | Defecto | Corrección | Prueba |
|---|---|---|---|
| **D1** | Tras unir (o con «Que sigan aparte»), el nombre viejo se traducía a todas las clases del nombre nuevo: quitaría la Física de Luis o le cambiaría el profesor. | R7 recuerda **qué clases** se renombraron (`renombresDe`, `juntarRenombres` en `asistenteHorario.js`; se suman si se renombran en varios pasos) y solo traduce si las clases que hoy llevan el nombre nuevo son **exactamente** esas (`mismasClases` en `asistentePlan.js`). Si no, el nombre viejo se resuelve por el camino normal («En este horario no hay ninguna actividad que se llame…»). | K1–K5 |
| **D2** | Un intervalo que pisaba el valor reservado (aula, profesor, cantidad, nombre nuevo) se descartaba entero. | Las horas y los días se leen sobre el texto con lo reservado **tapado** (mismas posiciones), no descartando lo que lo pisa (`entenderOrden`). | K6, K7 |
| **D3** | «La otra» sin lista de candidatas era la última de la que se habló. | «La otra» nunca es la última: sale de la última lista o de las que encajaban y no se tocaron (`memoria.otras`, C-105); si no queda ninguna, se pregunta. | K8–K10 |
| **D4** | Con dos actividades del mismo nombre («Que sigan aparte»), «Pon Física el jueves» iba a la primera en silencio. | Se dice: «Hay 2 actividades «Física»: la clase nueva va con la primera (profesor Ana Ruiz…)». No se cambia a cuál va: eso es una decisión (§9.8). | K15 |

### 9.6 Revisión del diff de C-105/C-106

- **Ninguna protección debilitada:** N-1, la propuesta revisable, un paso por propuesta, la revisión de cambios en masa,
  `juntar_sin_decidir`, DEP-35 y C-84 siguen en su sitio. En `test-app-real.mjs` y `verificar.sh` el diff solo añade
  líneas (ninguna comprobación quitada).
- **Expectativas cambiadas:** solo las cuatro 🔄 de C-106 (R11, R16, I3, X3) y la D1 de la batería de fiabilidad,
  documentadas en §8.5. C-107 no cambia ninguna: añade K1–K15 y endurece K8/K9 para que exijan la pregunta.
- **Independencia:** la batería de fiabilidad se escribió antes del motor (línea base 30/72) y sus reservados no se
  miraron hasta el final. Los K de C-107 se escribieron al encontrar cada defecto (no son independientes, y se dice).
- **Sin IA, red, claves ni dependencias:** el diff no añade `fetch`, almacenamiento, claves ni imports externos.
  `package.json` solo cambia la versión. La comprobación DA-09 de la batería sigue en verde.
- **Código:** sin restos de depuración. Una ruta antigua sigue viva a propósito: la hoja manual (`guardarHojaEnBorrador`)
  une por nombre sin preguntar. Es del editor manual de la Fase 4, no del Asistente (`docs/03` C-105 «la hoja de
  actividad del editor manual no cambia»).
- **Detalle visual que ya existía (no corregido):** «En este horario no hay ninguna actividad que se llame
  «matematicas»» enseña el nombre normalizado, sin tildes. Viene de C-104; se verá en el iPhone.

### 9.7 Divergencia con `main` (sin integrar: no autorizado)

- **`main` tiene 2 commits que la rama no tiene:** `dcb649e` (el merge del PR #6, entregas A y A-bis de Horarios,
  v3.162.0: su contenido ya está en la rama) y `13b5056` (Estudios: Exámenes v1, **v3.168.0**, PR #8). Este último toca
  `EstudiosView.jsx`, `cierreEstudios.js`, `test-app-real.mjs`, `verificar.sh`, dos pruebas de Exámenes, `package.json`,
  `CHANGELOG.md` y `HANDOFF.md`. No toca Horarios, el Asistente, el modelo de datos, Supabase ni las dependencias.
- **Conflictos (simulados con `git merge-tree`, sin tocar nada):** solo de texto, en `CHANGELOG.md`, `HANDOFF.md` y
  `package.json`. Se mezclan solos `EstudiosView.jsx`, `test-app-real.mjs`, `verificar.sh` y `test-editar-examenes.mjs`.
  Los cambios de `main` también se aplican limpios sobre el árbol de trabajo actual (`git apply --check`).
- **Versiones:** `main` usó 3.168.0, el mismo número que la Fase 6 de la rama. Su entrada del CHANGELOG ya dice cómo
  resolverlo: al integrar Horarios, su entrada y su versión van encima, conservando las dos.
- **Riesgos de integrar después:**
  1. **Integrar la rama en `main` publica en producción** (Vercel publica desde `main`). La rama lleva la protección de
     Horarios (E1/E1-R/DEP-35), que exige instalar antes `supabase/horarios-instalacion.sql` en producción. Eso solo lo
     hace Josué (CLAUDE.md, «Horarios»).
  2. `test-app-real.mjs` y `verificar.sh` se mezclan solos, pero hay que pasar `verificar.sh` entero después (los dos
     lados añaden secciones).
  3. `EstudiosView.jsx`: los dos lados lo tocan (la rama, en E1-R · R3); se mezcla solo, pero hay que repasar el Home
     de Estudios en el recorrido.
- **Recomendación de integración (la decide Josué):** primero, commit de C-105 + C-106 + C-107 en la rama de trabajo.
  Después, **fusionar `main` en la rama** con un merge, no un rebase: 31 commits publicados y compartidos, sin reescribir
  historia. Resolver solo los tres conflictos de texto (las dos entradas en CHANGELOG y HANDOFF, Horarios encima; la
  versión de la rama). Pasar `verificar.sh` entero y sacar la Preview de esa rama. La integración en `main` (producción)
  se deja para después de la validación en el iPhone y de instalar el SQL en producción.

### 9.8 Pendiente de decidir (Josué)

- **Dos actividades con el mismo nombre** (tras «Que sigan aparte»). Hoy «Pon Física…» va a la primera (y ahora lo dice).
  «Cambia el profesor de Física a Pedro» propone cambiar las dos, en dos líneas visibles que se pueden quitar. ¿Debe el
  Asistente preguntar cuál? Es una decisión funcional: no se ha cambiado. → **Decidido por Josué en C-108: se pregunta
  (§10).**

### 9.9 Resultados

| Prueba | Resultado |
|---|---|
| `test-asistente-fiabilidad` (con reservados) | **123/123** (antes 108/108; +15 casos K) |
| `test-asistente-identidad` (con reservados) | 101/101 |
| `test-asistente-entendimiento` / `test-asistente-horario` | 216/216 · 169/169 (sin tocar expectativas) |
| Mutaciones C-107 (7 piezas de las correcciones) | **7/7** (una sobrevivió al principio: K8/K9 no exigían la pregunta → endurecidas) |
| Mutaciones C-106 (26) / C-104 (8) | 26/26 · 7/7 (la octava ya no aplica: el código cambió en C-104) |

Las cifras de Chromium y de `verificar.sh` están en el informe final de C-107 (`HANDOFF.md`).

### 9.10 Limitaciones y validación pendiente

- **Sin probar en el iPhone ni con voz real.** Todo se reproduce escrito; el recorrido de Chromium no sustituye a tocar
  la pantalla del teléfono ni al dictado.
- No comprobado: Supabase real, sincronización entre aparatos y a qué Supabase apuntaría una Preview (sus variables de
  entorno no se ven desde aquí).
- Las del §8.7 que siguen: el color casi siempre difiere y juntar casi siempre pregunta; «Pon Física a las tres» pregunta
  los días; las cantidades necesitan un nombre conocido detrás.

## 10. C-108 · Actividades distintas con el mismo nombre: se pregunta cuál

**Decisión de Josué (encargo C-108, 2026-12-13).** Si hay dos o más actividades con el mismo nombre y la orden no permite
distinguirlas, el Asistente pregunta cuál. Nunca las cambia todas, nunca elige la primera y nunca trata dos actividades
del mismo nombre como una. Si la orden ya dice cuál (día, hora, profesor, aula) o solo hay una, no pregunta. Sustituye
el aviso de C-107 (D4, «la clase nueva va con la primera»): esa expectativa se da la vuelta (K15), no se borra.

### 10.1 Comportamiento

| Orden (con dos «Física») | Antes (C-107) | Ahora (C-108) |
|---|---|---|
| «Cambia el profesor de Física a Pedro» | dos líneas, una por actividad | «Hay 2 actividades «Física». ¿Cuál?» · una opción por actividad |
| «Cambia el aula de Física a la 2.3» / «Quita Física» | todas las clases de las dos | la misma pregunta; elegida una, solo sus clases |
| «Cambia el nombre de Física a Ciencias» | pregunta clase a clase (C-105 R4) | igual (ya preguntaba) |
| «Pon Física el jueves de 10 a 11» | iba con la primera y lo decía | «¿Con cuál va la clase nueva?»; elegida, la clase va con esa (sin crear otra) y lo dice |
| «Renombra Biología como Física» (unir) | se unía a la primera «Física» | «¿A cuál la uno?» · una opción por «Física» + «Que siga aparte» + Cancelar |
| «… de la Física del martes», «… de las 8 del lunes», «… de Luis» | — | sin pregunta: la orden ya dice cuál |
| «Quita todas las de Física» | todas | todas: «todas» lo dice Josué (no es elegir en silencio) |
| Dos nombres repetidos a la vez («Quita Física y Biología») | todas | se pregunta clase a clase |

- **Las opciones** dicen lo que distingue a cada una con lo que hay: «Física — lunes, 08:00 y 1 más», «Física — martes,
  10:00», o «Física — sin clases en este horario». Si dos se leerían igual, llevan su profesor (o su aula).
- **Contestar escrito** vale igual que tocar: «la del martes», «la de las ocho», «la primera», «la de Luis». Si la
  respuesta encaja en las dos («la de por la mañana») o en ninguna («la que sea»), se vuelve a preguntar, tantas veces
  como haga falta. Cancelar no cambia nada.
- **Identidad:** la elegida conserva su id; la otra no cambia ni un dato (profesor, aula, color, material, notas) ni una
  clase. Las clases de la elegida solo cambian su marca `actualizadoEn`, como al editarla a mano. Deshacer devuelve el
  borrador exacto, byte a byte.

### 10.2 Implementación (cambio mínimo)

- `asistentePlan.js` · `resolverObjetivo`: si el alcance sale «todas» **implícito** (un nombre sin artículo, C-104) y
  las clases que quedan son de dos o más actividades con el mismo nombre, devuelve la pregunta `bloqueIds` con un botón
  por actividad (`botonesDeActividades`, `etiquetaActividad`). Con dos nombres repetidos a la vez, pasa a preguntar clase
  a clase. Las demás clases de la orden que no son ambiguas van en cada opción.
- `asistentePlan.js` · añadir: con varias actividades de ese nombre (`actividadesLlamadas`), pregunta `actividadId`;
  la elegida viaja en la línea (`{ tipo: 'anadir', actividadId }`).
- `asistentePlan.js` · renombrar/unir: con varias actividades que ya tienen el nombre nuevo, pregunta `unirCon`; la
  elegida viaja en `a.destinoId`.
- `asistenteHorario.js`: `fijarRespuesta` acepta `actividadId` y `unirCon`, y las respuestas escritas a una pregunta
  por actividad (`botonDeRespuesta`: solo si señala un botón y uno solo). La línea de añadir y la de renombrar llevan su
  elección al borrador.
- `importacionHorario.js` · `conActividadElegida`: la clase nueva pasa a la actividad elegida. Si al crearla se hizo una
  actividad que se queda sin clases, se quita (no existía antes). Si la elegida ya no está, la línea no vale.
- `borradorHorario.js` · `renombrarClasesEnBorrador({ destinoId })`: une a la elegida; si ya no existe, no une a otra.
- Sin tocar: N-1, la propuesta revisable, un paso del borrador, C-103 a C-107, DEP-35, C-84. Por reglas: sin red, sin
  IA, sin dependencias.

### 10.3 Pruebas

- `test-asistente-fiabilidad.mjs`, sección «4 quinquies» (**L1–L33**). Horario D: el E con dos «Física» distintas
  (Luis/rojo/martes y Ana Ruiz/azul/Calculadora/lunes y miércoles). Horario DD: además, dos «Biología». Cubren
  profesor, aula, quitar, renombrar, añadir, unir y aparte. También elegir por botón, por escrito y por orden, respuestas
  ambiguas, Cancelar, Deshacer (byte a byte), selección por día, hora o profesor, una sola coincidencia, «todas» dicho,
  dos nombres repetidos y la anáfora después de elegir. K15 se da la vuelta (🔄, por la decisión de Josué).
- Recorrido de Chromium, sección «Horarios C-106» (paso 3 bis, «C-108»), tocándolo de verdad:
  - la pregunta con sus dos opciones y sin salirse de lado a 390 px;
  - tocar «Física — martes» propone una línea;
  - «Pon Física…» pregunta con cuál va y se contesta escrito («la de Luis»);
  - «Deshacer» devuelve Matemáticas.
- Mutaciones de C-108 (12): **11/11 aplicables detectadas**. Una es equivalente: «elegir el primero si encaja en
  varios» no puede darse, porque las clases propias de cada botón no se solapan. El script de mutaciones ahora cuenta
  como detectada una batería que se cae; antes una caída pasaba por mutación viva.

### 10.4 Lo que no cambia o queda abierto

- «Cámbiale el aula a la 4.4» no se entiende ni con una sola actividad. Es anterior a C-108 (como «Ponle de profesor a
  Pedro», C-107); con «Cambia el aula de esa a la 4.4» sí se entiende.
- La rama «esa asignatura» de `resolverObjetivo` mira `obj.texto`, que el analizador no rellena: ya estaba muerta antes
  de C-108 y no se toca. «Quita esa asignatura» se queda con la clase de la que se hablaba (L30).
- Renombrar con varias clases sigue preguntando clase a clase con «Todas» (C-105 R4). «Todas» sobre dos actividades
  lleva a la pregunta de juntarlas (C-106).
- Sin probar en el iPhone ni con voz real.
