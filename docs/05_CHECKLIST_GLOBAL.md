# JosStyle — CHECKLIST GLOBAL

> Instrumento de verificación exhaustivo. Cubre **todo** lo especificado en el Prompt Maestro
> (21 fases), la Especificación de Ajustes (apartados 1–202), el resumen de AXION (203–1300), los
> cuatro prompts propios posteriores y las tres especificaciones puntuales.
>
> **Leyenda**
> `[x]` construido y verificado en código · `[~]` construido parcialmente ·
> `[ ]` especificado, no construido · `[-]` imposible con la arquitectura actual o descartado
> explícitamente · `[?]` construido pero **no verificado en ejecución real**
>
> ⚠️ **Casi todo lo marcado `[x]` desde v1.0.1 en adelante es en realidad `[?]`** — ver
> `04_INVENTARIO_ESTADO_ACTUAL.md` §8. La sección **Z** de esta checklist recoge la verificación
> real como bloque aparte.

---

## A. PROMPT MAESTRO — Fases 1 a 21

### A.1 Fase 1 — Base (Dashboard, Sueño, Entrenamiento, Economía)
- [x] Dashboard "Hoy" con saludo contextual y fecha
- [x] Módulo Sueño con registro y duración calculada
- [x] Módulo Entrenamiento (calistenia con nivel por habilidad + fútbol)
- [x] Módulo Economía (saldo, movimientos, hucha)
- [x] Modo oscuro con paleta azul metálica
- [x] Selector de color de acento
- [x] Puntuación diaria — **rehecha en v1.23.0**: mide el día real, solo cuenta las áreas que Josué usa, con desglose explicable (`src/lib/puntuacion.js`, 22 pruebas)

### A.2 Fase 2 — Backend real
- [x] Supabase: registro, inicio y cierre de sesión con email/contraseña
- [x] Tabla `app_data` con RLS y 4 políticas por usuario
- [x] Sincronización entre dispositivos
- [x] Migración de Artifact único a proyecto Vite con estructura de carpetas
- [x] Proxy serverless `api/ask-ai.js` con la clave solo en servidor
- [x] Manejo elegante de "IA no configurada" (503 + la app sigue funcionando)
- [x] Exportación a **CSV**
- [x] Exportación a **Excel**
- [ ] Exportación a **PDF** → **R8.8**
- [x] Historial de cambios (10 pasos) + botón "Deshacer último cambio"
- [x] Mecanismo de PIN preparado
- [x] `manifest.json` — PWA instalable desde Safari
- [x] `SETUP.md` con la guía completa
- [ ] Importación CSV del banco → **R2 pendiente / DEP-21**
- [ ] Detección de duplicados en la importación

### A.3 Fase 3 — Salud
- [x] Peso · [x] grasa corporal · [x] frecuencia cardíaca · [x] tensión sistólica/diastólica
- [x] Notas libres por medida
- [x] Gráfico de evolución del peso (recharts, desde 2 registros)
- [x] Aviso in-app si han pasado ≥7 días sin registrar
- [x] Historial médico: Lesión / Enfermedad / Medicamento / Síntoma / Vacuna / Análisis / Otro
- [x] Fotos de progreso en bucket privado `progreso`, con nota, miniatura y borrado
- [x] Fotos protegidas por PIN (hoy vía la acción `fotos_privadas`)
- [x] URLs firmadas de 1 hora, nunca públicas
- [x] IMC / BMR / TDEE **siempre orientativos**, en Ajustes → Perfil
- [x] Fotos fuera del sistema de deshacer y fuera de la exportación
- [x] Pestaña separada de Sueño y de Nutrición

### A.4 Fase 4 — Nutrición
- [x] Comidas: nombre, kcal, proteínas, carbohidratos, grasas, fibra
- [x] Totales del día
- [x] Agua: contador en ml con ±1 vaso (250 ml)
- [x] Favoritos: guardar comida como plantilla y volver a registrarla de un toque
- [x] Escaneo por **código de barras** (`@zxing/library`, cámara trasera)
- [x] Open Food Facts: nombre, marca y macros por 100 g, sin clave
- [x] Recálculo automático según los gramos reales indicados
- [x] Escaneo **por foto** que rellena el formulario (nunca guarda solo)
- [x] IA centrada en hábitos, **nunca cifras estrictas**
- [-] "Recetas" como estructura propia — cubierto por Favoritos, no se pidió más detalle

### A.5 Fase 5 — Calistenia a fondo + Fútbol
- [x] Las 7 habilidades: Handstand, Front Lever, Back Lever, Planche, Human Flag, Muscle Up, L-Sit
- [x] Tarjeta desplegable por habilidad con slider de nivel
- [x] **Progresión** editable a mano
- [x] Progresión **generada por IA** (4–6 pasos en JSON según nivel)
- [x] Progresión **mixta** (IA + edición posterior)
- [x] **PRs** con fecha automática, valor de texto libre y nota
- [x] **Sesiones**: "He entrenado esto hoy", una vez al día por habilidad
- [x] Racha de días consecutivos
- [x] **Aviso de sobreentrenamiento** a los 4 días seguidos
- [x] Subida de **vídeo** a bucket privado (100 MB, mp4/mov/webm)
- [x] **Análisis de técnica** por 4 fotogramas extraídos en el navegador
- [x] Análisis guardado en el propio vídeo para no repetirlo
- [x] Análisis **nunca automático**, solo a toque explícito
- [x] **Comparación mes a mes**: hasta 2 vídeos de la misma habilidad lado a lado
- [x] **Fútbol**: registro ligero de partidos puntuales
- [x] Vídeos fuera del sistema de deshacer

### A.6 Fase 6 — Estudios
- [x] Programas en pestañas (Bachillerato y Música por defecto)
- [x] Programas **ampliables desde la propia vista** (lista editable, no enum)
- [x] Asignaturas en tarjetas desplegables
- [x] Registro rápido de horas de estudio + total de la última semana
- [x] Exámenes: fecha, tema, nota objetivo, días restantes, nota obtenida
- [x] **Plan de repaso por IA** (3–7 pasos según días restantes), siempre editable
- [x] Plan que la IA propone pero **Josué decide y ejecuta**
- [x] "Explícame un concepto" — caja de pregunta libre
- [x] **Correlación sueño ↔ estudio** (umbral 7 h, mín. 2 días por grupo)
- [x] `cruzarPorFecha` genérica, pensada para reutilizarse en la Fase 16

### A.7 Fase 7 — Negocio
- [x] Lista de proyectos/ideas: nombre, estado, notas
- [x] Estados: Idea / En marcha / Pausado
- [x] Ingresos y gastos totales editables + balance calculado
- [x] `AIPanel` "Mejorar mis ideas"
- [x] Exportación incluida
- [-] Clientes, tareas y movimientos como listas separadas — 🔒 **descartado a propósito**

### A.8 Fase 8 — Productividad
- [x] Hábitos con **racha en pausa** (un día fallado no la rompe; dos seguidos sí)
- [x] Mejor racha guardada aparte
- [x] Rutinas / checklists con progreso X/Y
- [x] "Reiniciar rutina para hoy"
- [x] Pomodoro 25/5 con contador de sesiones de hoy
- [x] Tareas con fecha límite opcional, pendientes/hechas separadas
- [x] Metas a corto plazo (periodo, objetivo numérico, barra de progreso)
- [x] `addDays` en `helpers.js`
- [x] Pomodoros fuera del deshacer y de la exportación
- [ ] **Periodicidad en hábitos y rutinas** ("toca a diario", "toca los lunes") → **R2.1**

### A.9 Fase 9 — Objetivos
- [x] Plazos 30 días / 90 días / 1 año / 5 años / 10 años
- [x] Estado activo / cumplido
- [x] Aviso de revisión a los 30+ días sin revisar
- [x] Revisión asistida por IA que valora el conjunto
- [x] La IA **sugiere como máximo un objetivo nuevo y nunca lo añade sola**
- [x] `AIPanel` "¿Voy por buen camino?"
- [x] `ultimaRevision` fuera del deshacer

### A.10 Fase 10 — Diario
- [x] Ánimo 1–5 con emoji
- [x] Cómo me he sentido / qué he aprendido / qué mejoraré mañana
- [x] **Una entrada por día** (precarga la de hoy en vez de duplicar)
- [x] Entradas anteriores en tarjetas plegables, con borrado
- [x] `AIPanel` "Detectar patrones emocionales" sobre las 20 más recientes
- [x] Admite abiertamente cuando hay pocas entradas
- [x] Nunca se dispara sola
- [x] `Textarea` compartido creado aquí
- [x] Sin PIN, por petición explícita

### A.11 Fase 11 — Biblioteca
- [x] PDFs · [x] vídeos · [x] fotos · [x] apuntes de texto · [x] enlaces
- [x] Un único bucket `biblioteca` con el tipo en la fila de datos
- [x] **Extracción de texto del PDF en el navegador** → `textoExtraido`
- [x] **Búsqueda dentro del contenido de los PDFs**
- [x] Un PDF escaneado sin texto no bloquea la subida — se avisa en la tarjeta
- [x] Buscador único sobre título, apuntes, enlaces y texto extraído
- [x] Fragmento de contexto alrededor de la coincidencia (`snippet()`)
- [x] Filtro por tipo (Todos / PDFs / Vídeos / Fotos / Apuntes / Enlaces)
- [x] Borrado que elimina también el archivo de Storage
- [x] Split `biblioteca` (con deshacer) / `bibliotecaArchivos` (sin deshacer)
- [-] IA en Biblioteca — 🔒 no pedida, no añadir

### A.12 Fase 12 — Relación (privado)
- [x] Nombre de la pareja, editable
- [x] Lista de fechas importantes (etiqueta + fecha)
- [x] **Módulo entero detrás de `PinGate`**
- [x] Recordatorio en el Dashboard con cuenta atrás, sin pedir PIN
- [x] `diasHasta()` / `proximaOcurrencia()`
- [x] Excluida de la exportación y de `currentState`
- [x] Fechas con año real, sirviendo para aniversarios y para fechas puntuales
- [x] Edición de fechas (añadida en v1.22.0)
- [x] Tipo de fecha + "repetir cada año" (v1.22.0)
- [-] Fotos en Relación — no pedidas
- [-] Sistema de múltiples personas/contactos — 🔒 descartado explícitamente
- [-] Acceso propio de la pareja al módulo — pospuesto indefinidamente

### A.13 Fase 13 — Recordatorios románticos
- [x] Los 11 días: Aniversario · Cumpleaños · Día de la Novia · Día del Peluche · Día de las Flores
      Amarillas · Día del Chocolate · Día del Cine · Día del Maquillaje · Día del Anillo de Promesa ·
      Día de los Collares · Día de los Poemas
