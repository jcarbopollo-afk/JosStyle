# Diagnóstico de fechas de Horarios en Supabase — solo lectura (2026-11-30, revisión de privacidad)

**Archivo SQL:** `docs/claude/diagnostico-fechas-horarios-solo-lectura-2026-11-30.sql`

> ⛔ **No se ha ejecutado.** No me he conectado a Supabase (ni a producción ni al proyecto de pruebas), ni a Vercel.
> No se ha cambiado ningún dato, no se ha corregido R-1, R-2 ni R-3 y no se ha hecho commit, push, PR, merge ni
> despliegue. Lo que sigue se ha comprobado **solo leyendo el repositorio y analizando el texto del SQL**.

Rama de trabajo: `claude/horarios-fase3-compacto` (sin commits nuevos). `origin/main` está en v3.162.0.

> 🔒 **Revisión de privacidad.** La primera versión leía la fila `horarioTop` de **todas** las cuentas del proyecto,
> porque el SQL Editor entra con permisos de administración y no pasa por RLS. Esta versión **exige el UUID de tu
> cuenta** y lee solo esa fila (§0). Las ocho secciones y su clasificación siguen igual.
>
> 🔒 **Segunda revisión de privacidad (resultados).** El resultado ya no enseña **ningún texto guardado**, ni recortado:
> solo tipos JSON, posiciones, presencia o ausencia, clasificaciones con palabras fijas y, cuando una fecha tiene la forma
> `AAAA-MM-DD`, esa fecha (§0.4). El filtro por UUID no se ha tocado.

---

## 0. El filtro por cuenta (privacidad)

### 0.1 Qué se ha cambiado

| | Antes | Ahora |
|---|---|---|
| Filas leídas de `app_data` | `key = 'horarioTop'` de **todas** las cuentas | `user_id = <tu UUID>` **y** `key = 'horarioTop'`: como mucho **una** fila |
| Cuenta en el resultado | Los 8 primeros caracteres del `user_id` | **Nada**: ni la columna `cuenta` ni ningún trozo del UUID |
| Dependencia de RLS | Ninguna (el SQL Editor no la aplica) | Ninguna: el filtro está escrito en la consulta |

### 0.2 Cómo funciona

```sql
parametro as (
  select case
           when btrim(p.texto) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
             then btrim(p.texto)::uuid
         end as uuid
  from (values ('SUSTITUIR_POR_TU_UUID'::text)) as p(texto)   -- ⚠️ aquí va tu UUID, entre las comillas
),
fila as (
  select a.updated_at, a.value as v
  from public.app_data a
  where a.user_id = (select p.uuid from parametro p)
    and a.key = 'horarioTop'
),
```

- **El marcador está una sola vez** en el código, en `parametro`. Es lo único que hay que cambiar.
- **Solo se acepta un UUID con la forma canónica** `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`, en hexadecimal y en mayúsculas o
  minúsculas. Se quitan los espacios de los extremos.
  - Cualquier otra cosa da `null`: el marcador sin sustituir, un texto vacío, un UUID sin guiones, entre llaves, con una
    letra de más o de menos, con un salto de línea, o comodines como `%`.
  - `user_id = null` no es verdadero para ninguna fila, así que **no se lee ninguna fila de `app_data`**.
  - La conversión a `uuid` solo se hace después de comprobar la forma: el marcador no puede provocar un error a medias.
- **El filtro está en la única lectura de `public.app_data`**, la CTE `fila`, y es una condición obligatoria del `AND`: no
  hay ningún `OR` ni alternativa que lo salte. En esa lectura no se abre ningún JSON. Todas las demás CTE (`horarios`,
  `excepciones`, `fechas`…) y el `SELECT` final leen solo de `fila` o de otras CTE.
- **El resultado nunca muestra el UUID**, ni entero ni en parte. La sección 1 solo dice si el UUID tenía forma válida
  (`forma_valida`) o no (`sin_sustituir_o_mal_formado`).
- **No depende de RLS ni del rol:** no usa `auth.uid()`, que en el SQL Editor no tiene usuario, ni `current_setting`.

