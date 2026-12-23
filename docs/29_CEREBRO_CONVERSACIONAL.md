# 29 · El cerebro conversacional del Asistente de JosStyle (Entorno 3)

> **ENTORNO 3 — INVESTIGACIÓN DEL CEREBRO CONVERSACIONAL.** Informe comparativo del **2026-12-19**.
> Solo investigación y recomendación: **no se ha instalado nada, no se ha ejecutado código de
> terceros, no se ha tocado la aplicación, `main` ni producción**. La implementación espera a que
> Entorno 1 revise este diagnóstico y Josué lo autorice (docs/28).
>
> 🔓 **Actualizado el mismo día: Josué ha contestado DA-09, P-05, P-06, P-07 y P-10** (§10). Este
> informe queda como la investigación y la línea base. **La arquitectura definitiva, con las tablas,
> las herramientas, los flujos y las fases, está en `30_ARQUITECTURA_CEREBRO_CONVERSACIONAL.md`**, y
> donde los dos documentos difieran, manda el 30.
>
> 🔁 **R0 (2026-12-19, tras la auditoría de Entorno 1): erratas de este informe.** La versión anterior se conserva en
> `29_cerebro_conversacional/historico/29_v1_2026-12-19_5c907f2.md`. Lo que se corrige aquí, y se desarrolla en
> `docs/30` (versión 2):
> - **Este informe midió solo `main` y no estudió la rama `claude/horarios-fase4-constructor`**, que tiene un
>   asistente determinista de órdenes mucho más avanzado: comprensión por lemas (C-112), nombres con fonética e
>   identidad (C-105 a C-108), plan, borrador con Deshacer y el escritor protegido (DEP-35). **La recomendación de
>   «reforzar el motor propio» se precisa**: la base común de Pro es lo que ya existe en las dos ramas, no un motor
>   nuevo (docs/30 §2 y §5).
> - **Las «herramientas que llaman a las funciones de las pantallas» (§6 y §9) no bastan**:
>   - `horarioTop` y las operaciones de horario + Estudios + papelera solo se escriben por la operación protegida;
>   - las propuestas sin confirmar viven en memoria (C-84);
>   - **no hay un diario de acciones nuevo** (docs/30 §7.3).
> - **§7 (protocolo de pruebas)** usaba el mismo corpus para corregir y para medir, y solo de Sueño. La batería válida
>   es independiente, sellada antes de cambiar el motor y para los seis asistentes (docs/30 §12). El corpus de
>   `29_cerebro_conversacional/` queda como **conjunto de desarrollo**.
> - **«Los 12 paneles de IA»**: hoy son **11** `AIPanel` y 4 llamadas directas a `askAI`; el de Sueño pasó a abrir el
>   asistente en la v3.161.3 (docs/30 §10).
> - **Imagen personal queda fuera del asistente**, sin lectura ni escritura (docs/30 §8).
> - **Calendario**: donde dice «Pro (ya…)», léase «cuando le toque»: el asistente sigue siendo una de las últimas grandes
>   fases de JosStyle (docs/30 §13, fases R0–R10).
> - **Segunda pasada (v2.1, commit `efe70cd`)** con el informe completo de Entorno 1: `docs/30` §0.1; y **v2.2** con la
>   segunda auditoría: `docs/30` §0.2. Historial de versiones en
>   `29_cerebro_conversacional/historico/HISTORIAL.md`.
> - La línea base (§4), la latencia, la comparativa de candidatos (§3) y las fuentes **siguen siendo válidas**.
>
> ➕ **v2.3 (2026-12-23, documental):** Josué incorpora al diseño la capacidad «Resolución contextual de ambigüedades y
> errores de escritura» (§10, fila 8; desarrollo en docs/30 §5.3). Recoge y generaliza los fallos 1 y 2 de §4.3. La 2.2
> se conserva literal en `29_cerebro_conversacional/historico/29_v2.2_R0_2026-12-20_eadf400.md`.

Leyenda de procedencia, la misma que la ficha del buscador (docs/27 §13):
**✅ comprobado** (visto o medido por nosotros) · **📣 declarado** (lo dicen sus autores o
terceros) · **🔎 inferido** (deducción nuestra) · **❓ desconocido** (no verificado).

---

## 0. Resumen

1. 🚨 **JosStyle ya tiene una decisión firme que cambia la pregunta: DA-09.** Los asistentes,
   **también los conversacionales del Pro**, funcionan *«sin inferencia generativa, sin claves de API
   de IA y sin llamadas a modelos generativos»*. Solo la **IA libre Premium** puede usar un modelo
   generativo, y se construye **al final** (DA-05). Un chatbot basado en un LLM no puede ser el
   asistente normal sin que Josué cambie DA-09. Por eso este informe propone **dos cerebros con las
   mismas herramientas y la misma memoria**, no uno. 🔓 *Josué lo confirmó (§10): Pro sin IA
   generativa y con memoria persistente, acciones confirmadas y acceso transversal; Premium con IA
   generativa y el presupuesto pendiente.*
