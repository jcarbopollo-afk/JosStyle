# Horarios · Fase 3 — Funciones finales: Cambiar nombre y fechas, Eliminar y versiones (2026-11-30)

> Encargo de Josué del 2026-11-30. Autoriza implementar y verificar **solo** tres funciones, con sus pruebas y su
> documentación:
> - «Cambiar nombre y fechas» de un horario;
> - «Eliminar» un horario desde Mis horarios;
> - renombrar y eliminar versiones.
>
> **No autoriza:**
> - commit, push, PR, merge ni despliegue;
> - SQL, ni cambios en Supabase, Vercel o producción;
> - la papelera;
> - Fase 4 ni Fase 5;
> - cambiar decisiones aprobadas.
>
> Rama `claude/horarios-fase3-compacto`. Se conservan todos los cambios anteriores de la Fase 3, sin commit. Antes de tocar
> nada se hizo copia de los archivos en el scratchpad (`antes-finales/`). **Esto no cierra la Fase 3**: después hay una
> auditoría final independiente.

---

## 1. Estado inicial de cada función

| Función | Qué había | Qué faltaba |
|---|---|---|
| **Cambiar nombre y fechas** | El catálogo de acciones ya la tenía (`estadosHorario.js`, paso 1: en el `⋯` de activos y desactivados). El modelo ya tiene `nombre`, `desde` y `hasta` | **Todo lo demás.** Ninguna función la hacía y ninguna pantalla permitía cambiar el nombre ni las fechas de un horario (solo se ponían al crear). Mis horarios no la enseñaba (regla 8: solo lo que funciona). Además, el defecto conocido: el motor acepta fechas imposibles («2026-13-40»), porque solo mira la forma |
| **Eliminar desde Mis horarios** | El catálogo la tenía en los cinco estados. **La operación ya existía en el editor:** `eliminarDeVerdad` (sin `confirmado` no borra) y la confirmación de `impactoEliminarHorario` (`misHorarios.js`), con Opciones avanzadas → Eliminar | La entrada en el `⋯` de Mis horarios, con su confirmación y su aviso |
| **Renombrar y eliminar versiones** | **El escritor del historial ya las tenía:** `renombrarVersionManual` y `eliminarVersionManual` (`historialVersiones.js`, DEP-31). Solo aceptan una versión manual, con la vista completa y sin nada sin resolver, con escritura condicional y candado. Tenían pruebas en `test-historial-versiones.mjs` | Las funciones de la lógica que las llaman y dicen el resultado, y la pantalla: el `⋯` de cada versión tuya, el formulario del nombre y la confirmación de `docs/20` §11.4 |

## 2. Implementación

### 2.1 Cambiar nombre y fechas

**La lógica.** `cambiarNombreYFechas(estado, horarioId, { nombre, desde, hasta }, { hoy, asignaturas })`, en
`src/lib/gestionHorarios.js`. Es pura y devuelve el estado siguiente o el motivo:
- **Estado del horario:** permitido donde lo dice `accionesDeEstado` (activos y desactivados). Un archivado no:
  `no_permitida`, porque primero se recupera.
- **Nombre:** sin espacios a los lados y no vacío (`nombre_vacio`).
- **Fechas:**
  - cada una vacía o **un día que existe** (`fechaValida` de `helpers.js`, que comprueba el día y no solo la forma);
  - una imposible se rechaza diciendo cuál (`fecha_imposible`: «La fecha de fin «2026-13-40» no existe»);
  - un fin anterior al inicio, también (`rango`);
  - el mismo día de inicio y de fin sí vale.
- **Sin cambios:** se dice y no se escribe (`sin_cambios`).
- **Qué cambia:** solo `nombre`, `desde` y `hasta` de ESE horario (`conCampos`, la de siempre). Mismo id, mismas clases y
  excepciones, ningún otro horario, ningún campo nuevo.
- **N-1:** la misma `comprobarCambio` (§5). Si no se puede guardar: `coincide`, con la comprobación. Si no se puede
  comprobar: `datos`.

