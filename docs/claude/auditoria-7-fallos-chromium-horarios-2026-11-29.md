# Auditoría de los 7 fallos de Chromium (MS F6, F15 y F19) — 2026-11-29

> Encargo de Josué del 2026-11-29, rama `claude/horarios-fase3-compacto`. **Solo lectura**: ni código, ni pruebas, ni
> documentación (salvo este informe), ni configuración; sin commit, push, PR, merge ni despliegue; sin SQL, Supabase, Vercel
> ni producción; sin instalar nada. Los cambios sin commit de los pasos 0, 0-bis, 1 y 2 siguen igual (`git status` idéntico
> antes y después de la auditoría).

---

## 1. Resumen ejecutivo

**Los siete fallos tienen una sola causa, demostrada:**

1. El Chromium de este contenedor (**158.0.8127.36**, el de `/opt/pw-browsers/chromium-1243`) devuelve el valor calculado de
   `align-items: flex-end` como **`flow-end`** (y `flex-start` como `flow-start`). Lo hace con cualquier `display` (flex, grid
   o block) y también en `justify-content`.
2. `tipoDeCapa` (`src/lib/profundidad.js:131`) solo reconoce `'flex-end'` y `'end'` como «pegada abajo». Con `'flow-end'`
   devuelve **`'modal'`**.
3. Así que, en este navegador, **toda capa `items-end` se clasifica como ventana**: entra con `modalEnter` (fundido, 8 px y
   escala 0,98, 220 ms) en vez de subir desde su borde (280 ms), y la regla `[data-capa='hoja'] > .hoja-entra` no se aplica
   (sale `calendarSheetIn`). **La caja sí está abajo**: el sitio es correcto; lo equivocado es la clase de capa y, por ella, la
   animación de entrada y de salida.

**Clasificación:** es un **defecto real de la aplicación** (la detección depende de cómo serializa el navegador un valor
calculado, y no acepta una forma que este navegador ya usa), **destapado por un cambio de entorno** (el Chromium del
contenedor). **No es** un fallo de configuración de las pruebas, ni de sincronización, ni una mala interpretación: las siete
comprobaciones describen bien lo que piden `docs/MOTION_SYSTEM.md` (apartados 11, 19, 36 y 49) y miden lo que hay.

**Lo que no está demostrado:** si **Safari del iPhone** (el aparato de Josué) devuelve `flex-end` o `flow-end`. En este
contenedor no hay WebKit ni Firefox. Si Safari devuelve `flex-end`, en su iPhone **no se nota hoy**; si devuelve `flow-end`, sus
hojas ya entran como ventanas.

**Recomendación:** **corregir la aplicación** (una línea en `tipoDeCapa`, más su prueba de Node), **no adaptar las pruebas**.
Requiere tu autorización: el Motion System está sellado y solo admite correcciones.

---

## 2. Datos del entorno

| Pieza | Valor | Fuente |
|---|---|---|
| Navegador usado por las pruebas | Chromium **158.0.8127.36** (`HeadlessChrome/158.0.0.0`), `/opt/pw-browsers/chromium` → `chromium-1243` | `browser.version()`, `ls -la /opt/pw-browsers` |
| Playwright instalado | **1.62.1** (`package-lock.json`, sin cambios) | `node_modules/playwright/package.json` |
| Navegador que **espera** ese Playwright | revisión **1234**, Chromium **151.0.7922.34** | `node_modules/playwright-core/browsers.json` |
| Por qué se usa el otro | `test-app-real.mjs:203-206` fuerza `executablePath: '/opt/pw-browsers/chromium'` si existe (lo pone el entorno) | código |
| Node | v22.23.5 | `node --version` |
| Firefox / WebKit | **No instalados** (`Executable doesn't exist`) | sonda 2 |

**Comparación histórica, solo con lo que hay escrito:**
- `CHANGELOG.md`, v3.164.2 (2026-11-17): `verificar.sh` completo en una copia limpia, **«TODO CORRECTO, 0 fallos»**, con 4524
  comprobaciones en Chromium. Así que **estas siete pasaban** el 17 de noviembre.
- El código implicado **no ha cambiado desde entonces**: `src/lib/profundidad.js` es de 2026-10-09; `capasMotion.js`,
  `index.css` y `tailwind.config.js` no se tocaron después; `quickAdd.jsx` se tocó el 2026-11-17 (`c4f159c`) solo para
  añadir el botón «Ir a Horario» de `AvisoAccion` (sin tocar el velo `items-end`).
