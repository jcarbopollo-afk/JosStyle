🔓 **SO · Fase 2 (biblioteca de sonidos) ya NO está bloqueada.** Lo estuvo, y por un motivo real:
no había ni un archivo de audio. Josué escribió que los daría *"cuando la web ya tenga todos los
botones activos"*, y cumplió: **los 46 están en `public/sonidos/`** desde el 2026-09-04, grabados
por él en FL Studio y medidos uno a uno contra su ficha.

⚠️ Esta frase decía lo contrario hasta el 2026-09-07, y era la **tercera** copia de la misma
mentira: la primera se la decía el panel de Ajustes a Josué en la cara mientras intentaba entender
por qué no le sonaba el móvil, y la segunda estaba dos veces en este mismo archivo. Un documento que
contradice a la aplicación manda a la siguiente sesión a perseguir un bloqueo que no existe.

Seis cosas que conviene tener presentes al retomar:

- **D2-01: Sonido y Rachas son DOS módulos independientes** (5 fases + 4), y los dos están
  **cerrados**: Rachas 4/4 y Sonido 5/5. ⚠️ **F3, F4 y F5 se adelantaron a F2 a propósito** porque no
  necesitaban los archivos; la F2 sí, y por eso fue la última en caer.
- ⚠️ **`especificacionSonidos.js` DEFINE la biblioteca, no la crea** (SO F4). `queFalta()` sigue ahí
  y hoy no devuelve nada: si una fase futura añade un evento, **dirá qué archivo falta**.
- ⚠️ **`audioEventos.js` NO redefine el catálogo de SO F1: lo traduce** (SO F3). Y los eventos que
  nadie emite —XP, niveles, recompensas— llevan escrito por qué, con prueba.
- **D2-02 sigue en pie: no sobregamificar.** XP y niveles solo dentro de Sonido/Rachas.
- **El motor de rachas no guarda ni un contador** (`src/lib/rachas.js`, RA F1). Todo se deriva del
  historial. Si una fase futura pide "guardar la racha", hay que releer el apartado 24.
- **`src/lib/rachasServicio.js` es el ÚNICO sitio que escribe rachas** (RA F2), y
  **`src/lib/audioEngine.js` el ÚNICO que toca el audio** (SO F1, con regla invariante que lo
  comprueba). Ninguna pantalla toca Supabase ni reproduce sonido por su cuenta.
- **El horario es una REGLA, no una lista de eventos** (HT F1), **no tiene tablas propias en
  Supabase** (HT F2, apartado 51) y **sus asignaturas son las de Estudios** (apartado 25).
- ⚠️ **`ALCANCES` no tiene valor por defecto** (HT F3, apartados 52-53): editar un bloque sin decir
  si el cambio es de un día o de todos **no escribe nada**. Nunca ponerle un defecto: cambiar la
  hora "porque hoy hubo un cambio" se cargaría todos los lunes del curso, y sin avisar.
- ⚠️ **Un normalizador que no conoce un campo lo BORRA en el siguiente guardado.** Pasó en HT F2 con
  `visible` de las columnas **y otra vez en HT F4** con `archivado` (archivar un horario funcionaba
  hasta recargar). Al añadir un campo a una entidad, añadirlo también a su normalizador.
- ⚠️ **Nada se mueve en silencio** (HT F4, apartado 30). Toda operación de estructura que pueda dejar
  clases fuera de sitio tiene su `impacto*()`, que se enseña **antes** de escribir. Si una fase
  futura añade otra, tiene que traer la suya.
- **Las semanas A/B se CALCULAN desde una fecha ancla** (HT F4), igual que las rachas. Si algo pide
  guardar "esta semana es la B", es un contador y miente.
- **El zoom y la densidad del horario van a `localStorage`, no a Supabase** (HT F4, apartado 59): el
  iPhone y el ordenador no tienen la misma pantalla.