2. ✅ **El punto de partida es mejor de lo que parece.** El motor determinista actual
   (`motorConversacion.js`, Fase 2) acierta **35 de 45** turnos del corpus difícil en español (§4).
   Entiende abreviaturas, erratas en las palabras de contenido, coloquialismos («sobar», «planchar la
   oreja»), varias preguntas en un mensaje, elipsis («¿y la calidad?»), correcciones («no, digo el
   martes») y mensajes partidos. Tarda **1,7 ms de mediana** con dos años de datos.
3. ✅ **Pero falla en silencio en 5 casos, todos con el mismo patrón**: una errata en una **palabra de
   fecha** («aller», «aier», «anoxe») o una fecha que no reconoce («todo el mes») hace que conteste
   **otro día sin avisar**. Tampoco tiene memoria entre conversaciones, ni puede volver «a lo primero
   que te pregunté», ni sabe qué hacer con «ya no duermo siesta, acuérdate» (§4.3).
4. 📣 **Ningún candidato resuelve la memoria de forma demostrada.** Las cifras de Mem0, Zep y Letta en
   LoCoMo y LongMemEval son de los propios fabricantes y están en disputa pública. Un comentario
   independiente recuerda que, en la tabla original de Mem0, meter toda la conversación en el contexto
   (≈73 %) superaba a su mejor variante (≈68 %) (§3.2). **No hay base para adoptar una capa de memoria
   de terceros como dependencia.**
5. **Recomendación:**
   - *(R0: ver la errata de arriba; la base es la comprensión que ya existe en `main` y en Horarios)*
   - **Pro (ya, compatible con DA-09):** reforzar el motor propio. Hay que tolerar erratas en las
     fechas, no adivinar nunca una fecha y añadir una **memoria estructurada propia en Supabase con
     RLS**: preferencias, objetivos y decisiones, con validez temporal, origen y «sustituido por».
     También un historial opcional y borrable con resúmenes por plantilla, y herramientas controladas
     por módulo.
   - **Premium (al final):** el **Vercel AI SDK** (`ai`, Apache-2.0, multiproveedor), dentro de la
     función de Vercel que ya existe, usando **las mismas herramientas y la misma memoria**. El modelo
     interpreta y orquesta, y las cifras las siguen calculando los motores de JosStyle.
   - **LangGraph.js**, solo si hace falta un flujo largo con estado. **Mem0, Graphiti y Letta**, como
     referencia de diseño, no como dependencias.

---

## 1. Método y límites honestos

- **Buscador universal** (docs/27): búsquedas de proyecto «memoria para una IA», «agente que
  automatice tareas», «asistente conversacional de código abierto» y «búsqueda semántica». Además,
  dos comparaciones con ficha y análisis de `package.json`: memoria (Mem0, Letta, Graphiti, LangMem,
  supermemory, cognee) y motores (LangGraph.js, LangChain.js, Mastra, Vercel AI SDK, nlp.js, Rasa,
  Botpress, LlamaIndexTS).
- **Lectura directa de archivos como texto** (raw de GitHub): el `package.json` del paquete concreto
  dentro de cada monorepo y los archivos `LICENSE`. La raíz de un monorepo engaña: nlp.js y Botpress
  salían «encaja» solo por su raíz.
- **Búsqueda web** para condiciones de los proveedores, benchmarks y Supabase (fuentes en §12).
- **Corpus de 13 escenarios y 45 turnos evaluados** en español difícil, ejecutado contra el motor
  **actual de JosStyle** (código propio, datos inventados, sin red). Está en
  `29_cerebro_conversacional/`.
- ❓ **Lo que NO se ha podido comprobar, y por qué:** el comportamiento real de los LLM y de las capas
  de memoria con el corpus. Hacerlo exige ejecutar código de terceros (prohibido en esta fase) y
  enviar mensajes a proveedores externos con una clave de API (P-10, sin decidir; DA-09). El corpus y
  el protocolo de §7 están preparados para cuando se autorice, **con datos sintéticos**.

---

## 2. Lo que JosStyle ya tiene (✅ leído en el repositorio)

| Pieza | Qué hace |
|---|---|
| `motorConversacion.js` (939 líneas) | Normaliza (abreviaturas `q`, `xq`, `tb`, `finde`…; números escritos), detecta conceptos con raíces y erratas (Damerau-Levenshtein con margen por longitud), puntúa intenciones de forma determinista, parte mensajes con varias preguntas, gestiona aclaraciones con botones, contexto de conversación con caducidad (6 turnos o 30 min) y límites honestos («no puedo decirte por qué»). |
| `fechasConversacion.js` | Fechas relativas en hora local («anoche», «el finde», «últimos N días», «el martes pasado»…); una fecha imposible no se adivina. |
| `asistentesModulos.js` + 5 asistentes | Sueño, Fitness, Nutrición, Estudios y Productividad. **Lista blanca** de claves por asistente (`datosParaAsistente`): cada uno ve solo su módulo. |
| Privacidad | Nada sale del dispositivo, ni red ni IA; una prueba recorre todos los imports y prohíbe `fetch`, `ai.js` y `supabase.js`. La conversación vive en memoria y se vacía al cambiar de usuario. |
| Decisiones abiertas | **P-05** (¿puede ejecutar acciones?), **P-06** (¿cruzar módulos?), **P-07** (¿memoria: ninguna / historial borrable / preferencias aprendidas?), **P-10** (clave de IA del propietario). |

