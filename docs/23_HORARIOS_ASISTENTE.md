# 23 · Horarios — Fase 6: Asistente y organización automática

> Documento de seguimiento de la Fase 6 del rediseño de Horarios (`docs/17` §13). Lo que se decide aquí no cambia ninguna
> decisión de Josué: las aplica. Jerarquía: `docs/17` Parte B (Anexo) > `docs/17` Parte A > `docs/19` y `docs/20` > este
> documento. Sin commit, push, PR, merge, `main`, despliegue, Vercel ni Supabase sin autorización expresa.

## 0. Entorno

«Entorno 1»: `/home/user/JosStyle`, rama `claude/horarios-fase4-constructor` sobre `d317860` (C-102, aceptada por Josué en
su iPhone el 2026-12-11), versión 3.167.0, árbol limpio al empezar.

## 1. Fuentes y lo que dicen (comprobadas)

| Fuente | Qué fija para la Fase 6 |
|---|---|
| `docs/17` Anexo §1 (prevalece) | Se llama **«Asistente»**, nunca «IA». **Por reglas, sin API generativa ni coste por petición** (DA-09). Interpreta instrucciones, pregunta lo que falta y propone con vista previa. La creación manual sigue siendo independiente. |
| `docs/17` §4 A | Conversación escrita; preguntas concretas; interpretar necesidades; organizar actividades; propuestas de distribución; vista previa actualizada; **confirmación obligatoria** antes de aplicar. |
| `docs/17` §6 | Complementario; **lo manual es el método principal**. Puede interpretar, añadir, modificar, dejar días vacíos, reorganizar una semana, detectar huecos y proponer distribuciones; todo en vista previa y con aceptación. **Herramienta independiente de organización automática** sin el chat; propuestas opcionales. |
| `docs/17` §13 | Fase 6 = Conversación · propuestas · vista previa · confirmación. |
| `docs/17` Anexo §4 | Los conflictos nuevos se bloquean; nada se borra ni se modifica solo. |
| `docs/19` §11 | Piezas: `interpretarOrden`, `queFalta`, `dialogoAsistente` (máquina de estados con botones), `proponer`, `organizar` (huecos), vista previa con cada línea cambiable o quitable. Reglas: **cuando dude, pregunta**; nunca rellena un dato no dicho; **los choques se enseñan y no se proponen**; las consultas salen de la agenda; **el chat no escribe**: escribe la pantalla del borrador. |
| `docs/19` §15 (pruebas) | `test-asistentes-chat` en verde · ninguna escritura sin borrador · sin IA generativa. |
| `docs/20` §8.1 y §8.3 | «Crear un horario» → tres tarjetas (Crear a mano primero, Asistente, Importar), mismo peso; la pantalla solo existe con más de una opción. La hoja del Asistente con un panel de vista previa (arriba y plegable en el móvil). Nada se guarda en la agenda hasta «Revisar y guardar». «Organizar» entra por el `⋯` (donde está «Plan de estudio»). |
| `docs/15` DA-09 | Asistentes y chatbots sin inferencia generativa; solo la «IA libre Premium», al final y aparte. |

**Lectura sobre «organización de horarios mediante IA»** (encargo de Josué del 2026-12-12): la jerarquía documental la
resuelve. El Anexo §1 y DA-09 son decisiones cerradas: el Asistente construye y organiza horarios **por reglas**, sin
modelo generativo ni coste. Cambiar eso sería una decisión nueva de Josué (coste por petición, claves, privacidad), no una
lectura; queda anotado en `docs/03` C-103.

## 2. Auditoría: lo que existe y lo que falta

