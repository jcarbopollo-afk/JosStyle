## Verificación: qué está probado y qué no

🚨 **LO MÁS IMPORTANTE QUE HA APRENDIDO ESTE PROYECTO (v1.82.0):** durante meses **la aplicación no
arrancaba** y ninguna de las 5 844 comprobaciones lo vio, porque **`App.jsx` no se renderizaba en
ninguna prueba**. Dos fallos: un import que faltaba (`papelera.js`) que rompía la carga de datos a
media función —así que **ningún módulo de la Entrega 2 cargaba lo guardado**— y cinco hooks después
de un `return` condicional (regla 4) que tumbaban la app entera. **Una fase no está hecha porque su
prueba de Node pase: está hecha cuando se ve y se usa en la aplicación.** Para eso está
`scripts/test-app-real.mjs`, que la abre en Chromium de verdad.

**Ejecuta `bash scripts/verificar.sh` antes de dar por terminada cualquier fase.** Desde v1.23.0 el
entorno tiene acceso a npm otra vez, así que el proyecto **compila y se prueba de verdad**: build de
Vite, **24 654 pruebas unitarias** con Node repartidas en **232 suites** (5 de ellas de auditoría),
**4020 casos de renderizado real** con `react-dom/server`, **11 reglas invariantes** y **3590
comprobaciones sobre la aplicación de verdad en Chromium** — **32 275 comprobaciones**.

⚠️ **Estas cifras están contadas de la pasada verde de la v3.152.0, una a una**, con la suma del
propio log (`═══ TODO CORRECTO ═══`, 0 fallos): es la que llevó **editar un examen y Cumpleaños** a `main`. Su único rojo fue una comprobación de
`test-persistencia-fitness` que fijaba la línea exacta de la exportación (la v3.152.0 le añade `cumpleanos`): se amplió
para aceptar claves detrás sin perder lo que protege, y esa suite se volvió a pasar sola. El salto desde la v3.151.0 es
`test-editar-examenes`, `test-cumpleanos`, once casos del banco de renderizado y dos secciones del recorrido. ⚠️ Un cambio futuro cuenta las suyas en su commit de cifras, cuando su pasada sale verde. Y se vuelven a contar cada vez por lo que pasó en su día: las que hubo aquí —*"17 207 en
145 suites"*— **no salían de ninguna pasada**, se habían ido arrastrando de turno en turno. Un
número de este archivo que nadie vuelve a medir deja de ser un dato y pasa a ser una costumbre.
⚠️ Y las de antes —*"19 578 en 148 suites"*— eran de la **v3.68.0**: cuarenta fases atrás.

Eso ya ha encontrado **más de ciento nueve bugs reales** que la revisión a mano no vio —la cuenta
exacta se dejó de llevar en la FIT F35, y las fases del Acabado y del Cierre encontraron más, cada uno
en su entrada del `CHANGELOG`—. Los últimos son de la FIT F45, y los cazó la regresión completa:
**«Empezar» dos veces el mismo entrenamiento creaba dos sesiones** y **la biblioteca decía «Volver a
Fitness» y volvía a Entrenamiento**. El de la FIT F35 lo cazó la propia validación del catálogo al
estrenarse: **la esterilla se perdía
desde la F2** —nueve ejercicios la declaraban y, como no estaba en `EQUIPAMIENTO`, el normalizador
la tiraba sin decir nada—. Los dos de antes, de la FIT F34: **la biblioteca se salía 61 px de lado en el iPhone** —una rejilla sin columna
base crecía con el nombre entero de cada tarjeta— y **el mismo patrón, latente, en la lista de
alternativas de la F33**. Los de antes, de la FIT F33: **una plancha cambiada por un encogimiento seguía midiéndose en segundos** (F7),
**el «+» del peso de unas mancuernas empezaba en los 60 kg de la barra** (F9, **C-40**) y **el
buscador a mano decía «Añadir» cuando sustituía**. Los de antes, de la FIT F29: **`resumenDeEjercicio` devuelve `estado`, no `estadoNombre`** —la etiqueta de
cada sesión se habría quedado muda para siempre—, **el aviso de variantes no salía estando EN una
variante**, que es justo el caso que pide su apartado 21, y **una prueba de la F12 que llevaba
saliendo roja una de cada cincuenta veces** porque barría los `sesionId`, que son aleatorios. Antes
de ésos, un `GhostBtn` que **repartía `disabled` sin usarlo** —así que un «Cancelar» llevaba tiempo
siendo pulsable en mitad de una subida— y el campo «Nombre mostrado», que **no lo leía ninguna
pantalla** desde la Fase A2. Y antes, una
notificación falsa (`null < 7` es `true` en JavaScript), nueve módulos que dejaban crear y no borrar,
dos fechas en UTC que en España devolvían el día equivocado (`todayISO`, `addDays`), una
comparación contra `undefined` que anulaba entera la penalización por prendas no disponibles, una
tarea que se guardaba con **dos fechas distintas** y no salía en ninguna de las cuatro pantallas que
la buscaban, y una barra de progreso que **no podía subir nunca** porque completar algo lo sacaba
del numerador y del denominador a la vez.

⚠️ **Lo que las pruebas NO cubren, y sigue pendiente de que lo mire Josué (R1):** Supabase real, la
sincronización entre dispositivos, los permisos del navegador, el aspecto en un iPhone y el
recorrido completo tocando la pantalla. Para todo eso, cuando reporte un fallo, **pedirle el mensaje
de error exacto** antes de asumir nada.

⚠️ Lo anterior a v1.22.0 sigue siendo **código revisado a mano, nunca ejecutado**.

## Al terminar una fase

1. Marcar casillas en `docs/05_CHECKLIST_GLOBAL.md`.
2. Mover el bloque en `docs/02_ORDEN_DE_FASES.md`.
3. Actualizar `docs/04_INVENTARIO_ESTADO_ACTUAL.md`.
4. Añadir la entrada a `CHANGELOG.md` y actualizar `HANDOFF.md` — **nunca generarlos de cero**.
5. Subir la versión menor en `package.json`.
6. Verificar con `esbuild` si el entorno lo permite; si no, decirlo con honestidad.

