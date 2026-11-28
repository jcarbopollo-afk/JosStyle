## Lo primero que conviene hacer

🏁 **LA ENTREGA 3 ESTÁ CERRADA: 46 de 46 (v3.67.0).** Hechas la **F1 (Pulido global, v3.10.0)**, la
**F2 (Rachas, v3.12.0)**, la **F3 (Armario, v3.13.0)**, la **F4 (Economía, v3.15.0)**, la
**F5 (Horario, v3.17.0)**, la **F6 (Hoy, centro del día, v3.20.0)**, la
**F7 (Calendario: la agenda de un día, v3.27.0)**, la
**F8 (Calendario: la vista temporal, v3.28.0)** y la
**F9 (acciones rápidas entre Hoy, Agenda y Calendario, v3.29.0)** y la
**F10 (planificación avanzada y vista semanal, v3.30.0)** y la
**F11 (notificaciones y recordatorios reales, v3.31.0)** y la
**F12 (calendarios externos, v3.32.0)** y la
**F13 (estadísticas de planificación, v3.33.0)** y la
**F14 (pulido visual, UX y animaciones, v3.34.0)** y la
**F15 (PWA, iPhone y auditoría final, v3.36.0)**, que 🏁 **CIERRÓ EL BLOQUE HOY Y CALENDARIO** —las
diez fases HC—, y la **F16 (la Biblioteca como lanzador de mini-apps, v3.37.0)**, con la que empieza
el bloque de **Biblioteca**, la **F17 (Libros, v3.38.0)**, la **F18 (Guardados, v3.39.0)** y la
**F19 (Ideas, v3.40.0)**, la **F20 (Documentos, v3.41.0)**, la **F21 (Colecciones, v3.42.0)** y la
**F22 (integración y experiencia global, v3.43.0)**, que 🏁 **CERRÓ EL BLOQUE DE BIBLIOTECA** —las
ocho fases BL—. La
**F23 (Productividad como lanzador, v3.44.0)**, la **F24 (Hábitos, v3.45.0)**, la **F25 (Pomodoro,
v3.46.0)**, la **F26 (Tareas, v3.47.0)**, la **F27 (Metas y Objetivos, v3.48.0)**, la **F28
(Rutinas, v3.49.0)** y la **F29 (integración global, v3.50.0)**, que 🏁 **CERRÓ EL BLOQUE DE
PRODUCTIVIDAD** —las siete fases PR—, y la **F30 (el apartado Bienestar, v3.51.0)**, que 🏁
**CERRÓ EL BLOQUE BN**, la **F31 (Sueño, el registro simple, v3.52.0)** y la **F32 (la gráfica de
7 días móviles, v3.53.0)**, que 🏁 **CERRÓ SUEÑO**, y la **F33 (Nutrición, rediseño premium,
v3.54.0)**, con la que empieza el bloque de **Nutrición**, la **F34 (el sistema de días,
v3.55.0)**, la **F35 (los objetivos nutricionales, v3.56.0)**, la **F36 (el registro de
alimentos, v3.57.0)**, la **F37 (alimentos propios y favoritos, v3.58.0)**, la **F38 (las
estadísticas, v3.59.0)**, la **F39 (inteligencia y análisis nutricional, v3.60.0)** y la
**F40 (integración y cierre, v3.61.0)**, que 🏁 **CERRÓ EL BLOQUE DE NUTRICIÓN** —las ocho fases
NU—, y la **F41 (Estudios, home tipo teléfono y nueva arquitectura,
v3.62.0)**, con la que empieza el **último bloque de la entrega**, y la **F42 (estructura en árbol y
navegación por ramas, v3.63.0)**, la **F43 (asignaturas y gestión académica, v3.64.0)** y la
**F44 (exámenes, entregas y fechas, v3.65.0)**, la **F45 (apps de aprendizaje independientes,
v3.66.0)** y la **F46 (próximos eventos, resumen e integración final, v3.67.0)**, que 🏁 **CERRÓ
ESTUDIOS (6/6) Y LA ENTREGA 3 ENTERA (46/46)**. Con eso quedan **los siete bloques cerrados** —Hoy y
Calendario (10/10), Biblioteca (8/8), Productividad (7/7), Bienestar (1/1), Sueño (2/2), Nutrición
(8/8) y Estudios (6/6)—. El índice, con la
línea de cada fase dentro de la especificación literal, está en **`docs/11_ENTREGA3_ORDEN.md`**.