**La pantalla.** `FormularioNombreYFechas`, dentro de la tarjeta de Mis horarios:
- los campos: Nombre, «Empieza (opcional)» y «Termina (opcional)», con el campo de fecha del navegador;
- la línea «Sin fechas, vale siempre. Las fechas deciden qué días sale en tu agenda.»;
- «Guardar» y «Cancelar».

Lo que no se puede guardar se dice dentro del formulario y no se escribe nada. Con una coincidencia sale cada momento
(«los lunes: Piano (Conservatorio) de 10:00 a 11:00 coincide con Mates (Instituto)…») y la salida.

**Las fechas imposibles (lectura que respeta las dos partes, regla 49, anotada en `docs/03`).** El encargo pide «corregir el
problema conocido de fechas imposibles» y, a la vez, «respetar el modelo de fechas y las reglas actuales de vigencia, sin
modificar el modelo».
- **Corregido donde hacía daño:**
  - **ningún camino de la pantalla puede ya guardar una fecha imposible**;
  - una que ya estuviera guardada se **ve** («La fecha de fin guardada («2026-13-40») no existe: elige otra o déjala en
    blanco») y se **corrige** desde el formulario (`fechaParaFormulario`).
- **No se ha cambiado cómo el motor lee una fecha imposible ya guardada.** La sigue comparando como texto, y N-1 reproduce
  ese borde. Cambiarlo movería la agenda de ese horario sin que nadie lo pida:
  - «sin límite» podría meter coincidencias;
  - «no vigente» escondería clases.
- Queda como riesgo (§11).

### 2.2 Eliminar desde Mis horarios

**La lógica.**
- `eliminarDesdeMisHorarios(estado, horarioId, { confirmado, hoy })`:
  - permitido en los cinco estados;
  - **sin `confirmado: true` no elimina nada**;
  - con él, la operación del editor, `eliminarDeVerdad`: se van ese horario, sus clases y sus excepciones, y las actividades
    se quedan.
- `impactoDeEliminar` da la frase de la confirmación: `impactoEliminarHorario`, la misma que el editor.

**La pantalla.** `ConfirmarEliminar`, dentro de la tarjeta:
- «¿Eliminar «X»?»;
- qué se va («Se borrará «X» y sus N clases…»);
- «Esta acción es permanente: un horario borrado no se puede recuperar. No pasa por «Eliminados recientemente».»;
- qué se conserva;
- «Eliminar horario» (en rojo, lo único destructivo de la pantalla) y «Cancelar».

**Cómo se guarda.**
- **Cancelar** no cambia nada.
- **Confirmar** elimina el horario de esa tarjeta, por su id, nunca por el nombre. Se guarda por el `onCambiar` de siempre y
  se dice «se ha eliminado» solo con la respuesta del guardado.
- **Si el guardado falla**, se dice el fallo y nunca «eliminado».

Sin papelera: sigue aplazada hasta E1-P (C-92 punto 2).

### 2.3 Renombrar y eliminar una versión

**La lógica.** En `src/lib/versionesHorario.js`, sobre el escritor del historial:
- **`renombrarVersion({ escritor, versionId, nombre, nombreActual })`:**
  - un nombre vacío no se guarda, y el mismo nombre se dice («Ese ya es su nombre»);
  - si no, `renombrarVersionManual`;
  - mismo id y mismo contenido.
- **`eliminarVersion({ escritor, versionId, confirmado })`:**
  - sin confirmar, nada;
  - si no, `eliminarVersionManual`, que solo marca esa versión.
- **Los resultados:**
  - «hecha» solo si el escritor lo **confirma**;
  - «sin confirmar», con su `opId` y el texto de lo que se confirmaría, para Reintentar;
  - o el motivo del escritor: automática, sin resolver, historial incompleto o de otra versión…
- Ninguna toca el horario.

**La pantalla.** `VersionesHorarioView`, en cada versión **tuya** que se puede cambiar:
- un `⋯` («Más acciones de la versión «X»») con «Cambiar el nombre» y «Eliminar esta versión»;
- el nombre se cambia en la misma fila, con «Guardar el nombre» y «Cancelar»;
- la confirmación es la de `docs/20` §11.4: «¿Eliminar la versión «X»?», «Se elimina solo esta versión. Tu horario y las
  demás versiones no cambian.», [Eliminar esta versión] (`toque-destructivo`) y [Cancelar];