| Pieza | Estado | Dónde |
|---|---|---|
| Núcleo de conversación por reglas (normalización, erratas, léxico, fechas, aclaraciones con botones, honestidad) | ✅ Existe, para **consultas** de solo lectura | `motorConversacion.js`, `fechasConversacion.js` |
| Hoja de conversación (portal, Motion, accesible) | ✅ Existe, ligada al núcleo de consultas | `asistenteChat.jsx` |
| Registro de asistentes de módulo (lista blanca de datos) | ✅ Existe; `horarioTop` está en `CLAVES_QUE_NINGUN_ASISTENTE_LEE` | `asistentesModulos.js` |
| Borrador en memoria con un paso de Deshacer por cambio, N-1 al confirmar, escritor protegido | ✅ Fase 4 | `borradorHorario.js`, `BorradorHorarioView.jsx` |
| Meter filas validadas en el borrador (datos, duplicados, choques internos, N-1) en UN paso | ✅ Fase 5 | `importarFilasEnBorrador` (`importacionHorario.js`) |
| Huecos libres de un día, franjas, copiar un día, vaciar un día, mover, eliminar | ✅ | `franjasLibresDelDia`, `copiarDiaEnBorrador`, `vaciarDia`, `moverBloque`, `eliminarBloque` |
| Planificador de estudio por exámenes (HT F9, puntual por fechas) | ✅ Existe aparte (Hoy/Horario → Plan de estudio) | `planificador.js` |
| **Intérprete de órdenes sobre el horario** (crear, quitar, mover, dejar libre, copiar, consultar) | ❌ No existe | — |
| **Diálogo que pregunta lo que falta y acumula una propuesta** | ❌ No existe | — |
| **Propuesta como lista de cambios con vista previa, línea a línea, aplicada al borrador en un paso** | ❌ No existe | — |
| **Organización automática** (repartir N sesiones o N horas en los huecos de la semana) | ❌ No existe (el planificador de HT F9 es otra cosa: puntual y por exámenes) | — |
| **Pantalla del Asistente** dentro del borrador y tarjeta «Asistente» en «Crear un horario» | ❌ No existe | — |

## 3. Alcance de la Fase 6 (lo que se construye)

1. **Asistente por órdenes escritas** sobre el borrador del horario que se edita (uno existente o uno recién creado):
   - **Añadir** una actividad en unos días y unas horas («Matemáticas lunes y miércoles de 9 a 10», «gimnasio de lunes a
     viernes a las 18 durante una hora»).
   - **Quitar** una actividad (de todos sus días o de uno).
   - **Mover** una actividad a otro día u otra hora.
   - **Dejar un día libre** (vaciarlo).
   - **Copiar un día** en otro.
   - **Consultar** el borrador: qué hay un día, cuándo está una actividad, qué huecos libres hay.
   - **Organizar** («reparte 3 horas de estudio por las tardes», «pon Inglés dos días») → la organización automática.
2. **Preguntas cuando falta algo**, con botones cuando las respuestas son pocas (días, sí/no, cuál de varias). Nunca se
   rellena un dato que no se dijo.
3. **Propuesta con vista previa**: cada cambio en una línea («＋ Matemáticas · lunes 09:00–10:00»), con «Quitar» por línea;
   los choques se enseñan y esa línea no se puede añadir (Anexo §4); **«Añadir al borrador»** aplica lo aceptado en **un
   paso** del borrador (un Deshacer lo quita). La agenda solo cambia con «Revisar y guardar» (N-1, escritor protegido).
4. **Organización automática independiente** (sin escribir en el chat): un formulario corto — qué actividad, cuántas
   sesiones o cuántas horas a la semana, cuánto dura cada sesión, qué días y en qué parte del día — que busca huecos libres
   en la semana del borrador (con los demás horarios activos, N-1) y propone un reparto equilibrado, con la misma vista
   previa y la misma confirmación.
5. **Entradas**: botón «Asistente» y «Organizar» en el editor del borrador (junto a «Importar»); la tarjeta «Asistente» en
   «Crear un horario» (crea el horario, desactivado, y abre su borrador con el Asistente).

**Fuera de la Fase 6** (con su motivo):
- Cambios de **un día concreto** («el martes que viene no hay Inglés») y **vigencias**: son excepciones y fechas de la
  agenda, no del borrador semanal; el Asistente lo dice y señala dónde se hace. Bloque aparte si Josué lo pide (§7).
- Estudios a fondo (Fase 7): solo se reutiliza el enlace por nombre que ya existe (`buscarAsignaturaDelCatalogo`).
- Ningún modelo generativo, ninguna petición fuera de la aplicación.

## 4. Dependencias

| Con | Qué se usa | Riesgo y cómo se cubre |
|---|---|---|
| Constructor manual (Fase 4) | El borrador, sus pasos de Deshacer, «Revisar y guardar», N-1 y el escritor protegido | El Asistente **no escribe**: devuelve un borrador nuevo; las pruebas comprueban que nada se guarda |
| Importación C-102 (Fase 5) | `importarFilasEnBorrador` (datos, duplicados, choques internos, N-1 en un paso) | Misma validación para lo que añade el Asistente: un choque nunca entra |
| Estudios (Fase 7) | El enlace por nombre que hace `crearBloqueRapido` | Sin cambios; la integración de doble sentido sigue en la Fase 7 |
| Chatbots (Fase 2 de asistentes) | La normalización y el estilo de respuestas; la hoja no | El Asistente de Horarios no entra en `ASISTENTES` (no es un chat de consultas de un módulo): `test-asistentes-chat` sigue intacto; `horarioTop` sigue en `CLAVES_QUE_NINGUN_ASISTENTE_LEE` |
| Motion System (sellado) | Piezas existentes (`Plegable`, `ListaAnimada`, capas) | Nada de movimiento propio |

