# JosStyle — Documentación maestra consolidada

> **Qué es esto.** El resultado de analizar, en una sola pasada, TODA la documentación de fases,
> prompts y especificaciones que existía repartida en `HANDOFF.md` (586 líneas / ~164 KB),
> `CHANGELOG.md` (1117 líneas / ~196 KB), `ESPECIFICACION_AJUSTES_ENTREGA1.md` (954 líneas /
> ~62 KB) y el código real de `src/`, `api/` y `supabase/`, y consolidarla en una única
> especificación maestra, un orden de ejecución y una checklist global.
>
> **Estado: análisis y especificación. NO se ha implementado ninguna fase en esta sesión.**
> Ni un solo archivo de `src/`, `api/`, `supabase/` o `package.json` ha sido tocado.

---

## Cómo usar esta carpeta

Léela en este orden la primera vez. Después, entra directo al documento que necesites.

| # | Archivo | Qué contiene | Cuándo leerlo |
|---|---|---|---|
| 01 | [`01_ESPECIFICACION_MAESTRA.md`](01_ESPECIFICACION_MAESTRA.md) | La especificación funcional completa e integrada: visión, arquitectura real, modelo de datos, los 21 módulos uno a uno, los 8 sistemas transversales, el sistema de diseño, las reglas inviolables, la especificación de Ajustes (apartados 1–202) y el análisis de AXION (203–1300). | **Siempre, antes de tocar código.** |
| 02 | [`02_ORDEN_DE_FASES.md`](02_ORDEN_DE_FASES.md) | Las 9 líneas de trabajo ("tracks") identificadas, su historia real de versiones (v0.1 → v1.22.0), qué está cerrado y el **orden de ejecución propuesto** para todo lo que queda (bloques R0–R9). | Al decidir qué construir a continuación. |
| 03 | [`03_CONTRADICCIONES_DUPLICADOS_DEPENDENCIAS.md`](03_CONTRADICCIONES_DUPLICADOS_DEPENDENCIAS.md) | 22 contradicciones detectadas (con cuál gana y por qué), 14 duplicados (deliberados vs. reales) y 24 dependencias entre fases y bloqueos técnicos. | Antes de implementar cualquier cosa que toque Ajustes, Seguridad, Calendario, IA o el Dashboard. |
| 04 | [`04_INVENTARIO_ESTADO_ACTUAL.md`](04_INVENTARIO_ESTADO_ACTUAL.md) | Qué existe hoy, archivo por archivo y clave de datos por clave de datos, con la etiqueta **EXISTE / MODIFICAR / CREAR** para cada pieza del trabajo pendiente. | Al empezar a escribir código de una fase concreta. |
| 05 | [`05_CHECKLIST_GLOBAL.md`](05_CHECKLIST_GLOBAL.md) | ~470 casillas verificables que cubren absolutamente todo lo especificado en cualquiera de las tres fuentes, marcadas ✅ hecho / 🟡 parcial / ⬜ pendiente / ⛔ imposible o descartado. | Para comprobar que no falta nada, en cualquier momento. |
| 06 | [`06_ENTREGA2_ANALISIS.md`](06_ENTREGA2_ANALISIS.md) | **Entrega 2**: análisis de los 7 módulos nuevos (106 fases, 50 016 líneas) — dimensión real, solapamientos con lo ya construido, 7 contradicciones nuevas, orden de ejecución propuesto y **8 preguntas bloqueantes para Josué**. | Antes de empezar cualquier fase de la Entrega 2. |
| 07 | [`07_CHECKLIST_ENTREGA2.md`](07_CHECKLIST_ENTREGA2.md) | **3 761 casillas** de la Entrega 2, reordenadas ascendentemente por fase, con las reglas transversales de los 7 módulos. Todo ⬜: nada implementado. | Al implementar cualquier fase de la Entrega 2. |
| 08 | [`08_ESTILO_DE_HOMBRE_TECNICO.md`](08_ESTILO_DE_HOMBRE_TECNICO.md) | Documentación técnica de Estilo de hombre: qué existe, dónde está, con qué se conecta y qué no debe tocarse. ⚠️ **Se genera desde el código**, no se edita a mano. | Antes de tocar cualquier cosa de Estilo de hombre. |
| 09 | [`09_ESTILO_DE_HOMBRE_CIERRE.md`](09_ESTILO_DE_HOMBRE_CIERRE.md) | El informe de cierre del módulo (EH F65), **calculado** ejecutando la auditoría de cada fase. Dice qué está hecho, qué está bloqueado y quién decide. | Para saber en qué estado quedó Estilo de hombre. |
| 10 | [`10_SONIDOS_PARA_FL_STUDIO.md`](10_SONIDOS_PARA_FL_STUDIO.md) | El brief de los 46 archivos de audio (SO F2): qué es cada uno, cuánto dura y cómo debe sonar. 🏁 **Ya producidos** y en `public/sonidos/`; queda como la ficha contra la que se miden. | Si hay que rehacer o añadir un sonido. |
| 11 | [`11_ENTREGA3_ORDEN.md`](11_ENTREGA3_ORDEN.md) | **Entrega 3** (4 sept 2026): las **46 fases** de pulido y rediseño de Hoy, Calendario, Biblioteca, Productividad, Bienestar, Sueño, Nutrición y Estudios, con su línea en el documento original. | Antes de empezar cualquier fase de la Entrega 3. |
| 12 | [`12_ENTREGA4_FITNESS_ORDEN.md`](12_ENTREGA4_FITNESS_ORDEN.md) | **Entrega 4** (13 sept 2026): las **45 fases** de Fitness, con la línea de cada una. ⚠️ **El documento original va del revés**: la F45 lo abre y la F1 lo cierra. Aquí está el orden de construcción, y qué encontró el inventario de la F1. | Antes de empezar cualquier fase de la Entrega 4. |
| 13 | [`13_MOTION_SYSTEM_ORDEN.md`](13_MOTION_SYSTEM_ORDEN.md) | **Motion System** (4 oct 2026): las **21 fases** (F0–F20) del sistema de movimiento, con la línea de cada una. ⚠️ **Vienen desordenadas** (la F16 abre el archivo) y con repetidos: aquí está el orden de construcción. | Antes de empezar cualquier fase del Motion System. |
| 15 | [`15_ASISTENTES_MAESTRO.md`](15_ASISTENTES_MAESTRO.md) | **Asistentes, patrones y planes** (19 oct 2026): documento maestro del sistema de asistentes por reglas, el catálogo de patrones, la IA libre (al final) y los planes Demo/Pro/Premium (futuros). Sus documentos especializados, el **inventario de la Fase 1** (`15_asistentes/INVENTARIO.md`), la **especificación de los chatbots de la Fase 2** (`15_asistentes/ESPECIFICACION_CHATBOTS.md`) y el seguimiento están en [`15_asistentes/`](15_asistentes/). 🚨 **DA-09:** sin inferencia generativa salvo la IA libre Premium. | Antes de diseñar o construir cualquier asistente, patrón, función de IA o plan. |
| 16 | [`16_IMAGEN_PERSONAL_CICLO_POST_F65.md`](16_IMAGEN_PERSONAL_CICLO_POST_F65.md) | **Imagen personal, el ciclo posterior a la F65** (1 nov 2026): la reorganización en dos fases —A (correcciones) y B (la portada de seis tarjetas: Ropa, Cuidado, Pelo, Fragancia, Accesorios y Funcionamiento, con Hábitos y rutinas aparte)—. Qué se decidió, qué se hizo en cada etapa, **dónde está cada cosa ahora** (rutas, respuestas de «¿Dónde está esto?» y recorridos de la F51), qué está construido, qué falta y qué solo está catalogado. La F65 sigue congelada y `docs/09` no se toca. | Para saber cómo se navega hoy Imagen personal y qué cambió tras la F65. |
| 27 | [`27_BUSCADOR_HABILIDADES.md`](27_BUSCADOR_HABILIDADES.md) | **Buscador de habilidades** (18 dic 2026): herramienta compartida entre el investigador y el implementador — la herramienta de desarrollo `herramientas/buscador-habilidades/` (buscar, comparar y evaluar soluciones existentes: licencia, actividad, seguridad, compatibilidad), su protocolo y las investigaciones hechas, con su veredicto. No forma parte de la aplicación. | Antes de construir desde cero algo que quizá ya existe. |
| 28 | [`28_INTEGRACION_PROYECTOS.md`](28_INTEGRACION_PROYECTOS.md) | **Integración de proyectos externos (Entorno 3 — Implementador)** (18 dic 2026): el reparto vigente de los tres entornos, el análisis obligatorio antes de integrar, las reglas de seguridad, el método, la plantilla de diagnóstico y los diagnósticos hechos (`28_integraciones/`). | Antes de incorporar código, librerías o modelos de fuera. |
| 29 | [`29_CEREBRO_CONVERSACIONAL.md`](29_CEREBRO_CONVERSACIONAL.md) | **El cerebro conversacional del Asistente (Entorno 3, investigación)** (19 dic 2026): comparativa de candidatos (motor propio, Vercel AI SDK, LangGraph.js, Mastra, Mem0, Graphiti, Letta…), la línea base medida del motor actual con un corpus de español difícil (`29_cerebro_conversacional/`), la arquitectura de memoria propuesta y las decisiones pendientes (DA-09, P-05, P-06, P-07, P-10). Solo diagnóstico: nada instalado ni integrado. 🔁 R0: errata al principio (no estudió la rama de Horarios); la v1 está en `29_cerebro_conversacional/historico/`. | Antes de ampliar los asistentes, darles memoria o una capa de IA. |
| 30 | [`30_ARQUITECTURA_CEREBRO_CONVERSACIONAL.md`](30_ARQUITECTURA_CEREBRO_CONVERSACIONAL.md) | **Arquitectura del cerebro conversacional (Pro y Premium), versión 2.2 (R0, tras la segunda auditoría de Entorno 1; la 2.1 es el commit `efe70cd`; historial en `29_cerebro_conversacional/historico/HISTORIAL.md`)** (19 dic 2026): reutiliza la comprensión, el contexto, el borrador y el escritor protegido de Horarios (DEP-35, C-84, C-105–C-112), sin diario propio; fases R0–R10; las decisiones aprobadas (DA-09, P-05, P-06, P-07, P-10), dos motores sobre un núcleo común (herramientas, permisos, memoria, confirmación y diario de acciones), las tablas propuestas de Supabase con RLS, la recuperación sin IA en Pro, los flujos, las tecnologías elegidas y descartadas, la matriz de costes y privacidad, las fases, las pruebas, los riesgos y lo que falta autorizar. Diseño para que lo revise Entorno 1: nada implementado. | Antes de implementar cualquier parte del asistente. |
| F | [`FITNESS_DOCUMENTO_MAESTRO.md`](FITNESS_DOCUMENTO_MAESTRO.md) | **Fitness, la reorganización en ocho fases** (3 nov 2026): el documento maestro —estado verificado, decisiones D-01 a D-05, diferencias con lo deseado, fases, pendientes y registro de cambios—. Lo creó la Fase 1. | Antes de tocar Fitness |
| F | [`15_FITNESS/PLAN_DESARROLLO/`](15_FITNESS/PLAN_DESARROLLO/) | **Fitness, el plan de las ocho fases**: `PLAN_MAESTRO_FITNESS.md` (la instrucción inicial y los ocho prompts con las decisiones incorporadas) y `SEGUIMIENTO_FASES.md` (estado de cada fase, conflictos y protocolo «sigue»). ⚠️ El prefijo `15_` lo comparte con los asistentes (`15_ASISTENTES_MAESTRO.md`, `15_asistentes/`), pero **es otro proyecto**: esta carpeta es solo de Fitness. | Al decir «sigue» en Fitness |
| F | [`15_FITNESS/INFORME_AUDITORIA_FINAL.md`](15_FITNESS/INFORME_AUDITORIA_FINAL.md) | **Fitness, la auditoría final** (Fase 8/8, 6 nov 2026): las ocho fases comprobadas en el código, la integración entre sistemas, los datos y su compatibilidad, los defectos corregidos y lo que queda pendiente de Josué (PD-03, R1). | Antes de seguir trabajando en Fitness |
| — | [`MOTION_SYSTEM.md`](MOTION_SYSTEM.md) | Cómo se mueve JosStyle: la regla «todo lo nuevo hereda motion», los seis niveles, el presupuesto, el carácter de cada área, los ajustes y la arquitectura. | **Antes de añadir cualquier pantalla, tarjeta o botón.** |
| — | [`MOTION_MAP.md`](MOTION_MAP.md) | Cada elemento que se mueve (o debería), con su ficha. ⚠️ **Se genera desde `src/lib/motionMapa.js`**, no se edita a mano. | Para saber cómo se mueve algo concreto. |

