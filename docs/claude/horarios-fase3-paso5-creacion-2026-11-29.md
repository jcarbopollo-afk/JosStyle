# Horarios · Fase 3 · paso 5 — crear un horario nuevo desde «Mis horarios»

> Encargo de Josué del 2026-11-29. Rama `claude/horarios-fase3-compacto`, base `908801c`, **sin commit**.
> Todo lo de los pasos 0–4 sigue en el árbol, sin commit y sin tocar (salvo lo que se dice en §3).

---

## 1. Qué existía antes (auditoría previa)

Leído: `docs/17`, `docs/19`, `docs/20` (§7.1, §8.1, §8.2, §12.1), `docs/03` C-91 y C-92 (con las notas de los pasos 2 y 4),
los informes de los pasos 0–4 y el código de creación, edición, guardado y gestión.

| Pregunta | Respuesta (antes de este paso) |
|---|---|
| ¿Se pueden crear horarios desde la interfaz? | **Sí, pero solo desde Horario**: el estado vacío («Crear mi primer horario») y, en edición, «Otro horario». Desde **Mis horarios, no**: su vacío decía «Se crea desde Horario» y llevaba allí. |
| ¿Flujo completo o parcial? | Completo en Horario: formulario `CrearHorario` (nombre, «De qué es», plantilla) → `crearDesdePlantilla` (`src/lib/horarioEditor.js`) → `onCrearHorario` → se abre en edición. |
| ¿Usa el escritor protegido? | **Sí**: `onCrearHorario` es `snapshotAndSave({ horarioTop })` → `guardarHorario` → el escritor protegido (DEP-35), igual que cada cambio del editor. En solo lectura no se ofrece crear y `snapshotAndSave` lo rechaza igualmente. |
| ¿Identificadores independientes? | **Sí**: `crearHorario` y `crearColumna`/`crearFila` usan `uid()`; el horario nace sin clases. |
| ¿Nace desactivado? | **No: nace ACTIVO** (`crearHorario`: `activo: true`). Contra el punto 4 de C-92. |
| ¿Depende de `horarioBorradores` o de la entrega B? | **No**: escribe solo `horarioTop`, con los campos de siempre. |
| ¿Pruebas suficientes? | `crearDesdePlantilla` tiene sus pruebas de HT F3 (`test-horario-editor.mjs`); **no había ninguna** de crear desde Mis horarios, del estado inicial desactivado, de cancelar ni de un guardado fallido al crear. |

**Conclusión de la auditoría:** la creación existe y es segura, pero **no está en Mis horarios** y **no nace desactivada**. Lo
que faltaba es el punto de entrada en Mis horarios y el estado inicial; no hacía falta otra creación.

## 2. Qué se ha implementado

Solo lo que faltaba, reutilizando lo que había:

1. **`crearHorarioNuevo(estado, { nombre, tipo, plantillaId, hoy })`** en `src/lib/gestionHorarios.js` (pura). Llama a
   `crearDesdePlantilla` —la creación de siempre— y solo cambia el estado del horario resultante a
   `activo: false, archivado: false`. Sin una fecha que existe o con un estado que no es un objeto, devuelve **el mismo**
   estado (`aplicado: false`, `motivo: 'datos'`, «No se ha cambiado nada»). Ni un campo nuevo.
   `textoDeHecho('crear', nombre)`: «Se ha creado «X», desactivado: no sale en tu agenda hasta que lo actives.»
