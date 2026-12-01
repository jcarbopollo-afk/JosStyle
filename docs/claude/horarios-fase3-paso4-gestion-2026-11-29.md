# Horarios · Fase 3 · Paso 4 — Acciones de gestión de «Mis horarios» (2026-11-29)

Rama `claude/horarios-fase3-compacto`, base `908801c`, **sin commit**. Encargo autorizado por Josué: Activar, Desactivar,
Archivar, Recuperar y Duplicar desde Mis horarios. Fuera, como decía el encargo: papelera (E1-P), importación, asistente,
integraciones, campos nuevos, versiones manuales, Eliminar desde Mis horarios y cambios en el motor de conflictos o en N-1.

---

## 1. Auditoría previa (antes de programar)

**Leído:** los informes de los pasos 0, 0-bis, 1, 2 y 3; `docs/20` §7 (Mis horarios) y §10 (Conflictos), `docs/19` §2.3 y §5.4,
`docs/03` C-92 entera (puntos 1–7); el escritor protegido (`src/lib/escritorOperaciones.js`) y los caminos de escritura de
`App.jsx` (`snapshotAndSave`, `guardarHorario`, `guardarOperacionProtegida`, `NO_GUARDA_HORARIO`).

**Git:** rama correcta, 27 entradas sin commit de los pasos anteriores. Antes de tocar nada se hizo una copia en el
scratchpad (`backup-paso4/tracked.diff` y `untracked.tgz`).

**Cómo se escribe hoy el horario:** cada cambio del editor llega a `onCambiar` →
`snapshotAndSave({ horarioTop })`. Ese camino:
1. en solo lectura devuelve `NO_GUARDA_HORARIO` sin tocar nada;
2. apunta el paso de Deshacer;
3. pone el horario en pantalla;
4. lo manda a `guardarHorario` → `escritorHorarioRef.current.guardar(...)`, el escritor protegido (DEP-35).

`saveData` sigue rechazando `horarioTop` (`supabase.js`, `esClaveProtegidaDeHorario`).

**Qué ya existía y qué faltaba:**

| Operación | Ya existía | ¿Sirve tal cual? |
|---|---|---|
| Activar | `activarHorarioComprobado` (paso 2, N-1) | **Sí**: se reutiliza sin tocarla |
| Desactivar | nada (solo se podía archivar) | Falta: cambiar `activo: false` en ese horario |
| Archivar | `archivarHorario(estado, id, true)` (HT F4) | **Sí** |
| Recuperar | `archivarHorario(estado, id, false)` | **No**: lo devuelve **activo**. El diseño (§7.3) y C-92 punto 5 dicen desactivado |
| Duplicar | `duplicarHorario` (HT F4/GE F2) | **Casi**: da ids nuevos y copia bien, pero deja la copia **archivada**. C-92 punto 4 dice desactivada |
| Qué vale en cada estado | `accionesDeEstado` (paso 1) | **Sí**: decide qué se permite |

**Hallazgos que obligaban a tocar algo fuera de Mis horarios:**
- **H-1.** HorarioView tiene dos botones que recuperan un archivado **activo** sin ninguna comprobación: «Restaurar», en
  Opciones avanzadas → Archivados, y «Recuperar «X»», en la pantalla sin ningún horario activo. C-92 punto 5 ya decía que «se
  cambian en el Paso 4». Ver §4 y la entrada nueva de `docs/03`.
- **H-2.** El «Duplicar» de Opciones avanzadas deja la copia archivada. No activa nada; se deja como está (§7).

---

## 2. Operaciones implementadas

Las cinco están en un solo archivo nuevo y puro, **`src/lib/gestionHorarios.js`**:
`aplicarAccionDeGestion(estado, horarioId, accion, { hoy, asignaturas })`.

