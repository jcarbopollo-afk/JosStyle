**🔒 Horario Top está CERRADO (12/12)**, 🏁 **Estilo de Hombre está CERRADO (65/65)** (v3.0.0) y
🏁 **Sonido está CERRADO (5/5)**. La última, **SO F2 —la biblioteca de sonidos—, la cerró la otra
conversación**, que es la que subió los 46 archivos y arregló el aviso de Ajustes; Josué lo confirmó
el 2026-09-12. Los archivos están en `public/sonidos/` **y en `main`**, con los nombres de la SO F4,
y `scripts/test-archivos-sonido.mjs` los mide contra su ficha en cada pasada (94 comprobaciones).

🔓 **C-25 está RESUELTA (v2.7.0), y con ella se desbloquearon EH F18, F19 y F22.** Josué preguntó
*"dime en qué se diferencian aseo y cuidado corporal"* —que era literalmente la pregunta de la
contradicción— y contestó las tres: **dos apartados separados** (`higiene` y `cuerpo` siguen siendo
dos líneas de `MODULOS_EH`), ***Cuidado de manos* y *Cuidado de pies* son la Fase 22** (la casilla de
la F18 solo enciende), y **se sigue llamando *Higiene***, no *Aseo*. ✅ **Las tres —F18, F19 y F22— están construidas**, así que C-25 no bloquea ya nada.

🏁 **Estilo de hombre está CERRADO (65/65).** Queda **congelado a funciones nuevas**: solo
correcciones, errores y ajustes imprescindibles (ver `src/lib/cierre.js`). Lo que queda de la
Entrega 2 es **solo Sonido F2** —la biblioteca—, y **depende de los archivos de audio que dará
Josué**: no hay nada que yo pueda construir ahí sin ellos.
El estado final del módulo está en `docs/09_ESTILO_DE_HOMBRE_CIERRE.md`: es lo único que queda de Estilo de Hombre. Ver `docs/07_CHECKLIST_ENTREGA2.md` y `especificaciones/`.
🔓 **Y después de la F65, el ciclo de reorganización (2026-11-01):** la portada de seis tarjetas y las rutas de hoy están en
`docs/16_IMAGEN_PERSONAL_CICLO_POST_F65.md`; `docs/09` describe la v3.0.0 y no se toca (ver «Lo que hay que hacer ahora»).

⚠️ **EH F1-F65 dejaron doscientas sesenta y dos cosas que cualquier cambio futuro tiene que respetar:**
- **Añadir un módulo es añadir una línea a `MODULOS_EH`.** Categoría, confirmación, recomendación y
  sinónimos de búsqueda van EN ESA LÍNEA. Si una fase futura necesita un `case`, un `if` o un
  registro aparte para su apartado, ha roto el apartado 9 de F1 y el 15 de F2, y hay una prueba que
  lee el código y lo comprueba.
- **`alternarModulo` no toca `config`.** Apagar no borra (F1, apartado 7). Nunca "limpiar por orden".
- **`FUENTES_GLOBALES` / `esDatoGlobal()` son el apartado 10 en código.** Antes de guardar un peso,
  una altura, horas de sueño, agua o un entrenamiento dentro de Estilo de Hombre: **ya existe en
  otro módulo**, y hay una función que lo dice.
- ⚠️ **Un módulo retirado del catálogo va a `retirados`, no a la basura** (F2, apartado 17). Era un
  fallo real de F1: con la regla 5 el siguiente guardado se llevaba su `config`. Es la **cuarta vez**
  que el mismo fallo de normalizador aparece en este proyecto.
- ⚠️ **`gestionModulos.js` no redefine nada de `estiloDeHombre.js`.** Decide qué hay que llamar;
  escribir sigue siendo de F1. Mismo reparto que `avisosHorario.js` / `notificaciones.js`.
- ⚠️ **El asistente guarda por dónde va, NO lo que sabe** (F3, apartado 7). Nada de Josué —peso,
  altura, nombre, objetivos— se copia dentro de `estiloHombre`: se lee de su módulo. Hay cuatro
  pruebas que buscan esos valores en lo guardado y fallan si aparecen.
- ⚠️ **`asistente` es el quinto campo nuevo y el primero que no se olvidó el normalizador.** Al
  añadir un campo a una entidad, añadirlo también a su normalizador — o el siguiente guardado se lo
  lleva (regla 5). Van seis (`datos`, de F4, es el sexto).
- ⚠️ **`leerDato()` es la ÚNICA forma de pedir un dato** (F4), y da la misma respuesta venga de Salud
  o de aquí dentro. Un módulo que lea `perfil.peso` por su cuenta se está saltando el apartado 3.
- ⚠️ **`guardarDato()` se niega a escribir un dato global**, con el sitio donde sí se edita. Nunca
  darle un camino alternativo: *"no puede existir Perfil → 72 kg, Estilo de hombre → 70 kg"*.
- ⚠️ **`armarioEnEstiloHombre.js` NO ESCRIBE en el armario** (F5, apartado 7), y hay una prueba que
  lee su código fuente y falla si aparece `crearPrenda(`, `crearOutfit(` o una llamada a la IA. Una
  fase futura que necesite escribir lo hace desde el Armario, no desde aquí.
- ⚠️ **`tallaDe()` es la ÚNICA respuesta a "qué talla gasta"** (F5, Test 8). Se deriva de las
  prendas; lo guardado rellena huecos; el choque se enseña. Un módulo que lea `prenda.talla` por su
  cuenta para deducirlo está creando el segundo perfil.
- ⚠️ **El perfil de estilo NO tiene almacén propio** (F6): sus once campos son once líneas del
  registro de F4. Antes de añadir una preferencia, mirar si ya está — `estilosFavoritos` y
  `coloresFavoritos` los creó F5.
- ⚠️ **`NIVELES_ESTILO` (🟢🟡🔴) nace en F6 y lo usarán las fases 18 y 22.** Importarlo, no
  reescribirlo. Y una prueba que busque una palabra en el código **tiene que quitar los comentarios
  antes**: "conseguir" contiene "seguir".
- ⚠️ **Todo cuestionario de perfil usa `cuestionarios.js`** (F7). Skincare, Cuerpo, Barba, Manos y
  Perfumes traen **su array de preguntas**, no su motor. Y el motor decide dónde va cada respuesta:
  al registro de F4 si es compartida, a la `config` del módulo si no.
- ⚠️ **"No lo sé" es una respuesta y es exclusiva** (F7). Cuenta como contestada, abre la puerta al
  contenido educativo, y no convive con una respuesta de verdad. Por defecto toda pregunta la admite.
  Y **nunca se diagnostica**: se pregunta qué quiere cuidar, no qué le falla.
- ⚠️ **Nunca "has fallado", nunca un 0 % de lo que no tocaba** (F8, apartado 7). Un día sin hacer es
  **"Pendiente"**. Sin días en los que tocara **no hay cumplimiento**, ni 0 ni 100.
- ⚠️ **Una recurrencia guarda su REGLA, nunca sus fechas** (F8 + regla 11), y las ocurrencias entran
  en el Calendario que ya existe con la misma forma que las del Armario. Nunca un segundo calendario.
- ⚠️ **Toda regla de recomendación declara `requiere`** (F9, apartado 2). Sin datos no se dispara, y
  una regla sin requisitos **no se aplica nunca**: se dispararía con el contexto vacío. "No lo sé"
  tampoco es un valor.
- ⚠️ **`aplicarARutina` sin `confirmado` no escribe** (F9, apartado 10), y calcular recomendaciones
  tampoco: mostrar y registrar son dos llamadas. Nunca darle un valor por defecto.
