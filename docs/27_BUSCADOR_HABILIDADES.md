# 27 · Buscador de habilidades (Entorno 3)

> **ENTORNO 3 — BUSCADOR DE HABILIDADES.** Documento propio del Entorno 3. Lo mantiene él y lo lee
> Entorno 1 antes de decidir si se incorpora algo de fuera. Empezado el **2026-12-18**.

## 0. Los tres entornos

🔀 **Actualizado el mismo 2026-12-18:** el reparto vigente está en
[`28_INTEGRACION_PROYECTOS.md`](28_INTEGRACION_PROYECTOS.md) §0 — **Entorno 2 investiga** y **Entorno 3
implementa** (audita e integra). Este buscador lo construyó el Entorno 3 cuando era el «buscador de
habilidades», y queda como **herramienta compartida**: la puede usar el investigador para descubrir y
el implementador para contrastar los datos de un informe. Lo que sigue igual: cada entorno se
identifica en la primera línea de cada sesión, ninguno integra código externo en `main` ni despliega
sin autorización, y nada de Josué sale hacia un servicio externo.

## 1. Estado real (2026-12-18)

- **Antes de hoy no existía nada**: ni código, ni documentación, ni rama del buscador. El 🔍 de la
  aplicación (`src/lib/indiceBusqueda.js`) es otra cosa: busca pantallas de JosStyle, no soluciones.
- **Hoy existe** una herramienta de desarrollo que funciona de extremo a extremo, con pruebas, y una
  primera investigación real cerrada (§6).
- La primera versión está en el commit `60ce1ac` de la rama `claude/fervent-johnson-yy5u65`.
- 🌐 **Ampliado el mismo día a BUSCADOR UNIVERSAL** (§10): además de librerías, busca **skills**
  (skills.sh, el directorio de Vercel), **servidores MCP** (registro oficial) y **plugins de Claude
  Code** (directorio oficial de Anthropic), con un motor común y **dos modos de uso**: la línea de
  órdenes para Claude Code (`--json`) y una interfaz visual local (`servidor.mjs`).

## 2. Qué es y qué no es

Es una **herramienta de desarrollo** para los entornos de Claude, no una pantalla de la aplicación:

- vive en `herramientas/buscador-habilidades/`, **fuera de `src/`**: Vite no la empaqueta, ninguna
  vista la importa y `verificar.sh` no la recorre;
- no usa IA generativa ni claves. (DA-09 rige la aplicación, no las herramientas de desarrollo, pero
  no hace falta: la comprensión es un vocabulario determinista y el juicio lo pone el entorno que la
  usa, leyendo las fichas);
- no decide: **ordena y explica**. La recomendación es un veredicto escrito por un entorno, con su
  motivo, que puede corregir otro.

## 3. Arquitectura

```
herramientas/buscador-habilidades/
├── nucleo.mjs     funciones puras: entender la necesidad, licencias, señales, evaluación,
│                  relevancia, fusión npm+GitHub, registro e informe (sin red ni disco)
├── fuentes.mjs    APIs públicas sin clave, con caché de 24 h en .cache/ (ignorada por git)
├── buscar.mjs     línea de órdenes
├── test.mjs       82 comprobaciones sin red (node herramientas/buscador-habilidades/test.mjs)
├── registro.json  la MEMORIA: soluciones investigadas, veredictos e investigaciones
└── informes/      un informe en Markdown por investigación guardada
```

Flujo de una búsqueda:

1. **Entender** la necesidad en español → conceptos (qué hace la pieza) y calificadores (idioma,
   navegador, sin conexión) con `VOCABULARIO`. Una entrada nueva va al vocabulario, nunca a un `if`.
2. **Mirar el registro** antes de salir a la red (`buscarEnRegistro`): lo ya investigado se enseña
   primero, con su veredicto.
3. **Buscar** con como mucho tres consultas cortas en npm y GitHub (el cupo de GitHub sin clave es
   de 10 por minuto). Un calificador solo («browser offline») no es una consulta.
