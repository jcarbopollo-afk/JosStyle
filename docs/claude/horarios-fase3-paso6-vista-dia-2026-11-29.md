# Horarios · Fase 3 · Paso 6 — La vista Día (2026-11-29)

> Encargo de Josué del 2026-11-29: «Fase 3, paso 6: implementación de la vista Día». Rama `claude/horarios-fase3-compacto`.
> **Sin commit, push, PR, merge ni despliegue.** Sin SQL. Sin tocar Supabase, Vercel, producción, `main` ni otras ramas.
> Sin dependencias nuevas. El paso 7 no se ha empezado.

---

## 1. Auditoría: lo que ya existía

Leídos `docs/17`, `docs/19`, `docs/20` (cabecera con C-91 y C-92, §2, §3, §5, §12, §15.1), C-91 y C-92 en `docs/03`, y los
informes de los pasos 0 a 5.

**Orden de los pasos.** El orden del paso 0-bis ponía la Agenda Día como paso 8 (después de las versiones). El encargo de hoy la
pide como paso 6; manda el encargo. Las versiones (6 y 7 del paso 0-bis) siguen sin empezar.

**La vista Día de antes** (`HorarioView.jsx`, `vista === 'dia'`):
- Era una lista: la hora de inicio, el nombre y «cambiado» si había una excepción. Usaba `vistaDia`, que es `resolverDia` sin
  `horarioId`, así que **ya era la agenda conjunta** de todos los horarios que cuentan ese día.
- Tenía ‹ › pequeños (`p-1.5`, menos de 44 px), una fecha corta («Lunes 30 nov») sin «Hoy» ni «Mañana», «Nada este día.» para
  un día vacío, y abría `PanelBloque` al tocar una clase.
- Le faltaba casi todo `docs/20` §5: la línea de tiempo proporcional, los huecos resumidos, la línea de ahora, la chapa, las
  coincidencias, «Cambiado este día», «No hay este día», «Día libre», «Sin hora», «Ahora / Después» y «Hoy» solo fuera de hoy.
- El botón «Hoy» de la fila de vistas estaba siempre: en Día y mirando hoy no hacía nada (§2.2).

**El motor y lo que ya funcionaba** (comprobado en el código y con sus pruebas):

| Pieza | Dónde | Qué hace |
|---|---|---|
| `resolverDia` | `src/lib/horario.js` | Los horarios vigentes (`horarioVigente`: activo, no archivado y dentro de `desde`–`hasta`), sus columnas visibles de ese día, semanas alternas, días libres, cancelaciones, cambios y lo añadido |
| `horariosQueCuentan` | `src/lib/estadosHorario.js` (paso 1) | Exactamente el filtro de `resolverDia` |
| `seSolapan`, `conflictosDelDia` | `src/lib/horario.js` | Coincidir es compartir un minuto; tocarse no es coincidir (la misma regla del paso 2) |
| `ahoraMismo`, `siguiente` | `src/lib/hoy.js` | «Ahora» y «Después» de la vista Hoy |
| `tituloDelDia` | `src/lib/agendaDia.js` | «Lunes, 30 de noviembre» y la etiqueta Hoy / Mañana / Ayer (la del Calendario) |
| `CambiarFecha` | `src/components/quickAdd.jsx` | La hoja con el selector de fecha del sistema |
| `CambioDeContenido` | `src/components/motion.jsx` | El fundido del contenido al cambiar (MS F2) |
| `PanelBloque` | `HorarioView.jsx` | El detalle de una clase |

**Estados de los horarios en la agenda** (comprobado): los activos y vigentes salen; los desactivados, los archivados (aunque
digan `activo`) y los que todavía no han empezado o ya han terminado, no. Un horario guardado sin `activo` cuenta como activo.

**Lo que el modelo no permite:** una actividad que cruce la medianoche. `duracionMinutos` da 0 si el fin no es posterior al
inicio, y `seSolapan` no la cuenta como coincidencia.

**Una diferencia que ya existía:** Inicio y la vista Hoy (`agendaCompleta`) esconden las actividades apagadas «para hoy»
(`visibleEn(act, 'hoy')`). Horario (Semana, Día y Agenda) enseña todo lo que da `resolverDia`. No se cambia (§4).

## 2. Partes reutilizadas

- `resolverDia`, sin tocarlo: es la única fuente de las actividades del día. También para lo cancelado: se resuelve el mismo día
  sin las cancelaciones de esa fecha, así que una cancelación de algo que tampoco habría ocurrido no aparece.