- ⚠️ **El catálogo de productos está VACÍO a propósito** (F10 + D2-03 + apartado 3 del enunciado).
  Nunca rellenarlo con productos inventados, y **nunca fabricar un enlace**: una URL que Josué no ha
  dado no existe. Ni una función que compre (apartado 19).
- ⚠️ **`packSugerido` sugiere, no crea** (F10, apartado 15), como `aplicarARutina`. Y hay UNA sola
  lista de productos capilares, la que creó F8: dos es cómo se incumple *"no duplicar productos"*.
- ⚠️ **Un evento planificado y un corte que ocurrió son DOS listas** (F11, apartado 15). `cortes` es
  la historia, `cita` es el plan, y borrar la cita no puede tocar el historial **porque no tiene
  manera de hacerlo**. Un array con un campo `hecho` deja las dos cosas a un `filter` de distancia.
- ⚠️ **`frecuenciaDeCorte()` es la ÚNICA respuesta a "cada cuánto"** (F11), como `tallaDe()` en F5:
  el perfil de F7 manda, lo puesto a mano rellena el hueco, **y el choque se enseña**. Y *"cuando lo
  necesito"* es una respuesta: **nunca inventar una frecuencia por defecto**.
- ⚠️ **`sugerirProximoCorte` sugiere, `avisoDeCorte` decide** (F11). Guardar es `planificarCorte`, y
  avisar es `notificaciones.js`. Tercer `aplicarPlan` del proyecto y segundo `avisosHorario.js`.
- ⚠️ **`Number(null)` es 0 y `Number.isInteger(0)` es `true`** (F11): "en X semanas" sin la X
  planificaba el corte para HOY. Y `'25:99'` encaja con `/^\d{2}:\d{2}$/`: **la forma no basta**.
- ⚠️ **Antes de añadir una pregunta, mirar si ya está contestada** (F12 + D-15). El apartado 5 de
  F12 y `tiempoPelo` de F7 son **la misma pregunta con las mismas cinco opciones**: se lee de F7 y
  la pantalla dice dónde se cambia. El perfil de corte tiene seis preguntas, no siete, **a
  propósito**. Skincare, Barba, Cuerpo, Manos y Perfumes tienen el mismo riesgo.
- ⚠️ **`NIVELES_MANTENIMIENTO` (F12) importa ids e iconos de `NIVELES_ESTILO`** y solo cambia los
  nombres. Si una fase futura necesita una escala de tres niveles, **es esta**, no una nueva.
- ⚠️ **El corte que ya lleva no se le recomienda** (F12), y **con un solo corte valorado bien no hay
  patrón** (apartado 15). *"Parece"* y *"bastante"* son las dos palabras que evitan el diagnóstico.
- ⚠️ **`normalizarPelo` va por DIEZ campos** (`corte`, de F12, es el décimo) y `normalizarCorte` /
  `normalizarPeluqueria` sumaron tres más. Al añadir un campo, añadirlo a su normalizador — y una
  **cuenta exacta de llaves en una prueba saltará** cuando la fase siguiente añada la suya con todo
  el derecho: comprobar lo que la prueba guarda, no cuántas hay.
- ⚠️ **El formulario adaptativo es del MOTOR** (F13): `cuando` en la pregunta y `preguntasVisibles()`
  / `progresoVisible()` en `cuestionarios.js`. Barba, Cuerpo, Manos y Perfumes lo usan tal cual;
  **nunca un `if` en el JSX**, que no se puede comprobar.
- ⚠️ **Esconder una pregunta NO borra su respuesta** (F13), y **el progreso cuenta lo visible**:
  "4 de 13" de preguntas que no le aplican es una nota inventada.
- ⚠️ **El registro de F4 es quien decide qué se comparte** (F13, apartado 15). `tipoPiel`,
  `sensibilidadPiel` y `sinPerfume` ya estaban declaradas ahí antes de que existiera Skincare:
  **mirar el registro antes de escribir una pregunta**, no después.
- ⚠️ **Nunca un diagnóstico** (F13): *"¿qué te gustaría mejorar o cuidar?"*, no *"¿qué te pasa?"*.
  `PALABRAS_CLINICAS` + `sinDiagnostico()` barren todos los textos, y el perfil de piel **no viaja
  a la IA** (apartado 17), con `paraIA: false` en el propio dato.
- ⚠️ **`motorRutinas.js` es EL motor de rutinas** (F14, extraído de F8). Pelo y Skincare lo usan; si
  Barba o Cuerpo tienen rutinas, **llaman ahí**. Nunca una tercera copia de `tocaEnFecha`.
- ⚠️ **La lista de frecuencias es del módulo, el comportamiento es del motor** (F14). Seis etiquetas
  de F14 y cinco de F8 sobre **cuatro** reglas: cada etiqueta declara su `tipo`.
- ⚠️ **Omitir es una TERCERA cosa** (F14, apartado 10): ni hecho ni pendiente, y **sale de la cuenta
  del día**. Dos hechos y uno omitido es una rutina HECHA. Nunca contarlo como fallo.
- ⚠️ **Un campo propio de un módulo lo normaliza ese módulo** (F14): el motor solo conoce los suyos,
  así que `momento`, `hora` y `diasAviso` los normaliza `rutinasPiel.js`. Van catorce.
- ⚠️ **`scripts/test-imports.mjs` existe porque `App.jsx` nunca importó `papelera.js`** (F15) y la
  app lanzaba un `ReferenceError` en el primer render — invisible para el build y para las pruebas
  de renderizado. **Al llamar a algo de `src/lib/` desde una vista, importarlo.**
- ⚠️ **Un día sin registrar NO EXISTE** (F15, apartado 9): no es un cero, no se cuenta y no se
  menciona. Sin rachas, sin obligación diaria y sin porcentaje de días registrados.
- ⚠️ **Nunca una causa** (F15, apartados 7 y 12): *"↑ Mejorando"* y *"desde que empezaste a usar X
  has registrado N valoraciones"*. Ni "gracias a", ni "funciona", ni "ha mejorado tu piel".
- ⚠️ **`motorProductos.js` es EL motor de productos** (F17, extraído de F10), **porque lo pide la
  condición de finalización del enunciado**: *"evitando crear cinco catálogos diferentes"*. Cuerpo,
  Higiene y lo que venga **llaman ahí**. Lo que se queda en cada módulo son sus categorías y **sus
  filas de comparación**: F10 dibuja cuatro y F17 cinco, y cada fase se queda con la suya.
- ⚠️ **Los productos de piel son la lista de F13, ampliada** (F17, apartado 13), como los de pelo son
  la de F8. Antes de crear un inventario, mirar si ya existe: van dos veces.
- ⚠️ **`normalizarPiel` va por DIECIOCHO** (`productos` con su ficha entera y `packs`, de F17, son
  los últimos), y ésta fue de las caras: recortaba cada producto a `{id, nombre}`, así que el
  siguiente guardado se llevaba marca, categoría, precio, tiendas y valoración. **Al añadir un campo
  a una entidad, añadirlo también a su normalizador.**
- ⚠️ **`export … from` NO CREA BINDING LOCAL** (F17). Al mudar `CATALOGO_VACIO_PORQUE` al motor,
  `productosPelo.js` la reexportó así y **se quedó sin la variable que usa dos líneas más abajo**:
  cuatro pantallas reventaban con `is not defined`. Para reexportar algo que el archivo TAMBIÉN usa,
  se importa y se hace `export { X }`.