---

### Especificaciones en bruto

`especificaciones/` contiene la **transcripción íntegra e intocable** de la Entrega 2, dividida por
módulo, más el archivo original completo sin editar
(`ORIGINAL_JC_FITNESS_ESTILO_DE_HOMBRE.txt`). Nunca se resume ni se recorta ahí; las conclusiones
van en `docs/`. La Entrega 1 sigue en `ESPECIFICACION_AJUSTES_ENTREGA1.md`, en la raíz.

---

## Estado del proyecto en una línea

`package.json` **v3.68.0**. 🏁 **Entrega 2 CERRADA: 110 de 110** — ME, BI, AR, FO, RA y HT
**cerrados**, 🏁 **Sonido 5/5** (la F2, la biblioteca, la cerró la otra conversación: los 46 archivos
están en `public/sonidos/` y en `main`) y 🏁 **Estilo de Hombre CERRADO: 65/65**.
🏁 **Y la Entrega 3 también: 46 de 46.**
El Prompt Maestro de 21 fases está **cerrado**; los bloques Ajustes (A1–A7),
Navegación por áreas (N1–N4) y Personalización Visual Extrema (V1–V4) están **cerrados**; el
Calendario Universal está en **Fase 3 casi completa** (quedan las estadísticas temporales y la personalización avanzada; R2.3 y R2.4 hechas en la v3.2.0); Seguridad Centralizada, Dashboard–Centro de Control
y Optimización móvil están **construidos con pendientes documentados**; **AXION (≈1100 apartados) no
se ha empezado y está explícitamente bloqueado** hasta una conversación de diseño con Josué.
**Desde la v1.23.0 todo se compila y se prueba de verdad** con `bash scripts/verificar.sh`: build de
Vite, 11 061 comprobaciones de Node, 1 408 casos de renderizado, 12 reglas invariantes y 450 sobre la
aplicación real en Chromium. ⚠️ **Lo que sigue sin comprobarse es el móvil de Josué**: Supabase real,
la sincronización y el aspecto en su iPhone (bloque R1).