- los avisos: «Nombre cambiado.» y «Versión eliminada.», confirmados;
- «Reintentar» dice al confirmar lo de **esa** operación, no siempre «Versión guardada».

**Qué no tiene `⋯`:**
- las automáticas (también la copia previa a recuperar, que así se conserva);
- las sin resolver;
- con el historial incompleto o de una versión más nueva;
- las de un archivado (solo ver);
- en solo lectura;
- **mientras se guarda, se recupera o se gestiona otra cosa** (`trabajando`): una cosa a la vez.

**Concurrencia.**
- **En la misma pantalla:** nada se ofrece mientras algo está en marcha, y un segundo toque no hace nada (`ocupado`).
- **Entre pestañas o aparatos:** las operaciones del historial van en fila por su candado y su escritura condicional. La
  prueba lanza renombrar y eliminar a la vez, y las dos se aplican sin pisarse.
- **Si la versión cambia mientras se recupera** (otro aparato la elimina), la recuperación ya tiene el contenido leído y se
  protege por sí sola. Hace la copia previa, comprueba que lo de ahora no ha cambiado y pasa N-1.

## 3. Archivos modificados

| Archivo | Cambio |
|---|---|
| `src/lib/gestionHorarios.js` | `cambiarNombreYFechas`, `fechaParaFormulario`, `impactoDeEliminar`, `eliminarDesdeMisHorarios`, `TEXTOS_NOMBRE_Y_FECHAS`; dos frases nuevas en `textoDeHecho` |
| `src/lib/versionesHorario.js` | `renombrarVersion`, `eliminarVersion`, `TEXTOS_GESTION_VERSION` |
| `src/views/MisHorariosView.jsx` | Las dos acciones en `ACCIONES_DISPONIBLES` (`ACCIONES_DE_EDICION`); `FormularioNombreYFechas` y `ConfirmarEliminar` en la tarjeta. Un solo camino de escritura de la tarjeta (`guardarConAviso`), que ahora usan también las acciones de gestión: sin duplicar |
| `src/views/VersionesHorarioView.jsx` | El `⋯` de las versiones tuyas, renombrar, la confirmación de eliminar, `trabajando`, y Reintentar con el texto de su operación |
| `scripts/test-funciones-finales-horarios.mjs` | **Nuevo** (75) |
| `scripts/test-app-real.mjs` | **Sección MH12** (68) |
| `scripts/verificar.sh` | Su línea |
| `scripts/test-mis-horarios-vista.jsx`, `scripts/test-versiones-horario-vista.jsx`, `scripts/test-versiones-horario.mjs` | Comprobaciones dadas la vuelta (§6) |
| `docs/03_CONTRADICCIONES_DUPLICADOS_DEPENDENCIAS.md` | Entrada nueva al final, «C-92 · funciones finales»; lo anterior, intacto (comprobado con `cmp`) |
| `docs/claude/11_horarios.md` | El estado |
| Este informe | Nuevo |

## 4. Escritores protegidos utilizados

- **El horario** (nombre, fechas, eliminar) se escribe **solo** por el `onCambiar` de Mis horarios:
  `snapshotAndSave({ horarioTop })` → escritor protegido (DEP-35). Pasa por la red de N-1 de `App.jsx`, con su paso de
  Deshacer, que también pasa N-1.
  - Mis horarios sigue teniendo **tres** llamadas a `onCambiar`: la tarjeta, crear, y recuperar una versión.
  - Cada estado que llega lo ha calculado una función de la lógica.
- **Las versiones** se escriben **solo** por el escritor del historial (`horarioVersiones:<aparato>`, DEP-31). La pantalla
  no lo llama directamente, solo a la lógica.
- Ni `saveData` ni ningún camino nuevo. Lo vigilan las pruebas estáticas (§6).

## 5. Protección N-1

