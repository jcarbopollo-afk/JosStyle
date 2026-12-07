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

- **Último punto hecho (2026-12-05):** Fase 4 cerrada y subida (`315fa3e`, v3.166.0); auditoría de la Preview (§11);
  **C-1 aplicada, probada y subida** (§12) con la autorización expresa de Josué (commit y push solo a esta rama), con
  `verificar.sh` **en verde** (PostgREST local omitido, sin `HV_PGRST_URL`).
- **Fase 5 (Importación):** se sigue en `docs/22_HORARIOS_IMPORTACION.md` (aún sin commit), con su propio estado de continuidad. Su
  trabajo **no** va en el commit de C-1.
- **Siguiente:** las decisiones de §6 (plantillas, Fase 4) y §11.6 (Supabase de la Preview) siguen abiertas.
- **Riesgos:** §11.6 (la Preview podría estar usando el Supabase de producción: sin comprobar); C-1 no está probada en el
  iPhone ni contra un Supabase real.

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

## 11. Auditoría de la Preview y del bloqueo de edición (2026-12-05)

Encargo de Josué («AUDITORÍA DE PREVIEW Y DIAGNÓSTICO DEL BLOQUEO DE EDICIÓN»): en el vídeo del iPhone, a ratos no aparece
«Editar horario», algunos cambios no se guardan, al recargar sale «Tu cuenta todavía no tiene la protección de los cambios
del horario. Para no guardar nada a ciegas, Horarios no guarda cambios.» y después de recargar la edición cambia.
De solo lectura: ni código, ni commit, ni Vercel, ni Supabase.

### 11.1 Las Previews (despliegues de Vercel registrados en GitHub)

| Commit | Rama (punta en `origin`) | Versión | Estado | URL del despliegue |
|---|---|---|---|---|
| **`315fa3e`** | **`claude/horarios-fase4-constructor`** (F4-8, cierre de la Fase 4) | **3.166.0** | success | **https://jos-style-q2qvsp04u-jcarbopollo-afks-projects.vercel.app** |
| `f1c6f83` | (Fase 4, F4-7) | 3.165.0 | success | https://jos-style-qvkuu4f5j-jcarbopollo-afks-projects.vercel.app |
| `89fe878` | (Fase 4, F4-6 bloque 2) | 3.165.0 | success | https://jos-style-cbrmkt7au-jcarbopollo-afks-projects.vercel.app |
| `1ab6175` · `a4577dc` · `ba0ccf2` | (Fase 4, F4-6 b1 · F4-5 · F4-0 a F4-4) | 3.165.0 | success | `…-rj7e11yvg-…` · `…-6h0qns0rw-…` · `…-o3kfug91c-…` |
| `f26da00` | `claude/horarios-fase3-compacto` (cierre de la Fase 3) | 3.165.0 | success | https://jos-style-hal1ctplw-jcarbopollo-afks-projects.vercel.app |
| `26dfd1e` | (Fase 3, código) | 3.164.3 | success | https://jos-style-jls3yavhn-jcarbopollo-afks-projects.vercel.app |
| `908801c` | `claude/horarios-fase3-audit-my8pb2` | 3.164.3 | success | https://jos-style-rbr0lvhr3-jcarbopollo-afks-projects.vercel.app |
| `f5f8dfe` | `claude/horarios-rediseno` | 3.164.3 | success | https://jos-style-mhh70pkto-jcarbopollo-afks-projects.vercel.app |
| `dcb649e` | `main` (**Production**) | 3.162.0 | success | https://jos-style.vercel.app |

- **La Preview correcta de la Fase 4 es la de `315fa3e`** (la última de la rama). Las de `ba0ccf2` … `f1c6f83` también son de
  la Fase 4 pero de bloques anteriores, y todas dicen **3.165.0**, igual que la Fase 3 (`f26da00`): la versión no
  distingue la Fase 3 de los bloques de la Fase 4. Se distinguen en la pantalla: la Fase 4 completa tiene «Exportar» en
  la cabecera de Día y Semana (F4-7) y «Copiar uno de mis horarios» al crear (F4-6).
- **El aviso del vídeo no puede salir en producción**: `main` (v3.162.0) no tiene el escritor protegido (`git grep` del
  texto: ausente en `main`, presente en `claude/horarios-rediseno`, `…-fase3-compacto` y `…-fase4-constructor`). Josué
  estaba en **una Preview** de una de esas ramas, de la Fase 3 o posterior. **Cuál, sin comprobar**: no se ha podido
  ver el vídeo ni su URL.
