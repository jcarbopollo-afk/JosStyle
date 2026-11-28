## Decisiones cerradas de Josué (no reabrir)

Las contestó él por escrito al empezar la Entrega 2. Están desarrolladas en
`docs/06_ENTREGA2_ANALISIS.md` §7 como **D2-01 … D2-08**. En corto:

| | Decisión |
|---|---|
| **D2-01** | **Sonido y Rachas son DOS módulos independientes.** No mezclar sus especificaciones ni su numeración. |
| **D2-02** | **La regla de "no sobregamificar" NO se deroga.** Nada de puntos, niveles ni monedas en Bienestar. XP y niveles solo dentro de Sonido/Rachas, sin salir de ahí. |
| **D2-03** | **Amazon: arquitectura sí, afiliación no.** Ni catálogo, ni productos, ni API, ni cuenta de afiliados inventados. |
| **D2-04** | **Contenido educativo: estructura ahora, contenido después.** Ninguna fase se bloquea por falta de artículos. |
| **D2-05** | **Orden confirmado**, con Estilo de Hombre al final. |
| **D2-06** | **AXION se aplaza** y no bloquea las 106 fases. |
| **D2-07** | **Inicio, Buscador y Módulos son un solo sistema.** Prohibido crear una cuarta lista de "qué se ve en Inicio". |
| **D2-08** | **El proyecto se llama JosStyle.** |

⚠️ **Regla 49 (de Josué):** *"Si encuentras cualquier otra contradicción entre las 100 prompts, no la
resuelvas por tu cuenta: detente y pregúntamela antes de implementar esa parte."*

🔓 **Y la matizó él mismo el 2026-09-13, al contestar C-33:** *"Tienes permiso para eso que me has
preguntado. Siempre: no me preguntes, porque si no paras el flujo."* Así que **ya no se detiene
nada**: una contradicción se resuelve con **la lectura que respeta las dos partes**, se anota en
`docs/03` con su motivo y sus palabras, y **se sigue construyendo**; se le cuenta al cerrar el turno,
sin esperar respuesta. Lo único que sí se para es lo que **no se puede hacer sin él** —un bloque de
SQL que tenga que ejecutar, una cuenta que tenga que registrar—, y eso no es una contradicción: es
una dependencia (DEP-29, DEP-30). No aplica a las contradicciones ya listadas con decisión tomada.

## Documentación: qué leer y en qué orden

| Necesitas... | Lee |
|---|---|
| Entender el proyecto entero | **`docs/01_ESPECIFICACION_MAESTRA.md`** |
| Saber qué construir a continuación | **`docs/02_ORDEN_DE_FASES.md`** |
| Evitar romper algo o repetir un debate ya cerrado | **`docs/03_CONTRADICCIONES_DUPLICADOS_DEPENDENCIAS.md`** |
| Saber qué archivo tocar | **`docs/04_INVENTARIO_ESTADO_ACTUAL.md`** |
| Comprobar que no falta nada | **`docs/05_CHECKLIST_GLOBAL.md`** |
| Saber qué se hizo en la **Entrega 3** (46 fases — 🏁 **cerrada**) | **`docs/11_ENTREGA3_ORDEN.md`** |
| Trabajar en la **Entrega 2** (7 módulos nuevos, 106 fases) | **`docs/06_ENTREGA2_ANALISIS.md`** y **`docs/07_CHECKLIST_ENTREGA2.md`** |
| Diseñar o construir **asistentes, patrones, IA o planes** (🚨 **DA-09:** análisis, motores, asistentes y chatbots —también los conversacionales del Pro— **sin inferencia generativa ni claves de IA**; solo la IA libre Premium, al final, puede usar una API generativa. Los 12 `AIPanel` actuales no se tocan sin decisión aparte) | **`docs/15_ASISTENTES_MAESTRO.md`** y su inventario `docs/15_asistentes/INVENTARIO.md` |
| La especificación literal de las Entregas 2 y 3 | `especificaciones/` 🔒 **intocable** |
| El contexto histórico turno a turno | `CHANGELOG.md` |
| El documento que Josué pasa entre conversaciones | `HANDOFF.md` ⚠️ *sus secciones numeradas están desactualizadas — ver C-20* |
| La especificación literal de Ajustes | `ESPECIFICACION_AJUSTES_ENTREGA1.md` 🔒 **intocable** |

