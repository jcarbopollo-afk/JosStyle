## Qué es esto

Una **PWA personal** ("sistema operativo personal") para **Josué**, 16 años: salud, sueño,
nutrición, calistenia, fútbol, estudios, negocio, economía, productividad, objetivos, diario,
biblioteca, relación de pareja (privada), bienestar digital, fe, calendario, estadísticas,
predicciones y logros. La IA **analiza y sugiere, nunca decide**.

**El nombre oficial y definitivo es JosStyle.** *JC Fitness*, *JC Lifestyle* y *JC STYLE* son nombres
históricos: aparecen en `CHANGELOG.md` y dentro de `especificaciones/` porque son historia y
transcripción literal, pero **no se usan en código nuevo, documentación nueva ni interfaz**.

**Estado:** `package.json` **v3.161.3**. Vite + React 18 + Tailwind + Supabase + una función
serverless en Vercel que hace de proxy a Anthropic.

🏁 **Y LA ENTREGA 4 —FITNESS, 45 FASES— ESTÁ CERRADA: 45 de 45.** Josué la pasó el 2026-09-13 —33 251 líneas—
para convertir Entrenamiento en una aplicación de fitness completa. ⚠️ **El documento va del revés y
él lo avisó** (*"he puesto las fases al revés bro"*): la F45 abre el archivo y la F1 lo cierra, así
que el índice con la línea de cada fase está en **`docs/12_ENTREGA4_FITNESS_ORDEN.md`** y **se
construye de la F1 a la F45**. **Hechas las 45 (v3.83.0 → v3.127.0)**, y 🚨 **no hay una F46**: el apartado 63 de la última
dice *"NO continuar automáticamente con otra fase. No crear una Fase 46"* (C-49). ⚠️ **Y la F9–F21 las construyó la OTRA
conversación**, que comparte `main`: F9 (UX del entrenamiento en vivo), F10 (historial), F11
(progresión), F12 (progreso por ejercicio), F13 (por grupos musculares), F14 (objetivos), F15–F21
(el sistema de rangos entero). La **F22 (historial y evolución de rangos, v3.104.0)** es de aquí.
🚨 **Antes de construir nada, `git fetch origin main`**: esta sesión llegó a tener una F9 entera
escrita **que ya estaba hecha y mejor** —la suya destapó dos fallos reales de mi F7—, y se descartó.

