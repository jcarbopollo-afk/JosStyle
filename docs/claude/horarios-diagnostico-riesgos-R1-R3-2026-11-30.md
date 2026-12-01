# Horarios — Diagnóstico de los riesgos R-1, R-2 y R-3 (2026-11-30)

> Encargo de Josué del 2026-11-30, **solo de diagnóstico**. Rama `claude/horarios-fase3-compacto`.
>
> **No se ha cambiado** código, pruebas, documentación (salvo este informe), datos, Supabase, Vercel ni producción. **No se
> ha hecho** commit ni ninguna otra operación Git. El estado del repositorio no cambió durante el diagnóstico: 62 archivos
> sin commit antes y después del diagnóstico, ninguno tocado; 63 al añadir este informe.
>
> **Cómo se ha reproducido.** Con dos sondas de solo lectura, sobre estados de prueba construidos en memoria, fuera del
> repositorio:
> - `scratchpad/diag/r1.mjs`, con su salida en `r1.txt`;
> - `scratchpad/diag/r23.mjs`, con su salida en `r23.txt`.
>
> Las sondas llaman a las funciones reales del proyecto. **No se ha leído la cuenta de Josué**: no se sabe si sus datos
> tienen alguno de estos casos (§5).
>
> Riesgos de la auditoría definitiva (`docs/claude/horarios-fase3-auditoria-definitiva-2026-11-30.md`, §11).
> **[R]** = hecho reproducido. **[C]** = leído en el código. **[H]** = hipótesis.

---

## 1. Resumen ejecutivo

| | R-1 · Excepción con fecha mal formada o vacía | R-2 · Renombrar con un fin imposible guardado | R-3 · Inicio o fin mal formado |
|---|---|---|---|
| **Qué pasa** | Al cargar, la excepción **se muda a hoy**. Cancela una clase de hoy, la cambia de hora, hace de hoy un día libre o añade algo hoy. Con el siguiente guardado, **queda guardada con ese día** | El campo «Termina» sale **vacío**; guardar solo el nombre deja el horario **sin fin** y cambia su vigencia | Al cargar, la fecha **se convierte en vacía**: el horario pasa a **no tener límite**. Con el siguiente guardado, **el valor original se pierde** |
| **¿Se puede crear desde la interfaz?** | **No** [R][C]: la única excepción que crea la pantalla toma la fecha del selector nativo o de `addDays` | **Sí, pero** solo si ya hay guardada una fecha imposible, que la interfaz no puede crear [C] | **No** [C] |
| **¿De dónde vendría?** | Datos antiguos o editados a mano, otro aparato con otra versión, **pegar un horario copiado** [R] | Ídem, para la fecha imposible | Ídem |
| **¿Lo ve N-1?** | **No** [R]: los dos lados se normalizan igual | **Sí, en parte** [R]: si alargar la vigencia mete coincidencias, no se guarda; si no, sí | **No** [R] |
| **Tipo** | Integridad y funcional (agenda equivocada) | Integridad (un cambio de nombre cambia la vigencia) | Integridad (pérdida del valor) y funcional (vigencia sin límite) |
| **Gravedad / probabilidad** | **Alta / baja** | Media / muy baja | Media-alta / baja |
| **¿Ya conocido?** | **Sí:** es la **P12** de `docs/18` §7. `docs/19` §2.7 y §12.4 deciden que vaya a la **cuarentena** (entrega B). El diagnóstico de solo lectura de Horario ya lo cuenta (`excepciones_fecha_invalida`) | No | No: ni `docs/19` §12.4 ni el diagnóstico cubren `desde`/`hasta` |
| **¿Afecta al cierre de la Fase 3?** | No | No | No |

**La causa común de R-1 y R-3** es que los **normalizadores convierten en silencio** una fecha que no entienden: la de una
excepción, en «hoy»; la de un horario, en «sin límite». Como la aplicación normaliza **al cargar** (`App.jsx` 973 y 1026),
el cambio ocurre antes de cualquier escritura. Por eso N-1, que compara dos estados ya normalizados, no puede verlo.

**R-2 es independiente:** está en el formulario de las funciones finales.

