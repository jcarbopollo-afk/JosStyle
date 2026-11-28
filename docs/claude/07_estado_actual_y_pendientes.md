Josué pasó el árbol entero escrito. **«Además» desaparece como categoría** y **Ajustes deja de ser
un módulo dentro de un área para ser la quinta pestaña** (siguen siendo cinco, regla 10):

| Área | Módulos |
|---|---|
| **Bienestar** | Salud física · Sueño · Nutrición · Entrenamiento · Imagen personal |
| **Vida** | Estudios · Productividad · **Mente** · Biblioteca · Diario |
| **Gestión** | **Organización** · Economía · Negocio · Armario · **Progreso** |

**Mente** agrupa Fe, Relación, Bienestar digital y, desde la v3.152.0, **Cumpleaños** (`src/lib/cumpleanos.js`: fecha original guardada, la próxima calculada, recurrencia anual del Calendario, y se apaga con `personalizacion.ocultos` como un módulo). **Organización** agrupa Tareas, Calendario y
Horario. **Progreso** es el «Números» de NAV F1 renombrado. Y **Rachas** deja de ser módulo suelto:
la absorbe Productividad.

🔓 **Y ESO CIERRA LA C-31, que llevaba abierta desde el 2026-09-12.** Él pedía Tareas y Rutinas en
Gestión y Objetivos y Hábitos en Vida, y las cuatro eran mini-apps de Productividad —UNA pantalla
(E3 F23-F29)—, así que repartirlas exigía partir ese lanzador, justo lo que su encargo prohibía. **Lo
resolvió él mismo y con precisión:** *"Tareas debe quedar dentro de Organización, no dentro de
Productividad"*, y Productividad conserva Hábitos, Rachas, Objetivos, Pomodoro, Metas y Rutinas. **No
había que adivinarlo.**

▶️ **Lo que hay que hacer ahora, en este orden:**