- ⚠️ **El catálogo de productos de piel está VACÍO** (F17 + D2-03), como el de pelo, y **nunca se
  inventa un enlace**: una "url" que no lo es se guarda `null` y se dice que no hay enlace. Ni una
  función que compre o añada a un carrito (apartado 22).
- ⚠️ **`packSugeridoPiel` sugiere, no crea** (F17, apartado 17), como `packSugerido` y
  `aplicarARutina`. Sexto `aplicarPlan` del proyecto.
- ⚠️ **`motorRecomendaciones.js` es EL motor de reglas** (F16, extraído de F9). Pelo, Cortes y
  Skincare lo usan. **Una regla sin `requiere` no se aplica NUNCA**: se dispararía con el contexto
  vacío. Nunca una cuarta copia de ese `if`.
- ⚠️ **`anadirARutina` sin `confirmado` no escribe** (F16, apartados 4 y 11). Quinto `aplicarPlan`
  del proyecto, tras HT F9, EH F9, EH F12 y EH F14. Nunca darle un valor por defecto.
- ⚠️ **La prioridad pesa, pero no tapa** (F16, apartado 2): lo del objetivo que él marcó sale
  primero, y una recomendación de otro tema sigue pudiendo salir.
- ⚠️ **`cuando` recibe DOS cosas desde F20**: las respuestas y **un contexto del módulo**. Nació
  porque el apartado 7 dice *"si selecciona afeitado"* y "afeitado" no es una respuesta, sino una
  casilla guardada en la `config`. Una condición de visibilidad **nunca vuelve al JSX**.
- ⚠️ **Un módulo que use productos NO guarda fichas, guarda IDS** (F20, apartado 12). Borrar el
  producto en su módulo lo hace desaparecer de aquí, y eso está bien: guardar el nombre "por si
  acaso" es media ficha, o sea el segundo inventario por la puerta de atrás.
- ⚠️ **`frecuenciaDeAfeitado()` es la ÚNICA respuesta a "cada cuánto" en Barba** (F20), como
  `frecuenciaDeCorte()` en F11 y `tallaDe()` en F5. *"Cuando lo necesito"* **es una respuesta**:
  nunca traducirla a días.
- ⚠️ **`PALABRAS_CLINICAS` es UNA lista, la de F13.** F20 la importa. Y **una prueba que barra los
  textos saltará con "no es un diagnóstico"**, porque contiene la palabra: la solución es decirlo
  sin la palabra, no excusar el texto.
- ⚠️ **Antes de escribir una pregunta, mirar `REGISTRO_DATOS`** (F20): `sensibilidadPiel` ya decía
  `usan: [… 'barba' …]` siete fases antes. Van dos veces (D-15 fue la primera).
- ⚠️ **Una casilla de "qué gestionas" NO es un interruptor de apartado** (F21). Colgar las rutinas de
  la casilla *"Afeitado"* dejó sin rutinas a quien solo marcaba *"Barba"*. `deApartado2` separa las
  dos listas, y **`elegirPartes` no toca los interruptores**: volver a elegir qué gestionas no puede
  apagar algo por la espalda.
- ⚠️ **`TEXTOS_ESTADO_DIA` son TEXTOS, no objetos** (F21): leer `.nombre` dejaba el estado del día en
  blanco **y hacía que el barrido de palabras clínicas no mirara ninguna**. Lo cazó el navegador.
- ⚠️ **Borrar una rutina NO borra su historial** (F21): *"23/08 — Afeitado ⭐ 5/5"* pasó. Los
  registros se quedan huérfanos, como los cortes y las citas de F11.
- ⚠️ **Una cuenta exacta de llaves en una prueba es una bomba de relojería.** La de
  `test-papelera.mjs` saltó en F21 al añadir dos entradas legítimas, y la de `test-estilo-hombre.mjs`
  —`MODULOS_EH.length === 13`, **nueve veces**— saltó en F23. Comprobar **que estén las que tienen
  que estar**, no cuántas hay.
- ⚠️ **Añadir un módulo es UNA LÍNEA en `MODULOS_EH`** (F1, confirmado por F23): categoría, icono,
  fase y sinónimos van ahí. Ni un `case`, ni un `if`, ni un registro aparte.
- ⚠️ **La racha es la GLOBAL, y si no la tiene NO se pinta** (F23, apartado 10). Nunca un contador
  guardado, y nunca proponerle crearla: sería empujarle a algo que no ha pedido.
- ⚠️ **Un evento derivado FILTRA por el rango que le piden** (F23). Sin eso, una revisión de octubre
  salía al pedir los eventos de agosto y el calendario la pintaba en el mes equivocado.
- ⚠️ **Un consejo "general" no mira sus datos** (F23, apartado 11). En cuanto los mira, deja de ser
  general y pasa a ser una instrucción personalizada, que es lo que el enunciado prohíbe.
- ⚠️ **La auditoría de ME F4 lee el código y busca los NOMBRES LITERALES** de módulo y colección en
  `eliminarConPapelera(...)`. Una colección pasada como variable no la ve, y salta como "colección
  sin borrado real".
- ⚠️ **Antes de escribir una pregunta que otra fase también hará, DECLARARLA COMPARTIDA** (F24). Los
  aromas los pregunta la F18 y la F24; se declararon en el registro de la F4 con `usan` para las dos,
  y la que llegue después los lee. Tercera vez (D-15 y `sensibilidadPiel` fueron las otras).
- ⚠️ **"Mi X actual" y "mi X favorito" NUNCA se deducen el uno del otro** (F24, apartado 12). Son dos
  campos, y marcar uno no toca el otro.
- ⚠️ **Un id que apunta a algo borrado se limpia EN EL NORMALIZADOR** (F24): `actual` y `porOcasion`
  se validan contra lo que existe. Guardar el id de un perfume que ya no está es guardar una mentira.
- ⚠️ **Lo que él dice que NO quiere vale tanto como lo que quiere** (F24, apartado 3), y se le repite
  con sus palabras: *"dijiste que preferías evitar…"*, nunca *"no te gusta"*.
- ⚠️ **Una recomendación es una EXPLICACIÓN, no una nota** (F25, apartado 7): cada motivo es una
  frase entera, y **el que no tiene ninguna no se propone**. Nunca una puntuación a la vista.
- ⚠️ **Apagado y vacío son DOS COSAS** (F25, apartados 10 y 17). Una parte opt-in apagada devuelve
  `null`, no `[]`: si no, la pantalla pinta siete días en blanco de algo que él no ha activado.
- ⚠️ **"No repetir" BAJA de sitio, no esconde** (F25, apartado 11). Si es el único que encaja, se
  propone igual y se dice cuándo lo usó. Esconderlo sería decidir por él.
- ⚠️ **Un descarte se guarda CON su contexto** (F25, apartado 8): descartar un perfume para la noche
  no lo descarta para el trabajo. Y caduca: *"continuamente"* no es *"nunca más"*.
- ⚠️ **UN ACCESORIO ES UNA PRENDA DEL ARMARIO** (F26). El armario ya tenía la categoría `accesorios`
  desde AR F1, así que el reloj vive allí **una sola vez** y aquí solo queda un **envoltorio** con lo
  que el armario no sabe. `CAMPOS_DE_LA_PRENDA` es la frontera escrita, con una prueba por campo:
  guardar aquí el nombre "por si acaso" es media ficha en un sitio y la ficha entera en otro.