- [x] Chips que rellenan y abren el **mismo formulario** de "Fechas"
- [x] Mismo array `relacion.fechas`, sin modelo paralelo
- [x] Chips ya usados marcados con check
- [x] Nada se autogenera: Josué escribe la fecha
- [x] Recurrencia anual como cálculo de visualización, no como entrada nueva

### A.14 Fase 14 — Fe y vida espiritual
- [x] **Servicio**: Eucaristía / Anuncio / Preparación / Palabra / Otro, con fecha y notas
- [x] **Calendario**: Convivencia / Reunión / Catequesis / Retiro / Otro, Próximos y Pasados
- [x] **Diario espiritual** en array propio, con `AIPanel`
- [x] **Objetivos** espirituales por plazo, con `AIPanel`
- [x] `AVISO_DOCTRINAL` en **ambos** paneles de IA
- [x] Sin PIN
- [x] Sin recurrencia anual en los eventos
- [x] Incluido en la exportación
- [ ] `fe.eventos` como fuente derivada del Calendario Universal → **R2.2 / D-06**

### A.15 Fase 15 — Bienestar digital
- [x] Índice de **productividad** · [x] de **distracción** · [x] de **equilibrio**
- [x] Ventana móvil de 7 días
- [x] Tiempo de uso: alta manual (categoría, actividad, minutos, fecha), últimos 25
- [x] Concentración: temporizador 10/20/30/45/60 min
- [x] Mensaje breve al completar + recuento semanal (no puntuación)
- [x] Reflexión: 3 preguntas guía + texto libre, nunca automática
- [x] Aviso explícito de que no intercepta apps reales
- [x] Aviso explícito de que el temporizador no bloquea otras apps
- [x] Sin sobregamificar: sin puntos, niveles, monedas ni rachas nuevas
- [-] **Importación automática del Tiempo de Uso — imposible** (un navegador no puede leerlo del SO)

### A.16 Fase 16 — Estadísticas y correlaciones
- [x] Correlación sueño ↔ estudio
- [x] Correlación sueño ↔ ánimo del Diario
- [x] Correlación entreno ↔ ánimo del Diario (umbral más alto: 3 días por grupo)
- [x] Mínimo de días por grupo antes de mostrar nada
- [x] Dice abiertamente qué le falta cuando no hay datos
- [x] Solo lectura, sin clave propia ni exportación
- [ ] Ampliar a más pares de módulos ("amplía de 3-4 correlaciones hacia el resto") → abierto

### A.17 Fase 17 — Predicciones
- [x] `prediccionObjetivo` — aritmética de fechas
- [x] `prediccionAbandonoHabito` — riesgo bajo/medio/alto
- [x] `prediccionPeso` — regresión lineal simple + estimación a 30 días
- [x] `prediccionFuerza` — **constancia, nunca una cifra inventada**
- [x] `prediccionAhorro` — neto medio mensual a 3 meses
- [x] `prediccionNotas` — media de los 3 últimos, **no regresión**
- [x] Todas admiten datos insuficientes
- [x] Solo lectura, sin clave propia ni exportación

### A.18 Fase 18 — IA con memoria a fondo
- [x] Tono a medio camino entre prudente y directo
- [x] `AIPanel` acepta adjuntar **foto/captura**
- [x] `AIPanel` acepta adjuntar **PDF** (texto extraído, no binario)
- [x] Aviso a la IA si el PDF no tiene texto extraíble
- [x] Adjunto limpiado tras cada pregunta
- [x] Multimodalidad dentro del componente compartido, sin tocar las 13 vistas
- [x] **Buscador universal** en lenguaje natural (icono fijo arriba a la derecha)
- [x] **Panel de sugerencias** fijo arriba a la izquierda (bombilla)
- [x] Máximo 2 sugerencias, **solo tras tocar "Generar sugerencias"**
- [x] Ambos usan `currentState`, que excluye `relacion`
- [x] `fileToBase64` compartido

### A.19 Fase 19 — Personalización total
- [x] Reordenar cualquier sección de "Más"
- [x] Ocultar/mostrar cualquier sección
- [x] Confirmación **solo al ocultar**, nunca al volver a mostrar
- [x] Cambiar icono desde un catálogo de 8, o volver al original
- [x] Icono guardado como clave string, nunca como componente
- [x] Proteger con PIN cualquier sección
- [x] Hasta 4 métricas favoritas de 6, con orden propio
- [x] `PRIMARY_NAV` y "Ajustes" fuera de la personalización
- [x] Ocultar un módulo nunca borra sus datos
- [x] Guardado directo, sin deshacer
- [-] Constructor de módulos arbitrarios — 🔒 descartado
- [-] "Cambiar gráficos" — no se pidió con detalle; el color ya se personaliza

### A.20 Fase 20 — Funciones transversales avanzadas ⚠️ **NO COMPLETA**
- [x] **Centro de logros**: 12 insignias binarias sobre 10 módulos
- [x] **Mapa de vida**: Objetivos como línea de tiempo
- [x] Solo lectura, sin datos propios, sin exportación
- [x] Automatización 1: `AvisoSuenoCorto` (< 7 h)
- [x] Automatización 2: `AvisoRachaEnRiesgo`
- [x] Automatización 3: `AvisoExamenSinHoras`
- [x] Modos viaje / vacaciones / exámenes (3 plantillas fijas)
- [x] Modos que no ocultan ni reordenan módulos
- [x] 🔴 **Sistema de puntuación diaria** ("punto intermedio entre informativo y juego") — construido en v1.23.0
- [ ] 🔴 **Revisión automática semanal / mensual / anual** → **R4.2**
- [ ] Motor de automatizaciones más allá de las 3 fijas → **R4.3**, solo si Josué lo pide
- [-] Editor visual de automatizaciones — pospuesto indefinidamente

### A.21 Fase 21 — Pulido final y QA
- [x] Auditoría de colores hexadecimales sueltos fuera de `tokens.js`
- [x] Revisión de código de `exportData.js` y `supabase.js`
- [x] Revisión del tono de los 13 `AIPanel`
- [x] Confirmado que Salud/Nutrición evitan objetivos estrictos
- [x] Confirmado `AVISO_DOCTRINAL` en ambos paneles de Fe
- [x] Repaso visual/contraste leyendo el JSX de las 20 vistas
- [x] Dos inconsistencias corregidas (`SectionTitle` en Settings, `size={16}` en Training)
- [ ] **Pruebas reales de exportación, offline y sincronización de extremo a extremo** → **R1**

### A.22 Pospuesto indefinidamente por el propio Prompt Maestro
- [-] Editor visual de automatizaciones
- [-] API externa
- [-] Chat único de IA con acceso a todos los módulos a la vez

---

## B. AJUSTES — Arquitectura general (apartados 1–48)

- [x] Ap. 1 — Centro de configuración único, no pantalla secundaria
- [~] Ap. 1 — Efecto inmediato, consistente y **reversible** (falta reversibilidad, ver C-17)
- [x] Ap. 2 — Cualquier ajuste en <3 interacciones o por buscador
- [~] Ap. 3 — Cabecera: [x] nombre · [ ] fotografía · [ ] saludo contextual · [ ] nivel del sistema ·
      [x] acceso al perfil · [x] buscador · [ ] contracción progresiva al desplazar
- [~] Ap. 3 — Pie: [x] versión · [ ] número de compilación · [ ] enlaces legales · [ ] créditos ·
      [~] información técnica
- [x] Ap. 3 — El pie nunca se mezcla con las opciones
- [~] Ap. 4 — **Orden fijo de 14 categorías** (12 implementadas; faltan IA y Experimental — **C-03**)
- [x] Ap. 4 — Sin reordenación automática
- [x] Ap. 5 — Componente de tarjeta reutilizable con icono, título, descripción y flecha
- [ ] Ap. 5 — Indicadores extra: configuración incompleta / nueva función / sincronización
      desactivada / error / actualización disponible → **R3.10**
- [x] Ap. 5 — Animaciones ≤220 ms
- [x] Ap. 6 — Jerarquía por frecuencia de uso
- [x] Ap. 7 — Guardado automático, **sin botones Guardar/Aceptar/Aplicar**
- [x] Ap. 8 — Conjunto cerrado de 14 componentes
- [x] Ap. 9 — Todo ajuste es booleano / selección única / múltiple / numérico / texto / acción
- [~] Ap. 10 — Los 8 estados de control (reposo, pulsado, activo, desactivado, bloqueado, cargando,
      sincronizando, error) → **R3.10**
- [x] Ap. 11 — Descripción ≤80 caracteres que explica el efecto, no el uso
- [x] Ap. 12 — Transición lateral 200–250 ms Ease Out
- [ ] Ap. 12 — **Volver restaura la posición de scroll exacta** → **R3.7**
- [x] Ap. 13 — Categorías divididas en bloques con encabezado
- [x] Ap. 14 — Un mismo tipo de configuración nunca con componentes distintos
- [x] Ap. 15 — Categorías desacopladas y ampliables sin tocar las existentes
- [x] Ap. 16 — Pantalla independiente por categoría
- [x] Ap. 17 — Estructura interna idéntica en todas
- [x] Ap. 18 — Bloques temáticos
- [x] Ap. 19 — Tipos de elemento cerrados
- [x] Ap. 20 — Espaciado normativo
- [x] Ap. 21 — Jerarquía tipográfica compartida, sin tamaños arbitrarios
- [x] Ap. 22 — Iconografía de una única librería (Lucide), sin mezclar estilos
- [~] Ap. 23 — Los 9 estados de ajuste → **R3.10**
- [~] Ap. 24 — Ciclo de persistencia de 7 pasos ([x] interacción · [x] UI inmediata ·
      [~] validación · [x] guardado · [x] sync · [ ] confirmación visual · [ ] reversión en error)
- [ ] Ap. 25 — Confirmación visual: indicador de guardado, mensaje, animación, **háptica** → **R3.11**
- [x] Ap. 25 — Sin ventanas emergentes para acciones rutinarias
- [ ] Ap. 26 — **Deshacer con prioridad sobre confirmaciones** para lo reversible → **R3.11 / C-17**
- [~] Ap. 27 — Dependencias entre configuraciones comunicadas con **texto contextual**
- [x] Ap. 28 — Configuración contextual (permiso denegado → explicación, no controles inútiles)
- [~] Ap. 29 — Apartado "Configuración avanzada" por categoría (solo existe `modoColorAvanzado`)
- [ ] Ap. 30 — **Modo desarrollador** oculto tras una secuencia → **R3.9**
- [x] Ap. 31 — Helper text breve, sin tecnicismos
- [~] Ap. 32 — **Buscador global** que indexa nombre, descripción, categoría, palabras clave y
      sinónimos (hoy solo filtra tarjetas de categoría) → **R3.2**
