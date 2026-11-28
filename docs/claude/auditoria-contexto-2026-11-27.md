# 21 · Auditoría del contexto de `CLAUDE.md` (fase 1: diagnóstico y propuesta)

> 📁 **Trasladado el 2026-11-28** desde `docs/21_AUDITORIA_CONTEXTO_CLAUDE_MD.md` a `docs/claude/`, con autorización de Josué: C-91 (B1) reserva
> `docs/21` para `docs/21_HORARIOS_CONSTRUCTOR_MANUAL.md`. El contenido no ha cambiado.

> **Estado: SOLO PROPUESTA.** No se ha modificado `CLAUDE.md` ni ningún otro archivo, salvo este informe.
> No hay commits, empujes, PR, merges, despliegues ni SQL. La migración espera la autorización de Josué.
> Fecha: 2026-11-27. Rama de trabajo: `claude/verify-supabase-secrets-vpstp8`.

## 1. Diagnóstico

### 1.1 El síntoma

`/context` da **CLAUDE.md = 206 700 tokens (68,9 %)** de un contexto de 300 000 en el que ya hay
290 300 ocupados. Como `CLAUDE.md` se carga entero al empezar **y otra vez después de cada compactación**,
el autocompact nunca baja de unos 210 000 tokens fijos. Con eso, tres turnos de trabajo de verdad
(lecturas de código, salidas de pruebas) bastan para volver a llenar el contexto: **el bucle es
estructural, no un mal uso**.

### 1.2 Las medidas (sobre el archivo actual, con las 13 líneas añadidas sin commit)

| | Valor |
|---|---:|
| Líneas | 4 600 |
| Bytes | 424 785 |
| Caracteres | 412 094 |
| Tokens (medido por `/context`) | ~206 700 (≈ 2 caracteres por token: español, emojis y negritas) |
| Bloques de primer nivel (párrafos y viñetas) | 235 |
| Marcas 🚨 / ⚠️ / 🐛 | 401 / 574 / 188 |
| Líneas literalmente repetidas (> 40 caracteres) | **0** |

**Reparto por sección:**

| Sección | Caracteres | Líneas | % del archivo |
|---|---:|---:|---:|
| Qué es esto (incluye las reglas SEALED del Motion System) | 31 303 | 313 | 7,6 % |
| Decisiones cerradas (D2-01…08, Regla 49 y su matiz) | 1 954 | 27 | 0,5 % |
| Documentación: qué leer | 1 566 | 19 | 0,4 % |
| Las 12 reglas que más se rompen | 2 020 | 28 | 0,5 % |
| Cambio mínimo y robustez | 1 721 | 24 | 0,4 % |
| Contexto operativo de Josué | 5 553 | 62 | 1,3 % |
| Verificación | 4 967 | 57 | 1,2 % |
| Al terminar una fase | 407 | 9 | 0,1 % |
| **Lo primero que conviene hacer** | **362 451** | **4 057** | **≈ 88 %** |

**Dentro de «Lo primero que conviene hacer», los bloques más grandes:**

| Línea de inicio | Caracteres | Líneas | Contenido |
|---:|---:|---:|---|
| 665 | 142 482 | 1 607 | Lecciones FIT F1–F45: «Lo que dejaron, y que vale para cualquier cambio que se haga en Fitness» |
| 2 473 | 108 475 | 1 260 | «Y lo que dejaron las veinte primeras…»: GE, AS, NAV, Ajustes · Perfil, E3 F1–F46, SC, NAVO y SF |
| 3 753 | 46 014 | 513 | EH F1–F65: «doscientas sesenta y dos cosas» |
| 4 282 | 24 031 | 304 | «Seis cosas que conviene tener presentes al retomar»: Sonido, Rachas, HT F1–F12, la cola de EH y el estado de los buckets |
| 2 360 | 10 641 | 10 | P1–P4 del 2026-10-18 y el estado de la v3.152 a la v3.161.3 |
| 2 387 | 2 778 | 28 | «Lo que hay que hacer ahora», puntos 0–3 |
| 2 421 | 2 104 | 24 | «Lo que sigue esperándole»: C-32, DEP-30, DEP-29, C-27, AXION |
| 2 370 | 1 376 | 14 | PENDIENTE TRAS A1–A5 |
| 592–662 | < 500 cada una | — | Tablas de fases sueltas: NAV, GE, AS, DIST, SC/NAVO/SF |