🔎 Conclusión: la base conversacional **existe y está probada**. Lo que pide este encargo (comprensión
robusta, memoria, herramientas) es **ampliarla**, y la mayor parte se puede hacer sin modelo
generativo.

---

## 3. Candidatos

### 3.1 Tabla comparativa

Licencia y dependencias ✅ leídas del `LICENSE` y del `package.json` reales salvo donde se indica.
«Local» significa que funciona sin un proveedor externo de modelos.

| Candidato | Qué es | Licencia | Lenguaje | ¿Necesita LLM externo? | React / Vite / Supabase | Actividad (✅) | Encaje con JosStyle |
|---|---|---|---|---|---|---|---|
| **Motor propio** (`motorConversacion.js`) | Motor determinista por reglas | propio | JS | **No** (local, en el navegador) | Ya integrado | — | **Base del Pro** |
| **Vercel AI SDK** (`ai` 7.1.15) | SDK multiproveedor de modelos, *tool calling*, *streaming* | Apache-2.0 ✅ | TS | Sí (es su función) | Núcleo sin framework; React vía `@ai-sdk/react` 📣. Corre en una función de Vercel 🔎 | cambio hace 0 días, 206 contribuidores | **Orquestador del Premium** |
| **LangGraph.js** (`@langchain/langgraph` 1.8.1) | Grafos de agente con estado, *checkpointer* y *store* | MIT ✅ | TS | Sí (para el agente) | Corre en Node; el *checkpointer* de Postgres depende de `pg` ✅ (servidor, conexión directa a la BD) | 0 días, 32 contribuidores | Opcional en el Premium, si hay flujos largos |
| **LangChain.js** | Abstracciones de modelos, RAG, herramientas | MIT 📣 | TS | Sí | Node; muchas piezas | 734 contribuidores | Redundante con el AI SDK 🔎 |
| **Mastra** (`@mastra/core` 1.92) | Framework de agentes con memoria, flujos y evals | **Apache-2.0 salvo carpetas `ee/`**, con licencia propia ✅ | TS | Sí | Servidor: depende de `hono`, `execa`, `dotenv`, **`posthog-node`** (telemetría) ✅; Node ≥ 22.13 | 0 días | Demasiado framework; revisar la telemetría |
| **Mem0** (`mem0ai` 3.3.1, TS) | Capa de memoria: extrae hechos con un LLM y los recupera | Apache-2.0 ✅ | Python + SDK TS | **Sí**: `openai` es dependencia obligatoria ✅ | Admite `@supabase/supabase-js` como almacén (dependencia opcional) ✅ | 2 días, 143 contribuidores | Referencia de diseño; como dependencia, solo Premium |
| **Graphiti** (Zep) | Grafo de conocimiento **temporal**: hechos con validez y contradicciones | Apache-2.0 ✅ | Python | Sí 📣 | Necesita un servidor y una base de grafos 📣 | 1 día, 6 contribuidores | Muy buen **modelo conceptual** de lo obsoleto; inviable como pieza |
| **Letta** (antes MemGPT) | Agentes con memoria jerárquica | Apache-2.0 ✅ | — | Sí | El código vivo se mudó a `letta-ai/letta-code` ✅ (README) | 61 días en el repo antiguo | Referencia (memoria «núcleo + archivo») |
| **LangMem** | Memoria para LangGraph | MIT ✅ | Python | Sí | Solo Python ✅ | 4 días | No |
| **cognee** | Memoria con grafo + RAG | Apache-2.0 ✅ | Python (+ interfaz Next.js 16 / React 19) ✅ | Sí 📣 | Tecnología distinta ✅ | 0 días, 28 contribuidores | No |
| **supermemory** | API de memoria | MIT ✅ | TS (monorepo) | Sí 📣 | La raíz no declara su tecnología ✅; sobre todo un servicio alojado 📣 | 0 días, 43 contribuidores | No (servicio externo con datos personales) |
| **nlp.js** (`@nlpjs/nlp` 4.27, `@nlpjs/lang-es`) | NLU clásico: intenciones y entidades, **sin LLM** | MIT ✅ | JS | **No** | Funciona en el navegador 📣 | **708 días sin cambios** ✅; *postinstall* en la raíz ✅ | Duplicaría el motor propio, con un riesgo de mantenimiento |
| **Rasa** | Plataforma de chatbot con NLU | Apache-2.0 ✅ | Python | Opcional 📣 | Servidor Python ✅ | 5 días, 615 contribuidores | No (servidor propio) |
| **Botpress** | Plataforma de bots | MIT ✅ (monorepo) | TS | Sí 📣 | Orientado a su nube 📣 | 1 día | No |
| **LlamaIndexTS** | RAG en TS | MIT | TS | Sí | — | **Archivado** ✅ | Descartado |
| **pgvector + Supabase** | Vectores dentro de Postgres | (Supabase) | SQL | No | Supabase nativo 📣 | — | Recuperación semántica de la memoria |
| **`gte-small` en Edge Functions** | Embeddings dentro de Supabase sin servicio externo 📣 | — | — | **No** | Supabase nativo 📣 | — | ⚠️ **Modelo solo en inglés** 📣: flojo para español |
| **`multilingual-e5-small`** (Transformers.js, ONNX) | Embeddings multilingües, 384 dimensiones, ~100 idiomas 📣 | MIT 📣 | — | **No** (navegador o servidor) | Navegador ✅ (hay conversión ONNX publicada 📣) | — | **Candidato para recuperar en español sin LLM** (a confirmar con DA-09, §10) |

