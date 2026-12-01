# Horarios · Fase 3 · Paso 8 — El selector de horario y las versiones manuales

Encargo de Josué del 2026-11-29, en la rama `claude/horarios-fase3-compacto`. Tenía dos partes:
1. Quitar la ambigüedad del selector «Mis horarios» de Horario.
2. Las versiones manuales y la recuperación segura.

Sin commit, push, PR, merge ni despliegue. Sin SQL ni Supabase. Sin papelera ni borradores.

Decisión anotada: `docs/03` **C-92 · paso 8** (solo se ha añadido al final, y lo anterior queda idéntico).

## 1. Auditoría previa

**Fuentes leídas:**
- `docs/17` y `docs/19`: §6.5 (las versiones), §18.7 (conservar las versiones al restaurar) y §18.9 (versiones entre aparatos).
- `docs/20`: §4, §5, §7.3, §7.4 y §11.4.
- `docs/03`: C-92 y sus continuaciones de los pasos 2, 4, 5, 6 y 7.
- Los informes de los pasos 0 a 7, con el orden del paso 0b.

**Lo que mandan las decisiones (C-92):**
- **Punto 1:** las versiones manuales entran en la Fase 3, con el historial protegido de DEP-31.
- **Punto 3:** recuperar es una operación protegida, con una copia automática `restauracion` antes y **sin borrador**. Si la
  copia no se puede guardar o comprobar, no se recupera nada.
- **Punto 2:** la papelera se aplaza hasta E1-P.

**Lo que ya existía, comprobado en el código:**

| Pieza | Estado |
|---|---|
| `src/lib/historialVersiones.js` | **Terminado y probado** (137 comprobaciones, más las de PostgREST cuando lo hay). Una fila `horarioVersiones:<aparato>` por aparato, que solo crece, con escritura condicional sobre `ultimaOperacion`. Nada pendiente en el aparato. Es el que distingue «confirmada», «sin confirmar» y «no aplicada». Lleva vista fusionada, motivos manuales y automáticos, y estados (incompleto, formato futuro, sin resolver). Tiene `crearVersion`, `eliminarVersionManual`, `renombrarVersionManual` y `reintentar` |
| `transporteDeVersiones` (`src/lib/supabase.js`) | **Terminado.** Usa la tabla `app_data` y su RLS de siempre, así que **no necesita SQL** |
| Uso en la aplicación | **Ninguno.** Desde R3, la copia de un conflicto la aparta el servidor, y nadie creaba el escritor del historial. `estadosAsincronos.js` decía «Todavía sin pantalla» |
| Guardar el horario | El escritor de operaciones protegidas (DEP-35), a través de `snapshotAndSave({ horarioTop })`, que es el `onCambiar` de Mis horarios |
| «Guardar una versión» y «Versiones anteriores» | Estaban en el catálogo de `accionesDeEstado` (paso 1), sin pantalla y sin ofrecerse (regla 8) |
| Selector de la cabecera de Horario | Rotulado «Mis horarios» y visible en todas las vistas. Solo cambiaba el horario elegido (`activo`) |

**Qué depende del horario elegido**, y nada más:
- la cuadrícula del editor (Semana en edición);
- sus franjas;
- «Opciones avanzadas»;
- «Añadir día»;
- el recuento de choques.

Día (`lineaDeTiempoDelDia`), Semana (`semanaDeLaAgenda`), Hoy y Agenda no lo usan.

> 🔎 **Corrección de la auditoría del paso 9 (2026-11-29):** lo de Hoy **no era cierto**. La pestaña Hoy de Horario pasaba
> `horarioId: activo?.id` a `contextoTemporal`, así que su línea del día era la del horario elegido. Al ocultar el selector
> en la consulta (este paso), Hoy pasó a enseñar solo el primer horario activo sin decirlo. Lo corrige el paso 9: Hoy es
> la agenda conjunta (`docs/claude/horarios-fase3-paso9-cierre-2026-11-29.md`). El planificador («Ponlo en mi horario») también
> usaba el horario elegido, y ahora lo nombra.

**Qué faltaba:**
- la capa que decide qué es una versión de UN horario y cómo se recupera;
- la pantalla;
- la conexión en `App.jsx` y en Mis horarios;
- resolver el selector.

## 2. El selector: diagnóstico y solución

**Diagnóstico.** No es un filtro, y los documentos lo dejan claro:
- La agenda es conjunta (`docs/20` §4 y §5).
- El filtro de la agenda es otra cosa, «Ver solo este» (§7.4), que no existe y es de Josué.
- La leyenda de la Semana tampoco filtra (§4).