- **Sin comprobar desde aquí:** las Previews piden inicio de sesión en Vercel (302 a `vercel.com/sso-api`): no se pueden
  abrir ni leer su código. El alias por rama (`jos-style-git-…`) no resuelve con el nombre deducido; el real solo se ve
  en Vercel. Comprobado: los despliegues, su commit y `success` (API de GitHub), y que **producción**
  (`jos-style.vercel.app`, pública) sirve **3.162.0** con el Supabase **`gbletrhhdppuiwrpoppf`** (leído del paquete
  público de JavaScript, sin la clave).

### 11.2 La causa del aviso (`sin_protocolo`)

- **Condición:** el escritor protegido (`src/lib/escritorOperaciones.js`, `asegurarProtocolo`) llama a
  `rpc/protegido_protocolo`; si el servidor contesta que la función no existe (PGRST202, 42883 o 404 de la ruta,
  `src/lib/supabase.js:448` → `sinFunciones`), bloquea con `sin_protocolo` → `motivoBloqueo()` =
  `horario_protocolo` → `App.jsx` (`aplicarSoloLecturaHorario`) pone Horarios en solo lectura.
- **Quién lo enseña:** `AvisoSoloLecturaHorario` en `HorarioView.jsx` (con `TEXTOS_PROTOCOLO.sin_protocolo` como detalle)
  y el aviso de error de Mis horarios.
- **Qué significa:** **el Supabase al que apunta esa Preview no tiene instaladas las funciones protegidas**
  (`supabase/horarios-instalacion.sql`: R1 + red de rescate + P4). La protección hace lo que debe: **no escribe a ciegas**.

### 11.3 «Editar horario»: cuándo aparece y cuándo no

Se pinta solo si `!soloLectura` (`HorarioView.jsx`, el interruptor del apartado 35). `soloLectura` es, por prioridad:
la guardia de versión de la entrega A; la guardia A-bis (`guardia_comprobando` mientras comprueba al cargar,
`guardia_no_verificable`, `guardia_incidencia_sin_confirmar`); y el escritor protegido (`horario_conflicto` o
`horario_protocolo`). Por eso **dos cosas distintas** lo esconden:
1. **Al cargar, un momento** («Comprobando tu horario»): diseño de la A-bis, también en producción. Normal.
2. **Tras el primer intento de guardar sin las funciones** (`horario_protocolo`): el fallo de §11.4.

### 11.4 Reproducción en el laboratorio local (Chromium, doble de Supabase con `SIN_FUNCIONES`)

Con el doble del recorrido en modo «cuenta sin R1» (404 PGRST202), en una copia del recorrido fuera de `scripts/` (sin
tocar el repositorio ni datos reales):

| Momento | «Editar horario» | Aviso | Llamadas a `protegido_*` |
|---|---|---|---|
| Al abrir Horario (0,3 s y 3 s) | **sí** | no | ninguna |
| «Cambiar nombre y fechas» → Guardar | — | «Tu cuenta todavía no tiene la protección…» | `protegido_protocolo` (404) |
| Volver a Horario | **no** (solo lectura) | sí | — |
| **Recargar** y abrir Horario | **sí otra vez** | no | ninguna |

En la cuenta no cambia nada (correcto). **Es exactamente el vídeo**: se ofrece editar, el primer guardado falla y bloquea,
y al recargar el bloqueo se olvida (vive en memoria, C-84) y vuelve a ofrecerse editar hasta el siguiente intento.

**Conclusión: un problema provoca el otro.** La causa es de infraestructura (la Preview apunta a un Supabase sin la
instalación); el síntoma confuso es un **defecto de código** real: **el protocolo solo se comprueba al primer guardado**,
así que la app ofrece editar algo que no podrá guardar. No hay fallo de inicialización ni de carga; el código de la
Fase 4 funciona como el de la Fase 3 (este camino existe desde R3, en `claude/horarios-rediseno`). En el editor del
borrador (Fase 4), un guardado que falla deja el borrador intacto («Tu borrador sigue intacto»), pero se pierde si se
sale del editor (vive en memoria, C-93 A). **Ninguna sección del recorrido activa `SIN_FUNCIONES`**: este camino no
estaba probado de punta a punta.

### 11.5 Corrección propuesta (sin aplicar: necesita la autorización de Josué)

- **C-1 · Comprobar el protocolo al cargar, no al primer guardado.** Exponer en el escritor una
  `comprobarProtocolo()` que llama a `asegurarProtocolo()` (una **lectura**, `protegido_protocolo`, sin escribir nada) y,
  si el resultado es un bloqueo de protocolo, deja el escritor en `bloqueado` con ese motivo; `App.jsx` la llama al crear
  el escritor. Así, sin las funciones, Horarios entra **desde el principio** en solo lectura con el aviso, sin ofrecer
  «Editar horario» ni dejar hacer cambios que se perderán, y lo mismo tras cada recarga. Sin conexión o sin sesión se
  comporta como ahora (pendiente, no bloqueo). **No quita ninguna protección**: adelanta la misma comprobación.