- [ ] Ap. 33 — **Ajustes frecuentes** (automáticos) + **favoritos ⭐** → **R3.8**
- [ ] Ap. 34 — **Historial de cambios de configuración** → **R3.12**
- [~] Ap. 35 — Restablecer por categoría ([x] Perfil, Apariencia, Notificaciones) · [ ] global ·
      [ ] resumen previo · [ ] copia de seguridad automática previa → **R3.3**
- [~] Ap. 36 — **Copia de seguridad de configuración exportable/importable y versionada** → **R3.4**
- [~] Ap. 37 — Compatibilidad hacia atrás (patrón de merge aplicado; sin sistema formal)
- [ ] Ap. 38 — **Sistema de migración de configuraciones** → **R9.6**
- [~] Ap. 39 — Separación explícita configuración global (sincroniza) vs local
- [ ] Ap. 40 — Resolución de conflictos con registro
- [ ] Ap. 41 — **Configuración offline completa** con cola de sincronización → **R9.5**
- [~] Ap. 42 — Gestión de errores en lenguaje comprensible, nunca "Error 502"
- [~] Ap. 43 — Accesibilidad completa ([x] alto contraste · [x] escalado de texto · [x] reducir
      movimiento · [x] forma+color · [ ] lector de pantalla · [ ] navegación por teclado ·
      [~] áreas táctiles) → **R6.8**
- [~] Ap. 44 — Rendimiento y carga diferida por categoría
- [~] Ap. 45 — Consumo energético / modo ahorro
- [x] Ap. 46 — Nada sensible en texto plano (el PIN va hasheado con salt)
- [ ] Ap. 47 — **Registro de auditoría** de modificaciones importantes → **R3.12**
- [x] Ap. 48 — Fácil de encontrar, comprender, modificar, revertir y difícil de romper

---

## C. AJUSTES — Perfil (49–78)

- [x] 49–51 — Bloques: Identidad, Física, Deportiva, Académica, General, Acciones
- [ ] **52 — Fotografía de perfil**: tomar / elegir / eliminar / sustituir, recorte cuadrado,
      vista previa, compresión, caché, **avatar con iniciales si no hay foto** → **R5.1**
- [x] 53 — Nombre con validación y normalización
- [x] 54 — Fecha de nacimiento; **edad siempre calculada, nunca editable**
- [x] 55 — Sexo (solo para cálculos fisiológicos)
- [~] 56 — Altura con **unidad configurable y conversión automática** (falta la conversión)
- [x] 57 — Peso actual como valor de referencia
- [ ] 57 — **Sincronización real con el historial de Salud** → **R5.2 / D-10**
- [x] 58 — Peso objetivo
- [x] 59 — Nivel de actividad (5 niveles) que recalcula las métricas dependientes
- [x] 60 — Objetivo principal
- [x] 61 — Deportes practicados (selección múltiple, escalable)
- [x] 62 — Nivel deportivo (nunca limita acceso a funcionalidades)
- [x] 63 — Años de experiencia
- [x] 64 — Lesiones relevantes (zona, estado, fecha, observaciones)
- [x] 65 — Nivel educativo · [x] 66 — Estudios actuales · [x] 67 — Profesión
- [~] 68 — **Idioma principal** (solo `es`; arquitectura lista, sin i18n real) → **R5.6**
- [~] 69 — **Zona horaria** (se guarda; falta UTC interno + conversión en visualización) → **R5.4**
- [~] 70 — **País y región** (se guardan; sin efecto en formatos, moneda ni primer día) → **R5.5**
- [~] 71 — **Sistema de unidades** (se guarda la preferencia; **sin conversión real**) → **R5.3**
- [x] 72 — Exportación del perfil (sin contraseñas, tokens ni biometría)
- [x] 73 — Importación con confirmación previa
- [~] 73 — Sustituir completo **o fusionar bloques** (hoy solo sustituye completo)
- [x] 74 — Restablecimiento completo con advertencia
- [~] 74 — Restablecimiento **parcial** por campos
- [~] 75 — Validaciones globales con error junto al campo explicando el motivo
- [~] 76–77 — Single Source of Truth con propagación reactiva → ver **D-10**
- [x] 78 — Escalable, modular, consistente, ampliable

---

## D. AJUSTES — Apariencia (79–110)

- [x] 79–81 — Bloques: Tema, Colores, Tipografía, Interfaz, Animaciones, Dashboard, Avanzado
- [x] 82 — Tema **Claro / Oscuro / Automático** real, sin reiniciar
- [x] 82 — "Automático" sigue al SO en vivo (`matchMedia` + listener)
- [x] 83 — Arquitectura de tokens: cada componente consume tokens, no colores fijos
- [x] 84 — Acento que solo afecta a elementos interactivos y decorativos
- [x] 84 — **Nunca acento para estados críticos** (paleta semántica fija)
- [x] 85 — **Vista previa en tiempo real** con cancelación que restaura
- [x] 86 — **Paletas predefinidas** (10, con conjuntos coherentes de colores derivados)
- [x] 87 — Personalización avanzada del color con **validación automática de contraste**
- [x] 88 — Familia tipográfica única, nunca sustituible desde Apariencia
- [~] 89 — Tamaño de texto (**3 opciones**; la especificación pide **5**: Muy pequeño → Muy grande)
- [ ] 90 — **Escalado inteligente** que adapte también iconos, botones, campos, listas y barras → **R6.2**
- [x] 91 — **Densidad de interfaz** — efecto visual real desde v1.23.0 (`html[data-densidad]` sobre ritmo vertical y relleno de tarjetas)
- [x] 92 — Radios de borde consumidos globalmente
- [ ] 93 — **Transparencias y materiales** opcionales con desactivación por rendimiento → **R6.4**
- [x] 94 — Animaciones que comunican, nunca decorativas
- [~] 95 — Intensidad: Completa / Reducida / Mínima / Desactivadas (**solo "Desactivadas" tiene
      efecto real**) → **R6.3**
- [x] 96 — Duraciones dentro de los rangos normativos
- [x] 97 — Curvas: entrada Ease Out, salida Ease In, estado Ease In-Out
- [x] 98 — Reducción automática de movimiento respetando el SO
- [x] 99 — Microinteracciones breves
- [x] 100 — Familia de iconos única
- [ ] 101 — **Estilos de icono alternativos** (arquitectura preparada, no editable por defecto) → **R6.6**
- [~] 102 — **Fondos**: [x] color sólido · [~] degradado sutil (solo en la tarjeta de puntuación) ·
      [ ] textura ligera · [ ] material translúcido → **R6.5**
- [x] 103 — Personalización del Dashboard: mostrar/ocultar y reordenar
- [ ] 103 — Fijar elementos, elegir destacados, **definir pantalla inicial** → **R3.1**
- [ ] 104 — **Cada tarjeta como widget independiente** con configuración propia → **R6.7**
- [~] 105 — Ordenación de widgets (existe para "Más", no para el Dashboard) → **R3.1**
- [ ] 106 — **Configuración individual por widget** (nivel de detalle, qué información) → **R6.7**
- [~] 107 — Restablecimiento de apariencia ([x] completo · [ ] parcial por bloque · [ ] resumen previo)
- [x] 108 — Exportación e importación de temas con validación antes de aplicar
- [x] 109 — Funcionalidad > decoración; personalización que nunca compromete accesibilidad
- [x] 110 — Base ampliable sin romper compatibilidad

---

## E. AJUSTES — Notificaciones (111–138)

- [x] 111–112 — Centro único, calidad sobre cantidad
- [~] 113 — Toda notificación pertenece a una categoría (**10 de las 13** de la especificación;
      faltan Calendario, Seguridad y Sincronización)
- [~] 114 — Bloques: [x] estado general · [x] categorías · [~] horarios · [ ] prioridades ·
      [ ] sonidos · [ ] vibración · [ ] resumen diario · [ ] avanzado
- [x] 115 — Detección del permiso del sistema; explicación en vez de controles inútiles
- [x] 116 — Activación global
- [~] 117 — Configuración por categoría (interruptor sí; **sin ajustes propios por módulo**)
- [ ] 118 — **10 tipos** de notificación con presentación coherente → **R7.1**
- [ ] 119 — **4 niveles de prioridad** → **R7.2**
- [~] 120 — Programación horaria (existe un horario de descanso; **falta por día de la semana**) → **R7.3**
- [ ] 121 — **Modo silencioso interno** → **R7.4**
- [x] 122 — Horas de descanso (soporta cruzar medianoche)
- [ ] 122 — Excepciones marcadas que sí pasan durante el descanso
- [ ] 123 — **Frecuencia de recordatorios** (una vez / diario / laborables / fines / semanal /
      mensual / personalizada) → **R7.5**
- [ ] 124 — **Posponer** (10 min / 30 min / 1 h / esta tarde / mañana / elegir) → **R7.6**
- [ ] 125 — **Resumen inteligente** agrupado por franja → **R7.7**
- [ ] 126 — **Agrupación inteligente** de avisos consecutivos → **R7.8**
- [ ] 127 — **Motor inteligente** que evalúa antes de enviar → **R7.9**
- [ ] 128 — **Adaptación al comportamiento** (local, revisable, desactivable) → **R7.10**
- [ ] 129 — **Notificaciones propias por módulo** → **R7.11**
- [ ] 130 — **Sonidos** → **R7.12**
- [ ] 131 — **Vibración y respuesta háptica** → **R7.13**
- [ ] 132 — **Indicadores internos**: badges, puntos, contadores, banners, mensajes temporales → **R7.14**
- [ ] 133 — **Historial de notificaciones** con estado y borrado configurable → **R7.15**
- [~] 134 — Separación sincronizable / local (aplicada de facto con `localStorage`, sin modelo) → **R7.17**
- [ ] 135 — **Diagnóstico** comprensible → **R7.16**
- [x] 136 — Exportación e importación de preferencias
- [x] 137 — Restablecimiento de la categoría
- [x] 138 — Notificar solo con beneficio claro
- [-] **Web Push real** (app cerrada) — requiere infraestructura nueva → **R9.1**

---

## F. AJUSTES — Seguridad (139–172)

- [x] 139–141 — Secure by Default; bloques de Acceso / Cuenta / Dispositivos / Sesiones /
      Recuperación / Avanzado (los tres últimos, vacíos por imposibilidad)