| Acción | Desde qué estados | Qué hace | Lo que NO hace |
|---|---|---|---|
| **Activar** | desactivado | `activarHorarioComprobado` (N-1): compara la agenda de antes con la de después, de hoy en adelante y dentro de la vigencia | No se activa si hay coincidencias **nuevas**, con otro horario o internas; devuelve la comprobación para enseñarla. No hay «activar igualmente» |
| **Desactivar** | los tres activos | `activo: false` en ese horario | No borra ni cambia columnas, filas, clases, excepciones ni fechas |
| **Archivar** | activos y desactivado | `archivarHorario(…, true)`: `activo: false`, `archivado: true` | No borra nada |
| **Recuperar** | archivado | `activo: false`, `archivado: false` → **desactivado** | **Nunca** lo deja activo, ni siquiera si estaba guardado con `activo: true`; no cambia la agenda |
| **Duplicar** | todos, también archivado | `duplicarHorario` y la copia pasa a **desactivada**; nombre «X (copia)», sin fechas | No toca el original; no comparte ids; no copia excepciones; no duplica actividades |

**Pantalla (`src/views/MisHorariosView.jsx`):**
- Cada tarjeta lleva su acción **principal** (`docs/20` §7.3: Editar en los activos, Activar en el desactivado, Recuperar en
  el archivado) y un **`⋯`** («Más acciones de «X»») que despliega el resto dentro de la tarjeta con el `Plegable` de siempre.
- Solo salen acciones que hacen algo: Editar, si hay editor, y las cinco de gestión, si hay `onCambiar`. Eliminar, Cambiar
  nombre y fechas y las versiones no salen.
- **Activar bloqueado** pinta, dentro de su tarjeta:
  - «◌ No se ha activado «X»: coincidiría con otras actividades.»;
  - la frase del paso 2 («X coincide con Y en N momentos de la semana» / «X tiene actividades que coinciden entre sí…»);
  - la lista, con un máximo de 6 y luego «Y N más»;
  - «No se ha cambiado nada»;
  - **[Editar «X»]**, que abre el editor de siempre, y **[Dejarlo desactivado]**. Ningún botón activa.
- Tras cada acción, un aviso (`role="status"`):
  - «Guardando…»;
  - lo hecho (««X» se ha archivado: ya no sale en tu agenda.», «Se ha creado «X (copia)», desactivado.»…);
  - o lo que contestó el guardado. Si quedó **pendiente**, dice «Tu cambio del horario todavía no ha llegado a tu cuenta.» y
    pasa a lo hecho cuando el escritor protegido queda al día.

**HorarioView (H-1):**
- «Restaurar» y «Recuperar «X»» llaman a `aplicarAccionDeGestion(estado, h.id, 'recuperar', { hoy })` y solo escriben si se
  aplicó.
- La lista de archivados explica: «Al restaurarlo vuelve desactivado: se activa desde Mis horarios.»
- La pantalla sin ningún activo dice «Tienes N horarios desactivados. Se activa desde Mis horarios.» y ofrece «Mis horarios ›»
  (antes los desactivados no aparecían en ningún sitio de esa pantalla).

---

## 3. Protecciones utilizadas

- **Ningún camino de escritura nuevo.** Mis horarios entrega el estado siguiente a
  `onCambiar={(nuevo) => snapshotAndSave({ horarioTop: nuevo })}`, el mismo camino que cada cambio del editor:
  - solo lectura → `NO_GUARDA_HORARIO`;
  - paso de Deshacer;
  - `guardarHorario` → escritor protegido (DEP-35).

  `gestionHorarios.js` no importa nada que guarde ni que hable con la red (lo comprueba su prueba).
- **Un rechazo no escribe nada.** Si la acción no está permitida en ese estado o Activar coincidiría con algo, no se llama a
  `onCambiar` y el estado devuelto es **el mismo objeto** que llegó.
- **Qué vale en cada estado** lo decide `accionesDeEstado` (paso 1). Por eso un archivado no se puede editar, activar,
  desactivar ni archivar otra vez.
- **Un solo detector:** Activar es `activarHorarioComprobado` del paso 2, sin cambios. No hay segundo sistema de conflictos.
- **Una acción a la vez.** Mientras se guarda, otro toque no hace nada.
- **Solo lectura:** no se ofrece ninguna acción, aunque haya `onCambiar`.
- **El escritor solo se lee:** la foto de su `vista()`, que App ya pasa a Horario. Nunca se guarda por él.

---

## 4. Decisiones técnicas

