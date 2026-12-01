# Horarios · Fase 3 · Paso 7 — La vista Semana

**Fecha:** 2026-11-29 · **Rama:** `claude/horarios-fase3-compacto` · **Encargo:** «Fase 3, paso 7: implementación de la
vista Semana». Sin commit, push, PR, merge ni despliegue.

---

## 1. Auditoría: lo que ya existía

Antes de tocar nada se leyeron:
- `docs/17`, `docs/19` y `docs/20` (§0.1, §2, §3, §4, §6 y §15);
- en `docs/03`: C-91, C-92 y sus notas de los pasos 2, 4, 5 y 6;
- los informes de los pasos 0 a 6;
- en el código: `HorarioView.jsx`, `lineaDeTiempoDia.js` (paso 6), `horario.js` (`resolverDia`, `lunesDe`),
  `semana.js` (`inicioDeSemana`), `fechasSemana.js` (`DIAS_SEMANA`), `estadosHorario.js` (`horariosQueCuentan`) y
  `hoy.js` (`agendaCompleta`).

| Pieza | Qué había | Funciona | Qué decía el diseño |
|---|---|---|---|
| Pestaña «Semana» de Horario | `Cuadricula`: la rejilla por **franjas** de **un** horario (el del selector «Mis horarios»), con desplazamiento horizontal si hay más de 5 días | Sí, como consulta de un horario y como **editor** | Agenda conjunta por horas; en el móvil, en vertical con mapa (§0.1, §4, §6) |
| Editor | La misma `Cuadricula` en modo edición («Editar horario»), y lo que abre «Editar» desde Mis horarios (`editarHorarioId`, que entra en Semana) | Sí | Un borrador con su editor (§11, Fase 4); hasta entonces sigue el actual (C-91) |
| «Agenda» | `vistaAgenda`: siete días desde la fecha, en texto | Sí | Es «Próximos 7 días» (§6.2), y se conserva entera |
| Vista Día | Paso 6: `lineaDeTiempoDelDia` (desde `resolverDia`), chapa, coincidencias calculadas, cancelado, día libre | Sí | — |
| Semana de la agenda conjunta | **No existía** | — | §4 (escritorio) y §6.2 (móvil) |
| Columna de la aplicación | `max-w-md` (unos 448 px) en `App.jsx`, **en todos los tamaños** | — | §4 da por hecho un escritorio ancho |

Lo que se comprobó funcionando:
- `resolverDia` respeta la vigencia (`horarioVigente`), los activos y no archivados, las semanas alternas, los días libres
  y lo cancelado, cambiado o añadido.
- El paso 6 ya pinta un día a partir de él.
- `inicioDeSemana` calcula el lunes en local (sin el desfase de `toISOString`).

## 2. Partes reutilizadas

- **`lineaDeTiempoDelDia`** (paso 6) para cada uno de los siete días, y con ella **`resolverDia`**. No hay segundo motor:
  la vigencia y los estados no se deciden aquí.
- **`inicialesDistintas`**: el reparto de chapas sin repetirse, sacado tal cual del interior de `lineaDeTiempoDelDia` a
  una función exportada. Día y Semana la usan los dos; el resultado de Día no cambia (sus 93 comprobaciones siguen
  pasando).
- **`inicioDeSemana`** (`semana.js`), **`DIAS_SEMANA`** (`fechasSemana.js`), **`addDays`** y **`fechaValida`**
  (`helpers.js`), y **`horariosQueCuentan`** (`estadosHorario.js`).
- **`CambioDeContenido`** (MS F2) al cambiar de semana.
- **`Card`**, `toque-44`, `hexToRgba` y `COLORS`.
- El aviso «Coincide» con su icono y su contorno discontinuo, como en Día (§15.1).
- La chapa, con el mismo aspecto que en Día.
- **`PanelBloque`** (el detalle de siempre) y la vista Día, para abrir un día.

## 3. Cambios realizados

- **`src/lib/semanaHorario.js` (nuevo, puro).** `semanaDeLaAgenda(estado, fecha, { asignaturas, hoy, ahora })` devuelve
  la semana de lunes a domingo:
  - Cada día lleva su `lineaDeTiempoDelDia` entera, sus actividades con la chapa de la semana y la etiqueta accesible (día,
    hora, horario, «cambiado/añadido este día», «coincide…»), lo que no tiene hora, lo cancelado y los días libres.
  - El mapa de cada día: `aria-label` («Lunes 30, 3 actividades, de 08:00 a 18:00») y la ocupación relativa.
  - Además: `titulo`, `esEstaSemana`, `mostrarChapa`, `leyenda` y `vacia`.
  - `tituloDeLaSemana` escribe la cabecera:
    - «Semana del 23 al 29 de noviembre»;
    - con dos meses si los cruza;
    - con los años si cruza el año o no es el de hoy.
  - Devuelve `null` si la fecha o «hoy» no existen.
