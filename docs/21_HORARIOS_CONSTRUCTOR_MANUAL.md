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
| F4-5 | Arrastrar y redimensionar con el motor de gestos (y sus botones) | Pendiente |
| F4-6 | Revisar y guardar; Crear a mano → editor | Pendiente |
| F4-7 | Exportación visual (PNG/PDF, D-H7) | Pendiente |
| F4-8 | Recorrido de Chromium, `verificar.sh`, cierre documental | Pendiente |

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

## 9. Estado de continuidad y próximo paso exacto

- **Último punto hecho (2026-12-04):** F4-4 cerrado y verificado (§8); commit local de seguridad autorizado por Josué en
  `claude/horarios-fase4-constructor` (sin push, merge, PR ni despliegue).
- **Siguiente:** F4-5, arrastrar y cambiar la duración con el motor de gestos (extensión dentro de `gestosMotion`, sin
  romper el sellado de Motion; los botones equivalentes ya están en la hoja). Después F4-6 (el editor de siempre en
  Horario → «Editar», franjas en el borrador, «Vincular con…»), F4-7 (exportar PNG/PDF) y F4-8 (cierre).
- **Riesgos y bloqueos:** nada de push sin autorización (el trabajo vive solo en este contenedor más allá del commit
  local); sin probar en el iPhone ni contra Supabase real; PostgREST local omitido en `verificar.sh`.
- **Para seguir:** esperar la autorización de Josué tras el commit (la pidió expresamente).
