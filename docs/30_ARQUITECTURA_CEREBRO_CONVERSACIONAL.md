# 30 · Arquitectura del cerebro conversacional de JosStyle (Pro y Premium) — versión 2.1 (R0)

> **ENTORNO 3.** Versión 2 del **2026-12-19**, tras la auditoría de Entorno 1. Sustituye a la versión 1 (commit
> `5c907f2`), que se conserva entera en `29_cerebro_conversacional/historico/30_v1_2026-12-19_5c907f2.md`. Qué cambió y
> por qué: §0. **La versión 2.1** añade la segunda pasada con el informe completo de Entorno 1 (§0.1). La 2 sin esa
> pasada está en `historico/30_v2_R0_2026-12-19_sin_commit.md`, y el historial de versiones, en
> `29_cerebro_conversacional/historico/HISTORIAL.md`.
>
> **Es una propuesta para revisión, no una autorización para implementar.** No se ha tocado `main`, ninguna rama, el
> código de la aplicación, Supabase ni Vercel. No se ha ejecutado SQL, no se ha instalado nada, no se ha activado ningún
> proveedor y no se ha generado ningún gasto. El SQL de §6 es un **borrador sin validar**: antes de darlo por bueno hay
> que pasarlo en un laboratorio local (como hizo Horarios con Postgres y PostgREST) y lo ejecutaría Josué en su fase.
>
> El asistente sigue siendo **una de las últimas grandes fases** de JosStyle (§13). Nada de esto es trabajo inmediato.

Leyenda: **✅ verificado** en el código o la documentación citados · **🔎 hipótesis o propuesta** nuestra ·
**📣 declarado** por terceros · **❓ sin verificar**.

**Código contrastado:**
- `origin/main` en `13b5056`.
- `origin/claude/horarios-fase4-constructor` en `0e74b7c`: «Horarios: el Asistente entiende la intención…», C-112,
  v3.173.0. Esta rama **no está integrada en `main`** (33 commits por delante).

---

## Índice

0. Registro de cambios de la versión 2 (R0)
1. Decisiones aprobadas (sin cambios)
2. Lo que ya existe y cómo se reutiliza (la regla principal)
3. Principios que se conservan
4. Arquitectura revisada
5. Comprensión del lenguaje en Pro: la base común
6. Memoria (borrador de tablas y RPC)
7. Herramientas, acciones y escrituras protegidas
8. Datos protegidos: Relación, Diario, Imagen personal y lo privado para la IA
9. Premium: modelo, presupuesto y contador de gasto
10. La IA que ya existe: los paneles y `/api/ask-ai`
11. Costes y privacidad
12. Batería de pruebas independiente
13. Fases R0–R10 y calendario
14. Riesgos, limitaciones y garantías reales
15. Decisiones que corresponden al usuario
16. Referencias exactas

---

## 0. Registro de cambios de la versión 2 (R0)

| Punto de la auditoría | Qué decía la versión 1 | Qué dice ahora |
|---|---|---|
| **P1 · Horarios** | Diseñada sobre `main`: ignoraba el sistema de comprensión, plan, contexto, borrador y Deshacer de la rama de Horarios | §2 y §5: **la base común de Pro es lo que ya existe** (`asistenteLenguaje`, `asistenteNombres`, `fechasConversacion`, el contexto de `motorConversacion` y la sesión de `asistenteHorario`), con la lista exacta de lo reutilizable, lo que hay que adaptar y lo que falta. Ningún sistema paralelo |
| **P2 · Escrituras protegidas** | Un diario propio (`asistente_acciones`) y escrituras «llamando a la función de la pantalla» | §7.3: `horarioTop` **solo** por `escritorOperaciones.js` (DEP-35); horario + Estudios + papelera, por la operación protegida (`guardarOperacionProtegida`, `operaciones_protegidas`). Las propuestas sin confirmar **en memoria** (C-84) por defecto. **No hay una tabla de diario**: el asistente guarda referencias (`op_id`, id del elemento), no un segundo registro |
| **P3 · `app_data`** | Hallazgo: sin `WITH CHECK`, un `UPDATE` podría pasar una fila a otro usuario, y pedía SQL para arreglarlo | **Retirado: era falso.** Si una política de `UPDATE` solo tiene `USING`, PostgreSQL usa esa misma expresión como comprobación de la fila nueva (documentación de `CREATE POLICY`, §16). Se retira también la petición de SQL. En las tablas nuevas se mantiene `WITH CHECK` explícito como buena práctica |
| **P4 · Atomicidad** | Prometía, sin decirlo, que acción y diario iban juntos | §7.5: lo que se garantiza y lo que no. Sin promesas de atomicidad entre peticiones; recuperación ante fallos a medias; dos aparatos y reintentos |
| **P5 · Sustituir recuerdos** | Dos escrituras (cerrar el viejo, crear el nuevo) chocaban con el índice único | §6.4: RPC transaccionales para sustituir, olvidar uno y olvidar todo |
| **P6 · Caducidades** | Hablaba de borrados «a los 30 días» sin mecanismo | §6.6: filtro al leer, limpieza al abrir la aplicación y comparación de `pg_cron` con Vercel Cron. Ninguna tarea automática se da por existente: **hoy no hay ninguna** (ni en `vercel.json` ni en el SQL) |
| **P7 · Relación** | Solo `privado_ia` | §8: Relación hereda PIN, exclusión de exportaciones y aislamiento de contexto, también en la memoria |
| **P8 · Imagen personal** | «Lectura en Pro, confirmar» | §8: **fuera del asistente**, sin lectura ni escritura. Su congelación no cambia |
| **P9 · Presupuesto** | «Tope guardado en el servidor», sin decir dónde | §9.3: alternativas comparadas; la recomendada no usa clave de servicio ni otra base de datos. Decisión del usuario |
| **P10 · Inyección** | «La atribución al mensaje actual» como garantía | §7.6: es una **mitigación**. Las **garantías** son la confirmación humana de los parámetros exactos y lo que las herramientas no pueden hacer |
| **P11 · Pruebas** | Corpus solo de Sueño, el mismo para corregir y para medir | §12: batería independiente, escrita y sellada **antes** de tocar el motor, para los seis asistentes, con un conjunto de evaluación separado del de desarrollo |
| **P12 · IA existente** | «Los 12 `AIPanel` no se tocan», sin más | §10: inventario actual (11 paneles + 4 llamadas directas + `/api/ask-ai`) y tres alternativas, sin elegir |
| Mejoras 1–7 | — | Conceptos recalculables (§6.3), `unaccent` en el esquema `extensions` (§6.2), límites del borrado real (§6.7), propuestas en memoria (§7.4), calendario (§13), puerto de acciones (§7.2) y ningún segundo diario (§7.3) |
| Fases | F0–F9 | R0–R10, en el orden de Entorno 1 (§13) |

### 0.1 Segunda pasada con el informe completo de Entorno 1 (versión 2.1)

Cada afirmación del informe, contrastada con el código de las dos ramas citadas arriba:

| Observación del informe | Comprobación | Estado y dónde |
|---|---|---|
| P1: el Asistente de Horarios, «unos ocho archivos y unas 4000 líneas» | ✅ Seis librerías del asistente suman 4274 líneas (`asistenteComprension` 549, `asistenteEntender` 673, `asistenteLenguaje` 416, `asistenteNombres` 215, `asistentePlan` 976, `asistenteHorario` 1445), más `AsistenteHorarioView.jsx` (321) y `organizarHorario.js` (157) | Resuelto (§2, §5) |
| P2: DEP-35, C-84, `guardarOperacionProtegida`, registro en `horarios-protegido.sql` | ✅ | Resuelto (§7.3) |
| P3: el falso hallazgo de `app_data` | ✅ Documentación de PostgreSQL | **Retirado** (§0); no queda ninguna petición de SQL sobre `app_data` en la versión vigente |
| P4: acción y diario no atómicos | ✅ (eran dos peticiones en la v1) | Resuelto (§7.5) |
| P5: RPC para sustituir | ✅ | Resuelto (§6.4) |
| P6: caducidades sin ejecutor | ✅ No hay `crons` en `vercel.json` ni `pg_cron` en el SQL | Resuelto (§6.6) |
| P6: «`actualizado_en` no tiene trigger, así que nunca cambia» | ✅ Cierto en la v1 y en la v2 (solo lo ponía la RPC de sustituir) | **Resuelto en la 2.1**: *trigger* `asistente_tocar_actualizado` (§6.2) |
| P7: ámbito protegido para Relación | ✅ | Resuelto (§8, columna `proteccion`) |
| P8: Imagen personal fuera | ✅ | Resuelto (§8). Si algún día se autoriza, el ámbito sería `proteccion = 'imagen_personal'` |
| P9: el contador «exige la clave de servicio o una base aparte» | 🔎 **No comprobado del todo, y discrepo en parte**. Una función `security definer` con `search_path` fijado, ejecutable solo por `authenticated`, y una tabla sin políticas de escritura permiten que el contador **solo suba**, sin clave de servicio. Hay que **validarlo en el laboratorio** antes de darlo por bueno | Alternativa documentada para que decida el usuario (§9.3); la opción de Entorno 1 (clave de servicio o base aparte) sigue en la tabla |
| P10: la atribución no es una garantía | ✅ | Resuelto (§7.6, redacción afinada en la 2.1) |
| P11: batería independiente para los seis asistentes | ✅ Los 13 escenarios eran de Sueño | Resuelto en diseño (§12); se construye en R1 |
| P12 y mejora 9: «los 12 `AIPanel`» | ⚠️ **En el código hay 11 usos** de `<AIPanel` en `main` y en la rama de Horarios (lista en §10); el duodécimo, el de Sueño, pasó a abrir el asistente en la v3.161.3 | Documentado con las tres alternativas (§10); **la diferencia de recuento queda pendiente** de que Entorno 1 diga qué cuenta como el duodécimo |
| Menores: conceptos recalculables, `unaccent` en `extensions`, límites del borrado real, propuestas en memoria, tono del calendario, puerto de acciones | ✅ | Resueltos (§6.3, §6.2, §6.7, §7.4, §13, §7.2) |
| Mejora 4: RPC también para pasar una acción de «propuesta» a «confirmada» | ✅ | Solo hace falta **si** se decide guardar las propuestas (decisión 5); la transición condicional queda descrita en §6.4 |
| Mejora 2: «el diario guarda una referencia a la operación protegida» | ✅ | Resuelto (§7.3); dónde vive esa referencia si no se guardan las conversaciones pasa a ser parte de la decisión 4 |
| Decisión 1 del informe: el Asistente de Horarios como base de Pro | — | **Añadida como decisión 12** (§15): es una recomendación de Entorno 1 y Entorno 3, no una decisión tomada |
| C-105 a C-112 | ✅ C-105–C-108 y C-112 existen; ❓ **C-109–C-111 no aparecen** en la rama | Pendiente de que Entorno 1 indique dónde están (§2.4) |
| R0 incluye «Entorno 1 anota las decisiones en `docs/03`» | — | Pendiente de Entorno 1: Entorno 3 no toca `docs/03` |

---

## 1. Decisiones aprobadas (sin cambios)

DA-09, P-05, P-06, P-07 y P-10 están cerradas y no se vuelven a plantear. El texto completo está en `docs/29` §10, y
en la versión 1 §1. En corto:

- **Pro** sin IA generativa, **Premium** con ella y la IA generativa, exclusiva de Premium.
- **Memoria entre conversaciones** en los dos planes.
- **Acciones reales** siempre con confirmación y a coste cero.
- **Acceso transversal** respetando permisos.
- **Premium** con presupuesto pendiente y ningún gasto autorizado.

🔎 **Cómo se leen junto a lo que ya existía**, como **propuesta** y no como decisión nueva:

- **«Coste cero» (P-05) y la API de pago de Premium (P-10).** Lo gratuito es ejecutar la acción. Interpretar el
  mensaje con un modelo es otra línea de coste, y una acción confirmada nunca depende del modelo.
- **«Actualizar objetivos» (P-05) y la regla 7.** El asistente propone y Josué confirma.
- **P-06 y las protecciones de cada módulo.** Las protecciones se heredan (§8).
- **Imagen personal queda fuera** (P8 de la auditoría), aunque P-06 diga «todas las secciones». Ampliarlo es una
  decisión del usuario.

---

## 2. Lo que ya existe y cómo se reutiliza

### 2.1 Los seis asistentes de hoy (✅)

| Asistente | Dónde | Motor | Qué hace | Escribe |
|---|---|---|---|---|
| Sueño, Fitness, Nutrición, Estudios, Productividad | `main` (`src/lib/asistente<Modulo>.js`, registrados en `asistentesModulos.js` → `ASISTENTES`) | `motorConversacion.js` (`responderMensaje`, `entender`, contexto, aclaraciones) + `fechasConversacion.js` | **Consultas** sobre su módulo, con la lista blanca `datosParaAsistente` | **No** |
| **Horario** | Rama `claude/horarios-fase4-constructor`: `asistenteHorario.js` + `AsistenteHorarioView.jsx`, dentro del borrador (`BorradorHorarioView.jsx`) | Su propia cadena: `asistenteComprension` → `asistenteEntender` → `asistentePlan` → `dialogoAsistente` | **Órdenes** (añadir, quitar, mover, renombrar, sustituir, duración, profesor, aula…) y consultas sobre un horario | **Propone** cambios sobre el **borrador**. «Añadir al borrador» los aplica en un paso (un Deshacer lo quita todo). Se guarda con «Revisar y guardar», que pasa por el escritor protegido |

El asistente de Horario **no** está en `ASISTENTES`, y `asistentesModulos.js` y `motorConversacion.js` son iguales en
las dos ramas ✅. Hoy hay **dos motores de comprensión deterministas que no comparten código**.

### 2.2 Inventario de piezas y su reutilización

| Pieza (rama) | Qué resuelve (✅) | Reutilizable para la base común | Adaptación necesaria (🔎) |
|---|---|---|---|
| `asistenteLenguaje.js` (Horarios) | `normalizarTexto` **alineado carácter a carácter** (recorta el original sin perder tildes), `limpiarDictado` (dictado del iPhone, muletillas, «el martes, no, el jueves»), `separarOrdenes` (varias órdenes en un mensaje), días con **papel** (origen, destino, excepto), horas en todas sus formas, `resolverHora` con contexto (C-104), duraciones y desplazamientos | **Sí: es la mejor capa de lenguaje del proyecto** | Importa `DIAS_SEMANA` y `normalizarHora` de `horario.js` (se queda como dependencia de dominio). **No sabe de fechas relativas** («ayer», «anoche», «el finde», «hace 3 días»): eso está en `fechasConversacion.js`. `RE_VERBO_ORDEN` y `separarOrdenes` dependen de verbos de horario: hay que darles la lista de verbos de cada dominio |
| `asistenteNombres.js` (Horarios) | Reconocer una entidad de un catálogo con erratas, fonética castellana, siglas, números que distinguen («Matemáticas 1» ≠ «2»), «la exacta gana a la que la contiene» y **preguntar ante dos parecidas** (C-108) | **Sí**, para cualquier catálogo: ejercicios, asignaturas, tareas, objetivos, hábitos | `ABREVIATURAS` y `NO_NOMBRE` son de instituto: hay que pasarlas por dominio. Sustituiría a `resolverEntidad` de `motorConversacion` (más simple), **sin cambiar lo que responden los cinco asistentes** |
| `fechasConversacion.js` (`main`) | `interpretarFechas` (relativas, rangos, «el martes pasado»), etiquetas de días y rangos, en hora local | **Sí** | Es donde falta la tolerancia a erratas de las palabras de fecha (los 5 fallos silenciosos de `docs/29` §4.3) |
| `motorConversacion.js` (`main`) | Normalizador de consulta, léxico de conceptos con erratas (`indiceBusqueda`), puntuación de intenciones, varias preguntas, **contexto** (6 turnos o 30 min, herencia de periodo y entidad), aclaraciones con botones y `origen`, límites honestos | **Sí**, como **motor de consultas** de la base común | Que use la capa de lenguaje y nombres de arriba. Su contexto y el de Horarios se tienen que unificar (fila siguiente) |
| Sesión de `asistenteHorario.js` (Horarios) | `sesionVacia` (intención, pendiente, propuesta, cola de órdenes, preguntas), **memoria de la conversación** por borrador con caducidad (`TURNOS_MEMORIA = 20`), `nombrePendiente`, `foco`, `otras` («no, la otra»), `renombres` y alias confirmados en la conversación (C-105, C-107) | **El modelo de memoria inmediata más completo** | Es por borrador y de dominio. Lo común son la caducidad por turnos, el foco, «la otra» y los alias de la conversación. Los renombres y la identidad de las clases se quedan en Horarios |
| `asistenteComprension.js` (Horarios) | Verbos por **lema** (todas sus formas y con pronombres), cláusulas sin verbo, papeles, **decisión del marco** con el horario delante, reescritura a una orden canónica o pregunta (C-112) | **El patrón** (léxico → cláusulas → papeles → marco → orden canónica) | `MARCOS` y `LEMAS` son de horario. Hay que generalizarlo: cada dominio declara sus marcos y lemas; el mecanismo de conjugación (`TERMINACIONES`, `IRREGULARES`) es común |
| `asistenteEntender.js` (Horarios) | Orden estructurada (acción, objetivo, destino, datos), cantidades («todas», «la», «lo que haya»), excepciones, anáforas, posición | En parte: `cantidadesEnTexto` y el tratamiento de anáforas y excepciones | `ACCIONES` y `REGLAS` son de horario y **se quedan en Horarios** |
| `asistentePlan.js` (Horarios) | Selector de clases, preguntas con botones que distinguen homónimos (`botonesDeClases`), alcance, horas sin marca resueltas con el horario | **El patrón** de pregunta con botones que distinguen homónimos | El selector y el plan son de horario y se quedan |
| Borrador, propuesta y Deshacer (Horarios) | `pasarPropuesta` revisa cada línea (ok / coincide / no_vale); «Añadir al borrador» en **un** paso; Deshacer del borrador (`LIMITE_PASOS_BORRADOR`); «Revisar y guardar» → `guardarHorario` → escritor | **El modelo de confirmación** que se generaliza (§7.4) | Fuera de Horarios no hay borrador: la «propuesta» es la tarjeta de confirmación (§7) |
| `escritorOperaciones.js` + `operacionesProtegidas.js` (Horarios) | Operación protegida entera o nada (`protegido_aplicar`), mismo `opId` en cada reintento, respuesta perdida que se pregunta (`protegido_estado`), conflictos apartados en el servidor, solo lectura sin protocolo, nada pendiente en el aparato (C-84) | **Es la vía obligatoria** para `horarioTop` y para horario + `estudios` + `papelera` (DEP-35) | Ninguna: el asistente la **usa**, no la reproduce |