| # | Decisión | Por qué |
|---|---|---|
| D-1 | Un módulo puro nuevo (`gestionHorarios.js`) en vez de lógica en la pantalla | Se prueba sin navegador. Una sola entrada para las cinco acciones, también para los botones de HorarioView |
| D-2 | Reutilizar `activarHorarioComprobado`, `archivarHorario`, `duplicarHorario` y `accionesDeEstado` | El encargo: reutilizar N-1 y no crear un segundo sistema. Sin campos nuevos |
| D-3 | Recuperar con `{ activo: false, archivado: false }`, no con `archivarHorario(…, false)` | Esa función lo devuelve activo. **No se cambia** porque otras pruebas (HT F4, GE F2) dependen de ella |
| D-4 | Duplicar: `duplicarHorario` y la copia pasa a desactivada | C-92 punto 4 y `docs/20` §7.3 («por defecto: sin fecha y desactivada»). Se conserva el modelo de siempre: ids nuevos, actividades compartidas, excepciones no copiadas |
| D-5 | **Los «Restaurar» de HorarioView recuperan desactivado** (regla 49: entrada nueva «C-92 · paso 4» en `docs/03`) | La regla obligatoria «no permitir que los archivados se activen directamente» y C-92 punto 5. Son botones de gestión, no del editor, que no se toca. La etiqueta «Restaurar» se queda |
| D-6 | El `⋯` se despliega dentro de la tarjeta con `Plegable`, sin hoja ni menú flotante | Sin capas nuevas ni movimiento propio (Motion System sellado, regla 3) |
| D-7 | Activar sin coincidencias nuevas se activa al primer toque, sin confirmación | `docs/20` §10.3: se comprueba y solo si coincide se enseña la lista. Las coincidencias que ya existían no son de este horario y no bloquean |
| D-8 | Un aviso «pendiente» pasa a «hecho» cuando el escritor queda al día | En Chromium se vio que el primer guardado tras abrir la app contesta «pendiente» y llega poco después; sin esto el aviso se quedaba diciendo «todavía no ha llegado» cuando ya había llegado |
| D-9 | Sin confirmación previa en Desactivar, Archivar ni Recuperar | Ninguna borra nada y todas tienen Deshacer (`snapshotAndSave`). Lo de siempre del proyecto: solo lo destructivo pregunta (EH F61) |

**Errores encontrados y corregidos durante el paso:**
- **E-1.** El aviso se quedaba en «Guardando…». La marca de «montado» no se volvía a poner tras el doble montaje de React en
  desarrollo (StrictMode). Corregido: se marca al montar y al desmontar.
- **E-2.** `abrirGrupo_mh3` (ayudante de la prueba de Chromium) pulsaba el primer botón con `aria-expanded="false"` del grupo.
  Desde que las tarjetas tienen `⋯`, con el grupo ya abierto ese botón era el `⋯` de una tarjeta. Ahora pulsa solo el botón de
  cabecera (`> button`). Afinar el ayudante no afloja ninguna comprobación.

---

## 5. Pruebas y resultados reales

### 5.1 Nuevas

**`scripts/test-gestion-horarios.mjs` — 167 ✓, 0 ✗** (Node; en `verificar.sh`). Cubre lo que pide el encargo:

