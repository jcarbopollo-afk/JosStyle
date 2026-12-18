# Búsqueda: lematizar y corregir erratas en verbos y días en español

_2026-12-18 · Entorno 3 — Buscador de habilidades_

**Entendido como:** stemmer, lemmatizer, spanish, fuzzy search, typo tolerance · palabras sueltas: corregir, dias
**Consultas lanzadas:** `(comparación de paquetes elegidos)`

## Ya investigado antes

- 2026-12-18: «entender la intención de una frase en español en el navegador, sin IA generativa» — abierta
- **natural** — veredicto: sin_revisar

## Candidatos (por relevancia y después por calidad; los números solo ordenan)

| # | Nombre | Relevancia | Total | Licencia (uso comercial) | Adopción | Actividad | Señales |
|---|---|---|---|---|---|---|---|
| 1 | es-compromise | 1 | 8 | MIT (si) | 687 descargas/semana | Última actividad hace 18 días. | — |
| 2 | natural | 1 | 7.8 | MIT (si) | 10881 estrellas · 1987962 descargas/semana | Última actividad hace 53 días. | dependencias_servidor |
| 3 | damerau-levenshtein | 1 | 7.3 | BSD-2-Clause (si) | 53 estrellas · 67475605 descargas/semana | Última actividad hace 1806 días. | — |
| 4 | fastest-levenshtein | 1 | 6.4 | MIT (si) | 774 estrellas · 38610975 descargas/semana | Última actividad hace 1598 días. | sin_espanol |
| 5 | snowball-stemmers | 1 | 5.8 | ISC (si) | 47 estrellas · 81852 descargas/semana | Última actividad hace 3973 días. | monorrepo, sin_espanol |

## Fichas

### es-compromise

Modesto procesamiento del lenguaje natural

- Repositorio: — · Paquete npm: es-compromise · Fuentes: comparar
- adopcion: 3/10 — 687 descargas/semana
- actividad: 10/10 — Última actividad hace 18 días.
- madurez: 10/10 — Existe desde hace 4.8 años.
- seguridad: 5/10 — 0 aviso(s)
- licencia: 10/10 — MIT — Permisiva: uso comercial permitido; conservar el aviso de copyright.
- compatibilidad: 10/10 — Sin señales en contra (heurística: confirmar a mano).

### natural

General natural language (tokenizing, stemming (English, Russian, Spanish), part-of-speech tagging, sentiment analysis, classification, inflection, phonetics, tfidf, WordNet, jaro-winkler, Levenshtein distance, Dice's Coefficient) facilities for node.

- Repositorio: git://github.com/NaturalNode/natural.git · Paquete npm: natural · Fuentes: comparar
- adopcion: 9/10 — 10881 estrellas · 1987962 descargas/semana
- actividad: 10/10 — Última actividad hace 53 días.
- madurez: 10/10 — Existe desde hace 15.4 años.
- seguridad: 4/10 — Scorecard 4/10 · 0 aviso(s)
- licencia: 10/10 — MIT — Permisiva: uso comercial permitido; conservar el aviso de copyright.
- compatibilidad: 4/10 — dependencias_servidor
- ⚠️ Depende de piezas de servidor (pg, memjs, redis, dotenv, mongoose): no apto tal cual para la PWA; habría que importar solo el archivo concreto o descartarlo.

### damerau-levenshtein

Damerau - Levenshtein distance by The Spanish Inquisition + relative distance

- Repositorio: git+https://github.com/tad-lispy/node-damerau-levenshtein.git · Paquete npm: damerau-levenshtein · Fuentes: comparar
- adopcion: 10/10 — 53 estrellas · 67475605 descargas/semana
- actividad: 1/10 — Última actividad hace 1806 días.
- madurez: 10/10 — Existe desde hace 13.3 años.
- seguridad: 3/10 — Scorecard 2.5/10 · 0 aviso(s)
- licencia: 10/10 — BSD-2-Clause — Permisiva: uso comercial permitido; conservar el aviso de copyright.
- compatibilidad: 10/10 — Sin señales en contra (heurística: confirmar a mano).

### fastest-levenshtein

Fastest Levenshtein distance implementation in JS.

- Repositorio: git+https://github.com/ka-weihe/fastest-levenshtein.git · Paquete npm: fastest-levenshtein · Fuentes: comparar
- adopcion: 10/10 — 774 estrellas · 38610975 descargas/semana
- actividad: 1/10 — Última actividad hace 1598 días.
- madurez: 10/10 — Existe desde hace 6.4 años.
- seguridad: 2/10 — Scorecard 2.3/10 · 0 aviso(s)
- licencia: 10/10 — MIT — Permisiva: uso comercial permitido; conservar el aviso de copyright.
- compatibilidad: 6/10 — sin_espanol
- ⚠️ No declara soporte de español: comprobarlo antes de nada (muchas librerías de lenguaje natural son solo de inglés).

### snowball-stemmers

JS Port from Snowball Stemmers http://snowball.tartarus.org/

- Repositorio: git+https://github.com/mazko/jssnowball.git · Paquete npm: snowball-stemmers · Fuentes: comparar
- adopcion: 7/10 — 47 estrellas · 81852 descargas/semana
- actividad: 1/10 — Última actividad hace 3973 días.
- madurez: 10/10 — Existe desde hace 11 años.
- seguridad: 2/10 — Scorecard 1.7/10 · 0 aviso(s)
- licencia: 10/10 — ISC — Permisiva: uso comercial permitido; conservar el aviso de copyright.
- compatibilidad: 6/10 — monorrepo, sin_espanol
- ⚠️ Subpaquete de un monorrepo: las estrellas son del repositorio entero, no de esta pieza. Mirar sus descargas.
- ⚠️ No declara soporte de español: comprobarlo antes de nada (muchas librerías de lenguaje natural son solo de inglés).

---
_Datos de npm, GitHub y deps.dev en el momento de la búsqueda. Las señales son heurísticas: confirmar leyendo el código y la licencia antes de proponer nada a Entorno 1._