- ⚠️ **Los bloques multifila y multicolumna siguen sin pintarse** (apartados 15-18 de HT F4). El
  modelo ya los permite —un bloque guarda sus horas, no una fila—, así que uno de 8:00 a 10:00 ya
  ocupa dos franjas en los datos: falta **pintarlo estirado**, y eso es trabajo de cuadrícula.
- ⚠️ **Las notas privadas de una actividad NO viajan en el contexto de la IA** (HT F5, apartados 52
  y 73), y hay una prueba que falla si aparecen. Si una fase futura amplía `contextoActividadIA`,
  releer esa prueba antes.
- **Nada de la actividad que se pueda derivar se guarda** (HT F5): usos, tiempo semanal, recientes,
  más usadas y carga por día salen de los bloques. Lo único guardado es "favorita", que la pone él.
- ⚠️ **`horarioTop.js` es la ÚNICA puerta al módulo desde fuera** (HT F12). Y su auditoría está
  atada al código: borrar una función del horario hace fallar `test-horario-top.mjs`.
- ⚠️ **La exportación NO se lleva el histórico de uso** (HT F12): lo confirmado, los avisos dados y
  la mochila de cada día son de este curso. Importar es idempotente por id.
- ⚠️ **La analítica no tiene caja negra** (HT F11): toda cifra lleva su origen, y hay una prueba que
  recorre TODOS los textos generados buscando reproches. Si una fase futura añade texto, releerla.
- ⚠️ **`avisosHorario.js` DECIDE, `notificaciones.js` MANDA** (HT F10). Nunca añadir un segundo
  emisor: el interruptor global, las categorías y el horario de descanso son de la Fase A4.
- ⚠️ **`aplicarPlan` sin `confirmado` no hace nada** (HT F9): es la regla 7 en código, no una
  comprobación defensiva. Nunca darle un valor por defecto.
- ⚠️ **`contextoParaIA` nunca lleva notas privadas ni nada de Relación** (HT F9), con pruebas. Si
  una fase futura amplía lo que se manda, releerlas antes.
- ⚠️ **PASADA no es COMPLETADA** (HT F8): lo primero se calcula del reloj, lo segundo lo confirma
  Josué y es lo único que se guarda. Nunca guardar un estado temporal: miente en un minuto.
- ⚠️ **La excepción gana a la regla** (HT F8, apartado 45), y **nada importante se ejecuta sin
  confirmar** — ni dentro de un "hacerlo todo".
- ⚠️ **La mochila es DERIVADA** (HT F7) y lo añadido a mano lleva `manual: true` por escrito: es lo
  único que impide que el recálculo lo borre (apartado 57). Nunca quitar ese campo.
- ⚠️ **`src/lib/hoy.js` NO GUARDA NADA** (HT F6, apartado 102): es una función de lectura sobre las
  entidades originales. Si una fase futura quiere "guardar lo de hoy", es una copia y va a mentir.
- ⚠️ **Antes de construir algo de HOY, mirar si ya existe.** El 90 % de HT F6 fue no duplicar:
  `eventosDerivados`, `lineaDelDia`, `huecosDelDia` y `puntuacion.js` ya estaban.
- ⚠️ **Las tareas NO se enlazan con una asignatura**: Productividad no tiene ese campo, así que se
  buscan por mención y la pantalla lo dice. Si algún día se le añade `asignaturaId` a las tareas,
  `tareasQueMencionan` deja de hacer falta.

- ⚠️ **El seguimiento de Cuerpo e Higiene es DERIVADO** (EH F19): no hay ni un registro guardado, y
  no se le puede añadir uno sin que Josué lo pida. El enunciado no describe esa pantalla.
- ⚠️ **Los pasos de una rutina son los de SU apartado** (EH F19, C-25): `PASOS_CUERPO` lleva `de` en
  cada línea, y meter un paso de Cuerpo en una rutina de Higiene la rompería al apagar Cuerpo.