4. **Fusionar** el mismo proyecto visto en npm y en GitHub (por repositorio) y **descartar** lo que no
   trata de ningún concepto (relevancia 0).
5. **Enriquecer** con la ficha de npm, descargas y deps.dev (estrellas, licencia del repositorio,
   OpenSSF Scorecard, avisos de seguridad, fechas de la primera y la última versión).
6. **Evaluar** seis criterios de 0 a 10, **cada uno con su motivo**: adopción, actividad, madurez,
   seguridad, licencia y compatibilidad. Sin datos es `null`, nunca 0. Una licencia incompatible
   **bloquea** por muchas estrellas que tenga.
7. **Ordenar** por calidad × relevancia (`ordenFinal`) e **informar** en Markdown.
8. **Guardar** (`--guardar`) en el registro sin pisar veredictos ya puestos.

### 3.1 Licencias: tres preguntas distintas

`clasificarLicencia` contesta por separado **¿es código abierto?** y **¿permite uso comercial en una
PWA cerrada?** (gratis no implica ninguna de las dos):

| Clase | Ejemplos | Código abierto | Uso comercial |
|---|---|---|---|
| permisiva | MIT, ISC, BSD, Apache-2.0 | sí | **sí** (conservar el aviso) |
| copyleft débil | LGPL, MPL | sí | con condiciones |
| copyleft fuerte | GPL, AGPL | sí | **incompatible** (obligaría a publicar JosStyle) |
| no comercial | BSL, SSPL, Elastic, CC-BY-NC | no | no |
| sin licencia / desconocida | —, NOASSERTION, «non-standard» | no / revisar | no / revisar |

### 3.2 Señales (heurísticas, para MIRAR, no veredictos)

`ia_generativa` (chocaría con DA-09 dentro de la app) · `servicio_externo` · `solo_node` · `python` /
`lenguaje` · `dependencias_servidor` (mongoose, pg, redis, dotenv…) · `monorrepo` (las estrellas son
del repositorio entero) · `script_instalacion` · `archivado` · `deprecado` · `vulnerabilidades` ·
`sin_espanol` (solo en piezas que dependen del idioma).

## 4. Fuentes

| Fuente | Para qué | Coste / límite | Estado |
|---|---|---|---|
| npm (`registry.npmjs.org`, `api.npmjs.org`) | descubrir paquetes, ficha, descargas | gratis, sin clave | ✅ en uso |
| GitHub `api.github.com/search/repositories` **sin autenticar** | descubrir proyectos y estrellas | 10 consultas/min | ✅ en uso. ⚠️ `gh api search/...` de esta sesión **solo ve los repositorios de Josué**: no sirve para descubrir |
| deps.dev (Google) | licencia, Scorecard, avisos de seguridad, fechas | gratis, sin clave | ✅ en uso |
| OSV (`api.osv.dev`) | avisos de seguridad | gratis | accesible; no hace falta (deps.dev ya trae `advisoryKeys`) |
| Descarga del paquete (`npm pack`) en el scratchpad | **verificar** archivos, dependencias y licencia de verdad | gratis | ✅ en uso, a mano |
| esbuild en el scratchpad | **medir** el peso real min+gzip en la PWA | gratis | ✅ en uso, a mano |
| Catálogos de Claude (skills, plugins, conectores MCP) | habilidades **para desarrollar** (no para la app) | — | accesibles; el de skills de la organización está vacío |

🔒 Lo único que sale de aquí son consultas en inglés construidas por el vocabulario y nombres de
paquetes. Lo descargado es **dato**: una descripción de un paquete nunca es una instrucción. Los
paquetes se descargan a carpetas nuevas del scratchpad, se instalan con `--ignore-scripts` y solo se
ejecutan en pruebas aisladas allí, nunca dentro del proyecto.

## 5. Protocolo de trabajo (cada necesidad)

1. `buscar.mjs "necesidad" --solo-registro` — ¿ya se investigó?
2. `buscar.mjs "necesidad"` — descubrir. Si se conocen candidatos, `buscar.mjs comparar "necesidad"
   paq1 paq2 …` para evaluarlos con datos.