### 3.2 Memoria: lo que dicen los benchmarks (📣, y por qué no decide)

- Mem0 publicó que superaba a Zep en LoCoMo. Zep contestó que Mem0 lo configuró mal (≈84 % frente a
  ≈66 %). Mem0 re-ejecutó a Zep y obtuvo 58,44 %, y Zep contraatacó con 75,14 %. En 2026 cada uno
  anuncia más del 92 % **con modelos y configuraciones distintos**: **no son comparables**.
- Letta informó de que un agente que guarda la memoria **en archivos de texto** llegaba al 74 % en
  LoCoMo con GPT-4o mini.
- Una auditoría independiente de LoCoMo afirma que **una parte grande de las respuestas de referencia
  es errónea**.
- 🔎 **Conclusión:** la ventaja de una capa de memoria genérica **no está demostrada**, y para
  JosStyle lo importante no es recordar charla, sino **hechos del dominio** (preferencias, objetivos,
  decisiones) que ya viven, en su mayoría, en sus propios módulos.

### 3.3 Modelos con buen español (para el Premium; 📣)

- **Comerciales por API** (Anthropic, OpenAI, Google): español fuerte según su documentación y su uso
  general. ❓ Su rendimiento con **nuestro** corpus coloquial está sin medir.
- **Abiertos** (familias Llama, Qwen, Mistral; **Salamandra** del BSC, entrenado con mucho español y
  lenguas cooficiales): se pueden alojar, pero **JosStyle no tiene servidor de inferencia** y
  ejecutarlos en el navegador (WebLLM) es pesado para un iPhone 🔎.
- **La Leaderboard** (SomosNLP + Hugging Face, ACL 2025): evalúa modelos en variedades del español,
  con 66 conjuntos de datos y 50 modelos en su primera versión. Es la referencia pública para
  preseleccionar; **no sustituye** a probar con frases de Josué.

---

## 4. Comprensión del español: la línea base medida (✅)

### 4.1 El corpus

13 escenarios (`29_cerebro_conversacional/corpus-es.json`). Cada turno comprueba **la capacidad
elegida y el contenido** (la fecha o la cifra correctas): un acierto de intención con el dato de otro
día cuenta como **fallo silencioso**.

| Categoría | Ejemplos |
|---|---|
| Abreviaturas | «q tal dormi ayer», «tb kiero saber la media d esta semana», «nse cuanto dormi anoche, dimelo» |
| Faltas de ortografía | «kuanto dormi aller», «q calida tuve anoxe», «a ke ora me acueste aier», «cuantas beces me desperte» |
| Sin tildes ni puntuación, varias preguntas | «cuanto dormi ayer y que calidad tuve», «CUANTO HE DORMIDO ESTA SEMANA» |
| Coloquial | «he sobado fatal esta semana?», «cuanto he planchado la oreja hoy» |
| Mensaje en varias partes / incompleto | «cuanto dormi» + «ayer»; «dormi»; «lo de la semana pasada» |
| Referencias | «y la calidad», «y la semana anterior», «compara eso con la semana pasada» |
| Correcciones y cambio de opinión | «no, digo el martes», «mejor dime la media de todo el mes», «bueno no, solo los ultimos 3 dias» |
| Ambiguos | «fatal», «como voy», «lo de siempre» |
| Conversación larga | 8 turnos y después «vuelve a lo primero que te pregunte» |
| Otra conversación, días después | «lo que hablamos ayer, repitemelo» |
| Contradicción viejo/nuevo | «ya no duermo siesta, acuerdate» |
| Caducidad del contexto | «y el martes» 45 minutos después |

### 4.2 Resultado (motor actual, asistente de Sueño)

**35 aciertos · 5 parciales · 5 fallos silenciosos (de 45 turnos).** Latencia: **mediana 1,7 ms,
p95 2,5 ms** con 730 noches (`latencia.mjs`). Coste de inferencia: **cero**.

| ✅ Lo resuelve bien | ⚠️ Parcial | ❌ Falla sin avisar |
|---|---|---|
| Abreviaturas y escritura de móvil | «fatal» suelto: contesta la calidad de 7 días (adivina) | «kuanto dormi **aller**» → la noche de **hoy** |
| Erratas en palabras de contenido («drmi», «beces», «calida») | «vuelve a lo primero que te pregunte» → no entendido | «q calida tuve **anoxe**» → hereda «ayer» |
| Coloquial («sobar», «planchar la oreja», «peor noche») | «lo que hablamos ayer» → no entendido (no hay memoria) | «a ke ora me acueste **aier**» → la semana entera |
| Varias preguntas en un mensaje | «ya no duermo siesta, acuérdate» → enseña datos de siestas | «la media de **todo el mes**» → los últimos 7 días |
| Elipsis, herencia de periodo, «compara eso» | «y el martes» tras 45 min → no entendido (caducidad correcta, pero sin explicarlo) | «mi peor noche **del mes**» (tras hablar de la semana) → la semana |
| Correcciones («no, digo el martes») | | |
| Mensaje partido («cuanto dormi» + «ayer») | | |

