# CLAUDE.md — JosStyle

> Núcleo permanente para cualquier sesión de Claude Code. **Léelo entero antes de escribir código.**
> El texto íntegro anterior (4600 líneas) está en `docs/claude/CLAUDE.original-2026-11-27.md` (el de `main`) y en
> `docs/claude/CLAUDE.horarios-rediseno-original-2026-11-22.md` (el de la rama de Horarios), y troceado por temas
> en `docs/claude/` (índice: `docs/claude/00_INDICE.md`). Esos archivos **no se cargan solos**: se leen cuando la
> tarea toca su tema. Nunca convertirlos en imports con `@` ni nombrarlos CLAUDE.md.

## Qué es esto

**PWA personal** ("sistema operativo personal") para **Josué**, 16 años: salud, sueño, nutrición, fitness,
estudios, negocio, economía, productividad, objetivos, diario, biblioteca, relación (privada), bienestar digital,
fe, calendario, estadísticas, predicciones y logros. La IA **analiza y sugiere, nunca decide**.

**El nombre oficial es JosStyle.** *JC Fitness*, *JC Lifestyle* y *JC STYLE* son históricos (`CHANGELOG.md`,
`especificaciones/`): no se usan en código, documentación ni interfaz nuevos.

**Estado (2026-12-05):** `main` en **v3.162.0** (Horarios: entregas A y A-bis, PR #6, publicado);
`claude/horarios-rediseno` en **v3.164.3** (12 commits más, sin integrar ni publicar); `claude/horarios-fase3-compacto` en
**v3.165.0** (la Fase 3 de Horarios, sin integrar ni publicar); `claude/horarios-fase4-constructor` en **v3.166.0** (la
Fase 4, Constructor manual, sin integrar ni publicar). Manda el `package.json` de la
rama en la que se trabaje. Vite + React 18 + Tailwind + Supabase + función serverless en Vercel que hace de proxy a
Anthropic.

## Estado de los ciclos (no reabrir)

- 🏁 Entrega 2 cerrada (110/110), Entrega 3 cerrada (46/46), **Entrega 4 Fitness cerrada (45/45): no hay F46** (C-49).
- 🏁 **Motion System SELLADO (F0–F20, v3.150.0): no hay F21.** Lo nuevo entra como extensión dentro de su arquitectura.
- 🏁 **Estilo de hombre / Imagen personal CONGELADO** (EH F65): solo correcciones; la F65, `docs/09` y `cierre.js` no
  se tocan. Horario Top (HT F1–F12) y Sonido cerrados; **el rediseño de Horarios va aparte (sección Horarios)**.
- Ramas activas: **`claude/fitness-rediseno`** (rediseño en 8 fases, cerrado en código; queda PD-03 y R1),
  **`claude/imagen-personal-integracion`** (B1–B9; **fusionarla en `main` lo autoriza Josué**) y
  **`claude/horarios-rediseno`** (línea técnica de Horarios; **integrarla en `main` lo autoriza Josué**). Imagen
  personal no se toca desde Fitness (D-01).
- Pendiente: lo que Josué decida de Horarios (revisión de la Fase 3 en el iPhone, R-1 a R-3, instalación e integración en
  `main`, Fase 4), AXION (aplazado) y lo que Josué abra. Detalle: `docs/claude/07_estado_actual_y_pendientes.md` y `docs/claude/11_horarios.md`.
- 🚨 **Antes de construir, mirar qué existe ya en `src/views/` y `src/lib/`** (Fitness: `MAPEO_EXISTENTE` en
  `src/lib/fitness.js`). **Antes de crear un archivo o un nombre exportado, buscarlo en todo el proyecto.**

## Decisiones cerradas de Josué (no reabrir) — `docs/06_ENTREGA2_ANALISIS.md` §7

| | Decisión |
|---|---|
| **D2-01** | Sonido y Rachas son DOS módulos independientes. |
| **D2-02** | No sobregamificar: nada de puntos, niveles ni monedas en Bienestar; XP y niveles solo en Sonido/Rachas. (Los rangos de Fitness son medida física, no premio: C-33.) |
| **D2-03** | Amazon: arquitectura sí, afiliación no. Ni catálogo, productos, API ni enlaces inventados. |
| **D2-04** | Contenido educativo: estructura ahora, contenido después. |
| **D2-05** | Orden confirmado, Estilo de Hombre al final. |
| **D2-06** | AXION se aplaza y no bloquea. |
| **D2-07** | Inicio, Buscador y Módulos son un solo sistema: prohibida una cuarta lista de "qué se ve en Inicio". |
| **D2-08** | El proyecto se llama JosStyle. |

**Regla 49 matizada por Josué (2026-09-13): "no me preguntes, porque si no paras el flujo".** Una contradicción se
resuelve con **la lectura que respeta las dos partes**, se anota en `docs/03` con su motivo, **se sigue** y se le
cuenta al cerrar. Solo se para lo que no se puede hacer sin él (SQL que ejecuta él, cuentas): eso es una dependencia.

## Las 12 reglas que más se rompen (las 49 en `docs/01_ESPECIFICACION_MAESTRA.md` §11)

1. **Una fase cada vez**: nunca varias a la vez ni adelantar la siguiente (encadenarlas sí, ver Operación).
2. **`COLORS` es un singleton mutable.** Nunca `const { x } = COLORS`, ni un segundo sistema de tokens, ni un hex
   suelto fuera de `tokens.js`.
3. **Todo overlay `fixed inset-0` va con `createPortal(..., document.body)`.**
4. **En `App.jsx`, todos los `useEffect` y `aplicarTema()` van ANTES de los `return` condicionales.**
5. **`saveData` sobrescribe, no fusiona** (guardar `ajustes` exige el paquete completo). **`loadData` no fusiona con
   el default:** campo nuevo = `{ ...DEFAULT_X, ...guardado }` **y su línea en el normalizador**.
6. **Relación nunca sale de su sitio:** `PinGate` sobre el módulo, fuera del export, fuera de `currentState`, y en el
   Calendario solo si está desbloqueada en la sesión.
7. **La IA nunca se dispara sola**: siempre a un toque explícito; nunca añade objetivos; nunca objetivos calóricos o
   de peso estrictos; `AVISO_DOCTRINAL` obligatorio en Fe.
8. **Nunca simular una función que no existe**: ni controles decorativos, ni cifras inventadas, ni "próximamente".
9. **Nunca notas internas de desarrollo** ("Fase X", "queda pendiente") en pantallas que ve Josué.
10. **Exactamente 5 pestañas** (Inicio · Bienestar · Vida · Gestión · Ajustes). Un módulo nuevo entra en un área.
11. **Nunca duplicar el dato de otro módulo en el Calendario**: derivado y de solo lectura; nunca materializar
    ocurrencias de un recurrente.
12. **Josué despliega vía Vercel, no Replit.** Las menciones a Replit son historia: no reabrirlas.

## Cambio mínimo y robustez (si choca con otra regla, manda la otra)

1. Lo suficiente, y entero: lo que pide la tarea, completo, y nada más.
2. Lo del proyecto antes que lo nativo, y lo nativo antes que una dependencia (comprobando firma y retorno).
3. Entre dos soluciones iguales, la que aguanta los límites: `null` no es cero, fechas en local, datos corruptos, sin conexión.
4. Nunca recortar validación, seguridad, privacidad, accesibilidad, errores ni lo que evita perder datos.
5. El alcance incluye lo que el cambio obliga a tocar (llamantes, normalizador, mapas, auditorías, recorrido, docs).
   Arreglar la causa; nunca aflojar una comprobación para que pase.
6. Lo que la tarea no pide no cambia; lo guardado conserva ids, claves y campos. Una comprobación vieja se da la vuelta, no se borra.
7. **Terminado es `bash scripts/verificar.sh` en verde.** Explicar un fallo no autoriza a subir a `main`.

## Seguridad, privacidad y datos

- Ni un secreto en el frontend (`client_secret`, tokens, claves). RLS de toda tabla: **`auth.uid() = user_id`**, nunca
  la permisiva `auth.uid() IS NOT NULL`. Un bucket aísla por la primera carpeta = `auth.uid()`.
- **`currentState` es también el contexto de la IA**: `estiloHombre` va **fuera** (se exporta aparte); el perfil de
  piel y la sensibilidad **nunca** viajan a la IA; las notas privadas tampoco.
- **DA-09:** análisis, motores, asistentes y chatbots sin inferencia generativa ni claves de IA; solo la IA libre
  Premium, al final. Los 12 `AIPanel` no se tocan sin decisión aparte. Errores de IA con `estadoDeErrorIA`.
- `/api/ask-ai` **ya exige sesión** (401 sin token, desde 2026-09-04); lo abierto es que el límite por usuario vive en memoria.
- Una foto se guarda como **camino**, nunca como URL firmada (caduca en una hora). Una foto o archivo se elige con
  `SelectorDeArchivos`.
- Lo que no se pudo cargar no se guarda (`saveData` bloquea esa clave); borrar va por la papelera (`eliminarConPapelera`).

## Git, `main` y producción

- Josué **no tiene ordenador**: todo desde el iPhone; comandos simples, uno a la vez.
- **Despliega con Vercel desde `main`**; el trabajo llega a `main` desde la sesión (no por subida web de zips). Si dice
  *"la web sigue igual"*, mirar en qué versión está `main`.
- 🔀 **Dos sesiones pueden compartir `main`** (rota cuentas de Claude con `HANDOFF.md`): **antes de construir y antes de
  cada empuje, `git fetch origin main` y rebase encima.** Nunca pisar lo suyo.
- **A `main` solo con `bash scripts/verificar.sh` en verde.** Con verde, se sube sin pedir permiso, salvo que la tarea
  diga "sin commit ni push" o la rama requiera su autorización (Imagen personal, Horarios).
- `.claude/settings.json` **permite** Bash, leer y editar archivos, tareas, `send_later`, `update_trigger` y leer GitHub;
  **prohíbe** empujes forzados, borrar ramas remotas o `main`, tocar `.git` y borrados masivos. Lo permitido se ejecuta
  sin pedir confirmación; **lo prohibido no se intenta por otro camino**.
- Solo Josué puede: ejecutar SQL (se le da el texto exacto y una consulta de comprobación), registrar cuentas, DEP-29
  (Google/Outlook, aplazado), DEP-30 (service worker, al final), el límite de IA en servidor y AXION. No se le vuelven a
  proponer hasta que él lo pida. **C-32 está resuelta** (no hay zoom en su iPhone): no se reabre.
- **Supabase, tres escalones que no se mezclan:** laboratorio local (Postgres + PostgREST de `verificar.sh`: lo usa
  Claude) → Supabase independiente de pruebas (solo con autorización expresa de Josué para ese paso) → producción (el
  SQL lo ejecuta solo él, con su autorización). Nada de pruebas toca producción ni al revés.

## Horarios — rediseño en 8 fases (detalle y fuentes: `docs/claude/11_horarios.md`)

- **Fases (C-91):** las ocho de `docs/17` §13. 1 y 2, parciales; **3 terminada con limitaciones documentadas** (diseño en
  `docs/20`; implementación en `claude/horarios-fase3-compacto`, `26dfd1e`, auditoría con conclusión B, sin probar en el
  iPhone ni publicada; R-1 a R-3 sin corregir); **4 terminada con limitaciones documentadas** (`docs/21`, rama
  `claude/horarios-fase4-constructor`, sin probar en el iPhone ni publicada); 5–8 sin empezar. **Una entrega técnica (A, A-bis, E1, E1-R, bloque 1, E2-0, B…) no completa
  ninguna fase funcional.** La Fase 3 no puede terminar dejando horarios que no se puedan rellenar (el editor actual sigue).
- **En Horarios se sigue trabajando en manual** (C-91, `docs/17` §15) hasta que exista el sistema de trabajo autónomo, que
  es el requisito de entrada de la Fase 4: un paso por encargo y nada de encadenar fases ni bloques de Horarios; ni commit, push, merge, `main` ni despliegue sin su autorización expresa. Prevalece sobre
  «Encadenar sin parar».
- 🛡 **`horarioTop` solo lo escribe su escritor protegido** (`src/lib/escritorOperaciones.js`, DEP-35): `saveData` y su cola
  rechazan `horarioTop` y `horarioBorradores`; un cambio que toque el horario **y** Estudios o la papelera va en **una**
  operación (`guardarOperacionProtegida` de `App.jsx`). Igual con `horarioVersiones:*` (DEP-31) y `horarioGuardia:*` /
  `horarioAparatos*` (DEP-34). Quitar esos rechazos o escribir esas claves por otro camino rompe la protección.
- **C-84:** en Horarios no se guarda en el aparato nada pendiente de sincronizar (lo no confirmado vive en memoria). No es
  regla global: en el resto sigue C-71, que excluirá las claves de Horarios.
- **Instalación (D3, C-90):** `supabase/horarios-instalacion.sql`, **generado** por `scripts/generar-instalacion-horarios.mjs`
  y nunca editado a mano: R1 + red de rescate (**solo `horarioTop`**, D1 b) + P4, en una transacción y **antes de publicar**.
  Como Vercel publica desde `main`, **integrar `claude/horarios-rediseno` en `main` exige antes esa instalación en producción**.
- ⛔ **Prohibido en producción:** ejecutar `supabase/horarios-protegido-deshacer.sql` (borra todas las copias) e instalar
  `supabase/horarios-regla-revision.sql`. Vuelta atrás: quitar P4 → versión anterior en Vercel → quitar la red; R1 se queda.
- **Estado:** bloque 1 probado solo en laboratorio; **E2-0 hecho** en un Supabase independiente (2026-11-22, 45/45, evidencia
  fuera del repositorio); **en producción, nada instalado**. Abiertos (los decide Josué): TP-4, TP-12, D6/D7, E1-S/E1-P, E3 y
  si versiones y papelera de la Fase 3 necesitan la entrega B.
- Excepción **H-18 / C-87**: las copias apartadas y el registro de operaciones sí tienen tablas propias
  (`supabase/horarios-protegido.sql`), contra «el horario no va a Supabase» (HT F2).
- En `main` las fuentes van atrasadas (`docs/19` hasta §18.12, sin C-84…C-91 ni DEP-35): **leerlas en
  `origin/claude/horarios-rediseno`**.

## Operación y comunicación

- **Encadenar sin parar** (salvo Horarios hasta cerrar su Fase 3: ver su sección): construir, verificar, subir y
  seguir con la siguiente; al cerrar cada fase o tarea, dejar programada la continuación con `send_later`. El límite de uso de su cuenta se le dice, no se disimula.
- 🔔 **Aviso al móvil** con `PushNotification` (cargar con `ToolSearch` `select:PushNotification`; `status: "proactive"`)
  al terminar cada tarea o bloque con entidad propia, y en cuanto aparezca un problema que impida seguir. Una línea de
  menos de 200 caracteres que empieza por «JosStyle ·» y dice qué terminó y su resultado; nunca por pasos internos,
  nunca dos veces, justo antes del mensaje final; si no se envía, no se reintenta.
- **Al terminar, decirle siempre qué se ha hecho y hasta dónde se ha llegado.** Prioriza entregarle lo actualizado.
- Cuando reporte un fallo, **pedirle el mensaje de error exacto** antes de asumir nada (R1).
- 🔗 **Enlace de cada Preview (regla permanente de Josué, 2026-12-05):** al terminar una fase, bloque o tarea que genere
  una Preview nueva, el informe final lleva **la URL real del despliegue** (la de Vercel para ese commit, sacada de los
  despliegues de GitHub, `gh api repos/<repo>/deployments` y sus `statuses`), comprobando **rama, commit, que terminó en
  `success`, y qué fase y versión contiene**. Lo que no se pueda comprobar (la Preview pide inicio de sesión en Vercel, las
  variables de entorno, a qué Supabase apunta) se dice expresamente. Una URL antigua no vale por seguir funcionando.
  Detalle: `docs/claude/03_contexto_operativo.md`.

## Motion System — SELLADO (reglas completas: `docs/claude/01_estado_entregas_y_motion.md`)

- El movimiento sale de **`src/lib/motion.js`** y sus piezas (`motion.jsx`, `Presencia`, `useFlip`, `ListaAnimada`,
  `Plegable`, `CifraQueCambia`, `animarOrquestado`…). **Ningún componente escribe el suyo. Sin librería de animación.**
- 🔒 **MOTION SYSTEM — SEALED** (F20, `src/lib/contratosMotion.js`). Las tres reglas permanentes, literales porque
  `test-motion-f20` las busca aquí (`reglasSinEscribir`) — **no reescribirlas**:
  - 🚨 **ANTES DE CREAR MOTION NUEVO, SE BUSCA EL PATRÓN QUE YA EXISTE** (apartado 54): si existe, se reutiliza.
  - 🚨 **MOTION ES INFRAESTRUCTURA, NO DECORACIÓN** (apartado 55).
  - 🚨 **UNA FUNCIONALIDAD NUEVA SE INTEGRA EN EL LENGUAJE QUE YA EXISTE** (apartado 62).
  - Empezar por **`docs/MOTION_SYSTEM.md` §0**.
- **Reducir no es apagar**: «Reducir movimiento» lleva a Reducido; solo «Sin movimiento» (`data-motion='off'`) anula.
- `docs/MOTION_MAP.md` **se genera, no se edita**. Un token nuevo va a `motion.js` **y** a `index.css`. Ni un z-index con
  número. **`test-motion-f20` tiene que seguir diciendo SEALED.**

## Verificación

- **`bash scripts/verificar.sh` antes de dar por terminada cualquier fase** (build de Vite, pruebas de Node, banco de
  renderizado, reglas invariantes y `scripts/test-app-real.mjs` en Chromium). Las cifras se cuentan de una pasada verde, no se arrastran.
- 🚨 **Una fase está hecha cuando se ve y se usa en la aplicación**, no cuando pasa su prueba de Node.
- **R1 — lo que las pruebas no cubren:** Supabase real, sincronización entre dispositivos, permisos del navegador, el
  aspecto en el iPhone y el recorrido tocando la pantalla. Se dice, no se da por bueno.
- Una sección del recorrido se lanza sola con `scripts/recorrido-parcial.mjs` (no sustituye a `verificar.sh`).

## Al terminar una fase

1. Marcar casillas en `docs/05_CHECKLIST_GLOBAL.md`.
2. Mover el bloque en `docs/02_ORDEN_DE_FASES.md`.
3. Actualizar `docs/04_INVENTARIO_ESTADO_ACTUAL.md`.
4. Añadir la entrada a `CHANGELOG.md` y actualizar `HANDOFF.md` — **nunca generarlos de cero**.
5. Subir la versión menor en `package.json`.
6. Verificar con `esbuild` si el entorno lo permite; si no, decirlo con honestidad.

## Documentación del proyecto: qué leer

| Necesitas... | Lee |
|---|---|
| Entender el proyecto entero | `docs/01_ESPECIFICACION_MAESTRA.md` |
| Qué construir a continuación | `docs/02_ORDEN_DE_FASES.md` |
| No romper algo ni repetir un debate cerrado | `docs/03_CONTRADICCIONES_DUPLICADOS_DEPENDENCIAS.md` |
| Qué archivo tocar | `docs/04_INVENTARIO_ESTADO_ACTUAL.md` |
| Que no falte nada | `docs/05_CHECKLIST_GLOBAL.md` |
| Entrega 3 (cerrada) | `docs/11_ENTREGA3_ORDEN.md` |
| Entrega 2 | `docs/06_ENTREGA2_ANALISIS.md` y `docs/07_CHECKLIST_ENTREGA2.md` |
| Fitness (Entrega 4 y rediseño) | `docs/12_ENTREGA4_FITNESS_ORDEN.md`, `docs/FITNESS_DOCUMENTO_MAESTRO.md`, `docs/15_FITNESS/PLAN_DESARROLLO/` |
| Motion | `docs/13_MOTION_SYSTEM_ORDEN.md`, `docs/MOTION_SYSTEM.md` |
| Asistentes, IA o chatbots (DA-09) | `docs/15_ASISTENTES_MAESTRO.md`, `docs/15_asistentes/` |
| Imagen personal | `docs/16_IMAGEN_PERSONAL_CICLO_POST_F65.md`, `docs/08_ESTILO_DE_HOMBRE_TECNICO.md` (generado) |
| Horarios (rediseño) | `docs/17` (objetivo y 8 fases), `docs/18` (auditoría), `docs/19` (arquitectura), `docs/20` (diseño de la Fase 3), en su versión de `origin/claude/horarios-rediseno` |
| Especificación literal (🔒 intocable) | `especificaciones/`, `ESPECIFICACION_AJUSTES_ENTREGA1.md` |
| Historia | `CHANGELOG.md`; `HANDOFF.md` (secciones numeradas desactualizadas, C-20) |

`docs/00_INDICE.md` es el índice completo de `docs/`.

## Reglas y lecciones detalladas por tema (leer cuando la tarea lo toque)

| Si vas a tocar... | Lee |
|---|---|
| Movimiento, animaciones, gestos, capas | `docs/claude/01_estado_entregas_y_motion.md` |
| Decisiones, reglas, cambio mínimo (texto completo) | `docs/claude/02_decisiones_reglas_cambio_minimo.md` |
| Autonomía, avisos, forma de trabajar con Josué | `docs/claude/03_contexto_operativo.md` |
| Pruebas y cierre de fase | `docs/claude/04_verificacion_y_cierre_de_fase.md` |
| Navegación, hubs, Ajustes · Perfil | `docs/claude/05_entrega3_y_navegacion.md` |
| Fitness | `docs/claude/06_fitness_lecciones.md` y `docs/claude/07_estado_actual_y_pendientes.md` |
| Qué está pendiente ahora | `docs/claude/07_estado_actual_y_pendientes.md` |
| Hoy, Calendario, Biblioteca, Productividad, Sueño, Nutrición, Estudios, Horario, Tareas | `docs/claude/08_lecciones_e3_ge_as_nav.md` |
| Estilo de hombre / Imagen personal, Horario Top, Sonido | `docs/claude/09_estilo_de_hombre.md` |
| Sonido, Rachas, Horario, buckets de Storage | `docs/claude/10_sonido_rachas_horario_eh_buckets.md` |
| Rediseño de Horarios, Supabase de pruebas/producción, `horarioTop` | `docs/claude/11_horarios.md` |