🎬 **Y EL MOTION SYSTEM: 21 FASES (F0–F20), 🏁 TERMINADO Y SELLADO (v3.150.0).** Josué lo pasó el 2026-10-04 —17 913
líneas— para construir *"el sistema de movimiento de Jos Style"*, y dijo: *"Están desordenadas, pero
ordenadlas. Y volverás y ejecutarás todas y no pares hasta acabarlo. Y cuando se te acabe el límite y
se te vuelva a restablecer, sigue."* El índice con la línea de cada fase está en
**`docs/13_MOTION_SYSTEM_ORDEN.md`** (el archivo empieza por la F16 y trae la F2 y la F11 repetidas,
C-51), y **se construye de la F0 a la F20**. **Hechas la F0 (v3.130.0)** —el mapa, la auditoría y el
plan—, la **F1 (v3.131.0)** —el motor—, la **F2 (v3.132.0)** —la navegación—, la **F3 (v3.133.0)**
—las microinteracciones—, la **F4 (v3.134.0)** —los datos que cambian—, la **F5 (v3.135.0)** —los gestos—, la
**F6 (v3.136.0)** —la profundidad y las capas—, la **F7 (v3.137.0)** —la continuidad espacial—, la **F8
(v3.138.0)** —la física y la interacción directa—, la **F9 (v3.139.0)** —los estados y el feedback— y la
**F10 (v3.140.0)** —el diseño que cambia: listas y desplegables— , la **F11 (v3.141.0)** —el orquestador—, la **F12 (v3.142.0)** —la accesibilidad del
movimiento—, la **F13 (v3.143.0)** —el rendimiento—, la **F14 (v3.144.0)** —el lenguaje del movimiento: curvas, ritmo y firma— la **F15 (v3.145.0)** —el movimiento en cada contexto físico: áreas seguras, girar y el teclado— la **F16 (v3.146.0)** —los estados del sistema: carga, error, sin conexión y guardado— la **F17 (v3.147.0)** —los datos que cambian: cifras, barras, gráficas y rankings— la **F18 (v3.148.0)** —el sistema revisado como un todo: pulido y lenguaje de marca— la **F19 (v3.149.0)** —el QA: el sistema entero forzado, auditado y con su regresión— y la **F20 (v3.150.0)** —la consolidación, los contratos y el sellado—, que 🏁 **CERRÓ EL MOTION SYSTEM: MOTION SYSTEM — SEALED**. 🚨 **No hay una F21** (*"No generar una FASE 21 del Motion System"*): lo que venga entra como extensión, arreglo o funcionalidad nueva dentro de esta arquitectura.
Lo que vale para cualquier cambio a partir de hoy:
- 🔒 **MOTION SYSTEM — SEALED, Y EL SELLO SE CALCULA** (F20, `src/lib/contratosMotion.js`): `auditoriaSellado` junta la
  auditoría total (F18), la del QA (F19) y la de la F20 —el mapa definitivo con los nombres que existen, una sola fuente
  por categoría, nada repetido ni muerto, el legado retirado, los diecinueve contratos con su garantía, los diez
  antipatrones cazados con su ejemplo, la revisión de tokens y muelles, la última búsqueda del código, la documentación
  y estas reglas— y solo dice SEALED con todo a cero. **Un cambio que lo rompa pone `test-motion-f20` roja.** Lo que
  queda escrito para siempre (apartados 54, 55, 62 y la regla permanente):
  - 🚨 **ANTES DE CREAR MOTION NUEVO, SE BUSCA EL PATRÓN QUE YA EXISTE** (apartado 54): si existe, se reutiliza; si no,
    se extiende el sistema central (`motion.js`, sus piezas, su mapa). Nunca una solución paralela sin una razón
    arquitectónica clara.
  - 🚨 **MOTION ES INFRAESTRUCTURA, NO DECORACIÓN** (apartado 55): JosStyle nunca sacrifica claridad, interacción o
    rendimiento por una animación.
  - 🚨 **UNA FUNCIONALIDAD NUEVA SE INTEGRA EN EL LENGUAJE QUE YA EXISTE** (apartado 62): primero se inspecciona el
    Motion System, se reutilizan sus primitivas y solo se amplían sus abstracciones si hace falta. Nunca «esta pantalla
    necesita su propia animación».
  - 🚨 **LA REGLA PERMANENTE DE MOTION** (el cierre del enunciado): toda pantalla, módulo, tarjeta, gráfica, ventana o
    botón nuevo se integra solo —entrada, salida, toque, carga, transición y microinteracción— con el lenguaje que ya
    hay: limpio, sutil, fluido y coherente; nada excesivo ni que ralentice. Empezar por `docs/MOTION_SYSTEM.md` §0 (las
    siete preguntas) y por «Los ejemplos del proyecto».
  - 🐛 **Y LO QUE APRENDIÓ LA F20**: una pieza que decide cómo animar lo decide ANTES de pintar (la cifra que contaba
    enseñaba un fotograma el valor final); una espera que acompaña a una animación sale del TOKEN y de la velocidad, no
    de un número (el «+1» de una racha se cortaba con «Pausada»); y un barrido que mira lo que el código HACE quita
    comentarios, cadenas y expresiones regulares con un lexer (`soloCodigo`), no con un `replace`.
- 🚨 **EL MOVIMIENTO SALE DE `src/lib/motion.js`, Y NINGÚN COMPONENTE NUEVO ESCRIBE EL SUYO** (F1,
  apartado 24): una clase de `index.css`, `transicion('width', 'slow')`, `escalonado(i)` o un preset de
  `animar(el, 'modalEnter')`; para montar y desmontar, `Presencia`, y para una lista que se reordena,
  `useFlip` (`src/components/motion.jsx`). Los tokens viven en `motion.js` **y** en `index.css`
  (`--motion-dur-*`, `--motion-curva-*`…), y `auditarTokensCss` compara las dos cosas valor a valor:
  **un token nuevo va a los dos sitios**. Ni un `calc()` con milisegundos en el CSS: cada velocidad trae
  sus duraciones calculadas. La deuda de duraciones, retrasos y curvas escritos a mano está **a cero**.
- 🚨 **CINCO MODOS Y TRES VELOCIDADES, EN DOS ATRIBUTOS** (F1, C-52): `html[data-motion]` (off ·
  reducido · normal · premium · ultra) cambia **la intensidad**, nunca la duración; `html[data-velocidad]`
  (lenta ×1,3 · normal · rápida ×0,75) cambia **el tiempo**, nunca el recorrido. Los pone `App.jsx`
  (`atributoMotion`). ⚠️ **Lo guardado no se renombra**: `completa`, `reducida` y `desactivadas` siguen
  siendo los ids, `minima` se lee como Reducido, y solo nacen `premium` y `ultra`.
- 🚨 **REDUCIR NO ES APAGAR** (F1, apartado 17): «Reducir movimiento» —el de Ajustes y el del iPhone—
  lleva a **Reducido**: fundidos en su sitio, sin desplazamientos ni escalas. Solo «Sin movimiento»
  (`data-motion='off'`) deja todo a 0,01 ms. Una regla nueva de `index.css` que se desplace **tiene que
  quedarse quieta en Reducido**, y el recorrido lo mide.
- ⚠️ **DOS TECHOS DE ESCALA, NO UNO** (F1, C-52): una superficie entra desde 0,95 y crece hasta 1,03 como
  mucho; una marca pequeña (llama, ✓) late hasta 1,35. `TOPES_ESCALA`, y la intensidad se recorta ahí.
