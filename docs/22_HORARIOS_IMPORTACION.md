# 22 · Horarios — Fase 5: Importación (preparación y seguimiento)

> Documento de seguimiento de la Fase 5 de `docs/17` §13 («Selector nativo · reconocimiento · revisión · corrección ·
> borradores»). Rama de trabajo: `claude/horarios-fase4-constructor`. **Cerrada en código (v3.167.0) con commit y push autorizados
> por Josué** («Cierre Fase 5 y nueva Preview», 2026-12-05), sobre C-1 (`0a1e854`). **Sin probar en el iPhone** (§8). Sin
> integrar en `main` ni publicar. Iniciada el 2026-12-05.

## 1. Fuentes (comprobadas)

| Fuente | Qué dice |
|---|---|
| `docs/17` §C | Selector nativo (foto, fototeca, archivos); imágenes, varias fotos y PDF; proceso en 8 pasos: seleccionar → extraer → identificar actividades, días y horas → **marcar dudosos** → revisión → corregir → **guardar como borrador** → decidir cuándo incorporarlo y activarlo. «La importación nunca debe incorporar información incorrecta sin revisión.» |
| `docs/17` Anexo §2 | OCR **local**; no enviar documentos a servicios externos; librería **bajo demanda**; dudosos marcados y revisados antes de incorporar; genera un **borrador**. |
| `docs/17` Parte C1 | Una librería nueva (la única prevista del rediseño), cargada solo al importar; datos del español **servidos desde la app**; `pdfjs-dist` (ya está) para PDF; en el iPhone, segundos por foto. |
| `docs/17` Parte C4 | Hoy `aplicarImportacion` **fuerza** los choques: va contra la regla. |
| `docs/19` §10 | Flujo en 10 pasos (`SelectorDeArchivos` → lectura → `ocrLocal.js` con `tesseract.js` [HIPÓTESIS] → `cajasATabla` → `interpretarCeldas` → `marcarDudosos` → editor del borrador → vista previa → `crearBorrador({ origen: 'importacion' })` en `horarioBorradores` → confirmación sin dudosos pendientes). Garantías: ningún archivo sale del aparato, sin CDN, fuera del arranque. Pegar texto usa los pasos 5 en adelante. |
| `docs/19` (política de conflictos) | «Importar: se bloquea ante un conflicto y se conserva la importación preparada.» |
| `docs/20` §8.4 | Selector del sistema sin menú propio; «Leyendo tu horario…» con `GiroDeCarga` y texto, «Se lee en tu móvil: no se envía a ningún sitio»; revisión con lo dudoso **en palabras**; hay que tocar o descartar cada dudoso; abre el editor del borrador. |
| `docs/03` C-92 | La importación respeta **N-1** (Fase 5). |
| **Josué, 2026-12-05 (aprobado)** | Se aceptan las filas válidas. Se rechazan **únicamente** las filas que provoquen coincidencias **nuevas o agravadas**. No se rechaza un archivo entero por contener algunas filas incorrectas. N-1 y las demás protecciones se respetan. El motor de conflictos no se modifica fuera de lo aprobado. No se inventan comportamientos no definidos. |

**Lectura que respeta las dos partes (regla 49):** `docs/19` dice «se bloquea ante un conflicto y se conserva la
importación preparada»; Josué precisa que el bloqueo es **por fila**, no del archivo. Se aplica así: la fila que provoca
una coincidencia nueva o agravada **no entra** en el borrador y **se conserva** en la importación preparada (visible, con su
motivo, para corregirla); las demás entran. Anotada en `docs/03` como C-94.

## 2. Lo que ya existe (comprobado en el código)

- `src/lib/horarioEditor.js` §8: `previsualizarImportacion` (no escribe; problemas por fila: sin columna, horas, nombre;
  `actividadExistente`) y `aplicarImportacion` (**fuerza**, contra N-1; ninguna pantalla lo usa; probado en
  `test-horario-editor.mjs`).
- `src/lib/activarHorario.js`: `comprobarCambio(antes, después)` — N-1 (nuevas y agravadas). Es **el** motor; no se toca.
- `src/lib/borradorHorario.js` (Fase 4): borrador en memoria (C-93 A), `aplicarEnBorrador`, `componerBorrador`,
  `coincidenciasDelBorrador`, `confirmarBorradorEnEstado` (bloquea por N-1 al confirmar).
- `importarHorario` (B-3, pegar un horario entero en JSON) **no es** la importación de la Fase 5.
- Dependencias ya presentes al empezar: `pdfjs-dist`, `papaparse`. **No** estaba `tesseract.js` (se añade con D-I1, §5.3).

## 3. Decisiones

### 3.1 Aprobadas (se aplican)
Las de la tabla de §1 (Josué, 2026-12-05) y C-92, y las cinco de la importación (Josué, «Continuación autorizada»,
2026-12-05; registradas también en `docs/03` C-95):

| | Decisión de Josué | Cómo se aplica |
|---|---|---|
| **D-I1** | OCR con **`tesseract.js`**, dentro del aparato, sin enviar imágenes a servidores externos. Antes de darlo por terminado, evaluar tamaño, rendimiento, consumo y compatibilidad con iPhone; no afirmar que está validado en iPhone sin probarlo. | `tesseract.js` 7.0.0 y `@tesseract.js-data/spa` 1.0.0 (versiones exactas). Todo lo que necesita se sirve desde la propia app en `/ocr/` (`ocrLocal` de `vite.config.js`); se carga solo al importar; los datos del idioma no se guardan en el aparato (`cacheMethod: 'none'`). Evaluación en §8: **no validado en iPhone**. |
| **D-I2** | El usuario **elige el horario de destino antes** de iniciar la importación. | «Importar un horario» de Mis horarios pregunta primero «¿En qué horario quieres importar?» (los que se pueden editar) y abre el borrador de ese horario en la importación; desde el editor de un horario, «Importar un horario» importa en ese. La pantalla dice el destino arriba. |
| **D-I3** | La importación preparada **permanece en memoria**, como el borrador. No se guarda sola en el servidor. | Vive en el estado del editor del borrador (`BorradorHorarioView`): lo que no se añadió se conserva mientras el editor siga abierto («Importar (N sin añadir)»). Ni Supabase ni el aparato. |
| **D-I4** | **Duplicados**: se detectan y no se importan; se muestran con el motivo. | Misma actividad = mismo día, inicio, fin y nombre (sin mayúsculas, acentos ni espacios de más). La que ya está en el horario de destino (en el borrador): «Ya está en tu horario: no se importa dos veces.»; repetida dentro de lo importado: «Está repetida en lo importado: se importa una sola vez.» Grupo «Repetidas». |
| **D-I5** | **Coincidencias internas**: se detectan; no se elige arbitrariamente cuál conservar; se presentan y se permiten resolver antes de confirmar, respetando N-1 y lo aprobado. | Dos filas del mismo día cuyas horas se pisan (tocarse no es pisarse): **ninguna** entra; grupo «Coinciden entre sí», cada una dice con cuál se pisa. Se resuelve corrigiendo la hora o el día de alguna, o con «No importar» en la que él elija. Se da la vuelta a la lectura anterior («entra la primera»). |
| **D-I7** (2026-12-06, opción b) | **Optativas:** se guarda la elegida como actividad; las no elegidas, en las **notas**, sin convertirlas en actividades ni generar coincidencias. | «Es la mía» (`elegirOpcion`): la fila pasa a ser esa opción, con su texto tal cual, y las demás van a sus `notas` («Otras opciones en esta franja: …»), que acaban en las notas del bloque (`conExtrasDeFila`). Elegir resuelve solo la duda de las opciones; la de la franja doble sigue pidiendo revisión. §10.2 |
| **D-I8** (2026-12-06, opción b) | **Profesor:** se guarda en su campo independiente **solo cuando Josué lo confirma** en la revisión. | La revisión propone el paréntesis que parece una persona (`profesorPropuesto`, solo si es uno). Con «Sí, guardarlo como profesor/a» (`confirmarProfesor`), sale del nombre y va a `actividad.persona`; «Quitar» lo deshace. Un profesor que ya tenía la actividad no se pisa. §10.3 |
| **Encargo del 2026-12-07** | Las dos horas de cada franja son dos versiones del mismo horario (sin paréntesis, de octubre a mayo; entre paréntesis, septiembre y junio): no se duplican clases ni se pide elegir fila a fila. Una celda vacía es que no hay clase. Los huecos se llaman «Descanso». El importador entiende el título y el contexto, sin inventarlos. | Se pregunta UNA vez qué es la otra hora y se conserva en las notas; vacías, huecos, título y contexto en la tarjeta del documento. §11 |
| **D-I9** (2026-12-07, opción B) | **Temporadas horarias:** una sola planificación con dos temporadas (octubre a mayo; septiembre y junio). La app elige sola la de la fecha, y se puede consultar y cambiar a mano. Sin duplicar actividades. | `horario.temporadas` y `horario.temporadaManual`; cada clase guarda solo las horas que cambian (`bloque.horasTemporada`). `resolverDia` usa la temporada de la fecha (o la elegida a mano); N-1 mira cada temporada. En el editor: «Temporadas» (ver cada una y elegir cuál usa la agenda) y las horas de cada temporada en la hoja. §12 |
| **D-I10** (2026-12-07) | **Descansos:** franjas independientes llamadas «Descanso». Huecos de 20 a 30 min, descansos; de 15 min, a revisión; calculados con las horas reales de fin e inicio; ningún descanso sin hueco; una celda vacía no es un descanso; se conservan al cambiar de temporada. | Al añadir al borrador, cada descanso incluido es una franja `separador` «Descanso» con sus horas, de su temporada (`fila.enTemporadas`). El de 15 min solo si Josué toca «Es un descanso». §12 |
| **D-I11** (2026-12-07) | **Título y contexto:** el contexto se usa al crear el horario nuevo (en la foto validada, colegio). El título, solo si está claro; si no, se pregunta el nombre; nunca se inventa. «1HCS» es el **grupo o clase**, no el título, y no se pierde. El tipo queda registrado. | El título es solo lo de encima de la tabla; la esquina («1HCS») va a `horario.grupoClase`. En un horario nuevo: nombre (el título o el que escriba Josué; vacío = el que tiene) y tipo del contexto; el contexto queda en `horario.contexto`. §12 |

**Lectura que respeta las dos partes (C-95):** con conflictos internos sin resolver, ¿se puede confirmar el resto? D-I5
pide resolverlos «antes de confirmar la importación» y C-94 dice que las válidas entran y que no se rechaza el archivo
entero. Se aplica así: «Añadir N al borrador» añade **solo las listas**; las que coinciden entre sí (y las dudosas sin
revisar, y las rechazadas) **no entran** y se quedan en la importación para resolverlas después. Ninguna se elige por él.

### 3.2 Pendientes de Josué (no se resuelven por cuenta propia)
Ver §6.

### 3.3 Las dos decisiones de la Fase 4 sobre plantillas propias
Siguen abiertas en `docs/21` §6. **No son de la importación** y aquí no se tocan.

## 4. Bloques técnicos

| Bloque | Contenido | Estado |
|---|---|---|
| I-0 | Este documento: fuentes, alcance, decisiones | hecho |
| I-1 | Motor puro de interpretación: horas, días, texto pegado y tabla a filas (`docs/19` §10, paso 5) | hecho (v3.167.0) |
| I-2 | Importación por filas con N-1 en el borrador (C-94), duplicados (D-I4) y coincidencias internas (D-I5) | hecho (v3.167.0) |
| I-3 | `cajasATabla` (paso 4), las dudas de la lectura (confianza, celda partida) y enderezar una foto algo girada | hecho (v3.167.0) |
| I-4 | OCR local (`tesseract.js`, servido en `/ocr/`), PDF con texto y escaneado, escala de lectura | hecho (v3.167.0); **sin probar en iPhone** (§8) |
| I-5 | Pantallas: destino (D-I2), foto/PDF o texto, «Leyendo…», revisión, corregir, «No importar», «Añadir N al borrador» | hecho (v3.167.0); **sin probar en iPhone** |

## 5. Registro

### 5.1 I-1 a I-3 · el motor puro (2026-12-05)

**Archivo nuevo:** `src/lib/importacionHorario.js` (nombre comprobado: no existía; `importarHorario` es otra cosa, B-3).
Puro: no lee archivos, no hace OCR, no escribe, no contacta con nada.

| Pieza | Qué hace | Criterio |
|---|---|---|
| `interpretarHora`, `interpretarHoras` | «8», «8:00», «8.00», «8h», «8h30» → `HH:MM`; «8:00–9:00», «8-9», «8h–9h», «de 8 a 9», «8 a 9», «10 hasta 11:30» → `{ inicio, fin }` | Los formatos de `docs/19` §10.1. **No se adivina**: ni mañana/tarde («3» es las 03:00), ni se reordena un intervalo al revés, ni se cruza la medianoche: eso sale dudoso. |
| `interpretarDia` | «Lunes», «lun», «lu», «L», «Mié.», «X»… → 1–7 | Como `DIAS_SEMANA` («M» martes, «X» miércoles); sin acentos ni mayúsculas. |
| `tablaDeTexto` | Texto pegado → tabla (tabuladores; si no hay, punto y coma) | Pegar usa los pasos 5 en adelante (`docs/19` §10.2). |
| `cajasATabla` | Palabras con su caja → tabla: líneas por altura, celdas por huecos, columnas por la cabecera de días, la de horas a la izquierda; una línea sin hora continúa la de arriba (`partida`); confianza baja (`confianza`) | `docs/19` §10.1 paso 4 y §10.3. Sin cabecera de días no se inventa una tabla. Umbral de confianza `CONFIANZA_MINIMA = 70` (provisional, §6). |
| `interpretarCeldas` | Tabla → filas `{ dia, inicio, fin, nombre, dudosos, origen }` | Lo que no se reconoce **no se descarta**: sale dudoso con su motivo en palabras (`TEXTOS_IMPORTACION.dudoso`: «Revisa la hora», «Revisa el día»…). |
| `importarFilasEnBorrador` | Filas → borrador en memoria de la Fase 4 | **C-94**: fila a fila, con `comprobarCambio` (N-1, sin tocar el motor) contra el borrador con las aceptadas hasta ahí; entran las válidas; se rechazan solo las que provocan una coincidencia nueva o agravada, o que no se pueden interpretar o comprobar; nunca el archivo entero; lo rechazado vuelve con su motivo. Todo lo aceptado es **un** paso del borrador (un Deshacer lo quita). Usa `anadirActividadEnDias` (reutiliza la actividad si ya existe). |

**Pruebas:** `scripts/test-importacion-horario.mjs`, 116/116 (horas, días, texto pegado, cajas con título, celda partida,
confianza baja y foto torcida; las válidas entran; Dibujo con Piano de otro horario, Física con Mates del mismo, Francés con
Inglés del mismo archivo: fuera; una agravada fuera y la otra dentro; filas imposibles una a una con su motivo; horario
desactivado; sin poder comprobar, no entra; nada se escribe ni se fuerza; el borrador resultante pasa N-1 al confirmar).
**Mutaciones detectadas (9):** quitar N-1, el paso único, «sin comprobar = sí», la duda de hora, la continuación, la
confianza, la columna de horas, la agrupación en líneas y las marcas en las filas. Una **equivalente** (comparar con el
borrador inicial en vez del acumulado da lo mismo, porque lo aceptado nunca añade coincidencias).

**Lectura tomada entonces y cambiada por D-I5:** «de dos filas del archivo que coinciden entre sí, entra la primera». Ya
no: ninguna entra hasta que Josué decida (§5.2).

**Sin cambiar:** `aplicarImportacion` (HT F3) sigue forzando y **ninguna pantalla la usa**: la importación de la Fase 5 va
por `importarFilasEnBorrador` (N-1, sin `forzar`). `test-n1-cambios-horario` vigila que ninguna vista la llame sin
comprobar. No se borra (no la pide la tarea y tiene su prueba vieja).

### 5.2 D-I4, D-I5 y la importación preparada (2026-12-05)

En `importacionHorario.js` (el motor de conflictos, `comprobarCambio`, **no se toca**):

| Pieza | Qué hace |
|---|---|
| `importarFilasEnBorrador` | Por este orden, cada fila: datos (día, horas, nombre) → **duplicado** del horario de destino (en el borrador) o **repetida** de otra fila (`de`) → **interna** si se pisa con otra fila (`con`, todas las implicadas fuera) → **N-1** contra el horario sobre el borrador con las aceptadas. Lo aceptado, UN paso del borrador. Rechazadas en el orden del archivo. |
| `prepararImportacion` | Filas leídas → importación preparada con ids estables (`f1`…) y `revisada` / `descartada`. |
| `corregirFila` | Cambia día (1–7), horas o nombre; **corregir es revisar**. |
| `marcarFila` | «Está bien» (`revisada`), «No importar» / «Volver a incluir» (`descartada`). |
| `revisarImportacion` | El estado de cada fila sin cambiar nada: `lista`, `por_revisar` (dudosos sin tocar, `docs/20` §8.4), `rechazada` (con motivo, `de`, `con`, `lineas`) o `descartada`. Las por revisar **cuentan** para duplicados y coincidencias internas: no se da por libre una hora que no se ha mirado. |
| `incorporarImportacion` | Añade **solo las listas**, en un paso, recalculando sobre el borrador de AHORA; devuelve la importación sin lo incorporado. |

### 5.3 I-4 · OCR en el aparato (2026-12-05)

- **Dependencias** (D-I1): `tesseract.js` **7.0.0** y `@tesseract.js-data/spa` **1.0.0**, con versión exacta. El
  `package-lock.json` solo añade sus paquetes (y pone al día la versión del proyecto, que tenía desfasada).
- **`vite.config.js` · `ocrLocal`**: copia tal cual de `node_modules` a `/ocr/` el worker, los núcleos LSTM con y sin
  SIMD y el español (`4.0.0_best_int`); en desarrollo los sirve Vite. Nombre fijo y no `?url`: `tesseract.js` 7.0.0 pide
  el idioma como «directorio/spa.traineddata.gz» y **pasarle los datos directamente no funciona** (fallo de la librería:
  confunde los datos con el nombre del idioma; comprobado).
- **`src/lib/ocrHorario.js`** (nuevo, nombre comprobado): `leerArchivoDeHorario(archivo, { onEstado })` → páginas de
  palabras con su caja. Foto: se abre, se lee a 1600 px como mucho y, si hace falta, otra vez a la escala buena
  (`ladoParaReleer`). PDF: con texto, su texto (la instancia de `pdfjs-dist` de `pdfText.js`); escaneado, cada página
  pintada y leída como una foto; 4 páginas como mucho. Nunca lanza: los fallos vuelven en palabras. Un solo worker que se
  cierra al terminar. Modo de página 3 y el diagnóstico de Tesseract a `/dev/null` (§8).
- **En el motor puro**: `alturaTipica` y `ladoParaReleer` (la regla de escala, probada en Node) y enderezar en
  `cajasATabla` una foto algo girada.

### 5.4 I-5 · pantallas (2026-12-05)

