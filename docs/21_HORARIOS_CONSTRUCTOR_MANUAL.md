# 21 · Horarios — Fase 4: Constructor manual (seguimiento)

> Documento de seguimiento de la Fase 4 del rediseño de Horarios (`docs/17` §13). El nombre lo reservó `docs/18` §15 y lo
> confirmó C-91 (`docs/03`). **No cambia ninguna decisión**: las fuentes mandan en este orden: `docs/17` (y su Anexo),
> `docs/19`, `docs/20`, `docs/03`. Donde este documento dice «decisión de construcción», es un criterio técnico ordinario
> dentro de lo aprobado, anotado con su motivo.
>
> **Rama:** `claude/horarios-fase4-constructor` (local), creada desde `f26da00` (cierre de la Fase 3,
> `claude/horarios-fase3-compacto`). **Sin commit, push, merge, PR ni despliegue** sin autorización expresa de Josué.
> `main` intacta en `dcb649e`. Nada de Supabase de producción, SQL ni variables de Vercel.

---

## 1. Inicio oficial y sistema de trabajo

- **2026-12-04 · Inicio oficial de la Fase 4**, por encargo de Josué («INICIO OFICIAL — FASE 4: CONSTRUCTOR MANUAL»).
- **Requisito de entrada (C-91, `docs/19` §16.2): el sistema de trabajo autónomo.** El encargo lo define: bloques largos,
  investigar y resolver por cuenta propia lo técnico, documentar cada criterio, pruebas por bloque, registro recuperable
  en el repositorio, aviso al móvil por bloque, y detenerse **solo** ante una decisión funcional no documentada, una
  contradicción que la jerarquía no resuelva, algo irreversible, un riesgo para datos o seguridad, o una autorización que
  solo da Josué. Commits, push y todo lo externo siguen necesitando su autorización expresa. Se anota en `docs/03` (C-93).
- **2026-12-04 · Regla permanente de Josué («Sistema autónomo y notificaciones»)**, vigente en todas las fases siguientes:
  trabajar como agente autónomo y consultar solo por decisiones funcionales no documentadas, alternativas con
  consecuencias distintas, autorizaciones de seguridad, datos o infraestructura, o algo irreversible o fuera de alcance;
  aviso al móvil (`PushNotification`, «JosStyle ·») al terminar cada bloque importante, al empezar una etapa relevante, al
  necesitar una decisión, ante un bloqueo real y antes de cualquier parada, sin afirmar que llegó si no se puede comprobar;
  antes de parar, dejar en este documento el estado, el último punto hecho, lo siguiente, decisiones, riesgos y bloqueos.
  Mecanismo comprobado: `PushNotification` responde «Mobile push requested» (la entrega en el móvil no se puede
  verificar desde aquí). Es el mismo canal de `CLAUDE.md`: no se crea otro.

## 2. Alcance de la Fase 4 (fuentes)

**Qué es de la Fase 4** (B2 de C-91, `docs/03`; `docs/17` §4 B, §7 y §8; `docs/20` §8.2, §9.2, §11.2 y §11.3):
1. El **nuevo editor del borrador** (`docs/20` §11.2): la agenda solo de ese horario, con cada actividad tocable, la franja
   «Borrador · …», y los cambios fuera de la agenda hasta guardarlos.
2. **Edición avanzada de actividades**: la hoja con nombre (sugerencias y procedencia), días (L–D, varios), horas, y
   `▸ Más opciones` (color, aula/profesor/material, notas, «Cada dos semanas», vincular…).
3. **Arrastrar y redimensionar** (con botones equivalentes siempre: EH F50/F61).
4. **Duplicar actividades.**
5. **Copiar días** (y «Vaciar este día»).
6. **Deshacer y rehacer** dentro del borrador.
7. **Revisar y guardar** (`docs/20` §11.3): resumen en palabras, validación del horario, N-1, versión automática
   `confirmacion` antes de escribir.
8. **Crear a mano** (`docs/20` §8.2) abre el editor del borrador.
9. **La exportación visual** (D-H7, `docs/19` §14.11, `docs/19` cabecera: «sigue en la Fase 4»).

**Qué NO es de la Fase 4** (no se añade por iniciativa propia): importación (Fase 5), Asistente y organización automática
(Fase 6), integraciones, avisos con la app cerrada y sincronización (Fase 7), verificación y lanzamiento (Fase 8); la
papelera (aplazada hasta E1-P, C-92); la entrega B, E1-S, E1-P, E2/E3 (línea técnica transversal, C-91).

## 3. Reglas que se respetan (comprobadas en las fuentes)

- **N-1** (C-92 · continuación, B-1): toda escritura del horario compara la agenda entera de antes con la de después
  (`comprobarCambio`, `src/lib/activarHorario.js`); una coincidencia nueva o agravada, interna o con otro horario, bloquea.
  Sin «Ponerlo igualmente» (`docs/20` §10.1). Los cambios de solo presentación no cuentan (`firmaDeLaAgenda`).
- **Los horarios nuevos y duplicados nacen desactivados** (C-92 punto 4).
- **La agenda no cambia hasta confirmar** (`docs/17` §8, Anexo §8; `docs/19` §6.1).
- **Confirmar crea antes una versión automática `confirmacion`** (`docs/19` §6.4 y §18.10); si no se puede guardar o
  comprobar, no se escribe nada. El autoguardado **no** crea versiones (§18.10).
