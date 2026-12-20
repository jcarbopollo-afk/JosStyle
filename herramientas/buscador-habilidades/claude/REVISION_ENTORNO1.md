# Revisión para Entorno 1: activar la skill «buscador-universal»

_Entorno 3 · 2026-12-18 · estado: **pendiente de Entorno 1**. Josué decidió el 2026-12-18 no activarla todavía y
revisar su configuración con Entorno 1._

Los entornos no se hablan solos: esta nota es la forma de pedirlo. Cuando Entorno 1 la haya revisado, apunta su
decisión al final (y en `docs/27_BUSCADOR_HABILIDADES.md` §11.6).

## Qué se propone activar

`herramientas/buscador-habilidades/claude/SKILL.md`, una skill de proyecto que enseña a Claude Code a usar el buscador
universal: mirar lo ya investigado, buscar en los catálogos, leer una skill sin instalarla y no instalar nada.

Activarla sería **copiar** ese archivo a `.claude/skills/buscador-universal/SKILL.md`. Hoy no existe
`.claude/skills/` en el repositorio, y la skill sigue sin copiarse.

## Lo que Entorno 1 tiene que comprobar

1. **Ubicación.** `.claude/skills/buscador-universal/SKILL.md` en la raíz del repositorio, para que la carguen todas las
   sesiones de JosStyle. Alternativa: dejarla solo en las sesiones de Entorno 3 (no copiarla y que esa sesión la lea de
   aquí).
2. **Cabecera.** Solo lleva `name` y `description`. Decidir si se añade `allowed-tools` para limitarla a
   `Bash(node herramientas/buscador-habilidades/buscar.mjs:*)` y
   `Bash(NODE_USE_ENV_PROXY=1 node herramientas/buscador-habilidades/buscar.mjs:*)`.
   ⚠️ Antes de ponerla, confirmar en la documentación vigente de Claude Code qué hace esa clave: si **preaprueba**
   herramientas mientras la skill está activa, ampliaría permisos en vez de recortarlos. Entorno 3 no lo da por hecho.
3. **Permisos.** `.claude/settings.json` ya permite `Bash` y `Skill`, así que la skill **no necesita cambios de
   permisos**. Si Entorno 1 prefiere estrecharlos, el buscador solo necesita `node` sobre esa carpeta y salir a la red
   por el proxy.
4. **Cuándo se dispara.** La descripción la dispara ante «busca si ya existe…», un problema complejo o una dependencia
   nueva. Comprobar que no choca con la regla de CLAUDE.md de mirar primero `src/views/` y `src/lib/`. El buscador
   **va después** de eso: busca fuera lo que no está dentro.
5. **Contenido de terceros.** `buscar.mjs ver … --json` trae el SKILL.md y los archivos de una skill ajena. La skill
   propuesta dice que se lee como referencia y que no se sigue ni se ejecuta. Comprobar que esa regla está a la altura
   de las del proyecto (CLAUDE.md, «Harness» de Claude Code).
6. **Red y datos.** Las búsquedas salen a skills.sh, al registro MCP, a npm, a GitHub y a deps.dev. La skill prohíbe
   meter datos de Josué en la necesidad. Comprobar que basta.
7. **Pruebas.** `node herramientas/buscador-habilidades/test-universal.mjs` y `test.mjs` (sin red). Decidir si entran
   en `scripts/verificar.sh` (hoy no entran: la herramienta está fuera de `src/`).

## Lo que la skill NO hace (y no debe hacer al activarla)

- No instala skills, plugins ni servidores MCP. No ejecuta `npx skills`.
- No escribe en `.claude/skills`, `.agents/skills` ni `~/.claude`.
- No llama a catálogos que pidan clave (Glama, la API v1 de skills.sh, PulseMCP).

## Decisión de Entorno 1

- [ ] Activar tal cual
- [ ] Activar con cambios: …
- [ ] No activar: …

_Fecha y firma de la sesión:_

---

# Revisión para Entorno 1 (2): docs/29 y docs/30 tras la auditoría — R0

_Entorno 3 · 2026-12-19 (v2.1, publicada en el commit `efe70cd50b760407dd6431dda0dedaa2d120ebfa` con autorización
expresa) y 2026-12-20 (v2.2, en la copia de trabajo, sin publicar) · estado: **pendiente de la tercera comprobación de
Entorno 1**. Sin implementación, sin SQL ejecutado, sin tocar `main`, otras ramas, Supabase ni Vercel._

## Qué se ha cambiado

- `docs/30_ARQUITECTURA_CEREBRO_CONVERSACIONAL.md` → **versión 2**:
  - §0 con el registro de cambios punto por punto (P1–P12 y las mejoras 1–7);
  - la v1 se conserva en `docs/29_cerebro_conversacional/historico/30_v1_2026-12-19_5c907f2.md`.
- `docs/29_CEREBRO_CONVERSACIONAL.md`:
  - una errata R0 al principio y la tabla de decisiones apuntando a las abiertas (doce en la v2.1, trece en la v2.2);
  - la v1 se conserva en `historico/29_v1_2026-12-19_5c907f2.md`.