🏋️ **FITNESS — LA REORGANIZACIÓN EN OCHO FASES (desde el 2026-11-03).** Antes de tocar Fitness, leer
**`docs/FITNESS_DOCUMENTO_MAESTRO.md`** (estado verificado) y **`docs/15_FITNESS/PLAN_DESARROLLO/`**
(`PLAN_MAESTRO_FITNESS.md`, los ocho prompts con las decisiones D-01 a D-05 incorporadas; y
`SEGUIMIENTO_FASES.md`, el estado de cada fase y el protocolo «sigue»). Rama de trabajo
**`claude/fitness-rediseno`**, creada desde `main`; **Imagen personal va aparte y no se toca** (D-01).
Fases 1 a 6 completadas (sin commit): diseño en **`docs/15_FITNESS/ARQUITECTURA_TECNICA.md`** y, en la
Fase 3, las rutinas cíclicas de 1 a 30 días (`src/lib/rutinasCiclicas.js`, `EditorRutinaView.jsx`), la
biblioteca de plantillas con «en uso» y la guardia de versión. 🚨 **Lo predeterminado vive en el código y se
copia al editarlo o borrarlo, con el mismo id**; «rutina» es el ciclo y «plantilla», el entrenamiento.
Regla de recuperación definitiva (D-02): un entrenamiento perdido caduca al realizarse **dos entrenamientos
posteriores** a su fecha prevista. **Fase 4 completada (sin commit)**: 🚨 **el cumplimiento sale de UN motor,
`src/lib/cumplimientoFitness.js`** (pendientes, caducidad, estados y colores de cada fecha, ventana de 7 días,
recuperación y sus consecuencias); ninguna pantalla calcula un color. 🚨 **Toda sesión nueva pasa por
`prepararSesionNueva`**: una por fecha (solo en el cliente; el SQL del servidor está preparado y sin ejecutar,
PD-03) y clasificada al empezar en `diaDePlan` (prevista, recuperación o libre, con su fecha prevista). «Completar
entrenamiento» (`completarEntrenamiento.js`, D-03): todas las series hechas **sin ningún valor**. La migración M1
(versión 2, `migracionFitnessV2.js`) existe solo en código y pruebas: **no se ha ejecutado contra datos reales**.
PD-01, PD-02 y PD-08 tienen una lectura **provisional** que Josué debe confirmar (C-77). **Fase 5 completada (sin
commit)**: 🚨 **la progresión sale de `progresion.js`, ampliado, nunca de un segundo motor**: modo global en
`preferencias.progresion` (Manual por defecto · Progresivo · Experto, PD-13), interruptor por línea en
`config.progresion` (sin guardar, activado: AJ-20) y comparación **por plantilla + `linea.id` + `exerciseId`** (la sesión
guarda `linea.id` desde esta fase). La propuesta se calcula al empezar (`conPropuestas`) y va en `serie.plan.propuesta`:
🚨 **nunca escribe `hecho`**. 🚨 **Las repeticiones son enteras o de media en media, con UNA regla en
`numerosFitness.js`** (`repeticionValida`, `leerRepeticiones`, `textoReps`): 8,2 se rechaza con su frase, nunca se
redondea, y al cargar se conserva tal cual. Versión 3 (M2, `migracionFitnessV3.js`, solo código y pruebas) para que una
aplicación de la Fase 4 no redondee al guardar. **Fase 6 completada (sin commit)**: 🚨 **la anotación de un ejercicio
es `ejercicio.notas` de la foto de la sesión** (nace vacía); la nota anterior y las antiguas se LEEN de las sesiones
(`anotacionesFitness.js`) con **la misma correspondencia que la progresión** (`ejerciciosDeLineaEnSesiones`); la nota de
la plantilla viaja como `linea.indicacion` y **nunca** se copia a la anotación; `sesion.notas` es la general. **Fase 7
completada (sin commit)**: 🚨 **la disciplina, el calendario y el detalle de un día salen de `disciplinaFitness.js`, que
solo CUENTA los estados de `estadoDeFecha`** (ninguna pantalla calcula un color ni un porcentaje). La fórmula vive en
`FORMULA_CUMPLIMIENTO` (cumplidos ÷ evaluados; el parcial cuenta medio; pendientes, hoy, futuro y sin seguimiento fuera
del denominador; una recuperación cuenta una vez, en su fecha prevista). Periodos con fechas naturales en local
(`rangoDePeriodo`: 7 y 30 días móviles, este mes, mes anterior, elegir fechas). La racha de cumplimiento es **propia de
Fitness y provisional** (PD-06, C-79): no toca la racha global. El historial por plantilla es un **filtro** de la lista
(`plantillaDeSesion`, la regla de la progresión) y la evolución por plantilla una **opción** de
`detalleCompletoDeEjercicio` (`plantilla`), con la tabla serie a serie. **Fase 8 completada (sin commit)** —el
rediseño de Fitness está cerrado en código y pruebas; lo que queda necesita a Josué (PD-03, R1)—: 🚨 **UN SOLO
CALENDARIO**, el de Historial (`CalendarioCumplimiento`, mes o semana): el de Progreso → Resumen se retiró y ahora es un
acceso («Ver el calendario»); cada día dice también qué se entrenó, aunque sea de antes del seguimiento. 🚨 **UNA SOLA
FUENTE DE «QUÉ DÍA CUENTA COMO ENTRENAMIENTO»: `diasDeActividadDeEntrenamiento`** (`disciplinaFitness.js`; suman
completo, recuperado, parcial y descanso respetado; cortan perdido y descanso sacrificado; pendiente y hoy, neutros; PD-06
definitiva). La racha de Fitness sale de ahí y la **global de entrenamiento** de Rachas también:
`proyectarRachasDeEntrenamiento` (`rachasServicio.js`) la proyecta en App.jsx (`rachasVistas`) con la regla interna
`segun_fitness` (`rachas.js`, `toca`/`corta`). 🚨 **La proyección es una vista y nunca se guarda**: las pantallas leen
`rachasVistas` y las escrituras van sobre `rachas`. Sin seguimiento en Fitness, la racha de entrenamiento sigue a mano; con
él, sus marcas a mano se conservan guardadas y no cuentan, y las demás rachas no cambian. 🐛 Y al crear la suite de la
fase pisé `scripts/test-integracion-fitness.mjs` (era de la FIT F36): se restauró de git y la nueva es
`test-integracion-final-fitness.mjs`. **Antes de crear un archivo, buscar el nombre** — otra vez.