### 0.3 Cómo localizar tu UUID sin compartirlo

1. En Supabase, dentro del **proyecto de producción** (§5): menú izquierdo → **Authentication** → **Users**.
2. Busca la fila con **tu correo**. Toca la fila o su menú (⋯) y usa **Copy UID**, o copia el campo **User UID**.
3. En el SQL Editor, pega el UUID **en lugar de** `SUSTITUIR_POR_TU_UUID`, **dejando las comillas simples**:
   `('123e4567-e89b-12d3-a456-426614174000'::text)` (este UUID es un ejemplo, no el tuyo).
4. **No me lo envíes** ni lo pegues en el chat. Ninguna sección del resultado lo muestra, así que una captura **solo de
   la tabla de resultados** no lo lleva. **No hagas captura del panel donde está el texto de la consulta**, porque ahí sí
   está.
5. El SQL Editor puede guardar la consulta, con tu UUID dentro, en su historial o en sus consultas guardadas de ese
   proyecto. Si no quieres dejarlo ahí, vuelve a poner el marcador antes de cerrar la pestaña, o borra esa consulta
   guardada.

Si se pega en la línea algo con una comilla simple (`'`), la instrucción cambia de forma: lo normal es un error de
sintaxis, que no devuelve nada. Un UUID nunca lleva comillas.

### 0.4 Qué puede salir en el resultado (segunda revisión)

| Dónde | Antes | Ahora |
|---|---|---|
| Sección 2, `valor_guardado` | Los 40 primeros caracteres del JSON que no se podía leer (`left(...::text, 40)`): podía llevar nombres o títulos | **Vacío.** Solo el tipo JSON (`tipo_json`) y la posición |
| Secciones 3 y 7, `activo` / `archivado` | El valor JSON crudo, recortado a 10 caracteres | Solo `true`, `false`, `ausente` u `otro_tipo:<tipo JSON>` |
| Sección 6, tipo de excepción | El valor guardado de `tipo`, recortado a 20 caracteres | `cancelado`, `modificado`, `anadido` o `dia_libre` si es uno de los cuatro que conoce la aplicación; si no, `desconocido`, `ausente` u `otro_tipo:<tipo JSON>` |
| Secciones 3, 6 y 7, `valor_guardado` | El valor de la fecha recortado a 40 caracteres, fuese lo que fuese | La fecha **solo si tiene la forma `AAAA-MM-DD`**, es decir, clase `valida` o `imposible`: diez caracteres, cifras y guiones. En los demás casos, una descripción fija: `(ausente)`, `(null)`, `(vacía)`, `(texto de N caracteres)` o `(<tipo JSON>)` |
| Sección 4 | Dos fechas válidas | Igual: solo se comparan fechas válidas |

**Qué columnas pueden llevar algo que venga de los datos:**

- `elemento`: «horario N» o «excepcion N» más las palabras fijas de arriba.
- `tipo_json`: uno de los seis tipos JSON.
- `valor_guardado`:
  - una fecha `AAAA-MM-DD`, una descripción fija o un recuento;
  - en la sección 1, la fecha y hora del último guardado (`updated_at`), que es un dato de la fila y no texto guardado.
- `efecto_en_la_app` (sección 1): tipos y recuentos.
- El resto de columnas son textos fijos de la propia consulta o del catálogo de la base de datos (sección 0).

**Lo que sigue viéndose y por qué:**

- **Una fecha con forma `AAAA-MM-DD`.** Es el dato que se diagnostica, y por su forma no puede llevar texto libre.
- **La longitud de un texto mal formado.** Es un número: sirve para distinguir, por ejemplo, «2026-1-5» (8) de un texto
  largo pegado por error, sin enseñar ninguno de los dos.

---

## 1. Tablas y campos que usa la consulta

### 1.1 La tabla

`supabase/schema.sql`, líneas 5–11 (igual en `origin/main`):

```sql
create table if not exists app_data (
  user_id uuid references auth.users(id) on delete cascade not null,
  key text not null,
  value jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);
```