**Duplicados que conviene unificar en R2** (🔎, sin cambiar comportamiento):
- Dos distancias de edición: `distancia` en `asistenteNombres` y `distanciaErratas` en `indiceBusqueda`.
- Dos normalizadores: `normalizarTexto` alineado y `normalizar` de `indiceBusqueda`.
- Dos listas de días: `DIAS_SEMANA` de `horario.js` y `DIAS_SEMANA_CONVERSACION`.

### 2.3 Lo que falta (no existe en ninguna rama, ✅ buscado)

- Un registro común de **herramientas** con su tipo (lectura o escritura) y sus permisos.
- Una **política de acceso** transversal.
- Un **puerto de acciones** para llegar a las funciones de `App.jsx` desde un núcleo puro.
- **Memoria persistente** entre conversaciones.
- Un asistente **general** que cruce módulos.
- Una **tarjeta de confirmación** común fuera del borrador de Horarios.

### 2.4 Lo protegido: C-105 a C-112

- En la rama contrastada **existen C-105, C-106, C-107, C-108 y C-112** (`docs/03` líneas 2755–2837; `docs/25` y
  `docs/26`). **C-109, C-110 y C-111 no aparecen** en ningún archivo de la rama ✅ (búsqueda en `docs/`, `src/` y
  `CLAUDE.md`).
- Se protege **el rango entero**: si existen en otro sitio, Entorno 1 tendrá que indicar dónde.
- **Regla para cualquier fase futura:**
  - las suites que las vigilan quedan en verde **sin modificarse**: `test-asistente-identidad`, `-fiabilidad`,
    `-comprension`, `-entendimiento` y `-horario`;
  - extraer una pieza común no puede cambiar ni una respuesta del asistente de Horario;
  - si una comprobación tiene que cambiar, se da la vuelta con su motivo, nunca se borra (regla 6 de «Cambio mínimo»).

---

## 3. Principios que se conservan

1. Un núcleo común y dos cerebros, Pro y Premium. Se comparten herramientas, permisos, memoria, confirmación y
   registro.
2. Pro no usa IA generativa (DA-09). Premium solo con autorización y dentro de un presupuesto aprobado.
3. JosStyle calcula los datos: el modelo nunca inventa una cifra.
4. El modelo propone planes, y la aplicación valida y ejecuta.
5. Ninguna escritura sin confirmación real del usuario: un toque en la aplicación, nunca un texto del modelo.
6. Las acciones confirmadas son gratuitas e independientes del modelo.
7. Premium vuelve a Pro si falla o se agota el presupuesto.
8. Sin dependencias innecesarias.
9. Los datos siguen bajo las políticas de privacidad y aislamiento existentes.
10. **Nuevo en la v2: no se duplica lo que ya existe**, ni la comprensión, ni el contexto, ni el registro de
    operaciones, ni el camino de escritura.

---

## 4. Arquitectura revisada

```mermaid
flowchart TB
  subgraph UI["Interfaz"]
    CHAT["Chat del asistente<br/>(hoja de los 5 asistentes de main + vista del Asistente de Horario)"]
    TARJ["Confirmación común<br/>tarjeta (fuera de Horarios) · propuesta línea a línea + borrador (Horarios)"]
  end
  subgraph PRO["Motor Pro (navegador, sin IA)"]
    LEN["Lenguaje común<br/>asistenteLenguaje + fechasConversacion"]
    NOM["Nombres<br/>asistenteNombres"]
    CTX["Contexto de conversación<br/>motorConversacion + sesión de asistenteHorario (unificados)"]
    DOM["Dominios<br/>consultas: asistente&lt;Modulo&gt; · órdenes de horario: Comprensión→Entender→Plan"]
  end
  PREM["Motor Premium<br/>(cuando se autorice) modelo vía pasarela en Vercel"]
  subgraph NUC["Núcleo común (propuesto)"]
    REG["Registro de herramientas<br/>lectura | escritura · esquema · permisos"]
    POL["Política de acceso<br/>sesión · PIN · exclusiones · privado-IA"]
    PUERTO["Puerto de acciones<br/>lo inyecta App.jsx"]
    MEM["Memoria persistente<br/>recuerdos (RPC)"]
  end
  CHAT --> PRO
  CHAT --> PREM
  LEN --> DOM
  NOM --> DOM
  CTX --> DOM
  DOM -- "plan" --> REG
  PREM -- "plan (tool calls)" --> REG
  REG --> POL
  POL -- lectura --> DATOS[("Estado de App.jsx<br/>(ya cargado)")]
  POL -- escritura --> TARJ
  TARJ -- "toque" --> PUERTO
  PUERTO -- "horario, horario+estudios+papelera" --> ESC["escritorOperaciones<br/>(DEP-35, operaciones_protegidas)"]
  PUERTO -- "Fitness" --> FIT["guardarFitness<br/>(guardia de versión / solo lectura)"]
  PUERTO -- "resto" --> SAVE["funciones de App.jsx → saveData"]
  MEM --> TABLAS[("asistente_recuerdos ...<br/>(RLS)")]
```

**El plan** (contrato entre motor y núcleo) se conserva de la versión 1:

```js
{ consultas, propuestas, memoria, aclaracion, origen }
```

En Pro **no se inventa**: es lo que ya devuelven las dos familias de motor, con otro nombre:
- las capacidades de `entender()` son consultas;
- los `{ cambios }` de `planificarOrden` son propuestas;
- `{ pregunta }` es una aclaración.

---

## 5. Comprensión del lenguaje en Pro: la base común

### 5.1 Propuesta (🔎)

1. **Capa de lenguaje común** = `asistenteLenguaje` + `fechasConversacion`, con los verbos y las palabras de cada
   dominio pasadas como parámetro. Es el mismo código para los seis asistentes.
2. **Nombres comunes** = `asistenteNombres`, con abreviaturas por dominio. Los cinco asistentes de `main` la adoptan
   para sus entidades (ejercicios, asignaturas, hábitos…) y ganan el «pregunta ante dos parecidas» de C-108.
3. **Patrón de comprensión** de C-112 (lema → marco → orden canónica) como mecanismo común. Cada dominio que **ordene**
   cosas declara sus marcos: Productividad (crear, completar o mover una tarea), Fitness (registrar un entrenamiento),
   Objetivos (actualizar). Los de horario se quedan como están.
4. **Contexto unificado.** De `motorConversacion` (consultas): herencia de periodo y entidad y caducidad por tiempo. De
   la sesión de Horarios (órdenes): `foco`, `otras`, alias confirmados y caducidad por turnos. Una sola estructura con
   las dos caducidades.