- **`src/views/ImportarHorarioView.jsx`** (nuevo, nombre comprobado): se abre DENTRO del editor del borrador del destino.
  Pasos: de dónde (`SelectorDeArchivos` con foto o PDF, o «Pegar una tabla o un texto») → «Leyendo tu horario…» con
  `GiroDeCarga`, el texto y «Se lee en tu móvil: no se envía a ningún sitio» → revisión en grupos («Coinciden entre sí»,
  «Por revisar», «No se pueden añadir», «Repetidas», «Listas para añadir», «No se importan»), cada fila con su motivo en
  palabras, «Corregir», «Está bien», «No importar» / «Volver a incluir» → «Añadir N al borrador».
- **`BorradorHorarioView.jsx`**: «Importar un horario» junto a «Franjas horarias» (con lo que falta, «Importar (N sin
  añadir)»); al añadir, vuelve al editor con «Añadidas N actividades al borrador. «Deshacer» las quita todas.» y, si
  queda algo, «Lo que falta sigue en «Importar».». `importarAlAbrir` para entrar directamente.
- **`MisHorariosView.jsx`**: «Importar un horario» → «¿En qué horario quieres importar?» (D-I2), con la nota «Para
  importar en uno nuevo, créalo primero con «Crear un horario»» (no se crea un horario por su cuenta: eso escribiría).
- **Nada se guarda aquí**: lo añadido llega a la agenda solo con «Revisar y guardar» del borrador (N-1 sobre todo, copia
  `confirmacion`, escritor protegido).
- `pdfText.js` exporta su instancia de `pdfjsLib` para no cargar pdf.js dos veces.

### 5.5 Pruebas (2026-12-05)

- **`scripts/test-importacion-horario.mjs`: 180/180** (167 + §11, PDF). Nuevo sobre lo anterior: §3 bis giro real y giro grande; §3 ter la
  regla de escala; §5 y §7 dan la vuelta a «entra la primera» (D-I5); §9 duplicados (D-I4); §10 la importación preparada
  (revisar, corregir, «Está bien», «No importar», incorporar solo lo listo, un paso, Deshacer, lo que queda).
- **Mutaciones detectadas (19 nuevas):** sin duplicados del horario, sin repetidas, tocarse es pisarse, la primera gana,
  nombre exacto, dudosos que no cuentan, descartadas que cuentan, incorporar por revisar, corregir que no revisa, la
  preparada guardando lo incorporado, día sin validar, sin enderezar, sin exigir que las pendientes coincidan, sin
  margen de altura, sin el tope del doble, sin el mínimo de 400 px, sin el umbral de 50 px, media en vez de mediana y, en
  el recorrido, los archivos del OCR o el idioma pedidos fuera de la app. Del PDF (§5.6): la posición vertical sin invertir,
  el reparto a lo ancho de un elemento con varias palabras y el mínimo de palabras para no ir al OCR. Una que sobrevivía (el tope de ±0,1 de
  pendiente) era redundante y se quitó.
- **Recorrido en Chromium, sección «🗂 Horarios F5 — importar un horario» (MH15):** destino (D-I2); texto pegado con todos
  los casos; resolver; añadir; Deshacer y Rehacer; lo que falta se conserva; guardar por el escritor protegido (6
  actividades, sin Mates repetida, ni Dibujo, ni Alemán; el otro horario intacto); una foto **leída de verdad** con el OCR
  y otra con la letra muy grande (segunda lectura); los PDF de §5.6; **ni una petición fuera de la app** mientras lee;
  nada escrito al revisar ni al leer; ni un error en la consola. Recorrido parcial (MH15 y C-1): 102/102.

### 5.6 PDF (2026-12-05, al cerrar)

`palabrasDePdf` y `PALABRAS_MINIMAS_PDF` pasan de `ocrHorario.js` al motor puro (`importacionHorario.js`) para probarlos
con PDF de verdad en Node; `ocrHorario.js` los importa (sin cambio de comportamiento).

| Caso | Dónde | Resultado comprobado |
|---|---|---|
| PDF con una tabla de texto (acentos, nombre de dos palabras) | Node, PDF escrito byte a byte y leído con pdf.js 4.10.38 (versión `legacy`) | 5 actividades exactas; cajas hacia abajo; sin confianza (no es OCR) |
| PDF de dos páginas | Node | cada página se lee por separado |
| PDF con texto sin la fila de los días | Node | no se inventa una tabla |
| Página sin texto / con menos de 4 palabras | Node | se trata como escaneada (va al OCR) |
| PDF malformado, archivo vacío, PDF cortado | Node y Chromium | error «No se ha podido abrir ese PDF.», sin lanzar ni cambiar nada |
| PDF en blanco generado por Chromium | Chromium | se intenta con el OCR y dice «No se ha encontrado la fila de los días…» |
| PDF con texto generado por Chromium (`page.pdf`) | Chromium, la app real | 5 actividades; Química, que coincide con otro horario activo, rechazada por N-1; **sin cargar el OCR** |
| PDF escaneado (solo una imagen) | Chromium, la app real | leído con el OCR servido en `/ocr/`: las 5 actividades |

**No cubierto (se dice):** PDF protegidos con contraseña (caen en «No se ha podido abrir ese PDF.», sin prueba propia),
PDF de más de 4 páginas (se leen las 4 primeras, sin prueba), páginas giradas o con origen desplazado, PDF exportados por
las aplicaciones reales de un instituto, y cualquier PDF en Safari del iPhone.

## 6. Decisiones de Josué

**D-I1 a D-I5: aprobadas el 2026-12-05** (§3.1). D-I6 (umbral de confianza, `CONFIANZA_MINIMA = 70`) sigue siendo un
criterio técnico: se ajusta al medir con fotos reales; un horario real anonimizado mejoraría las pruebas.

**Sin decisiones funcionales nuevas pendientes.** Lo que queda abierto no es de la importación:
- las dos decisiones de la Fase 4 sobre plantillas propias (`docs/21` §6);
- a qué Supabase apunta la Preview (`docs/21` §11.6).

## 7. Estado de continuidad y próximo paso exacto

- **Hecho (2026-12-05):** C-1 subida con autorización (`0a1e854`, v3.166.1). La Fase 5 (I-0 a I-5, PDF incluido, sus
  pruebas y esta documentación) **cerrada en código y subida con autorización** como v3.167.0 (el commit de cierre, sobre
  `0a1e854`).
- **Archivos de la Fase 5:** `src/lib/importacionHorario.js`, `src/lib/ocrHorario.js`,
  `src/views/ImportarHorarioView.jsx` (nuevos); `src/views/BorradorHorarioView.jsx`, `src/views/MisHorariosView.jsx`,
  `src/lib/pdfText.js`, `vite.config.js`, `package.json`, `package-lock.json`; `scripts/test-importacion-horario.mjs`
  (nuevo), `scripts/test-app-real.mjs` (MH15), `scripts/verificar.sh`; `docs/22` (nuevo), `docs/03` (C-94, C-95),
  `docs/04`, `docs/02`, `docs/05`, `CHANGELOG.md`, `HANDOFF.md`. `docs/00_INDICE.md` no se toca: en esta rama no lista
  ninguno de los documentos de Horarios. **Fuera de este commit** (no son de la Fase 5): la regla del enlace de cada Preview
  (`CLAUDE.md`, `docs/claude/03_contexto_operativo.md`), que sigue sin commit.
- **Verificación:** §7.1.
- **Bloqueado en:** la prueba en el iPhone (R1), que solo puede hacer Josué con la Preview de este commit, y saber a qué
  Supabase apunta la Preview (`docs/21` §11.6): hasta confirmarlo, **no guardar** con datos reales desde la Preview.
- **Siguiente paso exacto:** **parar.** Josué prueba en el iPhone «Importar un horario» con una foto de un horario
  impreso (tiempo, si la lee, si la pestaña aguanta), con un PDF y pegando una tabla, sin pulsar «Guardar en mi horario»
  mientras no se sepa a qué Supabase apunta la Preview. Con lo que salga: ajustar (D-I6) en un encargo nuevo. Ni otra
  fase ni nuevos commits antes de revisar esa prueba.

### 7.1 Verificación

`bash scripts/verificar.sh` (2026-12-05, sobre el árbol que entra en el commit): **«TODO CORRECTO», salida 0**, sin
ningún ✗. Chromium (`test-app-real`): **5226 comprobaciones**. Importación (`test-importacion-horario`): **180/180** (el
resumen de `verificar.sh` la cuenta como 181 porque suma la línea final). Recorrido parcial «🗂 Horarios F5 — importar un
horario»: **102/102**. Las pruebas contra PostgREST local quedan **omitidas** (sin `HV_PGRST_URL`), como en las
verificaciones anteriores. Nada de esto es una prueba en el iPhone (R1).

## 8. Evaluación de `tesseract.js` (D-I1) — lo medido y lo que NO

**Medido en este contenedor (Linux, 4 núcleos; NO es un iPhone):**

| | Resultado |
|---|---|
| Tamaño en el despliegue | `dist/ocr/`: worker 111 kB, núcleo LSTM con SIMD 3,9 MB, sin SIMD 3,9 MB, español 2,1 MB (≈ 10 MB). Cada aparato descarga **un** núcleo y el idioma (≈ 6 MB), **solo al importar**. El arranque de la app no cambia (carga dinámica). |
| Tiempo (Node) | Cargar el worker con el español: ≈ 0,2 s; leer una imagen de ≈ 1000–2000 px: 0,3–0,8 s. |
| Tiempo (Chromium, recorrido) | De elegir la foto a la revisión: 0,5–0,9 s con imágenes pequeñas. |
| Memoria (Node) | Pico de ≈ 200 MB de proceso leyendo una imagen de 2262 px. |
| Calidad, 7 imágenes de prueba | Horario de 5 días × 3 franjas (15 actividades), limpio, borroso, girado 1,5°, a 940–2262 px: **las 7 dan las 15 filas** con la segunda lectura a escala; con un tamaño fijo, 3 de 7 salían mal o vacías. |

**Hallazgos que cambiaron el código:** el modo de página por defecto de `tesseract.js` (6, un solo bloque) leía **6
palabras de 34** de una tabla con bordes → modo 3; la letra muy grande con bordes gruesos daba basura o nada → la lectura
a escala (`ladoParaReleer`); una foto girada 1,5° partía la cabecera en dos → enderezar en `cajasATabla`; Tesseract
escribía «Estimating resolution as…» en la consola como error → su diagnóstico va a `/dev/null` (fijar 300 ppp también lo
quitaba, pero perdía una palabra corta).

**NO comprobado (R1), se dice expresamente:**
- **Nada en un iPhone**: ni tiempo, ni memoria (Safari en iOS puede cerrar la pestaña si se pasa), ni que el núcleo con
  SIMD arranque (Safari lo tiene desde iOS 16.4; si no, se usa el núcleo sin SIMD), ni fotos HEIC (el selector del iPhone
  suele entregarlas como JPEG; sin probar), ni la cámara.
- **Fotos reales**: las pruebas son imágenes generadas (datos inventados). Una foto de verdad (sombras, papel curvado,
  perspectiva, letra de mano) puede leer peor: entonces sale «Revisa…» y se corrige, o se pega el texto.
- **PDF**: probado en Node y en Chromium (§5.6), **no en el iPhone**; sin PDF reales de un instituto.
- **Chromium no es Safari**: el recorrido usa Chromium en Linux; WebKit en iOS tiene otros límites de memoria y de
  WebAssembly. Nada de lo medido aquí vale como medida del iPhone.
- **La Preview**: que Vercel sirva `/ocr/` (son archivos emitidos por el build en `dist/ocr/`) se comprueba solo si la
  Preview se puede abrir; detrás del inicio de sesión de Vercel no se ha podido ver.

## 9. Horarios escolares reales: auditoría y mejora del importador (2026-12-06, sin commit)

Encargo de Josué tras probar en el iPhone: un horario real de un instituto catalán (días DILLUNS…DIVENDRES, franjas
«8:00-8:55 / (8:00-8:45)», celdas con varias asignaturas y profesores, optativas «GREC (KARINA) / ECONOMIA (LOLES)»).
Se amplió después a un importador general: varios idiomas, estructura, profesores, optativas, OCR, confianza y revisión.

> ⚠️ **El horario real adjunto NO llegó a la sesión.** No había ninguna imagen ni PDF en el contenedor. Todo lo de abajo
> se ha probado con documentos **de prueba hechos con la forma descrita**: tablas, PDF con texto y una foto dibujada en
> Chromium y leída con el OCR de verdad. **La importación no se declara validada con el horario real hasta probarlo con
> él** (en el iPhone o adjuntándolo de nuevo).

### 9.1 Diagnóstico: qué fallaba y por qué

| Síntoma | Causa | Dónde |
|---|---|---|
| «No se ha encontrado la fila de los días» con DILLUNS… | **Idioma.** `interpretarDia` solo conocía el castellano, y `cajasATabla` exige una línea con 2 días o más | normalización de días |
| «8:00-8:55 (8:00-8:45)»: la fila sin horas | **Horas.** `interpretarHoras` partía por guiones y salían 3 trozos (`null`). En dos líneas, «(8:00-8:45)» abría una fila nueva sin horas y descolocaba lo de debajo | interpretación de horas y extracción de filas |
| Cuatro asignaturas en una celda: pegadas en un nombre, o la primera en la fila de arriba | **Estructura.** Las líneas de una celda se juntaban con espacios, y una línea sin franja iba siempre a la fila de ARRIBA. Con la franja centrada en una fila alta, la primera optativa quedaba encima | `cajasATabla` (filas) |
| Optativas convertidas en un solo nombre largo, o (si se separaban) en coincidencias falsas entre ellas | **Semántica.** No se distinguía asignatura, profesor, grupo ni opción | no existía |
| Con la foto, la franja de dos líneas se perdía (leída «DEA» o «(0002045)») | **OCR.** Tesseract, leyendo la página entera, pierde esa celda a casi todas las escalas (medido en Chromium: 1116, 1600 y 2060 px mal; 2781 px bien) | `ocrHorario.js` |
| Celdas centradas más anchas que su día caían en la columna de las franjas | **Estructura.** El límite de la columna era el borde izquierdo del primer día | `cajasATabla` |
| Acentos catalanes cambiados (HISTÒRIA → HISTORIA, Matemàtiques → Matemátiques) | **OCR.** Solo están los datos del castellano (`spa`) | sin corregir, ver §9.6 |

### 9.2 Arquitectura: primero la estructura, después el contenido

Todo en el motor puro (`src/lib/importacionHorario.js`), probado en Node. Nada se traduce: el texto original de cada
celda se conserva siempre.

1. **Días en varios idiomas** (`DIAS_POR_IDIOMA`, un diccionario extensible: añadir un idioma es una línea).
   - **Idiomas:** castellano, catalán/valenciano, gallego, euskera, inglés, francés, italiano, portugués y alemán.
   - **Formas:** con y sin acento, mayúsculas, abreviaturas («Dl.», «dt», «Mon», «X») y una fecha detrás
     («Dimecres 15/09»).
   - **Errores de OCR:** se tolera una letra mal en las formas largas («DIJ0US», «Mi6rcoles»), solo si se parece a un
     único día.
   - **Ambigüedad:** una forma que es de dos días no reconoce ninguno. El castellano manda en sus propias abreviaturas
     («do» es domingo, no Donnerstag).
2. **Orientación** (`orientarTabla`): días arriba, o días a la izquierda y franjas arriba (se gira). En foto o PDF,
   `cajasATabla` busca la cabecera de días; si no la hay, la de franjas con días debajo (`modo: 'horas'`).
3. **Filas** (`cajasATabla`). Cada línea con algo en la columna de las franjas abre una fila. Lo que va entre paréntesis
   debajo de una franja es de esa franja. Una línea sin franja va a la fila **más cercana en vertical**. Si se coloca
   fuera de la altura de su franja, es una deducción y la celda queda «partida» (se revisa). Si está más cerca de la
   cabecera que de la primera franja, se queda como fila propia, sin franja. Las líneas de una celda se conservan
   separadas (`\n`).
4. **Franja** (`interpretarFranja`). Admite «08:00-08:55», «8.00 - 8.55», «08:00 a 08:55», «8:00–8:55», con segundos
   «:00» y con una etiqueta al lado («1a 8:00-8:55», «Recreo 11:00-11:30»).
   - **Entre paréntesis o corchetes:** NO es el intervalo principal. Se conserva en `alternativas`, y la fila queda
     dudosa (`hora_doble`), con los dos a la vista.
   - **Sin un intervalo claro** (dos sin paréntesis, solo el del paréntesis…): la fila queda sin horas (`hora`).
   - **Qué significa el segundo rango (otro grupo, otro turno, otro curso): no se decide.** En el documento no hay nada
     que lo diga, así que lo decide quien revisa.
5. **Celda** (`analizarCelda`): `{ original, lineas, opciones, alternativas, incompleta }`.
   - **Opciones:** se separan SOLO donde el documento las separa. Puede ser una barra «/» (no una barra dentro de un
     paréntesis, como «Aula 3/4»), o varias líneas de las que al menos dos traen su propio paréntesis. Una línea sin
     paréntesis debajo de otra es un nombre partido, no otra asignatura.
   - **Paréntesis** (`tipoDeParentesis`): la propuesta es «persona» (un nombre propio: «CRISTINA», «Mª José»,
     «M. ROSA»), «grupo» (cifras, una letra suelta, «grup», «desdoble», «aula», «optativa», «lab»…) o «nota». **No se
     asume que todo paréntesis es un profesor.** Es solo una propuesta que se enseña («profesor/a, probablemente») y
     **nunca se guarda sola**.
   - **Incompleta:** un paréntesis sin pareja («ECONOMÍA LOLES)») indica que el OCR se ha comido algo y se revisa.
6. **Filas a revisar** (`interpretarCeldas`): una fila por celda con texto.
   - **Dudas nuevas:** `hora_doble`, `alternativas`, `varias` (3 líneas o más sin opciones claras) y `descanso` (PATI,
     Recreo, Break, Récréation, Esbarjo…).
   - **Las optativas NO se parten en varias actividades:** serían varias clases a la vez para la misma persona, y falsas
     coincidencias entre ellas.
7. **Texto pegado** (`tablaDeTexto`): las celdas entre comillas conservan sus saltos de línea (así copian Excel, Numbers
   y Google) y las comillas dobles.

### 9.3 OCR: estrategia según lo que salga (sigue todo en el aparato, sin dependencias nuevas)

- **Puntuar cada lectura** (`puntuarLectura`): problemas = filas sin franja, sin día o con texto poco seguro; puntos =
  lo reconocido. `mejorLectura` elige la de menos problemas.
- **Releer solo la columna de las franjas** (`regionDeFranjas` + `sustituirRegion`). Si quedan filas sin franja, esa
  franja de la imagen se relee como un bloque (modo 6, `MODO_COLUMNA`), con la opción `rectangle` de `tesseract.js`.
  - **Medido en Chromium:** la franja que se perdía se lee bien así a 1116, 1600 y 2232 px.
  - **Qué entra:** de la relectura solo entra lo que puede ser una etiqueta (cifras o un día). El borde de la zona corta
    letras de las celdas de al lado («LIT», «N»), y antes se colaban en los nombres.
  - Se queda solo si mejora la puntuación.
