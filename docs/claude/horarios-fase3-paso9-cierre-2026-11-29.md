# Horarios · Fase 3 · Paso 9 — Auditoría final y cierre

Encargo de Josué del 2026-11-29, en la rama `claude/horarios-fase3-compacto`. Es una auditoría independiente de lo acumulado
en los pasos 0 a 8, con las correcciones que caben en su alcance.

Sin commit, push, PR, merge ni despliegue. Sin SQL ni Supabase. No se ha empezado la Fase 4.

**Conclusión: C. La Fase 3 no está terminada** (ver §13). Lo construido funciona y está protegido. Pero faltan piezas que la
Fase 3 incluye (B2 de C-91 y `docs/20` §7) y que ningún encargo ha construido, y quedan decisiones de Josué que condicionan
el cierre.

Leído para la auditoría:
- `docs/17` (§8, §13–§15 y el Anexo §8), `docs/19` (§6.5, §18.7 y §18.9) y `docs/20` (§2–§7 y §11);
- `docs/03` C-91 y C-92 con todas sus continuaciones;
- `docs/claude/11_horarios.md`;
- los informes de los pasos 0, 0b y 1 a 8;
- `git status` y `git diff`.

## 1. Estado real de cada parte de la Fase 3

Las partes son las de B2 de C-91 («Fase 3 · Nueva interfaz») y `docs/20`:

| Parte | Estado | Dónde |
|---|---|---|
| Capa de lectura: estados, grupos y acciones | ✅ Terminada | Paso 1 · `estadosHorario.js` |
| Comprobación N-1 al activar (y al recuperar del archivo) | ✅ Terminada | Paso 2 · `activarHorario.js` |
| Mis horarios: navegación, grupos, «Editar» con el editor de siempre (también sobre un desactivado) | ✅ Terminada | Paso 3 · `MisHorariosView.jsx` |
| Activar, Desactivar, Archivar, Recuperar (vuelve desactivado) y Duplicar (desactivada) | ✅ Terminada | Paso 4 · `gestionHorarios.js` |
| **Cambiar nombre y fechas** | ❌ **No existe en ninguna pantalla** | `docs/20` §7.3; el paso 0b lo ponía en el paso 4, que no lo hizo |
| **Eliminar** desde Mis horarios | ⚠️ Parcial: solo en Opciones avanzadas del editor (permanente, con confirmación) | C-92 punto 2: «Eliminar» sigue como hoy |
| Crear un horario (desactivado) desde Mis horarios | ✅ Terminada | Paso 5 |
| Crear desde Horario | ⚠️ Nace **activo** (contra C-92 punto 4). Pendiente de Josué | C-92 · paso 5 |
| Vista Día (la agenda conjunta) | ✅ Terminada | Paso 6 · `lineaDeTiempoDia.js` |
| Vista Semana (la agenda conjunta, lista por días) | ✅ Terminada | Paso 7 · `semanaHorario.js` |
| Hoy | ✅ Conjunta desde este paso (antes enseñaba un solo horario) | Paso 9 |
| Selector «Horario que editas» | ✅ Terminado | Paso 8 |
| Versiones manuales: guardar, ver, recuperar con copia previa | ✅ Terminadas | Paso 8 · `versionesHorario.js` |
| Renombrar y eliminar una versión tuya | ❌ No hecho (el escritor lo permite; no hay pantalla) | `docs/20` §11.4 |
| Papelera de horarios | ⏸ Aplazada hasta E1-P (C-92 punto 2). **Está abierto si la Fase 3 se cierra sin ella** | C-92 |
| «Ver solo este» | ❌ No hecho. Pendiente de Josué | `docs/20` §7.4 |
| Cierre de lo construido: lo duplicado de la pantalla antigua, «Semanas A/B» (TP-5), los barridos | ❌ No hecho | Paso 10 del orden del paso 0b |
| Editor actual integrado (ningún horario se queda sin poder rellenarse) | ✅ Se cumple | C-91 B2 |