- Hay **una fila por cuenta y clave**, porque la clave primaria es `(user_id, key)`.
- Tiene RLS con `auth.uid() = user_id` en las cuatro políticas.
- Ninguna otra migración del repositorio cambia sus columnas. `horarios-protegido.sql`, `horarios-instalacion.sql`, `horarios-regla-revision.sql` y `horarios-versiones-antiguas.sql` solo la leen, le escriben filas o le ponen disparadores.

### 1.2 La fila del horario

- **Clave:** `key = 'horarioTop'`.
  - La lee `src/lib/supabase.js` (líneas 362 y 408) y `App.jsx` (`loadData(uidUser, 'horarioTop', …)`).
  - La escriben el escritor protegido (`supabase.js`, línea 392) y la función del servidor (`horarios-protegido.sql`, líneas 438 y 500).
  - `loadData` devuelve `value` tal cual: no hay ningún envoltorio entre la columna y el objeto del horario.
- **`value`:** el objeto que normaliza `normalizarHorarioTop` (`src/lib/horario.js`, línea 890). Lo que usa esta consulta:

| Ruta JSON | Qué es | Código que la lee |
|---|---|---|
| `value -> 'horarios'` | lista de horarios | `normalizarHorarioTop`: `Array.isArray(g.horarios) ? … : []` |
| `… -> 'horarios'[i] -> 'desde'` | fecha de inicio | `normalizarHorarioObj`: `desde: fechaValida(g.desde)` (línea 539) |
| `… -> 'horarios'[i] -> 'hasta'` | fecha de fin | ídem, `hasta` |
| `… -> 'horarios'[i] -> 'activo'` / `'archivado'` | estado (solo `true`/`false`/`ausente`/`otro_tipo:<tipo>`) | `activo: g.activo !== false`, `archivado: !!g.archivado` |
| `value -> 'excepciones'` | lista de cambios de un día | `normalizarHorarioTop` |
| `… -> 'excepciones'[i] -> 'fecha'` | fecha del cambio | `normalizarExcepcion`: `/^\d{4}-\d{2}-\d{2}$/.test(g.fecha \|\| '') ? g.fecha : todayISO()` (línea 870) |
| `… -> 'excepciones'[i] -> 'tipo'` | `cancelado`, `modificado`, `anadido` o `dia_libre` | `normalizarExcepcion` |

En `origin/main` (lo publicado) las mismas líneas hacen lo mismo: `desde: fechaValida(g.desde)` y la misma expresión
para `fecha`.

### 1.3 Lo que la consulta **no** devuelve

- **Nombres, títulos, motivos, ubicaciones e identificadores** de horarios o excepciones: no salen.
- **Cuenta:** nada. Solo se lee la fila del UUID indicado, y el UUID no sale en el resultado, ni entero ni en parte.
- **Horarios y excepciones:** se identifican por su **posición** en la lista, empezando en 1. En el código, la primera es la 0.
- **Texto guardado:** ningún texto guardado sale en el resultado, ni recortado. Una fecha solo sale si tiene la forma
  `AAAA-MM-DD`. Si no, sale una descripción fija, como «(texto de 8 caracteres)». Ver §0.4.

---

## 2. Qué detecta cada sección

Cada fecha se clasifica igual que `clasificarFechaGuardada` (`src/lib/diagnosticoHorario.js`):

| Clase | Qué es |
|---|---|
| `ausente` | La clave no está en el objeto (`?` de jsonb). |
| `nula` | Está y vale `null`. |
| `otro_tipo` | Es número, booleano, objeto o lista. |
| `vacia` | Es el texto `''`. |
| `mal_formada` | Es texto que no tiene la forma `AAAA-MM-DD` con cifras `0-9`. |
| `imposible` | Tiene la forma, pero el día no existe: mes fuera de 1–12, día que el mes no tiene, 29 de febrero en un año no bisiesto, o año 0000–0099 (*). |
| `valida` | Tiene la forma y el día existe. |

