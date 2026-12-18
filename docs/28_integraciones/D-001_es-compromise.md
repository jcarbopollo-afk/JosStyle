# D-001 · es-compromise

> ENTORNO 3 — IMPLEMENTADOR DE PROYECTOS · 2026-12-18 · origen: investigación propia del Entorno 3
> (`docs/27` §6), la única candidata que quedó «a probar».

| | |
|---|---|
| **Proyecto y repositorio original** | `es-compromise` 0.4.0 (npm) · github.com/nlp-compromise/es-compromise · la versión en español de `compromise` |
| **Funcionalidad que aporta** | Etiquetado gramatical por reglas en español: raíz de los verbos (también con pronombres pegados), conjugación, números |
| **¿Ya existe en JosStyle?** | **Sí, para lo que se necesitaría.** El Asistente de Horarios (`src/lib/asistenteComprension.js`, rama `claude/horarios-fase4-constructor`, C-112) reconoce los verbos de orden por lema (~50 lemas, 12 marcos), con pronombres pegados y erratas. Los chatbots de la Fase 2 tienen su propio léxico (`motorConversacion.js`). |
| **Estado de mantenimiento** | Última versión 29/11/2026; existe desde 2022; **un solo mantenedor**; ~700 descargas/semana |
| **Licencia** | MIT (archivo LICENSE leído). Uso comercial permitido conservando el aviso |
| **Seguridad y riesgos** | 0 avisos en deps.dev. En el build publicado: 0 `fetch`, `XMLHttpRequest`, `WebSocket`, `eval`, `new Function`, `localStorage`; 2 lecturas de `process.env` (no revisadas). Sin scripts `install`/`postinstall`. ⚠️ Declara `rollup-plugin-filesize-check` como dependencia de **ejecución** (arrastra `rollup` al instalar: más superficie en `node_modules`, no en el bundle). |
| **Compatibilidad con JosStyle** | ESM, funciona en el navegador. **126 KB min+gzip** (medido con esbuild). Sin IA generativa (DA-09 sin problema) |
| **Archivos y módulos afectados** | Ninguno (no se integra). Si se hiciera: `asistenteComprension.js` y su batería, en la rama de Horarios |
| **Dependencias nuevas** | es-compromise + compromise + efrt + suffix-thumb + (rollup por el defecto citado) |
| **Trabajo de adaptación** | Seguiría haciendo falta asignar cada raíz a su marco (QUITAR, MOVER…): el mismo trabajo que añadir un lema al léxico propio |
| **Pruebas necesarias** | Comparación con la batería del Asistente (hecha, abajo) |
| **Clase** | **NO RECOMENDADO** |
| **Recomendación final** | No integrarlo. No mejora el léxico propio en las frases reales, falla en los imperativos de vosotros y añade 126 KB. Lo que sí aporta es **una lista de verbos que faltan en el léxico propio** (abajo), que Entorno 1 puede añadir como lemas en una línea cada uno. |

## Pruebas realizadas (copia aislada en el scratchpad; nada se tocó en ninguna rama)

**1. Contra la batería `scripts/test-asistente-comprension.mjs`** (198 frases distintas de los grupos
de desarrollo, reservadas y ciegas; 1260 palabras):

| | Resultado |
|---|---|
| Verbos que reconocen los dos | 115 |
| Verbos que el Asistente ve y es-compromise no | 3 |
| Verbos de orden que es-compromise ve y el Asistente no | **0** (el único caso era una línea de comentario) |
| Nombres de asignatura tomados por verbo | 0 en la batería; en una prueba aparte, «mates» → *matar* |

**2. Formas poco habituales (21):**

| Forma | Asistente | es-compromise | Lectura |
|---|---|---|---|
| quité, quitó, sácala, muévela, pásamela, cámbiasela, añádemelo, apúntamelo, suprímela, ponme | ✔ | ✔ | empate |
| pusiste, puse, movió | — | ✔ | tiempos pasados: no son órdenes |
| sacadla, quitadla, borradla, metedla | ✔ | ✖ (*sacad*, *quitad*…) | el Asistente gana |
| reprograma, aplaza | — | ✔ | **verbos que faltan en el léxico** |
| reagenda, posponla | — | — | **faltan en los dos** |

## Hallazgo para Entorno 1 (no aplicado: es su rama y su decisión)

El léxico del Asistente no tiene **reprogramar, aplazar, posponer ni reagendar**. Con su diseño
(`LEMAS` en `asistenteComprension.js`) son cuatro líneas, por ejemplo `['MOVER', 'reprogram', 'ar']`,
`['MOVER', 'aplaz|aplac', 'ar']`, `['MOVER', 'pospon|pospong', 'er']` y `['MOVER', 'reagend', 'ar']`,
más sus frases en la batería. (El marco exacto lo decide quien lleva el Asistente: «aplazar» puede
ser mover o retrasar.)

## Lo que no se ha podido comprobar

- Las dos lecturas de `process.env` del build (probablemente la detección de entorno de compromise).
- El comportamiento de es-compromise con el dictado real de iOS.
- Rendimiento en el iPhone (R1).