- [~] 142 — PIN: [x] teclado numérico · [x] ocultación al escribir · [x] confirmación al crear ·
      [x] modificable/eliminable tras autenticación · [ ] **longitud configurable** → **R8.2**
- [x] 142 — El PIN solo desbloquea la app, nunca sustituye credenciales de cuenta
- [x] 143 — **Nunca en texto plano**; representación criptográfica; nunca recuperable
- [ ] 143 — **Límite de intentos + espera progresiva + registro de fallos** → **R8.2**
- [x] 144 — Biometría vía APIs del SO; la app nunca accede a datos biométricos
- [x] 145 — Biometría = rápido, **PIN = respaldo obligatorio**
- [x] 146 — Bloqueo automático con 6 opciones
- [ ] 147–148 — Cambio de contraseña de la cuenta con requisitos e indicador comprensible
- [ ] 149 — Verificación del correo con estado Verificado/Pendiente/Error y reenvío
- [-] 150 — **Dispositivos autorizados** → requiere servidor admin
- [~] 151 — Sesión actual (existe la sesión de Supabase; sin panel informativo)
- [-] 152–153 — **Gestión y revocación de sesiones activas** → requiere servidor admin
- [-] 154 — **Historial de accesos** → requiere servidor admin
- [ ] 155 — **Alertas de seguridad** → **R8.4**
- [x] 156 — Recuperación de acceso que prioriza la identidad
- [~] 157 — Métodos: [x] correo verificado · [ ] código de recuperación · [-] segundo dispositivo
- [ ] 158 — **Códigos de recuperación** de un solo uso, alta entropía, regenerables → **R8.3**
- [~] 159 — Confirmación para acciones críticas ([x] cambiar/desactivar PIN, reducir protección,
      exportar, eliminar datos · [ ] el resto)
- [~] 160 — Cifrado en tránsito (HTTPS+Supabase) y del PIN; sin cifrado en reposo propio
- [x] 161 — El PIN hasheado vive en `seguridad`, separado del resto
- [-] 162 — Keychain/Keystore — no aplica a una PWA
- [x] 163 — Tokens gestionados por Supabase, nunca visibles al usuario ni en logs
- [x] 164 — Renovación automática de sesión (Supabase)
- [ ] 165 — Política de bloqueo por intentos fallidos → **R8.2**
- [ ] 166 — **Protección frente a capturas** en pantallas sensibles → **R8.10**
- [x] 167 — Protección frente a ingeniería social (acciones críticas explicadas)
- [-] 168 — **Auditoría de eventos de seguridad** → requiere servidor admin
- [-] 169 — **Servicio independiente de autenticación** → no existe
- [x] 170 — Defensa en profundidad dentro de lo posible
- [x] 171 — Seguridad orientada a generar confianza, no complejidad
- [x] 172 — Base para ampliaciones futuras

### F.2 — Especificación propia de Seguridad Centralizada (14 apartados + recuperación)
- [x] Ap. 1 — Catálogo de áreas protegibles **no limitado a los módulos actuales**
- [~] Ap. 2 — Protección **por función**: [x] `fotos_privadas` · [x] `exportar_datos` ·
      [x] `eliminar_datos` · [ ] modificar datos sensibles · [ ] restaurar copia de seguridad ·
      [ ] cambiar configuración de seguridad · [ ] información financiera ·
      [ ] contenido privado → **R8.1**
- [x] Ap. 3 — **Reducir la protección siempre pide el PIN actual**
- [x] Ap. 4 — Garantía real, no solo un candado de pantalla
- [x] Ap. 5 — PIN hasheado con salt, nunca en claro
- [x] Ap. 6 — Sesión de desbloqueo temporal configurable
- [x] Ap. 7 — Integrado con el bloqueo automático ya existente, no duplicado
- [x] Ap. 8–9 — `App.jsx` como único punto que decide y guarda la protección
- [~] Ap. — "Seguridad" como sub-zona con candado propio (**descartado con motivo**: `SettingsView`
      es una pantalla única con categorías internas; proteger "Ajustes" como área ya lo cubre)
- [x] Recuperación de PIN por correo verificado vía `PASSWORD_RECOVERY`
- [x] Migración sin pérdida (PIN en claro → hash; `pinExtra` → `protectedAreas`) con banderas
- [x] Las **10 comprobaciones obligatorias** trazadas a mano sobre el código
- [?] Las 10 comprobaciones **verificadas ejecutando la app** → **R1.6**

---

## G. AJUSTES — Privacidad (173–202)

- [x] 173–175 — Bloques: Permisos, Datos personales, IA, Compartición, Eliminación, Información
- [x] 176 — Minimización de datos
- [~] 177 — Transparencia: qué es, para qué, dónde se almacena, **cuánto tiempo se conserva**
- [x] 178–184 — Permisos de dispositivo — **documentado como "no aplica"**, verificado por `grep`
      (sin `getUserMedia`, `mediaDevices` ni `geolocation` fuera del escáner)
- [ ] 185–186 — **Gestión y registro de consentimientos versionado** → **R8.5**
- [x] 187 — Privacidad de la IA: qué recibe, para qué, procesamiento externo, qué nunca usa
- [ ] 188 — **Memoria personalizada de la IA** consultable, editable, vaciable, desactivable → **R10**
- [~] 189 — Anonimización (no se envía identidad a Anthropic, sin sistema formal)
- [x] 190–191 — Compartición: **no hay integraciones**, se dice honestamente
- [ ] 192 — **Panel "qué dato usa quién"** → **R8.6**
- [ ] 193 — **Historial de acceso a datos sensibles** → **R8.7**
- [~] 194 — **Exportación de datos personales** (existe CSV/Excel; falta el paquete completo
      explicando qué se incluye y qué queda fuera) → **R8.8**
- [ ] 196 — **Política de retención** explicada → **R8.9**
- [x] 195 — **Eliminación por categoría** (14 módulos con confirmación)
- [-] 197–198 — **Eliminación de la cuenta** y derecho al olvido → requiere serverless admin
- [ ] 199 — **Auditoría de privacidad** → **R8.7**
- [x] 200 — **Panel de transparencia** de un vistazo
- [x] 201–202 — Privacidad por diseño

---

## H. AXION (203–1300) — todo pendiente y bloqueado

- [-] Los 20 bloques temáticos completos → 🔒 **R10, requiere conversación de diseño**
- [ ] AXION Lite · pieza 1 — Permisos de la IA por módulo
- [ ] AXION Lite · pieza 2 — Niveles de autonomía simplificados (leer / sugerir / preparar)
- [ ] AXION Lite · pieza 3 — Seguimiento de coste y consumo de tokens
- [ ] AXION Lite · pieza 4 — Memoria de IA explícita y editable
- [ ] AXION Lite · pieza 5 — Auditoría básica de uso de la IA
- [ ] Categoría "Inteligencia Artificial" reinsertada en Ajustes **en la posición 6** (**C-03**)
- [ ] Tarjeta 🤖 IA dentro del hub "Más"
- [ ] ⚠️ **Releer el texto literal de los apartados 203–1300** antes de construir nada (solo hay
      resumen en el repositorio)

---

## I. NAVEGACIÓN POR ÁREAS (N1–N4)

- [x] Barra inferior de **exactamente 5 pestañas**, nunca una sexta
- [x] Inicio va directo a "Hoy"; las otras 4 abren primero un hub
- [x] Tarjetas grandes con icono, nombre, **resumen real de 2 líneas**, indicador de estado y flecha
- [x] Nunca una cifra inventada; estado vacío honesto
- [x] Los 19 ids de `MORE_NAV` repartidos exactamente una vez en `AREAS_NAV`
- [x] Respeta orden / ocultos / iconos personalizados
- [x] "Ajustes" fijo al final del hub "Más"
- [x] Barra "← {Área}" que vuelve al hub, no a Inicio
- [x] Todo alcanzable en menos de 2 toques
- [x] Cascada de 80 ms entre tarjetas (stagger no modificado)
- [x] `--ease-premium` compartida por las 4 animaciones del sistema
- [x] Efecto de capas (`hubHeaderIn` + `backBarIn`)
- [x] Microinteracción completa: `:active` → expansión → navegación a los 190 ms
- [x] Cancelación del `setTimeout` si el hub se desmonta
- [x] Tarjetas de cristal con `backdrop-filter` y prefijo `-webkit-`
- [x] Indicador de estado por tarjeta (`activo`/`vacio`/`info`)
- [x] Jerarquía tipográfica marcada; encabezado "Área" en mayúsculas con tracking
- [x] Barra de volver convertida en píldora
- [?] Rendimiento de `backdrop-filter` en Safari/iOS con varias tarjetas → **R1.7**
- [?] "Tacto" de los 190 ms en un dedo real → **R1.7**
- [-] Fase N5 — no planificada

---

## J. PERSONALIZACIÓN VISUAL EXTREMA (V1–V4)

- [x] Conversión HEX / RGB / HSL / HSV / OKLCH
- [x] Contraste WCAG con ajuste automático (`ensureContrast`, `bestReadableText`)
- [x] Escalas perceptuales de 11 pasos
- [x] Roles derivados del acento (marca, `textOnAccent`, bordes, 5 estados, 4 efectos)
- [x] `warning` e `info` como roles fijos por tema
- [x] Migración de ~20 colores hardcodeados a tokens
- [x] Corrección del `#080A0D` ilegible sobre acentos oscuros
- [x] Variables CSS en el contenedor raíz para consumir tokens desde `index.css`
- [x] Espectro 2D arrastrable (saturación × brillo)
- [x] Slider de tono de 360°
- [x] Campos HEX / RGB / HSL editables
- [x] Color actual vs. anterior con revertir de un toque
- [x] Favoritos (≤24) y recientes (≤12)
- [x] Copiar / pegar
- [x] Cuentagotas con **detección de función** (oculto en Safari/iOS)
- [x] Separación preview / commit para no saturar Supabase
- [x] Acento libre, no limitado a los 12 fijos
- [x] Constructor de temas: Secundario, Terciario, Fondo, Superficie, Texto, Bordes
- [x] Secundario/Terciario derivados por rotación ±35° si no se fijan a mano
- [x] Escala de 11 pasos y texto legible propios para Secundario y Terciario
- [x] Estados personalizables en sección avanzada colapsada con aviso
- [x] **Red de seguridad de contraste como última operación de `aplicarTema()`**
- [x] Tira de vista previa de las 3 escalas
- [x] 10 paletas predefinidas (3 con overrides reales de personalidad propia)
- [x] `esOficial` marcado en `clasico`
- [x] CRUD de temas propios: guardar, renombrar, duplicar, eliminar, exportar, importar
- [x] Límite de 12 que **rechaza la operación, nunca borra el más antiguo en silencio**
- [x] Importar añade a la lista, **nunca aplica directamente**
- [x] `modoColorAvanzado` como único interruptor de las dos tarjetas avanzadas
- [x] `aplicarConjuntoTema` atómica, sin condición de carrera
- [x] Verificado con Node: round-trips, contraste AA en los 24 casos, casos límite recuperados
- [?] Arrastre táctil del espectro y del slider en un iPhone real → **R1.7**
- [?] Dos bottom-sheets anidados (ColorPicker dentro de TemaBuilder) → **R1.7**
- [?] Exportar / importar un `.json` real → **R1.7**