## 5. Bloques de trabajo

| Bloque | Contenido | Estado |
|---|---|---|
| **F6-0** | Auditoría, alcance, dependencias, este documento, `docs/03` C-103 | ✅ |
| **F6-1** | Motor del Asistente (`asistenteHorario.js`, puro): intérprete de órdenes, lo que falta, diálogo con botones, propuesta, aplicar al borrador en un paso, consultas. Pruebas en Node | ✅ |
| **F6-2** | Organización automática (`organizarHorario.js`, puro): huecos de la semana con los demás horarios activos, reparto equilibrado, motivos cuando no cabe. Pruebas | ✅ |
| **F6-3** | Pantallas: Asistente y Organizar dentro del borrador; tarjeta en «Crear un horario». Recorrido en Chromium | ✅ |
| **F6-4** | Cierre: `verificar.sh`, mutaciones, docs (03, 04, 05, este), informe | ⏳ |

## 6. Decisiones técnicas tomadas (ordinarias, no de Josué)

- El Asistente trabaja sobre **el borrador de un horario** (como la importación, D-I2): el destino está claro y todo lo
  que hace se deshace de una vez.
- La intención se reconoce con reglas y léxico propio de Horarios (verbos de añadir, quitar, mover, dejar libre, copiar,
  consultar, organizar); los días, horas y duraciones con un intérprete propio (rangos «de lunes a viernes», «de 9 a 10»,
  «a las 18 durante una hora y media», «por las tardes»).
- La propuesta es una **lista de cambios** (no un estado): se puede ver, quitar línea a línea y volver a calcular sobre el
  borrador de ahora.
- Lo que se añade pasa por `importarFilasEnBorrador` (la validación de la importación); quitar y mover, por las funciones
  del editor, y todo en **un** paso.
- **No se rellena nada.** Una orden incompleta pregunta el primer dato que falta (`queFalta`), con botones que ofrecen lo
  que ya hay (actividades del horario, días, duraciones habituales); tocar un botón es decirlo. Una hora como «a las 3»
  es las 03:00 (no se adivina tarde): la propuesta la enseña y Josué la quita si no era eso.
- **Partes del día (organizar).** «Por las tardes» no se convierte sola en horas: se ofrece un botón con las horas
  escritas (`VENTANAS_PARTE_DEL_DIA`: mañana 09:00–14:00, mediodía 13:00–16:00, tarde 16:00–20:00, noche 20:00–22:00) y
  Josué lo elige o escribe otras («de 18 a 20»).
- **Organizar sin días dichos** reparte entre los siete y **lo dice** en la respuesta; las líneas se pueden quitar.
  Reparto: por rondas, como mucho una sesión por día y ronda, días lo más separados posible (lunes y jueves para dos de
  cinco); cada sesión en el primer hueco donde cabe entera, en pasos de 5 min. Cuenta lo del borrador y lo de los demás
  horarios que cuentan hoy (`horariosQueCuentan`); un horario desactivado no ocupa. Si la cuenta no es exacta («3 horas en
  sesiones de 40 min») lo dice y no redondea; si no caben todas, dice cuántas caben.
- **Revisión de la propuesta** (`pasarPropuesta`): cada línea sobre el borrador con las anteriores que valen; estados
  `ok`, `coincide` (N-1, con qué), `duplicado`, `no_existe`, `no_vale`, `sin_comprobar` (nunca es un sí) y `quitada`. Una
  coincidencia **se enseña y no se puede añadir**; mover nunca se fuerza.
- **Fechas concretas** («mañana», «hoy», «el día 14») no tocan la semana tipo: el Asistente lo explica y remite a la agenda.
- **Copiar sobre un día con cosas** pregunta antes de quitar nada; si se acepta, las líneas «−» y «+» se ven todas.
- **Dónde entra «Organizar»** (regla 49). `docs/20` §8.3 lo pone en el `⋯` de Horario, junto a «Plan de estudio»; pero
  `docs/19` §11 exige que el Asistente no escriba y que todo pase por el borrador (vista previa y «Revisar y guardar»), y el
  `⋯` de Horario cambia la agenda directamente. La lectura que respeta las dos: «Organizar» vive **en el editor del
  borrador** (junto a «Asistente» e «Importar»), donde su propuesta se puede revisar y deshacer. Anotado en C-103.