- ⚠️ **Añadir un accesorio ESCRIBE EN EL ARMARIO** (F26). El módulo devuelve un **plan** con las dos
  piezas y guarda `App.jsx`, que es el dueño de los dos almacenes; la prenda la construye
  `crearPrenda`, la fábrica del armario. Mismo reparto que `gestionModulos.js` / `estiloDeHombre.js`.
- ⚠️ **El duplicado se comprueba ANTES de crear nada** (F26, apartado 3), y **crear otro igual exige
  decirlo**: nunca un valor por defecto. Y se busca en **todo** el armario, no solo en la categoría
  de accesorios: una gorra apuntada como "Otros" sigue siendo la misma gorra.
- ⚠️ **El favorito de un accesorio es `prenda.favorita`** (F26, apartado 7), y por eso
  `alternarFavoritoAccesorio` **no devuelve un estado de Estilo de hombre: devuelve un armario**.
- ⚠️ **Antes de escribir una lista de estilos o de ocasiones, MIRAR SI YA EXISTE** (F26): las siete
  del apartado 5 estaban enteras en `ESTILOS_VESTIR` (F6) y las siete del apartado 6 en `OCASIONES`
  (F24). Un subconjunto se declara **por sus ids**, para que renombrar uno rompa la prueba.
- ⚠️ **`prepararRestauracion` devuelve `{ moduloActualizado, yaExistia }`, NO el módulo** (F26).
  Escribir el objeto entero se lleva por delante todo el módulo en el siguiente guardado.
- ⚠️ **Elegir qué gestionas y apagar un apartado pueden ser EL MISMO interruptor** (F26, apartados 2
  y 14). Antes de crear un segundo mecanismo, comprobar si el enunciado describe el mismo dos veces.
- ⚠️ **`intereses` y `quiereHacer` VIVEN EN EL REGISTRO DE LA F4 desde la F6** (F27). La F27 guarda la
  **ficha** de cada cosa y deja el nombre allí: lo que él escribió en el perfil de estilo sale aquí
  como entrada suelta y completarla **no la duplica**. Cuarta vez que el registro evita un duplicado.
- ⚠️ **Sincronizar un dato del registro tiene DOS direcciones** (F27): al borrar o renombrar una
  ficha hay que **sacar el nombre viejo**, o vuelve como entrada suelta y el perfil sigue diciendo
  que le gusta algo que acaba de borrar. Por eso `escribirEntradas` recibe `quitar`.
- ⚠️ **"Quiero hacer" NO es una tarea** (F27, apartado 4) y **el estado es SOLO suyo** (apartado 6):
  un "Me gusta" no tiene estado, y *"ya lo hice"* **no borra nada** — deja de salir en el calendario
  porque es historial, no un plan.
- ⚠️ **Un bloque que el enunciado NOMBRA pero no DEFINE probablemente ya existe** (F27): *"📋 Mis
  preferencias"* no se define en ningún apartado, y el registro de la F4 ya las clasifica con
  `clase: 'preferencia'`. Es una vista de solo lectura, no una cuarta lista.
- ⚠️ **La nota corta es del módulo; lo extenso, del Diario** (F27, apartado 10). Se LLEVA al Diario;
  no se copia nada allí ni se trae nada de allí.
- ⚠️ **`paraPersonalizar()` devuelve, no aplica** (F27, apartado 11), con `soloLectura: true` escrito
  en el propio dato. *"Nunca modificar automáticamente otros módulos."*
- ⚠️ **UN OBJETIVO DE JOSSTYLE ES `{ texto, plazo, cumplido }`** (F28). El enunciado enumera seis
  campos, pero el sistema global solo tiene esos tres, así que **no se inventan los otros**: sería el
  segundo sistema de objetivos que la fase prohíbe. Y no hacen falta, porque **lo personal ya lo
  guarda la F27**. Antes de añadir un campo a un objetivo, mirar qué tiene Objetivos de verdad.
- ⚠️ **El progreso de un objetivo es un sí/no, no un porcentaje** (F28, apartado 10). Se enseña lo
  que hay y se dice; una barra de "35 %" sería una cifra inventada (regla 8).
- ⚠️ **`marcarYaLoHice` sin `confirmado` no escribe** (F28, apartado 5). *"**Podrá** actualizarse"* no
  es "se actualizará". Noveno `aplicarPlan` del proyecto; nunca darle un valor por defecto.
- ⚠️ **El plazo al convertir en objetivo NO tiene valor por defecto** (F28), como `ALCANCES` en HT F3:
  elegirlo por él metería su viaje a Japón en "30 días" sin decírselo.
- ⚠️ **Para llevarle a otro módulo, `navegarDesdeHoy(modulo, foco)`** (F28) — la única navegación con
  enlace directo de la app. `ObjectivesView` ya sabe destacar un id: mirar si el módulo de destino ya
  interpreta `foco` antes de escribir una pantalla nueva.
- ⏸ **NO HAY UN SISTEMA DE FOTOS GENERAL** (F28, apartado 7). Los que existen son de Salud, Armario,
  Biblioteca y Fondos, y una entrada del Diario no tiene fotos. Mientras no lo haya, **se dice en la
  pantalla**; nunca una galería paralela. Pendiente de que Josué decida.
- ⚠️ **"QUÉ SE VE" Y "EN QUÉ ORDEN" SON DE LA FASE 2** (F29, apartados 11, 12 y 15). `activo`,
  `orden`, `subirModulo`/`bajarModulo` y Gestionar apartados **ya existen**, y D2-07 prohíbe una
  cuarta lista. Una fase que quiera reordenar algo usa esas; la pantalla lo dice y lleva allí.
- ⚠️ **Una capa de resumen NO GUARDA NADA** (F29): las etiquetas, los estados y los recuentos se
  derivan en el momento. Así "se actualiza solo" no hay que programarlo: sale de no tener copia.
- ⚠️ **El estado de un módulo lo dice SU módulo** (F29, apartado 13). `FUENTES_DE_ESTADO` es una
  línea por módulo, como `MODULOS_EH`; **al añadir un módulo con pantalla, añadir su línea**, o
  saldrá "sin configurar" para siempre.
- ⚠️ **Lo que se deduce se marca como NO suyo** (F29, apartado 2). Una etiqueta sacada del armario no
  es una preferencia que él haya dicho, y la pantalla las distingue en vez de atribuírselas.
- ⚠️ **Y `pulsar()` del recorrido de Chromium SOLO PULSA BOTONES** (F29). Antes buscaba cualquier
  elemento con ese texto, y en cuanto una pantalla nueva **nombró** los módulos empezó a pulsar un
  título en vez de la plaquita. Si una fase futura repite un nombre en pantalla, esto ya lo aguanta.
- ⚠️ **AGRUPAR LOS MÓDULOS ES `CATEGORIAS_EH` + `modulosAgrupados()`** (F30, apartado 3). Si un
  enunciado pide otros grupos, **se ajusta la `categoria` del módulo** —una palabra en su línea—, no
  se escribe un mapa `id → grupo` aparte: eso es la base de datos duplicada que prohíbe la F2.
- ⚠️ **Renombrar una categoría es cambiar su `nombre`, NUNCA su `id`** (F30): "Bienestar" pasó a
  llamarse "Personal" y ningún guardado se enteró.
- ⚠️ **El orden de una sección es el de su módulo más arriba** (F29 y F30). `modulosAgrupados`
  devuelve las categorías en el orden fijo del catálogo, que en Gestionar apartados está bien pero
  en la portada dejaría el reordenado sin efecto.
- ⚠️ **Un atajo a un módulo apagado no se ofrece** (F30, apartado 9), y apagar el módulo lo esconde
  **sin borrar su elección**: al reactivarlo vuelve.