`docs/00_INDICE.md` es el índice completo de la carpeta.

## Las 12 reglas que más se rompen

1. **Una fase por turno.** Nunca construir varias a la vez, ni adelantar la siguiente.
2. **`COLORS` es un singleton mutable.** Nunca `const { x } = COLORS`. Nunca un segundo sistema de
   tokens. Nunca un hex suelto fuera de `tokens.js`.
3. **Todo overlay `fixed inset-0` va con `createPortal(..., document.body)`.** Si no, se ancla al
   contenedor de `.module-enter` y aparece "abajo del todo" (bug real ya corregido).
4. **En `App.jsx`, todos los `useEffect` y `aplicarTema()` van ANTES de los `return` condicionales.**
   Ya se produjo el error "Rendered more hooks than during the previous render".
5. **`saveData` sobrescribe, no fusiona.** Guardar `ajustes` exige mandar el paquete completo.
   **`loadData` no fusiona con el default:** todo campo nuevo se carga con
   `{ ...DEFAULT_X, ...guardado }`.
6. **Relación nunca sale de su sitio:** `PinGate` sobre el módulo entero, fuera del export, fuera de
   `currentState`, y en el Calendario solo si está desbloqueada en la sesión.
7. **La IA nunca se dispara sola.** Siempre a un toque explícito. Nunca añade objetivos. Nunca
   objetivos calóricos o de peso estrictos. `AVISO_DOCTRINAL` obligatorio en los paneles de Fe.
8. **Nunca simular una función que no existe.** Nada de controles decorativos, cifras inventadas ni
   "próximamente". Si algo no es posible, se dice con una frase corta en la propia interfaz.
9. **Nunca dejar notas internas de desarrollo** ("Fase X", "apartados X-X", "queda pendiente") en
   pantallas que ve Josué.
10. **Exactamente 5 pestañas** en la barra inferior. Un módulo nuevo entra en un área existente.
11. **Nunca duplicar el dato de otro módulo en el Calendario** — siempre derivado y de solo lectura.
    Nunca materializar ocurrencias de un evento recurrente.
12. **Josué despliega vía Vercel, no Replit.** Las menciones a Replit en `CHANGELOG.md` son historia
    obsoleta: no investigarlas ni reabrirlas.

La lista completa (49 reglas) está en `docs/01_ESPECIFICACION_MAESTRA.md` §11.

## Cambio mínimo y robustez

Complementa las reglas de este archivo y de `docs/01` §11: no sustituye ninguna ni autoriza a saltarse
una prueba, un documento o un procedimiento obligatorio. **Si choca con otra regla, manda la otra.**

1. **Lo suficiente, y entero.** Se construye lo que pide la tarea o su especificación, completo, y nada
   más: ni abstracciones, opciones, dependencias ni código «para más adelante» que nadie haya pedido.
   Las piezas que el proyecto ya exige —`motion.js`, `MODULOS_EH`, `tokens.js`, los motores— no son
   abstracciones nuevas: se usan.
2. **Lo del proyecto antes que lo nativo, y lo nativo antes que una dependencia.** Lo que ya existe se
   reutiliza después de comprobar su firma y lo que devuelve; no se añade una dependencia para lo que
   resuelven unas líneas o el navegador.
3. **Entre dos soluciones del mismo tamaño, la que aguanta los casos límite**: `null` no es cero, fechas
   en local, datos corruptos, sin conexión.
4. **Nunca se recorta para escribir menos**: validación, seguridad, privacidad, accesibilidad, manejo de
   errores y lo que evita perder datos.
5. **El alcance mínimo incluye todo lo que el cambio obliga a tocar**: quien lo llama, su normalizador
   (regla 5), los mapas y auditorías, las comprobaciones del recorrido y la documentación de cierre. Se
   arregla la causa, no el síntoma, y nunca se afloja una comprobación para que pase.
6. **Lo que la tarea no pide cambiar no cambia**, y lo guardado conserva sus ids, claves y campos. Una
   comprobación que el cambio deja vieja se da la vuelta, no se borra.
7. **Terminado es `bash scripts/verificar.sh` en verde.** Un fallo se cuenta con su causa, pero explicarlo
   no autoriza a subir a `main`.