| Lo que pide el encargo | Dónde |
|---|---|
| Activar sin coincidencias nuevas | §2: se activa, solo cambia ese campo, es exactamente `activarHorarioComprobado`, sale en la agenda |
| Bloquear coincidencias nuevas entre horarios | §2: `coincide`, el mismo estado sin tocar, la frase de §10.3 |
| Bloquear coincidencias internas nuevas | §2: `coincide` con su frase propia (C-92 puntos 6 y 7) |
| Respetar las que ya existían | §2: con Instituto y Academia ya coincidiendo, Libre se activa; se informan y siguen igual |
| Desactivar y que desaparezca de la agenda | §3: `resolverDia` cuatro semanas, `horariosQueCuentan`; conserva todo; reactivarlo lo devuelve entero |
| Archivar y que desaparezca de la agenda | §4: desde activo y desactivado; conserva el horario, las clases y las excepciones |
| Recuperar como desactivado | §5: también si estaba guardado con `activo: true` |
| Recuperar no activa ni modifica la agenda | §5: agenda y coincidencias idénticas en cuatro semanas; N-1 llega al activarlo después |
| Duplicar sin modificar el original | §6: desde activo, desactivado, archivado y uno con fechas y excepciones |
| Independencia de identificadores y datos | §6: ids nuevos y distintos, clases que apuntan a las columnas y filas de la copia, sin objetos compartidos, actividades compartidas, sin excepciones |
| Duplicados desactivados | §6: `activo: false`, `archivado: false`, sin fechas; activar la copia pasa por N-1 |
| Errores y rechazos | §7: acción desconocida, Editar como gestión, día inválido o ausente, id ausente, vacío o no texto, estados `null`/lista/texto/número, sin lista, archivado, coincidencia |
| Los datos no cambian si se rechaza | §7: el mismo objeto devuelto; estado congelado en profundidad e intacto tras todas las acciones |
| Escrituras por el camino protegido | §8, en el código fuente: `gestionHorarios.js` no escribe; Mis horarios entrega en un sitio y vuelve antes si no se aplicó; App usa `snapshotAndSave({ horarioTop })`; solo lectura rechaza; `saveData` rechaza `horarioTop`; HorarioView ya no recupera activo |

**Mutaciones** (cada una metida y deshecha; el archivo quedó idéntico, `cmp`):

| Error introducido a propósito | Comprobaciones en rojo |
|---|---|
| recuperar activo | 7 |
| copia archivada | 5 |
| activar sin N-1 | 3 |
| todo permitido | 15 |
| desactivar pierde columnas | 2 |
| archivar sigue activo | 7 |

**`scripts/test-mis-horarios-vista.jsx` — 79 ✓, 0 ✗** (antes 55).
- Sección 6 nueva, pintada:
  - principal y `⋯` plegado;
  - nada sin implementar, ni «igualmente»;
  - ninguna acción en solo lectura ni sin id;
  - sin editor no sale Editar;
  - `avisoTrasGuardar`: hecho, rechazo en solo lectura, pendiente y fallo sin mensaje;
  - `escritorAlDia`;
  - solo lee el escritor;
  - el aviso de coincidencias usa `warning` y no tiene ningún botón que active;
  - el `⋯` usa `Plegable`, sin portales ni animaciones propias.
- **Comprobaciones a las que se dio la vuelta, sin borrar ninguna:**
  - «solo existe hoy «Editar»» → la lista de seis;
  - ««Editar» y nada más» → las acciones de cada estado, y la del paso 3 se mantiene con `disponibles: ['editar']`;
  - «archivado: ninguna» → nunca Editar ni Activar;
  - «Mis horarios no escribe nada» → «no llama a ningún guardado por su cuenta y solo entrega a `onCambiar` el resultado de
    `aplicarAccionDeGestion`».

**`scripts/test-app-real.mjs`, sección nueva «Horarios F3 · paso 4» (MH4) — 57 comprobaciones en Chromium**, tocando la
pantalla y mirando lo guardado en la cuenta (el doble del servidor protegido):
1. Activar con coincidencia con otro horario: no se activa, se enseñan la frase y la lista, solo «Editar» y «Dejarlo
   desactivado», **ningún intento de escritura**.
2. Con coincidencias internas: igual.
3. Activar sin coincidencias: llega a la cuenta y lo dice.
4. Desactivar: llega a la cuenta y conserva clases y columnas.
5. Archivar **sin red**: en la cuenta no cambia nada y no se dice «hecho»; al volver la red, se archiva.
6. Recuperar: desactivado.
7. Duplicar: copia desactivada, sin fechas, con ids nuevos; el original no cambia.
8. En Horario sin activos: «Tienes 5 horarios desactivados…» y **«Recuperar «Instituto MH4»» lo deja desactivado**.
9. A 320 px con el `⋯` abierto, nada se sale.
10. En solo lectura (datos de una versión más nueva) ninguna tarjeta ofrece acciones y no se intenta escribir.

Además, ni un error en la consola.

**Sección MH3 (paso 3), ajustada: 47 comprobaciones** (antes 46).
- Donde decía «Editar y nada más», ahora comprueba la principal y el `⋯` de cada estado, y que no salga ninguna acción sin
  implementar.