- `horariosQueCuentan` (cuándo sale la chapa), `seSolapan` (coincidencias), `ahoraMismo` y `siguiente` (Ahora / Después),
  `tituloDelDia` (la cabecera), `CambiarFecha` (elegir otra fecha), `CambioDeContenido` (al cambiar de día), `PanelBloque` (el
  detalle) y el aspecto de `BloqueCelda` (fondo teñido, borde izquierdo del color y texto del tema).
- El área táctil `toque-44` y los tokens de `COLORS`: ni un color suelto.

## 3. Cambios realizados

**`src/lib/lineaDeTiempoDia.js` (nuevo, puro).** `lineaDeTiempoDelDia(estado, fecha, { asignaturas, hoy, ahora })` compone la
vista Día desde `resolverDia` y no guarda nada:
- Cada actividad con su sitio: 64 px por hora, alto mínimo 16 px; las que coinciden se reparten el ancho en carriles.
- Los tramos: más de 90 minutos libres se resumen en «libre hasta …»; 90 o menos se dibujan en proporción.
- `coincide` y la lista de coincidencias, calculadas con `seSolapan`.
- La chapa, solo si cuentan más de un horario ese día, con iniciales que no se repiten entre los horarios de ese día
  («Conservatorio MH6» y «Curso MH6» serían los dos «CM»: pasan a «CO» y «CU»).
- La etiqueta accesible («Matemáticas, de 08:00 a 09:00, horario Instituto, coincide con otra actividad»).
- «Sin hora», «No hay este día», «Día libre · …», «Ahora» y «Después» (solo hoy), la línea de ahora (solo hoy) y `vacio`.
- Con una fecha que no existe devuelve `null`: no se inventa nada.

**`src/views/HorarioView.jsx`.**
- `VistaDiaHorario` y `TarjetaActividadDia` sustituyen a la lista de antes en `vista === 'dia'`.
- Cabecera: ‹ › de 44 px, «Hoy · Lunes, 30 de noviembre» o «Mañana · …», la fecha se toca para elegir otro día y «Hoy» solo
  fuera de hoy.
- El botón «Hoy» de la fila de vistas ya no se pinta en Día; en Semana, Agenda y Hoy sigue igual.
- La hora de ahora se lee en cada pintado (el `minuto` de siempre repinta cada minuto).
- Ya no importa `vistaDia`, que sigue existiendo en `horarioEditor.js` con sus pruebas.

**Pruebas y documentación.**
- `scripts/test-vista-dia-horario.jsx` (nuevo, 92 comprobaciones) y su línea en `scripts/verificar.sh`.
- La sección «Horarios F3 · paso 6» (MH6, 36 comprobaciones) en `scripts/test-app-real.mjs`.
- La nota C-92 · paso 6 al final de `docs/03`. Las 2073 líneas anteriores no cambian.

**Lo que no se ha tocado:**
- `resolverDia` y el resto del motor, el modelo de datos y el escritor protegido.
- Activar, desactivar, archivar, recuperar, duplicar y crear (pasos 4 y 5), y las diferencias pendientes de «Duplicar» y de
  crear desde Horario.
- La vista Hoy, la Semana, la Agenda, Inicio y el Calendario.

## 4. Diferencias con el diseño y por qué

Anotadas en `docs/03` (C-92 · paso 6).

| `docs/20` | Lo hecho | Por qué |
|---|---|---|
| §5.5 «Añadir solo este día», «Añadir al horario…», marcar y quitar un día libre | No se pinta. El día libre se ve («Día libre · Instituto»), pero no se quita desde aquí | Sin clasificar en B2 (C-91): ni controles que no estén decididos ni decorativos (regla 8) |
| §2.2 y §5.4 `⋯` de la cabecera (exportar, vista, plan, avisos, informe) y `▸ Para hoy` | No hay `⋯`. Plan, avisos, informe, mochila y tablón siguen en la vista **Hoy** | Exportar es de la Fase 4 y `⋯ → Vista` está fuera de la Fase 3 (C-92). Moverlos y quitar lo duplicado es del cierre de lo construido. «Hoy» sigue siendo la fecha actual |
| §3 deslizar para cambiar de día | Solo ‹ › y tocar la fecha | El gesto es un atajo y los botones, la forma principal. Una zona de gesto nueva amplía el mapa del Motion System (sellado) |
| §3 entrar en Día por debajo de 1024 px | Se sigue entrando en **Hoy** | Cambiarlo cambia lo que ve al abrir Horario; no lo pide el encargo |
| §5.2 «No hay este día» dentro de la línea de tiempo | En una lista aparte, tachado | Dentro ocuparía sitio y parecería coincidir con lo que sí ocurre. No se puede deshacer desde ahí (§5.5) |
| §9.1 el detalle nuevo | El de siempre (`PanelBloque`) | Sin clasificar en B2 |
| §5.2 con letra grande, la escala crece | Escala fija de 64 px por hora; el texto que no cabe se corta con «…» y está entero en la etiqueta accesible y en el detalle | La escala exacta es una hipótesis de `docs/20` |
| §12.1 y §12.2 primer uso y sin activos | Sin cambios en la pantalla de Horario. En Día: «Nada en tu horario este día.» o, si no cuenta ningún horario, «Ningún horario activo cuenta este día.» | Lo de entrar sin horarios ya existía; el paso es la vista Día |

