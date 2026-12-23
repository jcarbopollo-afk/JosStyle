# Historial de versiones: docs/29 y docs/30 (cerebro conversacional)

Rama: `claude/fervent-johnson-yy5u65`. Las copias de esta carpeta son literales: no se editan después de guardarse.

| Versión | Fecha | Commit | Copia conservada | Qué cambió |
|---|---|---|---|---|
| docs/29 v1 | 2026-12-19 | `5a44b2e` (investigación) y `5c907f2` (con las decisiones de Josué) | `29_v1_2026-12-19_5c907f2.md` | Investigación, línea base (35/5/5), comparativa de candidatos y decisiones abiertas, después cerradas por Josué |
| docs/30 v1 | 2026-12-19 | `5c907f2` | `30_v1_2026-12-19_5c907f2.md` | Primera arquitectura: núcleo común, dos motores, tablas, herramientas, fases F0–F9 |
| docs/29 v2 (R0) | 2026-12-19 | No tuvo commit propio: se publicó ya como 2.1 en `efe70cd` | `29_v2_R0_2026-12-19_previa_a_efe70cd.md` | Errata R0 tras el resumen de la primera auditoría de Entorno 1 |
| docs/30 v2 (R0) | 2026-12-19 | No tuvo commit propio: se publicó ya como 2.1 en `efe70cd` | `30_v2_R0_2026-12-19_previa_a_efe70cd.md` | Reescrita con P1–P12 y siete mejoras |
| docs/29 v2.1 (R0) | 2026-12-19 | **`efe70cd50b760407dd6431dda0dedaa2d120ebfa`** | `29_v2.1_R0_2026-12-19_efe70cd.md` | Remite a la segunda pasada de docs/30 |
| docs/30 v2.1 (R0) | 2026-12-19 | **`efe70cd50b760407dd6431dda0dedaa2d120ebfa`** | `30_v2.1_R0_2026-12-19_efe70cd.md` | Segunda pasada con el informe completo de la primera auditoría (§0.1) |
| docs/30 v2.2 (R0) | 2026-12-20 | **`e5d9bbe176b2bc64f4fb12da3ec77fd09039fcf8`**, publicada en `claude/fervent-johnson-yy5u65`, con las correcciones finales de `eadf400` | `30_v2.2_R0_2026-12-20_eadf400.md` | Segunda auditoría de Entorno 1 sobre `efe70cd` (§0.2): P9 rehecho (fila mensual, reserva atómica, alternativas A y B), inventario de IA con `SuggestionsButton` y la búsqueda con IA, integración de Horarios como decisión 13 con C-90, puerto de acciones sin vía paralela a Horarios, «olvidar uno» sin RPC, cerrojo por clave en «sustituir», C-109–C-111 como números nunca asignados y calendario sin DEP-30 |
| docs/29 v2.2 (R0) | 2026-12-20 | **`e5d9bbe176b2bc64f4fb12da3ec77fd09039fcf8`**, publicada en `claude/fervent-johnson-yy5u65`, con las correcciones finales de `eadf400` | `29_v2.2_R0_2026-12-20_eadf400.md` | Recuento de decisiones (trece) y remisión a docs/30 §0.2 |
| docs/30 v2.3 | 2026-12-23 | Rama `claude/asistente-ambiguedades` (desde `eadf400`); **la vigente** | El propio `docs/30_ARQUITECTURA_CEREBRO_CONVERSACIONAL.md` | Capacidad pendiente «Resolución contextual de ambigüedades y errores de escritura» (§5.3, §0.3), batería ampliada (§12.2) y decisiones 14 y 15 (§15). Solo documental |
| docs/29 v2.3 | 2026-12-23 | Rama `claude/asistente-ambiguedades` (desde `eadf400`); **la vigente** | El propio `docs/29_CEREBRO_CONVERSACIONAL.md` | Decisión de Josué de incorporar la capacidad (§10, fila 8) y recuento de quince decisiones abiertas |

Nota: la copia `30_v2.1_…_efe70cd.md` cita en su cabecera el nombre antiguo de la copia de la v2 (`…_sin_commit.md`).
Se deja así porque es una copia literal; el archivo se renombró en la 2.2 a `…_previa_a_efe70cd.md`.
