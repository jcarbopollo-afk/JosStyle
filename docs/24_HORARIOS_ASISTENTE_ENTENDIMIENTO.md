# 24 · Horarios — el entendimiento del Asistente (rediseño, Fase 6)

> Encargo de Josué (2026-12-12): «rediseño profundo del entendimiento del Asistente de Horarios». Este documento es la
> especificación, el diseño y el registro de ese trabajo. **Jerarquía:** `docs/17` y su Anexo (prevalece) → `docs/19` →
> `docs/20` → `docs/23` (la Fase 6 tal como se aprobó) → este. No sustituye a `docs/23`: lo amplía. Lo que aquí cambia una
> decisión de `docs/23` §6 lo dice expresamente (C-104, `docs/03`).
>
> **Entorno:** ENTORNO 1, `/home/user/JosStyle`, rama `claude/horarios-fase4-constructor`, base `a76496e` (v3.168.0). Sin
> commit, push, PR, merge ni despliegue sin autorización expresa de Josué.

## 0. Restricciones que mandan

- **C-103 / DA-09:** se llama «Asistente», funciona con **reglas**; ni modelo generativo, ni claves, ni servicios externos
  de IA, ni red. Si algo exigiera cambiar esto, se documenta como límite y se pregunta (no se cambia).
- **El Asistente propone; Josué revisa; el borrador recibe los cambios en un paso; guardar exige confirmar** (`docs/19`
  §11, `docs/23`). Ninguna mejora del entendimiento salta la revisión de la propuesta, N-1, ni el escritor protegido.
- **Privacidad:** nada de audio ni texto sale del aparato por culpa del Asistente. La memoria de la conversación vive en
  memoria (C-84: en Horarios no se guarda nada pendiente en el aparato).

## 1. Auditoría: dónde fallaba de verdad (medido, no supuesto)

Se pasaron por el motor de `a76496e` las 27 órdenes del encargo y otras de control, sobre un borrador con Matemáticas
(lu, mi 08–09), Biología (lu 09–10), Física (lu 10–11), Inglés (ma, mi 18–19), Química (ma 17–18), Historia (ju 18–19),
Informática (vi 16–17) y Música (vi 18–19). Script: `scripts/test-asistente-entendimiento.mjs`, sección «Diagnóstico».

| Orden | Lo que hacía | Etapa que falla |
|---|---|---|
| «Ponme Inglés los lunes y miércoles de cinco a seis» | propone **05:00–06:00** | 8 · referencia temporal (no usa el contexto del horario para la hora) |
| «Añade Física el jueves a primera hora» | pregunta la hora | 8 · «primera hora» no existía |
| «Quiero tener Matemáticas dos días a la semana» | «¿Qué quieres hacer?» | 4 · intención («quiero tener» no es un verbo conocido) |
| «Quita la clase del martes» | busca una actividad llamada **«del»** | 5/7 · el nombre es «lo que va tras el verbo» |
| «Borra todas las actividades que tengo a las seis» | busca **«todas las actividades que tengo»**, hora 06:00 | 4/7/8 · no hay cuantificadores ni selectores; hora sin contexto |
| «Elimina lo que haya el viernes por la tarde» | busca **«lo que haya»** | 7 · sin selector por día y parte del día |
| «Cambia la hora de Inglés, pero deja el día igual» | actividad **«hora de Inglés, pero deja»** | 4/5 · sin atributos («la hora»), sin restricciones («deja el día igual») |
| «La que tengo después de Biología, muévela media hora» | «¿Qué quieres hacer?» | 4/7 · verbo con clítico («muévela») y relación («después de») |
| «Quita la última clase del lunes» | busca **«última clase»** | 7 · sin posición |
| «La actividad de las seis no es Física, es Química» | «¿Qué quieres hacer?» | 4 · sin correcciones ni renombrar |
| «Elimina la actividad de las seis» | busca **«las seis»** | 7/8 · sin selector por hora |
| «Quita todas las actividades entre las cinco y las siete» | busca **«todas las actividades»** | 7/8 · sin intervalos |
| «Mueve la clase de Inglés del miércoles a las seis al jueves» | la lleva al jueves **06:00** | 8 · la hora del selector tomada como destino, y sin contexto |
| «quita imformatica» / «quita la de mates» | «no hay ninguna actividad que se llame…» | 6 · sin tolerancia a errores ni abreviaturas |
| «elimina las actividades de las seis excepto la de química» | **propone quitar Química** (la excepción) | 4/7 · sin excepciones: **falso positivo destructivo** |
| «cambia todas las clases de inglés a las cinco» | busca «todas las clases de inglés» | 7 · cuantificador como parte del nombre |
| «¿Qué tengo el martes a las seis?» | lista el martes entero | 8 · la hora de la consulta se ignoraba |
| «renombra química a física y química» | «¿Qué quieres hacer?» | 4 · sin renombrar |