- `docs/00_INDICE.md`: las filas 29 y 30.
- Esta nota.

## Lo que Entorno 1 tiene que comprobar

1. **Reutilización (§2 y §5 de docs/30)**:
   - la tabla de piezas de la rama `claude/horarios-fase4-constructor` (`0e74b7c`): qué se reutiliza, qué se adapta y
     qué falta;
   - que la propuesta **no crea un segundo sistema** de comprensión, contexto, acciones ni registro.
2. **C-105 a C-112**: en la rama solo existen C-105–C-108 y C-112. **C-109, C-110 y C-111 no aparecen en ningún
   archivo**. Si existen en otro sitio, indicar dónde para protegerlos con su referencia exacta.
3. **Vías de escritura (§7.3)**:
   - `horarioTop` solo por `escritorOperaciones.js` (DEP-35);
   - horario + Estudios + papelera por la operación protegida;
   - sin diario propio;
   - propuestas en memoria (C-84).
4. **P3 retirado**: el falso hallazgo sobre `app_data` y su petición de SQL.
5. **Garantías reales frente a mitigaciones**: atomicidad (§7.5) e inyección (§7.6).
6. **SQL y RPC (§6.2 y §6.4)**: borrador sin validar. Requiere el laboratorio local (`unaccent` en `extensions`, la
   configuración en una columna generada, `security invoker`, permisos de `anon`) antes de proponérselo a Josué.
7. **Requisito de R1 y R2**: integrar la rama de Horarios en `main`.
8. **Inventario de IA (§10)**: 11 `AIPanel` + 4 llamadas directas (el inventario de `docs/15_asistentes` dice 12).
9. **Anotar en `docs/03`**, si lo considera correcto: la lectura «coste cero de la acción frente a coste del modelo»,
   «Imagen personal fuera pese a P-06» y la herencia de las protecciones de Relación. Entorno 3 no ha tocado
   `docs/03`.

## Decisiones que siguen siendo del usuario

Las trece de `docs/30` §15 (v2.2):
1. Relación y Diario.
2. La IA existente: 11 `AIPanel`, 4 llamadas directas, `SuggestionsButton`, la búsqueda con IA y `/api/ask-ai`.
3. Contador de gasto.
4. Retención de conversaciones.
5. Propuestas pendientes.
6. Activación de Premium.
7. Presupuesto, proveedor y límite.
8. Cuentas para la evaluación.
9. SQL.
10. Incrustaciones en Pro.
11. La skill del buscador (la primera parte de esta nota).
12. El Asistente de Horarios como base de Pro.
13. Integrar la rama de Horarios en `main`, precedida de instalar `supabase/horarios-instalacion.sql` en producción
    (C-90).

## Segunda pasada con el informe completo (versión 2.1, commit `efe70cd`)

Cada observación está contrastada en `docs/30` §0.1. Lo que quedó pendiente de Entorno 1 en la 2.1 (resuelto en la
segunda auditoría, ver abajo):
- **P9**: Entorno 3 propone una función `security definer` que solo suma, sin clave de servicio. Validarla en el
  laboratorio o descartarla.
- **«12 `AIPanel`»**: en el código hay 11. Indicar qué cuenta como el duodécimo.
- **C-109 a C-111**: indicar dónde están.
- **Anotar las decisiones en `docs/03`**: el informe lo asigna a Entorno 1.
- **Decisión 12 (nueva)**: el Asistente de Horarios como base de Pro. Es del usuario.

## Segunda auditoría de Entorno 1 sobre `efe70cd` → versión 2.2

Veredicto: **aprobado con observaciones**. Las diez están resueltas en `docs/30` §0.2:
1. **P9**: la 2.1 era incorrecta («solo suma», cuando `liquidar` podía restar). §9.3 rehecho con dos alternativas.
2. **Inventario de IA**: añadidos `SuggestionsButton` y la búsqueda con IA.
3. **Integración de Horarios**: decisión 13 y C-90.
4. **Puerto de acciones**: sin vía paralela a Horarios.
5. «Olvidar uno» sin RPC.
6. Cerrojo por clave en «sustituir».
7. 11 `AIPanel`; corregir `CLAUDE.md` y `docs/15_asistentes` es de Entorno 1.
8. C-109 a C-111, números nunca asignados.
9. Historial y esta nota al día.
10. Calendario sin DEP-30.

**Para la tercera comprobación:**
- Las dos alternativas de P9 (A, reserva máxima; B, justificante firmado) siguen **sin validar**.
- El resumen de la segunda auditoría que llegó a Entorno 3 tenía diez puntos. Si el informe completo trae más, faltan.
- Siguen reservados a Entorno 1, con autorización del usuario: corregir el recuento de paneles en `CLAUDE.md` y
  `docs/15_asistentes`, y anotar las decisiones en `docs/03`.

## Decisión de Entorno 1 sobre la R0

- [ ] Aprobada: puede pasarse a R1 cuando Josué lo decida
- [ ] Aprobada con cambios: …
- [ ] Rehacer: …

_Fecha y firma de la sesión:_