**Recomendación** (§10):
1. Ampliar el diagnóstico de solo lectura a las fechas de los horarios y comprobar si la cuenta real tiene alguno de estos
   casos.
2. Después, R-1 y R-3 con una única clasificación común de fechas en los normalizadores.
3. Después, R-2.

## 2. Análisis individual

### 2.1 R-1 — Excepciones con fechas mal formadas o vacías

**Dónde se crean, guardan y leen** [C]:
- **Crear desde la pantalla:** solo «Cambiar solo este día».
  - El panel del bloque llama a `editarBloque(…, { alcance: SOLO_ESTE_DIA, fecha })` (`horarioEditor.js:451-469`), que usa
    `crearExcepcion` (`horario.js:859`).
  - La `fecha` es la del día que se mira: selector nativo `type="date"` (`CambiarFecha`, `quickAdd.jsx:217`, que no deja
    guardar vacío), «Hoy» o `addDays`. **Siempre es un día válido.**
- **Otras entradas, sin pasar por la pantalla:**
  - **pegar un horario copiado** (`importarHorario`, `horarioTop.js`, que normaliza lo pegado);
  - recuperar una versión (`versionesHorario.js:269`, que copia las excepciones de la versión);
  - recuperar una copia apartada;
  - lo que llega de la cuenta (datos antiguos u otro aparato).
- **Leer:** `normalizarExcepcion` (`horario.js:863-870`), en cada `normalizarHorarioTop`, y `resolverDia` (`horario.js:946`
  y siguientes: `x.fecha === fecha`).

**Validación en cada ruta:**
- `editarBloque` solo rechaza la fecha **vacía** («Falta la fecha del cambio») [R]. Una **mal formada** se acepta y la
  excepción se crea **para hoy** [R]: pedida para `2026-1-5`, creada para `2026-11-30`. La pantalla no la manda nunca, así
  que es un hueco de la lógica, no de la interfaz.
- `normalizarExcepcion` solo mira la **forma** (`/^\d{4}-\d{2}-\d{2}$/`). Lo que no la tiene pasa a `todayISO()` [R]:
  - **vacío, `null`, `undefined`;**
  - `2026-1-5`;
  - `15/09/2026`;
  - `' 2026-12-07'` (con espacio);
  - un número.
- Lo que tiene la forma **pero no existe** (`2026-13-40`, `2026-02-30`) **se conserva y no se aplica nunca** [R]: el motor
  compara la fecha como texto exacto.

**Qué se ve hoy** [R], con Mates el lunes a las 10:00:

| Excepción con la fecha vacía o mal formada | Resultado HOY |
|---|---|
| `cancelado` de Mates | **Mates desaparece hoy** |
| `dia_libre` del horario | **Hoy es día libre** (el horario no tiene nada) |
| `modificado` de Mates a las 17:00 | **Mates hoy a las 17:00** |
| `anadido` «Excursión» 9:00–12:00 | **La Excursión sale hoy** |
| `cancelado` con fecha imposible `2026-13-40` | No se aplica nunca (Mates sigue) |

**Si se guarda desplazada** [R]: la cuenta tiene `fecha: ''`. En memoria pasa a ser la de hoy (`2026-11-30`), y cualquier
cambio posterior del horario, aunque sea de otra cosa, **la guarda con ese día**. Mientras no se guarde, **flota**: cada día
que se abre la aplicación cae en ese día. Una vez guardada, **se queda fija** en el día del guardado.

**N-1** [R]: no lo ve.
- Comparar la cuenta (`fecha: ''`) con lo normalizado da `puedeGuardar: true`, aunque la Excursión de 9:00 a 12:00 coincida
  hoy con Piano a las 10:00.
- Los dos lados se normalizan igual, con la misma fecha de hoy, así que no hay nada «nuevo».
- La activación tampoco: lo da por existente.

**Ya conocido.** Es la **P12** de `docs/18` §7, reproducida entonces con `2026-13-45x` → hoy.
- Su arreglo está **decidido**: `docs/19` §2.7 («Una fecha inválida no se muda a hoy: la excepción va a la cuarentena») y la
  migración 1→2 de §12.4 («Excepciones con fecha inválida (P12) → A la cuarentena · Qué no hace: Mudarlas a hoy»).