---

## K. CALENDARIO UNIVERSAL (C1–C3)

### K.1 Fase 1
- [x] Clave `calendario` con `DEFAULT_CALENDARIO`
- [x] Evento con id, título, fecha, horas opcionales, todoElDía, tipo, ubicación, notas, timestamps
- [x] Campos reservados `recurrencia` y `estado`; `origen`/`origenId` desde el principio
- [x] 8 tipos de evento con color resuelto **en cada render** contra los tokens vivos
- [x] Motor puro: `celdasMes`, `eventosDelDia`, `tiposDelDia`, `resumenDelDia`, `eventosFuturos`
- [x] Años bisiestos resueltos por `Date` nativo; semana empezando en lunes
- [x] Cuadrícula mensual con navegación anterior / siguiente / hoy
- [x] Máximo **3 puntos por día**, nunca texto largo
- [x] Día actual y seleccionado distinguidos por **forma + color**, nunca solo color
- [x] Panel de día con resumen contextual
- [x] Editor modal único para crear / editar / eliminar
- [x] Módulo dentro del área "Vida", **nunca una sexta pestaña**
- [x] Acceso discreto desde "Hoy"
- [x] En `snapshotAndSave`, en `RESET_MODULOS`, en `currentState` y en la exportación
- [x] Exporta **solo** eventos con `origen: 'calendario'`
- [x] Dos animaciones nuevas reutilizando `--ease-premium`
- [x] Celdas vacías antes del día 1, sin días de otro mes

### K.2 Fase 2
- [x] `eventosDerivados()` recalculado en cada render, **nunca guardado**
- [x] Objetivos con plazo estimado (dicho explícitamente en las notas)
- [x] Estudios (exámenes) · [x] Entrenamiento (sesiones + partidos) · [x] Tareas con fecha límite
- [x] Icono de candado + detalle de solo lectura + "Abrir en {módulo}"
- [x] El calendario **nunca** edita ni borra un dato ajeno
- [x] Panel "Próximamente" (hasta 5 días en ~2 semanas, filas tocables)
- [x] Fusión aplicada también al acceso de "Hoy" y a la tarjeta del hub "Vida"
- [x] Sin duplicar datos por construcción
- [ ] **Hábitos** como eventos derivados → **R2.1 / C-15**
- [ ] **Rutinas** como eventos derivados → **R2.1 / C-15**
- [ ] **`fe.eventos`** como fuente derivada → **R2.2 / D-06**
- [ ] Economía → pagos como fuente derivada

### K.3 Fase 3 (primera pasada)
- [x] `expandirRecurrentes` con ocurrencias **virtuales**, nunca materializadas
- [x] Frecuencias diaria / semanal / mensual / anual con "hasta" opcional
- [x] Atajo de aritmética exacta para anclas antiguas (tope de 500 pasos)
- [x] Tocar cualquier ocurrencia abre el evento real completo
- [x] Aviso explícito de que guardar cambia toda la serie
- [x] **Vista Agenda** (60 días, tope de 50 con aviso al truncar)
- [x] **Filtros por tipo** aplicados a los 5 sitios a la vez
- [x] **Búsqueda** sobre título y notas (−60/+180 días) con salto al evento
- [x] `FilaEvento` compartido entre panel de día y Agenda
- [x] Acceso directo a Agenda desde "Hoy" (una sola implementación, dos puertas)
- [x] **Intervalo personalizado** ("cada 2 semanas") → hecho en la **v3.2.0**
- [x] **Excepciones** (saltar un día sin romper la serie) → hecho en la **v3.2.0**
- [x] **Edición de una ocurrencia individual** → hecho en la **v3.2.0**
- [ ] **Estadísticas temporales** del calendario → **R2.5**
- [ ] **Personalización avanzada** del calendario → **R2.6**
- [ ] ⚠️ **Automatizaciones / "eventos inteligentes"** — sin especificación; **no construir** → **R2.7**
- [-] Vista de día independiente — la Agenda cubre ese caso

### K.4 Fechas de Relación (v1.22.0)
- [x] `tipo` y `repetir` como campos opcionales, sin migración automática
- [x] Selector de tipo e interruptor "Repetir cada año" en el alta
- [x] Repetición activada por defecto al elegir un preset de "Días especiales"
- [x] **Edición real** de una fecha guardada
- [x] `eventosDeRelacion` reutilizando `expandirRecurrentes` sin tocar `CalendarView`
- [x] Título generado al vuelo; el nombre **nunca se guarda dos veces**
- [x] 🔒 Privacidad condicionada a `estaDesbloqueado('area:relacion')` o a que no haya PIN
- [x] Detalle de solo lectura con "Abrir en Relación"
- [x] Editar/eliminar afecta a toda la serie sin código de limpieza
- [?] Recorrido completo verificado en un navegador real → **R1.8**

---

## L. DASHBOARD — CENTRO DE CONTROL (23 apartados)

- [x] Ap. 23 — **Análisis previo** del código existente antes de construir (regla explícita)
- [x] Deep-link sin router paralelo (`dashboardFoco` + `navegarDesdeHoy` + `focoPara`)
- [x] Foco consumido una sola vez, con `onFocoConsumido()`
- [x] `DashboardModuleCard`, `MiniAccessCard`, `QuickActionButton`
- [x] `Card` acepta `id` opcional (cambio aditivo)
- [x] Ap. 9 — Jerarquía de 3 niveles
- [x] Ap. 8 — Rejillas compactas, nunca una tarjeta grande por fila
- [x] Nivel 1 (2×2) con deep-link al elemento concreto en Entreno, Objetivos y Estudios
- [x] Nivel 2 (2×2) reutilizando `calcularResumenModulo`
- [x] Nivel 3: 6 mini-accesos **sin resumen de datos** (privacidad de Relación)
- [x] Ap. 13/14 — Acciones rápidas visualmente distintas de las tarjetas
- [x] Métricas favoritas pulsables
- [x] Ap. 12 — Estado vacío honesto en cada tarjeta
- [x] Deep-link cableado en 6 vistas reutilizando su estado existente
- [x] PIN y deep-link conviven sin caso especial
- [x] Ap. 10/11 — `dashboardOcultos` en el modelo + filtrado activo
- [ ] Ap. 10 — **Editor de `dashboardOcultos` en Ajustes** → **R3.1**
- [x] Corrección de compatibilidad de `personalizacion` con merge del default
- [x] Regla de oro: ninguna tarjeta que no haga nada
- [x] Ninguna cifra inventada (sin objetivo de ahorro, sin % de objetivo calórico)
- [x] `IndicadorContexto` acordeón siempre visible, con "Rutina normal" como estado
- [x] Transición real de altura+opacity con `grid-template-rows`
- [x] `AccesoCalendarioYAgenda` con dos tarjetas del mismo alto total
- [x] Iconos nuevos verificados contra la versión de Lucide (`Palmtree` evitado)
- [ ] Ampliar acciones rápidas más allá de Sueño/Gasto/Tarea/Objetivo
- [ ] Botón "Ver detalles" del indicador si `MODOS_APP` crece
- [?] Densidad real de las rejillas en un iPhone → **R1.7**

---

## M. OPTIMIZACIÓN MÓVIL (12 apartados)

- [x] Análisis previo del código real antes de cambiar nada
- [x] 🔴 **Bug de `containing block` diagnosticado y corregido** con `createPortal` en los 10 overlays
- [x] Comentario de advertencia en `index.css` para no reintroducirlo
- [x] `ListCard` / `ListRow` como composición sobre `Card`, no un sistema visual nuevo
- [x] Aplicado a Sueño, Economía (con Hucha fusionada), partidos y PRs
- [x] Dashboard con avisos más apretados y rejilla única de métricas
- [x] Entrenamiento: 7 habilidades en rejilla 2 columnas; la abierta a ancho completo
- [x] "Más" (HubView) sin comprimir (excepción explícita de NIVEL 2)
- [x] Ajustes sigue con scroll (NIVEL 3), pero los controles aparecen donde se pulsan
- [x] **Nada de contenido ni de funciones eliminado** — solo agrupación y densidad
- [ ] Compactación del resto de vistas (Estudios, Negocio, Productividad, Objetivos, Diario,
      Biblioteca, Fe, Bienestar, Estadísticas, Predicciones, Logros) → **R6.9**
- [-] `VideosTab` compactada — descartado a propósito (contenido demasiado rico por fila)

---

## N. LIMPIEZA DE NOTAS INTERNAS (v1.22.0)

- [x] `ComingSoon` eliminado junto con su único uso
- [x] Categorías "Inteligencia Artificial" y "Funciones experimentales" retiradas (ver **C-03**)
- [x] "Accesibilidad" pasa a `listo: true, soloInfo: true` con un aviso real
- [x] Cinco bloques `InfoOnly` que citaban "apartados X-X" eliminados
- [x] El resto de `InfoOnly` reescrito sin lenguaje de hoja de ruta interna
- [x] La información honesta sobre limitaciones **reales** se conserva
- [x] Aviso de Tiempo de Uso reescrito como motivo permanente, no como pendiente
- [ ] **Auditoría periódica**: repetir esta revisión al cerrar cada fase futura (regla nº 45)

---

## Z. VERIFICACIÓN REAL — el bloque más importante

> Nada de esto lo puede hacer Claude. **Todo depende de Josué.**

### Z.1 Entorno y despliegue
- [ ] El proyecto **construye y despliega en Vercel** en v1.22.0
- [ ] `npm install` ejecutado tras la Fase 11 (`pdfjs-dist`)
- [ ] Los **3 bloques de `schema.sql`** ejecutados (tabla + 3 buckets)
- [ ] Documentar **cómo sube el código desde el iPhone a Vercel** (hoy desconocido)
- [ ] PWA instalada en el iPhone; iconos confirmados

