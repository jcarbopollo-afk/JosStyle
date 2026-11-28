🏋️ **Y después, la ENTREGA 4 — FITNESS, 45 fases**, con la **FIT F1 (v3.83.0)**, la **FIT F2
(v3.84.0)**, la **FIT F3 (v3.85.0)**, la **FIT F4 (v3.86.0)**, la **FIT F5 (v3.87.0)**, la **FIT F6
(v3.88.0)**, la **FIT F7 (v3.89.0)**, la **FIT F8 (v3.90.0)**, la **FIT F9 (v3.91.0)**, la **FIT F10
(v3.92.0)** , la **FIT F11 (v3.93.0)**, la **FIT F12 (v3.94.0)**, la **FIT F13 (v3.95.0)**, la **FIT F14 (v3.96.0)**, la **FIT F15 (v3.97.0)**, la **FIT F16 (v3.98.0)**, la
**FIT F17 (v3.99.0)**, la **FIT F18 (v3.100.0)**, la **FIT F19 (v3.101.0)**, la **FIT F20
(v3.102.0)**, la **FIT F21 (v3.103.0)**, la **FIT F22 (v3.104.0)**, la **FIT F23
(v3.105.0)**, la **FIT F24 (v3.106.0)**, la **FIT F25 (v3.107.0)**, la **FIT F26 (v3.108.0)** y la
**FIT F27 (v3.109.0)** y la
**FIT F28 (v3.110.0)**, que 🏁 **CERRÓ EL BLOQUE DE PROGRESO FÍSICO** —F26, F27 y F28— y la
**FIT F29 (v3.111.0)**, con la que empieza el bloque de **Inteligencia** (F29–F35), y la
**FIT F30 (v3.112.0)**, la **FIT F31 (v3.113.0)**, la **FIT F32 (v3.114.0)**, la **FIT F33
(v3.115.0)**, la **FIT F34 (v3.116.0)** y la **FIT F35 (v3.117.0)**, que 🏁 **CERRÓ EL BLOQUE DE
INTELIGENCIA** —F29 a F35—, y la **FIT F36 (v3.118.0)**, con la que empieza el bloque de **Acabado**
(F36–F42), la **FIT F37 (v3.119.0)**, la **FIT F38 (v3.120.0)**, la **FIT F39 (v3.121.0)**, la **FIT F40 (v3.122.0)**, la **FIT F41 (v3.123.0)** y la **FIT F42 (v3.124.0)**, que 🏁 **CERRÓ EL BLOQUE DE
ACABADO** —F36 a F42—, y la **FIT F43 (v3.125.0)**, la primera del bloque de **Cierre**, la **FIT F44
(v3.126.0)** y la **FIT F45 (v3.127.0)**, que 🏁 **CERRÓ EL BLOQUE DE CIERRE Y LA ENTREGA 4 ENTERA
(45/45)**. Lo que dejaron, y que vale para cualquier cambio que se haga en Fitness:

- 🏁 **FITNESS ESTÁ TERMINADO, Y LA LISTA DEL RELEASE SE DEMUESTRA CASILLA POR CASILLA** (FIT F45,
  `src/lib/releaseFitness.js`). Las 36 casillas del apartado 58 llevan **la prueba que demuestra cada
  una** —una suite que `verificar.sh` ejecuta o una marca del recorrido—, y la suite comprueba que
  existe. El informe final (apartado 64) se **calcula** de ellas: con una casilla roja dice «CON
  FALLOS». ⚠️ **Typecheck y lint dicen «no aplica», con su motivo**: el proyecto no tiene ni uno ni
  otro (FIT F35, C-48), y fingirlos sería la regla 8.
- 🐛 **«EMPEZAR» EN UN ENTRENAMIENTO QUE YA ESTÁ EN CURSO LO CONTINÚA** (FIT F45, apartado 21,
  `sesionEnCursoDelMismoOrigen` en `entrenamiento.js`). Salir de la pantalla en vivo lo deja en curso,
  y volver a pulsar «Empezar» en el mismo día o la misma plantilla creaba una segunda sesión. ⚠️ **Una
  de más de seis horas no se retoma sin preguntar** (tiene su tarjeta, F39) y **una completada no
  cuenta**: repetir el entrenamiento es uno nuevo.
- 🐛 **LA BIBLIOTECA ABIERTA DESDE ENTRENAMIENTO DECÍA «VOLVER A FITNESS»** (FIT F45, apartado 24):
  volvía a Entrenamiento, como el historial y el constructor, que sí lo decían. Era la única puerta
  que se le quedó fuera a la F43. **Una pantalla de Fitness que reciba `onVolver` recibe también a
  dónde vuelve** (`volverA`, `volverTexto`): el valor por defecto de un componente no sabe desde dónde
  se abrió.
- ⚠️ **LA REGRESIÓN COMPLETA DEL RELEASE ES LA SECCIÓN «FIT F45» DEL RECORRIDO** (apartados 45-49 y
  30): el apartado 45 entero en un iPhone pequeño (375 × 667), la interrupción, el doble «Empezar»,
  una segunda sesión que se suma en el historial, la actividad y el objetivo, y Fitness en escritorio.
  **Una fase futura que toque Fitness la tiene que dejar en verde.**
- 🚨 **NO HAY FASE 46** (FIT F45, apartado 63): *"Si posteriormente se quieren añadir nuevas
  funcionalidades: deberán tratarse como un nuevo ciclo de desarrollo."* Lo abre Josué, no una sesión.
- 🚨 **EL MAPA DE FITNESS ES `CAPAS_FITNESS`, Y SE COMPRUEBA CONTRA LOS IMPORTS DE VERDAD** (FIT F44,
  `src/lib/arquitecturaFitness.js`). Cada archivo de Fitness está en su capa —datos, modelo, motores,
  lecturas, utilidades, auditorías, pantallas, componentes— y la prueba **recorre los imports desde
  `FitnessView`** (y desde `TrainingView` hasta que se quitó, v3.158.0): lo que alcanza tiene que estar en el mapa, y lo que está en el mapa
  sin que la aplicación lo importe solo pueden ser auditorías. **Un archivo nuevo de Fitness va a su
  capa**, o la suite se pone roja. ⚠️ Y la lista de librerías de la F36 **ya no se escribe a mano: sale
  del mapa** (se quedó corta tres veces). Ningún motor importa una pantalla ni la capa visual.
- 🚨 **UN NÚMERO CON COMA ES `decimal`, DE `numerosFitness.js`** (FIT F44, apartado 39): había ocho
  copias y no redondeaban igual. Es una hoja del árbol de imports, como `fechasFitness.js`. Una coma
  escrita a mano en Fitness pone la suite roja (`comasADesmano`), salvo las dos de `COMAS_PERMITIDAS`
  con su motivo: el zoom del comparador y el valor de un campo al editarlo.
- 🚨 **FITNESS NO IMPORTA ECONOMÍA, ESTUDIOS, ARMARIO NI HÁBITOS, Y DEL CALENDARIO, EL HORARIO Y LAS
  RACHAS SOLO UNA INTERFAZ CON NOMBRE** (FIT F44, apartado 60): `DEPENDENCIAS_PERMITIDAS` dice cada
  módulo de fuera y por qué, y con `solo` los nombres que presta —`celdasMes`, `DIAS_SEMANA` y
  `diaDeFecha`, `rachaActual`—. Traerse una clase del horario pone la suite roja.
- 🚨 **UN NOMBRE EXPORTADO, UN SIGNIFICADO, TAMBIÉN EN LAS CONSTANTES** (FIT F44, apartado 45): el
  barrido de la F36 miraba las funciones y había siete choques de constantes (`BLOQUES`, `PESOS`,
  `PAPELES`, dos `PUNTOS_MINIMOS_GRAFICA` que valían 3 y 4…). Ahora `nombresRepetidos` mira los dos.
  🐛 **Y cazó uno mío al estrenarse**: el catálogo de hooks que escribí se llamaba `HOOKS_FITNESS`, que
  ya era la lista de archivos de la F40 — es `CATALOGO_HOOKS`. **Antes de estrenar un nombre, buscarlo.**
- ⚠️ **SE RETIRA SOLO LO QUE NADIE USA O LO QUE YA HACE OTRA FUNCIÓN** (FIT F44, apartado 57): el
  segundo buscador de sustitutos de la F7 (`sustitutosSugeridos`), los descansos de la F7 que superó la
  F9, un alias, `aplicarGuardado` —decía ser lo que llamaba la pantalla y no lo llamaba nadie— y siete
  exportaciones sin uso. **`pausarSesion` se queda**: solo la usan las pruebas, pero el motor sabe
  llevar una sesión pausada y quitarla cambiaría los estados guardados. Lo que se miró y estaba bien
  está en `REVISADO_Y_BIEN_F44`, para no volver a barrerlo.
- ⚠️ **UN BARRIDO QUE NOMBRA EN SU CABECERA LO QUE BUSCA SE ENCUENTRA A SÍ MISMO, Y UNO QUE QUITA LOS
  COMENTARIOS NO VE EL MOTIVO** (FIT F44): la comprobación de `catch` vacíos lee el código **en bruto**
  —`catch { /* motivo */ }` dice por qué, y sin comentarios quedaría vacío— y descarta lo que cae
  **dentro** de un comentario. Las dos cosas a la vez.
- ⚠️ **EL CICLO DE VIDA DE UNA SESIÓN ESTÁ EN UNA TABLA, CON LA FUNCIÓN DE CADA PASO** (FIT F44,
  apartado 61, `CICLO_DE_SESION`): `en_curso` (`empezarSesion`) → `finalizando` (`pasarAFinalizacion`)
  → `completada` (`guardarEntrenamiento`) o `descartada`. Y los cinco hooks de Fitness en
  `CATALOGO_HOOKS`: un hook nuevo va ahí, y ninguno puede tocar lo guardado.
- 🐛 **UN COMPONENTE CON CASO DE RENDERIZADO PUEDE NO PINTARLO NINGUNA PANTALLA** (FIT F44): siete
  —`RankStatus`, `RankProgress`, `MuscleContribution`, `GoalProgress`, `GoalEmpty`, `GoalCompletion`,
  `MissingData`— los pinta solo el banco, y la F23 decía que su barra **era** `RankProgress` cuando
  nació con otra. Se quedan porque sus fases los pidieron como piezas reutilizables, pero declarados
  en `COMPONENTES_SIN_PANTALLA` con lo que se ve en su lugar. **Un componente nuevo de Fitness que
  ninguna pantalla pinte pone la suite roja**, y uno declarado que empiece a pintarse, también (se
  quita de la lista).
- ⚠️ **JOSSTYLE NO TIENE LINT, Y NO SE LE AÑADE** (FIT F44, apartado 31): se pasó ESLint una vez, fuera
  del proyecto, sobre los 84 archivos del mapa —0 reglas de hooks rotas, 28 imports sin usar— y lo que
  se queda vigilando es `importsSinUso`. ⚠️ Una expansión (`...X`) **es** un uso; `x.nombre` no.

- 🚨 **«VOLVER» LLEVA AL CONTEXTO ANTERIOR, Y LO DECIDE `vueltaFitness.js`** (FIT F43, apartados 46 y
  47). El progreso de un ejercicio se abre desde cinco sitios y volvía siempre a la portada de
  Progreso. Ahora **quien abre dice de dónde viene** (`crearOrigen`: área, lo que el área necesita para
  pintarse como estaba —`inicio`— y el texto del botón) y la pantalla que se abre **sabe a dónde
  vuelve** (`vueltaDelDetalle`, `vueltaDeSesion`), destino y texto a la vez. ⚠️ **No es una segunda pila
  de navegación** (NAVO F1): es estado de pantalla, se consume al usarse, **las pestañas lo reinician**
  y **caduca** si se sale de esa pantalla por otro camino. **Una pantalla nueva de Fitness que abra el
  progreso, un objetivo o su formulario pasa un origen**, o volverá a la portada.
- 🐛 **UN ENVOLTORIO DE ÁREA TIENE LISTA DE PROPS EXPLÍCITA, Y SE COME LO QUE NO REENVÍA** (FIT F43, y
  lo cazó el recorrido antes de subir): `AreaProgreso` recibía el origen y no se lo pasaba a
  `ProgresoView`, así que el volver seguía diciendo «Progreso» con todo lo demás bien. **Al añadir una
  prop a una vista de Fitness, pasarla también por su `Area…`** — hay una comprobación por envoltorio.
- 🐛 **UNA FUNCIÓN DE OTRO COMPONENTE NO EXISTE EN ÉSTE, Y EL BUILD NO LO VE** (FIT F43, P1): el
  resumen de Progreso llamaba a `setDentro`, que vive dentro de `AreaEntrenamiento`; «Ver historial»
  lanzaba un `ReferenceError` desde la F28 **dentro de un manejador**, así que ni el build, ni el
  renderizado, ni `test-imports` lo veían. La suite de la F43 barre `FitnessView` buscándolo.
- 🚨 **NI UN ERROR DE JAVASCRIPT EN TODO EL RECORRIDO** (FIT F43): la lista de errores de la consola
  solo se comprobaba al arrancar y en las secciones de la F37 a la F42, y así se escondió el
  anterior: la F31 pulsaba ese «Ver historial» y salía verde. Ahora se comprueba al final, con todo lo
  que haya pasado. ⚠️ **Lo provocado a propósito lo retira su sección** (`errores.splice`), como la
  F37 y la F41; lo que quede es un fallo.
- 🚨 **LA CADENA ENTERA SE PRUEBA EN NODE, CON LA PUERTA DE CARGA ENTRE PASO Y PASO** (FIT F43,
  `scripts/test-auditoria-fitness.mjs`): explorar → crear → planificar → entrenar → guardar →
  historial → progreso → rango → objetivo → foto → comparar (apartado 70), **con las mismas funciones
  que llaman las pantallas** (`empezarDelPlan` es `sesionDelDia` + `diaARutina` + `empezarSesion`), y
  las cinco consistencias: **tres series se leen como tres en seis sitios**, el mismo `exerciseId` en
  todas partes, ni un estado imposible. `FLUJOS_F43` dice dónde se prueba cada uno de los cincuenta
  flujos, y la suite **busca esa comprobación** en su archivo.
- 🐛 **LA VARIANTE Y EL AGARRE SE JUNTAN CON `agarreQueAnadir`** (FIT F43): en las tres dominadas y el
  curl martillo la variante ES el agarre, y se leía «Agarre prono · Agarre prono». Una pantalla nueva
  que ponga los dos juntos llama ahí; la suite barre el catálogo entero.
- 🐛 **AL CAMBIAR LO QUE DICE UN BOTÓN, SE BARREN LAS COMPROBACIONES VIEJAS DEL RECORRIDO QUE LO
  PULSAN** (FIT F43, y costó la primera pasada entera): la F43 hizo que «volver» diga a dónde vuelve, y
  tres secciones de la F12, la F13 y la F14 seguían pulsando «Volver a Progreso». Y **la comprobación
  de ni un error en la consola caza también lo que la aplicación registra a propósito** —la foto rota
  del escenario de la F27—: lo provocado se reconoce por su camino, nunca se afloja la comprobación.
- 🐛 **AL RENOMBRAR UN TEXTO, SE BARRE EL RECORRIDO — TAMBIÉN LAS EXPRESIONES CON `[oó]`** (FIT F42,
  cazado en su pasada entera): la F42 cambió «sesión» por «entrenamiento» y cuatro comprobaciones
  del recorrido (F12, F36 y F40) seguían buscando `/sesi[oó]n/`. Un `grep` del texto exacto no las
  encuentra: hay que buscar la raíz de la palabra.

- 🚨 **UNA AUDITORÍA VISUAL MIDE LA ESCALA QUE YA HAY, NO IMPONE UNA NUEVA** (FIT F42,
  `src/lib/acabadoFitness.js`). La escala de Fitness —ocho papeles de letra, cinco radios, cuatro
  pesos, los pasos de 4 px, un solo `tracking-wider`, mayúsculas solo en letra pequeña— salió de
  **medir sus 32 archivos**, y `auditarAcabado()` caza lo que se sale, **con la línea**. Cada una de
  sus 18 reglas trae su ejemplo malo, y un comentario que menciona lo prohibido no lo incumple.
  **Una pantalla nueva de Fitness que invente un tamaño, un radio o un color escrito a mano pone la
  suite roja.**
- 🚨 **EL ACENTO COMO TEXTO ES `acentoLegible(accent)`** (FIT F42, apartados 5, 55 y 56): como letra
  pequeña no llegaba a 4,5:1 con seis de los doce acentos en oscuro —el de serie daba 4,27— y siete
  en claro. Es el mismo tono con `ensureContrast` sobre `surface2`; si ya llegaba, el mismo color.
  **Solo para texto, iconos y trazos**: un botón sigue con el acento (su texto es `textOnAccent`). La
  regla `acento_como_texto_legible` caza un `color: accent` suelto, también en un ternario.
- 🚨 **UNA PASTILLA DE FILTRO ES `PastillaFiltro`; UNA OPCIÓN DE PERIODO, `OpcionSegmentada`; EL CERRAR
  DE UNA HOJA, `BotonCerrarHoja`** (FIT F42, `src/components/piezasFitness.jsx`). La pastilla estaba
  escrita siete veces con tres radios y dos tamaños. ⚠️ **Y NO SON DE `ui.jsx`**: aquellas las usan
  diez vistas de fuera de Fitness (GE F1). Los controles del comparador van en neutro **a propósito**
  (la foto manda, F27), y está en `EXCEPCIONES_PASTILLA`.
- 🚨 **UNA HOJA DE FITNESS SE DIBUJA CON `HOJA`** (`velo`, `caja`, `confirmacion`, `visor`, `abajo`,
  `fondoVelo`): había cuatro velos distintos. **Sin asa**: ninguna se arrastra (regla 8). ⚠️ Las
  auditorías de la F20, F33, F37, F38 y F39 buscaban las clases escritas en cada archivo, así que leen
  la pantalla con **`fuenteResuelta(src)`**, que escribe `HOJA` en su sitio —y una hoja escrita a mano
  sin sus clases sigue saliendo roja—.
- 🚨 **LAS CAPAS QUE NO CAMBIAN CON EL TEMA SON `CAPAS`, EN `tokens.js`** (FIT F42): el velo, el
  escenario negro de una foto y el blanco de encima. No son de `COLORS` —una foto se mira sobre negro
  en los dos temas— y no se escriben a mano (regla 2).
- 🚨 **UNA FECHA DE FITNESS SALE DE `fechasFitness.js`, UNA FUNCIÓN POR PAPEL** (FIT F42, apartado 59):
  `fechaLarga` («12 septiembre 2026», la de la F8), `diaYMes` («12 de septiembre», en una frase) y
  `fechaEtiqueta` («12 SEP», el rótulo). Había cuatro listas de meses. ⚠️ **Es una hoja del árbol de
  imports**: la pueden importar `entrenamiento.js` y `finalizacion.js` sin ciclo, que es lo que obligó
  a la F39 a escribir la suya. Una librería de Fitness con `toLocaleDateString('es…')` o una lista de
  meses propia pone la suite roja.
- 🚨 **EN FITNESS SE DICE «ENTRENAMIENTO» Y «PLANTILLA»** (FIT F42, apartado 57): nunca «sesión»,
  «rutina» ni «workout» en lo que se lee —`terminosQueChocan()`, y el banco de renderizado lo busca en
  las pantallas pintadas—. ⚠️ **Por dentro el dato sigue siendo `sesion`**: es la clave guardada desde
  la F7, y un id no se renombra (FIT F1). Y «Cerrar la sesión» se leía como salir de la cuenta.
- 🐛 **EL NOMBRE QUE ÉL LE PONE A UN ENTRENAMIENTO NO ES TEXTO DE LA APLICACIÓN** (FIT F42, y lo cazó el
  recorrido): el escenario de la F40 llama a los suyos «Sesión 1», y la comprobación de términos salió
  roja en Progreso y en el Historial. Se renombran al sembrarlos. **Un barrido de lo que se lee tiene
  que separar lo que escribe la aplicación de lo que escribió él.**
- 🚨 **LAS CIFRAS DE FITNESS SON TABULARES POR UNA REGLA, NO CLASE A CLASE** (FIT F42, apartados 8 y
  44): `.fit-foco, .dialogo-caja` en `index.css`, y ⚠️ **los campos aparte**, porque no heredan
  `font-variant`. El iPhone usa cifras proporcionales: el reloj bailaba donde no llevaba la clase.
- 🚨 **LAS TRES ÁREAS ABREN CON `SectionTitle`** (FIT F42, apartado 50): «Tu rango», «Tu progreso» y
  «Tu Plan», medido en Chromium (18 px, 700, Manrope, subtítulo de 14 px).
- 🚨 **UNA COMPROBACIÓN DE CONTRASTE MIDE EL FONDO DE VERDAD, Y DEMUESTRA QUE SE PONDRÍA ROJA** (FIT
  F42): compone cada antepasado con su transparencia —una fila teñida sobre una tarjeta sobre el
  fondo— y calcula también el acento sin corregir sobre ese mismo fondo: 4,07 sin el arreglo, 4,60
  con él.
- ⚠️ **UN CAMBIO VISUAL NO MUEVE UN NÚMERO, Y SE COMPRUEBA** (FIT F42, el «IMPORTANTE»): el mismo
  escenario por los motores con el código de antes y el de después —344 KB de salida— solo cambió
  las etiquetas que se cambiaron a propósito. Y la suite comprueba que **ningún motor importa la capa
  visual**.
- ⚠️ **UNA REGLA POR CLASES TIENE QUE SABER QUE `px-3` NO ES `px-3.5`** (FIT F42): `\b` corta en el
  punto, y el botón de favorito salía como pastilla. `px-3(?![.\d])`.
- ⚠️ **UN RECUENTO VA DETRÁS DE UN ESPACIO DE VERDAD, NO SOLO DE UN MARGEN** (FIT F42): con un margen,
  `innerText` —y VoiceOver— leen «Fotos3». Y **sin `inline-flex`** en un botón con texto: cada pieza
  se leería en su propia línea.