- **Recuperar versiones y Deshacer** siguen como en la Fase 3 (copia `restauracion` + N-1; Deshacer con N-1, sin
  reintroducir coincidencias).
- **Fechas, vigencias y excepciones**: P12, `docs/19` §2.7 y §12.4 no cambian. R-1 a R-3 siguen sin corregir (encargo
  aparte).
- **`horarioTop` solo lo escribe su escritor protegido** (DEP-35); en Horarios no se guarda nada pendiente en el aparato
  (C-84).

## 4. Dependencias encontradas (comprobadas en el código)

| Pieza de la Fase 4 | Necesita | Estado |
|---|---|---|
| Borrador **persistente** con autoguardado (`horarioBorradores`, `docs/19` §6.1; «se conservan al salir», Anexo §8) | Un escritor de `horarioBorradores`: hoy solo está **declarado** «para la entrega B» (`src/lib/escritorHorario.js`), y la operación protegida del servidor solo acepta `horarioTop`, `estudios` y `papelera` (`supabase/horarios-protegido.sql`, `claves_permitidas`) | ❓ **Decisión de Josué** (§6) |
| «Este día y los siguientes»; «Todas» sin reescribir el pasado (`docs/19` §4.1–4.2) | Vigencia por regla (`desde`/`hasta`, `serieId`) del modelo v2. Los bloques v1 **no tienen vigencia** (`normalizarBloque`) | Entrega B · ❓ (§6) |
| Vigencia propia de cada actividad (Anexo §5, `docs/19` §4.3) | Lo mismo | Entrega B · ❓ (§6) |
| Categoría en la hoja (`▸ Más opciones`) | Campo nuevo `categoriaId` / `horarioTop.categorias` (C-92: entrega B) | Entrega B |
| «⋯ → Días» (`vista.diasOcultos`) | Campo nuevo `horario.vista` (C-92: entrega B) | Entrega B |
| Lo demás del alcance (§2: 1–9 salvo lo de arriba) | Piezas que ya existen: `editarBloque` (alcance «solo este día» / «todos»), `moverBloque`, `duplicarBloque`, `eliminarBloque`, `duplicarDia`, `vaciarDia`, recurrencia `alternas`, franjas, `comprobarCambio`, el historial de versiones (motivo `confirmacion` ya admitido) y el escritor protegido | ✅ Se puede construir |

La entrega B no puede empezar: TP-4 y TP-12 abiertas, `versionMinima` sin fijar y P4 sin instalar en producción (C-92).

## 5. Bloques de trabajo

| Bloque | Contenido | Estado |
|---|---|---|
| **F4-0** | Alcance, dependencias, este documento, C-93 | ✅ |
| **F4-1** | Motor del borrador (puro): abrir sobre una copia, operar con las funciones que ya existen, deshacer/rehacer, diferencias en palabras, validación y confirmación sobre lo de ahora con N-1 y comprobación de la base (`src/lib/borradorHorario.js`) | ✅ (lógica y pruebas; sin pantalla) |
| **F4-2** | Decisión de Josué sobre la persistencia del borrador y las piezas de la entrega B (§6) | ✅ A · en memoria |
| **F4-3** | Confirmación protegida: copia `confirmacion` + guardado (`confirmarBorrador`, mismo patrón que recuperar una versión) | ✅ Conectada (`guardarBorradorDeHorario`, `App.jsx`) |
| **F4-4** | Pantalla del editor del borrador (`src/views/BorradorHorarioView.jsx`), la hoja de actividad, copiar y vaciar días, Revisar y guardar, y su entrada desde Mis horarios | ✅ |
| **F4-5** | Arrastrar una actividad (asa) y cambiar su duración (borde de abajo) en el borrador, con la hora nueva en directo y deshacer; los botones equivalentes siguen en la hoja (`horasTrasArrastre`, `useArrastrarEnVertical`) | ✅ |
| **F4-6** | Lo que faltaba del editor: **franjas horarias** en el borrador (lista, editar, quitar, añadir, «Generar franjas» con su aviso, y crear rápido tocando una libre), **duplicar** una actividad y **«Vincular con…»** una asignatura de Estudios. Revisar y guardar ya estaba (F4-4) y «Crear un horario» ya abre el editor (DC-16) | ✅ Más el primer paso de «Crear a mano» (`docs/20` §8.2, DC-24): plantillas como botones y «Copiar uno de mis horarios». Sigue pendiente lo que espera decisiones (DC-23: el tipo, «Una plantilla tuya») |
| **F4-7** | Exportación visual: este día o esta semana, en imagen (PNG) o PDF, de todos los activos o de uno, con vista previa y «Compartir o guardar» (`exportacionVisualHorario.js`, `exportarHorarioVisual.jsx`; DC-25 a DC-27) | ✅ `f1c6f83` (`verificar.sh` TODO CORRECTO; sin probar en el iPhone) |
| **F4-8** | Recorrido de Chromium, `verificar.sh`, cierre documental (CHANGELOG, HANDOFF, `docs/02`, `docs/03`, `docs/04`, `docs/05`, v3.166.0, §10) | ✅ |