**Lo que sí funcionaba:** añadir con todo dicho, quitar o mover por nombre exacto (sin tildes), día libre, copiar día,
consultas por actividad y día, organizar, y toda la revisión (`pasarPropuesta`, N-1, un paso, Deshacer).

**Causa raíz (una, no veinte):** el intérprete tenía **un único hueco para el objetivo, «el nombre»**, relleno con «el
texto que sigue al verbo hasta el primer día u hora». No existía el concepto de **selector** (qué clases: por nombre, día,
hora, intervalo, posición, relación, contexto, cuantos y excepto), ni el de **destino** separado del selector, ni horas
resueltas con el contexto del horario, ni nombres aproximados, ni memoria de la conversación, ni varias órdenes en una.
Parchear frase a frase habría dejado la misma causa.

### 1.1 Voz (etapas 1 y 2)

- **JosStyle no tiene reconocimiento de voz propio.** No hay `SpeechRecognition` en el código y Ajustes declara que la
  app no pide micrófono. La «voz» que usa Josué es **el dictado del teclado del iPhone**: iOS transcribe y escribe **solo
  el texto final** en la caja. La app no recibe audio, ni alternativas, ni confianza: **no hay nada que aprovechar** de esa
  vía, y no se inventa.
- Lo que el dictado de iOS suele producir en castellano (y el motor tiene que aguantar): números en cifras («a las 6»,
  «18:00», «6:30»), «p. m.»/«a. m.», mayúsculas y puntos automáticos, palabras pegadas o partidas («alas seis», «pon me»),
  repeticiones («el el lunes»), muletillas («eh», «vale», «a ver»), autocorrecciones dichas en voz alta («el martes, no,
  el jueves»), y **nombres poco frecuentes deformados** («imformática», «quimica», «ingles»).
- **La Web Speech API** (`webkitSpeechRecognition`) existe en Safari de iOS, pero envía el audio a los servidores de
  Apple, exige el permiso de micrófono y en una app instalada en la pantalla de inicio su comportamiento no está
  garantizado; sus alternativas y su confianza no son fiables en WebKit. Usarla contradice lo que Ajustes promete
  («no pide micrófono») y la regla de privacidad: **es una decisión de Josué (DEP-36)**, no técnica. No se implementa.
  *No verificado en un iPhone desde esta sesión.*
- **Conclusión:** casi todos los fallos observados **no son de voz**: son del motor (etapas 3 a 9). Lo que es de voz (un
  nombre que llega deformado) se trata en el motor con nombres aproximados y fonética (§4.4).

## 2. Matriz de escenarios (especificación funcional y base de pruebas)

Formato por familia: **intención · ejemplos · datos/referencias · cuándo NO preguntar · cuándo SÍ · riesgo · prueba**.
Cada ejemplo tiene su caso en el corpus (`scripts/test-asistente-entendimiento.mjs`), con variantes (orden de palabras,
sinónimos, horas en cifras/letras/24 h, sin nombre cuando la hora basta, ruido de dictado).

### F1 · Crear / añadir
- «Ponme Inglés los lunes y miércoles de cinco a seis» · «Inglés lunes 17-18» · «apúntame natación martes y jueves a
  las 7 de la tarde una hora» · «Quiero tener Matemáticas dos días a la semana» (→ F12 organizar) · «Añade Física el
  jueves a primera hora».
- Datos: nombre (conocido o nuevo), días, inicio, fin o duración, profesor/aula opcionales.
- No preguntar: hora sin «de la tarde» cuando el horario la sitúa sin duda (C-104); duración cuando «de X a Y»; nombre
  con un error pequeño si hay una única actividad parecida y bien respaldada.
- Preguntar: días o inicio no dichos; fin y duración no dichos; hora con dos lecturas posibles (08 o 20 en un horario
  vacío); nombre parecido a una actividad existente pero no seguro («¿Es Física o una nueva?»).