- **No hay registro de qué versión de Chromium** usó aquella pasada: no consta en el CHANGELOG, el HANDOFF ni los informes.
  No me invento la comparación: lo que sí se puede afirmar es que el código es el mismo y que hoy el navegador es una
  revisión (1243) distinta de la que trae Playwright (1234).
- El informe del paso 1 ya apuntaba la hipótesis del entorno sin demostrarla. Que el fallo también salga en una copia limpia
  de `908801c` **no probaba nada por sí solo**; lo que lo prueba es la sonda de la §4.

---

## 3. Los siete fallos, uno a uno

Todos en `scripts/test-app-real.mjs`. Reproducidos **aislados** con `node scripts/recorrido-parcial.mjs "/* ── MS F6 ·
Profundidad" 5299` (MS F6) y en las dos pasadas completas de `verificar.sh` de hoy (02:24–03:25 y la anterior): **estables**,
los mismos en cada ejecución, sin intermitencia observada.

### F1 · MS F6 — «el ＋ de Hoy es una capa de tipo hoja» (línea 15519–15520)

- **Esperado:** `quickAdd.jsx` (velo `fixed inset-0 z-capa flex items-end justify-center`) a 390×844 → `data-capa="hoja"`,
  z 50 (`docs/MOTION_SYSTEM.md` apartados 2 y 11).
- **Observado:** `{"tipo":"modal","z":"50"}`. El z-index está bien; el tipo no.
- **Pasos:** viewport 390×844, `reducedMotion: no-preference`, Inicio, pulsar «Añadir», medir en el mismo turno
  (`abrirYMedir_ms6`).
- **Causa:** `align-items` calculado = `flow-end` → `tipoDeCapa` → `modal`. **Confianza: alta** (sonda 1 y 4).

### F2 · MS F6 — «…que SUBE DESDE SU BORDE … en `medium`» (línea 15521–15523)

- **Esperado:** la caja con `capa-entra` desde `translateY(>150px)`, sin opacidad, 280 ms.
- **Observado:** `capa-entra` de **220 ms** desde `translateY(8px) scale(0.98)` y `opacity: 0`: es `modalEnter`.
- **Causa:** consecuencia directa de F1 (`animacionDeCapa('modal', …)`). **Confianza: alta.**

### F3 · MS F6 — «una hoja de Fitness en el iPhone sube desde su borde con SU entrada de CSS» (línea 15565–15567)

- **Esperado:** velo `items-end sm:items-center` con caja `hoja-entra hoja-movil` a 390 px → `hoja` y animación
  `hojaSubeDelBorde` (la regla `[data-capa='hoja'] > .hoja-entra`, `index.css:1539`).
- **Observado:** `{"tipo":"modal","animacion":"calendarSheetIn","dura":"0.22s","propias":0}`.
- **Causa:** a 390 px `sm:` no aplica (`matchMedia('(min-width: 640px)')` = false, comprobado) y manda `.items-end`
  (`align-items: flex-end`, única regla que aplica, comprobado en el CSSOM); el calculado es `flow-end` → `modal` → no se
  aplica la regla de hoja y queda la de `.hoja-entra` (`calendarSheetIn`). **Confianza: alta.**
- La comprobación hermana a 1280 px (espera `modal`) **pasa**, como era de esperar.

### F4 · MS F15 — «los 11 contextos de la matriz» (línea 16847–16848)

- **Esperado:** en cada contexto de `CONTEXTOS_FISICOS`, la misma caja es `hoja` hasta 640 px y `modal` desde ahí, dentro de
  la pantalla, sin salirse de lado y con la barra abajo (apartados 3-5, 18, 30 y 49).
- **Observado:** solo fallan los **cuatro iPhone** (`iphone-pequeno`, `iphone-se`, `iphone`, `iphone-grande`): `capa:"modal"`,
  esperada `hoja`. En los cuatro: `dentro: true`, `lado: 0`, `nav: 0`, `lupa: true`. Los contextos anchos pasan.
- **Causa:** la misma. Lo demás que mide la matriz (que quepa, que no se salga, la barra, la lupa) **está bien**.
  **Confianza: alta.**

### F5 · MS F15 — «el testigo: una hoja que entra (`lenta`) sigue viva … si no se gira nada» (línea 16905–16906)