## 5. Pruebas y resultados reales

### 5.1 Pruebas nuevas

**`scripts/test-vista-dia-horario.jsx`: 92 ✓ y 0 ✗.** Cubre:
1. Las actividades son las de `resolverDia`, una vez cada una y en su orden.
2. Cambiar de fecha cambia lo que sale.
3. Un día vacío no dibuja la línea de tiempo.
4. Vigencia (antes de `desde`, el día de `desde`, el día de `hasta`, después de `hasta`), activos, desactivados y archivados.
5. Cruzar la medianoche y lo que no tiene hora.
6. Coherencia en un banco de 14 días y 3 horarios: las mismas actividades que `resolverDia` y las mismas coincidencias que
   `conflictosDelDia`. «Ahora» y «Después» coinciden con los de la vista Hoy, e Inicio (`agendaCompleta`) cuenta las mismas
   clases.
7. Proporción, huecos, carriles, coincidencias, chapas (también con iniciales repetidas), cancelado, día libre y línea de ahora.
8. La cabecera y la navegación.
9. Nada escribe; no es un segundo motor; ni textos de menos de 12 px, ni colores sueltos, ni controles de lo que no está, ni
   campos nuevos.

**Chromium, sección MH6: 36 ✓.** Lanzada sola con `scripts/recorrido-parcial.mjs`: 39/39 (36 + 3 de arranque), con la hora real y con el reloj fijo de A-bis (ver §5.3). Recorre:
- Hoy: Lengua, Mates y Piano, una vez cada una; nada del desactivado, del archivado ni del curso que empieza mañana.
- La cabecera «Hoy · …» sin «Hoy» repetido; las chapas, distintas; las coincidencias; 64 px por hora; dos a la vez sin taparse.
- Mañana: entra el curso, Lengua sale tachada, la cabecera dice «Mañana · …» con «Hoy», y no hay línea de ahora.
- Ayer, «Hoy», elegir otra fecha tocándola, y tocar una actividad abre su detalle.
- 320 × 640, 390 × 844 y 1280 × 800 sin desbordarse.
- Ni un intento de escritura, el horario guardado igual, y ni un error en la consola.

También se miraron dos capturas a 390 px (hoy y mañana), que no se guardan en el repositorio.

### 5.2 Suites de Horarios y de los pasos 1 a 5 (ejecutadas una a una tras el cambio)

| Suite | ✓ | ✗ |
|---|---|---|
| `test-estados-horario` (paso 1) | 139 | 0 |
| `test-activar-horario` (paso 2) | 129 | 0 |
| `test-mis-horarios-vista.jsx` (pasos 3–5) | 94 | 0 |
| `test-gestion-horarios` (pasos 4–5) | 209 | 0 |
| `test-mis-horarios` | 52 | 0 |
| `test-horario` | 131 | 0 |
| `test-horario-top` | 45 | 0 |
| `test-horario-estructura` | 121 | 0 |
| `test-horario-editor` | 133 | 0 |
| `test-horario-datos` | 124 | 0 |
| `test-hoy` | 83 | 0 |
| `test-solapamientos-horario` | 42 | 0 |
| `test-historial-versiones` | 137 | 0 |
| `test-escritor-horario` | 168 | 0 |
| `test-horarios-entrega-a` | 509 | 0 |
| `test-horarios-solo-lectura.jsx` | 33 | 0 |
| `test-escritor-horario-vista.jsx` | 36 | 0 |
| `test-guardia-horario-vista.jsx` | 60 | 0 |
| `test-agenda-dia` (Calendario) | 50 | 0 |
| `smoke-vistas.jsx` (banco de renderizado) | 4500 | 0 |

(Las cifras cuentan las líneas con ✓, incluida la línea final de cada suite que la tiene.)

### 5.3 `bash scripts/verificar.sh` completo