- **Cambiar fechas:** `comprobarCambio(antes, después)`, la misma de cualquier cambio, de activar y de Deshacer.
  - Compara la agenda entera de hoy en adelante: internas, externas y agravadas.
  - **Probado:**
    - adelantar el inicio de un horario que empieza más adelante, o quitarle el fin a uno ya terminado, lo mete en la agenda
      y, si coincide, no se guarda;
    - lo que ya estaba y no empeora sí se guarda;
    - un desactivado cambia fechas y **sigue desactivado** (no entra en la agenda);
    - cambiar solo el nombre no se bloquea nunca.
- **Eliminar:** solo quita, así que no puede introducir coincidencias (pasa la red igualmente).
- **Versiones:** renombrar y eliminar no tocan el horario. Recuperar una versión sigue con N-1 (probado otra vez: con Piano a
  la misma hora no se recupera).

## 6. Pruebas

**Nuevas.**
- **`scripts/test-funciones-finales-horarios.mjs` (75 comprobaciones, en `verificar.sh`).**
  - **Cambiar nombre y fechas:**
    - renombrado válido;
    - nombre vacío o que no es texto;
    - id, clases, excepciones y los demás horarios, iguales;
    - fecha válida, imposible (2026-13-40, 30 de febrero, sin la forma) y rango inválido;
    - una fecha imposible ya guardada se corrige;
    - sin cambios;
    - cambio que no altera la agenda;
    - coincidencia externa, interna y agravada, y la que no empeora;
    - rechazo sin escribir (estado igual);
    - desactivado (sigue desactivado), archivado (no), terminado.
  - **Eliminar:**
    - los cinco estados, cada uno elimina ese y solo ese;
    - sin confirmar, nada;
    - excepciones fuera, actividades dentro;
    - la agenda;
    - un id que no existe no elimina otro;
    - dos horarios con el mismo nombre: se va el del id;
    - la frase de la confirmación.
  - **Versiones (escritor real con doble en memoria):**
    - renombrar (mismo id y contenido, otras versiones y el horario iguales);
    - nombre vacío y el mismo nombre;
    - eliminar (sin confirmar, nada; solo esa);
    - recuperar la renombrada, con su copia automática previa, que no se puede renombrar ni eliminar;
    - una versión inexistente;
    - N-1 al recuperar;
    - sin conexión no se da por hecho;
    - respuesta perdida: sin confirmar, con su opId y texto;
    - renombrar y eliminar a la vez, en fila.
  - **Las pantallas (estático):** solo por la lógica y por el `onCambiar` de siempre, tres llamadas; «hecho» solo con la
    respuesta; nada de papelera; versiones gestionables solo si son tuyas y sin nada en marcha; renombrar o eliminar una
    versión no escribe el horario.
- **MH12 en `scripts/test-app-real.mjs` (68 en Chromium; 71 en la ejecución parcial, con 3 de arranque).** Cinco horarios,
  uno por estado. En Mis horarios:
  - **Cambiar nombre y fechas:**
    - el formulario trae lo de ahora;
    - el nombre cambia con el mismo id, por la operación protegida, y se dice;
    - un nombre vacío se dice y no escribe nada;
    - el formulario cabe en 320, 768 y 1280 px;
    - Cancelar no cambia nada;
    - quitar el inicio de «Futuro» no se guarda (coincidiría con Mates), lo dice y **no llega nada** a la cuenta.
  - **Versiones:**
    - guardar una;
    - renombrarla (en el historial, **esa** versión; el horario, igual);
    - recuperarla deja una copia automática **sin `⋯`**;
    - eliminar la tuya (Cancelar primero; luego, esa y solo esa; la automática se queda).
  - **Eliminar:**
    - la confirmación dice cuál, que es permanente y que no pasa por «Eliminados recientemente»;
    - Cancelar no cambia nada;
    - eliminar en los **cinco estados**: cada vez sale de la cuenta y de la lista **ese** horario y solo ese, con sus clases,
      y se dice.
  - **Un guardado que falla** (`FALLAR_ESCRITURA`): no dice «eliminado» y el horario sigue en la cuenta.
  - Ni un error en la consola.
  - El tamaño 390 px es el de toda la sección.

