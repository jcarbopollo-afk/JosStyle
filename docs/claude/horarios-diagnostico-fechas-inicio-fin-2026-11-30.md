# Horarios — Diagnóstico de fechas de inicio y fin (R-3) y de excepciones (R-1) (2026-11-30)

> Encargo de Josué del 2026-11-30: ampliar el diagnóstico de **solo lectura** que ya existe para que detecte también las
> fechas de inicio y fin inválidas de los horarios, y ver cómo abrirlo en su aparato.
>
> **No se ha corregido** R-1, R-2 ni R-3. **No se ha cambiado:**
> - el motor, la normalización, N-1 ni las operaciones de horarios;
> - datos, Supabase, Vercel, producción ni `main`.
>
> **No se ha hecho** commit, push, PR, merge ni despliegue. Rama `claude/horarios-fase3-compacto`.

---

## 1. Qué se ha ampliado

**Lo que ya había (entrega A, en producción desde la v3.162.0).** `diagnosticoHorarios(crudo)`
(`src/lib/diagnosticoHorario.js`):
- mira **lo crudo** que la aplicación ya cargó de la cuenta (`horarioCrudo`, `App.jsx`: `setHorarioCrudo(hor)`), sin
  normalizar, sin ninguna lectura nueva, sin red y sin SQL;
- devuelve recuentos, hallazgos (`riesgo` / `aviso` / `info`) y limitaciones;
- lo enseña el panel **«Diagnóstico de tus horarios»** (`DiagnosticoHorariosEntrada`, plegado al final de la pantalla de
  Horario), que no recibe ninguna función que guarde;
- ya contaba la **P12** (R-1: `excepciones_fecha_invalida`).

**Lo añadido, dentro de la misma arquitectura (ni un segundo sistema):**

1. **`clasificarFechaGuardada(valor)`**, exportada. Clasifica una fecha **tal cual se guardó**, sin convertir nada. Usa la
   misma prueba de forma que el normalizador y `fechaValida` de `helpers.js`, así que dice exactamente lo que hará la carga
   de hoy.

   | Clase | Ejemplo | Qué es | Qué hace hoy la carga |
   |---|---|---|---|
   | `ausente` | (sin el campo) | Sin fecha, **legítimo** | Sin límite |
   | `vacia` | `''` | Sin fecha, **legítimo** (las fechas son opcionales, `docs/17` §3) | Sin límite |
   | `valida` | `2026-09-15` | Un día que existe | La usa |
   | `imposible` | `2026-13-40`, `2026-02-30` | Forma de fecha, pero el día no existe | La conserva y la compara como texto |
   | `mal_formada` | `2027-1-5`, `05/01/2027`, `' 2027-01-05'`, `…T00:00` | Texto sin la forma `AAAA-MM-DD` | La lee como vacía («sin límite»), sin decirlo; **se pierde al guardar** |
   | `nula` | `null` | Valor nulo | La lee como vacía |
   | `otro_tipo` | un número, un objeto, una lista | No se puede interpretar | La lee como vacía; **se pierde al guardar** |

2. **Cuatro hallazgos nuevos.** En el detalle, cada horario se nombra por su **posición y su estado** («fin del horario 1 de
   6 (activo): «2026-13-40»»), **nunca por su nombre**, como el resto del diagnóstico.

   | Id | Gravedad | Cuándo |
   |---|---|---|
   | `horarios_fecha_mal_formada` | **riesgo** | Inicio o fin sin forma de fecha, o de otro tipo: se lee como «sin límite» y se pierde al guardar |
   | `horarios_fecha_imposible` | aviso | Inicio o fin con un día que no existe |
   | `horarios_fecha_nula` | aviso | Inicio o fin `null` |
   | `horarios_rango_invertido` | aviso | Las dos fechas válidas, pero el fin es anterior al inicio: nunca sale en la agenda |

   **Las vacías y las ausentes no se señalan nunca**, porque son legítimas. Una limitación lo dice: el diagnóstico no puede
   saber si se quería poner una fecha.

3. **Recuentos** `recuentos.fechas = { inicio, fin }`, con cuántos hay de cada clase (`null` si los horarios no se pueden
   leer). Van en una clave propia para no cambiar `recuentos.horarios`, que ya tenía su prueba exacta. El panel enseña dos
   filas neutras: «Fecha de inicio: N con fecha · M sin fecha · K no válidas», y lo mismo para el fin.

4. **P12 (R-1), con su mismo id, gravedad y cuenta.** Solo cambia el **detalle**, que ya no era exacto: decía que todas
   «pasan a la fecha del día en que se abre», y las que tienen forma de fecha pero no existen **no se aplican nunca**. Ahora
   dice cuántas son de cada clase:
   - «N no tienen forma de fecha: al cargar pasan a la fecha del día en que se abre la aplicación, y se aplican ese día»;
   - «M tienen forma de fecha pero un día que no existe: no se aplican nunca».