## 2. Auditoría funcional

Comprobado en el código y con pruebas:

**Gestión**
- **Mis horarios, grupos y los cinco estados** (`activo`, `activo_no_vigente`, `activo_caducado`, `desactivado`,
  `archivado`). Salen de `estadosHorario.js`, que es lo único que los decide.
  - Pruebas: `test-estados-horario` (139), `test-mis-horarios-vista` (94) y MH3 en Chromium.
- **Activar y desactivar.** Activar pasa por `aplicarAccionDeGestion` → `activarHorarioComprobado` (N-1). Con coincidencias
  nuevas, no activa y dice con qué coincide; no hay «activar igualmente».
  - Pruebas: `test-activar-horario` (129), `test-gestion-horarios` (209) y MH4.
- **Archivar y recuperar.** Recuperar devuelve **desactivado**, tanto en Mis horarios como en los dos «Restaurar» de Horario
  (paso 4). MH4 lo comprueba en las dos pantallas.
- **Duplicar desde los dos sitios:**
  - Mis horarios deja la copia **desactivada**.
  - Opciones avanzadas la deja **archivada** (`duplicarHorario`, GE F2).
  - Ninguno activa nada. La diferencia está documentada (C-92 · paso 4) y la decide Josué (§6).
- **Crear.**
  - Desde Mis horarios, desactivado, con el formulario y la creación de siempre. El editor se abre cuando el guardado ha
    llegado.
  - Desde Horario, activo y sin clases. Sin clases no coincide con nada, pero no cumple «nacen desactivados» (§6).
- **Edición.** Es el editor de siempre, sobre el horario elegido («Horario que editas») o sobre el que abre Mis horarios.
- **Versiones.** Guardar (solo lo confirmado), ver, recuperar con la copia `restauracion` antes, y no repetir una igual.
  - Pruebas: `test-versiones-horario` (134), `test-versiones-horario-vista` (34) y MH8 (73).

**Agenda**
- **Un solo motor.** Día (`lineaDeTiempoDelDia`) y Semana (`semanaDeLaAgenda`) componen `resolverDia`. Hoy usa
  `contextoTemporal`, que también resuelve con `resolverDia`.
  - Desde este paso, Hoy no filtra por horario. `test-hoy` (83), `test-agenda-dia` (50) y `test-cierre-fase3-horarios`.
- **La agenda conjunta, de los horarios activos y vigentes.** Los desactivados, los archivados y los que están fuera de su
  `desde`–`hasta` no salen.
  - Pruebas: MH6, MH7 y MH9, y las suites de Día y Semana (93 y 93).
- **Coincidencias:**
  - Externas (entre horarios) e internas (dentro del mismo): se calculan y no se guardan.
  - La Semana y el Día las marcan.
  - Hoy las enseña en su tarjeta de choques (GE F2, «Mates (Curso 25-26) · Pesas (Gimnasio)»).
- **N-1:**
  - Al activar: siempre.
  - Al recuperar del archivo: vuelve desactivado, y se activa después con la comprobación.
  - Al recuperar una versión de un horario activo: misma comprobación, y solo bloquean las coincidencias **nuevas**.
- **Días vacíos, cancelados y navegación.** Los días vacíos dicen «sin actividades» o «Nada en tu horario este día». Lo
  cancelado sale tachado. ‹ ›, «Hoy», «Esta semana» y del mapa a Día funcionan (MH6 y MH7).
- **Coherencia entre vistas.** Hoy, Día y Semana enseñan lo mismo el mismo día (pruebas de los pasos 6, 7 y 9).

**Tres defectos encontrados y corregidos** (§8):
1. Mover o duplicar una clase a un día de otro horario la sacaba de la agenda.
2. Hoy enseñaba un solo horario sin decir cuál.
3. El plan de estudio no decía en qué horario ponía las sesiones.

## 3. Auditoría de protecciones