- **`src/lib/lineaDeTiempoDia.js`**: el bloque de iniciales pasa a la función exportada `inicialesDistintas`, sin cambiar
  su resultado.
- **`src/views/HorarioView.jsx`**:
  - `VistaSemanaHorario`, con `ChapaSemana` y `FilaActividadSemana`. De arriba abajo:
    - la cabecera con ‹ › («Semana anterior/siguiente», 44 px) y «Esta semana» solo fuera de ella;
    - el mapa de siete columnas: tocar una abre ese día; hoy va marcado;
    - la leyenda de las chapas, como texto y no como filtro;
    - «Ningún horario activo cuenta esta semana» cuando corresponde;
    - una tarjeta por día. En la cabecera de cada una, el nombre del día (tocarlo abre el día), y «· hoy» o
      «· sin actividades» cuando toca. Dentro:
      - las actividades, con la hora completa, el nombre entero (con salto de línea), «Coincide» y la chapa;
      - «Día libre · …»;
      - «Sin hora · …»;
      - lo cancelado, tachado.
  - En `HorarioView`:
    - La Semana de consulta pinta `VistaSemanaHorario`.
    - La `Cuadricula` sale cuando se edita (`edicion && !soloLectura`) o cuando se entra desde Mis horarios a editar
      (`editarHorarioId`).
    - Tocar un día pone su fecha y abre Día.
    - Tocar una actividad abre `PanelBloque` con `fecha` = la de ese día (`fechaDelDia`), para que «Solo el …» sea el día
      tocado.
    - El «Hoy» de la fila de vistas no se pinta en la Semana de la agenda, como en Día: la cabecera de la Semana ya tiene
      «Esta semana».
- **`scripts/test-vista-semana-horario.jsx` (nuevo)** y su línea en **`scripts/verificar.sh`** («Vista Semana de Horario
  (Horarios F3 · paso 7)»).
- **`scripts/test-vista-dia-horario.jsx`**: la comprobación del «Hoy» de arriba se **da la vuelta**, no se borra. Ahora
  busca la condición nueva (`vista !== 'dia' && !semanaAgenda`).
- **`scripts/test-app-real.mjs`**: la sección «Horarios F3 · paso 7» (MH7, 44 comprobaciones), justo después de MH6.
- **`docs/03`**: «C-92 · paso 7», solo añadido al final (las 2108 líneas anteriores, sin cambios).

## 4. Diferencias con el diseño y por qué

| `docs/20` | Qué se ha hecho | Por qué |
|---|---|---|
| §4: desde `lg`, rejilla de siete columnas proporcional, con columna de horas | **No se pinta.** Se usa la vista de §6.2 (día por día) en todos los tamaños | La aplicación vive en `max-w-md` también en el escritorio. Se construyó y se midió en Chromium a 1280 px: 48 px por día y nombres cortados a «08…», inutilizable. Ensanchar la columna es una decisión de toda la aplicación (C-92 · paso 7) |
| §4: rango de horas por defecto y `⋯ → Vista` (rango e intervalo) | Sin rango | En una lista por días no hay horas que se queden fuera. `⋯ → Vista` está fuera de la Fase 3 (C-92), y el encargo prohíbe inventar un rango fijo |
| §3: desde `lg` se entra en Semana; por debajo, en Día | Se sigue entrando en **Hoy** | Lo mismo que en el paso 6: cambiar la entrada cambia lo que se ve al abrir Horario y es del cierre |
| §0.1: la Semana deja de ser la rejilla por franjas | Lo es en la consulta. **La cuadrícula sigue como editor** | El editor actual sigue hasta la Fase 4 (C-91). Ningún horario se queda sin poder rellenarse, tampoco uno desactivado |
| §6.2: «Esta semana · Próximos 7 días» | «Próximos 7 días» sigue siendo la vista «Agenda», intacta | Ya existe y se conserva entera (§6.2); juntarla con Semana es del cierre |
| §7.4: «Ver solo este» | No se ha hecho | Es de Mis horarios y el encargo no lo pide |
| El selector «Mis horarios» de la cabecera de Horario | Sigue como estaba | Elige qué horario se edita (acción real). En la Semana de consulta no filtra; quitarlo o moverlo es del cierre |
| §3: gesto de deslizar | No se ha hecho | Igual que en Día: los botones son la forma principal (EH F50) |

## 5. Pruebas y resultados reales

### 5.1 Pruebas nuevas