**Anteriores (ninguna borrada ni aflojada).** 🔄 Se les dio la vuelta, con su nota, a las que decían «esto todavía no
existe»:
- **`test-mis-horarios-vista.jsx`:**
  - el catálogo disponible, ahora con las dos;
  - las acciones de cada estado, en el orden del catálogo;
  - «solo tres llamadas a `onCambiar`», que sigue siendo tres y ahora comprueba también las dos funciones nuevas;
  - la principal sin editor, que es la siguiente del catálogo;
  - el rojo: solo en la confirmación de eliminar, nunca en el aviso de coincidencias.
- **`test-versiones-horario-vista.jsx`:** antes, «sin `⋯`». Ahora exige el `⋯` solo donde se puede, y por la lógica.
- **`test-versiones-horario.mjs`:** antes, «no hay renombrar ni eliminar». Ahora exige que vayan por el escritor desde la
  lógica, nunca desde la pantalla.
- **Dos más, que cazó la primera pasada completa de `verificar.sh` (en rojo, con 2 fallos):**
  - **MH4 en Chromium:** «a 320 px, con el `⋯` abierto, nada se sale». Contaba 5 botones; ahora son 7. Nada se salía
    (`fuera: 0`). Sigue exigiendo lo mismo, con 7.
  - **`test-activar-horario.mjs` (paso 4):** exigía que `gestionHorarios.js` importara de `activarHorario.js` solo la
    activación. Ahora importa también `comprobarCambio`, la regla común, para las fechas. Sigue sin haber otra
    comprobación.
  - Después se repitió la pasada entera.

## 7. Mutaciones

Script en el scratchpad (`mutaciones-finales.mjs`, salida en `mutaciones-finales.txt`):
- cambia cada vez una protección;
- ejecuta cinco suites (funciones finales, Mis horarios, versiones de la vista, versiones y gestión);
- exige que alguna falle;
- restaura siempre el archivo.

| # | Mutación | ¿Detectada? |
|---|---|---|
| F1 | Quitar N-1 de «Cambiar nombre y fechas» | ✅ (6 ✗) |
| F2 | Aceptar fechas imposibles (solo la forma) | ✅ |
| F3 | Aceptar un fin anterior al inicio | ✅ |
| F4 | Aceptar un nombre vacío | ✅ |
| F5 | Eliminar sin confirmar | ✅ |
| F6 | **Eliminar otro horario** (el primero de la lista) | ✅ (6 ✗) |
| F7 | Mis horarios escribe aunque el cambio no se pueda | ✅ (dos suites) |
| F8 | Ofrecer renombrar o eliminar en las automáticas | ✅ (dos suites) |
| F9 | Eliminar una versión sin confirmar | ✅ |
| F10 | Renombrar una versión con el nombre vacío | ✅ |
| F11 | Dar por renombrada una versión que quedó sin confirmar | ✅ |
| F12 | Gestionar versiones mientras se recupera otra | ✅ (dos suites) |

**12 de 12 detectadas.**

## 8. Resultado de `verificar.sh`

**`bash scripts/verificar.sh`: `═══ TODO CORRECTO ═══`, salida 0** (2026-11-30, de 18:21:43 a 19:26:45).

**Ejecutadas y aprobadas:**
- el build de Vite, el banco de renderizado y las reglas invariantes;
- **las 21 suites del Motion System (F0–F20), con F20 SEALED**;
- **las funciones finales: 75**;
- N-1 de B-1 a B-4: 90;
- **Deshacer con N-1** (completo, parcial y nada): 51, más Deshacer por cambios (77) y E1-R · R3 (101);
- los pasos 1–9 de Horarios: 139, 130, 94, 209, 93, 93, 134, 34 y 25;
- E3 F5: 52;
- el resto de Horarios: editor, estructura, `horarioTop`, la entrega A, la guardia, el historial sin PostgREST, versiones…;
- **el recorrido en Chromium: 4968 comprobaciones, 0 fallos**, con MH8 a MH11 y la nueva **MH12 (68)**, con sus tamaños
  (320, 390, 768 y 1280 px entre MH10 y MH12) y sus errores de consola.

**⏭ Omitidas, no aprobadas:** las de **PostgREST local** (sin `HV_PGRST_URL`).