🧔 **IMAGEN PERSONAL — EL CICLO POSTERIOR A LA F65 (2026-11-01): B1–B8 APROBADAS Y B9 HECHA; FALTA FUSIONAR EN `main`.** Josué abrió un
ciclo nuevo para reorganizar su navegación: la portada son ahora **seis tarjetas** (Ropa, Cuidado, Pelo, Fragancia, Accesorios y
Funcionamiento) con **Hábitos y rutinas** aparte. **Rama: `claude/imagen-personal-integracion`**, basada en `main` (`ea7bc4a`) y
**sin la PR #2 de chatbots**: la Fase A (`f8b37b3`), B1–B7 con sus correcciones (`4dc6772`), B8 (`e572ab7`) y una actualización
documental; `verificar.sh` en verde (4144 casos de renderizado, 3891 en Chromium) y la vista previa de Vercel aprobada por él. Nada
en `main` ni en producción. La rama anterior, `claude/imagen-personal-fase-a`, se conserva. **Versión 3.161.3**, sin
subir. Referencia: **`docs/16_IMAGEN_PERSONAL_CICLO_POST_F65.md`** (decisiones, rutas, recorridos de la F51, qué está construido y
qué falta) y **`docs/08_ESTILO_DE_HOMBRE_TECNICO.md`** (la técnica, regenerada). 🚨 **La F65 sigue congelada**: ni `docs/09` ni
`cierre.js` se tocan, y ningún otro módulo (Armario, chatbots…) se modifica sin su autorización. Lo siguiente es **fusionar la rama
en `main`**, y lo autoriza él.