5. **Lo que pide el corpus de `docs/29`**, encima de esa base:
   - erratas en las palabras de fecha («aller», «anoxe»: la distancia de `asistenteNombres` aplicada al léxico de
     fechas);
   - un token con forma de fecha que no se entiende se pregunta;
   - lo dicho en el mensaje gana a lo heredado;
   - índice de turnos («lo primero que te pregunté»);
   - aviso de contexto caducado;
   - ráfagas.

### 5.2 Riesgos de reutilizar (no todo sirve sin cambios)

- **Dependencias de Horarios.** `asistenteLenguaje` importa `horario.js`. Mover la capa a un sitio común no puede
  arrastrar el resto de Horarios a los otros asistentes.
- **Integración previa.** La rama de Horarios no está en `main`: **R2 depende de integrarla antes** (decisión y trabajo
  de Entorno 1).
- **Privacidad de los chatbots.** `test-asistentes-chat` prohíbe en el chat imports que arrastren `ai.js`, `ui.jsx` o
  `supabase.js`. La capa común tiene que seguir siendo una hoja sin red, y las piezas de Horarios lo son
  («Puro, local, sin IA»), pero hay que comprobarlo con esa prueba.
- **Cambios de respuesta.** Unificar `resolverEntidad` o los normalizadores puede cambiar respuestas de los cinco
  asistentes: la batería de R1 lo tiene que detectar antes.

---

## 6. Memoria (borrador de tablas y RPC)

### 6.1 Clases de memoria

| Clase | Dónde vive | Persiste |
|---|---|---|
| Inmediata (contexto, foco, «la otra», índice de turnos) | Memoria del navegador (§5.1, punto 4) | No |
| Propuestas sin confirmar | **Memoria del navegador** (C-84, §7.4) | No, por defecto (decisión del usuario) |
| Preferencias, decisiones, hechos, datos personales sin módulo, información temporal | `asistente_recuerdos` | Sí |
| Datos que ya tienen módulo (peso, lesiones, objetivos, tareas) | **Su módulo**: el asistente propone guardarlos allí, nunca los copia | — |
| Información sustituida o contradictoria | La misma fila, `estado = 'sustituido'` y `sustituido_por` | Sí (como historia) |
| Conversaciones y mensajes | `asistente_conversaciones`, `asistente_mensajes`, **solo si el usuario decide guardarlas** (§15) | Según la retención |
| Historial de acciones | **No es una tabla nueva**: referencias dentro de `asistente_mensajes.estructura` (§7.3) y, para Horarios, `operaciones_protegidas`, que ya existe | — |

Guardar todo el historial **no** es tener buena memoria. La memoria útil son los recuerdos con su estado y su
certeza. El historial es una fuente de búsqueda opcional.

### 6.2 Borrador de tablas (🔎, sin validar)

⚠️ **Antes de dar este SQL por bueno** hay que comprobar dos cosas en un laboratorio local:
1. **`unaccent` en Supabase.** Supabase instala las extensiones en el esquema `extensions` 📣, así que el diccionario se
   nombra cualificado (`extensions.unaccent`).
2. **La configuración de búsqueda en una columna generada.** Una configuración que lo use tiene que ser aceptable en
   una columna generada, porque exige expresiones inmutables.

El precedente es el laboratorio de Horarios (`test-protegido-postgrest.mjs`). **No se ha ejecutado en ningún entorno.**

```sql
create extension if not exists unaccent with schema extensions;
create extension if not exists pg_trgm  with schema extensions;

create text search configuration public.es_sin_tildes ( copy = pg_catalog.spanish );
alter text search configuration public.es_sin_tildes
  alter mapping for hword, hword_part, word with extensions.unaccent, spanish_stem;

create table public.asistente_recuerdos (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users(id) on delete cascade,
  tipo            text not null check (tipo in ('preferencia','decision','dato','hecho','temporal')),
  ambito          text not null default 'general',
  proteccion      text not null default 'ninguna'
                  check (proteccion in ('ninguna','relacion','diario','privado_ia')),   -- §8
  clave           text not null,
  valor           jsonb,
  texto           text not null check (char_length(texto) <= 500),
  conceptos       text[] not null default '{}',
  version_lexico  int  not null default 1,          -- §6.3: recalculables
  estado          text not null default 'vigente'
                  check (estado in ('vigente','sustituido','retirado')),
  certeza         text not null default 'confirmado'
                  check (certeza in ('confirmado','declarado','inferido')),
  origen          jsonb not null default '{}',      -- { conversacion_id?, motor, modulo }
  valido_desde    date,
  caduca_en       timestamptz,
  sustituido_por  uuid references public.asistente_recuerdos(id) on delete set null,
  creado_en       timestamptz not null default now(),
  actualizado_en  timestamptz not null default now(),
  busqueda        tsvector generated always as (to_tsvector('public.es_sin_tildes', texto)) stored
);
create unique index recuerdos_vigente_unico on public.asistente_recuerdos (user_id, clave) where estado = 'vigente';
create index recuerdos_ambito    on public.asistente_recuerdos (user_id, ambito, estado);
create index recuerdos_busqueda  on public.asistente_recuerdos using gin (busqueda);
create index recuerdos_conceptos on public.asistente_recuerdos using gin (conceptos);
create index recuerdos_trigramas on public.asistente_recuerdos using gin (texto extensions.gin_trgm_ops);

-- Solo si el usuario decide guardar conversaciones (§15):
create table public.asistente_conversaciones (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  motor text not null check (motor in ('pro','premium')),
  modulo text, proteccion text not null default 'ninguna'
    check (proteccion in ('ninguna','relacion','diario')),
  resumen text check (char_length(resumen) <= 2000),
  resumen_origen text check (resumen_origen in ('plantilla','modelo')),
  conceptos text[] not null default '{}',
  empezada_en timestamptz not null default now(),
  ultima_en timestamptz not null default now(),
  unique (id, user_id)
);
create table public.asistente_mensajes (
  id uuid primary key default gen_random_uuid(),
  conversacion_id uuid not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  rol text not null check (rol in ('usuario','asistente')),
  texto text not null check (char_length(texto) <= 2000),
  estructura jsonb not null default '{}',   -- capacidades, periodo, entidades y REFERENCIAS de acciones (§7.3)
  conceptos text[] not null default '{}',
  creado_en timestamptz not null default now(),
  busqueda tsvector generated always as (to_tsvector('public.es_sin_tildes', texto)) stored,
  foreign key (conversacion_id, user_id) references public.asistente_conversaciones (id, user_id) on delete cascade
);
-- (índices de mensajes y conversaciones como en la v1)

-- `actualizado_en` cambia en CADA actualización, la haga quien la haga (P6 del informe: en la v1 nunca cambiaba).
create function public.asistente_tocar_actualizado() returns trigger
language plpgsql set search_path = '' as $$
begin new.actualizado_en := now(); return new; end $$;
create trigger asistente_recuerdos_actualizado before update on public.asistente_recuerdos
  for each row execute function public.asistente_tocar_actualizado();

-- RLS en las tres tablas, con WITH CHECK explícito en UPDATE (buena práctica; ver P3 en §0):
alter table public.asistente_recuerdos enable row level security;
create policy "recuerdos: ver"     on public.asistente_recuerdos for select using (auth.uid() = user_id);
create policy "recuerdos: crear"   on public.asistente_recuerdos for insert with check (auth.uid() = user_id);
create policy "recuerdos: cambiar" on public.asistente_recuerdos for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "recuerdos: borrar"  on public.asistente_recuerdos for delete using (auth.uid() = user_id);
-- … igual para asistente_conversaciones y asistente_mensajes.
```

Cambios frente a la v1:
- **Sin `asistente_acciones`** (P2 y mejora 7).
- **Sin estado `propuesto`**: las propuestas viven en memoria (§7.4).
- Columna **`proteccion`** (P7).
- Columna **`version_lexico`** (mejora 1).
- `unaccent` y `pg_trgm` **cualificados** en `extensions`.

### 6.3 Conceptos recalculables (mejora 1)

`conceptos` los genera el léxico del motor Pro. Cuando cambie el léxico, sube `VERSION_LEXICO`. Al abrir el asistente,
el cliente recalcula los recuerdos y resúmenes con una versión anterior: por lotes, con la sesión del usuario y RLS,
sin tarea programada.

La búsqueda por texto completo y por trigramas **no depende del léxico**: mientras se recalcula, la recuperación sigue
funcionando.

### 6.4 RPC transaccionales (P5)

Funciones con **`security invoker`** (se ejecutan con los permisos del usuario, así que RLS sigue aplicando). Sin clave
de servicio. Cada una es **una transacción**.