## 6. Decisiones pendientes de Josué

**F4-2 (preguntada el 2026-12-04): ¿dónde vive el borrador mientras se edita?** → ✅ **Josué elige A (en memoria), 2026-12-04** (C-93).
- **A · En memoria** (recomendada ahora): el borrador vive mientras la pantalla está abierta en esa sesión; al salir se
  avisa de que hay cambios sin guardar. Sin SQL, sin claves nuevas, compatible con C-84. No cumple del todo «se conservan
  al salir» (Anexo §8): eso llegaría con la entrega B sin rehacer el motor (el motor ya es independiente de dónde se guarde).
- **B · Persistente ya** (`horarioBorradores` con un escritor nuevo): adelanta parte de la entrega B; exige SQL nuevo en
  la operación protegida (`claves_permitidas`), que solo instala Josué, y choca con «la entrega B no puede empezar» (C-92).
- **C · Esperar a la entrega B**: la Fase 4 queda parada.
- Las piezas «este día y los siguientes», «Todas» sin reescribir el pasado, vigencia por actividad, categorías y
  `diasOcultos` dependen del modelo v2 (entrega B) en cualquiera de las tres: con A, la hoja ofrece solo lo que v1 sabe
  hacer («Solo este día» y «Todos los días»), sin controles decorativos (regla 8).

**Cuestiones de diseño abiertas de F4-6 (anotadas el 2026-12-04; no bloquean F4-7 ni F4-8):**
- **¿Cuándo se pregunta el tipo al crear desde una plantilla?** `docs/20` §8.2 dice que no se pregunte al crear y que se
  pregunte «en el momento» de añadir una asignatura nueva (§9.3). Hoy se sigue preguntando en el formulario (DC-23, DC-24)
  porque el tipo decide si se crean asignaturas en Estudios y la pregunta «en el momento» no existe. Decidirlo toca
  Estudios (AS F1).
- **«Una plantilla tuya»: cómo se guarda y dónde aparece.** `guardarComoPlantilla` (HT F4) existe sin pantalla; ofrecer
  la opción sin poder guardarlas sería un control decorativo (regla 8). Falta decidir desde dónde se guarda una plantilla
  propia (Mis horarios `⋯`, el editor…) y si se guarda con sus actividades.
- **Exportar no depende de ninguna de las dos**: lee la agenda tal como está. **Siguen abiertas al cerrar la Fase 4**
  (2026-12-05): no se han resuelto ni inventado; las decide Josué.

## 7. Decisiones de construcción (criterios técnicos dentro de lo aprobado)

Se anotan aquí con su motivo a medida que se toman.

- **DC-1 · Dentro del borrador las operaciones no bloquean por coincidencias** (se aplican con `forzar`); el único bloqueo
  es N-1 al guardar, comparando la agenda entera de antes con la de después. Motivo: `docs/20` §11.3 pone la validación en
  «Revisar y guardar», y bloquear cada paso impediría estados intermedios (mover A donde estaba B y luego B a otro sitio).
- **DC-2 · Se compara sin `actualizadoEn`** (`textoParaComparar`): ir y volver no es un cambio. Motivo: un fallo real que
  encontraron las pruebas (contaba como cambio deshacer todo lo hecho).
- **DC-3 · Se guarda componiendo sobre lo de ahora en bruto** (`componerBorrador`): solo se sustituyen los bloques y
  excepciones de ese horario y las actividades nuevas o cambiadas; el resto (otros horarios, `testigo`, campos que esta
  versión no conoce) queda tal cual. Motivo: regla 6 de cambio mínimo y no perder datos de un formato más nuevo.
- **DC-4 · Si lo de ahora cambió desde que se abrió el borrador, no se guarda** salvo «Sustituir por lo mío», que vuelve a
  pasar N-1 sobre lo de ahora. Motivo: no pisar en silencio lo hecho en otro aparato.
- **DC-5 · La copia `confirmacion` se reutiliza si ya hay una idéntica** y, tras hacerla, se comprueba que lo de ahora
  sigue siendo lo copiado (si no, no se escribe). Mismo patrón que recuperar una versión.
- **DC-6 · Deshacer/rehacer del borrador: 100 pasos**; un paso que no cambia nada no cuenta; un paso nuevo borra el rehacer.
- **DC-7 · Una actividad en varios días es una sola operación** (`anadirActividadEnDias`): se deshace de una vez; añade las
  columnas de los días que falten.
- **DC-8 · Las asignaturas nuevas** que nacen en el borrador viajan a `guardar(estado, {asignaturasNuevas})` y solo las
  que siguen usadas; Estudios y el horario se escriben juntos en una operación protegida (DEP-35).
- **DC-9 · El borrador edita la semana tipo** (lunes a domingo). Los cambios de un solo día (excepciones con fecha) siguen
  en la agenda, donde hay una fecha: la hoja no pregunta «¿solo este día o todos?». Motivo: el borrador no tiene fecha
  (`docs/20` §11.2 dibuja la semana del horario) y las decisiones de fechas y excepciones no cambian.