- **Pruebas:** una sección del recorrido con `SIN_FUNCIONES.activo` (al abrir: aviso y sin «Editar horario»; nada escrito;
  tras recargar, igual; con las funciones, todo como hoy) y casos en `test-escritor-operaciones.mjs`.
- **No arregla la causa:** con C-1, esa Preview seguirá sin poder guardar Horarios. Para probar la edición hace falta
  que la Preview apunte a un Supabase **con la instalación** (§11.6).

### 11.6 Supabase, riesgos y lo que decide Josué

- **Producción** (`jos-style.vercel.app`): `gbletrhhdppuiwrpoppf` ✅ comprobado (paquete público).
- **Preview: sin comprobar.** No hay acceso a Vercel desde la sesión (ni token ni panel) y las Previews piden inicio de
  sesión. **Indicio, no prueba:** el proyecto de pruebas `jyknycylusfqgjyfjhps` recibió la instalación completa en E2-0
  (2026-11-22, la de `df57fba`, idéntica a la de hoy: mismo SQL y `VERSION_PROTOCOLO` 1). Si la Preview apuntara a él
  y la instalación siguiera allí, **no saldría** `sin_protocolo`. Que salga apunta a que la Preview usa un proyecto sin
  la instalación: **probablemente producción** (donde no hay nada instalado), o el de pruebas si se quitó después.
- ⚠️ **Riesgo si la Preview usa producción:** probar en la Preview **escribe en la cuenta real** todo lo que no es el
  horario (Estudios, tareas, ajustes…: `saveData` normal), con código sin publicar. El horario no, porque lo para la
  protección. Hasta comprobarlo, mejor no usar la Preview con datos reales.
- **Cómo comprobarlo (Josué, desde el iPhone):** Vercel → proyecto `jos-style` → Settings → Environment Variables →
  `VITE_SUPABASE_URL`: ver a qué entornos está asignada cada una (Production / Preview) y si el subdominio es
  `gbletrhhdppuiwrpoppf` o `jyknycylusfqgjyfjhps`. Sin copiar la clave anon.
- **Decisiones de Josué:**
  1. ¿Autoriza la corrección C-1 (código + pruebas, en `claude/horarios-fase4-constructor`, sin commit hasta su visto bueno)?
  2. ¿Qué Supabase debe usar Preview? Si debe ser el de pruebas, cambiar la variable de Preview en Vercel (lo hace él, o
     lo autoriza expresamente) y comprobar que la instalación de E2-0 sigue allí (consulta de solo lectura que ejecuta él).
  3. Instalar en producción sigue siendo el paso previo a integrar en `main` (C-90): no se propone como arreglo de la
     Preview.
- **Pruebas que faltan:** la Fase 4 en el iPhone contra un Supabase **con** la instalación; la URL exacta del vídeo
  (no vista).

## 12. C-1 aplicada: el protocolo se comprueba al cargar (2026-12-05, autorizada por Josué; commit y push autorizados)

**Qué hace.** Al crear el escritor protegido, `App.jsx` llama a `w.comprobarProtocolo()`: **una lectura**
(`protegido_protocolo`), sin escribir nada. Según la respuesta:

| Respuesta del servidor | Resultado |
|---|---|
| Protocolo instalado y de la versión esperada | Todo como antes («Editar horario» visible). El primer guardado no vuelve a preguntar. |
| Sin las funciones (PGRST202, 42883, 404 de la ruta) | `bloqueado` · `sin_protocolo` desde el principio: aviso, solo lectura, sin «Editar horario» ni acciones de Mis horarios. Nada escrito. |
| Protocolo distinto, versión antigua o respuesta ilegible (objeto sin sentido) | `bloqueado` con su motivo (`protocolo_distinto`, `version_antigua`, `protocolo_ilegible`), igual que arriba. |
| Sin conexión, sin sesión, error del servidor (500) o respuesta vacía/no objeto | **No bloquea** (pendiente, como antes): el primer guardado vuelve a preguntar; si entonces faltan las funciones, se bloquea. |

El bloqueo dura hasta recargar (como antes); al recargar se vuelve a comprobar. La seguridad no cambia: es **la misma
comprobación**, adelantada; `saveData` sigue rechazando `horarioTop`, el escritor sigue comprobando al guardar.