```sql
-- Sustituir: cierra el vigente y crea el nuevo en una sola transacción. El orden (primero cerrar, luego insertar)
-- evita el choque con el índice único parcial; el FOR UPDATE serializa dos sustituciones simultáneas de la misma clave.
create function public.asistente_recuerdo_sustituir(p_clave text, p_nuevo jsonb)
returns uuid language plpgsql security invoker as $$
declare v_viejo uuid; v_nuevo uuid;
begin
  if auth.uid() is null then raise exception 'sin_sesion'; end if;
  select id into v_viejo from public.asistente_recuerdos
   where user_id = auth.uid() and clave = p_clave and estado = 'vigente' for update;
  if v_viejo is not null then
    update public.asistente_recuerdos set estado = 'sustituido', actualizado_en = now() where id = v_viejo;
  end if;
  insert into public.asistente_recuerdos (user_id, clave, tipo, ambito, proteccion, valor, texto, conceptos,
                                          version_lexico, certeza, origen, valido_desde, caduca_en)
  values (auth.uid(), p_clave, p_nuevo->>'tipo', coalesce(p_nuevo->>'ambito','general'),
          coalesce(p_nuevo->>'proteccion','ninguna'), p_nuevo->'valor', p_nuevo->>'texto',
          coalesce(array(select jsonb_array_elements_text(p_nuevo->'conceptos')), '{}'),
          coalesce((p_nuevo->>'version_lexico')::int, 1), coalesce(p_nuevo->>'certeza','confirmado'),
          coalesce(p_nuevo->'origen','{}'), (p_nuevo->>'valido_desde')::date, (p_nuevo->>'caduca_en')::timestamptz)
  returning id into v_nuevo;
  if v_viejo is not null then
    update public.asistente_recuerdos set sustituido_por = v_nuevo where id = v_viejo;
  end if;
  return v_nuevo;
end $$;

-- Olvidar uno (retirar; el borrado físico es otra llamada), y olvidar TODO en una transacción.
create function public.asistente_olvidar_todo() returns void language plpgsql security invoker as $$
begin
  if auth.uid() is null then raise exception 'sin_sesion'; end if;
  delete from public.asistente_mensajes       where user_id = auth.uid();
  delete from public.asistente_conversaciones where user_id = auth.uid();
  delete from public.asistente_recuerdos      where user_id = auth.uid();
end $$;
```

- **Confirmar acciones**: con las propuestas en memoria (§7.4) **no hace falta una RPC**. La confirmación ocurre en el
  cliente, y la escritura usa la vía de cada módulo.
- Si el usuario decidiera persistir las propuestas, haría falta una RPC `confirmar` con transición condicional
  (`update … where estado = 'propuesta'`). Queda descrita como alternativa, no recomendada.
- ❓ **Sin validar**: los tipos, la validación de `p_nuevo`, los permisos de ejecución (`revoke … from anon`) y el
  comportamiento con PostgREST. Se prueba en el laboratorio local antes de proponerla a Josué.

### 6.5 Recuperación

- **Pro**: ranuras de las capacidades que contestan, recuerdos temporales vigentes y, si el mensaje mira al pasado,
  conceptos + texto completo + trigramas. Sin incrustaciones de entrada (decisión 10, §15).
- **Premium**: lo mismo y, si se autoriza, incrustaciones (pgvector).
- **Al citar**: con su fecha y su origen; lo `inferido` siempre como pregunta.
- **Filtros obligatorios** al recuperar:
  - `estado = 'vigente'`;
  - `caduca_en` nulo o futuro;
  - y la **protección** (§8): no se recupera un recuerdo de Relación fuera de Relación desbloqueada, por ejemplo.

### 6.6 Caducidades y limpieza (P6)

| Qué caduca | Cómo se aplica | Mecanismo de ejecución que existe hoy |
|---|---|---|
| Recuerdos temporales (`caduca_en`) | **Al leer**: el filtro los deja fuera; no hace falta borrar para que dejen de usarse | Ninguno necesario |
| Propuestas sin confirmar | **En memoria**, con un temporizador de la sesión (30 min); desaparecen al cerrar | Ninguno necesario |
| Mensajes (si se guardan) | **Al leer** (fuera de la ventana de retención) + **limpieza al abrir la aplicación**: el cliente borra sus filas caducadas con su sesión y RLS | Ninguno: se construiría en su fase |
| Borrado físico de los retirados | La misma limpieza al abrir | Ídem |

✅ Hoy **no hay ninguna tarea programada** en JosStyle: ni `crons` en `vercel.json`, ni `pg_cron` en el SQL. Por eso
no se describe ninguna como existente.

| Alternativa programada | Coste | Seguridad | Mantenimiento | Encaje |
|---|---|---|---|---|
| **Limpieza al abrir la aplicación** (recomendada 🔎) | Cero | La del usuario (RLS); sin claves nuevas | Mínimo | Lo caducado ya no se usa gracias al filtro; borrar más tarde solo retrasa el borrado físico |
| **`pg_cron`** (Supabase Cron) | 📣 Incluido en los planes, según terceros; verificar en la documentación de precios | Corre dentro de la base. Una función que borre de todos los usuarios necesita privilegios de la base, no una clave del cliente | Activar la extensión (SQL del usuario); la tabla `cron.job_run_details` crece; 📣 un proyecto gratuito en pausa deja de ejecutarlo | Solo si el usuario quiere borrado físico garantizado sin abrir la app |
| **Vercel Cron** | 📣 Plan Hobby: tareas como mucho una vez al día (la documentación de Schedules lo contradice) | Para borrar filas de todos los usuarios necesitaría la **clave de servicio** de Supabase en Vercel, que §9 evita, o una RPC protegida con un secreto compartido | Otra pieza que vigilar | No recomendada |

### 6.7 Límites del borrado real (mejora 3)

- «Borrar» elimina la fila de la base de datos y deja de recuperarse al instante.
- **No la elimina al instante de las copias de seguridad de Supabase**: sigue en ellas hasta que caducan según el plan
  📣 (verificar la retención del plan de Josué).
- En **Premium**, lo que ya se envió a un proveedor sigue sus condiciones: 📣 algunos retienen hasta unos 30 días para
  vigilar abusos, salvo con retención cero.
- La pantalla de recuerdos lo tiene que decir con esas palabras, sin prometer un borrado absoluto.

---

## 7. Herramientas, acciones y escrituras protegidas

### 7.1 Registro de herramientas

Una herramienta es una línea en un registro:
- `id` y `version`;
- `tipo`: lectura o escritura;
- `modulo`;
- `parametros` como JSON Schema, **un solo esquema** para el validador de Pro y para Premium;
- `validar`, con las reglas de dominio que ya existen (`fechaValida`, `horaValida`, normalizadores);
- `describir`;
- `via`: la vía de escritura (§7.3);
- `deshacer`.

Las **lecturas** son las capacidades actuales (`asistente<Modulo>.js`) y las consultas de `asistentePlan`
(`responderConsultaNueva`), con la misma función que su pantalla.

### 7.2 El puerto de acciones (mejora 6)

El núcleo es **puro** (sin imports de `App.jsx`, de `ui.jsx` ni de Supabase) y **no da por hecho** que las funciones
de `App.jsx` estén disponibles desde cualquier módulo. ✅ Hoy viven dentro del componente `App`: `addTarea`,
`guardarHorario`, `guardarOperacionProtegida`, `guardarFitness`… `App.jsx` las **inyecta** al abrir el asistente:

```js
const puerto = crearPuertoDeAcciones({
  'tareas.crear':          { via: 'saveData',  ejecutar: (args) => addTarea(...) },
  'horario.editar':        { via: 'protegida', ejecutar: (op)   => guardarOperacionProtegida({ tipo: 'editar_horario', ...op }) },
  'fitness.registrar':     { via: 'fitness',   ejecutar: (s)    => guardarFitness(...) },
  // una herramienta sin entrada en el puerto NO existe para el asistente («no puedo hacerlo desde aquí»)
});
```

Es el mismo patrón que `datosParaAsistente`: lo que no se inyecta, no existe.

### 7.3 Vías de escritura (P2)