- «A primera hora» = la hora en que empieza la primera clase de ese día (o, si el día está vacío, la primera del horario);
  dura lo de esa primera clase si no se dice. «A última hora» = cuando acaba la última de ese día. Si no hay nada en el
  horario, se pregunta.
- Riesgo: crear un duplicado con otro nombre («mates» junto a «Matemáticas»). Se resuelve contra el catálogo.

### F2 · Quitar (uno, varios, todos los que cumplen algo)
- Por nombre «quita Física» · por día «quita la clase del martes» · por hora «elimina la actividad de las seis» · día y
  hora «elimina lo que tengo el martes a las seis» · intervalo «quita todo entre las cinco y las siete» · parte del día
  «elimina lo que haya el viernes por la tarde» · posición «quita la última clase del lunes», «las dos primeras del
  lunes» · relación «quita la que va después de Biología» · contexto «quítala», «esa no» · con excepción «elimina las de
  las seis excepto la de Química», «quita todas las de Inglés menos la del lunes».
- Alcance: «la/el/la clase» = **una**; «las/todas/lo que haya/todo» = **todas las que cumplan**; sin artículo con un
  nombre («quita Física») = todas las de ese nombre (como antes).
- No preguntar: una sola clase cumple la condición («la de las seis del martes»); «todas» deja claro el alcance.
- Preguntar: **una** pedida y varias cumplen → se enseñan **todas** (nombre · día · hora) para elegir; ninguna cumple →
  se dice y se ofrecen las más cercanas (p. ej. a las 18 no empieza ninguna, pero Inglés va de 17:30 a 18:30).
- Riesgo: **falso positivo destructivo**. Reglas: nunca se toma un cuantificador o una muletilla como nombre; una
  excepción nunca entra en lo que se quita; una hora sin contexto suficiente no selecciona nada (se pregunta).

### F3 · Mover / cambiar día / cambiar hora / desplazar / duración
- «Pasa la clase de Química al jueves» · «mueve Física al jueves a las 6» · «Mueve la clase de Inglés del miércoles a
  las seis al jueves» (selector: Inglés + miércoles + 18:00; destino: jueves) · «Cambia la hora de Inglés a las cinco,
  pero deja el día igual» · «retrasa Música media hora» · «adelanta la de las seis una hora» · «la que tengo después de
  Biología, muévela media hora» · «haz que Historia dure hora y media» · «alarga Química hasta las siete» · «empieza
  Física a las 10 y cuarto» (cambia inicio, conserva duración) · «que Física acabe a las 11:30» (cambia fin).
- Selector y destino van separados: una hora/día **del** objetivo («del miércoles a las seis») frente a una **al** que va
  («al jueves», «a las siete»). Con dos horas: la primera selecciona y la segunda es destino.
- No preguntar: conserva lo no dicho (día, duración) — «deja el día igual» lo confirma.
- Preguntar: varias candidatas para «una»; desplazamiento sin sentido («muévela media hora» sin «antes/después»): un
  botón «Más tarde» y otro «Más pronto»; destino que coincide (no se fuerza: la línea se enseña como «coincide»).
- «Si no cabe el jueves, prueba el viernes»: destino con alternativa; la propuesta usa la primera que vale (N-1) y dice
  cuál descartó y por qué.

### F4 · Renombrar / corregir / sustituir
- «La actividad de las seis no es Física, es Química» (corrige **esa clase**) · «cambia el nombre de Química a Física y
  Química» (todas las clases de Química de **este** horario) · «en vez de Música pon Plástica el viernes» · «sustituye
  Física por Química» · «renombra mates a Matemáticas».
- Regla de datos: renombrar en el Asistente **pasa esas clases a la actividad con el nombre nuevo** (o crea una), como la
  hoja de edición (`guardarHojaEnBorrador`). **Nunca renombra la actividad compartida** ni la asignatura de Estudios (sería
  cambiar todos sus horarios en silencio).
- Preguntar: la clase a corregir no se identifica sin duda.

### F5 · Profesor y aula
- «el profesor de Física es Ramírez» · «pon a Laura de profe en Inglés» · «Química es en el laboratorio» · «la de las
  seis del martes, en el aula 12».
