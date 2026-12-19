# Comparación de proyectos: una app de recetas con lista de la compra

_2026-12-19 · Entorno 3 — Buscador universal_

| # | Proyecto | Clase | ¿Resuelve? | Total | Licencia | Actividad | Tecnología (package.json) | Esfuerzo | Señales |
|---|---|---|---|---|---|---|---|---|---|
| 1 | [cooklang/cookcli](https://github.com/cooklang/cookcli) | aplicacion | resuelve (9.8) | 7.5 | MIT (si) | 10 | sin framework de interfaz · 1 deps + 13 dev · Su tecnología es distinta de la de JosStyle | Muy alto (solo como servicio aparte o como referencia) | — |
| 2 | [MadeInPierre/cuicuit](https://github.com/MadeInPierre/cuicuit) | aplicacion | resuelve (10) | 6.6 | AGPL-3.0 (incompatible) | 10 | Svelte 5, SvelteKit 2 · 21 deps + 42 dev · Su tecnología es distinta de la de JosStyle | Muy alto (solo como servicio aparte o como referencia) | — |
| 3 | [dropps07/forkcast](https://github.com/dropps07/forkcast) | aplicacion | parcial (3.3) | 5.8 | MIT (si) | 10 | sin framework de interfaz · 0 deps + 0 dev · No se sabe: la raíz del monorepo no declara su tecnología | No se sabe | — |

- **cooklang/cookcli**: Resuelve lo pedido. Compatibilidad: desfavorable — Su tecnología es distinta de la de JosStyle: usa Tailwind CSS 4 y JosStyle 3: versión mayor distinta, habría que adaptar; su lenguaje principal es Rust: el package.json solo cubre una parte del proyecto. Compatibilidad tecnológica no es integración real: que use React no quiere decir que se pueda incorporar. Eso lo decide el diagnóstico de docs/28 y lo autoriza Entorno 1.
- **MadeInPierre/cuicuit**: Resuelve lo pedido. Compatibilidad: desfavorable — Su tecnología es distinta de la de JosStyle: usa Vite 8 y JosStyle 5: versión mayor distinta, habría que adaptar; usa Tailwind CSS 4 y JosStyle 3: versión mayor distinta, habría que adaptar; está hecho con Svelte, no con React; depende de SvelteKit; JosStyle es Vite sin metaframework: no se incorpora tal cual. A favor: usa Supabase 2, la misma versión mayor que JosStyle. Compatibilidad tecnológica no es integración real: que use React no quiere decir que se pueda incorporar. Eso lo decide el diagnóstico de docs/28 y lo autoriza Entorno 1.
- **dropps07/forkcast**: Lo resuelve en parte. Compatibilidad: no se sabe — No se sabe: la raíz del monorepo no declara su tecnología: es un monorepo: habría que localizar el paquete concreto que interesa; la raíz del monorepo no declara la tecnología de la interfaz: hay que mirar el package.json de cada paquete. Compatibilidad tecnológica no es integración real: que use React no quiere decir que se pueda incorporar. Eso lo decide el diagnóstico de docs/28 y lo autoriza Entorno 1.

---
_Ordenado por si resuelve lo pedido y por su evaluación. Los números solo ordenan; ninguno se declara seguro._