- Pertenece a la **entrega B**.
- El diagnóstico de solo lectura de Horario ya las cuenta (`excepciones_fecha_invalida`, «Al cargar pasan a la fecha del
  día en que se abre la aplicación», `diagnosticoHorario.js:319`), sobre lo crudo de la cuenta.

### 2.2 R-2 — Cambiar el nombre de un horario con un fin imposible guardado

**El escenario, reproducido** [R]. Horario con `hasta: '2026-13-40'`, que el motor lee como «hasta el 31-12-2026».
1. «Cambiar nombre y fechas»: el campo «Termina» empieza con `fechaParaFormulario(hasta).valor`, que es `''`, y un aviso:
   «La fecha de fin guardada («2026-13-40») no existe: elige otra o déjala en blanco».
2. Se cambia solo el nombre y se guarda: `cambiarNombreYFechas(…, { hasta: '' })` → **se guarda**, y `hasta` pasa de
   `"2026-13-40"` a `""`.
3. **Resultados:**
   - **Activo:**
     - vigente el lunes 4-1-2027: antes **no**, después **sí**;
     - Mates ese lunes: antes 0, después 1;
     - **la agenda cambia** desde 2027.
   - **Desactivado:** también pierde el fin, aunque la agenda no cambia hasta que se active. Al activarlo, N-1 mirará la
     vigencia sin límite.
   - **Con otro horario a la misma hora desde 2027:** N-1 lo para (`coincide`) y no se cambia nada.
   - **Un inicio imposible en el futuro** (`desde: '2027-02-30'`): renombrar lo deja vacío y el horario **empieza ya**
     (vigente hoy: antes no, después sí).

**El formulario no distingue «no tocar la fecha» de «sin límite»** [C]: los dos son `''`. La lógica tampoco lo permitiría,
porque enviar la fecha guardada tal cual se rechaza («La fecha de fin «2026-13-40» no existe») [R].

**Cómo se conservaría la fecha cuando solo se cambia el nombre:** que la lógica acepte una fecha imposible **solo si es
exactamente la que ya estaba guardada** (sin cambios), y que el formulario la mande así si no se ha tocado.
- Quitarla, o poner otra, sería siempre una acción expresa.
- No convierte nada ni cambia la agenda.

### 2.3 R-3 — Inicio o fin mal formado

**Qué lo interpreta** [C]:
- `normalizarHorarioObj` (`horario.js:539-540`): `desde: fechaValida(g.desde)`, con la `fechaValida` de forma de
  `horario.js:556`. Lo que no tiene la forma `AAAA-MM-DD` pasa a `''`.
- Lo usan:
  - **`horarioVigente`** (`horario.js:565`), sin fecha = sin límite;
  - `estadoDeHorario`;
  - `resolverDia` y todo lo que parte de él: Hoy, Día, Semana, el Calendario, los avisos y el plan de estudio;
  - N-1 (`diasQueMirar` y `fronterasDeLaAgenda` usan la forma, y no ven nada);
  - Mis horarios.

**Valor por valor** [R], con `hasta`:

| Guardado | Normalizado | Vigente el 7-6-2027 | Mis horarios | Formulario |
|---|---|---|---|---|
| `2027-01-05` | igual | no | «Hasta el 5 de enero» | la fecha |
| `2027-1-5`, `05/01/2027`, `' 2027-01-05'`, `2027-01-05T00:00`, `20270105`, `null` | **`''`** | **sí (sin límite)** | **nada** | vacío **sin aviso** |
| `2027-13-40` (con forma, imposible) | igual | sí (borde de texto: hasta fin de 2027) | «Hasta el 2027-13-40» | vacío **con aviso** (R-2) |

**Persistencia** [R]: la cuenta tiene `hasta: '2027-1-5'`. En memoria es `''`, y el siguiente cambio de cualquier cosa del
horario **guarda `''`: el valor original se pierde**. N-1 entre la cuenta y lo guardado: `true` (no ve el cambio de
vigencia).