(*) `fechaValida` de `src/lib/helpers.js` reconstruye la fecha con `new Date(a, m-1, d)`, y JavaScript lee los años
0–99 como 1900–1999. Por eso la aplicación da «0050-01-01» por imposible, y el SQL lo repite.

**Cómo se decide si el día existe sin riesgo de error:** solo se pasan a número trozos que ya se sabe que son cuatro o dos
cifras, y el número de días de cada mes se calcula con la regla gregoriana. No se usan `::date` ni `make_date`, que fallarían con
«2026-13-40».

| Sección | Qué detecta |
|---|---|
| **0 · esquema de app_data** | Las columnas y tipos reales de `public.app_data` **en el proyecto donde se ejecuta**, leídos de `information_schema`. Así se comprueba allí mismo, sin dar por hecho que producción coincide con el repositorio. |
| **1 · filas horarioTop** | Si el UUID indicado tiene forma válida (sin mostrarlo), cuántas filas `horarioTop` se han leído (0 o 1) y, de esa fila, la fecha del último guardado, si `horarios` y `excepciones` son listas y cuántos elementos tienen. |
| **2 · no legible** | Partes que no se pueden leer: `horarios` o `excepciones` que existen pero no son una lista, y elementos que no son un objeto. Solo se muestran su posición y su tipo JSON, nunca su contenido. |
| **3 · fechas de horarios** | **Todas** las fechas de inicio y fin, también las correctas, con su clase, el veredicto y lo que hace la aplicación con ella. Aquí está **R-3**: las clases `mal_formada`, `otro_tipo` y `nula`. |
| **4 · rango invertido** | Horarios con inicio y fin **válidos** pero con el fin antes del inicio. |
| **5 · excepciones: resumen** | Cuántas excepciones hay de cada clase. |
| **6 · excepciones no válidas** | Detalle de cada excepción cuya fecha no es válida según **P12**, con su posición y su tipo, si es uno de los cuatro conocidos. Aquí está **R-1**. |
| **7 · R-2: fechas imposibles** | Horarios con una fecha `imposible`. Es la condición previa de **R-2**: `fechaParaFormulario`, en `gestionHorarios.js`, la muestra vacía en «Cambiar nombre y fechas». |

---

## 3. Qué significan los resultados

**Columnas:** `orden · seccion · elemento · campo · tipo_json · valor_guardado · clase · veredicto · efecto_en_la_app ·
posicion`. Ya no hay columna `cuenta`. En `valor_guardado`, una fecha sale tal cual solo si tiene la forma `AAAA-MM-DD`;
si no, sale `(ausente)`, `(null)`, `(vacía)`, `(texto de N caracteres)` o `(<tipo JSON>)`. Dónde sale la fecha y dónde
la descripción depende solo de su clase, así que el diagnóstico no pierde nada.

### 3.1 Fechas de inicio y fin de un horario (`desde` / `hasta`)

| Clase | Veredicto | Qué hace la aplicación hoy |
|---|---|---|
| `valida` | correcta | Se usa tal cual. |
| `ausente`, `vacia` | **sin fecha (normal)** | Sin límite por ese lado. Es lo esperado: un horario sin fechas está siempre vigente. |
| `nula` | no válida | Se lee como sin límite; al guardar queda `''`. La aplicación nunca escribe `null` aquí. |
| `mal_formada`, `otro_tipo` (no lista) | no válida | **R-3:** se lee como sin límite y al guardar el valor original se pierde. |
| `otro_tipo` (lista) | no válida | **Revisar a mano.** La aplicación conserva la lista, comprobado: `["2026-01-01"]` pasa el filtro de forma, y luego se compara de manera imprevisible. |
| `imposible` | no válida | Se conserva y se compara como texto («2026-13-40» funciona como si fuera fin de 2026). **R-2** si se edita el nombre. |

### 3.2 Fecha de una excepción (`fecha`, P12)