🚨 **AHORA MISMO (2026-10-18): CUATRO PROMPTS DE JOSUÉ, EN ORDEN, UNO A UNO, CADA UNO A `main` CON `verificar.sh` EN
VERDE.** Están copiados palabra por palabra en **`docs/14_PROMPTS_2026-10-18.md`** (con su tabla de estado): P1 selección
universal de fotos y archivos · P2 objetivo de agua con jarra animada · P3 estados de IA no disponible · P4 los dos bugs
visuales de móvil (tarjeta de progreso de Inicio y el rectángulo residual). 🔓 **Josué dio permiso expreso para subir a
`main` sin preguntar** (*"no me pidas permiso de nada ejecútalo todo porque tienes permiso"*), y para seguir cuando se
restablezca el límite. Antes de ellos fue a `main` la v3.152.0 (editar exámenes + Cumpleaños). ✅ **P1 hecha (v3.153.0).** ✅ **P2 hecha (v3.154.0)**: el objetivo de agua es `src/lib/aguaNutricion.js` (la propuesta se calcula y no se guarda; el suyo, en `nutricion.objetivoAgua`, manda; ni el objetivo corporal ni las calorías cuentan, C-75) y la jarra, `JarraDeAgua` (`jarra-nivel`, una barra de progreso de pie). ✅ **P3 hecha (v3.155.0)**: 🚨 **un error de la IA se enseña con `estadoDeErrorIA(e, respaldo)` y se registra con `registrarErrorIA`** (`src/lib/disponibilidadIA.js`), nunca `e.message`: «todavía no habilitada» (el servidor contesta `codigo: 'ia_no_habilitada'`) es `<IAProximamente>`, y un fallo de verdad, su frase. Una función de IA nueva hace lo mismo (`test-disponibilidad-ia` la busca). ⚠️ Y un comentario de bloque dentro de un `catch {` rompe los limpiadores de las pruebas: ahí, `//`. ✅ **P4 hecha (v3.156.0) — 🏁 LOS CUATRO PROMPTS DEL 2026-10-18 ESTÁN HECHOS.** ✅ **Y después (v3.157.0)**: fotos sin menú intermedio, **la foto de perfil en Inicio** (`CirculoAvatar`, uno solo en `src/components/avatarPerfil.jsx`, el mismo que Ajustes) y **«+ Añadir» de Inicio como una fila entera** (`BotonAnadir fila`). 🚨 **Un desplegable NUNCA va dentro de un `<button>`** (WebKit mide el botón por su contenido y la fila a `0fr` seguía ocupando su alto: la tarjeta de progreso de Inicio): el botón es la cabecera con `aria-expanded` y lo de dentro, `Plegable`, fuera. 🚨 **Y el anillo de foco global no se pinta en lo que tiene `tabIndex={-1}`** (`App.jsx`): el contenedor de la pantalla recibe el foco por código al navegar y salía con un rectángulo del acento alrededor de toda la pantalla. 🧹 **Y después (v3.158.0, a `main` el 2026-10-19 cuando dijo «súbelo todo»): Fitness → Entrenamiento sin el bloque de calistenia y fútbol** —«Habilidades», «Calistenia y fútbol», las siete tarjetas, los partidos y su IA—. `TrainingView.jsx` y `videoFrames.js` se borraron; **los datos no**: `calistenia`, `futbol` y `calisteniaVideos` siguen en `app_data` (y los vídeos en su bucket), y `calistenia`/`futbol` se siguen cargando porque los leen Inicio, los hubs, Estadísticas, Predicciones, la IA y la papelera. 🚨 **Una colección que ya no se crea ni se borra pero puede estar en la papelera va a `SOLO_PARA_RESTAURAR`** (`papelera.js`, con su motivo), y `auditar-modulos` exige que nadie la cree y que `App.jsx` la sepa restaurar; un evento de sonido que se queda sin emisor va a `SIN_EMISOR_TODAVIA` (`TRAINING_COMPLETED`). 🔧 **Y después (v3.159.0, Fase 1B de los asistentes, sin commit ni push por orden de Josué): datos y métricas que decían cosas falsas** (CX-09, CX-11, CX-12, CX-14, CX-15; `docs/15_asistentes/DECISIONES.md`, DA-10). 🚨 **Fuera de Fitness, «qué entrenamiento cuenta» se lee de la hoja `src/lib/sesionesCompletadas.js`** (la regla del historial de la F10, que `historial.js` reexporta: importarlo desde Predicciones sería un ciclo) y **«qué días entrenó», de `fechasDeEntreno`** (Fitness completados + las FECHAS de la calistenia de antes, cada día una vez). 🚨 **Una correlación cuenta DÍAS, no registros** (`horasDeEstudioPorDia`, `animoPorDia`): tres asignaturas el mismo día son un día. 🚨 **«Hace N días» es de fecha a fecha** (`diasDesde(fecha, hoy)` de `salud.js`), nunca horas desde la medianoche. 🚨 **«Tiene datos» de Progreso son las series que lee cada pantalla** (`SERIES_DE_NUMEROS`), con su forma real (`diario.entradas`, `objetivos.lista`). «Primer PR» se conserva y la IA no se toca (DA-09). ⏸ **CX-17** (el área «Entrenamiento» de la puntuación cuenta los días de descanso) es de Josué. 🔧 **Y después (v3.160.0, Fase 1C, sin commit ni push por orden de Josué): las correcciones de la auditoría adversarial de la 1 y la 1B** (DA-11). 🚨 **Un día sin registro no es un dato**: «Entrenar y ánimo» solo compara **las semanas con algún entrenamiento registrado, entre el primero y el último** (dejar de apuntar llenaba «sin entreno» y fabricaba una diferencia), y lo que deja fuera lo cuenta y lo dice (`diasFuera`). 🚨 **Un ánimo es un entero del 1 al 5** (`esAnimoValido`), y **las sesiones se cuentan por `id`, como la puerta de carga** (`fechasConEntrenamiento` sigue a `sinDuplicadosPorId`). 🚨 **«Primer PR» = superar una marca en Fitness** (`primerRecordPersonal`, `progresion.js`, con la comparación de la F11; la primera vez no cuenta) **o** el PR de calistenia de antes, que se conserva; siguen siendo 12. 🚨 **Imagen personal → «Tu entrenamiento» lee Fitness** (`lecturaDeEntrenamiento`, y `leerDato` devuelve `irA` para ofrecer «Abrir Fitness»). 🚨 **«El último entrenamiento» es el último HASTA HOY** (uno con fecha futura no es «hoy»), y **un resumen que dice «hoy» recibe el día de `useHoyISO()`** —el hook de la jarra de agua, sin intervalos— antes de los `return` de `App.jsx`. ⚠️ Pruebas: `test-correcciones-1c.mjs` y `.jsx`. Sin probar en el iPhone: el cambio de día a medianoche y «Abrir Fitness». 💬 **Y después (v3.161.0, Fase 2 de los asistentes, sin commit ni push por orden de Josué): chatbots deterministas** en Sueño, Fitness, Nutrición, Estudios y Productividad (botón «Asistente» junto a «← Volver»; `docs/15_asistentes/ESPECIFICACION_CHATBOTS.md`, DA-12). 🚨 **Un chatbot es `src/lib/asistente<Modulo>.js` + una línea en `ASISTENTES`** (`asistentesModulos.js`) y su fila de categoría 1 en `MATRIZ_CANDIDATOS`; el núcleo es `motorConversacion.js` y las fechas, `fechasConversacion.js`. 🚨 **Ningún archivo del chat importa `ui.jsx`, `ai.js`, `supabase.js` ni una librería de Imagen personal** (`test-asistentes-chat` recorre los imports: `ui.jsx` arrastra `ai.js`), **recibe solo sus claves** (`datosParaAsistente`, congeladas) y **no guarda nada** (la conversación es memoria y se vacía al cambiar de usuario). 🚨 **Cada cifra sale de la función de su pantalla**, nunca de una cuenta propia. 🐛 **Una capacidad de UN día con un rango declara `siRango`** (su hermana de rango) o el motor pregunta qué día: antes contestaba en silencio el primer día. ⚠️ **En el léxico, las palabras de relleno de DENTRO de una expresión se saltan y hay una errata de margen**: «hora de dormir» casaba con «horas dormí» y «dormiré» con «dormir»; una expresión que dé falsos positivos se escribe exacta (`=hora de dormir`). Sin probar en el iPhone: el teclado con la hoja abierta y VoiceOver. 🐛 **Y después (v3.161.1, sin commit ni push): los 10 defectos de la auditoría técnica de los chatbots, corregidos** (`ESPECIFICACION_CHATBOTS.md` §18). 🚨 **Una opción de aclaración pasa por `capacidadParaPeriodo` como el resto**; **varias fechas = una respuesta por fecha** salvo las capacidades `dosPeriodos`; **un verbo de escritura que se escribe igual que la 3.ª persona no es orden detrás de una palabra de pregunta** (`esOrdenDeEscritura`); **«tengo que»/«debo» no avisan de consejo si contesta una capacidad con `cubreObligacion`**; **dos entidades homónimas nunca se eligen solas y sus botones llevan su `detalle`** (`textosDeOpciones`); y **la duración de una noche en el chat es en minutos exactos** (`minutosDeLaNoche`; la pantalla de Sueño sigue en décimas de hora, propuesta pendiente). 🔗 **Y después (v3.161.2, sin commit, push ni despliegue): la integración** (`ESPECIFICACION_CHATBOTS.md` §19). 🚨 **La duración de una noche es UNA cuenta, en minutos exactos: `minutosEntreHoras` (`helpers.js`)**; `calcularDuracion` sale de ella en horas decimales (la gráfica y las estadísticas), y un TEXTO o una media de Sueño salen de los minutos (`textoDuracion`, `mediaDeMinutos`, en `sueno.js`): la pantalla y el chat dicen 7 h 45 min. Una hora imposible no da duración. 🚨 **Una pregunta sin contestar es `null`, nunca 0** (los despertares de Sueño: el `?? 0` de `normalizarRegistro` guardaba «no me desperté»); quien cuenta, cuenta solo las contestadas y dice cuántas faltan. 🚨 **Un botón de aclaración lleva su `origen`** y el núcleo solo lo ejecuta si su pregunta sigue pendiente (`opcion`, `opcion_caducada`); la hoja apaga los caducados. Nuevo: «¿Cómo han ido mis últimas noches?» (Sueño, `ultimas`, reglas en `CALIDAD_ANALISIS_SUENO`). ⏸ **Los botones de IA «próximamente» no se tocaron** (tabla en §19.4: Sueño y Nutrición ya tienen respuesta sin IA; lo decide Josué), y quedan de Sueño la siesta sin contestar guardada como «no» y las horas que faltan rellenadas con 23:00/07:00 (§19.6). 🌙 **Y después (v3.161.3, sin commit, push ni despliegue): Sueño sin datos inventados y «Analizar mi sueño» como conversación** (`ESPECIFICACION_CHATBOTS.md` §20). 🚨 **En Sueño lo que no se contestó es `null`: la siesta (`siestaAyer` true/false/null) y las horas** —el formulario ya no trae 23:00 → 07:00 y la carga no rellena nada—; **una noche sin las dos horas no tiene duración y no entra en medias, extremos ni comparaciones**, pero su cara, despertares y siesta sí cuentan. 🚨 **«La última noche» es la de fecha más reciente** (`nochesPorFechaReciente`, `ultimaNoche` en `sueno.js`), nunca la última guardada. 🔓 **«Analizar mi sueño» abre el asistente de Sueño** (`abrirAsistenteCon` en `App.jsx` + `conversarCon` del núcleo + `TEXTO_ANALIZAR_SUENO`), autorizado por Josué; el resto de botones «próximamente» siguen sin tocar. 🚨 **Una capacidad que contesta sobre otras fechas que las de la pregunta devuelve `periodoUsado`** y el núcleo lo hereda (y guarda `periodoAnterior` para «compáralo con lo de antes»): así el seguimiento mira las mismas noches. Nuevas capacidades de Sueño: `incompletas`, `fiabilidad` (`cubreCausa`) y «mejor/peor» en `extremos`. ⚠️ Lo guardado antes (siesta sin contestar como «no», horas puestas por el formulario viejo) no se puede distinguir y se queda.
- 🚨 **UNA FOTO O UN ARCHIVO SE ELIGE CON `SelectorDeArchivos`** (P1, `src/components/selectorArchivos.jsx` y
  `src/lib/seleccionArchivos.js`): nunca un `<input type="file">` suelto ni un `capture` (fuerza la cámara y en el
  iPhone quita la fototeca) — `test-seleccion-archivos` barre las vistas, y solo deja los importadores de datos (JSON,
  `.ics`). 🔓 **Y desde la v3.157.0 abre DIRECTAMENTE el selector del sistema, sin una hoja propia delante** (Josué: el
  menú «Hacer una foto» / «Fototeca o archivos» era redundante, la hoja del iPhone y el selector de Android ya traen la
  cámara): un solo `<input>`, sin `capture` y sin cámara del navegador. No se vuelve a poner un menú delante. Cada pantalla pone su botón (`children({ abrir })`) o, si ya abría su `<input>` con `ref.click()`, pasa
  `controlRef`; el módulo recibe `File[]` ya validados (`eventoDeArchivos` para los manejadores de siempre), y con
  `mostrarError={false}` valida él. **Elegir no es guardar**: subir y decir si ha llegado sigue siendo del módulo.