**Un efecto en N-1** [R]: un desactivado con `hasta: '2027-1-5'` (se quería el 5 de enero) **no se puede activar** por una
coincidencia del 1 de marzo con otro horario. Esa coincidencia, con la fecha querida, no existiría: N-1 mira «sin límite».

**El usuario no ve nada:** ni Mis horarios ni el formulario lo dicen. El valor ya no está en memoria.

## 3. Reproducciones

Todo en `scratchpad/diag/` (`r1.txt` y `r23.txt` son las salidas literales). Cada fila de §2 marcada [R] sale de esas
sondas, que usan las funciones reales:
- `normalizarExcepcion`, `normalizarHorarioObj` y `normalizarHorarioTop`;
- `resolverDia` y `horarioVigente`;
- `editarBloque` y `crearBloqueRapido`;
- `comprobarCambio` y `comprobarActivacion`;
- `importarHorario`;
- `estadoDeHorario`, `fechaParaFormulario` y `cambiarNombreYFechas`.

No se ha reproducido en Chromium. La parte de pantalla de R-2 se ha leído en el código: el campo empieza con
`fechaParaFormulario(...).valor` (`MisHorariosView.jsx`, `FormularioNombreYFechas`) y `enviar` manda lo que haya en el
campo.

## 4. Rutas de código implicadas

| Archivo | Qué | Riesgo |
|---|---|---|
| `src/lib/horario.js:863-870` | `normalizarExcepcion`: fecha sin forma → `todayISO()` | R-1 |
| `src/lib/horario.js:946 y siguientes` | `resolverDia`: aplica excepciones por igualdad de texto | R-1 |
| `src/lib/horarioEditor.js:451-469` | `editarBloque` «solo este día»: solo rechaza vacía | R-1 |
| `src/lib/horarioTop.js` | `importarHorario`: normaliza lo pegado (y lo deja guardar) | R-1, R-3 |
| `src/lib/versionesHorario.js:269` | Recuperar copia las excepciones de la versión | R-1 (solo si la versión ya las traía) |
| `src/App.jsx:973, 1026` | Normalizar al cargar y al adoptar | R-1, R-3 |
| `src/lib/horario.js:539-540, 556, 565` | `normalizarHorarioObj` (forma → `''`), `fechaValida` de forma, `horarioVigente` | R-3 (y la lectura como texto de las imposibles) |
| `src/lib/estadosHorario.js` | Estado y vigencia en palabras | R-3 (sin aviso) |
| `src/lib/activarHorario.js` | `fronterasDeLaAgenda`, `primerDiaDesde`: mismo borde que el motor | R-3 |
| `src/lib/gestionHorarios.js` | `cambiarNombreYFechas`, `fechaParaFormulario` | R-2 |
| `src/views/MisHorariosView.jsx` | `FormularioNombreYFechas`: el campo empieza vacío | R-2 |
| `src/lib/diagnosticoHorario.js:319` | Ya cuenta R-1; no mira `desde`/`hasta` | R-1 (cubierto), R-3 (no) |

## 5. Impacto real

- **¿Con los datos actuales?**
  - En el repositorio no hay ningún dato así (barrido de la auditoría definitiva §5).
  - **No se sabe si la cuenta de Josué los tiene: no se ha leído.** Para R-1, el diagnóstico de solo lectura de Horario ya
    lo diría (Horario → «Diagnóstico»), si se abre en su aparato.
- **¿Lo permite la interfaz?**
  - R-1 y R-3, **no** [C].
  - R-2 **sí, como acción**, pero solo sobre un dato que la interfaz no puede crear.
- **¿Requiere datos antiguos o manipulados?** Sí: datos antiguos, otro aparato con una versión distinta, ediciones a mano
  o un **horario pegado**. Pegar es la vía más plausible: lo copiado por otra herramienta o editado a mano.
- **¿A quién y dónde afecta?** Solo a Josué, en Hoy, Día, Semana, Calendario, avisos y plan de estudio (todo sale de
  `resolverDia`) y en Mis horarios. Para R-3, también activar (N-1 da un resultado distinto del que querría).
- **¿Altera la agenda sin pedirlo?**
  - **R-1 y R-3, sí, al cargar**, sin ninguna acción.
  - R-2 la altera **con** una acción (renombrar), pero sin que esa acción la pida.