El selector elige **el horario que se edita**. Enseñarlo en Día y en Semana de consulta, rotulado «Mis horarios», hacía creer
que filtraba. No hacía falta preguntar: no hay ninguna decisión de producto en juego.

**Solución** (las mismas reglas en Día y en Semana):
- El selector sale **solo donde actúa**: editando, en la Semana (`editandoEsteHorario`). Su rótulo es **«Horario que editas»**,
  y el elegido lleva `aria-pressed`.
- **«Editar horario» lleva a la Semana**, que es donde está el editor. Antes, pulsarlo en Día o en Hoy no enseñaba nada nuevo.
- El recuento de choques del horario elegido **tampoco sale en la consulta**.
- El rótulo «Mis horarios» de E3 F5 pasa al acceso directo «Mis horarios ›» de la cabecera, que ya existía.

**No se ha tocado:** `resolverDia`, `lineaDeTiempoDelDia`, `semanaDeLaAgenda` ni las reglas de activación.

## 3. Versiones: lo que ya existía y lo que se ha hecho

**Reutilizado sin tocarlo:**
- el escritor del historial y su transporte;
- la comprobación N-1 (`comprobarActivacion`);
- `estadoDeHorario`;
- `textoCanonico` y `huellaDeHorario` (la huella SHA-256);
- el guardado protegido del horario;
- `escritorAlDia` (paso 5);
- los componentes de `ui.jsx`.

**Nuevo:**
- **`src/lib/versionesHorario.js`**, el nombre que ya preveía `docs/19`. Es puro, salvo la huella y las dos operaciones
  asíncronas. Contiene:
  - `contenidoDeVersion`: el contenido, en formato 1, que es el que leerá la entrega B. Lleva `{ formato: 1, horario, bloques,
    excepciones, actividadesUsadas }`, solo de ese horario y copiado tal cual.
  - `versionesDelHorario`: las de ese horario, de la más nueva a la más antigua, cada una «tuya» o «automática». Las copias de
    conflicto y las de otros horarios no salen.
  - `versionIgual`: una manual se compara con todas; una automática, solo con las automáticas (`docs/19` §6.5).
  - `estadoDelHistorial` y `semanaDeLaVersion`.
  - `recuperarVersionEnEstado`: pura. Calcula el estado siguiente, sin escribirlo.
  - `guardarVersionManual` y `recuperarVersion`: las dos operaciones.
- **`src/views/VersionesHorarioView.jsx`**: «Versiones anteriores · X», subpantalla de Mis horarios. Tiene:
  - la lista;
  - «Guardar una versión», con el nombre propuesto;
  - Ver, con la semana de la versión en solo lectura;
  - «Recuperar esta versión», con su confirmación;
  - los avisos de historial incompleto o de una versión más nueva, y de una versión sin resolver;
  - [Reintentar] cuando algo queda sin confirmar.
- **`MisHorariosView.jsx`**: se añaden las dos acciones del `⋯` (`ACCIONES_DE_VERSIONES`). Solo salen si recibe el historial y
  `onCambiar`. Un archivado tiene solo «Versiones anteriores», para ver.
- **`App.jsx`**: crea el escritor del historial, uno por usuario (`historialDeVersiones`), y se lo da a Mis horarios.
- **`estadosAsincronos.js`**: el texto del registro dice ya cuál es la pantalla del historial.

## 4. Operaciones protegidas utilizadas

| Qué | Por dónde |
|---|---|
| Crear la versión manual y la copia previa | `crearVersion` del escritor del historial (DEP-31): candado entre pestañas, escritura condicional, relectura para confirmar y reintento con el mismo `opId` |
| Escribir el horario recuperado | `onCambiar` → `snapshotAndSave({ horarioTop })` → el escritor de operaciones protegidas (DEP-35), todo o nada, con su paso de Deshacer |
| Leer | `leer()` del historial: o la vista entera, o nada |

Ninguna escritura va por `saveData`. No se ha tocado ni el escritor protegido ni el historial.

## 5. Garantías de la recuperación y de la copia previa

Están en `recuperarVersion`, en este orden, y cada paso exige el anterior:
1. **Lo de ahora está confirmado en la cuenta** (`escritorAlDia`) y no está en solo lectura. Si no, no se hace nada: la copia
   no sería lo confirmado.
