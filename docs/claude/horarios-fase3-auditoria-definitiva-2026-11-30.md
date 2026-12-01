# Horarios · Fase 3 — Auditoría definitiva de cierre (2026-11-30)

> Encargo de Josué del 2026-11-30: auditoría independiente y final del estado acumulado de la **Fase 3 funcional** de
> Horarios (`docs/17` §13: «Horario · Mis horarios · vista semanal · gestión de cada horario»). Es solo auditoría:
> - no se ha cambiado código, pruebas ni documentos anteriores;
> - no se ha hecho ninguna operación Git que cambie el estado;
> - no se ha ejecutado SQL ni se ha consultado Supabase.
>
> Lo único escrito en el repositorio es este informe. Lo ejecutado para comprobar está en el scratchpad de la sesión:
> - las sondas de fechas (`sonda-fechas.mjs`, `sonda-exc.mjs`) y el barrido de fechas imposibles (`fechas.mjs`);
> - las mutaciones, vueltas a ejecutar sobre una **copia aislada** del repositorio (`copia/`), para no tocar el código.
>
> Se han contrastado los informes con el código actual; no se ha dado nada por bueno solo porque un informe lo dijera.

---

## 1. Resumen ejecutivo

**Conclusión: B. FASE 3 TERMINADA CON LIMITACIONES DOCUMENTADAS.**

- **Los requisitos funcionales de la Fase 3 están en el código y se usan en la aplicación:**
  - Mis horarios completo: cinco estados, gestión, crear, cambiar nombre y fechas, eliminar y versiones;
  - la agenda conjunta (Hoy, Día y Semana) sobre `resolverDia`;
  - la protección N-1 en todas las rutas de escritura de esta aplicación, Deshacer incluido.
- **Ninguna prueba se ha aflojado para salir en verde** (§6). Las 34 mutaciones se detectan, vueltas a ejecutar ahora sobre
  una copia aislada (§6.3).
- **`verificar.sh` sale en verde** en una pasada completa hecha para esta auditoría (§9).
- **No es A por las limitaciones que quedan:**
  - **Sin probar:** PostgREST (omitido), Supabase real, Safari y el iPhone.
  - **Riesgos residuales nuevos (§5 y §11), con datos que hoy no existen en el repositorio:**
    - una excepción guardada con la fecha **mal formada** se pinta **hoy**;
    - renombrar un horario que tenga guardado un fin **imposible** lo deja **sin fin**, si no se elige otra fecha.
- **No es C:** no queda ningún requisito obligatorio sin hacer ni ningún defecto bloqueante. Lo pendiente está aplazado por
  decisión de Josué o es una diferencia aceptada (§7).

## 2. Auditoría funcional

### 2.1 Mis horarios y gestión (contrastado con el código)

| Requisito | Estado | Dónde (código) | Prueba que lo ejerce |
|---|---|---|---|
| Apartado propio en Organización | ✅ | `agrupadores.js` (`mis_horarios`), `App.jsx` `case 'mis_horarios'` | `test-motion-f6.mjs`, MH3 |
| Todos los horarios visibles, grupos y recuentos | ✅ | `gruposDeMisHorarios` (`estadosHorario.js`) | `test-estados-horario.mjs` (139), MH3, MH12 («ACTIVOS (3)») |
| Cinco estados | ✅ | `estadoDeHorario` | `test-estados-horario.mjs`; MH12 (uno por estado) |
| Editar | ✅ | `editor(horarioId)` → `HorarioView` con `editarHorarioId` | MH3, MH4, `test-mis-horarios-vista.jsx` |
| Activar (N-1) y desactivar | ✅ | `aplicarAccionDeGestion` → `activarHorarioComprobado` | `test-gestion-horarios.mjs` (209), MH4 |
| Archivar y recuperar (vuelve desactivado) | ✅ | ídem | ídem |
| Duplicar desde Mis horarios (copia desactivada) | ✅ | ídem | ídem; mutación M11 |
| Crear desde Mis horarios (nace desactivado) | ✅ | `crearHorarioNuevo` | MH5; mutación M8 |
| Cambiar nombre y fechas | ✅ | `cambiarNombreYFechas`, `FormularioNombreYFechas` | `test-funciones-finales-horarios.mjs` (75), MH12 |
| Eliminar desde Mis horarios | ✅ | `eliminarDesdeMisHorarios`, `ConfirmarEliminar` | ídem; MH12 en los cinco estados |
| Historial, guardar versión | ✅ | `guardarVersionManual`, `VersionesHorarioView` | `test-versiones-horario.mjs` (134), MH8 |
| Renombrar y eliminar versión tuya | ✅ | `renombrarVersion`, `eliminarVersion` | funciones finales, MH12 |
| Recuperar versión con copia automática previa | ✅ | `recuperarVersion` | MH8, MH12; mutación M13 |