- **¿Lo protege N-1?**
  - R-1 y R-3, **no**: ocurren en la normalización, antes de cualquier escritura.
  - R-2, en parte: solo si aparece una coincidencia.

## 6. Gravedad y probabilidad

| Riesgo | Gravedad | Probabilidad | Clase |
|---|---|---|---|
| R-1 | **Alta**: clases canceladas, días libres o actividades **en el día equivocado**, sin aviso, y guardado así después | **Baja**: no la crea ninguna pantalla; solo datos antiguos o pegados | Integridad de datos y funcional |
| R-3 | **Media-alta**: vigencia sin límite sin aviso, **el valor se pierde** al siguiente guardado, y N-1 decide sobre una vigencia equivocada | **Baja** | Integridad de datos y funcional |
| R-2 | **Media**: cambia la vigencia por un cambio de nombre; hay aviso y N-1 para las coincidencias | **Muy baja**: hace falta antes una fecha imposible guardada | Integridad, provocada por una acción |

## 7. Propuesta de solución mínima (sin implementar)

**Una sola clasificación común de fechas.** Un único sitio que diga, para un valor guardado, si es:
- una **fecha válida**;
- **vacía** (sin límite, cuando está permitido);
- **con forma pero imposible**;
- **mal formada**.

Lo usarían los normalizadores (excepciones y horarios), `editarBloque`, `cambiarNombreYFechas`, `importarHorario` y el
diagnóstico.
- Hoy hay **dos `fechaValida`** distintas: la de `helpers.js`, que dice si el día existe, y la de `horario.js`, que solo mira
  la forma. Cada sitio decide por su cuenta.
- La causa de R-1 y R-3 es la misma, así que conviene **una** clasificación. R-2 la usaría.
- Pero son **tres arreglos distintos**, en sitios distintos.

**R-1:**
- Que `normalizarExcepcion` **conserve el valor tal cual** y que `resolverDia` **no la aplique nunca**, como ya hace con las
  imposibles: nunca hoy.
- Es lo que `docs/19` §2.7 ya decide («no se muda a hoy»), menos la cuarentena, que llega con la entrega B.
- Mientras tanto, el diagnóstico ya las cuenta.
- `editarBloque` rechazaría una fecha que no existe.
- `importarHorario` no dejaría pasar excepciones así sin decirlo.

  ⚠️ Esto **sí cambia lo que se ve**: deja de cancelar o añadir cosas hoy. Pero lo que se ve hoy es justo el defecto, y la
  regla ya está aprobada en `docs/19`.

**R-3:**
- Que `normalizarHorarioObj` **conserve el valor original** (no lo convierta en `''`) para no perderlo al guardar.
- Para la vigencia, **decidir una regla explícita** para un borde que no se entiende. Esto sí es una decisión, porque
  cualquier regla mueve la agenda respecto de hoy:
  - **(a)** mantener lo que pasa hoy (sin límite), pero **avisarlo** en Mis horarios y en el diagnóstico;
  - **(b)** «no vigente» hasta corregirlo, que esconde clases;
  - **(c)** el borde de texto, como las imposibles.

  La mínima y sin cambio de agenda es **(a)**.
- N-1 seguiría el mismo borde, como ahora.
- `docs/19` §12.4 no lo cubre: haría falta añadir el caso a la migración (revisión o cuarentena).

**R-2:**
- Que el formulario distinga **«sin cambios»** de **«sin límite»**:
  - si la fecha guardada no existe y no se toca, se manda **tal cual**;
  - para dejarla sin límite haría falta un botón expreso, «Quitar la fecha».
- Que `cambiarNombreYFechas` acepte una fecha que no existe **solo si es idéntica a la guardada**.
- N-1, igual.
- No depende de la entrega B.

**En todos:**
- nada se convierte solo;
- ningún valor se pierde;
- ninguna fecha inválida pasa a «sin límite» sin decirlo;
- la agenda no cambia sin una acción, salvo dejar de mudar a hoy (R-1), que es la regla ya aprobada;
- N-1 no se toca.

## 8. Pruebas para una corrección futura