- ⚠️ **Las categorías de producto NO son las mismas entre módulos** (EH F19): las fichas del catálogo
  compartido llevan las de Skincare y las de Pelo, así que hay que traducirlas
  (`EQUIVALENCIAS_CATEGORIA`). Comparar `p.categoria === 'crema'` no encuentra nada — y no falla:
  calla.
- 🐛 ⚠️ **El fallo de UTC ya va por cuatro** (EH F19): `toISOString().slice(0, 10)` sobre una fecha
  construida en local **resta un día en España**. Se arregló en `helpers.js` (AR F3) y en
  `motorRutinas.js` (F19); **sigue en `calendario.js`, `predicciones.js` y `notificaciones.js`**,
  que son de otro bloque. Usar siempre `fechaLocalISO`.
- 🐛 ⚠️ **Y las pruebas también lo tenían** (EH F19): cuatro ayudantes `dias(n)` de `scripts/`
  devolvían el día equivocado fuera de UTC. Si una prueba nueva construye fechas, `sv-SE`.
- ⚠️ **La verificación ahora corre en Windows** (EH F19): `test-app-real`, `test-imports` y
  `smoke.mjs` no llegaban a arrancar ahí, y `verificar.sh` lo contaba como fallo del código. Si una
  prueba nueva lanza un proceso o construye una ruta, `npx.cmd` + `shell` y `fileURLToPath`.

- ⚠️ **Manos, uñas y pies vive DENTRO de `higiene`** (EH F22, C-25): sus interruptores son partes de
  `PARTES_HIGIENE`, no un registro propio. Una fase futura que quiera un cuarto apartado ahí, añade
  una parte — no un módulo.
- ⚠️ **Dos listas del mismo módulo no pueden llamarse igual** (EH F22): la papelera global se indexa
  por `módulo.colección`, así que `rutinasManosPies` convive con las `rutinas` de la F19. Antes de
  añadir una lista a un módulo que ya tiene otra, mirar `CATALOGO_PAPELERA`.
- ⚠️ **Se construye lo que pide CADA enunciado** (EH F19 vs. F22): el seguimiento de Cuerpo es
  derivado porque su fase no describía una pantalla de registro; el de manos y pies se guarda porque
  la suya la describe. No copiar la decisión de la fase anterior sin releer el enunciado.
- 🐛 ⚠️ **Si una prueba de navegador falla entera sin motivo, mirar quién está en el puerto 5199**
  (EH F22): un servidor de desarrollo de una sesión anterior seguía vivo y servía el código viejo.

- ⚠️ **Toda búsqueda nueva va con `DEBOUNCE_BUSQUEDA_MS`** (EH F44): el buscador lanzaba una
  consulta por tecla, y cada una recorre el catálogo entero. El retardo vive en `rendimiento.js`, no
  escrito a mano en una vista.
- ⚠️ **Toda lista que pueda tener cientos de elementos va con `paginar()`** (EH F44), y "cuántas se
  ven" vive en la pantalla, nunca en lo guardado.
- ⚠️ **Un presupuesto es un número** (EH F44): `PRESUPUESTOS` tiene los milisegundos de la portada,
  de abrir un apartado y de una búsqueda, medidos sobre el escenario grande. Si una fase futura los
  empeora, `test-rendimiento` lo canta.
- 🐛 ⚠️ **Un escenario de prueba tiene que pasar por los normalizadores** (EH F44): los trescientos
  accesorios del escenario grande salían cero —un accesorio sin `prendaId` no existe (F26)— y se
  estaba midiendo sobre una lista vacía sin que nada lo dijera.

- 🚨 ⚠️ **Toda lista que se pueda borrar va en `CATALOGO_PAPELERA`** (EH F45): tres se borraban
  para siempre —las rutinas de Skincare y de Pelo y los perfumes "por probar"— y la auditoría de
  ME F4 no podía verlo, porque solo mira lo que se CREA desde `App.jsx`. Antes de dar una colección
  por cubierta, cruzarla con `COLECCIONES_EH`.