- **Esperado:** a 390×844, la capa nace `hoja` y su entrada sigue viva a los ~90 ms.
- **Observado:** `{"antes":{"tipo":"modal","dura":286,"viva":true},"despues":{"tipo":"modal","vivas":1,…}}`. **La entrada sí
  sigue viva** (lo que mide el testigo); falla solo `tipo === 'hoja'`.
- **Causa:** la misma. **Confianza: alta.**

### F6 · MS F15 — «…y de horizontal a vertical, la ventana vuelve a ser hoja» (línea 16925–16926)

- **Esperado:** abierta a 844×390 (ventana), al pasar a 390×844 `useCapasMotion` la reclasifica como `hoja`, quieta y dentro.
- **Observado:** `{"antes":"modal","despues":{"tipo":"modal","vivas":0,"transform":"none","dentro":true}}`. Quieta y dentro,
  sí; **no vuelve a `hoja`** porque al reclasificar (`capasMotion.js:133`) lee otra vez `flow-end`.
- **Causa:** la misma. **Confianza: alta.**

### F7 · MS F19, apartado 19 — «girar tres veces con la hoja abierta» (línea 17745–17746)

- **Esperado:** el ＋ abierto, cuatro giros (844×390 ↔ 390×844), al final un solo diálogo, `hoja`, sin copias, dentro y quieto.
- **Observado:** `{"dialogos":1,"tipo":"modal","copias":0,"dentro":true,"transform":"none"}`. Todo bien salvo `tipo`.
- **Causa:** la misma. **Confianza: alta.**

---

## 4. Diagnóstico: cómo se ha demostrado

Sondas propias en el scratchpad (no en el repositorio), contra un `vite` de desarrollo en el puerto 5399, con el mismo
Chromium:

| Sonda | Qué mide | Resultado |
|---|---|---|
| 1 | El velo de F3 a 390×844: `innerWidth`, `devicePixelRatio`, `matchMedia(sm)`, el calculado y las reglas del CSSOM que fijan `align-items` | `innerWidth` 390, `innerHeight` 844, dpr 1, `sm` **false**; reglas que casan: `.items-end {flex-end}` (aplica) y `.sm\:items-center` (dentro de `min-width: 640px`, **no aplica**); calculado **`flow-end`**, `data-capa` **`modal`**, animación `calendarSheetIn` |
| 2 | Cómo serializa este Chromium cada valor de `align-items` / `justify-content` | `flex-end` → **`flow-end`**, `flex-start` → **`flow-start`**, `safe flex-end` → `safe flow-end`; `end`, `start`, `center`… sin cambios. Igual en flex, grid y block |
| 3 | Dónde queda la caja de un velo `items-end` | Arriba 548, abajo ≈ 844: **la caja está pegada abajo**; solo la clase de capa es `modal` |
| 4 | Contraprueba, tres rondas: `items-end` frente a `style="align-items:end"`; y `tipoDeCapa` con cada valor | `items-end` → `flow-end` / **`modal`** (3/3); `align-items:end` → `end` / **`hoja`** (3/3). `tipoDeCapa`: `flex-end`→hoja, **`flow-end`→modal**, `end`→hoja |

Lo que **queda descartado** con esas medidas:
- **Breakpoints o detección de móvil:** a 390 px `sm` no aplica y el viewport es el pedido; no hay diferencia entre viewport,
  ventana y escala (dpr 1).
- **Estilos que falten o pisen:** `.items-end` está generado (también en `dist/assets/index-*.css`) y es la única regla que
  aplica.
- **Portales y jerarquía:** el velo es hijo directo de `body`, como manda la regla 3; `useCapasMotion` lo ve y lo clasifica
  (pone `data-capa`); solo se equivoca de tipo.
- **Sincronización de las pruebas:** el tipo sale `modal` midiendo al instante, tras un turno, a los 50 ms y tras 700 ms, y en
  las tres rondas; la entrada viva del testigo (F5) también se mide bien. No hay carrera.
- **Configuración de Playwright:** lo único que pesa es **qué Chromium** se usa (la ruta fija del entorno), no las opciones.

---

## 5. ¿Defecto de la aplicación o de las pruebas?