- **Otra escala:** si aún hay problemas, UNA lectura más a otra escala (`ladoAlternativo`: el tamaño original, +35 % o
  −25 %), y gana la mejor.
- **Coste:** como mucho 2 lecturas de página + 1 de columna + 1 de página. **El tiempo en un iPhone no se ha medido**
  (R1).

### 9.4 Pantalla de revisión (`ImportarHorarioView.jsx`)

Cada fila enseña ahora, además de lo que ya enseñaba:
- **La franja tal como venía:** «En el documento: 8:00-8:55 (8:00-8:45). No se sabe a quién corresponde cada horario:
  elige el tuyo con «Corregir».»
- **Las opciones de la celda:** cada una con lo que parece su paréntesis («GREC · profesor/a, probablemente: KARINA»).
  Con optativas sale «En esta franja hay N opciones (optativas o grupos). Elige la tuya; las demás no se importan.» y un
  botón **«Es la mía»** por opción.
  - «Es la mía» es **corregir la fila**: su nombre pasa a ser el texto original de esa opción y queda revisada.
  - No cambia el modelo ni ninguna regla, y la fila vuelve a pasar por duplicados, coincidencias internas y N-1.
- **Las dudas nuevas en palabras:** «Revisa la celda: son opciones distintas (optativas o grupos); elige la tuya»,
  «Revisa si lo quieres en tu horario: parece un recreo», «Revisa la hora: la franja trae otro horario entre
  paréntesis».
- **El aviso sin días** menciona la fila o la columna, y otros idiomas.

**Decisiones de la Fase 5 intactas:**
- el destino se elige primero;
- el borrador vive en memoria y nada se guarda solo;
- duplicados y repetidas no entran;
- las coincidencias internas paran a las dos;
- lo dudoso no entra hasta revisarlo;
- N-1 y el motor de conflictos sin tocar;
- guardado por el protocolo protegido.

### 9.5 Modelo de datos: auditoría (D-I7 y D-I8, **las decide Josué**)

- **Actividad** (`normalizarActividad`, `src/lib/horario.js`):
  - **Ya tiene `persona`**, el profesor de la actividad (HT F2, apartado 11).
  - Tiene `grupoId`, pero es la agrupación por contexto («Colegio», «Fitness»), **no** un grupo de alternativas.
  - **Bloque:** `titulo`, `notas` y `etiquetas`. No hay nada que diga «estas actividades son opciones de la misma franja
    para alumnos distintos».
- **Por eso hoy no se puede guardar un grupo de optativas.** Dos bloques a la misma hora del mismo horario son una
  coincidencia (N-1) y la protección los para. Lo hecho no lo necesita: en la revisión se elige la opción propia, y las
  demás no se importan.
- **D-I7 · ¿Qué se guarda de las optativas?**
  - **(a) Recomendada:** solo la opción elegida («Es la mía»). Es lo que hay ahora, sin cambiar el modelo.
  - **(b)** La elegida, y las demás en las notas del bloque, como texto («Otras opciones: GREC (KARINA)…»). Usa un campo
    que ya existe, pero escribe datos que no se han pedido.
  - **(c)** Un grupo de alternativas en el modelo: un campo nuevo en el bloque (por ejemplo `alternativas: [{ texto,
    actividadId }]`), su normalizador, verlo en Horario y que N-1 no lo cuente como coincidencia. Es un cambio de modelo
    y de las reglas de coincidencias: necesita decisión, una fase propia y la instalación del protocolo si toca lo
    protegido.
- **D-I8 · ¿Qué se hace con el profesor detectado?**
  - **(a) Ahora:** se importa el texto tal cual, con el paréntesis («FRANCÉS (CRISTINA)»), sin perder nada.
  - **(b)** Separar: nombre = «FRANCÉS» y `persona` = «CRISTINA» (campo que ya existe), solo cuando el paréntesis se
    clasifica como persona y Josué lo confirma en la revisión. Afecta a cómo se buscan los duplicados (con el nombre
    sin profesor).
  - **(c)** Quitar el paréntesis y no guardar el profesor.
- **Sin decidir, no se ha cambiado nada de esto:** la importación sigue usando el nombre original completo.
- **Decididas por Josué el 2026-12-06:** D-I7 **b** y D-I8 **b** (tabla de decisiones y §10).

### 9.6 Pruebas (2026-12-06)

- **`test-importacion-horario`: 321/321.**
  - 180 de antes. Una comprobación vieja se ha **dado la vuelta**, no borrado: «monday no es un día» pasa a ser
    «monday es lunes», porque lo pide el encargo.
  - **+141 nuevas:**
    - días en 9 idiomas, con errores de OCR y con fecha;
    - franjas dobles, con corchetes, sin cerrar, con etiqueta, con segundos;
    - qué hay entre paréntesis (persona, grupo, nota);
    - celdas con profesor, abreviatura, varias líneas, cuatro optativas, subgrupos, una línea estropeada por el OCR,
      paréntesis sin pareja;
    - la tabla de referencia de punta a punta con la revisión: listas solo las 4 celdas claras; optativas, franja doble
      y recreos por revisar; ninguna coincidencia falsa; «elegir» la deja lista;
    - días a la izquierda (girada) con idiomas mezclados;
    - texto pegado con celdas de varias líneas y comillas;
    - recreos y celdas vacías;
    - foto con la franja centrada en una fila alta, con perspectiva y giro, con un día mal leído («D1MARTS»), sin
      separación entre filas, con los días a la izquierda;
    - documento incompleto;
    - puntuar y elegir lecturas, otra escala, región de franjas y sustitución;
    - PDF con texto en catalán (pdf.js de verdad).
  - **Mutaciones: 8 de 8 cazadas.**

    | Mutación | Fallos |
    |---|---|
    | franja doble sin dudar | 8 |
    | sin asignar a la fila más cercana | 9 |
    | varias líneas nunca opciones | 6 |
    | relectura sin filtro | 2 |
    | paréntesis sin pareja | 2 |
    | recreos sin dudar | 7 |
    | nunca girar | 4 |
    | sin tolerancia OCR en días | 4 |
- **Recorrido «🗂 Horarios F5 — importar un horario»: 116/116 en Chromium.** Nuevo:
  - **La foto:** una foto de prueba con la forma del horario catalán, leída con el OCR de verdad del navegador.
  - **Lo que tiene que salir:** el lunes a primera hora en UNA fila por revisar con sus optativas y la franja doble a la
    vista; los paréntesis presentados como «profesor/a, probablemente»; listas solo celdas claras; los cinco PATI como
    recreo; ninguna rechazada; el viernes, aunque el OCR pierda una opción, no queda lista; «Es la mía» la deja lista.
  - **Sin efectos:** ni una petición fuera de la app y nada escrito.
- **`bash scripts/verificar.sh`: verde (EXIT 0, «TODO CORRECTO», 2026-12-06).** El build de Vite pasa. El recorrido real en Chromium hace 5240 comprobaciones y la línea del importador, 322. Las pruebas contra PostgREST local se omiten por no estar `HV_PGRST_URL` en esta pasada, igual que antes.

### 9.7 Limitaciones (lo que NO está resuelto o NO se ha probado)

- **El horario real adjunto:** no ha llegado a la sesión. Hay que probarlo en el iPhone, o adjuntarlo otra vez.
- **Acentos catalanes:** con los datos del castellano el OCR cambia «ò», «à» e «ï» («HISTÒRIA» → «HISTORIA»). Quedan en
  la revisión y se corrigen a mano.
  - **Propuesta:** añadir los datos del catalán (`@tesseract.js-data/cat`) y leer con `spa+cat`.
  - **Coste:** más descarga y más tiempo de lectura en el iPhone, sin medir.
  - Es una dependencia nueva y no se ha añadido sin decisión.
- **Celdas combinadas** que abarcan varias franjas («2 horas» en una celda alta), **celdas divididas** y **colores** que
  identifican grupos: no se detectan. Una celda alta se asigna a la franja más cercana y, si cae fuera de su altura,
  queda «partida».
- **Franjas a la derecha** o en las dos columnas: solo se reconoce la columna de la izquierda.
- **Perspectiva fuerte, poco contraste y fotos de baja resolución:** solo se corrige un giro pequeño. No hay
  preprocesado de imagen (binarización, enderezado por perspectiva). Se puede estudiar con fotos reales del iPhone, sin
  librerías grandes.
- **HEIC, la cámara y la memoria de Safari:** sin probar (R1). Chromium ≠ Safari.
- **Rendimiento:** hasta 4 lecturas en el peor caso. Sin medir en un iPhone.
- **El segundo rango de la franja:** no se interpreta nunca solo.
- **Profesores y optativas:** se proponen, no se guardan aparte (D-I7, D-I8).

### 9.8 Verificación y punto de continuidad

- **Verificación:** `verificar.sh` en verde (§9.6).
- **Archivos:**
  - `src/lib/importacionHorario.js`
  - `src/lib/ocrHorario.js`
  - `src/views/ImportarHorarioView.jsx`
  - `scripts/test-importacion-horario.mjs`
  - `scripts/test-app-real.mjs` (MH15 · catalán)
  - este documento
- **Sin commit ni push**, como se pidió. Ni `main`, ni Vercel, ni Supabase, ni SQL.
- **Siguiente paso:**
  1. Josué decide D-I7 y D-I8.
  2. Prueba en el iPhone (Preview de pruebas) con el horario real, sin guardar nada.
  3. Con lo que salga, ajustar en un encargo nuevo.

## 10. OCR en catalán, D-I7 b y D-I8 b, y la validación con el horario real (2026-12-06, sin commit)

Encargo de Josué (2026-12-06):
- aprueba D-I7 **b** y D-I8 **b**;
- pide investigar el catálogo de Tesseract en catalán e implementarlo si es razonable y local (D-I1);
- pide aclarar la rama;
- pide preparar la validación con su horario real.

**Sigue sin autorizar:** ni commit, ni push, ni PR, ni merge, ni despliegue.

### 10.0 Rama y entorno: comprobado

- **Directorio de trabajo:** `/home/user/JosStyle`, raíz del repositorio. No hay worktrees aparte: `git worktree list` da
  uno solo.
- **Repositorio:** `jcarbopollo-afk/JosStyle`.
- **Rama de trabajo:** `claude/horarios-fase4-constructor`, en `44e736e` (v3.167.0). Es igual que la de GitHub, con los
  cambios de §9 y §10 sin commit.
- **La rama que nombra la configuración de la sesión** es `claude/horarios-fase3-audit-my8pb2`, la rama con la que se
  creó esta sesión. Está en `908801c` (2026-11-28, «CLAUDE.md compacto»), local y en GitHub. Es antepasada de la de
  trabajo, 10 commits atrás.
- **Historial de la sesión** (`git reflog`): se cambió a `claude/horarios-fase3-compacto` para la Fase 3, y de ahí a
  `claude/horarios-fase4-constructor` (2026-12-05). Las Fases 4 y 5 y C-1 se subieron a esa rama con autorización de
  Josué. Coincide con `docs/claude/11_horarios.md` y `HANDOFF.md`.
- **Conclusión:** la rama de la configuración es el punto de partida, no la rama de trabajo. No hay trabajo perdido ni
  divergente.

### 10.1 OCR en catalán (`cat`): medido e implementado

| | Medida |
|---|---|
| **Paquete** | `@tesseract.js-data/cat` **1.0.0**, versión exacta. Lo publica el mismo equipo que el de castellano (naptha/tessdata), con licencia MIT, de 2023. |
| **Tamaño** | `cat.traineddata.gz`, variante `4.0.0_best_int` (la misma que el castellano): **639 KB**. El castellano pesa 2,1 MB, así que la descarga de idiomas pasa de 2,1 a **2,74 MB** (+30 %). El despliegue crece 0,64 MB. |
| **Descarga y almacenamiento** | Se sirve desde la propia app en `/ocr/` (`ocrLocal` de `vite.config.js`), como el castellano. Solo se baja al importar, y nada se guarda en el aparato (`cacheMethod: 'none'`). D-I1 intacta: **ninguna petición fuera de la app**, comprobado en Chromium. |
| **Calidad: banco de palabras** | 12 imágenes de prueba (3 tipos de letra, 2 tamaños, nítida y desenfocada) con 30 asignaturas catalanas, 30 castellanas y 15 nombres, contando las palabras exactas. **Catalán: 278 → 350 de 360** con `cat+spa`, y 340 con `spa+cat`. **Castellano: 358 → 358**, sin cambios. Nombres: 156 → 160 de 180; «IÑAKI» empeora (6 de 12) y «ÀNGELS» mejora. |
| **Calidad: foto de horario** | En la tabla limpia de prueba del recorrido, solo castellano da «Matematiques», «Angles» y «Ciéncies»; con catalán, «Matemàtiques», «Anglès» y «Ciències». En la tabla densa con cuatro optativas por celda, el resultado depende muchísimo de la escala con **cualquier** idioma. La misma celda sale bien a 1800, 2400 y 2600 px, y mal a 1116, 1507, 2000 y 2232 px. **El idioma no es la causa de esos fallos.** |
| **Rendimiento** | En Node, mismo tiempo por imagen: 784–837 ms. Arrancar el lector: 215 → 420 ms. Memoria del proceso: 145 → 170 MB. **No medido en el iPhone (R1).** |
| **Combinación** | `cat+spa`: el catalán primero, porque así salió mejor. Sigue leyendo bien el castellano y los días de los otros idiomas, que se reconocen después por el diccionario (`DIAS_POR_IDIOMA`). |

**Decisión técnica: implementado.** Es razonable (+0,64 MB), local y mejora de forma medible sin empeorar el castellano.
- **Código:** `IDIOMAS_OCR = 'cat+spa'` en `src/lib/ocrHorario.js`, y `cat.traineddata.gz` en `ARCHIVOS_OCR` de
  `vite.config.js`. `package.json` añade `@tesseract.js-data/cat` con versión exacta.
- **Lo que no arregla:** no corrige todas las letras. A algunas escalas sigue saliendo «História» o «HISTORIA», y esas
  se corrigen a mano en la revisión.
- **Otras vías estudiadas y no adoptadas:**
  - la variante `4.0.0` normal: 2,7 MB, más pesada y sin medida que la justifique;
  - leer dos veces, una con cada idioma: el doble de tiempo en el iPhone;
  - corregir los acentos con un diccionario: inventaría letras que el documento no trae.

### 10.2 D-I7 b · la optativa elegida, y las demás en las notas

- **Motor puro** (`importacionHorario.js`):
  - `elegirOpcion(preparada, id, k)`: la fila pasa a ser la opción `k`, con su texto tal cual. Guarda `opcion: k` y
    `notas = notasDeAlternativas(celda, k)` («Otras opciones en esta franja: A · B · C», en el orden del documento).
  - Al elegir se quitan solo las dudas `alternativas`, `varias` y `partida`. **Si queda otra duda (la franja doble, un
    recreo, poca confianza), la fila sigue por revisar.**
  - Antes, «Es la mía» usaba `corregirFila` y daba la fila por revisada entera, también la franja doble. Era trabajo de
    §9, sin commit, y se ha corregido.
- **Al borrador** (`conExtrasDeFila`, dentro de `importarFilasEnBorrador`): las notas van a las `notas` del **bloque**.
  Las opciones no elegidas **no son actividades ni bloques**, así que no pueden generar coincidencias. N-1, los
  duplicados (D-I4) y las coincidencias internas (D-I5) siguen igual.
- **Pantalla:**
  - «Es la mía» cambia a «✓ La tuya»;
  - la fila enseña «Notas: …»;
  - el aviso dice «las demás no se importan como actividades; se guardan en sus notas».

### 10.3 D-I8 b · el profesor, solo si se confirma

- `profesorPropuesto(fila)` propone el paréntesis de la opción de la fila (la elegida, o la única) **solo si es una
  persona y hay uno solo**.
  - Dos nombres, un grupo («Grupo B»), una nota o un nombre ya cambiado a mano: no se propone nada.
- `confirmarProfesor` («Sí, guardarlo como profesor/a»): el paréntesis sale del nombre («FRANCÉS (CRISTINA)» →
  «FRANCÉS») y va a `persona`. Los demás paréntesis se quedan.
- `quitarProfesor` («Quitar») lo deja como venía.
- Cambiar de optativa quita el profesor de la anterior.
- **Al borrador:** `persona` va a `actividad.persona`, el campo de siempre (HT F2, ap. 11).
  - **Si la actividad ya existía con otro profesor, no se pisa:** el profesor es de la actividad en todos sus días y
    horarios, y cambiarlo es cosa de su hoja.
  - Sin confirmación, nada va aparte.
- **Modelo de datos:** **ningún campo nuevo guardado.** Se usan `bloque.notas` y `actividad.persona`, que ya existían.
  Los campos nuevos de la fila (`opcion`, `notas`, `persona`) viven solo en la importación preparada, en memoria (D-I3).

### 10.4 Validación con el horario real: preparada

`scripts/validar-horario-real.mjs`:

```
node scripts/validar-horario-real.mjs <foto.png|jpg|webp|pdf|txt> [informe.json]
```

- Usa el mismo código que la pantalla: `leerArchivoDeHorario` (OCR `cat+spa`, desde `/ocr/`) y `filasDeLectura`. Corre en
  Chromium con Vite.
- No arranca la aplicación, no inicia sesión, no habla con Supabase y **no guarda nada**.
- Bloquea y cuenta las peticiones de fuera; si hay alguna, acaba en error.
- **Informe por fila:** día, horas, nombre, dudas en palabras, opciones con lo que parece cada paréntesis, franja tal
  como venía y profesor propuesto (sin guardar).
- **Probado con la foto de prueba catalana:** 13 filas, 4 sin dudas y 9 por revisar; ninguna petición fuera de la app.
- **Pasos cuando llegue la imagen:**
  1. Guardarla fuera del repositorio (en el scratchpad), porque es un dato personal y no se sube.
  2. Ejecutar el script y comparar celda a celda con la imagen.
  3. Anotar aquí lo que falle, por causa: día, franja, estructura, OCR o significado de la celda.
  4. Corregir con pruebas.
  5. Después, la prueba en el iPhone con la Preview de pruebas.
- **HEIC** (el formato de las fotos del iPhone) no lo abre Chromium: hay que convertirla a JPEG para este script. En el
  iPhone, Safari la convierte al elegirla.

### 10.5 Pruebas (2026-12-06)

- **`test-importacion-horario`: 348/348** (+27, §13).
  - **D-I7:** elegir, notas, que la franja doble siga pendiente, opción inválida, que las no elegidas no sean
    actividades ni coincidencias, y las notas en el bloque del borrador.
  - **D-I8:** propuesta, grupo, dos nombres, sin paréntesis, confirmar, confirmar dos veces, quitar, nombre editado,
    profesor de la opción elegida, cambiar de opción, `actividad.persona`, que no se pise uno existente, y que sin
    confirmar no vaya nada aparte.
- **Mutaciones de D-I7 y D-I8: 6 de 6 cazadas.**

  | Mutación | Fallos |
  |---|---|
  | pisar el profesor existente | 3 |
  | elegir da todo por revisado | 3 |
  | sin notas ni profesor al borrador | 3 |
  | cualquier paréntesis es profesor | 2 |
  | elegir sin notas | 2 |
  | cambiar de opción conserva el profesor | 2 |