Leído en el código y comprobado en `test-cierre-fase3-horarios.jsx` §5 y en las suites de la línea técnica:
- **Ningún módulo llama a `saveData`** con `horarioTop`, `horarioBorradores`, `horarioVersiones:*` ni `horarioGuardia:*`. Y
  `saveData` los rechaza aunque alguien lo intentara (DEP-31, DEP-34, DEP-35; `test-historial-versiones`,
  `test-escritor-horario`).
- **Solo `supabase.js` habla con `app_data`.**
- **En `App.jsx`, los 6 `setHorarioTop`** son:
  - la carga;
  - lo adoptado de la cuenta (`alAdoptar`);
  - `snapshotAndSave` → `guardarHorario`;
  - `guardarOperacionProtegida` → `guardarOperacion`;
  - Deshacer de una operación → `guardarOperacion`;
  - Deshacer simple → `guardarHorario`.

  Todo lo que escribe va por el escritor de operaciones protegidas (todo o nada, condicional).
- **Activar**: la única función que pone `activo: true` a un horario existente es `conElHorarioActivo`, y solo la usa
  `activarHorario.js` (N-1).
- **Recuperar una versión** no deja nada a medias: se comprueba en `test-versiones-horario` §5–§6 y en MH8 §4, abortando la
  escritura del historial.
  - Primero la copia confirmada; si no, nada.
  - Luego, lo de ahora tiene que seguir siendo lo copiado.
  - Después, la escritura protegida.
- **La copia previa es fiable**: tiene exactamente el estado inmediatamente anterior (`test-versiones-horario` §4 y MH8).
- **Nacen o vuelven desactivados**: lo creado desde Mis horarios, lo duplicado desde Mis horarios, lo recuperado del
  archivo. Una versión recuperada conserva el estado que tenía el horario.

**Caminos que no pasan por N-1:**

| Camino | Por qué no se corrige ahora |
|---|---|
| La creación desde Horario, activa y vacía | Decisión pendiente de Josué |
| Importar un horario (Opciones avanzadas → pegar el texto) añade los horarios tal como vienen, también activos | C-92 lo deja expresamente para la **Fase 5** |
| El editor: «Ponerlo igualmente» al añadir una clase que coincide | Pendiente en C-92 (cuándo desaparece) |
| Deshacer de un paso | Vuelve al estado anterior, que ya era válido entonces; un cambio de otro aparato lo bloquea (`pasosAntesDeAjenoRef`) |

Ninguno escribe sin el escritor protegido.

**Sin verificar aquí (R1):** las funciones protegidas del servidor (`protegido_aplicar`, R1) contra un Supabase real. En este
entorno no hay PostgREST (`HV_PGRST_URL`), así que sus suites salen **omitidas**. En producción **no hay nada instalado**
(C-90).

## 4. Auditoría visual y de interacción

Hecha en Chromium, con el recorrido y con capturas a 390 px revisadas a mano:
- Mis horarios con su `⋯`;
- el editor con «Horario que editas»;
- Hoy con los dos horarios;
- el detalle de una clase con «Mover a…»;
- el formulario de versión, la semana de una versión, su confirmación y la lista tras recuperar.

**Tamaños.** El recorrido comprueba que nada se desborda a **320, 390, 768 y 1280 px**:
- en Mis horarios (MH3, MH4 a 320 con el `⋯` abierto);
- en Día (MH6);
- en Semana (MH7);
- en versiones (MH8: 320, 768 y 1280, y el recorrido base a 390).

**Consola.** Ni un error en las secciones MH3 a MH9.

**Accesibilidad básica.**
- Los botones de icono llevan `aria-label`.
- El selector lleva `aria-pressed`.
- Los avisos usan `role="status"` o `role="alert"`.
- Las áreas táctiles tienen 44 px (`toque-44`).
- En las pantallas nuevas no hay texto de menos de 12 px.