- ⚠️ **La portada lleva UNA LÍNEA por plaquita** (F30, apartados 8 y 15), y la escribe el
  `resumen…()` de su módulo. Ni estadísticas, ni historiales, ni rutinas completas, ni productos —
  **salvo que él las encienda** (F31): no automáticamente, pero puede.
- ⚠️ **LA PRESENTACIÓN DE UNA PLAQUITA NO SE GUARDA EN SU MÓDULO** (F31, apartado 12): *"cambiar la
  plaquita de Skincare solo cambia su representación… no modifica la configuración interna de
  Skincare"*. `tamanos` y `contenido` van en el almacén de la **pantalla**, indexados por id, y hay
  una prueba que lee el código y exige que `guardarConfig` solo se llame sobre el módulo anfitrión.
- ⚠️ **`LINEAS_DE_PLAQUITA` es una línea por módulo** (F31), como `MODULOS_EH` y `FUENTES_DE_ESTADO`.
  Al añadir un módulo con pantalla, añadir su línea — **y cada línea sale de su propio `resumen…()`**,
  nunca de un dato nuevo.
- ⚠️ **Los tamaños son TRES y declaran sus columnas** (F31, apartado 4). Si una fase futura necesita
  que algo ocupe dos columnas, **es `columnas: 2`**, no un `if` por id en el JSX. Y volver al defecto
  **quita la excepción**, no guarda una copia de la norma.
- ⚠️ **Una lista vacía no es "no hay lista"** (F31): sin `tieneLineas`, apagar todas las líneas de una
  plaquita hacía volver el resumen de la F30 por la puerta de atrás. Tercera vez de la lección de la
  F25 (`null` no es `[]`).
- ⚠️ **`restablecerDiseno` NO reactiva lo que él apagó** (F31, apartado 10) y
  **`personalizarAutomaticamente` no finge un "uso reciente"** que no se guarda en ningún sitio
  (apartado 17): dice el criterio de verdad. Décimo y undécimo `aplicarPlan`; **sin `confirmado` no
  escriben**.
- ⚠️ **Un límite que no puede saltar nunca es un control decorativo** (F31, apartado 7): el tope es de
  lo que **se pinta**, con su *"Mostrar todos"*, no de cuántos accesos puede elegir.
- ⚠️ **EL MOTOR DE RECOMENDACIONES ES `motorRecomendaciones.js`** (F16), y la F32 es su **cuarto**
  uso. Una fase que necesite recomendar algo **llama ahí**: nunca un cuarto `reglaAplicable`, nunca
  una segunda lista de palabras prohibidas. Y **una regla sin `requiere` no se aplica jamás**.
- ⚠️ **`null` NO ES CERO** (F32, apartado 9). Un módulo apagado deja su dato en `null`; contarlo como
  cero dispara ideas sobre algo que él ha decidido no usar. *"No lo sé"* y *"sé que no tiene ninguno"*
  son dos cosas, y `tieneDato()` del motor las distingue.
- ⚠️ **"Me interesa" NO SILENCIA: GUARDA** (F32, apartado 4). Callar lo que acaba de pedir sería lo
  contrario de lo que dice el botón. *"No me interesa"* calla también las de su tema (apartado 5);
  *"Ya lo hago"*, solo esa. Y **ningún descarte es para siempre**.
- ⚠️ **ANTES DE ESCRIBIR UNA RECOMENDACIÓN, MIRAR SI SU MÓDULO YA LA DA** (F32, prueba 13). Skincare,
  Pelo y Perfumes tienen su propio motor con datos mejores: las ideas generales son **cruzadas**, y
  cuando tocaría una suya **llevan allí** en vez de escribirla otra vez.
- ⚠️ **NO HAY UN SISTEMA DE FAVORITOS GLOBALES** (F32, apartado 15). Lo que hay son favoritos por
  módulo y las `guardadas` del motor. Se usa esa, y la pantalla dice dónde están (regla 8).
- ⚠️ **BORRAR EL HISTORIAL NO SE LLEVA LO GUARDADO** (F32, apartado 17): lo guardó él a propósito, no
  es historial. Duodécimo `aplicarPlan`; sin `confirmado` no borra nada.
- ⚠️ **DESCUBRIR (F33) NO ES IDEAS (F32).** Las dos enseñan tarjetas, se guardan, se descartan y
  tienen frecuencia, pero **💡 Ideas sale de SUS datos y explica por qué con sus cifras**, y
  **✨ Descubrir son ideas generales**: lo suyo solo decide cuáles se le enseñan, nunca el texto. Una
  tarjeta de Descubrir **no lleva `porque`**: inventarle uno sería atribuirle una razón que no tiene.
- ⚠️ **HAY UNA SOLA LISTA DE GUARDADOS** (F33, apartado 6), la de `ideasEstilo.js`, y se entra por
  `guardarEnLista`. Un módulo que quiera guardar algo ahí **pone el prefijo `desc_` a sus ids o
  declara el suyo en `idGuardable`**: sin eso, el normalizador de la F32 se los lleva (27.ª vez).
- ⚠️ **UN MÓDULO APAGADO NO APORTA CONTENIDO** (F33, apartado 4): cada tarjeta declara su módulo, y
  sin ese módulo activo no existe. Es el `null` de la F32 dicho de otra forma.
- ⚠️ **LAS ETIQUETAS SON DE CADA MÓDULO; EL COMPORTAMIENTO, DEL MISMO SITIO** (F33). Las frecuencias
  de Ideas son Baja/Normal/Alta/Nunca y las de Descubrir Poca/Normal/Mucha/Desactivada **porque así
  lo pone cada enunciado**: unificarlas sería contradecir a Josué.
- ⚠️ **UNA PRUEBA BUSCA EL MECANISMO, NO LA PALABRA** (F33, apartado 15). La frase que dice que NO
  hay seguidores contiene "seguidores", y la auditoría se llama igual: es la **quinta vez** en el
  bloque que una comprobación así habría saltado con algo que estaba bien.
- ⚠️ **NUNCA UNA COMPRA** (F33, apartado 10): ni la palabra, ni un carrito, ni un enlace inventado.
  El catálogo global está vacío a propósito (D2-03) y se dice.
- ⚠️ **LA FUENTE DE VERDAD DE UNA PREFERENCIA ES `REGISTRO_DATOS`** (F4), y la F34 lo dice con las
  palabras del enunciado: *"tipo de perfume → Perfumes. **No**: tipo de perfume → Mi estilo +
  Perfumes"*. `preferenciasEstilo.js` **no tiene almacén ni normalizador propios**, y hay una prueba
  que lee el código para comprobarlo. Antes de guardar una preferencia en un módulo, mirar el
  registro.
- ⚠️ **`misPreferencias()` (F27) ES LA VISTA DE PREFERENCIAS**, y la F34 la reutiliza agrupándola.
  Escribir otra habría sido la cuarta lista. **Quinta vez** que el registro de la F4 evita un
  duplicado.
- ⚠️ **UN AJUSTE VIVE DONDE SURTE EFECTO** (F34, apartado 7). *"Usar mis preferencias para
  recomendaciones"* se guarda en el almacén de la F32, y la pantalla de la F34 **solo lo lee**. Y
  **hace algo de verdad**: apagado, las reglas con `usaPreferencias` dejan de aplicarse.
- ⚠️ **OCULTAR Y ELIMINAR SON DOS ACCIONES** (F34, apartado 12), y *"al reactivar, recuperar la
  configuración"* **sale solo** porque `alternarModulo` no toca `config` desde la F1. No hace falta
  código: hacen falta dos frases y dos pruebas.