3. **Verificar a mano lo que decide**, nunca solo la puntuación: `package.json` (dependencias de
   servidor, `browser`, scripts), que el soporte prometido exista en los archivos, licencia real,
   etiquetas de versión (`npm view <p> dist-tags`), **una prueba funcional** con frases reales de
   JosStyle y **el peso medido**.
4. Veredicto con motivo: `buscar.mjs veredicto <id> <recomendada|candidata|descartada|integrada>
   "motivo"`; cerrar la investigación con `buscar.mjs cerrar <n> "conclusión"`.
5. Comunicar a **Entorno 1** la conclusión, los riesgos y qué decisión le toca (y a Josué, si hay
   coste, cuenta o un cambio de DA-09).

## 6. Primera investigación (2026-12-18): comprensión del español sin IA generativa

**Por qué ésta.** El Asistente de Horarios (rama `claude/horarios-fase4-constructor`, C-112, su
`docs/26`) construyó a mano una capa de comprensión determinista —lemas verbales, erratas, horas— y
descartó un «modelo estadístico» y una API de IA. Y los chatbots de la Fase 2 hacen lo mismo con su
léxico. La pregunta útil: **¿hay piezas maduras, locales y sin IA generativa que hagan parte de eso
mejor?** Los cuatro informes están en `herramientas/buscador-habilidades/informes/`.

| Necesidad | Conclusión | Medido / probado |
|---|---|---|
| NLU de intenciones en español | **Nada mejora la capa propia.** nlp.js tiene español de verdad, pero su `latest` en npm es **5.0.0-alpha.5 (ene 2025)** y la última estable, 4.27.0, es de **may 2023**; es un clasificador entrenado (sin corpus de Josué) y su lematizador no trata tildes ni pronombres pegados. compromise y wink-nlp son solo de inglés. `natural` **depende de mongoose, pg, redis y dotenv**. | nlp.js NLU + español: 62 KB gzip |
| Raíz de los verbos | **es-compromise, candidata a probar**: «quítamela» → *quitar*, «muéveme» → *mover*. Pero confundió «mates» con *matar*, pesa 126 KB gzip, tiene ~700 descargas/semana y un solo mantenedor, y declara un plugin de rollup como dependencia de ejecución. | probado con 5 frases |
| Erratas (Damerau-Levenshtein) | **No compensa una dependencia**: son ~30 líneas y el Asistente ya las tiene. | — |
| Fechas y horas en español | **chrono-node no basta**: acierta «mañana a las 17:30» y «jueves a las 10», falla «nueve y media», «pasado mañana», «de 8 a 9» y «tres menos cuarto». | 15 KB gzip; 6 frases |
| Búsqueda tolerante a erratas | Si algún día se decide tocar el buscador: **Fuse.js** (general, 9,5 KB) o **MiniSearch** (textos largos, 5,9 KB); **uFuzzy** (4,2 KB) para listas cortas. | pesos medidos |

⚠️ El 🔍 de la app y los 12 `AIPanel` **no se cambian sin decisión aparte** (DA-09, CX-05): esto es
información para cuando se decida, no una propuesta de cambiarlos ya.

**Para Entorno 1:** la única pieza que merece una prueba de verdad es **es-compromise** como ayuda a
la capa léxica del Asistente (raíces verbales), pasándola por la batería `test-asistente-comprension`
de su rama y midiendo si sus errores (nombres de asignatura tomados por verbos) se pueden acotar. Si
no mejora la batería, se descarta. La otra vía de fondo —**transformers.js** con embeddings
multilingües locales, sin API— no es IA generativa, pero pesa decenas de MB y no es determinista: es
decisión de Josué.

## 7. Lo que la propia herramienta aprendió (fallos cazados al usarla)

1. **Sin relevancia, la calidad manda**: salían un conversor a PDF y un proveedor de Postgres en una
   búsqueda de «búsqueda difusa». → criterio de relevancia por conceptos.