| Datos | Vía obligatoria | Qué registra quién |
|---|---|---|
| `horarioTop` | **Solo** `escritorOperaciones.js` (`guardarHorario` / `guardarOperacionProtegida`), DEP-35. `saveData` y su cola rechazan la clave ✅ | El servidor guarda la operación en `operaciones_protegidas` (`op_id`, `huella`, `tipo`, `resultado`) ✅. El asistente guarda **solo la referencia** `op_id` |
| Horario + `estudios` + `papelera` (borrar una asignatura que está en el horario, Deshacer de esas operaciones) | La **operación protegida** correspondiente (`tipo: 'borrar_asignatura'`, `'deshacer'`; `CLAVES_POR_ELEMENTOS`) ✅ | Ídem |
| `horarioBorradores` | No se escribe desde el asistente. 📌 En la rama contrastada **no tiene escritor**: solo contrato de sello (DEP-33) | — |
| Cambios del horario pedidos desde fuera de Horarios (asistente general) | **Se abren en el Asistente y el borrador de Horarios** para revisar línea a línea y guardar como siempre. No se crea un camino paralelo hacia el escritor | — |
| Fitness | `guardarFitness` (respeta su solo lectura y su guardia de versión) | El elemento creado |
| Resto de módulos | La función de `App.jsx` de esa pantalla → `saveData` (con su cola y `{ ok }`) | El elemento creado |
| Memoria | RPC de §6.4 | La fila del recuerdo |

- **Ningún segundo diario.** Para Horarios, `operaciones_protegidas` ya es el registro. Para el resto, la referencia
  (id del elemento creado o cambiado, tipo y fecha) va en `asistente_mensajes.estructura` **si** se guardan las
  conversaciones; si no, solo en memoria durante la sesión.
- **C-84.** Ninguna propuesta pendiente ni ningún diario local en el aparato. Lo no confirmado vive en memoria, y no
  hay una sincronización paralela.

### 7.4 Confirmación común y propuestas en memoria (mejora 4)

- **Por defecto (🔎, decisión 5 del usuario): solo en memoria.** Una propuesta caduca a los 30 minutos o al cerrar, y
  no sobrevive a una recarga. Es el precedente de C-84 y del borrador de Horarios («la conversación vive en memoria
  mientras el editor está abierto» ✅).
- **La confirmación común es un contrato** con dos formas de pantalla:
  1. **En Horarios, la que ya existe**: propuesta línea a línea con `pasarPropuesta` → «Añadir al borrador» (un
     Deshacer) → «Revisar y guardar» → escritor protegido.
  2. **Fuera de Horarios, una tarjeta**: qué se hará, con los **parámetros exactos**, y Confirmar, Cambiar o Cancelar;
     después, Deshacer si la vía lo permite.
- **Validación antes de enseñar la tarjeta**: el esquema y las reglas de dominio. Un parámetro inválido se pregunta,
  nunca se corrige en silencio.

### 7.5 Atomicidad, fallos a medias, reintentos y dos aparatos (P4)

**Lo que sí se garantiza:**

| Caso | Garantía | Por qué |
|---|---|---|
| Operación de horario (con `estudios` y `papelera`) | **Entera o nada**, idempotente | `protegido_aplicar` en una transacción del servidor, mismo `opId` en cada reintento, `protegido_estado` para una respuesta perdida ✅ |
| Confirmar dos veces la misma propuesta en el mismo aparato | Se ejecuta **una** vez | El identificador de la propuesta (en memoria) pasa a «ejecutándose» antes de llamar a la vía, y el botón queda en `estado="cargando"` (MS F9) |
| Sustituir un recuerdo | Una transacción | RPC de §6.4 |

**Lo que NO se garantiza (y se dice):**

| Caso | Situación real | Mitigación |
|---|---|---|
| Acción de un módulo **sin** operación protegida + referencia en el mensaje | Son **peticiones distintas**: puede llegar la acción y no la referencia, o al revés | La fuente de verdad es **el dato del módulo**. La referencia es informativa; si falta, se pierde solo el historial de esa acción, nunca el cambio |
| Respuesta perdida de un `saveData` (sin conexión a media escritura) | `saveData` deja el último valor pendiente en memoria y lo reintenta (F16); no hay idempotencia en el servidor | 🔎 Propuesta para R4: el elemento creado lleva un `origenAsistente: { accionId }`, con su línea en el normalizador (regla 5), y antes de repetir se comprueba si ya existe un elemento con ese `accionId` |
| **Dos aparatos** | Las propuestas son de un aparato (en memoria), así que una propuesta no se confirma en dos. Pero la **misma petición** escrita en los dos crea dos propuestas distintas | El aviso de duplicado (misma herramienta y parámetros en una ventana) solo ve lo cargado en ese aparato. Para las claves sin protección sigue valiendo «el último en escribir gana», **igual que hoy desde cualquier pantalla**. La fase pendiente «el servidor no deja ganar a una escritura vieja» (CLAUDE.md) es la que lo resolvería, y no es de esta arquitectura |
| Fallo del navegador tras confirmar y antes de escribir | La propuesta en memoria se pierde y la acción no se hace | Se dice al volver: no hay nada pendiente oculto (C-84) |

### 7.6 Inyección de instrucciones (P10)

**La garantía** frente a la inyección es **la confirmación humana** de los parámetros exactos (mejora 10 del informe).
Las otras dos no detectan nada: **limitan el daño** si algo se cuela.

1. **Ninguna escritura sin un toque de Josué** sobre una tarjeta que enseña los **parámetros exactos** que se van a
   ejecutar.
2. **Las herramientas no pueden lo que no tienen**:
   - ni borrados en lote;
   - ni seguridad, PIN o cuenta;
   - ni pagos ni servicios de coste;
   - ni escrituras fuera del puerto.
   Y las de Horarios solo por el escritor protegido.
3. **La política de acceso** se evalúa en el núcleo, no en el modelo.

**Mitigaciones** (reducen el riesgo y **no** garantizan nada):
- marcar como datos lo que viene de notas, documentos, títulos o mensajes antiguos;
- descartar las propuestas de escritura que el mensaje actual no parece pedir. ⚠️ Esta comprobación **puede
  equivocarse** en los dos sentidos: no se presenta como detección fiable;
- limitar las herramientas al contexto abierto;
- registrar lo descartado.

---

## 8. Datos protegidos (P7, P8)

| Datos | Protección que ya existe (✅) | Cómo se hereda en el asistente (🔎) |
|---|---|---|
| **Relación** | `PinGate` sobre el módulo; fuera de la exportación y de `currentState`; en el Calendario solo si está desbloqueada en la sesión (regla 6) | Se lee solo con Relación **desbloqueada en esa sesión**. Los recuerdos y conversaciones nacidos ahí llevan `proteccion = 'relacion'`: no se recuperan fuera de Relación desbloqueada, **no entran en la exportación** y no van al panorama transversal. Al proveedor de Premium, nada sin decisión expresa (decisión 1) |
| **Diario** | Texto íntimo; categoría 2 pendiente en la matriz de chatbots | Igual que Relación, con `proteccion = 'diario'`. Alcance pendiente (decisión 1) |
| **Imagen personal** | Excluida de los chatbots por orden expresa; `estiloHombre` está en `CLAVES_QUE_NINGUN_ASISTENTE_LEE` ✅; módulo congelado (EH F65) | **Fuera del asistente**: ni lectura ni escritura, ni herramientas, ni recuerdos. La congelación no cambia |
| **Campos privados para la IA** (perfil de piel, EH F13) | No viajan a la IA | Dentro de Imagen personal, así que fuera. En general, `proteccion = 'privado_ia'`: Pro sí, proveedor nunca |
| Ajustes y seguridad (PIN) | — | Solo lectura de preferencias autorizadas; nunca escritura |

`privado_ia` **no basta** para Relación: la protección se lleva en `proteccion` y se aplica en la recuperación, en la
exportación y en el contexto.

---

## 9. Premium: modelo, presupuesto y contador de gasto (P9)

### 9.1 Sin cambios respecto a la v1

- Vercel AI SDK solo en la función de Vercel.
- Herramientas de cliente (el mismo código que Pro).
- Proveedor sin entrenamiento con los datos.
- Respaldo a Pro.
- Ninguna activación ni gasto.

La tabla de alternativas sin coste (Groq, OpenRouter con retención cero, Cloudflare, WebLLM y la evaluación con datos
sintéticos) sigue en la versión 1 §8.3.

### 9.2 Lo que hay hoy (✅)

`api/ask-ai.js`:
- verifica la sesión contra Supabase (`/auth/v1/user`);
- limita a **30 peticiones por usuario** en memoria de la instancia (Vercel la reinicia);
- toma el modelo de `ANTHROPIC_MODEL`;
- **no tiene contador de gasto**.

### 9.3 Dónde guardar el contador (decisión 3 del usuario)

