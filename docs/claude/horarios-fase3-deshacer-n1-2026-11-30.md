# Horarios · Fase 3 — Deshacer con N-1: completo, a medias o nada (2026-11-30)

> Encargo de Josué del 2026-11-30. Autoriza **solo** corregir Deshacer para que respete N-1, con sus pruebas y su
> documentación. Rama `claude/horarios-fase3-compacto`.
>
> **No autoriza:**
> - commit, push, PR, merge ni despliegue;
> - SQL, ni cambios en Supabase, Vercel o producción;
> - «Cambiar nombre y fechas», «Eliminar» ni renombrar o eliminar versiones;
> - Fase 4 ni Fase 5.
>
> Se conservan todos los cambios anteriores de la Fase 3, sin commit. Antes de tocar nada se hizo copia de los archivos en
> el scratchpad (`antes-deshacer/`).

---

## 1. Estado anterior

**Deshacer en `App.jsx`, en dos caminos.**
- **Deshacer de siempre (`undo`).** Si el último paso cambió el horario, primero se comprueba:
  - solo lectura;
  - si otro aparato escribió después (E1);
  - «acabas de guardar otro cambio».

  Después escribía **la foto entera** del horario guardada en el paso (`last.horarioTop`), sin ninguna comprobación de
  coincidencias, y quitaba el paso de la pila.
- **Deshacer una operación protegida (`deshacerOperacion`).** Calculaba la inversa (`prepararDeshacerOperacion`) y la
  mandaba al servidor, también sin N-1.

**La justificación que ahora se corrige.** La corrección B-1 a B-4 dejó los dos fuera de N-1 a propósito, «porque devuelve
estados que ya existieron». Josué no la acepta. Desde que se guardó la foto, lo de ahora ha podido cambiar. El caso más
claro:
- el paso **arregló** una coincidencia (movió Mates de encima de Piano);
- deshacerlo la vuelve a crear.

Eso es una coincidencia nueva respecto a lo de ahora, y N-1 la bloquea venga de donde venga.

## 2. Comportamiento corregido

**La regla es la misma N-1 de todo lo demás.** `planDeshacerHorario(actual, foto)` (`src/lib/deshacerHorario.js`) usa
`comprobarCambio`, de `activarHorario.js`, la de B-1:
- compara la agenda **entera** de ahora con la que quedaría, de hoy en adelante y dentro de la vigencia;
- bloquea las coincidencias **nuevas** (internas o externas) y las **agravadas** (la misma pareja solapándose más);
- deja pasar las que ya estaban igual o menos.

No hay excepción para Deshacer, ni se usa «existió antes» como argumento.

**Las partes de un paso (la unidad mínima coherente).** Deshacer vuelve a la foto del paso. Lo que separa la foto de lo de
ahora se parte por **horario**: un horario con sus clases y sus excepciones.
- **Un horario no se parte por dentro.** Una clase sin su horario, o una excepción sin su clase, dejarían el horario
  incoherente.
- **Una clase que cambió de horario en el paso une los dos horarios en una sola parte.**
- **«El resto»** de lo que guarda el horario es su propia parte: avisos, mochila, lo completado, materiales. No toca la
  agenda.
- **Las actividades (asignaturas) son de todos los horarios.** Vuelven como estaban en la foto, pero **nunca se quita una que
  siga usando una clase que se queda**. Sin eso, deshacer a medias dejaría clases apuntando a una actividad que no existe.

**Cómo se decide.**
1. **El paso entero.** Si pasa N-1, el resultado es **la foto tal cual**: exactamente lo de antes de esta corrección.
2. **Si no pasa, parte a parte, en un orden fijo (por id).** Cada parte se acepta solo si **lo acumulado hasta ella, contra lo
   de ahora**, sigue pasando N-1. Así lo que se escribe al final pasa N-1 contado entero, no a trozos.

## 3. Deshacer completo, a medias y rechazado

