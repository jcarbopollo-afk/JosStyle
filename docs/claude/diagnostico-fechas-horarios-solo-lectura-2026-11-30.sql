-- ============================================================================================================
-- JosStyle · Diagnóstico de fechas de Horarios — SOLO LECTURA (2026-11-30, revisión de privacidad)
-- ============================================================================================================
-- Qué mira: la fila `horarioTop` de UNA sola cuenta en `public.app_data` (`supabase/schema.sql`, `value jsonb`):
--   · `value -> 'horarios'[*] -> 'desde' / 'hasta'`   (R-3 y R-2; `normalizarHorarioObj` de `src/lib/horario.js`)
--   · `value -> 'excepciones'[*] -> 'fecha'`          (R-1 = P12; `normalizarExcepcion` de `src/lib/horario.js`)
--
-- ⚠️ ANTES DE PULSAR «Run»: sustituye el marcador SUSTITUIR_POR_TU_UUID (está UNA sola vez en el código, en el
--    bloque `parametro`, marcado con ⚠️) por el UUID de tu cuenta, dejando las comillas simples.
--    · El SQL Editor de Supabase entra con permisos de administración y NO pasa por RLS: por eso la consulta no se
--      fía de RLS y lee solo la fila de ese UUID, en la primera consulta sobre `public.app_data`, antes de abrir
--      ningún JSON.
--    · Si el marcador sigue sin sustituir o el UUID está mal escrito, no se lee ninguna fila de `app_data`: el
--      resultado solo trae el esquema y una línea que lo avisa. El filtro no tiene alternativa ni se puede saltar.
--    · El UUID no aparece en el resultado (ni entero ni en parte).
--    · El resultado no enseña texto guardado: solo tipos JSON, posiciones, presencia/ausencia, clasificaciones con
--      palabras fijas y, cuando una fecha tiene la forma AAAA-MM-DD, esa fecha.
--
-- Es UNA sola instrucción `WITH … SELECT`: no escribe, no crea, no borra, no llama a ninguna función propia ni
-- a ninguna RPC, no usa SQL dinámico y no convierte ningún valor a fecha (ni `::date` ni `make_date`): un valor
-- imposible como «2026-13-40» no puede hacer fallar la consulta.
--
-- Cómo leer el resultado y cómo ejecutarla: `diagnostico-fechas-horarios-solo-lectura-2026-11-30.md`.
-- ============================================================================================================

with
-- El UUID de la cuenta. Solo se acepta con la forma canónica 8-4-4-4-12 en hexadecimal (se quitan los espacios
-- de los extremos). Cualquier otra cosa —el marcador sin sustituir incluido— da `null`, y `user_id = null` no
-- coincide con ninguna fila. La conversión a `uuid` solo se hace después de comprobar la forma, así que no falla.
parametro as (
  select case
           when btrim(p.texto) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
             then btrim(p.texto)::uuid
         end as uuid
  from (values ('SUSTITUIR_POR_TU_UUID'::text)) as p(texto)   -- ⚠️ aquí va tu UUID, entre las comillas
),

-- La fila del horario de ESA cuenta y de ninguna otra: el filtro por `user_id` y `key` está en la misma lectura de
-- `public.app_data`, que es la única de la consulta. Todo lo demás parte de aquí. Como la clave primaria es
-- (user_id, key), hay como mucho una fila.
fila as (
  select a.updated_at,
         a.value as v
  from public.app_data a
  where a.user_id = (select p.uuid from parametro p)
    and a.key = 'horarioTop'
),

-- Cada horario guardado, con su posición (empieza en 1). Si `horarios` no es una lista, no se expande nada
-- (se cuenta aparte en la sección 2) y `jsonb_array_elements` nunca recibe algo que no sea una lista.
horarios as (
  select e.h, e.n
  from fila f
  cross join lateral jsonb_array_elements(
    case when jsonb_typeof(f.v -> 'horarios') = 'array' then f.v -> 'horarios' else '[]'::jsonb end
  ) with ordinality as e(h, n)
),

-- Cada cambio de un día (excepción) guardado, con su posición (empieza en 1).
excepciones as (
  select e.x, e.n
  from fila f
  cross join lateral jsonb_array_elements(
    case when jsonb_typeof(f.v -> 'excepciones') = 'array' then f.v -> 'excepciones' else '[]'::jsonb end
  ) with ordinality as e(x, n)
),