| Clase | Veredicto | Qué hace la aplicación hoy |
|---|---|---|
| `valida` | correcta | Se aplica ese día. |
| `ausente`, `nula`, `vacia`, `mal_formada`, `otro_tipo` (no lista) | no válida | **R-1 / P12:** al cargar pasa a la fecha de hoy y se aplica hoy. Con el siguiente guardado queda guardada con ese día. |
| `otro_tipo` (lista) | no válida | Revisar a mano: se conserva como lista y no coincide con ningún día. |
| `imposible` | no válida | Se conserva y no se aplica nunca. |

En una excepción, una fecha vacía o ausente **no** es normal: `docs/19` §2.7 y §12.4 la mandan a la cuarentena.

### 3.3 Lecturas rápidas

- **Primero, la sección 1:** «UUID indicado» tiene que decir `forma_valida` y «total de filas», `1`. Si dice
  `sin_sustituir_o_mal_formado`, o 0 filas, el resto de secciones no tiene datos y no dice nada de tus horarios.
- **Todo correcto:**
  - la sección 1 dice «UUID indicado: forma_valida», «total de filas: 1» y que `horarios` y `excepciones` son listas;
  - la 3 solo tiene `correcta` o `sin fecha (normal)`;
  - la 5 solo tiene la clase `valida`;
  - las secciones 2, 4, 6 y 7 no aparecen.
- **R-3 en la cuenta real:** alguna fila de la sección 3 con veredicto `no válida` y clase `mal_formada`, `otro_tipo` o `nula`.
- **R-1 en la cuenta real:** alguna fila en la sección 6 cuyo efecto dice «pasa a la fecha de hoy». **Importante:** si una
  excepción ya se mudó a hoy y se guardó, ahora tiene una fecha **válida**, la de aquel día, y esta consulta ya no puede
  distinguirla. El SQL ve lo que hay guardado, no lo que hubo.
- **R-2 posible:** cualquier fila en la sección 7.

---

## 4. Cómo ejecutarla a mano (desde el iPhone)

1. Abrir este archivo SQL en GitHub, en la rama `claude/horarios-fase3-compacto`, si se llega a subir. Si no, abrirlo
   desde la sesión. Copiar **todo** el texto.
2. Entrar en **supabase.com → Dashboard** y abrir el **proyecto de producción** (ver §5, antes de ejecutar).
3. Menú izquierdo → **SQL Editor** → **New query**.
4. Pegar el texto entero. **Sustituir `SUSTITUIR_POR_TU_UUID` por tu UUID** (§0.3), dejando las comillas. Pulsar **Run** una sola vez. Es **una única instrucción** `WITH … SELECT`, así que el editor
   enseña un solo resultado, con todas las secciones ordenadas.
5. Si el editor tiene un selector de límite de filas, ponerlo alto: con muchas excepciones no válidas, la sección 6
   puede ser larga.
6. Si aparece un aviso de «operación destructiva», **no** continuar y avisarme: esta consulta no debería provocarlo.
7. Para enviarme el resultado basta con una captura **solo de la tabla de resultados** o con copiar sus filas. No
   lleva el UUID ni ningún texto guardado: solo posiciones, tipos, estados con palabras fijas y las fechas que tienen
   forma `AAAA-MM-DD`. **No incluyas el panel
   del texto de la consulta**, que sí lleva tu UUID.

**Notas:**

- El SQL Editor de Supabase entra con un rol de administración que **no pasa por RLS**: podría ver las filas de todas
  las cuentas del proyecto. Por eso la consulta **no se fía de RLS** y filtra por el UUID en la propia lectura (§0).
- Una consulta `SELECT` no dispara los disparadores de `app_data` (rescate, regla de revisión, versiones antiguas), que
  solo actúan al insertar, actualizar o borrar.

---

## 5. Cómo comprobar que el proyecto es el correcto

**No se da por hecho que pruebas y producción tengan el mismo esquema.** Hay al menos dos proyectos: el de producción y el
Supabase independiente de pruebas de E2-0. Cómo asegurarse de estar en el de producción:

1. **Antes de ejecutar, comparar la referencia del proyecto:**
   - En Vercel → proyecto JosStyle → Settings → Environment Variables → **`VITE_SUPABASE_URL`** del entorno
     **Production**. Tiene la forma `https://<referencia>.supabase.co`.
   - En Supabase → el proyecto abierto → Project Settings → General: su **Reference ID** debe ser esa misma `<referencia>`.
   - Basta con leer las dos: no hay que cambiar nada en ninguno de los dos sitios.
