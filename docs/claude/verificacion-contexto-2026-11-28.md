# 22 · Verificación del sistema de contexto compacto

> 📁 **Trasladado el 2026-11-28** desde `docs/22_VERIFICACION_CONTEXTO_COMPACTO.md` a `docs/claude/`, con autorización de Josué: C-91 (B1) reserva
> `docs/21` para `docs/21_HORARIOS_CONSTRUCTOR_MANUAL.md`. El contenido no ha cambiado salvo las rutas a los dos informes.

> Fecha: 2026-11-28. Rama local: `claude/verify-supabase-secrets-vpstp8` (no existe en el remoto).
> **Solo comprobación.** El único archivo creado es este. No se ha tocado ningún otro, ni commit, push, PR, merge,
> despliegue ni Supabase.

## Veredicto

**El sistema compacto funciona, pero tiene dos fallos que hay que arreglar antes de retomar Horarios:**

1. 🚨 **Las reglas propias de Horarios no están ni en el `CLAUDE.md` compacto ni en `docs/claude/`.** El troceado se hizo
   desde el `CLAUDE.md` de `main`, y el de `claude/horarios-rediseno` (v3.164.3) tiene unos 3 100 caracteres más que
   se han quedado fuera: separación laboratorio/producción, scripts SQL prohibidos en producción y quién escribe
   `horarioTop` (§2.3).
2. 🚨 **La migración entera está sin commit**, en una rama que solo existe en este contenedor (§4). Si se recicla el
   contenedor, se pierde.

## 1. Qué `CLAUDE.md` se ha cargado

| | Valor |
|---|---|
| Archivo cargado | `/home/user/JosStyle/CLAUDE.md` (el único del proyecto; no hay `~/.claude/CLAUDE.md`) |
| Tamaño | **182 líneas · 13 544 bytes · ~6,5 k tokens** (medido por `/context`: «Memory files 6.5k», 2,2 %) |
| Antes | 4 587 líneas · 423 417 bytes en `HEAD` (~206 700 tokens según `docs/claude/auditoria-contexto-2026-11-27.md`) |
| Estado en git | **modificado sin commit** (`git diff --stat`: +156 / −4 561) |

La copia de `CLAUDE.md` que hay en el scratchpad de otra sesión (`…/1e6c8a3a…/scratchpad/copia-horarios-df57fba/`)
no se carga: está fuera del proyecto.

## 2. Reglas críticas

| Bloque | ¿En el `CLAUDE.md` compacto? | Dónde está el texto completo |
|---|---|---|
| Seguridad y privacidad | ✅ Sección «Seguridad, privacidad y datos»: sin secretos en el frontend, RLS `auth.uid() = user_id`, `currentState` sin `estiloHombre` ni piel ni notas privadas, DA-09, fotos como camino, papelera. Reglas 6 y 7 (Relación, IA). | `docs/claude/02_…`, `docs/01` §11 |
| Supabase: solo Josué ejecuta SQL | ✅ «Solo Josué puede: ejecutar SQL (se le da el texto exacto y una consulta de comprobación)». | `docs/claude/03_…` |
| **Supabase: pruebas (laboratorio) frente a producción** | ❌ **No está.** Ver §2.3. | Solo en la rama `claude/horarios-rediseno` |
| Git, ramas, commits, pushes, despliegue | ✅ Sección «Git, `main` y producción»: Vercel desde `main`, `fetch` + rebase antes de construir y de empujar, a `main` solo con `verificar.sh` en verde, Imagen personal necesita su autorización, prohibiciones de `.claude/settings.json`. | `docs/claude/01_…` (dos sesiones en `main`), `docs/claude/03_…` |
| Verificaciones obligatorias | ✅ «Terminado es `bash scripts/verificar.sh` en verde», sección «Verificación» (R1, `test-app-real`, «se ve y se usa»), `test-motion-f20` SEALED. | `docs/claude/04_…` |
| Decisiones funcionales de Horarios | ⚠️ **Parcial.** Solo «Horario Top … cerrado» y tres filas de la tabla temática que apuntan a lecciones antiguas (HT F1–F12). Nada del rediseño (D-H*, D1 b, D2, D3, C-90, DEP-35, E2-0). `docs/17`–`20` no aparecen en la tabla de documentación ni en `docs/00_INDICE.md`. | `docs/17`–`20`; en `main` el `docs/19` llega a §18.12; §18.14–§18.20 y C-90/DEP-35 en `docs/03` solo en la rama |
| Autonomía, avisos y fases | ✅ Regla 49 matizada («no me preguntes»), «una fase cada vez», encadenar con `send_later`, aviso `PushNotification` («JosStyle ·», < 200 caracteres, una vez), «al terminar una fase» (6 pasos). | `docs/claude/03_…`, `docs/claude/04_…` |

