# Comparación de proyectos: asistente de voz de código abierto

_2026-12-19 · Entorno 3 — Buscador universal_

| # | Proyecto | Clase | ¿Resuelve? | Total | Licencia | Actividad | Encaje en JosStyle | Señales |
|---|---|---|---|---|---|---|---|---|
| 1 | [saadkamal/opensky](https://github.com/saadkamal/opensky) | aplicacion | resuelve (9.5) | 8 | MIT (si) | 10 | 6 | — |
| 2 | [pipecat-ai/pipecat](https://github.com/pipecat-ai/pipecat) | herramienta | resuelve (10) | 7.7 | BSD-2-Clause (si) | 10 | 1 | — |
| 3 | [HeyWillow/willow](https://github.com/HeyWillow/willow) | aplicacion | resuelve (9.5) | 7.5 | Apache-2.0 (si) | 10 | 3 | — |

- **saadkamal/opensky**: Resuelve lo pedido. Escrito en JavaScript/TypeScript, el lenguaje de JosStyle. Depende de un LLM externo: dentro de la aplicación chocaría con DA-09.
- **pipecat-ai/pipecat**: Resuelve lo pedido. Escrito en Python: solo cabría como servicio aparte o como referencia de diseño. Menciona React (quizá un cliente aparte). Necesita un servidor propio (Docker, base de datos o Python): JosStyle no tiene uno. Depende de un LLM externo: dentro de la aplicación chocaría con DA-09.
- **HeyWillow/willow**: Resuelve lo pedido. Escrito en C: solo cabría como servicio aparte o como referencia de diseño.

---
_Ordenado por si resuelve lo pedido y por su evaluación. Los números solo ordenan; ninguno se declara seguro._