2. **Después, en el resultado:**
   - **Sección 0:** deben salir cuatro columnas, `user_id uuid`, `key text`, `value jsonb` y `updated_at timestamp with
     time zone`. Si no sale nada, ese proyecto no tiene la tabla. Si `value` no es `jsonb`, la consulta habrá dado error
     antes (ver §6).
   - **Sección 1:** «UUID indicado: forma_valida», «total de filas: 1» y un `updated_at` reciente, del último día en que
     se usó Horario en el iPhone. Con el UUID bien copiado, **0 filas** o una fecha que no cuadra indican, casi seguro,
     el proyecto de pruebas o uno vacío. Cada proyecto de Supabase tiene sus propias cuentas: el UUID hay que copiarlo
     en **el mismo** proyecto donde se ejecuta.
   - **Sección 1:** el número de horarios y de excepciones tiene que parecerse a lo que se ve en la aplicación.

---

## 6. Limitaciones

1. **Sin ejecutar.** Se ha verificado así:
   - **Analizador real de PostgreSQL:** el texto pasa por `libpg_query`, vía `pglast` 8.9, en un entorno aislado. Es **una
     sola instrucción `SelectStmt`**. Solo lee `public.app_data` e `information_schema.columns`. Las únicas funciones
     son de PostgreSQL (`btrim`, `count`, `jsonb_array_elements`, `jsonb_array_length`, `jsonb_typeof`, `length`, `substr`,
     `to_char`). Ya no se usa `left`. No hay nodos de escritura, DDL, `DO`, `EXECUTE`, `CALL`, `SET`, `COPY`, `INTO` ni `FOR UPDATE`.
   - **Privacidad, sobre el árbol de la consulta** (38 comprobaciones, 0 fallos). Del filtro:
     - `public.app_data` se lee en un único sitio, la CTE `fila`;
     - su `WHERE` es un `AND` con `user_id = (subconsulta de parametro)` y `key = 'horarioTop'`, sin `OR` ni `NOT`;
     - en `fila` no hay ninguna función ni operador JSON: solo el `=` del filtro;
     - `parametro` no lee ninguna tabla;
     - cada una de las otras siete CTE, y el `SELECT` final, lee solo CTE o el catálogo;
     - `user_id` aparece una sola vez en toda la consulta: en el filtro;
     - ninguna columna de salida lleva la cuenta;
     - el marcador está una sola vez en el código;
     - no se usa `auth.uid()`, `current_setting` ni nada que dependa del rol.

     De los resultados (segunda revisión):
     - no queda ningún `left(...)`;
     - las únicas conversiones a texto son de literales, del recuento y del catálogo;
     - solo hay dos extracciones de texto de JSON: la fecha, que solo se muestra con forma `AAAA-MM-DD` (si no, su
       longitud), y el tipo de excepción, que solo sale si es uno de los cuatro conocidos;
     - `activo` y `archivado` solo producen `true`, `false`, `ausente` u `otro_tipo:<tipo>`;
     - en el `SELECT` final, el JSON de la fila, de cada horario y de cada excepción solo se usa para su tipo JSON, su
       longitud de lista o si una clave está;
     - una réplica de lo que sale, con 10 valores trampa (un nombre con ubicación, su principio, una fecha seguida de
       texto, un objeto, una lista, un número, un booleano, `null`, un texto vacío y un tipo seguido de texto), no deja
       salir nada del texto guardado.
   - **El filtro UUID y la clasificación no han cambiado:** comparados con la versión anterior, los bloques `parametro` y
     `fila`, y el `CASE` que clasifica y el que da el veredicto y el efecto, son idénticos.
   - **Guardián del UUID:** su expresión, réplica exacta de `btrim` + `~*`, se ha probado con 16 casos: el marcador, un
     texto vacío, UUID válidos en minúsculas y mayúsculas y con espacios, sin guiones, entre llaves, con un carácter de
     más o de menos, con una letra no hexadecimal, con `_`, con un salto de línea, `%` y `.*`. Solo los UUID canónicos
     pasan.
   - **Réplica de la clasificación:** el `CASE` que clasifica y el que atribuye el efecto se replicaron en JavaScript y se
     compararon con `clasificarFechaGuardada`, `normalizarHorarioObj` y `normalizarExcepcion` reales, sobre **7432
     valores**, con **0 discrepancias**. Los valores incluyen:
     - todos los meses 00–13 y días 00–32 de 16 años (0000, 0099, 0100, 1900, 2000, 2024, 2100, 2400…);
     - cifras árabes y de ancho completo;
     - espacios, saltos de línea, horas añadidas, otros separadores;
     - números, booleanos, objetos y listas.
   - **Lo que eso no garantiza:**
     - que el comportamiento de PostgreSQL al ejecutarla sea idéntico, por ejemplo en la versión concreta del servidor
       de Supabase o en cómo trata `[0-9]` en sus expresiones regulares (se ha escrito así para no depender de `\d`);
     - que el esquema de producción sea el del repositorio. Eso lo dice la sección 0 al ejecutarla.