- Datos del modelo: el profesor es de la **actividad** (`persona`: cambia en todos sus horarios, y la línea lo dice); el
  aula puede ser de la **clase** (`ubicacion` del bloque).

### F6 · Duplicar / repetir / frecuencia
- «Pon esa misma asignatura también el viernes» · «y también el miércoles» (tras añadir Inglés el lunes) · «repite
  Física el jueves a la misma hora» · «duplica la de las seis al viernes» · «Historia tres veces por semana» (→ F12).
- Toma de la clase de referencia lo no dicho (hora, duración, nombre).

### F7 · Día libre, franja libre y copiar
- «Déjame el miércoles libre» · «deja libre el viernes por la tarde» · «deja libre esa hora» (la de la conversación) ·
  «vacía de 17 a 19 el martes» · «copia el lunes al martes» · «haz el jueves igual que el lunes».
- Franja libre = quitar las clases que **empiezan** dentro; las que la atraviesan se nombran y se preguntan.

### F8 · Intercambiar
- «Intercambia Física y Química» · «cambia de sitio la de las seis y la de las cinco del martes» → los dos cambios de un
  golpe (un intercambio no se valida como dos movimientos sueltos, que chocarían entre sí).
- Preguntar: alguna de las dos no es única.

### F9 · Consultar
- «¿Cuándo tengo Historia?» · «¿qué días tengo Inglés?» · «¿qué tengo el martes a las seis?» (lo que **empieza** o **está**
  a esa hora) · «¿qué tengo mañana a las cinco?» (fecha concreta: se responde con el día de la semana de mañana, en la
  semana tipo, y se dice) · «¿cuánto tiempo libre tengo el jueves?» · «¿qué actividades coinciden?» · «¿cuántas horas de
  Inglés tengo?» · «¿a qué hora acabo el lunes?» · «¿qué tengo después de Física?».

### F10 · Contexto, anáforas y correcciones
- «Añade Inglés el lunes a las cinco» → (propuesta) → «y también el miércoles» = Inglés, misma hora y duración.
- «Mueve Física al jueves» → «¿a qué hora?» → «a las seis» completa **esa** orden.
- «No, me refería al jueves, no al martes» · «mejor a las siete» · «esa no, la otra» · «la misma pero el viernes» ·
  «haz lo mismo con Química» · «haz lo mismo con las demás asignaturas» (se repite la operación para cada nombre; se
  enseña antes).
- La memoria vive mientras se trabaja en **ese** borrador y caduca (8 turnos sin usarla, cambiar de horario o
  «cancela»). No se mezcla entre borradores.

### F11 · Varias órdenes en un mensaje
- «Añade Inglés el lunes, mueve Física al jueves y elimina la clase del viernes» · «Deja libre el viernes y reparte las
  horas de Historia entre lunes y miércoles» · «Mueve las dos primeras clases del lunes al miércoles» · «Pon Física
  después de Matemáticas» (relación como destino) · «Cambia todas las clases de Inglés a las cinco».
- Se separan sin romper «lunes y miércoles» ni «Física y Química». Cada orden se resuelve **con el resultado de las
  anteriores** (una clase quitada antes no se puede mover después: se dice). La propuesta lleva todas las líneas,
  agrupadas por orden.

### F12 · Organizar (ya existía) con lenguaje natural
- «Quiero Matemáticas tres veces por semana, pero nunca los martes» (días excluidos) · «Quiero tener Matemáticas dos días a
  la semana» · «reparte 3 horas de estudio por las tardes». Sigue `docs/23` §6 (ventana con botón, sin redondear).

### F13 · Deshacer, cancelar y modificar la propuesta
- «deshaz lo último» → botón que hace el «Deshacer» del borrador (no lo hace el chat solo) · «cancela» / «déjalo» ·
  «quita la línea de Física» (de la propuesta) · «vale» / «sí» para aceptar una sugerencia de nombre.

### F14 · Casos límite
- Órdenes contradictorias («pon Inglés el lunes de 6 a 5»): se dice por qué no y se pide la hora.
- Nombres duplicados (dos «Matemáticas» con distinto profesor) o con número («Matemáticas 1/2», «II»): un número distinto
  nunca se fusiona.
- Actividades solapadas o que atraviesan la hora pedida: se nombran, no se toman en silencio.
- Temporadas (D-I9): el Asistente trabaja con las horas de siempre; si una clase tiene horas propias en otra temporada,
  moverla avisa de que esas horas no cambian.