- **Recorrido «🗂 Horarios F5 — importar un horario»: 128/128.**
  - **Nuevo:** el OCR sirve `cat.traineddata.gz` desde la app; las letras catalanas se conservan en una foto limpia
    (Matemàtiques, Anglès, Ciències).
  - **«Es la mía»:** «La tuya», las notas, y la fila sigue por revisar por la franja doble.
  - **Profesor:** se propone «PAULA» sin guardarla; «Sí» lo pasa a «MATES CCSS» con «Profesor/a: PAULA»; «Quitar» lo
    deshace; «Está bien» deja la fila lista.
  - **Sin efectos:** ninguna petición fuera de la app y nada escrito.
- **`vite build`:** emite `dist/ocr/cat.traineddata.gz` (639 KB).
- **`bash scripts/verificar.sh`:** §10.7.

### 10.6 Limitaciones que siguen

- **El horario real:** todavía no ha llegado. Nada de esto está validado con él ni en el iPhone.
- **Escala:** en celdas densas (cuatro optativas en cuatro líneas), el OCR depende mucho de la escala con cualquier
  idioma. La puntuación de lecturas (`puntuarLectura`) no detecta un texto estropeado con buena confianza. Ajustar las
  escalas a la foto de prueba sería sobreajustar: se decidirá con la foto real.
- **Acentos:** siguen fallando algunos a ciertas escalas («História»). Se corrigen en la revisión.
- **Lo de §9.7 sigue igual:** celdas combinadas, colores, franjas a la derecha, HEIC en Chromium y rendimiento en el
  iPhone.
- **Ver el profesor y las notas importadas en el editor del borrador:** usa la hoja de la actividad de siempre. Está
  probado en Node, pero no en el recorrido.

### 10.7 Verificación y punto de continuidad

- **Verificación (2026-12-06):** `bash scripts/verificar.sh` en verde, «TODO CORRECTO», EXIT 0: 5252 comprobaciones en Chromium (incluido MH15 con el bloque de acentos y el de D-I7/D-I8) y la línea del importador con 349. Las pruebas contra PostgREST se omiten sin `HV_PGRST_URL`, como en §9.6. No probado en el iPhone ni con el horario real.
- **Archivos tocados en §10:**
  - `src/lib/ocrHorario.js`
  - `vite.config.js`
  - `package.json` y `package-lock.json`
  - `src/lib/importacionHorario.js`
  - `src/views/ImportarHorarioView.jsx`
  - `scripts/test-importacion-horario.mjs`
  - `scripts/test-app-real.mjs`
  - `scripts/validar-horario-real.mjs` (nuevo)
  - este documento
- **Sin commit ni push.** Ni `main`, ni Vercel, ni Supabase, ni SQL.
- **Siguiente paso:**
  1. Josué vuelve a adjuntar la imagen.
  2. `node scripts/validar-horario-real.mjs <imagen>` (§10.4).
  3. Correcciones con pruebas.
  4. Prueba en el iPhone.
  5. Autorización de commit y push.

## 11. Validación con el horario real 1HCS, dos versiones horarias, descansos, celdas vacías y contexto (2026-12-07, sin commit)

Encargo de Josué del 2026-12-07: validar el importador con la foto real de su horario (`IMG_0005.jpeg`, 1875 × 1249 px,
guardada solo fuera del repositorio) e incorporar lo que significa: las dos horas de cada franja son **dos versiones del
mismo horario** (sin paréntesis, de octubre a mayo; entre paréntesis, septiembre y junio), una celda vacía es que **no hay
clase**, los huecos de 20–30 min entre franjas suelen ser un **Descanso** (nunca «patio»), y el importador tiene que
entender **el contexto** del horario (colegio, instituto, universidad, conservatorio, academia, trabajo, deporte, otros) y
su **título**, sin inventarlos. Sin commit, push, PR, merge ni despliegue; OCR en el aparato (D-I1); D-I1 a D-I8 intactas.

### 11.0 Entorno

Josué llama a este entorno «Entorno 1». En el repositorio no hay nada con ese nombre; se identifica por sus datos técnicos:
la sesión en la nube, la carpeta `/home/user/JosStyle`, el repositorio `jcarbopollo-afk/JosStyle` (una sola copia de
trabajo) y la rama `claude/horarios-fase4-constructor` en `44e736e` (v3.167.0), con los cambios sin commit (§10.0). No
tiene nada que ver con la versión horaria (octubre a mayo o septiembre y junio) de §11.3.

### 11.1 Validación celda a celda (foto real, `scripts/validar-horario-real.mjs`, Chromium, OCR en la app)

Se pasó la foto **original** por el mismo código que la pantalla, con 0 peticiones fuera de la app. La comparación se hace
contra una transcripción manual de la foto, guardada fuera del repositorio porque tiene nombres reales.

- **Antes de las correcciones:** 26 de 35 celdas correctas (74,3 %). La estructura estaba bien: 7 franjas, 5 días, 33
  celdas con algo y 2 vacías, las optativas en UNA fila cada una y nada inventado. Los 9 fallos eran todos de acentos:
  CASTELLÀ → CASTELLA (×3), HISTÒRIA → HISTORIA (×4), VALENCIÀ → VALENCIA (×2) y una INFORMÁTICA → INFORMÀTICA. Además
  las **33 filas salían por revisar**: una celda «ASIGNATURA» con «(PROFESOR)» debajo se marcaba «partida».
- **Después:** **34 de 35 celdas bien leídas (97,1 %)**. La que falta, INFORMÀTICA en vez de INFORMÁTICA el lunes a primera
  hora, **queda marcada para revisar** («aparece escrito de varias formas») y no se da por buena. Con lo que Josué
  confirmaría (colegio, y la otra hora como septiembre y junio):
  - 23 celdas interpretadas bien y listas: 21 clases y las 2 vacías;
  - 11 ambiguas por naturaleza, que son optativas: las elige Josué (D-I7) y nunca se eligen solas;
  - 1 marcada para revisar.

| Día y franja (septiembre y junio) | En la foto | Lee el importador (si no es igual) | Lectura | Interpretación |
|---|---|---|---|---|
| Dilluns 08:00–08:55 (08:00–08:45) | FRANCÉS (CRISTINA) / INFORMÁTICA (DAVID) / TECNO.INDUSTR (ADELA) / LITERAT.UNIV (GONZALO) | FRANCÉS (CRISTINA) / INFORMÀTICA (DAVID) / TECNO.INDUSTR (ADELA) / LITERAT.UNIV (GONZALO) | Incorrecta | Marcada para revisar (no se da por buena) |
| Dimarts 08:00–08:55 (08:00–08:45) | ANGLÉS (GRACIELA) | igual | Correcta | Correcta · propone «GRACIELA» |
| Dimecres 08:00–08:55 (08:00–08:45) | HISTÒRIA (BORJA) | igual | Correcta | Correcta · propone «BORJA» |
| Dijous 08:00–08:55 (08:00–08:45) | EDUCACIÓ FÍSICA (ALBERTO) | igual | Correcta | Correcta · propone «ALBERTO» |
| Divendres 08:00–08:55 (08:00–08:45) | VALENCIÀ (KARINA) | igual | Correcta | Correcta · propone «KARINA» |
| Dilluns 08:55–09:50 (08:45–09:30) | ANGLÉS (GRACIELA) | igual | Correcta | Correcta · propone «GRACIELA» |
| Dimarts 08:55–09:50 (08:45–09:30) | FRANCÉS (CRISTINA) / INFORMÁTICA (DAVID) / TECNO.INDUSTR (ADELA) / LITERAT.UNIV (GONZALO) | igual | Correcta | Ambigua: elige tu optativa (D-I7) |
| Dimecres 08:55–09:50 (08:45–09:30) | EDUCACIÓ FÍSICA (ALBERTO) | igual | Correcta | Correcta · propone «ALBERTO» |
| Dijous 08:55–09:50 (08:45–09:30) | CASTELLÀ (GONZALO) | igual | Correcta | Correcta · propone «GONZALO» |
| Divendres 08:55–09:50 (08:45–09:30) | FRANCÉS (CRISTINA) / INFORMÁTICA (DAVID) / TECNO.INDUSTR (ADELA) / LITERAT.UNIV (GONZALO) | igual | Correcta | Ambigua: elige tu optativa (D-I7) |
| Dilluns 10:10–11:05 (09:30–10:15) | CASTELLÀ (GONZALO) | igual | Correcta | Correcta · propone «GONZALO» |
| Dimarts 10:10–11:05 (09:30–10:15) | GREC (KARINA) / ECONOMIA (LOLES) | igual | Correcta | Ambigua: elige tu optativa (D-I7) |
| Dimecres 10:10–11:05 (09:30–10:15) | FRANCÉS (CRISTINA) / INFORMÁTICA (DAVID) / TECNO.INDUSTR (ADELA) / LITERAT.UNIV (GONZALO) | igual | Correcta | Ambigua: elige tu optativa (D-I7) |
| Dijous 10:10–11:05 (09:30–10:15) | FILOSOFIA (JOSE T) | igual | Correcta | Correcta · propone «JOSE T» |
| Divendres 10:10–11:05 (09:30–10:15) | FILOSOFIA (JOSE T) | igual | Correcta | Correcta · propone «JOSE T» |
| Dilluns 11:05–12:00 (10:45–11:30) | HISTÒRIA (BORJA) | igual | Correcta | Correcta · propone «BORJA» |
| Dimarts 11:05–12:00 (10:45–11:30) | HISTÒRIA (BORJA) | igual | Correcta | Correcta · propone «BORJA» |
| Dimecres 11:05–12:00 (10:45–11:30) | RELIGIÓ (PEP) | igual | Correcta | Correcta · propone «PEP» |
| Dijous 11:05–12:00 (10:45–11:30) | GREC (KARINA) / ECONOMIA (LOLES) | igual | Correcta | Ambigua: elige tu optativa (D-I7) |
| Divendres 11:05–12:00 (10:45–11:30) | GREC (KARINA) / ECONOMIA (LOLES) | igual | Correcta | Ambigua: elige tu optativa (D-I7) |
| Dilluns 12:00–12:55 (11:30–12:15) | EDUCACIÓ FÍSICA (ALBERTO) | igual | Correcta | Correcta · propone «ALBERTO» |
| Dimarts 12:00–12:55 (11:30–12:15) | VALENCIÀ (KARINA) | igual | Correcta | Correcta · propone «KARINA» |
| Dimecres 12:00–12:55 (11:30–12:15) | VALENCIÀ (KARINA) | igual | Correcta | Correcta · propone «KARINA» |
| Dijous 12:00–12:55 (11:30–12:15) | TUTORIA (GONZALO) | igual | Correcta | Correcta · propone «GONZALO» |
| Divendres 12:00–12:55 (11:30–12:15) | ANGLÉS (GRACIELA) | igual | Correcta | Correcta · propone «GRACIELA» |
| Dilluns 13:15–14:10 (12:15–13:00) | GREC (KARINA) / ECONOMIA (LOLES) | igual | Correcta | Ambigua: elige tu optativa (D-I7) |
| Dimarts 13:15–14:10 (12:15–13:00) | CASTELLÀ (GONZALO) | igual | Correcta | Correcta · propone «GONZALO» |
| Dimecres 13:15–14:10 (12:15–13:00) | MATES CCSS (PAULA) / LLATÍ (GRACIELA) | igual | Correcta | Ambigua: elige tu optativa (D-I7) |
| Dijous 13:15–14:10 (12:15–13:00) | MATES CCSS (PAULA) / LLATÍ (GRACIELA) | igual | Correcta | Ambigua: elige tu optativa (D-I7) |
| Divendres 13:15–14:10 (12:15–13:00) | MATES CCSS (PAULA) / LLATÍ (GRACIELA) | igual | Correcta | Ambigua: elige tu optativa (D-I7) |
| Dilluns 14:10–15:05 (13:15–14:00) | MATES CCSS (PAULA) / LLATÍ (GRACIELA) | igual | Correcta | Ambigua: elige tu optativa (D-I7) |
| Dimarts 14:10–15:05 (13:15–14:00) | FILOSOFIA (JOSE T) | igual | Correcta | Correcta · propone «JOSE T» |
| Dimecres 14:10–15:05 (13:15–14:00) | (vacía) | — | Correcta (vacía) | Correcta: sin clase, no se importa |
| Dijous 14:10–15:05 (13:15–14:00) | HISTÒRIA (BORJA) | igual | Correcta | Correcta · propone «BORJA» |
| Divendres 14:10–15:05 (13:15–14:00) | (vacía) | — | Correcta (vacía) | Correcta: sin clase, no se importa |

- **Días:** DILLUNS, DIMARTS, DIMECRES, DIJOUS y DIVENDRES, los cinco correctos.
- **Acentos pedidos:** salen bien en todas sus celdas HISTÒRIA (×5), EDUCACIÓ FÍSICA (×3), VALENCIÀ (×3) y RELIGIÓ.
- **Franjas:** las 7, con sus dos horas sin confundirlas. La principal manda en la fila y la del paréntesis se conserva
  aparte.
- **Optativas:** GREC / ECONOMIA (×4) y MATES CCSS / LLATÍ (×4) son UNA fila cada una, por revisar, y nunca clases
  simultáneas. La celda de cuatro optativas (×4) igual.
- **Celdas vacías:** las 2 (miércoles y viernes, 14:10–15:05) salen como «sin clase». No son actividades ni filas
  pendientes.
- **«1HCS»:** se lee como título (la esquina) y nunca como asignatura.
- **Profesores propuestos:** GRACIELA, BORJA, ALBERTO, KARINA, GONZALO, PEP y, con la corrección de §11.2, JOSE T. Se
  proponen sin guardarlos (D-I8).

### 11.2 Errores encontrados, su causa y su corrección

1. **Acentos catalanes perdidos según la escala.**
   - **Causa, medida en la foto real:** con `cat+spa` a la vez, el OCR cambia À y Ò por la letra sin acento según el tamaño
     (a 1600 px las perdía todas; a 1875 y 2400, algunas). Solo con `cat`, ninguna.
   - **Arreglo:** si la cabecera está en catalán (`idiomaDeLectura`), una lectura más solo con `cat`
     (`IDIOMA_OCR_DE_DOCUMENTO`, `worker.reinitialize`). De ella **solo se toman acentos** (`fusionarAcentos`): una
     palabra con exactamente las mismas letras y en el mismo sitio, que en la primera lectura no lleva acento.
   - **Garantías:** nunca cambia una letra ni quita un acento.
   - **Coste:** unos 1,2 s más por página en Chromium de escritorio (en el iPhone, sin medir) y 60 ms de cambio de idioma.
     Los datos del catalán ya se servían desde la app.
2. **Un acento confundido con otro (Á/À).**
   - **Causa:** el documento mezcla ortografía catalana (CASTELLÀ) y castellana (INFORMÁTICA, FRANCÉS). La lectura solo en
     catalán escribe INFORMÀTICA, y no hay forma segura de saber cuál es la buena. Elegir por mayoría acertaba a una escala y
     fallaba a otra.
   - **Arreglo:** si una palabra aparece escrita de varias formas en el mismo documento, todas sus filas quedan **por
     revisar** (`acentos`) y no se cambia ninguna.
3. **Todas las filas por revisar por tener dos líneas.**
   - **Causa:** una celda «ASIGNATURA / (PROFESOR)» contaba como «partida».
   - **Arreglo:** `esNombreConParentesis`. Un nombre partido sin paréntesis («Educación / física») sigue dudoso.
4. **«JOSE T» no se proponía como profesor/a.**
   - **Causa:** la inicial del apellido sin punto.
   - **Arreglo:** se admite como última palabra si delante hay un nombre de tres letras o más. Sigue siendo solo una
     propuesta (D-I8). «T» sola o «GRUP B» siguen siendo grupo.
5. **Texto que contradecía el significado real.** La fila decía «No se sabe a quién corresponde cada horario: elige el tuyo»
   (atribuía las dos horas a grupos distintos). Ahora remite a la pregunta única del documento (§11.3).

### 11.3 Dos versiones horarias: qué hace el importador y qué permite el modelo

**Implementado (en memoria, sin cambiar el modelo guardado):**

- `interpretarFranja` devuelve `paralela` cuando la franja trae UNA otra hora legible entre paréntesis.
- `versionesDeFranjas` comprueba si hay dos versiones, si están en todas las franjas y si son coherentes (en orden y sin
  pisarse).
- La revisión pregunta **una sola vez** qué significan (`decidirVersiones`):
  - «La hora sin paréntesis es de octubre a mayo, y la del paréntesis, de septiembre y junio» (`sep_jun`, ofrecida en
    colegio, instituto o sin contexto);
  - «Significa otra cosa» (`otra`).
- **Con la respuesta:**
  - cada fila deja de dudar por la hora (`hora_doble`), sin duplicar ninguna clase ni pedir elegir fila a fila;
  - la otra hora **se conserva** en `notasVersion` y, al añadir al borrador, en las notas del bloque («Septiembre y junio:
    08:00–08:45»), igual que D-I7 conserva las optativas;
  - deshacer la respuesta vuelve a como se leyó.
- **Sin respuesta**, o con horas del paréntesis incoherentes o que no están en todas las franjas, cada fila sigue por revisar.

**El modelo actual NO permite que la app use sola la versión correcta según la fecha:**

- un horario tiene UN intervalo de vigencia (`desde` / `hasta`);
- un bloque tiene UNA hora (`inicio` / `fin`);
- `resolverDia` no conoce temporadas;
- septiembre y junio son dos tramos separados, que un solo horario no puede expresar.

Opciones (**D-I9, la decide Josué**):

- **A. Sin cambiar el modelo: varios horarios con fechas.** «1HCS · octubre a mayo», «1HCS · septiembre» y «1HCS · junio»,
  con las mismas actividades.
  - Funciona hoy con `horarioVigente`.
  - Pero triplica los bloques: cambiar una clase obliga a cambiarla en tres horarios.
  - Hay que comprobar que la activación no vea coincidencias entre horarios de fechas distintas.
  - Cada curso hay que rehacer las fechas.
- **B. Ampliar el modelo (recomendada): temporadas dentro del horario.**
  - `horario.temporadas` (por ejemplo, «Septiembre y junio», meses 9 y 6) y en cada bloque sus horas de esa temporada.
  - `resolverDia` elige las horas por el mes de la fecha, con una elección manual (`horario.temporadaForzada`) para
    consultar o cambiar la versión.
  - Toca:
    - el normalizador y `CAMPOS_CONOCIDOS_HORARIO`;
    - `resolverDia`;
    - el motor de coincidencias (cada temporada por separado);
    - N-1;
    - el editor y el borrador;
    - las vistas Día y Semana;
    - la exportación y las versiones.
  - No duplica nada. Es un cambio de modelo: **no se hace sin su autorización**.
- **C. Dejarlo en las notas** (lo que hay ahora): no se pierde nada, pero la app no cambia de versión sola.

### 11.4 Celdas vacías y descansos