2. **`CrearHorario` se exporta** de `src/views/HorarioView.jsx` (una palabra, `export`, y su comentario). El formulario no cambia.
3. **«Mis horarios»** (`src/views/MisHorariosView.jsx`):
   - **«+ Crear un horario»** como acción principal bajo el título (`docs/20` §7.1). Con una sola manera de crear, va directo
     al formulario (§8.1: «Mientras haya una sola opción, esta pantalla no existe»). Ni «Asistente» ni «Importar» (regla 8).
   - El **vacío** (ningún horario) ofrece «Crear un horario» y dice «nace desactivado y lo activas cuando esté listo»
     (`docs/20` §12.1). Sin con qué crear (sin `onCambiar` o sin `editor`), sigue el vacío de antes, que lleva a Horario.
   - Se ofrece solo si hay con qué guardar (`onCambiar`) **y** con qué completarlo (`editor`), la fecha es válida y **no**
     está en solo lectura.
   - **Crear** → `crearHorarioNuevo` → `onCambiar(r.estado)` (el mismo de las acciones del paso 4). Entonces:
     - **llegó** (`ok`): aviso «Se ha creado «X», desactivado…» y se abre **el editor de siempre** sobre él (el «Editar» del
       paso 3: `vistaHorario({ editarHorarioId })`, en la semana y en edición);
     - **pendiente** (sin red o sin confirmar): se dice «Tu cambio del horario todavía no ha llegado a tu cuenta.», **no** se
       dice «creado» y **no** se abre el editor; cuando el escritor queda al día (`escritorAlDia`, paso 4), el aviso pasa a
       «creado» y entonces se abre el editor;
     - **falla** (solo lectura, conflicto, bloqueado…): se dice el texto del guardado y no se abre nada.
   - **Antes de escribir**, si el escritor tiene un conflicto abierto o está bloqueado (`motivoParaNoCrear`), no se crea:
     «Ahora no se puede crear un horario: tu horario tiene un cambio sin resolver. No se ha cambiado nada.»
   - **Cancelar** solo cierra el formulario: vive en memoria, no se escribe nada y no queda nada en pantalla.
   - Una creación a la vez (el mismo `ocupado` de las acciones).
4. **`App.jsx` no cambia** en este paso: Mis horarios ya recibía `onCambiar`, `editor` y `escritor` desde el paso 4.

## 3. Protecciones y operaciones utilizadas

- **Escritura:** solo `onCambiar` → `snapshotAndSave({ horarioTop })` → `guardarHorario` → escritor protegido (DEP-35). Ningún
  camino nuevo. `saveData` sigue rechazando `horarioTop` (comprobado en la sección 8 de `test-gestion-horarios.mjs`).
- **Solo lectura:** no se ofrece crear (pantalla) y `snapshotAndSave` lo rechaza (App.jsx): dos puertas, como en el paso 4.
- **Conflicto o bloqueo del escritor:** no se escribe (comprobación previa).
- **Sin activación automática:** nace desactivado; activarlo es la acción del paso 4, con N-1.
- **Nada de borradores, papelera, entrega B, Fase 4 ni importación/asistente.**
- **Pasos 1–4 intactos.** Lo que se ha tocado de ellos es solo para encajar el paso 5:
  - la cabecera de `MisHorariosView.jsx` ya no dice que «Crear» no existe;
  - la comprobación «Mis horarios entrega el cambio en UN sitio» (`test-gestion-horarios.mjs` §8 y `test-mis-horarios-vista.jsx`
    §5) **se da la vuelta** a «en DOS sitios» (acciones y crear), y se comprueba qué entrega cada uno;
  - dos comprobaciones de la sección 6 de la vista que decían «ni Crear» se dan la vuelta a «solo “Crear un horario”» (y siguen
    exigiendo que no salgan Asistente, Importar, Eliminar, versiones ni «igualmente»);
  - el rótulo de la línea de `verificar.sh` pasa a «Acciones de gestión y creación de Mis horarios (Horarios F3 · pasos 4 y 5)».

## 4. Decisiones técnicas

| | Decisión | Por qué |
|---|---|---|
| D-1 | Reutilizar `CrearHorario` y `crearDesdePlantilla` | «No introducir una segunda implementación de creación». |
| D-2 | El estado se cambia **después** de `crearDesdePlantilla`, no dentro | No cambia la creación de Horario (que no se toca) ni las pruebas de HT F3. |
| D-3 | El editor se abre **solo cuando el guardado ha llegado** | «No presentar como creado algo que no se ha guardado». |
| D-4 | Pendiente → se abre al llegar (si no se ha hecho otra cosa mientras) | En Chromium el primer guardado tras abrir la app contesta «pendiente» y llega poco después (D-8 del paso 4): sin esto, crear no abriría el editor casi nunca. |
| D-5 | No crear con un conflicto abierto o bloqueado | El cambio se apuntaría encima de algo sin resolver. |
| D-6 | La creación de Horario sigue naciendo activa | Cambiarla obliga a tocar el editor (Horario solo enseña activos). Queda para Josué: `docs/03` C-92 · paso 5. |

## 5. Pruebas y resultados

### 5.1 Pruebas nuevas