- «Editar» del desactivado se pulsa desde su `⋯`.

**Pasadas parciales (`recorrido-parcial.mjs`):**
- MH3 + MH4: **107/107** (3 de arranque + 47 + 57).
- Solo MH4: **60/60** (3 + 57).

### 5.2 Ejecutadas de nuevo, una a una

| Suite | Resultado |
|---|---|
| Paso 1 · `test-estados-horario` | 139 ✓, 0 ✗ |
| Paso 2 · `test-activar-horario` | 129 ✓, 0 ✗ (128 + 1: a dos comprobaciones se les dio la vuelta y se añadió una) |
| Paso 3 · `test-mis-horarios-vista.jsx` | 79 ✓, 0 ✗ |
| `test-mis-horarios` (E3 F5) | 52 ✓, 0 ✗ |
| `test-horario` | 131 ✓, 0 ✗ |
| `test-horario-top` | 45 ✓, 0 ✗ |
| `test-horario-estructura` | 121 ✓, 0 ✗ |
| `test-horario-editor` | 133 ✓, 0 ✗ |
| `test-horario-datos` | 124 ✓, 0 ✗ |
| `test-hoy` | 83 ✓, 0 ✗ |
| `test-solapamientos-horario` | 42 ✓, 0 ✗ |
| `test-historial-versiones` | 137 ✓, 0 ✗ |
| `test-escritor-horario` | 168 ✓, 0 ✗ |
| `test-horarios-entrega-a` | 509 ✓, 0 ✗ |
| `test-horarios-solo-lectura.jsx` | 33 ✓, 0 ✗ |
| `test-escritor-horario-vista.jsx` | 36 ✓, 0 ✗ |
| **Motion System, las 21 suites (f0 … f20)** | **todas 0 ✗**. f20: «🚨 MOTION SYSTEM — SEALED: todo a cero» |
| `vite build` | correcto |

### 5.3 `bash scripts/verificar.sh` completo

Pasada completa del 2026-11-29, de 14:05:51 a 15:10:44, sobre el árbol con todos los cambios de los pasos 0–4 sin commit.

- **Salida: `exit=0` y «═══ TODO CORRECTO ═══».** Ni un ✗ en todo el registro, ni en `/tmp/jc_app.log`.
- Build de Vite, pruebas de Node, banco de renderizado y reglas invariantes: en verde. Entre ellas, la línea nueva
  «Acciones de gestión de Mis horarios (Horarios F3 · paso 4) — 167 comprobaciones», más las de los pasos 1 (139), 2 (129)
  y 3 (79).
- **Chromium (`scripts/test-app-real.mjs`): 4629 comprobaciones correctas, 0 fallos.** Son las 4571 de la pasada anterior,
  menos las 46 que tenía MH3, más las 47 que tiene ahora, más las 57 de MH4.
- **Omitida por falta de infraestructura (⏭, no aprobada):** la línea «Horarios · historial, guardia, escritor de
  `horarioTop`, operación protegida, su cliente, R3, R4, R5 y la instalación conjunta contra PostgREST local». Se salta
  porque el entorno no tiene `HV_PGRST_URL`. Es la misma omisión de las pasadas anteriores. Este paso no toca SQL ni el
  escritor protegido, pero esas suites no se han ejecutado aquí y no se dan por buenas.
- **Lo que las pruebas no cubren (R1):** Supabase real, la sincronización entre dispositivos, el aspecto en el iPhone y el
  recorrido tocando la pantalla.

---

## 6. Diferencias respecto al diseño (`docs/20` §7.3 y §10)