**Archivos:**
- `src/lib/escritorOperaciones.js`: `comprobarProtocolo()` exportada; `asegurarProtocolo()` comparte una sola pregunta en
  curso (la comprobación de carga y un guardado simultáneo no preguntan dos veces); si ya está bloqueado por protocolo, no
  vuelve a preguntar (antes de este arreglo, una segunda comprobación podía contestar «ok» estando bloqueado).
- `src/App.jsx`: la llamada al crear el escritor.
- `src/views/MisHorariosView.jsx`: **defecto real de la Fase 4 encontrado al probar** — si Horarios pasaba a solo lectura con
  el editor del borrador abierto, la vista lo desmontaba (`sePuedeEditar` a `false`) y **se perdía el borrador**. Ahora el
  editor abierto se mantiene (`borradorAbiertoRef`); guardar sigue rechazado con «Tu borrador sigue intacto».
- `scripts/test-escritor-operaciones.mjs`: sección «F2 · C-1» (instalado, los cuatro bloqueos, sin red, sin sesión, 500,
  sin red al cargar y sin funciones al guardar, comprobación y guardado simultáneos, recarga, cierre en curso, guardia pendiente).
- `scripts/test-app-real.mjs`: `FALLO_PROTOCOLO` en el doble de Supabase y la sección «Horarios C-1» (sufijo `_c1`).

**Pruebas:** Node 154/154 en `test-escritor-operaciones.mjs`; Chromium, sección C-1, 37/37 (instalado; sin funciones; recarga;
ilegible; sin red, 500 e incompleta sin bloquear; vuelta a la normalidad; un guardado del borrador que se bloquea con el
editor abierto: el borrador sigue y no se escribe nada). Mutaciones detectadas: quitar la llamada de `App.jsx` (6 fallos) y
quitar el cerrojo del editor abierto (2 fallos). `verificar.sh` completo: **en verde** (§9).

**Hallazgo previo, documentado y sin corregir (no lo pide C-1):** `snapshotAndSave` pinta el cambio en pantalla
(`setHorarioTop`) antes de que el escritor lo confirme; si ese guardado se bloquea, el cambio no guardado sigue visible
hasta recargar (en «Revisar» aparece como «cambió mientras tanto»). Con C-1 este caso queda casi cerrado (el bloqueo llega
antes de poder editar); solo se da si las funciones desaparecen a mitad de sesión.

**Lo que no está probado (R1):** el iPhone; un Supabase real (el doble de Chromium imita PostgREST, no lo es); que la
Preview apunte al proyecto de pruebas (sigue §11.6). **C-1 no hace que esa Preview pueda guardar**: solo hace que lo diga
desde el principio.

## 13. El aviso «sin protección» en la Preview de la Fase 5 (2026-12-05, investigación sin cambios de código)

Josué, en la Preview de `44e736e` (v3.167.0): al entrar en Horarios sale «Tu cuenta todavía no tiene la protección de
los cambios del horario…», desaparece «Editar horarios» y no se guarda nada.

### 13.1 Qué comprobación lo provoca (código)

- `App.jsx` llama a `w.comprobarProtocolo()` al crear el escritor (C-1). Esta función llama a `asegurarProtocolo()` →
  `transporte.protocolo()` → `rpc/protegido_protocolo` (`src/lib/supabase.js:480`), que es **una lectura**.
- `llamarProtegido` (`src/lib/supabase.js:448`) solo devuelve `sinFunciones` con **PGRST202, 42883 o un 404 de la ruta**.
  `motivoDeTransporte` lo convierte en `sin_protocolo` → `bloquear('sin_protocolo')` → `motivoBloqueo()` =
  `horario_protocolo` → `aplicarSoloLecturaHorario` → aviso y sin «Editar horarios».
- **Sin conexión, sin sesión (401/JWT) o un error del servidor NO dan este aviso**: quedan pendientes y no bloquean.
  Por eso este texto en concreto solo sale cuando el servidor contesta que la función **no existe**.
- **El código hace lo que debe:** `test-escritor-operaciones` 154/154 y recorrido parcial «Horarios C-1» 37/37 (hoy). No
  hay fallo de clasificación ni de inicialización que corregir. Quitar o aflojar esta comprobación rompería C-1 y DEP-35.

### 13.2 La base de datos