- Referencias a algo que ya no existe (quitado antes en el mismo mensaje o en el borrador): «ya no está».
- Fechas concretas («mañana», «el día 14») para cambios: no tocan la semana tipo (`docs/23` §6).
- Texto vacío, solo muletillas, emojis, mayúsculas, números absurdos («a las 37»).

## 3. Alternativas técnicas y elección

| Opción | Fiabilidad | Mantenimiento | Privacidad | Rendimiento | Decisión |
|---|---|---|---|---|---|
| Seguir parcheando el intérprete de un hueco | baja (la causa sigue) | malo | ✓ | ✓ | ✗ |
| Gramática formal completa (PEG/CFG) | alta para frases previstas; frágil con dictado | difícil | ✓ | ✓ | ✗ (rígida) |
| Modelo generativo / servicio externo | — | — | ✗ | — | **prohibido** (C-103/DA-09) |
| **Tubería determinista por capas** (normalizar → separar órdenes → entidades con posición → orden estructurada → resolver con el borrador → plan → validación) | alta y comprobable por capa | bueno (cada capa con sus pruebas) | ✓ | ✓ (todo local, µs–ms) | **elegida** |

Piezas elegidas dentro de la tubería: normalización ortográfica y de dictado; léxico de verbos, cuantificadores,
posiciones, relaciones y anáforas; **selectores** (qué clases) separados de **destinos** (adónde); resolución de nombres
con distancia de edición, clave fonética del castellano, abreviaturas, siglas y alias confirmados en la sesión; horas
resueltas con el contexto del horario; **política de confianza** de tres salidas (seguir / ofrecer / preguntar); contexto
conversacional estructurado; plan secuencial; y la **validación independiente que ya existía** (`pasarPropuesta`, N-1).

## 4. Arquitectura implementada

```
texto ─▶ asistenteLenguaje  limpiar dictado · números · muletillas · autocorrecciones · separar órdenes · entidades
       ─▶ asistenteNombres   ¿qué actividad es? (exacto · alias · abreviatura · sigla · error · fonética) + confianza
       ─▶ asistenteEntender  orden estructurada {accion, objetivo(selector), destino, datos} + contexto de la conversación
       ─▶ asistentePlan      resolver selectores y horas con el borrador → cambios; varias órdenes en secuencia
       ─▶ asistenteHorario   (fachada de siempre) pasarPropuesta: N-1, un paso, Deshacer · dialogoAsistente
```

(Los contratos de cada módulo, en §6.)

### 4.1 La orden estructurada
`{ accion, objetivo, destino, datos, faltan, avisos, texto }`
- `accion`: anadir · quitar · mover · cambiar_hora · cambiar_duracion · desplazar · renombrar · sustituir ·
  intercambiar · duplicar · profesor · aula · dia_libre · copiar_dia · consultar · organizar · deshacer · cancelar.
- `objetivo` (selector): `nombres` (con confianza), `dias`, `hora` (`{modo:'inicio'|'intervalo'|'parte'|'desde'|'hasta'}`),
  `posicion` (`primera`/`ultima`/`n`, `cantidad`), `relacion` (`despues`/`antes` de otro selector), `alcance`
  (`uno`/`todas`), `excepto` (selectores), `anafora`.
- `destino`: `dias`, `inicio`, `fin`, `duracion`, `desplazamiento` (± min), `primeraHora`/`ultimaHora`, `relacion`,
  `alternativas`.

### 4.2 Horas con el contexto (C-104)
Una hora «de reloj» sin marca («a las seis», «de cinco a seis») tiene dos lecturas (06/18). Reglas, en orden:
1. Marca explícita («de la tarde», «p. m.», «de la mañana») o forma de 24 h («18», «08:00», «6:30» con cero) → esa.
2. **Para seleccionar** («elimina la de las seis»): la lectura en la que **existe** alguna clase; si existen en las dos,
   se pregunta.
3. **Para crear o mover:** la lectura que cae dentro de lo que ya ocupa el horario (primera hora … última); si no hay
   nada, dentro de 07:00–22:00. Si las dos caben, se pregunta con dos botones.
4. Un rango sigue la misma mitad del día salvo que el fin quede antes que el inicio («de 11 a 1» → 11:00–13:00).
La propuesta escribe siempre la hora resuelta («18:00»), así que nunca queda escondida.