**Estados de la interfaz:**
- **Carga:** «Guardando…» y «Cargando tus versiones…».
- **Error:** se dice el fallo y **nunca «hecho» sin la respuesta**. Probado en MH4 (sin red), MH8 (la copia no llega) y
  MH12 (`FALLAR_ESCRITURA`: no dice «eliminado» y el horario sigue).
- **Cancelación:** en el formulario, al eliminar y en las versiones, Cancelar no escribe nada (MH12).
- **Solo lectura:** sin acciones (`accionesVisibles` devuelve `[]`, y cada acción nueva sale si `soloLectura`).
- **Operaciones pendientes:**
  - «pendiente» hasta que el escritor esté al día (`escritorAlDia`);
  - en versiones, nada más se ofrece mientras algo está en marcha (`trabajando`).

### 2.2 Agenda

| Requisito | Estado | Evidencia |
|---|---|---|
| Un solo motor (`resolverDia`) | ✅ | `lineaDeTiempoDia.js` y `semanaHorario.js` lo dicen y lo usan; `hoy.js` (`contextoTemporal`) y el Calendario (`agendaDelDia`) también |
| Hoy, Día y Semana, agenda conjunta | ✅ | Paso 9: Hoy con `horarioId: null`; MH6, MH7, MH9 |
| Vigencias | ✅ | `horarioVigente`; `test-vista-*`, MH6 y MH7 |
| Canceladas | ✅ | `lineaDeTiempoDia` (`cancelados`, del mismo motor sin las cancelaciones del día) |
| Días vacíos y navegación | ✅ | Pasos 6 y 7, `test-vista-dia-horario.jsx` y `test-vista-semana-horario.jsx` (93 + 93) |
| Origen | ✅ | El evento lleva `origen` y `horarioNombre`; la chapa con más de un horario |
| Coincidencias internas y externas | ✅ | Se enseñan en la agenda y se bloquean al escribir (§3) |
| Desactivados y archivados fuera de la agenda | ✅ | `horarioVigente`; MH10 y MH12 |
| Coherencia entre pantallas | ✅ | Todas parten de `resolverDia`; MH9 (Hoy = Día = Semana) |

## 3. Auditoría N-1

**La regla es una sola:** `comprobarCambio` (`activarHorario.js`). Usa el mismo comparador que activar (`compararElDia`,
sobre `conflictosDelDia`) y los mismos días (`diasQueMirar`).
- Compara la **agenda completa** de antes y de después, de **hoy** en adelante y dentro de las vigencias.
- **Bloquea** las nuevas (internas y externas) y las **agravadas** (la misma pareja solapándose más minutos).
- **Deja pasar** las que ya estaban igual o menos.

**Las rutas de escritura, recorridas en el código actual.** Todo lo que escribe `horarioTop` sale por cuatro sitios de
`App.jsx`:
- `snapshotAndSave` (línea 2569);
- `guardarOperacionProtegida` (2472–2473);
- Deshacer (3276);
- `deshacerOperacion` (3183–3184).

Los otros dos `setHorarioTop` (973, 1026) son **la carga y lo adoptado de la cuenta**.