- **Celdas vacías:** `interpretarCeldas` devuelve `vacias` (día y franja). La revisión las enseña como «Sin clase» y no
  se importan.
- **Huecos** (`huecosEntreFranjas`), calculados entre franjas seguidas y **en cada versión**:
  - el principio y el final del día no son huecos;
  - una celda vacía no es un hueco;
  - cada hueco lleva los días a los que afecta: los que tienen clase antes y después;
  - menos de 10 min es el cambio de clase y no se lista;
  - una fila que el propio documento llama descanso («RECREO», «PATI») sale como «escrito»;
  - dos franjas que se pisan salen como «solapa».
- **Clasificación según el contexto:** en colegio e instituto, 20–30 min es «Descanso» (criterio técnico provisional,
  tomado de lo que dijo Josué). Fuera de ese rango, sin contexto o en un contexto sin regla, el hueco queda «a revisar» y
  nunca se da por descanso.
- **En la foto real:**
  - **octubre a mayo:** dos descansos de 20 min, 09:50–10:10 y 12:55–13:15;
  - **septiembre y junio:** un descanso de 30 min, 10:15–10:45, y un **hueco de 15 min, 13:00–13:15, a revisar**. Afecta
    solo a lunes, martes y jueves, porque miércoles y viernes no tienen clase después.
- **Cómo se ve en la revisión:** en la tarjeta del documento. «Descanso» es el término en todas partes: la fila «PATI» ahora
  dice «parece un descanso».
- **Pendiente (D-I10, la decide Josué):** qué se guarda en el horario.
  - Recomendada: una franja «Descanso» en la cuadrícula del horario (la de la Fase 4, `anadirFranjaEnBorrador`), que no es
    una actividad ni da coincidencias. Solo para la versión principal mientras no se decida D-I9.
  - Alternativa: un bloque con título «Descanso» sin actividad, en cada día.
  - Hasta entonces se enseñan pero **no se guardan**, y la pantalla no ofrece ningún botón que no haga nada (regla 8).

### 11.5 Contexto y título: arquitectura extensible

- **`CONTEXTOS_HORARIO`** es un registro en el que cada contexto es una entrada:
  - `id`, `label` y `tipoHorario` (el tipo de horario de la app al que corresponde);
  - `persona`: cómo se llama el paréntesis (profesor/a, responsable, entrenador/a…);
  - `descanso`: la regla de minutos, o `null`;
  - `versiones`: los significados conocidos de la otra hora;
  - `senales`: palabras del título que lo delatan.

  Añadir un contexto es añadir una entrada; el importador no cambia. Un conservatorio no hereda las reglas del colegio.
- **Título** (`tituloDelDocumento`): lo que va encima de la tabla (`cajasATabla` ahora lo conserva en `encima`) o, si
  no hay, la esquina («1HCS»). Una franja, un día o nada no son títulos.
- **Contexto por el título** (`contextoDeTitulo`): solo se propone si encaja UN contexto («IES», «ESO» → instituto;
  «Conservatori» → conservatorio). Con varios, se pregunta entre esos; con ninguno, entre todos. «1HCS» no dice nada, así
  que se pregunta. Josué lo confirma o cambia con un toque (`confirmarContexto`).
- **Qué cambia con el contexto:**
  - el texto del profesor de D-I8 (en un trabajo, «responsable»);
  - qué huecos son descanso;
  - qué significados de la otra hora se ofrecen (pasar a un contexto sin «septiembre y junio» deshace esa respuesta).
- **Qué NO hace (pendiente, D-I11, la decide Josué):** la importación entra en un horario ya elegido (D-I2), así que el
  título y el contexto no renombran ni cambian el tipo de ese horario.
  - Propuesta: al importar en un horario **nuevo**, proponer el título como nombre y el contexto como su tipo.
  - Guardar el contexto como dato propio (más fino que el `tipo` actual) sería ampliar el modelo.

### 11.6 Pruebas (2026-12-07)

- **Motor (Node):** 416 de 416. La §14 nueva tiene 68 comprobaciones sobre una réplica en texto del horario 1HCS: estructura,
  vacías, «1HCS», versiones, huecos, descansos por contexto, título, contexto, acentos, «JOSE T» y la incorporación al
  borrador, con un bloque por fila, la otra hora y la optativa no elegida en las notas, y ninguna optativa como actividad.
- **Mutaciones: 10 de 10 detectadas.**

  | Mutación | Fallos |
  |---|---|
  | «partida» otra vez | 7 |
  | hueco de 15 min como descanso | 1 |
  | decidir sin quitar la duda | 7 |
  | la fusión cambia un acento distinto | 1 |
  | la fusión ignora la posición | 1 |
  | contexto con dos candidatos | 1 |
  | sin duda de acentos | 1 |
  | reglas de colegio sin contexto | 2 |
  | la otra hora fuera de las notas | 1 |
  | «JOSE T» no es persona | 2 |

  El archivo se restauró y se comprobó idéntico.
- **App real en Chromium (MH15):** 156 de 156 (antes 128). El bloque nuevo, «MH15 · documento», pega un horario con la forma
  del real y comprueba en la pantalla:
  - el título «1HCS», que no es una asignatura;
  - la pregunta del contexto, sin elegir nada;
  - la pregunta única de las dos horas;
  - el hueco de 20 min a revisar sin contexto y como «Descanso» con «Colegio»;
  - la celda vacía como «Sin clase»;
  - con septiembre y junio, cada fila con su otra hora y lista, y la de optativas por revisar;
  - en «Trabajo», ni septiembre y junio, ni reglas de colegio, y «responsable»;
  - que nada se escribe.

  El texto del PATI cambió a «parece un descanso» (la comprobación se adaptó al término nuevo, no se aflojó).
- **Foto real:** 34 de 35 (§11.1), 0 peticiones fuera de la app.

### 11.7 Limitaciones

- La foto real se ha probado en Chromium de escritorio, **no en el iPhone**: ni tiempo, ni memoria, ni HEIC.
- La segunda lectura en catalán suma una lectura por página.
- La confusión Á/À se marca, no se corrige.
- Las optativas y el profesor los decide Josué (D-I7, D-I8).
- La otra hora queda en las notas: la app no cambia de versión según la fecha hasta D-I9. *(Resuelto en §12.)*
- Los descansos no se guardan hasta D-I10. *(Resuelto en §12.)*
- El contexto no se guarda ni renombra el horario (D-I11). *(Resuelto en §12.)*
- Los rangos de descanso (20–30 min) y las señales de cada contexto son un criterio técnico provisional.

### 11.8 Verificación y punto de continuidad

- **Verificación:** `bash scripts/verificar.sh` en verde (EXIT 0, «TODO CORRECTO», 2026-12-07): build de Vite, pruebas de Node (la línea del importador cuenta 417 comprobaciones; la diferencia con las 416 de arriba es cómo la cuenta `verificar.sh`) y el recorrido en Chromium con 5281 comprobaciones. Las pruebas contra PostgREST local se omitieron, como en las pasadas anteriores, por no haber `HV_PGRST_URL`. No probado en el iPhone.
- **Siguiente paso:** las decisiones D-I9, D-I10 y D-I11 de Josué. Con ellas: implementar la versión por fecha (si D-I9 B),
  guardar los descansos (D-I10) y usar el título y el contexto en un horario nuevo (D-I11). Después, la prueba en el iPhone
  con la misma foto.

## 12. D-I9, D-I10 y D-I11: temporadas horarias, descansos como franjas, título, contexto y grupo (2026-12-07, sin commit)

Decisiones de Josué del 2026-12-07 sobre el informe de §11. Sin commit, push, PR, merge ni despliegue; ni producción ni SQL.
D-I1 a D-I8 no cambian.

### 12.0 Entorno

«Entorno 1» de Josué = la misma sesión, carpeta, repositorio y rama de §11.0: `claude/horarios-fase4-constructor` sobre
`44e736e` (v3.167.0), con todo esto sin commit.

### 12.1 Compatibilidad con el modelo actual (análisis previo)

- **No se puede sin ampliar el modelo** (§11.3): un horario tiene una vigencia y un bloque tiene una hora. La opción B
  amplía el modelo con campos **opcionales**; ninguna clave nueva de `app_data` y ninguna tabla.
- **Protecciones:**
  - todo cambio sigue entrando por el borrador y su confirmación protegida (N-1, versión automática, escritor protegido
    DEP-35): elegir la temporada a mano también;
  - `saveData` sigue rechazando `horarioTop`;
  - nada se guarda en el aparato (C-84).
- **Datos guardados:**
  - un horario, bloque o franja de siempre conserva **exactamente** su forma (los normalizadores solo escriben los campos
    nuevos si ya vienen): su huella y sus versiones no cambian;
  - los campos nuevos están en `CAMPOS_CONOCIDOS_HORARIO`, así que el diagnóstico no los cuenta como desconocidos.
- **Copias antiguas de la app:**
  - conservan los campos que no conocen (entrega A), así que no borran las temporadas al guardar;
  - pero enseñan siempre las horas de octubre a mayo.
  - No se sube `VERSION_HORARIO` (eso es de la entrega B y pondría en solo lectura a esas copias): se dice y queda
    para decidirlo con la entrega B.
- **Lo que toca:**
  - el modelo (`temporadasHorario.js`, nuevo, puro, sin importaciones; y los normalizadores de `horario.js`);
  - `resolverDia`;
  - el motor de coincidencias (`activarHorario.js`: también el día 1 de cada mes de un año);
  - el borrador (semana, franjas, hoja, arrastrar y elegir la temporada);
  - la importación;
  - las pantallas del borrador y de la importación.
- **Lo que hereda sin tocarlo:** Hoy, la agenda, las vistas Día y Semana, los avisos y la exportación visual salen de
  `resolverDia` (o de la semana de la agenda), así que ya usan la temporada de cada fecha.

### 12.2 El modelo (D-I9 y D-I10)

| Campo | Qué es |
|---|---|
| `horario.temporadas` | `[{ id, nombre, meses, principal }]`. Una principal («Octubre a mayo»): sus horas son las de siempre, y le tocan los meses que no son de otra (julio y agosto incluidos: no se inventa un verano). Las demás dicen sus meses («Septiembre y junio»: 9 y 6), sin pisarse. Mal formadas = el horario se usa como siempre, **sin borrarlas**. |
| `horario.temporadaManual` | `''` = automática por la fecha; un id = elegida a mano hasta volver a automática. |
| `bloque.horasTemporada` | `{ [id]: { inicio, fin } }`, solo donde la hora cambia. Sin entrada = la hora de octubre a mayo. |
| `fila.enTemporadas` | En qué temporadas existe la franja (vacío = en todas). Un descanso de septiembre y junio no existe de octubre a mayo. |
| `fila.horasTemporada` | Como en el bloque, para una franja común con otra hora. |
| `horario.contexto`, `horario.grupoClase` | D-I11: el tipo de horario confirmado (`colegio`…) y el grupo o clase («1HCS»). |

- **Cómo elige la app:**
  - `temporadaDeFecha`: la elegida a mano si existe; si no, la del mes de la fecha (el cambio es el día 1); si no, la
    principal.
  - `resolverDia` pone las horas de esa temporada en cada clase y añade al evento `temporada`, `temporadaId` y
    `temporadaManual`.
  - Una excepción de ese día sigue mandando.
  - Un horario sin temporadas da exactamente los mismos eventos que antes.
- **Consultar:** en el editor, «Ver en el editor» pinta cualquier temporada. «Ahora se usa: …» dice cuál toca hoy y si es
  por la fecha o a mano. En la agenda, cualquier día de septiembre o junio sale con sus horas.
- **Cambiar a mano:** «La que usa tu agenda» (automática, o una temporada). Es un cambio del borrador: llega a la agenda
  con «Revisar y guardar», con N-1 sobre todo.
- **Editar:** en la hoja de una clase, las horas de cada temporada (vacías = «igual que en Octubre a mayo»). Arrastrar
  viendo una temporada mueve solo sus horas. En «Franjas horarias», un descanso se edita en su temporada.

### 12.3 La importación (D-I9, D-I10 y D-I11)

- **D-I9:**
  - con «la otra hora es de septiembre y junio», al añadir al borrador el horario recibe las dos temporadas (si no tiene
    ya unas con esos meses);
  - cada clase recibe su hora de septiembre y junio, que **ya no va a las notas** (antes sí: se da la vuelta a esa
    prueba);
  - si Josué corrigió las horas de una fila, la otra hora no es segura: se queda en las notas, como antes, sin perderse;
  - con «otra cosa», la otra hora sigue en las notas.
- **D-I10:**
  - los huecos se calculan entre el final de una franja y el inicio de la siguiente, solo con los días que tienen clase
    antes y después;
  - 20–30 min: descanso, y se añade como franja «Descanso» de su temporada;
  - 15 min (o cualquier duración dudosa): se enseña a revisar y **no se añade** salvo que Josué toque «Es un descanso»;
  - un descanso se puede quitar con «No es un descanso»;
  - dos franjas que se pisan nunca son un descanso, y una celda vacía tampoco;
  - no se repite una franja «Descanso» que ya está;
  - la fila «PATI» o «RECREO» de un documento se avisa como «parece un descanso (los descansos van como franja
    «Descanso», arriba)»;
  - **lectura que respeta las dos partes:** D-I10 da los minutos sin nombrar contexto, y el encargo anterior pidió no
    aplicar las reglas del colegio a todo. Por eso los 20–30 min se aplican en colegio e instituto, que es donde están
    registrados. En el resto, todo hueco se enseña a revisar y Josué decide con un toque.
- **D-I11:**
  - el título es **solo** lo que va encima de la tabla;
  - la esquina («1HCS») es el **grupo o clase**. «Hora» u «Horari» no lo son;
  - en un horario **nuevo** (sin actividades al abrir el borrador):
    - «Nombre del horario» lleva el título si lo hay;
    - si no, pregunta «¿Cómo quieres llamar a este horario?»;
    - vacío = se queda el nombre que tiene, sin inventarlo;
    - el tipo pasa al del contexto confirmado (colegio → «Clases»).
  - En un horario con actividades, el nombre y el tipo no cambian.
  - El contexto confirmado y el grupo se registran si el horario no los tiene; nunca se pisan.
  - Como manda D-I2 (destino antes de importar), «crear el nuevo horario» es crearlo vacío y después importar en él.
- **Un solo paso:**
  - clases, temporadas, descansos, nombre, tipo, contexto y grupo entran juntos al borrador, y **un Deshacer los quita
    todos**;
  - se comprueba N-1 sobre el horario tal como quedaría, también en septiembre y junio. Una clase que solo coincide en
    septiembre y junio no entra, con su motivo.
- **Sin cambios:**
  - las optativas siguen pidiendo la elección de Josué (D-I7: 12 celdas en la foto real);
  - INFORMÁTICA/INFORMÀTICA sigue por revisar («aparece escrito de varias formas»);
  - el profesor solo se guarda si se confirma (D-I8).

### 12.4 Con la foto real (`validar-horario-real.mjs`, Chromium, colegio y septiembre y junio simulados)

- **Lectura sin cambios:**
  - 34/35 celdas (97,1 %), 0 peticiones fuera de la app;
  - revisión: 21 listas y 12 por revisar (las optativas, cuatro de ellas también por INFORMÁTICA).
- **Título:** ninguno, así que se preguntará el nombre. Grupo: «1HCS».
- **En un horario nuevo vacío (simulado, sin escribir):**
  - 21 clases, tipo «escolar», contexto colegio, grupo 1HCS;
  - temporadas Octubre a mayo / Septiembre y junio, y se puede guardar (N-1).
- **Franjas «Descanso»:**
  - 09:50–10:10 y 12:55–13:15 (octubre a mayo);
  - 10:15–10:45 (septiembre y junio);
  - el hueco de 15 min (13:00–13:15, septiembre y junio) queda a revisar.
- **Martes:**
  - el 1-12-2026: ANGLÉS 08:00–08:55 · HISTÒRIA 11:05–12:00 · VALENCIÀ 12:00–12:55 · CASTELLÀ 13:15–14:10 · FILOSOFIA
    14:10–15:05;
  - el 1-6-2027, las mismas clases: 08:00–08:45 · 10:45–11:30 · 11:30–12:15 · 12:15–13:00 · 13:15–14:00.

### 12.5 Pruebas

- **Motor** (`test-importacion-horario`): **480/480**. La §15 nueva cubre:
  - el modelo: plantilla, meses, temporadas mal formadas, fechas de frontera, elegida a mano, horas y normalizadores (un
    horario de siempre sin un campo nuevo; ida y vuelta; las raras se conservan);
  - el motor N-1 (días 1 de cada mes de un año) y una coincidencia que solo existe en septiembre y junio;
  - los descansos (incluidos, a revisar, elegir sí o no, celda vacía, «Descanso» y nunca «Patio»);
  - D-I11 (sin título no se inventa, con nombre escrito, horario con actividades, título encima y «1HCS» como grupo);
  - un Deshacer;
  - la agenda en diciembre, junio y septiembre con el MISMO bloque y las mismas actividades;
  - elegir a mano, guardarlo y volver a automática sin perder nada;
  - la hoja (horas de temporada, imposibles, «igual que»);
  - arrastrar en cada temporada y editar un descanso de una temporada.
  - Se dieron la vuelta (no se borraron) tres comprobaciones antiguas: «1HCS» como título, la otra hora en las notas y la
    lista de importaciones de `activarHorario.js`, que ahora incluye las temporadas y comprueba que no importan nada.
- **Activación** (`test-activar-horario`): **131/131**.
- **Resto de pruebas de Horarios en Node, sin tocar:** en verde.
- **Chromium, recorrido parcial de la importación:** **179/179**. Comprueba:
  - «1HCS» como grupo y no título, y el nombre que no cambia en un horario con actividades;
  - el descanso incluido, y «Descanso» y nunca «patio»;
  - añadir 7 al borrador con el aviso de lo que cambia (grupo, temporadas, 1 descanso);
  - el panel «Temporadas»: cuál toca hoy, ver cada temporada (ANGLÉS 04:00–04:55 y 04:00–04:45, la misma tarjeta),
    elegirla a mano y volver;
  - la franja «Descanso» solo en su temporada;
  - deshacer las elecciones y después la importación entera;
  - y que nada se escribe.
- **Mutaciones:** **11/11 detectadas** (por ejemplo: `resolverDia` sin temporada, la elegida a mano ignorada, N-1 sin los
  días 1, la hora de septiembre y junio sin guardar, el hueco de 15 min incluido solo, «1HCS» otra vez como título,
  franjas de todas las temporadas, arrastrar las horas que no son, renombrar un horario con actividades, Deshacer en dos
  pasos y crear descansos no incluidos). Los archivos quedaron restaurados.

### 12.6 Limitaciones reales

- **Nada probado en el iPhone** (R1): ni la pantalla, ni el tiempo, ni el aspecto.
- **La rejilla del editor de siempre** (Horario → editar en cuadrícula, `rejillaSemana`) usa las horas de octubre a
  mayo. La agenda, Hoy, Día, Semana, avisos, estadísticas y exportación salen de `resolverDia` y usan la de cada fecha.
  *(Sigue así, pero desde §13 lo dice y ya no deja cambiar sin querer las horas de otra temporada.)*
