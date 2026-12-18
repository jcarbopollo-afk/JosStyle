# Copia congelada de `horario.js` de la v3.167.0 (commit `44e736e`)

`horario.js`, `helpers.js` y `fechasSemana.js` son **copias exactas** de `src/lib/` en el commit `44e736e` (v3.167.0), la
última versión publicada de la rama antes de las temporadas horarias (D-I9), los descansos (D-I10) y los descansos por
días. **No se editan.** Las usa `scripts/test-importacion-horario.mjs` (§16) para comprobar con el código de verdad de
una versión anterior que, al cargar y guardar un horario de esta versión, conserva las temporadas, sus horas, los
descansos y sus días, y que un horario antiguo sigue teniendo exactamente la misma forma con el código nuevo.

Se regeneran con: `git show 44e736e:src/lib/<archivo>.js > scripts/compat/horario-v3.167.0/<archivo>.js`.