| Diseño | Aquí | Motivo |
|---|---|---|
| `⋯` con todas las acciones del estado | Solo las que existen: Editar y las cinco de gestión | Regla 8. «Ver solo este», «Cambiar nombre y fechas», las versiones, «Exportar» y «Eliminar» desde Mis horarios no se implementan en este encargo |
| «Duplicar» **pregunta desde cuándo** empieza la copia | No pregunta: la copia nace **sin fecha y desactivada** (el valor por defecto del diseño) | Preguntar la fecha es «Cambiar nombre y fechas», que no está en el encargo |
| §10.1: «Ver Inglés» para abrir el detalle de la otra actividad | No está; las salidas son las de §10.3, «Editar X» y «Dejarlo desactivado» | El detalle de actividad no existe aún (sin clasificar en C-91) |
| §10.1: «Coincidiría con 3 actividades», con un «Ver» cada una | La frase de §10.3 y la lista en texto, hasta 6 y «Y N más» | Mismo motivo: no hay detalle al que llevar |
| §10.3: «Restaurar» de un eliminado | No aplica | La papelera está aplazada hasta E1-P (C-92 punto 2) |
| Cabecera con `⋯` y «+ Crear un horario» | No están | Pasos siguientes; un `⋯` vacío sería decorativo |
| Aviso tras la acción con «Deshacer» | Aviso en texto, sin botón Deshacer en la tarjeta | El paso sí entra en el Deshacer global (Ajustes → Datos); un botón propio sería otra pieza nueva |

---

## 7. Bloqueos y limitaciones

- **Ninguna operación ha quedado bloqueada:** las cinco se pudieron hacer con las protecciones existentes.
- **Pendiente de Josué (no se ha cambiado):**
  - El «Duplicar» / «Duplicar para otro curso» de Opciones avanzadas sigue dejando la copia **archivada** (GE F2). No activa
    nada, pero no es «desactivada» como pide C-92 punto 4. Unificarlo cambia el comportamiento de Opciones avanzadas: anotado
    en `docs/03`, «C-92 · paso 4».
  - Las fechas imposibles (`'2026-13-40'`, comparación como texto) siguen sin corregir, como decidió C-92 punto 3.
- **Aviso tras guardar:** se dice en Mis horarios. Si él sale de la pantalla antes de que llegue, el aviso no le sigue; el
  indicador global de sincronización sí.
- **R1 (lo que las pruebas no cubren):** el aspecto y el toque en su iPhone, Supabase real (las pruebas usan el doble del
  servidor protegido y el laboratorio), la sincronización entre dos aparatos de verdad y la red real.

---

## 8. Archivos

**Nuevos:**
- `src/lib/gestionHorarios.js`
- `scripts/test-gestion-horarios.mjs`
- este informe

**Modificados en este paso:**
- `src/views/MisHorariosView.jsx`: acciones, `⋯`, aviso de coincidencias, avisos, `avisoTrasGuardar` y `escritorAlDia`.
- `src/App.jsx`: `onCambiar`, `asignaturas` y `escritor` de `MisHorariosView`, en el mismo `case`.
- `src/views/HorarioView.jsx`: los dos «Restaurar» / «Recuperar «X»», la línea explicativa y los desactivados en la pantalla
  vacía.
- `scripts/test-activar-horario.mjs`: dos comprobaciones con la vuelta dada y una añadida.
- `scripts/test-mis-horarios-vista.jsx`: comprobaciones con la vuelta dada y la sección 6.
- `scripts/test-app-real.mjs`: MH3 ajustada y MH4 nueva.
- `scripts/verificar.sh`: una línea nueva para `test-gestion-horarios.mjs`.
- `docs/03`: entrada nueva «C-92 · paso 4», añadida al final; lo anterior, intacto.

**Conservado, comprobado contra la copia del principio:**
- Los informes de los pasos 0, 0-bis, 1, 2 y 3, el de los 7 fallos de Chromium y el de flow-end: idénticos.
- `estadosHorario.js`, `activarHorario.js` y `test-estados-horario.mjs`: idénticos.
- `docs/19`, `docs/20`, `docs/claude/11_horarios.md`, `profundidad.js`, `test-motion-f6.mjs`, `agrupadores.js`,
  `auditoriaDist.js`, `iconosAgrupadores.jsx` y `AgrupadorView.jsx`: el mismo cambio que antes.
- En los demás archivos tocados, todo lo añadido en los pasos anteriores sigue. Solo cambian las comprobaciones a las que se dio
  la vuelta y una línea de comentario de `App.jsx` ampliada.
- `package.json` y `package-lock.json`: sin cambios.
- Sin SQL, sin Supabase, sin Vercel, sin commit, push, PR, merge ni despliegue.