- ⚠️ **UN BORRADO GRANDE ENUMERA LO QUE SE VA Y LO QUE SE QUEDA** (F34, apartado 10). Borrar Estilo
  de hombre **no toca el armario, el diario, los objetivos ni el calendario**, y **no apaga sus
  apartados**: qué tiene encendido lo eligió él y no es un dato.
- 🚨 **`currentState` ES TAMBIÉN EL CONTEXTO QUE SE MANDA A LA IA.** La F34 necesitaba `estiloHombre`
  en la exportación (apartado 14) y **lo pasa aparte**, no dentro de `currentState`: meterlo ahí
  habría sido más corto y habría filtrado a la IA el perfil de piel, que tiene escrito que **no viaja
  a la IA** (F13, apartado 17). Antes de añadir algo a `currentState`, mirar quién más lo lee.
- ⚠️ **LA EXPORTACIÓN ES UNA SOLA** (`exportData.js`). Un módulo que quiera entrar devuelve **filas
  con la forma de siempre** (`modulo`, `fecha`, `detalle`, `valor`, `extra`) y no escribe ficheros.
- ⚠️ **UNA ESTADÍSTICA ES UNA VISTA, NO UN DATO** (F35, apartado 13). `progresoEstilo.js` **no guarda
  ni una cifra**: cuenta en el momento sobre los historiales que ya existen, y lo único guardado son
  preferencias de pantalla. Si una fase futura quiere "guardar el total", va a mentir en cuanto él
  borre un registro.
- ⚠️ **NUNCA UNA NOTA NI UNA COMPARACIÓN** (F35, apartados 3 y 9): ni *"73/100"*, ni *"mejor que el
  mes pasado"*. Se enseña el número y su nombre. Hay una prueba que barre todos los textos.
- ⚠️ **SIN NI UN REGISTRO NO SE ENSEÑA UN CERO** (F35, apartado 10): se dice *"todavía no hay
  suficientes datos"*. Pero **con historial, un cero en el periodo SÍ se enseña**, porque eso es un
  dato. Distinguir las dos cosas es la lección de `null` frente a `[]` de la F25.
- ⚠️ **AÑADIR UNA MÉTRICA ES UNA LÍNEA EN `METRICAS_PROGRESO`** (F35), como `MODULOS_EH` o
  `LINEAS_DE_PLAQUITA`: su módulo, su tipo y de dónde sale el dato. Ni un `case`, ni un `if`.
- ⚠️ **EL "GRÁFICO" SON OCHO CARACTERES** (F35, apartado 6): `▁▂▃▄▅▆▇█`, agrupados a catorce barras
  como mucho. Ni una librería, ni un `<canvas>`, ni un SVG — y si una fase futura quiere un gráfico,
  releer el apartado antes.
- ⚠️ **LA RACHA ES LA GLOBAL Y EL OBJETIVO ES EL GLOBAL** (F35, apartados 7 y 8; F23 lo dijo primero).
  Si no los tiene, `null` y no se pinta. Nunca proponerle crear una.
- 🚨 **OCULTAR ≠ DESACTIVAR ≠ ELIMINAR** (F36). Un módulo tiene **dos campos**: `activo` (si
  funciona) y `oculto` (si sale en la portada). Eran el mismo booleano hasta la F36, y confundirlos
  hacía imposible tener un módulo que trabaja sin ocupar sitio. **Un módulo oculto sigue dando ideas
  (F32), tarjetas (F33) y métricas (F35)**: filtrarlo también allí sería confundirlo con
  desactivado. La portada lo filtra en `seccionesDePantalla` y en `bloquesVisibles`, y **solo ahí**.
- ⚠️ **`oculto` ES EL SÉPTIMO CAMPO DEL MÓDULO**, con su línea en `normalizarModulo` — y lo guardado
  antes de la F36 se queda como estaba, porque sin el campo es `false`. Van veintiocho.
- ⚠️ **ELIMINAR LOS DATOS DE UN MÓDULO ES UN PLAN, NO UN BORRADO** (F36, apartados 5 y 6):
  `planEliminarDatos` devuelve `{ modulo, coleccion, id }` por elemento, y **quien borra es
  `App.jsx`** con `eliminarConPapelera`, la única puerta (ME F3). El plan sale del **catálogo de la
  papelera**, así que un módulo que entre allí mañana se vuelve borrable sin tocar nada.
- ⚠️ **RESTABLECER DEVUELVE LA VISIBILIDAD, PERO NO REACTIVA** (F36, apartado 8). La visibilidad es
  distribución; que un módulo funcione o no lo decidió él. Así es como el apartado 8 de la F36 y la
  decisión de la F31 dejan de chocar.
- ⚠️ **UNA DEPENDENCIA SE AVISA, NO SE IMPONE** (F36, apartados 10 y 11), con **Activar o Cancelar**.
  Y las que se declaran **existen en el código**: sin esa parte hay un `return` que lo dice. Ni una
  inventada, o sería un aviso decorativo (regla 8).
- ⚠️ **LAS PARTES LAS DECLARA CADA MÓDULO** (F36, apartado 9). `PARTES_POR_MODULO` es una línea por
  módulo que recoge las suyas y su `alternarParte*`; **ni una parte se define en la F36**.
- 🚨 **`TextInput` ES UN `<input>` PELADO** (`src/components/ui.jsx`): reparte sus props tal cual, así
  que **`onChange` recibe el EVENTO, no el valor**. `onChange={setTexto}` guarda el evento entero en
  el estado, la pantalla se pinta perfecta y **no funciona**. Pasó en la F36 y la F37 a la vez, y lo
  cazó el recorrido en Chromium — ni el build ni el renderizado lo ven. Siempre
  `onChange={(ev) => setX(ev.target.value)}`.
- ⚠️ **EL BUSCADOR GLOBAL ES `indiceBusqueda.js`** (BI F3) y **la búsqueda de módulos es
  `buscarModulos()`** (F2). La F37 no copia ninguno: busca **dentro de los ELEMENTOS** de Estilo de
  hombre, que no indexa nadie. Una fase que quiera buscar algo mira primero cuál de los tres le toca.
- ⚠️ **AÑADIR UNA FUENTE AL BUSCADOR ES UNA LÍNEA EN `FUENTES_BUSQUEDA`** (F37), y cada línea saca su
  lista del `datos*()` que ya existe. **Ni un índice guardado**: se quedaría viejo en cuanto él borre
  algo, y entonces el buscador enseñaría cosas que ya no están.
- ⚠️ **UN MÓDULO OCULTO APORTA SUS ELEMENTOS; UNO DESACTIVADO, NO** (F37). Es la F36 dicha en el
  buscador: ocultar no cambia el funcionamiento, desactivar sí.
- ⚠️ **NUNCA ACTIVAR UN APARTADO AUTOMÁTICAMENTE** (F37, apartados 13 y 14). Encontrarlo lo enseña
  marcado y **ofrece** activarlo: decimosexto `aplicarPlan`.
- ⚠️ **`atras()` NUNCA DEVUELVE `null`** (F37, apartado 9): de la raíz se vuelve a la raíz, y así es
  como no se sale de JosStyle sin querer. Y **las migas son una función**, no un estado guardado.
- ⚠️ **"RECIENTES" GUARDA IDS DE LO QUE ÉL ABRE, NUNCA LO QUE ESCRIBIÓ** (F37, apartado 5), y solo
  desde el buscador: no es un registro de navegación, que es lo que la F31 se negó a inventar.