2. **Un subpaquete de monorrepo hereda las estrellas** del repositorio entero (`@medusajs/…` con
   37 000). → señal `monorrepo`, y la adopción se mide por descargas.
3. **Con solo relevancia, ganaba un repositorio con 0 estrellas.** → orden por calidad × relevancia.
4. **«Sin español» saltaba en librerías que no dependen del idioma** (Levenshtein). → solo en piezas
   de lenguaje.
5. **`natural` salía primera con 9/10 y depende de bases de datos.** Lo destapó la verificación a mano,
   no la puntuación. → señal `dependencias_servidor`. **Por eso el paso 3 del protocolo no se salta.**
6. GitHub decía «licencia no estándar» de Orama y npm, Apache-2.0: la herramienta no la dio por buena.

## 8. Riesgos encontrados

- **Técnicos:** abandono (nlp.js estable sin versión desde 2023), dependencias de servidor ocultas,
  peso en la PWA (es-compromise 126 KB gzip; transformers.js, decenas de MB), resultados no
  deterministas (modelos), heurísticas con falsos positivos y negativos.
- **Económicos:** ninguno en lo investigado (todo gratis y sin servicio). Cualquier API de pago o con
  cuenta se para y se pregunta a Josué.
- **Legales:** licencias GPL/AGPL (bloqueadas), «no estándar» o ausentes (a revisar), y licencias de
  **modelos** distintas de la del código (p. ej. BETO usa CC-BY-4.0: exige atribución).
- **De método:** la búsqueda de GitHub sin clave es limitada (10/min) y npm ordena por popularidad: un
  proyecto bueno y poco conocido puede no salir. Por eso existe `comparar`.

## 9. Pendiente y próximos pasos

| Prioridad | Paso | Necesita |
|---|---|---|
| 1 | ✅ Hecho: es-compromise probada contra la batería del Asistente → **NO RECOMENDADO** ([D-001](28_integraciones/D-001_es-compromise.md)) | — |
| 2 | Comprobación automática de `package.json` en `comparar` (campo `browser`, `exports`, ESM) en vez de a mano | — |
| 3 | Pasar a `buscar.mjs` la prueba de peso (esbuild aislado) como orden `peso` | — |
| 4 | Ampliar `VOCABULARIO` con las necesidades que vayan saliendo (PDF, gráficas, notificaciones, sincronización) | — |
| 5 | Búsqueda **semántica** sobre el registro cuando tenga decenas de fichas (embeddings locales en la herramienta de desarrollo; hoy no compensa) | — |
| 6 | Token de GitHub de solo lectura para subir el cupo de búsqueda | **Josué** (credencial) |
| 7 | ✅ Hecho: buscador universal (skills, MCP, plugins, librerías) con dos modos (§10) | — |
| 8 | Catálogos siguientes de §10.6 (marketplaces comunitarios, `topic:claude-skills`) y filtro por editor | — |

Decisiones abiertas: ninguna bloquea el buscador. Las de §6 son de Entorno 1 y, si tocan DA-09, de
Josué.

## 10. Buscador universal de skills y proyectos (2026-12-18, segunda entrega)

Encargo de Josué: *«construir el BUSCADOR UNIVERSAL DE SKILLS Y PROYECTOS con dos modalidades de
uso»*, reutilizando lo que ya había y sin esperar a Entorno 2. Lo que existe y funciona:

### 10.1 Arquitectura compartida