**Controles que parecían hacer otra cosa:**
- El selector de horario: resuelto en el paso 8.
- Hoy filtrado sin decirlo: resuelto en este paso.
- El destino del plan: resuelto en este paso.

**Lo que queda, sin cambiar** (es de la pantalla antigua o lo decide Josué):
- En la pestaña Hoy hay **dos botones seguidos que se llaman «Hoy»**: la pestaña y el botón que lleva a Día en hoy. Ya era así
  antes de la Fase 3, y quitar lo duplicado es del cierre de lo construido.
- En Hoy, las clases **no llevan la chapa** de su horario (Día y Semana sí).
- La vista «Agenda» («Próximos 7 días») sigue aparte de Semana.
- **El indicador global de sincronización** puede decir **«0 cambios sin guardar»** unos instantes después de que un
  guardado pendiente llegue. Se vio en la captura tras recuperar una versión.
  - Causa: `estadosAsincronos.js` mantiene el aviso su tiempo mínimo, pero recalcula el texto con la cuenta de ahora.
  - Es de toda la aplicación y del sistema sellado de estados (MS F16), no de Horarios: queda como riesgo (§12), sin tocar.

## 5. Auditoría documental

- **Los informes de los pasos 0, 0b y 1 a 8 existen** y describen el código, con tres salvedades que ahora llevan su nota:
  - El paso 8 (§1) decía que Hoy no usaba el horario elegido, **y sí lo usaba**. Lleva una nota de corrección.
  - El paso 7 (§6) daba «Mover a…» como limitación. Lleva una nota: era un defecto y está corregido.
  - El paso 6 apuntaba «quitar lo duplicado» como pendiente del cierre, y sigue pendiente (§1).
- **Las decisiones están en `docs/03`** como C-91, C-92 y sus continuaciones (pasos 2, 4, 5, 6, 7, 8 y, ahora, 9). Todas se
  han añadido al final: el principio del archivo no ha cambiado (comprobado con `cmp` en cada paso).
- **`docs/19` y `docs/20` solo tienen añadidos:** la cabecera de C-92, con 9 y 8 líneas y 0 líneas quitadas.
- **No se han tocado** `docs/17`, `especificaciones/` ni los demás originales.
- **Diferencias con `docs/20`:** cada una está en su continuación de C-92 y en el informe de su paso, y se resumen en §6.
- **Contradicción aclarada:** `docs/claude/11_horarios.md` daba la comprobación al activar como pendiente de confirmar, y
  Josué la confirmó el 2026-11-29. Se ha añadido esa línea y el estado tras este paso, sin quitar nada.
- **Lo aplazado tiene sitio en `docs/03`:**
  - papelera → E1-P;
  - borradores y campos nuevos → entrega B;
  - importación y N-1 → Fase 5;
  - `vista`, `choques` y categorías → la tabla de C-92;
  - lo que decide Josué → C-92 · paso 9.
- **`CLAUDE.md` no se ha cambiado.** Su línea «Horarios Fase 3 (implementación de la nueva interfaz, cuando Josué la autorice)»
  sigue siendo cierta: la Fase 3 no está terminada. Su línea de estado (versión de `claude/horarios-rediseno`) es de otra rama.

## 6. Diferencias con el diseño (`docs/20`)

| Diferencia | Motivo | Dónde |
|---|---|---|
| Recuperar sin borrador ni «Revisar y guardar»: confirmación con el resumen | C-92 punto 3 | C-92 · paso 8 |
| Versiones en una subpantalla de Mis horarios, no en una hoja | Como «Editar»; sin un overlay nuevo | C-92 · paso 8 |
| Semana en lista por días también en el escritorio, sin la rejilla de 7 columnas | La aplicación es `max-w-md`; la rejilla sería ilegible | C-92 · paso 7 |
| Sin `⋯ → Vista` ni rango de horas a mano | Fuera de la Fase 3 | C-92 |
| El selector «Mis horarios» pasa a «Horario que editas», solo editando | No filtraba; el filtro es «Ver solo este» | C-92 · paso 8 |
| El formulario de crear es el de siempre (pregunta el tipo, botón «Crear») | No duplicar la creación | C-92 · paso 5 |
| Se abre el editor de siempre, no el del borrador | Sin entrega B no hay borradores | C-92 · paso 5 |
| Sin «Eliminados» ni papelera | Aplazada hasta E1-P | C-92 punto 2 |

