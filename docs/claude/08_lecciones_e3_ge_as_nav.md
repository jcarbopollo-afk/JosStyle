⚠️ **Y lo que dejaron las veinte primeras, que afecta a todas las demás:**

- 🚨 **UNA ACCIÓN QUE SOLO ESTÁ EN UNO DE LOS DOS BLOQUES DE UNA LISTA NO EXISTE PARA EL USUARIO**
  (GE F1, y es el fallo que reportó Josué con sus palabras: *"la única forma de que desaparezca es
  marcarla como completada"*). El menú `⋯` de un elemento del día —donde vive **Eliminar**— se
  pintaba en el bloque de las tareas **con hora** y **no en el de las de sin hora**, que son
  justamente las normales cuando apuntas algo para hoy. La acción existía en `ACCIONES_ELEMENTO`
  desde la E3 F9, la librería la ejecutaba, había pruebas de la librería en verde **y la fila no la
  ofrecía**. Una pantalla que reparte sus elementos en dos bloques tiene que repartir también sus
  acciones: **al añadir una acción a una lista, mirar cuántos caminos de pintado tiene esa lista.**
- 🚨 **QUITAR UNA DUPLICACIÓN OBLIGA A MIRAR DÓNDE SE VE CADA CASO** (GE F1). «Para hoy» de
  Productividad copiaba todas las tareas de hoy, que es lo que ya enseña Día — pero **una tarea
  vencida no sale en Día**, porque Día es hoy. Quitarlas todas la habría dejado invisible en **toda
  la aplicación**, justo lo contrario de lo que él pedía. Por eso `paraHoyPR` deja entrar **solo las
  vencidas**, y eso no es una excepción de conveniencia: es la única lista que las enseña.
- ⚠️ **«REORGANÍZALA» NO ES «ELIMÍNALA»** (GE F1, y él lo escribió así: *"no elimines la
  funcionalidad de tareas de Productividad si forma parte de la aplicación; reorganízala"*). Las seis
  mini-apps siguen enteras; lo que se ha quitado es la copia, no la sección.
- ⚠️ **UN RÓTULO QUE NO CABE SE ACORTA EN EL CATÁLOGO, NUNCA CON UN `if` EN EL JSX** (GE F1):
  «Carbohidratos» no entra en un tercio de ancho, así que `INDICADORES` tiene un campo `corto` y la
  tarjeta grande de kcal conserva el nombre entero. Y **el número de columnas sale de la longitud de
  la lista** (`macros.length === 3 ? 'grid-cols-3' : 'grid-cols-2'`), no escrito a mano: un «3» a
  mano se queda viejo el día que haya un cuarto macro.
- 🚨 **QUITAR NO ES ELIMINAR, Y CONFUNDIRLO PIERDE DATOS** (AS F2, y es la fase entera). Quitar una
  asignatura de un programa o de una clase **rompe esa relación y nada más**; eliminarla es otra
  acción, más protegida, que **sin `confirmado` no toca nada** (el patrón `aplicarPlan`, y ya van más
  de veinte). Lo mismo vale hacia arriba: **borrar un programa o un horario no borra sus
  asignaturas** — las usan, no las contienen.
- 🚨 **UN AVISO QUE SOLO MIRA SU MÓDULO SE LLEVA POR DELANTE EL OTRO** (AS F2).
  `impactoDeEliminarAsignatura` contaba exámenes, temas y horas — y **ni un bloque del horario**, así
  que eliminar una asignatura borraba las clases de Josué **sin decirle que existían**. Y el borrado
  **nunca tocaba `horarioTop`**, dejando actividades con un `asignaturaId` muerto. **Antes de escribir
  un aviso de borrado, buscar TODOS los módulos que apuntan a esa entidad.**
- 🚨 **«DÓNDE SE USA ESTO» SE CONTESTA UNA VEZ, PARA TODOS** (AS F2, apartado 5): `usosAsignatura.js`
  mira los dos almacenes y de él leen Estudio y Horario. Con una cuenta por módulo, **los dos avisos
  dirían números distintos sobre la misma asignatura** — y el usuario creería al que le convenga.
  ⚠️ Y **no guarda nada**: una lista de «dónde se usa» se queda vieja en cuanto él borre un bloque, y
  entonces miente justo cuando más importa.
- ⚠️ **LO QUE VUELVE Y LO QUE NO VUELVE SE DICEN POR SEPARADO** (AS F2, y regla 8): la asignatura va a
  Eliminados recientes, pero **el horario no tiene papelera** (E3 F5), así que sus clases se borran de
  verdad. Meterlo todo en la misma frase habría prometido una recuperación que no existe.
- 🔓 **TRES COMPROBACIONES DE LA E3 F45 SE DAN LA VUELTA, Y EL INVARIANTE SIGUE EN PIE** (AS F2).
  Vigilaban que al borrar un área sus temas fueran a la papelera —un fallo real que aquella fase
  arregló—. El apartado 10 pide que el área **ya no se los lleve**, así que *lo que se saca del módulo
  tiene que ir a la entrada* sigue siendo cierto: **lo que ha cambiado es que ya no se saca**.
  ⚠️ Y el resultado es **más seguro que antes: antes se recuperaban, ahora ni se pierden.**

- 🚨 **ANTES DE CONSTRUIR UN SISTEMA COMPARTIDO, MIRAR SI YA LO ESTÁ** (AS F1, y es la lección más
  repetida del proyecto). El encargo pedía *"que dejen de funcionar como sistemas independientes"*, y
  **no eran dos sistemas**: el catálogo **es** `estudios.asignaturas` desde la Fase 6, `App.jsx` se lo
  pasa a `HorarioView`, y `horario.js` lo declara desde HT F1 —*"una actividad no las copia: apunta a
  ellas por `asignaturaId`"*—. Construir uno nuevo habría dejado las asignaturas de Josué invisibles
  en uno de los dos módulos. **Lo que faltaba eran tres conexiones, no una arquitectura.**
- 🚨 **UN DESPLEGABLE QUE TE OFRECE ALGO Y AL ELEGIRLO CREA UNA COPIA ES PEOR QUE NO OFRECERLO**
  (AS F1). `sugerencias()` ya listaba las asignaturas de Estudios, pero `buscarActividad` solo miraba
  `horarioTop.actividades`: una asignatura **todavía sin actividad no se encontraba**, y el
  `if (!actividad)` creaba una con el nombre copiado y `asignaturaId: null`. **Ése era el duplicado
  que reportó Josué**, y lo ofrecía la propia aplicación.
- 🚨 **UN CAMPO DENTRO DE LA ENTIDAD CONFUNDE IDENTIDAD CON USO** (AS F1, apartado 4). Con
  `programaId` dentro, una asignatura **tenía** que pertenecer a un programa, así que no existía el
  estado *"está en el catálogo y todavía no la usa nadie"* — y sin ese estado no se puede crear una
  desde Horario. Se absorbe en `programaIds` **desde el normalizador**, que es `absorberColeccionId`
  de la BL F7 otra vez: **lo guardado no se pierde ni se mueve**, y no quedan dos fuentes de verdad.
- ⚠️ **UNA FASE NO CAMBIA UN COMPORTAMIENTO QUE NO LE HAN PEDIDO** (AS F1): borrar un programa sigue
  llevándose sus asignaturas a la papelera, **exactamente como antes**. Que deje de hacerlo es el
  apartado 10 de AS F2; hacerlo aquí habría cambiado lo que pasa con sus datos por la puerta de atrás,
  en una fase que solo pedía conectar. La cascada solo pasa a leer la relación.
- 🐛 **UN NOMBRE VACÍO «PORQUE YA LO PONE OTRO» DEJA UN HUECO MIENTRAS EL OTRO NO ESTÁ** (AS F1, y son
  **diez rojos** míos). Puse el `nombre` de la actividad a `''` al enlazarla con una asignatura — el
  nombre bueno lo pone ella—, pero **hasta que `App.jsx` guarda el catálogo la asignatura no existe
  todavía**, así que la actividad se quedaba como «Sin nombre» y se rompían reutilizarla, las
  sugerencias y el aviso de duplicado. Se guarda igual: `nombreDeActividad` **da preferencia** a la
  asignatura y solo cae al guardado si no la encuentra, así que renombrar en Estudio sigue mandando
  **y** hay nombre en el hueco.
- 🔓 **TRES COMPROBACIONES QUE GUARDABAN EL MODELO VIEJO PASAN A GUARDAR EL NUEVO** (AS F1, y la
  SU F1 → SU F2 lo dijo primero): las de la E3 F43 afirmaban que **una asignatura sin programa no
  podía existir**, que es justo lo que esta fase construye. Se les da la vuelta, no se borran.
  ⚠️ Y la casilla `relacion` de la auditoría pasa a leer **lo guardado**, no lo normalizado (E3 F41):
  el normalizador ya ha limpiado el campo malo, así que **no podría ponerse roja jamás** (EH F42).

- 🚨 **UN DETECTOR PUEDE ESTAR BIEN Y ESTAR DANDO UN NÚMERO FALSO: MIRAR QUÉ LISTA LE DAN** (GE F2,
  y es el fallo que reportó Josué). El aviso decía *"2 choques de horario"* sobre un horario sin un
  solo solape — pero `conflictosDelDia` estaba perfecto. Lo que pasaba es que **`duplicarHorario`
  dejaba la copia activa y vigente desde hoy con las mismas clases**, y `resolverDia` **suma todos
  los horarios vigentes** (que es su función: así conviven el del instituto y el del gimnasio), así
  que **cada clase se resolvía dos veces**. **Antes de tocar un cálculo que da un número raro, mirar
  de qué lista sale.**
- 🚨 **EL ARREGLO OBVIO ERA EL QUE ROMPÍA EL CASO QUE HAY QUE CONSERVAR** (GE F2). Acotar la
  detección al horario que se está mirando —`contextoTemporal` ya tiene el `horarioId` y no se lo
  pasa— quitaba el aviso falso **y escondía el choque de verdad** entre dos horarios distintos, que
  es justo lo que el enunciado exige detectar: medido, de 1 a 0. **Antes de acotar algo para que
  calle, comprobar qué deja de decir.**
- ⚠️ **QUE UNA FUNCIÓN IGNORE UN PARÁMETRO NO ES SIEMPRE UN FALLO** (GE F2): `tiempoLibre`,
  `avisosDelDia` y `materialDelDia` también descartan el `horarioId`, y **es correcto** — son hechos
  de la vida real del día, no el dibujo de una rejilla. Acotarlos haría que la aplicación dijera que
  tiene la tarde libre teniendo entrenamiento, o dejara fuera de la mochila el material del otro
  horario. **Cuatro llamadas iguales, y solo una estaba mal.**
- ⚠️ **«DUPLICAR PARA OTRO CURSO» NO PUEDE EMPEZAR HOY** (GE F2): la copia nace **archivada** —de
  donde se restaura de un toque, con sus clases intactas—, **salvo** si trae un `desde` futuro: ahí
  se queda activa porque `horarioVigente` ya la deja fuera hasta esa fecha y **se enciende sola**.
  Archivar también ésa habría sido «arreglar» lo que no estaba roto. **El límite de un arreglo se
  encuentra mirando quién más llama a la función** — lo dijo una prueba que ya existía y siguió verde.
- 🚨 **UN NÚMERO SUELTO NO SE PUEDE DIAGNOSTICAR** (GE F2). *"2 choques de horario"*, sin decir
  cuáles ni de qué horarios, hizo este fallo indescifrable — y el evento **ya traía `horarioNombre`
  desde HT F1**, sin que lo usara nadie. Ahora cada choque se enseña entero y, si viene de dos
  horarios, se dice cuáles y qué hacer. ⚠️ **Eso es lo que arregla los datos que Josué YA tiene
  guardados**; lo demás solo evita volver a crearlos.
- 🐛 **UNA FÁBRICA DE ESCENARIOS QUE LLAMA A `uid()` DEVUELVE IDS DISTINTOS CADA VEZ** (GE F2, y lo
  cazó mi propia prueba): `escenario()` creaba un horario nuevo en cada llamada, así que pasarle el
  `h.id` de fuera **no encontraba nada** —`duplicarHorario` devolvía su error y el estado no
  cambiaba— y dos comprobaciones fallaban **diciendo otra cosa**. Lo que no varía se crea una vez.

- 🚨 **NADIE MEDÍA EL ANCHO, Y POR ESO LA PANTALLA SE ARRASTRABA EN SU iPHONE** (GE F1). La
  comprobación nueva de esta fase —`scrollWidth > innerWidth` a 375 px— destapó que **las cuatro
  pestañas de Nutrición no caben**: «📊 Estadísticas» pide 123 px y le tocaban 80, así que la página
  se salía 6 px. Venía de la **E3 F38**, que añadió la cuarta, y las 19 578 comprobaciones no lo
  veían porque **ninguna miraba el ancho**. **Una comprobación nueva sobre una pantalla vieja
  encuentra lo que llevaba ahí desde antes**: al añadir una medida, no dar por hecho que lo que
  destape es tuyo.
- ⚠️ **UN DESBORDAMIENTO NO SE ARREGLA RECORTANDO EL TEXTO** (GE F1): `truncate` lo quita y deja
  «📊 Esta…», y una pestaña que no se puede leer no dice a dónde lleva (regla 8) — medido, además
  cortaba *Favoritos*. Se envuelve (`flex-wrap`): la que no cabe baja a su línea **entera**, y en una
  pantalla ancha siguen todas en fila porque `flex-wrap` solo actúa si hace falta.
- ⚠️ **Y SE ARREGLA EN EL CONTENEDOR, NO EN EL COMPONENTE COMPARTIDO** (GE F1): `ToggleTab` lo usan
  **diez vistas** con hasta seis pestañas; tocarlo desde una fase de Nutrición habría cambiado toda
  la aplicación. **Antes de arreglar algo en `ui.jsx`, contar cuántas pantallas lo usan.**
- 🐛 **UNA COMPROBACIÓN QUE AFIRMA EL ORDEN LITERAL DE UNA LISTA ES UNA BOMBA DE RELOJERÍA** (GE F1,
  y es la lección de `MODULOS_EH.length === 13` por enésima vez). La de la E3 F29 afirmaba la
  secuencia exacta de motivos de `paraHoyPR` **incluido `tarea_alta_hoy`**, que desde esta fase ya no
  puede aparecer: saltó con el código bien. Se comprueba **el mecanismo** —que siga ordenada de más
  peso a menos—, no la lista de entonces.

- 🐛 **EL BARRIDO DE HEX SOLO SE SALTA LAS LÍNEAS QUE *EMPIEZAN* POR `//`, `*` O `/*`** (NAV F3, y es
  la decimosexta vez de la lección de siempre en otra forma). Un comentario de varias líneas sin
  asterisco al margen —el estilo que usa medio proyecto— que mencione un color de seis dígitos
  **hace saltar la regla 2 con el código bien**. Si hay que explicar un color en un comentario, se
  dice **con palabras**, no con el literal.

- 🚨 **UNA FOTO SE GUARDA COMO CAMINO, NUNCA COMO URL FIRMADA** (NAV F3, y la E3 F17 lo dijo con las
  portadas de los libros): una URL de Supabase caduca en **una hora**, así que guardarla es guardar
  algo que deja de funcionar mientras él duerme. La entidad del álbum **ni siquiera tiene campo
  `url`**, y su condición de fase se pone roja si alguien guardara una.
- 🚨 **EL AISLAMIENTO DE UN BUCKET ES DE LA BASE DE DATOS** (NAV F3, EH F43, EH F63). La primera
  carpeta del camino es el `auth.uid()` y las tres políticas RLS exigen que coincida, así que **un
  usuario no puede ver ni borrar las fotos de otro aunque sepa el camino**. Hay una prueba que busca
  expresamente la permisiva `auth.uid() IS NOT NULL` para asegurarse de que **no** está.
- ⚠️ **UN BUCKET NUEVO ANTES QUE UNA CARPETA DENTRO DE OTRO** (NAV F3): meter las fotos de Relación
  en `biblioteca` o `armario` obligaría a distinguirlas **por convenio de nombre de archivo**, que es
  el acuerdo implícito que se rompe solo. Mismo motivo por el que `fondos` no vive dentro de
  `armario`.
- 🐛 **`RelationView` NO TENÍA NI UN CASO DE RENDERIZADO** (NAV F3): la **quinta** vista así, tras
  `LibraryView`, `HealthView`, `NutritionView` y `EstudiosView`. Se pintaba en producción y no la
  probaba nadie — **detrás del PIN, que es justo donde menos se mira**. ⚠️ Y el Álbum necesita sus
  propios casos: `RelationView` arranca en la pestaña de Fechas, así que renderizarla **no pinta ni
  una línea del álbum**. Al tocar una pantalla, mirar primero si está en `smoke-vistas.jsx` — **y si
  lo que tocas solo aparece tras pulsar algo, exportarlo y probarlo aparte**.
- ⏸ **EL RECORRIDO NO PUEDE ENTRAR EN RELACIÓN** (NAV F3): el módulo vive detrás del `PinGate` y el
  recorrido no crea un PIN. Así que el Álbum está probado en el dato, en la pantalla y en las
  políticas, **pero la subida de verdad la tiene que probar Josué** — como todo lo que toca Supabase
  (R1). Está dicho en vez de dado por bueno.

- 🏷️ **EL APARTADO SE LLAMA «IMAGEN PERSONAL», Y SUS IDS SIGUEN SIENDO LOS DE ANTES** (NAV F2). El
  rótulo cambió porque Josué no quería un apartado limitado por género; **`estilo-hombre`,
  `estiloHombre`, `MODULOS_EH` y `EstiloHombreView.jsx` NO se tocaron**, porque son claves de
  `app_data` y de la personalización de la Fase 19. ⚠️ Y **los comentarios siguen diciendo «Estilo de
  hombre» a propósito**, como el proyecto conserva *JC Fitness*: si lees ese nombre en un comentario,
  es este módulo. Elegido *Imagen personal* y no *Cuidado personal* por dos motivos que salen del
  contenido real: ocho de sus diecisiete apartados están escritos en términos de **cómo te
  presentas** (*"Físico y postura"*, *"Descanso y aspecto"*, *"Lo que se nota fuera"*), y la
  categoría más grande de dentro **ya se llama «Cuidado»** — habría sido *«Cuidado personal →
  Cuidado»*, la redundancia de la E3 F30.
- 🐛 **UN REEMPLAZO MASIVO SE COME EL SITIO QUE GUARDA LO QUE ESTÁS REEMPLAZANDO** (NAV F2).
  `NOMBRE_ANTERIOR_ESTILO = 'Estilo de hombre'` **es código**, así que el barrido lo dejó diciendo
  `'Imagen personal'`: el nombre anterior era el nuevo. Lo cazó su propia prueba. **Al renombrar en
  masa, mirar quién guarda el nombre viejo a propósito.**
- 🐛 **`scripts/generar-doc-eh.mjs` TENÍA LA RUTA DE SALIDA ESCRITA A MANO** apuntando a
  `C:/Users/clapi/JosStyle` — el ordenador de quien lo escribió (NAV F2). En cualquier otro sitio
  reventaba, así que la promesa de este archivo —*"si añades un módulo y no regeneras, la
  verificación se pone roja"*— **llevaba tiempo sin poder cumplirse**. Ya se calcula desde el propio
  archivo. **Una herramienta que solo funciona en una máquina es una herramienta que no existe.**
- 🚨 **«ELIMINAR» PUEDE EXISTIR Y AUN ASÍ NO EXISTIR** (NAV F4). El botón de borrar una tarea llevaba
  ahí desde la E3 F26, **dentro del detalle**, y Josué reportó que no había forma de eliminar una
  tarea sin completarla. Tenía razón: **si hay que abrir algo para encontrar su salida, no hay
  salida** (E3 F24). El arreglo fue sacar la de siempre a la fila —**el mismo `onDelete`**, no una
  segunda puerta—, no añadir un borrado nuevo.
- ⚠️ **UN ICONO REPETIDO HACE QUE DOS APARTADOS PAREZCAN EL MISMO** (NAV F4): Hábitos llevaba
  `Flame`, que es el icono del módulo **Rachas**. Ahora es `ArrowUpRight` (↗), comprobado que no se
  usa en ninguna otra parte. ⚠️ Y **la llama se queda donde sí significa algo**: en Rachas y junto al
  número de racha de un hábito. El concepto no se movió; dejó de repetirse.
- 🐛 **Y UNA COMPROBACIÓN QUE PASÓ EN FALSO** (NAV F4): con el icono a `null`,
  `!/flame/.test(null || '')` es `true` — decía que ya no era la llama **sin haber encontrado ningún
  icono**. Un verde por no haber mirado es peor que un rojo: **antes de negar algo de un valor,
  exigir que el valor exista.**

- 🚨 **UN ÁREA ES UNA LISTA DE IDS: REORGANIZARLA ES NAVEGACIÓN, NO DATOS** (NAV F1, y la E3 F23 lo
  dijo con Objetivos). Mover Calendario y Horario a Gestión, y el apartado de estilo a Bienestar,
  **no toca ni una clave de `app_data`**: lo guardado sigue donde estaba y la personalización de la
  Fase 19 —orden y ocultos, indexada por id— no se entera. **Antes de mover un módulo de sitio,
  separar qué es el acceso y qué es el dato.**
- 🚨 **AGRUPAR TRES PANTALLAS ES RENDERIZARLAS, NUNCA COPIARLAS** (NAV F1). `NumbersView` importa
  `StatsView`, `PredictionsView` y `AchievementsView` y las pinta **tal cual**; hay una prueba que
  comprueba que se importan y se usan, porque el día que alguien las «integre» copiando su contenido
  habrá **dos versiones de la misma pantalla** y acabarán diciendo cosas distintas.
- ⚠️ **UN ID PUEDE SOBREVIVIR A SU MÓDULO** (NAV F1): `estadisticas`, `predicciones` y `logros` ya no
  están en `MORE_NAV`, pero sus ids siguen vivos en los presets de `tokens.js`, en `experienciaReal`,
  en `auditoriaFinal` y en `resumenesHub`. Quitar sus `case` habría dejado esos cuatro sitios cayendo
  al `default` con dos líneas en blanco — el fallo silencioso de siempre.
- 🐛 **UN NÚMERO QUE SIEMPRE ES VERDAD NO ES UN DATO** (NAV F1). `hayDatosPara('logros')` devolvía
  `true` a secas —*"siempre hay insignias que enseñar, aunque estén bloqueadas"*, que es cierto—, y
  con la aplicación recién estrenada la pantalla decía **«1 de 3 con datos»** teniendo Josué cero
  registros. La pantalla no pregunta *"¿hay algo que dibujar?"*: pregunta **"¿tiene datos?"**. Una
  insignia bloqueada no es un dato suyo.
- 🐛 **«Más» NO ES SUBCADENA DE «Además»** (NAV F1), por la `M` mayúscula — y `pulsar` busca el texto
  tal cual. Renombrar el área habría puesto **las 44 entradas del recorrido rojas en cascada**, y una
  cascada esconde qué se está probando de verdad. Cazado **antes** de gastar los 28 minutos de
  navegador: al renombrar algo por lo que se navega, lo primero es barrer el recorrido.
- 🐛 **Y LA TERCERA VEZ DE LA PRUEBA QUE ESCRIBE A MANO UN MÓDULO** (NAV F1, tras la E3 F23 con
  «metas» y la EH F18 con `cuerpo`): `test-buscador` tenía la lista de módulos escrita a mano con los
  tres que dejaron de serlo, y esperaba que «gráficas» llevara a `estadisticas`. **Lo que se
  comprueba es que la palabra siga encontrando algo**, no a qué módulo llevaba en su día.

- 🚨 **UN BUCKET QUE NADIE HA CREADO ES UN BOTÓN QUE NO GUARDA NADA** (Ajustes · Perfil). La foto de
  perfil pedía a gritos un sexto bucket de Storage, y habría sido lo natural. Pero cuando se
  construyó, **dos de los cinco —`armario` y `fondos`— llevaban meses sin existir de verdad**: su SQL
  seguía sin ejecutarse en Supabase. Un sexto habría nacido igual de muerto y el botón «Elegir foto»
  habría fallado en silencio en el iPhone de Josué — regla 8 exacta. Va **dentro de `perfil`**, como
  `data:` URI recortado a 256 px y topado a 96 KB, en la fila de `app_data` que ya tiene sus cuatro
  políticas `auth.uid() = user_id`. ✅ **Josué ejecutó esos dos bloques el 2026-09-12**, así que el
  hecho ya no vale — **pero la decisión sí, y no se revisa**: mover la foto a un bucket ahora sería
  una migración de datos a cambio de nada, porque 20 KB en la fila que ya se carga no cuestan una
  petición aparte ni una URL firmada que caduca (E3 F17). **Antes de elegir dónde se guarda algo,
  mirar si ese sitio existe de verdad** — y una vez elegido bien, no se mueve porque cambie el
  paisaje.
- 🚨 **UN CAMPO QUE NADIE LEE NO FALLA NUNCA, Y ÉSTE LLEVABA ASÍ DESDE LA FASE A2** (Ajustes ·
  Perfil). `nombreMostrado` estaba en `DEFAULT_PERFIL`, tenía su campo en Ajustes y hasta prometía
  *"Se usará el nombre"* en el marcador — **y no lo leía ni una pantalla**. Josué podía escribirlo y
  no pasaba nada en ninguna parte. `nombreParaSaludo()` es ahora la única respuesta a *"¿cómo le
  llamo?"*, como `tallaDe()` y `frecuenciaDeCorte()`. Es la lección de la E3 F3 (`icono` en
  `CATEGORIAS_ARMARIO`) por segunda vez: **al añadir un campo, comprobar que alguien lo lea**.
- 🚨 **`GhostBtn` REPARTÍA `disabled` SIN USARLO** (Ajustes · Perfil, y lo cazó una prueba mía al
  ponerse roja). El «Cancelar» de la foto de fondo llevaba **desde que existe** siendo pulsable en
  mitad de una subida: la pantalla se pinta perfecta y el atributo simplemente no llega al `<button>`.
  Es el `ref` que se comía `Textarea` (E3 F20) otra vez. **Antes de pasarle una prop a un componente
  de `ui.jsx`, comprobar que la acepta.**
- ⚠️ **SIN FOTO SE PINTAN SUS INICIALES, NO UNA SILUETA GRIS** (Ajustes · Perfil): un hueco con tus
  iniciales parece tuyo; uno con el monigote de desconocido parece un error. El icono de persona
  queda solo para cuando tampoco hay nombre.
- ⚠️ **QUITAR LA FOTO SÍ PREGUNTA, Y ES LA EXCEPCIÓN CORRECTA** (Ajustes · Perfil): esto **no va a
  Eliminados recientes** —la papelera guarda elementos de una lista, no un campo de un perfil—, así
  que no se recupera y el aviso lo dice. Prometer lo contrario sería mentir en pantalla; no preguntar,
  perder la foto de un toque.
- 🐛 **`pulsar()` COMPARA EL `aria-label` ENTERO Y EL TEXTO POR TROZOS** (Ajustes · Perfil, **tres
  rojos míos en una sola sección**). Escribí «Volver atrás» donde el botón se llama «Volver a
  Ajustes»; me salté el toque en **«Más»**, que es por donde se entra a Ajustes —las cinco pestañas
  son Inicio + las cuatro áreas—; y usé «Hoy» para volver a la portada, **que se llama «Inicio»**:
  ése no falló, encontró **otro** botón que contiene la palabra y salió **verde habiendo acabado en
  otra pantalla**, que es peor que un rojo. Y una navegación rota arrastra las treinta siguientes:
  dos salieron verdes por casualidad. **Mirar cómo se llama de verdad antes de escribirlo.**

- 🚨 **UN TEMPORIZADOR SE HACE CON TIMESTAMPS, NUNCA RESTANDO SEGUNDOS** (E3 F25). El Pomodoro de la
  Fase 6 era un `setInterval` que restaba uno cada vez: **bloquear el iPhone diez minutos dejaba el
  reloj diez minutos por detrás**, porque Safari congela los temporizadores de una pestaña que no se
  ve. Se guardan cuándo empezó y cuánto dura, y lo que queda **se resta**: sobrevive al segundo
  plano, a recargar y a cambiar de pantalla, y la pausa es sumar el rato parado.
- ⚠️ **UN INTERVALO EN UNA PANTALLA SOLO DEBE REDIBUJAR** (E3 F25), nunca llevar la cuenta. Si lleva
  la cuenta, el dato depende de que el navegador le dé tiempo de ejecución — y no se lo da.
- ⚠️ **UN NÚMERO QUE OTROS MÓDULOS YA LEEN SE PROYECTA, NO SE DUPLICA** (E3 F25):
  `productividad.pomodoros` lo leen `avisosPlanificacion` y `estadisticasPlan` desde la Fase 6, así
  que se **recalcula desde las sesiones** en vez de incrementarse a mano al lado. Una sola fuente de
  verdad y una proyección que no puede desviarse.
- ⚠️ **NO SE DECLARA UN SONIDO QUE NO EXISTE** (E3 F25): la biblioteca es de SO F4 y tiene sus 46
  archivos. Se emite uno que ya existe; declarar un evento nuevo sin archivo es declarar un sonido
  que no suena. Y **se EMITE al bus**, nunca se reproduce desde una pantalla.

- 🚨 **UNA FUNCIÓN QUE PONE UN VALOR A PELO DEJA DE SER CORRECTA EN CUANTO ESE VALOR VARÍA** (E3 F24).
  `rachaDeHabito` le ponía la regla diaria a pelo —lo correcto mientras todos los hábitos eran
  diarios—, así que al darles frecuencia, uno de lunes-miércoles-viernes **se medía como diario**:
  racha rota cada martes y un 50 % de cumplimiento con el hábito perfecto, **sin que fallara nada**.
  Al añadir una variante a una entidad, buscar quién daba por hecho que no la había.
- 🚨 **UNA FRECUENCIA NUEVA VA AL MOTOR, NO AL MÓDULO** (E3 F24, y EH F14 lo dijo primero):
  `dias_concretos` y `veces_por_semana` son clases de `CLASES_REGLA`, y el recorrido por semanas está
  **en el mismo bucle** que el diario. Con dos motores, Hábitos y el Centro de Rachas dirían números
  distintos. La lista de frecuencias es del módulo; **el comportamiento es del motor**.
- 🚨 **`NO_TOCA` ES EL QUINTO ESTADO DE UN DÍA** (E3 F24): un día que la regla no pedía **ni cuenta ni
  rompe**. Sin él, cualquier hábito que no sea diario pierde la racha en cuanto pasa un día libre — y
  eso es literalmente lo que el enunciado prohíbe. Lo mismo vale para el porcentaje: **el denominador
  son los días que tocaban**, no los del calendario.
- ⚠️ **UN PORCENTAJE QUE CASTIGA POR ALGO A LO QUE NO TE COMPROMETISTE NO ES UNA ESTADÍSTICA** (E3
  F24). Y sin nada que hacer hoy, `null`: un 0 % sería inventarse un mal día donde no tocaba nada.
- 🚨 **UN ELEMENTO RECIÉN CREADO NO PUEDE DESAPARECER POR EL FILTRO PUESTO** (E3 F24, **y lo encontró
  Chromium**). Se entra a Hábitos por el filtro *Hoy*: crear uno de lunes, miércoles y viernes **un
  domingo** lo guardaba perfectamente y **no se veía por ninguna parte**, y los filtros solo salían a
  partir de tres. Ni el build, ni el renderizado, ni 151 comprobaciones de Node lo vieron. Al crear
  algo que no cabe en el filtro actual, **cambiar de filtro**; y **una salida que solo existe cuando
  ya tienes muchos no es una salida**.

- 🚨 **ANTES DE REDISEÑAR UN APARTADO, MIRAR SI SUS PIEZAS YA EXISTEN** (E3 F23, y la BL F1 lo dijo
  primero): las seis mini-apps de Productividad **ya estaban** —cinco como pestañas desde la Fase 6 y
  Objetivos como módulo aparte desde la Fase 9—, así que la fase es la pantalla y la navegación, no
  el contenido. **Ninguna se ha reescrito**, con una prueba por cada una.
- 🚨 **UN MÓDULO PUEDE DEJAR DE SERLO SIN QUE SUS DATOS SE MUEVAN** (E3 F23). Objetivos sale de
  `MORE_NAV`, de `AREAS_NAV` y del switch, pero su clave `objetivos` de `app_data` **se queda**:
  moverla habría roto la papelera, el `objetivoId` de EH F28 y EH F39, la conversión de Ideas (BL F5),
  el Calendario y las rachas. Navegación y datos son dos cosas distintas.
- 🚨 **Y POR ESO UN DESTINO DE NAVEGACIÓN SE ESCRIBE UNA VEZ** (E3 F23): `DESTINO_OBJETIVOS` (EH F28)
  era **una constante**, así que cambiarla en una línea redirigió los cinco sitios que llevaban allí.
  Con `'objetivos'` escrito cinco veces, esta fase habría dejado cuatro enlaces rotos en silencio.
- ⚠️ **AL QUITAR UN MÓDULO DEL BUSCADOR, SUS PALABRAS SE MUDAN, NO SE BORRAN** (E3 F23): buscar
  «objetivos» tiene que seguir encontrándolos, y ahora lleva a Productividad (D2-07).
- 🐛 **UN CONTADOR TIENE QUE SABER QUÉ FORMA TIENE SU DATO** (E3 F23): **Pomodoro no es una lista**,
  es `{ '2026-09-06': 3 }` desde la Fase 6, y tratarlo como un array habría dado cero siempre sin que
  fallara nada. Y de Tareas se enseñan **las pendientes**, no el total.
- 🐛 **UNA PRUEBA NUNCA ESCRIBE A MANO EL MÓDULO QUE EJEMPLIFICA ALGO** (E3 F23, y EH F18 lo dijo
  primero): `test-buscador` usaba «metas» como palabra compartida por dos módulos, y al dejar
  Objetivos de serlo saltó **con un buscador que estaba bien**.

- 🚨 **UNA MINI-APP PUEDE ALIMENTARSE DE DOS LISTAS, Y EL CONTADOR SOLO MIRABA UNA** (E3 F22).
  Documentos son los archivos de la Fase 11 **y** los textos de la BL F6: con tres documentos
  escritos y un PDF, la plaquita decía *"1 documento"* — **y no lo veían ni el build, ni el
  renderizado, ni las pruebas de Node**, porque la pantalla se pinta perfecta. Se arregló en el
  catálogo, con `fuentes`. Antes de dar por bueno un número, **mirar de cuántas listas sale**.
- 🚨 **RECIENTES Y FAVORITOS NO SON UNA SÉPTIMA MINI-APP** (E3 F22, apartados 3 y 9): son secciones
  de la pantalla principal. `MINI_APPS` sigue teniendo seis, con una prueba que lo comprueba.
- 🚨 **"HACE 20 MIN" NO SE PUEDE CALCULAR** (E3 F22): `fechaLocalISO` guarda **el día, sin hora**, así
  que decirlo sería inventarse una precisión que el dato no tiene (regla 8). Se dice *Hoy*, *Ayer*,
  *Hace 3 días*. Si una fase futura necesita la hora, primero hay que guardarla.
- ⚠️ **ANTES DE ESCRIBIR UN BUSCADOR, MIRAR CUÁL DE LOS CUATRO TOCA** (E3 F22, y EH F37 lo dijo
  primero): `indiceBusqueda.js` busca **pantallas y acciones**, `buscarModulos()` los apartados de
  Estilo de hombre, `buscadorEstilo.js` sus **elementos**, y `bibliotecaGlobal.js` los de la
  Biblioteca. **Ninguno guarda un índice**: se quedaría viejo en cuanto él borre algo.
- ⚠️ **UNA CASILLA ROJA DE UNA AUDITORÍA SE QUEDA ROJA** (E3 F22): *"una nota no se puede editar"* es
  verdad —la Fase 11 le dio crear, leer y borrar— y la fase de integración no añade funciones.
  Ponerla en verde sería mentir en la propia auditoría; va a `PENDIENTE_DE_JOSUE` con su motivo.
- ⏸ **EL BOTÓN ATRÁS DEL MÓVIL NO ESTÁ RESUELTO, Y ESTÁ DICHO** (E3 F22, apartado 20). JosStyle
  navega con estado de React, no con rutas: no hay entradas de historial que retroceder, así que el
  gesto de atrás sale de la aplicación. El arreglo es `history.pushState` en la navegación de **toda
  la app**; a medias sería peor. **Lo decide Josué.**
- ⚠️ **EL ENUNCIADO PUEDE DAR POR HECHO ALGO QUE NO EXISTE** (E3 F22): da por hecho que Libros tiene
  favoritos y **no los tiene**. Se reconocen los tres que sí (Guardados, Documentos, Colecciones) y
  se declara cuál no y por qué — inventarle una estrella sin botón ni filtro es media función.

- 🚨 **UNA COLECCIÓN GUARDA REFERENCIAS, NO CONTENIDO** (E3 F21). Añadir una nota a «Estudios» guarda
  `{ tipo, id }` y **nada más**, así que *"quitarla no la borra"* y *"eliminar la colección no elimina
  su contenido"* **no hay que programarlos**: salen de no tener copia. Ni un título, ni un texto, ni
  una URL copiados, con una prueba que lo barre.
- 🚨 **LA RELACIÓN VIVE DENTRO DE LA COLECCIÓN, Y ESO LO AUTORIZA EL ENUNCIADO** (E3 F21). Describe
  una tabla `COLLECTION_ITEMS` y a continuación dice *"si la base de datos actual usa relaciones
  específicas por tabla, **respetar la arquitectura existente**"*. La de JosStyle es `app_data`, una
  fila por (usuario, clave): no hay dónde poner una tabla de relación. Con `elementos: [{tipo, id}]`
  dentro salen gratis el borrado en cascada, el «un elemento en varias colecciones» y el aislamiento.
- 🚨 **CUANDO DOS FASES SE CONTRADICEN, MANDA LA QUE CONSTRUYE LA FUNCIÓN** (E3 F21). La BL F4 preparó
  un `coleccionId` por guardado; la BL F7 dice *"no asumir un `collection_id` único"*.
  `absorberColeccionId` lo convierte en una relación y lo deja a `null` **desde el normalizador**:
  dos fuentes de verdad para lo mismo es como se acaba enseñando una cosa distinta en cada pantalla.
- ⚠️ **UNA RELACIÓN HUÉRFANA NO SE LIMPIA AL BORRAR, Y ES A PROPÓSITO** (E3 F21): lo borrado va a
  *Eliminados recientes* y **vuelve**, así que quitar la relación en ese momento le arrebataría en
  silencio algo que él había organizado. No resuelve —no se cuenta ni se pinta— y `limpiarRelaciones`
  está para cuando el elemento ya no existe en ninguna parte.
- ⚠️ **UN ACENTO SE GUARDA COMO TOKEN, NUNCA COMO HEX** (E3 F21, y es la regla 2): `'info'`, no
  `'#6C99C9'`. Un hex guardado se queda fijo cuando Josué cambia de tema. Mismo reparto que
  `TIPOS_EVENTO_CALENDARIO.colorToken`.
- 🐛 **Y una prueba busca el MECANISMO, no la palabra** (E3 F21, sexta vez): la constante que promete
  que los elementos **no** se eliminan se llama `AVISO_ELIMINAR`, y el barrido de borrados saltaba
  con la frase que hace la promesa.

- 🚨 **UN ENUNCIADO PUEDE DIBUJAR UNA ARQUITECTURA Y PROHIBIRLA DOS PÁRRAFOS DESPUÉS** (E3 F34). El
  apartado 4 de Nutrición dibuja `nutrition ├── 2026-08-28 …` y el 5 dice *"No crear una arquitectura
  paralela innecesaria"*. Manda el 5, porque lo que pide el 4 **ya se cumplía**: cada comida lleva su
  `fecha`, así que **un día es un filtro, no una carpeta**. Y un árbol por fecha habría roto el agua
  y los favoritos, que no son por día.
- 🚨 **ANTES DE DIBUJAR UN MES, MIRAR SI YA HAY UNA CUADRÍCULA** (E3 F34): `celdasMes` existe desde el
  Calendario Universal y ya resuelve el hueco antes del día 1 y los meses de cuatro a seis filas.
  `mesDeNutricion` se apoya en ella y solo añade lo que Nutrición necesita saber de cada celda.
- ⚠️ **UNA TIRA DE DÍAS TERMINA EN EL SELECCIONADO, NO EN HOY** (E3 F34): así al retroceder se sigue
  viendo dónde está. Puesto en hoy, es exactamente *"los últimos días"* que pide el apartado 9.
- ⚠️ **UN DÍA FUTURO NO ES UN DÍA VACÍO** (E3 F34, apartados 6 y 7): no es que no registrara nada, es
  que no ha llegado — y por eso tampoco se le ofrece añadirle una comida.
- ⚠️ **«NO IMPLEMENTAR» NO ES «QUITAR»** (E3 F34). El apartado 14 lista el escáner de códigos entre lo
  que no se hace en esta fase, pero **ya existía** desde la Fase 4 del proyecto: quitarlo habría roto
  un apartado que funciona, que es justo lo que el criterio de finalización prohíbe.
- 🐛 **Y DOS COMPROBACIONES DE LA FASE ANTERIOR QUE ÉSTA DEJÓ VIEJAS** (E3 F34, como la SU F1 → SU F2):
  la cabecera pasó a decir «HOY · 7 SEPT» en mayúsculas —`innerText` devuelve el texto **renderizado**
  (E3 F8)— y el día vacío hay que probarlo ahora en un día **pasado**, porque mañana tiene su propio
  texto. **Al cerrar una fase que cambia textos, buscar las comprobaciones de la anterior.**

- 🚨 **UN NÚMERO DEL ENUNCIADO PUEDE SER UNA MAQUETA, NO UN DATO** (E3 F33). El apartado 2 de
  Nutrición pide *"1.850 / 2.400 kcal"* **y en la línea siguiente prohíbe hardcodearlos**. Los
  objetivos son la Fase 3, así que `objetivo` es **un campo del indicador**: sin él se ve lo
  consumido y ya; con él aparecen el «de X» y la barra **sin tocar la pantalla**. Antes de pintar un
  número de un enunciado, mirar si existe el dato que representa.
- 🚨 **Y LA REGLA 7 PESA MÁS QUE UN APARTADO** (E3 F33): JosStyle no le pone objetivos calóricos
  estrictos a un chaval de 16 años. Ni siquiera se usa el **TDEE que Ajustes ya calcula**, porque
  sería la aplicación poniéndole una cifra. Los pondrá él.
- 🚨 **UN SELECTOR QUE NO CAMBIA NADA ES UN CONTROL DECORATIVO** (E3 F33, regla 8). El enunciado
  permitía que la zona de comidas fuera *"visual/no funcional si es necesario"* — pero el registro de
  comidas **ya funcionaba** desde la Fase 4, así que un botón muerto habría sido un paso atrás. Cada
  «+ Añadir» abre el formulario de siempre, y guarda **en el día y el momento elegidos**: el
  formulario escribía `todayISO()` a pelo, lo que habría dejado el selector decorativo.
- 🚨 **A LO GUARDADO ANTES NO SE LE INVENTA EL CAMPO NUEVO** (E3 F33): una comida sin `momento` se
  queda en `null` y cae en **Extras**, el cajón que el propio enunciado define. Escribirle
  `'desayuno'` sería inventarse cuándo se la comió.
- 🐛 **DOS VISTAS SIN NI UN CASO DE RENDERIZADO EN LA MISMA ENTREGA** (E3 F30 y F33): `HealthView` y
  `NutritionView`. **Al tocar una pantalla, comprobar primero que está en `smoke-vistas.jsx`** — que
  se pinte en producción no significa que la pruebe nadie.
- 🐛 **UN ESCENARIO DE PRUEBA CON LOS CAMPOS MAL NO FALLA: CALLA** (E3 F33, y EH F44 lo dijo primero).
  El de Nutrición escribía `kcal`, `prot` y `carbs`, y **nadie lee esos campos**: el resumen del hub
  venía calculando **0 kcal sobre una comida de 350** sin que ninguna prueba lo dijera.
- 🐛 **Y una comprobación mía volvió a buscar UNA CIFRA en vez del MECANISMO** (E3 F33): barría la
  librería buscando «2400» y saltaba con la línea que **demuestra** que el indicador sabe pintar un
  objetivo cuando se lo dan. Lo que se comprueba es que la pantalla pida el resumen **sin objetivos**.

- 🚨 **SIETE DÍAS DE CALENDARIO NO SON SIETE REGISTROS** (E3 F32, apartados 13 y 18). La gráfica de
  Sueño hacía `sueno.slice(-7)`, así que **si Josué no registraba tres días los sustituía por tres
  noches viejas** y parecía que había dormido todas — sin un hueco a la vista. Una ventana temporal
  la manda **la fecha del dispositivo**, nunca la cantidad de registros. Si una fase futura pinta
  «los últimos N», mirar primero si son N días o N cosas.
- 🚨 **UN HUECO EN UNA GRÁFICA ES `null`, Y LA LÍNEA NO LO CRUZA** (E3 F32, apartados 3 y 18):
  `connectNulls={false}`. Con la línea cruzando, el hueco se convierte en un dato interpolado que
  nadie registró. Un cero tampoco vale: diría que durmió cero horas.
- 🐛 **UN RECORTE DE RANGO SE COMPRUEBA CONTRA EL OTRO EXTREMO** (E3 F32, y lo cazó mi propia prueba
  de humo): recortar el inicio a la primera fecha con datos dejaba el **inicio después del fin** en
  una ventana anterior a esa fecha, y la gráfica salía **en blanco sin decir por qué**.
- 🐛 **UN NÚMERO DE LA CABECERA NO PUEDE DEPENDER DE LO QUE SE ESTÉ MIRANDO** (E3 F32): decía *"Media
  últimos 7: X h"*, y con la ventana móvil eso pasó a ser la media de la ventana — al retroceder una
  semana, **el título de la pantalla habría dicho la media de agosto**. La media vive donde está lo
  que mide; la cabecera dice lo que no cambia al navegar.
- ⚠️ **UNA COMPROBACIÓN PUEDE DECIR LO CONTRARIO EN DOS FASES SEGUIDAS, Y SER CORRECTA LAS DOS**
  (E3 F32): la SU F1 tenía prohibido tocar la ventana y una prueba lo vigilaba; la SU F2 es la fase
  que lo hace, así que esa prueba pasó a vigilar lo de después. **Al cerrar una fase que otra dejó
  «para más adelante», buscar la comprobación que lo guardaba** — está escrita a propósito.
- 🐛 **UNA COMPROBACIÓN DE «NO SE ESCRIBE NADA» CUENTA ESCRITURAS, NO MIRA LA ÚLTIMA** (E3 F32). La
  mía leía el contenido de la última escritura de `sueno` — pero la sección anterior del recorrido ya
  había guardado una noche, así que **ésa seguía siendo la última** y el número no cuadraba jamás. Se
  cuentan antes y después.
- ⚠️ **MOVER UNA VENTANA NO ESCRIBE NADA** (E3 F32, apartado 12): navegar es mirar. Hay una
  comprobación en el recorrido que va atrás y adelante y verifica que **no se ha guardado nada**.

- 🚨 **`Number(null)` ES 0, Y POR TERCERA VEZ** (E3 F31; EH F11 y EH F60 fueron las otras). Una
  noche **sin contestar la calidad** se redondeaba a 1 y la pantalla encendía 😫 **Fatal**: una cara
  que Josué no eligió, sobre una pregunta que no contestó. **Un dato que no está no es un cero**, y
  la guarda va en el código, no en un comentario: `v === null || v === undefined || v === ''`.
- 🚨 **UN CAMPO QUE PASA A PODER SER `null` ROMPE A TODOS LOS QUE LO ESCRIBÍAN** (E3 F31): el hub de
  área, la tarjeta de Hoy y la exportación ponían `Calidad ${x}/5`, o sea **«Calidad null/5»** en la
  cara de Josué (EH F62). Y la exportación leía `e.siesta` a secas, así que toda noche nueva habría
  salido como **«siesta undefinedmin»**. **Al hacer opcional un campo, buscar quién lo daba por
  hecho** — es la lección de la E3 F24 sobre las frecuencias, en otro sitio.
- 🚨 **CUANDO EL ENUNCIADO SE CONTRADICE A SÍ MISMO, MANDA LA REGLA DEL PROYECTO** (E3 F31): el
  apartado 9 pide guardar *"la duración calculada"* y el 10 dice *"No dupliques sistemas de
  almacenamiento"*. `calcularDuracion()` ya la calcula y la usan la gráfica, Hoy, el hub, las
  correlaciones y la exportación: guardarla sería una copia que miente al corregir una hora. **Se
  deriva, y se declara por qué** en `NO_SE_GUARDA`.
- ⚠️ **UNA ESCALA QUE OTROS LEEN NO SE CAMBIA: SE TRADUCE** (E3 F31). La calidad se contesta con tres
  caras y **se sigue guardando 1-5**, que es lo que pide el apartado 2 y lo que ya leían cuatro
  sitios. Cambiar la escala habría roto todos para no ganar nada.
- ⚠️ **UN «3+» NO ES UN 3** (E3 F31): las interrupciones se guardan acotadas a 3 y **se enseñan como
  «3+»**, porque no se sabe si fueron tres o siete. Enseñar «3» sería una precisión inventada.
- ⚠️ **NINGUNA RESPUESTA VIENE PUESTA** (E3 F31, y HT F3, EH F28 y la E3 F19 lo dijeron antes): ni
  una cara, ni un número de interrupciones, ni un «sí» a la siesta. Solo las horas, que son un reloj.
- ⚠️ **Y UNA MIGRACIÓN NO CONVIERTE UN CERO EN UN SÍ** (E3 F31): un `siesta: 0` guardado era «no hice
  siesta», que es exactamente lo que ahora dice `false`. Corre al cargar (`normalizarSueno` en
  `App.jsx`) y **no reescribe el campo viejo**.

- 🚨 **UN APARTADO Y EL MÓDULO DE DENTRO NO PUEDEN LLAMARSE IGUAL** (E3 F30, apartado 3). El área de
  la barra inferior era «Salud» y su primer módulo también, así que al entrar se leía el mismo nombre
  dos veces. Ahora el área es **Bienestar** y el módulo **Mi salud**. ⚠️ **Y ni un id se toca**:
  `area-salud`, `salud` y `bienestar` son claves de `app_data` y lo que guarda la personalización de
  la Fase 19 — renombrar lo que se ve y renombrar lo que se guarda son dos cosas distintas.
- 🚨 **ANTES DE PONERLE UN NOMBRE A ALGO, MIRAR SI ESE NOMBRE YA ES DE OTRO** (E3 F30, y es la
  lección más repetida del proyecto, esta vez sobre una **etiqueta**): ya había un módulo llamado
  **Bienestar** —el digital, el del tiempo de pantalla— en el área «Más». Su propia pantalla se
  titulaba «Bienestar digital» desde que se construyó; lo que estaba corto era su etiqueta del menú.
- 🐛 **UN RENOMBRADO A MEDIAS ES PEOR QUE NINGUNO** (E3 F30, **y lo cazó Chromium**). El acceso de
  Hoy al tiempo de pantalla seguía diciendo «Bienestar» a secas, escrito a mano en `DashboardView`,
  así que con el área llamada igual había **dos botones con el mismo nombre en la misma pantalla** y
  el recorrido acabó en la equivocada. Ni el build ni los 1980 casos de renderizado lo ven: cada
  pantalla se pinta perfecta por separado. **Al renombrar algo, barrer TODOS los sitios donde está
  escrito a mano**, no solo su catálogo.
- 🚨 **LAS LESIONES ESTABAN EN DOS SITIOS, Y NINGUNO ERA UNA SECCIÓN** (E3 F30, apartado 9):
  `salud.historial` con `tipo: 'Lesión'` (Fase 3) y `perfil.lesiones` (Fase A2). El Historial **las
  enseña las dos sin copiar ninguna** y dice dónde se edita cada una — `leerDato()` de EH F4 otra
  vez. ⚠️ Y **no las suma**: las del historial ya están dentro de *"3 entradas"*, así que un
  *"3 entradas · 3 lesiones"* parecería que hay seis cosas.
- 🚨 **`HealthView` NO TENÍA NI UN CASO DE RENDERIZADO** (E3 F30), desde que existe el banco: la
  pantalla de Salud se pintaba en producción y **no la probaba nadie**. Es el agujero de
  `LibraryView` de la E3 F16 otra vez, y aquí ni siquiera había un stub que lo explicara — nadie la
  añadió. **Al tocar una vista, comprobar primero que está en `smoke-vistas.jsx`.**
- 🐛 **LA FÓRMULA DEL IMC ESTABA ESCRITA A MANO EN DOS PANTALLAS** (E3 F30), y el comentario del
  Dashboard lo confesaba: *"misma fórmula exacta que ya usa SettingsView"*. Con la altura a cero daba
  **`Infinity`**, que se pintaría tal cual. Ahora es `imcDe()` y devuelve `null` (regla 8).
- ⚠️ **UN RENOMBRADO MUDA SUS PALABRAS AL BUSCADOR** (E3 F30, y la E3 F23 lo dijo con Objetivos):
  buscar «salud» tiene que seguir encontrando el apartado aunque ya no se llame así, y «lesiones»
  también, porque no hay ninguna pantalla con ese nombre.
- ⚠️ **UNA TABLA DE RENOMBRADOS SE COMPRUEBA CONTRA LOS ARCHIVOS** (E3 F30): `RENOMBRADO` dice dónde,
  qué decía y qué dice, y la prueba **abre cada archivo** — una lista que solo se cuenta a sí misma
  no demuestra nada (EH F42).
- 🐛 **Y otra vez el fallo de la E3 F28**: una comprobación mía comparaba el resultado **consigo
  mismo**, así que no podía ponerse roja jamás. Se arregla dándole un `hoy` fijo a la función y
  escribiendo el texto esperado entero.

- 🚨 **DOS FUNCIONES HERMANAS PUEDEN NO TENER LA MISMA FIRMA, Y LA QUE NO LA TIENE NO FALLA: CALLA**
  (E3 F29). `filtrarMetas`, `filtrarObjetivos` y `filtrarRutinas` reciben una **cadena**;
  `filtrarTareas(tareas, { filtro, categoria, hoy })` recibe un **objeto**. Pasarle `'hoy'` por
  posición dejaba `filtro` en `undefined`, así que **devolvía todas las tareas**: el resumen del día,
  *"qué me queda"*, la lista por prioridad y el bloque de Hoy contaban de más, con las pantallas
  pintándose perfectas. Cinco sitios. **Antes de llamar a la cuarta hermana, mirar su firma.**
- 🚨 **UNA BARRA DE PROGRESO NECESITA LO YA HECHO EN EL DENOMINADOR** (E3 F29). El filtro `'hoy'`
  excluye lo completado —correcto para una lista de pendientes—, así que marcar una tarea la quitaba
  del numerador **y del total**: la barra no podía subir nunca. `tareasDelDiaConHechas()` es la lista
  de la barra; el recorrido completa una tarea y comprueba que pasa de `1 / 3` a `2 / 3` **sin que
  cambie el total**. Una lista de pendientes y una base de progreso son dos preguntas distintas.
- 🚨 **ANTES DE LEER UN CAMPO DE OTRO MÓDULO, MIRAR QUÉ FORMA TIENE** (E3 F29, y EH F18 lo dijo
  primero): `habitos.paraHoy()` devuelve `pendientes` como **número** y la racha en `rachaDestacada`,
  no en `racha`. Leer `.racha` da `undefined`, que no falla: deja la línea vacía para siempre.
- ⚠️ **UN PANEL ROTO NO PUEDE TUMBAR LA PANTALLA** (E3 F29): `panelSeguro` envuelve cada mini-app, así
  que un módulo con datos corruptos se queda con su aviso y las otras cinco siguen funcionando. Una
  pantalla que junta seis fuentes hereda los seis riesgos.
- ⚠️ **EL PROGRESO GLOBAL NO SE MEZCLA** (E3 F29, apartado 13): un porcentaje **por módulo**, nunca
  uno solo sobre cosas que no se miden igual — un 47 % de "productividad" no significa nada.
- ⚠️ **UNA FRASE DE RESUMEN ES UNA TABLA POR UMBRALES** (E3 F29): `FRASES_RESUMEN`, sin azar y sin
  juicio. Ni *"vas mejor"*, ni *"flojo"*. Es la lección de la E3 F13 en otra pantalla.
- ⚠️ **`integracionPR.js` NO GUARDA NI UNA CIFRA** (E3 F29): el centro de control, las cadenas
  Objetivo → Meta → Tarea, las estadísticas y la racha de días productivos se derivan en el momento.
  La racha sale del **historial real**, como todas las de este proyecto.
- 🐛 **UN ESCENARIO DE PRUEBA NO SE SIEMBRA CON LA COPIA, SE SIEMBRA CON EL DATO** (E3 F29). El
  recorrido puso `pomodoros: { hoy: 2 }` y dejó `pomodoroSesiones` vacío — pero desde la E3 F25 ese
  mapa **es una proyección**: el número sale de las sesiones. La prueba salió roja con el código
  bien. **Antes de sembrar un campo, mirar si es la fuente o el reflejo.**
- 🐛 **Y DOS ROJOS MÁS QUE ERAN DE LA PRUEBA** (E3 F29, y ya van cinco veces en la entrega): una
  suma mal hecha a mano —*"1 / 3"* donde eran cuatro cosas completables— y una comprobación de la
  E3 F23 escrita con las palabras de entonces, que el rediseño de esta fase cambió con todo el
  derecho. **Mirar qué línea la hace saltar antes de tocar el código**: de los cuatro rojos, **uno
  solo era del código** —la racha decía *"🔥 1 días"*—, y ése sí es de los que ve Josué.

- 🚨 **UN LÍMITE VA DESPUÉS DEL FILTRO, NUNCA ANTES** (E3 F46, y es un fallo real mío).
  `proximoDeAsignatura` cogía **los tres eventos más cercanos de todo Estudios** y luego se quedaba
  con los de esa asignatura: con dos asignaturas cargadas de exámenes, entrar en la tercera decía
  **«Nada próximo»** teniendo un examen el jueves. La pantalla se pintaba perfecta, el número salía
  y era otro. **Al reutilizar una función que topa y filtra, mirar en qué orden lo hace.**
- 🚨 **UNA FASE DE INTEGRACIÓN NO AÑADE UN SISTEMA: REPARTE EL QUE HAY** (E3 F46, apartado 21, que lo
  enumera: *"no añadir segundo calendario, segundo sistema de eventos, notificaciones
  independientes"*). Las **cinco** vistas nuevas leen todas de `fechasAcademicas()`, y por eso
  cambiar la fecha de un examen reordena el Home solo — **no hay nada que sincronizar porque no hay
  copia**. Es `hoy.js` (HT F6) y `agendaDia.js` (E3 F7) otra vez.
- 🚨 **UNA AFIRMACIÓN DE CONSISTENCIA SE EJECUTA, NO SE DESCRIBE** (E3 F46, apartado 19):
  `auditoriaConsistencia()` **crea** un examen, le cambia la fecha, lo borra y oculta un área, y mira
  que el Home cambie. Una tabla que dice *"todo sale de la misma fuente"* solo se cuenta a sí misma
  (EH F42).
- ⚠️ **LO DE HOY VA ARRIBA Y APARTE, Y ES LA MISMA LISTA** (E3 F46, apartado 4: *"no esconder un
  evento importante debajo de eventos futuros"*). No es un orden distinto: es un reparto en dos
  bloques — con dos listas habría que mantenerlas iguales a mano.
- ⚠️ **UN «VER TODOS» QUE LLEVA A LA LISTA QUE YA ESTÁS VIENDO ES UN BOTÓN QUE NO HACE NADA**
  (E3 F46, regla 8): solo aparece si queda algo fuera, incluidos los pasados.
- ⚠️ **UNA RUTA SE CALCULA, NO SE GUARDA** (E3 F46, apartado 7, y EH F37 lo dijo con las migas):
  *Estudios → Bachillerato → Biología → Examen* sale del evento en el momento, así que renombrar el
  área o mover la asignatura no la deja vieja.
- ⚠️ **LO PASADO NO SE BORRA NI SE ARCHIVA** (E3 F46, apartados 8 y 9): deja de ser próximo y sigue
  ahí, en su pestaña. Y lo que **no tiene fecha** no es ni próximo ni pasado: no se le inventa un
  sitio.
- ⚠️ **UNA AUDITORÍA DE CIERRE EJECUTA LAS CONDICIONES DE SUS FASES** (E3 F46, y la EH F64 y la
  E3 F40 lo dijeron antes): `FASES_ESTUDIOS` guarda las **funciones importadas**, así que renombrar
  una rompe la compilación y las doce casillas **se calculan**.
- ⚠️ **LO QUE NO SE CONSTRUYE SE DECLARA CON QUIÉN DECIDE** (E3 F46, apartado 23): las ramas sin
  sistema, el botón atrás del móvil y la sincronización entre dispositivos van escritos en
  `DEUDA_TECNICA`, no omitidos. Un informe que solo enumera lo verde miente por omisión.
- 🐛 **Y LA SEXTA EXCLUSIÓN A MANO DE LA MISMA REGLA** (E3 F46): `cierreEstudios` lo caza la
  expresión que busca `cierre` por el `cierre.js` de la EH F65, como ya pasó con `cierreNutricion`.
  Está avisado en la cabecera del archivo.

- 🚨 **UN MÓDULO QUE PIDE «OBJETIVOS» NO NECESITA UN SISTEMA DE OBJETIVOS** (E3 F45, apartado 8, y
  EH F28 lo dijo primero): JosStyle tiene los suyos desde la Fase 9, así que un área guarda **solo
  los ids** y la pantalla **dice dónde viven**. Y quien escribe los dos almacenes lo hace en **una
  sola llamada**: dos escrituras seguidas en el mismo turno se pisan (E3 F26).
- 🚨 **DOS ÁREAS DE LA MISMA PLANTILLA NECESITAN RAMAS CON IDS PROPIOS** (E3 F45): si
  `ramasDePlantilla` devolviera siempre los mismos ids, quitar una sección en Fútbol la quitaría en
  Ajedrez. Hay una comprobación de que dos llamadas dan los mismos nombres y **distintos ids**.
- ⚠️ **«PERSONALIZADA» NO ES UN VALOR GUARDADO** (E3 F45, apartado 2): es `null`, que ya significaba
  «sin tipo» desde la ES F2. Inventarle un id habría sido un valor para decir «ninguno» — y entonces
  hay dos formas de decir lo mismo.
- ⚠️ **UNA PLANTILLA SUGIERE, NO BLOQUEA** (E3 F45, apartado 5): después de aplicarla puede quitarlas
  todas. Y **«empezar desde cero» es una elección de verdad**: el área nace con `[]`, no con las de
  por defecto — `[]` es una decisión suya, no un hueco (la lección de la ES F2).
- ⚠️ **UNOS MINUTOS EN BLANCO SON `null`, NO 0** (E3 F45, apartado 10, y ya van cuatro veces con
  `Number(null)`): un cero diría que no practicó nada, y lo que pasa es que no lo apuntó. Y el
  resumen **suma solo los que los tienen**.
- 🐛 **AL BORRAR EN CASCADA, TODO LO QUE SE SACA DEL MÓDULO TIENE QUE IR A LA MISMA ENTRADA DE
  PAPELERA** (E3 F45, y es un fallo real que dejé yo en la E3 F43 y la E3 F44). Borrar un **área**
  quitaba de `estudios` sus temas, entregas y eventos **sin meterlos en la entrada**: restaurarla la
  habría devuelto sin ellos. Solo se vio al mirar la lista entera para añadir una cuarta colección.
  **Al añadir una lista que cuelga de algo, revisar las DOS cascadas**, no solo la suya.
- 🐛 **UN ÁREA DE APRENDIZAJE DECÍA «0 ASIGNATURAS»** (E3 F45, y lo cazó Chromium): el pie de la
  pantalla de área contaba asignaturas siempre, y Ajedrez no tiene. Es el cero de algo que en esa app
  **no existe** — el mismo error que el *«0 exámenes»* que la E3 F41 ya evitaba en las plaquitas.
- 🐛 **Y LA QUINTA EXCLUSIÓN A MANO DE LA MISMA REGLA** (E3 F45, tras `horarioEstructura`,
  `sonidoProduccion`, `rutinas` y `cierreNutricion`): la auditoría de EH busca `aprendizaje` por el
  `aprendizaje.js` de la EH F57, así que marcó `appsAprendizaje`. Está avisado en la cabecera del
  propio archivo, antes de que a nadie le cueste el rato.

- 🚨 **UN SOLO REGISTRO VISTO DESDE MUCHOS SITIOS SE CONSIGUE CON UNA SOLA FUNCIÓN QUE LO LEA**
  (E3 F44, apartado 19). `fechasAcademicas()` junta las tres listas y de ella leen **el Home, la
  asignatura, el área y el Calendario**. Así *"cambiar la fecha reordena el Home"* (apartado 14) **no
  hay que programarlo**: sale de no tener copias. Si una fase futura quiere enseñar fechas académicas
  en otro sitio, **llama ahí** — no hace una cuarta lista.
- 🚨 **A UNA ENTIDAD QUE YA TIENE TÍTULO NO SE LE AÑADE UN `nombre`** (E3 F44). El título de un
  examen es `tema` desde la Fase 6, y así lo rotula su formulario. Añadirle `nombre` habría dejado dos
  campos para lo mismo — el fallo de la E3 F26, donde una tarea acabó con `fecha` y `fechaLimite` y
  **no salía en ninguna de las cuatro pantallas que la buscaban**.
- ⚠️ **UN ESTADO SE GUARDA CUANDO ES UNA CONFIRMACIÓN, Y SE DERIVA CUANDO ES UN CÁLCULO** (E3 F44, y
  HT F8 lo dijo primero): que un examen haya **pasado** se calcula del reloj; que se haya **hecho** lo
  dice él. Por eso `estado` se guarda y «lo próximo» se filtra por fecha, no por estado.
- ⚠️ **UN FILTRO DE LECTURA NO ES UN ARCHIVADO** (E3 F44, apartado 10): lo pasado deja de salir en
  PRÓXIMAMENTE **y sigue guardado**, sin mover ni marcar nada. Hay una comprobación de que la lista
  original no encoge.
- ⚠️ **UNA FECHA RELATIVA SOLO CUANDO MEJORA LA COMPRENSIÓN** (E3 F44, apartado 11): *«En 3 días»* sí,
  *«en 47 días»* no — ahí la fecha dice más. `cuentaAtras` devuelve `null` fuera de dos semanas.
- ⚠️ **«NO CREAR UNA CATEGORÍA PARA CADA CASO» ES UN CAMPO, NO CUATRO LISTAS** (E3 F44, apartado 6):
  presentación, exposición, recuperación y práctica son un `tipo` dentro de `eventos`. Hay una
  comprobación de que la papelera no tiene una colección por cada uno.
- 🔓 **UNA COMPROBACIÓN QUE GUARDA UNA PROMESA PASA A VIGILAR QUE SE CUMPLA** (E3 F44, y la SU F1 →
  SU F2 lo dijo primero). La ES F1 y la ES F3 declararon **tres veces** que las entregas no existían,
  cada una con su prueba. Al construirlas, esas tres pruebas se pusieron rojas **con el código bien**:
  no se borran, se dan la vuelta. Están escritas a propósito para este momento.
- 🐛 **UNA CUENTA EXACTA EN UNA PRUEBA ES UNA BOMBA DE RELOJERÍA** (E3 F44, y EH F21 lo dijo con
  `MODULOS_EH.length === 13`, nueve veces). `RAMAS_POR_DEFECTO.length === 3` saltó al añadir las dos
  ramas nuevas, con todo el derecho. **Se comprueba que estén las que tienen que estar**, no cuántas.
- 🐛 **Y OTRA FUNCIÓN QUE SE QUEDÓ SIN QUIEN LA LLAMARA** (E3 F44, y van cuatro en la entrega):
  `FormExamen`, sustituido por el formulario común, se quedó escrito y muerto. Retirado.

- 🚨 **UNA LISTA QUE SE PUEDE BORRAR VA DE PRIMER NIVEL, NO DENTRO DE SU PADRE** (E3 F43). Los temas
  de una asignatura son `estudios.temas` con su `asignaturaId`, igual que `examenes` y `horas` desde
  la Fase 6. Meterlos **dentro** de la asignatura habría sido más corto y los habría dejado
  **invisibles para la papelera**, que se indexa por `módulo.colección` — es la lección de EH F45,
  donde tres listas se borraban para siempre sin que nadie lo viera. ⚠️ Y la cascada se los lleva
  **en la misma entrada**, para que restaurar la asignatura la devuelva entera.
- 🚨 **RETIRAR UNA PANTALLA NO PUEDE LLEVARSE SUS FUNCIONES** (E3 F43, apartado 14). El acordeón
  `AsignaturaCard` metía el formulario de examen y el registro de horas dentro de la lista, y el
  enunciado pide *"no volver a la estructura antigua de página larga"*. Las dos funciones **se mudan
  a la pantalla de la asignatura**, no se pierden — y hay una comprobación en Chromium de cada una,
  porque un formulario que desaparece al rediseñar no lo ve ni el build ni el renderizado.
- ⚠️ **UN ACENTO SE GUARDA COMO TOKEN, Y EL CATÁLOGO YA EXISTÍA** (E3 F43, y la E3 F21 lo dijo con las
  colecciones): `ACENTOS_COLECCION` de la BL F7, no un segundo catálogo de colores. Un hex guardado
  se queda fijo cuando Josué cambia de tema (regla 2), y hay una prueba que barre la librería.
- ⚠️ **UN EJEMPLO DEL ENUNCIADO PUEDE SER UNA CIFRA QUE NO EXISTE** (E3 F43, apartado 8, y es la E3
  F33 otra vez): el resumen de la asignatura se ejemplifica con *"1 entrega pendiente"* y **la
  entidad no existe**. No se escribe la línea, se declara en `NO_HAY_ENTREGAS` con su motivo, y hay
  una comprobación que barre el resumen buscando la palabra.
- ⚠️ **UN HIJO SIN PADRE SE DESCARTA EN EL NORMALIZADOR** (E3 F43, y EH F26 lo dijo con los
  accesorios): un tema sin `asignaturaId` no se puede pintar en ninguna pantalla, así que sería un
  huérfano invisible. ⚠️ Pero `programaId` **sí se conserva tal cual** aunque apunte a un área
  borrada: quien limpia una cascada es `App.jsx`, y adivinar en el normalizador escondería la
  asignatura sin decírselo a nadie.
- ⚠️ **NI EL ID NI EL PADRE SE CAMBIAN AL EDITAR** (E3 F43): `editarAsignatura` los descarta de los
  cambios. Mover una asignatura de área es otra operación, y hacerlo por la puerta de atrás dejaría
  sus exámenes en el área equivocada.
- ⚠️ **UN BORRADO GRANDE ENSEÑA LO QUE SE LLEVA, Y DICE QUE SE RECUPERA** (E3 F43, apartado 3, y la
  E3 F26 lo dijo con las tareas): *"se va con ella 2 exámenes, 3 temas y 1 sesión de estudio"*. Va a
  la papelera, así que prometer un borrado definitivo sería mentir en pantalla.
- 🐛 **Y DOS COMPROBACIONES MÍAS QUE NO PODÍAN PONERSE ROJAS** (E3 F43): las dos que debían demostrar
  que `condicionES3` puede fallar afirmaban `true` sobre una casilla que no podía cambiar. Una
  auditoría que no puede fallar no sirve (EH F42) — y una comprobación que **parece** vigilarla es
  peor, porque nadie vuelve a mirarla. Se sustituyeron por un caso que sí la pone roja.

- 🚨 **UNA ESTRUCTURA QUE VALE PARA TODOS NO ES UNA ESTRUCTURA FLEXIBLE** (E3 F42, apartado 4:
  *"No asumir que todas las áreas tienen la misma estructura"*). Las ramas eran un catálogo global y
  pasan a vivir **dentro del programa** (`branches[]` del apartado 13), así que persisten en la clave
  `estudios` sin una tabla nueva (apartado 14). ⚠️ **Y una rama se abre por su `sistema`, nunca por su
  id**: desde esta fase los ids los pone `uid()` y dos áreas pueden tener una «Entrenamiento» cada una.
- 🚨 **LOS EJEMPLOS DE UN ENUNCIADO NO SON UNA LISTA POR DEFECTO** (E3 F42). El apartado 4 propone
  Instrumentos, Repertorio, Práctica, Partidas y Aperturas; servirlas de serie habría dado **nueve
  pantallas vacías** al abrir Música —tres tarjetas que no llevan a ninguna parte, el control
  decorativo de la regla 8—. Un área nace con **las tres que funcionan** y el resto **se ofrecen al
  añadir una sección**, que es donde decide él. Es la E3 F33 otra vez: *un número del enunciado puede
  ser una maqueta*, y aquí lo era una lista.
- ⚠️ **UN TIPO QUE RESTRINGE SERÍA LA APP DECIDIENDO** (E3 F42, apartado 12): los cuatro tipos de
  estudio **solo deciden qué secciones se le proponen**. Por eso se puede dejar sin elegir —y entonces
  se le ofrecen todas—, y **a lo que escribió Josué no se le adivina el tipo**: solo los dos ids que
  creó la propia aplicación llevan el suyo, igual que con los iconos de la E3 F41.
- ⚠️ **QUITAR UNA RAMA NO BORRA LO QUE HAY DENTRO** (E3 F42, y EH F36 lo dijo con `oculto`): las
  asignaturas, los exámenes y las horas viven en `estudios`, no dentro de la rama. Hay una
  comprobación en Chromium que quita la sección de Exámenes y **va a buscar el examen donde de verdad
  vive**, que es la única forma de demostrarlo.
- ⚠️ **UN ARRAY VACÍO NO ES «NO TIENE EL CAMPO»** (E3 F42, y es `null` frente a `[]` por cuarta vez):
  un programa **sin** `ramas` recibe las tres que funcionan —lo que ya enseñaba la F1, así que nada
  cambia de aspecto—, pero uno con `ramas: []` **se queda sin ninguna**, porque las quitó él.
- ⚠️ **LAS ENTREGAS NO SE PUEDEN CONSTRUIR, Y SE DICE POR QUÉ** (E3 F42, apartados 9 y 17). La única
  vía real habría sido **cazar tareas que mencionen la asignatura**, y eso es exactamente lo que
  prohíbe la E3 F12: *"no vincular dos cosas por el título, solo por identificadores reales"*. Va a
  `NO_EN_ES2` con su motivo, no a la pantalla como un botón muerto.
- ⚠️ **DOS BOTONES CON EL MISMO NOMBRE EN LA MISMA PANTALLA** (E3 F42, y la E3 F30 lo pagó caro): la
  tarjeta ＋ de la cuadrícula se llama «Añadir», así que el formulario de sección **no puede llamarse
  igual** — es «Crear sección». El recorrido habría acabado en el sitio equivocado.

- 🚨 **UNA «APP» DE ESTUDIOS YA EXISTÍA, Y SE LLAMA `programa`** (E3 F41, y es la lección más
  repetida del proyecto — tercera vez en esta entrega, tras las notas de la E3 F16 y los alimentos de
  la E3 F36). El enunciado propone 🎓 Bachillerato, 🎹 Música, ⚽ Fútbol, ♟️ Ajedrez y 🌍 Idiomas, y
  `DEFAULT_PROGRAMAS_ESTUDIO` **ya traía Bachillerato y Música** desde la Fase 6, con *"Ej: Idiomas"*
  de marcador en su formulario. Una lista `apps` al lado habría dejado **los programas, las
  asignaturas, los exámenes y las horas de Josué invisibles en su propia pantalla**. La entidad
  **se amplía** con `icono`, `categoria`, `orden` y `oculto`; ni un campo se renombra, porque `id` y
  `nombre` los leen la papelera, el Horario, el Calendario y la exportación.
- 🚨 **UNA FUNCIÓN QUE ACEPTA `hoy` Y LUEGO MIRA EL RELOJ CONTESTA A OTRA PREGUNTA** (E3 F41).
  `lineaDeApp` y `proximosEventos` reciben `hoy` para poder probarse, pero contaban los días con
  `diasHasta()` de `helpers.js`, que **cuenta contra el reloj del dispositivo**: filtraban por un día
  y contaban desde otro, así que con un examen ayer y otro dentro de dos semanas la plaquita decía
  *«2 exámenes»* en vez de *«Examen en 3 días»*. `diasEntre(desde, hasta)` lo arregla — ⚠️ y se
  construye en **local** (`T00:00:00`), que es la trampa del UTC por sexta vez.
- ⚠️ **AQUÍ LOS ICONOS SÍ SON EMOJIS, Y NO CONTRADICE A LA E3 F3** (E3 F41). Las categorías del
  Armario son **un catálogo fijo que dibuja la aplicación** (componentes de Lucide, que nadie puede
  elegir desde un dato); las apps de Estudios **las crea Josué** (apartado 2: *"NO limitar el sistema
  a las áreas anteriores"*), así que su icono tiene que ser algo que él pueda escoger desde un
  iPhone. Es lo mismo que hace `MODULOS_EH` con `{ id: 'higiene', icono: '🧼' }`. **Antes de aplicar
  una regla de otro módulo, mirar qué problema resolvía allí.**
- ⚠️ **UN ICONO SE PROPONE, NO SE ADIVINA** (E3 F41): `sugerirIcono` rellena el campo al crear y él
  puede cambiarlo, pero `normalizarPrograma` **no le escribe icono a lo que ya escribió Josué** — se
  queda en `ICONO_POR_DEFECTO` al pintarlo. Solo los **dos ids que creó la propia aplicación** llevan
  el suyo. Es la comida sin `momento` de la E3 F33: pintar un valor por defecto no es escribirlo.
- ⚠️ **«SOLO VISUAL» DEJA DE SERLO SI EL DATO YA EXISTE** (E3 F41, apartado 10, y es la E3 F33 con el
  selector de comidas). La zona de PRÓXIMO se pide *"solo estructura visual"* porque el enunciado da
  por hecho que no hay nada que enseñar — pero **los exámenes existen desde la Fase 6, con su
  fecha**. Esconderlos habría sido la regla 8 al revés. Lo que todavía no puede salir —las entregas—
  se declara en `LO_QUE_FALTA_EN_PROXIMO` y **se dice en pantalla**.
- ⚠️ **UNA RAMA QUE NO EXISTE SE DICE, NO SE PINTA** (E3 F41): `RAMAS_ESTUDIOS` declara `existe` y,
  cuando es `false`, `enFase` y `porque`. Trabajos y Progreso salen como una frase, nunca como un
  botón que no lleva a ninguna parte (regla 8). Y **cada app abre solo las ramas que tiene de
  verdad** (apartado 12: *"no abrir una pantalla genérica idéntica para todas"*).
- 🐛 **`EstudiosView` NO TENÍA NI UN CASO DE RENDERIZADO** (E3 F41): la **cuarta** vista sin cobertura
  de esta entrega, tras `LibraryView` (F16), `HealthView` (F30) y `NutritionView` (F33). **Al tocar
  una pantalla, mirar primero si está en `smoke-vistas.jsx`.** ⚠️ Y el caso que más importa es el de
  **lo guardado antes de la fase** — sin icono, sin orden y sin oculto.
- 🐛 **Y LA CUARTA EXCLUSIÓN A MANO DE LA MISMA REGLA** (E3 F41, tras `horarioEstructura`,
  `sonidoProduccion` y `rutinas`): la auditoría de EH busca `cierre` por su `cierre.js`, así que
  marcó `cierreNutricion`. Se excluye a mano; estrechar la expresión hasta que calle sola es como se
  le escapa una de verdad. **La que venga después caerá igual, y eso es la regla funcionando.**

- 🚨 **UNA AUDITORÍA DE CIERRE EJECUTA LAS AUDITORÍAS DE SUS FASES, NO LAS RESUME** (E3 F40, y la
  EH F64 lo dijo primero): `FASES_NUTRICION` guarda **la función** `condicionNU1…condicionNU7`
  importada, así que renombrar una rompe la compilación y `informeFinal()` **calcula**
  COMPLETADO o PENDIENTE. Una casilla puesta a `true` a mano es una auditoría que no puede fallar.
- 🚨 **UNA CADENA DE CÁLCULO SE COMPRUEBA ESLABÓN CONTRA ESLABÓN** (E3 F40, apartado 2):
  `auditoriaCalculos` va de los valores por 100 g al cumplimiento del periodo **comparando cada
  paso con el anterior**, no cada paso con un número escrito a mano. Así el día que uno cambie,
  salta el eslabón que se desvía y no los ocho a la vez.
- ⚠️ **LOS ESTADOS EXTREMOS SE PRUEBAN CON LOS EXTREMOS DE VERDAD** (E3 F40, apartado 4): 200
  alimentos en un día y 120 días de historial, no «unos cuantos». Y las validaciones, con las
  entradas malas que Josué puede teclear —cantidad negativa, texto, cero, un número absurdo—.
- ⚠️ **LO QUE NO SE HA HECHO SE DECLARA, NO SE OMITE** (E3 F40): `PENDIENTE` y `DEUDA_TECNICA` van
  en el propio cierre con su motivo y quién decide. Un informe que solo enumera lo verde miente por
  omisión, igual que una casilla roja pintada de verde (E3 F22).

- 🚨 **UN ANÁLISIS NO PUEDE HABLAR ANTES DE TENER DATOS, Y LA PUERTA VA ARRIBA DEL TODO** (E3 F39,
  apartado 8). Los `NIVELES_CONFIANZA` declaran qué se permite decir con 0, 3, 7 y 30 días, pero un
  patrón —`dias_sin_registrar`— se colaba **con un solo día registrado**, porque la comprobación
  estaba dentro de cada patrón y no en la entrada. Ahora `analizarNutricion` hace un `return`
  temprano si el nivel no permite ni una observación. **Una regla que se comprueba en cada rama se
  olvida en una.**
- 🚨 **NO REGISTRADO NO ES NO CONSUMIDO** (E3 F39, y es la lección de la E3 F32 sobre los huecos de
  la gráfica dicha en palabras): `NO_REGISTRADO_NO_ES_NO_CONSUMIDO` lo declara y `hablaDeRegistros`
  barre los textos. Se dice *"registraste"*, nunca *"comiste"* — el dato que hay es lo que él
  apuntó, no lo que se llevó a la boca.
- ⚠️ **UN ANÁLISIS DESCRIBE, NO DIAGNOSTICA NI ALARMA** (E3 F39): `FORMAS_PROHIBIDAS`,
  `PALABRAS_PROHIBIDAS_NUT` y `sinAlarmismo` sobre todos los textos generados. Es
  `PALABRAS_CLINICAS` de EH F13 en otro módulo, y por el mismo motivo: Josué tiene 16 años.
- ⚠️ **UN OBJETIVO CAMBIA LO QUE SIGNIFICA UN NÚMERO** (E3 F39, apartado 10): las mismas 2 100 kcal
  son una cosa con objetivo de mantener y otra con objetivo de ganar. `segunObjetivo` tiene sus tres
  casos **y el de estar cerca**, que era el que faltaba: sin él, acertar el objetivo no decía nada.
- ⚠️ **EL CONTEXTO QUE VIAJA A LA IA NO LLEVA NI LAS COMIDAS NI EL PESO** (E3 F39):
  `contextoIANutricion` manda promedios y cumplimientos, nunca qué cenó ni cuánto pesa. Es la regla
  del perfil de piel (EH F13, apartado 17) aplicada aquí — **antes de meter un campo en un contexto
  de IA, mirar si hace falta para la pregunta**.
- 🐛 **UN ESCENARIO DE PRUEBA CON DOS ENTRADAS POR DÍA NO VARÍA ALTERNANDO SOBRE EL ARRAY** (E3 F39,
  y es primo del fallo de la E3 F33): mi `i % 2` alternaba **dentro del mismo día**, así que los
  siete días salían idénticos y la variación era 0 con el código bien. **Antes de sembrar
  variación, mirar cuántas filas hay por día.**

- 🚨 **UN PROMEDIO SE DIVIDE ENTRE LOS DÍAS CON DATOS, NO ENTRE LOS DEL CALENDARIO** (E3 F38,
  criterio literal del apartado 14). Dividir entre los siete castigaría por los días que no
  registró, que es inventarse un mal día donde no hay dato (E3 F24 y E3 F13). Y **un día vacío no es
  un día perfecto** (apartado 7): ni cuenta a favor ni en contra.
- 🚨 **LA CONSTANCIA NO ES UNA RACHA, Y LA PRUEBA MIRA EL COMPORTAMIENTO** (E3 F38, apartado 8
  literal). Es un recuento —*"4 de 7 días registrados"*—, no se importa nada de `rachas.js`, y lo que
  lo demuestra es que **tres días sueltos cuenten lo mismo que tres seguidos**: una racha diría 1 y 3.
- 🚨 **UNA DIFERENCIA NO SE INTERPRETA** (E3 F38, apartado 11 literal: *"no interpretar
  automáticamente esta diferencia como buena o mala"*): ↓ −350 kcal, nunca *"te estás quedando
  corto"* — menos que el objetivo no es «mal» si está perdiendo grasa. Es la E3 F13 y EH F58 otra
  vez, con una prueba que barre todos los textos generados.
- ⚠️ **PASARSE DE UN MACRO NO COMPENSA QUEDARSE CORTO DE OTRO** (E3 F38): el cumplimiento de un día
  se topa al 100 % **por indicador** antes de promediarlos. Sin eso, un día de 4800 kcal saldría como
  el mejor de la semana.
- 🐛 **ANTES DE PASARLE UN OBJETO A UNA FUNCIÓN DE OTRA FASE, MIRAR QUÉ FORMA ESPERA** (E3 F38, y
  EH F18 lo dijo primero): los objetivos se **guardan** con las calorías en `kcal` y
  `objetivosParaResumen` las devuelve como `calorias`. Darle la forma guardada dejaba las calorías
  fuera del cálculo **sin fallar**: el número salía, y era otro.

- 🚨 **UN HISTORIAL QUE SE PUEDE DERIVAR NO SE GUARDA, AUNQUE EL ENUNCIADO DIGA «GUARDAR»** (E3 F37).
  El apartado 14 pide que los recientes persistan, y persisten — **porque las comidas persisten** y
  cada una lleva su `alimentoId` desde la F4. Una lista guardada aparte se queda vieja en cuanto él
  borre una comida, y entonces el selector le ofrece alimentos de días que ya no existen.
- ⚠️ **«FAVORITOS» YA SIGNIFICABA OTRA COSA EN NUTRICIÓN** (E3 F37): `nutricion.favoritos` son
  **comidas guardadas enteras** desde la Fase 4, y lo que pide el apartado 7 son **alimentos
  marcados**. Por eso son `favoritosAlimentos`: dos listas del mismo módulo no pueden llamarse igual
  (EH F22), y la papelera se indexa justo por `módulo.colección`.
- 🚨 **UN FAVORITO ES UN ID, NUNCA UNA COPIA** (E3 F37, apartado 15, y la BL F7 lo dijo con las
  colecciones): de ahí sale gratis que editar el alimento cambie su favorito. Y el que apunta a algo
  borrado **lo limpia el normalizador** (EH F24).
- 🚨 **PROHIBIR SIN OFRECER LA ALTERNATIVA ES UN BOTÓN MUERTO** (E3 F37, apartado 6): los alimentos
  de la base **no se pueden editar** —sus valores son de referencia—, y por eso se le ofrece
  **hacerse una copia propia** que sí puede tocar.
- 🐛 **Y LA TERCERA PUERTA DEL MISMO FALLO** (E3 F37): `UNIDADES.map(...)` sin importar `UNIDADES`
  **deja el formulario en blanco**. La primera regla busca `funcion(`, la de la E3 F36 busca
  `prop={Componente}`, y esto es **una constante**. Ahora también se mira `CONSTANTE.loQueSea` —
  ⚠️ **solo en mayúsculas**: con los nombres en minúscula daba ocho falsos positivos que eran
  variables locales llamadas igual que algo de `src/lib/`, y ensanchar una regla hasta cazarlas es
  como se consigue que nadie mire los avisos.

- 🚨 **UNA ENTIDAD NUEVA QUE YA EXISTE CON OTRO NOMBRE NO SE CREA: SE AMPLÍA** (E3 F36). *"Un
  alimento registrado"* **es una comida**, la entidad de la Fase 4 que leen el hub, el Dashboard, la
  exportación y el contexto de la IA. Una lista `alimentos` al lado habría dejado **lo que Josué ya
  tiene registrado invisible en su propia pantalla** — el fallo de la E3 F16 con las notas. Se
  **añaden** `cantidad`, `unidad` y `por100`, y su normalizador corre **al cargar** (regla 5,
  vigésima vez).
- 🚨 **UN COMPONENTE PASADO COMO VALOR DE UNA PROP CUENTA COMO USADO** (E3 F36).
  `<GhostBtn icon={Search}>` con `Search` sin importar **deja el panel en blanco**, y la regla
  invariante no lo veía porque buscaba `<Componente>`. Escribir tres letras en el buscador de
  alimentos vaciaba la pantalla **con el build, el renderizado y 151 comprobaciones de Node en
  verde**: solo lo vio Chromium, porque ese trozo únicamente aparece con texto escrito. Al ampliar
  la regla salió **el mismo fallo en producción desde la E3 F28** —`icon={Archive}` en Rutinas—.
- 🐛 **Y ESA REGLA NO CAZABA NADA EN SU PRIMERA VERSIÓN** (E3 F36, y la E3 F17 lo dijo primero): el
  patrón del renombrado al desestructurar (`{ icono: Icono }`) también encajaba con un ternario
  (`icon={cargando ? Loader2 : Search}`), así que daba el nombre por **declarado**. **Antes de dar
  una regla por buena, quitarle el arreglo y ver si se pone roja.** Y traía tres falsos positivos
  —`Math`, `'Enter'` y `\D`—: quita las cadenas, excluye los globales y no confunde una clase de
  caracteres con un nombre.
- 🐛 **`innerText` NO INCLUYE NI EL VALOR DE UN `<input>` NI UN `placeholder`** (E3 F36, primo de la
  lección de la E3 F8 sobre las mayúsculas). Dos comprobaciones mías saltaron con pantallas que
  estaban bien: los cuatro números del resumen de objetivos son **campos editables** —que es lo que
  hace que la app proponga y él decida—, así que se leen del campo, no del texto de la página.
- 🚨 **UN CÁLCULO ESCRITO A MANO DENTRO DE UNA VISTA ES UN CÁLCULO QUE NADIE MÁS PUEDE USAR**
  (E3 F36): el escalado por gramos vivía dentro del escáner desde la Fase 4. Sacarlo a `escalar()`
  fue lo que permitió que el buscador lo usara **sin escribir una segunda copia**.
- 🚨 **UNOS VALORES NUTRICIONALES SE TOMAN DE UNA REFERENCIA, NUNCA SE INVENTAN** (E3 F36,
  apartado 5, literal). Treinta y seis alimentos con los valores habituales —la avena lleva los
  389/16,9/66,3/6,9 del propio enunciado—, **declarados en pantalla como orientativos y editables**,
  más Open Food Facts, que da los de la etiqueta. ⚠️ Y se descarta la ficha **sin calorías**:
  registrar un plato que no suma nada es un dato falso (regla 8).
- ⚠️ **UNA CANTIDAD NO TIENE VALOR POR DEFECTO** (E3 F36): 100 g de aceite y 100 g de lechuga no son
  el mismo plato. Es `ALCANCES` de HT F3 otra vez.
- 🚨 **EDITAR NO ES BORRAR Y VOLVER A CREAR** (E3 F36, apartado 7): cambiar la cantidad **recalcula**
  los cuatro números y devuelve **la misma comida, con su id**; mover de comida no toca ninguno. Y
  una comida escrita a mano **no tiene de qué escalar**, así que se dice en vez de enseñar un control
  que no haría nada (regla 8).
- ⚠️ **AL EDITAR LOS NÚMEROS A MANO SE PIERDE LA REFERENCIA** (E3 F36): si `por100` se quedara, el
  siguiente cambio de cantidad los pisaría con los viejos. Dos fuentes de verdad para lo mismo, otra
  vez (E3 F21).

- 🔒 **CUANDO EL ENUNCIADO PIDE ALGO QUE UNA REGLA PROHÍBE, SE CONSTRUYE CON LA APP PROPONIENDO Y
  ÉL CONFIRMANDO** (E3 F35). La NU F3 pide tres objetivos calóricos y el §7.4 dice que *"ni Salud ni
  Nutrición pueden **prescribir** objetivos calóricos o de peso **estrictos**"*. `planObjetivos`
  **sin `confirmado` no escribe nada** —decimonoveno `aplicarPlan`—, los cuatro números son
  editables a mano, y **ni un objetivo de peso**: el apartado 16 lo excluye y está en `NO_EN_NU3`
  con la regla que lo prohíbe. Queda anotado como **C-30** en `docs/03`; Josué contestó que siga.
- 🚨 **UN DATO DEL PERFIL SE LEE, NO SE COPIA** (E3 F35, y `leerDato()` de EH F4 lo dijo primero):
  altura, peso, sexo y la edad **derivada** de la fecha de nacimiento. Lo único guardado es
  **`pesoAlCalcular`**, y solo porque es lo que permite avisar *"lo calculaste con 66 kg y ahora
  pesas 72"* — ⚠️ **y no se recalcula solo** (apartado 12): un objetivo que cambia mientras él no
  mira es la app decidiendo por él.
- ⚠️ **UNA ESCALA QUE YA EXISTE NO SE ESCRIBE OTRA VEZ** (E3 F35): los cuatro primeros niveles de
  actividad son `ACTIVIDAD_FACTORES` de `tokens.js`, que Ajustes usa desde la Fase A2. Solo el
  quinto —*"Muy alto"*, que pide el enunciado— es nuevo.
- ⚠️ **UNOS MACROS QUE NO SUMAN SUS KCAL SON TRES CIFRAS SUELTAS** (E3 F35): proteína por kilo,
  28 % en grasas y **los carbohidratos son el resto**, así que cuadran siempre. Y si él los cambia a
  mano y dejan de cuadrar, `coherencia()` **lo dice** en vez de corregirle por la espalda.
- 🐛 **Y LAS REGLAS INVARIANTES CAZARON DOS COSAS EN UN SEGUNDO CADA UNA** (E3 F35): un `<Opcion>`
  **usado y no importado** —vive en `SleepView.jsx`— que habría dejado **el primer paso en blanco**
  con el build en verde (tercera vez: E3 F17 y EH F39), y un `const` duplicado en el recorrido, que
  no compila y cuesta doce minutos descubrir a las bravas.

- 🚨 **UN ESTADO GUARDADO DENTRO DE LA PLANTILLA BORRA EL HISTORIAL** (E3 F28). Un paso de rutina
  llevaba `hecho` **dentro de la rutina** desde la Fase 6, así que **hacerla el martes borraba lo del
  lunes** y de todas las veces que la hubiera hecho no quedaba nada. La plantilla no guarda estado:
  `rutinas` y `rutinaEjecuciones` son **dos listas**, y `normalizarPaso` se lleva `hecho`.
- 🚨 **UN REGISTRO HISTÓRICO SÍ LLEVA COPIA, Y ES LA ÚNICA COSA QUE DEBE** (E3 F28). Si la ejecución
  guardara solo el `pasoId`, renombrar un paso **reescribiría el pasado** y borrarlo dejaría huecos.
  Guarda el título **y** el id: el título para que el historial no cambie, el id para poder volver al
  paso vivo. No confundirlo con duplicar un dato que sí puede cambiar.
- 🚨 **UNA PROGRAMACIÓN ES UNA REGLA DE `rachas.js`** (E3 F28): diaria, días concretos y semanal son
  `CLASES_REGLA`, que la E3 F24 ya amplió. *"Son sistemas independientes"* se cumple con **el tipo y
  el historial**, no escribiendo un segundo motor — con dos, dos pantallas dirían números distintos.
  Y **sin programación no hay racha**: `null`, no un cero.
- 🐛 **Y UNA REGLA QUE IDENTIFICA UN MÓDULO POR SU NOMBRE ACABA SEÑALANDO ALGO QUE ESTÁ BIEN**
  (E3 F28, **tercera vez**, tras `horarioEstructura` y `sonidoProduccion`): la auditoría de EH busca
  `rutinas` por `rutinasPiel` y `motorRutinas`, así que marcó la mini-app de Productividad. Se excluye
  a mano —como las otras dos—, porque estrechar la expresión hasta que calle deja escapar una de
  verdad.

- 🚨 **AMPLIAR UNA ENTIDAD NO ES RENOMBRAR SUS CAMPOS** (E3 F27). Los objetivos viven en la clave
  `objetivos` desde la Fase 9 y las metas en `productividad.metas` desde la Fase 6; `texto`, `plazo`
  y `cumplido` los leen **veinticuatro archivos**, Fe incluido. La fase **añade** campos y sus
  normalizadores corren **al cargar**, así que lo guardado antes no pierde nada (regla 5).
- 🚨 **`cumplido` Y `estado` SON DOS EJES** (E3 F27, y EH F36 lo dijo con `activo`/`oculto`). El
  enunciado pide cuatro estados y un booleano no puede con cuatro: `cumplido` dice si está hecho,
  `estado` dónde está, y *"Completado"* **se deriva**. Por eso **archivar un objetivo cumplido no le
  borra que lo cumplió** — con un solo campo, sí (E3 F19).
- 🚨 **DOS ORÍGENES PARA UNA FECHA NO SON EL FALLO DE LA E3 F26, SI HAY UNA SOLA FUNCIÓN QUE
  RESPONDE** (E3 F27). `plazo` es un horizonte y `fechaObjetivo` un día: son preguntas distintas.
  `fechaLimiteDeObjetivo()` da **una** respuesta —la fecha elegida manda— **y enseña el choque**,
  como `tallaDe()` (EH F5) y `frecuenciaDeCorte()` (EH F11).
- ⚠️ **EL 100 % ES DEL PINTADO, NO DEL DATO** (E3 F27): *"nunca permitir que visualmente supere el
  100 %, **aunque internamente pueda registrarse un valor superior**"*. `porcentaje` se topa y
  `porcentajeReal` no. **No copiar la decisión de otra fase sin releer el enunciado**: la E3 F17 hizo
  lo contrario con las páginas de un libro, y también era lo correcto **allí**.
- ⚠️ **UNA RELACIÓN LA GUARDA UN LADO SOLO** (E3 F27): la tarea lleva `metaId`, y una meta **no**
  lleva una lista de tareas. Con las dos habría que sincronizarlas a mano al borrar.
- ⚠️ **SIN METAS UN OBJETIVO NO TIENE PORCENTAJE** (E3 F27): un 0 % diría que va mal cuando lo que
  pasa es que todavía no ha puesto ninguna. `null` no es cero (E3 F13, EH F25).

- 🚨 **DOS ESCRITURAS SEGUIDAS EN EL MISMO TURNO SE PISAN** (E3 F26, fallo real de la E3 F25). La
  pantalla de Pomodoro llamaba a `onRegistrar(...)` y justo después a `onCambiarSesion(...)`: las dos
  parten del **mismo estado del cierre** —React no ha vuelto a pintar entre medias—, así que la
  segunda borraba lo que acababa de escribir la primera. **Cancelar o completar un pomodoro no
  guardaba la sesión**, y con ella se perdía el contador por día de `avisosPlanificacion` y
  `estadisticasPlan`. Es la regla 5 en forma nueva. **Si una acción toca dos campos, se tocan en la
  misma llamada.** Lo cazó Chromium; ni el build, ni el renderizado, ni las pruebas de Node lo vieron.
- 🚨 **UNA SECCIÓN QUE NACE PLEGADA NO PUEDE DEJAR LA PANTALLA EN BLANCO** (E3 F26). «Sin fecha»
  nacía cerrada, así que **una sola tarea sin fecha** —el caso más normal— dejaba la lista vacía, y el
  estado vacío no se disparaba porque sí había una tarea. `abiertaPorDefecto` es una **preferencia**,
  no una orden: `aperturaInicial` abre lo que haga falta. Es el hábito que desaparecía de la E3 F24.
- 🚨 **UNA TAREA TENÍA DOS FECHAS, Y POR ESO NO SALÍA EN NINGUNA PARTE** (E3 F26). La pantalla de
  Productividad guardaba `fechaLimite`; **Hoy** (`centroDelDia`), **la Agenda** (`agendaDia`), **el
  Calendario** (`calendarioMes`) y **la vista semanal** (`semana.js`) filtran las cuatro por
  `t.fecha`. Una tarea creada aquí con fecha para hoy **no aparecía en ninguna de las cuatro**, y una
  creada desde el Calendario salía aquí *sin fecha* — con las dos pantallas pintándose perfectas. Es
  la lección de siempre sobre un **campo**: **antes de escribir un campo, mirar si esa cosa ya existe
  con otro nombre.** `fecha` es la única; `normalizarTarea` migra y **no reescribe el campo viejo**.
- 🚨 **UNA MIGRACIÓN DE UN CAMPO CORRE AL CARGAR, ANTES DE QUE NADA LO LEA** (E3 F26, y EH F46 lo dijo
  primero): `normalizarTareasDe(prod)` en `App.jsx`. Y devuelve **el objeto entero**: `saveData`
  sobrescribe, así que perder una clave ahí borraría los hábitos (regla 5).
- 🚨 **COMPLETAR UNA TAREA APUNTA CUÁNDO** (E3 F26): sin `completadaEn`, *"2 completadas hoy"* y las
  estadísticas de la semana dirían siempre cero. Por eso se pasa por `completarTarea`, que además
  sabe que **una tarea que se repite marca su día, no la serie** (E3 F10, apartado 24).
- ⚠️ **UNA PRIORIDAD NUNCA ES SOLO UN COLOR** (E3 F26): cada línea de `PRIORIDADES` trae **icono y
  palabra**, y el color es un **token**, nunca un hex. Es `etiquetaDeEstado()` de EH F42 otra vez.
- ⚠️ **UNA RELACIÓN FUTURA SE DECLARA** (E3 F26, y la E3 F20 lo dijo primero): `metaId` y `objetivoId`
  viven en `RELACIONES_FUTURAS` con quién los rellenará y cuándo, no como dos huecos vacíos (regla 8).
- ⚠️ **CONFIRMAR UN BORRADO NO ES PROMETER QUE NO SE PUEDE DESHACER** (E3 F26): el enunciado pide
  confirmación al eliminar una tarea, pero **la tarea va a la papelera**, así que el aviso dice que se
  recupera. Prometer lo contrario sería mentir en pantalla.
- 🐛 **Y DOS VECES EN EL MISMO TURNO, LA LECCIÓN DE SIEMPRE** (E3 F26): una prueba que busca si el
  código **hace** algo tiene que quitar **los comentarios y las cadenas**. Mi cabecera decía *"si
  aparece un `setInterval`"* para prometer que no lo hay, y `RELACIONES_FUTURAS` **nombra** a Metas y
  a Objetivos justamente para declarar que no se construyen. Las dos hacían saltar el barrido.

- 🚨 **`Textarea` SE COMÍA EL `ref`** (E3 F20), y no lo veía nadie: el editor de Documentos lo usa
  para saber dónde está el cursor, y sin él la barra de formato habría escrito siempre al principio
  del texto **sin que nada fallara**. Ya lo reenvía, como `TextInput`. Antes de pasarle un `ref` a un
  componente de `ui.jsx`, comprobar que lo acepta.
- 🚨 **UN DOCUMENTO SE PINTA CON ELEMENTOS DE REACT, NUNCA CON `dangerouslySetInnerHTML`** (E3 F20).
  Lo que hay dentro lo escribe Josué, pero un texto pegado de cualquier sitio no tiene por qué ser
  inofensivo, y ese camino no se vuelve a cerrar.
- ⚠️ **El formato de un documento es Markdown, a propósito** (E3 F20): un editor visual exigiría una
  librería nueva (DEP-26) y `contenteditable` en el iPhone es un campo de minas. Con texto plano, el
  autoguardado, la búsqueda por contenido, copiarlo entero y el índice salen gratis.
- 🚨 **UN AUTOGUARDADO CON RETARDO TIENE QUE GUARDAR AL CERRAR** (E3 F20): sin eso, escribir una
  frase y salir en menos de un segundo la pierde. Y su retardo es **más largo** que el del buscador.
- ⚠️ **Las etiquetas se guardan normalizadas y DENTRO de su elemento** (E3 F20): `#Claude`, `claude`
  y `#claude` son la misma, y una tabla aparte en un almacén de una fila por clave habría que
  sincronizarla a mano y dejaría etiquetas colgando de documentos borrados.
- ⚠️ **Una relación futura se DECLARA, no se deja como cinco campos vacíos** (E3 F20): un campo que
  nadie puede rellenar es media función (regla 8).
- 🐛 **Y para comprobar si un archivo TOCA otra lista hay que quitar también las CADENAS** (E3 F20):
  `donde: 'bibliotecaArchivos'` es una tabla que documenta, y *"apuntes largos"* es español
  corriente. Las dos hacían saltar el barrido con código que estaba bien.


- 🚨 **CONVERTIR UNA IDEA NO LA HACE DESAPARECER** (E3 F19): `convertirIdea` es el **decimoctavo
  `aplicarPlan`** —sin `confirmado` devuelve un plan y no escribe—, el elemento nace **en su módulo
  de siempre y con su forma de siempre**, y a la idea **solo se le añade el id** de lo que generó.
  Ni cambia de estado ni se borra.
- 🚨 **NI EL PERIODO DE UNA META NI EL PLAZO DE UN OBJETIVO TIENEN VALOR POR DEFECTO** (E3 F19, y
  HT F3 y EH F28 lo dijeron antes): elegirlos por él metería su idea en «Diaria, 1» sin decírselo.
- 🚨 **COMPLETAR, DESCARTAR Y ARCHIVAR SON TRES COSAS** (E3 F19). `archivada` es un campo **aparte
  del estado**, porque una idea puede estar realizada y archivarse después: con uno solo, archivarla
  le borraría que la hizo. Y **descartar no borra**: no existe ninguna función que lo haga.
- ⚠️ **Una lista que el usuario debe poder ampliar se guarda como TEXTO** (E3 F19): las categorías de
  una idea son un `datalist` de sugerencias, no un catálogo cerrado — con uno cerrado habría que
  tocar el código para admitir la primera suya.
- ⚠️ **Un destino de conversión que no existe se declara, no se esconde** (E3 F19): Documento lleva
  `existe: false` y su frase, y al tocarlo explica por qué (regla 8).


- 🚨 **DE UNA DIRECCIÓN SOLO SE PUEDEN SABER EL DOMINIO Y EL FAVICON** (E3 F18). El título y la
  imagen de portada exigen **descargar la página**, y el navegador no puede: lo impide la política
  de origen cruzado, y no hay función de servidor para eso. Así que **no se fingen** —se dice en
  pantalla— y `preview_image_url` **ni existe como campo**: guardar uno que nadie puede rellenar es
  prometer una función que no existe (regla 8).
- ⚠️ **El favicon se le pide AL SITIO MISMO** (E3 F18), nunca a un servicio de terceros: ésos verían
  qué guarda Josué. Y si falla, la tarjeta sigue funcionando con el icono de su tipo.
- 🚨 **ARCHIVAR NO ES ELIMINAR** (E3 F18, y E3 F5 lo dijo con los horarios): lo archivado
  **desaparece de lo activo** —si siguiera saliendo, el botón no haría nada visible— y sale **solo
  en su filtro, entero**. Eliminar sigue siendo la papelera global.
- ⚠️ **El dominio y el favicon NO se guardan: se derivan** (E3 F18). Guardarlos sería una copia que
  se queda vieja en cuanto él corrija la dirección.
- ⚠️ **"Favoritos primero" es un ORDEN, no un filtro** (E3 F18): los demás siguen estando, debajo.
- ⚠️ **Un guardado sin título se enseña por su dominio o por su texto** (E3 F18), nunca como *"Sin
  título"*: eso no ayuda a encontrarlo.
- ⏸ **El *Compartir* del iPhone depende del service worker** (E3 F18 + DEP-30). `crearDesdeCompartido`
  ya funciona; el manifiesto **no declara `share_target`** a propósito, porque un *Compartir* que
  Safari ofrezca y que luego no guarde nada sería peor que no ofrecerlo.


- 🚨 **UN MANEJADOR `onAlgo` USADO Y NO DECLARADO DEJA LA PANTALLA EN BLANCO** (E3 F17), y no lo ve
  **ni el build, ni el renderizado, ni las pruebas de Node**: las de renderizado pintan el
  componente hijo directamente, con sus props puestas a mano. `LibraryView` usaba `onUpdateLibro`,
  `onSubirPortada` y `onBorrarPortada` sin destructurarlos. `test-imports.mjs` tiene ahora una
  **regla invariante** que lo caza en un segundo.
- 🐛 **Y esa regla no cazaba nada en su primera versión** (E3 F17): en `onUpdate={onUpdateLibro}` el
  nombre **usado** va seguido de `}`, que es la forma de una prop destructurada, así que el uso se
  contaba a sí mismo como declaración. Se quitan los valores de las props (`={…}`) antes de buscar
  declaraciones. Antes de dar una regla por buena, **quitarle el arreglo y ver si se pone roja**.
- 🚨 **EL PORCENTAJE DE UN LIBRO NO SE GUARDA: SE DERIVA** (E3 F17), y **la página no puede pasar del
  total** —ni al crear, ni al editar, ni al normalizar lo guardado—. Así *"nunca más de un 100 %"*
  se cumple en el dato, no al pintar.
- ⚠️ **Terminar un libro NO borra nada de antes** (E3 F17): la fecha de inicio se queda, una fecha
  de fin que ya tuviera no se pisa, y sacarlo de *Terminado* tampoco la borra. Y **no existe ninguna
  función que borre los terminados**: así es como se cumple *"no borrarlos automáticamente"*.
- ⚠️ **Una portada se guarda como CAMINO, nunca como URL firmada** (E3 F17): la firma caduca en una
  hora, así que guardarla sería guardar algo que deja de funcionar mientras él duerme. Y va al
  bucket `biblioteca` de la Fase 11 — *"no crear otro sistema de almacenamiento"*.
- ⚠️ **Al desarrollar una mini-app, su fábrica SE MUDA, no se duplica** (E3 F17): `crearLibro` pasó
  de `biblioteca.js` a `libros.js` y se reexporta con `export { X }` — nunca `export … from`, que no
  crea binding local (EH F17).


- 🚨 **ANTES DE CREAR UNA LISTA, MIRAR SI ESA COSA YA EXISTE CON OTRO NOMBRE** (E3 F16). Tres de las
  seis mini-apps de la Biblioteca **ya estaban**: **Notas son `biblioteca.apuntes`**, **Guardados son
  `biblioteca.enlaces`** y **Documentos son `bibliotecaArchivos`**, las tres desde la Fase 11. Crear
  `notas` al lado de `apuntes` habría dejado los apuntes de Josué **invisibles en su propia
  biblioteca**. `MAPEO_EXISTENTE` lo declara, con una prueba que lo recorre.
- 🚨 **AÑADIR UNA MINI-APP ES UNA LÍNEA EN `MINI_APPS` Y OTRA EN `ICONOS_MINI_APP`** (E3 F16): una es
  de datos y la otra de componentes de React, el mismo reparto que `CATEGORIAS_ARMARIO` /
  `ICONOS_CATEGORIA`. Un icono que falte en el segundo sale como un hueco y **no falla en ninguna
  parte**.
- 🚨 **Y OTRA FUNCIÓN QUE NADIE LLAMABA** (E3 F16, y van tres en esta entrega): desde la E3 F6,
  `App.jsx` le pasaba a la Biblioteca **los apuntes de Productividad**, así que guardar una nota
  escribía en el módulo equivocado y borrar no borraba —sin un solo error por pantalla—, mientras
  `addApunte` y `deleteApunte` seguían escritas y **muertas**.
- 🐛 **UN STUB QUE NO COINCIDE CON LO QUE IMITA NO PROTEGE NADA** (E3 F16). El de Supabase en
  `smoke.mjs` exportaba `getSignedArchivoUrl`, **que `supabase.js` no exporta**, así que toda vista
  que importara el nombre real **no compilaba en el banco de renderizado** y se quedaba fuera en
  silencio: `LibraryView` llevaba **desde la Fase 11 sin un solo caso**. `test-imports.mjs` tiene
  ahora una **quinta regla invariante** que compara las dos listas.
- ⚠️ **`normalizarBiblioteca` es la decimonovena vez del fallo del normalizador** (E3 F16):
  `setBiblioteca(bib)` a pelo dejaba las tres listas nuevas en `undefined` para quien ya tenía cuenta.
  Al añadir un campo a una entidad, añadirlo también a su normalizador.
- ⚠️ **La cascada de las plaquitas es `.hub-card`, la de los hubs** (E3 F16): escribir una segunda se
  vería distinta.


- 🚨 **LA CONDICIÓN DE FINALIZACIÓN SE CALCULA** (E3 F15, y EH F64 lo dijo primero): `condicionHC()`
  lee el manifiesto, el `index.html`, el `index.css` y el `schema.sql` **de verdad**. Nadie pone una
  casilla a `true`; si una está roja, es que lo está.
- 🚨 **`viewport-fit=cover` ES LO QUE HACE QUE LA SAFE AREA EXISTA** (E3 F15, apartado 7): sin él,
  `--safe-top` y `--safe-bottom` valen **cero** y todo el trabajo de la E3 F1 sobra.
- 🚨 **EL ICONO DEL iPHONE ES `apple-touch-icon`** (E3 F15, apartado 4): sin él, Safari usa una
  captura de la página al añadirlo a la pantalla de inicio. Y sin un icono `maskable`, Android le
  pone un borde blanco.
- ⚠️ **El aislamiento es de la base de datos** (E3 F15, apartados 15-17, y EH F43 lo dijo primero):
  las cuatro políticas de `app_data` son `auth.uid() = user_id`, y el revisor busca expresamente la
  permisiva. Cualquier tabla nueva necesita las suyas.

- 🚨 **UNA PANTALLA DE CARGA NO PUEDE ESTAR VACÍA** (E3 F14, apartado 23). `LoadingScreen` era una
  rueda sobre un fondo liso, que es literalmente lo que el apartado prohíbe: ahora dibuja **la forma
  de Hoy** con `<Esqueleto>`. Si una fase futura añade una pantalla que carga, su esqueleto va en
  `ESQUELETOS` y **declara a qué se parece**.
- 🚨 **NUNCA "TODO HECHO" CON PENDIENTES** (E3 F14, apartado 29): `vacioDeHoy()` mira los datos de
  verdad y con pendientes **no dice ninguno de los dos** vacíos.
- 🐛 **UNA ANIMACIÓN DECLARADA Y NO ESCRITA ES UN CATÁLOGO QUE MIENTE** (E3 F14): `tarea-hecha` y
  `aviso-entra` estaban en `ANIMACIONES_HC` y **no existían en el CSS**. Hay una prueba que comprueba
  que cada clase declarada existe de verdad.
- 🐛 **Y una regla de revisor que no caza su propio ejemplo malo da siempre cero problemas** (E3 F14,
  la lección de EH F42): cada regla de `REGLAS_PULIDO` trae su `ejemploMalo` con una prueba.
- ⚠️ **Toda animación nueva va a `index.css`** (E3 F14), nunca a un `style` de una vista: así respeta
  *"Reducir movimiento"* sola. Y ninguna pasa de `MAX_ANIMACION_MS`.
- 🐛 **Y la Safe Area vale también para una pantalla de carga** (E3 F14): el esqueleto nació con un
  `pt-16` a ojo y **lo cazó la comprobación de la E3 F1**. `pantalla-segura`, nunca un número.

- 🚨 **UNA ESTADÍSTICA ES UNA VISTA, NO UN DATO** (E3 F13, y EH F35 lo dijo primero):
  `estadisticasPlan.js` **no guarda ni una cifra**. Una estadística guardada miente en cuanto él
  borra un registro.
- 🚨 **NUNCA UN PORCENTAJE INVENTADO** (E3 F13, apartado 6): por debajo del mínimo, `null` y *"Sin
  datos suficientes"*. Y un día **sin nada que completar no tiene porcentaje**: un cero sería
  inventarse un mal día donde no tocaba nada.
- 🚨 **NUNCA UNA DURACIÓN ESTIMADA** (E3 F13, apartados 11 y 12): un evento sin hora de fin **no dura
  una hora por defecto**. No se cuenta, y se dice cuántos quedan fuera.
- 🚨 **NUNCA UN HISTORIAL RETROACTIVO** (E3 F13, apartado 17): las reprogramaciones **no se pueden
  medir** —una tarea guarda la fecha que tiene ahora—, y está declarado en `NO_MEDIBLE_TODAVIA`.
- ⚠️ **NI UNA INTERPRETACIÓN** (E3 F13, apartados 14 y 25): ↑ +8, nunca *"vas mejor"*. Hay una
  prueba que barre todos los textos generados.
- ⚠️ **Un evento cuenta como planificación, nunca como incumplimiento** (E3 F13): un evento ocurre,
  no se completa. Meterlo en el denominador bajaría el porcentaje por cosas que simplemente pasaron.

- 🚨 **UN EVENTO EXTERNO ES UN EVENTO** (E3 F12, apartados 10-12, 22 y 23): `origen`, `idExterno`,
  `calendarioExterno` y `cuentaExterna` son campos **del evento que ya existe**, no de una tabla
  nueva. Por eso sale en Hoy, en la Agenda y en el Calendario sin que nadie lo copie.
- 🚨 **NUNCA VINCULAR DOS EVENTOS POR EL TÍTULO** (E3 F12, apartados 13, 21 y 32): *"si un evento
  externo y uno interno tienen el mismo título/hora, NO asumir que son el mismo. Solo vincularlos
  mediante identificadores reales."* Unirlos haría desaparecer uno de los dos.
- 🚨 **NI UN SECRETO EN EL FRONTEND** (E3 F12, apartado 26): hay una prueba que barre
  `calendariosExternos.js` buscando `client_secret`, `access_token`, `refresh_token` y
  `localStorage`. Cualquier fase que toque una integración hereda esa restricción.
- ⚠️ **Desconectar un calendario NO borra lo interno** (E3 F12, apartado 25), y el plan **sin
  `confirmado` no escribe**.
- 🐛 **Una hora en UTC de un `.ics` se pasa al reloj del usuario** (E3 F12, apartado 24): un evento
  de las 23:30 saldría el día siguiente. Séptima vez de esta lección.

- 🚨 **`avisosPlanificacion.js` DECIDE, `notificaciones.js` MANDA** (E3 F11), como `avisosHorario.js`
  (HT F10) y `avisosEstilo.js` (EH F38). **Nunca un segundo emisor ni un segundo horario de
  silencio**: el día que Josué cambie uno, el otro seguiría despertándole.
- 🚨 **LOS AVISOS CON LA APLICACIÓN CERRADA NO EXISTEN, Y SE DICE** (E3 F11, apartados 23 y 24): no
  hay service worker con `push`. `CAPACIDADES` lo declara y **Ajustes lo enseña** —*"Qué avisos
  llegan de verdad"*—. Ninguna fase futura puede darlo por hecho sin construir esa pieza.
- 🚨 **UN AVISO NACE MIRANDO EL PERMISO REAL** (E3 F11, apartado 7): *"si no hay permisos, no fingir
  que se programó"*. Y **no hay avisos guardados que cancelar**: se calculan en el momento desde el
  elemento, así que cambiar su hora, borrarlo o desactivarlo cambia el aviso solo (18, 19 y 21).
- ⚠️ **Nada de avisos atrasados** (E3 F11, apartado 22): hay una ventana corta. *"No mostrar «evento
  de hace 3 horas»."*
- 🐛 **`pulsar()` DEL RECORRIDO SOLO PULSA DENTRO DEL DIÁLOGO ABIERTO** (E3 F11). Con un overlay
  abierto, buscar "Tarea" encontraba **un botón del fondo** llamado exactamente así —la coincidencia
  exacta va primero— y el recorrido acababa en otra pantalla. Un overlay tapa lo de detrás.
- 🐛 **UNA LISTA DE PALABRAS PROHIBIDAS QUE NO CONOCE EL TÉRMINO CALLA** (E3 F11): mi propio texto
  de Ajustes decía *"service worker"*, y el barrido de Node lo aprobó porque no lo tenía en la lista.
  **Lo cazó Chromium.** Es la lección de EH F48: una comprobación que no reconoce lo que busca es
  peor que no tenerla.

- 🚨 **EL MOTOR DE RECURRENCIAS ES `expandirRecurrentes`** (Calendario Universal F3, confirmado por
  la E3 F10): expande sin materializar, con intervalo, excepciones, cambios y `hasta`. **Las tareas
  que se repiten pasan por ÉL**, no por uno nuevo. Nunca un segundo `tocaEnFecha`.
- 🚨 **UNA TAREA RECURRENTE NO SON TRES TAREAS** (E3 F10, apartados 23 y 24): se guarda **la regla**,
  y `hechas` es una lista de fechas **dentro de ella**. Completar el jueves marca ese día; la regla
  permanece. Nunca una tarea por día.
- ⚠️ **LAS RACHAS SIGUEN SIENDO DE HÁBITOS** (E3 F10, apartado 25): `semana.js` no importa nada de
  rachas, y hay una prueba que lee sus imports. La agenda **representa**, no cuenta rachas.
- ⚠️ **La semana empieza el LUNES y se calcula en local** (E3 F10): séptima vez que el UTC habría
  devuelto la semana equivocada. Y **"Esta semana" es la que CONTIENE hoy**, no Hoy.
- ⚠️ **Solo este día / Toda la serie NO tiene valor por defecto** (E3 F10, apartados 12 y 13), como
  `ALCANCES` en HT F3: elegir por él se cargaría todos los lunes del curso sin avisar.
- 🐛 **Una prueba que busca escrituras mira los IMPORTS, no la palabra** (E3 F10, decimocuarta vez):
  un catálogo que NOMBRA a `rachasServicio.js` para decir quién manda hacía saltar el barrido.

- 🚨 **ANTES DE CREAR UN FICHERO, MIRAR SI ESE NOMBRE YA ES DE ALGUIEN** (E3 F9). La fase se escribió
  primero como `accionesRapidas.js`, que **ya era de EH F61** —congelado—, y se llevó **310 líneas
  suyas**. Lo cantó `git status`, no el build. Es la lección más repetida del proyecto, esta vez
  sobre un **fichero**: lo nuevo es `accionesHoyAgenda.js`.
- 🚨 **EL ＋ ES UNO SOLO** (E3 F9, apartados 1 y 30): `src/components/quickAdd.jsx`, y lo usan Hoy,
  la Agenda y el Calendario. Una pantalla que necesite crear algo **llama ahí**; escribir otro
  formulario es el duplicado que prohíbe el apartado 30.
- ⚠️ **El contexto viaja con el ＋** (E3 F9): desde Hoy la fecha es hoy, desde la Agenda el día que
  se está viendo, desde el Calendario el seleccionado. **Nunca volver a preguntar la fecha.**
- 🐛 **`'2026-13-45'` ENCAJA CON `/^\d{4}-\d{2}-\d{2}$/`** (E3 F9, cuarta vez de que la forma no
  basta): guardar esa fecha dejaba la tarea **invisible en las tres pantallas**. `fechaValida` está
  en `helpers.js`, al lado de `horaValida`.
- ⚠️ **Deshacer y borrar son los de siempre** (E3 F9): el histórico de diez pasos de `snapshotAndSave`
  y `eliminarConPapelera`. Ni una segunda pila, ni una segunda puerta.
- 🐛 **Una prueba que busca USOS quita los comentarios; una que busca ESCRITURAS busca la llamada**
  (E3 F9, duodécima y decimotercera vez). `YA_RESUELTO` nombra `saveData` para decir quién sincroniza.

- 🚨 **UNA TAREA CON FECHA SALE EN HOY, EN LA AGENDA **Y** EN EL CALENDARIO** (E3 F8, apartado 12).
  En el Calendario **no salía**: enseñaba `calendario.eventos` y los derivados, y las tareas de
  Productividad no estaban en ninguna de las dos listas. Antes de dar por cubierta una entidad en
  una pantalla, **mirar de qué listas se alimenta esa pantalla**.
- 🚨 **`src/lib/calendarioMes.js` NO GUARDA NADA** (E3 F8, apartados 30 y 31): *"el calendario es una
  representación"*. Marcar una tarea desde el Calendario la marca en todas partes **porque es la
  misma tarea**, y crearla llama a `addTarea`. Nunca `calendar_tasks`.
- 🐛 **UN RECORDATORIO YA EXISTÍA, Y LA E3 F7 DIJO QUE NO** (E3 F8): `TIPOS_EVENTO_CALENDARIO` lo
  tiene desde el Calendario Universal, así que es **un evento de ese tipo**. La lección de siempre
  del revés: **antes de declarar que algo NO existe, mirar si ya existe con otro nombre.**
- 🐛 **`'25:99'` ENCAJA CON `/^\d{2}:\d{2}$/`** (E3 F8, y ya iba por la tercera vez): la **forma no
  basta**. `horaValida` vive en `helpers.js` y la usan Peluquería, la Agenda y el Calendario — una
  hora imposible colocaba la tarea en el minuto 1599, fuera del día.
- 🐛 **`innerText` DEVUELVE EL TEXTO RENDERIZADO** (E3 F8): un rótulo con la clase `uppercase` llega
  en MAYÚSCULAS, así que `/Sin hora/` no lo encuentra nunca y la comprobación falla con una pantalla
  que está bien. En el recorrido, todo rótulo se busca con `/i`.
- 🐛 **`pgrep -f` y `pkill -f` SE ENCUENTRAN A SÍ MISMOS** (E3 F8): un bucle de espera cuyo patrón
  aparece en su propia línea de comando no termina jamás, y un `pkill` así se mata a sí mismo.
- ⚠️ **Hoy tiene que notarse TAMBIÉN seleccionado** (E3 F8, apartado 4): el borde solo se pintaba sin
  seleccionar, y al entrar el día seleccionado ES hoy. `marcaDeHoy` deja siempre tipografía,
  subrayado y `aria-current`.

- ⚠️ **YA HABÍA UNA "AGENDA", Y NO ERA LA DE LA E3 F7.** La del Calendario (Fase 3) lista **los
  próximos días**; la de la F7 es **de UN día**. Son dos preguntas distintas —*"¿qué viene?"* y
  *"¿cómo es mi sábado?"*—, así que **conviven** (Mes · Día · Agenda) y no se sustituyó nada. Antes
  de rehacer una pantalla que ya existe, mirar qué pregunta contesta.
- 🚨 **`src/lib/agendaDia.js` NO GUARDA NI UN ELEMENTO Y NO TIENE NORMALIZADOR** (E3 F7, apartado 25):
  junta y ordena lo que ya vive en su módulo. Por eso completar desde la Agenda actualiza Hoy,
  Productividad y las rachas **gratis**: llama a `toggleTarea`, la misma función. Nunca
  `agenda_events`.
- ⚠️ **Un evento pasado SIGUE VISIBLE y el "próximo" es el siguiente PENDIENTE** (E3 F7): lo hecho se
  salta. Y **dos cosas a la misma hora se ven las dos** — esconder una sería perder algo que él puso.
- 🚨 **UNA SOLA FUENTE DE VERDAD, Y LA FORMA DE CUMPLIRLO ES NO TENER COPIA** (E3 F6, apartados 24 y
  25). El resumen y el progreso de Hoy se derivan de las entidades originales en el momento, así que
  marcar una tarea en Agenda mueve el número de Hoy **solo**. Nunca `today_tasks`.
- ⚠️ **El progreso del día cuenta SOLO tareas y hábitos** (`FUENTES_PROGRESO`): un evento que
  simplemente ocurre no se completa. Sin nada completable, `null`, no un 0 %.
- 🐛 **Antes de llamar a algo, mirar si ese nombre ya significa otra cosa**: `addApunte` era de la
  Biblioteca desde la Fase 11, y el build lo cazó.
- 🐛 **Un escenario del recorrido de Chromium que hereda el del vecino no prueba lo que dice**: es
  una pasada seguida, así que cada sección limpia lo que va a mirar.

- 🚨 **UNA FUNCIÓN QUE NADIE LLAMA NO FALLA NUNCA.** Van **dos** en esta entrega:
  `onDeleteMovimiento` en Economía (E3 F1) y `eliminarHorario` en Horario (E3 F5) — las dos escritas,
  probadas y **muertas**, y ninguna la veían el build, el renderizado ni las pruebas de Node. Antes
  de dar por hecho que algo funciona, **comprobar que alguien lo llame**.
- ⚠️ **Archivar y Eliminar son dos acciones distintas** (E3 F5), y el enunciado prohíbe sustituir una
  por otra. Un horario **no va a la papelera**, así que su aviso dice "permanente" y no promete
  recuperarlo. Solo eliminar pide confirmación.
- 🐛 **El limpiador de comentarios de una prueba NO puede usar un patrón de "llave, comentario,
  llave"** para los comentarios JSX (E3 F5): se come el código desde el primer `(() => {` con un
  comentario dentro — **500 líneas** en este caso. Quitar primero los bloques, después las llaves
  vacías.

- 🚨 **LA HUCHA NO SALE DE ECONOMÍA** (E3 F4, apartado 8): ni objetivos globales, ni rachas, ni
  productividad, ni Dashboard. Hay cinco pruebas que leen `src/lib/hucha.js` buscando esos nombres.
  Si una fase futura quiere enlazar el ahorro con los objetivos globales, **preguntárselo a Josué**.
- ⚠️ **El progreso del periodo sale de las aportaciones, no de los movimientos** (E3 F4): un
  movimiento no dice si el dinero fue a la hucha, y adivinarlo por el concepto sería inventar un dato.
- 🐛 **`pulsar()` del recorrido de Chromium ya busca por `aria-label`** (E3 F4). Un botón de solo
  icono no tiene texto: hasta ahora la prueba **no podía pulsar ninguna papelera, estrella ni
  flecha** de la aplicación. Ahora sí, y es como las pulsa alguien con VoiceOver.

- 🐛 **UN CAMPO QUE NO LEE NADIE NO FALLA NUNCA** (E3 F3). `CATEGORIAS_ARMARIO` declaraba un `icono`
  por categoría desde AR F1 y la pantalla pintaba `<Shirt>` a pelo: **los accesorios salieron con
  una camiseta durante meses** y ocho categorías compartían dibujo. Antes de añadir un campo a un
  catálogo, comprobar que alguien lo lea.
- ⚠️ **Añadir una categoría al armario es añadir su línea en `CATEGORIAS_ARMARIO` Y en
  `ICONOS_CATEGORIA`** (`src/components/iconosPrenda.jsx`): una es de datos y la otra de componentes
  de React. Los iconos propios van en la gramática de Lucide —24×24, solo trazo, `currentColor`,
  grosor 2, remates redondeados— y salen de UNA base `<svg>`. **Nada de emojis.**

- ⚠️ **`src/lib/rachasHoy.js` LEE, no escribe** (E3 F2, apartado 9). La racha es **consecuencia del
  registro real**: no hay una función que sume un día, y quien escribe sigue siendo
  `rachasServicio.js`. Sus números salen de `panelRachas` y `panelHabitos`, nunca de un cálculo
  nuevo — un segundo cálculo diría un número distinto del de la pantalla de Rachas.
- ⚠️ **Registrar un hábito en Hábitos YA mantiene su racha.** Nunca pedir la misma acción dos veces.

- 🚨 **`scripts/test-borrados.mjs` revisa los 129 botones de eliminar de la aplicación.** Nació
  porque la papelera de **Economía → Movimientos** no borraba nada: la vista declaraba
  `onDeleteMovimiento` y la llamaba, y **`App.jsx` nunca se la pasaba**. Eso **no lo ve el build, ni
  el renderizado, ni las pruebas de Node** — la pantalla se pinta perfecta y solo revienta al
  TOCARLO. Un botón de eliminar nuevo que nazca desconectado salta ahí el mismo día.
- 🚨 **La Safe Area del iPhone vive en `index.css`**: `--safe-top`, `--safe-bottom`,
  `.accion-superior`, `.pantalla-segura`, `.nav-segura` y `.toque-44`. Cualquier cosa fija arriba o
  abajo **usa esas clases**, nunca un número a ojo. ⚠️ **Y nunca un `top` en el `style={{}}`**: gana
  a la clase y devuelve el botón debajo de la hora del iPhone sin que falle nada.
- ⚠️ **`BotonBorrar` no pregunta, y es correcto**: lo suyo va a Eliminados recientemente y vuelve.
  Quien pregunta es **`BotonBorrarDefinitivo`**, y solo para lo que borra un archivo de verdad en
  Storage (foto de Salud y archivo de Biblioteca; el vídeo de calistenia se fue con su pantalla en la v3.158.0). **Antes de añadir
  una confirmación, mirar si eso se recupera** — prometer "no se puede deshacer" de algo que sí se
  deshace es mentir en pantalla.
- ⚠️ **Un bloque dentro de un `<Seccion>` no repite el título de la sección**: se le pasa
  `sinTitulo`. Pasaba con *Fondo* (el que vio Josué) y con *Apariencias guardadas* (el que encontró
  la revisión).