- 🚨 **LO QUE LA PUERTA DE CARGA NO ENTIENDE SE APARTA, NUNCA SE TIRA** (FIT F41, apartados 28, 32, 35
  y 36, `src/lib/persistenciaFitness.js`). Una sesión sin id, un objetivo sin ejercicio o dos copias
  distintas de la misma sesión se quedaban fuera al cargar —bien— y **el siguiente guardado los
  borraba de la cuenta** —mal—. `apartarLoQueNoCarga` compara lo que llegó con lo que dejó pasar la
  puerta, **por id**, y lo que falta va a `fitness.cuarentena` con su original, el día y el motivo.
  ⚠️ **No hay un segundo criterio de «qué es válido»**: la cuarentena sigue a la puerta sola. Y es
  **idempotente** (se reconoce cada original por su firma).
- 🚨 **`cuarentena` ES UN CAMPO DEL MODELO, EN `fitness.js`** (FIT F41, regla 5): el normalizador de la
  F1 la conoce y `CAMPOS_GUARDADOS` (F36) la lista. Vive allí y no en la librería porque ésta importa
  `fitness.js` —sería un ciclo—, y se reexporta con `export { }` (EH F17). ⚠️ **Solo las listas cuyos
  elementos llevan `id`**: un tramo de `planesAnteriores` no lo lleva, y con él dentro se habrían
  apartado todos.
- ⚠️ **ANTES DE DECLARAR QUE ALGO NO EXISTE, MIRAR LA LÍNEA DE AL LADO** (FIT F41, y es la E3 F8 otra
  vez): escribí que Fitness «no tenía versión» y `version: 1` estaba en `DEFAULT_FITNESS` desde la F1.
  Lo que faltaba era quien la leyera: `migrarFitness`, sobre lo **crudo** y antes de la puerta de
  carga, con copia, validando ids y **sin migrar hacia atrás** una versión más nueva. `VERSION_FITNESS`
  **importa** la del default. Hoy `MIGRACIONES_FITNESS` está vacía, y es correcto: cada fase sumó
  campos. **Una fase que cambie la forma o el significado de un campo guardado añade ahí su línea y
  sube `DEFAULT_FITNESS.version`**; la prueba comprueba que la cadena cuadre.
- ⚠️ **`versionDe` YA ERA DE LA EH F46** (FIT F41): la de Fitness es `versionDeFitness`. Se cazó
  buscando el nombre en todo `src/lib`, que es lo que dejó dicho la F40.
- 🐛 **UN VALOR POR DEFECTO QUE CAMBIA EN CADA CARGA NO ES UN VALOR POR DEFECTO** (FIT F41, apartados 43
  y 46, y es la F31 con las sesiones): una foto sin id recibía `uid()` —otro en cada carga— y una sin
  fecha, `todayISO()`. Ahora el id sale de su camino y la fecha de cuándo se subió. **Antes de poner
  un respaldo en un normalizador, preguntarse si es el mismo mañana.**
- 🐛 **`resumenDeSesion` DEVUELVE `seriesCompletadas`, Y UNA PLANTILLA GUARDA SUS LÍNEAS EN
  `ejercicios`** (FIT F41, y es la lección de la FORMA de lo que devuelve una función, dos veces en la
  misma fase): la exportación salía con «0 series» en cada entrenamiento y «0 ejercicios» en cada
  plantilla. `lineas` es la rutina del constructor mientras se edita. Lo cazó la prueba de la fase.
- 🚨 **FITNESS ENTRA EN LA EXPORTACIÓN GLOBAL, APARTE DE `currentState`** (FIT F41, apartado 29):
  `filasDeFitnessParaExportar` y `buildExportRows({ …, fitness, fotosFitness })`, como Imagen personal
  (EH F34). `currentState` es también el contexto de la IA. Las fotos, **solo referencia** (fecha,
  etiquetas, nota: ni el camino ni una URL) y **solo si `fotos_privadas` no está puesto** (C-35).
- ⚠️ **SIN ESPACIO NO ES SIN CONEXIÓN** (FIT F41, apartado 34): `motivoDeFallo` reconoce la cuota del
  navegador y el 413 / «row is too big» del servidor, y `avisoDeFallo` devuelve `guardado_sin_espacio`
  o el `guardado_fallido` de la F37 —**nunca nada**: sin saber por qué, sigue habiendo aviso—. El texto
  vive una vez, en `AVISOS_ACCION`. Y el doble de Supabase del recorrido sabe contestar 413
  (`LLENO_ESCRITURA`).
- 🐛 **UN GUARDADO QUE DEVUELVE `false` TAMBIÉN HAY QUE LEERLO** (FIT F41, apartado 33, y es la F37 con
  otro almacén): `guardarBorrador` lo devolvía desde la F3 en una ventana privada de Safari y el aviso
  de salir prometía *«se queda como borrador»*. Ahora el constructor lo dice.
- 🔓 **«FINALIZAR» TAMBIÉN EN LA SESIÓN RECIENTE AL VOLVER** (FIT F41, apartado 6, **C-43**). La F39 lo
  dejó solo para la de hace horas («lo lleva la cabecera»), y al volver a la aplicación no hay
  cabecera: hay tarjeta. Su comprobación **se dio la vuelta**, no se borró.
- ⚠️ **UNA PANTALLA QUE DICE LO MISMO ANTES Y DESPUÉS DE RECARGAR SE COMPRUEBA COMPARANDO SU TEXTO
  ENTERO** (FIT F41, apartado 51): el recorrido lee Tu Plan, Historial, Progreso y Rangos, recarga y
  exige el mismo texto, con las horas quitadas. Y el recorrido del apartado 54 va de crear un
  entrenamiento a comparar fotos **recargando entre paso y paso**.
- ⚠️ **TRES TOQUES SÍNCRONOS PASAN LOS TRES LA GUARDA DE `guardando`** (FIT F41, apartado 56): el
  estado de React no ha vuelto a pintar entre uno y otro. Lo que deja UNA sesión no es esa guarda:
  es que terminar es idempotente y `guardarSesion` sustituye por id (F8). El recorrido pulsa tres
  veces con `element.click()` seguidos y lo comprueba en la cuenta.
- 🚨 **UNA OPTIMIZACIÓN DA EL MISMO RESULTADO, Y SE COMPRUEBA COMPARANDO** (FIT F40, apartado 59,
  `src/lib/rendimientoFitness.js` y `scripts/test-rendimiento-fitness.mjs`). El historial de rangos
  (F22) ya no calcula cada día entero: reutiliza los ejercicios que no se entrenaron ni se
  clasificaron desde el punto anterior —su rango solo depende de SUS datos— y la prueba lo compara
  **punto a punto** con el cálculo entero de antes, escrito con las funciones públicas, sobre
  escenarios con sesiones desordenadas, del mismo día, sin fecha, en curso y reclasificaciones
  (858 puntos). **Rompiendo la memoria a propósito se pone roja** (sin recalcular lo afectado, o
  con un día de desfase en el límite). El panel de Rangos pasó de **6,4 s a 0,95 s** con 1 000
  sesiones.
- 🐛 **UNA CACHÉ COLGADA DE UNA LISTA SOLO SE TIRA CUANDO CAMBIA ESA LISTA** (FIT F40, apartado 13):
  la del historial de un rango iba en la lista de sesiones, y **guardar una clasificación deja la
  misma lista**, así que tras clasificar un ejercicio el panel seguía enseñando el historial —y el
  rango actual— de antes. **Antes de colgar una caché de un objeto, mirar de qué MÁS depende lo que
  guarda**: aquí, de las clasificaciones y de cuáles son los propios (la llave contaba cuántos).
- 🚨 **UN CAMPO QUE SE ESCRIBE NO GUARDA EN CADA TECLA** (FIT F40, apartados 29-34): «20.5» eran
  cuatro subidas del `fitness` entero —1,4 MB con 300 sesiones— y cuatro repintados de toda la
  aplicación. Lo escrito vive en el campo y se guarda **una vez**: al salir de él, a los
  `RETARDO_AUTOGUARDADO_MS` (700, **el mismo que la nota**), al esconderse la página
  (`visibilitychange`, `pagehide`) o al desaparecer el campo. ⚠️ **Lo que se confirma tarde va sobre
  la sesión de AHORA** (`sesionViva`, una referencia), no sobre la del pintado de la tecla: dos
  escrituras seguidas se pisan (E3 F26). Y **marcar ✓ no espera**: tocarlo saca del campo, y salir
  del campo guarda.
- 🐛 **UN AUTOGUARDADO CON RETARDO TIENE QUE GUARDAR AL CERRAR, OTRA VEZ** (FIT F40, y es la E3 F20):
  la nota del entrenamiento en vivo se perdía al cerrar el panel antes de 0,7 s, porque el efecto
  cancelaba su reloj. `guardarNotaPendiente` guarda lo que quede al cerrar, al cambiar de ejercicio
  y al salir, y sabe **de qué ejercicio es el texto** (`notaPara`).
- 🚨 **EL TIC DEL RELOJ REPINTA EL NÚMERO, NO LA PANTALLA** (FIT F40, apartados 25-28): `useAhora`
  solo se llama en `RelojSesion`, `DescansoVivo` y la tarjeta compacta `SesionRecuperable`; la
  auditoría caza la pantalla que lo vuelva a pedir.
- ⚠️ **UNA CACHÉ NUEVA VA EN UN `WeakMap` SOBRE UN OBJETO QUE NADIE EDITA** (FIT F40): una sesión, una
  ficha, un reparto **congelado** (`Object.freeze`: compartido, tocarlo lanza en vez de estropear a
  los demás en silencio). Lo que se escribe a mano —un reparto sin congelar— se suma cada vez. Y
  cada caché tiene su prueba de que devuelve lo mismo que sin ella.