- **DC-10 · Cambiar el nombre en la hoja pasa la clase a la actividad que se llama así** (o a una nueva, con la misma
  búsqueda que `crearBloqueRapido`: reutiliza, vincula con Estudios o propone la asignatura); **no renombra** la de antes,
  que es de todos sus días y horarios. Color, profesor y material son de la actividad (HT F2 ap. 11), y el resumen lo dice
  («… cambia en todos tus horarios»); aula, notas y repetición, de las clases de la hoja.
- **DC-11 · Duplicar es marcar más días en la hoja** (una copia en cada uno, un solo paso). «Copiar este día a…» pregunta
  «Sustituir lo que hay» si el destino tiene algo (HT F3); «Vaciar este día» pide confirmación con el recuento (§5.4).
- **DC-12 · La hoja es una tarjeta dentro de la pantalla** (como `NuevoBloque` y `PanelBloque` del editor de siempre),
  no un overlay: sin portal, sin movimiento nuevo (Motion sellado).
- **DC-13 · Lo que v1 no sabe guardar no sale**: «este día y los siguientes», vigencia propia, categoría y días ocultos
  (entrega B, C-93); Semanas A/B (TP-5). «Cada dos semanas» sí, con «Esta semana» / «La que viene».
- **DC-14 · Varias asignaturas nuevas en una operación**: `guardarBorradorDeHorario` (`App.jsx`) las escribe con el
  horario en UNA operación protegida; la primera va en `asunto.asignaturaId` y las demás en `asunto.otras`, y
  `bloqueosDeEstudios` las bloquea todas mientras la operación vive (H-12).
- **DC-15 · Salir con cambios pregunta** («Tienes N cambios sin guardar… Salir sin guardar / Seguir editando»), y el
  navegador avisa al cerrar o recargar (`beforeunload`). Consecuencia de la decisión A: el borrador solo vive en memoria.
- **DC-16 · «Editar» y «Crear un horario» de Mis horarios abren el editor del borrador** (cuando hay historial de
  versiones con que hacer la copia; si no, el de siempre). El editor de siempre sigue en Horario → «Editar» para las
  franjas y lo que el borrador todavía no tiene; qué hacer con él se decide en F4-6.
- **DC-17 · Arrastrar con asas, no con pulsación larga** (F4-5): cada actividad lleva un asa a la derecha (mover) y un
  borde abajo (duración), cada uno con su zona de gesto y `touch-action: none` (la lección de la FIT F9 y el apartado 13
  de Motion); el resto de la tarjeta abre la hoja y deja desplazar la página como siempre, así que el arrastre nunca se
  pelea con el scroll ni con el toque. 1 px = 1 minuto, en pasos de 5 min (`horasTrasArrastre`, pura y probada); mover
  conserva la duración y no pasa de medianoche; la duración nunca baja de un paso. Solo cambia el día en que se arrastra
  (`arrastrarEnBorrador`, en el motor: `moverBloque` o `editarBloque` desde las horas que la actividad tiene AHORA en el
  borrador, con `forzar` dentro del motor como las demás operaciones; **ninguna pantalla pasa `forzar`**, B-1), entra en el deshacer del
  borrador como un cambio más y no escribe nada hasta «Revisar y guardar» (N-1 se comprueba ahí). Las asas son un
  añadido para el dedo (`aria-hidden`, sin foco): la hoja tiene las horas (EH F50/F61). Mover entre días se hace en la
  hoja (no hay una cuadrícula de días en la que soltar).
- **DC-18 · El gesto entra en Motion como extensión** (`useArrastrarEnVertical` en `src/components/gestosMotion.jsx`,
  entrada `arrastrar_actividad_borrador` en `motionMapa.js`, `MOTION_MAP.md` regenerado): un dedo (`punteroQueCuenta`),
  la guarda contra un segundo gesto (`gestoAbandonado` + captura), `tomarControl` y la máquina `siguienteEstadoGesto`.
  El estado `data-arrastre` lo sigue escribiendo **un solo sitio** (`pasarEstadoGesto`, compartido con el asa de las
  hojas). Al soltar no hay muelle: la actividad aparece en su sitio nuevo, que es lo que eligió el dedo. La prueba de
  `test-motion-f8` que contaba dos gestos con guarda se dio la vuelta a tres (y se añadió que ningún `pointerdown` del
  archivo se la salte); no se aflojó.

- **DC-19 · Franjas en el borrador** (F4-6): las funciones de siempre (`anadirFila`, `editarFila`, `eliminarFila`,
  `generarFranjas`, `impactoRegenerarFranjas`, `regenerarFranjas`) envueltas en el motor (`anadirFranjaEnBorrador`,
  `editarFranjaEnBorrador`, `quitarFranjaEnBorrador`, `generarFranjasEnBorrador`). Lo nuevo: **editar o añadir con horas
  imposibles lo dice** (P15; antes `editarFila` lo ignoraba en silencio) y «Generar franjas» que dejaría actividades fuera
  **pregunta antes** («Generarlas igualmente» / «Cancelar»; no es «Ponerlo igualmente»: no tiene que ver con
  coincidencias). Quitar o regenerar franjas **no mueve ni borra actividades**. Crear rápido: cada día enseña sus franjas
  libres («Libre: 08:00–09:00 · Recreo 10:30») y tocar una abre la hoja con esas horas y ese día. Cambiar franjas no
  cambia la agenda (N-1 no se queja) y el resumen dice «Cambian las franjas horarias».