### Z.2 Ejecución real por módulo (Fases 8–21, ninguna confirmada)
- [ ] Productividad · [ ] Objetivos · [ ] Diario · [ ] Biblioteca · [ ] Relación ·
      [ ] Días especiales · [ ] Fe · [ ] Bienestar · [ ] Estadísticas · [ ] Predicciones ·
      [ ] IA multimodal · [ ] Buscador universal · [ ] Panel de sugerencias · [ ] Personalización ·
      [ ] Logros · [ ] Mapa de vida · [ ] Modos

### Z.3 Ejecución real de los bloques posteriores (v1.1.0 → v1.22.0)
- [ ] Las 12 categorías de Ajustes abren y funcionan
- [ ] Perfil carga bien con los datos ya guardados; exportar/importar/restablecer funcionan
- [ ] Tema claro y "Automático" siguiendo al SO en iOS Safari
- [ ] Contraste del tema claro cómodo en pantalla real
- [ ] Permiso de notificaciones concedido en iOS Safari como PWA instalada
- [ ] Una notificación llega de verdad al cumplirse un aviso
- [ ] **WebAuthn funciona en iOS Safari como PWA instalada**
- [ ] El bloqueo automático no resulta intrusivo en el uso diario
- [ ] Borrado por categoría apunta a la clave correcta en todos los casos
- [ ] Los 4 hubs abren, con resúmenes correctos
- [ ] El selector de color aparece junto al botón, no al final de la página
- [ ] Enlace de recuperación de PIN → evento `PASSWORD_RECOVERY`
- [ ] Migración de un PIN antiguo (`pin: null`, `pinHash`/`pinSalt` rellenos)
- [ ] Calendario: crear / editar / eliminar / recargar; serie recurrente desde cualquier ocurrencia
- [ ] Agenda con datos reales no se siente pesada
- [ ] Los 6 deep-links del Dashboard aterrizan donde deben

### Z.4 Verificación técnica que la IA no ha podido hacer
- [x] **Build real verificado** — `npm install` + `vite build` funcionan; 2604 módulos sin errores (v1.23.0)
- [x] `npm run build` real — pasa
- [~] Renderizado — 11 vistas × 3 escenarios con `react-dom/server` (`scripts/smoke.mjs`). No sustituye a un navegador real
- [ ] Pruebas de exportación / offline / sincronización de extremo a extremo
- [ ] Comportamiento con datos reales de volumen (no listas vacías)

### Z.5 Decisiones que solo Josué puede tomar
- [ ] Activar `ANTHROPIC_API_KEY` en producción (tiene coste real)
- [ ] Nombre definitivo del proyecto (**C-21**)
- [ ] **AXION**: subconjunto pragmático ("AXION Lite") o apartado por apartado
- [ ] Si quiere la compactación del resto de vistas (**R6.9**)
- [ ] Si quiere ampliar las acciones rápidas del Dashboard
- [ ] Qué deben hacer exactamente las "automatizaciones / eventos inteligentes" del Calendario

---

## RESUMEN CUANTITATIVO

| Bloque | ✅ | 🟡 | ⬜ | ⛔ |
|---|---|---|---|---|
| A · Prompt Maestro (21 fases) | 148 | 2 | 9 | 9 |
| B · Ajustes, arquitectura (1–48) | 26 | 15 | 12 | 0 |
| C · Perfil (49–78) | 17 | 8 | 4 | 0 |
| D · Apariencia (79–110) | 20 | 6 | 7 | 0 |
| E · Notificaciones (111–138) | 8 | 5 | 16 | 1 |
| F · Seguridad (139–172 + 14 propios) | 26 | 8 | 9 | 8 |
| G · Privacidad (173–202) | 10 | 4 | 7 | 2 |
| H · AXION (203–1300) | 0 | 0 | 8 | 1 |
| I · Navegación (N1–N4) | 17 | 0 | 0 | 1 |
| J · Personalización Visual (V1–V4) | 30 | 0 | 0 | 0 |
| K · Calendario (C1–C3) | 44 | 0 | 10 | 1 |
| L · Dashboard Centro de Control | 21 | 0 | 3 | 0 |
| M · Optimización móvil | 10 | 0 | 1 | 1 |
| N · Limpieza de notas internas | 7 | 0 | 1 | 0 |
| **Z · Verificación real** | **0** | **0** | **~45** | **0** |

**Lectura honesta:** la superficie funcional construida es enorme y la calidad de las decisiones de
diseño es alta y consistente. Lo que falta se concentra en cuatro sitios: **(1) verificación real —
prácticamente todo está sin probar**, **(2) Notificaciones**, que es la categoría de Ajustes con más
apartados sin construir, **(3) AXION**, que está entero por delante y bloqueado por una decisión, y
**(4) un puñado de piezas concretas que se dieron por cerradas sin estarlo** — la puntuación diaria,
la revisión periódica, la densidad de interfaz y Hábitos/Rutinas en el Calendario.

---

## Ω. ENTREGA 4 — FITNESS (45 fases)

> El desglose completo, con la línea de cada fase dentro de la especificación literal, está en
> **`docs/12_ENTREGA4_FITNESS_ORDEN.md`**. ⚠️ El documento va del revés: la F45 abre el archivo y la
> F1 lo cierra. **Se construye de la F1 a la F45.**

- [x] **F1 — Fundación arquitectónica** (v3.83.0): entrada, tres áreas (Rangos · Progreso ·
      Entrenamiento), shell reutilizable, siete grupos musculares con sus subgrupos, diez niveles de
      rango, los siete modelos del apartado 13, persistencia sobre `app_data` y estados vacíos.
      🚨 **Sin duplicar nada**: el módulo ya era `entreno` + `calistenia`, las fotos de progreso ya
      eran `saludFotos` y la racha ya la llevaba el motor de rachas.
- [x] **F2 — Sistema y catálogo maestro de ejercicios** (v3.84.0): el `Exercise` de la F1 ampliado de
      forma compatible, **100 ejercicios** de gimnasio, calistenia y casa con sus porcentajes
      musculares sumando 100, entorno y equipamiento separados, dificultad, tipos, agarres, medidas
      (repeticiones / peso / tiempo / distancia), explosivo, variantes con su base, progresiones y
      sustitutos; más la pantalla con buscador, cinco filtros y el detalle reutilizable.
      🚨 **Sin duplicar nada**: los grupos musculares son los de la F1 y el catálogo no vive en
      `app_data`.
- [x] **F3 — Constructor de entrenamientos** (v3.85.0): el flujo entero —crear, añadir desde el
      catálogo de la F2, configurar series / repeticiones o segundos / peso / descanso / nota,
      ordenar, duplicar, eliminar, cambiar de variante, guardar y volver a abrir—, con la
      distribución muscular derivada, la duración estimada con su «≈», la validación que dice qué
      corregir, el borrador en el dispositivo y el aviso de salir sin guardar.
      🚨 **La separación crítica del apartado 28**: `Exercise` es el catálogo y `WorkoutExercise` la
      configuración dentro de UNA rutina. 🐛 Y dos recortes de normalizador arreglados (regla 5).
- [x] **F4 — Gestión de entrenamientos y plantillas propias** (v3.86.0): ver, buscar, filtrar por
      entorno, ordenar, el detalle con su distribución muscular, duplicar con la copia independiente
      y eliminar con confirmación — y todo persiste de verdad.
      🚨 **Sin duplicar nada**: `UserTemplate` ya era `fitness.plantillas` y el ida y vuelta con el
      constructor ya era bidireccional. 🚨 Y eliminar **va a la papelera**, así que el aviso promete
      que se recupera en vez de mentir.
- [x] **F5–F27** (v3.87.0 → v3.109.0): biblioteca de planificaciones, «Tu Plan», el motor de
      entrenamiento en vivo, el guardado al terminar, la UX de la sesión, el historial, la
      progresión, el progreso por ejercicio y por músculo, las metas, **el sistema de rangos entero
      (F15–F25)** y el progreso físico en fotos con su comparador (F26 y F27). El detalle fase a
      fase está en `docs/12_ENTREGA4_FITNESS_ORDEN.md`.
- [x] **F28 — Integración completa del progreso físico** (v3.110.0): Fitness → Progreso pasa a ser
      el centro de seguimiento —entrenamientos, ejercicios, músculos, rangos, objetivos y fotos en
      una pantalla—, con línea temporal derivada, sus cinco filtros, los cuatro periodos, el
      onboarding de quien empieza y los errores parciales. 🏁 **Cierra el bloque de progreso
      físico (F26–F28)**.
      🚨 **Conectar no es mezclar** (apartado 10): cada bloque lee de **un solo motor**, y eso se
      comprueba recorriendo `BLOQUES`. 🚨 **No se guarda nada**, así que «el resumen debe
      actualizarse» sale de no tener copia. 🚨 **Un periodo filtra lo que se ve, nunca el rango ni
      los objetivos** (apartado 16).
- [x] **F29 — Análisis avanzado de rendimiento por ejercicio** (v3.111.0): el detalle de un
      ejercicio contesta *«¿Cómo estoy progresando realmente en este ejercicio?»* — cabecera con
      agarre y equipamiento, rango con su camino al siguiente, objetivo, variantes, selector de
      métrica, seis periodos, historial con series omitidas y añadidas, y la nota de la sesión.
      Con ella empieza el bloque de **Inteligencia** (F29–F35).
      🚨 **Ni una lógica de progreso nueva** (contexto y apartados 8 y 39): todo sale de la F11 y
      llega por la F12, con `YA_LO_RESUELVE` guardando **las funciones importadas**. 🚨 **No se
      guarda nada** (apartado 32). 🚨 **De los catorce componentes del apartado 31, cinco ya
      estaban escritos**, así que `DetalleProgreso` se amplía en vez de reescribirse. 🚨 **Un
      periodo filtra la gráfica, nunca el historial ni el rango** (apartado 12). ⏸ **C-36**: el
      «nombre histórico» del apartado 28 no existe —la F3 decidió que una línea guarda solo
      `exerciseId`—, así que se enseña su id con la etiqueta «Ejercicio archivado».