### 4.3 Política de confianza y preguntas
- **Una** coincidencia clara → se prepara la propuesta (sin preguntar).
- **Varias** y se pidió una → se enseñan todas (nombre · día · hora) con botones.
- **Falta un dato** → se pide **solo ese**.
- **Nombre aproximado** bien respaldado (puntuación ≥ 0,85 y sin otra cerca) → se usa y la propuesta dice «has dicho
  "imformatica"»; entre 0,6 y 0,85, o con otra cerca → «¿Te refieres a Informática?» con botones; < 0,6 → nombre nuevo
  (añadir) o «no hay ninguna» (quitar/mover).
- **Contradicción** nombre/día/hora (p. ej. «Física del martes» y Física no está el martes) → se dice y se ofrecen las
  que sí hay.
- **Destructiva** con alcance dudoso → se aclara antes de proponer; la propuesta siempre enseña cada línea y se puede
  quitar.
- **Imposible** → el motivo y una alternativa.

### 4.4 Nombres
Fuentes: clases del borrador, actividades de los demás horarios, asignaturas de Estudios y las nuevas del borrador
(importación C-102). Puntuación: exacto (sin tildes ni mayúsculas) 1 · alias confirmado en la sesión 0,98 · abreviatura
conocida o prefijo único (≥ 3 letras) 0,9 · sigla («EF», «FyQ») 0,88 · fonética igual o un error (≥ 5 letras) 0,86 · dos
errores (≥ 7 letras) 0,7 (siempre «¿te refieres a…?», nunca directo). **Reglas que impiden fusionar cosas distintas:** un número/romano distinto («Matemáticas 1» ≠
«2») descarta; si existe la exacta («Física») no se considera la que la contiene («Educación Física»); dos candidatas a
menos de 0,1 → se pregunta. Un alias se aprende **solo** cuando Josué confirma una sugerencia y vive en la conversación
(no cambia el nombre oficial ni se guarda; guardarlo entre sesiones es DEP-37, decisión de Josué).

## 5. Pruebas (plan)
- Por capa: limpieza y entidades; nombres; selectores y horas; intenciones por familia; contexto; varias órdenes;
  ambigüedad; destructivas; integración con el borrador (un paso, Deshacer, N-1); regresión (`test-asistente-horario`
  entero, sin borrar nada: lo que cambia a propósito se da la vuelta con 🔄).
- **Corpus** en castellano de España con variantes generadas (orden, sinónimos, horas en letras/cifras/24 h, sin nombre,
  ruido de dictado) y **métricas**: intención, entidades, actividad elegida, operación construida, preguntas innecesarias,
  ejecuciones incorrectas, falsos positivos destructivos, no resueltos. Sin umbrales que escondan fallos: cada fallo se
  lista.
- **Mutaciones** deliberadas del motor para comprobar que las pruebas las detectan.
- Chromium a 390 y 320 px: candidatas con botones, propuesta con antes → después, accesibilidad.

## 6. Contratos

Todos los módulos son **funciones puras** (ni red, ni almacenamiento, ni interfaz, ni IA: lo comprueba la sección 9 de
`scripts/test-asistente-entendimiento.mjs`). Lo único que escribe es el borrador en memoria, y solo a través de
`anadirPropuestaAlBorrador` → `pasarPropuesta` → las funciones de `borradorHorario.js` de siempre.