-- Todas las fechas que se revisan, en una sola lista: dos por horario y una por excepción.
-- `existe` distingue «no está la clave» (ausente) de «está y vale null» (nula).
fechas as (
  select 'horario'::text as origen, h.n, c.campo,
         (h.h ? c.campo) as existe,
         h.h -> c.campo as j,
         -- Estado del horario: solo palabras fijas (true/false/ausente/otro tipo), nunca el valor guardado.
         case when not (h.h ? 'activo') then 'ausente'
              when jsonb_typeof(h.h -> 'activo') = 'boolean'
                then case when h.h -> 'activo' = 'true'::jsonb then 'true' else 'false' end
              else 'otro_tipo:' || jsonb_typeof(h.h -> 'activo')
         end as activo,
         case when not (h.h ? 'archivado') then 'ausente'
              when jsonb_typeof(h.h -> 'archivado') = 'boolean'
                then case when h.h -> 'archivado' = 'true'::jsonb then 'true' else 'false' end
              else 'otro_tipo:' || jsonb_typeof(h.h -> 'archivado')
         end as archivado,
         null::text as tipo_exc
  from horarios h
  cross join (values ('desde'), ('hasta')) as c(campo)
  where jsonb_typeof(h.h) = 'object'
  union all
  select 'excepcion'::text, x.n, 'fecha'::text,
         (x.x ? 'fecha'),
         x.x -> 'fecha',
         null::text, null::text,
         -- Tipo de la excepción: solo uno de los cuatro nombres que conoce la aplicación (`TIPOS_EXCEPCION`
         -- de `src/lib/horario.js`) o una palabra fija; nunca un texto guardado que no sea uno de esos cuatro.
         case when not (x.x ? 'tipo') then 'ausente'
              when jsonb_typeof(x.x -> 'tipo') = 'string'
               and x.x -> 'tipo' in ('"cancelado"'::jsonb, '"modificado"'::jsonb, '"anadido"'::jsonb, '"dia_libre"'::jsonb)
                then x.x ->> 'tipo'
              when jsonb_typeof(x.x -> 'tipo') = 'string' then 'desconocido'
              else 'otro_tipo:' || jsonb_typeof(x.x -> 'tipo')
         end
  from excepciones x
  where jsonb_typeof(x.x) = 'object'
),

partes as (
  select f.*,
         jsonb_typeof(f.j) as tipo_json,
         case when jsonb_typeof(f.j) = 'string' then f.j #>> '{}' end as s
  from fechas f
),

-- La misma clasificación que `clasificarFechaGuardada` de `src/lib/diagnosticoHorario.js`:
--   ausente · nula · otro_tipo · vacia · mal_formada · imposible · valida
-- «valida» repite `fechaValida` de `src/lib/helpers.js`: mes 1–12, día que existe en ese mes (bisiestos
-- gregorianos) y año desde 0100 (la aplicación lee los años 0000–0099 como 1900–1999 y los da por imposibles).
-- Solo se convierten a número trozos que ya se sabe que son 4 o 2 cifras ASCII: no puede fallar.
clasificadas as (
  select p.*,
    case
      when not p.existe then 'ausente'
      when p.tipo_json = 'null' then 'nula'
      when p.tipo_json <> 'string' then 'otro_tipo'
      when p.s = '' then 'vacia'
      when p.s !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then 'mal_formada'
      when substr(p.s, 1, 4)::int >= 100
       and substr(p.s, 6, 2)::int between 1 and 12
       and substr(p.s, 9, 2)::int between 1 and (
             case
               when substr(p.s, 6, 2)::int in (4, 6, 9, 11) then 30
               when substr(p.s, 6, 2)::int = 2 then
                 case when (substr(p.s, 1, 4)::int % 4 = 0 and substr(p.s, 1, 4)::int % 100 <> 0)
                             or substr(p.s, 1, 4)::int % 400 = 0
                      then 29 else 28 end
               else 31
             end)
        then 'valida'
      else 'imposible'
    end as clase
  from partes p
),