- [x] **F30 — Sistema avanzado de objetivos fitness** (v3.112.0): el ciclo entero de un objetivo
      —crear, seguir, conseguir y recuperar— sobre los objetivos **que ya eran de la F14**. Suma la
      distancia (*«Te faltan 3 reps»*), el historial de las sesiones que lo sostienen, la gráfica
      con su **línea de objetivo**, un cuarto tipo —**habilidad**— con sus peldaños, el aviso de
      duplicado, el objetivo visible **durante el entrenamiento** y la microcelebración.
      🚨 **No se predice NADA** (contexto y apartado 34, tres veces): ni «te quedan 3 semanas», ni
      una fecha, ni una velocidad — solo aritmética sobre lo que ya hay. 🚨 **Una habilidad no
      tiene porcentaje ni gráfico** (apartados 14 y 32): una lista de peldaños, porque contar
      «2 de 3 = 67 %» sería inventarse la escala que el apartado prohíbe. 🚨 **Una sesión
      posterior PEOR no descompleta un objetivo** (apartado 27, su ejemplo exacto), y sale gratis:
      `valorActual` devuelve la mejor marca histórica. 🚨 **Crear un objetivo NO mueve ni un punto
      del rango** (apartado 37), con un barrido que comprueba que la librería ni conoce el motor.
      ⏸ **C-37**: el `completedAt` del apartado 15 **se deriva de la sesión que lo superó**, porque
      guardarlo mentiría al borrar esa sesión — y eso es lo que prohíbe el apartado 17.
- [x] **F31 — Consistencia y actividad de entrenamiento** (v3.113.0): **cuándo entrenó, cuánto,
      cómo se reparte y cómo va el plan**, en Progreso → Resumen y en Tu Plan. Último
      entrenamiento, «esta semana» con *«semana en curso»*, calendario de siete días (y el mes a un
      toque), la constancia en una frase, la media semanal solo con dos semanas completas, la
      actividad reciente con «Ver» y «Ver historial», y *«3 / 5 sesiones planificadas»*.
      🚨 **«Sin registro» NO es «descanso»** (apartados 28 y 29): solo el plan autoriza a decir
      descanso, y se dice *«descanso del plan»*. 🚨 **Ni un porcentaje ni una puntuación**, tampoco
      *«133 %»* con sesiones de más (apartado 14), y **la racha no es de aquí** (apartado 16).
      🚨 **Nada guardado**: es una lectura del historial de la F10, así que se actualiza sola y toda
      sesión de la actividad está en el Historial. 🐛 **Y cuatro fallos de antes, arreglados donde
      nacían**: «7 días» eran ocho en toda Fitness (`inicioDePeriodo`, **C-38**), un segundo
      catálogo de periodos en la F22, la «última sesión» de la F28 era la más antigua, y una sesión
      sin fecha se mudaba a hoy en cada carga (o, repetida, contaba doble).
- [x] **F32 — Planificación semanal avanzada de entrenamiento** (v3.114.0): Tu Plan contesta
      **qué toca hoy, qué toca después, qué hizo y qué está planificado**. Hoy aparte cuando no es
      lo siguiente, el próximo entrenamiento buscado **más allá de la semana**, y la semana del plan
      **recorrible** (← →), con cada día ampliable: su rutina, sus sesiones, «Ver entrenamiento» y
      «Repetir». 🚨 **Ningún día dice «Descanso»** (apartado 5): «Sin entrenamiento planificado», en
      la F6 y en la F31 a la vez. 🚨 **Los seis estados del apartado 31, sin una palabra negativa**.
      🚨 **El pasado no se reescribe** (apartado 22, **C-39**): `planesAnteriores`, que apuntan
      `usarPlan` y `quitarPlanActivo`. 🚨 **Sin una tercera semana**: la librería pide los días a
      `semanaDelPlan` (F6). 🚨 **Sesión y día se relacionan por ids** y una rutina de «Tus
      plantillas» conserva su origen. 🐛 **Y los días de un plan de la biblioteca tenían un id
      aleatorio en cada carga** (F5): ahora es su ranura en la semana.
- [x] **F33 — Sistema avanzado de sustitución de ejercicios** (v3.115.0): «Reemplazar» enseña
      las alternativas **por niveles** —Muy similar, Similar, Alternativa; la cuarta, Poco
      recomendable, solo si se pide—, cada una con **por qué** en una frase, filtros plegados («No
      tengo», «Solo disponible», dónde, músculo, tipo, dificultad) y la búsqueda a mano a la vista.
      🚨 **El ejemplo del apartado 5 sale tal cual**: mancuernas muy similar, máquina similar,
      flexiones alternativa — y el nivel sale de **puertas**, no de una suma. 🚨 **En casa no se
      propone la máquina** (apartado 6). 🚨 **3 × 10 no pasa a 3 × 10 s** sin avisar (apartado 12):
      se usa la configuración predeterminada y se dice. 🚨 **Un solo motor**: la F7 (en vivo), la F9
      (sus sustitutos) y el constructor (y cambiar de variante, F3) le piden todo a
      `sustitucion.js`. 🚨 **Nada se transfiere**: ni historial, ni progreso, ni objetivo (se
      mantiene en el original por defecto), ni rango, ni clasificación. Y el dato que faltaba, el
      **patrón de movimiento**, va en la línea de cada uno de los 100 ejercicios. 🐛 **Y tres fallos
      de antes**: una plancha cambiada por un encogimiento seguía midiéndose en segundos (F7), el
      «+» del peso de unas mancuernas empezaba en los 60 kg de la barra (F9) y la F9 ordenaba los
      sustitutos con un segundo motor.
- [x] **F34 — Biblioteca y detalle avanzado de ejercicios** (v3.116.0): *Fitness → Ejercicios* es
      una biblioteca —**Recientes** del historial, **Favoritos** si los hay, **Explorar** por grupo
      y habilidades y el catálogo **de veinte en veinte**—, con búsqueda por material, músculos,
      patrón y entorno **con y sin acentos**, filtros combinados con **«Peso corporal»** y
      **«Limpiar filtros»**. La ficha: músculos con papel y porcentaje, **«Cómo hacerlo» en pasos**,
      errores, consejos, la **progresión de una skill** que se recorre tocándola, variantes, **las
      alternativas de la F33 con su nivel**, «Añadir a entrenamiento» (sin crear sesión) y **«Tu
      progreso»** de la F29. 🚨 **La biblioteca y la ficha ya existían** (F2) y se amplían: son
      `ExerciseLibrary` y `ExerciseDetail`. 🚨 **La ficha no calcula**: F29, F33, F3 y F14. 🚨 **Los
      favoritos nacen aquí** (`fitness.favoritosEjercicios`, ids, con normalizador y limpieza en la
      puerta de carga); **los recientes no se guardan**. ⚠️ Ni vídeo falso, ni «final del
      movimiento» inventado, ni nombre histórico para un archivado (C-36).
- [x] **F35 — Calidad, validación y administración del catálogo** (v3.117.0):
      `validateExerciseCatalog()` con **36 reglas** y su gravedad en `REGLAS_CATALOGO` —un
      **error** para el build de Vercel, un **aviso** no—, **en bruto** porque el normalizador
      corrige en silencio, y **ampliando `auditarCatalogo()` de la F2** en vez de copiarla. Se
      valida al arrancar en desarrollo y hay un **«Diagnóstico del catálogo»** que en producción no
      existe. 🐛 La **esterilla** se perdía desde la F2. 🚨 **`archivado: true`**: fuera de la
      biblioteca, la búsqueda y las sustituciones, y su historial **con su nombre**; y
      `ejerciciosParaLeer` lo mantiene en el reparto de su músculo y en el «X de Y» de Rangos.
      ⚠️ Los tipos del `Exercise`, en JSDoc. 🏁 **Cierra el bloque de Inteligencia (F29–F35).**
- [x] **F36 — Integración global del sistema fitness** (v3.118.0): ni una pantalla nueva. 🐛
      **Historial → ejercicio** y **foto → entrenamiento** estaban sin cablear; 🔓 la ficha añade a
      la **sesión en curso** (`anadirEjercicioASesion`, series «añadida»); 🐛 la sesión guarda su
      **peso corporal** y el rango del pasado ya no cambia con el de hoy; 🐛 un **límite de error
      por área** (`AreaSegura`) —no había ninguno—. `integracionFitness.js` declara fuentes de verdad,
      conexiones con el archivo que las cablea y la auditoría de los datos. ⚠️ La regla del peso
      corporal vivía dos veces y tres nombres tenían dos significados. Sin bus de eventos (no hace
      falta, y se demuestra) y sin SQL.
- [x] **F37 — Microinteracciones y feedback premium de fitness** (v3.119.0): once clases en
      `index.css` con una sola curva y `backwards`, declaradas en `ANIMACIONES_HC`, y
      `auditarMovimiento()` leyendo el CSS de verdad. 🚨 **Un guardado de Fitness que no llega a la
      cuenta se dice** —en la pantalla de éxito con «Reintentar» y en el aviso de siempre, como
      alerta—; con el guardado fallido no se celebra la subida de rango, y un guardado que va bien
      retira el error. 🔓 `subidasDeRango()`, solo con una subida de verdad. 🐛 Dos duraciones del
      catálogo eran falsas, dos hojas de Rangos no entraban y los servidores de prueba se quedaban
      vivos. `scripts/recorrido-parcial.mjs` lanza una sección del recorrido sola.
- [x] **F38 — UX móvil extrema y optimización para iPhone** (v3.120.0): «Última vez» en el
      entrenamiento en vivo, solo como texto; `PROPS_CAMPO_NUMERICO` y `PROPS_CAMPO_BUSQUEDA` en los
      campos de Fitness; `.hoja-movil` (tope con `dvh` y scroll dentro) en las seis hojas;
      `useScrollAlVolver` en la biblioteca, el historial, los planes y Progreso; miniaturas
      perezosas; y `auditarMovil()` leyendo los archivos. 🐛 Fitness se salía 6 px a 320 px (las
      pestañas), la hoja de un rango no tenía tope y la de su historial quedaba bajo la barra de
      inicio. El recorrido mide siete pantallas (`DISPOSITIVOS_DE_PRUEBA`).
- [x] **F39 — Accesibilidad, estados límite y robustez de fitness** (v3.121.0): `textoRoto()` en el
      banco de renderizado entero y `test-robustez-fitness.jsx` con datos corruptos por la puerta de
      carga; 🐛 un entrenamiento abierto días ya no «dura» 72 h y ofrece Finalizar; un ejercicio borrado
      se llama por lo que se lee de su id; `useDialogoAccesible` en las ocho hojas y el anillo de foco
      de Fitness; `MissingImage` y `MissingData`; la matriz de estados de las quince pantallas; y tres
      pantallas fuera de Fitness (Negocio, Sueño, Tiempo de uso) que enseñaban basura.
- [x] **F40 — Rendimiento y optimización técnica de fitness** (v3.122.0): medido con 1 000 sesiones;
      el historial de un rango reutiliza lo que no cambió (panel de Rangos 6,4 s → 0,95 s, comparado
      punto a punto con el cálculo de antes); 🐛 la caché del historial se tira al clasificar; un peso
      se guarda una vez y no en cada tecla, sin perderse; 🐛 la nota cerrada deprisa ya no se pierde;
      el reloj repinta solo su número; la gráfica toca 40 puntos como mucho; y la C-42 (dividir el
      bundle) documentada para Josué.