- ⚠️ **`avisosEstilo.js` DECIDE, `notificaciones.js` MANDA** (F38), igual que `avisosHorario.js` en
  HT F10. **Nunca un segundo emisor**, y **nunca un segundo horario de silencio**: el interruptor
  general, las categorías y el descanso son de la Fase A4. Un segundo horario es el peor duplicado
  posible — el día que él cambie uno, el otro sigue despertándole.
- ⚠️ **TODO AVISO NACE APAGADO** (F38), y está escrito en el catálogo (`porDefecto: false`), no en un
  comentario. Con cosas que avisar y nada encendido, **ni un aviso**.
- ⚠️ **SILENCIAR NO ES DESACTIVAR** (F38, apartado 6): es el tercer eje después de `activo` y `oculto`
  de la F36. Un módulo silenciado sigue funcionando y sigue en la portada.
- ⚠️ **NO HAY HISTORIAL GLOBAL DE NOTIFICACIONES** (F38, apartado 13). Lo que hay es el
  antirrepetición por día de `notificarSiCorresponde`. Así que no se guarda ni un aviso enviado, y se
  dice — montar uno propio sería el historial paralelo que el apartado prohíbe.
- ⚠️ **UNA PRUEBA QUE LEE EL CÓDIGO TIENE QUE QUITAR LOS COMENTARIOS** (F38): la cabecera decía que
  aquí no se llama a `new Notification`, y el barrido saltaba **con la frase que lo promete**. Séptima
  vez en el bloque.
- ⚠️ **`SISTEMAS_EH` ES UNA LÍNEA POR SISTEMA GLOBAL** (F39), como `MODULOS_EH`, `FUENTES_DE_ESTADO`,
  `LINEAS_DE_PLAQUITA`, `METRICAS_PROGRESO`, `PARTES_POR_MODULO` y `FUENTES_BUSQUEDA`. Y su `entra`
  **son las funciones de verdad, importadas**: renombrar una rompe la compilación y hace saltar la
  prueba. Al conectar un sistema global nuevo, se añade su línea.
- ⚠️ **UNA TAREA DE JOSSTYLE ES `{ id, texto, fechaLimite, hecha }`** (F39, apartado 3), y vive en
  `productividad.tareas`. En Estilo de hombre queda **solo su `tareaId`**, como el `objetivoId` de la
  F28 y la `prendaId` de la F26. Decimoséptimo `aplicarPlan`: **sin `confirmado` no escribe**.
- ⚠️ **NO HAY FAVORITOS GLOBALES NI GALERÍA DE FOTOS GENERAL** (F39, apartados 5 y 9). El enunciado
  los da por hechos y **no existen**: se declaran con `existe: false` y su frase, que es la que se lee
  en pantalla. Fingirlos sería el sistema paralelo que la propia fase prohíbe (regla 8).
- ⚠️ **`impactoDeEliminar` ENSEÑA, NO BORRA** (F39, apartado 19): el elemento va a la papelera, se
  dice **lo que se queda sin apuntar a nada** y **lo que no se toca** — borrar un accesorio no borra
  la prenda del Armario. Limpiar los ids colgados sigue siendo del normalizador de cada módulo (F24).
- 🚨 **UN COMPONENTE JSX SIN IMPORTAR NO LO VE NI EL BUILD NI EL RENDERIZADO** (F39). `IntegracionEH`
  usó `<Field>` y `Field` **no está importado en `EstiloHombreView.jsx`**: React lanzaba al pintar esa
  tarjeta, así que **el botón que escribe la tarea no llegaba a existir** — y los 1304 casos de
  renderizado no lo vieron porque **esa tarjeta solo aparece tras pulsar un botón**. Lo cazó Chromium.
  `scripts/test-imports.mjs` tiene ahora una **segunda regla invariante** que lo comprueba.
- ⚠️ **`sinComentarios` NO ES UN ANALIZADOR** (F39): en `ui.jsx` se lleva **22 000 caracteres de
  código de verdad**. Una prueba que busque **definiciones** tiene que mirar el archivo **en bruto**;
  el limpio vale para buscar **usos**. Octava vez que una comprobación salta con algo que estaba bien.
- ⚠️ **ANTES DE CONSTRUIR UNA FASE, MIRAR SI YA ESTÁ CONSTRUIDA** (F40). Ocho de sus dieciséis
  apartados los resolvían la F3, la F1 y la F30, y rehacerlos habría sido la cuarta lista que prohíbe
  D2-07. `YA_CONSTRUIDO` los declara **con la función real** que los resuelve, como `SISTEMAS_EH`.
- ⚠️ **QUE UNA PANTALLA ESTÉ ABIERTA AHORA ES DE LA PANTALLA** (F40). Guardar `viendo` en el almacén
  hacía que volver a ver el tutorial dijera que no lo había visto, **justo mientras lo estaba
  viendo**. Lo que se guarda es el hecho —lo vio o no—, nunca dónde está el dedo.
- ⚠️ **ENCENDER UN MÓDULO NO ES USARLO** (F40, apartado 8). `sugerenciaPorUso` mira si hay **datos de
  verdad**; proponerle algo por tener un interruptor puesto es adivinar. Y **"No, gracias" se
  guarda**: no se insiste.
- ⚠️ **"AÑADIR A ESTILO" ES ACTIVAR EL MÓDULO QUE YA LO LEE** (F40, apartados 10 y 11). Ni un campo
  copiado, y hay una prueba que compara los dos almacenes: **lo único que cambia es el interruptor**.
- 🚨 **UNA PRUEBA NUNCA DEBE MIRAR DENTRO DE UN ID ALEATORIO** (F40). `uid()` es
  `Math.random().toString(36)`, y **uno de cada ciento ochenta contiene "xp"**: buscar las palabras
  prohibidas en el JSON entero del panel de rachas tumbaba `verificar.sh` un par de veces de cada
  cien **sin que nada estuviera mal**. Se quitan los ids antes de barrer. Novena vez de esta lección.
- ⚠️ **UN ESTADO ES UNA LÍNEA DE `ESTADOS_EH`** (F41), con las tres respuestas: **qué ha pasado**,
  **qué puede hacer** y **qué ha ocurrido con sus datos**. Y `COLECCIONES_EH` es una línea por lista,
  con su vacío y su botón: **un vacío sin salida es una pantalla rota** (apartado 1).
- 🚨 **UN DATO CORRUPTO SE BUSCA EN LO GUARDADO, NO EN LO NORMALIZADO** (F41). El normalizador de una
  colección **ya lo ha descartado en silencio**, así que leerlo con `datos*()` no encuentra nunca
  nada. Cada colección declara `crudo` —dónde vive sin normalizar— y su normalizador de elemento.
- ⚠️ **`avisoDeBorrado` SOLO PROMETE RECUPERAR LO QUE VA A LA PAPELERA** (F41, apartado 15). Se mira
  el catálogo de ME F3: prometerlo de lo demás sería mentir, y se dice lo contrario.
- ⚠️ **NI UNA COLA DE ESCRITURA EN ESTILO DE HOMBRE** (F41). RA F2 lo dejó escrito: una cola offline
  solo vale **si reintentar es idempotente**, y aquí no lo es —añadir un perfume dos veces son dos
  perfumes—. Sin conexión se enseña lo que hay y **se dice que para guardar hace falta conexión**.