2. **El historial se lee entero y se puede modificar.** Si está incompleto o es de un formato posterior, no se hace nada.
3. **La versión es válida** (`recuperarVersionEnEstado`):
   - existe en la lista de ESE horario;
   - su contenido es de ese horario (comprueba contenido y resumen);
   - se entiende (formato 1) y no está sin resolver;
   - el horario existe y no está archivado;
   - el horario no queda igual que ya está;
   - ninguna clase de la versión es hoy de otro horario;
   - **N-1**: si el horario cuenta en la agenda, no introduce coincidencias nuevas. Usa la misma comprobación de Activar, sin
     cambiarla.
4. **La copia `restauracion` del horario de ahora se guarda y se confirma**, con el nombre «Antes de recuperar «X»» y
   `resumen.antesDeRecuperar = <id>`. Así se sabe qué versión se recuperó. Si ya había una automática igual, se reutiliza. **Si
   no se confirma, no se recupera nada.**
5. **Lo de ahora sigue siendo exactamente lo copiado.** Si cambió mientras, no se recupera, y la copia queda, inofensiva.
6. **El horario recuperado** se escribe con el guardado protegido: todo o nada.

Recuperar solo cambia lo de ese horario: el horario, sus bloques y sus excepciones.
- Conserva su `id`, `activo`, `archivado` y `creadoEn`: ni lo activa, ni lo desactiva, ni lo archiva.
- Rehace las actividades borradas que la versión usa y no toca las que existen.
- Deja intactos los demás horarios, los días libres de todos y lo que esta versión de la app no conoce.

**Recuperar no borra ni cambia ninguna versión.** La recuperada sigue en la lista y la copia sale arriba, «automática».

**«Recuperada» y «Versión guardada» solo salen confirmadas.** Si el guardado del horario queda pendiente, se dice que todavía
no ha llegado, y «Recuperada» sale cuando el escritor protegido termina, como en Mis horarios.

## 6. Pruebas y resultados reales

### 6.1 Pruebas nuevas

- **`scripts/test-versiones-horario.mjs`: 134 ✓, 0 ✗.** Usa el escritor real del historial contra un doble de PostgREST en
  memoria, con la condición evaluada al aplicar. Comprueba:
  1. el contenido de una versión;
  2. guardar una versión manual: confirmada, identificable, una igual no se repite, nada en solo lectura, con un cambio sin
     llegar, archivado o sin poder leer; respuesta perdida y reintento con el mismo `opId`;
  3. la lista de un horario: sin copias de conflicto ni versiones de otro, en orden;
  4. recuperar: la copia ANTES del guardado, con el estado inmediatamente anterior y nombrando la recuperada; el horario y sus
     datos, correctos; los demás horarios intactos; el historial coherente; y la ida y vuelta;
  5. los rechazos sin copia ni guardado: inexistente, de otro horario, archivado, sin resolver, ilegible, igual, ids repetidos y
     N-1;
  6. los fallos sin nada a medias: la copia falla o no se confirma, no se puede leer, el guardado falla, lanza o queda
     pendiente, el horario cambia mientras; y la reutilización de una automática igual;
  7. la integridad: catorce días de `resolverDia` iguales a los de la versión, sin bloques repetidos, y las actividades
     rehechas;
  8. el historial incompleto y el de formato nuevo;
  9. lo que no se toca: ni `saveData`, ni borradores, ni papelera, ni `vista`, `choques` o categorías, ni el historial o el
     escritor protegido.
- **`scripts/test-versiones-horario-vista.jsx`: 34 ✓, 0 ✗.** Comprueba:
  - el selector: no sale en la consulta, sale solo editando la Semana, con su rótulo y `aria-pressed`, y pintar no escribe;
  - que Día y Semana enseñan los dos activos;
  - las acciones por estado;
  - la pantalla: sin controles antes de leer el historial, sin renombrar ni eliminar, y sin textos de menos de 12 px, hex
    sueltos ni overlays.
- **Recorrido de Chromium, sección nueva «Horarios F3 · paso 8» (MH8): 73 comprobaciones.** En la pasada parcial, `node
  scripts/recorrido-parcial.mjs "/* ── Horarios F3 · paso 8" …`, salieron **76 ✓ y 0 ✗** (las 73 más las 3 del arranque).
  Tocando la pantalla, comprueba:
  - el selector en Día, en Semana y al editar, y que elegir otro horario cambia el editor y no la agenda ni escribe nada;
  - guardar una versión: llega a `horarioVersiones:*` con el contenido de ese horario, y una igual no se repite;
  - con el horario cambiado: Ver, Recuperar, confirmar, la copia del horario de antes en el historial, el horario de vuelta
    por la operación protegida, los demás intactos, y la lista con la copia arriba;
  - sin poder escribir el historial, no se recupera ni se escribe nada;
  - un archivado, solo para ver;
  - 320, 768 y 1280 px sin desbordarse, y la consola sin errores.