- **DC-20 · Duplicar** (F4-6, `duplicarEnBorrador`): la copia va al mismo día, justo detrás y con la misma duración (si
  detrás no cabe en el día, a la misma hora y marcada «Coincide»); se dice dónde ha quedado. A otros días se copia con
  los días de la hoja o «Copiar este día a…».
- **DC-21 · «Vincular con…» solo con Estudios** (F4-6): en `▸ Más opciones`, una lista con «Nada (actividad
  independiente)» y las asignaturas de Estudios; al elegir una, la actividad apunta a ella (`asignaturaId`) y el nombre lo
  pone Estudios; «Nada» la desvincula y se queda con su nombre; si la asignatura ya no existe, «Ya no existe en Estudios.
  Se guarda con su último nombre.» · «Desvincular». Es de la actividad: cambia en todos sus horarios (el resumen lo dice).
  **Fitness e Imagen personal no** (D-H6 y TP-7 pendientes, `docs/20` §9.3): no se ofrece lo que no se puede hacer
  (regla 8). ⚠️ Se mantiene, sin tocarla, la regla de AS F1 al **crear** una actividad nueva cuyo nombre es el de una
  asignatura (nace apuntando a ella): `docs/20` §9.3 dice «nunca por coincidir el nombre», pero cambiarlo es otra
  decisión (afecta a Estudios, PRUEBA B de AS F1); queda anotado para Josué, no se cambia por iniciativa propia.
- **DC-22 · El editor de siempre se queda** en Horario → «Editar» (decide lo pendiente de DC-16): el borrador todavía no
  tiene lo que es de la entrega B (días ocultos, categorías), ni Semanas A/B (TP-5), ni Ver, Copia o Importar del panel
  avanzado; quitarlo dejaría horarios sin poder rellenarse (CLAUDE.md, Horarios). Desde Mis horarios se edita en el
  borrador; desde Horario, como siempre.
- **DC-23 · El primer paso de «Crear a mano»** (`docs/20` §8.2) sigue con el formulario de siempre (`CrearHorario`): no
  pregunta el tipo (§8.2) solo cuando exista la pregunta «en el momento» de §9.3, porque el tipo decide si se crean
  asignaturas en Estudios; «Una plantilla tuya» espera a que se puedan guardar plantillas propias desde una pantalla
  (sin eso sería un control decorativo, regla 8); «Copiar uno de mis horarios» ya existe como «Duplicar» en Mis horarios
  (nace desactivado). Siguiente paso de F4-6: las plantillas como botones y «Copiar uno de mis horarios» en el formulario.

- **DC-24 · El primer paso de «Crear a mano»** (F4-6, `docs/20` §8.2): el formulario de siempre (`CrearHorario`, el mismo
  en Horario y en Mis horarios) enseña «¿Desde dónde?» con las cuatro plantillas como **botones** (`aria-pressed`) en vez de
  una lista desplegable, y, **solo en Mis horarios** (prop `copiables`), «Copiar uno de mis horarios» con un desplegable de
  cuál. La copia es `duplicarHorario` (la de «Duplicar»), envuelta en `crearCopiaDeHorario` (`gestionHorarios.js`):
  nombre puesto por él (vacío → «X (copia)»), **desactivada y sin fechas** aunque el original tuviera fechas o estuviera
  archivado, ids nuevos, actividades compartidas, excepciones sin copiar; el original no cambia y la agenda tampoco (N-1).
  Con la copia no se pregunta «De qué es» (es el del copiado). Se guarda por el mismo `onCambiar` y después abre el
  editor del borrador, como crear. **Lo que no cambia (DC-23):** el tipo se sigue preguntando al crear desde plantilla
  (hasta la pregunta «en el momento» de §9.3), «Una plantilla tuya» no sale (no hay pantalla para guardarlas) y el botón
  sigue siendo «Crear» (§8.2 dice «Empezar»; cambiarlo rompe el nombre que ya conoce en Horario, sin aportar nada).

- **DC-25 · Colores al exportar: la regla de la pantalla** (F4-7, decisión B de Josué). La decisión B pide «la misma
  regla de color que la pantalla» y nombra `fondoLegible` + `bestReadableText` (`docs/20` §15.1). En el código la pantalla
  **no** pinta el texto sobre el color lleno: lo pinta sobre un **tinte** del 16 % con una barra del color (Día, Semana y
  el borrador), y `fondoLegible` no existe (era un nombre provisional para el texto sobre el color lleno). La lectura que
  respeta las dos partes: se exporta **igual que la pantalla** (tinte 16 % ya mezclado sobre el papel, barra del color
  guardado sin ajustar y el texto del tema), y se comprueba que el texto llega a **4,5 : 1** sobre el tinte con los diez
  colores de la paleta (también `#6270A0`). El color guardado no cambia. Para el papel, los tokens del **tema claro**
  (`COLORS_CLARO`; un solo sistema de tokens, ni un hex propio), sea cual sea el tema de la aplicación. Si algún día la
  pantalla pinta sobre el color lleno, `fondoLegible` entra en `coloresDeActividad` y vale para los dos.