| Caso | Cuándo | Qué se escribe | El paso | Qué se dice |
|---|---|---|---|---|
| **A · Completo** | El paso entero pasa N-1 | La foto del paso, tal cual (por el escritor protegido) | Sale de la pila, como siempre | Nada nuevo, como siempre |
| **B · A medias** | Alguna parte pasa y alguna no | Lo de ahora con las partes que pasan devueltas a la foto. **Las rechazadas, intactas** | **Se queda arriba** (§4) | «Deshecho a medias: «Instituto», sí. No se ha deshecho «Conservatorio»: coincidiría con Inglés · Academia · lunes de 17:00 a 18:00; eso sigue como estaba y sigue en Deshacer.» |
| **C · Nada** | Ninguna parte pasa (o no se puede comprobar) | **Nada**: sale antes de cualquier escritura (ni el horario, ni otras claves, ni el historial) | **Sigue igual** | «No se ha deshecho «Instituto»: coincidiría con Piano · Conservatorio · lunes de 17:00 a 18:00. No se ha tocado nada; sigue en Deshacer para cuando lo resuelvas.» |

**Las operaciones protegidas** son **una sola unidad**.
- **Qué son:** crear una clase con una asignatura nueva y borrar una asignatura.
- **Por qué no se parten:** el horario y Estudios (o la papelera) van en la misma operación del servidor, y su inversa se
  calcula entera. Partirla dejaría clases apuntando a una asignatura que no está, o al revés.
- **Cómo se comprueban:** la operación entera pasa por `comprobarCambio` antes de tocar nada. Si no pasa, el caso C: no se
  escribe nada, se dice con qué coincidiría y el paso sigue.

**Los avisos** salen por el aviso de siempre (`AvisoAccion`).
- `avisoDe` acepta ahora, además de los ids del catálogo, un aviso ya redactado (`{ texto, error, segundos }`):
  - con las mismas reglas: sin «Deshacer» dentro, y el error dice qué hacer;
  - con más tiempo a la vista (8–10 s);
  - un id que no existe sigue sin inventarse.

## 4. El paso pendiente

En el caso B el paso **no desaparece**:
- **Dónde:** se sustituye, en el mismo sitio (arriba de la pila), por el mismo paso.
- **Con qué:** la **misma foto del horario** y `claves: ['horarioTop']`, sin las demás claves, que ya se deshicieron y
  deshacerlas otra vez pisaría lo de después. Lleva además `deshacerPendiente: true`.
- **Qué queda en él:** las partes ya deshechas son ya iguales a la foto. Al volver a pulsar Deshacer, solo queda lo
  rechazado.
- **Si la coincidencia sigue:** caso C, no se toca nada y el paso sigue.
- **Si ha desaparecido:** caso A, se deshace lo que faltaba y el paso sale.

Se guarda en el historial de siempre (`historial`), así que sobrevive a recargar la aplicación. Las comprobaciones de E1
siguen igual.

**Limitación honrada (§8): Deshacer es una pila.** Si para quitar la coincidencia haces un cambio, ese cambio queda **encima**
del pendiente. Deshacer lo deshará a él primero. El reintento funciona cuando la coincidencia desaparece sin un paso nuevo
encima, por ejemplo porque el otro horario terminó su vigencia, que es lo que prueba MH11. También funciona en cuanto se
deshacen los pasos de encima. Cambiar la pila de Deshacer no estaba en el encargo.

## 5. Pruebas