| Ruta | Pasa N-1 | Cómo | Prueba |
|---|---|---|---|
| Activar | ✅ | `activarHorarioComprobado` y la red | `test-activar-horario.mjs` (130) |
| Un día (excepción) / todos los días / mover / duplicar clase | ✅ | Embudo de `HorarioView` (`conPuerta`) y la red de `snapshotAndSave` | `test-n1-cambios-horario.mjs` (90), MH10 |
| Copiar día · Sustituir | ✅ | Embudo y red | ídem |
| Pegar un horario copiado | ✅ | Lo nuevo entra desactivado; lo que toca uno existente, embudo y red | ídem, MH10 |
| Plan de estudio | ✅ | Todas las sesiones en una escritura, embudo y red | ídem |
| Gestión de Mis horarios | ✅ | Red de `snapshotAndSave` (activar, además, la suya) | `test-gestion-horarios.mjs` |
| Cambio de fechas | ✅ | `cambiarNombreYFechas` y la red | funciones finales, MH12 |
| Recuperar versión | ✅ | `recuperarVersionEnEstado` (`comprobarCambio`) y la red | `test-versiones-horario.mjs` |
| Asignatura nueva desde el editor / borrar asignatura / recuperar copia apartada | ✅ | Red de `guardarOperacionProtegida` | estático en B |
| Deshacer completo, parcial y rechazado | ✅ | `planDeshacerHorario` (§4) | `test-deshacer-horario.mjs` (51), MH11 |
| Deshacer de una operación protegida | ✅ | `comprobarCambio` entera, antes de tocar nada | ídem |
| Crear y duplicar | ✅ | Nacen desactivados (no entran en la agenda); la red, igualmente | M8, M9, M11 |

**Confirmaciones:**
- **No hay forma de forzar desde la pantalla.**
  - «Ponerlo igualmente» no existe y ninguna vista pasa `forzar` a añadir, mover ni duplicar.
  - Editar lo fuerza a `false`.
  - El `forzar` de las funciones puras se queda, porque lo usan sus pruebas. Lo que dejara pasar lo pararían el embudo y la
    red (M6 y M7).
- **Lo rechazado no deja escrituras parciales.**
  - La red sale **antes** de tocar el Deshacer o las otras claves de la llamada.
  - El plan de estudio escribe una vez.
  - Las operaciones protegidas van enteras.
  - Lo prueba MH10: «ni un intento de escritura».

**Límites documentados:**
- **Lo recibido de otro aparato** (líneas 973 y 1026) no pasa N-1: lo escribió otro aparato. Con una versión antigua de la
  aplicación allí, solo lo cierran `versionMinima` y P4 (entrega B y bloque 1).
- **La recuperación de una copia apartada** se compara con la agenda de este aparato.
- **`aplicarImportacion` y `crearDesdePlantillaPropia` no las usa ninguna pantalla.** La segunda crea activo; si alguna vez
  se usa, la red la comprobaría, pero C-92 punto 4 exige desactivado.
- **Matiz técnico.** Para medir si una coincidencia se agrava, `activarHorario.js` hace ahora aritmética de horas
  (`minutosEnComun`), pero solo sobre parejas que ya ha detectado `conflictosDelDia`. **No hay un segundo detector.** La
  comprobación estática del paso 2 busca nombres (`seSolapan`, `minutosDe`…) y no distinguiría un detector propio
  escrito con otros nombres. No es un defecto; es un límite de esa prueba.

## 4. Auditoría de Deshacer

**Código (`App.jsx` 3181–3279, `deshacerHorario.js`).** Si el paso tocó el horario, antes de escribir nada se pasan las
comprobaciones de siempre (solo lectura, otro aparato, «acabas de guardar otro cambio») y luego `planDeshacerHorario`:
- **Completo:** la foto del paso, tal cual. El paso sale.
- **A medias:** solo los horarios (con sus clases y excepciones) que pasan N-1, acumulado contra lo de ahora. El paso
  **se queda** arriba, con su misma foto y sin las otras claves ya deshechas. Se dice qué sí y qué no.
- **Nada:** sale antes de cualquier escritura y el paso sigue.

**Pruebas:**
- `test-deshacer-horario.mjs` (51): los 14 casos del encargo.
- MH11 (20):
  - a medias;
  - nada;
  - reintento al día siguiente, cuando el otro horario ha terminado, que lo deshace entero y saca el paso.
- **Mutaciones D1–D9, vueltas a ejecutar: 9 de 9.**

**Límites documentados** (informe de Deshacer, §8):
- Deshacer es una pila. Si la coincidencia se quita con un cambio, ese cambio va encima y se deshace primero.
- Si la quitó un cambio que la foto no tiene, se deshace una de las dos partes y la otra queda pendiente; nunca vuelve la
  coincidencia.