### 1.3 Por qué pasa de 200 000 tokens

1. **Es un diario de lecciones, no unas instrucciones.** Cada fase cerrada (≈ 300 entre las Entregas 2,
   3 y 4, el Motion System y las sueltas) dejó sus «🚨 / ⚠️ / 🐛» **dentro de `CLAUDE.md`**. Los cuatro
   bloques de lecciones suman **≈ 321 000 caracteres (≈ 160 000 tokens, el 78 % del archivo)**.
2. **Casi todo es conocimiento de un módulo.** Una lección de la FIT F27 (el comparador de fotos) solo
   sirve al tocar el comparador, pero hoy se paga en **todas** las sesiones, aunque vayan a cambiar una
   coma de Economía.
3. **Narración de estado que ya vive en otro sitio.** Las cronologías de versiones («la F23 (v3.105.0),
   la F24 (v3.106.0)…») repiten lo que ya dicen `CHANGELOG.md`, `docs/02`, `docs/11`, `docs/12` y `docs/13`.
4. **Duplicación semántica, no literal.** No hay ni una línea repetida, pero sí ideas contadas varias
   veces con palabras distintas:
   - el estado de los sonidos, contado tres veces con matices;
   - DEP-29 y C-27, dos veces cada una;
   - la regla «antes de crear un archivo, buscar el nombre», unas diez veces, en las fases F3, F36, F40, F44, E3 F9 y otras;
   - «un normalizador que no conoce un campo lo borra», contada como «la decimoctava/vigésima vez».

   Cada repetición trae **su propio caso**, y por eso no se puede borrar ninguna sin compararla (§4.3).
5. **Densidad de tokens.** Los emojis, las comillas españolas, las negritas y el español con acentos dan unos
   2 caracteres por token, en vez de los ~4 del inglés llano.

### 1.4 Lo que NO es el problema

- **Las reglas de verdad son pequeñas.** Las decisiones cerradas, las 12 reglas, el cambio mínimo, el
  contexto operativo, la verificación y el cierre de fase suman **≈ 18 200 caracteres (≈ 9 000 tokens)**.
- **El problema no se arregla resumiendo**, sino **moviendo lo que se resumiría a otro archivo, palabra por palabra**.

## 2. Qué se carga siempre y qué bajo demanda

Criterio: **se carga siempre lo que puede hacer daño si no se sabe en un turno cualquiera**. Eso es la
seguridad, los permisos, Git, Supabase, el despliegue, las decisiones cerradas, el listón de verificación
y cómo se trabaja con Josué. Cuando hay duda, se carga siempre. **Bajo demanda va lo que solo
importa al tocar un módulo o un sistema concreto.**

### 2.1 SIEMPRE (el núcleo, `CLAUDE.md`), y todo **literal**