**Nuevas:**
- **`scripts/test-deshacer-horario.mjs` (51 comprobaciones, en `verificar.sh`).** Los 14 casos del encargo:

  | # | Qué | Dónde |
  |---|---|---|
  | 1 | Completo (y «sin cambios») | §1 |
  | 2 | Parcial | §2 |
  | 3 | Nada | §3 |
  | 4 | Lo rechazado se queda **exactamente** como está | §2 |
  | 5 | El paso sigue (en `App.jsx`, y con la misma foto solo queda lo rechazado) | §5 y §14 |
  | 6 | Reintento cuando la coincidencia desaparece (la vigencia termina), y cuando la quita otro cambio | §6 |
  | 7 | Interna | §3 |
  | 8 | Externa | §2 |
  | 9 | Existente que no empeora | §9 |
  | 10 | Agravada, y la que se acorta | §10 |
  | 11 | El otro horario cambió **después** de la operación y su cambio no se pisa | §2 |
  | 12 | Sin escrituras incoherentes: horario, excepciones y actividad de lo que se queda; la clase que cambió de horario une sus dos horarios; «el resto» | §12 |
  | 13 | Repetir Deshacer no cambia nada ni pierde lo pendiente | §13 |
  | 14 | Compatibilidad | §14 |

  En la 14 entran:
  - el plan con la foto del paso;
  - el caso C sale antes de cualquier escritura;
  - el paso pendiente, en su sitio;
  - lo que se escribe es lo del plan, por el escritor protegido;
  - lo de siempre (solo lectura, otro aparato, «acabas de guardar otro cambio» y las demás claves por sus cambios);
  - las operaciones protegidas, enteras y sin sacar el paso;
  - `avisoDe`;
  - la foto, que no se toca.
- **Sección «Horarios F3 · Deshacer con N-1» (MH11) en `scripts/test-app-real.mjs` (20 en Chromium; 23 en la ejecución
  parcial, con 3 de arranque).** Tocándolo, desde Ajustes → Datos → «Deshacer último cambio»:
  - un paso cuya foto tiene Mates a las 09:00, Piano a las 17:00 e Inglés a las 17:00 (Academia termina hoy);
  - **1.ª vez, a medias:** Instituto se deshace; Conservatorio se queda; el aviso lo dice; el paso sigue en el historial con
    su misma foto;
  - **2.ª vez, nada:** ni una escritura, y el paso sigue;
  - **al día siguiente** (reloj de la página +24 h, Academia ya terminó): el reintento lo deshace entero y el paso sale;
  - ni un error en la consola.
  - Para que un historial de otra sesión se pueda deshacer, la prueba hace antes un cambio de verdad desde la pantalla. E1
    solo deja deshacer si el último que escribió el horario fue este aparato.

**Anteriores (ninguna borrada ni aflojada).** Cuatro comprobaciones buscaban la línea de Deshacer que escribía la foto a
ciegas (`setHorarioTop(last.horarioTop); guardarHorario(last.horarioTop)`):
- `test-cierre-fase3-horarios.jsx` §5;
- `test-n1-cambios-horario.mjs` B;
- `test-horarios-entrega-a.mjs`;
- `test-guardia-horario.mjs`.

🔄 **Se les dio la vuelta**, con su nota:
- exigen la escritura de lo que decide `planDeshacerHorario(horarioTop, ultimoPaso.horarioTop, …)`;
- y lo que vigilaban sigue: por el escritor protegido, solo si el paso tocó el horario y no en solo lectura.

Las demás (`test-acciones-hoy-agenda.mjs`, con `avisoDe`, y todas las de Horarios) pasan sin cambios.

⚠️ **La primera pasada completa de `verificar.sh` acabó en rojo por `test-deshacer-por-cambios.mjs` (C-89).** Esa prueba
recorta la función `undo` hasta su última línea exacta, `saveData(uidUser, 'historial', rest);` seguida del cierre, y yo
había puesto el aviso del parcial detrás. Se corrigió el código, no la prueba: el aviso va una línea antes, con el mismo
comportamiento. Después se repitió la pasada entera.

## 6. Mutaciones

Script en el scratchpad (`mutaciones-deshacer.mjs`, salida en `mutaciones-deshacer.txt`):
- cambia cada vez una protección;
- ejecuta cinco suites (Deshacer, N-1, cierre del paso 9, entrega A y guardia);
- exige que alguna falle;
- restaura siempre el archivo.