**Primera pasada (16:55–18:01): exit 1, 8 de 4706 comprobaciones de Chromium fallidas, todas de MH6.** El resto estaba en
verde: las 21 suites de Motion (F20 SEALED), la nueva «Vista Día de Horario (Horarios F3 · paso 6) — 93 comprobaciones» y las
demás de Node y del banco. Los 8 fallos eran de la prueba, no de la vista, y tenían dos causas:

1. **La fecha (7 fallos).** En el recorrido completo, la sección A-bis deja fijo el reloj de la página (`page.clock`,
   miércoles 2026-11-11 a las 12:00) hasta el final. MH6 tomaba «hoy» del reloj de Node (2026-11-29), así que esperaba
   otra fecha: «empieza en hoy», «pasa a mañana», «ayer», «vuelve a hoy», el Taller de mañana, Lengua tachada y la chapa
   del Curso. La vista estaba bien: la cabecera decía «Hoy · Miércoles, 11 de noviembre» y «Mañana · …».
   **Corrección:** MH6 toma «hoy» de la página (`page.evaluate(() => new Date()…)`).
2. **Un guardado automático (1 fallo, «mirar días no escribe nada (1 intentos)»).** Reproducido en una pasada parcial con
   el mismo reloj fijo: era una operación `aviso_automatico` del motor de avisos de HT F10, que vive en `HorarioView` sea
   cual sea la vista. Apuntaba el recordatorio de Piano (10:30), que a las 12:00 había empezado hacía menos de dos horas.
   No lo escribe la vista Día y no se ha tocado.
   **Corrección:** el fixture de MH6 apaga los recordatorios y los resúmenes (`ajustesAvisos`). La comprobación de «nada se
   escribe» sigue igual de estricta: cualquier intento la hace fallar. Su mensaje ahora dice el tipo de cada intento.

Tras corregirlo, MH6 suelta da 39/39 con el reloj fijo de A-bis (la línea temporal que lo ponía ya se ha quitado) y 39/39
con la hora real.

**Segunda pasada:** **exit 0, «TODO CORRECTO» (18:05–19:10).**
- **Aprobadas:** 288 líneas ✓ y 0 ✗.
  - Chromium: «La aplicación arranca, carga lo guardado y persiste — 4706 comprobaciones», con las 36 de MH6 incluidas.
  - «Vista Día de Horario (Horarios F3 · paso 6) — 93 comprobaciones».
  - Las 21 suites de Motion, F0–F20; F20 dice SEALED.
  - Las de Horarios y de los pasos 1 a 5.
- **Fallidas:** ninguna.
- **Omitida (no cuenta como aprobada):** «Horarios · historial, guardia, escritor de horarioTop, operación protegida, su
  cliente, R3, R4, R5 y la instalación conjunta contra PostgREST local», porque no hay `HV_PGRST_URL`.

## 6. Limitaciones y pruebas omitidas

- **Omitida (no aprobada):** la línea de Horarios contra PostgREST local, porque este entorno no tiene `HV_PGRST_URL`. Es la
  misma omisión de los pasos anteriores.
- **R1, sin probar:** el aspecto y el toque en el iPhone de Josué, Safari, Supabase real y varios aparatos. El tamaño de
  pantalla se ha probado en Chromium (320, 390 y 1280 px), no en un iPhone.
- Con dos actividades a la vez en una pantalla estrecha, el nombre se corta con «…». Está entero en la etiqueta accesible y en el
  detalle.
- La vista Hoy y Día enseñan las dos «Ahora / Después» de hoy: es lo que pide `docs/20` §5.1 para Día, y quitar lo duplicado de
  Hoy es del cierre.
- Lo de §4 que no se ha hecho queda para que Josué lo decida: añadir desde la agenda, quitar un día libre, el `⋯`, el gesto y la
  entrada por defecto.

## 7. Estado de Git

- Rama `claude/horarios-fase3-compacto`, HEAD `908801c` (sin cambios de commit desde el paso 0).
- **Todo sin commit**, junto con lo de los pasos 0 a 5.
- Nuevos en este paso: `src/lib/lineaDeTiempoDia.js`, `scripts/test-vista-dia-horario.jsx` y este informe.
- Modificados en este paso: `src/views/HorarioView.jsx`, `scripts/test-app-real.mjs` (sección MH6, corregida tras la
  primera pasada), `scripts/verificar.sh` y
  `docs/03_CONTRADICCIONES_DUPLICADOS_DEPENDENCIAS.md` (solo añadido al final).
- **No se ha publicado nada:**
  - ni commit, push, PR, merge ni despliegue;
  - ni SQL, ni Supabase, ni Vercel, ni producción;
  - ni `main` ni otras ramas;
  - sin dependencias nuevas.
- El paso 7 no se ha empezado.