- Las operaciones protegidas no se deshacen a medias: son una unidad.

## 5. Fechas imposibles

**1. ¿Hay fechas imposibles en datos de prueba o fixtures?** Barrido de todo el repositorio, salvo `node_modules`, `.git` y
`dist` (`fechas.mjs`):
- **Ninguna en datos de ejemplo, datos por defecto ni código que las escriba.**
- Solo aparecen:
  - en **pruebas que las usan a propósito** (`2026-13-40`, `2026-02-30`, `2026-12-32`… en `test-activar-horario`,
    `test-estados-horario`, `test-funciones-finales-horarios` y otras de otros módulos);
  - en **comentarios** y en **documentos**;
  - y en un centinela `9999-99-99` de Tareas y Metas, que no son de Horarios.

**2. ¿Se pueden detectar de forma fiable?** **Sí, y sin cambiar nada:** `fechaValida` de `helpers.js` (el día existe), sobre
`horarioTop.horarios[].desde/hasta` y `excepciones[].fecha`. La pantalla ya lo hace en el formulario
(`fechaParaFormulario`). No hay un diagnóstico que lo recorra todo de una vez.

**3. ¿Qué hace hoy el motor con ellas?** Sondas (`sonda-fechas.mjs`):
- **Con la forma correcta** (`AAAA-MM-DD`), el normalizador las **conserva**, y `horarioVigente` las compara **como texto**.
  - `hasta: '2026-13-40'` o `'2026-12-32'`: vigente hasta el **31-12-2026** y no en 2027.
  - `desde: '2026-02-30'`: vigente desde el **1-3-2026**.
  - `desde: '2026-00-10'`: desde el 1-1-2026.
- Es **determinista**, y N-1 reproduce el mismo borde (`primerDiaDesde`): activar con `hasta: 2026-13-40` miró hasta el
  límite real.
- **Las clases no se desplazan de día:** solo cambia hasta cuándo está vigente el horario.
- Mis horarios enseña el valor tal cual: «Hasta el 2026-13-40».

**4. ¿Producen resultados incorrectos?**
- **Para un horario,** el borde es el «siguiente día real». Es razonable, pero no es una decisión escrita.
- **Hallazgo nuevo, en las excepciones** (`sonda-exc.mjs`), en `normalizarExcepcion` (`horario.js:870`):
  - una excepción con la fecha **bien formada pero imposible** (`2026-13-40`) **nunca se aplica**: queda **omitida**;
  - una con la fecha **mal formada o vacía** (`2026-1-5`, `''`) **cae en el día de hoy** cada vez que se carga, porque el
    normalizador le pone `todayISO()`: queda **desplazada**. Si algo se guarda después, se queda guardada con ese día.
- **También en los horarios:** un `desde`/`hasta` mal formado (`2026-1-5`) se normaliza a vacío, es decir, **sin límite**.
- **Cómo podrían llegar esos datos:** ninguna pantalla los escribe, porque las fechas salen del selector o de la agenda. Solo
  podrían llegar de datos antiguos o editados a mano, o de **pegar un horario copiado** (`importarHorario` normaliza lo
  pegado).

**5. ¿Detectar los datos afectados sin modificar nada?** Sí. Basta un recorrido de solo lectura con `fechaValida`:
- `desde`/`hasta` imposibles o mal formados;
- excepciones con la fecha imposible o mal formada.

Para los datos de verdad haría falta leer la cuenta, que **no se ha hecho** (no se consulta Supabase).

**6. Consecuencias de corregirlas:**
- **Cambiar la regla de lectura en el motor mueve la agenda del horario:**
  - «sin límite» puede meter coincidencias;
  - «no vigente» esconde clases.
- **Reescribir los datos** exige pasar N-1 y la operación protegida, como cualquier cambio.
- **Hallazgo nuevo, en el formulario.** Una fecha imposible ya guardada sale **vacía** en «Cambiar nombre y fechas», con el
  aviso «…no existe: elige otra o déjala en blanco». Por eso **renombrar sin tocarla la deja sin fin**:
  - sonda: `hasta: '2026-13-40'` → `''`, y el horario pasa a estar vigente en 2027;
  - N-1 sigue protegiendo: si alargarlo coincide con algo, no se guarda;
  - pero cambia la vigencia, que antes terminaba el 31-12-2026, sin más aviso que esa línea.