- 🐛 ⚠️ **Una auditoría de datos tiene que leer lo GUARDADO, no lo normalizado** (EH F41 y F45): el
  normalizador ya ha limpiado el campo malo, así que leer con `datos*()` no encuentra nunca nada y
  su silencio parece un aprobado. Se usa el camino `crudo` de `COLECCIONES_EH`.
- ⚠️ **Un elemento guardado sin `id` es un duplicado esperando a pasar** (EH F45): al releerlo, cada
  dispositivo le pone uno distinto.
- ⚠️ **La separación por módulos es LÓGICA, no física** (EH F45): `app_data` guarda una fila por
  (usuario, clave), y Estilo de hombre es UNA clave. Por eso el apartado de conflictos sigue sin
  poder cumplirse, y está declarado desde la F41.

- 🚨 ⚠️ **La versión del esquema es `VERSION_EH`, y solo la sube una migración** (EH F46): el
  normalizador **conserva** la guardada. Antes la pisaba, y por eso el `schema_version` no servía
  para nada. Si una fase futura cambia una forma guardada, **añade su línea a `MIGRACIONES`** y sube
  `VERSION_EH`.
- ⚠️ **Se migra lo CRUDO, no lo normalizado** (EH F46): `App.jsx` llama a `migrarEstiloHombre(eh)`
  antes de `normalizarEstiloHombre`. Al revés no arregla nada, porque el normalizador ya ha tapado
  el fallo.
- ⚠️ **Copia antes de tocar, y si algo falla se devuelve entera** (EH F46, apartados 5 y 16): nunca
  una migración a medias.

- 🐛 ⚠️ **Si una comprobación de navegador falla sin motivo, mira el puerto 5199** (EH F22 y F47):
  `vite.kill()` no mata al `node` que escucha en Windows, así que quedaba un servidor vivo **con el
  código de la pasada anterior**. Ya se mata el árbol, pero si vuelve a pasar, ahí está.
- ⚠️ **Una prueba que no se ejecuta no es una prueba** (EH F47): `PRUEBAS_INTEGRALES` declara en qué
  archivo vive cada una, y hay una comprobación de que `verificar.sh` lo corre.
- ⚠️ **Cinco pruebas del enunciado necesitan el móvil de Josué** (EH F47, R1), y la que él llama la
  más importante es la 30: usarlo sin instrucciones. Si algo resulta confuso, es un fallo de UX.

- 🐛 ⚠️ **Una librería nueva de Estilo de hombre va a `LIBRERIAS_EH`** (EH F48): si no está en esa
  lista, **no la revisa nadie** —ni la auditoría de privacidad ni la de duplicados—, y su silencio
  parece un aprobado. Cinco se habían quedado fuera.
- 🐛 ⚠️ **Una regla no es código** (EH F48): el patrón que un revisor escribe para buscar algo no
  hace esa cosa. Para los duplicados se usa `soloCodigo` (sin comentarios, reglas ni textos); para
  los secretos, `sinReglas` — que **conserva las cadenas**, porque una clave filtrada vive dentro
  de una.
- ⚠️ **Lo que se le ocurra a alguien va a `SE_POSPONE`** (EH F48, apartado 21), no al código.
- 🐛 ⚠️ **El texto sobre el acento es `COLORS.textOnAccent`, nunca `#fff`** (EH F49): ese token lo
  calcula `bestReadableText()` y es **negro** si el acento es claro. Cuatro botones lo tenían
  escrito a mano y la regla invariante no los veía, porque busca hex de seis dígitos.
- ⚠️ **Estilo de hombre no puede usar un token visual que no use el resto** (EH F49): la
  referencia son las otras vistas, no una lista. Si hace falta uno nuevo, va a `EXCEPCIONES` con
  su motivo.