| Módulo | Entra | Sale |
|---|---|---|
| `src/lib/asistenteLenguaje.js` | texto | `limpiarDictado(t)` (muletillas, números en letra, autocorrecciones «a las cinco, no, a las seis», «al martes, digo al jueves»); `separarOrdenes(t)` → órdenes; `horasEnTexto`, `resolverHora(v, {existentes, ventana})` y `resolverRango` (C-104); `lecturasDeHora`; días, duraciones, desplazamientos («media hora más tarde»), partes del día. |
| `src/lib/asistenteNombres.js` | dicho + catálogo + alias | `resolverNombre(dicho, catalogo, {alias})` → `{estado: exacto·seguro·dudoso·varios·ninguno, nombre, via, puntos, candidatos}`; `nombresEnTexto`; `claveNombre`; `nombreBonito` (mayúsculas solo si todo vino en minúsculas); `nombreConOficiales` (devuelve la grafía oficial de las palabras conocidas). |
| `src/lib/asistenteEntender.js` | una orden + `{catalogo, alias, memoria}` | `entenderOrden` → `{accion, objetivo (selector), destino, datos, fragmento, avisos}` (§4.1). No mira el borrador: solo el texto y los nombres. |
| `src/lib/asistentePlan.js` | orden + `{clases (vista), clasesBase, memoria, alias, hoy}` | `planificarOrden` → `{cambios}` · `{pregunta, orden}` (con botones) · `{intencion}` (la ruta antigua de F6) · `{respuesta}` · `{repetirOrden}`. `resolverObjetivo` (selector → ids o pregunta), `clasesDeVista`, `aplicarEnVista` (lo que ve la orden siguiente del mismo mensaje). `clasesBase` es el borrador de antes del mensaje: fija la ventana horaria (C-104) y el «hueco que deja» una orden anterior. |
| `src/lib/asistenteHorario.js` (fachada) | sesión + `{texto}` o `{boton}` + `{borrador, estadoAhora, hoy, asignaturas}` | `dialogoAsistente` → `{sesion, respuesta: {texto, botones, propuesta?, deshacer}}`; `anadirPropuestaAlBorrador` → `{borrador, aplicadas, sesion}` (un paso); `sesionVacia`, `TURNOS_MEMORIA`. |

**Sesión** (vive en el estado de la pantalla, nunca en el aparato — C-84): `{cola, hechas, respuestas, avisos, pregunta,
orden, propuesta, memoria}`. `memoria = {horarioId, ultimos (ids), ultimaOrden, alias, turnos}`: por borrador (otro
horario → memoria nueva) y caduca a los `TURNOS_MEMORIA` = 8 turnos sin tocar nada (los alias confirmados se quedan
mientras dure la conversación).

**Cambios** que entiende `pasarPropuesta`: `anadir`, `quitar`, `mover` (día/horas), `renombrar`, `profesor`, `aula`
(las tres por la hoja de la actividad, como a mano) e `intercambiar` (los dos movimientos en una aplicación y la revisión
N-1 del conjunto). Cada línea sale `ok`, `coincide`, `duplicado`, `no_existe`, `no_vale` o `sin_comprobar`; solo las
`ok` se añaden.

**Pantalla** (`AsistenteHorarioView`): «deshaz» escrito llama a `onDeshacer` (el Deshacer del borrador de siempre);
añadir y descartar conservan la memoria de la conversación; las preguntas son botones «Asignatura · día hh:mm–hh:mm»
y, si caben varias, «Todas (n)».

## 7. Registro
- 2026-12-12 · E6-1/2/3: auditoría medida (§1), voz (§1.1), matriz (§2), alternativas y arquitectura (§3–§4). C-104
  (horas con contexto) en `docs/03`; DEP-36 (voz propia) y DEP-37 (alias entre sesiones) quedan para Josué.
- 2026-12-12 · E6-4/5: `asistenteLenguaje.js` y `asistenteNombres.js` (limpieza de dictado, números, horas C-104,
  nombres con confianza y reglas que impiden fusionar).
- 2026-12-12 · E6-6/7/8: `asistenteEntender.js` y `asistentePlan.js`; la fachada `asistenteHorario.js` pasa a una cola
  de órdenes (cada una ve lo que han cambiado las anteriores), contexto («esa», «no, el jueves», «también el viernes»),
  memoria por borrador con caducidad, alias confirmados, deshacer escrito, renombrar/profesor/aula/intercambiar en la
  propuesta.
- 2026-12-12 · E6-9/10: corpus (`scripts/test-asistente-entendimiento.mjs`, en `verificar.sh`), 7 mutadores de frases,
  métricas, Chromium (sección «Horarios E6» de `test-app-real.mjs`) y 8 mutaciones del código. Fallos que encontró el
  corpus y se arreglaron (la causa, no la frase): **una excepción no reconocida se ignoraba y se proponía quitar
  justo lo exceptuado** (falso positivo destructivo; ahora una excepción se resuelve, se pregunta o para la orden);
  el día alternativo («si no cabe, el martes») se colaba en los días; «Tutoría justo después de Física» tomaba Física;
  «alarga» fijaba la duración total; «hasta las 6» tras las 17:00; «y también el viernes» sustituía la propuesta;
  el aula «en el 2.3»; paráfrasis («no quiero», «quiero … libre», «me pones», «ponle de profesor», «se llama ahora»).
  Chromium encontró uno más: **la ventana horaria encogía con lo que una orden anterior del mismo mensaje acababa de
  quitar** («Quita Matemáticas y pon Física el lunes a las 8» preguntaba 08:00/20:00); ahora la ventana es la del borrador
  de antes del mensaje y la nueva ocupa el hueco que deja la quitada (si coincide la hora en todos los días).
  Dos mutaciones sobrevivían (ignorar la excepción desconocida; quitar la regla del número distinto con una sola
  candidata): se añadieron las pruebas que las detectan.