📸 **Y después de la Entrega 3, una fase suelta que pidió Josué: Ajustes · Perfil (v3.68.0).** La
foto de perfil —elegirla del dispositivo, que se guarde de verdad, que siga ahí al recargar, que se
vea redonda, cambiarla y quitarla— y que el nombre de los saludos salga del perfil. Su enunciado
repetía tres veces **qué NO tocar**: Apariencia, Pantalla principal y Preferencias generales. Vive
en `src/lib/fotoPerfil.js`, con `scripts/test-foto-perfil.mjs` detrás.

🧭 **Y después, la reorganización de la navegación que pidió Josué (2026-09-12).** Pasó **tres
prompts** de una vez y dijo que se podían dividir; la división es ésta:

| | Fase | Estado |
|---|---|---|
| **NAV F1** | La nueva arquitectura (Vida · Gestión · Bienestar · Además) + el apartado **Números** | ✅ **v3.69.0** |
| **NAV F4** | Eliminar una tarea desde la fila + icono nuevo de Hábitos | ✅ **v3.70.0** |
| **NAV F2** | 🏷️ **«Estilo de hombre» → «Imagen personal»** | ✅ **v3.71.0** |
| **NAV F3** | 📸 **Álbum** dentro de Relación: fotos reales, con su bucket propio | ✅ **v3.72.0** |

🏁 **Las cuatro están hechas**, y Josué ya **ejecutó el bloque de SQL del bucket `relacion`**
(*"ya lo he ejecutado, salió success"*, 2026-09-12), así que el Álbum sube fotos de verdad. ⏸ Lo
único que quedaba en sus manos de esta tanda era **C-31**, y la contestó él mismo en DIST F1
(ver más abajo).

🗂️ **Y después pasó dos prompts más, divididos en GE F1 y GE F2:**

| | Fase | Estado |
|---|---|---|
| **GE F1** | Tareas (eliminar, desmarcar), Día sin duplicar Productividad, y los tres macros en una fila | ✅ **v3.73.0** |
| **GE F2** | 🐛 El **solapamiento falso** del Horario | ✅ **v3.74.0** |

🔗 **Y después, dos fases sobre las asignaturas compartidas (2026-09-12):**

| | Fase | Estado |
|---|---|---|
| **AS F1** | El **catálogo compartido** de asignaturas entre Horario y Estudio | ✅ **v3.75.0** |
| **AS F2** | Quitar ≠ eliminar, con sus usos y su confirmación | ✅ **v3.76.0** |

⚠️ **Él mismo separó las dos:** *"NO modifiques todavía el problema interno de solapamientos del
Horario. Ese será la Fase 2."* 🏁 **Las dos están hechas y en `main`.**

🧭 **Y después, LA REORGANIZACIÓN DE TODA LA NAVEGACIÓN, en dos prompts que él mismo separó:**

| | Fase | Estado |
|---|---|---|
| **DIST F1** | La nueva arquitectura: **Inicio · Bienestar · Vida · Gestión · Ajustes** | ✅ **v3.77.0** |
| **DIST F2** | La **auditoría** de esa reorganización | ✅ **v3.78.0** |

🔓 **Y la única desviación que dejó la auditoría LA CONTESTÓ ÉL (v3.79.1, 2026-09-13).** Los hubs de
Bienestar, Vida y Gestión siguen siendo tarjetas anchas y su enunciado pedía *"icono, nombre debajo,
cuadrícula limpia"*; no se tocó porque la cuadrícula compacta **no tiene sitio para las dos líneas de
resumen de cada módulo** —«2 tareas pendientes», «1 clase hoy»—, o sea que cumplirlo al pie de la
letra habría borrado una función. Su respuesta **dice qué quería decir el apartado**: *"SE QUEDA COMO
ESTA pq as mini apps las qria para los sub modulos q estsn dentro de los mudulos de las areas"* — la
cuadrícula era para **los submódulos de dentro de los módulos de un área**, y ahí está: Mente,
Organización y Progreso. ⚠️ **La entrada de `DESVIACIONES` se queda escrita, resuelta, con sus
palabras y su fecha, en vez de borrarse**: borrarla dejaría la pregunta viva y la respuesta perdida,
que es cómo este proyecto acabó con la mentira de los sonidos escrita en tres sitios.

📱🧭 **Y después, dos fases más que pasó de una vez (2026-09-13) y que él mismo dejó separadas:**

| | Fase | Estado |
|---|---|---|
| **SC F1** | Scroll, cabeceras fijas y el acordeón que dejaba un hueco en el iPhone | ✅ **v3.80.0** |
| **NAVO F1** | **Atrás vuelve de donde viniste**, no al área del módulo | ✅ **v3.81.0** |
| **SF F1** | 🍎 El **barrido de Safari** (ésta no la pidió él: sale de la SC F1) | ✅ **v3.82.0** |