- **La clasificación común:** válida, vacía, `null`, imposible (`2026-13-40`, `2026-02-30`) y mal formada (`2026-1-5`,
  `15/09/2026`, con espacios, número, `…T00:00`).
- **R-1:**
  - cada tipo (`cancelado`, `modificado`, `anadido`, `dia_libre`) con la fecha vacía o mal formada **no** se aplica hoy;
  - se conserva tal cual al normalizar y al guardar;
  - el diagnóstico la cuenta;
  - `editarBloque` rechaza una fecha que no existe;
  - pegar una excepción así se dice y no se cuela;
  - N-1 sigue igual.
- **R-3:**
  - el valor se conserva al normalizar y tras un guardado cualquiera;
  - la vigencia es la de la regla elegida, y es la misma en `horarioVigente`, `estadoDeHorario`, Mis horarios y N-1;
  - el aviso sale;
  - el diagnóstico lo cuenta.
- **R-2:**
  - renombrar sin tocar la fecha la conserva idéntica, tanto imposible como mal formada;
  - «Quitar la fecha» la deja vacía y pasa N-1;
  - elegir otra fecha pasa N-1;
  - activo y desactivado.
- **Mutaciones:**
  - volver a mudar a hoy;
  - volver a convertir en `''`;
  - aceptar en el formulario una fecha imposible distinta de la guardada;
  - que el formulario mande `''` sin el botón expreso.
- **Chromium:** el aviso en Mis horarios y el formulario, con una fecha guardada inválida.

## 9. ¿Afecta al cierre de la Fase 3?

**No.** Ninguno de los tres se puede crear desde la interfaz. No hay datos así en el repositorio. R-1 ya estaba identificado
(P12), con su arreglo asignado a la entrega B, y el diagnóstico lo detecta. R-2 y R-3 dependen de datos que la aplicación
no genera. Se quedan como **riesgos residuales documentados**, como dice la auditoría definitiva.

**Una salvedad:** si la cuenta real tuviera alguno de estos datos, R-1 y R-3 ya estarían actuando sin aviso. Por eso lo
primero (§10) es mirarlo.

## 10. Orden recomendado

1. **Ver si la cuenta real está afectada, sin cambiar nada.**
   - Ampliar el diagnóstico de solo lectura que ya existe (`diagnosticoHorario.js`) para que cuente también `desde`/`hasta`
     imposibles y mal formados (R-3).
   - Abrirlo en el aparato de Josué.
   - Es barato y no toca datos. Sin este paso no se sabe si R-1 y R-3 son teóricos o reales.
2. **R-1 y R-3 juntos**, con la clasificación común en los normalizadores.
   - R-1 primero dentro de ese encargo: es el más grave (actividades en el día equivocado) y su regla ya está aprobada
     (P12, `docs/19` §2.7).
   - R-3 necesita antes la decisión de §7 (regla de vigencia; la mínima es la (a)).
3. **R-2**, pequeño y local al formulario, cuando exista la clasificación común, que es la que distingue «imposible» de
   «mal formada».

---

## Conclusión

**Lo primero que recomiendo corregir es R-1**, después de comprobar sin cambiar nada si la cuenta real está afectada (paso 1
de §10). Por qué:
- **Es el más grave:** cancela una clase de hoy, hace de hoy un día libre, cambia horas o añade actividades **en un día que
  no es el suyo**. Lo hace al cargar, sin ninguna acción y sin aviso, y lo **deja guardado así** con el siguiente cambio.
- **N-1 no puede verlo**, porque ocurre en la normalización.
- **Su arreglo ya está decidido** (P12 en `docs/18`; «no se muda a hoy» en `docs/19` §2.7 y §12.4). No hay que reabrir
  ninguna decisión. Solo adelantar la parte de «no mudar a hoy y conservar el valor», a la espera de la cuarentena de la
  entrega B.

**R-3** va en el mismo encargo, con la misma clasificación común, pero necesita que Josué fije la regla de vigencia para un
borde que no se entiende (§7; la mínima mantiene la agenda de hoy y la avisa).

**R-2** va después: es el menos probable, tiene aviso, N-1 lo frena en parte y depende de esa clasificación.

Ninguno afecta al cierre de la Fase 3.