| Bloque | Procedencia | Motivo |
|---|---|---|
| Qué es JosStyle, nombre oficial, versión, stack | «Qué es esto», primer párrafo | identidad |
| Estado de las entregas en una línea cada una (E2, E3, E4 y Motion, todas cerradas, sin F46 ni F21) | «Qué es esto» | para no reabrir lo cerrado |
| 🚨 `git fetch origin main` antes de construir o empujar; **dos sesiones comparten `main`** | «Qué es esto» y «Contexto operativo» | Git |
| Decisiones cerradas D2-01…D2-08, Regla 49 y su matiz («no me preguntes») | íntegro | decisiones |
| Tabla «Documentación: qué leer» | íntegro, ampliada con el índice de §3 | recuperación |
| Las 12 reglas que más se rompen | íntegro | reglas |
| Cambio mínimo y robustez (7 puntos) | íntegro | reglas |
| Contexto operativo de Josué: iPhone, Vercel desde `main`, cómo subía el zip, rotación de cuentas, encadenar sin parar, no preguntar, autonomía en la nube y límites de `.claude/settings.json`, aviso al móvil con `PushNotification`, decir siempre qué se hizo y hasta dónde | íntegro | seguridad, autorizaciones y despliegue |
| Verificación: la lección de la v1.82.0, `bash scripts/verificar.sh` como listón, las cifras, lo que las pruebas NO cubren (R1) | íntegro | listón |
| Al terminar una fase (6 pasos) | íntegro | procedimiento |
| **Lo que hay que hacer ahora**: Fitness (la reorganización en 8 fases, la rama y lo que necesita a Josué), Imagen personal (rama sin fusionar, la F65 congelada), PENDIENTE TRAS A1–A5 (las tres fases: guardar en el iPhone, la escritura vieja con su SQL, la prueba que caduca), los puntos 0–3, «Lo que sigue esperándole» (C-32, DEP-30, DEP-29, C-27, AXION) y los buckets ya ejecutados (`armario`, `fondos`, `relacion`) | literal, reunido en un solo sitio | estado y dependencias de SQL y Supabase |
| 🔒 Las reglas permanentes del Motion System, en corto: SEALED y `test-motion-f20`, buscar antes de crear motion, motion es infraestructura, la regla permanente, y «empezar por `docs/MOTION_SYSTEM.md` §0» | las 6 viñetas de cabecera, literales | se aplican a cualquier pantalla nueva |
| **Reglas transversales** que valen fuera de su módulo: UTC (`fechaLocalISO`), regla 5 y los normalizadores, `null` no es 0, buscar el nombre antes de crear un archivo o un export, overlays con portal, la papelera son tres sitios, `TextInput` y su `onChange`, `GhostBtn` y sus props, comprobaciones que no pueden ponerse rojas, el puerto 5199, `pulsar()` y `innerText` | una línea por regla, cada una con un enlace a sus casos (§3) | se rompen en cualquier módulo |
| **Índice de enrutado** (§3) | nuevo | es lo que hace recuperable todo lo demás |

Tamaño estimado del núcleo: **28 000–36 000 caracteres ≈ 14 000–18 000 tokens**.

### 2.2 BAJO DEMANDA (archivos especializados, **contenido literal y movido**)

| Archivo nuevo | Procede de | Caracteres | Tokens aprox. | Se lee cuando… |
|---|---|---:|---:|---|
| `docs/claude/LECCIONES_FITNESS.md` | línea 665, FIT F1–F45, más las tablas de fases de Fitness | ≈ 143 000 | ≈ 71 000 | se toca `src/lib/*fitness*`, `FitnessView`, rangos, progreso, fotos de progreso, entrenamiento, `rutinasCiclicas`, `cumplimientoFitness`… |
| `docs/claude/LECCIONES_E3_NAV.md` | línea 2 473: E3 F1–F46, GE, AS, NAV, DIST, SC, NAVO, SF y Ajustes · Perfil | ≈ 109 000 | ≈ 54 000 | Hoy, Calendario, Biblioteca, Productividad, Sueño, Nutrición, Estudios, Horario (estructura), navegación, hubs, Safari o el perfil |
| `docs/claude/LECCIONES_ESTILO_HOMBRE.md` | línea 3 753 y la cola de EH de la línea 4 282 | ≈ 55 000 | ≈ 27 000 | Imagen personal (`estilo-hombre`, `MODULOS_EH`, `EstiloHombreView`) |
| `docs/claude/LECCIONES_HORARIO_SONIDO_RACHAS.md` | línea 4 282 sin la cola de EH | ≈ 15 000 | ≈ 7 500 | horario (HT), sonido y audio, rachas |
| `docs/claude/MOTION_REGLAS.md` | las ≈ 25 000 de «Qué es esto» que hablan de F1–F20 | ≈ 25 000 | ≈ 12 500 | cualquier animación, transición, gesto, hoja, lista animada, cifra que cambia… |
| `docs/claude/ESTADO_E_HISTORIAL.md` | cronologías de fases, tablas NAV/GE/AS/DIST/SC, «🔢 ojo, que hasta hoy decía 44», C-27, la historia del zip y párrafos de estado de v3.152 a v3.161.3 | ≈ 25 000 | ≈ 12 500 | para saber qué se hizo y cuándo, o para reconstruir una decisión |
| `docs/claude/LECCIONES_ASISTENTES.md` (opcional) | de la línea 2 360, las partes de la Fase 1B, 1C, 2 y v3.161.x | ≈ 6 000 | ≈ 3 000 | asistentes, chatbots, IA (DA-09…DA-12) |