- 🚨 **TODO LO NUEVO HEREDA MOTION, Y ES UNA PRUEBA** (`src/lib/motionMapa.js`, F0 apartado 19): una
  regla animada de `index.css` que no esté en el `MOTION_MAP` pone la suite roja, igual que un
  `@keyframes` huérfano, una curva que no sea `--ease-premium` o una duración escrita a mano en una
  vista (`DEUDA_F0` es un trinquete: no puede crecer, y la fase que la baje baja su número).
- 🚨 **`docs/MOTION_MAP.md` SE GENERA, NO SE EDITA** (`scripts/generar-motion-map.mjs`), y la prueba lo
  compara. `docs/MOTION_SYSTEM.md` es el «¿cómo debe moverse esto?» para cualquier pantalla nueva.
- 🚨 **SIN LIBRERÍA DE ANIMACIÓN** (F0, decisión de arquitectura): ni framer-motion ni ninguna. El
  movimiento vive en `index.css` con una sola curva; lo que el CSS no pueda hacer va por la Web
  Animations API. `package.json` lo vigila.
- ⚠️ **EL MAPA SE APOYA EN `ANIMACIONES_HC`, NO LO SUSTITUYE**: las 21 animaciones del catálogo de la
  E3 F14 están en el mapa con la misma duración, comprobado.
- 🐛 **LOS DOCE HALLAZGOS DE LA F0 ESTÁN EN `HALLAZGOS_F0`, CADA UNO CON SU FASE**, y el que la arregla
  pone `resuelto: <fase>`. La F1 cerró siete —los niveles de Ajustes que no hacían nada, las duraciones
  sueltas, el mismo número en dos sitios, lo de fuera del catálogo, reducido = cero, las cadencias y las
  dos curvas—. Siguen abiertos, entre otros, **las gráficas de Recharts que no obedecen a «Reducir
  movimiento»** (la F4), los tres interruptores (la F3) y las ventanas que aparecen de golpe (la F6).
- 🚨 **LA NAVEGACIÓN SE MUEVE SOLA, Y NINGUNA VISTA LO DECIDE** (F2): `App.jsx` pinta **todas** las
  pantallas dentro de un contenedor común (`key={tab}`), y su clase sale de `tipoDeNavegacion(antes,
  después)` (`src/lib/transicionNavegacion.js`): **entrar** desde la derecha (`module-enter`), **volver**
  desde la izquierda (`nav-vuelve`) y **cambiar de sección** con un fundido (`nav-seccion`). Una pantalla
  nueva no tiene que hacer nada para navegar bien.
- 🐛 **EL SCROLL SE RECUERDA POR PANTALLA, Y VOLVER NO REPITE LAS ENTRADAS** (F2,
  `useNavegacionEnLaPagina` en `src/components/navegacionMotion.js`): entrar empieza arriba, volver deja
  la pantalla donde estaba, y las entradas de montaje de `ENTRADAS_QUE_NO_SE_REPITEN` (la cascada de un
  hub, su cabecera, la barra de volver, el mes) se terminan al volver. **Una entrada de montaje nueva que
  no deba repetirse al volver va a esa lista.** Lo recordado es un `ref`, nunca `app_data`.
- 🚨 **UNA PESTAÑA DE DENTRO DE UNA PANTALLA ES `<CambioDeContenido clave={…}>`** (F2, apartado 15): un
  fundido de lo de dentro, sin rehacer la página. La primera vez no anima (serían dos fundidos).
- 🚨 **CADA PANTALLA TIENE SU LÍMITE DE ERROR** (F2, apartado 18): todas van dentro de `AreaSegura`
  (FIT F36). Antes, un fallo al pintar fuera de Fitness dejaba la aplicación en blanco.
- ⚠️ **TAILWIND SOLO GENERA `hover:` CON PUNTERO DE VERDAD** (F2, `hoverOnlyWhenSupported`), para que no
  se quede pegado en el iPhone. ⏸ **Y el gesto de atrás del sistema sigue declarado (C-53)**: sin
  `history.pushState`, lo decide Josué (E3 F22).
- 🐛 **EN EL RECORRIDO, LO QUE PROVOCA UN TOQUE SE MIDE DESPUÉS DE UN `setTimeout(0)`** (F2): React lo
  aplica en una microtarea, y medir justo después de `click()` mide la pantalla de antes. ⚠️ **Y la barra de
  abajo la mide también la sección SF2** (que sea UNA superficie): el indicador de la F2 es la única pieza
  con fondo que admite, sin desenfoque ni sombra. Lo que se meta en la barra, se barre allí.
- 🚨 **PULSAR NO SE ESCRIBE: LO PONE `index.css`** (F3). Todo lo que lleva la escalera `active:scale-*`
  (`ESCALAS_AL_TOCAR`, EH F50) pulsa en `ultrafast` y vuelve en `normal` con la curva `entrance`, y en
  Reducido no encoge (baja la opacidad). Lo destructivo lleva `toque-destructivo`: no encoge nunca.