- Una copia antigua de la app conserva las temporadas pero enseña las horas de octubre a mayo (§12.1).
- Las franjas «Descanso» se ven en «Franjas horarias» del editor, no como una tarjeta en la agenda del día.
- «Añadir franja» viendo una temporada crea una franja común a todas.
- ~~Un descanso es del horario entero, no de un día: el hueco de 15 min de septiembre y junio solo afecta a lunes, martes y
  jueves, y si Josué lo añade se ve en todos los días.~~ **Resuelto en §13** (`fila.enDias`).
- Las franjas «Descanso» se añaden al final de la lista de franjas, no ordenadas por hora.
- Las plantillas de temporadas solo tienen «octubre a mayo / septiembre y junio». Crear otras a mano no tiene pantalla.
- Los 20–30 min y las señales de cada contexto siguen siendo un criterio técnico provisional.

### 12.7 Verificación y punto de continuidad

- **Verificación:** `bash scripts/verificar.sh` en verde (EXIT 0, «TODO CORRECTO», 2026-12-07): build, pruebas de Node (el importador, 481 en el resumen de `verificar.sh`, que suma la línea final a las 480), y recorrido en Chromium con **5304 comprobaciones**. Pruebas contra PostgREST local omitidas (sin `HV_PGRST_URL`), como siempre. No probado en el iPhone.
- **Siguiente paso:** la prueba de Josué en el iPhone con la foto real (importar en un horario nuevo, colegio, septiembre
  y junio, elegir las optativas y confirmar INFORMÁTICA, ver las temporadas y guardar), cuando autorice commit y Preview.

## 13. Antes de la Preview: descansos por días, límites de temporada, Deshacer, compatibilidad y la cuadrícula (2026-12-07, sin commit)

Encargo de Josué del 2026-12-07 («ENTORNO 1 — CONTINUACIÓN DE HORARIOS»), sobre lo de §12. Sin commit, push, PR, merge,
despliegue, Supabase, SQL ni producción, y sin aplicar el parche I-6a. Lectura tomada, en `docs/03` C-97.

### 13.0 Entorno

«Entorno 1» = la misma sesión, carpeta (`/home/user/JosStyle`), repositorio y rama de §12.0: `claude/horarios-fase4-constructor`
sobre `44e736e` (v3.167.0), con todo sin commit.

### 13.1 Descansos por días (lo prioritario)

- **Cómo estaba:** una franja es del horario entero. El importador ya sabía en qué días hay cada hueco, pero al crear la
  franja «Descanso» esos días se perdían. El hueco de 15 min de septiembre y junio, por ejemplo, solo existe lunes,
  martes y jueves.
- **Lo que permite el modelo:** las franjas viven dentro del horario (`horarioTop`). Un campo opcional más en la franja,
  como `enTemporadas`, resuelve el caso sin tabla, sin clave nueva, sin SQL y sin la entrega B. No hace falta aplazarlo.
- **El cambio:**
  - `fila.enDias`: `[1..7]` (1 = lunes); vacío o ausente = todos los días, como siempre.
  - El normalizador lo limpia (enteros del 1 al 7, sin repetir, en orden) y **solo lo escribe si viene**. Una franja de
    siempre conserva exactamente su forma y su huella.
- **A qué días se asigna un hueco** (`huecosEntreFranjas`):
  - a los que tienen clase en la franja de **justo antes** y en la de **justo después**: el hueco real entre dos clases;
  - antes bastaba con clase en *cualquier* franja anterior y en *cualquier* posterior;
  - un hueco que no es real ningún día no se lista (no se inventa);
  - los minutos y los contextos (20–30 min descanso, 15 min a revisar, solo en colegio e instituto) no cambian;
  - una fila que el documento llama descanso toma los días en que lo escribe o, si no, los días con clase antes y
    después.
- **La importación:**
  - cada franja «Descanso» se crea con su temporada (`enTemporadas`) y sus días (`enDias`);
  - no se repite una que ya está con las mismas horas, temporadas y días;
  - la revisión enseña los días de cada hueco («Descanso · 05:50–06:10 · 20 min · lun, mar»).
- **Dónde se usa:**
  - en «Franjas horarias» del editor, cada descanso dice dónde existe («Solo Septiembre y junio · lun, mar, jue»);
  - en la cuadrícula de siempre, un descanso se pinta solo en sus días; los demás días esa hora es una celda normal;
  - en la lista de franjas del editor de siempre, igual.
  - Editar las horas o el nombre de un descanso conserva sus días y su temporada.
- **Sigue siendo independiente de las actividades:** es una franja, nunca un bloque.
- **Con la foto real:** 09:50–10:10 y 12:55–13:15 (octubre a mayo) y 10:15–10:45 (septiembre y junio), de lunes a
  viernes. El de 13:00–13:15, si Josué lo acepta, solo lunes, martes y jueves. Lectura, revisión y clases, sin cambios
  (34/35, 21 listas y 12 por revisar, 0 peticiones fuera).

### 13.2 La cuadrícula y la temporada que se edita

- **El riesgo que había de verdad:**
  - la hoja de una clase abierta desde la agenda (Día, Semana, Hoy) en septiembre o junio venía rellena con las horas de
    septiembre y junio;
  - «Cambiar hora → Todos los días iguales» escribía esas horas como horas de **octubre a mayo**, en silencio;
  - y la agenda de junio seguía igual, así que el error no se veía hasta octubre.
- **Corregido:**
  - `editarBloque` recibe la temporada en la que se abrió la clase (`temporadaId`). En una que no es la principal,
    «Todos los días iguales» cambia **solo** las horas de esa temporada y mira las coincidencias con las horas de esa
    temporada.
  - La hoja lo dice: «Horas de Septiembre y junio» y «Cambias las horas de Septiembre y junio. Las de las demás
    temporadas no cambian.».
  - Aplicar sin tocar las horas no cambia nada.
  - «Solo ese día» sigue siendo una excepción de esa fecha.
- **La cuadrícula** (no se rediseña):
  - dice «Horas de Octubre a mayo. Las de las demás temporadas se ven en Día y Semana, y se cambian en el editor de este
    horario.»;
  - ya no enseña las franjas que solo son de otra temporada (antes, el descanso de septiembre y junio salía como fila y
    una clase se pintaba dos veces);
  - abrir una clase desde ella edita las horas de octubre a mayo, y lo dice.
- **Encontrado de paso:** duplicar en el borrador dejaba la copia **encima** de la original en septiembre y junio. Ahora
  va detrás en cada temporada.

### 13.3 Comprobado

- **Límites de temporada (automática):**

  | Fecha | Temporada |
  |---|---|
  | 31 ago | Octubre a mayo |
  | 1 sep, 15 sep, 30 sep | Septiembre y junio |
  | 1 oct, 31 dic, 1 ene, 15 feb, 29 feb (2028), 31 may | Octubre a mayo |
  | 1 jun, 15 jun, 30 jun | Septiembre y junio |
  | 1 jul, 15 ago | Octubre a mayo |
  | 1 sep del año siguiente | Septiembre y junio |

  - En la agenda del horario de la foto, las horas cambian el día justo (31 may / 1 jun, 30 sep / 1 oct, 30 jun / 1 jul).
  - El motor de coincidencias mira cada 1 de mes durante un año, cruzando el cambio de año; con una temporada elegida a
    mano no hay cambios que mirar.
  - Una fecha mal formada da la principal (o la elegida a mano), sin romperse.
- **Elegida a mano:** manda sobre la fecha en los dos sentidos (septiembre y junio en diciembre; octubre a mayo en
  junio), y se sabe que es a mano. Volver a automática recupera la de cada fecha sin tocar las temporadas.
- **Deshacer:**
  - en un horario nuevo, UN Deshacer deja el estado del borrador idéntico al de antes de importar: sin clases ni
    actividades nuevas, sin temporadas, descansos ni días, y con el nombre, el tipo, el contexto y el grupo de antes;
  - al guardar, «sin cambios»;
  - Rehacer lo trae todo igual;
  - en un horario que ya tenía contexto, grupo y un descanso con su día, la importación no los pisa, y un Deshacer lo
    deja exactamente como estaba;
  - en Chromium (MH15), la importación entera se quita con un Deshacer.
- **Compatibilidad con la versión anterior**, con su código de verdad: `horario.js`, `helpers.js` y `fechasSemana.js` de
  `44e736e`, copiados sin tocar en `scripts/compat/horario-v3.167.0/`.
  - Al cargar y guardar un horario de esta versión, conserva temporadas, temporada elegida, contexto, grupo, franjas
    (descansos con temporada, días y horas de cada temporada) y las horas de septiembre y junio de cada clase.
  - Leído otra vez por esta versión, es el mismo horario.
  - Editado y guardado en la versión anterior (nombre, notas), lo nuevo sigue entero.
  - Un horario antiguo tiene exactamente la misma forma con el código viejo y con el nuevo, sin un campo añadido.
  - Lo que la versión anterior no sabe hacer (y no se rompe): enseña siempre las horas de octubre a mayo.

### 13.4 Pruebas

- **Motor** (`test-importacion-horario`): **541/541** (61 nuevas en §16: descansos por días, cuadrícula y temporada que
  se edita, límites de temporada, Deshacer y compatibilidad). Ninguna comprobación anterior se ha quitado ni aflojado.
- **Resto de pruebas de Horarios en Node:** en verde, sin tocarlas.
- **Chromium:**
  - MH15 suma los días del descanso en la revisión y en «Franjas horarias». Una comprobación antigua se ha hecho más
    estricta: el descanso además dice «Solo Octubre a mayo · lun, mar».
  - MH16, nueva, sobre un horario con septiembre y junio elegida a mano:
    - la hoja dice «Horas de Septiembre y junio» y avisa al cambiar;
    - «Todos los días iguales» cambia solo esa hora, guardada por el escritor protegido, y las otras seis clases siguen
      intactas;
    - las temporadas y los días del descanso siguen al guardar;
    - la cuadrícula dice «Horas de Octubre a mayo» y pinta el descanso solo lunes y martes;
    - ni un error en la consola.
- **Mutaciones:** **15/15 detectadas**, y los archivos quedaron restaurados (541/541 después). Cada una mete a propósito un
  fallo:
  - descansos:
    - días de un hueco con el cálculo de antes;
    - un hueco sin días reales que se lista;
    - la importación sin `enDias`;
    - el normalizador que pierde `enDias` y el que se lo añade a todas las franjas;
    - una fila escrita como descanso que ignora sus días;
  - la cuadrícula: un descanso pintado todos los días, y las franjas de otra temporada a la vista;
  - la hoja: `editarBloque` sin la temporada, y las coincidencias sin las horas de la temporada;
  - las temporadas: la elegida a mano que no manda, el límite de junio corrido a julio, y el cambio de mes un día tarde;
  - Deshacer con restos (el paso guardado ya con el destino);
  - duplicar con la copia encima en septiembre y junio.
  - No se lanzó una mutación de la pantalla en Chromium (que la hoja no pase la temporada): la lógica que la cubre sí se
    ha mutado, y MH16 comprueba el recorrido real.

- **Primera pasada de `verificar.sh`:** un fallo, en `test-vista-semana-horario`. Esa prueba exige que, en el código, la
  tarjeta de la Semana en edición empiece por `<Cuadricula`, y el aviso de temporada estaba en medio. Se arregló la causa:
  el aviso pasó a estar dentro de `Cuadricula`, sin tocar la prueba. Después: 93/93, y el recorrido parcial de Chromium
  (MH15 + MH16 y las secciones de después), 199/199.

### 13.5 Lo que sigue pendiente o limitado

- **Nada probado en el iPhone** (R1), ni contra PostgREST local (sin `HV_PGRST_URL`) ni contra Supabase.
- **Los días de un descanso no se pueden cambiar en la pantalla:** se fijan al importar y se conservan.
  - «Añadir franja» crea una franja de todos los días y de todas las temporadas.
  - Para cambiar los días, hoy hay que quitar el descanso e importarlo otra vez. Una pantalla para elegir los días es
    trabajo nuevo, no se ha hecho.
- **Consecuencia del criterio estricto:** un día que tiene la celda justo antes (o justo después) vacía no recibe ese
  descanso, aunque el centro tenga recreo a esa hora para todos. Es lo que pide «hueco real entre dos clases». Si Josué
  prefiere otra cosa, es una decisión suya.
- **Dónde se ven los descansos:** en «Franjas horarias» y en la cuadrícula, no como tarjeta en la agenda del día. Al
  importar se añaden al final de la lista de franjas, no ordenados por hora.
- **La cuadrícula de siempre sigue enseñando y editando solo octubre a mayo** (ahora lo dice). Arrastrar y «Mover a…»
  desde ella cambian las horas de octubre a mayo. Las demás temporadas se editan en el editor del borrador o desde la
  hoja de una clase abierta en su fecha.
- **Copias antiguas de la app:** conservan todo al guardar, pero enseñan y editan siempre las horas de octubre a mayo.
  `VERSION_HORARIO` sigue en 1 (subirla es de la entrega B).
- **Siguen siendo criterio técnico provisional:** los 20–30 min, las señales de cada contexto y que solo haya una
  plantilla de temporadas.
- **Sin cambios:** las optativas siguen pidiendo la elección de Josué (D-I7) e INFORMÁTICA sigue por revisar. El parche
  I-6a no se ha aplicado.

### 13.6 Verificación y punto de continuidad

- **Verificación:** `bash scripts/verificar.sh` en verde (EXIT 0, «TODO CORRECTO», 2026-12-07, segunda pasada): build,
  pruebas de Node (el importador, 542 en el resumen: 541 más la línea final) y recorrido en Chromium con **5324
  comprobaciones**. Pruebas contra PostgREST local omitidas (sin `HV_PGRST_URL`), como siempre. No probado en el iPhone.
- **Siguiente paso:** la prueba de Josué en el iPhone, cuando autorice commit y Preview. Qué mirar:
  - importar la foto real en un horario nuevo, con colegio y septiembre y junio;
  - elegir las optativas y confirmar INFORMÁTICA;
  - ver en «Franjas horarias» los descansos con sus días;
  - abrir una clase en una fecha de junio y cambiarle la hora;
  - ver la cuadrícula.

## 14. Mejora visual del horario importado: cuadrícula semanal y tema claro/oscuro (2026-12-08, sin commit)

Encargo de Josué del 2026-12-08 («Mejora visual del horario importado»). Sin commit, push, PR, merge, despliegue,
Supabase, SQL ni producción, y sin aplicar el parche I-6a. Lectura tomada, en `docs/03` C-98.

### 14.0 Entorno y referencia

«Entorno 1»: `/home/user/JosStyle`, rama `claude/horarios-fase4-constructor` sobre `b840c17` (v3.167.0), todo sin commit.
**La imagen de referencia que el encargo menciona no llegó** con el mensaje: el diseño sigue el texto del encargo y la
foto real del 1HCS (que sigue fuera del repositorio).

### 14.1 Lo que había

La Semana era una lista por días (cada clase con su hora); el borrador, otra lista por días para editar; la exportación de
la semana pintaba columnas con la hora dentro de cada celda y cortaba el nombre con «…». La única cuadrícula era la del
editor de siempre (franjas × días), que no representa la duración.

### 14.2 El diseño

- **Motor puro `src/lib/cuadriculaHorario.js`** (sin React, comparte pantalla y exportación):
  - `maquetaSemana`: siete columnas (lunes a domingo; las vacías, más estrechas), horas en punto desde la primera clase
    hasta el final real de la última; dos clases a la vez el mismo día se reparten el ancho; lo que no tiene horas válidas
    no se pinta (no se inventa).
  - `escalaDeCuadricula`: una sola escala vertical y una sola letra para toda la cuadrícula; la escala crece hasta que
    cabe la celda que más texto necesita (la duración sigue proporcional); solo baja la letra la celda que aun así no cabe.
  - `textoDeCelda` / `lineasDeTexto`: el nombre entero por palabras y, si una palabra no cabe, por sílabas con guion
    (mínimo 3 letras a cada lado). «(profesor)» debajo, más pequeño, solo si la actividad lo tiene. Nunca «…».
  - Colores: `coloresDeAsignaturas` (por nombre, estable, sin depender del orden) sobre `PALETA_ACTIVIDADES`; el color
    puesto a mano manda. `coloresDePieza`: tinte suave + marca a la izquierda, texto ≥ 4,5 : 1.
  - Tema: `paletaDeCuadricula('claro'|'oscuro')` con los tokens `COLORS_CLARO` / `COLORS_OSCURO`, sin tocar `COLORS` (el
    tema de la aplicación no cambia).
  - Fuentes de piezas: `piezasDelBorrador` (la temporada que se mira) y `piezasDeLaSemana` (la agenda: la temporada por
    fecha, cambios del día, cancelaciones, profesor de la actividad y descansos de los días de cada fecha).
- **Componente `src/components/CuadriculaHorario.jsx`**: mide su ancho (ResizeObserver) y el texto con el lienzo; cada
  celda abre su clase (botón) como antes. `SelectorTemaCuadricula`: Claro / Oscuro.
- **Dónde se ve:** en el borrador, encima de «Por días, para editar» (con el selector de tema); en la Semana, encima de la
  lista de días; en la exportación PNG/PDF de la semana (la misma maqueta, el tema del horario, el lienzo crece si hace
  falta y el PDF lo escala a A4).
- **Tema:** se elige en la revisión de la importación («Cómo se verá el horario») o en el borrador; queda en
  `horario.presentacion.tema`. Ver C-98.

### 14.3 Pruebas

- `scripts/test-cuadricula-horario.mjs` (nueva, en `verificar.sh`): 94 comprobaciones — tema y compatibilidad (también con
  el código de v3.167.0), colores y contraste en los dos temas, texto entero (anchos de 20 a 400 px), maqueta, escala,
  descansos por días y por temporada (octubre–mayo, septiembre–junio, enero y junio por fecha), Deshacer/Rehacer del tema,
  tema al importar (un Deshacer lo quita todo), guardado con N-1 sin duplicar, y exportación en claro y oscuro sin «…» ni
  horas en las celdas. Mutaciones (quitar el filtro de descansos, no hacer crecer la escala, tinte saturado, importación
  sin tema, añadir siempre `presentacion`, exportación sin tema): todas detectadas.
- `test-exportacion-horario`: la comprobación «cada actividad lleva sus horas» se da la vuelta (ninguna celda las lleva).
- `test-app-real.mjs`, sección MH17 (44 comprobaciones en Chromium): cuadrícula en la Semana (claro, 7 días, nombre largo
  entero con «(Paula)», sin profesor inventado, sin desbordes ni «…» ni desplazamiento horizontal, descansos lunes y
  martes, alineación con su hora y 90 min ≈ 3 × 30 min), importación con Oscuro (el fondo de la aplicación no cambia),
  un Deshacer, Revisar, Guardar (un horario, sin duplicados, días y profesor intactos) y exportación sin escribir nada.
- MH13 (arrastrar en el borrador): como la cuadrícula va ahora encima de la lista, el asa se trae a la vista antes de
  medirla (el ratón de Chromium solo toca lo que está en pantalla). La comprobación no cambia.