**7. ¿Afecta al cierre de la Fase 3?** **No es bloqueante. Queda como limitación documentada y riesgo residual.**
- No hay datos afectados en el repositorio.
- Ninguna pantalla puede crearlos.
- El motor es determinista y N-1 es coherente con él.

Lo recomendable, fuera de este cierre:
- un diagnóstico de solo lectura;
- y, en un encargo aparte, que el formulario no convierta en vacía una fecha imposible sin que se elija.

## 6. Integridad de las pruebas modificadas

### 6.1 Qué se cambió, y si sigue exigiendo lo mismo

Se revisaron las 16 comprobaciones dadas la vuelta del 30-11 (`🔄` con su fecha) y sus anteriores (los textos viejos
constan en los informes y en las copias `antes-*` del scratchpad). **Ningún archivo de prueba se ha borrado** (`git status`:
ninguna `D`), y el número de comprobaciones no ha bajado en ninguna suite.

| Prueba | Antes comprobaba | Ahora comprueba | Por qué | Exigencia |
|---|---|---|---|---|
| `test-cierre-fase3-horarios.jsx` §5, `test-n1-cambios-horario.mjs` B, `test-horarios-entrega-a.mjs`, `test-guardia-horario.mjs` (Deshacer) | Que Deshacer escribiera `last.horarioTop` por el escritor, y no en solo lectura | Que escriba `planHorario.estado`, de `planDeshacerHorario(horarioTop, ultimoPaso.horarioTop, …)`, por el escritor y no en solo lectura | La decisión de Josué: Deshacer pasa N-1 | **Igual o mayor.** Lo que se vigilaba sigue (escritor, solo lectura, número de `setHorarioTop` = 6 y de `guardarHorario` = 2) y además exige el plan. Lo único que se pierde es «escribe la foto a ciegas», que era justo lo que había que quitar |
| `test-mis-horarios-vista.jsx` (paso 5) | Que la creación de Horario siguiera con `crearDesdePlantilla` (activa) en sus dos sitios | Los dos sitios usan `crearHorarioNuevo`, por `onCrearHorario`, y no queda la vieja | B-2, autorizada | **Igual:** sigue contando dos sitios y una sola creación |
| `test-mis-horarios-vista.jsx` (catálogo, estados, principal) | Lista exacta de acciones disponibles y por estado, sin las dos nuevas | La lista exacta **con** las dos nuevas, en el orden del catálogo | Funciones finales | **Igual:** listas exactas |
| `test-mis-horarios-vista.jsx` (llamadas a `onCambiar`) | Tres llamadas, y de qué funciones | Siguen tres, y además que las dos funciones nuevas rechacen antes de escribir | Funciones finales | **Mayor** |
| `test-mis-horarios-vista.jsx` (color) | Ni `danger` ni `negative` en **todo** el archivo | Ninguno en el aviso de coincidencias ni fuera de `ConfirmarEliminar` | La confirmación de eliminar es destructiva (como en el editor) | **Acotada, con motivo.** La garantía que importaba (el aviso de coincidencias no es una alarma, `docs/20` §1.7) sigue entera; el rojo se permite solo en la confirmación de eliminar |
| `test-mis-horarios.mjs` (E3 F5, apartado 9) | Que `HorarioView` nombrara `duplicarHorario` (no rediseñar) | Que duplique por la acción de gestión, y que esta use `duplicarHorario` | B-4 | **Igual** |
| `test-versiones-horario.mjs` / `test-versiones-horario-vista.jsx` | Que no existieran renombrar ni eliminar, ni `⋯` (regla 8) | Que existan solo por la lógica (el escritor del historial), con `⋯` solo en las tuyas, sin nada sin resolver y sin nada en marcha | Funciones finales | **Mayor** (condiciones precisas) |
| `test-activar-horario.mjs` (B-1) | Que ninguna pantalla nombrara el archivo `activarHorario` | Que ninguna llame a la activación, y que lo único importado de ahí sea `comprobarCambio` y `TEXTOS_CAMBIO` | La red y el embudo importan la regla común | **Acotada, con motivo.** Lo esencial (activar solo por la gestión) sigue |
| `test-activar-horario.mjs` (funciones finales) | `gestionHorarios.js` importa solo `activarHorarioComprobado` | Importa exactamente `activarHorarioComprobado` y `comprobarCambio` | Cambio de fechas con la regla común | **Igual** (importación exacta) |
| `test-app-real.mjs` MH4 (320 px) | 5 botones en el `⋯` y nada se sale | 7 botones y nada se sale | Funciones finales | **Igual** |
| `test-deshacer-por-cambios.mjs` (C-89) | — | — | **No se cambió:** se movió una línea del código para que la prueba siguiera leyendo `undo` entera | Intacta |