- 🚨 **UN INTERRUPTOR ES `Switch`; DENTRO DE UNA FILA, `PistaInterruptor`** (F3, `ui.jsx`), y la fila lleva
  `role="switch"` y `aria-checked`. **Un desplegable es `ChevronDespliegue`** (el mismo icono gira, nunca
  dos que se cambian) con `despliegue-entra` en lo que aparece, y **una marca de favorito va en
  `LatidoAlMarcar`** (`motion.jsx`). `auditarComponentesMotion` (`microinteraccionesMotion.js`) pone la
  suite roja con una bola en `left`, un chevron que se cambia o una papelera que encoge.
- 🐛 **UNA ENTRADA NUEVA TERMINA CON `backwards`, NUNCA CON `both`** (F3, y la F2 con `module-enter`): el
  último fotograma de `both` se queda puesto y gana a `:active` para siempre. Las tarjetas de las portadas
  llevaban desde la Fase N3 sin encoger al pulsarlas.
- 🚨 **UNA GRÁFICA DE RECHARTS PIDE SU MOVIMIENTO AL MOTOR** (F4): `const animGrafica =
  useAnimacionDeGrafica()` arriba del componente —antes de cualquier `return`— y sus props en la serie y el
  tooltip. Sin eso se dibuja 1,5 s y no obedece a «Reducir movimiento», y `graficasSinGobierno` pone la suite
  roja. **Y no se le cambia la `key` con los datos**: interpola.
- 🚨 **UNA CIFRA QUE CAMBIA ES `CifraQueCambia`** (F4, `motion.jsx`): `modo="cuenta"` para la principal de una
  pantalla, relevo para el resto. **Nunca cuenta al aparecer**, acaba pintando EXACTAMENTE su `children` (lo lee
  VoiceOver y lo lee el recorrido) y como mucho cuatro cuentan a la vez. La F17 la lleva a todos los paneles.
- 🚨 **UNA HOJA QUE SALE POR ABAJO LLEVA `<AsaHoja cajaRef={caja} onCerrar={…} />`** (F5, `gestosMotion.jsx`),
  con la MISMA función que su botón de cerrar; **algo que se desliza para pasar a otro usa
  `useDeslizarParaCambiar`** con `touch-action: pan-y`. Los umbrales son **`UMBRALES_GESTO`**
  (`umbralesGesto.js`, una hoja del árbol de imports) y las decisiones —eje, velocidad, resistencia, cerrar o
  volver— las del motor (`gestosMotion.js`): un gesto nuevo va ahí, nunca a una vista (apartado 38). Mientras el
  dedo arrastra se mueve el `transform`, nunca un estado de React; en Reducido el dedo sigue moviendo, y al
  soltar no hay muelle. ⏸ **Deslizar para volver es la C-56** (solo se pinta la pantalla de arriba).
- 🚨 **UNA VENTANA NUEVA NO ESCRIBE SU MOVIMIENTO** (F6, apartado 40): es un portal con `fixed inset-0 z-capa` y
  `background: CAPAS.veloHoja`, y `useCapasMotion` (App.jsx) le da entrada y salida según lo que sea —hoja, ventana,
  pantalla o visor— con el estilo calculado. Al cerrar queda una **copia inerte** (`data-capa-saliendo`, sin `role`)
  unos 160 ms: **una comprobación que busque «ya no hay nada» justo después de cerrar tiene que esperar a que se
  vaya**. 🚨 **Ni un z-index con número** (`z-50`, `zIndex: 3`): las capas tienen nombre (`CAPAS_Z`, `z-capa`,
  `z-flotante`…); **ni un velo, un desenfoque ni una sombra de elevación escritos a mano**: `CAPAS.veloHoja`,
  `desenfoque('medium')`, `sombra('flotante')`. `auditarProfundidad` caza los cuatro.
- 🚨 **LA CONTINUIDAD SE APUNTA, NO SE CRUZA** (F7, `continuidad.js`): JosStyle pinta una pantalla cada vez, así que
  lo que se toca **apunta su rectángulo** (`apuntarOrigen`, o `Compartido` al tocarlo o al desaparecer) y lo nuevo
  sale de ahí; el origen caduca a los 700 ms y se gasta al usarlo. **Una tarjeta que ES lo que abre** crece hasta su
  pantalla (`useContenedorDesdeOrigen`); **lo mismo en dos sitios** lleva `<Compartido id>` en los dos. Una tarjeta
  que es un resumen (Inicio) no crece. El mapa de relaciones es `MAPA_TRANSICIONES`.