- **`scripts/test-gestion-horarios.mjs` §10** (pura, 42 comprobaciones nuevas; la suite tiene **208**):
  - creación correcta, al final de la lista, con su nombre;
  - **desactivado** (ni activo ni archivado), estado del paso 1 «desactivado», fuera de `horariosQueCuentan`;
  - **fuera de la agenda** (cuatro semanas de `resolverDia`) y la agenda entera (lo que sale y lo que coincide) igual;
  - **id nuevo**, columnas y filas con ids propios y no repetidos, sin clases;
  - **los demás horarios, iguales**; excepciones, actividades y clases, iguales (salvo la normalización de siempre);
  - dos creaciones seguidas, dos ids distintos;
  - es **lo que da `crearDesdePlantilla`** salvo el estado, y sin ningún campo nuevo;
  - las cuatro plantillas; el primer horario (sin ninguno antes);
  - se puede activar después y pasa N-1;
  - rechazos (sin fecha, fecha que no existe, estado que no es un objeto): **el mismo estado**, «No se ha cambiado nada».
- **`scripts/test-mis-horarios-vista.jsx` §7** (pintado, 15 nuevas; la suite tiene **94**):
  - «Crear un horario» sale una vez con `onCambiar` y `editor`;
  - **no** en solo lectura, sin `onCambiar`, sin `editor` ni con una fecha que no existe;
  - el vacío con crear (y sin crear, el de antes);
  - nada se abre ni se crea al pintar;
  - `motivoParaNoCrear` (al día o pendiente sí; conflicto o bloqueado no);
  - es `CrearHorario` de HorarioView y `crearHorarioNuevo` (ni `crearDesdePlantilla` ni `uid` en Mis horarios);
  - el editor se abre solo al llegar; cancelar solo cierra;
  - la creación de HorarioView no cambia.
- **Chromium, `scripts/test-app-real.mjs`, sección «Horarios F3 · paso 5» (MH5, 41 comprobaciones)**, tocándolo y mirando lo
  guardado por el doble del servidor protegido:
  1. **Cancelar** con un nombre escrito: no queda nada en pantalla, **ningún intento de escritura**, sigue un horario.
  2. **Crear** «Academia MH5»: llega a la cuenta **desactivado**, por `protegido_aplicar`; plantilla Colegio (5 días, 6 franjas)
     con ids propios; el otro horario y sus clases **iguales**; sin clases; **se abre el editor de siempre** sobre ese horario
     («Editar «Academia MH5»», «Añadir día») y dice «Se ha creado… desactivado».
  3. En el editor se añade una clase (crear rápido, «Dibujo MH5»): llega a la cuenta, el horario **sigue desactivado**; en la
     lista está en Desactivados; en **Horario** sale «Inglés MH5» del activo (control) y **nada** de «Academia MH5» ni de
     «Dibujo MH5». Se mira la vista de entrada (Hoy) y, además, las de «Semana» y «Agenda» si el botón se puede tocar; la
     prueba no exige que se hayan podido abrir. La garantía de las cuatro semanas es la de la prueba pura (§10).
  4. **Sin red**: no llega nada, **no se dice «creado»** y **no se abre el editor**; al volver la red, llega desactivado,
     entonces se abre su editor y dice «creado»; el activo sigue igual.
  5. **Solo lectura** (`version: 2`): no se ofrece «Crear un horario» y no se intenta escribir.
  6. Ni un error en la consola; `almacen` queda como estaba.

### 5.2 Ejecuciones por separado (todas exit 0, 0 ✗)

| Suite | ✓ |
|---|---|
| `test-gestion-horarios` (pasos 4 y 5) | 208 |
| `test-mis-horarios-vista` (pasos 3, 4 y 5) | 94 |
| `test-estados-horario` (paso 1) | 139 |
| `test-activar-horario` (paso 2) | 129 |
| `test-mis-horarios` | 52 |
| `test-horario` | 131 |
| `test-horario-top` | 45 |
| `test-horario-estructura` | 121 |
| `test-horario-editor` | 133 |
| `test-horario-datos` | 124 |
| `test-hoy` | 83 |
| `test-solapamientos-horario` | 42 |
| `test-historial-versiones` | 137 |
| `test-escritor-horario` | 168 |
| `test-horarios-entrega-a` | 509 |
| `test-horarios-solo-lectura` | 33 |
| `test-escritor-horario-vista` | 36 |
| Motion `test-motion-f0` … `f20` (21 suites) | todas 0 ✗; f20: «MOTION SYSTEM — SEALED: todo a cero» |

Chromium por partes (`scripts/recorrido-parcial.mjs`, que añade 3 comprobaciones de arranque):
- MH5 sola: **44/44**;
- MH3 + MH4 + MH5: **148/148** (47 + 57 + 41 + 3).