---

## Nota de nomenclatura (leer una vez) — RESUELTA

El proyecto llegó a acumular **cinco nombres**: *JC Fitness*, *JC Lifestyle*, *JC STYLE*, *JosStyle*
y *Sistema Operativo Personal de Josué*; la interfaz, para rematarlo, no usaba ninguno de los cinco
y se presentaba como *"Mi Sistema Personal"*.

**Josué lo ha decidido (v1.27.0): el nombre oficial y definitivo es *JosStyle*.** Los demás quedan
como referencias históricas. Se usa en la interfaz, en esta documentación y en el desarrollo, salvo
que una especificación concreta indique expresamente otro nombre.

Qué se renombró y qué se dejó como estaba (el despliegue en Vercel y el icono ya instalado en el
iPhone tienen efectos reales que el código no debe cambiar solo): ver `03_CONTRADICCIONES...` →
**C-21**, y la decisión literal en `06_ENTREGA2_ANALISIS.md` → **D2-08**.

Dentro de `especificaciones/` siguen apareciendo los nombres antiguos: es la transcripción literal
de lo que escribió Josué y **no se toca** (regla 47).

---

## Reglas de mantenimiento de esta carpeta

1. **Estos documentos no sustituyen a `HANDOFF.md` ni a `CHANGELOG.md`** — los consolidan e
   indexan. `CHANGELOG.md` sigue siendo el registro histórico turno a turno; `HANDOFF.md` sigue
   siendo el documento que Josué pasa de una conversación a otra.
2. **`ESPECIFICACION_AJUSTES_ENTREGA1.md` es intocable** — es la transcripción literal de lo que
   Josué pegó. Nunca se resume ni se recorta ahí; las conclusiones van aquí.
3. Al **terminar una fase**, actualizar en este orden: `05_CHECKLIST_GLOBAL.md` (marcar casillas) →
   `02_ORDEN_DE_FASES.md` (mover el bloque a "cerrado") → `04_INVENTARIO...` (EXISTE/MODIFICAR/CREAR)
   → `CHANGELOG.md` y `HANDOFF.md` como siempre.
4. Si **llega una Entrega 2** (o posterior) de la memoria de ~1200 apartados: transcribirla íntegra
   en `ESPECIFICACION_<MODULO>_ENTREGA<N>.md` en la raíz, y **volver a correr este análisis** para
   reintegrarla aquí — no parchear estos documentos a trozos.
5. `CLAUDE.md` en la raíz es el punto de entrada automático para cualquier sesión futura de Claude
   Code. Si cambia algo estructural de esta carpeta, actualizarlo.