Antes de mutar, todas estaban en verde.

| # | Mutación | ¿Detectada? | Por quién |
|---|---|---|---|
| D1 | Quitar N-1 de Deshacer (siempre entero) | ✅ | Deshacer (3 ✗) |
| D2 | **Descartar el paso pendiente** tras un parcial | ✅ | Deshacer |
| D3 | Convertir el parcial en total (escribir la foto entera) | ✅ | las cinco |
| D4 | Caso C: escribir aunque nada pase | ✅ | Deshacer |
| D5 | Deshacer una operación protegida sin N-1 | ✅ | Deshacer |
| D6 | Aceptar una parte que no pasa N-1 | ✅ | Deshacer (2 ✗) |
| D7 | Quitar la actividad que sigue usando una clase que se queda | ✅ | Deshacer (2 ✗) |
| D8 | Partir en dos una clase que cambió de horario | ✅ | Deshacer |
| D9 | Quitar el aviso del parcial | ✅ | Deshacer |

**9 de 9 detectadas.**

**Y en tiempo de ejecución, en Chromium:** con D2 (descartar el paso pendiente) aplicada, **MH11 falla en 4
comprobaciones**:
- el paso ya no sigue en el historial;
- la segunda pulsación ya no dice «sigue en Deshacer»;
- el reintento del día siguiente ya no deshace lo que faltaba.

El archivo se restauró y se comprobó.

## 7. Verificación global

**`bash scripts/verificar.sh`: `═══ TODO CORRECTO ═══`, salida 0** (2026-11-30, de 15:52:32 a 16:57:48).

**Ejecutadas y aprobadas:**
- el build de Vite, el banco de renderizado y las reglas invariantes;
- **las 21 suites del Motion System (F0–F20), con F20 SEALED**;
- las de Deshacer:
  - **Deshacer con N-1: 51**;
  - Deshacer por cambios (F-1 a C-89): 77;
  - E1-R · R3 (borrar una asignatura y su Deshacer): 101;
- N-1 en cualquier cambio (B-1 a B-4): 90;
- los pasos 1–9 de Horarios: 139, 130, 94, 209, 93, 93, 134, 34 y 25;
- E3 F5: 52;
- el resto de Horarios: editor, estructura, `horarioTop`, la entrega A, la guardia, el historial sin PostgREST…;
- **el recorrido en Chromium: 4900 comprobaciones, 0 fallos**, con MH8, MH9, MH10 (46) y **MH11 (20)**.

**Omitidas (⏭), no aprobadas:** las suites contra **PostgREST local**: historial, guardia, escritor de `horarioTop`,
operación protegida, su cliente, R3, R4, R5 y la instalación conjunta. **PostgREST sigue sin estar disponible** en este
entorno (sin `HV_PGRST_URL`).

**Pasadas anteriores, contadas tal como fueron:** la primera pasada completa de este encargo (de 14:46 a 15:52) acabó **en
rojo, con un fallo** de `test-deshacer-por-cambios.mjs` (§5). Se corrigió el código y se repitió la pasada entera. Las
cifras de arriba son solo de la segunda.

## 8. Limitaciones y riesgos que siguen

1. **Deshacer es una pila (LIFO).** El reintento del pendiente funciona cuando la coincidencia desaparece sin un paso nuevo
   encima: vigencia, o tras deshacer los de encima. Si la quitas con un cambio, ese cambio va encima y se deshace primero.
2. **Deshacer vuelve a la foto.** Si la coincidencia la quitó un cambio que la foto no tiene, ese cambio también es una parte
   que deshacer. Las dos partes juntas volverían a coincidir, así que se deshace **una** (la primera en el orden fijo) y la
   otra sigue pendiente. Nunca vuelve la coincidencia; solo cambia cuál se deshace primero (§5, prueba 6).