- ⚠️ **EL ERROR DE GUARDADO, LA SINCRONIZACIÓN Y EL CONFLICTO NO SE PUEDEN DETECTAR** (F41,
  apartados 6, 8 y 9): `saveData` se traga su error y sube sin leer la versión anterior. Sus textos
  están escritos y declarados con `detectable: false`; el día que exista el mecanismo, están listos.
- ⚠️ **EL PERMISO SE PIDE UNA VEZ** (F41, apartado 12). Si el navegador ya dijo que no, se dice dónde
  se cambia y ya está: esta fase **no llama a `requestPermission`**, con una prueba que lee el código.
- ⚠️ **HAY UN REVISOR DE ACCESIBILIDAD, Y REVISA TODA LA APLICACIÓN** (F42). `revisarPantalla()`
  lee el código de una vista y devuelve los incumplimientos **con su línea**; pasa por las
  veintisiete vistas y `ui.jsx` en cada `verificar.sh`. Si una pantalla nueva pone un botón de solo
  icono sin `aria-label` o sin zona de toque, o un `<Switch>` sin `label`, **salta**.
- ⚠️ **44 PÍXELES DE ÁREA TÁCTIL, Y COMPACTO NO ES INCÓMODO** (F42, apartados 1 y 2). Para agrandar
  la zona sin agrandar el dibujo: `p-1.5 -m-1.5`.
- ⚠️ **EL COLOR NUNCA VA SOLO** (F42, apartado 6): `etiquetaDeEstado()` da **icono y palabra**. Un
  catálogo de estados con `icono` y sin `nombre` no lo puede leer quien no distingue los colores.
- ⚠️ **UN REVISOR QUE NO PUEDE FALLAR NO SIRVE** (F42). Cada regla trae un `ejemploMalo` y hay una
  prueba de que lo caza — si no, una expresión mal escrita da siempre cero problemas.
- 🐛 **Y la décima vez de la lección de siempre**: el revisor tomaba `{label}` por un botón sin
  nombre, porque quitaba las expresiones antes de buscar texto. Lo correcto era al revés: quitar
  **los iconos** y ver si queda algo.
- 🚨 **`loaded` TIENE QUE BAJAR AL CAMBIAR DE SESIÓN** (F43). Se ponía a `true` una sola vez, así que
  al entrar con otra cuenta **sin recargar** se veían los datos del usuario anterior hasta que
  Supabase contestaba. El efecto va keyado por **`session?.user?.id`**, no por `session`: Supabase
  renueva el objeto cada hora y con `[session]` saldría la pantalla de carga en mitad del día.
- ⚠️ **ESTILO DE HOMBRE NO TIENE NI PIN, NI PAPELERA, NI EXPORTACIÓN, NI GUARDADO PROPIOS** (F43), y
  hay una auditoría que **lee las 42 librerías** para demostrarlo — con ejemplos inventados que sí
  caza, porque una auditoría que no puede fallar no sirve.
- ⚠️ **EL AISLAMIENTO ES DE LA BASE DE DATOS** (F43): las cuatro políticas de `app_data` son
  `auth.uid() = user_id`, y `revisarAislamiento()` busca expresamente la permisiva
  `auth.uid() IS NOT NULL`, que dejaría a cualquiera leer la fila de cualquiera.
- ⚠️ **UN PATRÓN DE SECRETO TIENE QUE RECONOCER EL SECRETO** (F43). El primero solo aceptaba letras y
  números tras `sk-`, así que se quedaba en "sk-ant" y **no habría reconocido una clave de
  Anthropic**. Una comprobación de seguridad que no reconoce lo que busca es peor que no tenerla.
- ⚠️ **Y la undécima vez de la lección**: `schema.sql` explica en un comentario que ninguna política
  es permisiva, y buscar esa frase en el archivo entero saltaba con ella. **Quitar los comentarios
  —también los de SQL— antes de barrer.**
- 🚨 **LO QUE JOSUÉ SUBE A MANO A GITHUB NO INCLUYE LAS CARPETAS.** Sus seis `Add files via upload`
  solo llevaron los **nueve archivos sueltos de la raíz**: ni uno de `src/`. Por eso `main` tenía la
  documentación nueva y el código del 11 de agosto, y la web no cambiaba por más zips que subiera.
  **Desde v1.90.0 el trabajo se lleva a `main` desde aquí y la web se actualiza sola**; el zip es una
  copia de seguridad, no la forma de publicar. Si alguna vez vuelve a decir *"la web sigue igual"*,
  **mirar primero en qué versión está `main`**, no el zip.
- 🔓 **HIGIENE Y CUIDADO CORPORAL SON DOS MÓDULOS, Y LO DIJO ÉL** (F18, C-25). Las **siete casillas**
  del apartado 1 se reparten en `PARTES_HIGIENE` y `PARTES_CUERPO` —**dos listas**, con `enFase` en
  cada línea—, `MODULOS_EH` no cambia, y quitar 🚿 Higiene diaria **no toca** 🧴 Cuidado corporal.
  *Cuidado de manos* y *Cuidado de pies* **solo se encienden aquí**: la pantalla es la F22.
- ⚠️ **`sinDiagnostico(t)` DEVUELVE UN BOOLEANO** (F18), no un objeto. Leer `.limpio` da `undefined`,
  que es falso, así que **todos los textos salían clínicos**. Y `progresoVisible` devuelve `total`,
  no `de`. Antes de leer un campo de una función de otra fase, mirar qué devuelve.
- ⚠️ **`normalizarPregunta` SE LLEVA `seccion`** (F18): agrupar preguntas por secciones se hace
  contra el **catálogo** (`preguntaCH(id).seccion`), no contra lo que devuelve el motor. Barba ya
  tenía escrita esta misma lección, y aun así `seccionesDeCH` devolvía `[]`.
- ⚠️ **UNA LÍNEA DE `FUENTES_BUSQUEDA` USA `lista:` Y `nombre:`** (F18), no `leer:` ni `texto:`. Con
  los nombres mal, la fuente **no encuentra nunca nada** y ni el build ni el renderizado lo ven: hay
  que buscar algo de verdad y comprobar que sale.
- 🐛 **Y UNA CASILLA QUE HACÍA LO CONTRARIO DE LO QUE ENSEÑABA** (F18): la pantalla pintaba las
  marcas **desde lo guardado** pero alternaba sobre un estado local vacío, así que **marcar
  desmarcaba**. `marcadas = null` significa *"todavía no ha tocado nada"*; el valor efectivo es
  `marcadas ?? loGuardado`. **Lo cazó Chromium**, no las 1408 pruebas de renderizado.
- ⚠️ **UNA PRUEBA NUNCA ESCRIBE A MANO EL MÓDULO "QUE TODAVÍA NO TIENE X"** (F18). `test-pantalla-eh`
  y `test-gestion-estilo` usaban `cuerpo` como ejemplo de módulo sin pantalla y sin partes; la F18 le
  dio las dos cosas y **cinco comprobaciones saltaron con algo que estaba bien**. Se le pregunta al
  catálogo: `MODULOS_EH.find((m) => !LINEAS_DE_PLAQUITA[m.id])`.

⚠️ **Y dos lecciones de las pruebas de este bloque:** cuatro veces una comprobación saltó con algo
que estaba **bien** —"conseguir" contiene "seguir", la frase que dice cuándo llega el calendario, el
`fotos: 0` de una auditoría y el recuento de colecciones de F8 al añadir una legítima—. **Mirar qué
línea la hace saltar antes de tocar el código.** Y la otra: **el fallo del normalizador ya va por la
decimoctava vez** (F9 lo cazó en el mismo turno). Al añadir un campo, añadirlo a su normalizador.