## 7. Los once asuntos que pide el encargo

| # | Asunto | Estado | ¿Decisión de Josué? | ¿Bloquea el cierre? |
|---|---|---|---|---|
| 1 | «Duplicar» de Mis horarios (desactivada) frente al de Opciones avanzadas (archivada) | Los dos funcionan y ninguno activa. Son distintos | **Sí** (C-92 · paso 4) | Sí, mientras C-92 punto 4 diga «los duplicados nacen desactivados» y uno no lo cumpla |
| 2 | Crear desde Horario nace activo | Funciona, contra C-92 punto 4 | **Sí** (C-92 · paso 5) | Sí, por lo mismo |
| 3 | «Ver solo este» | No hecho | **Sí**: forma y lugar (paso 7) | Sí: está en `docs/20` §7.3 y §7.4 dentro de la Fase 3, salvo que Josué lo saque |
| 4 | Vista con la que se entra | Hoy (HT F6) | **Sí** (paso 7) | No |
| 5 | Juntar «Próximos 7 días» con Semana | No hecho: la vista «Agenda» sigue aparte | **Sí** (paso 7); quitar lo duplicado es del cierre | Sí, como parte del cierre de lo construido |
| 6 | Gesto para navegar | No hecho | **Sí** (paso 7) | No |
| 7 | Renombrar y eliminar versiones | No hechos (el escritor lo permite) | No: está en `docs/20` §11.4; falta autorizar el encargo | Sí: forma parte de «versiones» en B2 |
| 8 | Papelera | Aplazada hasta E1-P (C-92 punto 2) | **Sí**: si la Fase 3 se cierra sin ella | Sí, hasta que Josué lo decida |
| 9 | Rango de horas a mano | Fuera de la Fase 3 (C-92) | No | No |
| 10 | Selector «Horario que editas» | Terminado (paso 8), con Hoy corregido en el paso 9 | No | No |
| 11 | Rejilla de escritorio frente a la lista de ahora | Lista en todos los tamaños | **Sí**, si quiere ensanchar la aplicación en el escritorio | No |

Además, sin decisión pendiente, falta construir:
- «Cambiar nombre y fechas» y «Eliminar» en Mis horarios (`docs/20` §7.3);
- el cierre de lo construido: lo duplicado de la pantalla antigua, «Semanas A/B» (TP-5) y los barridos.

## 8. Correcciones realizadas en este paso

| Defecto | Evidencia | Corrección |
|---|---|---|
| Mover o duplicar una clase a un día de **otro horario** la dejaba fuera de la agenda (seguía guardada, pero `resolverDia` ya no la encontraba) | Desde Día o Semana se abre una clase de cualquier horario; «Mover a…» ofrecía los días del horario elegido para editar; `moverBloque` no comprobaba nada. La prueba lo reproduce: Piano en un día de Instituto no sale ningún día | `moverBloque` y `duplicarBloque` rechazan una columna que no es del horario de la clase (`ERROR_DIA_DE_OTRO_HORARIO`, `src/lib/horarioEditor.js`). El detalle ofrece los días del horario de la clase (`columnasDelBloque`, `HorarioView.jsx`) |
| Hoy enseñaba solo el horario elegido (`horarioId: activo?.id`), y desde el paso 8 el selector ya no estaba en la consulta | Código de `HorarioView.jsx`; captura de MH9 | `contextoTemporal(…, { horarioId: null })`: Hoy es la agenda conjunta, como Día y Semana |
| «Ponlo en mi horario» no decía en qué horario | Con varios, el destino era el horario elegido, que ya no se veía | La confirmación dice «… en tu horario «Instituto»» (`destino`) |
| El informe del paso 8 decía que Hoy no usaba el horario elegido | §5 | Nota de corrección en ese informe, sin borrar el texto |