3. **Lo que llega de otro aparato** sigue sin pasar por N-1: lo escribió otro aparato. Además, Deshacer sigue bloqueado si
   otro aparato escribió después (E1). Con una versión antigua de la aplicación en otro aparato, solo lo cierra
   `versionMinima` y P4 (entrega B y bloque 1).
4. **Las operaciones protegidas no se deshacen a medias.** Son una unidad; con una coincidencia, no se deshacen.
5. **El aviso** dura 8–10 s y es el de siempre, abajo. En un iPhone real no se ha visto.
6. **No probado:**
   - Supabase real, ni de pruebas ni de producción, ni la sincronización entre aparatos;
   - las suites contra **PostgREST local**, **omitidas** (sin `HV_PGRST_URL`);
   - Safari, el iPhone de Josué y el recorrido tocando la pantalla (R1).

## 9. Archivos

| Archivo | Cambio |
|---|---|
| `src/lib/deshacerHorario.js` | **Nuevo**: `unidadesDeDeshacer`, `componerDeshacer`, `planDeshacerHorario`, `avisoDeDeshacer`, `avisoDeOperacionNoDeshecha` |
| `src/App.jsx` | `undo`: el plan con N-1, la salida del caso C, el paso pendiente del caso B y la escritura del plan. `deshacerOperacion`: N-1 entera antes de tocar nada |
| `src/lib/accionesHoyAgenda.js` | `avisoDe` acepta un aviso redactado |
| `src/components/quickAdd.jsx` | `AvisoAccion` respeta sus `segundos` |
| `scripts/test-deshacer-horario.mjs` | **Nuevo** (51) |
| `scripts/test-app-real.mjs` | Sección **MH11** |
| `scripts/verificar.sh` | Su línea |
| `scripts/test-cierre-fase3-horarios.jsx`, `scripts/test-n1-cambios-horario.mjs`, `scripts/test-horarios-entrega-a.mjs`, `scripts/test-guardia-horario.mjs` | Una comprobación dada la vuelta en cada una |
| `docs/03_CONTRADICCIONES_DUPLICADOS_DEPENDENCIAS.md` | Entrada nueva al final, «C-92 · Deshacer con N-1»; lo anterior, intacto (comprobado con `cmp`) |
| `docs/claude/11_horarios.md` | El estado tras esta corrección |
| `docs/claude/horarios-fase3-correccion-bloqueos-B1-B4-2026-11-30.md` | Una nota de que su riesgo 1 (Deshacer fuera de N-1) está corregido |
| Este informe | Nuevo |

## Conclusión

- **Deshacer completo funciona.** Si el paso entero pasa N-1, escribe la foto tal cual y saca el paso, como siempre
  (prueba 1; en Chromium, el reintento del día siguiente).
- **Deshacer a medias conserva intactas las partes rechazadas.** Solo deshace los horarios que pasan N-1, y lo que se queda,
  se queda exactamente como estaba (pruebas 2 y 4; en Chromium, Conservatorio sigue con Piano a las 10:00).
- **El paso pendiente sigue disponible.** Se queda arriba de la pila con su misma foto, en memoria y en el historial
  guardado (prueba 5; en Chromium, `almacen.historial`). Si ninguna parte pasa, no se escribe nada y el paso sigue
  (caso C).
- **El reintento funciona cuando desaparece la coincidencia.** Deshace lo que faltaba y entonces sí saca el paso (prueba 6;
  en Chromium, al día siguiente). Límite: Deshacer es una pila (§8).
- **Todas las rutas respetan N-1**, también Deshacer:
  - entero o a medias, con la misma `comprobarCambio`;
  - las operaciones protegidas, enteras.

  Queda fuera solo lo que llega de otro aparato, y Deshacer sigue bloqueado si otro aparato escribió después.
- **`verificar.sh`: en verde.**
  - Mutaciones: 9 de 9 detectadas, más una en Chromium.
  - PostgREST: omitido.
  - Supabase real, Safari y el iPhone: sin probar.