(La línea de `verificar.sh` cuenta los «✓» del registro, que incluyen el «✓ todo correcto» final: por eso dice una más que la
suite.)

### 5.3 `bash scripts/verificar.sh` completo

Ejecutado entero el 2026-11-29 (15:27 → 16:31). **Salida 0 y «═══ TODO CORRECTO ═══».**

- Líneas ✓: 287. Líneas ✗: **0**.
- Chromium (`scripts/test-app-real.mjs`): **4670 comprobaciones correctas** (las 4629 de antes + las 41 de MH5), ni un error en la consola.
- Línea nueva: «Acciones de gestión y creación de Mis horarios (Horarios F3 · pasos 4 y 5) — 209 comprobaciones» (208 de la suite + su línea final «todo correcto»).
- **Omitida (⏭), no aprobada:** la línea de Horarios contra PostgREST local (historial, guardia, escritor de `horarioTop`, operación protegida, su cliente, R3, R4, R5 y la instalación conjunta), porque en este entorno no hay `HV_PGRST_URL`. Es la misma omisión que en los pasos anteriores.

## 6. Diferencias con el diseño (`docs/20`)

- **§8.2 «Crear a mano»**: el diseño pide solo «Nombre» y «¿Desde dónde?», con el botón «Empezar», y deja el tipo para «Cambiar
  nombre y fechas». Se usa **el formulario de siempre** (Nombre, «De qué es», «Empezar con» y «Crear»), porque el encargo prohíbe
  una segunda creación. Tampoco están «Una plantilla tuya ▸» ni «Copiar uno de mis horarios ▸» (no estaban en el formulario).
- **§8.2 «Empezar abre el editor del borrador»** y **§7.1 «Sin terminar»**: sin la entrega B no hay borradores. Se abre el
  editor de siempre, y lo que se escribe se guarda en cuanto se toca (como cualquier cambio del editor).
- **§8.1** con tres opciones: solo existe «Crear a mano», así que esa pantalla no se pinta (lo dice el propio §8.1).
- **C-92 punto 4** se cumple en Mis horarios, pero **no** en la creación de Horario (sigue activa) ni en el «Duplicar» de
  Opciones avanzadas (copia archivada, paso 4). Las dos quedan para Josué (`docs/03` C-92 · paso 5).

## 7. Bloqueos y limitaciones

- **La creación desde Horario sigue naciendo activa.** No es un bloqueo de este paso (Mis horarios sí crea desactivado), pero es
  una incoherencia con C-92 punto 4 que no se ha tocado porque cambia el editor. **Pendiente de Josué.**
- **El «Duplicar» de Opciones avanzadas** sigue dejando la copia archivada (paso 4): no afecta a la creación y **no se ha
  cambiado**.
- **El guardado es optimista** (como cada cambio del editor): mientras está pendiente, el horario nuevo ya sale en la lista,
  desactivado, con el aviso «todavía no ha llegado». C-84: lo pendiente vive en memoria; si se cierra la app antes de que llegue,
  se pierde, y el indicador lo dice. No es propio de este paso.
- **Un fallo definitivo** (conflicto que llega a la vez): el horario puede quedarse en pantalla sin guardar hasta «Ver lo de
  ahora», como cualquier cambio del editor. Se reduce con la comprobación previa (D-5); no se ha añadido otro mecanismo de
  deshacer.
- **R1, lo que las pruebas no cubren:** Supabase real, la sincronización entre dispositivos, el aspecto en el iPhone y el
  recorrido tocando la pantalla de verdad.

## 8. Estado de Git

- Rama `claude/horarios-fase3-compacto`, `HEAD` en `908801c` (la base). **Ni un commit, push, PR, merge ni despliegue.** Ni SQL,
  ni Supabase, ni Vercel, ni `main` ni otras ramas. `package.json` y `package-lock.json` sin tocar.
- Archivos tocados en este paso:
  - `src/lib/gestionHorarios.js`;
  - `src/views/MisHorariosView.jsx`;
  - `src/views/HorarioView.jsx` (solo el `export` de `CrearHorario` y dos comentarios);
  - `scripts/test-gestion-horarios.mjs`;
  - `scripts/test-mis-horarios-vista.jsx`;
  - `scripts/test-app-real.mjs` (sección MH5);
  - `scripts/verificar.sh` (rótulo);
  - `docs/03` (nota C-92 · paso 5, añadida al final: las 2046 líneas de antes, idénticas);
  - este informe.
- Lo de los pasos 0–4 sigue en el árbol, sin commit.