### 4.3 Diagnóstico de los fallos (🔎, para Entorno 1; **no se ha corregido nada**)

1. **La tolerancia a erratas no llega a las expresiones de fecha.** El léxico de conceptos usa
   Damerau-Levenshtein, pero `fechasConversacion.js` compara palabras exactas. «aller», «aier» o
   «anoxe» no son fechas, y entonces se usa el periodo por defecto o el heredado.
2. **No se distingue «no hay fecha» de «hay algo que parece una fecha y no lo entiendo».** El segundo
   caso debería preguntar en vez de contestar con otro día. Es la regla de JosStyle *«lo que no se
   sabe no se inventa»* aplicada al lenguaje.
3. **«todo el mes» y «del mes» con contexto previo**: la expresión del mensaje debería ganar siempre
   al periodo heredado.
4. **No hay memoria de la conversación como objeto consultable** («lo primero que te pregunté») ni
   entre sesiones (P-07).
5. **Declarar un hecho** («ya no duermo siesta») no tiene camino: ni se guarda ni se dice que no se
   puede guardar.

---

## 5. Memoria y contexto: arquitectura propuesta

Principio: **no almacenar miles de mensajes, sino hechos con su validez**. JosStyle ya guarda la
mayoría de los hechos en sus módulos (las noches, los objetivos, las tareas), así que la memoria del
asistente solo necesita lo que **no** está en ningún módulo.

| Capa | Qué guarda | Dónde | Quién escribe | Caducidad |
|---|---|---|---|---|
| **Turno** | Mensaje, fechas, entidades, intención | Memoria del motor (ya existe) | Motor | El turno |
| **Conversación** | Últimas capacidades, entidad y periodo; **lista indexada de turnos** (para «lo primero que te pregunté») | Estado en `App.jsx` (ya existe, ampliar) | Motor | Hasta cerrar o cambiar de usuario |
| **Historial** (P-07 b) | Conversaciones pasadas + **resumen por plantilla** (qué se consultó, de qué periodos, qué se decidió). En el Premium, resumen generado y **visible y editable** | Supabase, tabla con RLS `auth.uid() = user_id` | Motor; Premium con propuesta | Hasta que él borre; borrado real |
| **Memoria estructurada** (P-07 c) | Preferencias, objetivos declarados en el chat, decisiones, hechos («no hago siesta desde el 2026-12») | Supabase, tabla con RLS | **Solo con confirmación** («¿Lo recuerdo?») | Por validez temporal |
| **Datos de JosStyle** | Lo de cada módulo | `app_data` (sin cambios) | Las pantallas, y en el futuro las herramientas autorizadas (P-05) | Persistente |

**Forma de un recuerdo** (🔎, inspirada en el grafo temporal de Graphiti y en el núcleo + archivo de
Letta, sin sus dependencias):

```
{ id, user_id, tipo: preferencia | objetivo | decision | hecho,
  clave: 'siesta.habito', valor: 'no', texto: 'No hago siesta',
  origen: { conversacion, turno } | { modulo, dato },
  valido_desde, valido_hasta, sustituye_a, confirmado_en, creado_en }
```

- **Lo obsoleto o contradictorio:** un recuerdo nuevo con la misma `clave` cierra el anterior
  (`valido_hasta`) en vez de borrarlo. Si choca con un **dato** del módulo (dice «no hago siesta» y la
  última noche registra siesta), se enseña el choque, como `tallaDe()` en Imagen personal; nunca se
  decide solo.
- **Qué recuperar:** primero los recuerdos válidos de las claves del tema (búsqueda exacta); después
  el historial por texto completo de Postgres con la configuración `spanish`; y en el Premium, o si se
  acepta (§10), por embeddings multilingües con pgvector. Solo se mete en la respuesta lo relevante
  para la capacidad que contesta.
- **Corregir y olvidar:** «olvida eso» o «eso ya no es así», y una pantalla de recuerdos con editar y
  borrar. El borrado es real (también de los embeddings).

---

## 6. Adaptación a JosStyle: herramientas controladas

- **Una capacidad = una herramienta**, con contrato explícito: nombre, argumentos, qué claves lee y si
  escribe. El motor ya lo hace a medias: `lee` por asistente, `periodo`, `necesita`. El Premium
  expone **las mismas** herramientas al modelo (*tool calling* del AI SDK), así que **el modelo nunca
  calcula una cifra**: la pide.
- **Lectura**: solo las claves de la lista blanca del módulo (`datosParaAsistente`); cruzar módulos
  espera a P-06. Relación, el Diario y el perfil de piel siguen fuera.