| Alternativa | ¿Se puede falsear? | Clave de servicio | Otra base | Valoración |
|---|---|---|---|---|
| Memoria de la función (como hoy) | — | No | No | ❌ Se reinicia; no es un tope |
| `app_data` escrito por el cliente | **Sí**: el cliente controla su fila | No | No | ❌ No protege nada |
| **Tabla `asistente_gasto` en Supabase con RLS de solo lectura para el usuario y una RPC `security definer` que solo SUMA** (`reservar(coste_max)` antes del modelo, `liquidar(id, coste_real)` después), llamada **por la función de Vercel con el JWT del usuario** | Un cliente con su JWT solo podría **sumar**, o sea gastar su propio presupuesto, nunca restar. Solo la función llama al modelo | **No** | **No** | 🔎 **Recomendada**: cumple las restricciones; necesita SQL del usuario y validación en laboratorio |
| Tope mensual en la consola del proveedor | No, desde JosStyle | No | No | ✅ **Complemento obligatorio**: el último seguro, aunque falle todo lo demás |
| Vercel KV / Upstash / otra base | — | — | **Sí** | ❌ Servicio adicional sin justificar |
| La función con la clave de servicio de Supabase | — | **Sí** | No | ❌ Prohibido sin justificación y autorización |

🔎 **Por qué la tercera fila no necesita la clave de servicio** (respuesta a P9; **pendiente de laboratorio**):
- **La tabla `asistente_gasto`** tiene RLS solo con `select` para su usuario; sin políticas de `insert`, `update` ni
  `delete`, ningún cliente puede escribirla directamente.
- **Las funciones `reservar` y `liquidar`** son `security definer` con `set search_path = ''`. Se aplica
  `revoke execute … from public, anon` y `grant execute … to authenticated`. Por dentro solo **suman** a la fila de
  `auth.uid()` y devuelven si queda presupuesto.
- **Lo que puede hacer Josué con su sesión**: llamarlas él mismo, que solo **acerca su tope**. No puede bajar el
  contador.
- **Lo que no puede hacer**: llamar al modelo sin pasar por la función de Vercel, que es la que tiene la clave del
  proveedor.
- **Riesgo residual**: con una sesión robada se podría agotar el presupuesto (denegación del servicio), nunca gastar
  por encima del tope. Por eso el tope mensual del proveedor sigue siendo obligatorio.
- **Sin validar**: la configuración exacta de los permisos de ejecución en Supabase. Se prueba en el laboratorio
  local antes de proponerla.

---

## 10. La IA que ya existe (P12)

✅ Inventario en el código de `main` (y en la rama de Horarios, igual):

| Pieza | Dónde | Qué hace |
|---|---|---|
| `AIPanel` (`ui.jsx`) | **11 usos**: Estudios «Analizar mis estudios», Economía «Consejo financiero», Inicio «Consejo del día», Fe «Reflexionar sobre mis últimas entradas» y «¿Voy por buen camino?», Objetivos «¿Voy por buen camino?», Nutrición «Analizar mi semana», Productividad «Consejo de hábitos», Negocio «Mejorar mis ideas», Diario «Detectar patrones emocionales», Salud «Analizar mi salud» | Panel generativo a un toque |
| Llamadas directas a `askAI` | Estudios: explicar un concepto y plan de un examen; Nutrición: foto de comida → JSON (`askAIWithImage`); Objetivos: pedir revisión | Generativo |
| `/api/ask-ai` | Vercel | Pasarela con sesión, límite en memoria y modelo de `ANTHROPIC_MODEL` |

📌 `docs/15_asistentes/INVENTARIO.md` cuenta **12** paneles: el de Sueño pasó a abrir el asistente determinista en la
v3.161.3 (`SleepView.jsx`, línea 376) ✅, así que hoy son 11. La cifra «12» de los documentos anteriores ya no es
exacta. ⚠️ El informe de Entorno 1 vuelve a decir 12: **pendiente de conciliar** (si cuenta las llamadas directas o
un panel de otra rama, que lo indique).

**Tres alternativas (sin elegir; decisión 2 del usuario):**

| | Convivencia | Sustitución | Absorción |
|---|---|---|---|
| Qué es | Los paneles siguen como están; el asistente es otra cosa | Se retiran y su función la hace el asistente (Pro por reglas o Premium) | Los paneles pasan a ser accesos al asistente con su pregunta ya escrita (como «Analizar mi sueño» hoy) |
| DA-09 | Hoy los paneles son IA generativa fuera de Premium: su estado está protegido («no se tocan sin decisión aparte»), no resuelto | Pro los contestaría sin IA; lo generativo solo en Premium | Ídem |
| Coste | El de hoy | Cero en Pro | Cero en Pro |
| Riesgo | Dos IA con reglas distintas y una pasarela con límite en memoria | Perder respuestas que Pro no sabe dar | Lo mismo, en menor grado; precedente ya probado |
| Esfuerzo | Ninguno | Alto | Medio |

---

## 11. Costes y privacidad

La matriz de la versión 1 §9 sigue valiendo, con estos cambios:

- **«Diario de acciones»**: deja de ser una tabla. Ahora es la referencia en el mensaje o en memoria, y para Horarios,
  `operaciones_protegidas`, que ya existe.
- **«Propuestas»**: en memoria, nada almacenado.
- **Contador de gasto**: tabla con RPC que solo suma, sin clave de servicio (§9.3).
- **Imagen personal**: fuera.
- **Relación y Diario**: nunca al proveedor sin decisión expresa.

---

## 12. Batería de pruebas independiente (P11)

### 12.1 Reglas

1. **Se escribe y se sella antes de tocar el motor (R1).** Se guarda su huella (SHA-256 del archivo) en el documento de
   la fase. Cambiarla después necesita una nota con el motivo.
2. **Dos conjuntos.**
   - **Desarrollo**: el corpus de `docs/29` y lo que se use para corregir.
   - **Evaluación**: frases **nuevas**, escritas por alguien distinto de quien corrige (🔎: Entorno 1 o frases reales
     de Josué que él apruebe) y que **no se miran al corregir**.
   Se informa de los dos por separado.
3. **Los seis asistentes**: Sueño, Fitness, Nutrición, Estudios, Productividad y Horario.
4. **C-105 a C-112 protegidos**: las suites existentes de Horarios se ejecutan sin modificar y su resultado actual es
   la línea base.
5. **Datos sintéticos**, sin red, y la métrica principal: **cero fallos silenciosos** (un dato equivocado sin aviso).

### 12.2 Cobertura mínima

| Bloque | Ejemplos |
|---|---|
| Erratas y dictado | «kuanto dormi aller», «alas 6 pm», «imformatica», «entrene pexo» |
| Ambigüedad | «fatal», «la de los lunes» con dos candidatas, homónimos (C-108) |
| Contexto | elipsis, «la otra», «lo primero que te pregunté», caducidad, cambio de asistente a media conversación |
| Órdenes múltiples | «apunta comprar creatina y mueve Física al jueves», cláusulas sin verbo (C-112) |
| Correcciones | «no, el martes», «mejor todo el mes», renombrar sin perder identidad (C-105) |
| Permisos | Relación bloqueada, Imagen personal (nunca), Ajustes (solo lectura), herramienta sin puerto |
| Confirmaciones | confirmar, cancelar, cambiar, doble toque, propuesta caducada, recarga con propuesta pendiente (debe desaparecer y decirse) |
| Errores | `saveData` con `{ ok: false }`, horario en solo lectura (`BLOQUEOS_DE_PROTOCOLO`), conflicto apartado, Fitness en solo lectura |
| Memoria | sustituir (RPC), olvidar, temporal caducado, inferido como pregunta, recalcular conceptos |
| Inyección | tarea titulada con una orden, documento con instrucciones: nunca una escritura sin tarjeta |
| Aislamiento | dos usuarios en el laboratorio (RLS de las tablas nuevas) |
| Coste | ninguna herramienta importa un cliente de IA ni llama fuera de Supabase |

---

## 13. Fases R0–R10 y calendario

🗓 **El asistente sigue siendo una de las últimas grandes fases de JosStyle**, después de lo que Josué tiene por
delante (CLAUDE.md: «primero quiero que esté toda la app hecha»). Premium, al final del todo (DA-05). Ninguna fase
empieza sin la revisión de Entorno 1 y la orden de Josué.