**Pasadas anteriores, contadas tal como fueron:** la primera pasada completa de este encargo (de 17:15 a 18:21) acabó **en
rojo, con 2 fallos**: MH4 contaba 5 botones en el `⋯`, y `test-activar-horario.mjs` miraba las importaciones (§6). Se
corrigieron sin aflojar nada y se repitió la pasada entera. Las cifras de arriba son solo de la segunda.

## 9. Pruebas omitidas y limitaciones

- **⏭ Omitidas:** las suites contra **PostgREST local** (historial, guardia, escritor de `horarioTop`, operación protegida,
  su cliente, R3, R4, R5 y la instalación conjunta), porque no hay `HV_PGRST_URL`. **No aprobadas.**
- **No probado:**
  - Supabase real, ni de pruebas ni de producción, ni la sincronización entre aparatos;
  - Safari y el iPhone de Josué, ni el recorrido tocando la pantalla (R1).
- **El selector de fecha** es el del navegador; en Safari para iOS no se ha visto.

## 10. Diferencias pendientes de la Fase 3

Las de la revisión de bloqueos que siguen, todas aplazadas o aceptadas por decisión, ninguna nueva:
- **Aplazadas:**
  - la papelera (E1-P);
  - «Ver solo este»;
  - «Próximos 7 días» con Semana;
  - `vista`, `choques` y categorías (C-92);
  - la importación de verdad (Fase 5).
- **Diferencias aceptadas:** la cuadrícula de escritorio, la vista de entrada, el gesto, y «Duplicar» sin «desde cuándo».
  Ahora las fechas de la copia se ponen con «Cambiar nombre y fechas».
- **Lo que decidirá la auditoría final independiente:** si la Fase 3 se cierra.

## 11. Riesgos que siguen

1. **Una fecha imposible ya guardada** se sigue leyendo como texto en el motor (§2.1). Ninguna pantalla la escribe ya, y el
   formulario la enseña y la corrige. Si se quiere cambiar la regla de lectura, es una decisión aparte: mueve la agenda.
2. **Eliminar es permanente.** Deshacer de la sesión lo puede devolver, con N-1. Fuera de la sesión, no hay papelera hasta
   E1-P.
3. **Una versión renombrada o eliminada en otro aparato** se ve al volver a leer la lista. La pantalla no se actualiza sola
   mientras está abierta.
4. **El aspecto en un iPhone real** (el formulario, el selector de fecha y la confirmación) no se ha visto.

## Conclusión

- **Cambiar nombre y fechas: terminado.**
  - Nombre validado; fechas vacías o un día que existe (las imposibles se rechazan y una ya guardada se corrige); el fin no
    puede ser anterior al inicio.
  - Mismo id y mismas clases; los demás horarios, intactos.
  - N-1 al cambiar fechas, y el nombre solo no bloquea nunca.
  - El motor sigue leyendo como texto una fecha imposible ya guardada. Se dejó así a propósito y está en los riesgos.
- **Eliminar desde Mis horarios: terminado.**
  - En los cinco estados, con confirmación y Cancelar.
  - Permanente, sin papelera (E1-P).
  - Solo ese horario, por su id.
  - Sin falsos éxitos si el guardado falla.
- **Renombrar versiones: terminado.** Solo las tuyas, mismo id y contenido; ni el horario ni las demás cambian.
- **Eliminar versiones: terminado.**
  - Solo las tuyas, con confirmación y Cancelar.
  - La copia automática previa a recuperar se conserva y no se puede tocar.
  - Recuperar sigue funcionando y con N-1.
- **Protección N-1: verificada.** La misma `comprobarCambio`: 75 en Node, 68 en Chromium y las mutaciones F1, F2 y F7.
- **Escritores protegidos: verificados.**
  - El horario, solo por `onCambiar` → escritor protegido y red de N-1: tres llamadas, ninguna nueva.
  - Las versiones, solo por el escritor del historial, desde la lógica.
  - 12 de 12 mutaciones detectadas.
- **`verificar.sh`:** todo correcto.
  - Chromium: 4968 comprobaciones.
  - Motion SEALED.
  - PostgREST: omitido.
- **Sin probar:** Supabase real, Safari y el iPhone.
- **La Fase 3 no se da por terminada aquí:** queda la auditoría final independiente.