- **Escritura** (espera a P-05): herramientas que llaman a las **funciones que ya usan las pantallas**
  (no un segundo camino hacia `saveData`), siempre con **confirmación** (DA-07, regla 7) y
  deshaciendo con la papelera y el historial existentes.
- **Autenticación**: las herramientas se ejecutan **en el cliente con la sesión del usuario**, así que
  RLS aplica sola. En el Premium, el servidor recibe el JWT del usuario (como `/api/ask-ai`) y **nunca
  usa la clave de servicio** para leer datos personales. ⚠️ El *checkpointer* de Postgres de
  LangGraph necesita conexión directa a la base de datos (`pg`) ✅: si se usara, **con un rol
  restringido y RLS**, no con la cadena de conexión de administración.
- **Bienestar, Vida y Gestión**: un asistente por módulo, como ahora (P-01 a). Un asistente general
  que enrute al de cada módulo es P-01 b/c.

---

## 7. Pruebas comparativas: el protocolo

Corpus: `29_cerebro_conversacional/corpus-es.json` (ampliable con frases reales de Josué **que él
apruebe**). Ejecutor de la línea base: `linea-base.mjs`.

| Métrica | Cómo se mide |
|---|---|
| Comprensión | % de turnos con la capacidad correcta |
| **Precisión** | % con capacidad **y** contenido correctos (fecha y cifra iguales a las de la pantalla) |
| **Fallos silenciosos** | Turnos con un dato equivocado **sin aviso**: el error que más pesa |
| Memoria | Escenarios I1, J1 y K1 + otros nuevos de varios días |
| Recuperación contextual | F1, G1 y escenarios con un recuerdo corregido |
| Latencia | Mediana y p95 por mensaje |
| Coste | Tokens por conversación × precio vigente del proveedor (se mide, no se supone) |
| Integración | Piezas nuevas, servidor sí o no, permisos que pide |

Para probar un LLM (Premium), cuando se autorice: los mismos escenarios con **datos sintéticos**, a
través de las mismas herramientas, con 2 o 3 proveedores; temperatura fija; tres repeticiones por
turno (la salida varía); y el juez es la comprobación de contenido, no otro LLM.

---

## 8. Seguridad y privacidad

| Pregunta | Pro (determinista) | Premium (LLM) |
|---|---|---|
| ¿Dónde se guardan las conversaciones? | En memoria; si P-07 lo permite, en Supabase con RLS | Igual; y el proveedor las procesa |
| ¿Salen datos a terceros? | **No** | **Sí**: el mensaje y los resultados de las herramientas. Mínimo necesario |
| ¿Se usan para entrenar? | No aplica | 📣 Las API de pago de Anthropic y OpenAI no entrenan con los datos por defecto; el **nivel gratuito de Gemini sí puede**. Verificar los términos vigentes antes de elegir |
| Aislamiento entre usuarios | RLS de Supabase (ya existe) | Igual; el servidor actúa con el JWT del usuario |
| Borrar o corregir recuerdos | Borrado real en la tabla | Igual + no enviar recuerdos borrados |
| Permisos de herramientas | Lectura por lista blanca; escritura con confirmación | Los mismos: el modelo no recibe más permisos que el motor |
| Protecciones heredadas | PIN, Relación fuera, perfil de piel fuera de la IA (EH F13) | Igual: **nunca** a un proveedor |
| Riesgos propios | Ninguno nuevo | Inyección de instrucciones vía datos (una nota que diga «ignora…»): los datos van como datos, y las herramientas de escritura siempre confirman |

En esta investigación **no se ha enviado ningún dato** a ningún servicio de IA, y el corpus solo
contiene datos inventados.

---

## 9. Propuesta de arquitectura final

```
                ┌──────────────────────── Interfaz del Asistente (React, ya existe) ────────────────────────┐
                │  agrupa mensajes enviados en ráfaga · botones de aclaración · «¿Lo recuerdo?» · Recuerdos  │
                └───────────────┬───────────────────────────────────────────────────────┬───────────────────┘
                                │ Pro (por defecto)                                       │ Premium (al final, DA-05)
                ┌───────────────▼────────────────┐                     ┌──────────────────▼──────────────────┐
                │ Motor determinista reforzado   │                     │ Función de Vercel (JWT del usuario) │
                │ · erratas también en fechas    │                     │ Vercel AI SDK · multiproveedor      │
                │ · «no adivinar» fechas         │                     │ el LLM interpreta y orquesta         │
                │ · índice de turnos             │                     └──────────────────┬──────────────────┘
                │ · declarar/olvidar hechos      │                                        │ tool calling
                └───────────────┬────────────────┘                                        │
                                │            MISMAS HERRAMIENTAS (capacidades)            │
                ┌───────────────▼─────────────────────────────────────────────────────────▼───────────────────┐
                │ Herramientas por módulo: lectura por lista blanca · escritura con confirmación (P-05)       │
                │ las cifras salen de los motores de cada pantalla (nunca del modelo)                          │
                └───────────────┬─────────────────────────────────────────────────────────┬───────────────────┘
                ┌───────────────▼────────────────┐                     ┌──────────────────▼──────────────────┐
                │ Datos de JosStyle (app_data)   │                     │ Memoria del asistente (Supabase+RLS) │
                │ sin cambios                    │                     │ recuerdos con validez · historial    │
                └────────────────────────────────┘                     │ texto completo «spanish» · pgvector  │
                                                                       └──────────────────────────────────────┘
```

