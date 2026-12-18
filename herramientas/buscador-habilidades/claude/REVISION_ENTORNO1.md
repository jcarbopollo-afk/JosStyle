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