- 🚨 **UN GESTO ES DE UN DEDO, Y PASA POR LA MÁQUINA DE ESTADOS** (F8, `fisicaMotion.js`): `punteroQueCuenta(gesto,
  ev)` en cada `pointermove` y `pointerup` —un segundo dedo ni mueve, ni suelta, ni empieza otro— y
  `gestoAbandonado(gesto, ev, capturado)` para que un dedo perdido no bloquee el siguiente. El estado de una hoja
  (`quieta · arrastrando · umbral · volviendo · cerrando · cerrada`) lo escribe `siguienteEstadoGesto`, nunca una
  asignación a mano de `data-arrastre`. **Ningún muelle de los que se usan rebota, y se mide** (`sobrepasoDe`);
  `bouncy` no lo usa nadie, y un toque (interruptor, botón) no es un muelle: va por tiempo. ⚠️ **El iPhone SÍ puede
  dar un toque háptico** (el interruptor de iOS 17.4+ del motor de audio): lo que vibra va por el bus, nunca desde
  un gesto.
- 🚨 **UN BOTÓN QUE ESPERA ES `estado="cargando"`, NUNCA UN «GUARDANDO…» ESCRITO A MANO** (F9, `ui.jsx` y
  `estadosInteraccion.js`): `PrimaryButton` y `GhostBtn` cambian el texto en su sitio sin cambiar de ancho, **no se
  apagan** (`aria-busy`, y el toque no repite la acción) y el giro solo sale si tarda; dentro de un botón propio,
  `TextoDeBoton`. `auditarEstadosInteraccion` caza el que lo escriba a mano, y un temblor como respuesta a un error.
  **Un campo con un error** lleva `aria-invalid` y `<MensajeDeCampo id>` con `aria-describedby`; el foco de un campo
  lo pone la clase `campo` (el borde al acento: ni un píxel de letra cambia, C-32). ⚠️ **`AvisoAccion` se monta
  SIEMPRE** (con `accion` vacía) para que pueda salir (`toastExit`), y **`--accent` vive también en
  `documentElement`**: las hojas son portales y no lo heredaban del `div` de la aplicación.
- 🚨 **UNA LISTA QUE ÉL EDITA ES `<ListaAnimada>`, Y CADA FILA LLEVA `data-flip-id` CON SU ID, NUNCA EL ÍNDICE** (F10,
  `layoutMotion.js` y `layoutMotion.jsx`): lo que entra se funde, lo que sale deja una **copia inerte**
  (`data-lista-saliendo`, sin ids, `aria-hidden`) y lo demás se recoloca con FLIP; un bloque que agrupa filas lleva
  también su `data-flip-id`. **Algo que se abre y se cierra en su sitio es `<Plegable abierto>{() => …}</Plegable>`**:
  crece y se encoge antes de desmontarse, y `{x && <div className="despliegue-entra…">}` pone la suite roja
  (`auditarLayout`, que caza también una imagen sin su hueco). ⚠️ **El recorrido espera a las copias** que se van
  (`esperarTexto`) y `pulsar` no pulsa nada inerte. 🐛 **Y un origen de la F7 dice qué elemento lo dejó**: con
  `StrictMode` cada efecto se deshace y se rehace sobre el mismo nodo, y los veinte nombres de la biblioteca «viajaban»
  a su propio sitio.
- 🚨 **NINGUNA ANIMACIÓN LLAMA A `.animate(` POR SU CUENTA: PASA POR `animarOrquestado`** (F11, `orquestadorMotion.js`,
  una hoja del árbol de imports), con su `sistema` (`SISTEMAS_MOTION`) y, si hace falta, `prioridad`, `grupo` e `id`.
  Él decide qué pasa si dos quieren la misma propiedad (`resolverConflicto`: más peso gana; a igual peso, la última,
  desde donde se ve). **Lo que sigue al dedo empieza con `tomarControl(el, ['transform'], 'gestos')`**: sobre el dedo
  no manda ninguna prioridad. Una secuencia es `planificarLinea`, nunca un retraso suelto. `auditarOrquestacion` caza
  un `.animate(` por libre y un temporizador, fotograma, escuchador u observador sin limpiar en las piezas de
  movimiento. ⚠️ **Depurar**: `localStorage["josstyle:motion-debug"] = "1"` en desarrollo → `window.__motion`.
- 🚨 **EL MOVIMIENTO NO PUEDE SER EL ÚNICO QUE DICE ALGO** (F12, `accesibilidadMotion.js`): cuánto movimiento toca
  es `intensidadDe(ctx)` (ninguna pantalla pregunta a `matchMedia`); llevar la vista a algo es `desplazarHasta` (salta
  en Reducido; un `behavior: 'smooth'` a mano pone la suite roja); un giro de carga sin texto al lado es
  `<GiroDeCarga texto>`; un bucle nuevo va a `BUCLES_INFINITOS` con su regla de Reducido; y nada vibra fuera del motor
  de audio (reducir el movimiento no apaga la vibración). Borrar una fila o plegar un desplegable **no pierde el
  foco**, y la navegación **se anuncia** (`AnuncioDeNavegacion`).