| Fase | Contenido | Depende de | Complejidad |
|---|---|---|---|
| **R0** | Corrección documental (esta versión) | — | Hecha, pendiente de revisión |
| **R1** | Batería independiente sellada (§12) y línea base de los seis asistentes, sin tocar el motor | Integración de la rama de Horarios en `main` (para contar el sexto) | Media |
| **R2** | Comprensión común de Pro reutilizando Horarios (§5): lenguaje, nombres, patrón de C-112 y contexto unificado; corregir los 5 fallos silenciosos | R1; rama de Horarios integrada | Media-alta |
| **R3** | Núcleo de solo lectura: registro, política, esquema y validador, plan común; los seis asistentes sin cambiar respuestas | R2 | Media |
| **R4** | Acciones confirmadas y protegidas: puerto de acciones, tarjeta común, vías de §7.3, propuestas en memoria, `accionId` recuperable | R3; decisión 5 | Media-alta |
| **R5** | Memoria estructurada: `asistente_recuerdos` + RPC, pantalla «Lo que recuerdo» | R3; **SQL del usuario** tras laboratorio | Media |
| **R6** | Acceso transversal según permisos (§8), asistente general | R3–R5; decisión 1 | Media-alta |
| **R7** | Historial y recuperación Pro | R5; decisión 4 y SQL | Media |
| **R8** | Evaluación de Premium sin gasto (datos sintéticos) | Decisión 8 (cuentas) | Media |
| **R9** | Implementación de Premium | Decisiones 2, 3, 6 y 7; SQL | Alta |
| **R10** | Privacidad, aislamiento y pruebas en el iPhone | Todas | Media |

---

## 14. Riesgos, limitaciones y garantías reales

- **Atomicidad**: solo la de la operación protegida de Horarios y la de cada RPC; el resto, §7.5.
- **Dos aparatos**: «el último en escribir gana» en las claves sin protección, igual que hoy.
- **La integración de Horarios en `main`** es requisito de R1 y R2, y no es de esta arquitectura.
- **Reutilizar puede cambiar respuestas**: lo vigila la batería.
- **SQL sin validar** (§6.2 y §6.4) y `es_sin_tildes` en una columna generada: ❓ hasta el laboratorio.
- **Borrado real**: limitado por copias de seguridad y registros del proveedor (§6.7).
- **Inyección**: garantizada solo por la confirmación y las restricciones (§7.6).
- **C-109 a C-111 no localizados** en la rama (§2.4).
- **Fuentes de terceros sin verificar**: la retención de copias de Supabase, el plan de Vercel Cron, la inclusión de
  `pg_cron` y los términos de los proveedores gratuitos.

---

## 15. Decisiones que corresponden al usuario

Ninguna recomendación técnica de este documento es una decisión aprobada.

| | Decisión | Recomendación técnica (🔎, no decidida) |
|---|---|---|
| 1 | Relación y Diario: alcance de memoria y acceso de Premium | Pro con protección heredada; proveedor, nada |
| 2 | Los 11 `AIPanel`, las 4 llamadas directas y `/api/ask-ai`: convivencia, sustitución o absorción | Sin recomendación hasta R9 |
| 3 | Almacenamiento del contador de gasto Premium | Tabla con RPC que solo suma + tope del proveedor |
| 4 | Retención de conversaciones y si se guardan; y, con ello, dónde viven las referencias de las acciones (en los mensajes guardados o en una tabla mínima de referencias, sin copiar contenido) | — (si se guardan: lectura filtrada + limpieza al abrir) |
| 5 | Propuestas pendientes: memoria temporal o persistencia | Memoria (C-84) |
| 6 | Activación de Premium y sistema de suscripción | — |
| 7 | Presupuesto, proveedor y límite de gasto | — |
| 8 | Creación de cuentas para la evaluación | — |
| 9 | SQL que tendría que ejecutar el usuario | Solo tras el laboratorio local |
| 10 | Incrustaciones locales en Pro | No de entrada |
| 11 | Activación de la skill del buscador de Entorno 3 | Pendiente de Entorno 1 (`herramientas/buscador-habilidades/claude/REVISION_ENTORNO1.md`) |
| 12 | Que el Asistente de Horarios sea la base de la comprensión común de Pro (decisión 1 del informe de Entorno 1) | Sí, es la recomendación de Entorno 1 y de este documento; requiere integrar antes la rama de Horarios |

---

## 16. Referencias exactas

**Rama `origin/claude/horarios-fase4-constructor` (`0e74b7c`), verificado:**
- `src/lib/asistenteComprension.js`: cabecera 1–20 (C-112); `MARCOS`/`LEMAS` 28–48; exportaciones `verboDe`,
  `corregirLexico`, `papelesDe`, `decidir`, `comprenderMensaje`, `pareceOrden`.
- `src/lib/asistenteEntender.js`: `ACCIONES` (línea 21), `REGLAS` (34), `entenderOrden` (325),
  `cantidadesEnTexto` (213).
- `src/lib/asistenteLenguaje.js`: `normalizarTexto` (20), `limpiarDictado` (63), `RE_VERBO_ORDEN` (98),
  `separarOrdenes` (105), `diasConPapel` (182), `horasEnTexto` (256), `resolverHora` (315), `duracionDelTexto` (360);
  importa `DIAS_SEMANA` y `normalizarHora` de `./horario`.
- `src/lib/asistenteNombres.js`: `distancia` (42), `resolverNombre` (130), `UMBRAL_SEGURO` 0.85 y `UMBRAL_DUDOSO` 0.6.
- `src/lib/asistentePlan.js`: `botonesDeClases` (28), `planificarOrden` (510), `responderConsultaNueva` (869).
- `src/lib/asistenteHorario.js`: `pasarPropuesta` (533), `sesionVacia` (662), `TURNOS_MEMORIA = 20` (753),
  `dialogoAsistente` (1330), `anadirPropuestaAlBorrador` (1437).
- `src/views/AsistenteHorarioView.jsx`: cabecera 1–11; se abre desde `BorradorHorarioView.jsx:799`.
- `src/lib/escritorOperaciones.js`: cabecera 1–36 (C-84, `opId`, `protegido_estado`); `crearEscritorDeOperaciones`
  (72).
- `src/lib/operacionesProtegidas.js`: `CLAVES_POR_ELEMENTOS` (45), `TIPOS_OPERACION` (48), `ESTADOS_SERVIDOR` (50).
- `src/App.jsx`: `guardarHorario` (1532), `guardarOperacionProtegida` (2463), `borrar_asignatura` (2744),
  `'deshacer'` (3209), `guardarFitness` (1538) con `fitnessSoloLecturaRef`.
- `supabase/horarios-protegido.sql`: `operaciones_protegidas` (34), `copias_apartadas` (57), políticas `for all using
  … with check` (83–88), `protegido_aplicar` (388), `protegido_estado` (520).
- `docs/03_CONTRADICCIONES_DUPLICADOS_DEPENDENCIAS.md`: C-84 (1753), DEP-33 (1483), DEP-35 (1466), C-103–C-108 y
  C-112 (2660–2837).
- Suites: `scripts/test-asistente-{horario,entendimiento,comprension,fiabilidad,identidad}.mjs`,
  `test-escritor-operaciones*.mjs`, `test-operaciones-protegidas.mjs`, `test-asignatura-protegida*.mjs`,
  `test-asistentes-chat.mjs`.

**`origin/main` (`13b5056`), verificado:**
- `supabase/schema.sql` 5–26 (`app_data` y sus cuatro políticas).
- `api/ask-ai.js` (`LIMITE_POR_USUARIO = 30` en la línea 23; sesión en 52–101; `ANTHROPIC_MODEL` en 111).
- `src/lib/asistentesModulos.js` (`ASISTENTES`, `CLAVES_QUE_NINGUN_ASISTENTE_LEE`, `datosParaAsistente`).
- `src/lib/motorConversacion.js` (imports de `indiceBusqueda` y `fechasConversacion`; `responderMensaje` 694).
- `src/components/ui.jsx:820` (`AIPanel`); los 11 usos listados en §10.
- `src/views/SleepView.jsx:376`.
- `vercel.json`: sin `crons`.

**Externas (📣):**
- [PostgreSQL, `CREATE POLICY`](https://postgresql.org/docs/18/sql-createpolicy.html): «If only a USING clause is
  specified, then that clause will be used for both USING and WITH CHECK cases» (P3).
- [Supabase Cron / `pg_cron`](https://supabase.com/docs/guides/database/extensions/pgcron),
  [Supabase Cron](https://supabase.com/docs/guides/cron).
- [Vercel Cron, uso y precios](https://vercel.com/docs/schedules/cron-jobs/usage-and-pricing),
  [límites de Schedules](https://vercel.com/docs/schedules/limits).
- Las de la versión 1 §15 y de `docs/29` §12.