**`scripts/test-vista-semana-horario.jsx`: 92 ✓ y 0 ✗.** Por apartados:
1. **Los siete días.**
   - De lunes a domingo, y la semana es la de la fecha que se mira.
   - Cada día es exactamente lo de `resolverDia`.
   - Ninguna actividad repetida, y la lista pinta cada una una vez.
2. **Días vacíos.**
   - Sábado «sin actividades», en la lista y en el mapa.
   - Una semana sin ningún horario que cuente, sin estado guardado y con una fecha que no existe.
   - El día libre y lo cancelado, tachado.
3. **Cambiar de semana.**
   - La siguiente y la anterior, y lo que sale en cada una.
   - El título al cruzar el mes, al cruzar el año (28-12-2026 a 03-01-2027, con los días 28…31, 1…3) y en un febrero
     bisiesto.
   - En semanas de cambio de mes, de año y de horario de verano, siete días distintos y lo del motor.
4. **Vigencia.**
   - Antes, durante y después de `desde`–`hasta`.
   - Ni desactivados ni archivados; un archivado que dice activo no sale; al activar, sí sale.
   - Los horarios de cada día son los de `horariosQueCuentan`.
5. **Coherencia.**
   - En tres semanas, cada día de la Semana es lo mismo que la vista Día de ese día, con las mismas coincidencias
     (`conflictosDelDia`).
   - Inicio (`agendaCompleta`) cuenta las mismas clases de hoy.
   - Mirar otra semana no cambia «hoy».
6. **Coincidencias y casos límite.**
   - Coincidencias calculadas, con palabra, icono y contorno; tocarse no es coincidir.
   - Una actividad que «cruza la medianoche» sale una vez con sus dos horas.
   - «Sin hora».
7. **Día por día.**
   - Sin rejilla, sin depender del ancho y con el nombre entero.
   - El mapa con su `aria-label` y hoy marcado.
   - La chapa, la misma los siete días (también cuando un día solo cuenta un horario).
   - Iniciales repetidas en días distintos dan chapas distintas.
   - La leyenda no es un filtro.
   - Lo añadido a mano no abre un detalle que no existe.
8. **Navegación** (llamando a los `onClick` del árbol):
   - › pide el lunes siguiente y ‹ el anterior;
   - «Esta semana» pide la fecha de hoy;
   - el mapa pide ese día.
9. **En Horario.**
   - La Semana de consulta es la agenda, y la cuadrícula sale al editar.
   - Desde Mis horarios, «Editar» un horario (también uno desactivado) sigue abriendo la cuadrícula con «Añadir día».
   - La entrada sigue en «Hoy».
10. **Sin escrituras ni excesos.**
    - Nada escribe; no hay segundo motor ni listeners del tamaño de pantalla.
    - Ni texto de menos de 12 px, ni colores sueltos, ni controles de lo que no está, ni campos nuevos.

**Chromium, sección MH7: 44 ✓.** Lanzada sola con `scripts/recorrido-parcial.mjs`: 47/47 (44 + 3 de arranque). Recorre:
- La semana de hoy: Lengua de lunes a viernes y Piano el miércoles, una vez cada una. Nada del desactivado, del archivado
  ni del curso que empieza la semana siguiente.
- Siete días; sábado y domingo «sin actividades».
- La cabecera, sin «Esta semana».
- Las chapas, distintas y estables; la leyenda sin botones.
- La coincidencia del miércoles; el mapa con hoy marcado.
- La semana siguiente, con el Taller y «Esta semana»; dos atrás, sin el Taller; «Esta semana» vuelve.
- El miércoles del mapa abre Día en esa fecha, y volver a Semana enseña esa semana.
- Tocar Piano abre su detalle.
- «Editar horario» saca la cuadrícula y «Terminar de editar» devuelve la agenda.
- A 1280 px, la misma lista legible: filas de al menos 280 px y el nombre entero.
- 320 × 640, 390 × 844, 768 × 1024 (tablet) y 1280 × 800 sin desbordarse.
- Ni un intento de escritura, el horario guardado igual, y ni un error en la consola.

Además se miraron capturas a 390 y a 1280 px; no se guardan en el repositorio. La primera, con la rejilla de §4, es la que
llevó a la diferencia de §4.

### 5.2 Suites de Horarios y de los pasos 1 a 6 (ejecutadas una a una tras el cambio)

Todas con exit 0 y 0 ✗:

| Suite | ✓ |
|---|---|
| activar-horario | 129 |
| agenda-dia | 50 |
| analitica-horario | 49 |
| avisos-horario | 71 |
| escritor-horario | 168 |
| escritor-operaciones | 111 |
| estados-horario | 139 |
| gestion-horarios | 209 |
| guardia-horario | 268 |
| horario-datos | 124 |
| horario-editor | 133 |
| horario-estructura | 121 |
| horario-top | 45 |
| horario | 131 |
| horarios-entrega-a | 509 |
| hoy | 83 |
| mis-horarios | 52 |
| solapamientos-horario | 42 |
| historial-versiones | 137 |
| escritor-horario-vista | 36 |
| guardia-horario-vista | 60 |
| horarios-solo-lectura | 33 |
| mis-horarios-vista | 94 |
| vista-dia-horario | 93 |
| vista-semana-horario | 93 |
| smoke-vistas | 4500 |

Las cifras de ✓ cuentan también la línea final de cada suite.

### 5.3 `bash scripts/verificar.sh` completo

Una pasada completa, de 19:28:43 a 20:33:59 (unos 65 minutos), con la vista Semana ya terminada:

- **Resultado:** `═══ TODO CORRECTO ═══`, código de salida **0**.
- **Pasadas:** 289 líneas ✓, entre ellas:
  - «La aplicación arranca, carga lo guardado y persiste — **4750** comprobaciones en Chromium» (las 4706 de antes más
    las 44 nuevas de MH7);
  - «Vista Semana de Horario (Horarios F3 · paso 7) — 93» y «Vista Día de Horario (Horarios F3 · paso 6) — 93»;
  - las de los pasos 1–5 (139, 129, 94, 209 y 52) y las 11 de Horarios, todas en verde;
  - las 21 de Motion, con F20 diciendo **MOTION SYSTEM — SEALED** (100).
- **Fallidas:** 0 (ninguna línea ✗).
- **Omitidas (no cuentan como pasadas):** 1 línea ⏭, «Horarios · historial, guardia, escritor de horarioTop, operación
  protegida, su cliente, R3, R4, R5 y la instalación conjunta contra PostgREST local», por falta de `HV_PGRST_URL`.

## 6. Limitaciones y pruebas omitidas

- **Omitida (no aprobada):** la línea de Horarios contra PostgREST local, porque este entorno no tiene `HV_PGRST_URL`. Es la
  misma omisión de los pasos anteriores.
- **R1, sin probar:** el aspecto y el toque en el iPhone de Josué, Safari, Supabase real y varios aparatos. Los tamaños se
  han probado en Chromium (320, 390, 768 y 1280 px), no en un iPhone ni en un iPad.
- **La rejilla de escritorio de §4 no existe**: con la columna de `max-w-md` sería ilegible. Si Josué decide ensanchar la
  aplicación en el escritorio, la rejilla se puede pintar con lo que ya da `lineaDeTiempoDelDia` (carriles y coincidencias).
- **En la Semana de consulta, el selector «Mis horarios» de la cabecera no cambia nada de lo que se ve**: solo elige qué
  horario se edita. Ya era así en la vista Día (paso 6). Ordenarlo es del cierre.
- **Ya en Día (paso 6): «Mover a…» del detalle** lista los días del horario elegido en el selector, no los del horario de
  la actividad tocada. No se ha tocado (el detalle es el de siempre).
  > 🔎 **Paso 9 (2026-11-29):** era un defecto de datos. Mover una clase a un día de otro horario la dejaba fuera de la
  > agenda sin borrarla. Lo corrige el paso 9: el detalle ofrece los días del horario de la clase, y `moverBloque` y
  > `duplicarBloque` rechazan un día ajeno. El selector se resolvió en el paso 8 («Horario que editas»).
- Lo de §4 que no se ha hecho queda para que Josué lo decida: la entrada por defecto, «Ver solo este», juntar «Próximos 7
  días» con Semana y el gesto.

## 7. Estado de Git

- Rama `claude/horarios-fase3-compacto`, HEAD `908801c` (sin commits desde el paso 0).
- **Todo sin commit**, junto con lo de los pasos 0 a 6.
- Nuevos en este paso: `src/lib/semanaHorario.js`, `scripts/test-vista-semana-horario.jsx` y este informe.
- Modificados en este paso:
  - `src/views/HorarioView.jsx`;
  - `src/lib/lineaDeTiempoDia.js` (solo se exporta `inicialesDistintas`);
  - `scripts/test-vista-dia-horario.jsx` (una comprobación, dada la vuelta);
  - `scripts/test-app-real.mjs` (sección MH7);
  - `scripts/verificar.sh` (una línea);
  - `docs/03_CONTRADICCIONES_DUPLICADOS_DEPENDENCIAS.md` (solo añadido al final).
- **No se ha publicado nada:**
  - ni commit, push, PR, merge ni despliegue;
  - ni SQL, ni Supabase, ni Vercel, ni producción;
  - ni `main` ni otras ramas;
  - sin dependencias nuevas.
- El paso 8 no se ha empezado.