-- Qué hace la aplicación con cada clase (lo que se ha leído en el código, no una corrección).
explicadas as (
  select c.*,
    case
      when c.clase = 'valida' then 'correcta'
      when c.origen = 'horario' and c.clase in ('ausente', 'vacia') then 'sin fecha (normal)'
      else 'no válida'
    end as veredicto,
    case c.origen
      when 'horario' then
        case c.clase
          when 'valida'      then 'Se usa tal cual.'
          when 'ausente'     then 'Sin límite por ese lado (normal).'
          when 'vacia'       then 'Sin límite por ese lado (normal).'
          when 'nula'        then 'Se lee como sin límite; al guardar queda vacía.'
          when 'otro_tipo'   then case when c.tipo_json = 'array' then 'Revisar a mano: la aplicación puede leerla de forma imprevisible.'
                                       else 'Se lee como sin límite; al guardar el valor se pierde (R-3).' end
          when 'mal_formada' then 'Se lee como sin límite; al guardar el valor se pierde (R-3).'
          when 'imposible'   then 'Se conserva y se compara como texto; «Cambiar nombre y fechas» la muestra vacía (R-2).'
        end
      else
        case c.clase
          when 'valida'      then 'Se aplica ese día.'
          when 'imposible'   then 'Se conserva y no se aplica nunca (P12).'
          when 'otro_tipo'   then case when c.tipo_json = 'array' then 'Revisar a mano: la aplicación puede leerla de forma imprevisible.'
                                       else 'Al cargar pasa a la fecha de hoy y se aplica hoy (R-1, P12).' end
          else                    'Al cargar pasa a la fecha de hoy y se aplica hoy (R-1, P12).'
        end
    end as efecto
  from clasificadas c
),

-- Lo que se enseña del valor guardado. Solo sale tal cual cuando es una fecha con la forma AAAA-MM-DD
-- (clases `valida` e `imposible`: diez caracteres, cifras y guiones, sin texto libre). En los demás casos sale una
-- descripción fija o la longitud, nunca el texto guardado, ni siquiera recortado.
mostradas as (
  select e.*,
    case when not e.existe then '(ausente)'
         when e.clase in ('valida', 'imposible') then e.s
         when e.clase = 'nula' then '(null)'
         when e.clase = 'vacia' then '(vacía)'
         when e.tipo_json = 'string' then '(texto de ' || length(e.s) || ' caracteres)'
         else '(' || e.tipo_json || ')'
    end as valor
  from explicadas e
)

-- ── 0 · Esquema real de la tabla en ESTE proyecto (no se supone que pruebas y producción coincidan) ──────────
-- Solo nombres y tipos de columnas: ningún dato de ninguna cuenta.
select 0 as orden, '0 · esquema de app_data'::text as seccion, null::text as elemento,
       col.column_name::text as campo, col.data_type::text as tipo_json, null::text as valor_guardado,
       ('nulos: ' || col.is_nullable)::text as clase, null::text as veredicto, null::text as efecto_en_la_app,
       col.ordinal_position::bigint as posicion
from information_schema.columns col
where col.table_schema = 'public' and col.table_name = 'app_data'

union all
-- ── 1 · Comprobación: si el UUID tiene forma válida (sin mostrarlo) y cuántas filas `horarioTop` se han leído ─
select 1, '1 · filas horarioTop', 'UUID indicado', null, null, null,
       case when p.uuid is null then 'sin_sustituir_o_mal_formado' else 'forma_valida' end, null,
       case when p.uuid is null
            then 'No se ha leído ninguna fila de app_data: sustituye el marcador por tu UUID (8-4-4-4-12).'
            else 'Se ha leído solo la fila de ese UUID.' end,
       -1
from parametro p

union all
select 1, '1 · filas horarioTop', 'total de filas', null, null, count(*)::text, null, null,
       'Debe ser 1 con tu UUID en el proyecto de producción. 0 = UUID que no es de este proyecto, o proyecto equivocado.', 0
from fila

union all
select 1, '1 · filas horarioTop', 'fila', 'updated_at', jsonb_typeof(f.v),
       to_char(f.updated_at, 'YYYY-MM-DD HH24:MI'), null, null,
       'horarios: ' || coalesce(jsonb_typeof(f.v -> 'horarios'), 'no está')
         || case when jsonb_typeof(f.v -> 'horarios') = 'array' then ' de ' || jsonb_array_length(f.v -> 'horarios') else '' end
         || ' · excepciones: ' || coalesce(jsonb_typeof(f.v -> 'excepciones'), 'no está')
         || case when jsonb_typeof(f.v -> 'excepciones') = 'array' then ' de ' || jsonb_array_length(f.v -> 'excepciones') else '' end,
       1