### 6.2 Comprobaciones antiguas a las que se ha dado la vuelta (no se ha borrado ninguna)

| Archivo | Antes | Ahora |
|---|---|---|
| `test-mis-horarios-vista.jsx` | Las acciones disponibles eran 6; los dos `onCambiar`; el selector, en la consulta | 8 acciones (más las dos de versiones); tres `onCambiar` (el tercero, recuperar); el selector, fuera de la consulta |
| `test-gestion-horarios.mjs` | «DOS sitios» | «TRES sitios» |
| `test-escritor-horario.mjs` | «App.jsx no usa `crearEscritorDeVersiones`» | Lo usa una sola vez, en `historialDeVersiones`, y la copia de conflicto sigue sin ir por él |
| `test-horarios-entrega-a.mjs` | La forma del botón «Editar horario» | La forma nueva, que también lleva a la Semana; en solo lectura sigue sin pintarse |
| `test-app-real.mjs` E3 F5 y MH3 | Los nombres de los horarios en el selector de la consulta | Se miran al editar, en «Horario que editas» |
| `test-app-real.mjs` MH4 | El `⋯` de un desactivado tenía 3 botones | Tiene 5 |

### 6.3 Suites de Horarios y de los pasos 1 a 7, una a una tras el cambio

Todas con código de salida 0 y ninguna línea ✗. Las cifras son las líneas ✓ de cada una, incluida la línea final.

| Suite | ✓ | Suite | ✓ |
|---|---|---|---|
| estados-horario (paso 1) | 139 | activar-horario (paso 2) | 129 |
| mis-horarios-vista (pasos 3–5) | 94 | gestion-horarios (pasos 4–5) | 209 |
| vista-dia-horario (paso 6) | 93 | vista-semana-horario (paso 7) | 93 |
| mis-horarios | 52 | historial-versiones | 137 |
| escritor-horario | 168 | escritor-operaciones | 111 |
| guardia-horario | 268 | horarios-entrega-a | 509 |
| horario | 131 | horario-top | 45 |
| horario-datos | 124 | horario-editor | 133 |
| horario-estructura | 121 | solapamientos-horario | 42 |
| hoy | 83 | agenda-dia | 50 |
| analitica-horario | 49 | avisos-horario | 71 |
| cambios-apartados | 98 | rescate-versiones | 84 |
| operaciones-protegidas | 109 | asignatura-protegida | 101 |
| recuperacion | 97 | escritor-horario-vista | 36 |
| guardia-horario-vista | 60 | horarios-solo-lectura | 33 |
| rescate-vista | 20 | smoke-vistas | 4500 |

Motion, una a una: `test-motion-f16`, `f19` y `f20` en verde, y F20 sigue diciendo **SEALED**. Las 21 suites salen en la
pasada completa de 6.4.

**Recorrido de Chromium por secciones:**
- MH8 sola: 76/76.
- De MH4 a MH8: 254/254.
- Una pasada de MH3 a MH8 dio 299/301. Los dos fallos eran el mismo paso de MH4: no encontraba el `⋯` de «Conservatorio MH4»
  a 320 px. Esa pasada coincidió con otra que se había quedado viva y escribía en el mismo archivo, y no llevaba todavía el
  arreglo de esa comprobación (el menú tiene ahora 5 botones, no 3). Repetida sola, con el arreglo, sale en verde. La pasada
  completa de 6.4 es la que cuenta.

### 6.4 `bash scripts/verificar.sh` completo

Una pasada completa, de 21:09:42 a 22:15:41, con todo lo de este paso ya terminado:

- **Resultado:** `═══ TODO CORRECTO ═══`, código de salida **0**.
- **Pasadas:** 291 líneas ✓, entre ellas:
  - «La aplicación arranca, carga lo guardado y persiste — **4823** comprobaciones en Chromium» (las 4750 del paso 7 más las
    73 de MH8);
  - «Versiones manuales y recuperar una versión (Horarios F3 · paso 8) — 134» y «Pantalla de versiones y selector de
    horario (Horarios F3 · paso 8) — 34»;
  - las de los pasos 6 y 7 (93 y 93), las de los pasos 1 a 5 y todas las de Horarios;
  - las 21 de Motion, con F20 diciendo **MOTION SYSTEM — SEALED**.
- **Fallidas:** 0 (ninguna línea ✗).
- **Omitidas por falta de infraestructura (no cuentan como pasadas):** 1 línea ⏭, «Horarios · historial, guardia, escritor de
  horarioTop, operación protegida, su cliente, R3, R4, R5 y la instalación conjunta contra PostgREST local», porque no hay
  `HV_PGRST_URL`. Es la misma omisión de los pasos anteriores.