- **DC-26 · Dónde está «Exportar»**: `docs/20` §5.6 lo pone en `⋯ → Exportar`, pero Día y Semana todavía no tienen `⋯`
  (Fase 3 lo dejó fuera por no tener nada dentro, regla 8). Con una sola acción, un botón «Exportar» en la cabecera de Día y
  de Semana (abre con «Este día» o «Esta semana» elegido). Cuando exista el `⋯`, pasa dentro. En el editor de siempre
  (cuadrícula de un horario) no sale: se exporta la agenda, no un horario a medias.
- **DC-27 · La exportación** (`src/lib/exportacionVisualHorario.js`, puro, y `src/components/exportarHorarioVisual.jsx`):
  el plan de dibujo sale de `lineaDeTiempoDelDia` y `semanaDeLaAgenda` (las de la pantalla); «uno de ellos» filtra el
  estado a ese horario antes (`estadoParaExportar`). Día en A4 vertical y semana en A4 apaisado (lunes a domingo, la misma
  escala de horas); «Coincide» con contorno discontinuo (una señal que no es de color); con varios horarios, el nombre
  (día) o las iniciales de la chapa con la leyenda (semana); sin hora, días libres y lo que no hay ese día, dichos abajo.
  El PDF es una página A4 con el JPEG (`DCTDecode`), escrito a mano, sin dependencias. «Compartir o guardar» usa
  `navigator.share` con el archivo si el navegador puede (Safari en el iPhone), y si no, «Guardar» descarga; cerrar la
  hoja de compartir no es un error. El nombre del archivo no lleva nombres de horarios (`horario-AAAA-MM-DD.png`,
  `horario-semana-AAAA-MM-DD.pdf`). La hoja es la de siempre (`Hoja` de `quickAdd.jsx`, ahora exportada): sin movimiento
  propio. **No escribe nada.**

## 8. Registro de verificación

Se anota cada pasada: comprobaciones ejecutadas y superadas, omitidas, no ejecutables y lo no probado en aparatos reales.

- **2026-12-04 · F4-1/F4-3:** `scripts/test-borrador-horario.mjs` **121/121** (añadida a `verificar.sh`). Pruebas de
  mutación: quitar N-1, la guarda de otros horarios, la comprobación de la base, el estado del horario, el límite de
  pasos, la validación de horas, rehacer, la copia, el plan, el motivo, solo lectura, «no cambió» (también con
  «Sustituir») y el historial no modificable: **todas detectadas**. Sin regresión: funciones finales 75/75, versiones
  134, N-1 90/90, deshacer 51/51, activar 130; `vite build` correcto. **`verificar.sh` completo aún no ejecutado en esta
  rama.** No probado: pantalla (no existe aún), iPhone, Supabase real.
- **2026-12-04 · F4-4:** `scripts/test-borrador-horario.mjs` **159/159** (+ la hoja, la semana, copiar un día y las
  diferencias sin ruido de días añadidos); `scripts/test-asignatura-protegida.mjs` **102/102** (+2: varias asignaturas
  nuevas en una operación). Chromium, `scripts/recorrido-parcial.mjs` desde «Horarios F3 · Mis horarios»: **513/513**,
  con MH3 y MH5 dados la vuelta al editor del borrador (lo editado no se guarda hasta «Revisar y guardar»; antes, la copia
  `confirmacion`) y la sección nueva **MH13** (añadir en dos días, deshacer/rehacer, editar, copiar día, N-1 contra otro
  horario sin escribir nada, guardar con la copia, «Ver la versión anterior», salir con y sin guardar, 320/768/1280 px,
  sin errores de consola). **`verificar.sh` completo: TODO CORRECTO** (Chromium 5035, Motion SEALED, borrador 160 en esa
  pasada); **omitidas** las pruebas contra PostgREST local (sin `HV_PGRST_URL`). No probado: iPhone, Supabase real.
- **2026-12-04 · F4-5:** `scripts/test-borrador-horario.mjs` **183/183** (sección 14: `horasTrasArrastre` y
  `arrastrarEnBorrador`: mover y estirar, se suman desde la hora del borrador, un temblor no es un paso, N-1 al guardar
  con otro horario y dentro del mismo). Motion: f5 106/106, **f8 86/86** (dada la vuelta a tres gestos con guarda, más
  «ningún `pointerdown` sin guarda»), f11 102/102, f15 97/97, **f20 100/100 SEALED**. Chromium parcial (MH13 con el
  apartado «4 bis»: asa y borde con el ratón de Chromium, hora en directo, «arrastrando», nada a medias, deshacer, un
  toque no cambia nada): **76/76**. Mutaciones detectadas: no aplicar el arrastre al soltar (7 fallos en Chromium), sin
  `forzar` en mover (3) y en la duración (1); la de «calcular desde la hora pintada» no es distinguible en una sola
  operación y se cubre con «dos arrastres seguidos se suman». Una primera pasada de `verificar.sh` **cazó un fallo real**
  (la pantalla pasaba `forzar`, contra B-1): corregido llevándolo al motor (`arrastrarEnBorrador`). **`verificar.sh`
  completo: TODO CORRECTO** (Chromium 5050, Motion SEALED, N-1 90/90, borrador 184 en esa pasada); **omitidas** las
  pruebas contra PostgREST local (sin `HV_PGRST_URL`). Otra pasada anterior se cortó por el límite de 30 min de las tareas
  en segundo plano (no por un fallo: 2771 ✓ y ningún ✗ hasta ahí). No probado: el gesto con el dedo en el iPhone (el
  borde de la duración mide 8 px de alto: si cuesta acertarle, se agranda), Supabase real.