### 2.1 Desfases de estado en el `CLAUDE.md` compacto

- Dice **v3.161.3**; `main` está en **v3.162.0** (Horarios Fase 4, entregas A y A-bis, PR #6) y
  `claude/horarios-rediseno` en **v3.164.3**.
- «Ramas activas» nombra Fitness e Imagen personal, **pero no `claude/horarios-rediseno`**, que va 12 commits por
  delante de `main` (E1, E1-R · R1–R5, correcciones F-1…F-3 y C-89, bloque 1).

### 2.2 Permisos de `.claude/settings.json`

Las entradas `mcp__Claude_Code_Remote__send_later` / `update_trigger` / `get_session`… no coinciden con el nombre
real de las herramientas en esta sesión (`mcp__claude-code-remote__…`), así que **esas autorizaciones probablemente no
se aplican** y pueden pedir confirmación. `PushNotification` tampoco está en la lista. No bloquea; se anota.

### 2.3 Lo de Horarios que falta (texto del `CLAUDE.md` de `claude/horarios-rediseno`)

- La protección se instala con `supabase/horarios-instalacion.sql`, **generado** por
  `scripts/generar-instalacion-horarios.mjs` y nunca editado a mano: R1 + red de rescate (solo `horarioTop`, D1 b) + P4,
  en una transacción y **antes** de publicar (D3). E1-L descartado (D2); E1-S/E1-P aplazados.
- ⛔ **En producción están prohibidos** `horarios-protegido-deshacer.sql` (borra todas las copias) e instalar
  `horarios-regla-revision.sql` (`docs/19` §18.20, C-90).
- **Nada se activa en un Supabase alojado sin su autorización (E2-0)**: primero uno independiente y después producción.
- 🛡 **`horarioTop` solo lo escribe su escritor protegido** (`src/lib/escritorOperaciones.js`); `saveData` lo rechaza
  (DEP-35). Un cambio que toque el horario y Estudios o la papelera va en **una** operación
  (`guardarOperacionProtegida` de `App.jsx`).
- Excepción H-18 a «Horario Top no va a Supabase»: las copias apartadas y el registro de operaciones
  (`supabase/horarios-protegido.sql`, C-87).

**Propuesta (no aplicada):** cuando se trabaje desde `claude/horarios-rediseno`, añadir al `CLAUDE.md` compacto un
bloque «Horarios» de ~10 líneas con lo anterior, poner la rama en «Ramas activas», añadir `docs/17`–`20` a la tabla de
documentación y guardar el `CLAUDE.md` completo de esa rama en `docs/claude/` como segunda copia íntegra.

## 3. Documentos auxiliares de `docs/claude/`

- Están los 13 archivos (`00_INDICE`, `00_cabecera`, `01`…`10`, `CLAUDE.original-2026-11-27.md`) y se leen bien.
- **Integridad comprobada:** concatenar los trozos da el sha256
  `3fbedddf40aae3b9023cea97d187e1636f9d0bf4ade5437075b0c1eec70356c4`, igual que la copia íntegra y que el índice.
  No se ha perdido ni un byte del original.
- El original es el `CLAUDE.md` de **`main`** más las 13 líneas del aviso `PushNotification`. No es el de
  `claude/horarios-rediseno` (§2.3).
- No se cargan solos: no se llaman `CLAUDE.md` y nada los importa con `@`. Se recuperan con la tabla temática del
  `CLAUDE.md` o con `docs/claude/00_INDICE.md`.

## 4. Cambios pendientes: no se ha perdido nada, pero está en riesgo

| | Estado |
|---|---|
| `CLAUDE.md` compacto | Modificado, **sin commit** |
| `docs/claude/` (13 archivos, ~850 KB) | **Sin seguimiento** |
| `docs/21_AUDITORIA_CONTEXTO_CLAUDE_MD.md` (hoy `docs/claude/auditoria-contexto-2026-11-27.md`) | **Sin seguimiento** |
| `docs/22_…` (este; hoy `docs/claude/verificacion-contexto-2026-11-28.md`) | Nuevo, sin seguimiento |
| Rama local | `claude/verify-supabase-secrets-vpstp8` = `origin/main` (`dcb649e`), 0/0. **No existe en el remoto** |
| `git stash` | Vacío |
| `origin/main` | `dcb649e` · v3.162.0, intacto |
| `origin/claude/horarios-rediseno` | `f5f8dfe` · v3.164.3, 12 commits por delante de `main` y 1 por detrás (el merge del PR #6), intacto |
| Otras ramas remotas | Intactas (fitness-rediseno, imagen-personal-integracion/fase-a, chatbots-fase-2x…) |

No se ha sobrescrito nada. El riesgo es que **todo el trabajo de compactación vive solo en este contenedor**.

## 5. Contexto actual y riesgos de volver a llenarlo

Al empezar la sesión: **73,5 k / 300 k (25 %)**. `CLAUDE.md` ocupa 6,5 k (antes ~206 k). Lo fijo que queda lo pone el
entorno, no el proyecto: herramientas del sistema y MCP (~54 k) y diferidas (~45 k).

Lo que **sí puede volver a llenar el contexto**:

1. **Archivos gigantes del proyecto**: `CHANGELOG.md` 1,37 MB, `HANDOFF.md` 794 KB (**una sola línea de 72 299
   caracteres**), `docs/07` 433 KB, `docs/04` 304 KB, `docs/claude/CLAUDE.original…` 425 KB, `docs/claude/06_…` 149 KB y
   `08_…` 112 KB. El paso «al terminar una fase» obliga a editar `CHANGELOG`, `HANDOFF`, `docs/02`, `04` y `05`: hay que
   hacerlo con `grep -n` + `Read` con `offset`/`limit` o con `sed`/heredoc, **nunca leyéndolos enteros**.
2. **Salidas largas de `verificar.sh`** y del recorrido en Chromium: mandarlas a un log y leer solo el resumen y los
   fallos.
3. **Volver a meter un diario de lecciones en `CLAUDE.md`**: lo nuevo va a `docs/claude/` o a la documentación del
   módulo, y en `CLAUDE.md` como mucho una línea.
4. **Fusionar `claude/horarios-rediseno` sin cuidado**: su `CLAUDE.md` es el largo (~424 KB). Un merge o rebase que lo
   traiga **devuelve los ~206 k tokens**. Ese `CLAUDE.md` debe resolverse a favor del compacto (con el bloque de §2.3).

## 6. Sobre «retomar la Fase 3 de Horarios»

> ⚠️ **Corrección (2026-11-28, parte 2): este apartado estaba mal.** Leía `docs/20` de `main`, que da la Fase 3 por
> cerrada, pero **C-91** (decidida por Josué el 2026-11-22, `docs/03` de `claude/horarios-rediseno`) dice que la Fase 3
> **comprende diseño e implementación**: diseño hecho e implementación pendiente. **Retomar la Fase 3 es correcto.** El
> texto original se conserva debajo como registro.

Según `docs/20`, **la Fase 3 (diseño de interfaz) está cerrada desde el 2026-11-09** («Fase 3 de 8 terminada»). Lo que
viene después ya existe: Fase 4 entregas A/A-bis en `main` y E1 / E1-R / bloque 1 en `claude/horarios-rediseno`,
pendiente de la autorización E2-0. Antes de seguir hay que confirmar **qué paso quiere retomar Josué y desde qué rama**.

---

# Parte 2 · Recuperación de las reglas de Horarios (2026-11-28)

> Rama local `claude/verify-supabase-secrets-vpstp8` (base `origin/main` = `dcb649e`). Sin cambiar a `main`, sin commit,
> push, PR, merge, despliegue ni SQL, y **sin tocar código de la aplicación**. **Ninguna fase de Horarios empezada.**

## Resultado

**Hecho.** Las reglas de Horarios están en el `CLAUDE.md` compacto y en un auxiliar nuevo, las dos copias íntegras se
conservan y **`verificar.sh` da TODO CORRECTO**. Además apareció y se arregló **un fallo de la compactación anterior**:
`test-motion-f20` estaba en rojo (3/100) porque el compacto había reescrito en minúsculas las cuatro marcas literales que la
prueba busca en `CLAUDE.md` (`reglasSinEscribir`). Con la versión de la parte 1, `verificar.sh` **no habría estado en verde**.

## Qué tenía el `CLAUDE.md` de `claude/horarios-rediseno`

- Comparado con el de `main`, **20 líneas distintas**: el bloque de Estado (v3.164.3, E1, E1-R R1–R5, C-89, F-1…F-3, bloque 1,
  la instalación generada, los dos SQL prohibidos en producción, E2-0, el escritor protegido de `horarioTop`) y la excepción
  H-18 en «Seis cosas». Lo demás es idéntico, salvo que **a la rama le faltan las 13 líneas del aviso `PushNotification`**.
- Las otras reglas críticas no estaban en ese `CLAUDE.md`, sino en `docs/03` y `docs/17` de la rama: **C-91** (fases),
  **C-84** (nada pendiente en el aparato), **C-90** (D1 b, D2, D3, D5 y vuelta atrás), **DEP-31/34/35** (escritores
  protegidos) y `docs/17` §15 (regla de trabajo). También se han incorporado.

## Archivos modificados o creados

| Archivo | Cambio |
|---|---|
| `CLAUDE.md` | Estado y versiones reales; rama de Horarios en «Ramas activas»; Horarios en «Pendiente»; Horarios añadido a la excepción de «se sube sin pedir permiso»; los tres escalones de Supabase; **sección nueva «Horarios»** (9 viñetas); excepción en «Encadenar sin parar»; filas nuevas en las dos tablas; **marcas literales del sellado de Motion** |
| `docs/claude/11_horarios.md` | **Nuevo.** Diferencias literales con el `CLAUDE.md` de la rama, escalones de Supabase, fases C-91 con su estado, reglas de código y ramas/versiones |
| `docs/claude/CLAUDE.horarios-rediseno-original-2026-11-22.md` | **Nuevo.** Copia byte a byte del `CLAUDE.md` de `f5f8dfe` (sha256 `b7075cfc…bc319b`, 426 260 bytes) |
| `docs/claude/00_INDICE.md` | Dos entradas añadidas (11 y la copia de la rama); ninguna línea anterior cambiada |
| `docs/22_VERIFICACION_CONTEXTO_COMPACTO.md` (hoy `docs/claude/verificacion-contexto-2026-11-28.md`) | Corrección de §6, referencia `docs/19` §18.12 y esta parte 2 |
| `docs/21_AUDITORIA_CONTEXTO_CLAUDE_MD.md` (hoy `docs/claude/auditoria-contexto-2026-11-27.md`) | Sin tocar |
| `docs/claude/00_cabecera.md`, `01`…`10`, `CLAUDE.original-2026-11-27.md` | Sin tocar |

## Verificaciones

| Comprobación | Resultado |
|---|---|
| Tamaño del compacto | **223 líneas · 17 944 bytes ≈ 8,6 k tokens** (antes 13 544 bytes = 6,5 k). Original: ~206 k |
| Reconstrucción del original de `main` desde los trozos | sha256 `3fbedddf…70356c4` = el del índice ✅ (`11_horarios.md` queda fuera del patrón a propósito) |
| Copia del `CLAUDE.md` de la rama | sha256 idéntico al de `git show origin/claude/horarios-rediseno:CLAUDE.md` ✅ |
| `node --import ./scripts/resolver-vite.mjs scripts/test-motion-f20.mjs` | Antes del arreglo **3/100 en rojo** (`reglasSinEscribir: 4`, NOT SEALED); después **100/100, SEALED** ✅ |
| `bash scripts/verificar.sh` (completo) | **TODO CORRECTO, exit 0**: 274 líneas ✓, 0 ✗, `vite build` sin errores, **4 154 comprobaciones en Chromium**. 1 omitida: las suites de Horarios contra PostgREST local (sin `HV_PGRST_URL`, como siempre en este entorno) |
| `git status` tras verificar | Solo los cuatro elementos esperados: `M CLAUDE.md`, `?? docs/21…`, `?? docs/22…`, `?? docs/claude/`. `verificar.sh` no ha regenerado nada |
| Ramas remotas | `origin/main` `dcb649e` y `origin/claude/horarios-rediseno` `f5f8dfe`, intactas |

**Reglas presentes en el compacto:** seguridad y privacidad ✅ · Supabase pruebas/producción ✅ · SQL prohibidos en producción ✅
· escritor de `horarioTop` (y DEP-31/34) ✅ · C-84 ✅ · instalación antes de publicar (D3) ✅ · Git, ramas y despliegue ✅ ·
`verificar.sh` ✅ · fases C-91 y trabajo manual hasta cerrar la Fase 3 ✅ · avisos al móvil ✅ · sellado de Motion literal ✅.

## Contradicciones: cómo se han resuelto (Regla 49)

| Choque | Lectura que respeta las dos partes |
|---|---|
| «Encadenar sin parar» y «con verde se sube sin pedir permiso» **contra** C-91 y `docs/17` §15 (en Horarios, manual y nada sin autorización expresa) | En Horarios manda C-91 hasta cerrar la Fase 3; en el resto, encadenar sigue igual. Está escrito en los dos sitios |
| «Horario Top cerrado» **contra** el rediseño de Horarios abierto | Lo cerrado son HT F1–F12; el rediseño es otro ciclo |
| «Solo Josué ejecuta SQL» **contra** E2-0 ejecutado en un Supabase de pruebas | Tres escalones: laboratorio local (Claude), Supabase de pruebas (solo con su autorización para ese paso) y producción (solo él) |
| «A `main` con verde» **contra** D3 («instalar antes de publicar») | Como Vercel publica desde `main`, integrar la rama de Horarios exige antes la instalación en producción y su autorización |
| «El horario no va a Supabase» (HT F2) **contra** H-18 | Excepción explícita: copias apartadas y registro de operaciones |
| ⚠️ **Sin resolver, para Josué:** C-91 B1 reserva `docs/21` para `docs/21_HORARIOS_CONSTRUCTOR_MANUAL.md`, y ya existe `docs/21_AUDITORIA_CONTEXTO_CLAUDE_MD.md` | Propuesta: al guardar, mover `docs/21_…` y `docs/22_…` a `docs/claude/` (p. ej. `docs/claude/auditoria-contexto-2026-11-27.md` y `…-verificacion-2026-11-28.md`). **No se ha hecho**: los nombres los fijaste tú. Al llevarlo a la rama de Horarios, anotarlo en su `docs/03` (en `main` faltan C-84…C-91 y numerar ahí chocaría) |

## Lo que sigue pudiendo disparar el contexto

1. **Fusionar `claude/horarios-rediseno`**: su `CLAUDE.md` (426 KB) **devuelve unos 206 k tokens**. En la fusión hay que
   quedarse con el compacto (ya trae todo lo suyo) y la copia íntegra queda en `docs/claude/`.
2. **Archivos enormes**: `CHANGELOG.md` 1,37 MB, `HANDOFF.md` 794 KB (con una línea de 72 299 caracteres), `docs/07`,
   `docs/04`, las dos copias íntegras de `docs/claude/` (~425 KB cada una) y los auxiliares `06` y `08`. Siempre
   `grep -n` + `Read` con `offset`/`limit`, o edición con script; nunca leerlos enteros.
3. **Salidas de `verificar.sh`** a un log, leyendo solo el resumen (así se ha hecho aquí).
4. **No añadir lecciones a `CLAUDE.md`**: van a `docs/claude/` o al documento del módulo.
5. Menor: en `.claude/settings.json` las autorizaciones `mcp__Claude_Code_Remote__*` no coinciden con el nombre real
   (`mcp__claude-code-remote__*`) y `PushNotification` no está. Puede pedir confirmaciones; no consume contexto. Sin tocar.

**Contexto estimado de esta sesión:** unos 125 k de 300 k. En una sesión nueva, lo fijo del proyecto es ~8,6 k (`CLAUDE.md`)
más lo que pone el entorno (~100 k entre herramientas y skills).

## Para guardarlo (espera la autorización de Josué)

Lo que hay que guardar: `CLAUDE.md`, `docs/claude/` (15 archivos), `docs/21_…` y `docs/22_…`, en
`claude/verify-supabase-secrets-vpstp8`, que **todavía no existe en el remoto**. Con verde ya comprobado, bastaría
`git add CLAUDE.md docs/claude docs/21_AUDITORIA_CONTEXTO_CLAUDE_MD.md docs/22_VERIFICACION_CONTEXTO_COMPACTO.md`, un
commit y `git push -u origin claude/verify-supabase-secrets-vpstp8`. **No se ha ejecutado.** Integrarlo en `main` o en
`claude/horarios-rediseno` es otra decisión.

---

# Parte 3 · Guardado (2026-11-28)

- **Conflicto de numeración resuelto** con la propuesta de la parte 2, autorizada por Josué: los informes pasan a
  `docs/claude/auditoria-contexto-2026-11-27.md` y `docs/claude/verificacion-contexto-2026-11-28.md`. **`docs/21` y
  `docs/22` quedan libres**; `docs/21` sigue reservado para `docs/21_HORARIOS_CONSTRUCTOR_MANUAL.md` (C-91 B1).
- Las rutas antiguas que aparecen en las partes 1 y 2 (tablas de estado y el `git add` propuesto) se conservan como
  registro de cómo estaba entonces; donde importa, llevan al lado la ruta nueva.
- Commit y push autorizados expresamente por Josué, **solo** a `claude/verify-supabase-secrets-vpstp8`. Sin `main`, merge,
  PR, despliegue ni SQL.