- **Sin probar en aparatos ni servicios reales:** ver §8 (R1).

## 7. Diferencias con el diseño (`docs/20` §11.4) y por qué

- **Sin borrador ni «Revisar y guardar»** al recuperar. Lo manda C-92, punto 3. En su lugar hay una confirmación con lo que
  cambia («Ahora tiene N clases; con esta versión tendrá M») y con el aviso de la copia previa.
- **Es una subpantalla de Mis horarios y no una hoja**, como «Editar». Así no hace falta un overlay nuevo.
- **No hay renombrar ni eliminar una versión tuya.** El escritor las tiene, pero el encargo no las pide, y un `⋯` que no hace
  nada no se pinta (regla 8).
- **No hay «2 copias iguales»**, ni el «Sin confirmar» en la fila, ni el conflicto de nombres con [Elegir]. Lo sin confirmar
  se dice en el aviso, con [Reintentar].
- **Las únicas automáticas son las de restauración.** No hay versiones `confirmacion` (no hay borrador que confirmar) ni
  `migracion` (no hay migración).
- **El historial incompleto o de una versión más nueva** se dice con el texto de §11.4. [Recargar] no se ha añadido: el texto
  dice «Recarga la aplicación».
- **No hay «Versiones de horarios eliminados»** (§11.5): va con la papelera, aplazada hasta E1-P.

## 8. Bloqueos y limitaciones

- **R1, sin probar:**
  - Supabase real: el historial va sobre `app_data` y su RLS (sin SQL nuevo), pero aquí solo se ha probado contra los dobles.
  - Sincronizar entre aparatos.
  - `navigator.locks` en el Safari de Josué: si no está, «Guardar una versión» dice que el navegador no lo permite y no hace
    nada.
  - El aspecto y el toque en su iPhone.
- **Guardar o recuperar necesita conexión**, como dice `docs/20` §12.12. Sin ella, no se hace nada y se dice.
- **Una versión guarda las clases de asignaturas que luego se borren de Estudios.** Al recuperarla, esas clases vuelven con el
  nombre que tenga su actividad: no se rehace la asignatura en Estudios. Cambiar Estudios desde aquí sería otra operación y
  otro encargo.
- **Lo que cuelga de un bloque y no es una excepción** (completadas, material, mochila) no va en la versión. Si una clase
  vuelve con el mismo id, lo suyo vuelve a aplicarse. Es lo mismo que ya pasa al borrar una clase en el editor.
- **La integración en `main` sigue exigiendo antes la instalación de Horarios en producción** (C-90), porque el horario lo
  escribe el escritor protegido. No cambia con este paso.
- **Siguen fuera, decididos así:** la papelera (E1-P), los borradores (entrega B), «Ver solo este», renombrar y eliminar
  versiones, `vista`, `choques`, las categorías y la Fase 4. Tampoco cambian N-1 ni los dos «Duplicar».

## 9. Estado de Git

- Rama `claude/horarios-fase3-compacto`, HEAD `908801c`, sin commits desde el paso 0.
- **Todo sin commit**, junto con lo de los pasos 0 a 7, que se conserva.
- **Nuevos en este paso:**
  - `src/lib/versionesHorario.js`;
  - `src/views/VersionesHorarioView.jsx`;
  - `scripts/test-versiones-horario.mjs`;
  - `scripts/test-versiones-horario-vista.jsx`;
  - este informe.
- **Modificados en este paso:**
  - `src/App.jsx`;
  - `src/views/MisHorariosView.jsx`;
  - `src/views/HorarioView.jsx` (el selector y «Editar horario»);
  - `src/lib/estadosAsincronos.js` (un texto);
  - `scripts/verificar.sh` (dos líneas);
  - `scripts/test-app-real.mjs` (MH8 y tres comprobaciones con la vuelta dada);
  - `scripts/test-mis-horarios-vista.jsx`, `scripts/test-gestion-horarios.mjs`, `scripts/test-escritor-horario.mjs` y
    `scripts/test-horarios-entrega-a.mjs` (con la vuelta dada);
  - `docs/03_CONTRADICCIONES_DUPLICADOS_DEPENDENCIAS.md` (solo añadido al final).
- **No se ha publicado nada:**
  - ni commit, push, PR, merge ni despliegue;
  - ni SQL, Supabase, Vercel ni producción;
  - ni `main` ni otras ramas;
  - ni dependencias nuevas.