**Total bajo demanda ≈ 378 000 caracteres.** Coincide con lo que sale del núcleo, más las líneas que se
**copian** (no se mueven) para que cada archivo se entienda solo (§4.2).

### 2.3 Los subdirectorios con su propio `CLAUDE.md`: **no por ahora**

Claude Code carga un `CLAUDE.md` de un subdirectorio **en cuanto se lee cualquier archivo de ese
directorio**. Sirve en `src/views/` o `src/lib/`, pero allí está **todo**: un `src/lib/CLAUDE.md` con las
lecciones de Fitness se cargaría al abrir `helpers.js`. Para que esto sirviera habría que mover el
código a carpetas por módulo, y eso no lo pide la tarea. **Recomendación: no usarlos.** El índice
de enrutado hace el mismo trabajo y se controla mejor.

## 3. La arquitectura propuesta

```
CLAUDE.md                         ← núcleo, ~15 000 tokens, se carga siempre
docs/claude/00_INDICE_CONTEXTO.md ← índice largo: cada lección → archivo y título
docs/claude/LECCIONES_FITNESS.md
docs/claude/LECCIONES_E3_NAV.md
docs/claude/LECCIONES_ESTILO_HOMBRE.md
docs/claude/LECCIONES_HORARIO_SONIDO_RACHAS.md
docs/claude/MOTION_REGLAS.md
docs/claude/ESTADO_E_HISTORIAL.md
docs/claude/LECCIONES_ASISTENTES.md   (opcional)
docs/claude/CLAUDE_MD_ORIGINAL_v3.161.3.md  ← copia congelada, intocable, para la verificación
scripts/test-claude-md.mjs        ← garantía de que no se pierde nada (§5)
```

### 3.1 El índice de enrutado (dentro del núcleo)

Una tabla corta con este patrón: **«si vas a tocar X, lee antes Y»**. Esbozo:

| Si vas a tocar… | Lee antes |
|---|---|
| `src/lib/fitness*`, `FitnessView`, rangos, progreso, fotos de progreso, entrenamiento, `cumplimientoFitness`, `disciplinaFitness`, `rutinasCiclicas` | `docs/claude/LECCIONES_FITNESS.md` + `docs/FITNESS_DOCUMENTO_MAESTRO.md` + `docs/15_FITNESS/PLAN_DESARROLLO/` |
| Animación, transición, gesto, hoja, `motion*`, `index.css` animado, `CifraQueCambia`, `ListaAnimada`, `Plegable` | `docs/claude/MOTION_REGLAS.md` + `docs/MOTION_SYSTEM.md` §0 |
| Hoy, Calendario, Agenda, Biblioteca, Productividad (tareas, hábitos, Pomodoro, metas, rutinas), Sueño, Nutrición, Estudios | `docs/claude/LECCIONES_E3_NAV.md`, sección del módulo |
| Navegación, hubs, áreas, pila de atrás, scroll, Safari, iPhone | `docs/claude/LECCIONES_E3_NAV.md`, sección NAV/SC/NAVO/SF |
| Horario | `docs/claude/LECCIONES_HORARIO_SONIDO_RACHAS.md` + la parte de horario de `LECCIONES_E3_NAV.md` (GE F2, AS F1–F2) + `docs/19`/`docs/20` |
| Sonido, audio, rachas | `docs/claude/LECCIONES_HORARIO_SONIDO_RACHAS.md` |
| Imagen personal (`estilo-hombre`) | `docs/claude/LECCIONES_ESTILO_HOMBRE.md` + `docs/16` + `docs/08` |
| Asistentes, chatbots, IA | `docs/claude/LECCIONES_ASISTENTES.md` + `docs/15_ASISTENTES_MAESTRO.md` |
| Recuperar por qué se decidió algo, o qué versión lo hizo | `docs/claude/ESTADO_E_HISTORIAL.md` → `docs/03` → `CHANGELOG.md` |
| Buscar una lección concreta sin saber dónde está | `docs/claude/00_INDICE_CONTEXTO.md`, o `grep` en `docs/claude/` |