| | Veredicto |
|---|---|
| **Aplicación** | **Sí, defecto real.** `tipoDeCapa` decide con un texto exacto del estilo calculado y no acepta `flow-end`, que este Chromium ya devuelve. Efecto real en ese navegador: las hojas entran y salen como ventanas (fundido y escala) en vez de subir y bajar desde su borde; el sitio es correcto. **En el iPhone de Josué: sin verificar** (§7) |
| **Pruebas** | **No.** Piden lo que dice el Motion System y miden bien; ninguna depende de un tiempo frágil ni de un detalle del entorno salvo, precisamente, el que destapa el defecto. Adaptarlas (aceptar `modal`) **escondería** el defecto |
| **Entorno** | Es el **detonante**, no la causa: el Chromium del contenedor (158) no es el que trae Playwright 1.62.1 (151). Con un navegador que devuelva `flex-end` las siete pasarían, pero la app seguiría siendo frágil ante el cambio |
| **Comportamiento intencionado mal leído** | **No.** Que una hoja sea hoja en el iPhone es el apartado 11 y el 36 de `docs/MOTION_SYSTEM.md` |

---

## 6. Riesgo de seguir con la Fase 3 sin resolverlos

- **`verificar.sh` no puede salir en verde** mientras duren, y la regla del proyecto es «a `main` solo con verde». Con
  Horarios en manual esto no bloquea trabajar en la rama, pero **sí bloquea integrar**.
- **Tapan regresiones:** una hoja nueva de Horarios (la Fase 3 trae hojas: activar, recuperar, detalle) que se rompiera de
  verdad saldría en las mismas comprobaciones que ya están en rojo, y no se distinguiría.
- **Si Safari del iPhone devuelve `flow-end`**, toda hoja nueva de la Fase 3 entraría como ventana en su aparato.
- **Riesgo bajo para los datos:** no afecta a guardar, sincronizar ni a ninguna lógica de Horarios; es la clase de capa y su
  animación.

---

## 7. Recomendación

**Corregir la aplicación, no las pruebas**, con tu autorización (el Motion System está SELLADO: esto entra como
**corrección**, no como extensión, y `test-motion-f20` tiene que seguir diciendo SEALED):
1. En `src/lib/profundidad.js:131`, que `tipoDeCapa` acepte también `flow-end` (y, para no depender del prefijo, la forma
   `safe`/`unsafe` delante). Es el cambio mínimo y la causa.
2. En `scripts/test-motion-f6.mjs`, una comprobación nueva junto a la de la línea 109 (`flow-end` → `hoja`), sin quitar
   ninguna.
3. Después, `verificar.sh` completo: las siete deberían pasar sin tocar `test-app-real.mjs`.

**No recomiendo** aceptar el comportamiento provisionalmente: el arreglo es pequeño y la causa está demostrada; aceptarlo
dejaría `verificar.sh` en rojo durante toda la Fase 3.

**No recomiendo** fijar el navegador de Playwright como solución: lo pone el entorno, y el defecto seguiría en la app.

---

## 8. Qué confirmaría el diagnóstico del todo

1. **Safari del iPhone**: abrir JosStyle y, en la consola de Safari (Mac con «Desarrollo» conectado) o con una página de
   prueba, leer `getComputedStyle(elemento con align-items:flex-end).alignItems`. Si dice `flow-end`, el defecto ya se ve en su
   aparato; si dice `flex-end`, hoy no se ve allí. **Esto no se puede hacer desde este contenedor** (no hay WebKit).
2. **Chromium 151** (la revisión 1234 que trae Playwright): las siete deberían pasar. **No se ha hecho** porque exige
   instalar un navegador, que este encargo prohíbe.
3. **Tras la corrección**, las siete en verde en este mismo Chromium 158.

## 9. Limitaciones

- Sin WebKit ni Firefox: no se sabe cómo se comporta el iPhone (R1).
- Sin datos de la versión de Chromium de la pasada verde del 2026-11-17: la comparación histórica se limita a «el código es el
  mismo y la pasada fue verde».
- No he buscado la nota de versión de Chromium que introdujo `flow-end`: el comportamiento está **medido**, no citado.
- Archivos que se han escrito **fuera del repositorio**: las sondas y sus registros en el scratchpad, y el script que genera
  la propia herramienta del proyecto en `node_modules/.cache/recorrido-parcial.mjs` (es su forma normal de funcionar). El
  servidor de `vite` de la sonda se paró al acabar. No se ha borrado nada.