- ⚠️ **LO MEDIDO Y DESCARTADO SE DECLARA** (`DESCARTADO_F40`): reutilizar grupos enteros ganaba un 8 %
  en rutinas divididas y nada en cuerpo completo, y no se quedó (apartado 2: *"no optimizaciones
  que compliquen el código sin beneficio real"*). Una A/B honesta aísla la pieza: la primera que
  hice quitaba también la memoria de filas y medía otra cosa.
- ⏸ **DIVIDIR EL BUNDLE ES LA C-42, Y ES DE JOSUÉ** (FIT F40, apartados 22 y 23): 4,4 MB en un
  archivo, ~670 KB de Fitness, y lo más pesado —códigos de barras, PDF y Excel, 1 MB— no es Fitness.
  Con Vercel, un trozo de la versión anterior desaparece al publicar la siguiente: una pestaña
  abierta fallaría al abrirlo. Es la familia del service worker (DEP-30).
- 🐛 **LA LISTA QUE BARRE LOS NOMBRES REPETIDOS TAMBIÉN SE QUEDA CORTA** (FIT F40, y es la lección de
  `ARCHIVOS_FITNESS` en la F39 en otra lista): la de la F36 no tenía las librerías del Acabado.
  ⚠️ Y mi `auditarRendimiento` chocaba con el de la EH F44: se cazó buscando en todo `src/lib`,
  porque ese barrido se queda dentro de Fitness —con el resto hay 19 ayudantes que se llaman igual a
  propósito—. **Al estrenar un nombre exportado, buscarlo en todo el proyecto.**
- ⚠️ **`pulsar()` DEL RECORRIDO HACE `element.click()`, QUE NO QUITA EL FOCO** (FIT F40): para
  probar «escribir y tocar ✓» como en el iPhone, `page.click()`, que sí lo quita. Y **la gráfica abre
  en su periodo por defecto** (F29): con 400 sesiones diarias enseña 90, así que la comprobación
  exige «más de 40», no «400».

- 🚨 **NADA ROTO A LA VISTA, EN TODA LA APLICACIÓN: `textoRoto()`** (FIT F39, apartado 2,
  `src/lib/robustezFitness.js`). Busca en lo que se PINTA `NaN`, `undefined`, `null`, `[object
  Object]`, `Invalid Date` e `Infinity`, en el texto **y en los estilos** (un `width: NaN%` rompe una
  barra sin que se lea nada). **El banco de renderizado la pasa por sus 3700 casos** (sin
  porcentajes: un zoom al 180 % existe), y al estrenarse cazó tres pantallas **fuera de Fitness**:
  Negocio (*«Idea · Invalid Date»*), Sueño (*«undefined → undefined»*) y Tiempo de uso
  (*«Productividad NaN %»*). ⚠️ **Una comprobación nueva sobre pantallas viejas encuentra lo que
  llevaba ahí** (GE F1): se arregla la causa, no se afloja la regla.
- 🚨 **FITNESS SE PINTA CON DATOS CORRUPTOS, Y SE PRUEBA ASÍ** (FIT F39, apartado 60,
  `scripts/test-robustez-fitness.jsx`, que corre con `node scripts/smoke.mjs`): fechas imposibles,
  marcas que no son números, ejercicios que ya no existen, porcentajes de 145 %, objetivos de un tipo
  inventado, huecos `null` en las listas… **pasados por la puerta de carga de verdad**
  (`normalizarFitnessConSesiones`) y pintados en las pantallas principales y sus detalles, más
  cuatro **sin normalizar** (apartado 51). Ni `NaN`, ni un id técnico, ni una duración imposible.
- 🚨 **UN EJERCICIO QUE YA NO EXISTE SE LLAMA POR LO QUE SE LEE DE SU ID, NUNCA POR SU ID**
  (FIT F39, apartados 21 y 55, y matiza la **C-36**): `nombreSinCatalogo()` (`ejercicios.js`) lee
  *«dominada-pronada-antigua»* como **«Dominada pronada antigua»** y un `uid()` de uno propio como
  **«Ejercicio no disponible»**. Estaba el id pelado en **ocho** sitios —`progresion.js`,
  `entrenamiento.js`, `entrenamientoUx.js`, `historial.js`, `detalleEjercicio.js`,
  `explicacionRangos.js`, `ClasificacionView` y `sustitucion.jsx`—. **Al escribir un nombre de
  ejercicio con respaldo, `nombreDeEjercicio(id, propios)`**, nunca `ej ? ej.nombre : id`.
- 🚨 **UNA SESIÓN ABIERTA MÁS DE SEIS HORAS NO TIENE DURACIÓN** (FIT F39, apartados 19 y 26,
  `HORAS_SESION_ANTIGUA` en `entrenamiento.js`). Las series no guardan cuándo se marcaron, así que
  no se sabe cuándo paró: `duracionCreible()` devuelve `null` y el resumen, el historial y el reloj
  en vivo dicen «—» o nada. La tarjeta dice **«Hay un entrenamiento sin terminar»**, cuándo empezó y
  **Continuar · Finalizar · Descartar** (`sesionAntigua`, `desdeCuando`). ⚠️ **Nada se decide
  solo**: la puerta de carga no la toca, y «Finalizar» lleva al resumen de la F8.
- 🚨 **UNA HOJA DE FITNESS LLEVA `useDialogoAccesible(abierto, onCerrar)`** (FIT F39, apartados
  36-38, `src/components/dialogoAccesible.js`): foco dentro, el tabulador encerrado, Escape y **el
  foco de vuelta al botón que la abrió**; con dos abiertas, **solo la de arriba** escucha (una pila).
  La caja lleva `ref`, `tabIndex={-1}` y `dialogo-caja`, y el velo `role="dialog"`, `aria-modal` y
  `aria-label`. `dialogosSinTeclado()` caza el velo que nazca sin ello. ⚠️ **El hook va ANTES del
  `return null`** de la hoja (regla de los hooks, y la regla 4).
- 🔓 **EL ANILLO DE FOCO DE FITNESS ES `.fit-foco :focus-visible`** (FIT F39, apartado 37): los
  campos llevan `outline-none` y un teclado no veía dónde estaba. Solo en Fitness (envuelto con
  `display: contents`, que no añade caja) y en sus hojas (`.dialogo-caja`), para no cambiar el
  aspecto del resto de formularios —la C-32 es de Josué—. Dos clases ganan a `.outline-none`.
- ⚠️ **LA MATRIZ DE ESTADOS DICE DÓNDE SE RESUELVE CADA UNO, Y LA PRUEBA LO BUSCA** (FIT F39,
  apartados 56 y 57): quince pantallas por seis estados; cada casilla es un texto importado de un
  catálogo, un texto que la prueba encuentra en su archivo, o `noAplica` con su motivo. **Una
  casilla que dice resolverse y no se encuentra pone la suite roja.**
- ⚠️ **DE LOS SIETE RESPALDOS DEL APARTADO 52, CINCO YA EXISTÍAN** (FIT F39): `AreaSegura`,
  `EmptyHint`, `Esqueleto`, `guardado_fallido` y `FECHA_NO_DISPONIBLE`. Solo nacen `MissingImage` y
  `MissingData` (`src/components/estadosFitness.jsx`). **Una imagen nueva de Fitness va con
  `MissingImage`** o con su `onError`: `imagenesSinRespaldo()` la caza.
- 🐛 **UNA LISTA DE ARCHIVOS QUE LAS AUDITORÍAS RECORREN SE QUEDA CORTA SIN QUE NADIE LO NOTE**
  (FIT F39): `ARCHIVOS_FITNESS` (F37) no tenía la actividad (F31), la semana planificada (F32) ni la
  cola (F24), así que la F37 y la F38 **no los miraron nunca**. **Al crear un componente de Fitness,
  añadirlo a `ARCHIVOS_FITNESS`.**
- 🐛 **UNA REGLA DE LA CARGA SE APLICA TAMBIÉN A QUIEN LEE SIN CARGAR** (FIT F39, apartado 51):
  `listaDeObjetivos` se caía con un objetivo a medias. En vez de parchear campo a campo —se probó, y
  cada guardia destapaba el siguiente `null`—, **se le pasa la regla de la puerta de carga**
  (`normalizarObjetivo`), que con lo ya normalizado no cambia nada.
- ⚠️ **UN BARRIDO DE ETIQUETAS JSX SE CORTA EN EL `=>` DE UN `onChange`** (FIT F39): el primero que
  escribí daba por «sin nombre» campos que tenían su `aria-label` después del manejador.
  `etiquetasJsx()` cuenta llaves y comillas. Y la regla de «dentro de un `<label>`» se mira por la
  **posición** de la etiqueta, no por su línea.
- ⚠️ **`toLocaleDateString` NO ES IGUAL EN TODOS LOS NODE** (FIT F39): «14/09» en el iPhone y
  «14/9» con un ICU pequeño. Se comprueba la fecha, no sus ceros.

- 🚨 **LO QUE PIDE LA F38 YA ESTABA CASI ENTERO, Y ESTÁ DICHO DÓNDE** (FIT F38, `src/lib/movilFitness.js`):
  `YA_EXISTIA_F38` es una línea por apartado con quién lo resuelve —Safe Area (E3 F1), 44 px
  (EH F42), el gesto que no se pelea con el scroll (F9), temporizadores con marcas de tiempo (E3 F25
  y F7), la sesión que se recupera (F7), sonido y vibración del bus (F9), movimiento reducido (F37)—.
  Lo nuevo es poco: **«Última vez»** en el entrenamiento en vivo (la `ultimaVez()` que la F11 dejó
  escrita *"para una fase futura"*), **las props de teclado** de los campos, **las hojas que caben**,
  **volver a una lista donde estaba** y **las miniaturas perezosas**. Y `auditarMovil()` lee los
  archivos de Fitness para que nada de eso se pierda al tocar una pantalla.
- 🚨 **«ÚLTIMA VEZ» ES TEXTO, NUNCA UN VALOR PUESTO EN LA SERIE** (FIT F38, apartado 12, literal:
  *"No introducir automáticamente un dato como realizado"*). La serie sigue vacía y pendiente, y el
  recorrido lo comprueba. Sin vez anterior, `null`: no se inventa ninguna.
- 🚨 **UN CAMPO DE FITNESS LLEVA `PROPS_CAMPO_NUMERICO` O `PROPS_CAMPO_BUSQUEDA`** (FIT F38, apartados 8,
  27 y 28): sin autocorrector, sin autocompletado, sin mayúscula y con la tecla de Intro que toca.
  El `inputMode` ya lo ponía cada campo; lo que faltaba es lo que el iPhone añade por su cuenta. Un
  objeto compartido y congelado, y la auditoría caza el campo nuevo que nazca sin él.
- 🚨 **UNA HOJA DE FITNESS LLEVA `hoja-movil`** (FIT F38, apartados 22 y 23, `index.css`): tope de
  `88dvh` —la altura **visible** del iPhone— con `88vh` delante como respaldo, scroll dentro y
  `overscroll-behavior: contain`. ⚠️ **Los dos valores van en CSS**: en un `style={{}}` la segunda
  clave borra a la primera (SF F1). 🐛 **La hoja de un rango no tenía ni tope ni scroll** y **la del
  historial de un rango era la única sin sitio para la barra de inicio del iPhone** (apartado 47).
- 🔓 **VOLVER A UNA LISTA DEJA DONDE ESTABA: `useScrollAlVolver(abierto)`** (FIT F38, apartado 32,
  `src/components/scrollAlVolver.js`). En Fitness el detalle se abre **dentro** de la pantalla, así
  que la lista se repintaba con la página donde la dejó el detalle. Apunta `window.scrollY` mientras
  se ve la lista (quien hace scroll es la página, SC F1), empieza el detalle **arriba** y al cerrarlo
  lo devuelve. Está en la biblioteca, el historial, los planes y Progreso. ⚠️ **Lo guardado es un
  `ref`, nunca `app_data`** (EH F40). 🐛 **Y solo se apunta mientras se ve la lista**: el
  `scrollTo(0)` de abrir el detalle dispara un `scroll` que puede llegar antes de quitar el
  escuchador y apuntaría un 0 encima de la posición buena.
- 🐛 **FITNESS SE SALÍA 6 px DE LADO EN UN iPHONE DE 320** (FIT F38, apartado 51), y la FIT F34 solo
  medía a 375. Lo cazó **la matriz de dispositivos del recorrido** (`DISPOSITIVOS_DE_PRUEBA`: 320,
  375, 393, 430, el iPhone en horizontal, iPad y escritorio): «Entrenamiento» con su icono no cabe
  en un tercio de la barra de pestañas. **Se acorta en el catálogo** (`corto: 'Entreno'` en
  `AREAS_FITNESS`, GE F1), solo por debajo de 360 px (`min-[360px]:`), con el nombre entero en el
  `aria-label`, y el botón lleva **`min-w-0`**: un `flex-1` sin él no encoge por debajo de su texto.
- ⚠️ **CADA PANTALLA DE LA MATRIZ SE ABRE DESDE LA ENTRADA DE FITNESS** (FIT F38): desde el Historial
  no hay pestaña de Entrenamiento, así que encadenar pantallas dejaba la segunda sin abrir y la
  medida se hacía sobre la que no era. Y el diagnóstico (`quienSeSale_fit38`) **dice qué elemento
  se sale**: un «se sale» a secas no se puede arreglar.
- 🐛 **UNA COMPROBACIÓN DE SCROLL QUE PASARÍA SIN EL ARREGLO NO MIDE NADA** (FIT F38): volver de la
  ficha sin haberse movido dentro deja la página donde estaba **con o sin el hook**. Ahora se hace
  scroll dentro de la ficha antes de volver, y **quitando el hook se ponen rojas las dos** —«el
  detalle empieza arriba» y «vuelve donde estaba (900 → 300)»—.
- 🔓 **UNA COMPROBACIÓN QUE GUARDA UNA PROMESA SE MUDA CON ELLA** (FIT F38 → F20): la de la F20 buscaba
  `maxHeight` en la hoja de la explicación de un rango, y el tope pasó a ser la clase. Ahora exige
  la clase **y** que el CSS la cumpla (`88dvh` y `overflow-y: auto`), con su comprobación de que se
  pone roja al quitarla. La promesa es la misma, y ahora más fuerte.
- ⚠️ **UNA AUDITORÍA QUE QUITA COMENTARIOS TIENE QUE CONSERVAR LOS SALTOS DE LÍNEA** (FIT F38): si no,
  el número de línea que devuelve apunta a otro sitio. El `sinComentarios` de `movilFitness.js`
  **es local**: exportarlo habría sido un segundo nombre con otro significado (FIT F36).
- ⏸ **LA C-32 SIGUE SIENDO DE JOSUÉ, Y LA F38 NO LA NECESITABA** (apartados 8, 9, 26 y 27): los campos
  del entrenamiento en vivo **ya van a 16 px** —el recorrido lo mide— y no hacen zoom. Cambiar la
  letra del resto de formularios es lo que él tiene que decidir; está en `NO_EN_FIT38` y en `docs/03`.

- 🚨 **UN GUARDADO QUE NADIE LEE ES UN GUARDADO QUE PUEDE MENTIR** (FIT F37, apartado 25): `saveData`
  devuelve `{ ok, error }` desde la EH F52 y en Fitness no lo leía nadie, así que la pantalla de
  éxito celebraba un entrenamiento que quizá no había llegado a la cuenta. Ahora `guardarFitness`
  (App.jsx) **devuelve** ese resultado y `FitnessView` lo lee **por encima de sus cinco salidas y de
  su límite de error**: si falla, la pantalla de éxito lo dice junto a la acción con «Reintentar» y
  sale el aviso de siempre como **alerta** (`guardado_fallido` en `AVISOS_ACCION`, con icono, color y
  `role="alert"`). ⚠️ **Solo para Fitness**: el resto de la aplicación sigue sin leerlo, y sigue
  declarado en `NO_EN_FIT36`. Y **un guardado que va bien retira el error de antes** —el aviso se
  quedaba cinco segundos diciendo que había fallado un entrenamiento ya guardado; lo cazó el
  recorrido, y se comprobó quitando el arreglo—.
- 🚨 **TODA ANIMACIÓN DE FITNESS VIVE EN `index.css`, SE DECLARA EN `ANIMACIONES_HC` Y TERMINA CON
  `backwards`** (FIT F37, `src/lib/feedbackFitness.js`). En `index.css` respeta *"Reducir
  movimiento"* sola; con `backwards` no deja un `transform` puesto, que convertiría a su caja en el
  bloque contenedor de todo `fixed` de dentro (la regla 3 por otra puerta). `auditarMovimiento()`
  **lee el CSS de verdad**: duración declarada = escrita, dentro del rango del apartado 2 (micro
  120-220, pantalla 180-300, tarjeta 200-300), una sola curva (`--ease-premium`), ni un rastro, cada
  clase usada y ni un exceso en los 27 archivos de Fitness —`transition-all`, `duration-500`,
  `animate-bounce`, confeti—. Las tarjetas que se tocan llevan `fit-pulsable` (0,98, apartado 5)
  y **los botones destructivos no escalan**: `fit-contenido` baja la opacidad (apartado 7). Los
  `active:scale` que ya había en los botones son la escalera de `ui.jsx` (EH F50) y se quedan.
- 🐛 **UN CATÁLOGO DE DURACIONES QUE NADIE COMPARA SE QUEDA VIEJO** (FIT F37): `ANIMACIONES_HC`
  decía 420 ms para `module-enter` (son 340 desde la Fase N2) y 260 para el cambio de mes (son 220).
  La prueba de la E3 F14 solo miraba que la clase **existiera**. Ahora compara **la duración**, y
  toda barra de Fitness con `width` calculado **tiene que llevar `fit-barra`** —el barrido encontró
  seis sin ella—.
- ⚠️ **EL BRILLO DEL HEXÁGONO VA EN UN ENVOLTORIO** (FIT F37, apartado 13): `RankBadge` se recorta
  con `clip-path`, que se aplica **después** de `filter` y de `outline`, así que una sombra puesta
  en el hexágono se recortaba con él. `destacado` y `sube` envuelven; sin ellos, el hexágono sale
  exactamente como antes.
- 🔓 **SUBIR DE RANGO SE ENSEÑA, SOLO SI SE SUBE Y SOLO SI ESTÁ GUARDADO** (FIT F37, apartados 13 y
  14): `subidasDeRango()` compara el rango **sin** y **con** la sesión con el motor de la F19. **El
  primer rango no cuenta** (saldría en cada primer entrenamiento), **subir dentro del mismo rango
  tampoco** (F22) y **con el guardado fallido no se celebra**: al recargar desaparecería.
- 🐛 **LOS SERVIDORES DE VITE SE QUEDABAN VIVOS TAMBIÉN EN LINUX** (FIT F37): `vite.kill()` mata a
  `npx` y no al `node` de Vite; había **siete** en el 5199. Ahora `npx` va en su propio grupo y se
  mata el grupo, Vite arranca con `--strictPort` y el recorrido **comprueba que el puerto estaba
  libre** antes de empezar. ⚠️ Y `pgrep -f` se encuentra a sí mismo (E3 F8): para buscar un proceso,
  `ps` y comparar el ejecutable.
- ⚠️ **EL DOBLE DE SUPABASE SABE FALLAR** (FIT F37): `FALLAR_ESCRITURA` en `test-app-real.mjs` hace
  que una clave conteste 500 y no se guarde, como una cuenta sin cobertura. Con eso se prueba de
  verdad lo que pasa cuando un guardado no llega.
- ⚠️ **UNA SECCIÓN DEL RECORRIDO SE PUEDE LANZAR SOLA: `scripts/recorrido-parcial.mjs`** (FIT F37).
  Se queda con el arranque, las definiciones de las que depende la sección y todo lo que va desde el
  marcador, en otro puerto. **No sustituye a `verificar.sh`**: es para iterar sin esperar cincuenta
  minutos. ⚠️ Y en una copia aparte (`git worktree`), `node_modules` va con **`cp -al`**, no con un
  enlace: dos Vite con la misma caché `.vite` se pisan, y uno puede estar midiendo la fase de verdad.

- 🚨 **UNA PUERTA ENTRE PANTALLAS SE COMPRUEBA ABRIENDO EL ARCHIVO QUE LA CABLEA** (FIT F36,
  `src/lib/integracionFitness.js`). Dos puertas llevaban fases sin existir sin que nada fallara: el
  detalle de una sesión sabía llevar al progreso de un ejercicio (F31) y el visor de una foto sabía
  abrir su entrenamiento (F26), pero **quien las pintaba no les pasaba la función** desde el
  Historial, Tu Plan y Progreso. Cada fase probó su pantalla con la prop puesta a mano. `CONEXIONES`
  guarda una línea por puerta con el archivo y el trozo que la cablea, y la prueba lo busca — con su
  comprobación de que se pone roja al quitar el cable. Es `onDeleteMovimiento` (E3 F1) otra vez.
- 🚨 **LA SESIÓN GUARDA EL PESO CORPORAL DE SU DÍA** (FIT F36, apartado 39): las marcas con carga se
  miden relativas al peso corporal (F15), y con el del perfil de hoy **cambiar de peso reescribía los
  rangos de hace meses**. `pesoCorporal` va con el snapshot (F7); una sesión de antes usa el del
  perfil. ⚠️ **Y la regla de «qué peso es un dato» vive UNA vez**, en `fitness.js`
  (`pesoCorporalValido`): estaba copiada en la F15 y la F17.
- 🚨 **UN LÍMITE DE ERROR POR ÁREA, Y NO ESCONDE NADA** (FIT F36, apartado 47): no había ni uno en
  toda la aplicación, así que un fallo al pintar Rangos se llevaba Fitness y la barra de abajo.
  `AreaSegura` (`src/components/areaSegura.jsx`) envuelve cada área y Fitness entero, manda el error
  a `console.error` —que el recorrido cuenta— y se limpia al cambiar de área (`clave`). ⚠️ **El banco
  de renderizado no ejecuta límites de error** (`react-dom/server` no los soporta): el aspecto del
  fallo se pinta desde la instancia con el estado de `getDerivedStateFromError`.
- ⚠️ **UN NOMBRE, UNA RESPONSABILIDAD** (FIT F36, apartado 52): no había lógica duplicada, pero sí
  **tres nombres con dos significados** en las librerías de Fitness —y uno era mío, de esa misma
  fase—. Importar el que no era devuelve otra forma sin fallar. Ahora son `filtrarPorTendencia`
  (F18), `cabeceraEnSesion` (F9) y `auditarDatosFitness` (F36), y la prueba barre **todos** los
  `export function` de Fitness buscando un nombre repetido.
- 🔓 **NO HACE FALTA UN BUS DE EVENTOS, Y SE DEMUESTRA EJECUTÁNDOLO** (FIT F36, apartado 44): nada
  derivado se guarda y cada guardado crea un `fitness` nuevo, así que las cachés en `WeakMap` se
  invalidan solas. La prueba guarda, borra y recorre un flujo entero, y mira lo que cambia y lo que
  queda guardado. ⚠️ **Y la puerta de carga CONSERVA las claves que no conoce** (`...g`) a propósito:
  un campo de una versión más nueva desde otro dispositivo no puede perderse (regla 5). La garantía
  contra un derivado guardado no es que se borre: es que **nadie lo escribe** y la auditoría lo canta.
- 🔓 **AÑADIR A LA SESIÓN EN CURSO ES `anadirEjercicioASesion`** (FIT F36, apartado 17), en
  `entrenamiento.js`: al final, con la configuración del constructor y las series **«añadida»**, sin
  tocar plantilla ni catálogo, y nunca a una sesión terminada ni con un archivado.
- 🐛 **EL PESO CORPORAL DE FITNESS NO ES `perfil.peso`: ES LA ÚLTIMA MEDIDA DE SALUD** (FIT F36, y
  costó una pasada en rojo): `perfilFitness`, en `App.jsx`, lo saca de `salud.medidas` desde la F15,
  porque el peso se registra allí. Mi escenario del recorrido sembraba `perfil.peso` y la sesión
  guardaba `null` **con la aplicación bien**. Y el mismo escenario abría la plantilla con **un**
  toque: desde Tu Plan el primero abre «Tus plantillas» y el segundo esa plantilla (F6, es
  `empezarComoSea_fit7`), y `esperarTexto(/plantilla/i)` salía verde con la lista — el resto de la
  sección cayó en cascada. **Antes de sembrar un dato, preguntarle a quien lo lee de dónde lo saca**
  (la F29 lo dijo con `sesion.origen.ejercicios`).

- 🚨 **EL CATÁLOGO SE VALIDA EN BRUTO, PORQUE EL NORMALIZADOR CORRIGE EN SILENCIO** (FIT F35,
  `src/lib/validacionCatalogo.js`). `crearEjercicioCompleto` convierte «beginner» en
  «principiante», tira un entorno «Casa» y descarta un subgrupo que no existe —es su trabajo—, así
  que **validar lo normalizado no vería nada jamás** (EH F41 y F45 otra vez). `validateExerciseCatalog`
  mira `CATALOGO_BRUTO` y devuelve `{ errors, warnings, valid }`; la gravedad de cada una de sus
  **36 reglas** vive **solo** en `REGLAS_CATALOGO`. ⚠️ **Y amplía `auditarCatalogo()` de la F2: la
  LLAMA para sus ocho comprobaciones**, no las copia —hay una prueba de que todo lo que caza la F2
  lo caza la F35—.
- 🐛 **LA ESTERILLA SE PERDÍA DESDE LA F2** (FIT F35): nueve ejercicios la declaraban y no estaba en
  `EQUIPAMIENTO`, así que el normalizador la tiraba sin decir nada. Es una superficie
  (`sinMaterial`, como el suelo): con un material normal habría salido un «No tengo esterilla» que
  no cambiaría nada, porque la sustitución ya trata «suelo» como sin material (regla 8). **Un
  ejercicio nuevo del catálogo con un material que no está en la lista pone el build rojo.**
- 🚨 **UN ERROR DE CATÁLOGO PARA EL BUILD DE VERCEL; UN AVISO, NUNCA** (FIT F35, apartados 26 y 27):
  el plugin `validarCatalogoAlCompilar` de `vite.config.js` corre antes de compilar, y es **el único
  sitio que puede comprobar que una ruta de `public/` existe**. En desarrollo lo hace `main.jsx` en
  la consola —un error como `console.error`, que **el recorrido de Chromium cuenta como fallo**—.
  ⚠️ `validacionCatalogo.js` **no lee `import.meta`**: la importa también la configuración de Vite.
- 🚨 **UN EJERCICIO ARCHIVADO ES `archivado: true`, Y SIGUE EN EL CATÁLOGO** (FIT F35, apartado 37):
  `todosLosEjercicios` —la lista de lo que se puede elegir— lo deja fuera, así que desaparece de la
  biblioteca, la búsqueda y las sustituciones; `ejercicioPorId` lo sigue encontrando, así que **su
  historial se enseña con su nombre**, que es lo que la **C-36** no podía dar. Lo que ya no está en
  el catálogo sigue siendo archivado como antes. ⚠️ Y **una lista no se recorta por la longitud de
  otra**: la F33 sacaba los propios con `todosLosEjercicios(l).slice(CATALOGO_EJERCICIOS.length)`, y
  sin los archivados ese corte se habría desplazado. Ahora sale de su propia lista.
- ⚠️ **EL DIAGNÓSTICO ES SOLO DE DESARROLLO, Y POR ESO NO ES UNA PANTALLA** (FIT F35, apartado 29):
  un plegable al final de la biblioteca, detrás de `esDesarrollo()` (`import.meta.env?.DEV`, con la
  interrogación porque en el banco de renderizado no existe). Una ruta que Josué pudiera abrir sería
  lo que el apartado prohíbe, y no hay ni un botón de «arreglar»: **informa, no corrige**.
- ⚠️ **UNA LISTA CENTRAL, NI UNA COPIA** (FIT F35, apartado 34): el barrido encontró el mapa de
  papeles de la F21 escrito a mano —y su orden—; ahora se derivan de `PAPELES`. Las listas de tipos
  de la F33 y la F34 son **subconjuntos por ids** de `TIPOS_EJERCICIO`, con su comprobación.
- ⚠️ **JAVASCRIPT, NO TYPESCRIPT** (FIT F35, apartado 35 contra el 40): los tipos del `Exercise` van en
  JSDoc (`@typedef` en `ejercicios.js`). Migrar el proyecto sería el «sobreingenierizar» prohibido.
- 🐛 **UNA SUITE VERDE A LA PRIMERA SE REVISA** (FIT F35): de 120 comprobaciones, una pasaba sin mirar
  —`esDesarrollo === null || …`: en Node el `.jsx` no se puede importar, así que el respaldo era
  siempre verdad— y otra fijaba «296 avisos», una cuenta exacta que el primer ejercicio nuevo habría
  roto (EH F21). Y el plugin del build **se prueba con un catálogo roto**, no solo con el bueno: una
  garantía que solo se mide cuando no hay nada que parar no está medida.
- 🐛 **LA LISTA DE LO QUE SE ELIGE NO ES LA LISTA DE LO QUE SE LEE** (FIT F35, y lo destapó la F36
  antes de subirla): `todosLosEjercicios` deja fuera a los archivados —es lo elegible—, y la
  contribución a un músculo (F21) y el «X de Y» de Rangos (F16) **recorrían el catálogo con ella**.
  Un archivado con sesiones seguía en el rango de bíceps y **desaparecía de la lista de los que lo
  sostienen**. Una pantalla que LEE historia recorre **`ejerciciosParaLeer(propios, idsConHistoria)`**:
  lo elegible más los archivados que tienen algo registrado. ⚠️ **Al quitar algo de una lista
  compartida, mirar quién la usa para elegir y quién para leer** — son dos preguntas.

- 🚨 **LA BIBLIOTECA Y LA FICHA DE UN EJERCICIO YA EXISTÍAN, Y SE AMPLÍAN** (FIT F34, y es la
  lección de la F1 otra vez): `EjerciciosView` (F2) **es** la `ExerciseLibrary` del apartado 31 y
  `DetalleEjercicio` (F2) **es** la `ExerciseDetail`, exportadas con esos nombres. Las piezas nuevas
  viven en `src/components/bibliotecaEjercicios.jsx` y la lógica en `src/lib/bibliotecaEjercicios.js`.
  ⚠️ **Las acciones de la ficha solo existen si se le pasan**: sin `fitness` ni `onAnadir`/`onFavorito`,
  la ficha es la de consulta —así la siguen usando el selector del constructor (F3) y «Reemplazar»
  (F33)—, y un botón sin quien lo escuche sería la regla 8.
- 🚨 **LA FICHA NO CALCULA NADA** (FIT F34, apartados 20, 23-26 y 32): «Tu progreso», el objetivo,
  el rango y los últimos entrenamientos salen de **`detalleCompletoDeEjercicio`** (F29); las
  alternativas, de **`getExerciseReplacements`** (F33) —**no** de la lista cruda `sustitutos` de la
  F2, que sigue siendo el dato que lee el motor—; añadir a un entrenamiento es **`anadirEjercicio` +
  `guardarRutina`** (F3) y **no crea sesión** (apartado 21). `YA_LO_RESUELVE` guarda las funciones.
- 🚨 **LOS FAVORITOS DE EJERCICIOS NACEN EN LA F34, Y LOS RECIENTES NO SE GUARDAN** (apartados 2 y
  22): `fitness.favoritosEjercicios` es una lista de **ids** —como `favoritosPlanes`—, con su línea en
  `DEFAULT_FITNESS` y en `normalizarFitness` (regla 5), y los que apuntan a un ejercicio que ya no
  existe se limpian en **`normalizarFitnessCompleto`**, que es quien conoce el catálogo (EH F24).
  Pertenecen al ejercicio: cada variante es otro id. **Los recientes se derivan del historial**
  (`historialPorReciente`, F10): guardados, uno de una sesión borrada seguiría saliendo (E3 F37).
- 🚨 **BUSCAR MIRA TODO LO QUE SABE EL CATÁLOGO, UNA VEZ POR EJERCICIO** (FIT F34, apartados 3 y
  33): `textoBuscable` junta nombre, agarre, material (con los `sinonimos` de `EQUIPAMIENTO`:
  «cable», «peso corporal»), músculos y grupo, tipos, patrón y entorno, lo pasa por `ranura` (sin
  acentos) y lo guarda en un **`WeakMap` sobre el objeto**: si el ejercicio cambia es otro objeto y
  el texto se rehace solo. ⚠️ **«Peso corporal» es un filtro de material que no es un material**
  (`FILTRO_PESO_CORPORAL`): lo decide `sinMaterial`, **mudada de `sustitucion.js` a
  `ejercicios.js`** para que la sustitución y el filtro no puedan decir cosas distintas —y
  `sustitucion.js` la reexporta con `export { }`, nunca `export … from` (EH F17)—.
- ⚠️ **LA CADENA DE PROGRESIÓN SE ORDENA POR LO QUE PIDE CADA PASO, SIN RECORRER EL GRAFO** (FIT
  F34, apartado 18): solo para las **skills**, con la familia de `raizDe` (F33) y **cuántos
  requisitos de la familia pide cada uno** (la dificultad desempata). Así un catálogo con un ciclo
  no cuelga la pantalla —hay una comprobación con uno—. Lo que conviene dominar antes y no es de la
  familia va aparte («Antes conviene dominar»), porque las progresiones **apuntan hacia abajo** (F30).
- ⚠️ **LO QUE EL CATÁLOGO NO TIENE ESCRITO NO SE PINTA** (FIT F34, apartados 14, 17 y 28): ni el
  «final del movimiento» —ninguna ficha lo trae—, ni un reproductor sin vídeo, ni una imagen de
  fuera (solo rutas propias). Un recurso propio que no carga **lo dice** (`onError`, la F27).
- 🐛 **Y DOS COMPROBACIONES MÍAS QUE NO PODÍAN PONERSE ROJAS** (FIT F34, y son EH F42 y la F30):
  el barrido de palabras de juego miraba `COMPONENTES_FIT34`, **la tabla que declara lo que no
  hay** —la séptima vez—, y la del ciclo de progresión aceptaba `pc === null || …`, un respaldo que
  la dejaba verde sin mirar nada. Ahora la primera barre el catálogo por ids con su comprobación de
  que sigue cazando uno, y la segunda exige la cadena entera y la misma desde los dos lados.
- 🐛 **UNA REJILLA SIN COLUMNA BASE CRECE CON SU CONTENIDO EN EL iPHONE** (FIT F34, y lo cazó el
  recorrido a 375 px: la página medía 436). `grid md:grid-cols-2` deja el móvil con una pista
  `auto`, que crece hasta el ancho mínimo del contenido —y ese cálculo cuenta el nombre entero en
  una línea: `truncate` no recorta ahí—, así que cada tarjeta medía 420 px. **`grid-cols-1`**
  (`minmax(0, 1fr)`) deja encoger. El mismo patrón estaba latente en las alternativas de la F33, y
  ahora `test-biblioteca-ejercicios` barre **todas las vistas** buscándolo. ⚠️ Y la F2 no lo tenía
  porque era una lista: **al cambiar una lista por una rejilla, medir el ancho en el móvil**.
- ⚠️ **AL RENOMBRAR LO QUE SE VE, SE BARRE EL RECORRIDO** (FIT F34, y es NAV F1): la biblioteca pasó
  a llamarse «Ejercicios», la fila del grupo «Músculo» y quitar filtros «Limpiar filtros» —el texto
  literal de los apartados 2, 4 y 6—, así que tres comprobaciones de la F2 y una de la F33 (la lista
  ya se pinta de veinte en veinte) **se dieron la vuelta antes de lanzar el recorrido**, no después.
- ⚠️ **LA F34 SE CONSTRUYÓ EN UN `git worktree` MIENTRAS CORRÍA EL RECORRIDO DE LA F33**: tocar
  `src/` con Vite sirviendo la aplicación la recarga a media pasada (HMR) y da rojos que no son de
  nadie. Una copia aparte deja trabajar sin tocar lo que se está midiendo.

- 🚨 **SUSTITUIR ES UN SOLO MOTOR, Y LO LLAMAN TRES** (FIT F33, `src/lib/sustitucion.js`): la F7
  (`sustituirEjercicio` le pide la medida), la F9 (`sustitutosCompatibles` le pide la lista y ya
  **no recorre el catálogo por su cuenta**) y el constructor (`sustituirEnRutina`, por donde pasa
  también `cambiarVariante` de la F3). Una fase que proponga ejercicios parecidos **llama a
  `getExerciseReplacements`**, no escribe un quinto buscador.
- 🚨 **EL NIVEL DE COMPATIBILIDAD SALE DE PUERTAS, NO DE UNA SUMA** (FIT F33, apartado 5): con una
  puntuación sola, la máquina salía «muy similar» al press de barra. Lo que decide es **qué
  comparten** —patrón, músculo principal, forma de medirse, familia o material—, y la puntuación
  **solo ordena dentro del nivel y no se pinta nunca** (apartado 33). ⚠️ Y la forma de medirse es
  la clase de la F11 vista desde el catálogo: **carga externa, tu peso (con lastre también) o
  tiempo** (`claseDeMedida`). Por eso las flexiones son «alternativa» del press de banca.
- 🚨 **EL CATÁLOGO TIENE PATRÓN DE MOVIMIENTO DESDE LA F33**, en la línea de cada ejercicio
  (`patron`, y `unilateral`), con `PATRONES_MOVIMIENTO` y `FAMILIAS_PATRON` en `ejercicios.js`.
  ⚠️ **Isométrico, explosivo y skill NO son patrones**: son modalidades que ya estaban en `tipos` y
  `explosivo` (`modalidadesDe`). Un ejercicio nuevo del catálogo **necesita su patrón** o la
  auditoría se pone roja.
- ⚠️ **LA LISTA DE EQUIPAMIENTO DE LA F2 NO DICE QUÉ ES IMPRESCINDIBLE** (FIT F33): la búlgara pone
  «banco, silla, mancuernas». Así que `EQUIPAMIENTO` lleva `grupo` —qué puede ocupar el sitio de
  otro **dentro de la misma lista**: la silla por el banco— y `sinMaterial` (nada, suelo). ⚠️ **Los
  discos no son del grupo de la barra**: la acompañan, no la sustituyen, y con ellos dentro «no
  tengo barra» dejaba el press de banca disponible. Lo que no se puede decidir **se quita de más**.
- 🚨 **LO QUE NO SE PUEDE HACER AQUÍ BAJA A «POCO RECOMENDABLE», NO DESAPARECE** (FIT F33,
  apartados 2 y 6): en casa la máquina no se propone sola, pero está si él la pide y dice por qué.
  ⚠️ El nivel de los dos ejercicios **no cambia**: lo que baja es el nivel **en contexto**.
- 🚨 **AL SUSTITUIR: SE QUEDAN SERIES, DESCANSO Y NOTA; EL PESO NO VIAJA; SI CAMBIA LA MEDIDA, SIN
  NÚMERO Y CON AVISO** (FIT F33, apartados 11-13, `configuracionRecomendada`). «Recalcular» **no
  inventa un número**: con la misma medida, sus repeticiones siguen valiendo. ⚠️ Y la confirmación
  sale **solo si hay algo que decir** (EH F61): datos registrados, una medida que cambia, un peso
  que no se copia o un objetivo.
- 🚨 **EL PLAN DE UNA SERIE SIGUE CONGELADO, SALVO EL PESO AL SUSTITUIR** (FIT F33, **C-40**): el
  «+» de la F9 parte de `plan.peso`, así que unas mancuernas empezaban en los 60 kg de la barra.
  Lo que decía la plantilla sigue en `linea`.
- 🚨 **NADA SE TRANSFIERE AL SUSTITUIR, Y NO HACE FALTA CÓDIGO PARA ELLO** (FIT F33, apartados
  18-24): historial, progreso, rango y clasificación leen por `exerciseId` desde su fase. El
  objetivo **se queda en el original por defecto**; «Cancelar objetivo» va **en la misma
  escritura** que la sesión (E3 F26) y «Crear uno nuevo» abre el formulario de la F14 con
  `focoObjetivo`. ⚠️ **Los ejercicios no tienen favoritos**: los únicos son los de los planes (F5).
- ⚠️ **UNA ACCIÓN SE LLAMA POR LO QUE HACE** (FIT F33): el buscador de la F2 en modo elegir decía
  «Añadir» también al sustituir. `EjerciciosView` recibe ahora `accionElegir`, y al sustituir dice
  «Cambiar por».
- 🐛 **LO SEMBRADO EN CRUDO NUNCA ES IGUAL A LO GUARDADO** (FIT F33, y costó una pasada en rojo):
  la puerta de carga le pone a una sesión sus campos por defecto (`planId: null`, `descansoAuto`,
  `media`…), así que `JSON.stringify(sembrada) === JSON.stringify(guardada)` sale rojo **con el
  historial intacto**. Se compara **el contenido que se protege** (fecha, estado, ejercicios, lo
  registrado) o **lo guardado antes contra lo guardado después**, nunca la semilla contra el disco.
  ⚠️ **Y campo a campo**: la segunda pasada roja fue el ORDEN de las claves de `hecho` —la fábrica
  guarda `{ reps, duracion, peso }`— con el mismo contenido. Antes de relanzar 45 minutos de
  recorrido, **reproducirlo en Node** con la puerta de carga de verdad (`normalizarFitnessConSesiones`).
- 🐛 **`pulsar('')` PULSA EL PRIMER BOTÓN QUE HAYA, Y SALE VERDE** (FIT F33): una etiqueta que se
  busca y no aparece deja una cadena vacía, y `innerText.includes('')` es siempre verdad. «Se
  eligen las flexiones» salió verde **sin tarjeta de flexiones**. Toda etiqueta calculada se
  exige antes de pulsarla: `ok(!!etiqueta && await pulsar(etiqueta), …)`.
- ⚠️ **UN `aria-label` NO ESTÁ EN `innerText`** (FIT F33): «Volver a Reemplazar» es la etiqueta del
  botón y en pantalla se lee «← Reemplazar». Lo que no se ve se busca con `querySelector`.
- ⚠️ **LA HOJA DEL CONSTRUCTOR NO ENTRA EN EL BANCO DE RENDERIZADO** (FIT F33): es un portal, como
  `quickAdd`. Lo que lleva dentro (`ExerciseReplacement`) sí, con sus cuatro estados, y el
  recorrido comprueba que la hoja está **sobre el `body`**.

- 🚨 **UN DÍA SIN SESIÓN EN EL PLAN NO ES «DESCANSO»** (FIT F32, apartado 5): *"puede haber
  entrenamiento libre"*. Es **«Sin entrenamiento planificado»**, y la palabra vivía en **dos
  sitios** —`ESTADOS_DIA`/`DESCANSO_HOY` (F6) y `ESTADOS_ACTIVIDAD` (F31)— que se cambiaron a la
  vez. **Los ids (`descanso`) no cambian**: se renombra por fuera (FIT F1). Y los seis estados del
  apartado 31 salen **sin una palabra negativa**: *«Planificado · Sin entrenamiento registrado»*,
  *«Otro entrenamiento realizado · Planificado: Push»*, *«Entrenamiento extra»*.
- 🚨 **EL PASADO NO SE REESCRIBE, Y ESO SÍ NECESITÓ UN DATO (C-39)**: `planActivo` guarda **uno**,
  así que cambiar de plan reescribía la semana pasada. `usarPlan` y `quitarPlanActivo` —las dos
  únicas puertas— apuntan el tramo que se cierra en **`fitness.planesAnteriores`** (plan, desde,
  hasta y la **estructura** de sus días, sin ejercicios), y cada día se lee con **el plan que había
  ese día** (`tramoEnFecha` / `planificadoEnFecha`, en `tuPlan.js`). Antes del primer tramo apuntado,
  **`unknown`**: no se inventa.
- 🚨 **NO HAY UNA TERCERA SEMANA** (FIT F32, apartado 2): `planificacionSemanal.js` pide los días a
  **`semanaDelPlan`** (F6), ampliada con `lunes`, `anteriores`, `planificado` y `realizadas`, y la
  F31 lee cada fecha con el **mismo** `planificadoEnFecha`. Las sesiones de un día se agrupan con
  **`sesionesPorDia`** (`historial.js`), la de la F31 mudada: con dos agrupaciones, el mismo día
  diría una cosa en Progreso y otra en Tu Plan. Hay una comprobación que caza un recorrido propio.
- 🚨 **UNA SESIÓN SE RELACIONA CON SU DÍA POR IDS** (FIT F32, apartados 19 y 20): `planId` + el id
  del día, del `origen` (F7) o del `diaDePlan` (F8). `relacionConElDia` da `coincide`, `otro` o
  `desconocida`, y **no es `relacionConPlan` de la F10**: aquélla dice de qué plan salió, ésta si
  era el entrenamiento de ese día. ⚠️ Una plantilla suya **como plan no tiene días fijos**: sus días
  no se llaman «Planificado» —la F31 ya se negó a contarle siete a la semana—.
- 🐛 **LOS DÍAS DE UN PLAN DE LA BIBLIOTECA TENÍAN UN ID ALEATORIO EN CADA CARGA** (F5, destapado por
  la F32): `crearDiaDePlan` les ponía `uid()` porque el catálogo es código y no trae ids, así que el
  día que guardaba una sesión **ya no existía al recargar**. Es *"un id es una ranura estable"* (F2)
  en un sitio que nadie miró porque nada lo leía. Ahora es `ppl-estetico-dia-1`, su sitio en la
  semana. Lo guardado con un id viejo dice «Entrenamiento realizado»: no se sabe qué día fue.
- 🔓 **EL PRÓXIMO ENTRENAMIENTO BUSCA MÁS ALLÁ DE LA SEMANA** (FIT F32, apartado 9): la F6 devolvía
  `null` el domingo para no adivinar el ciclo, y **no hay nada que adivinar**. Su comprobación **se
  dio la vuelta**, igual que los respaldos «o Hoy toca descansar» del recorrido: ya no hace falta.

- 🚨 **«SIN REGISTRO» NO ES «DESCANSO»** (FIT F31, apartados 28 y 29, dos veces): un día sin sesión
  **no se sabe qué fue**, así que dice *«sin entrenamiento registrado»* con un guion apagado. Solo
  **el plan** autoriza a decir descanso, y se dice *«descanso del plan»*. 🔓 **Y la F32 fue más
  lejos** (su apartado 5): ni siquiera un día sin sesión en el plan se afirma como «Descanso»,
  *"porque puede haber entrenamiento libre"* — así que ahora dice **«sin entrenamiento
  planificado»**, en los dos sitios donde vivía la palabra: `ESTADOS_ACTIVIDAD` (F31) y
  `ESTADOS_DIA`/`DESCANSO_HOY` (F6).
- 🚨 **NI UN PORCENTAJE, NI UNA PUNTUACIÓN, NI UNA RACHA NUEVA** (FIT F31, apartados 8, 14, 16 y
  40): *«Entrenaste 8 de los últimos 14 días»*, nunca «82 %»; *«6 entrenamientos · 5
  planificados»*, nunca «120 %», y sin barra. La media semanal, solo con **dos semanas completas**
  y **sin la semana en curso**; y la constancia **no cuenta días de antes de su primer
  entrenamiento** — sería verdad y engañaría.
- 🚨 **LA ACTIVIDAD ES UNA LECTURA DEL HISTORIAL** (FIT F31, `actividadEntrenamiento.js`): misma
  puerta que la F10, así que se actualiza sola y **toda sesión de la actividad está en el
  Historial**. Una fase que cuente entrenamientos de un periodo llama a
  **`entrenamientosEnPeriodo`** —el bloque de la F28 ya lo hace—, y una que compare con el plan, a
  **`adherenciaDelPlan`**: solo con frecuencia definida (una plantilla activada como plan **no** la
  tiene) y contando **sus entrenamientos de la semana**, no las casillas exactas (apartado 12).
- 🐛 **«7 DÍAS» ERAN OCHO EN TODA FITNESS** (FIT F31, **C-38**): siete `addDays(hoy, -p.dias)` en
  F12, F13, F22, F28 y F29 cogían N + 1 fechas, y la frase de la constancia habría podido decir
  *«15 de los últimos 14 días»*. Ahora el primer día de un periodo lo decide **`inicioDePeriodo`**
  (`progresoEjercicios.js`), y hay un barrido que caza la forma vieja. ⚠️ Y el historial de rangos
  tenía **un segundo catálogo** (90 días para «3 meses»): ahora es un subconjunto por ids.
- 🐛 **LA «ÚLTIMA SESIÓN» DE LA F28 ERA LA MÁS ANTIGUA** (FIT F31): `guardarSesion` añade **al
  final**, y se cogía `sesiones[0]`. No se pintaba, así que no se vio. **«La última» se ordena, no
  se lee de una posición**: `historialPorReciente` / `ultimaDelHistorial`, en `historial.js`.
- 🐛 **UNA SESIÓN SIN FECHA SE MUDABA A HOY EN CADA CARGA, Y UNA REPETIDA CONTABA DOBLE** (FIT F31,
  apartados 23 y 24): la fábrica pone `todayISO()` —bien al crear— y el normalizador la llamaba
  igual **al cargar**. `fechaDeSesionGuardada` deduce el día de la marca más fiable (el inicio) y
  sin ninguna deja `''`; `sinDuplicadosPorId` quita las repetidas. **Las dos en la puerta de
  carga**, no en cada pantalla que cuenta. **La fábrica construye; el normalizador limpia lo que
  vuelve de disco** — la F5 otra vez.
- ⚠️ **UNA ETIQUETA ESPERADA DEL RECORRIDO SE CALCULA DEL ESCENARIO, NO DEL DÍA** (FIT F31): la
  sección de la F31 compara los siete días de la semana **enteros** con los que calcula a partir
  de lo que siembra y de hoy, así que pasa igual un lunes que un domingo y los dos casos se miden
  de verdad (la F23 y la F26 fueron bombas de relojería por la fecha).
- 🐛 **UNA COMPROBACIÓN QUE MIRA LA PÁGINA ENTERA SE ROMPE CUANDO OTRA FASE AÑADE UN BLOQUE
  LEGÍTIMO** (FIT F31 → F28): la de la F28 prohibía «esta semana» en toda la pantalla de Progreso,
  y la F31 puso ahí su bloque de actividad, titulado —con todo el derecho— «Esta semana». Lo que la
  F28 prohíbe es **una cifra suya dicha como semana** («3 esta semana»), y eso es lo que mide ahora,
  con su comprobación de que la sigue cazando. **Una comprobación mide lo que protege, no la pantalla
  entera** (es `[role="dialog"]` en vez del documento, de la F27, otra vez).

- 🚨 **LOS OBJETIVOS YA EXISTÍAN, Y SON LA F14** (FIT F30, apartado 2, literal: *"Si el proyecto ya
  tiene campos equivalentes: REUTILIZARLOS. No crear duplicados."*). `fitness.objetivos` existe desde
  la F14 con `tipo`, `valor`, `unidad`, `creadoEn`, `fechaObjetivo`, `estado` y `nota` — que **son**
  los siete campos del apartado 15 con otro nombre. `YA_LO_RESUELVE_LA_F14` guarda **las diez
  funciones importadas**. Y **de los nueve componentes del apartado 39, cuatro ya estaban escritos**,
  así que `DetalleObjetivo` **se amplía**: recibe el detalle completo, que **contiene** el de la F14.
- 🚨 **NO SE PREDICE NADA, Y ESO SE MIDE SOBRE LOS TEXTOS Y SOBRE EL CÓDIGO** (FIT F30, contexto y
  apartado 34, **tres veces**): ni *«te quedan 3 semanas»*, ni una fecha, ni una velocidad. Lo que sí
  se dice es *«Te faltan 3 reps»*, que **no es lo mismo**: es aritmética sobre lo que ya hay. Decir
  *cuándo* llegará es lo que prohíbe.
- 🚨 **UNA HABILIDAD NO TIENE PORCENTAJE NI GRÁFICO** (FIT F30, apartados 14 y 32): las progresiones
  del catálogo son **peldaños, no una escala**, así que contar «2 de 3 = 67 %» sería inventarse la
  escala que el apartado prohíbe. Se enseñan **como una lista** y `porcentaje` es `null`, nunca 0 —
  un 0 % se leería como «vas fatal» cuando lo que pasa es que no hay término medio que medir.
  ⚠️ Y **las progresiones apuntan HACIA ABAJO**: son lo que ya ha hecho para llegar ahí, no metas
  más duras. Antes de leer una relación del catálogo, mirar en qué sentido va.
- 🚨 **UNA SESIÓN POSTERIOR PEOR NO DESCOMPLETA UN OBJETIVO, Y SALE GRATIS** (FIT F30, apartado 27,
  con su ejemplo exacto): `valorActual` devuelve la **mejor marca histórica**, y un máximo no baja al
  añadir. ⏸ **C-36 tiene hermana: la C-37** — el `completedAt` del apartado 15 **se deriva de la
  sesión que lo superó**. Guardarlo mentiría al borrarla —el objetivo diría «conseguido» sin
  evidencia, que es lo que prohíbe el **apartado 17**— y de paso resuelve el **apartado 41** sin una
  línea: no hay nada que invalidar porque no hay copia (la F15, la F22, la F24 y la F28, quinta vez).
- 🚨 **CREAR UN OBJETIVO NO MUEVE NI UN PUNTO DEL RANGO** (FIT F30, apartado 37, literal), y se
  comprueba **de dos formas**: calculando el rango antes y después, y barriendo la librería para ver
  que **ni siquiera conoce** el motor de rangos. Una promesa en un comentario no es una garantía.
- 🐛 **DOS HERMANAS DE LA F14 QUE NO TIENEN LA MISMA FORMA** (FIT F30, y es la lección de la FORMA de
  lo que devuelve una función por enésima vez): **`cancelarObjetivo` devuelve el `fitness`
  directamente**, no un `{ ok, fitness }` como el resto, así que `reactivarObjetivo` se escribió
  igual que ella; y **`listaDeObjetivos` devuelve *progresos*, no los objetivos guardados**, así que
  `objetivoParaEjercicio` devuelve **los dos** —el formulario necesita el guardado y la pantalla el
  progreso—. Leer el campo equivocado no fallaba: dejaba la línea del entrenamiento en vivo **vacía**.
- 🐛 **UNA COMPROBACIÓN CON UN RESPALDO FLOJO ES UNA COMPROBACIÓN QUE NO PUEDE PONERSE ROJA**
  (FIT F30, y es EH F42 otra vez). La del progreso del recorrido exigía «12 / 15 reps» **o, si no,
  un «12» suelto en cualquier parte de la página** — y por ese `||` salió **verde con el escenario
  roto**: el objetivo estaba ya conseguido y la página traía un «12» de otro sitio. La de al lado,
  que sí medía, fue la que lo destapó. **Un respaldo en un `ok()` casi siempre es la comprobación
  rindiéndose.**
- 🐛 **Y EL ESCENARIO DEL RECORRIDO HEREDABA EL DEL VECINO, POR ENÉSIMA VEZ** (FIT F30, E3 F6): la
  sección de la F12/F14 siembra sus propias dominadas pronas **con una de 15 repeticiones**, que es
  justo el valor del objetivo de aquí, así que el objetivo nacía **conseguido** y *«Te faltan 3
  reps»* no podía existir. **La aplicación estaba bien.** Cada sección limpia **las sesiones Y los
  objetivos del ejercicio que va a mirar** — con los objetivos sin limpiar había además dos tarjetas
  idénticas y se abría una cualquiera. ⚠️ Y los otros dos rojos fueron **el nombre escrito de
  memoria** —es «Dominada explosiva», en singular, y lo dice el catálogo— y **`pulsar()` comparando
  el `aria-label` entero** (Ajustes · Perfil): el de una tarjeta del catálogo es «Añadir Dominadas
  pronas · Agarre prono», porque el nombre completo lleva su agarre.
- 🐛 **Y TRES BARRIDOS QUE SALTABAN CON LA TABLA QUE DECLARA LO QUE BUSCAN, EN LA MISMA FASE**
  (FIT F30, y es `NO_EN_FIT25`, `NO_EN_FIT28` y `ESTADOS_DETALLE` por quinta vez): `completedAt`,
  `motorRangos` y «predicciones» están nombrados **a propósito** en `DECISIONES_FIT30`,
  `EL_OBJETIVO_NO_TOCA_EL_RANGO` y `NO_EN_FIT30`, justamente para declarar que no se construyen. Los
  tres ponían roja la fase **con el código bien**. ⚠️ Y el cuarto —`sin_prediccion`, el id de una
  casilla de auditoría— **se excluye a mano y con su motivo**, como `cierreNutricion` y
  `appsAprendizaje`: estrechar la expresión hasta que calle sola es como se le escapa una de verdad.
  **Cada barrido lleva su comprobación de que sigue cazando uno de verdad.**

- 🚨 **«NO CREAR UNA LÓGICA NUEVA» SE CUMPLE GUARDANDO LAS FUNCIONES, NO SUS NOMBRES** (FIT F29, y es
  la F23, la F24, la F25 y la F28 por quinta vez). El contexto abre con *"No crear una nueva lógica
  de progreso. Utilizar la lógica central de Fase 11"*, y de los nueve datos del apartado 1
  **cinco ya los daba la F12**. `YA_LO_RESUELVE` guarda **las ocho funciones importadas**, con una
  comprobación de que `y.es.name === y.nombre`: renombrar una rompe la compilación (FIT F27).
- 🚨 **Y DE LOS CATORCE COMPONENTES DEL APARTADO 31, CINCO YA ESTABAN ESCRITOS** (FIT F29):
  `DetalleProgreso`, `GraficaProgreso` y `FilaHistoria` son de la F12 y `EtiquetaEstado` de la F28.
  Así que **`DetalleProgreso` se amplía, no se reescribe**: recibe el detalle completo, que
  **contiene** el de la F12 en `d.progreso`. ⚠️ Y la prueba **abre cada archivo**: una tabla que solo
  se cuenta a sí misma no demuestra nada (EH F42).
- 🚨 **UN PERIODO FILTRA LA GRÁFICA, NUNCA EL HISTORIAL NI EL RANGO** (FIT F29, apartado 12, y es la
  F22 y la F28 otra vez). Los **seis** de aquí y los **cuatro** de la F28 son **dos subconjuntos por
  ids de UN SOLO catálogo** (`PERIODOS` en `progresoEjercicios.js`): con dos catálogos, el día que
  uno cambiara «3 meses» valdría 91 días en una pantalla y otra cosa en la otra.
- ⚠️ **Y «SUFICIENTES DATOS» PARA ENTRAR POR 3 MESES SON LOS DE LA GRÁFICA** (FIT F29,
  `PUNTOS_MINIMOS_GRAFICA`), no un número nuevo: entrar y ver el hueco de «hacen falta tres
  registros» sería empezar por la pantalla vacía.
- 🚨 **EL SELECTOR DE MÉTRICA SOLO EXISTE CON DOS MÉTRICAS DE VERDAD** (FIT F29, apartado 11:
  *"No mostrar selectores inútiles"*), y cada clase conserva **su unidad**: sumar kg + reps +
  segundos sería dibujar tres cosas distintas como si fueran una (apartado 10). `graficaDeProgreso`
  **acepta ahora una `clase`**; omitida sigue usando la de la última vez, que es lo que decidió la
  F12 — se amplía la firma, no se cambia lo que ya hacía (C-34).
- 🐛 **`resumenDeEjercicio` DEVUELVE `estado`, NO `estadoNombre`** (FIT F29, y es la lección de la
  FORMA de lo que devuelve una función por enésima vez, tras `fuente` en la F22 y `confianza` en la
  F25): el nombre vive en el catálogo `ESTADOS_EJERCICIO` de la F8. Leerlo del resumen daba
  `undefined` y la etiqueta de cada sesión **se habría quedado muda para siempre**.
- 🐛 **UN PESO INVÁLIDO NO LLEGA NUNCA A LA GRÁFICA COMO `NaN`** (FIT F29, medido): `numeroONull` lo
  deja en `null`, así que la aparición **se reclasifica** de «carga» a «repeticiones» y el registro
  **no se pierde: cambia de métrica**. Es mejor que descartarlo — y deja el aviso de descartes como
  lo que es, **defensivo**, declarado con su motivo y con una prueba que lo pone rojo a mano.
- 🐛 **`variantesDe` SOLO BAJA, ASÍ QUE EL AVISO DE VARIANTES NO SALÍA DONDE IMPORTA** (FIT F29, y
  **lo cazó el recorrido**). De las dominadas **lastradas** devuelve **nada** —su `base` es la prona
  y ella no tiene hijas—, así que *«Esta variante tiene un historial separado»* aparecía estando en
  la **base** y no estando **en una variante**, que es literalmente el apartado 21: *"Si el usuario
  cambia de variante"*. La familia es **la raíz (`baseDe(ej) || ej`) más sus variantes**: «Dominadas
  / neutras / lastradas» son **hermanas**, no madre e hijas — el propio ejemplo del apartado 20.
  ⚠️ **Y la suite de Node no lo vio porque solo miraba desde la base.** Al probar una relación,
  **recorrerla en los DOS sentidos**.
- 🐛 **UNA PRUEBA QUE BARRE UN JSON ENTERO ESTÁ MIRANDO DENTRO DE LOS IDS ALEATORIOS** (FIT F29, y es
  EH F40 —«experto» contiene «xp»— con otra subcadena). La de la F12 buscaba «kg» en
  `JSON.stringify(detalle)` para demostrar que el peso corporal no inventa volumen, y ahí van los
  `sesionId`: `uid()` es `Math.random().toString(36)`, un id de ocho caracteres contiene «kg» el
  **0,5 %** de las veces y un detalle trae cuatro — **una de cada cincuenta pasadas en rojo con el
  código perfecto**, y tumbó una verificación entera. Se quitan los ids antes de barrer, con una
  comprobación de que el arreglo no tapa un «kg» de verdad.
- 🐛 **UNA GRÁFICA CON DOS PUNTOS NO SE DIBUJA, ASÍ QUE NO TIENE ETIQUETA QUE LEER** (FIT F29):
  `PUNTOS_MINIMOS_GRAFICA` son **tres**, y mi escenario del recorrido sembraba **dos por métrica**.
  El rojo no era del código. ⚠️ Y la etiqueta se lee del **`aria-label` del `<svg>`**, no de
  `innerText`: el rótulo lleva `uppercase` (E3 F8) y el `aria-label` además **trae la unidad**, que
  es lo que de verdad demuestra el apartado 10.
- 🐛 **LOS EJERCICIOS DE UNA SESIÓN VIVEN EN `sesion.origen.ejercicios`** (FIT F29, el snapshot de la
  F7), y **`sesion.ejercicios` existe y está VACÍO**. Dos escenarios míos tocaron el equivocado: uno
  dio tres rojos y el otro salió **verde sin haber corrompido nada**, que es peor (NAV F4). Lo dice
  `ejerciciosDeSesion`, que es quien lo lee. **Antes de fabricar un escenario a mano, preguntarle al
  lector de dónde saca el dato** — y comprobar que se ha construido antes de medir sobre él.
- ⏸ **EL «NOMBRE HISTÓRICO» DE UN EJERCICIO ARCHIVADO NO EXISTE, Y ES A PROPÓSITO** (FIT F29,
  apartado 28, **C-36**). La **F3** decidió que una línea guarda `exerciseId` *"y nada más del
  ejercicio — ni el nombre, ni los músculos, ni el equipamiento"*, que es lo que hace que renombrar
  uno llegue a las veinte rutinas donde esté (AS F1); y la F11 hace `nombre: ej ? ej.nombre :
  exerciseId`. Lo que ese apartado protege de verdad —los resultados y las fechas— **se conserva
  entero**; el nombre se enseña como **su id**, con la etiqueta «Ejercicio archivado». Inventarle uno
  ahora sería reescribir el pasado (F22).
- 🐛 **Y EL BARRIDO DE «NO GUARDA NADA» SALTABA CON LA TABLA QUE DICE DE DÓNDE VIENE «CARGANDO»**
  (FIT F29, y es `NO_EN_FIT28` con la IA y `NO_EN_FIT25` con XP por cuarta vez): `ESTADOS_DETALLE`
  **nombra** `app_data` justamente para declarar que ese estado es de la pantalla de carga de la
  aplicación. **Lo que se barre es el código, no la declaración**, y hay una comprobación de que el
  arreglo sigue cazando una escritura de verdad.

- 🚨 **CONECTAR NO ES MEZCLAR, Y ESO SE DEMUESTRA RECORRIENDO UNA TABLA** (FIT F28, apartado 10, con
  su ejemplo prohibido: *"Fotos + fuerza + rangos = progreso físico 82 %. Eso sería una métrica
  inventada"*). La garantía no es una promesa en un comentario: **cada bloque declara en `BLOQUES` de
  qué motor sale, y solo de uno**, así que no puede existir un número que mezcle dos sistemas. Y
  `mezclaFuentes()` barre las claves del resumen buscando una cifra combinada, con una prueba que la
  pone roja al darle una. ⚠️ **Ni una puntuación de rango en el resumen**: un número suelto de 0 a
  1000 entre seis sistemas se leería como *«mi progreso va por 520»*.
- 🚨 **LOS SEIS MOTORES YA ESTABAN, Y LA NAVEGACIÓN TAMBIÉN** (FIT F28, y es la F23, la F24 y la F25
  por cuarta vez): las cinco secciones de Progreso —Resumen, Músculos, Ejercicios, Objetivos,
  Fotos— las creó la **F12**, y los cuatro periodos del apartado 16 **son `RANGOS_GRAFICA`**. Lo que
  faltaba era el centro que las junta. Una fase que enseñe progreso **llama a
  `centroDeProgreso`**, no escribe un séptimo bloque.
- 🚨 **UN PERIODO FILTRA LO QUE SE VE, NUNCA EL RANGO NI LOS OBJETIVOS** (FIT F28, apartado 16,
  literal), y hay **dos casos, los dos correctos**: recortar las sesiones es lo suyo en Ejercicios y
  Músculos —ahí se mide la actividad del periodo, y `fitnessEnPeriodo` de la F13 es justo eso— y
  **sería un fallo** en Rangos, porque la puntuación es la mejor de las últimas cinco y el rango de
  septiembre depende de las sesiones de julio (F22, apartado 23). Está escrito en
  `LO_QUE_EL_PERIODO_NO_TOCA` con su motivo.
- 🚨 **LA LÍNEA TEMPORAL SE DERIVA, Y POR ESO NO HAY NADA QUE INVALIDAR** (FIT F28, apartados 13 y
  23): cinco tipos de evento —foto, entrenamiento, cambio de rango, objetivo creado y conseguido—,
  cada uno sacado del registro que ya existe. Borrar una sesión la quita de la línea sin que nadie
  limpie nada. Es la F15 con los rangos, la F22 con el historial y la F24 con la cola, por **cuarta
  vez en esta entrega**. ⚠️ Y **una fecha posterior a hoy no se descarta**: Josué puede fechar una
  foto a mano, y esconder un registro suyo sería la regla 8 al revés.
- ⚠️ **UN GRUPO MUSCULAR SIN DATOS NO OCUPA UN HUECO DE LA VISTA PREVIA** (FIT F28): el apartado 5 lo
  enseña en su ejemplo («Cuello · Sin datos»), pero el 2 manda *"no mostrar métricas vacías"* y el 26
  acota a cuatro. Los siete están enteros en la sección Músculos, a un toque.
- 🐛 **Y EL BARRIDO DE «NI IA» SALTABA CON LA TABLA QUE DECLARA QUE NO HAY IA** (FIT F28, y es
  `NO_EN_FIT25` con XP y «experto contiene xp» por tercera vez): `NO_EN_FIT28` **nombra** la IA
  justamente para decir que no se construye. **Lo que se barre es el código, no la tabla que declara
  lo que se busca**, y hay dos comprobaciones de que el arreglo no tapa otra aparición.

- 🚨 **PARTICIPACIÓN ≠ PESO EN EL CÁLCULO** (FIT F21, `src/lib/contribucionMuscular.js`). La
  participación es la del catálogo (50 % dorsales) y **no se suma entre ejercicios**; el peso
  normalizado ordena la lista y no se enseña. Y se usa el porcentaje **del músculo que se mira**.

- 🚨 **LA EXPLICACIÓN DE UN RANGO NO PROMETE CIFRAS** (FIT F20, `src/lib/explicacionRangos.js`):
  dice qué falta —entrenar, variedad, rendimiento—, nunca «te faltan 5 kg». Y es **un solo
  componente** (`RankExplanation`) para el global, el muscular y el de un ejercicio.

- 🚨 **QUIÉN MANDA EN UN RANGO SE DECIDE EN UN SOLO SITIO** (FIT F19, `src/lib/motorRangos.js`):
  sin sesiones, el cuestionario; con una o dos, la mezcla; con tres, solo el entrenamiento. Los
  umbrales viven en `UMBRALES_FUENTE` y hay una prueba que busca `if sesiones > 3` sueltos.
- 🚨 **Una mala sesión no baja el rango**: la puntuación es la mejor de las últimas cinco.

- 🚨 **LA LISTA DE EJERCICIOS DE UN MÚSCULO SALE DEL CATÁLOGO** (FIT F18, `src/lib/
  detalleMuscular.js`), nunca de una lista escrita a mano, y enseña también los que NO ha
  entrenado: es lo que hace real el «4 de 18 con datos».
- ⚠️ **Dos pantallas por músculo, a propósito**: la de Rangos contesta «qué nivel tengo y de dónde
  sale»; la de Progreso (F13), «cómo evoluciona mi rendimiento». Comparten el cálculo, no el sitio.

- 🚨 **UNA ESTIMACIÓN NO ES UN DATO** (FIT F17, `src/lib/clasificacion.js`). El cuestionario da un
  punto de partida; en cuanto hay **una** sesión real, manda ella —aunque salga peor—. Las
  estimaciones viven en `fitness.clasificaciones`, nunca en `sesiones`, y su confianza no es alta.
- ⚠️ **Lo que se pregunta lo decide `metricasDeEjercicio` (F14)**, no que el ejercicio admita peso.

- 🚨 **LA PANTALLA DE RANGOS NO CALCULA** (FIT F16). `src/lib/pantallaRangos.js` pide
  `rangoGlobal` **una vez** y redacta; `src/views/RangosView.jsx` dibuja. Una prueba barre la
  vista buscando umbrales, fórmulas o `score`.
- ⚠️ **Rangos no duplica el detalle muscular**: manda un foco y lo abre Progreso (el de la F13).

- 🚨 **LOS RANGOS SE CALCULAN, NO SE GUARDAN** (FIT F15, `src/lib/rangos.js`). Las fases 16 a 25 leen
  `rangoDeEjercicio`, `rangoDeGrupo`, `rangoDeSubgrupo` y `rangoGlobal`; los límites y las
  referencias están **solo** en `RANK_THRESHOLDS` y `REFERENCIAS`. Ni un `if (score > 100)` fuera.
- 🚨 **Sin datos es «Sin Rango», nunca el rango 1**, y un grupo sin entrenar **no cuenta como cero**.
  Un ejercicio aislado no da rango global: hacen falta tres grupos **y** tres ejercicios.
- ⚠️ **El hexágono es `RankBadge`** (`src/components/rangos.jsx`). Ninguna pantalla dibuja el suyo.

- 🚨 **`fitness.objetivos` guarda SOLO el objetivo** (FIT F14): conseguido, porcentaje y valor actual
  se deducen de las sesiones con la F11. **Sin datos es `porcentaje: null`, nunca 0.** Una fase que
  celebre objetivos en el entrenamiento en vivo usa `objetivosQueConsigueLaSesion`.

- 🚨 **EL PROGRESO MUSCULAR REPARTE Y VOTA, NO COMPARA** (FIT F13, `progresoMuscular.js`): peso =
  porcentaje del catálogo; votan solo los comparables de la F11; sin datos nunca es descenso; uno solo
  lleva «poca información»; varios, mayoría ponderada. **Los Rangos (F15+) no deben reutilizar este
  voto como si fuera un nivel**: mide tendencia de rendimiento, no fuerza.

- 🚨 **FITNESS → PROGRESO ES `ProgresoView`** (FIT F12), con Resumen, Ejercicios y Fotos. El progreso
  por grupo muscular (F13) y las metas (F14) **van ahí**, sin otra navegación. Y su librería,
  `progresoEjercicios.js`, **no compara nada**: todo sale de la F11.
- 🚨 **Una pantalla que enseña series de una sesión las numera como el historial** (omitidas fuera):
  la F11 guarda `numero` en cada serie. Numerar por posición contradice al historial.

- 🚨 **LA PROGRESIÓN VIVE EN `src/lib/progresion.js` Y NO SE GUARDA** (FIT F11). Progreso por
  ejercicio (F12), por músculo (F13), metas (F14), récords y rangos **llaman a
  `progresoDeEjercicio` / `aparicionesDeEjercicio` / `mejorHistorico`**. Ni un «récord» guardado en
  una sesión: si cambia una regla, todo se recalcula solo.
- 🚨 **Comparable = mismo `exerciseId` + misma clase** (carga, lastre, repeticiones, tiempo). La
  familia y los sustitutos NO son comparables. Con lastre y sin lastre, tampoco.
- ⚠️ **Menos peso y más repeticiones lo desempata el volumen de la mejor serie**: es la única
  convención de la fase. Si una fase futura la cambia, que cambie también su comprobación.

- 🚨 **EL HISTORIAL NO CUENTA NADA** (FIT F10): `src/lib/historial.js` lee `fitness.sesiones` con
  `estado === 'completada'` y saca duración, series y volumen de `resumenDeSesion` (F8) y
  planificado/realizado de la F9. **Las fases de progresión (F11-F14) leen de ahí**, no de una lista
  nueva: si una fase cuenta series por su cuenta, el historial y ella acabarán diciendo dos números.
- ⚠️ **`sesion.entorno` existe desde la F10** y se guarda al empezar. `entornoDeSesion()` lo lee y,
  para las sesiones de antes, lo deduce del plan si sigue existiendo; si no, `null`.
- ⚠️ **Borrar una sesión va por la papelera** (`'fitness.sesiones'` en `CATALOGO_PAPELERA`,
  `deleteSesionFitness` en `App.jsx`). Una fase que borre sesiones de otra forma rompe la promesa del
  aviso.

- 🚨 **EL DESCANSO VIVE EN LA SESIÓN** (FIT F9, contra lo que decidió la F7): `sesion.descanso` y
  `sesion.descansoAuto`, normalizados en `crearWorkoutSession`. La F9 lo pide como *"única fuente de
  verdad"* y para que la tarjeta de sesión en curso diga «Descansando». Uno acabado hace más de un
  minuto no se pinta (`descansoVisible`).
- 🚨 **UN EVENTO DE SONIDO SE EMITE POR SU NOMBRE CANÓNICO, Y SE COMPRUEBA QUE EXISTE** (FIT F9). La
  F7 emitía `'success'` en minúsculas: el motor no lo conocía y el fin del descanso no sonó nunca, con
  una prueba que exigía justo ese texto. Ahora `test-audio.mjs` lee la constante y exige
  `definicionEvento(valor)`. ⚠️ **Y ninguna pantalla vibra por su cuenta**: se emite, y el motor
  decide respetando 📳 de Ajustes.
- ⚠️ **La F9 NO rehízo el motor de la F7**: `entrenamientoUx.js` llama a `marcarSerie`,
  `crearDescanso`… y hay una comprobación de que no guarda nada por su cuenta. Cualquier fase que
  retoque el entrenamiento en vivo hace lo mismo.
- ⚠️ **El gesto de cambiar de ejercicio vive solo en la tarjeta del ejercicio**, con `touch-action:
  pan-y` y un umbral que exige que sea claramente horizontal. Meterlo en la tabla de series haría
  que deslizar para escribir un peso cambiara de ejercicio.

- 🚨 **LO QUE SE PUEDE DERIVAR NO SE GUARDA, Y ESO RESUELVE APARTADOS ENTEROS SIN CÓDIGO** (FIT F22).
  El apartado 3 describe un `RankHistoryEntry` y en la línea siguiente prohíbe duplicar lo
  calculable. El motor de la F19 no guarda nada, así que **el rango que había el 28 de agosto es el
  que sale de darle los datos que existían el 28 de agosto**. Con eso, **editar una sesión (17),
  borrarla (18) y añadir una nueva (19) no necesitan una línea**: un historial guardado habría
  tenido que hacer justo lo que el apartado 18 prohíbe —limpiar eventos falsos—.
- 🚨 **UN CAMBIO EXISTE SOLO SI CAMBIÓ EL RANGO, NUNCA EL SCORE** (FIT F22, apartado 7, literal):
  *"480 → 520, si ambos siguen siendo Intermedio, NO crear un evento de subida"*. Subir dentro del
  mismo rango es **otra cosa** y va en **otro campo** —«Has progresado dentro de este rango»—, no en
  un texto que se pueda leer de dos maneras (apartado 8).
- 🚨 **EL PASADO NO SE REESCRIBE, Y SALE DE LA FORMA DEL CÁLCULO** (FIT F22, apartado 12): cada punto
  se calcula **solo con lo que había hasta ese día**, así que un rango que salió de un cuestionario
  conserva su confianza baja para siempre. No es presentación: es que los datos de después no entran.
- 🚨 **UN PERIODO FILTRA LO QUE SE VE, NUNCA LO QUE SE CALCULA** (FIT F22, apartado 23), y es lo
  contrario de `fitnessEnPeriodo` (F13), donde recortar las sesiones sí es correcto. La puntuación es
  la mejor de las últimas cinco, así que **el rango de septiembre depende de las sesiones de julio**:
  recortando la entrada, el primer punto del periodo saldría con un rango que él nunca ha tenido.
- 🐛 **`rangoDeGrupo` NO DEVUELVE `fuente`, Y LLEVABA ASÍ DESDE LA F15** (FIT F22): agrega
  puntuaciones, no procedencias, así que el historial de Espalda no podía decir si un cambio venía de
  entrenamientos o de una clasificación. La regla **ya existía**, escrita dentro de
  `rangoGlobalEfectivo`: se sacó a **`fuenteCombinada()`** y ahora la llaman los dos. **Antes de
  escribir una regla que ya se aplica en otro sitio, sacarla de donde está.**
- 🚨 **LO QUE PIDE UN APARTADO PUEDE ESTAR YA ESCRITO CUATRO QUINTAS PARTES** (FIT F23, apartado 29).
  De los cinco componentes que enumera, **cuatro existían**: `RankProgressBar` es `RankProgress`
  (F15), y `RankNextStep`, `RankCoverage` y `RankConfidence` son de la F20. Y **la fórmula del
  apartado 4 también estaba resuelta**: `progresoHaciaSiguiente` mide **entre los dos umbrales**, no
  `score / 1000` —que es justo lo que ese apartado prohíbe—. Hay una comprobación que calcula las dos
  y enseña **0,567 frente a 0,448**. Lo único nuevo es la tarjeta, los puntos que faltan y qué se
  puede afirmar.
- 🚨 **UNA CIFRA EXACTA SOLO SE DICE SI EL DATO LA SOSTIENE** (FIT F23, apartados 9 y 11): la barra y
  el porcentaje se ven siempre que haya rango, pero *"Estás a 84 puntos"* **solo con entrenamientos
  detrás**. De una estimación se enseña el progreso **etiquetado** «Estimación inicial» y la frase
  honesta. ⚠️ Y no es esconder información (apartado 8): es no prometer una precisión que no hay.
- 🚨 **UN SCORE NO SE TRADUCE A KILOS NI A REPETICIONES** (FIT F23, apartados 12 y 13): combina
  varias métricas, así que *"necesitas exactamente 3 repeticiones más"* se inventa la precisión y
  *"levanta X kg"* se inventa el ejercicio. Hay un barrido sobre **todos** los textos que genera la
  fase, buscando también plazos y órdenes.
- ⚠️ **NI SIN RANGO NI EN EL MÁXIMO SE PINTA UNA BARRA** (FIT F23, apartados 6 y 7): sin rango no hay
  0 % ni «te falta X»; en el máximo, ni vacía ni llena — lo que hay que leer es «Rango máximo
  alcanzado». Y **el progreso nunca va sin la cobertura** (apartado 18): un 68 % suelto *"parece una
  medición física absoluta"*.
- 🐛 **DOS CAMPOS QUE NO EXISTÍAN Y HABRÍAN CALLADO** (FIT F23, y es la lección de la FORMA de lo que
  devuelve una función, otra vez): `progresoDeEjercicio` **no devuelve `clase`**, así que decidir si
  un ejercicio es isométrico leyéndola daba `undefined` siempre —un L-sit con la frase de
  repeticiones—; lo dice el **catálogo** (`medidas`, F2). Y la contribución devuelve **`tendencia`,
  no `tendenciaNombre`**: la línea de cada ejercicio relevante se habría quedado muda. El catálogo de
  tendencias de la F21 pasa a exportarse, en vez de escribir un segundo.
- 🐛 **UN REEMPLAZO POR TEXTO ALCANZA TODOS LOS CAMINOS DE PINTADO DEL ARCHIVO** (FIT F23, y es
  FIT F5 y GE F1 otra vez): poner la tarjeta debajo del resumen muscular la metió también en
  `MuscleSubgroupDetail`, que es **otro componente** y no tenía `siguiente` en su ámbito — reventaba
  con `siguiente is not defined`. **Lo cazó el banco de renderizado**, no el build. Le llega como
  **prop**, calculada por quien sabe qué subgrupo está abierto.
- 🚨 **HEREDAR UNA PROTECCIÓN ES HEREDARLA ENTERA: LA PUERTA **Y SU LLAVE**** (FIT F27, y es un
  fallo real de la F26 que costó **tres pasadas en rojo**). `fotos_privadas` entra en
  `protectedActions` **en la primera carga de toda cuenta** —lo hace la migración de Seguridad
  Centralizada, porque Salud ya protegía esa pestaña siempre—, así que la galería de Fitness nacía
  detrás de un PIN **que Fitness no ofrecía**: la F26 pasaba `onAddFoto: null` y la pestaña se
  quedaba en el acceso mudo de la F12. **Una pantalla a la que no se puede llegar nunca es la
  regla 8 exacta.** Ahora recibe **las mismas cinco props que `HealthView`** y enseña el mismo
  `PinGate`. ⚠️ **Y antes de dar un rojo por heredado, mirar si la sección que falla es la que
  acabas de escribir**: la achaqué dos veces a bombas de relojería de OTRAS secciones y una tercera
  a un `package.json` que toqué yo a media pasada.
- 🚨 **FIRMAR BIEN NO ES CARGAR BIEN** (FIT F27, y es el segundo fallo real de la F26). Una foto
  solo contaba como ilegible si **`getSignedPhotoUrl` fallaba**, y el caso que le pasa a Josué es el
  contrario: la firma sale y **la imagen no llega** —archivo borrado, firma caducada, sin cobertura
  a media galería—. Quedaba un `<img>` roto y la pantalla **callaba**. Lo avisa ahora la propia
  imagen (`onError` → `marcarFallida`), y **solo esa foto**: galería, visor y los dos lados del
  comparador.
- 🐛 **UN DOBLE QUE CONTESTA `{}` A TODO PUEDE ESTAR PROBANDO SOLO EL CASO MALO** (FIT F27). El de
  Supabase devolvía `…/storage/v1undefined` —**una URL válida como cadena y rota como dirección**—,
  así que **todas** las fotos salían ilegibles y el recorrido llevaba desde la F26 sin haber visto
  **ni una galería**. Ahora firma bien y sirve un PNG, y la foto rota es **una**, declarada por su
  camino: lo que se mide es que una rota no se lleve por delante a las otras tres.
- 🚨 **LA COMPARACIÓN SE AMPLÍA, NO SE REESCRIBE** (FIT F27). `compararFotos`,
  `opcionesParaComparar`, `diasEntreFechas`, `textoDeDistancia` y `puedeComparar` son de la F26 y se
  **importan**; `YA_LO_HIZO_LA_F26` guarda **las funciones**, no sus nombres. Una segunda
  `compararFotos` acabaría decidiendo el ANTES de otra manera que la primera.
- 🔓 **Y EL BLOQUE DE COMPARACIÓN DE DENTRO DE LA GALERÍA SE RETIRA** (FIT F27, y es la FIT F8 otra
  vez): existía **por falta de pantalla**, como la confirmación de «Terminar» antes del resumen. Con
  el comparador hecho, dejar los dos sería la misma función por dos puertas, y la de dentro es la
  peor. ⚠️ Y la tira de fechas **se muda** con él (E3 F17): importarla de vuelta sería un **ciclo**
  entre los dos archivos (FIT F24). Una sola dirección: la galería llama al comparador.
- 🚨 **AL INTERCAMBIAR LOS LADOS, «ANTES» Y «DESPUÉS» VIAJAN CON LA FOTO** (FIT F27, apartados 4 y
  21). El 4 pide poder intercambiarlas y el 21 pide no depender de la posición: solo caben juntos si
  el rótulo **no se queda pegado al hueco**. Si se quedara, invertir diría que junio es posterior a
  septiembre. ⚠️ Y **una comprobación lo mide por el `alt` de cada foto, nunca por el orden del
  texto** — el orden es justo lo que esta fase separa del tiempo.
- 🚨 **EL SWIPE NO EXISTE EN EL MODO DESLIZAR** (FIT F27, apartado 22, y es la FIT F9): ahí el
  arrastre horizontal **es** el divisor, y con el zoom puesto arrastrar **es** desplazar la imagen.
  Lo decide `gestosActivos()` en un solo sitio.
- 🚨 **SIN ETIQUETA DE ORIENTACIÓN NO SE AFIRMA NI QUE COINCIDEN NI QUE NO** (FIT F27, apartado 13:
  *"si no existe, no inventarlo"*): decir que los encuadres difieren **sin saberlo** es inventarlo en
  negativo. ⚠️ Y las orientaciones son **tres** —frontal, lateral, espalda—: `TAGS_FOTO` tiene cinco,
  porque *pose* y *relajado* no dicen desde dónde está hecha la foto. El subconjunto va **por ids**.
- 🐛 **UN PORTAL PONE SU CONTENIDO AL FINAL DEL `body`, ASÍ QUE `innerText` TRAE PRIMERO LO DE
  DETRÁS** (FIT F27, y es la E3 F11 otra vez). Dos comprobaciones mías salieron rojas con la
  pantalla bien: una encontraba «12 SEP 2026» en la **galería** antes que el «12 JUN» del
  comparador, y otra encontraba «músculo» en la pestaña **Músculos** de Progreso. **Lo que se mide
  es lo que se ve**: `[role="dialog"]`, no el documento.
- 🐛 **«DIFERENCIA» CONTIENE «IA»** (FIT F27, y es «experto» contiene «xp» por segunda vez): el
  barrido buscaba `'ia '` como subcadena y ponía roja la fase entera con el código bien. Con límite
  de palabra, y con dos comprobaciones que demuestran que el arreglo **no tapa nada**.
- ⚠️ **NI MINIATURAS NI PELLIZCO** (FIT F27, apartados 30 y 22): la F26 sube **una sola** versión, ya
  reducida a 1600 px, así que decir que se usan miniaturas sería decir que existe algo que no existe
  (regla 8); y el pellizco lo bloquea el `maximum-scale=1` del viewport, que es la **C-32** que tiene
  que decidir Josué. El zoom va por botones, que además es lo que pide el apartado 10.

- 🚨 **LAS FOTOS DE PROGRESO YA EXISTÍAN, Y LA F12 DEJÓ SU PESTAÑA ESPERANDO** (FIT F26). Son
  **`saludFotos`** desde la Fase 3, con el bucket privado **`progreso`**, `uploadProgressPhoto()`,
  `getSignedPhotoUrl()` y `deleteProgressPhoto()` — declarado en `MAPEO_EXISTENTE` desde la FIT F1.
  ✅ **Y ese bucket está creado y en uso**, así que esta fase **no necesitaba ningún SQL de Josué**,
  al revés que el `media` de la F8. 🔓 El comentario de la F12 lo decía: *"dejar la estructura lista
  para el sistema de fotos sin construirlo"* — una espera, no una exclusión (la F4 y la F6 otra vez).
- 🚨 **TRES DE LOS NUEVE CAMPOS DE UN MODELO PUEDEN EXISTIR YA CON OTRO NOMBRE** (FIT F26,
  apartado 2): `imageReference` es **`path`**, `photoDate` es **`fecha`** y `note` es **`nota`**, y
  los leen `deleteFoto(id, path)`, `getSignedPhotoUrl` y el bloque de Salud. El apartado dice
  *"utilizar o adaptar"*: **adaptarlo es conservar los nombres que ya funcionan**. Están en
  `CAMPOS_QUE_YA_EXISTIAN` con su porqué.
- 🚨 **Y `saludFotos` ESTRENÓ NORMALIZADOR EN LA F26** (regla 5, enésima vez): se cargaba con
  `loadData(uid, 'saludFotos', [])` **sin normalizar nada**, así que los cinco campos nuevos se los
  habría llevado el siguiente guardado. ⚠️ Y lo subido antes no pierde nada: su `createdAt` **se
  deduce de su `fecha`**, que es lo único que se sabe de ella — no se inventa una hora.
- 🚨 **UN SEGUNDO ARGUMENTO PUEDE ADMITIR DOS FORMAS, Y A VECES ES LO CORRECTO** (FIT F26): el
  bloque de Salud lleva desde la Fase 3 llamando `onAddFoto(file, nota)` con una **cadena**, y la
  galería necesita fecha, etiquetas y sesión. Cambiar la firma a secas habría roto Salud en silencio
  (E3 F29, *"antes de llamar a la cuarta hermana, mirar su firma"*), así que una cadena sigue siendo
  la nota y un objeto trae lo demás.
- 🚨 **ANTES Y DESPUÉS LOS DECIDE LA FECHA, NO EL ORDEN DE SELECCIÓN** (FIT F26, apartado 14): si
  marca primero la de septiembre y luego la de junio, **junio sigue siendo el «antes»** — al revés
  la comparación diría que ha ido hacia atrás en el tiempo. Hay una comprobación en Chromium que las
  elige justamente al revés. ⚠️ Y lo **único** que se afirma es cuánto tiempo pasó: ni análisis
  corporal, ni grasa, ni masa muscular (apartado 41, con barrido sobre todos los textos).
- 🚨 **UNA FOTO ILEGIBLE NO PUEDE LLEVARSE LA GALERÍA POR DELANTE** (FIT F26, apartado 29), y eso
  **se prueba con todas rotas**: en el recorrido el stub de Supabase no firma ninguna URL, así que
  la pantalla se mide en el peor caso. Si solo aguantara con las fotos cargadas, no serviría de nada
  el día que a Josué le falle una.
- ⚠️ **LA ORIENTACIÓN NO SE ROTA A MANO** (FIT F26, apartado 7): Safari de iOS y Chromium ya aplican
  el EXIF, así que un rotador propio **la giraría dos veces** en el único dispositivo donde se usa
  esto. Al redimensionar se conserva con `imageOrientation: 'from-image'`, y si el navegador no
  puede, **se sube el original**: peor sin comprimir que girada.
- ⚠️ **CONFIRMACIÓN SÍ, PAPELERA NO** (FIT F26, apartados 22 y 23): las fotos están **fuera del
  sistema de deshacer desde la Fase 3** —implican un archivo real en Storage y deshacer dejaría un
  huérfano—, así que el aviso dice la verdad. Y borrar una **no se lleva el grupo del día**, que
  sale gratis de que cada foto sea un registro (apartado 6).
- 🔒 **UNA PANTALLA NUEVA SOBRE DATOS PROTEGIDOS HEREDA SU PROTECCIÓN** (FIT F26, **C-35**): las
  fotos están detrás de `fotos_privadas` porque lo eligió Josué, y la fase no menciona el PIN. Con
  la sesión bloqueada, la pestaña se queda **como la dejó la F12**. Y la decisión se lee **de un
  solo sitio** (`fotosDesbloqueadas`): dos criterios sobre la misma lista acaban diciendo cosas
  distintas.
- 🐛 **Y LA MISMA BOMBA, PERO POR LA HORA: UNA CLASE EN CURSO PISA EL ESCENARIO** (FIT F26, y son
  **cuatro rojos de GE F2 que no eran de esta fase**). El motor temporal del horario **guarda su
  estado mientras una clase suena**, y ese guardado de la página que se va pisa el escenario que la
  prueba acaba de dejar: la pantalla se queda con las clases del caso ANTERIOR —que sí tenía
  choque— y el caso C) se pone rojo. La doble carga de `abrirHorario_ge2` lo tapaba para la ventana
  de las 09:00; **a las 08:35, con las clases de las 08:00 y las 08:30 sonando a la vez, volvió a
  caer**. ⚠️ Se atacó **la raíz**: si ninguna clase está en curso no hay nada que guardar, así que la
  franja del escenario se elige entre dos que **no contienen la hora actual** — y hay una
  comprobación que recorre **las 24 horas** para demostrarlo. **Lo que se mide es si se solapan, no
  a qué hora.**
- 🐛 **Y ANTES DE TOCAR NADA, SE REPRODUJO EN NODE** (FIT F26): `conflictosDelDia` con el horario
  archivado devuelve **0 choques** y `resolverDia` no saca la clase del archivado. **El motor estaba
  bien**, así que el rojo era de la pantalla —la carrera—, no del dato. Cuatro minutos de sonda
  ahorraron media hora de recorrido y evitaron «arreglar» algo que funcionaba.

- 🐛 **Y LA BOMBA DE RELOJERÍA POR FECHA, OTRA VEZ — AHORA EN EL BANCO DE RENDERIZADO** (FIT F26, y
  es la FIT F24 por segunda vez). `TarjetaProximo` salió con **cuatro renders vacíos** el primer
  **domingo** que se ejecutó: el escenario activa un plan «hoy», y como los diecisiete planes tienen
  siete días —el plan **es** la semana— **ninguno entrena en domingo**, así que no hay día siguiente
  y el componente devuelve `null` a propósito. **El componente estaba bien y llevaba así desde la
  F6.** Ahora se activa el **lunes**, que además es el caso normal. ⚠️ **Antes de dar un rojo por
  tuyo, mirar si depende del DÍA DE LA SEMANA.**

- 🐛 **EL RANGO GLOBAL NO DEVOLVÍA SU CONFIANZA, Y LLEVABA ASÍ DESDE LA F20** (FIT F25, y es la
  lección de la FORMA de lo que devuelve una función otra vez). `base()`, en `explicacionRangos.js`,
  lee `r.confianza`: el rango de un **ejercicio** la devuelve y el de un **grupo** también, pero el
  **global** no — así que `confianzaExplicada(undefined)` daba `null` y **el bloque de confianza del
  rango general no se ha enseñado nunca**. No fallaba: callaba. El arreglo es **`confianzaCombinada`
  en `motorRangos.js`**, el precedente exacto de `fuenteCombinada` (F22): agrega **el eslabón más
  flojo** con el catálogo `CONFIANZA` de la F15, **ni un score se mueve**, y las ocho suites de
  rangos siguen verdes sin tocar una comprobación. **Antes de leer un campo de un rango, mirar si
  ESE ámbito lo devuelve** — los tres no devuelven lo mismo.
- 🔓 **«NO MODIFICAR EL RANKENGINE» PROTEGE EL CÁLCULO, NO LA FORMA DE LO QUE DEVUELVE** (FIT F25,
  **C-34**). El apartado 6 pide *"la confianza real del RankEngine"* y el 35 dice *"NO modificar el
  RankEngine"*: se resolvió con la lectura que respeta las dos —ni una fórmula, ni un umbral, ni un
  cuarto nivel— y se anotó en `docs/03` sin parar.
- 🐛 **LOS EJERCICIOS RELEVANTES DEL RANGO GLOBAL SALÍAN SIEMPRE VACÍOS** (FIT F25, apartado 12).
  `ejerciciosRelevantes` devuelve `null` para `overall` **a propósito** —la F23 lo escribió: *"un
  ejercicio y el rango global no tienen músculo del que repartir"*—, así que pedírselos a la tarjeta
  del siguiente rango habría dejado la sección desaparecida **para siempre y sin un solo fallo**. Lo
  que sí tiene músculo son **los destacados**, que es justo el dibujo del apartado 13. ⚠️ Y cada uno
  se atribuye al grupo donde **MÁS participa**: `contribucionesDeMusculo` devuelve a todo el que
  tenga *algo* de ese músculo, así que la pantalla llegó a decir *«Press de banca · Abdominales»*
  teniendo Pecho dos líneas arriba.
- 🐛 **HAY DOS COBERTURAS, LAS DOS CON `texto`, Y UNA NO TRAE `fraccion`** (FIT F25): la cruda del
  motor dice *«5/7»*; la que pasó por la F16 dice *«5 de 7 grupos con datos»* **y sí la trae**.
  Reenviando la cruda, `RankCoverage` habría pintado su barra a `NaN%` con la pantalla entera
  renderizándose. Hay una casilla de auditoría que se pone roja con ella.
- 🚨 **UN DESTACADO NO PUEDE DECIR «SIN DATOS»** (FIT F25, apartado 11): entra en los destacados
  **porque tiene rango**, pero con una sola sesión la F11 no puede comparar y la F13 devuelve
  `sin_datos` —correcto para ella—, dejando *«Espalda · Intermedio · Sin datos»*, que es lo que ese
  apartado reserva para un grupo **sin** datos. Sin tendencia, la línea desaparece; el texto se
  queda donde significa algo, en la lista de los siete.
- 🚨 **DE LOS NUEVE COMPONENTES DEL APARTADO 21, SEIS YA ESTABAN ESCRITOS** (FIT F25, y es la F23 y
  la F24 por tercera vez): `RankOverviewCard` (F16), `RankCoverage` y `RankConfidence` (F20),
  `RankHistorySummary` (F22), `RankRelevantExercises` y `RankNextLevelCard` (F23). Solo nacen
  `RankDashboard`, `RankMuscleHighlights` y `RankClassificationPrompt`. ⚠️ Y la prueba **abre cada
  archivo**: una tabla que solo se cuenta a sí misma no demuestra nada (EH F42).
- ⚠️ **`RankDashboard` RECIBE LOS BLOQUES YA PINTADOS** (FIT F25, y es `ClassificationHub` de la F24
  otra vez): la tarjeta grande y los rankings viven en la vista, e importarlos desde `components/`
  sería un ciclo. Lo que aporta es **el orden**, que lee de `BLOQUES` — así la jerarquía del
  apartado 2 está escrita una sola vez y ninguna pantalla la decide.
- ⚠️ **UN `className` CON `p-0` NO GANA A UN `p-5` DEL COMPONENTE** (FIT F25, y es SF F1 otra vez):
  son la misma propiedad y decide el orden **en la hoja**, no en el atributo. El botón va dentro de
  la `Card`, con su relleno.
- 🐛 **Y UN BARRIDO NO PUEDE MIRAR LA TABLA QUE DECLARA LO QUE BUSCA** (FIT F25, enésima vez):
  `NO_EN_FIT25` **nombra** XP, logros y recompensas justamente para declarar que no se construyen,
  así que se queda fuera del barrido de palabras de juego —y se comprueba aparte que sí los nombre—.
  Lo que se barre es lo que ve Josué.
- 🚨 **ESTO NO ES IA, Y LOS UMBRALES TAMPOCO SON NUEVOS** (FIT F24, `src/lib/colaClasificacion.js`).
  El contexto abre con *"Esto NO es IA"* y el apartado 35 vuelve a excluirla: toda la prioridad sale
  de multiplicar **constantes declaradas en `PESOS`** por datos que ya existen. Y *"suficientes datos
  reales"* (apartado 6) y *"pocos datos"* (7) **ya estaban decididos**: son `UMBRALES_FUENTE` de la
  F19 —tres sesiones y una—. Un «3» escrito a mano aquí habría sido un segundo criterio, y el día que
  uno cambiara la cola y el rango dirían cosas distintas del mismo ejercicio.
- 🚨 **LA COLA NO SE GUARDA, Y ESO RESUELVE EL APARTADO 20 SIN CÓDIGO** (FIT F24, apartados 21 y 32):
  *"No guardar una cola rígida"*. Calculándola al leer **no hay nada que invalidar**, así que
  «recalcular la cola» al clasificar sale de no tener copia. Es la F15 con los rangos y la F22 con el
  historial, por tercera vez en esta entrega.
- 🐛 **UN PESO QUE NO SE PUEDE APLICAR NUNCA ES UN CONTROL DECORATIVO** (FIT F24, regla 8): el
  apartado 14 baja la prioridad de la **movilidad**, y la F17 ya devuelve `null` en `claseDePregunta`
  para esos ejercicios —*"«cuánta movilidad tienes» no tiene una referencia razonable"*—. Un face-pull
  no baja de prioridad: **no entra en la cola**. El multiplicador se retiró, con su motivo en
  `NO_EN_FIT24` y una comprobación que lo demuestra. ⚠️ Y *"calentamiento"* **no es un tipo del
  catálogo**: decidir por mi cuenta qué ejercicio lo es sería inventarme una clasificación.
- 🐛 **EL EJEMPLO DEL PROPIO ENUNCIADO EMPATABA** (FIT F24, apartado 11). Las tres dominadas —prona,
  supina y neutra— tienen **los mismos cinco subgrupos, la misma dificultad y las dos son
  compuestas**, así que el desempate por id habría elegido la **neutra**, que no es la representativa
  de nada. Lo que sí las distingue está en el catálogo: **a cuántos ejercicios está conectada** por
  `sustitutos` y `variantes`. La prona tiene **grado 9** frente a 5, 2 y 2 — es el movimiento al que
  sustituyen los demás. **Antes de desempatar por el id, buscar la señal que el catálogo ya tiene.**
- 🐛 **Y UN HALLAZGO EN LA `relevancia` DE LA F17** (FIT F24): dice sumar *"lo que implica del
  catálogo"* para medir la riqueza muscular, pero **`repartoMuscular` normaliza los pesos a 1**, así
  que esa suma vale exactamente 1 para todos y el término no distingue nada — lo único que pesa es si
  es compuesto y su dificultad. No se toca allí (movería el orden del cuestionario y sus
  comprobaciones): **la riqueza la aporta la F24**, contando subgrupos de verdad.
- ⚠️ **DE LOS SEIS COMPONENTES DEL APARTADO 27, UNO YA EXISTÍA** (FIT F24, y es la F23 otra vez):
  `ClassificationProgress` es de la F17. El apartado dice *"Crear/reutilizar"* y a continuación *"No
  duplicar"*, así que se reutiliza **con una etiqueta opcional** — el hub cuenta «recomendados» y el
  cuestionario cuenta «preguntas», y eso es un rótulo, no una barra nueva.
- 🔓 **Y LA ENTRADA DE «CLASIFICAR EJERCICIOS» PASA A SER EL HUB** (FIT F24, apartado 34, literal:
  *"Clasificar ejercicios → Cola priorizada → Seleccionar ejercicio → Cuestionario"*). Se entraba
  directamente a la primera pregunta de una tanda de catorce; ahora se entra a la cola y **elige él**.
  ⚠️ El cuestionario de la F17 **no se ha tocado**: preguntas, opciones, puntuación y guardado siguen
  siendo suyos (apartado 8).
- ⚠️ **UNA BARRA QUE LLEGA COMO COMPONENTE EN UNA PROP HACE SALTAR `test-imports`** (FIT F24): un JSX
  en mayúscula que no se importa en ese archivo. Y no se puede importar, porque vive en
  `ClasificacionView.jsx`, que a su vez importa el hub — sería un **ciclo**. Se le pasa **ya
  pintada**.
- 🐛 **`toque-44` VIVE DENTRO DE UNA CADENA** (FIT F24, y es `sinComentarios` de EH F39 otra vez):
  quitar las cadenas para comprobar lo que el código **no hace** también se lleva lo que el código
  **dice**. Para comprobar que algo SÍ está, se mira el archivo **en bruto**.
- 🚨 **UNA COMPROBACIÓN QUE SOLO PASA DE LUNES A VIERNES ES UNA BOMBA DE RELOJERÍA** (recorrido,
  y costó **45 rojos en cascada** que parecían de la FIT F23 y no lo eran). Los **diecisiete** planes
  de la biblioteca tienen **siete días**, así que el plan **es** la semana y su día 1 es el lunes
  (F6, apartado 7); el recorrido lo activa **hoy**, y entonces los días anteriores de esa semana
  salen como «antes de empezar». Un **sábado** eso deja la semana entera sin un día que abrir, y como
  **solo dos planes entrenan el sábado y ninguno el domingo**, «Empezar entrenamiento» tampoco puede
  existir. **La aplicación estaba bien**: la pasada verde de la F22 fue un viernes y la siguiente un
  sábado. Ahora la semana se prueba con el plan activado **el lunes** —que además es el caso normal y
  no lo probaba nadie— y la sesión en vivo se empieza por **el detalle de un día**, que existe
  cualquier día. ⚠️ **Antes de dar por buena una fase por un rojo del recorrido, mirar si lo que
  falla depende de la FECHA.**
- 🐛 **Y AL ARREGLARLO SALTÓ UNA COMPROBACIÓN QUE NO PODÍA FALLAR** (EH F42, enésima vez): la del
  filtro «Sin datos» de la F18 buscaba `«: Mejorando.»` en **cualquier** botón de la página, y las
  tarjetas de la lista de contribución se llaman `«Remo: Principiante, Mejorando. Ver su progreso»`
  —con el rango en medio—, así que **no encajaban jamás**: contaba cero con el filtro y sin él. La
  destapó la tarjeta de la F23, cuyos ejercicios relevantes sí tienen esa forma **y siguen ahí con el
  filtro puesto, que es lo correcto** (la tarjeta es del músculo, el filtro es de la lista). Ahora
  mide la lista de verdad y exige que el número **baje**.
- 🐛 **UNA FÁBRICA DE ESCENARIOS TIENE QUE FALLAR DICIENDO QUÉ ESTÁ MAL** (FIT F22, y costó dos
  veces en la misma fase): con un `exerciseId` que no está en el catálogo, `anadirEjercicio` no añade
  nada y la línea siguiente revienta con `Cannot read properties of undefined` doce llamadas más
  abajo. Ahora lanza con el nombre del ejercicio. **Y el id sale del catálogo, no de la memoria**:
  eran `dominadas-pronas` y `sentadilla-trasera`, y se llaman `dominada-prona` y `sentadilla-barra`.
- 🐛 **UNA PRUEBA QUE «DEMUESTRA» ALGO CON EL ESCENARIO EQUIVOCADO PASA SIN MEDIR NADA** (FIT F22).
  La que debía enseñar que recortar las sesiones cambia el rango usaba una lista **cuya primera
  sesión era la peor**: quitarla no cambiaba nada. Se rehízo con la mejor sesión **fuera** del
  periodo, que es el único caso donde se nota.
- 🚨 **UN ESTADO INTERMEDIO PUEDE SER LA ÚNICA FORMA DE NO PERDER NADA** (FIT F8, apartado 28).
  Terminar no guarda: pasa la sesión a **`finalizando`** y la guarda ahí. Sin ese estado habría que
  elegir entre **perder lo que ha revisado** o **darlo por completado sin que él lo confirme**, y el
  apartado 16 prohíbe lo segundo. ⚠️ Y el reloj se para **al entrar**, no al guardar: sumar el rato
  que pasa escribiendo la nota convertiría 45 minutos en 52 (apartado 22).
- 🚨 **UN GUARDADO IDEMPOTENTE SALE DE LA FORMA DEL DATO, NO DE UN CANDADO** (FIT F8, apartado 17,
  marcado como MUY IMPORTANTE): una sesión **ya completada se devuelve tal cual**, y `guardarSesion`
  sustituye por id desde la F7. Pulsar cinco veces deja una sola sesión, y hay una comprobación que
  lo pulsa cinco veces.
- 🚨 **UNA SERIE CUENTA SI ÉL LA MARCÓ, NUNCA POR ESTAR PLANIFICADA** (FIT F8, apartado 6), y un
  ejercicio sin ninguna hecha es **No realizado** aunque estuviera en el plan (apartado 10).
- 🚨 **UNA MÉTRICA QUE NO SE PUEDE CALCULAR NO SE ENSEÑA** (FIT F8, apartados 8 y 9): el volumen sale
  **solo** de las series con peso Y repeticiones, dice de cuántas, y sin ninguna vale `null` — unas
  dominadas a peso corporal no son «0 kg» ni «70 kg», es que no se miden así. Y ni una caloría
  quemada, que es el ejemplo del propio enunciado.
- 🔓 **UN ESTADO DECLARADO Y APAGADO SE ENCIENDE CUANDO LLEGA SU FASE** (FIT F8, y es la E3 F44 otra
  vez): el «Completado» de un día nació con `disponible: false` en la F6 porque no había sesiones que
  lo afirmaran. Ya las hay. ⚠️ Y **lo dice la sesión, no el plan**: una descartada no cuenta, y
  entrenar un día de descanso no lo convierte en completado — no tocaba.
- 🔓 **UNA CONFIRMACIÓN QUE EXISTÍA POR FALTA DE PANTALLA SE RETIRA CON LA PANTALLA** (FIT F8).
  `terminarSesion` y su aviso eran lo único que se podía poner entre pulsar Terminar y dar el
  entrenamiento por hecho; con el resumen construido, preguntar antes de enseñarlo sería un aviso
  delante de un aviso (EH F61) — y la garantía queda **más fuerte**: desde la cabecera la sesión ya
  no puede llegar a `completada`. Se retira en vez de quedarse sin quien la llame.
- ⚠️ **EL CAMPO SÍ Y EL BOTÓN NO, CUANDO NO HAY DÓNDE GUARDAR** (FIT F8, apartado 14): JosStyle tiene
  cinco buckets y **ninguno es de entrenamientos**; un sexto necesita el SQL de Josué, y hasta
  entonces «Añadir foto o vídeo» fallaría en silencio en su iPhone (Ajustes · Perfil, exacto).
  `media` existe y vale `null`, declarado en `MEDIA_PENDIENTE`.
- 🐛 **UN ESCENARIO DE PRUEBA SE CONSTRUYE DE LO QUE EL PLAN TRAE, NO DE LO QUE UNO SUPONE** (FIT F8,
  y es EH F44): marcaba **tres** series del primer ejercicio del PPL, que tiene **cuatro**, y luego
  exigía «realizado». Y dos sesiones del descarte **compartían id**, así que se fusionaban —bien— y la
  comprobación no medía lo que decía medir.

- 🚨 **EL SNAPSHOT DE UNA SESIÓN ES LA ÚNICA COPIA QUE ESTE PROYECTO SÍ DEBE HACER** (FIT F7,
  apartado 3, marcado como MUY IMPORTANTE). No contradice las veinte fases que llevan prohibiendo
  copiar: lo prohibido es duplicar **un dato que puede cambiar y del que hay una fuente viva**; una
  sesión es **historial**, y el historial se rompe si depende de algo que se edita después (E3 F28).
  ⚠️ Y **no copia el ejercicio**: guarda su `exerciseId`, así que corregir un porcentaje del catálogo
  llega también a las sesiones viejas. Lo que se congela es **la estructura**.
- 🚨 **PLANIFICADO Y REALIZADO SON DOS OBJETOS, NO UN CAMPO QUE SE PISA** (FIT F7, apartados 14 y
  20). Si el plan dice **8–12**, eso no son ocho repeticiones: él registra un 10 y la serie guarda
  `hecho.reps = 10` **conservando** `plan.reps = 8` y `plan.repsHasta = 12`. Con uno solo, la F11
  —progresión y comparación— no tendría con qué comparar.
- 🚨 **Y TRES CLASES DE SERIE: UNA DEL PLAN SE OMITE, NUNCA SE DESTRUYE** (FIT F7, apartado 19).
  `origen` dice de dónde salió y `estado` qué pasó con ella —`pendiente`, `hecha`, `omitida`—. Una
  omitida además **sale del denominador del progreso**, que es `NO_TOCA` de la E3 F24.
- 🚨 **UNA CUARTA CAPA EN LA PUERTA DE CARGA, Y `App.jsx` LLAMA A LA ÚLTIMA** (FIT F7, y ya son
  cuatro): `normalizarFitness` (F1) sabe de la forma, `normalizarFitnessCompleto` (F2) del catálogo,
  `normalizarFitnessConPlanes` (F5) de la biblioteca y **`normalizarFitnessConSesiones` (F7) del
  snapshot** — la única que conoce una serie. Sin ella el siguiente guardado se llevaba los pesos,
  las repeticiones, las series marcadas y las notas (regla 5).
- 🐛 **`musculosResumidos` DEVUELVE UNA CADENA, NO UNA LISTA, Y EL HUECO ANATÓMICO LE HACÍA `.map()`**
  (FIT F7, y es la lección de la FORMA de lo que devuelve una función, por enésima vez). Habría
  tumbado la pantalla entera del entrenamiento; lo que hacía falta era `musculosDe()`. **Lo cazó el
  banco de renderizado**, no el build.
- 🚨 **«TERMINAR» NO PUEDE LLAMARSE IGUAL EN LA CABECERA Y EN SU CONFIRMACIÓN** (FIT F7, y es la
  E3 F30 y la E3 F42 otra vez): dos botones con el mismo nombre en la misma pantalla, y aquí además
  pulsar el de arriba por error no confirmaría nada. Es **«Terminar y guardar»**.
- 🔓 **TRES PROMESAS DE FASES ANTERIORES SE DAN LA VUELTA, NO SE BORRAN** (FIT F7, y es la E3 F44).
  La F4 y la F6 declararon que «Empezar entrenamiento» no se pintaba *"si todavía no puede existir
  una acción funcional completa"*: era **una espera, no una exclusión**, y sus comprobaciones estaban
  escritas para este momento. ⚠️ Y en la **biblioteca de planes sigue sin haberlo**, por su razón de
  verdad: allí se elige **un plan**, que es una semana; entrenar es un día.
- ⚠️ **EL DESCANSO ES OTRO TEMPORIZADOR, Y NO SE GUARDA** (FIT F7, apartado 23): independiente del
  cronómetro, también de marcas de tiempo, y de la pantalla — uno de 90 segundos no tiene sentido
  recuperarlo tres horas después (EH F40). Y **no bloquea**: es una barra, con la tabla funcionando
  debajo.
- ⚠️ **EL SONIDO DEL FIN DE DESCANSO ES UNO QUE YA EXISTE, EMITIDO AL BUS** (FIT F7, apartado 25, y
  es E3 F25 palabra por palabra): la biblioteca de SO F4 no tiene ninguna campana de descanso, y un
  evento sin archivo es un sonido que no suena.
- 🐛 **UNA FÁBRICA DE ESCENARIOS QUE LLAMA A `uid()` DEVUELVE IDS DISTINTOS CADA VEZ** (FIT F7, y ya
  van dos tras GE F2): cinco comprobaciones mías pasaban los ids de una sesión a otra recién creada y
  fallaban **con el código bien**.

- 🚨 **QUÉ DÍA DEL PLAN TOCA HOY SON DOS REGLAS, Y LAS DOS HONESTAS** (FIT F6). Un plan de siete días
  **ES** la semana —su día 1 es el lunes, que es el dibujo del apartado 7, y los diecisiete de la
  biblioteca lo son— y **cualquier otro cicla desde la fecha de activación**; sin esa fecha **no se
  dibuja semana** y se dice por qué (apartado 16, literal).
- 🚨 **EL ESTADO «COMPLETADO» ESTÁ DECLARADO Y APAGADO** (FIT F6, apartado 8, que lo enumera y en el
  párrafo siguiente prohíbe inventarlo): existe con `disponible: false` y la fase en la que llega, y
  ninguna casilla lo devuelve. Es el cero que no se pinta de EH F23 en otra forma.
- 🐛 **UN DÍA ANTERIOR A LA ACTIVACIÓN NO ES UN DÍA DE DESCANSO** (FIT F6, y es un fallo real mío):
  salía como «Descanso», inventándose que ese día tocaba descansar **cuando el plan todavía no
  existía**.

- 🚨 **LA FÁBRICA CONSTRUYE; EL NORMALIZADOR LIMPIA LO QUE VUELVE DE DISCO, Y CONFUNDIRLOS BORRÓ LAS
  297 LÍNEAS DEL CATÁLOGO** (FIT F5, y es un fallo real mío). `crearDiaDePlan` construía con
  `crearRutina`, que por dentro llama a **`normalizarLinea`** — y ése **exige un `id`**, porque es la
  puerta de *lo guardado*. Las líneas de un catálogo son **fuente**, escritas a mano y sin id, así
  que **las descartaba todas en silencio**: los diecisiete planes salían con **cero ejercicios**, con
  la auditoría de ids en verde y la distribución vacía. **Antes de pasar datos escritos a mano por un
  normalizador, mirar qué exige** — lo que construye es `crearLinea`.
- 🐛 **UNA PANTALLA QUE SE PINTA POR DOS CAMINOS TIENE QUE REPARTIR TAMBIÉN SUS AVISOS** (FIT F5, y
  es GE F1 exacto). La confirmación de cambio de plan vivía en el camino de la **lista**, y «Usar
  este plan» se pulsa desde el **detalle** —que devuelve antes—: `cambiando` se guardaba y **no se
  veía nada**. Lo cazó Chromium con el build, el renderizado y las 159 comprobaciones de Node en
  verde. **Al añadir un aviso a una pantalla, contar cuántos `return` tiene.**
- 🐛 **LA REGLA DE LOS OVERLAYS LLEVABA DESDE QUE EXISTE DEPENDIENDO DE UN SALTO DE LÍNEA** (FIT F5,
  y es la lección de siempre por vigesimosexta vez). Hacía `grep "fixed inset-0"` sobre el código
  **en bruto**, así que saltó con la **cabecera** de `BibliotecaPlanesView.jsx`, que promete que sus
  menús se despliegan dentro de la tarjeta *"sin `fixed inset-0` ni portal"* — y esa vista no tiene
  un solo overlay. ⚠️ Y `PlantillasView.jsx` dice lo mismo **sin saltar, solo porque el ajuste de
  línea le partía la frase**. Ya quita los comentarios, y está comprobado que **sigue cazando un
  overlay de verdad** (EH F42).
- 🚨 **UN PresetPlan ES UNA SEMANA Y UN WorkoutPlan UNA SESIÓN** (FIT F5, apartado 1, que pide separar
  cinco conceptos sin mezclarlos). De esa distinción sale toda la fase: «Personalizar» **crea una
  plantilla por día de entreno**, no una con la semana dentro — eso habría metido los treinta
  ejercicios del PPL en el mismo entrenamiento.
- 🚨 **LO QUE SE PUEDE DERIVAR NO SE ESCRIBE, AUNQUE EL APARTADO 1 LO ENUMERE** (FIT F5). El
  apartado 10 es literal: *"No quiero porcentajes escritos manualmente si pueden calcularse"*. Así
  que un día de un plan **se convierte en una rutina del constructor** y la distribución y la
  duración salen de las funciones de la F3 — sin una segunda fórmula de minutos que se desviaría de
  la del constructor. Lo mismo con `categoria` (**es** el entorno del apartado 3) y `ordenDias` (**es**
  la posición en `dias`): dos campos para lo mismo acaban diciendo cosas distintas (E3 F44).
- ⚠️ **UNA LISTA PUEDE QUEDARSE SIN QUIEN ESCRIBA, Y ENTONCES SE DECLARA** (FIT F5). La F1 dejó
  `fitness.planes` para la biblioteca, y la biblioteca resultó ser **datos de la aplicación**, en el
  código. No se borra —quitarla del normalizador se llevaría lo guardado (regla 5)— pero va a
  `SIN_ESCRITOR` con su motivo, en vez de quedarse ahí sin que nadie sepa para qué es.
- ⚠️ **CADA CAPA DEL NORMALIZADOR SOLO PUEDE LIMPIAR LO QUE CONOCE** (FIT F5, y ya son tres):
  `normalizarFitness` (F1) sabe de la forma, `normalizarFitnessCompleto` (F2) del catálogo de
  ejercicios y `normalizarFitnessConPlanes` (F5) **de la biblioteca** — la única que puede tirar un
  favorito o un plan activo que apunten a un plan que ya no existe (EH F24). **`App.jsx` llama a la
  última**, y hay una comprobación que lo lee.
- ⚠️ **UNA PASTILLA DE FILTRO QUE SIEMPRE DEJARÍA LA PANTALLA VACÍA NO SE PINTA** (FIT F5,
  apartado 7): enumera *"2 días"* y hoy ningún plan lo es, así que **las frecuencias se derivan de
  los planes que hay** — el día que se añada uno de dos días la pastilla aparece sola. Y el recuento
  de cada una se calcula **con los demás filtros puestos**: si no, diría «6» y al pulsarla saldrían
  dos.

- 🚨 **`UserTemplate` ES `fitness.plantillas`, Y EL IDA Y VUELTA CON EL CONSTRUCTOR YA ERA
  BIDIRECCIONAL** (FIT F4, apartado 2, y es la lección más repetida del proyecto por quinta vez en
  esta entrega). Un modelo de plantilla nuevo al lado habría dejado **lo que Josué ya se ha
  construido invisible en la pantalla que se llama «Tus plantillas»**. Lo que faltaba era la
  gestión, no la arquitectura.
- 🚨 **DUPLICAR ALGO EXIGE UN ID NUEVO POR CADA PIEZA, NO SOLO PARA EL PADRE** (FIT F4, apartado 7,
  que pide comprobarlo **explícitamente**): con las líneas compartiendo id, editar una serie en la
  copia **edita la del original**. Hay una comprobación en Node y otra en Chromium que lo miden
  línea a línea.
- 🚨 **UNA LISTA NUEVA EN LA PAPELERA NO ES UNA LÍNEA, SON TRES** (FIT F4): la entrada en
  `CATALOGO_PAPELERA`, el módulo en `MODULOS_PAPELERA` **y su `if` en `snapshotAndSave`**. Sin el
  tercero el borrado **no guarda nada** y la pantalla se pinta perfecta — `snapshotAndSave` solo
  escribe lo que conoce, y no conocía `fitness`.
- ⚠️ **UN CAMPO QUE EL ENUNCIADO ENSEÑA Y NO DEJA EDITAR EN NINGUNA PARTE NO SE CONSTRUYE** (FIT F4):
  los apartados 3 y 9 pintan el «objetivo» de una plantilla y el 6, que enumera **todo** lo editable,
  no lo incluye. Va a `SIN_OBJETIVO` con su motivo, como el *"1 entrega pendiente"* de la E3 F43.
- ⚠️ **Y UN BOTÓN QUE SERÍA UNA ACCIÓN MUERTA NO SE PINTA, Y EL PROPIO ENUNCIADO LO AUTORIZA**
  (FIT F4, apartado 19): *"Si esto genera una acción muerta, es preferible NO mostrar todavía el
  botón"*. «Empezar entrenamiento» llega con el motor, en la FIT F7.
- 🐛 **`GhostBtn` NO REPARTE `aria-label`** (FIT F4, y es el `disabled` de Ajustes · Perfil otra vez):
  la confirmación de borrado necesitaba uno propio para no llamarse «Eliminar» igual que el botón del
  menú —dos nombres iguales en la misma pantalla, el fallo de la E3 F30—, así que ese va como
  `<button>` crudo. **Antes de pasarle una prop a un componente de `ui.jsx`, comprobar que la
  acepta.**

- 🚨 **LO QUE CONSTRUYE JOSUÉ SON PLANTILLAS, NO PLANES** (FIT F3, y lo dejó escrito la F1). El
  constructor guardaba en `fitness.planes` hasta que se leyó el enunciado de la F4 y, sobre todo, el
  comentario de `crearWorkoutPlan`: *"un plan y una plantilla son la misma forma: lo que cambia es si
  él lo creó (`plantillas`) o viene de la biblioteca (`planes`)"*. Escribir en `planes` habría
  mezclado sus rutinas con la biblioteca de planificaciones de la FIT F5 —y habría obligado a migrar
  al construir «Tus plantillas»—. **Antes de elegir en qué clave se guarda algo, leer lo que dijo la
  fase que creó la clave.**
- 🚨 **`Exercise` Y `WorkoutExercise` SON DOS COSAS, Y EL ENUNCIADO LO MARCA COMO CRÍTICO** (FIT F3,
  apartado 28). El ejercicio maestro *Press banca* **no puede guardar «4 series»**, porque otra
  rutina puede usar tres. Una línea de rutina guarda `exerciseId` y **nada más del ejercicio** —ni
  el nombre, ni los músculos, ni el equipamiento—, y `nombreDeLinea()` **le pregunta al catálogo**:
  así renombrar uno lo renombra en las veinte rutinas donde esté (AS F1).
- 🚨 **UN CAMPO NUEVO DE UNA LÍNEA VA A `crearWorkoutExercise`, EN `fitness.js`** (FIT F3, y es la
  regla 5 por enésima vez). `App.jsx` normaliza `fitness` **en cada carga**, así que lo que ese
  modelo no conozca **se lo lleva el siguiente guardado**: los cinco campos del constructor —`modo`,
  `repsHasta`, `duracion`, `tipoCarga`, `bloqueId`— se borraban, y un L-sit guardado a 20 segundos
  volvía como repeticiones **con la pantalla pintándose perfecta**.
- 🚨 **Y LA PUERTA DE CARGA DE `fitness` ES `normalizarFitnessCompleto()`, EN `ejercicios.js`**
  (FIT F3). La de `fitness.js` pasa los ejercicios del usuario por el modelo **reducido** de la F1
  —sin `entornos`, sin `medidas`, sin `dificultad`, sin `papel` en los músculos—, y no se puede
  arreglar allí porque importar `ejercicios.js` desde `fitness.js` sería un ciclo. Estaba latente
  desde la F2: nadie escribe todavía `fitness.ejercicios`, pero en cuanto una fase le deje crearse
  uno habría sido pérdida de datos silenciosa. **Una sola puerta, y en el archivo que tiene el
  modelo completo.**
- 🚨 **EL SELECTOR DE EJERCICIOS ES `EjerciciosView`, NO UNO NUEVO** (FIT F3, apartado 5). Pide un
  selector *"basado directamente en el catálogo de la Fase 2"* con búsqueda, filtros y navegación:
  eso ya existía. Con `onElegir`, tocar una tarjeta **añade** y te deja donde estás para seguir
  añadiendo. Un segundo buscador de ejercicios sería el duplicado de la E3 F22.
- ⚠️ **`distribucionMuscular()` ES LA FUNCIÓN DE LA DISTRIBUCIÓN, PARA TODOS** (FIT F3, apartado 19,
  que la quiere *"preparada para ser reutilizada"* en el detalle del plan, los rangos, la IA y las
  estadísticas). Devuelve **por grupo y por subgrupo**, ponderando por series, y **se deriva de los
  porcentajes de la F2**: *"No introduzcas porcentajes manuales"*.
- ⚠️ **UNA ESTIMACIÓN TIENE QUE PARECERLO** (FIT F3, apartado 20): *"No inventes una precisión falsa
  […] Puede mostrar algo como ≈ 60 min. No: 61 min 13 s."* La duración se redondea a cinco minutos y
  **el «≈» va en el texto**. Si una fase futura la afina, que no se lo quite.
- ⚠️ **«GUARDAR» NO SE APAGA CUANDO FALTA ALGO** (FIT F3, y es EH F62): un botón apagado no dice QUÉ
  corregir. Se pulsa, y la validación contesta con palabras.
- ⚠️ **QUITAR UNA LÍNEA NO USA `BotonBorrar`** (FIT F3): aquel componente promete que lo suyo va a
  Eliminados recientes y vuelve (E3 F1), y la papelera guarda elementos de una lista guardada, no
  una línea de algo que todavía no existe. Prometerlo sería mentir en pantalla.
- ⚠️ **EL BORRADOR ES DEL DISPOSITIVO, Y SE OFRECE** (FIT F3, apartado 25): vive en `localStorage`
  como el zoom del Horario (HT F4), **cada acceso en `try`** porque en una ventana privada de Safari
  `setItem` lanza (SF F1), y al volver a Entrenamiento se ofrece con Continuar o Descartar.
  Guardarlo y no volver a mencionarlo sería guardarlo para nada; recuperarlo solo le pondría delante
  algo que quizá ya no quiere.
- ⚠️ **LOS BLOQUES EXISTEN EN EL DATO Y NO EN LA PANTALLA** (FIT F3, apartado 18): `bloqueId` en la
  línea y `bloques` en la rutina, declarados en `PREPARADO_PARA`. *"NO es necesario construir una
  interfaz avanzada de bloques en esta fase"*, y un selector con un solo bloque sería un control
  decorativo.
- 🐛 **UN COMPONENTE QUE DEVUELVE `null` A PROPÓSITO NO ENTRA EN `smoke-vistas.jsx`** (FIT F3, y es
  el precedente de `BloqueRecomendado` y `Recomendados`): el arnés cuenta un render vacío como
  fallo. `ResumenConstructor` sin ejercicios no pinta nada —un «0 ejercicios · ≈ 0 min» sería el cero
  inventado de la regla 8—, así que eso se comprueba en la prueba de Node, no ahí.
- 🐛 **Y UN REEMPLAZO POR TEXTO SE CAE CON UN ESPACIO DURO** (FIT F3): el separador de los entornos
  en `EjerciciosView` es `'\u00a0· '`, no `' · '`, y el parche no encontraba el ancla. **Antes de
  anclar un reemplazo en una línea con puntuación, mirar los bytes** (`cat -A`), no cómo se ve.

- 🚨 **EL `Exercise` SE AMPLÍA, NUNCA SE SUSTITUYE** (FIT F2, apartado 1). El de la F1 conserva todos
  sus campos y suma los que faltaban; el `entorno` en singular **se absorbe** en `entornos` desde el
  normalizador, como `programaIds` en AS F1 y `absorberColeccionId` en la BL F7. Si una fase futura
  necesita un campo, **se añade también a `crearEjercicioCompleto`** o el siguiente guardado se lo
  lleva (regla 5).
- 🚨 **ENTORNO Y EQUIPAMIENTO SON DOS COSAS, Y LOS DOS SON LISTAS** (FIT F2, apartado 7, que se para
  expresamente en ello). Unas dominadas son de **gimnasio** y de **calistenia**, y en los dos sitios
  hacen falta **una barra**. De eso depende que una fase posterior pueda decir *"esto en casa no lo
  puedes hacer, prueba con esto otro"*.
- 🚨 **UN EJERCICIO NO ES SIEMPRE SERIES × REPETICIONES** (FIT F2, apartados 14 y 15): un L-sit y un
  front lever se miden en **segundos**, así que cada uno declara sus `medidas`. Y **`explosivo` va
  aparte de `tipos`** aunque lo parezca, para que el sistema no trate un muscle-up como hipertrofia
  convencional.
- 🚨 **LOS PORCENTAJES DE CADA EJERCICIO SUMAN 100, Y HAY UNA PRUEBA QUE LOS SUMA** (FIT F2,
  apartados 5 y 29). No son verdad científica —el enunciado los llama *"una estimación funcional
  coherente"*— pero de ahí saldrán la distribución muscular y los rangos, así que un ejercicio nuevo
  que no cuadre pone la verificación roja el mismo día. Y cada implicación lleva su **papel**.
- 🚨 **UN ID ES UNA RANURA ESTABLE, NUNCA UN ÍNDICE** (FIT F2, apartado 21): `press-banca-barra`. Lo
  que se guarde en un plan, una sesión o un rango apunta ahí, así que **renombrar el ejercicio no
  puede cambiarlo**.
- ⚠️ **LA RELACIÓN GRUPO → EJERCICIOS SE DERIVA** (FIT F2): no hay ni una lista `ejerciciosDePecho`,
  porque se quedaría vieja en cuanto se corrija un porcentaje. Es la lección de E3 F22 aplicada antes
  de que pase.
- ⚠️ **EL CATÁLOGO NO VIVE EN `app_data`** (FIT F2): son **datos de la aplicación**, como los grupos
  musculares — guardarlos por usuario significaría que corregir un porcentaje no le llega nunca a
  quien ya tiene cuenta. Lo que sí se guarda es lo que se cree Josué (`fitness.ejercicios`), y
  `ejercicioPorId` mira en los dos sitios.
- ⚠️ **NI UN ENLACE INVENTADO** (FIT F2, apartado 22, y es la regla 8 con D2-03): los vídeos, las
  ilustraciones y la anatomía existen como campos y valen `null`. Hay una comprobación que barre el
  JSON entero del catálogo buscando `http`, y en pantalla **se dice** que todavía no hay vídeo en vez
  de dejar un reproductor que no reproduce nada.
- ⚠️ **UN FILTRO SIN RECUENTO ES UN FILTRO QUE DEJA LA PANTALLA VACÍA SIN AVISAR** (FIT F2,
  apartado 23): cada pastilla lleva cuántos ejercicios quedarían, y la que dejaría cero se apaga.
- ⚠️ **EL NOMBRE VA EN ESPAÑOL Y EL TÉCNICO TAMBIÉN SE BUSCA** (FIT F2, apartado 20): en pantalla se
  lee *Dominadas pronas*, y *«pull up»* las encuentra igual.

- 🚨 **LO QUE PIDE UNA ENTREGA NUEVA PUEDE EXISTIR YA TRES VECES** (FIT F1, y es la lección más
  repetida del proyecto elevada a entrega entera). El enunciado pedía un módulo Fitness con un área
  de fotos de progreso y una racha en la cabecera: **el módulo es `entreno` + `calistenia` desde la
  Fase 2**, **las fotos son `saludFotos`** —la función que las sube se llama `uploadProgressPhoto()`
  y el estado vacío de Salud dice literalmente *"Todavía no has subido ninguna foto de progreso"*— y
  **la racha la lleva el motor de rachas**. Una lista nueva de cualquiera de las tres habría dejado
  lo que Josué ya tiene **invisible en su propia pantalla**. Está en `MAPEO_EXISTENTE`, con una
  comprobación por línea.
- 🚨 **UN MÓDULO SE RENOMBRA POR FUERA, NUNCA POR DENTRO** (FIT F1, y es NAV F2 por segunda vez):
  la etiqueta pasa a «Fitness» y **`entreno` y `calistenia` no se tocan** — son la clave de
  `app_data`, la de la personalización de la Fase 19 y la de la navegación. Ni una migración de
  datos.
- 🔓 **UNA CIFRA DEL ENUNCIADO PUEDE CHOCAR CON UNA DECISIÓN CERRADA, Y ENTONCES SE ESCRIBE LA
  LECTURA Y SE SIGUE** (FIT F1, **C-33**, y **la contestó él el mismo día**). El apartado 22 fija
  diez niveles de rango y **D2-02** prohíbe niveles fuera de Sonido y Rachas. Se construyó como
  **medida física, nunca premio** —no se gana usando la aplicación, no se canjea, no desbloquea
  nada, no existe sin datos, y los diez se llaman por lo que miden, jamás «Nivel 4»— y él dijo:
  *"Tienes permiso para eso que me has preguntado. Siempre: no me preguntes, porque si no paras el
  flujo."* ⚠️ **D2-02 sigue en pie para todo lo demás**: lo autorizado es el rango como medida, no
  gamificar Bienestar.
- 🚨 **ANTES DE PONER UN NÚMERO EN UN CTA, MIRAR SI LA LISTA QUE CUENTA EXISTE** (FIT F1): el
  apartado 9 propone *"Clasificar ejercicios · 0 restantes"*, y sin catálogo de ejercicios ese cero
  cuenta una lista que aún no existe. El CTA se ve, el contador no (regla 8). Igual con el chevron
  de una tarjeta: **una flecha promete navegación**, así que no se pinta hasta que lleve a algo.
- ⚠️ **UN ESTADO NEUTRO QUE EL ENUNCIADO OFRECE PUEDE SER UNA MENTIRA** (FIT F1): el apartado 6
  proponía enseñar *"0 días"* de racha. JosStyle **ya tiene un motor de rachas**, así que ese cero
  sería falso el día que lleve cuatro seguidos. Si no la tiene definida, **no se pinta nada**
  (EH F23).
- 🐛 **«EXPERTO» CONTIENE «XP»** (FIT F1, y es la EH F40 en un nombre de verdad): el barrido de
  palabras de juego buscaba subcadenas y ponía roja la escala entera **con el código bien**. Van con
  límite de palabra, y hay dos comprobaciones que demuestran que el arreglo no tapa nada.
- 🐛 **`TrainingView` ERA LA SEXTA VISTA SIN UN SOLO CASO DE RENDERIZADO** (FIT F1), tras
  `LibraryView`, `HealthView`, `NutritionView`, `EstudiosView` y `RelationView`. Se pintaba en
  producción desde la Fase 2 y no la probaba nadie. **Al tocar una pantalla, mirar primero si está en
  `smoke-vistas.jsx`.**
- 🐛 **UN ACORDEÓN CERRADO SIGUE TENIENDO SU TEXTO EN LA PÁGINA** (y por eso `pulsar('Nutrición')`
  desde Inicio pulsaba **la tarjeta de puntuación**, no el módulo): se pliega con
  `grid-template-rows: 0fr` y `overflow: hidden`, **no con `display: none`**, así que su desglose
  —«Sueño», «Entrenamiento», «Nutrición»— cuenta para `innerText`. **Buscar por texto en Inicio
  encuentra ese desglose antes que cualquier tarjeta.**

- 🔍 **APARIENCIA, AUDITADA SIN REDISEÑAR** (AC F2, v3.129.0): la estructura estaba bien y no se movió.
  🐛 **El alto contraste ya tiene interruptor** (Texto y movimiento): el motor lo aplicaba desde la A7 y
  nada lo encendía. 🐛 **«Restablecer apariencia» ya no borra el fondo** —vive dentro de `apariencia`
  desde la FO F1— y **importar un archivo sin fondo tampoco**. ⚠️ **Al meter un campo nuevo dentro de
  un objeto que otro botón «restablece» o «importa» entero, mirar ese botón**: es la regla 5 con otra
  cara. `scripts/test-apariencia.mjs` lo vigila.
- 🧹 **AJUSTES YA NO TIENE LA CATEGORÍA ACCESIBILIDAD** (AC F1, v3.128.0, pedido por Josué): su
  pantalla solo decía que sus opciones estaban en Apariencia. **Sus palabras del buscador se mudaron**
  a *Tamaño de texto y densidad*, y `test-buscador` comprueba que **ninguna entrada lleva a una
  categoría de Ajustes que no exista**. ⚠️ **No se crea una sección de Accesibilidad hasta que haya
  funciones propias que la justifiquen** (su criterio). 🐛 Y destapó que **el alto contraste no tiene
  interruptor en ninguna pantalla**, aunque el motor lo aplica y aquella pantalla decía que estaba en
  Apariencia: es de la AC F2.
- 🚨 **LA FRANJA BORROSA DE ARRIBA DE LOS HUBS ERA SU CABECERA, Y EL REBOTE NO ERA EL FALLO** (v3.129.1,
  vídeo de Josué; deshace la v3.127.1). La cabecera fija de Bienestar, Vida y Gestión llevaba el color
  de la barra de abajo con `blur(20px)`, y sobre su foto de fondo era un rectángulo desenfocado: la
  quería *"transparente totalmente, como un cristal"*. Ahora **no pinta nada y sigue `sticky`** (SC F1),
  y lo que tapaba lo hacen las tarjetas: **se recortan con una máscara justo en el borde de la
  cabecera** (`useFundidoBajoCabecera`, `mascaraBajoCabecera`, C-50). 🐛 **Y la v3.127.1 había cortado
  el rebote** (`overscroll-behavior-y: none`) por ese diagnóstico equivocado: en su iPhone (414 × 896)
  **los tres hubs caben enteros —0 px que desplazar—**, así que se quedaron clavados (*"ahora ya no
  puedo ni scrollear en las de en medio"*). **El rebote no se vuelve a cortar**: la casilla
  `con_rebote` de `condicionSF` se pone roja. ⚠️ **Antes de quitar un comportamiento para arreglar algo
  que se ve mal, medir si la pantalla se puede mover sin él**, y una captura quieta no dice qué capa es:
  pedir un vídeo o medir cada capa.
- 🚨 **UN `className` NO ES UNA PRUEBA DE NADA, Y ESTO COSTÓ CARO** (SF F1). La lupa se declara
  `fixed`… y **nunca lo ha estado**: `.toque-44` —el área táctil de la E3 F1— pone
  `position: relative`, misma especificidad, y `index.css` va después de las utilidades de Tailwind.
  Desde entonces **se iba con el scroll** (lo que Josué reportó, y que yo di por bueno leyendo el
  `className`) y **ocupaba 36 px que empujaban el contenido de TODAS las pantallas**.
  ⚠️ **Y solo la lupa, no el botón de sugerencias**: aquél pone su `fixed` en un `<div>` envoltorio
  que no lleva `.toque-44`. Escribí primero que eran los dos —medí uno y extrapolé al otro—, que es
  el mismo error que esta fase denuncia. **Lo que decide no es usar las dos clases, sino tenerlas en
  el MISMO elemento.**
  ⚠️ Lo destapó **medirlo**: `getComputedStyle(lupa).position` decía `relative`. Arreglado con
  `:where(.toque-44)`, que tiene especificidad cero. **Antes de afirmar que algo está posicionado,
  preguntárselo al navegador, no al atributo.**
- 🚨 **TODAS LAS PRUEBAS CORREN EN CHROMIUM Y LA APLICACIÓN SOLO SE USA EN UN iPHONE** (SF F1). Lo
  que los dos navegadores resuelven distinto **sale verde en la verificación y mal en su pantalla**,
  y así estuvo el acordeón desde la v1.21.0. `src/lib/safari.js` guarda los patrones concretos que
  este código usa, lo que se arregló, **y lo que se miró y estaba bien** — sin esa última lista, la
  siguiente sesión vuelve a barrer lo mismo.
- ⚠️ **EN UN OBJETO DE ESTILO DE REACT, DOS CLAVES IGUALES NO SON UN RESPALDO** (SF F1): la segunda
  borra a la primera. El truco de `min-height: 100vh` seguido de `100dvh` **solo funciona en CSS**,
  y por eso vive en `index.css` (`.alto-visible`), no en un `style={{}}`.
- ⚠️ **COMPROBAR QUE `localStorage` EXISTE NO ES COMPROBAR QUE DEJA ESCRIBIR** (SF F1): en una
  ventana privada de Safari `setItem` **lanza**, y como esa escritura iba antes del aviso, **no era
  que se perdiera la marca: es que no llegaba el aviso**.

- 🚨 **EL CUADRADO VACÍO DE LA TARJETA DESPLEGABLE ERA `min-height: auto`, Y NINGUNA DE LAS 19 578
  COMPROBACIONES PODÍA VERLO** (SC F1). Un elemento de rejilla se niega a encogerse por debajo de su
  contenido, así que con la fila a `0fr` hay dos órdenes contradictorias: **Chromium resuelve a favor
  de la fila y Safari a favor del contenido**. Por eso funcionaba en el ordenador y fallaba en el
  iPhone —y **todas las pruebas corren en Chromium**—. `minHeight: 0` es la causa, no un parche. Hay
  una **regla invariante nueva** que caza al siguiente acordeón que nazca sin él. ⚠️ Y la lección que
  va más allá de este fallo: **cuando algo falla solo en el móvil, sospechar de dónde los dos
  navegadores resuelven distinto**, no de un tamaño de pantalla.
- 🚨 **QUIEN HACE SCROLL DECIDE CUÁL ES EL ARREGLO** (SC F1): aquí es **la página entera**, así que la
  cabecera es `sticky` y no un contenedor con `overflow` propio — ése obliga a calcular una altura a
  mano, y la del iPhone cambia con la barra de Safari. ⚠️ Y la banda **se sale de su caja** con margen
  negativo y el mismo relleno de vuelta: tapa el hueco por el que subían las tarjetas **y la cabecera
  no se mueve ni un píxel** al empezar a desplazar.
- ⚠️ **UNA FASE DE SCROLL NO ENCOGE EN LA CLASE COMPARTIDA** (SC F1): `.hub-card` la usan las
  plaquitas de otras pantallas (E3 F16), así que el compactado va en `HubView.jsx` — es la lección de
  `ToggleTab` en GE F1.
- 🚨 **ATRÁS PREGUNTABA A QUÉ ÁREA PERTENECE EL MÓDULO, NO DE DÓNDE VENÍAS** (NAVO F1, y era **una
  línea**: `destinoVuelta = … : areaActual.id`). No era un fallo de Productividad ni de Tareas: era de
  **todos los módulos a la vez**, porque la regla estaba escrita una sola vez y era la equivocada.
  Ahora `src/lib/navegacion.js` guarda **la lista de por dónde has pasado** y `tab` es el último de
  la pila, así que el `switch`, el buscador, el deep-link y las vistas no se enteran de nada.
- 🚨 **LA BARRA DE ABAJO REINICIA EL RECORRIDO; ABRIR ALGO LO APILA** (NAVO F1). Son dos navegaciones
  distintas: si la barra apilara, atrás desharía el recorrido de pestañas y se darían vueltas. Y
  **abrir algo que ya está en la pila recorta en vez de duplicar**, que es como no hay bucles.
- 🔓 **`vueltaBusqueda` DESAPARECE ABSORBIDO, Y ESO ES LA SEÑAL DE QUE LA PIEZA ERA LA CORRECTA**
  (NAVO F1). La BI F4 guardaba **un** origen, solo para el buscador, con un efecto que lo borraba al
  navegar porque un rastro suelto caduca mal. Con la pila no hay nada que borrar: el origen **es** la
  posición anterior. **Dos memorias del origen acabarían diciendo cosas distintas.**
- ⚠️ **NI EL RECORRIDO NI LA PANTALLA ABIERTA SE GUARDAN EN `app_data`** (NAVO F1, y EH F40 lo dijo
  primero): por dónde has pasado es de la sesión. Guardarlo te devolvería a media ruta de anteayer al
  abrir la aplicación.
- 🐛 **Y LA VIGÉSIMA VEZ DE LA LECCIÓN DE SIEMPRE, dos veces en el mismo turno** (SC F1 y NAVO F1):
  un barrido que comprueba que el código **no hace** algo tiene que quitar **los comentarios y las
  cadenas**. Saltaron el comentario que promete que no hay ningún `@media` y la frase de `NO_HACE`
  que dice *"No guarda nada en `app_data`"*.