Debajo, una orden que no se negocia: **«Antes de escribir código en un módulo, lee su archivo de
lecciones. No es opcional: esas lecciones son las que antes cargaba este archivo.»**

### 3.2 Cada archivo de lecciones por dentro

- **Una cabecera de 5–10 líneas** con qué cubre, de qué líneas del `CLAUDE.md` original sale y cuándo leerlo.
- **Un índice de secciones** por fase (FIT F1, FIT F2…), para leer con `Read` + `offset` solo la parte que toca.
- **El texto literal**, en el **mismo orden** que tenía en `CLAUDE.md`, con títulos `###` por fase.
- **El orden de los archivos sí es libre**: la verificación (§5) compara líneas, no posiciones.

## 4. Cómo se conserva todo

### 4.1 La regla de la migración

> **Toda línea no vacía del `CLAUDE.md` actual aparece, carácter a carácter, en el núcleo o en uno de
> los archivos de `docs/claude/`.** No se reescribe ni se resume ninguna. Lo único nuevo son las
> cabeceras, los índices y las líneas-puntero del núcleo.

Las reglas transversales del núcleo (§2.1) son **líneas nuevas que apuntan** a su caso. El texto
original de cada caso sigue entero en su archivo.

### 4.2 Lo que se COPIA en vez de moverse

Las reglas de seguridad, autorizaciones, Supabase, Git y despliegue **se quedan en el núcleo
literales**. Si alguna aparece además dentro de una lección, ahí **también** se queda. Esa repetición
es intencionada: una regla de seguridad no puede depender de que se abra un archivo.

### 4.3 Las repeticiones: se comparan, no se borran

En esta fase **no se elimina ningún duplicado**. Hay tres grupos de repeticiones semánticas que
conviene revisar en una fase 2 aparte:

1. **Estado de los sonidos**: tres copias. Dicen lo mismo (46 archivos en `public/sonidos/` y SO F2
   cerrada), pero cada una lleva su historia: la mentira del panel de Ajustes, la nota escrita en tres
   sitios y la fecha de confirmación. Se pueden dejar en una sola **solo si las tres historias caben en ella**.
2. **DEP-29 y C-27**: dos copias de cada una. **La segunda es más nueva** (aplazado el 2026-10-17 en la
   v3.151.0, resuelto en la v3.151.0) y la primera no lo dice entero. Juntarlas sin cuidado podría dejar
   la versión vieja. Hay que conservar la frase de cierre de cada una.
3. **Lecciones repetidas** («buscar el nombre antes de crear», «normalizador», «UTC», «una comprobación
   que no puede fallar»): **no son duplicados**, son casos distintos de la misma lección. Se quedan
   todos, y la regla transversal del núcleo los nombra.

Si en la fase 2 se juntan copias, se hará con un diff de cada par a la vista y con la autorización de Josué.

### 4.4 Cómo se recupera la historia

Las decisiones se recuperan por cuatro caminos, ninguno de ellos nuevo:

- `docs/03_CONTRADICCIONES_DUPLICADOS_DEPENDENCIAS.md`: C-xx, DEP-xx y D2-xx.
- `CHANGELOG.md`: turno a turno.
- `docs/claude/ESTADO_E_HISTORIAL.md`: las cronologías que hoy están en `CLAUDE.md`.
- `docs/claude/CLAUDE_MD_ORIGINAL_v3.161.3.md`: la copia congelada del archivo actual, que permite leer
  una lección **exactamente como estaba** y en su sitio de antes.

## 5. Garantía mecánica: `scripts/test-claude-md.mjs`

La suite nueva entra en `verificar.sh` y hace cinco cosas:

1. **Ninguna línea se pierde.** Recorre cada línea no vacía de `CLAUDE_MD_ORIGINAL_v3.161.3.md` (sin
   espacios al principio ni al final) y exige que esté en el núcleo o en algún archivo de `docs/claude/`.
   Lista las que falten. Para demostrar que funciona, se le quita una línea a propósito y tiene que ponerse roja.
2. **El núcleo tiene techo.** Si `CLAUDE.md` pasa de **40 000 caracteres (~20 000 tokens)**, la suite se
   pone roja con un mensaje: «la lección nueva va a su archivo de `docs/claude/`, no aquí». Así no
   vuelve a crecer fase a fase.
3. **El índice apunta a sitios que existen.** Cada enlace del índice de enrutado lleva a un archivo
   real y, si nombra una sección, a una sección real.
4. **Las reglas críticas siguen en el núcleo.** Una lista de frases literales obligatorias:
   - `git fetch origin main`
   - `bash scripts/verificar.sh`
   - «a `main` solo con»
   - las D2-01…D2-08
   - las 12 reglas
   - «Josué despliega vía Vercel»
   - los límites de `.claude/settings.json`
   - «Lo que solo puede hacer él (SQL…)»
   - `PushNotification`
5. **La copia congelada no cambia.** Se compara su hash con uno fijado.

Y una regla para el futuro, que se escribe en el núcleo: **«Una lección nueva de una fase va a su
archivo de `docs/claude/`. Aquí solo entra si es transversal, y entonces como una línea con su enlace.»**

## 6. Estimación de tokens

| | Hoy | Propuesta |
|---|---:|---:|
| Se carga siempre (`CLAUDE.md`) | **~206 700** | **~14 000–18 000** |
| Ahorro en cada inicio y cada compactación | — | **~189 000–193 000 (−91 % a −93 %)** |
| Contexto libre tras compactar, de 300 000 | ~85 000 | ~270 000 |
| Coste de una tarea típica de un módulo | 206 700 | 15 000 + la parte que toque de su archivo: de 3 000 a 71 000 si se lee entero; con `offset`, una sección de 5 000–15 000 |
| Peor caso: tarea que cruza Fitness y Motion leyendo los dos archivos enteros | 206 700 | ~15 000 + 71 000 + 12 500 ≈ 98 500 |

En el peor caso realista se queda por debajo de la mitad de hoy. En el caso normal, en menos de una
décima. Y lo que se lee bajo demanda **se puede soltar al compactar**, cosa que no pasa con
`CLAUDE.md`, que se vuelve a cargar siempre: con eso desaparece el bucle de autocompact.

Método: `/context` da 206 700 tokens para 412 094 caracteres, o sea 1,99 caracteres por token. El resto
de cifras sale de dividir por ese mismo factor. Es una estimación, porque el tokenizador real varía
algo según el bloque (más emojis, más tokens).

## 7. Riesgos y cómo se cubren