- ⚠️ **Un ejemplo de una violación no es una violación** (EH F48 y F49): los revisores guardan
  `prohibido:` y `ejemploMalo:` para poder probarse, y `verificar.sh` los excluye.
- 🐛 **Quinta vez con el UTC, y la peor: las recurrencias del calendario** (v3.1.1). `toISOString()`
  sobre una medianoche local **retrocede un día** en España. Un evento diario no avanzaba, uno
  semanal avanzaba 6 días y uno mensual del 31 se atascaba en el día 3. **Para una fecha local,
  siempre `fechaLocalISO`.** Y mensual/anual **se cuentan desde el ancla**, nunca encadenando
  `setMonth(+1)`: el recorte de los meses cortos se queda pegado.

- 🏁 **SONIDO ESTÁ CERRADO, Y LOS 46 ARCHIVOS ESTÁN EN `main`** (confirmado por Josué el 2026-09-12):
  `public/sonidos/` los tiene con los nombres exactos de la SO F4 —`ui_click_01.mp3`,
  `streak_milestone_365.mp3`…—, así que **suenan sin tocar código**, como estaba previsto. ⚠️ Y la
  historia de este bloque es la lección: decía *"sigue sin haber ni un archivo"* **mucho después de
  que dejara de ser verdad**, el panel de Ajustes le repetía esa mentira a Josué en la cara mientras
  intentaba entender por qué no le sonaba el móvil, y la frase estaba escrita a mano en tres sitios.
  Ahora lo dice `diagnosticoAudio()`, que **lo mira**. Un dato que nadie vuelve a comprobar caduca.
- 🚨 **Ninguna pantalla puede hacer `new Audio(...)`** (SO F1 y F5): el motor es el único que
  reproduce, y hay una comprobación que lee todas las vistas.
- ⚠️ **Un perfil de sonido no se guarda: se DEDUCE** (SO F5): `perfilActual()` lo saca de las
  preferencias. Guardarlo aparte lo desincroniza el primer día.

- 🏁 **Estilo de hombre está CONGELADO** (EH F65): ❌ funciones nuevas, ❌ módulos nuevos, ❌ cambios
  de arquitectura. ✅ Correcciones, errores y ajustes imprescindibles. Y el listón: **si hace falta
  una pantalla nueva para hacerlo, no es un ajuste, es una función**.
- 🚨 **Lo BLOQUEADO no es lo pendiente** (EH F65): cuatro cosas dependen de otro sistema o de una
  decisión de Josué —endpoint sin auth, conflictos entre dispositivos, backup global y favoritos
  globales—. Están en `BLOQUEADO` con quién decide y cuál es el arreglo. No las "resuelvas" desde aquí.

- 🚨 **Las doce casillas de la condición de finalización se CALCULAN** (EH F64): `condicionFinal()`
  ejecuta la auditoría de cada fase. No las pongas a `true` a mano — si una está roja, es que lo está.
- 🚨 **Faltan dos, y siguen faltando**: la **sincronización** entre dispositivos (el último en
  escribir gana) y el **móvil** (nadie ha abierto esto en un iPhone). Cualquier fase que las declare
  resueltas está mintiendo.

- 🚨 **`/api/ask-ai` no pedía autenticación y CUALQUIERA podía gastar dinero con él** (EH F63). 🔓 **CERRADO el
  2026-09-04** —lo decidió Josué—: la función le pregunta a Supabase de quién es el token y sin uno válido
  contesta 401 sin llamar a Anthropic (`HALLAZGO_ENDPOINT`, `test-endpoint-ia.mjs`). Lo que sigue abierto es el
  límite por usuario, que vive en memoria.
- ⚠️ **El aislamiento entre usuarios es de RLS, nunca de la pantalla** (EH F43 y F63): esconder un
  botón no protege nada. Cualquier tabla nueva necesita sus cuatro políticas `auth.uid() = user_id`.