**Además, en B-1 se cambió el CÓDIGO y no la prueba.** «No recorre la agenda a su manera» (sin `resolverDia`) del paso 2
falló, y se quitó `resolverDia` del código.

**Riesgo de las comprobaciones estáticas.** Muchas comprueban el código con expresiones regulares exactas: detectan si
desaparece la protección, y se rompen ante cualquier reescritura, aunque sea correcta. Es el estilo del proyecto. Por eso
cada protección tiene **también** su prueba de comportamiento y su sección en Chromium.

### 6.2 ¿Siguen detectando regresiones reales?

Sí. Además de las pruebas de comportamiento (N-1 90, Deshacer 51, funciones finales 75, Chromium MH10–MH12), las mutaciones
lo demuestran (§6.3).

### 6.3 Mutaciones, vueltas a ejecutar en esta auditoría

Sobre una **copia aislada** del repositorio (`scratchpad/copia`, comprobada idéntica en `src`, con `node_modules` enlazado),
con los mismos scripts de cada encargo. Así no se modificó el código del repositorio, que siguió idéntico (`diff -rq`).

| Tanda | Resultado |
|---|---|
| N-1, B-1 a B-4 (M1–M13): quitar N-1, ignorar agravadas, quitar el embudo, quitar la red (dos), volver a forzar, nacer activo, pegar activo, duplicar activo, recuperar sin N-1… | **13 de 13 detectadas** |
| Deshacer (D1–D9): sin N-1, descartar el pendiente, parcial convertido en total, escribir en el caso C, operación sin N-1, colar rechazadas, quitar la actividad usada, partir una unidad, quitar el aviso | **9 de 9** |
| Funciones finales (F1–F12): sin N-1 en fechas, fechas imposibles, rango, nombre vacío, eliminar sin confirmar, **eliminar otro horario**, escribir lo rechazado, `⋯` en automáticas, eliminar versión sin confirmar, nombre vacío, dar por hecho lo sin confirmar, gestionar mientras se recupera | **12 de 12** |

**En total, 34 de 34 detectadas.** Ninguna base empezó en rojo.

## 7. Diferencias aceptadas y aplazamientos

| Asunto | Estado real | Decisión | Documento | ¿Bloquea? | Fase o entrega |
|---|---|---|---|---|---|
| Papelera | No existe; «Eliminar» es permanente y lo dice | C-92 punto 2 | `docs/03` C-92 | No | E1-P |
| «Ver solo este» | No existe | Encargo de la revisión de bloqueos | Revisión de bloqueos §7 | No | Sin fijar |
| «Próximos 7 días» con Semana | La vista «Agenda» sigue aparte | Ídem | Ídem | No | Sin fijar |
| Vista inicial (Hoy) | Hoy | Decisiones de vista de C-92 | C-92, paso 7 | No | — |
| Gesto de navegación | Botones ‹ ›, sin gesto | El gesto es un atajo (`docs/20` §15, EH F50) | `docs/20` | No | — |
| Cuadrícula de escritorio | Lista por días en todos los tamaños | Decidido no hacerla ahora | Paso 7, revisión §7 | No | — |
| Selector «Horario que editas» | Hecho (paso 8), solo al editar | C-92 · paso 8 | Informe del paso 8 | No | — |
| `vista` | Fuera | C-92 punto 5 | C-92 | No | Entrega B y Fase 4 |
| `choques` (registro y revisión) | Fuera; las coincidencias nuevas se bloquean con N-1 | C-92 | C-92 | No | Entrega B y Fase 4 |
| Categorías | Fuera | C-92 | C-92 | No | Entrega B y Fase 4 |
| Importación JSON | El pegado actual, desactivado y con N-1; la de verdad, no | Fase 5 | `docs/17` §13 | No | Fase 5 |
| `versionMinima` y cambios de otros aparatos | Lo recibido no pasa N-1 | E1, entrega B | `docs/19`, C-91 | No | Entrega B y bloque 1 |
| Duplicar desde Mis horarios y desde Opciones avanzadas | **Iguales**: copia independiente desactivada (B-4) | C-92 punto 4 | C-92 · B-1 a B-4 | No | — |
| «Duplicar» sin «desde cuándo» | Sin fecha y desactivada; las fechas, después, con «Cambiar nombre y fechas» | Valor por defecto del diseño | Paso 4 | No | — |
| Formulario de crear (el tipo y «Crear», no «Empezar») | Como siempre | El editor del borrador es de la Fase 4 | C-92 · paso 5 | No | Fase 4 |
| Fechas imposibles ya guardadas | §5 | Regla 49 en las funciones finales | C-92 · funciones finales | No | — |
| `crearDesdePlantillaPropia` (activo, sin uso) | Sin uso | — | Revisión, A-7 | No | — |