- 🚨 **LO CARO SE DECLARA, Y LO QUE SE PUEDE COMPONER NO SE PINTA** (F13, `rendimientoMotion.js`): una animación de
  `index.css` que repinta o recoloca (`box-shadow`, `filter`, `width`, `grid-template-rows`…) necesita su línea en
  `COSTES_DECLARADOS` con el motivo, o `auditarCosteMotion` pone la suite roja; ni un desenfoque animado, ni un
  `will-change`, ni un escuchador de scroll sin `passive`, ni un `setInterval` en una pieza de movimiento. **Una sombra
  que aparece se FUNDE** (un pseudo-elemento con la sombra ya pintada y `opacity`), y **quien lee tamaños de varias
  cosas lee todas antes de escribir ninguna**. La calidad (`CALIDADES_MOTION`) sale del modo; las rebajas son las que
  se miden, nunca por el aparato (C-64). Medir: `window.__motion.fotogramas` (con la marca de la F11) y la sección
  «MS F13» del recorrido.
- 🚨 **CADA CURVA TIENE UN PAPEL, Y CADA DURACIÓN UNA TALLA** (F14, `lenguajeMotion.js`): lo que **llega** a su sitio,
  la estándar (`--ease-premium`); lo que **aparece** en su sitio (hoja, aviso, menú, error, vacío), `entrance`; lo que
  **sale**, `exit`; lo que **abre y cierra**, `smooth`; los **momentos** (niveles 4 y 5 del mapa), `emphasized`; un
  reloj, `linear`. La duración cabe en la talla de su nivel (`ESCALA_MOVIMIENTO`), la velocidad que se ve cae entre
  0,015 y 0,08 px/ms, **lo que se va dura menos que lo que llega**, y **lo equivalente va al mismo ritmo** (las cuatro
  barras de progreso en `medium`). `auditarLenguaje` lee `index.css` y pone la suite roja con una curva fuera de su
  papel, un preset que no coincide con su CSS o una pareja al revés. Un desplegable abre en `medium` y cierra en `fast`.
- 🚨 **LOS LADOS Y EL PIE TAMBIÉN TIENEN ÁREA SEGURA, Y SE PONE CON UNA CLASE** (F15, `responsiveMotion.js`): algo
  `fixed` en un lado lleva `accion-izquierda`/`accion-derecha` (nunca `left: 14` en su `style`: en horizontal queda
  debajo de la isla), un visor a pantalla completa `visor-seguro`, una tarjeta que flota desde abajo
  `velo-pie-seguro` (sus botones caían donde deslizar es «ir al inicio») y su tope `caja-cabe` (nunca `86vh` en un
  `style`), un velo con la tarjeta arriba `velo-arriba` y un panel colgado de un botón `flotante-cabe`.
  `auditarResponsive` caza el que lo escriba a mano. **Solo `sm` es un corte de movimiento** (la hoja pasa a
  ventana); las duraciones no cambian con el ancho.
- 🚨 **GIRAR O CAMBIAR EL ANCHO ASIENTA LO QUE VIAJA, Y UNA SOLA PIEZA LO ESCUCHA** (F15, `useContextoFisico` en
  `App.jsx`): `asentarMovimiento` (orquestador) lleva a su final lo que se movía con medidas de antes y
  `reevaluarCapas` vuelve a leer qué es cada capa abierta (la hoja que pasa a ventana sale como ventana). **Ninguna
  otra pieza escucha `resize` para eso, ni `visualViewport`.** Con el teclado del iPhone abierto la raíz lleva
  `data-teclado` y la barra de abajo se aparta; **un dedo a menos de `UMBRALES_GESTO.bordeSistema` de un lado no
  empieza un gesto** (es «atrás» en Safari). La matriz de contextos (`CONTEXTOS_FISICOS`) **amplía** la de Fitness
  (`DISPOSITIVOS_DE_PRUEBA`): un tamaño nuevo de prueba va allí, no a una tercera lista.
- 🚨 **LO QUE NO SE PUDO CARGAR NO SE GUARDA, Y LO QUE NO LLEGA SE DICE** (F16, `sincronizacion.js`, una hoja del árbol que
  llama `supabase.js`). 🐛 Una carga fallida arrancaba vacía y **el siguiente guardado pisaba la cuenta** —la migración de
  `ajustes` lo hacía sola, con el PIN—: ahora `saveData` no escribe esa clave hasta que se cargue (`{ ok: false, bloqueado:
  true }`). Lo que no llega queda **pendiente con su último valor** (en memoria, nunca en el dispositivo), los guardados de
  una clave salen **en orden**, y `IndicadorDeSincronizacion` (App.jsx) lo dice arriba —vacío casi siempre—. **Una pantalla
  nueva no hace nada para esto: `saveData` lo trae.** Si tiene algo que decir de SU guardado, lee `{ ok }` (Fitness, FIT F37).