- 🚨 **Nada de alturas fijas por debajo de 44 px donde haya texto** (EH F62): con la letra del
  sistema subida, corta la frase. `alturasQueCortanTexto()` lo lee de la vista.
- 🚨 **Ni una palabra técnica en un texto que vea el usuario** (EH F62): `null`, `token`, `JSON`…
  `palabrasTecnicasEnPantalla()` mira lo visible, no el código. Y un error dice **qué corregir**,
  nunca "Error" a secas.

- 🚨 **Ninguna acción de Estilo de hombre puede depender de un gesto** (EH F50 y F61): deslizar y
  mantener pulsado **no existen**, y eso ES el apartado 16 de accesibilidad. Si añades un gesto,
  añade primero el botón visible que hace lo mismo.
- ⚠️ **Solo se confirma lo irreversible** (EH F61, apartado 11): ocultar no pregunta; eliminar
  definitivamente sí. Un aviso delante de cada toque enseña a no leer los avisos.
- ⚠️ **Una ficha solo ofrece las acciones que le sirven** (EH F61): un perfume no lleva "crear
  objetivo" ni "compartir". `conRuido()` lo comprueba.

- 🚨 **Una fuente que existe no es una fuente autorizada** (EH F60): calendario, historial y
  preferencias tienen **cada una su interruptor**, y nacen apagados. No leas una fuente porque esté
  disponible.
- 🚨 **Sin ocasión conocida no se recomienda** (EH F60, apartado 7): `recomendarAhora()` devuelve
  `sin_ocasion`. No estimes lo que no sabes.
- 🐛 **Un dato que no está no es un cero** (EH F60): `Number(null)` es `0` y por poco convierte "no sé
  la hora" en "es de noche". Comprueba `null` antes de convertir.

- 🚨 **El resumen periódico nace APAGADO y apagado no se genera** (EH F59): la condición de
  finalización exige que pueda desaparecer del todo. No lo enciendas por defecto "para que lo vea".
- ⚠️ **El resumen NO depende del aviso** (EH F59, apartado 8): `generarResumen()` no mira `avisar`.
  Al revés sí: desactivar el resumen apaga el aviso.
- ⚠️ **El historial de resúmenes guarda fechas y números, nunca el texto** (EH F59): el texto se
  vuelve a componer. Guardarlo dejaría resúmenes viejos escritos de otra forma tras cada retoque.

- 🚨 **Un insight con pocos datos no se enseña** (EH F58): cada tipo declara su `minimo` y por debajo
  se enseña la frase de "todavía no hay bastante". No rebajes un mínimo para que salga algo.
- 🚨 **Ni un insight puede sonar a reproche** (EH F58): `PALABRAS_DE_PRESION` se busca en los textos
  generados. Un cambio se cuenta con "más" y "menos", nunca con "mejor" y "peor".
- ⚠️ **Los números de los insights salen de `METRICAS_PROGRESO`** (F35): esta fase solo compara
  ventanas de tiempo. Una segunda lista de métricas acabaría contradiciendo la pantalla de Progreso.

- 🚨 **Sin el permiso de la F56 no se aprende nada** (EH F57): `aprender()` devuelve el estado tal
  cual. No apuntes señales "por si acaso": eso es lo que el apartado 16 prohíbe.
- 🚨 **Una preferencia explícita no la pisa ninguna cantidad de comportamiento** (EH F57): si él dijo
  una cosa y hace otra, se **pregunta** (`contradicciones()`), nunca se cambia sola.
- 🚨 **Borrar lo aprendido no toca sus datos** (EH F57): `borrarAprendizaje()` se lleva las
  deducciones y deja perfumes, rutinas y registros intactos. Borrar también lo explícito se pide aparte.
- 🐛 **En `test-app-real.mjs`, `pulsar` ESPERA a que el botón aparezca** (EH F57): no añadas
  `waitForTimeout` fijos antes de pulsar. Bajo carga producen **rojos falsos en cascada** — ya ha
  pasado dos veces.