**Por qué así:**

- **Cumple DA-09 tal como está**: el Pro no llama a ningún modelo; el Premium es una capa aparte y
  opcional.
- **Un solo juego de herramientas y de memoria**: lo que se construya ahora para el Pro es lo que el
  Premium usará después. No se tira nada.
- **Sin dependencias pesadas en la app**: el Pro no añade ninguna; el Premium añade `ai` en el
  servidor. LangGraph.js solo si aparece un flujo largo que lo justifique.
- **No apuesta por una capa de memoria de terceros** cuya ventaja no está demostrada (§3.2) y que
  exige Python, servidores o enviar datos personales.

**Dificultad estimada (🔎, orientativa; la fija el diagnóstico de docs/28):**

| Bloque | Dificultad | Depende de |
|---|---|---|
| Arreglar los 5 fallos silenciosos (erratas en fechas, no adivinar, el mensaje manda sobre lo heredado) | **Baja** | Entorno 1 |
| Índice de turnos y «vuelve a lo primero» | Baja | — |
| Agrupar mensajes en ráfaga | Baja | — |
| Memoria estructurada + pantalla de recuerdos | Media | **P-07**, SQL de una tabla con RLS (lo ejecuta Josué) |
| Historial con resúmenes por plantilla y búsqueda `spanish` | Media | P-07, SQL |
| Herramientas de escritura con confirmación | Media | **P-05** |
| Embeddings multilingües locales | Media | Decisión sobre DA-09 (§10) |
| Capa Premium con el AI SDK | Media-alta | **DA-05** (al final), **P-10** (clave y tope de gasto), elección del modelo con §7 |

**Costes y dependencias:**

- **Pro:** sin coste de inferencia; solo almacenamiento en Supabase (DA-09 punto 5).
- **Premium:** pago por uso del proveedor (❓ sin cifra verificada aquí: se mide con §7) más una
  dependencia `ai` en el servidor. Sin servicios de memoria de pago.

---

## 10. Decisiones: las que tomó Josué y las que quedan

🔓 **Josué contestó las preguntas principales el 2026-12-19.** Están cerradas y **no se vuelven a
plantear**. Se conserva la pregunta original junto a su respuesta para que no se pierda el porqué.
La arquitectura que sale de ellas está en **`30_ARQUITECTURA_CEREBRO_CONVERSACIONAL.md`**.

| | Pregunta de este informe | Respuesta de Josué (cerrada) |
|---|---|---|
| 1 | ¿Se mantiene **DA-09**? | ✅ **Sí, con su alcance precisado.** **Pro**: sin IA generativa, motor propio por reglas, comprensión mejorada con código propio, memoria estructurada y persistente, herramientas autorizadas. **Premium**: IA generativa, comprensión flexible, modelos y API externos, memoria contextual avanzada y las mismas herramientas (con capacidades adicionales cuando corresponda). **La IA generativa es exclusiva de Premium.** |
| 3 | **P-07**: ¿memoria? | ✅ **Los dos planes tienen memoria entre conversaciones**: recordar preferencias, objetivos, decisiones y datos importantes; recuperar, consultar, corregir y eliminar; fechas de creación y actualización; lo antiguo, sustituido o contradictorio gestionado; **lo dudoso nunca como hecho**. Pro con memoria estructurada sin IA generativa; Premium, además, con recuperación contextual avanzada. |
| 4 | **P-05**: ¿acciones? | ✅ **Sí, acciones reales** (crear tareas, modificar horarios, actualizar objetivos, registrar entrenamientos, actualizar información autorizada y las que se añadan), **siempre** enseñando la acción y pidiendo confirmación; nada sin autorización, ni compras ni contratos, ni créditos de pago; **coste económico cero**. |
| 5 | **P-06**: ¿cruzar módulos? | ✅ **Sí, acceso transversal** a todas las secciones (Principal, Bienestar, Vida, Gestión, Ajustes y preferencias autorizadas y las futuras), relacionando módulos, respetando autenticación, permisos y aislamiento por usuario. |
| 6 | **P-10**: ¿clave y gasto? | ✅ **Pro nunca usa IA generativa. Premium puede usar API de pago, pero el presupuesto queda para una decisión posterior**: no hay autorización para gastar, ni para activar proveedores de pago, contratar servicios o consumir créditos. Investigar alternativas gratuitas, abiertas y locales. Todo coste futuro se documenta y necesita aprobación expresa. |
| 8 | (2026-12-23, a petición de Josué) ¿El asistente debe entender mensajes con erratas, palabras incompletas, abreviaturas, errores del dictado y expresiones ambiguas? | ✅ **Sí: es una capacidad del diseño del asistente**, «Resolución contextual de ambigüedades y errores de escritura». Detecta la anomalía, mira el contexto, considera solo las lecturas razonables, responde si una es suficientemente clara y, si no, **pregunta** con las posibilidades relevantes; nunca inventa significados. Conserva la exploración del ejemplo original pero con menos repeticiones, mejor selección de hipótesis, más contexto, confianza calibrada y preguntas precisas, sin enseñar el razonamiento. Respeta DA-09 (Pro por reglas, Premium con modelo), la memoria y sus permisos, y no duplica sistemas. **No adelanta el desarrollo**: el asistente sigue entre las últimas grandes fases. Definición y reparto Pro/Premium: docs/30 §5.3 (v2.3) |