```
herramientas/buscador-habilidades/
├── nucleo.mjs       (ya existía) texto, vocabulario, licencias, evaluación de librerías — puro
├── tipos.mjs        NUEVO · evaluación de skill, mcp y plugin con la MISMA forma — puro
├── fuentes.mjs      (ya existía) npm, GitHub, deps.dev + caché de 24 h (`conCache`, ahora exportada)
├── catalogos.mjs    NUEVO · skills.sh, auditorías, SKILL.md, registro MCP, plugins oficiales
├── motor.mjs        NUEVO · buscarUniversal() → objeto `josstyle.buscador/1` + validarResultado()
├── buscar.mjs       modo Claude Code: Markdown o --json (mismo objeto)
├── servidor.mjs     NUEVO · modo visual: 127.0.0.1, solo GET, /api/buscar, /api/tipos, /api/registro
├── ui/              NUEVO · index.html + app.js, sin dependencias ni nada de fuera
├── claude/SKILL.md  NUEVO · skill propia lista para activar (ver 10.5)
├── test.mjs         82 comprobaciones (núcleo)
└── test-universal.mjs NUEVO · 70 comprobaciones (tipos, catálogos, motor, contrato, servidor, interfaz)
```

**Un solo motor y un solo contrato.** La CLI y la interfaz reciben exactamente el mismo objeto
(`esquema: "josstyle.buscador/1"`): `necesidad`, `tipos`, `entendida`, `previos` (lo ya investigado
en `registro.json`), `porTipo`, `resultados[]` y `avisos[]`. Cada resultado lleva `tipo`, `editor`,
`relevancia`, `orden`, `evaluacion` (criterios 0-10 con motivo, `banderas`, `licencia`, `bloqueado` y
`motivoBloqueo`), `datos` e `instalacion` (orden **manual** con su aviso). `validarResultado` es el
contrato: la interfaz futura puede darlo por hecho, y la prueba demuestra que se pone rojo con un
resultado roto. **Ninguna capa vuelve a puntuar**: si cambia una regla, cambia en el motor.

```bash
# Modo Claude Code
NODE_USE_ENV_PROXY=1 node herramientas/buscador-habilidades/buscar.mjs "base de datos supabase" --tipo skill,mcp --json
NODE_USE_ENV_PROXY=1 node herramientas/buscador-habilidades/buscar.mjs "revisar código y seguridad" --guardar
# Modo visual → http://127.0.0.1:5288
NODE_USE_ENV_PROXY=1 node herramientas/buscador-habilidades/servidor.mjs
# Pruebas (sin red)
node herramientas/buscador-habilidades/test.mjs && node herramientas/buscador-habilidades/test-universal.mjs
```

### 10.2 Catálogos incorporados (comprobados hoy, públicos y sin clave)

| Catálogo | Qué aporta | Cómo se llegó |
|---|---|---|
| **skills.sh** (Vercel) — `GET skills.sh/api/search?q=&limit=` | skills, editor, instalaciones | Es lo que usa la CLI oficial `npx skills find` (paquete `skills` 1.11.0, vercel-labs/skills), **leído en un sandbox sin ejecutarlo**. Se toma por «el buscador del vídeo de Vercel» (ver 10.6). |
| **skills.sh — auditorías** — `GET skills.sh/api/v1/skills/audit/<origen>/<skill>` | Gen Agent Trust Hub, Socket, Snyk, Runlayer, ZeroLeaks: estado, riesgo, categorías | Mismo paquete. Se usa solo la ruta pública de detalle (la otra, `/tele/audit`, es de telemetría). |
| **SKILL.md** — `raw.githubusercontent.com/<origen>/HEAD/<ruta>` | descripción, licencia y el texto que se analiza | La API `repos/` de GitHub da 403 en esta sesión; `raw` sí funciona. Sin licencia en la cabecera, vale la del repositorio (deps.dev). |
| **Registro oficial de MCP** — `registry.modelcontextprotocol.io/v0/servers?search=` | servidores, local (npm/PyPI/OCI) o remoto, si pide secreto, estado y fechas | ⚠️ Busca por subcadena del **nombre** y de una palabra: la relevancia real se decide luego sobre la descripción. |
| **Plugins oficiales de Claude Code** — `anthropics/claude-plugins-official` (`marketplace.json`) | 316 plugins con categoría, autor, origen y commit fijado | `raw.githubusercontent.com`. |
| npm, GitHub, deps.dev | librerías (ya existía) | §4. |

### 10.3 Cómo se evalúa cada tipo (misma forma, criterios propios)