- 🚨 **`estiloHombre` SIGUE fuera de `currentState`** (F43, confirmado en la F56): lo que llega a la
  IA desde aquí sale de `contextoParaIA()`, y **solo con el interruptor del usuario encendido**.
  Meterlo en `currentState` saltaría el permiso entero.
- 🚨 **El interruptor de la IA nace APAGADO, y `contextoParaIA()` devuelve `null`** (EH F56): no
  "menos datos", ninguno. Cualquier valor guardado que no sea `true` cuenta como apagado.
- 🚨 **El tipo de piel y la sensibilidad no viajan a la IA ni con el interruptor encendido** (F13,
  F43 y F56): están en `CAMPOS_PRIVADOS`, y el permiso del apartado 12 **no los desbloquea**.

- ⚠️ **Añadir algo a Estilo de hombre es escribir UNA LÍNEA en una lista** (EH F55): hay siete
  puntos de extensión (`PUNTOS_DE_EXTENSION`) y cada uno dice la línea y lo que no se toca. Si tu
  fase necesita un `case` por módulo en la vista, has roto la arquitectura y hay una prueba que lo lee.
- 🚨 **El backlog es `backlog()`, y se DERIVA** (EH F55): del `SE_POSPONE` de la F48, de
  `LO_QUE_FALTA` de la F54 y del fallo a medias de la F52. No escribas una segunda lista: se queda
  vieja el mismo día.
- ⚠️ **Antes de añadir una función, pásala por `evaluarFuncion()`** (EH F55): si no aporta, no se
  añade; si duplica, se **integra**; si complica la interfaz, se **replantea**.

- 🚨 **Restaurar un módulo devuelve su `config` y NADA más** (EH F54): `activo`, `oculto` y `orden`
  son del estado actual, no de la copia. Recuperar datos no puede volver a encender un apartado que
  el usuario apagó — restaurar datos y cambiar la pantalla son dos cosas distintas.
- 🚨 **Nunca escribas una copia importada sin `validarCopia()`** (EH F54): `saveData` sobrescribe,
  así que un JSON cualquiera en la clave `estiloHombre` lo pierde todo de una vez. La validación no
  devuelve el estado cuando falla, precisamente para eso.
- ⚠️ **El conflicto entre dispositivos SIGUE sin detectarse** (F41, F45, F46 y F54): el último en
  escribir gana. Cualquier fase que prometa "sincronización segura" está prometiendo algo que hoy no
  se puede cumplir sin una columna nueva en `app_data`.

- 🚨 **Antes de tocar Estilo de hombre: leer `docs/08_ESTILO_DE_HOMBRE_TECNICO.md`** (EH F53). Es el
  apartado 17 de esa fase, y está para eso: qué existe, dónde está, con qué se conecta y qué no debe
  tocarse.
- 🚨 **Ese documento NO se edita a mano** (EH F53): se genera con
  `node --import ./scripts/resolver-vite.mjs scripts/generar-doc-eh.mjs` a partir de
  `src/lib/documentacionEH.js`. Si añades un módulo y no regeneras, la verificación se pone roja.
- ⚠️ **Una librería nueva de Estilo de hombre va a `LIBRERIAS_EH`** (EH F48 y F53): la que no está en
  esa lista **no la audita nadie** —ni privacidad ni duplicados— y su silencio parece un aprobado.
  Ya se coló cuatro veces.

- 🚨 **`saveData` devuelve `{ ok, error }`, y todavía nadie lo mira** (EH F52): la mitad que faltaba
  para avisar de un fallo al guardar ya está. Mientras el aviso no se encienda en la interfaz,
  `error_guardado` **sigue con `detectable: false`** — no lo cambies sin encender el aviso.
- 🚨 **No hay entorno de pruebas** (EH F52): un solo proyecto de Supabase, y las vistas previas de
  Vercel apuntan a la misma base. Lo que sustituye al entorno que falta es la **copia de seguridad
  de la F46**: nunca migres sin ella.