🔜 **PENDIENTE TRAS A1–A5 (decidido por Josué el 2026-10-17), en este orden:**
- **Fase «guardar en el iPhone lo pendiente».** Josué lo AUTORIZA con sus palabras: *"yo sí que dejo que lo guarde
  en el iPhone, más que nada porque si no no se guarda, y como después se elimina"*. Lo que no ha llegado a la
  cuenta se apunta en el dispositivo, se reintenta al volver a abrir y se BORRA en cuanto llega. Deja sin efecto,
  solo para esto, la regla de la MS F16 de *"lo pendiente no se guarda en el dispositivo"* (anotado en `docs/03`).
  Entra aquí también: vaciar la cola al ocultarse la página y los textos del indicador sobre cerrar la app.
- **Fase «el servidor no deja ganar a una escritura vieja».** Una versión por clave en `app_data` con una escritura
  condicional, más el cambio en `saveData` que la use. Necesita SQL que ejecuta Josué: se le da el texto exacto para
  pegar (Supabase → SQL Editor → Run) y una consulta de comprobación, y él dice lo que sale. ⚠️ **Nunca con la hora del
  dispositivo**: con relojes distintos, Supabase ignoraría en silencio cambios buenos.
- **Antes de junio de 2027: la prueba que caduca** (`test-app-real.mjs`, sección E3 F35: edad 16 y «3149 kcal» con
  nacimiento `2010-07-29`; falla desde el 29/07/2027). Calcular lo esperado a partir de la fecha del día. Hay un
  recordatorio programado en la sesión para el 3 de mayo de 2027.