**No se ha tocado:**
- el modelo de datos;
- `resolverDia`, N-1, el escritor protegido y el historial;
- las acciones de los pasos 1 a 8;
- ninguna decisión de Josué.

## 9. Pruebas

### 9.1 Nuevas en este paso

- **`scripts/test-cierre-fase3-horarios.jsx`: 25 ✓, 0 ✗.** Comprueba:
  - mover y duplicar solo a un día de su horario (y que lo de siempre sigue funcionando);
  - el detalle con los días de su horario;
  - Hoy conjunto;
  - el destino del plan;
  - las protecciones leídas en el código.

  Probada al revés: con el `horarioId: activo?.id` de antes, su comprobación de código falla.
- **Recorrido de Chromium, sección «Horarios F3 · paso 9» (MH9): 10 comprobaciones.** Comprueba:
  - Hoy con los dos horarios;
  - el detalle de una clase de Conservatorio desde Día, que ofrece solo los días de Conservatorio;
  - moverla, que la deja en su horario;
  - que la consola sigue sin errores.

  La pasada parcial MH8 + MH9 dio **86 ✓ y 0 ✗** (73 + 10 + 3 del arranque).

### 9.2 La pasada completa

**`bash scripts/verificar.sh`: `═══ TODO CORRECTO ═══`, salida 0** (pasada del 2026-11-30, 00:34:53 → 01:40:48).

- **Pasan:** build de Vite; banco de renderizado (4500 casos); reglas invariantes; **las 21 suites del Motion System
  (F0–F20), con F20 SEALED**; todas las de Horarios F3 (paso 1: 139 · paso 2: 129 · pintado de Mis horarios: 94 ·
  pasos 4 y 5: 209 · paso 6: 93 · paso 7: 93 · paso 8: 134 y 34 · **paso 9: 25**); historial de versiones sin
  PostgREST (137); **recorrido en Chromium: 4834 comprobaciones, 0 fallos** (MH8 y MH9 incluidas).
- **Fallan:** ninguna.
- **⏭ OMITIDAS (no probadas):** historial, guardia, escritor de `horarioTop`, operación protegida, su cliente, R3, R4,
  R5 y la instalación conjunta **contra PostgREST local** — sin `HV_PGRST_URL` en este entorno. No se dan por buenas.

Pasadas anteriores, contadas tal como fueron:
- La del 2026-11-29 (verificar13) acabó **en rojo por un fallo de MH8**: «la copia sale arriba» salía al azar porque en
  el recorrido completo la página tiene el reloj fijo de A-bis y la versión manual y la copia automática llevaban la
  misma hora. **Era defecto de la prueba, no de la aplicación** (en uso real la copia es posterior). Se corrigió en
  `scripts/test-app-real.mjs` adelantando un minuto el reloj de la página antes de recuperar y devolviéndolo después; la
  comprobación no se aflojó.
- Una segunda pasada (verificar14) empezó a las 23:35, cruzó la medianoche (tres fallos de Fitness que dependen de la
  fecha real) y la cortó el límite de una hora del entorno antes de MH8: **no cuenta**, ni verde ni roja.

## 10. Pruebas omitidas y limitaciones

- **Omitidas por falta de infraestructura** (no cuentan como pasadas): todas las de Horarios contra **PostgREST local**:
  - el historial, la guardia y el escritor de `horarioTop`;
  - la operación protegida y su cliente;
  - R3, R4, R5 y la instalación conjunta.

  En este entorno no hay `HV_PGRST_URL`.
- **No probado en servicios ni aparatos reales (R1):**
  - **Supabase real**: ni el de pruebas ni el de producción, donde no hay nada instalado (C-90);
  - **Safari**, incluido `navigator.locks` para las versiones;
  - **el iPhone de Josué** y sus tamaños reales;
  - **la sincronización entre aparatos.**

  Los tamaños se han probado en Chromium (320, 390, 768 y 1280 px).