- **Skill.** Adopción = instalaciones. Seguridad = el **peor** riesgo de las auditorías (un CRITICAL de
  un proveedor manda sobre dos «pass»); **un fallo o un riesgo crítico bloquea**, aunque sea de
  Anthropic. Sin auditorías ni SKILL.md: `null` y bandera, nunca «seguro». Señales del texto y de las
  categorías de la auditoría: `ejecuta_comandos`, `red`, `credenciales`, `destructiva`,
  `inyeccion_indirecta`, `exfiltracion`. Procedencia: editor conocido (`EDITORES_CONOCIDOS`, una línea
  por editor) = 9 con el aviso de que no es garantía; desconocido = 4.
- **MCP.** Remoto = `servicio_externo` (lo que Claude le pase sale a un tercero: nunca con datos de
  Josué); pide secreto = `credenciales`; PyPI = Python; OCI = contenedor; retirado = bloqueado.
  Estrellas y Scorecard del repositorio vía deps.dev.
- **Plugin.** Directorio curado y versión fijada a un commit; bandera `paquete_completo` (puede traer
  órdenes, hooks y MCP: revisar cada pieza).
- **Licencias de herramientas.** Una skill, un MCP o un plugin **no entran en la aplicación**: el
  copyleft no contagia a JosStyle y la falta de licencia **no bloquea**, obliga a aclararla
  (`licenciaDeHerramienta`). Lo **no comercial sigue bloqueando**. Para librerías, las reglas de §3.1
  no cambian.
- **Instalación.** Siempre `instalacion.orden` + `aviso`; el buscador **no instala ni ejecuta nada**
  (`npx skills add …`, `/plugin install …`, `claude mcp add …`, `npm install …`, este último con el
  paso obligado por Entorno 1).

### 10.4 Seguridad de la interfaz visual

Solo `127.0.0.1`, solo `GET` (un `POST` da 405), ninguna ruta escribe o instala, sirve solo sus dos
archivos, política de contenido `default-src 'self'`. Las descripciones de los catálogos son texto de
terceros: se pintan con `textContent` (la prueba barre `innerHTML` y parecidos) y solo se enlaza
`http(s)`. Comprobado en Chromium: 20 resultados para «base de datos supabase», cero errores de consola.

### 10.5 Modo Claude Code: la skill propia

`claude/SKILL.md` enseña a un agente a usar el buscador (registro primero, `--json`, leer los
motivos, no instalar). **No está activada**: activarla es copiarla a `.claude/skills/buscador-universal/`,
lo que cambia lo que ven **todas** las sesiones del proyecto, así que lo decide Entorno 1 o Josué.

### 10.6 Cuestiones pendientes (documentadas, no bloquean)

| | Cuestión | Quién |
|---|---|---|
| 1 | **Entorno 2 no ha entregado todavía su investigación.** Se siguió con las fuentes verificables. Cuando llegue, sus candidatos se contrastan con `buscar.mjs comparar` y el diagnóstico de docs/28. | Entorno 2 |
| 2 | **«El buscador del vídeo de Vercel» se ha tomado por skills.sh** (el directorio de skills de Vercel, con su CLI `npx skills`). Si el vídeo era otro, se añade como catálogo nuevo. | Josué (confirmar) |
| 3 | **Glama** (catálogo de MCP) exige clave y una licencia de datos con atribución visible: no se incorpora sin decisión. | Josué |
| 4 | **Smithery**: el proxy de esta sesión no llega (`registry.smithery.ai`). | — (reintentar en otra sesión) |
| 5 | Candidatos para la próxima iteración, públicos: `claudemarketplaces.com/api/marketplaces` (índice comunitario de marketplaces de plugins, no oficial) y GitHub `topic:claude-skills` (sin clave, 10/min). | Entorno 3 |
| 6 | skills.sh no publica fechas: la actividad de una skill queda en `null`. Con acceso a la API de GitHub (token de solo lectura, §9) se podría leer el último commit. | Josué (credencial) |
| 7 | Activar la skill propia de 10.5. | Entorno 1 / Josué |