0. 🏁 **EL MOTION SYSTEM ESTÁ TERMINADO Y SELLADO (F0–F20, v3.150.0), Y NO HAY F21.** Lo siguiente lo abre Josué. Si
   un cambio toca movimiento: la regla permanente de arriba, `docs/MOTION_SYSTEM.md` §0 y `bash scripts/verificar.sh`
   en verde —con `test-motion-f20` diciendo SEALED—. El informe final está al pie de `docs/13_MOTION_SYSTEM_ORDEN.md`.
1. 🏁 **DE FITNESS NO HAY UNA FASE SIGUIENTE QUE CONSTRUIR SOLO.** La Entrega 4 está cerrada (45/45) y su
   apartado 63 lo dice: *"NO continuar automáticamente con otra fase. No crear una Fase 46. Si
   posteriormente se quieren añadir nuevas funcionalidades: deberán tratarse como un nuevo ciclo de
   desarrollo."* Lo que venga **lo abre Josué**. Hasta entonces, **correcciones**: si reporta un fallo,
   pedirle el mensaje exacto (R1), arreglar la causa y subirlo con `bash scripts/verificar.sh` en
   verde — incluida la sección **«FIT F45»** del recorrido, que es la regresión completa de Fitness.
   🚨 **Y lo PRIMERO, siempre, es `git fetch origin main`**: la otra conversación puede estar trabajando.
   ⚠️ **Lo que se aprendió en la entrega vale para cualquier cambio en Fitness:** una puerta entre
   pantallas se comprueba abriendo el archivo que la cablea (F36) **y su envoltorio de área** (F43), un
   guardado que nadie lee puede mentir (F37 y F41), una hoja lleva `HOJA` y `useDialogoAccesible` (F38,
   F39 y F42), nada roto a la vista (`textoRoto`, F39), una optimización se compara con el cálculo de
   antes (F40), lo que la carga no entiende se aparta en la cuarentena (F41), la escala visual se
   audita con `auditarAcabado` (F42), «volver» pasa un origen (`vueltaFitness.js`, F43), **cada archivo
   nuevo entra en su capa de `CAPAS_FITNESS`** (F44) —si no, la suite de la arquitectura se pone roja—,
   **al cambiar lo que dice un botón se barren las comprobaciones viejas del recorrido que lo pulsan**
   (F43) y **la lista del release (`releaseFitness.js`, F45) se queda en verde casilla por casilla**.
   ⚠️ **Y lo que se heredó de la F31: LA RACHA DE ENTRENAMIENTO YA EXISTE Y NO SE GUARDA.** La lleva el
   motor de rachas (`src/lib/rachas.js`, tipo `training`), que **no guarda ni un contador**: todo se
   deriva del historial (RA F1, apartado 24), y quien escribe es `rachasServicio.js` — **el único
   sitio**. Está declarado en `MAPEO_EXISTENTE` desde la FIT F1. Un segundo contador de días
   seguidos diría un número distinto del de la pantalla de Rachas el primer día. Y el historial de
   sesiones es **`historial.js` (F10)**, que tampoco cuenta nada por su cuenta: lee
   `fitness.sesiones` con `estado === 'completada'` y saca duración, series y volumen de
   `resumenDeSesion` (F8) — si una fase cuenta series aparte, acabarán diciendo dos números.
   🏁 **Y toda la entrega está CERRADA, y de ella se lee, nunca se recalcula:** el sistema de rangos
   entero (**F15–F25**), el **progreso físico (F26–F28)**, la **Inteligencia (F29–F35)** y el
   **Acabado (F36–F42)**: integración, feedback, iPhone, accesibilidad, rendimiento, persistencia y
   acabado visual; y el **Cierre (F43–F45)**: la cadena entera, el mapa de capas y el release.