- **Para integrar en `main`** hace falta antes la instalación de Horarios en producción (C-90).

## 11. Estado de Git

- Rama `claude/horarios-fase3-compacto`, HEAD `908801c`, **sin commits desde el paso 0**.
- Todos los cambios de los pasos 0 a 9 siguen sin commit y se conservan.
- **Nuevos en este paso:** `scripts/test-cierre-fase3-horarios.jsx` y este informe.
- **Modificados en este paso:**
  - `src/lib/horarioEditor.js`: la comprobación de columna en `moverBloque` y `duplicarBloque`;
  - `src/views/HorarioView.jsx`: `columnasDelBloque`, Hoy conjunto y el destino del plan;
  - `scripts/test-app-real.mjs`: sección MH9;
  - `scripts/verificar.sh`: una línea;
  - `docs/03`: C-92 · paso 9, solo al final;
  - `docs/claude/11_horarios.md`: dos añadidos;
  - las notas en los informes de los pasos 7 y 8.
- **No se ha publicado nada:**
  - ni commit, push, PR, merge ni despliegue;
  - ni SQL, Supabase, Vercel ni producción;
  - ni `main` ni otras ramas;
  - ni dependencias nuevas.

## 12. Riesgos abiertos

1. **Nada de Horarios está instalado en producción** (C-90). Integrar esta rama en `main` sin instalar antes las funciones
   protegidas dejaría el horario sin poder guardarse (protocolo ausente).
2. **Las funciones protegidas solo se han probado contra dobles y en un Supabase independiente** (E2-0). Aquí, el PostgREST
   local no está.
3. **Hay caminos que no pasan por N-1**: crear desde Horario (vacío), importar (Fase 5) y «Ponerlo igualmente» del editor.
   Los tres están documentados en C-92.
4. **El indicador global puede decir «0 cambios sin guardar»** unos instantes (MS F16, fuera de Horarios).
5. **`navigator.locks` en Safari**: sin él, guardar versiones no hace nada y lo dice. No está probado en el iPhone.
6. **Una versión recuperada vuelve con las clases de asignaturas que luego se borraron de Estudios**, con el nombre de su
   actividad; la asignatura no se rehace (paso 8).
7. **La creación y el duplicado de la pantalla antigua** no cumplen «nacen desactivados» hasta que Josué decida.

## 13. Conclusión

**C. La Fase 3 no está terminada.**

**Lo que hay funciona y está protegido:**
- Mis horarios, con sus cinco estados y la gestión, protegida con N-1;
- crear desactivado;
- la agenda conjunta en Hoy, Día y Semana;
- las versiones manuales con recuperar seguro;
- el editor de siempre integrado.

Los defectos encontrados en esta auditoría están corregidos y probados.

**No es A ni B porque faltan piezas que la Fase 3 incluye y que ningún encargo ha construido:**
1. «Cambiar nombre y fechas» (no hay forma de cambiar el nombre ni la vigencia de un horario).
2. «Eliminar» en Mis horarios.
3. Renombrar y eliminar versiones.
4. El cierre de lo construido: lo duplicado de la pantalla antigua (la vista «Agenda», el plan, los avisos y la mochila dentro
   de Hoy, los dos «Hoy»), «Semanas A/B» (TP-5) y los barridos.

**Y faltan decisiones de Josué que condicionan el cierre:**
- si la Fase 3 se cierra sin papelera;
- la creación y el «Duplicar» de la pantalla antigua frente a «nacen desactivados»;
- «Ver solo este»;
- juntar «Próximos 7 días» con Semana.

Las tres verificaciones de R1 (Supabase real, Safari y el iPhone) quedan sin hacer, y lo mismo las suites contra PostgREST.
Ninguna está probada aquí.