- **Producción `gbletrhhdppuiwrpoppf`** (la URL y la clave publicable se han leído del paquete público de
  `jos-style.vercel.app`; la clave no se muestra ni se guarda). Se han hecho dos llamadas anónimas de solo lectura, sin
  sesión y sin escribir nada:
  - `rpc/protegido_protocolo` → **HTTP 404, PGRST202** «Could not find the function public.protegido_protocolo».
  - Como control, una función inventada → la misma respuesta.
  - PGRST202 sale de la caché de esquema de PostgREST, que no depende de permisos: una función instalada pero sin
    permiso para `anon` daría 42501 (permiso denegado), no 404.
  - **Conclusión: en producción el protocolo protegido NO está instalado.** Cuadra con lo documentado («en producción,
    nada instalado»; la instalación D3/C-90 sigue pendiente).
- **Pruebas `jyknycylusfqgjyfjhps`:** recibió la instalación completa en E2-0 (2026-11-22). **Sin comprobar hoy**: no hay
  clave publicable de ese proyecto en la sesión ni en el repositorio (`.env.local` es un ejemplo) y no se ha buscado otra.

### 13.3 A qué Supabase apunta la Preview

- **Sin comprobar directamente:** la Preview pide inicio de sesión en Vercel (302 a `vercel.com/sso-api`), así que no se
  puede leer su paquete, y las variables de entorno de Vercel no se ven desde la sesión.
- **Deducción, que no prueba:** el aviso exige que el Supabase de la Preview conteste «la función no existe». Producción
  contesta exactamente eso; el de pruebas tenía la instalación. Por eso lo más probable es que **la Preview apunte a
  producción**. La otra posibilidad es que apunte al de pruebas y la instalación de E2-0 ya no esté.
- ⚠️ **Si apunta a producción:** todo lo que no es el horario (Estudios, tareas, ajustes…) se guarda en la cuenta real
  desde la Preview. El horario no, porque lo para la protección.

### 13.4 Causa exacta

**Es infraestructura, no código.** El Supabase de la Preview no tiene las funciones `protegido_*`
(`supabase/horarios-instalacion.sql`), y C-1 lo detecta al cargar y pone Horarios en solo lectura, como estaba diseñado.
La edición de Horarios **no puede funcionar** en esa Preview hasta que se cumpla una de dos condiciones:
- **(a)** que la Preview apunte al Supabase de pruebas con la instalación;
- **(b)** que se instale el protocolo en el Supabase al que apunta.

Si ese es producción, la instalación es el paso C-90 previo a integrar en `main` y no se propone como arreglo de la
Preview.

### 13.5 Lo que haría falta (todo necesita a Josué; nada hecho)

1. **Comprobar el destino de la Preview (solo leer):**
   - Ve a Vercel → proyecto `jos-style` → Settings → Environment Variables → `VITE_SUPABASE_URL`.
   - Mira qué valor tiene asignado el entorno **Preview** y si su subdominio es `jyknycylusfqgjyfjhps` o
     `gbletrhhdppuiwrpoppf`. No copies la clave.
2. **Si es producción**, la opción recomendada es que Josué cambie (o autorice cambiar) las dos variables del entorno
   **Preview** al proyecto de pruebas:
   - `VITE_SUPABASE_URL`;
   - `VITE_SUPABASE_ANON_KEY`.

   Después hay que volver a desplegar la Preview, porque Vite fija las variables al construir. Para eso basta un nuevo
   despliegue de la rama desde Vercel; no hace falta commit.
3. **Comprobar el proyecto de pruebas.** Con la sesión de Josué en su editor SQL, ejecutar la consulta de solo lectura
   `select public.protegido_protocolo() -> 'reglas';` (la de `supabase/horarios-instalacion.sql`, paso 3). Si da error
   «function does not exist», hay que reinstalar allí `supabase/horarios-instalacion.sql` con su autorización expresa.
4. **Instalar en producción:** no como arreglo de la Preview. Es C-90 (antes de integrar en `main`), con su
   autorización y su vuelta atrás.

### 13.6 Punto de continuidad

- **Estado de la edición de Horarios en la Preview:** en solo lectura por diseño (C-1). No se pierde nada: la protección
  hace lo que debe.
- **Cambios:** ninguno en el código, en Vercel ni en Supabase; solo esta sección (sin commit).
- **Siguiente paso:** esperar a que Josué compruebe la variable del paso 1 y decida entre 2 y 3. Hasta saberlo, no usar
  la Preview con datos reales.

### 13.7 Intento de leer el destino desde los recursos públicos de la Preview (2026-12-06, solo lectura)