2. **Que abra la aplicación en su iPhone.** Es lo único que ninguna de las comprobaciones cubre
   (R1), y hay siete bloques rehechos más Fitness que nadie ha tocado con el dedo.
3. 🔓 **C-33 ya está contestada** (los diez rangos de Fitness contra D2-02): dio permiso el mismo día
   y, de paso, la instrucción que manda sobre todas las que vengan — **no se pregunta, se anota y se
   sigue**.

⏸ **Y lo que sigue esperándole (2026-10-17, contestado por él):**
- 🔓 **C-32 está RESUELTA: en su iPhone no se hace zoom al tocar un campo.** Hizo la prueba y dijo
  *"he hecho la prueba y va de locos"*, así que los campos se quedan a 14 px y el `viewport` como está.
  No se reabre sin que él reporte un zoom.
- 🕐 **DEP-30 (el service worker) y lo que queda de la IA van AL FINAL, por decisión suya**: *"primero
  quiero que esté toda la app hecha para luego meter esos dos"*. No se construyen antes ni se le vuelven a
  proponer hasta que él dé la app por terminada.
  🐛 **Y una nota vieja corregida el mismo día:** esta línea —y lo que se le dijo a Josué— hablaba de *"la
  autenticación de `/api/ask-ai`"* como pendiente, y **ya existe desde el 2026-09-04**: lo decidió él y está en
  `HALLAZGO_ENDPOINT` (`seguridadEH.js`, `resuelto: true`), con `test-endpoint-ia.mjs` detrás —sin sesión, 401 y no
  se llama a Anthropic—. Lo único abierto de eso es que **el límite por usuario vive en memoria** (Vercel levanta y
  tira instancias; uno de verdad necesita una tabla en Supabase y su SQL). **Antes de repetir que algo está
  pendiente, mirar el código**: la lección de los sonidos, otra vez.