- 🚨 **TODA OPERACIÓN ASÍNCRONA NUEVA ENTRA EN `MAPA_ASINCRONO` CON SUS ESTADOS** (F16, `estadosAsincronos.js`, apartado 60):
  una bandera de espera vuelve a reposo en un **`finally`** (🐛 el PIN se quedaba «verificando» para siempre), una petición
  que se puede lanzar otra vez antes de contestar usa **`useTurnos()`** (la última gana), un giro va con su texto y un vacío
  que llega después del contenido espera a que salga (`EmptyHint` / `VacioQueLlega`; la lista se queda montada aunque se
  vacíe). `auditarAsincronia` caza los tres primeros. ⚠️ **El recorrido simula sin conexión con los eventos del navegador
  y una petición abortada (`ABORTAR_ESCRITURA`)**, nunca con `setOffline`: cortaría también a Vite, que recargaría la página.
- 🚨 **UNA CIFRA QUE CAMBIA ES DE UNA CLASE, Y LA CLASE DECIDE** (F17, `CLASES_DE_CIFRA` en `datosMotion.js`): la principal
  cuenta (`modo="cuenta"`, una por pantalla; dos como mucho por archivo), la que va con su barra cuenta a su ritmo
  (`duracion="medium"`), el resto se releva (`<CifraQueCambia valor={n}>{texto}</CifraQueCambia>`), y **un reloj, un
  identificador o una cifra que no cambia no se animan nunca**. Una barra de progreso lleva **`barra-progreso`** (o
  `fit-barra`, `nu-progreso`), nunca su `transition` escrita en el `style`; el eje Y de una gráfica que cambia mientras
  se mira, **`dominioEstable`**; un ranking que se ordena o se filtra, `ListaAnimada`. `auditarDatos` y `MAPA_DATOS`
  (cada dato, buscado en su archivo) ponen la suite roja.
- 🚨 **UNA MARCA LATE AL PONERLA, NUNCA AL ABRIR; UN ICONO QUE CAMBIA DE SENTIDO NO SALTA** (F18, `pulidoMotion.js`): el ✓ de
  una tarea o de un hábito va en `<LatidoAlMarcar activo latido="tarea" | "habito">` (🐛 con la clase escrita en el icono
  latían todas las hechas al abrir la pantalla) y play ↔ pausa, ⋯ ↔ ✕ o ＋ ↔ ✓ en `<IconoQueCambia clave={…}>`. Una
  entrada de `index.css` termina con `backwards`; `both` solo si su final no es su estado natural
  (`FINALES_QUE_SE_QUEDAN`). `auditarPulido` caza las tres cosas, y **`auditoriaTotalMotion` pasa las quince
  auditorías a la vez sobre TODO lo que pinta** —🐛 así salió el «Verificando…» de `App.jsx`, que la F9 nunca leyó—.
  Un token sin uso va a `TOKENS_DE_RESERVA` con su motivo (C-67) o la suite se pone roja. El lenguaje entero está en
  «Jos Style Motion Language» (`docs/MOTION_SYSTEM.md`), y **`window.__motion.inspeccionar(el)`** dice quién mueve qué.
- 🚨 **TODO MOVIMIENTO NUEVO PASA LA REGLA DEL QA, Y `auditoriaQA` TIENE QUE SALIR A CERO** (F19, `qaMotion.js`): una
  prueba funcional, una de tamaños (`CONTEXTOS_FISICOS`), una en Reducido, su coste declarado si repinta y su entrada del
  `MOTION_MAP` **con la duración, la curva y el `@keyframes` que le pone el CSS** (`auditarPropiedad`: 🐛 el mapa decía 220
  donde el CSS ponía 160 y nombraba una curva que no existe). Una interacción nueva va a `MATRIZ_QA_MOTION` con la
  comprobación que la prueba —la suite la busca en su archivo—, y una fase o una sección del recorrido, a
  `REGRESION_POR_FASE`. Ni un `@keyframes` repetido (🐛 el de la F18 era el del ✓ de una serie: ahora los dos son
  `marcaAparece`), ni una `var(--…)` que no defina nadie, ni un estado de máquina al que no se llegue (🐛 «Sin conexión»),
  ni un archivo `*Motion*` sin su capa en `CAPAS_MOTION` (hojas → motor → sistemas → piezas; las auditorías no las importa
  la aplicación, C-68). Para mirar despacio: **`window.__motion.camaraLenta(4)`** e `inspeccionarTodo()`, solo en desarrollo.
- 🐛 **UNA PIEZA QUE DECIDE CÓMO SE ANIMA LO DECIDE ANTES DE PINTAR** (F19): `CifraQueCambia` lo hacía en un `useEffect` y
  el saldo enseñaba un fotograma el valor nuevo antes de volver al de antes para contar. Va en `useEfectoDeDiseno` (como
  `useFlip`). ⚠️ **Y en el recorrido, lo que provoca un toque se mide cuando ha llegado, nunca a un tiempo fijo**: una
  tarjeta de hub navega DESPUÉS de crecer (`esperaDeExpansion`), una animación del CSS puede estar «pendiente» unos
  fotogramas (`ready`), y los 70 ms fijos de la F17 taparon este fallo hasta que la máquina fue lenta.