- [x] **F41 — Persistencia, recuperación y resiliencia de fitness** (v3.123.0): 🐛 lo que la carga
      no entiende se aparta en `fitness.cuarentena` con su original en vez de borrarse en el
      siguiente guardado; `migrarFitness` sobre la versión de la F1 (con copia, validando ids y sin
      migrar hacia atrás); 🐛 la foto sin id o sin fecha ya no cambia en cada carga; «Hay poco
      espacio…» cuando es eso; 🐛 el borrador del constructor dice si no se ha podido guardar;
      Fitness en la exportación global (fotos solo sin PIN); y Continuar · Finalizar · Descartar al
      volver (C-43).
- [x] **F42 — Auditoría visual y acabado premium de fitness** (v3.124.0): la escala de Fitness,
      medida y auditada (`auditarAcabado`, 18 reglas); 🐛 el acento como texto por debajo de 4,5:1
      con la mitad de los acentos → `acentoLegible`; 🐛 siete pastillas, cuatro velos y dos botones
      de cerrar → `piezasFitness.jsx` y `HOJA`; `CAPAS` en `tokens.js`; una fecha por papel
      (`fechasFitness.js`); «entrenamiento» y «plantilla» (C-44); la misma cabecera en las tres
      áreas; cifras tabulares; miniaturas cuadradas. 🏁 **Cierra el bloque de Acabado.**
- [x] **F43 — Auditoría funcional integral de fitness** (v3.125.0): los cincuenta flujos con dónde
      se prueba cada uno (`FLUJOS_F43`); la cadena del apartado 70 de punta a punta y las cinco
      consistencias en `test-auditoria-fitness.mjs`; 🐛 P1 «Ver historial» en Progreso no hacía nada
      (`setDentro` fuera de su ámbito, F28 y F31); 🐛 P1 «volver» siempre a la portada de Progreso →
      `vueltaFitness.js`; P2 el volver que decía un sitio y llevaba a otro; P3 el agarre repetido y
      «Fecha superada»; y ni un error de JavaScript en todo el recorrido.
- [x] **F44 — Limpieza arquitectónica y deuda técnica de fitness** (v3.126.0): el mapa de capas
      (`CAPAS_FITNESS`) comprobado contra los imports de la aplicación; retirados el segundo buscador
      de sustitutos, los descansos de la F7, un alias, `aplicarGuardado`, `VacioFitness` y 28 imports
      sin usar; `decimal` para los números con coma; siete constantes renombradas; dependencias de
      otros módulos solo por una interfaz con nombre; componentes sin pantalla declarados; once
      auditorías con su ejemplo malo; y ni un número movido (salida idéntica byte a byte).
- [x] **F45 — Pulido final, QA extremo y release de fitness** (v3.127.0): la lista del release
      (36 casillas, cada una con su prueba), la definición de «terminado» y el informe final
      calculados de ella; la regresión completa en un iPhone pequeño y en escritorio (interrupción,
      doble «Empezar», repetición); y «Empezar» ya no crea una segunda sesión del mismo
      entrenamiento. 🏁 **ENTREGA 4 CERRADA: 45 de 45.** No hay una F46 (apartado 63).

🔓 **C-33 la contestó Josué el mismo 2026-09-13**: los diez rangos del apartado 22 contra D2-02.
Construido como medida física, nunca como premio; anotado en `docs/03`, y de paso dio la instrucción
que manda sobre todas las que vengan — **no se pregunta, se anota y se sigue**.

**Después de los ciclos (lo que va pidiendo Josué):**

- [x] **Notas: editar una nota** (v3.151.0, 2026-10-17): «Editar» en la ficha, el formulario de la nota rápida con lo que tenía, «Guardar cambios» y «Cancelar»; la misma nota (mismo id y fecha) con `actualizado`; guardar sin cambios no escribe y vaciarla no se guarda. Cierra la C-27. Y Ajustes → Integraciones ya no pide registrar JosStyle en Google y Microsoft: lo aplazó él (DEP-29).

## Ω-H. HORARIOS — REDISEÑO EN 8 FASES (`docs/17` §13)

> Detalle y fuentes: `docs/claude/11_horarios.md`; la Fase 4, bloque a bloque, en `docs/21_HORARIOS_CONSTRUCTOR_MANUAL.md`.
> Ramas sin integrar ni publicar: `claude/horarios-fase3-compacto` (v3.165.0) y `claude/horarios-fase4-constructor` (v3.167.0: Fases 4 y 5).

- [x] **Fase 3 — Horario · Mis horarios · vista semanal · gestión** (v3.165.0, 2026-12-04): terminada con limitaciones
      documentadas (conclusión B; R-1 a R-3 sin corregir; sin probar en el iPhone).
- [x] **Fase 4 — Constructor manual** (v3.166.0, 2026-12-05): terminada con limitaciones documentadas (`docs/21` §10).
  - [x] F4-0 alcance y dependencias · [x] F4-1 motor del borrador · [x] F4-2 decisión A, en memoria (C-93)
  - [x] F4-3 confirmación protegida con versión `confirmacion` y N-1 · [x] F4-4 editor y hoja de actividad
  - [x] F4-5 arrastrar y cambiar la duración · [x] F4-6 franjas, duplicar, «Vincular con…», plantillas y «Copiar uno de mis horarios»
  - [x] F4-7 exportar día o semana en PNG o PDF · [x] F4-8 cierre (recorrido, `verificar.sh`, documentación, versión)
  - [ ] Revisión en el iPhone (Josué) · [ ] dos cuestiones de diseño de F4-6 (`docs/21` §6, Josué)
  - [ ] Lo que espera a la entrega B: borrador persistente, «este día y los siguientes», vigencia por actividad, categorías, `diasOcultos`
- [x] **Fase 5 — Importación** (v3.167.0, 2026-12-05): cerrada en código con limitaciones documentadas (`docs/22` §7 y §8).
  - [x] I-0 alcance · [x] I-1 horas, días y tablas · [x] I-2 por filas con N-1 (C-94), duplicados (D-I4) y coincidencias entre filas (D-I5)
  - [x] I-3 cajas a tabla, dudas y foto girada · [x] I-4 OCR en el aparato (D-I1) y PDF · [x] I-5 destino (D-I2), revisión y «Añadir al borrador» (D-I3)
  - [ ] Prueba en el iPhone (Josué): foto real, PDF, texto pegado; tiempo y memoria en Safari · [ ] umbral de confianza con fotos reales (D-I6)
- [x] **Fase 6 — Asistente y organización** (v3.168.0, 2026-12-12): cerrada en código con limitaciones documentadas (`docs/23` §8). Por reglas, sin IA generativa (C-103).
  - [x] F6-0 auditoría y alcance · [x] F6-1 motor del Asistente (órdenes, preguntas, propuesta, N-1, un paso) · [x] F6-2 organización automática
  - [x] F6-3 pantallas (Asistente, Organizar, «¿Cómo quieres crearlo?») y recorrido · [x] F6-4 mutaciones, `verificar.sh`, documentación, versión
  - [ ] Prueba en el iPhone (Josué)
  - [x] **E6 — entendimiento del Asistente rediseñado** (v3.169.0, `docs/24`): [x] E6-1/2/3 auditoría, matriz y arquitectura · [x] E6-4/5 lenguaje y nombres · [x] E6-6/7/8 órdenes, contexto, varias órdenes y borrador · [x] E6-9/10/11 aclaraciones, corpus y métricas, mutaciones, Chromium, documentación
  - [x] **C-105 — identidad y renombrado del Asistente** (v3.170.0, `docs/25`): [x] vídeo y auditoría · [x] batería antes del motor (línea base) · [x] motor R1–R9 · [x] reservados, mutaciones, Chromium, documentación · [ ] probarlo en el iPhone (Josué)
  - [x] **C-106 — fiabilidad del Asistente** (v3.171.0, `docs/25` §8): [x] auditoría y batería antes del motor (línea base 30/72) · [x] juntar sin perder datos (diferencias, Unir / Que sigan aparte, `juntar_sin_decidir`) · [x] nombre pendiente (borrador, cancelar, otra pregunta, respuesta en singular) · [x] cantidades, aulas y duraciones (un papel por trozo) · [x] reservados 22/22, mutaciones 26/26, Chromium, documentación · [ ] probarlo en el iPhone (Josué)
  - [x] **C-107 — auditoría final de C-105/C-106** (v3.171.1, `docs/25` §9): [x] estado inicial y copia de recuperación · [x] actividades vacías tras unir · [x] Deshacer encadenado (K6) · [x] contexto tras Deshacer · [x] defectos D1–D4 corregidos, K1–K15, mutaciones 7/7 · [x] divergencia con `main` analizada (sin integrar) · [x] decisión: dos actividades con el mismo nombre (Josué → C-108) · [ ] Preview y validación en el iPhone (Josué)
  - [x] **C-108 — actividades con el mismo nombre: se pregunta cuál** (v3.172.0, `docs/25` §10): [x] profesor, aula, quitar, añadir, unir · [x] respuesta por botón y escrita, ambigua vuelve a preguntar · [x] Cancelar y Deshacer exactos · [x] sin pregunta cuando la orden ya dice cuál o hay una sola · [x] L1–L33, K15 dada la vuelta, mutaciones 11/11 · [x] Chromium (paso 3 bis) · [ ] commit, push y Preview (Josué) · [ ] validación en el iPhone y con voz (Josué)
  - [x] **C-112 — comprensión del Asistente por intención** (v3.173.0, `docs/26`): [x] auditoría (cómo se interpreta, palabras clave, dónde se pierde la intención, contexto) · [x] capa determinista: lemas, marcos, papeles, erratas, horas · [x] «¿Qué le cambio?» con botones · [x] contexto 20 turnos, nombre pendiente 8 · [x] batería en cuatro series (primera pasada de las no vistas: 79 %, 83 %, 88 %; motor anterior 37–45 %) · [x] baterías C-105–C-108 y reservados en verde · [x] Chromium (las dos frases de las capturas) · [ ] commit, push y Preview (Josué) · [ ] validación en el iPhone y con voz (Josué)
  - [ ] E6 en el iPhone con el dictado real (Josué) · [ ] DEP-36 voz propia · [ ] DEP-37 alias entre sesiones (decisiones de Josué)
- [ ] Fases 7 y 8 (integraciones y sincronización, verificación y lanzamiento): sin empezar.