- ⚠️ **Estilo de hombre escribe en UNA clave, `estiloHombre`** (EH F52): guardar desde aquí en la
  clave de otro módulo **sobrescribiría** sus datos (regla 5), sin un solo error por pantalla. Hay
  una comprobación que lo caza.
- ⚠️ **Los `create policy` de `supabase/schema.sql` no llevan `if not exists`** (EH F52): ejecutar el
  archivo entero dos veces da error de política duplicada. Cada bloque dice "ejecuta solo éste".

- ⚠️ **Los toques de una acción se miden contra los componentes de verdad** (EH F51): cada paso de
  `RECORRIDOS` nombra el componente que abre, y hay una comprobación que lo busca en
  `EstiloHombreView.jsx`. Añadir un recorrido con un componente inventado **falla**.
- ⚠️ **Los límites de toques están escritos por tipo de acción, no por lo que salió** (EH F51):
  diaria 3, puntual 4, ajuste 5. Si una fase futura mete una pantalla intermedia en un recorrido, la
  prueba se pone roja: eso es lo que tiene que pasar, no subir el límite.
- ⚠️ **Todo lo que el usuario personalice tiene que sobrevivir a `cerrarYVolver()`** (EH F51): si una
  fase futura añade algo personalizable, va a `LO_QUE_SE_PERSONALIZA` con su `cambia` y su `lee`. Es
  la regla 5 hecha prueba, y es la que caza el campo sin normalizador.
- 🚨 **Nunca esperes milisegundos fijos a que aparezca una pantalla** (EH F51): en
  `test-app-real.mjs` se usa `esperarTexto()`. Un `waitForTimeout` fijo produce **rojos falsos** bajo
  carga, y un rojo falso manda a buscar una regresión que no existe.

- ⚠️ **El feedback al tocar vive en `ui.jsx`** (EH F50): la vista de Estilo de hombre no tiene ni
  un `active:scale` propio, y hay una comprobación que falla si aparece. La escalera por tamaños
  (`0.96` / `95` / `90`) es deliberada.
- ⚠️ **Mover una plaquita se hace con flechas, no arrastrando** (EH F50): las flechas funcionan
  con el lector de pantalla, y el arrastre sería un segundo mecanismo para lo mismo.
✅ **Y EL TERCERO TAMBIÉN: el bucket `relacion` (NAV F3) YA ESTÁ EJECUTADO.** Josué lo confirmó el
mismo 2026-09-12 (*"ya lo he ejecutado, salió success"*), así que el Álbum sube fotos de verdad.
⚠️ **Este aviso decía lo contrario hasta que se volvió a mirar**, y es la tercera vez que pasa en
este archivo —los sonidos lo hicieron dos veces—: **un aviso que nadie vuelve a comprobar manda a la
siguiente sesión a perseguir un bloqueo que ya no existe.** Si algún día el Álbum no guarda, es lo
primero que hay que volver a mirar; pero no se reabre sin que él reporte un fallo.

✅ **Los dos bloques de SQL que faltaban YA ESTÁN EJECUTADOS** — el del bucket `armario` (AR F1) y el
del bucket `fondos` (FO F2). Lo hizo Josué y lo confirmó el 2026-09-12, así que **ya se suben fotos
de prenda y fondos de pantalla**. ⚠️ Esto **no lo puede comprobar una prueba**: Supabase queda fuera
de las 19 578 comprobaciones (R1). Si algún día falla una subida de foto, **es lo primero que hay que
volver a mirar** — pero no se reabre el aviso sin que él reporte un fallo.

El bloque **R0** ya está completo (v1.23.0) y **C-11** —el modelo de IA obsoleto— está resuelto:
`api/ask-ai.js` lee `ANTHROPIC_MODEL` y por defecto usa un modelo vigente.