2. **Si `value` no es `jsonb`** en ese proyecto, la consulta falla con «operator does not exist» y no devuelve nada. Un
   error así no cambia ningún dato.
3. **Solo mira `horarioTop`.** No revisa:
   - las copias de `horarioVersiones:*`, las copias apartadas de `horarios-protegido.sql` ni los borradores, cuya
     estructura no se ha auditado en esta tarea (si se restaurara una copia antigua, podría traer fechas así);
   - lo que haya **en memoria del iPhone sin guardar**.
4. **Lo ya mudado no se ve:** una excepción que pasó a hoy y se guardó tiene ahora una fecha válida (§3.3).
5. **Rango invertido:** solo se comprueba con las dos fechas válidas. Si una es imposible, sale en las secciones 3 y 7.
6. **Sin texto guardado en el resultado:** con una fecha mal formada no se ve cuál es el texto, solo su longitud y su
   clase. Para saber qué hay exactamente habría que mirarlo en la aplicación; esta consulta no lo enseña a propósito.
7. **El filtro no puede saber de quién es el UUID.** El SQL Editor no tiene usuario conectado (`auth.uid()` no sirve
   ahí), así que la consulta lee la cuenta **cuyo UUID se escriba**. Con tu UUID, solo la tuya; con el de otra cuenta, solo
   esa otra, nunca las dos ni todas. Quien abre el SQL Editor del proyecto ya tiene acceso de administración a todo él.
8. **Cómo lee PostgreSQL la fila:** con la clave primaria `(user_id, key)` lo normal es ir directo a esa fila. En una tabla
   pequeña el servidor puede preferir recorrerla, pero entonces el filtro es la propia condición de la lectura: las filas
   de otras cuentas se descartan en ese mismo paso, sin abrir su JSON y sin pasar a ninguna otra parte de la consulta.
   Con el UUID sin sustituir el filtro vale `null` y no se aceptan filas. No se ha medido con `EXPLAIN`, porque eso
   sería ejecutarla.
9. **Lo que no se puede probar desde aquí (R1):** Supabase real, el SQL Editor y el iPhone.

---

## 7. Confirmación

- **No se ha ejecutado** la consulta en ningún sitio: ni en producción, ni en el Supabase de pruebas, ni en el laboratorio
  local.
- **No se ha accedido** a Supabase ni a Vercel.
- **No se ha modificado** ningún dato ni ningún archivo del código de la aplicación. La revisión de privacidad solo cambia
  estos dos archivos de `docs/claude/`, y la segunda, también solo estos dos. Comprobado en las dos: ningún otro archivo
  del proyecto tiene fecha de modificación posterior al comienzo de la revisión.
- **Sin commit, push, PR, merge ni despliegue.**
- **No se ha corregido** R-1, R-2 ni R-3, y la Fase 4 no se ha empezado.