- **2026-12-04 · F4-6 (franjas, duplicar, «Vincular con…»):** `scripts/test-borrador-horario.mjs` **223/223**
  (secciones 15 franjas, 16 duplicar, 17 vincular: horas imposibles rechazadas (P15), «Generar franjas» pregunta antes de
  dejar actividades huérfanas, franjas libres por día, duplicar en el mismo día sin pisar, vincular y desvincular con el
  nombre de Estudios, vínculo huérfano). Chromium parcial (MH13 con el apartado «7 bis»: panel de franjas, generar con el
  aviso de 4 huérfanas, error P15, «Tutoría», crear desde una franja libre, quitar y deshacer, duplicar, vincular y
  deshacer, «Salir sin guardar» no escribe nada): **108/108**. **`verificar.sh` completo: TODO CORRECTO** (Chromium 5082,
  Motion F20 SEALED 100/100, borrador 224 en esa pasada, `vite build` correcto); **omitidas** las pruebas contra PostgREST
  local (sin `HV_PGRST_URL`). No probado: el iPhone, Supabase real.

- **2026-12-04 · F4-6 bloque 2 (DC-24, primer paso de «Crear a mano»):** `scripts/test-gestion-horarios.mjs` **234/234**
  (sección 11: `horariosParaCopiar` y `crearCopiaDeHorario`: desactivada y sin fechas también desde uno archivado o con
  fechas, la agenda no cambia, el original y sus clases no cambian, excepciones sin copiar, activarla después pasa N-1,
  rechazos con el mismo estado). Mutación «la copia no se fuerza a desactivada»: **detectada** (5 fallos).
  `scripts/test-mis-horarios-vista.jsx` **96/96** (dos comprobaciones de fuente dadas la vuelta al formulario con
  `copiables`, sin aflojar «un solo formulario» ni «solo lo que calcula una función pura»; +2 nuevas). Chromium parcial
  (MH13 · 7 ter: las cuatro plantillas como botones, elegir, copiar con su nombre, llega desactivada por el escritor
  protegido con las mismas clases e ids nuevos, el original igual, abre el borrador de la copia): **123/123**; su primera
  pasada cazó un aviso de React (`key` dentro de un objeto esparcido), corregido. **`verificar.sh` completo: TODO
  CORRECTO** (Chromium 5097, gestión 235 en esa pasada); **omitidas** las pruebas contra PostgREST local (sin
  `HV_PGRST_URL`). No probado: el iPhone, Supabase real.

- **2026-12-05 · F4-7 (exportar este día o esta semana, imagen y PDF; DC-25 a DC-27):**
  `scripts/test-exportacion-horario.mjs` **69/69** (plan puro del día y de la semana a partir de `lineaDeTiempoDelDia` /
  `semanaDeLaAgenda`, colores con el tinte de la pantalla y contraste 4,5:1 con toda la paleta, nombres de archivo,
  elegir un horario, PDF A4 escrito a mano con su `xref` y rechazos, sin bibliotecas nuevas). Chromium parcial (MH14:
  opciones de la hoja, vista previa con píxeles dibujados, descarga PNG con su firma, PDF de la semana en A4 apaisado,
  elegir un horario, 320 y 1280 px, Escape, `navigator.share` simulado y `AbortError` sin aviso, botón de la Semana,
  nada escrito, consola limpia): **33/33**. La primera pasada completa de `verificar.sh` dio **5 fallos**, todos
  corregidos en la causa: (1) el botón escribía a mano «Preparando…» (Motion F9, F18 y F20 sin sellar) → ahora es
  `estado="cargando"` de `PrimaryButton` con `textoCargando`; (2) dos comprobaciones de la Fase 3 (vistas Día y Semana)
  prohibían «Exportar» porque no existía → **dadas la vuelta**: siguen prohibiendo rango, intervalo, filtro,
  «próximamente» y lo demás, y ahora exigen que «Exportar» sea real (solo con `onExportar`, abre la hoja). Tras corregir:
  vistas 93/93 y 93/93, Motion F9 71/71, F18 86/86, F20 100/100 SEALED, MH14 33/33. Segunda pasada completa de
  `verificar.sh`: **TODO CORRECTO** (Chromium 5127, Motion F20 SEALED 100/100, exportación 70 en esa pasada, `vite
  build` correcto). **Omitidas** las pruebas contra PostgREST local (sin `HV_PGRST_URL`). No
  probado: `navigator.share` real y la hoja de compartir en el iPhone, el aspecto del PDF en Archivos/Fotos, Supabase
  real.