from fila f

union all
-- ── 2 · Partes que no se pueden leer (la lista entera o un elemento que no es un objeto). Solo su tipo JSON y
--     su posición: nunca su contenido.
select 2, '2 · no legible', 'lista', l.lista, jsonb_typeof(f.v -> l.lista),
       null, 'no_es_lista', 'no válida',
       'La aplicación la lee como lista vacía; al guardar, lo que había se pierde.', 0
from fila f
cross join (values ('horarios'), ('excepciones')) as l(lista)
where jsonb_typeof(f.v) = 'object' and (f.v ? l.lista) and jsonb_typeof(f.v -> l.lista) <> 'array'

union all
select 2, '2 · no legible', 'horario ' || h.n, null, jsonb_typeof(h.h), null,
       'no_es_objeto', 'no válida', 'Al cargar se convierte en un horario vacío nuevo.', h.n
from horarios h
where jsonb_typeof(h.h) <> 'object'

union all
select 2, '2 · no legible', 'excepcion ' || x.n, null, jsonb_typeof(x.x), null,
       'no_es_objeto', 'no válida', 'Al cargar se convierte en un cambio con la fecha de hoy (R-1, P12).', x.n
from excepciones x
where jsonb_typeof(x.x) <> 'object'

union all
-- ── 3 · Fechas de inicio y fin de cada horario (todas, también las correctas) ─────────────────────────────
select 3, '3 · fechas de horarios',
       'horario ' || m.n || ' (activo: ' || m.activo || ', archivado: ' || m.archivado || ')',
       m.campo, coalesce(m.tipo_json, '—'), m.valor, m.clase, m.veredicto, m.efecto, m.n
from mostradas m
where m.origen = 'horario'

union all
-- ── 4 · Rango invertido: inicio y fin válidos, pero el fin es anterior al inicio ──────────────────────────
-- Con dos fechas válidas AAAA-MM-DD (año de 4 cifras), comparar el texto carácter a carácter (collate "C") es
-- comparar las fechas, sea cual sea la configuración de idioma de la base de datos.
select 4, '4 · rango invertido', 'horario ' || d.n, 'desde > hasta', 'string',
       d.valor || ' > ' || h.valor, 'rango_invertido', 'no válida',
       'Ningún día cae dentro: el horario no resuelve nunca.', d.n
from mostradas d
join mostradas h on h.origen = 'horario' and h.n = d.n and h.campo = 'hasta'
where d.origen = 'horario' and d.campo = 'desde'
  and d.clase = 'valida' and h.clase = 'valida' and (h.s collate "C") < (d.s collate "C")

union all
-- ── 5 · Resumen de las fechas de las excepciones por clase ────────────────────────────────────────────────
select 5, '5 · excepciones: resumen', count(*)::text || ' excepciones', 'fecha', null, null,
       m.clase, m.veredicto, m.efecto, 0
from mostradas m
where m.origen = 'excepcion'
group by m.clase, m.veredicto, m.efecto

union all
-- ── 6 · Detalle de cada excepción con fecha no válida (P12). Solo posición, tipo conocido y clase: ni motivo ni título
select 6, '6 · excepciones no válidas',
       'excepcion ' || m.n || ' (tipo: ' || m.tipo_exc || ')',
       m.campo, coalesce(m.tipo_json, '—'), m.valor, m.clase, m.veredicto, m.efecto, m.n
from mostradas m
where m.origen = 'excepcion' and m.clase <> 'valida'

union all
-- ── 7 · Para valorar R-2: horarios con una fecha que tiene forma pero no existe ───────────────────────────
select 7, '7 · R-2: fechas imposibles',
       'horario ' || m.n || ' (activo: ' || m.activo || ', archivado: ' || m.archivado || ')',
       m.campo, m.tipo_json, m.valor, m.clase, m.veredicto,
       'Si se guarda «Cambiar nombre y fechas» sin volver a escribirla, el horario se queda sin ese límite.', m.n
from mostradas m
where m.origen = 'horario' and m.clase = 'imposible'

order by orden, posicion, campo;