- 🕐 **DEP-29 (Google y Outlook) TAMBIÉN VA PARA EL FUTURO, por decisión suya** (2026-10-17): *"lo de
  Microsoft queda profesional pero puede dar muchos problemas… en un futuro ya lo desarrollaremos mejor"*.
  Desde la v3.151.0 Ajustes → Integraciones **ya no le pide registrar JosStyle** en Google y Microsoft;
  se queda el archivo `.ics`, que funciona. No se le vuelve a proponer hasta que lo pida él.
- 🔓 **C-27 está RESUELTA (v3.151.0)**: no tiene el texto de la fase de Notas, y dijo lo que faltaba —
  *"tenemos que solucionar lo de editar las notas"*—. **Una nota ya se puede editar** (`src/lib/notas.js`,
  `updateApunte` en `App.jsx`, «Editar» en su ficha), y sigue siendo un apunte de la Fase 11: mismo id,
  misma fecha, ni una lista nueva. La auditoría de la BL F8 está en verde porque la casilla nombra una
  función que existe.
- 📌 **Y quiere hablar de AXION y de la IA** cuando cierre esto.

🔢 **Y ojo, que hasta hoy este archivo decía 44 y son 46.** Al ir a por la fase 30 se vio que entre
**Bienestar** y **Nutrición** el documento trae **dos fases de Sueño** —*"Sueño 2"*, el mismo
rótulo que *"Biblioteca 8"*—: **SU F1, registro simple** (línea 15282) y **SU F2, gráfica de 7 días
móviles** (15543). No estaban en la tabla de `docs/11`. **No es una contradicción de Josué, es un
fallo del índice**, así que se corrigió sin preguntarle: lo que iba de la 31 a la 44 va ahora de la
33 a la 46. ⚠️ El *"12. SUEÑO"* de la línea 1407 **no** es una fase, es un apartado de HC F1.

⏸ **Y una contradicción del documento, C-27 en `docs/03`:** **falta la Fase 3 de Biblioteca** —el
rótulo dice *"Biblioteca 8"* y el documento va **F1, F2, F4, F5, F6, F6, F7, F8**— y **la Fase 6
está duplicada** palabra por palabra. Por el orden de las seis mini-apps, la que falta es **Notas**.
🟢 No bloquea nada: la BL F1 ya las deja funcionando. 🔓 **Y está resuelta (v3.151.0)**: él no tiene ese
texto y pidió lo que faltaba de verdad —editar una nota—, que ya está construido.

⏸ **Y hay algo que necesita a Josué, anotado como DEP-29 en `docs/03`:** conectar **Google Calendar
y Outlook** exige que él registre JosStyle en Google y en Microsoft **y** que exista un sitio seguro
donde guardar el acceso (el apartado 26 prohíbe el navegador y el código). **Hasta entonces no se
construye el botón "Conectar"** —sería un control decorativo, y le haría creer que sus exámenes
están sincronizados—. Lo que sí funciona ya es el **archivo `.ics`**, que es la alternativa que pide
el propio enunciado para Apple y sirve para los tres. **Los apartados 19 y 20 dependen de lo mismo.**
🕐 **Y Josué lo aplazó el 2026-10-17** (*"en un futuro ya lo desarrollaremos mejor"*): desde la v3.151.0
Ajustes ya no le pide registrar nada, y no se le vuelve a proponer hasta que lo pida él.

⏸ **Y hay una segunda cosa que necesita a Josué, DEP-30 en `docs/03`:** el **service worker**, que
es la pieza que falta para abrir sin conexión **y** para los avisos con la app cerrada. 🚨 **No se
añade a ciegas porque el riesgo es el fallo histórico de este proyecto:** mal configurado deja la
aplicación **congelada en una versión vieja**, y JosStyle ya perdió meses con `main` sirviendo
código de agosto mientras él decía *"la web sigue igual"*.