- **Preview investigada:** `https://jos-style-7afvgwbhm-jcarbopollo-afks-projects.vercel.app` (`44e736e`, v3.167.0).
- **Resultado: no se ha podido determinar.** **Todas** las rutas de la Preview contestan **302 a `vercel.com/sso-api`**
  (la protección de despliegues de Vercel). Es así también para los archivos estáticos:
  - `/`, `/index.html` y `/manifest.webmanifest`;
  - `/assets/index-BT19Erdt.css`, un nombre real del build;
  - `/ocr/spa.traineddata.gz`.

  No se llega a ningún JavaScript compilado, así que no se puede leer `VITE_SUPABASE_URL`. El alias por rama
  (`jos-style-git-…`) no resuelve (502, sin DNS público).
- **La aplicación no enseña el host de Supabase** en ninguna pantalla (`grep` en `src/`), así que tampoco se ve desde
  dentro.
- **Se mantiene lo de §13.3 como deducción, no como prueba:** lo más probable es producción.
- **Alternativas, todas de Josué y de solo lectura:**
  1. **El código del despliegue en Vercel (recomendada).** Ve a Vercel → proyecto → Deployments → este despliegue →
     pestaña *Source* (o *Output*, la que esté). Abre `assets/index-….js` y busca `supabase.co`. El subdominio que
     aparezca delante es el proyecto: `jyknycylusfqgjyfjhps` es pruebas y `gbletrhhdppuiwrpoppf` es producción. No hay
     que copiar nada más.
  2. **Desde Safari, con la sesión de Vercel ya iniciada en la Preview.** Abre directamente la URL de
     `/assets/index-….js`; el nombre exacto sale en el código fuente de la página o en la pestaña *Output*. Busca
     `supabase.co` igual que en la opción 1.
  3. **Indicio débil.** Entra en la Preview con tu cuenta, **sin guardar nada**. Si salen tus datos reales (Estudios,
     tareas…), apunta a producción. No es concluyente si tienes la misma cuenta en los dos proyectos.
  4. **Enlace para compartir.** El botón *Share* del despliegue genera un enlace temporal que salta la protección; con
     él se podría repetir esta lectura desde la sesión. Crear ese enlace es una acción en Vercel y la decide Josué.
- **Sin cambios:** ni Vercel, ni Supabase, ni código, ni datos. Nada de commit.

### 13.8 Segundo intento con el enlace «Share» de Vercel (2026-12-06, solo lectura)

- **Enlace probado:** `https://jos-style-git-claude-horarios-abe5ec-jcarbopollo-afks-projects.vercel.app`, copiado
  por Josué desde Vercel → *Share* sin cambiar permisos. Es el **alias de la rama**, y no lleva el parámetro de acceso
  temporal (`?_vercel_share=…`) que añade Vercel cuando genera un enlace que salta la protección.
- **Resultado: tampoco se ha podido determinar.**
  - `curl` contesta **302 a `vercel.com/sso-api`**.
  - En Chromium (Playwright) acaba en **`vercel.com/login`** («Login – Vercel») y no carga ningún script de la aplicación.
  - **La sesión de Claude no tiene inicio de sesión en Vercel** (ni token ni cookies), así que no hay ninguna «sesión
    autenticada de Vercel» desde la que leer. No se ha intentado sortear la protección.