- 🐛 **DOS HERMANOS CON LA MISMA `key` DEJAN EL VIEJO PUESTO** (F14): los indicadores de Nutrición y su
  `ListaAnimada` iban los dos por la fecha, y al cambiar de día se leían las cifras de hoy y las de ayer. **Un bloque
  con `key` por fecha lleva su prefijo.** Y 🐛 **una decisión de llegada se toma UNA vez por navegación**
  (`continuidadDeLaPantalla` en `App.jsx`): calculada en cada pintado, el primer cambio tras abrir desde una tarjeta
  volvía a meter `module-enter` y la pantalla entera entraba otra vez.
- 🐛 **UNA ANIMACIÓN DE VUELTA SE CANCELA CUANDO EL DEDO VUELVE A AGARRAR** (F5, apartado 19): si no, manda sobre
  el `transform` hasta acabar y el dedo no mueve nada. **Y un muelle que mueve píxeles reposa a un cuarto de
  píxel** (`muestrearSpring(…, { reposo })`): con el reposo genérico una vuelta de 30 px «duraba» 900 ms.
- 🐛 **`microinteracciones.js` ES DE LA EH F50; LA DEL MOTION SYSTEM ES `microinteraccionesMotion.js`** (F3):
  la fase lo pisó al estrenarse y lo cantaron seis suites. **Antes de crear un archivo, buscar el nombre.**
  Y un `{` seguido de un comentario de bloque rompe el limpiador de comentarios de varias pruebas (E3 F5):
  el comentario de una función va encima de ella, no dentro.

🚨 **Y la lección de la F1, que vale para todas las que quedan: ENTRENAMIENTO YA EXISTÍA, y no era una
cosa, eran tres.** El módulo es `entreno` + `calistenia` desde la Fase 2; **las fotos de progreso son
`saludFotos`** —la función que las sube se llama `uploadProgressPhoto()`—; y la racha la lleva el
motor de rachas. **Fitness no nació al lado: nació SIENDO `entreno`**, con su id y su clave de datos
intactos. Antes de escribir una lista en cualquier fase de esta entrega, mirar `MAPEO_EXISTENTE` en
`src/lib/fitness.js`.

🏁 **LA ENTREGA 3 ESTÁ CERRADA: 46 de 46** (ver `docs/11_ENTREGA3_ORDEN.md`). Los siete bloques
—Hoy y Calendario (10/10), Biblioteca (8/8), Productividad (7/7), Bienestar (1/1), Sueño (2/2),
Nutrición (8/8) y Estudios (6/6)— más las cinco fases sueltas del principio (Pulido global, Rachas,
Armario, Economía y Horario). **No queda ninguna fase de esa entrega por construir.**

🏁 **Y LA ENTREGA 2 TAMBIÉN ESTÁ CERRADA: 110 de 110.** Sus siete bloques —**EH** 65/65 ✅, **HT**
12/12 ✅, **FO** 12/12 ✅, **SR** 9/9 ✅ (Sonido 5/5 + Rachas 4/4, dos módulos independientes por
D2-01), **ME** 4/4 ✅, **BI** 4/4 ✅ y **AR** 4/4 ✅— están terminados. La última en caer, **SO F2 —la
biblioteca de sonidos—, la cerró la otra conversación**, y Josué lo confirmó el 2026-09-12: *"lo de
los sonidos está acabado oficialmente"*. Los 46 archivos están en `public/sonidos/` **y en `main`**,
con su suite verde (94 comprobaciones).

**Pendiente por delante:** el bloque **AXION**
de la Entrega 1 (≈1100 apartados, aplazado por decisión de Josué), y lo que él vaya pidiendo fase a
fase.

⚠️ **La Entrega 3 no fue una continuación de la 2.** Aquélla construía módulos nuevos; ésta **pulió y
rehízo apartados que ya existían** —Hoy, Calendario, Biblioteca, Productividad, Bienestar, Nutrición,
Estudios— y arregló lo que Josué encontró **usando la aplicación en su iPhone**. Casi nada se
construyó desde cero, y ésa es la lección que hay que llevarse: **antes de escribir una línea, mirar
qué hay ya en `src/views/` y `src/lib/`.**

🔀 **Y `main` la pueden compartir DOS sesiones.** Josué rota entre cuentas de Claude, y la otra
conversación fue la que subió los archivos de sonido y cerró la SO F2. Ese trabajo ya está, pero la
regla se queda: **antes de cada empuje, `git fetch origin main` y rebase encima.** Nunca se pisa lo
que haya subido él desde otro sitio.

⚠️ **El "106" es un rótulo, no una suma** (C-24, detectada en v1.67.0): el desglose por módulos da
**110** (EH 65 + HT 12 + FO 12 + SR 9 + ME 4 + BI 4 + AR 4). Las fases de EH van numeradas *"x/65"*
en la especificación de Josué, así que **el desglose es el que manda sobre el trabajo**; el rótulo se
conserva para no romper las referencias de los ocho documentos que lo citan. No bloquea nada.