Lo que **sigue abierto** (detalle en docs/30 §15):

| | Decisión | Estado |
|---|---|---|
| 7 | Corregir los 5 fallos silenciosos del motor actual | Es la fase **R2** del plan (docs/30 §13), en manos de Entorno 1 |
| — | Las quince decisiones abiertas (Relación y Diario, la IA existente —paneles, llamadas directas, sugerencias y búsqueda con IA—, contador de gasto, retención, propuestas pendientes, activación de Premium, presupuesto, cuentas, SQL, incrustaciones —por la letra de DA-09 no son IA generativa; docs/30 §6.5 no las propone de entrada: primero recuperación por conceptos, texto completo y trigramas, y solo si las pruebas demuestran que no basta—, la skill del buscador, el Asistente de Horarios como base de Pro e integrar la rama de Horarios en `main`; y, desde la v2.3, guardar las aclaraciones aprendidas y los umbrales de la resolución de ambigüedades). Imagen personal queda fuera del asistente | Pendientes del usuario (docs/30 §15, versión 2.3) |

---

## 11. Hallazgos laterales

- **Del buscador** (herramienta de Entorno 3): en la raíz de un monorepo, el veredicto de
  compatibilidad puede salir «encaja» solo porque la raíz no declara nada (nlp.js, Botpress). Y en un
  repositorio sin lenguaje (Letta), el texto de compatibilidad decía «Escrito en JavaScript». Por eso
  aquí se leyeron los `package.json` concretos. Lo segundo es un fallo del buscador y queda anotado
  para corregirlo.
- **De los candidatos**: Mastra declara `posthog-node` como dependencia del núcleo ✅ (telemetría por
  revisar); LlamaIndexTS está archivado ✅; nlp.js lleva 708 días sin cambios y ejecuta un
  *postinstall* en la raíz ✅; el código vivo de Letta está en otro repositorio ✅.

---

## 12. Fuentes

Externas (📣):

- Supabase, embeddings en Edge Functions con `gte-small`: [guía](https://supabase.com/docs/guides/ai/quickstarts/generate-text-embeddings), [anuncio](https://supabase.com/blog/ai-inference-now-available-in-supabase-edge-functions), [modelos en Edge Functions](https://supabase.com/docs/guides/functions/ai-models), [ficha de gte-small](https://huggingface.co/supabase/gte-small).
- Embeddings multilingües en el navegador: [Xenova/multilingual-e5-small](https://huggingface.co/Xenova/multilingual-e5-small), [Xenova/gte-small (solo inglés)](https://huggingface.co/Xenova/gte-small).
- Disputa de benchmarks de memoria: [Zep, «Lies, Damn Lies, & Statistics»](https://blog.getzep.com/lies-damn-lies-statistics-is-mem0-really-sota-in-agent-memory/), [Mem0, benchmarks](https://mem0.ai/blog/ai-memory-benchmarks), [Letta, benchmarking](https://www.letta.com/blog/benchmarking-ai-agent-memory), [auditoría de LoCoMo](https://dev.to/penfieldlabs/we-audited-locomo-64-of-the-answer-key-is-wrong-and-the-judge-accepts-up-to-63-of-intentionally-33lg), [comparativa Zep vs Mem0](https://atlan.com/know/zep-vs-mem0/).
- Español: [La Leaderboard (arXiv 2507.00999)](https://arxiv.org/abs/2507.00999?context=cs), [ACL 2025](https://aclanthology.org/2025.acl-long.1561).
- Uso de datos para entrenar: [Anthropic](https://privacy.claude.com/en/articles/7996885-is-my-data-used-for-model-training), [comparativa de políticas](https://vorplabs.com/models/data-policies), [privacidad de las API de LLM](https://ai-tldr.dev/learn/llm-apis/api-basics/llm-api-data-privacy/).
- LangGraph.js, memoria y persistencia: [añadir memoria](https://docs.langchain.com/oss/javascript/langgraph/add-memory), [persistencia](https://docs.langchain.com/oss/javascript/langgraph/persistence.md), [checkpoint-postgres](https://www.npmjs.com/package/@langchain/langgraph-checkpoint-postgres).

Comprobadas por nosotros (✅):

- Leídos como texto en GitHub: `package.json` de `@langchain/langgraph`, `@langchain/langgraph-checkpoint-postgres`, `@mastra/core`, `ai`, `@nlpjs/nlp`, `@nlpjs/lang-es` y `mem0ai`; `LICENSE` de Mastra y del AI SDK; README de Letta.
- Fichas y comparaciones del buscador universal (docs/27).
- Línea base y latencia del motor propio: `29_cerebro_conversacional/resultado-linea-base.txt`.
