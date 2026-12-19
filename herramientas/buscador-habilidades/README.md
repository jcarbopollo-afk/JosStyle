# Buscador universal de skills y proyectos (Entorno 3)

Herramienta de desarrollo para encontrar y evaluar **skills, servidores MCP, plugins de Claude Code y
librerías** antes de construir algo desde cero. **No forma parte de la aplicación y no instala nada.**
Documentación completa: `docs/27_BUSCADOR_HABILIDADES.md` (§10 para el buscador universal; §11 para skills.sh,
las skills vistas sin instalar y las fuentes pendientes o descartadas; §12 para proyectos completos; §13 para las 57 capacidades, la búsqueda provisional, el análisis de `package.json`
y la ficha con lo comprobado, declarado, inferido y desconocido).

```bash
# Modo Claude Code (Markdown, o --json con el esquema josstyle.buscador/1)
NODE_USE_ENV_PROXY=1 node herramientas/buscador-habilidades/buscar.mjs "revisar la seguridad del código"
NODE_USE_ENV_PROXY=1 node herramientas/buscador-habilidades/buscar.mjs "base de datos supabase" --tipo skill,mcp,plugin --json
node herramientas/buscador-habilidades/buscar.mjs "necesidad" --solo-registro     # sin red: lo ya investigado
node herramientas/buscador-habilidades/buscar.mjs comparar "para qué" fuse.js minisearch --guardar
node herramientas/buscador-habilidades/buscar.mjs registro
NODE_USE_ENV_PROXY=1 node herramientas/buscador-habilidades/buscar.mjs "pruebas e2e" --tipo skill --editor vercel
NODE_USE_ENV_PROXY=1 node herramientas/buscador-habilidades/buscar.mjs ver anthropics/skills/frontend-design   # la skill entera, SIN instalarla
node herramientas/buscador-habilidades/buscar.mjs fuentes          # catálogos activos, pendientes y descartados
NODE_USE_ENV_PROXY=1 node herramientas/buscador-habilidades/buscar.mjs "un sistema de memoria para una IA" --tipo proyecto
NODE_USE_ENV_PROXY=1 node herramientas/buscador-habilidades/buscar.mjs proyecto github:dueño/repo --para "necesidad"   # ficha, sin clonar
NODE_USE_ENV_PROXY=1 node herramientas/buscador-habilidades/buscar.mjs comparar-proyectos "necesidad" github:a/b github:c/d --guardar
node herramientas/buscador-habilidades/buscar.mjs capacidades [--pendientes]   # catálogo de capacidades y las que faltan

# Modo visual → http://127.0.0.1:5288 (solo este equipo, solo lectura)
NODE_USE_ENV_PROXY=1 node herramientas/buscador-habilidades/servidor.mjs

# Pruebas, sin red
node herramientas/buscador-habilidades/test.mjs
node herramientas/buscador-habilidades/test-universal.mjs
node herramientas/buscador-habilidades/test-proyectos.mjs
node herramientas/buscador-habilidades/test-capacidades-paquete.mjs
```