- **La alternativa más sencilla sigue siendo la de §13.7.1:** que Josué, ya dentro de Vercel, abra el despliegue →
  *Source*/*Output* → `assets/index-….js`, busque `supabase.co` y diga solo el subdominio.
  - Otra opción: que el enlace *Share* que copie sea el que **termina en `?_vercel_share=…`**. Si el panel no lo
    ofrece, generarlo puede exigir activar algo en Vercel, y eso lo decide él.
- **Sin cambios:** ni Vercel, ni Supabase, ni código, ni datos; sin commit.

### 13.9 Tercer intento: vías locales y metadatos del despliegue (2026-12-06, solo lectura)

- **Despliegue:** commit `44e736eea7a184171bf216c04370dadee80486e6`, entorno *Preview*, creado por `vercel[bot]`, estado
  `success`. Página de inspección en Vercel, sacada del estado del commit en GitHub:
  `https://vercel.com/jcarbopollo-afks-projects/jos-style/3JtEnFLV7zcyWYXiGhQTyAbSPfNi`.
- **Vías comprobadas, ninguna da el proyecto:**
  1. **Vercel CLI:** no está instalada. No hay credenciales de Vercel en la sesión (ni `~/.vercel`, ni
     `com.vercel.cli`, ni variables `VERCEL_*`/`VITE_*`, ni `.vercel/` en el repositorio).
  2. **API de Vercel:** sin token contesta **403**. La página de inspección exige iniciar sesión en Vercel.
  3. **Metadatos de GitHub** (despliegue, sus estados, estado del commit y *check-runs*): solo dan entorno, SHA, estado y
     enlaces. El `payload` va vacío y no hay ningún dato de la configuración.
  4. **La Preview y su alias:** protegidos (§13.7 y §13.8).
  5. **Diagnóstico en el repositorio:** no hay ninguno que muestre el host de Supabase. Solo `src/lib/supabase.js:19-20`
     lee `VITE_SUPABASE_URL`/`VITE_SUPABASE_ANON_KEY`, y ninguna pantalla lo enseña. `.env.local` es un ejemplo
     (`ejemplo.supabase.co`).
  6. **Compilación local:** **no sirve como prueba**. No hay forma de demostrar que usaría las mismas variables que el
     despliegue.
- **Resultado: no identificado.** No se da por hecho «producción» por compartir el error (la deducción de §13.3 sigue
  siendo solo eso).
- **El único paso pendiente, de Josué y de solo lectura:**
  1. Ya dentro de Vercel, abre la página de inspección de arriba → pestaña *Source* (u *Output*) → `assets/index-….js`.
  2. Busca `supabase.co` y comunica **solo el subdominio** que va delante.
- **Sin cambios:** ni Vercel, ni Supabase, ni código, ni datos; sin commit.

### 13.10 Corrección de la conexión de la Preview (2026-12-06, autorizada por Josué; EN CURSO, parada)

- **Diagnóstico de partida (Josué, leído en el JavaScript de la Preview):** la Preview apunta a **producción**
  (`gbletrhhdppuiwrpoppf`).
- **Autorizado:** cambiar `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` **solo en Preview** al proyecto de pruebas
  `jyknycylusfqgjyfjhps`, crear un despliegue Preview nuevo y comprobarlo. **No autorizado:** tocar Production,
  ejecutar SQL o instalar funciones, cambiar datos, hacer merge o PR, cambiar `main` ni publicar.
- **Credenciales, por el formulario seguro del entorno** (el valor nunca pasa por el chat ni por la sesión):
  - Token de Vercel para `api.vercel.com`: **funciona**, con alcance del proyecto `jos-style`.
  - Token para `api.supabase.com`: **rechazado** (401 «JWT could not be decoded», dos veces, con un minuto entre una y
    otra). Lo guardado no es un token personal de Supabase válido; los válidos empiezan por `sbp_`.
- **Configuración actual de Vercel, leída sin valores:** son dos entradas *sensitive*, cada una con destino
  `['production', 'preview']`, sin rama:
  - `VITE_SUPABASE_URL`, id `2wLqaR52…`;
  - `VITE_SUPABASE_ANON_KEY`, id `BKavaWvg…`.
- **Plan para tocar solo Preview:**
  1. En cada entrada existente, quitar `preview` del destino sin reenviar su valor: queda solo en Production, con el
     mismo id y el mismo valor.
  2. Crear dos entradas nuevas, solo para `preview`, con la URL y la clave publicable de pruebas.
  3. Lanzar un despliegue Preview nuevo de `44e736e`.
  4. Leer su JavaScript para confirmar `jyknycylusfqgjyfjhps`.
  5. Consultar el protocolo en pruebas, solo lectura y sin sesión: 404 PGRST202 = falta; 401/403 42501 = instalado.
- **Estado: nada cambiado todavía** en Vercel ni en Supabase. Production y Preview siguen como estaban, con la Preview en
  solo lectura en Horarios, que es lo seguro.
- **Lo que hace falta para seguir:** que Josué cree un token personal en Supabase (cuenta → *Access Tokens*, empieza por
  `sbp_`) y lo ponga en el secreto de red de `api.supabase.com` del entorno de Claude. El otro camino es que él mismo
  ponga en Vercel las dos variables de Preview; en ese caso Claude hace el resto.
- **Actualización (2026-12-06, segundo token de Supabase, `sbp_`):** el token nuevo **es válido**, pero solo ve
  **un** proyecto: `gbletrhhdppuiwrpoppf` (producción, `ACTIVE_HEALTHY`).
  - Pedir las claves de `jyknycylusfqgjyfjhps` → **403**, «sin privilegios».
  - El proyecto de pruebas está en **otra cuenta u organización** de Supabase: el «Supabase independiente» de E2-0.
  - Sobre producción solo se ha hecho la lista de proyectos (lectura). Nada más.
  - **Sigue sin cambiarse nada** en Vercel ni en Supabase.
  - **Para seguir hace falta** el token `sbp_` de la cuenta **dueña del proyecto de pruebas**, que sustituya al actual
    en el formulario de `api.supabase.com`. La otra vía es la opción B de arriba: que Josué ponga las dos variables de
    Preview en Vercel.
  - Recomendación: revocar el token actual, que solo da acceso a producción, en cuanto deje de hacer falta.

### 13.11 Corrección aplicada: la Preview apunta a pruebas (2026-12-06, autorizada por Josué)

- **Credencial de Supabase:** un tercer token `sbp_`, de la cuenta dueña del proyecto de pruebas, guardado por el
  formulario seguro. Solo ve `jyknycylusfqgjyfjhps`. Se leyó la lista de claves y se conservó **solo la publicable** (la
  misma clase de clave que usa producción) en un archivo temporal privado, borrado al terminar. Las claves secretas no
  se han usado ni guardado. Ninguna clave aparece en el chat, en los registros ni en este documento.
- **Protocolo en pruebas, comprobado sin sesión y de solo lectura:**
  - `protegido_protocolo`, `protegido_estado`, `protegido_leer`, `protegido_copia_vista` y `protegido_espacio`
    contestan **42501, «permission denied»**: la función existe y está cerrada para `anon`, como manda
    `horarios-instalacion.sql`.
  - Como control, una función inventada contesta **PGRST202**.
  - No se han llamado `protegido_aplicar` ni `protegido_copia_eliminar`, que escriben.
  - **Conclusión: la instalación de E2-0 sigue en pruebas.** En producción falta (§13.2).
- **Vercel, antes → después** (todas las entradas *sensitive* y sin rama; no se ha leído ni enviado ningún valor de
  Production):

  | Entrada | Antes | Después |
  |---|---|---|
  | `VITE_SUPABASE_URL` id `2wLqaR52…` | production + preview | **solo production** (mismo id, mismo valor, no reenviado) |
  | `VITE_SUPABASE_ANON_KEY` id `BKavaWvg…` | production + preview | **solo production** (mismo id, mismo valor, no reenviado) |
  | `VITE_SUPABASE_URL` id `KMInJF1m…` | — | **nueva, solo preview** → `https://jyknycylusfqgjyfjhps.supabase.co` |
  | `VITE_SUPABASE_ANON_KEY` id `YHDN9zMm…` | — | **nueva, solo preview** → la clave publicable de pruebas |

- **Production intacta:**
  - Sus dos entradas conservan id, tipo y valor; solo se les quitó el destino `preview`.
  - No se ha hecho ningún despliegue de producción: el último sigue siendo `dpl_4zMFjhV4…`, de antes de hoy.
  - `jos-style.vercel.app` sigue sirviendo un paquete con `gbletrhhdppuiwrpoppf`.
- **Despliegue Preview nuevo**, creado por la API de Vercel desde GitHub; no hay commit nuevo:
  - id `dpl_2eRCFnUPanHgDXbU25PgeYosAvJ6`, rama `claude/horarios-fase4-constructor`, SHA
    `44e736eea7a184171bf216c04370dadee80486e6`, estado **READY**, destino Preview (no producción);
  - **v3.167.0**: C-1 y Fase 5;
  - URL: `https://jos-style-hzh8ay24g-jcarbopollo-afks-projects.vercel.app`;
  - el alias de la rama `jos-style-git-claude-horarios-abe5ec-jcarbopollo-afks-projects.vercel.app` apunta ahora a
    este despliegue.
- **JavaScript compilado, leído desde los archivos de salida del despliegue por la API de Vercel:**
  - El nuevo (`assets/index-DiCTpbUY.js`) contiene **solo `jyknycylusfqgjyfjhps`** y la versión 3.167.0.
  - Control: el antiguo (`dpl_3JtEnFLV…`, `assets/index-D3Q8itkn.js`) contiene `gbletrhhdppuiwrpoppf`. **La URL
    antigua `jos-style-7afvgwbhm-…` sigue apuntando a producción**, porque un despliegue no cambia: no hay que usarla.
- **Lo que sigue sin probar (R1):**
  - Iniciar sesión en la Preview nueva: hace falta una cuenta **en el proyecto de pruebas**, que es distinto del de
    producción. Si no existe, se crea desde la propia app en ese proyecto; sus datos son de prueba.
  - Que C-1 deje editar con sesión: el protocolo con sesión, `protegido_protocolo() -> 'reglas'`, no se ha llamado
    porque hace falta un usuario.
  - Guardar un horario de prueba de punta a punta.
  - Todo en Safari en el iPhone.
- **Credenciales guardadas en el entorno de Claude (JC LIFESTYLE):** el token de Vercel y el token `sbp_` de la cuenta
  de pruebas. Recomendado: revocarlos (y también el `sbp_` de la cuenta de producción del segundo intento) cuando ya no
  hagan falta.
- **Sin cambios:** Supabase (ni SQL ni datos), `main`, código, ni commit ni push.