### 7.1 Resultados (una pasada verde, 2026-12-12)
- `test-asistente-entendimiento`: **216/216**. Corpus: **605 frases** (113 base + 492 variantes de 7 mutadores: sin
  tildes, minúsculas, dictado, cifras↔palabras, una falta en el nombre, errores de voz, dos faltas).
- Intención 605/605 (100 %) · entidades (actividades afectadas) 469/469 (100 %) · operación 605/605 (100 %) ·
  preguntas innecesarias 0 · preguntas por una falta («¿te refieres a…?», esperadas) 38 · **ejecuciones incorrectas 0 ·
  falsos positivos destructivos 0** · no resueltas 0.
- `test-asistente-horario` (F6, regresión): 169/169, con dos comprobaciones dadas la vuelta (🔄: la sesión tras añadir
  conserva la memoria).
- Chromium «Horarios E6» (390 y 320 px): borrar por hora, excepción, pregunta con candidatas y «Todas (3)», deshacer
  escrito, varias órdenes en un paso con un solo Deshacer, nombre con falta y aviso; nada escrito en la cuenta, ni un
  error de consola.
- Mutaciones del código: 8/8 detectadas (excepción ignorada, C-104 sin contexto, número distinto, alcance «uno», N-1,
  memoria sin caducidad, ventana encogida, cuantificador como nombre).

**Cuidado con las cifras:** el corpus lo escribí yo a la vez que el motor. El 100 % dice que el motor hace lo que el corpus
espera, no que entienda cualquier frase de Josué: la prueba de verdad es su uso (§8).

## 8. Limitaciones y riesgos

- **Voz.** JosStyle no tiene reconocimiento de voz: Josué usa el dictado del teclado de iOS, que entrega solo el texto
  final. El motor corrige lo que se ve en el texto (muletillas, números en letra, autocorrecciones, errores de una o dos
  letras, fonética del castellano: b/v, ll/y, c/z/s, h muda, g/j); **no puede** recuperar una palabra que el dictado
  cambió por otra muy distinta («Física» → «música» es otra asignatura que existe, y se usa esa: la propuesta lo enseña
  y se quita); si se parece lo bastante, pregunta («quimera» → «¿Te refieres a Química?»). Tampoco puede saber qué
  alternativas tenía iOS. Voz propia con alternativas: **DEP-36**, decisión de Josué (requeriría micrófono y permisos).
- **Dos faltas** en el nombre siempre preguntan; nombres de menos de 5 letras con una falta, también (más vale preguntar
  que tocar otra asignatura).
- **Alias** solo durante la conversación; guardarlos entre sesiones es **DEP-37** (decisión de Josué).
- **Corregir después de añadir:** «no, era el jueves» cuando la propuesta ya está en el borrador no la rehace; se usa
  «deshaz» o el Deshacer del borrador y se pide de nuevo.
- **Sin resolver a propósito** (se responde y no se propone): fechas concretas («el 15 de enero» — la semana tipo no
  tiene fechas), órdenes condicionales sobre lo que no está en el horario («si tengo tiempo…»), preferencias vagas
  («ponlo donde mejor quede» → la organización automática de F6, con su propia pantalla).
- **«Hueco que deja»:** solo cuando la hora dicha coincide con el inicio de una clase quitada en el mismo mensaje y ese
  día; si no, una actividad nueva sin duración conocida pregunta cuánto dura (no se inventa).
- **Riesgos:** (1) frases de Josué que el corpus no imagina — mitigado porque todo pasa por una propuesta revisable con
  cada línea a la vista, N-1 y un Deshacer; (2) el corpus y el motor tienen el mismo autor (ver §7.1); (3) R1: no probado
  en el iPhone ni con el teclado y el dictado reales.