## 2. Archivos modificados

| Archivo | Cambio |
|---|---|
| `src/lib/diagnosticoHorario.js` | `CLASES_FECHA_GUARDADA`, `clasificarFechaGuardada`, los cuatro hallazgos, `recuentos.fechas`, el detalle de P12 y una limitación. Nada más |
| `src/components/diagnosticoHorarioPanel.jsx` | Las dos filas de fechas (solo pintar) |
| `scripts/test-diagnostico-fechas-horario.jsx` | **Nuevo** (48) |
| `scripts/verificar.sh` | Su línea |
| Este informe | Nuevo |

Copia de lo anterior en el scratchpad (`antes-diag/`).

## 3. Pruebas

**Nuevas: `scripts/test-diagnostico-fechas-horario.jsx` (48, en `verificar.sh`).**
- **La clasificación**, con 18 valores:
  - válidas (también el 29-2-2028);
  - en blanco y ausente;
  - imposibles (`2026-13-40`, `2026-02-30`, `2027-02-29`, `2026-00-10`);
  - mal formadas (`2027-1-5`, `05/01/2027`, con espacio, con hora, texto);
  - nula y de otro tipo (número, objeto, lista, booleano).
  - Además, que coincide con lo que hace la carga de hoy.
- **Ni un falso positivo con horarios bien configurados:** con las dos fechas, en blanco, sin los campos, solo inicio, un
  desactivado sin fin y un archivado. Ninguna fecha se señala, y los recuentos separan «con fecha», «en blanco» y «sin el
  campo».
- **Las que se leen mal:** mal formadas (riesgo, con el valor, «sin límite» y «se pierde»), imposible (aviso, con campo,
  posición y estado), nula (también en un desactivado), otro tipo (también en un archivado) y rango invertido. **Ningún
  nombre de horario** en lo que se enseña. Riesgos primero.
- **P12:** misma id, gravedad y cuenta (4); el detalle separa «pasan a hoy» (3) de «no se aplican nunca» (1), y se comprueba
  contra la normalización real.
- **No cambia lo que recibe:** la entrada se congela en profundidad y su texto se compara antes y después, en las dos pruebas
  con datos malos.
- **El panel:** las dos filas y los títulos, sin nombres.
- **Solo lectura en el código:**
  - el diagnóstico no nombra nada que guarde ni que hable con la red;
  - el panel no recibe con qué guardar;
  - y mira el `horarioCrudo` ya cargado.

**Mutaciones** (en una copia aislada, `scratchpad/copia`; salida en `mutaciones-diag.txt`): **7 de 7 detectadas.**
- G1: la mal formada se toma por vacía.
- G2: la nula se toma por vacía.
- G3: una vacía se señala como error, el falso positivo.
- G4: quitar el hallazgo.
- G5: el diagnóstico cambia lo que recibe.
- G6: P12 vuelve a decir que todas pasan a hoy.
- G7: el detalle enseña el nombre.

**Anteriores:** las del diagnóstico de la entrega A, `test-horarios-entrega-a.mjs` (508), `test-guardia-horario.mjs`
(267), `test-horarios-solo-lectura.jsx` (32) y `test-guardia-horario-vista.jsx` (59), y `smoke-vistas.jsx`, **sin
cambiar ni una**.

**`bash scripts/verificar.sh`:** **`═══ TODO CORRECTO ═══`, salida 0** (2026-11-30, de 21:32:27 a 22:37:53).
- **Pasan:**
  - el diagnóstico de fechas: 48;
  - la entrega A, con su diagnóstico (509 en el recuento de `verificar.sh`) y su solo lectura en pantalla (33);
  - N-1 de B-1 a B-4: 90;
  - Deshacer con N-1: 51;
  - las funciones finales: 75;
  - todas las demás de Horarios;
  - **las 21 suites del Motion System, con F20 SEALED**;
  - el recorrido en Chromium, **4968 comprobaciones, 0 fallos**, con el panel de diagnóstico de la entrega A.
- **⏭ Omitidas, no aprobadas:** las de **PostgREST local** (sin `HV_PGRST_URL`).

## 4. Garantías de solo lectura

- **La función es pura.** No importa `supabase.js`, `saveData`, ningún escritor ni nada que use la red o el
  almacenamiento local (comprobado). No cambia `crudo` (prueba con la entrada congelada, y mutación G5). La única
  normalización que hace, para contar choques, es una copia en memoria que ya existía y que no sale de ahí.
- **El panel** no recibe ninguna función que guarde (`DiagnosticoHorariosEntrada({ crudo, asignaturas, cargaFallida, hoy,
  accent })`) y no calcula nada hasta que se abre.
- **No hay ninguna lectura nueva:** usa lo que la aplicación ya cargó al abrirse. **No corrige, no aparta, no guarda.**
- **Qué enseña:** recuentos, posiciones, estados y los valores de las fechas, **nunca nombres** de horarios, títulos ni
  notas.