- **«Crear un horario» con tres maneras** (`docs/20` §8.1): con el borrador disponible, «Crear un horario» pregunta
  «¿Cómo quieres crearlo?» con tres tarjetas del mismo peso — **Crear a mano** (primera), **Con el Asistente** e
  **Importar** —; las tres piden lo mismo primero (nombre y de qué es; nace desactivado) y abren el borrador del horario
  nuevo: vacío, en el Asistente o en «Importar». Sin borrador (sin historial), solo hay una manera y se va directo al
  formulario, como antes. «Copiar uno de mis horarios» sigue en «Crear a mano». «Importar un horario» (en uno que ya
  existe, D-I2) sigue igual.
- **La conversación** vive en el editor del borrador (en memoria): al salir del Asistente y volver, sigue; al añadir una
  propuesta, empieza de nuevo. Un horario nuevo no hereda la de otro.
- No se registra en `ASISTENTES` (los de módulo): `horarioTop` sigue en `CLAVES_QUE_NINGUN_ASISTENTE_LEE` y
  `test-asistentes-chat` no cambia. El Asistente de Horarios recibe el borrador de la pantalla, no `datosParaAsistente`.

## 7. Registro

- 2026-12-12 · F6-0: auditoría y este documento.
- 2026-12-12 · F6-1 y F6-2: `src/lib/asistenteHorario.js` (intérprete, `queFalta`, `proponerCambios`, `pasarPropuesta`,
  `dialogoAsistente`, `anadirPropuestaAlBorrador`, consultas) y `src/lib/organizarHorario.js` (`organizarEnBorrador`,
  `ocupadoPorDia`, `huecosLibres`). `scripts/test-asistente-horario.mjs` 164/164, añadido a `verificar.sh`. Siguiente: F6-3.
- 2026-12-12 · F6-3: `src/views/AsistenteHorarioView.jsx` (conversación con botones, propuesta arriba y plegable con
  «Quitar» / «Volver a poner», «Añadir al borrador», formulario «Organizar»), entradas «Asistente» y «Organizar» en
  `BorradorHorarioView.jsx`, y «¿Cómo quieres crearlo?» en `MisHorariosView.jsx`. Recorrido en Chromium: sección «Horarios
  F6 · el Asistente» (54 comprobaciones nuevas, a 390 y 320 px); MH5 y MH13 se dan la vuelta (pasan por «Crear a mano»).
  La auditoría de Motion encontró un chevron cambiado por otro: se usa `ChevronDespliegue`.
- 2026-12-12 · F6-4: mutaciones del motor (16, todas detectadas; las dos que sobrevivían al principio —«sin comprobar» como
  un sí al mover, y organizar sin contar los otros horarios— tienen ahora su prueba). `test-asistente-horario` 168/168.
  `verificar.sh` completo: la primera pasada dio 2 fallos ajenos al motor: (1) la comprobación estática de Mis horarios
  esperaba `copiables` siempre; se le da la vuelta (🔄: copiar solo «A mano», y sigue habiendo un único `CrearHorario`);
  (2) MH3, una bomba de fecha del recorrido: «hace 30 días» se calculaba con el reloj de Node mientras la página lleva el
  fijo de A-bis (2026-11-11), y desde el 2026-12-11 dejó de ser pasado para la página; ahora «hoy» es el de la página
  (como MH6). Segunda pasada: **TODO CORRECTO, FIN 0** (5517 comprobaciones en Chromium; F6 169 en Node).

## 8. Limitaciones (lo que no está probado o no hace)

> **2026-12-12 · v3.169.0:** el entendimiento se rediseñó (`docs/24`). Ya no valen «una orden por frase» ni «"a las 3" es
> las 03:00» (C-104); los límites vigentes del entendimiento están en `docs/24` §8.

- **Sin probar en el iPhone** (R1): el teclado de Safari con la conversación, el aspecto real, el recorrido con el dedo.
- **Lenguaje:** entiende órdenes cortas en castellano con el léxico de §6; una frase larga con varias órdenes a la vez
  («pon Inglés el lunes y quita Música») solo hace la primera. Lo que no entiende lo dice y ofrece botones.
- **«A las 3»** es las 03:00 (no adivina tarde); la propuesta lo enseña y se puede quitar.
- **Fechas concretas y vigencias** no se hacen aquí (§3, fuera de la fase): lo explica y remite a la agenda.
- **Organizar** reparte con una regla simple (primer hueco del día, días separados); no optimiza descansos entre
  sesiones ni tiene en cuenta el sueño o Estudios (Fase 7).
- **Consultas** solo de este horario (el borrador), no de la agenda completa con todos los horarios.
- Las temporadas (D-I9): el Asistente trabaja con las horas principales del horario, no con las de otra temporada.
