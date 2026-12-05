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