## 5. Cómo abrirlo desde tu aparato

**Lo que ya puedes mirar hoy, sin cambiar nada: R-1 (P12).** La versión publicada en `main` (v3.162.0) ya tiene el panel:
**Horario → al final, «Diagnóstico de tus horarios»**.
- Si sale «Cambios de un día sin una fecha válida», R-1 te afecta.
- En la versión publicada, el detalle es el antiguo: dice que todas pasan a hoy, sin distinguir las imposibles.
- Abrir el panel no escribe nada. Es la aplicación de siempre, que ya usas cada día.

**Lo nuevo (R-3) solo existe en esta rama, sin commit. Para verlo en tu iPhone habría que publicarlo en algún sitio, y
ahora mismo no puedo garantizar que sea seguro.** Por eso me detengo aquí, como pide el encargo. Lo que falta:

1. **Que esta rama llegue a algún sitio desplegado.** Una Preview de Vercel exige al menos **subir la rama** (`push`), que
   este encargo no autoriza. Integrarla en `main` tampoco está autorizado, y además exige antes la instalación de Horarios en
   producción.
2. **Saber a qué Supabase apuntaría esa Preview.** Sale de las variables `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` de
   Vercel para el entorno «Preview». Desde aquí **no las puedo ver** y no debo tocarlas. Si apuntan a producción, la Preview
   abriría **tu cuenta real**.
3. **Que la aplicación de esta rama no escriba nada al abrirse.** No se puede garantizar. **El diagnóstico sí es solo
   lectura; la aplicación entera, no:**
   - al abrirse puede guardar ajustes (la migración del sonido, `App.jsx:970`);
   - la guardia del horario escribe sus filas;
   - el escritor protegido de esta rama llama a las funciones del servidor (`protegido_*`), que **en producción no están
     instaladas** (C-90, D3).

   Abrir esta rama contra tu cuenta real no sería «exclusivamente de lectura».

**Caminos seguros posibles. Los decides tú; no he preparado ninguno:**
- **(a)** Una Preview **contra un Supabase de pruebas** (el de E2-0 u otro), con una **copia** de tus datos. Exige que
  autorices subir la rama, que compruebes las variables de la Preview y una forma de copiar tus datos a ese Supabase, que
  hace solo tú.
- **(b)** Llevar **solo el diagnóstico** (estos dos archivos, que no escriben nada) a `main` como un cambio aparte y
  pequeño. Es un cambio en producción: necesita tu autorización expresa, su `verificar.sh` en verde y despliegue.
- **(c)** Si lo autorizas, una **consulta SQL de solo lectura** (`SELECT`) que tú ejecutarías en el editor de Supabase para
  ver esas fechas directamente. **No la he escrito ni ejecutado:** este encargo no lo pide, y lo decides tú.

**Mientras tanto, lo seguro:** mira hoy la P12 en la versión publicada. Para R-3, elige uno de esos caminos.

## 6. Qué resultados revisar cuando lo abras

- **«Fechas de inicio o fin que no tienen forma de fecha» (riesgo).** Es R-3 de verdad: ese horario se está leyendo «sin
  límite» y, al guardar cualquier cambio, el valor se perdería. Apunta qué horario es (posición y estado) y **no edites
  ese horario** hasta decidir la corrección.
- **«Fechas de inicio o fin que no existen» (aviso).** Es la base de R-2: no lo renombres con «Cambiar nombre y fechas»
  hasta que se corrija R-2, o elige la fecha a propósito.
- **«Fechas … guardadas como nulas» (aviso).** Probablemente es «sin fecha» escrito de otra forma; si ese horario debía
  tener una, ya no está.
- **«Horarios que terminan antes de empezar» (aviso).** Nunca salen en la agenda.
- **«Cambios de un día sin una fecha válida» (riesgo, R-1).** El detalle dice cuántos pasan a hoy (los peligrosos) y cuántos
  no se aplican nunca.
- **Las filas «Fecha de inicio» y «Fecha de fin»:** «no válidas» debería ser 0; «sin fecha» es lo normal.

Con eso se sabrá si R-1 y R-3 son teóricos o están en tus datos. Eso es lo que hace falta para decidir sus correcciones y la
regla de vigencia de R-3.

## 7. Limitaciones técnicas

- **Ve lo que la aplicación cargó al abrirse.** Lo cambiado después en otro aparato no se ve hasta recargar (ya lo dice el
  panel).
- **No puede saber si una fecha vacía se quería así.** Por eso no la señala.
- **Las imposibles** se describen con la regla de hoy (la comparación de texto, «el día de verdad más cercano»). Es una
  explicación, no una fecha calculada.
- **R-3 en tu iPhone no se ha visto:** falta lo de §5. Tampoco se ha probado en Safari ni contra Supabase real. **No se ha
  leído tu cuenta.**
- **PostgREST** sigue sin estar disponible en este entorno: sus pruebas, omitidas.