## 8. Estado Git

- **Rama:** `claude/horarios-fase3-compacto`, en `908801c`. Es la misma que `origin/claude/horarios-fase3-compacto`: no se ha
  hecho ningún commit.
- **Cambios sin commit:**
  - 23 archivos modificados y 38 nuevos;
  - en total respecto a `HEAD`: 2898 líneas añadidas y 153 quitadas en los modificados.

  Son los de toda la Fase 3 (pasos 0–9, revisión, B-1 a B-4, Deshacer, funciones finales).
- **`docs/19` y `docs/20`:** solo notas añadidas (sin borrar nada), con las decisiones de C-92 del 28-11 (paso 0b).
  - ⚠️ La nota de `docs/19` todavía dice que la comprobación al activar está «pendiente de su confirmación». Josué la confirmó
    después (C-92 continuación).
  - **Es una frase atrasada en una nota, no un defecto.** Manda `docs/03`.
- **`main` no se ha tocado:** `origin/main` sigue en `dcb649e` (v3.162.0, PR #6).
- **Ninguna otra rama cambiada:** `claude/horarios-fase3-audit-my8pb2` local = remota = `908801c`.
- **Ni `stash` ni commits en el `reflog`** desde el 28-11.
- **Los informes corresponden al código:** las funciones, líneas y pruebas citadas se han buscado en el código actual
  (§2–§4), y las cifras salen de la pasada de esta auditoría.

## 9. Verificación técnica

**`bash scripts/verificar.sh`: `═══ TODO CORRECTO ═══`, salida 0** (2026-11-30, de 19:33:52 a 20:38:54). Pasada hecha para
esta auditoría.

**Ejecutadas y aprobadas:**
- el build, el renderizado y las reglas invariantes;
- **las 21 suites del Motion System, con F20 SEALED**;
- Horarios:
  - pasos 1–9: 139, 130, 94, 209, 93, 93, 134, 34 y 25;
  - **N-1 de B-1 a B-4: 90**;
  - **Deshacer** con N-1: 51, más Deshacer por cambios (77) y E1-R · R3 (101);
  - **funciones finales: 75**;
  - E3 F5: 52;
  - el resto (editor, estructura, `horarioTop`, entrega A, guardia, historial sin PostgREST…);
- **Chromium: 4968 comprobaciones, 0 fallos**, con MH10 (46), MH11 (20) y MH12 (68):
  - tamaños 320, 390, 768 y 1280 px en MH10, y 320, 390, 768 y 1280 en MH12;
  - errores de consola y desbordamientos comprobados en cada sección.

**Omitidas (⏭):** **PostgREST local**, sin `HV_PGRST_URL`. Cubre el historial, la guardia, el escritor de `horarioTop`, la
operación protegida, su cliente, R3, R4, R5 y la instalación conjunta. **No aprobadas.**

## 10. Limitaciones

1. **Sin probar:**
   - PostgREST: omitido en este entorno;
   - **Supabase real** (ni de pruebas ni de producción);
   - la sincronización entre aparatos;
   - **Safari**, el **iPhone** de Josué y el recorrido tocando la pantalla (R1).
2. **En producción no hay nada instalado** (R1, red de rescate, P4). La Fase 3 depende del escritor protegido. Integrar en
   `main` exige antes la instalación (D3, C-90), que hace solo Josué.
3. **Deshacer** tiene los límites de §4.
4. **Las fechas imposibles ya guardadas** se leen como texto (§5).

## 11. Riesgos residuales

| # | Riesgo | Dónde | Probabilidad hoy | Qué haría falta |
|---|---|---|---|---|
| R-1 | Una excepción con la fecha **mal formada o vacía** se pinta **hoy**, y queda guardada con ese día si algo se guarda después | `normalizarExcepcion` (`horario.js:870`) | Baja: ninguna pantalla las crea; solo datos antiguos o pegados | Diagnóstico de solo lectura; decidir la regla (encargo aparte) |
| R-2 | Renombrar un horario con un fin **imposible** guardado lo deja **sin fin** si no se elige fecha (N-1 sigue protegiendo) | `FormularioNombreYFechas` (`fechaParaFormulario`) | Baja: no hay datos así en el repositorio | Que el formulario conserve la fecha o exija elegir (encargo aparte) |
| R-3 | Un `desde`/`hasta` **mal formado** (no imposible) se normaliza a vacío, sin límite | `normalizarHorarioObj` (`fechaValida` de forma) | Baja | Ídem R-1 |
| R-4 | Lo recibido de otro aparato no pasa N-1 | Carga y adopción | Depende de aparatos con versiones antiguas | `versionMinima` y P4 |
| R-5 | `crearDesdePlantillaPropia` crearía activo si se usara | `horarioEstructura.js` | Nula hoy (sin uso) | Usar `crearHorarioNuevo` si se conecta |
| R-6 | Las comprobaciones estáticas dependen del texto exacto del código | Varias suites | — | Mantener, como hasta ahora, la prueba de comportamiento junto a cada una |
| R-7 | El aspecto y el selector de fecha en el iPhone | — | — | Revisión en el aparato |

## 12. Recomendación final

**Cerrar la Fase 3 funcional de Horarios con limitaciones documentadas** (conclusión B):
- registrar R-1 a R-7;
- dejar la revisión en el iPhone (R1) como paso pendiente de Josué.

**Antes de integrar en `main`**, sigue haciendo falta lo de siempre:
- la instalación en producción, que hace Josué con su SQL;
- la autorización para commit, push y merge.

Esta auditoría no prepara ni empieza nada de eso, ni la Fase 4.

**Recomendable, en encargos aparte, sin bloquear:**
- un diagnóstico de solo lectura de fechas imposibles o mal formadas (R-1 y R-3);
- que «Cambiar nombre y fechas» no deje sin fin un horario con una fecha imposible guardada sin pedirlo (R-2).

---

## Conclusión

**B. FASE 3 TERMINADA CON LIMITACIONES DOCUMENTADAS.**

**Los requisitos funcionales de la Fase 3 están cumplidos y comprobados en el código actual:**
- Mis horarios completo, con versiones y sus acciones;
- la agenda conjunta sobre un solo motor;
- N-1 en todas las rutas de escritura de esta aplicación, Deshacer incluido.

**Pruebas:**
- de comportamiento: 90 + 51 + 75 y los pasos 1–9;
- en Chromium: 4968, con MH10–MH12 en los cuatro tamaños;
- mutaciones: 34 de 34 detectadas, vueltas a ejecutar en esta auditoría sobre una copia aislada;
- ninguna prueba debilitada sin motivo: dos acotadas, con su razón (§6.1).

**No es A**, porque quedan sin probar PostgREST (omitido), Supabase real, Safari y el iPhone. Además, la auditoría ha
encontrado tres riesgos residuales nuevos en fechas mal formadas o imposibles (R-1 a R-3). No bloquean: no hay datos así en
el repositorio y ninguna pantalla puede crearlos. Pero deben quedar registrados.

**No es C**, porque no queda ningún requisito obligatorio sin hacer ni ningún defecto que impida cerrar. Lo pendiente está
aplazado por decisión de Josué o aceptado como diferencia (§7).
