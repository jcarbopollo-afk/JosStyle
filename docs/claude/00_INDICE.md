# Índice de la documentación de Claude para JosStyle

Estos archivos contienen el texto íntegro del `CLAUDE.md` que había hasta el 2026-11-27 (4600 líneas, 424 785 bytes,
sha256 `3fbedddf40aae3b9023cea97d187e1636f9d0bf4ade5437075b0c1eec70356c4`), troceado por temas sin cambiar ni un byte.
**No se cargan solos** (no se llaman CLAUDE.md ni se importan con `@`): se leen cuando la tarea toca su tema.

| Archivo | Líneas del original | Qué contiene |
|---|---|---|
| `docs/claude/00_cabecera.md` | 1–5 | Título y entrada |
| `docs/claude/01_estado_entregas_y_motion.md` | 6–318 | Qué es, v3.161.3, Entregas 2/3/4 cerradas, **Motion System SELLADO F0–F20 con todas sus reglas**, dos sesiones en `main` |
| `docs/claude/02_decisiones_reglas_cambio_minimo.md` | 319–416 | D2-01…D2-08, Regla 49 y «no me preguntes», tabla de documentación (DA-09), las 12 reglas, Cambio mínimo |
| `docs/claude/03_contexto_operativo.md` | 417–478 | iPhone, Vercel desde `main`, cuentas rotatorias, encadenar fases, `send_later`, autonomía en la nube, aviso PushNotification |
| `docs/claude/04_verificacion_y_cierre_de_fase.md` | 479–544 | `verificar.sh`, `test-app-real`, cifras de pruebas, R1, «Al terminar una fase» |
| `docs/claude/05_entrega3_y_navegacion.md` | 545–648 | Fases de la Entrega 3, Ajustes · Perfil, tablas NAV/GE/AS/DIST/SC/NAVO/SF |
| `docs/claude/06_fitness_lecciones.md` | 649–2271 | Lecciones FIT F1–F45, AC F1/F2, v3.129.1, SF/SC/NAVO |
| `docs/claude/07_estado_actual_y_pendientes.md` | 2272–2472 | Árbol de áreas, «Lo que hay que hacer ahora», rediseño Fitness (8 fases), Imagen personal post-F65, P1–P4, v3.157–3.161.3, SelectorDeArchivos, PENDIENTE TRAS A1–A5, C-32, DEP-29/30, C-27, AXION |
| `docs/claude/08_lecciones_e3_ge_as_nav.md` | 2473–3732 | Lecciones GE/AS/NAV/Ajustes y de la Entrega 3 |
| `docs/claude/09_estilo_de_hombre.md` | 3733–4271 | Horario Top, EH y Sonido cerrados, C-25, EH congelado, lecciones EH F1–F65 |
| `docs/claude/10_sonido_rachas_horario_eh_buckets.md` | 4272–4600 | SO F2, «Seis cosas» (Sonido, Rachas, Horario), buckets relacion/armario/fondos, R0/C-11 |
| `docs/claude/11_horarios.md` | — (añadido el 2026-11-28; **no forma parte del original**) | Lo que el `CLAUDE.md` de `claude/horarios-rediseno` añade al de `main` (literal), Supabase laboratorio/pruebas/producción, fases C-91, DEP-31/34/35, C-84, C-89, C-90 |

Informes de la compactación (no forman parte del original): `docs/claude/auditoria-contexto-2026-11-27.md` (diagnóstico
y propuesta) y `docs/claude/verificacion-contexto-2026-11-28.md` (verificación, reglas de Horarios y guardado).

Copia íntegra: `docs/claude/CLAUDE.original-2026-11-27.md`.

Copia íntegra del `CLAUDE.md` de `origin/claude/horarios-rediseno` (`f5f8dfe`, 4 601 líneas, 426 260 bytes):
`docs/claude/CLAUDE.horarios-rediseno-original-2026-11-22.md`, sha256
`b7075cfc90c7b010190bac8f19571fa6811ce3584d1b4e6b72e6e9d47fbc319b`. Se diferencia del de `main` en 20 líneas (Estado de
Horarios y la excepción H-18) y le faltan las 13 del aviso `PushNotification`; esas diferencias están en `11_horarios.md` §1.

Reconstruir el original exacto (debe dar el sha256 de arriba):

```bash
cat docs/claude/00_cabecera.md docs/claude/0[1-9]_*.md docs/claude/10_*.md | sha256sum
```