| Riesgo | Cómo se cubre |
|---|---|
| Una lección que ya no se carga sola y nadie lee: el fallo que se repite | la orden obligatoria del índice (§3.1), un índice por módulo con las rutas de archivo, y las reglas transversales en el núcleo |
| El índice se desfasa al crear módulos | la comprobación 3 de §5, más la regla de que una fase nueva añade su línea al índice |
| El núcleo vuelve a crecer | el techo de la comprobación 2 de §5 |
| Perder una línea al mover | la comprobación 1 de §5 contra la copia congelada |
| Resumir una decisión y perder precisión | no se resume nada: el núcleo copia literal y las lecciones se mueven literales |
| Las 13 líneas añadidas sin commit en `CLAUDE.md` (rama actual) | la migración las **conserva tal cual** en el núcleo o en su archivo, y entran en la copia congelada. Antes de empezar se mira `git diff CLAUDE.md` y se decide con Josué si van a la rama o se apartan |
| La otra sesión edita `CLAUDE.md` en `main` mientras tanto | `git fetch origin main` justo antes de migrar. Si cambió, la copia congelada sale de **esa** versión y la comprobación 1 se rehace |
| Un `CLAUDE.md` de subdirectorio que se cargue sin querer | no se crea ninguno (§2.3) |
| Cifras viejas en el núcleo (las 32 275 comprobaciones) | se conservan tal cual, con su «contadas de la v3.152.0», y se actualizan como hasta ahora, en el commit de cifras |
| Que Claude dé por hecho que una regla no existe porque no la ve en el núcleo | una frase en el núcleo: «Si no lo ves aquí, búscalo en `docs/claude/` antes de concluir que no existe» |
| Que la sesión de ahora la ejecute sin permiso | no se hace: esta fase es solo el informe |

## 8. Plan de migración (fase 2, solo con autorización)

1. **Preparación.**
   - `git fetch origin main`.
   - Mirar `git status` y `git diff CLAUDE.md`, y decidir el destino de las 13 líneas sin commit.
   - Crear `docs/claude/CLAUDE_MD_ORIGINAL_v3.161.3.md` como copia exacta y anotar su hash.
2. **La verificación primero.** Escribir `scripts/test-claude-md.mjs` y comprobar que, con `CLAUDE.md`
   intacto y `docs/claude/` vacío, la comprobación 1 sale verde (porque todo sigue en el núcleo) y la
   del techo sale **roja**. Así se demuestra que mide.
3. **Mover**, archivo a archivo y con un script, no a mano:
   - cada bloque se corta de `CLAUDE.md` por sus líneas de inicio y fin (§1.2) y se pega **sin tocar
     una letra** en su archivo, debajo de una cabecera;
   - el orden es Fitness → E3/NAV → EH → HT/SO/RA → Motion → historial → asistentes;
   - después de cada archivo se pasa la comprobación 1.
4. **Escribir el núcleo**: lo que queda, más el índice de enrutado, las reglas transversales con su
   enlace y el bloque de «lo que hay que hacer ahora» reunido en un solo sitio.
5. **Revisión de las reglas críticas** (comprobación 4), y una lectura del núcleo de arriba abajo para
   ver que cada regla de seguridad, autorización, Git, Supabase y despliegue sigue clara.
6. **`bash scripts/verificar.sh` en verde**, con la suite nueva dentro.
7. **Medir**: abrir una sesión nueva y pasar `/context`, para confirmar que `CLAUDE.md` ronda los 15 000 tokens.
8. **Commit** en la rama que diga Josué, separado de cualquier otro trabajo. **No va a `main`** sin su
   autorización, y nunca mezclado con el trabajo de Horarios que está a medias.
9. **Fase 3 (opcional)**: revisar las repeticiones semánticas de §4.3 con un diff a la vista, cada una
   con su autorización.

Tiempo estimado de la fase 2: **2 a 3 horas**, de las que la mayor parte es escribir el núcleo y revisarlo.

## 9. Decisiones que necesita Josué

1. **Autorizar la fase 2** tal como está en §8.
2. **El destino de las 13 líneas** añadidas a `CLAUDE.md` en esta rama sin commit: ¿van con la
   migración o se apartan?
3. **La rama** donde va el commit de la migración, y si después se lleva a `main`. `main` es el
   `CLAUDE.md` que cargan todas las sesiones, también la de la otra cuenta.
4. **El techo del núcleo**: se propone 40 000 caracteres, unos 20 000 tokens.