- Horario real 1HCS en un iPhone 13 emulado (390 px), claro y oscuro: 33 celdas, ninguna desborda, sin «…»; exportación
  PNG en los dos temas.

### 14.4 Limitaciones

- R1: sin probar en el iPhone real ni en Safari; las medidas de letra de Safari pueden variar un poco (se mide con margen).
- En columnas muy estrechas (iPhone, 7 días) una palabra larga se parte por sílabas; la partición es aproximada
  (castellano y catalán), no un diccionario.
- Más de 10 asignaturas repiten color. Con varios horarios de temas distintos a la vez, la Semana y la exportación usan
  el claro.
- La exportación del día y la cuadrícula del editor de siempre no cambian.

## 15. Cuadrícula semanal: intervalos reales y celdas fusionadas (2026-12-09, sin commit)

Encargo de Josué del 2026-12-09, sobre §14 (publicado en `f206052`). Sin commit, push, PR, merge, despliegue, Vercel,
Supabase, SQL ni producción, y sin el parche I-6a. Lectura tomada, en `docs/03` C-99.

### 15.0 Entorno

«Entorno 1»: `/home/user/JosStyle`, rama `claude/horarios-fase4-constructor` sobre `f206052` (v3.167.0), sin cambios
concurrentes en la rama (local = remota al empezar). Lo aprobado de §14 (texto centrado y entero, profesor debajo,
colores, descansos, temas, exportación) no se rediseña.

### 15.1 La escala: los límites reales

- `maquetaSemana` ya no redondea a la hora en punto: los **límites** son todos los minutos en que empieza o acaba algo de
  lo que se pinta esa semana (actividades y descansos, de todos los días), sin redondear. Entre dos seguidos hay un
  **intervalo**, común a toda la semana (`maqueta.filas`). El eje enseña esas horas (`maqueta.horas`).
- Ni divisiones cada 60 minutos ni una rejilla de 5: solo los límites que pone alguna actividad o algún descanso.
- Proporcional: cada intervalo mide sus minutos × la escala (una sola para toda la cuadrícula); 30 minutos, la mitad que 60.
- Las horas del eje van cada una en su línea. Si dos límites están tan cerca que sus horas se pisarían (un descanso de 5
  minutos), la escala crece para que se lean, con un tope (2,4 px/min en pantalla) para que un intervalo de un minuto no
  estire la semana; si aun así se pisarían, el texto de la siguiente baja lo justo y su línea se queda en su minuto
  (`etiquetasDelEje`).

### 15.2 Las celdas fusionadas

- En pantalla, la cuadrícula es una rejilla CSS de verdad: una fila por intervalo (alto = sus minutos) y una columna por
  día. Cada actividad (cada clase del horario, `bloque`) es **un solo elemento** que ocupa sus filas
  (`grid-row: filaInicio / filaFin`): si cruza límites que ponen otros días, es una celda fusionada con su nombre una vez,
  centrado en toda ella, con su color y su marca. Los descansos, igual.
- En la exportación, la misma geometría (`geometriaDeFilas`): cada actividad es un rectángulo desde su primer límite hasta
  el último, con su texto una vez.
- No se fusiona por nombre: dos clases seguidas (de la misma asignatura o de dos distintas que se llaman igual) son dos
  celdas pegadas. Nada se duplica ni se parte en el modelo: la fusión es solo cómo se pinta una clase que ya es una.

### 15.3 Encabezado

- La Semana dice «Horario: [nombre]» (varios: «Horarios: A · B»; ninguno: «Horario») en lugar de «Semana del … al …».
  Las flechas de semana y «Esta semana» siguen; los días con su número, en el mapa de debajo.
- El borrador: «Horario: [nombre] · [temporada que se mira]». La exportación de la semana: el mismo título (el subtítulo
  queda solo para la leyenda de varios horarios o para decir que no hay ninguno).
- El texto «Semana del …» sigue existiendo para el Calendario (`semanaDeLaAgenda().titulo`), que no cambia.

### 15.4 Asignaturas sin duplicados

Revisadas las listas y selectores de asignaturas del horario: «Tus asignaturas y actividades» (`actividadesOrdenadas`,
una por actividad, con su número de clases), las sugerencias al escribir el nombre (`sugerencias`) y «Vincular con…»
(las de Estudios, por id). Ya salía cada una una vez: la importación crea UNA actividad por asignatura y le cuelga sus
clases. No se ha cambiado nada; la prueba lo fija (cuatro clases de Matemáticas, una entrada; dos asignaturas distintas
que se llaman igual, dos).

### 15.5 Pruebas

- `scripts/test-cuadricula-horario.mjs`: 149 comprobaciones (eran 94). Nuevas secciones 11–20 con los quince casos del
  encargo: finales distintos en una misma hora, cruzar dos y tres límites, una etiqueta por celda fusionada, mismo nombre
  sin fusionar, días alineados, descansos de 5 y 20 minutos, huecos que no son descansos, temporadas sin mezclarse
  (también por fecha), temas, nombres largos con profesor, exportación (título, eje, un rectángulo por celda fusionada,
  PDF), listas sin duplicados, horarios de antes y Deshacer/Rehacer sin perder ni duplicar. Dos comprobaciones de §14 se
  dan la vuelta («horas en punto» → «horas reales»; «vacía» ya no inventa horas). Mutaciones (horas en punto, sin
  fusión, horas que se pisan, sin empujar, escala sin tope, título con fechas, exportación en punto): todas detectadas.
- `test-app-real.mjs`: MH7 da la vuelta a «la cabecera dice "Semana del …"» (ahora «Horarios: …» con los suyos); MH17
  da la vuelta a «las horas en punto» (ahora las reales, cada una con su línea) y añade la celda fusionada (UNA, dos
  intervalos, el nombre una vez), la alineación entre días y los títulos «Horario: Colegio MH17». Recorrido parcial
  desde MH7 hasta el final: 660/660.
- Prueba visual con el horario real 1HCS (fuera del repositorio) en un iPhone 13 emulado, claro y oscuro: eje 08:00,
  08:55, 09:50, 10:10, 11:05, 12:00, 12:55, 13:15, 14:10 y 15:05; 33 celdas; nada se sale; sin desplazamiento lateral.
  Exportación PNG y PDF del real y del ejemplo del encargo en los dos temas.

### 15.6 Limitaciones

- R1: sin probar en el iPhone real ni en Safari.
- Un intervalo de menos de ~5 minutos (en pantalla) no tiene alto para escribir su hora sin desplazarla: la hora baja un
  poco y la línea sigue en su minuto. Una actividad de menos de 5 minutos cuenta como 5 al calcular cuánto texto cabe
  (como en §14).
- La exportación del día no cambia (no hacía falta para evitar ninguna regresión).

## 16. Optativas una vez en la exportación y el ⋯ de Mis horarios por grupos (2026-12-10, sin commit)

Encargo de Josué del 2026-12-10, sobre §15 (publicado en `4c74c59`). Sin commit, push, PR, merge, despliegue, Vercel,
Supabase, SQL ni producción, y sin el parche I-6a. Lecturas tomadas, en `docs/03` C-100.

### 16.0 Entorno

«Entorno 1»: `/home/user/JosStyle`, rama `claude/horarios-fase4-constructor` sobre `4c74c59`, árbol limpio y local =
remota al empezar, sin trabajo concurrente. La cuadrícula de §14 y §15 no se toca.

### 16.1 Las optativas en la exportación de la semana

- **Qué se repetía:** una optativa sin elegir en la revisión (D-I7) es UNA actividad con el nombre de la celda entera
  («GREC (KARINA) / ECONOMIA (LOLES)») y un bloque por clase; en la exportación ese nombre salía en cada clase. Las
  opciones no elegidas de una optativa elegida viven en las notas del bloque, que la exportación no escribe (ni antes ni
  ahora).
- **Cómo se reconoce:** `opcionesDeOptativa(nombre)` (`exportacionVisualHorario.js`) usa la misma regla que la
  importación (`analizarCelda`: opciones separadas por «/» fuera de los paréntesis) y exige al menos dos opciones con su
  paréntesis, para no tocar un nombre a mano como «Física / Química».
- **Identidad:** `optativasDeLaSemana(piezas)` agrupa por la actividad (`actividadId`), nunca por el texto. Dos
  actividades distintas con el mismo nombre son dos optativas. Solo un acontecimiento sin actividad (no debería haberlo)
  se agrupa por horario y texto.
- **Qué sale:** cada clase sigue en su día y su hora, con su duración, su profesor (el de la actividad, si lo tiene), su
  temporada y su chapa, con «Optativa» (o «Optativa A», «B»…, por orden de la primera clase de la semana; desde la 27,
  números). Debajo de la cuadrícula, «Optativas» y una línea por optativa con sus opciones en el orden del documento,
  partida en líneas si no cabe (nada se corta). La cuadrícula se encoge lo justo para que todo quepa en el A4.
- **Cómo se evita perder clases:** la deduplicación solo cambia el texto que se escribe en cada pieza (`titulo`); el
  número de piezas, sus días, sus horas y su geometría salen igual que antes (`maquetaSemana`, `geometriaDeFilas`). Las
  pruebas comparan la lista de actividades del papel con la Semana de la pantalla y cuentan una caja por clase.
- **PNG y PDF:** salen del mismo plan (`planDeLaSemana`): la imagen es el lienzo pintado con él y el PDF lleva el JPEG de
  ese mismo lienzo. El plan no depende del formato. La exportación del día no cambia.

### 16.2 El ⋯ de Mis horarios

- **Grupos** (`GRUPOS_DEL_MENU` en `estadosHorario.js`, en este orden): «Cambiar nombre y fechas» y «Duplicar» ·
  «Guardar una versión» y «Versiones anteriores» · «Desactivar» y «Archivar» · «Eliminar». El catálogo
  (`accionesDeEstado`) va en ese orden; `repartoDelMenu` reparte las acciones de una tarjeta en `{ principal, fuera,
  grupos }`, sin grupos vacíos, y si una acción no estuviera en ningún grupo la pone en uno propio antes de «Eliminar»
  (nunca se pierde).
- **«Editar»** siempre fuera del `⋯`: principal en los activos; en un desactivado, al lado de «Activar» (que sigue
  siendo la principal); un archivado no la tiene (como antes).
- **Aspecto:** los grupos se separan con una línea fina (`COLORS.border`) y un poco de aire; «Eliminar» va en su grupo,
  en el color negative (el de su confirmación). Mismas letras, mismos rótulos y el `Plegable` de siempre (sin capas ni
  movimiento nuevos). Cada línea mide ahora 44 px de verdad: antes medía 16 px con la zona de toque invisible de
  `toque-44` encima, y las zonas de dos líneas seguidas se pisaban (lo encontró la prueba de MH18). Ninguna acción cambia: mismos ids, mismos permisos, la misma confirmación de
  «Eliminar».

### 16.3 Pruebas

- `scripts/test-optativas-exportacion.mjs` (nueva, en `verificar.sh`): 64 comprobaciones. Qué nombre es una optativa;
  una optativa en cuatro clases sale una vez y sus cuatro clases siguen en su día y hora; varias optativas, una vez cada
  una y en orden; dos actividades con el mismo nombre no se juntan; nada de la semana se pierde (actividades, una caja
  por clase, opciones con su profesor, descansos, título y eje); PNG y PDF del mismo plan (el plan no depende del
  formato; el lienzo pinta cada opción una vez); temporadas (las horas de septiembre y junio), descansos, profesores y
  duraciones; entradas raras. Mutaciones (identidad por texto, sin etiqueta, sin exigir paréntesis, sin leyenda,
  juntar clases repetidas): todas detectadas.
- `scripts/test-estados-horario.mjs`: 162 (nueva sección 6 bis: grupos, orden, «Editar» fuera, «Eliminar» solo y
  destructivo, nada se pierde ni se repite, entradas raras). Se da la vuelta al orden del catálogo (antes: Cambiar
  nombre y fechas, Desactivar, Duplicar…; el archivado, versiones antes que duplicar).
- `scripts/test-mis-horarios-vista.jsx`: 97. Se da la vuelta al orden y a «el rojo, solo al confirmar Eliminar»
  (ahora también en su línea del `⋯`, solo por ser destructiva).
- `test-app-real.mjs`: MH3 da la vuelta a los botones del desactivado (ahora «Activar», «Editar» y el `⋯`) y a «Editar
  en su ⋯»; MH4 da la vuelta a los siete botones del `⋯` del desactivado (ahora seis). Nueva sección MH18: orden y
  grupos, línea entre grupos, «Eliminar» aparte y en otro color, «Editar» fuera (activo y desactivado), a 390 y 320 px
  sin nada que se pise, se corte o desborde, cada acción (Eliminar con su confirmación y Cancelar, Cambiar nombre y
  fechas, Duplicar, Desactivar y Activar, Archivar y Recuperar, Guardar una versión, Versiones anteriores, Editar) y la
  exportación de la semana en el lienzo (cada opción una vez, las cuatro clases). Recorrido parcial desde MH18 hasta el
  final: 87/87.
- Prueba visual con el horario real 1HCS (fuera del repositorio) dejando las tres optativas sin elegir: 33 celdas en su
  sitio; «Optativa A» (OPT4, 4 opciones), «B» (GREC/ECONOMIA) y «C» (MATES CCSS/LLATÍ), cada una una vez debajo.

### 16.4 Limitaciones

- R1: sin probar en el iPhone real ni en Safari.
- Las opciones NO elegidas de una optativa elegida (las notas del bloque) siguen sin salir en la exportación, como antes.
- La pantalla (la Semana de Horario y el borrador) sigue escribiendo el nombre entero de una optativa sin elegir en cada
  clase: el encargo era la exportación.
- La exportación del día no cambia (en un solo día una optativa sale una o dos veces).
- Un nombre escrito a mano con la forma exacta de una optativa («A (X) / B (Y)») se trata como optativa.

## 17. Una pregunta por decisión en la revisión de la importación (2026-12-10, sin commit)

Encargo de Josué del 2026-12-10, con un vídeo de la revisión del horario 1HCS: la misma optativa («Es la mía») y el
mismo profesor («¿«GRACIELA» es tu profesor/a?») se preguntaban en cada sesión de la semana. Sin commit, push, PR,
merge, despliegue, Vercel, Supabase, SQL ni producción, y sin el parche I-6a. Lecturas tomadas, en `docs/03` C-101.

### 17.0 Entorno

«Entorno 1»: `/home/user/JosStyle`, rama `claude/horarios-fase4-constructor` sobre `e5b4c49` (C-100), árbol limpio y
local = remota al empezar, sin trabajo concurrente.

### 17.1 Por qué se repetía

- No venía del OCR, de la normalización ni de cómo se crean las actividades: cada celda leída es una fila (una sesión),
  y al añadirlas al borrador las sesiones de una misma asignatura ya van a UNA actividad con un bloque por sesión.
- Venía del modelo de decisiones de la revisión: `elegirOpcion`, `confirmarProfesor` y `quitarProfesor` cambiaban UNA
  fila, y la pantalla pintaba la pregunta en cada fila. Las decisiones de todo el documento (versiones, contexto,
  descansos, título, tema) ya se preguntaban una vez; las de las filas no tenían ninguna agrupación que reutilizar.
- Afectaba a esas dos decisiones (optativa y profesor/responsable). «Corregir», «Está bien» y «No importar» son de
  cada sesión y siguen siéndolo.

### 17.2 Cómo se reconoce que es la misma pregunta

- **Optativa** (`claveDeOpciones`): la celda tiene varias opciones y la fila sigue siendo lo de su celda
  (`sigueLaCelda`: nadie la ha corregido a mano). La clave es la lista de opciones, cada una con su texto, su asignatura
  y sus paréntesis (con su tipo: persona, grupo, nota), sin importar el orden en que venían. Solo se normalizan los
  espacios y la forma Unicode (NFC). Excepción (opción A de Josué, 2026-12-10, §17.7): una palabra fuera de los
  paréntesis que el propio motor ha marcado como escrita de varias formas en el documento (duda `acentos`) se compara
  sin acentos. Otra letra, otra palabra o un profesor distinto siguen siendo otra pregunta.
- **Profesor** (`claveDeProfesor`): la opción de la fila (con la misma firma), el profesor propuesto y el nombre que
  tendría la actividad. ANGLÉS con GRACIELA y ANGLÉS con ROSER son dos preguntas; la misma GRACIELA en LLATÍ, otra.
- `preguntasCompartidas(filas)` agrupa por esas claves: por fila, `[{ tipo, clave, resuelta, principal, ids }]`. Las
  abiertas son lo que falta por contestar; las resueltas, lo ya contestado (para cambiarlo o quitarlo también una vez).
  `principal` es la primera fila en el orden de la pantalla. Una fila descartada no pregunta. Una fila corregida a mano
  pregunta lo suyo, sola.

### 17.3 Qué hace la respuesta

- `elegirOpcion(preparada, id, k)`: la fila pasa a ser esa opción (como antes) y, en cada fila con la misma
  `claveDeOpciones`, se elige la opción con la misma firma (aunque esté en otro lugar de la celda). Cada fila conserva
  su día, sus horas, su franja, sus notas de versión y sus otras dudas: una sesión con una duda suya (la hora, una
  franja doble, los acentos) recibe la respuesta y sigue por revisar por lo suyo.
- `confirmarProfesor` y `quitarProfesor`: lo mismo con `claveDeProfesor`. Cambiar la optativa quita el profesor de la
  anterior en todas las sesiones (como antes en una), y «Quitar» deja todas como venían: ninguna se queda con la
  respuesta vieja.
- Nada junta sesiones: las filas siguen siendo las mismas (mismos ids), y al añadirlas va un bloque por sesión.
  Deshacer en el borrador quita la importación entera, como antes.

### 17.4 La pantalla

- La pregunta (los botones «Es la mía» o «Sí, guardarlo como profesor/a») sale en la fila principal del grupo, con
  «Vale para sus N clases: lunes 08:00–09:00, …». Las demás sesiones dicen «Se elige una sola vez para sus N clases: se
  pregunta en la del lunes 08:00–09:00» (o «Su profesor/a se confirma…»). Contestada, igual: «Es la mía» de otra opción
  o «Quitar» salen en una sola fila, y las demás dicen dónde se cambia. Un grupo de una sola sesión se ve como antes.
- Mismas piezas (`Boton`, textos en `COLORS.textMuted`), sin movimiento nuevo.

### 17.5 Pruebas

- `scripts/test-decisiones-importacion.mjs` (nueva, en `verificar.sh`): 65 comprobaciones. Una sesión, cuatro y cinco:
  una pregunta; tres asignaturas: tres; mismo nombre y otro profesor, otra optativa con el mismo nombre de asignatura,
  otras opciones, otro acento u otro grupo: preguntas aparte; opciones en otro orden: la misma; contestar una vez vale
  para todas y no se vuelve a preguntar; cambiar la optativa o quitar el profesor no deja sesiones a medias; la sesión
  corregida a mano sale del grupo y no se pisa; la que tiene una duda suya sigue por revisar; la descartada no pregunta;
  importación completa: 19 sesiones, 19 bloques en su día y hora, con 10 respuestas (antes, 27); Deshacer y Rehacer enteros;
  entradas raras. Mutaciones: sin ordenar las opciones (14 fallos), sin propagar la opción (21), sin propagar
  confirmar (9) o quitar (3), sin `sigueLaCelda` (5), descartadas que preguntan (2): todas detectadas. En la clave del
  profesor: quitar el texto del profesor (M2) es equivalente y no se puede detectar, porque ese texto ya va en la firma
  de la opción (el único paréntesis de tipo persona), comprobado además con 300 celdas variadas (44 850 pares, 0
  diferencias); cambiar la firma de la opción por la asignatura (M4) NO lo era: juntaba celdas leídas de otra forma
  (paréntesis en otro orden, uno sin cerrar, sin espacio). El código ya las separaba; ahora 7 comprobaciones lo exigen.