- **2026-12-05 · F4-8 (cierre de la Fase 4):** recorrido funcional en Chromium dentro de `verificar.sh` (todas las
  secciones, con MH13 del editor del borrador y MH14 de exportar). Cierre documental: CHANGELOG, HANDOFF, `docs/02`
  (línea HOR), `docs/03` (C-93 · cierre), `docs/04`, `docs/05` (Ω-H), `docs/claude/11_horarios.md`, `CLAUDE.md` (estado) y
  `package.json` 3.165.0 → **3.166.0**. Sin cambios de código en este bloque. `verificar.sh` completo tras el cierre: **TODO
  CORRECTO** (Chromium 5127, borrador 224, exportación 70, Motion F20 SEALED); **omitidas** las pruebas contra PostgREST
  local (sin `HV_PGRST_URL`). No probado: el iPhone, Supabase real.

## 9. Estado de continuidad y próximo paso exacto

- **Último punto hecho (2026-12-05):** F4-7 subida (`f1c6f83`). F4-8 (cierre de la Fase 4) hecho en documentación y
  versión, con `verificar.sh` completo en verde, y subido con la autorización de Josué (commit del cierre, ver `git log`).
- **Archivos del cierre:** `CHANGELOG.md`, `HANDOFF.md`, `CLAUDE.md`, `package.json`, `docs/02`, `docs/03`, `docs/04`,
  `docs/05`, `docs/claude/11_horarios.md` y este documento.
- **Siguiente:** la Fase 4 queda en manos de Josué (§10, «Lo que decide Josué»). Nada de la Fase 5 sin su encargo.
- **Decisiones:** las de §6 y §7 (hasta DC-27). Abiertas para Josué, sin resolver: las dos cuestiones de diseño de F4-6
  (§6).
- **Riesgos y bloqueos:** sin probar en el iPhone ni contra Supabase real; PostgREST local omitido; la rama no está
  integrada ni publicada (integrar exige antes la instalación en producción, C-90).

## 10. Informe final de la Fase 4 (2026-12-05)

**Estado: 🗂 terminada con limitaciones documentadas.** Rama `claude/horarios-fase4-constructor`, v3.166.0, sin integrar
en `main` (v3.162.0) ni publicar. Commits: `ba0ccf2` (F4-0 a F4-4), `a4577dc` (F4-5), `1ab6175` y `89fe878` (F4-6),
`f1c6f83` (F4-7) y el del cierre (F4-8).

**Hecho, frente al alcance de §2:**

| # | Alcance (§2) | Estado |
|---|---|---|
| 1 | Editor del borrador | ✅ F4-4 (en memoria, C-93 A) |
| 2 | Edición avanzada de actividades | ✅ F4-4 y F4-6 («Vincular con…»); sin categoría (entrega B) |
| 3 | Arrastrar y redimensionar, con botones equivalentes | ✅ F4-5 |
| 4 | Duplicar actividades | ✅ F4-6 |
| 5 | Copiar y vaciar días | ✅ F4-4 |
| 6 | Deshacer y rehacer en el borrador | ✅ F4-1 y F4-4 |
| 7 | Revisar y guardar (palabras, validación, N-1, versión `confirmacion`) | ✅ F4-1, F4-3 y F4-4 |
| 8 | Crear a mano abre el editor | ✅ F4-6 (DC-16, DC-24: plantillas y «Copiar uno de mis horarios») |
| 9 | Exportación visual | ✅ F4-7 (PNG y PDF A4, día o semana, todos o uno) |

**Reglas mantenidas:** N-1 en toda escritura y sin «Ponerlo igualmente»; los horarios nuevos y las copias nacen
desactivados; la agenda no cambia hasta confirmar; versión `confirmacion` antes de escribir; `horarioTop` solo por su
escritor protegido (DEP-35); nada pendiente guardado en el aparato (C-84); ni `forzar` desde pantallas (solo dentro del
borrador, DC-1); Motion SEALED (ningún movimiento propio); sin controles decorativos (regla 8).

**Verificación:** cada bloque con sus pruebas propias y su sección de Chromium (§8); `verificar.sh` completo en verde en
cada bloque y en el cierre. **Omitido:** PostgREST local (sin `HV_PGRST_URL`). **No probado en aparatos reales (R1):** el
iPhone (arrastrar con el dedo, el borde de duración de 8 px, la hoja de compartir, el PDF en Archivos/Fotos), Safari,
Supabase real y la sincronización entre aparatos.

**Limitaciones (no se dan por buenas):**
- Lo del modelo v2 espera a la entrega B, que C-92 deja sin poder empezar: borrador persistente con autoguardado («se
  conservan al salir»), «este día y los siguientes», vigencia por actividad, categorías y `diasOcultos`.
- Dos cuestiones de diseño de F4-6 abiertas (§6).
- R-1 a R-3 (fechas) siguen sin corregir (encargo aparte, desde la Fase 3).
- Anotado sin decidir (no bloquea): la regla de AS F1 al crear una actividad con el nombre de una asignatura (DC-21).

**Lo que decide Josué:** revisar la Fase 4 en el iPhone; las dos cuestiones de F4-6; R-1 a R-3; la instalación en
producción (`supabase/horarios-instalacion.sql`) y la integración en `main`; y cuándo empezar la Fase 5 (importación).