- `scripts/test-importacion-horario.mjs`: 542. Se da la vuelta a una comprobación de D-I7: elegir la optativa en una
  sesión añadía 22 bloques (21 listas + esa); ahora 25 (las cuatro sesiones de la misma optativa), cada una en su día
  y su hora.
- `test-app-real.mjs`: nueva sección MH19 (390 px, texto pegado con una optativa en 4 sesiones, ANGLÉS con GRACIELA en
  3 y con ROSER en 1): una fila con «Es la mía» y las otras tres diciendo dónde; una pregunta de profesor para
  GRACIELA y otra para ROSER; elegir una vez → las cuatro con GREC y sus notas; confirmar GRACIELA una vez → las tres;
  ROSER sigue con la suya; con 4 respuestas, ninguna pregunta y «Añadir 8 al borrador»; nada escrito; ni un error.
  Recorrido parcial MH19: 60/60; MH15 (importación) sin cambios: 322/322.

### 17.6 Limitaciones

- R1: sin probar en el iPhone real ni con la foto real (el texto pegado y el motor usan la misma estructura de celdas).
- Una diferencia de lectura del OCR que no sea un acento marcado por el motor (una letra, una palabra) hace dos
  preguntas donde Josué vería una: se ha preferido preguntar de más a dar por igual lo que no se sabe si lo es.
- Las decisiones de cada sesión («Corregir», «Está bien», «No importar», una hora dudosa) siguen siendo de cada sesión.

### 17.7 El horario real 1HCS en la pantalla, y la opción A (variantes de acentos)

- **Reproducción real:** la pantalla de importación (`ImportarHorarioView`) montada en Chromium a 390 px, la foto real
  subida por su `<input type=file>` y leída con el OCR del navegador (33 sesiones), y cada pregunta contestada con un
  toque. El arnés y los resultados viven fuera del repositorio, con la foto (`scratchpad/c101ui/`). Nada se escribe, ni
  una petición fuera de la app (salvo la de las fuentes, bloqueada), ni un error.
- **Por qué el vídeo repetía:** se grabó con la Preview de `e5b4c49` (C-100), sin C-101. Con ese código, la misma foto
  da 12 sesiones con «Es la mía» (las 12 «Por revisar» del vídeo) y 33 «Sí, guardarlo como profesor/a».
- **Lo que quedaba con C-101:** OPT4 (FRANCÉS / INFORMÁTICA / TECNO.INDUSTR / LITERAT.UNIV, cuatro sesiones) salía dos
  veces: el OCR lee «INFORMÀTICA» el lunes y «INFORMÁTICA» las otras tres, y la clave contaba otro acento como otra
  pregunta.
- **Opción A (Josué, 2026-12-10):** las palabras que el motor ya marca como escritas de varias formas en el documento
  (`formas` de la fila, la misma duda `acentos`, que ahora `prepararImportacion` conserva) se comparan sin acentos al
  construir las claves, solo fuera de los paréntesis. No se corrige ni normaliza el texto: cada sesión conserva el suyo
  (el lunes, «INFORMÀTICA (DAVID)» si se elige esa opción) y su único aviso «Revisa el nombre», y sigue por revisar
  hasta que se mire. La respuesta se aplica a las cuatro, y la del profesor de esa opción también.
- **Resultado en la pantalla con la foto real:**

  | | `e5b4c49` (vídeo) | C-101 | C-101 + opción A |
  |---|---|---|---|
  | Sesiones con «Es la mía» al leer | 12 | 4 | 3 |
  | Toques para las optativas | 12 | 4 | 3 |
  | Toques para los profesores | 33 | 11 | 11 |
  | Sesiones al final | 33 | 33 | 33 |

  OPT4: una pregunta en la sesión del lunes y «se pregunta en la del lunes 08:00–08:55» en las otras tres; cada una con
  un aviso «Revisa el nombre» antes y después de contestar.
- **Pruebas** (`test-decisiones-importacion.mjs`, sección 2 bis, 88 en total): OPT4 con sus textos reales (una
  pregunta; INFORMÁTICA elegida vale para las cuatro y cada una conserva su texto, su aviso y «por revisar»; FRANCÉS,
  con las notas de cada una; su profesor una vez; «Quitar»); aparte, otra letra («INFORMATIKA»), una de menos, otra
  asignatura, una palabra de más, un profesor con otro acento (dentro del paréntesis), una fila sin la marca del motor y
  una con la marca de OTRA palabra. Se da la vuelta a «un acento distinto es otra pregunta» (ahora: la misma, si el
  motor lo marcó). Mutaciones: sin agrupar acentos (13 fallos), sin exigir la marca (2), propagar sin las formas (8),
  el profesor sin ellas (4), perder las formas al preparar (13): detectadas. Comparar sin acentos también dentro de
  los paréntesis no cambia nada (equivalente: la firma guarda además cada paréntesis exacto).


## 18. Asignaturas y profesores agrupados en la revisión de la importación (C-102, 2026-12-10, sin commit)

Encargo de Josué del 2026-12-10 («Rediseño de la importación de horarios — agrupación automática de asignaturas y
profesores»): que la importación deje de hacer preguntas repetitivas porque reconoce las asignaturas, agrupa sus
sesiones y sus profesores y solo pregunta lo que no puede resolver con seguridad. Sin commit, push, PR, merge,
despliegue, Vercel, Supabase, SQL ni producción. Lecturas tomadas, en `docs/03` C-102.

### 18.0 Entorno

«Entorno 1»: `/home/user/JosStyle`, rama `claude/horarios-fase4-constructor` sobre `46a2d8f` (C-101, 3.167.0), árbol
limpio y local = remota al empezar.

### 18.1 El problema y sus causas (auditoría con el horario real 1HCS, la pantalla real en Chromium a 390 px)

Toques necesarios para dejar las 33 sesiones listas, contando todo:

| | contexto | versiones | optativas | profesor | «Está bien» | total |
|---|---|---|---|---|---|---|
| `e5b4c49` (el del vídeo) | 1 | 1 | 12 | 33 | 4 | **51** |
| `46a2d8f` (C-101) | 1 | 1 | 3 | 11 | 4 | **20** |

Causas, en el código:
1. **No existía la asignatura en la revisión.** Toda decisión colgaba de las filas (sesiones). C-101 juntó las filas con
   una celda IDÉNTICA, pero «ANGLÉS (GRACIELA)» y «HISTÒRIA (BORJA)» seguían siendo una pregunta de profesor cada una
   (11 en el 1HCS): una por asignatura, sin necesidad.
2. **La duda de los acentos no se volvía a calcular.** El OPT4 trae «INFORMÀTICA» e «INFORMÁTICA»; elegida FRANCÉS, las 4
   sesiones seguían con «Revisa el nombre» aunque su nombre ya no tenía esa palabra: 4 «Está bien» espurios.
3. **Un segundo profesor se perdía sin avisar.** `conExtrasDeFila` solo ponía el profesor si la actividad no tenía; dos
   sesiones de ANGLÉS con GRACIELA y ROSER iban a la misma actividad y ROSER desaparecía.
4. **Una variante de acentos creaba dos actividades** (`buscarActividad` distingue acentos): INFORMÀTICA ×2 e
   INFORMÁTICA ×2 → dos asignaturas.
5. **Ninguna abreviatura se reconocía** («MATEMAT.» y «MATEMÀTIQUES»: dos asignaturas).

### 18.2 El modelo: sesión y asignatura, sin una segunda fuente de verdad

- **Sesión** = cada fila de la importación (lo de siempre: día, horas, franja, texto leído en `celda.original`, notas,
  sus dudas). No se fusiona ni se borra ninguna.
- **Asignatura** = el grupo DERIVADO de las sesiones que nombran lo mismo (`asignaturasDeImportacion`). No se guarda:
  se calcula. Identidad estable dentro de la importación: `asig:<clave>`, la clave de comparación de su nombre SIN el
  profesor (espacios normalizados, minúsculas, y sin acentos solo en las palabras que el motor marcó como escritas de
  varias formas, C-101 opción A). En el horario guardado la asignatura ya es la actividad (y Estudios se enlaza por
  `asignaturaId`): nada nuevo se guarda.
- **Lo que se decide** vive en las sesiones (`persona`, `personaPropia`, `sinProfesor`, `ortografia`, `nombreRevisado`)
  y, para la agrupación, en la importación (`separadas`, `nombres`). Todo en memoria (D-I3, C-84).
- **Texto original y texto de comparación** separados: `comparable`/`claveDeTexto` solo comparan; lo que se ve y se
  importa es el texto de la sesión, que solo cambia por una decisión de Josué.

### 18.3 Agrupar asignaturas: criterios y confianza

| Señal | Se agrupa | Por qué |
|---|---|---|
| Mismo nombre, otras mayúsculas o espacios | sí | no cambia el significado |
| Variante de acentos que el motor marcó (`formas`) | sí, y se pregunta su ortografía UNA vez | C-101 opción A; no se elige por mayoría |
| Abreviatura clara: palabra con punto, ≥ 4 letras, que empieza como la de UNA sola asignatura, resto igual | sí, se enseña y se puede «Separar» | MATEMAT. → MATEMÀTIQUES |
| Abreviatura con dos candidatas, o de menos de 4 letras | no | no se adivina |
| Otro grupo entre paréntesis («MATES (G1)» / «(G2)») | no | un grupo no es la asignatura, pero no se sabe si es la misma clase |
| Nombres parecidos («BIOLOGIA» / «BIOLOGIA I») | no | puede ser otra asignatura |
| Mismo profesor | nunca | el profesor solo es una señal de la tarjeta |
| Optativa sin elegir | todavía no es ninguna asignatura | se elige antes |

### 18.4 Profesores

- **Una sola confirmación para todo el documento** («Guardar como profesor/a», `guardarProfesores`): en cada asignatura
  con UN profesor reconocido, sus sesiones lo guardan. D-I8 b se respeta: nada se guarda sin su toque, y no guardarlo
  no bloquea (la sesión conserva su paréntesis).
- **El profesor que solo aparece en una sesión** es el de la asignatura (la actividad tiene un `persona`): no se
  pregunta por sesión.
- **Contradicción** (DAVID ×3, CARLOS ×1): UNA incidencia por asignatura, con «X en todas» o «Cada clase con el suyo»
  (`resolverProfesores`). Con «cada», el de la mayoría es el de la asignatura y los demás son excepciones de su sesión.
- **Excepciones**: van a las notas de ESA clase al importar («Profesor/a: CARLOS»). Antes se perdían (causa 3).
- **Editar después**: el profesor de la asignatura (`cambiarProfesorDeAsignatura`: todas sus sesiones MENOS las
  excepciones, y avisa de cuáles conserva), el de una sesión (`cambiarProfesorDeSesion`, en «Corregir»), «Quitar» (la
  sesión vuelve a su texto con el paréntesis y no se vuelve a proponer).

### 18.5 Optativas y ortografía

Las optativas siguen como en C-101 (una tarjeta por grupo de celdas iguales, «Es la mía», las demás a las notas). La
duda de los acentos se recalcula (`dudasDeFila`): vale solo mientras la palabra marcada siga en el nombre y su
ortografía no esté elegida. Si queda, es UNA pregunta por palabra (`ortografiasPendientes`, `elegirOrtografia`), que vale
para todas sus sesiones (también las de una optativa aún sin elegir) y se reaplica al cambiar de opción. Lo leído se
conserva en el texto original. «Revisa el nombre» sigue saliendo mientras haga falta.

### 18.6 Preguntas: las que se quitan y las que quedan

| Se quita | Por qué |
|---|---|
| Confirmar el profesor por asignatura (11 en el 1HCS) | una confirmación para todo el documento |
| «Está bien» de la duda de acentos que ya no vale (4) | la duda se recalcula |
| «Es la mía» y el profesor en cada fila | las decisiones salen arriba, una tarjeta por asunto |
| Confirmar asignaturas repetidas | se agrupan solas |

| Queda | Por qué |
|---|---|
| Qué horario es y qué significa la otra hora | cambian la interpretación de todo |
| Cada optativa (una por grupo) | solo Josué sabe cuál cursa |
| La ortografía de una palabra con dos formas (una por palabra) | el OCR no sabe cuál es la buena; no se elige por mayoría |
| Guardar los profesores (una) | D-I8 b |
| Profesores contradictorios (una por asignatura) | no se elige por él |
| Lo dudoso de verdad (hora, día, texto poco seguro, coincidencias) | sin cambios |

### 18.7 La pantalla

Elegir el destino → foto → lectura → **resumen** («33 clases · 11 asignaturas · 9 profesores», y listas / por revisar /
sin poder añadir) → lo del documento (sin cambios) → **Por decidir** (solo tarjetas de asunto; «Nada por decidir» si no
queda nada) → **Asignaturas** (cada una con sus clases por día, su profesor, sus excepciones, lo agrupado con
«Separar», «Ya está en Estudios», «Cambiar nombre», «Cambiar profesor/a», «Quitar profesor/a») → **Clases** (los grupos
de siempre: lo leído en el documento, su asignatura, su profesor, sus dudas, «Corregir» con el profesor de esa clase,
«Está bien», «No importar») → «Añadir N al borrador» → el borrador → «Revisar y guardar» (escritor protegido, sin
cambios).

### 18.8 Resultado con el horario real 1HCS

Misma foto, misma pantalla real, en Chromium a 390 px (programa fuera del repositorio, en el scratchpad de la sesión;
la foto y la verdad de referencia no entran en el repositorio):

| | contexto | versiones | optativas | ortografía | profesores | contradicciones | «Está bien» | total |
|---|---|---|---|---|---|---|---|---|
| `e5b4c49` | 1 | 1 | 12 | – | 33 | – | 4 | **51** |
| `46a2d8f` (C-101) | 1 | 1 | 3 | – | 11 | – | 4 | **20** |
| C-102, eligiendo FRANCÉS | 1 | 1 | 3 | 0 | 1 | 0 | 0 | **6** |
| C-102, eligiendo INFORMÁTICA | 1 | 1 | 3 | 1 | 1 | 0 | 0 | **7** |

- 33 sesiones detectadas, 33 listas, «Añadir 33 al borrador»; al añadir, 33 clases y 11 actividades en el borrador.
- 11 asignaturas, 9 profesores. Comparadas con la verdad de referencia celda a celda (asignatura, día, horas y
  profesor): **33 de 33**. Sesiones perdidas, duplicadas o mal agrupadas: 0.
- Las 12 sesiones de optativa llevan las otras opciones en sus notas, tal como venían.
- Ni un error en la consola; la única petición fuera es la de las fuentes de la hoja de estilos (el programa de prueba
  la corta); el OCR, local.

### 18.9 Pruebas

- `scripts/test-asignaturas-importacion.mjs` (nueva, 97, en `verificar.sh`): casos A (asignatura repetida: 1, 4
  sesiones, 0 preguntas), B (profesor repetido y profesor en una sola sesión: 1 decisión), C (corregir el de la
  asignatura conserva y avisa la excepción; la excepción va a las notas), D (contradicción: 1 incidencia; «cada» y
  «X en todas»), E (variantes de acentos, solo mayúsculas, abreviatura y «Separar»), F (optativas, OPT4 real con la duda
  que desaparece y la ortografía que se conserva al cambiar), G (lo distinto no se junta: mismo profesor, parecidos,
  grupos, abreviaturas ambiguas o cortas), H (renombrar), I (importación completa: en memoria, un paso, sin pérdidas,
  sin duplicados, D-I5 sin cambios), antes y después, y casos raros.
- Mutaciones del motor nuevo (10): dudas sin recalcular, clave sin las formas, abreviatura de 3 letras, guardar con
  contradicción, sin nota de excepción, pisar excepciones, abreviatura ambigua, agrupar por profesor, sin profesor de la
  asignatura, ortografía no reaplicada: **todas detectadas**.
- Regresión: C-101 (`test-decisiones-importacion`, 88/88, sin cambios) y D-I1…D-I11 (`test-importacion-horario`,
  542/542, sin cambios).
- Recorrido en Chromium (`test-app-real`, MH19 dado la vuelta): ninguna fila pregunta por su cuenta; «Por decidir (2)»
  (la optativa y la incidencia de ANGLÉS); 3 toques para dejarlo todo (12 antes de C-101, 4 con C-101); «Añadir 8»;
  cambiar el profesor de la asignatura conserva y avisa la excepción; renombrar; nada escrito; ni un error.
- MH15 (foto catalana y documento) dado la vuelta: «Es la mía» en la tarjeta de la optativa, el profesor propuesto en
  «Por decidir» y guardado con «Guardar como profesor/a», «Quitar» y volver a ponerlo desde la tarjeta de la asignatura,
  y «Responsable reconocido» en un trabajo (333/333 en la pasada parcial).

### 18.10 Limitaciones

- La agrupación es por texto: dos asignaturas distintas con el MISMO nombre en el documento serían una (no hay otra
  señal fiable); se separan corrigiendo el nombre de una sesión.
- Grupos entre paréntesis («(G1)»): no se agrupan; el nombre de la actividad conserva el grupo.
- Abreviaturas: solo las de una palabra con punto; «TECNO.INDUSTR» (dos palabras pegadas) no se reconoce.
- Una asignatura con varios profesores guarda uno en la actividad (el modelo tiene un `persona`); los demás, en las
  notas de su clase.
- Cambiar la relación sesión↔asignatura es «Corregir» el nombre de la sesión (o «Separar» una abreviatura): no hay
  arrastrar una sesión a otra asignatura.
- Sin probar en el iPhone ni en una Preview; el aspecto se ha comprobado en Chromium a 390 px.

### 18.11 Compatibilidad

Nada cambia en el modelo guardado (`VERSION_HORARIO` en 1, sin campos nuevos en actividades ni bloques): los campos
nuevos son de la importación en memoria. La exportación y la vista del horario no se tocan. Las funciones de C-101
(`confirmarProfesor`, `quitarProfesor`, `preguntasCompartidas`…) siguen y sus pruebas, intactas.

### 18.12 Estudios (pendiente, no implementado)

Cada asignatura tiene una identidad propia (`asig:<clave>`) separada de sus sesiones, y la tarjeta dice si ya existe en
Estudios con ese nombre (`enEstudios`, `buscarAsignaturaDelCatalogo`): al importar, el editor ya la enlaza por
`asignaturaId` y no la duplica. Queda para cuando Josué lo pida: enlazar con una asignatura de Estudios de OTRO nombre,
elegir el enlace desde la tarjeta, y cambiarlo después.
