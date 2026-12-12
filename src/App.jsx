import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { Home, Moon, Dumbbell, Wallet, Settings, Loader2, HeartPulse, Apple, GraduationCap, Briefcase, ListTodo, Target, BookOpen, Library, Search, Lock, ArrowLeft, Calendar, Shirt, UserRound, Sigma, Brain, FolderKanban } from 'lucide-react';
import { normalizarEconomiaHucha, eurosDelTotal, centimosGuardados, economiaPermitida } from './lib/hucha';
import { anadirApunte, resumenDelDia, progresoDelDia, apuntesDe } from './lib/centroDelDia';
/* 🚨 E3 F26 (PR F4) — Tareas. `normalizarTareasDe` es lo que MIGRA la fecha:
   la pantalla de Productividad guardaba `fechaLimite` y Hoy, la Agenda, el
   Calendario y la vista semanal filtran por `fecha`, así que las tareas de
   Josué no salían en ninguna de las cuatro. Se migra al cargar, antes de que
   nada las lea. */
import { completarTarea, normalizarTareasDe, planConcentrarse } from './lib/tareas';
/* 🚨 E3 F31 (SU F1) — la siesta dejó de ser «un número de minutos» y pasó a ser una
   pregunta de sí o no con sus minutos aparte. `normalizarSueno` MIGRA lo guardado al
   cargar, antes de que nadie lo lea (EH F46), y **no reescribe el campo viejo**: un
   `siesta: 0` de antes es un «no», nunca un sí. */
import { normalizarSueno } from './lib/sueno';
/* 🚨 E3 F33 (NU F1) — las comidas ganan `momento` (desayuno/comida/…). El
   normalizador corre al cargar y **NO le inventa uno a lo guardado antes**: se
   queda en `null` y al agrupar cae en Extras. Devuelve el módulo entero, porque
   `saveData` sobrescribe (regla 5). */
import { normalizarNutricionDe } from './lib/nutricion';
/* 🚨 E3 F35 (NU F3) — los objetivos nutricionales. Viven DENTRO de la clave
   `nutricion`, no en una nueva, y su normalizador devuelve el módulo entero
   (regla 5). Sin configurar, `configurado: false` y Nutrición sigue igual. */
import { normalizarNutricionObjetivos } from './lib/objetivosNutricion';
/* E3 F36 (NU F4) — la comida ampliada con `cantidad`, `unidad` y `por100`. ⚠️ El
   normalizador corre AL CARGAR y devuelve el módulo entero: sin él, el siguiente
   guardado se llevaría los tres campos y editar la cantidad dejaría de funcionar
   sin un solo error por pantalla (regla 5, vigésima vez). */
import { normalizarNutricionF4 } from './lib/alimentos';
/* E3 F37 (NU F5) — los alimentos que crea Josué y sus favoritos de alimento.
   ⚠️ Vigesimoprimera vez del fallo del normalizador: sin esto, el siguiente
   guardado se llevaría las dos listas. Y devuelve el módulo entero (regla 5). */
import { normalizarMisAlimentosDe, alternarFavoritoAlimento } from './lib/misAlimentos';
import { normalizarAppsDe } from './lib/estudiosApps';
import { normalizarAsignaturasDe } from './lib/asignaturas';
/* AS F2 — quitar ≠ eliminar: los usos y la limpieza de referencias viven en una
   sola librería, que es lo que pide el apartado 5 (misma fuente de verdad). */
import { limpiarHorarioDeAsignatura, desligarPrograma } from './lib/usosAsignatura';
import { normalizarFechasDe } from './lib/fechasAcademicas';
/* 🚨 E3 F27 (PR F5) — Metas y Objetivos. Los normalizadores corren al cargar
   porque esta fase AÑADE campos a dos entidades que ya existían: sin ellos, lo
   guardado antes llega sin `estado`, sin `prioridad` y sin `tipo`, y el
   siguiente guardado se los llevaría (regla 5). */
import { normalizarObjetivosDe, normalizarMetasDe } from './lib/metasObjetivos';
/* 🚨 E3 F28 (PR F6) — Rutinas. El normalizador corre al cargar porque la fase
   separa la PLANTILLA de la EJECUCIÓN: lo guardado desde la Fase 6 trae `hecho`
   dentro del paso, y ese campo se va (era lo que borraba el historial). */
import { normalizarRutinasDe } from './lib/rutinas';
// Entrega 3 · F8 y F9 — las fábricas de las entidades que crea el ＋ global.
import { nuevaTareaDeCalendario } from './lib/calendarioMes';
import { eventoDesdeQuickAdd } from './lib/accionesHoyAgenda';
// Entrega 3 · F14 (HC F9) — la forma de la pantalla mientras carga (apartados 23 y 24).
import { esqueleto } from './lib/pulidoHC';
import { COLORS, ACCENTS, DEFAULT_PERFIL, DEFAULT_ECONOMIA, DEFAULT_CALISTENIA, DEFAULT_SALUD, DEFAULT_NUTRICION, DEFAULT_ESTUDIOS, DEFAULT_NEGOCIO, DEFAULT_PRODUCTIVIDAD, DEFAULT_OBJETIVOS, DEFAULT_DIARIO, DEFAULT_BIBLIOTECA, DEFAULT_RELACION, DEFAULT_FE, DEFAULT_BIENESTAR, DEFAULT_PERSONALIZACION, METRICAS_FAVORITAS_DISPONIBLES, MAX_METRICAS_FAVORITAS, MODOS_APP, DEFAULT_APARIENCIA, aplicarTema, TAMANOS_TEXTO, DEFAULT_NOTIFICACIONES, DEFAULT_SEGURIDAD, OPCIONES_BLOQUEO_AUTOMATICO, ACCIONES_PROTEGIBLES, DEFAULT_HISTORIAL_COLOR, MAX_COLORES_RECIENTES, MAX_COLORES_FAVORITOS, DEFAULT_TEMA_PERSONALIZADO, DEFAULT_TEMAS_GUARDADOS, MAX_TEMAS_GUARDADOS, PALETAS_PREDEFINIDAS, DEFAULT_CALENDARIO, PERFILES_MODULOS } from './tokens';
import { getSession, onAuthChange, onAuthEvent, sendPasswordReset, loadData, saveData, signOut, uploadProgressPhoto, deleteProgressPhoto, uploadBibliotecaArchivo, deleteBibliotecaArchivo, uploadPrendaFoto, deletePrendaFoto, uploadFondoFoto, getSignedFondoUrl, uploadFotoRelacion, getSignedFotoRelacionUrl, deleteFotoRelacion, vigilarLaConexion, transporteDeGuardia, transporteProtegido, transporteDeVersiones } from './lib/supabase';
import { exportCSV, exportXLSX } from './lib/exportData';
import { uid, todayISO, addDays, hexToRgba, fechaLocalISO } from './lib/helpers';
import { comprobarCambio, TEXTOS_CAMBIO } from './lib/activarHorario';
import { planDeshacerHorario, avisoDeDeshacer, avisoDeOperacionNoDeshecha } from './lib/deshacerHorario';
import { normalizarPerfilFoto } from './lib/fotoPerfil';
import { normalizarRelacion, anadirFotoAlAlbum, quitarFotoDelAlbum, pathDeFoto, crearFotoAlbum } from './lib/albumRelacion';
import { extractPdfText } from './lib/pdfText';
import { prediccionObjetivo } from './lib/predicciones';
import { verificarBiometria } from './lib/biometria';
import { crearPinHash, verificarPin } from './lib/pin';
import { calcularResumenModulo } from './lib/resumenesHub';
import { DEFAULT_FITNESS } from './lib/fitness';
import { prepararEliminarRutina, prepararEliminarPlantilla } from './lib/rutinasCiclicas';
/* 🎂 Cumpleaños (Mente, 2026-10-18) — su clave propia de `app_data`, con su puerta de carga. */
import { DEFAULT_CUMPLEANOS, normalizarCumpleanos, eventosDeCumpleanos, cumpleanosActivo } from './lib/cumpleanos';
import CumpleanosView from './views/CumpleanosView';
/* FIT F26 — las fotos de progreso son `saludFotos` desde la Fase 3; esto les da
   su fábrica, su normalizador y su edición, sin crear una segunda lista. */
import { crearFotoProgreso, normalizarFotosProgreso, editarFotoProgreso } from './lib/fotosProgreso';
/* FIT F3 — la carga pasa por la puerta de `ejercicios.js`, no por la de
   `fitness.js`: la de allí recorta los ejercicios del usuario al modelo
   reducido de la F1 y se llevaría lo que añadió la F2 (regla 5). */
/* FIT F5 — y la puerta pasa a ser la de `planes.js`, que es la única que conoce
   la biblioteca: la de `ejercicios.js` no puede limpiar un favorito ni un plan
   activo que apunten a un plan que ya no existe, porque no sabe cuáles hay. */
/* 🚨 FIT F7 — y la CUARTA capa es la del motor en vivo: sin ella el siguiente
   guardado se llevaría el snapshot de la sesión entero (regla 5) — los pesos,
   las repeticiones, las series marcadas y las notas. Se llama SIEMPRE a la
   última. */
import { normalizarFitnessConSesiones } from './lib/entrenamiento';
import { migrarFitness, apartarLoQueNoCarga, conEntradaEnVigor } from './lib/persistenciaFitness';
import { CLAVE_RESPALDO_V1 } from './lib/migracionFitnessV2';
import { eventosDerivados } from './lib/calendarioIntegracion';
import { normalizarFondo, resolverFondo, estilosDeFondo, estilosDeVelo, estilosDeLuminosidad } from './lib/fondos';
import { urlFirmada, urlEnCache } from './lib/imagenes';
import { resumenHabito, enRiesgo } from './lib/rachas';
import { DEFAULT_AUDIO, normalizarAudio, migrarSonidoEncendido } from './lib/audio';
import { iniciarAudio, conectarAlBus, conectarLosToques, actualizarPreferencias as actualizarAudio, detener as detenerAudio } from './lib/audioEngine';
import { emitir } from './lib/eventos';
/* E3 F25 (PR F3) — el contador por día se recalcula desde las sesiones, y la
   configuración se normaliza antes de guardarla. */
import { contadorDesdeSesiones, normalizarConfig as normalizarConfigPomodoro, iniciarSesion as iniciarSesionPomodoro } from './lib/pomodoro';
import { diasDeActividadDeEntrenamiento } from './lib/disciplinaFitness';
import { ESTADO_INICIAL, normalizarEstado, panelRachas, proyectarRachasDeEntrenamiento, crearRacha as crearRachaServicio, completarDia as completarDiaServicio, deshacerDia as deshacerDiaServicio, eliminarRacha as eliminarRachaServicio } from './lib/rachasServicio';
import { GAMIFICACION_INICIAL, normalizarGamificacion, evaluar as evaluarRachas, olvidarRacha as olvidarRachaGamificacion } from './lib/rachasGamificacion';
import { PinGate, EntradaPin, VerificacionPinModal, CrearPinModal, RecuperarPinModal, SuggestionsButton, UniversalSearchModal, Esqueleto, TextoDeBoton } from './components/ui';
import HubView from './views/HubView';
import Auth from './components/Auth';
import DashboardView from './views/DashboardView';
import SleepView from './views/SleepView';
/* FIT F1 — la pantalla de `entreno` pasa a ser `FitnessView`. (Hasta el
   2026-10-19 pintaba dentro `TrainingView` —calistenia y fútbol—; se quitó a
   petición de Josué. `calistenia` y `futbol` se siguen cargando: los leen
   Inicio, los hubs, Estadísticas, Predicciones, la IA y la papelera.) */
import FitnessView from './views/FitnessView';
import FinanceView from './views/FinanceView';
import HealthView from './views/HealthView';
import NutritionView from './views/NutritionView';
import EstudiosView from './views/EstudiosView';
import BusinessView from './views/BusinessView';
/* 🚨 DIST F1 — `TareasTab` se **exporta**, no se copia: Organización pinta la
   misma lista de la E3 F26, con sus mismos manejadores. Dos copias de una
   pantalla acaban diciendo cosas distintas (NAV F1, E3 F23). */
import ProductivityView, { TareasTab } from './views/ProductivityView';
/* E3 F23 (PR F1) — `ObjectivesView` ya no se monta desde aquí: Objetivos dejó de
   ser un módulo y es una mini-app de Productividad, que es quien la pinta. Sus
   datos y sus manejadores siguen viviendo en este archivo, como los de las otras
   cinco. */
import CalendarView from './views/CalendarView';
import DiaryView from './views/DiaryView';
import LibraryView from './views/LibraryView';
import RelationView from './views/RelationView';
import FaithView from './views/FaithView';
import WellbeingView from './views/WellbeingView';
/* NAV F1 — 🚨 **`StatsView`, `PredictionsView` y `AchievementsView` ya no se
   importan aquí**, y es a propósito: quien las renderiza ahora es `NumbersView`,
   que las usa **tal cual**, sin copiar una línea de su contenido. Dejarlas
   importadas y sin usar habría sido código muerto del que este proyecto ya se
   ha comido cuatro casos (`onDeleteMovimiento`, `eliminarHorario`, `addApunte`,
   `FormExamen`). Siguen probándose una a una en `smoke-vistas.jsx`. */
import NumbersView from './views/NumbersView';
/* 🚨 DIST F1 — el lanzador que comparten Mente y Organización. **Una pantalla
   para las dos**, no dos calcadas: ver `src/views/AgrupadorView.jsx`. */
import AgrupadorView from './views/AgrupadorView';
import { agrupador, appProtegida, agrupadorDeApp } from './lib/agrupadores';
/* NAVO F1 — la pila real de por dónde ha pasado. Se importa con alias porque `actual` y `atras` son
   nombres muy comunes y en este archivo ya hay variables locales llamadas así. */
import {
  RAIZ as RAIZ_NAV, tabDe, origen as origenNav, abrir as abrirNav,
  irAPrincipal as irAPrincipalNav, atras as atrasNav, puedeVolver as puedeVolverNav,
} from './lib/navegacion';
/* MS F2 — qué clase de movimiento es cada cambio de la pila (entrar, volver, cambiar de sección) y
   lo que pasa en la página al llegar (el scroll, las entradas que no se repiten, el foco). */
import { tipoDeNavegacion, claseDeNavegacion, claveDeScroll, indiceDePestana, estiloDelIndicador, ultimoDePila } from './lib/transicionNavegacion';
import { hayOrigen } from './lib/continuidad';
import { useContenedorDesdeOrigen } from './components/continuidad';
/* Fase 1C — el día de hoy que cambia a medianoche (el hook de la jarra de agua, P2). */
import { useHoyISO } from './components/jarraAgua';
import { useNavegacionEnLaPagina } from './components/navegacionMotion';
import { useCapasMotion } from './components/capasMotion';
import { useContextoFisico } from './components/responsiveMotion';
/* MS F16 — los estados del sistema: lo que no se pudo cargar, lo que no ha llegado a la cuenta, la
   conexión, la espera del arranque y la sesión que caduca. */
import { IndicadorDeSincronizacion, ErrorDeArranque, useEspera, AvisoDeEspera } from './components/estadosAsincronos';
import { empezarSesionDeDatos, usuarioDeLaSesion, clavesSinCargar, consumirSalidaPedida, resumenSincronizacion, resultadoDeGuardados, cargaFallida, apuntarExterno, reservarClavesParaOperacion, llevarOperacionAPendientes } from './lib/sincronizacion';
import { arranqueSinDatos, motivoDeSalida } from './lib/estadosAsincronos';
import { useFuentesListas } from './components/layoutMotion';
import { AnuncioDeNavegacion } from './components/accesibilidadMotion';
import { AreaSegura } from './components/areaSegura';
import SettingsView from './views/SettingsView';
import { construirIndice } from './lib/indiceBusqueda';
import { DEFAULT_ARMARIO, crearPrenda, actualizarPrenda, crearOutfit, actualizarOutfit, duplicarOutfit, crearUso, actualizarUso } from './lib/armario';
import ArmarioView from './views/ArmarioView';
import RachasView, { ResumenRachaHoy } from './views/RachasView';
import HorarioView from './views/HorarioView';
import MisHorariosView, { lineaDeMisHorarios } from './views/MisHorariosView';
import EstiloHombreView from './views/EstiloHombreView';
import { DEFAULT_HORARIO_TOP, normalizarHorarioTop, guardiaDeVersionHorario, parcheTocaHorario } from './lib/horario';
/* 🛡 Horarios A-bis — la guardia del horario (testigo, filas por aparato y comprobación al cargar). */
import { crearGuardiaDeHorario } from './lib/guardiaHorario';
/* 🛡 Horarios E1 (TP-15 A y C) — el escritor protegido de `horarioTop` y, para la copia apartada de un conflicto
   (D2-bis), el escritor del historial de versiones. */
import { mismoContenido, MOTIVO_CONFLICTO_HORARIO } from './lib/escritorHorario';
/* 🕰 Horarios F3 · paso 8 — el escritor del historial de versiones (DEP-31), el que ya existía, para las versiones
   manuales de Mis horarios y la copia automática antes de recuperar una. */
import { crearEscritorDeVersiones } from './lib/historialVersiones';
/* 🛡 E1-R · R3 — el escritor de la aplicación es el de operaciones protegidas (R2) contra las funciones del servidor (R1):
   el horario y, cuando un cambio toca también Estudios y la papelera, las tres claves en UNA operación (§18.17). */
import { crearEscritorDeOperaciones } from './lib/escritorOperaciones';
import { aplicarCambios, igualJson } from './lib/operacionesProtegidas';
import {
  prepararBorradoAsignatura, prepararDeshacerOperacion, pasoDeOperacion, bloqueosDeEstudios, cambioTocaBloqueadas,
  normalizarEstudiosCargados, normalizarPapeleraCargada,
} from './lib/asignaturaProtegida';
import { prepararRecuperacion, mismaRecuperacion, CLAVES_RECUPERACION } from './lib/cambiosApartados';
import { AvisoAccion } from './components/quickAdd';
import { VERSION as VERSION_APP } from './lib/version';
import { DEFAULT_ESTILO_HOMBRE, normalizarEstiloHombre } from './lib/estiloDeHombre';
/* ⚠️ **Este import faltaba desde ME F3**, y `DEFAULT_PAPELERA` se usa en un
   `useState` de la línea 262: `App.jsx` lanzaba un ReferenceError en el primer
   render. Ni `vite build` ni las pruebas de renderizado podían verlo —
   JavaScript no comprueba los identificadores al compilar, y `App.jsx` no se
   renderiza en las pruebas porque necesita Supabase—. Lo encontró la regla
   invariante que se añadió en esta misma fase (`scripts/test-imports.mjs`),
   escrita justo después de cometer el mismo fallo con `eliminarRegistroPiel`. */
import { DEFAULT_PAPELERA, purgarCaducados, prepararEliminacion, prepararRestauracion, conArrastrados } from './lib/papelera';
/* 🧯 F-2, F-3 y C-89 — muchas claves se guardan también FUERA de los pasos de Deshacer (Fitness, las apariencias,
   Pomodoro, las rutinas hechas, la revisión de objetivos, los logros, la papelera…), así que cada paso apunta qué cambió
   en cada clave (por elementos) y Deshacer aplica solo su inversa sobre lo de ahora, sin pisar lo de después. */
import { CLAVES_FUERA_DE_CAMBIOS, cambiosDeUnPaso, deshacerConCambios } from './lib/deshacerPorCambios';
import { normalizarBiblioteca } from './lib/biblioteca';
import { convertirIdea } from './lib/ideas';
// EH F15 — los registros de piel entran y salen de la papelera que YA existe.
import { eliminarRegistroPiel, restaurarRegistroPiel } from './lib/seguimientoPiel';
// EH F21 — lo mismo para barba: rutinas y registros, a la papelera de siempre.
import { eliminarRegistroBarba, restaurarRegistroBarba, eliminarRutinaConPapelera, restaurarRutinaBarba } from './lib/rutinasBarba';
// EH F19 — y las rutinas de Higiene y de Cuidado corporal, por la misma puerta.
import { eliminarRutinaCuerpo, restaurarRutinaCuerpo } from './lib/rutinasCuerpo';
/* 🐛 EH F45, apartado 8 — las tres colecciones que se borraban sin pasar por la
   papelera global: las rutinas de Skincare y de Pelo, y los perfumes por probar. */
/* EH F46 — la migración del esquema de Estilo de hombre, al cargar. */
import { migrarEstiloHombre } from './lib/migracion';
import { eliminarRutinaPielConPapelera, restaurarRutinaPiel } from './lib/rutinasPiel';
import { eliminarRutinaConPapeleraPelo, restaurarRutinaPelo } from './lib/rutinasPelo';
import { quitarPorProbarConPapelera, restaurarPorProbar } from './lib/perfumes';
// EH F22 — y las de manos, uñas y pies, que viven en el mismo módulo con
// nombre de colección propio para que la papelera no las confunda.
import { eliminarRutinaMP, eliminarRegistroMP, restaurarEnMP } from './lib/manosPies';
// EH F23 — y lo mismo para Sonrisa: rutinas, revisiones y registros.
import {
  eliminarRutinaSonrisa, restaurarRutinaSonrisa, eliminarRevision, restaurarRevision,
  eliminarRegistroSonrisa, restaurarRegistroSonrisa,
} from './lib/sonrisa';
// EH F24 — perfumes y su historial, a la misma papelera.
import { eliminarPerfume, restaurarPerfume, eliminarUso, restaurarUso } from './lib/perfumes';
// EH F26 — accesorios y su lista de deseados, a la misma papelera.
import { eliminarAccesorio, restaurarAccesorio, eliminarDeseoAccesorio, restaurarDeseoAccesorio } from './lib/accesorios';
// EH F27 — gustos, intereses y cosas que quiere hacer, a la misma papelera.
import { eliminarGusto, restaurarGusto } from './lib/gustos';
/* ⚠️ **EH F39, apartado 3** — el puente a Tareas. `App.jsx` es el dueño de
   `estiloHombre` y de `productividad`, así que el plan lo aplica aquí. */
import { aplicarTarea } from './lib/integracionEstilo';
import { atributoMotion, velocidadMotion, avisarCambioDeMotion, contextoDelDocumento } from './lib/motion';
/* MS F13 (apartado 46) — solo por lo que hace al cargar: con la marca de depuración de la F11, y en
   desarrollo, deja el monitor de fotogramas en `window.__motion.fotogramas`. En producción, nada. */
import './lib/rendimientoMotion';
import { ICONOS_PERSONALIZABLES_MAP } from './views/PersonalizationView'; // el componente en sí ahora se usa dentro de SettingsView.jsx (Fase A1)

// FO Fase 12 — firmar una foto de fondo cualquiera por su ruta, no solo la activa.
// Lo necesitan las miniaturas de "Fotografías anteriores". Vive fuera del componente
// a propósito: si se definiera dentro, sería una función nueva en cada render y el
// `useEffect` de cada miniatura volvería a dispararse sin parar.
const firmarFotoFondo = (path) => urlFirmada(path, getSignedFondoUrl);
import { desenfoque } from './lib/profundidad';
/* Fase 2 · Chatbots — los asistentes por reglas (sin IA, DA-09). App.jsx solo pone el botón, guarda
   la conversación EN MEMORIA y le da a cada asistente SUS datos (`datosParaAsistente`). */
import { asistenteDeModulo, datosParaAsistente, DOMINIOS_AJENOS } from './lib/asistentesModulos';
import { TEXTO_ANALIZAR_SUENO } from './lib/asistenteSueno';
import { BotonAsistente, HojaAsistente } from './components/asistenteChat';
import { conversarCon } from './lib/motorConversacion';

// Con Salud y Nutrición ya son 7 secciones — demasiadas para una sola barra inferior cómoda.
// A partir de la Fase 4: 4 accesos rápidos + "Más", que lista el resto. Cada módulo nuevo futuro
// se añade a MORE_NAV, no a la barra — así la barra nunca vuelve a ir apretada. Estudios (Fase 6),
// Negocio (Fase 7), Productividad (Fase 8) y Objetivos (Fase 9) siguen ese mismo criterio.
// Fase N1 — Nueva navegación por áreas (sustituye la barra de 4 accesos + "Más" plano por 5
// pestañas fijas: Inicio directo + 4 áreas que abren primero un "hub" de tarjetas, nunca el
// módulo directo). "hoy" sigue siendo un caso aparte, fuera de toda área, igual que antes.
// MORE_NAV sigue siendo el catálogo plano id → label/icono por defecto que ya usa Personalización
// (Fase 19) para reordenar/ocultar/cambiar icono — ahora incluye también sueno/entreno/nutricion
// (antes exentos por vivir fijos en la barra inferior; ya no hay razón para esa excepción, ver
// HANDOFF.md). AREAS_NAV agrupa esos mismos ids en las 4 pestañas, sin duplicar su definición.
//
// Fase 1 del Calendario Universal — "calendario" se suma como un módulo más de MORE_NAV/AREAS_NAV,
// nunca como una sexta pestaña (el propio prompt del Calendario lo deja explícito: la barra
// inferior no crece, los módulos nuevos entran dentro de un área ya existente). Vive en "Vida"
// (junto a Estudios/Productividad/Objetivos/Diario/Biblioteca, las áreas con más dimensión
// temporal) y en primera posición, dado que su vocación es ser el eje temporal transversal de
// toda la app — ver HANDOFF.md para el resto de la arquitectura (origen/origenId por evento,
// preparada para que una Fase 2 futura conecte aquí Objetivos/Hábitos/Estudios/etc. sin duplicar
// datos).
const MORE_NAV = [
  /* Entrega 3 · F30 (BN), apartados 2 y 3 — el área pasa a llamarse **Bienestar**, así que este
     módulo NO puede llamarse «Salud»: sería la redundancia «Salud → Salud» que el apartado 3
     prohíbe con esas palabras. El id se queda como está — es la clave de `app_data` donde viven
     sus medidas, sus fotos y su historial, y el apartado 2 dice expresamente que no se tocan las
     estructuras internas. */
  /* DIST F1 — Josué: *"El módulo que actualmente corresponda a Salud debe pasar
     a llamarse **Salud física**."* Es la tercera etiqueta que se le cambia sin
     tocar el id (E3 F30 lo puso en «Mi salud»): `salud` sigue siendo la clave de
     `app_data` donde viven sus medidas, sus fotos y su historial. */
  { id: 'salud', label: 'Salud física', icon: HeartPulse },
  { id: 'sueno', label: 'Sueño', icon: Moon },
  { id: 'nutricion', label: 'Nutrición', icon: Apple },
  /* 🏷️ FIT F1 — el apartado 4 de la Entrega 4 pide que la entrada se llame
     **«Fitness»**. Es la cuarta etiqueta que se cambia sin tocar el id: `entreno`
     sigue siendo la clave de la navegación, de la personalización de la Fase 19 y
     de todo lo que apunta aquí, y `calistenia` sigue siendo la de sus datos
     (NAV F2 con «Imagen personal»). Renombrar lo que se ve y renombrar lo que se
     guarda son dos cosas distintas. */
  { id: 'entreno', label: 'Fitness', icon: Dumbbell },
  { id: 'estudios', label: 'Estudios', icon: GraduationCap },
  { id: 'negocio', label: 'Negocio', icon: Briefcase },
  { id: 'productividad', label: 'Productividad', icon: ListTodo },
  { id: 'diario', label: 'Diario', icon: BookOpen },
  { id: 'biblioteca', label: 'Biblioteca', icon: Library },
  /* 🚨 DIST F1 — **MENTE Y ORGANIZACIÓN SON DOS AGRUPADORAS, NO DOS PANTALLAS
     NUEVAS.** Mente contiene Fe, Relación y Bienestar digital; Organización
     contiene Tareas, Calendario y Horario. Los seis **salen de `MORE_NAV` y de
     `AREAS_NAV`** —como Objetivos en la E3 F23 y como Estadísticas, Predicciones
     y Logros en NAV F1— y **sus datos no se mueven ni un milímetro**: `fe`,
     `relacion`, `bienestar`, `productividad.tareas`, `calendario` y `horarioTop`
     siguen siendo las claves de siempre.
     ⚠️ Sus ids siguen vivos en la personalización de la Fase 19, en los presets
     de `tokens.js`, en `resumenesHub.js` y en el catálogo de la papelera: **un id
     puede sobrevivir a su módulo**, y navegación y datos son dos cosas distintas.
     ⚠️ Y sus palabras de búsqueda se mudan a quien los contiene, no se borran. */
  { id: 'mente', label: 'Mente', icon: Brain },
  { id: 'organizacion', label: 'Organización', icon: FolderKanban },
  /* NAV F1 — 🚨 **Estadísticas, Predicciones y Logros dejan de ser tres módulos
     y pasan a ser las tres sub-apps de este agrupador**, que es lo que pidió
     Josué. Es exactamente lo que la E3 F23 hizo con Objetivos: **sale de
     `MORE_NAV`, de `AREAS_NAV` y del switch, y sus datos no se mueven ni un
     milímetro** — aquí ni siquiera hay datos que mover, porque las tres derivan
     sus cifras de los módulos originales y no guardan nada.
     ⚠️ Sus ids siguen vivos en `resumenesHub.js`, en los presets de `tokens.js`
     y en dos auditorías: navegación y datos son dos cosas distintas (E3 F23).
     🏷️ DIST F1 — Josué: *"El antiguo agrupamiento/nombre que pueda existir para
     estas funciones debe adaptarse a **Progreso**."* Cambia la etiqueta; **el id
     `numeros` NO**, por lo mismo de siempre: lo leen los presets de `tokens.js`,
     `experienciaReal.js`, `auditoriaFinal.js` y `resumenesHub.js`. */
  { id: 'numeros', label: 'Progreso', icon: Sigma },
  { id: 'economia', label: 'Economía', icon: Wallet },
  { id: 'armario', label: 'Armario', icon: Shirt },
  // Entrega 2 · EH Fase 1 — Estilo de Hombre entra como UN módulo más de un área
  // existente. La barra inferior sigue con cinco pestañas (regla 10): un apartado
  // nuevo va a un área existente, nunca a la barra.
  { id: 'estilo-hombre', label: 'Imagen personal', icon: UserRound },
  { id: 'ajustes', label: 'Ajustes', icon: Settings },
];

// BI Fase 3 · apartado 16 — "limitar el número de elementos". Cuatro caben sin empujar
// las sugerencias fuera de la pantalla en un móvil.
const MAX_RECIENTES_BUSQUEDA = 4;

const AREAS_NAV = [
  /* Entrega 3 · F30 (BN), apartado 2 — *"SALUD → BIENESTAR"*, y la navegación queda
     **Inicio · Bienestar · Vida · Gestión**. El id `area-salud` NO se toca: lo guarda la
     personalización de la Fase 19 (orden y ocultos), y cambiarlo perdería lo que Josué eligió. */
  /* NAV F1 — la lógica que pidió Josué, con sus palabras:
       Vida      → *"cómo vivo, evoluciono y construyo mi vida personal"*
       Gestión   → *"cómo organizo y administro mi vida"*
       Bienestar → *"mi bienestar, cuidado, relaciones y desarrollo personal"*
       Además    → *"áreas complementarias"*, y **no un cajón de sastre**.

     ⚠️ **Ni un id de módulo cambia y ni un dato se mueve.** Un área es una lista
     de ids: reorganizarla es navegación, no datos (E3 F23). Lo que Josué tenga
     guardado en `calendario`, `horario` o `estiloHombre` sigue exactamente donde
     estaba, y la personalización de la Fase 19 —orden y ocultos, indexada por id—
     tampoco se entera. */
  /* 🚨 DIST F1 — **TRES ÁREAS, NO CUATRO, Y CADA UNA CON CINCO MÓDULOS EXACTOS.**
     Josué dio el árbol entero escrito, y esto es ese árbol. Lo que cambia:
       · **«Además» desaparece como categoría.** Sus cinco se reparten: Relación,
         Fe y Bienestar digital entran en **Mente** (Vida), Números pasa a
         **Progreso** (Gestión) y **Ajustes deja de ser un módulo dentro de un
         área para ser la quinta pestaña**. Él lo pidió con esas palabras: *"No
         debe existir una categoría principal llamada Más."*
       · **Rachas sale de Vida**: la absorbe Productividad como una mini-app más.
       · **Calendario y Horario salen de Gestión** al nivel de arriba: ahora se
         entra por **Organización**, con Tareas.
     ⚠️ La barra inferior **sigue teniendo cinco pestañas** (regla 10): lo que
     antes era Inicio + 4 áreas ahora es Inicio + 3 áreas + Ajustes.
     ⚠️ Y ni un id de módulo cambia, así que **ni un dato se mueve** y la
     personalización de la Fase 19 —orden y ocultos, indexada por id— no se
     entera (E3 F23, NAV F1). */
  { id: 'area-salud', label: 'Bienestar', icon: HeartPulse, modulos: ['salud', 'sueno', 'nutricion', 'entreno', 'estilo-hombre'] },
  { id: 'area-vida', label: 'Vida', icon: BookOpen, modulos: ['estudios', 'productividad', 'mente', 'biblioteca', 'diario'] },
  { id: 'area-gestion', label: 'Gestión', icon: Briefcase, modulos: ['organizacion', 'economia', 'negocio', 'armario', 'numeros'] },
];

/* MS F2 — las cinco pestañas de la barra de abajo, en su orden: de aquí salen el sitio del
   indicador que viaja (`indiceDePestana`) y qué cambios de la pila son «cambiar de sección». Se
   deriva de `AREAS_NAV`: un área nueva entra sola (regla 10: siguen siendo cinco). */
const PESTANAS_PRINCIPALES = ['hoy', ...AREAS_NAV.map((a) => a.id), 'ajustes'];

// Fase de Seguridad Centralizada — catálogo de "áreas protegibles" (apartado 1 de la
// especificación: "no debe limitarse a los módulos actuales, cualquier módulo futuro debe poder
// declararse protegible"). Se construye a partir de MORE_NAV, el mismo catálogo plano que ya usa
// Personalización — así un módulo nuevo que se añada ahí en el futuro aparece solo en la lista de
// "Protección mediante PIN" de Seguridad, sin tocar este archivo. 'hoy' se añade aparte porque
// vive fuera de MORE_NAV (es la pestaña fija de inicio) pero también puede querer protegerse.
const AREAS_PROTEGIBLES = [{ id: 'hoy', label: 'Hoy', icon: Home }, ...MORE_NAV];

/* Entrega 3 · F14 (HC F9, apartados 23 y 24) — 🚨 *"nunca mostrar una pantalla
   completamente vacía mientras se cargan datos"*. Antes esto era una rueda
   girando sobre un fondo liso, que es literalmente lo que el apartado prohíbe.
   Ahora se dibuja **la forma de Hoy**, que es la pantalla que va a aparecer: así
   no hay salto al cargar (apartado 21).

   ⚠️ El latido vive en `index.css`, así que respeta "Reducir movimiento" solo. */
function LoadingScreen() {
  /* MS F16, apartado 9 — y no late en silencio para siempre: a los 8 s dice que tarda (y deja de
     latir), a los 20 s ofrece volver a intentarlo. */
  const espera = useEspera();
  return (
    /* 🐛 `pantalla-segura`, NO un `pt-16` a ojo: la Safe Area del iPhone vive en
       `index.css` desde la E3 F1, y su propia comprobación cazó esto. Un número
       fijo mete el esqueleto debajo de la hora del teléfono. */
    <div className="min-h-screen px-4 pantalla-segura" style={{ background: COLORS.bg }}>
      <div className="max-w-md mx-auto">
        <Esqueleto alturas={esqueleto('hoy').alturas} etiqueta="Cargando tus datos" quieto={espera.id !== 'cargando'} />
        <AvisoDeEspera estado={espera} />
      </div>
    </div>
  );
}

// Fase A5 — Seguridad avanzada: pantalla de bloqueo automático (apartado 146), con desbloqueo
// rápido por biometría (si Josué la activó, apartado 145 — prioridad biometría/PIN respaldo) y
// PIN como respaldo siempre disponible. Distinta del PinGate por sección (Fase 2/12/19): esta
// bloquea la app entera tras un periodo de inactividad, no una sección concreta al navegar a ella.
// Fase de Seguridad Centralizada: verifica contra el hash (nunca en claro) y comparte el mismo
// EntradaPin que el resto de pantallas que piden PIN; añade "¿No recuerdas tu PIN?".
function BloqueoAutomaticoGate({ seguridad, accent, onUnlock, onOlvidoPin }) {
  const [error, setError] = useState('');
  const [verificando, setVerificando] = useState(false);
  const biometriaLista = seguridad.biometriaActiva && !!seguridad.biometriaCredencialId;

  /* 🐛 MS F16, apartado 40 — la espera vuelve a reposo pase lo que pase (`finally`): con el `await`
     fuera de un `try`, un fallo dejaba el bloqueo «verificando» y no se podía volver a intentar. */
  const intentarBiometria = async () => {
    if (verificando) return;
    setVerificando(true);
    setError('');
    let ok = false;
    try { ok = await verificarBiometria(seguridad.biometriaCredencialId); } catch { ok = false; } finally { setVerificando(false); }
    if (ok) onUnlock(); else setError('No se ha podido verificar. Prueba de nuevo o usa el PIN.');
  };
  const intentarPin = async (valor) => {
    setVerificando(true);
    let ok = false;
    try { ok = await verificarPin(valor, seguridad.pinHash, seguridad.pinSalt); } catch { ok = false; } finally { setVerificando(false); }
    if (ok) onUnlock(); else setError('PIN incorrecto');
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 px-8" style={{ background: COLORS.bg }}>
      <Lock size={28} style={{ color: accent }} />
      <p className="text-sm text-center" style={{ color: COLORS.textMuted }}>App bloqueada por inactividad</p>
      {biometriaLista && (
        /* 🐛 MS F18 — el último botón que escribía a mano su «Verificando…» (la auditoría de la F9 no
           leía `App.jsx`): ahora es `TextoDeBoton`, como todos, y espera sin apagarse (`aria-busy`). */
        <button
          onClick={intentarBiometria}
          aria-busy={verificando || undefined}
          className="px-4 py-2.5 rounded-xl text-sm font-semibold"
          style={{ background: accent, color: COLORS.textOnAccent }}
        >
          <TextoDeBoton estado={verificando ? 'cargando' : 'reposo'} textoCargando="Verificando…">
            Desbloquear con Face ID / Touch ID
          </TextoDeBoton>
        </button>
      )}
      <EntradaPin accent={accent} onSubmit={intentarPin} cargando={verificando} error={error} />
      {onOlvidoPin && (
        <button onClick={onOlvidoPin} className="text-xs font-medium" style={{ color: COLORS.textMuted }}>
          ¿No recuerdas tu PIN?
        </button>
      )}
    </div>
  );
}

// FO Fase 1 — el fondo se guarda dentro de `apariencia`, y el merge de carga es superficial,
// así que hay que normalizarlo aparte. Está aquí y no dentro del componente porque no depende
// de ningún estado: es una transformación pura de lo que viene de la base de datos.
const conFondoNormalizado = (ap) => ({ ...ap, fondo: normalizarFondo(ap.fondo) });

export default function App() {
  const [session, setSession] = useState(undefined); // undefined = comprobando, null = sin sesión
  /* 🚨 NAVO F1 — DÓNDE ESTÁS DEJA DE SER UN ID SUELTO Y PASA A SER LA LISTA DE POR DÓNDE HAS PASADO.
     Josué: *"Si entro desde Inicio a una funcionalidad… y después pulso atrás, la aplicación puede
     devolverme a otra sección como Gestión."* Tenía razón, y la causa era una sola línea: atrás no
     sabía de dónde venías, **preguntaba a qué área pertenece el módulo** (`areaActual.id`).
     Productividad pertenece a Vida, así que abrirla desde Inicio y volver te dejaba en Vida.

     `tab` sigue existiendo y sigue significando lo mismo —la pantalla que se está viendo—, solo que
     ahora es **el último de la pila**. Por eso las 22 ramas del `switch`, el buscador, el
     deep-link y las vistas no se enteran de nada: la navegación es la misma, lo que cambia es que
     además se recuerda el camino. Ni un router nuevo (su apartado 6), ni un `if` por módulo (su
     apartado 2). La mecánica vive en `src/lib/navegacion.js`. */
  const [pilaNav, setPilaNav] = useState(() => [{ id: RAIZ_NAV }]);
  const tab = tabDe(pilaNav);
  /* ⚠️ `setTab` se queda con el mismo nombre y la misma firma a propósito: es *entrar* en algo desde
     donde estás, que es lo que significaba en todas partes. Lo único que cambia es que ahora apila.
     Quien quiera cambiar de sección sin apilar usa `irAPestana` (la barra de abajo). */
  /* 🎬 MS F2 — cada cambio de la pila dice QUÉ CLASE de movimiento es (`tipoDeNavegacion`): entrar
     (un nivel más hondo), volver (al sitio de antes, sin repetir su entrada) o cambiar de sección (la
     barra de abajo: hermanas, no una dentro de otra). Se calcula aquí, en las tres puertas, porque
     solo aquí se sabe si lo ha pedido la barra. ⚠️ Sobre `pilaNavRef` y no sobre el estado: dos
     navegaciones en el mismo toque (apartado 23, navegar muy rápido) parten de la pila buena. */
  const [tipoNav, setTipoNav] = useState('seccion');
  const pilaNavRef = useRef(pilaNav);
  const pantallaRef = useRef(null);
  /* 🐛 MS F14 — si la pantalla nació de su tarjeta (MS F7) se decide UNA vez por navegación, no en cada
     pintado: el origen se gasta al animar y caduca a los 700 ms, así que el siguiente pintado —borrar
     una tarea, escribir en un campo, cualquier cosa— le ponía `module-enter` y la pantalla entera
     volvía a entrar desde la derecha. Regla 4: aquí arriba. */
  const continuidadDeLaPantalla = useRef({ clave: null, desde: false });
  /* 🎬 MS F7 — al volver, de qué pantalla se viene: la portada de un área hace que su tarjeta se pose. */
  const [vieneDe, setVieneDe] = useState(null);
  const navegarA = (calcular, principal) => {
    const antes = pilaNavRef.current;
    const despues = calcular(antes);
    pilaNavRef.current = despues;
    const tipo = tipoDeNavegacion(antes, despues, { principal, principales: PESTANAS_PRINCIPALES });
    setTipoNav(tipo);
    setVieneDe(tipo === 'volver' ? ultimoDePila(antes) : null);
    setPilaNav(despues);
  };
  const setTab = (destino, foco) => navegarA((p) => abrirNav(p, destino, foco), false);
  const irAPestana = (destino) => navegarA((p) => irAPrincipalNav(p, destino), true);
  const volverAtras = () => navegarA((p) => atrasNav(p), false);
  /* ⚠️ Regla 4: lleva un `useEffect` y un `useLayoutEffect`, así que va aquí arriba, antes de
     cualquier `return` condicional de este componente. */
  useNavegacionEnLaPagina(pantallaRef, { clave: claveDeScroll(pilaNav), tipo: tipoNav });
  /* MS F6 — toda ventana, hoja o pantalla por encima entra y sale con el sistema de profundidad, sin
     escribir la suya (`capasMotion.js`). Un `useEffect`: también aquí arriba (regla 4). */
  useCapasMotion();
  /* MS F15 — girar, redimensionar y el teclado del iPhone: una sola escucha para toda la aplicación. */
  useContextoFisico();
  /* 🎬 MS F7, apartados 5 y 21 — una pantalla abierta desde una tarjeta de la portada de un área CRECE
     DESDE ELLA (el origen lo apunta HubView al navegar). Después de `useNavegacionEnLaPagina`, que pone
     el scroll arriba: el rectángulo de la pantalla se mide ya en su sitio. Regla 4: aquí arriba. */
  useContenedorDesdeOrigen(pantallaRef, { id: tipoNav === 'entrar' ? `pantalla:${tab}` : null, clave: claveDeScroll(pilaNav) });
  const [loaded, setLoaded] = useState(false);
  /* MS F16 — el arranque que no pudo cargar nada, y cuántas veces se ha vuelto a intentar. */
  const [arranque, setArranque] = useState(null);
  const [intentoCarga, setIntentoCarga] = useState(0);
  const reintentarArranque = useCallback(() => { setArranque(null); setIntentoCarga((n) => n + 1); }, []);
  const [accent, setAccent] = useState(ACCENTS[0].value);
  // Fase A3 — Apariencia avanzada: tema (claro/oscuro/automático), tamaño de texto, densidad,
  // radios de borde y animaciones. `temaSistemaOscuro` solo se usa para resolver "automático".
  const [apariencia, setApariencia] = useState(DEFAULT_APARIENCIA);
  // FO Fase 2 — la URL firmada de la foto de fondo. Vive en estado y no se calcula al vuelo
  // porque firmar es una llamada de red: hacerlo en cada render sería una petición por render.
  const [urlFotoFondo, setUrlFotoFondo] = useState(null);
  const [temaSistemaOscuro, setTemaSistemaOscuro] = useState(
    () => (typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)').matches : true)
  );
  // Fase A5 — Seguridad avanzada: bloqueo automático + biometría. `bloqueado` es el estado de la
  // pantalla de bloqueo completa (distinta del PinGate por sección que ya existía).
  // Fase de Seguridad Centralizada: `seguridad` pasa a ser también el único sitio con el PIN
  // (hasheado, ver src/lib/pin.js) y las zonas/funciones protegidas — ya no existe un estado
  // `pin` en claro aparte. `desbloqueosPin` es el mapa de sesiones temporales del apartado 6
  // (clave `area:<id>` o `accion:<id>` → timestamp de expiración), solo en memoria: al cerrar o
  // recargar la app se pierde por sí solo, sin necesitar lógica extra (apartado 7). `verificacion`
  // es la petición de PIN pendiente para confirmar una acción sensible (apartado 3): cambiar PIN,
  // desactivarlo o quitar protección a una sección/función — un único modal para las tres, en vez
  // de repetir la pantalla de verificación en cada sitio. `flujoNuevoPin` controla el modal de
  // crear/cambiar PIN ('primero' | 'cambio' | 'recuperacion' | null) y `recuperandoPin` el modal
  // de "¿No recuerdas tu PIN?".
  const [seguridad, setSeguridad] = useState(DEFAULT_SEGURIDAD);
  const [bloqueado, setBloqueado] = useState(false);
  const [desbloqueosPin, setDesbloqueosPin] = useState({});
  const [verificacion, setVerificacion] = useState(null); // { motivo, onSuccess }
  const [flujoNuevoPin, setFlujoNuevoPin] = useState(null); // 'primero' | 'cambio' | 'recuperacion' | null
  const [recuperandoPin, setRecuperandoPin] = useState(false);
  const inactivityTimer = useRef(null);
  const [perfil, setPerfil] = useState(DEFAULT_PERFIL);
  const [sueno, setSueno] = useState([]);
  const [calistenia, setCalistenia] = useState(DEFAULT_CALISTENIA);
  /* FIT F1 — la clave `fitness` de `app_data`, para lo que el módulo guarda de
     nuevo: ejercicios, planes, plantillas, sesiones y rangos. ⚠️ **`calistenia`
     NO se toca** — son las siete habilidades de siempre, y moverlas habría sido
     una migración a cambio de nada. */
  const [fitness, setFitness] = useState(DEFAULT_FITNESS);
  /* 🚨 Fitness 3/8 — LA GUARDIA DE VERSIÓN (ARQUITECTURA_TECNICA.md AT-08, G0).
     Si lo guardado es de una versión del formato más nueva que esta aplicación
     (`migrarFitness` → `futura`), esta copia **no guarda Fitness**: al cargar
     reconstruye cada sesión con los campos que conoce, y guardar encima borraría
     los que no conoce (H-02). Se queda en solo lectura y lo dice. Va una entrega
     ANTES de la que suba la versión, para que la aplicación que Josué tenga
     abierta ya sepa pararse ese día. */
  const [fitnessSoloLectura, setFitnessSoloLectura] = useState(false);
  const fitnessSoloLecturaRef = useRef(false);
  /* 🔎 Horarios · Fase 4, entrega A (`docs/19` §12.3) — la misma guardia para el
     horario: si `horarioTop.version` es más nueva que la que conoce esta copia (o
     no se puede leer), no se guarda ni un cambio del horario y la pantalla lo dice.
     `horarioCrudo` es lo que llegó de la cuenta TAL CUAL, sin normalizar: lo lee
     el diagnóstico de solo lectura, que tiene que ver lo que el normalizador
     todavía transforma (`docs/19` §0.2). Nunca se guarda. */
  const [horarioSoloLectura, setHorarioSoloLectura] = useState(null);
  const horarioSoloLecturaRef = useRef(false);
  const [horarioCrudo, setHorarioCrudo] = useState(null);
  /* 🛡 Horarios A-bis (§8) — el motivo de la entrega A va aparte (`horarioMotivoARef`) porque TIENE PRIORIDAD:
     el de solo lectura que leen los guardados (`horarioSoloLecturaRef`) es el de la A o, si no hay, el de la
     guardia (comprobando · no verificable · incidencia sin confirmar) y, desde la E1, el del conflicto de
     edición. La `base` de cada guardado sale de lo que el escritor protegido sabe que hay en la cuenta (la carga o
     su último guardado confirmado), nunca de lo que restaura Deshacer. Nada de esto se guarda en el aparato (C-84). */
  const horarioMotivoARef = useRef(false);
  const guardiaHorarioRef = useRef(null);
  const [guardiaHorario, setGuardiaHorario] = useState(null);
  /* 🛡 E1 — el escritor protegido de `horarioTop` (uno por sesión) y lo que enseña: estado, conflicto y copias.
     El del historial de versiones se crea solo si hace falta apartar un cambio (D2-bis). Nada en el aparato. */
  const escritorHorarioRef = useRef(null);
  const [escritorHorario, setEscritorHorario] = useState(null);
  /* 🕰 Paso 8 — el escritor del historial de versiones: uno por usuario y sesión, creado al abrir las versiones. Lo
     pendiente vive en él, en memoria (MS F16): nada de lo que intenta se guarda en el aparato. */
  const historialVersionesRef = useRef(null);
  /* 🛡 E1-R · R3 · H-12 — las asignaturas con una operación viva (pendiente, o retenida por un conflicto abierto): solo
     se bloquean los cambios de Estudios que las tocan. Se recalcula de lo que enseña el escritor; no se guarda. */
  const bloqueadasRef = useRef(new Map());
  /* Un aviso suelto de la aplicación (Deshacer bloqueado por un cambio de otro aparato, o un conflicto abierto
     desde fuera de Horarios). */
  const [avisoApp, setAvisoApp] = useState(null);
  const historyRef = useRef([]);
  /* La pantalla de ahora, para el aviso de un conflicto que se abre fuera de Horarios (la suscripción del escritor
     se crea al cargar y no ve el `tab` de cada pintado). */
  const tabRef = useRef(tab);
  tabRef.current = tab;
  /* 🛡 E1 (auditoría global) — los pasos de Deshacer cuyo horario es de ANTES de un cambio de otro aparato: los que
     había cuando la pantalla adoptó lo de la cuenta (al volver, «Ver lo que hay ahora», un automático que choca) y, al
     cargar, todos si lo último de la cuenta no lo escribió este aparato. Esos pasos no pueden reescribir el horario:
     lo harían encima de lo del otro aparato. Solo en memoria. */
  const pasosAntesDeAjenoRef = useRef(new WeakSet());
  const aplicarSoloLecturaHorario = () => {
    const g = guardiaHorarioRef.current;
    const w = escritorHorarioRef.current;
    /* El orden es el de prioridad: la guardia de versión de la A, la guardia de la A-bis y el conflicto (E1). */
    const motivo = horarioMotivoARef.current || (g ? g.motivoBloqueo() : null) || (w ? w.motivoBloqueo() : null) || false;
    horarioSoloLecturaRef.current = motivo;
    setHorarioSoloLectura(motivo || null);
  };
  const [cumpleanos, setCumpleanos] = useState(DEFAULT_CUMPLEANOS);
  const [futbol, setFutbol] = useState([]);
  const [economia, setEconomia] = useState(DEFAULT_ECONOMIA);
  const [salud, setSalud] = useState(DEFAULT_SALUD);
  const [saludFotos, setSaludFotos] = useState([]); // metadatos; el archivo en sí vive en Supabase Storage
  const [nutricion, setNutricion] = useState(DEFAULT_NUTRICION);
  const [estudios, setEstudios] = useState(DEFAULT_ESTUDIOS);
  const [negocio, setNegocio] = useState(DEFAULT_NEGOCIO);
  const [productividad, setProductividad] = useState(DEFAULT_PRODUCTIVIDAD);
  const [objetivos, setObjetivos] = useState(DEFAULT_OBJETIVOS);
  // Fase 1 del Calendario Universal — texto puro (sin archivos, sin PIN), mismo criterio que
  // Diario/Objetivos: clave de Supabase propia ('calendario'), pasa por snapshotAndSave/deshacer.
  const [calendario, setCalendario] = useState(DEFAULT_CALENDARIO);
  const [diario, setDiario] = useState(DEFAULT_DIARIO);
  const [biblioteca, setBiblioteca] = useState(DEFAULT_BIBLIOTECA);
  const [bibliotecaArchivos, setBibliotecaArchivos] = useState([]); // metadatos; el archivo vive en Supabase Storage
  const [relacion, setRelacion] = useState(DEFAULT_RELACION);
  const [fe, setFe] = useState(DEFAULT_FE);
  const [bienestar, setBienestar] = useState(DEFAULT_BIENESTAR);
  const [personalizacion, setPersonalizacion] = useState(DEFAULT_PERSONALIZACION);
  // Fase A4 — Notificaciones reales: clave propia en Supabase (no dentro de 'ajustes'), guardada
  // directa, sin pasar por snapshotAndSave/deshacer — es configuración, no un dato de un módulo.
  const [notificaciones, setNotificaciones] = useState(DEFAULT_NOTIFICACIONES);
  // Fase 2 del Sistema de Personalización Visual Extrema — historial del ColorPicker (recientes/
  // favoritos), clave propia en Supabase, mismo criterio que `notificaciones`.
  const [historialColor, setHistorialColor] = useState(DEFAULT_HISTORIAL_COLOR);
  // Fase 3 del Sistema de Personalización Visual Extrema — Constructor de temas: overrides de
  // Secundario/Terciario/Fondo/Superficie/Texto/Bordes/Estados, clave propia en Supabase.
  const [temaPersonalizado, setTemaPersonalizado] = useState(DEFAULT_TEMA_PERSONALIZADO);
  // Fase 4 del Sistema de Personalización Visual Extrema — temas completos guardados por Josué
  // (tema + accent + temaPersonalizado, foto lista para aplicar de un toque), clave propia en
  // Supabase, mismo criterio de guardado directo sin deshacer que historialColor/temaPersonalizado.
  const [temasGuardados, setTemasGuardados] = useState(DEFAULT_TEMAS_GUARDADOS);
  // Entrega 2 · ME Fase 3 — papelera global ("Eliminados recientemente").
  const [papelera, setPapelera] = useState(DEFAULT_PAPELERA);
  const [history, setHistory] = useState([]);
  const [showSearch, setShowSearch] = useState(false); // Fase 18 — buscador universal
  // Ampliación del Dashboard — Centro de Control: `dashboardFoco` es el único estado nuevo que
  // necesita el deep-linking (apartado 5/6 de la especificación: "cada tarjeta debe conocer cuál
  // es su destino", "siempre que sea técnicamente posible, una tarjeta debe poder llevar al
  // elemento exacto que representa"). No es un router paralelo (apartado 23 lo prohíbe
  // explícitamente) — reutiliza `setTab`, el mecanismo de navegación que ya existe desde la Fase
  // N1, y añade solo el elemento concreto a enfocar dentro de esa pestaña: `{ modulo, id/skill/
  // examenId/tareaId/accion... }`. Cada vista de destino consume su propio `foco` una única vez
  // (scroll + resaltado temporal, o abrir el formulario correspondiente) y llama a
  // `onFocoConsumido`, que lo limpia — así volver a esa pestaña más tarde por la navegación normal
  // no vuelve a saltar solo al mismo elemento.
  const [armario, setArmario] = useState(DEFAULT_ARMARIO);
  const [rachas, setRachas] = useState(ESTADO_INICIAL);
  // SO Fase 1 — las preferencias de sonido, en su propia clave de `app_data` como
  // `notificaciones`. NO dentro del paquete `ajustes`: ese se guarda entero en
  // cada escritura (regla 5), así que un `saveData` que se olvidara del audio lo
  // borraría. Y de fábrica está apagado, porque todavía no hay sonidos.
  const [audio, setAudio] = useState(DEFAULT_AUDIO);
  const [horarioTop, setHorarioTop] = useState(DEFAULT_HORARIO_TOP);
  /* EH Fase 1 — Estilo de Hombre en su propia clave de `app_data`. Ni una tabla
     nueva ni SQL que ejecutar, igual que los otros veintidós módulos, y aparte
     del paquete `ajustes` porque ese se guarda entero en cada escritura
     (regla 5): un `saveData` que se olvidara de esto lo borraría. */
  const [estiloHombre, setEstiloHombre] = useState(DEFAULT_ESTILO_HOMBRE);
  // RA Fase 3 — los logros y los hitos ya anunciados, en su propia clave. Van
  // aparte de `rachas` porque son cosas distintas (apartado 7: hito ≠ logro) y
  // porque un logro conseguido NO se revoca al corregir el historial (apartado 28).
  const [gamificacion, setGamificacion] = useState(GAMIFICACION_INICIAL);
  const [dashboardFoco, setDashboardFoco] = useState(null);
  /* Fase 2 · Chatbots — qué asistente está abierto y las conversaciones, una por módulo. 🚨 En memoria
     y nada más (P-07): ni `app_data` ni `localStorage`; se vacían al cambiar de usuario (H-01). */
  const [asistenteAbierto, setAsistenteAbierto] = useState(null);
  const [conversaciones, setConversaciones] = useState({});
  // BI Fase 4 · apartado 11 — de dónde vino Josué al abrir algo desde el buscador.

  useEffect(() => {
    getSession().then(setSession);
    const unsub = onAuthChange(setSession);
    return unsub;
  }, []);

  /* ⚠️ **EH F43, apartados 3 y 15** — *"cerrar sesión debe invalidar correctamente
     el acceso: no dejar datos privados accesibles desde una sesión anterior."*

     🚨 `loaded` se ponía a `true` una sola vez y **no volvía a bajar nunca**. Al
     cerrar sesión y entrar con otra cuenta, `if (!loaded)` ya no paraba nada, así
     que la aplicación se pintaba **con los datos del usuario anterior** hasta que
     Supabase contestaba. En un móvil compartido eso es ver lo de otro.

     ⚠️ Va por el **id del usuario**, no por el objeto `session`: Supabase lo
     renueva solo cada hora, y con `[session]` la pantalla de carga aparecería
     sola en mitad del día. */
  /* MS F16, apartados 44 y 45 — de qué usuario era la sesión de antes: si se va sin que nadie haya
     pedido salir, ha caducado, y la pantalla de entrar lo explica. */
  const usuarioAnterior = useRef(null);
  const [salida, setSalida] = useState(null);
  useEffect(() => {
    setLoaded(false);
    /* Fase 2 · Chatbots (H-01) — las conversaciones llevan cifras de la cuenta: fuera al cambiar de usuario. */
    setAsistenteAbierto(null);
    setConversaciones({});
    const id = session?.user?.id || null;
    if (!session) {
      /* 🛡 A-bis — la guardia del horario es de la sesión: se cierra y no avisa más. */
      if (guardiaHorarioRef.current) { guardiaHorarioRef.current.cerrar(); guardiaHorarioRef.current = null; }
      setGuardiaHorario(null);
      /* 🛡 E1 — y su escritor: lo que tuviera en memoria era de esta cuenta. */
      if (escritorHorarioRef.current) { escritorHorarioRef.current.cerrar(); escritorHorarioRef.current = null; }
      bloqueadasRef.current = new Map();
      setEscritorHorario(null);
      apuntarExterno('horarioTop', null);
      // Y de paso, fuera de memoria lo más privado.
      setEstiloHombre(DEFAULT_ESTILO_HOMBRE);
      setRelacion(DEFAULT_RELACION);
      setDiario(DEFAULT_DIARIO);
      /* MS F16 — y lo que no llegó a guardarse: lleva datos de esta cuenta y no puede reintentarse
         con la de nadie más. Se cuenta antes, para decirlo. */
      const r = resumenSincronizacion();
      const motivo = motivoDeSalida({ habia: !!usuarioAnterior.current, hay: false, pedida: consumirSalidaPedida() });
      setSalida(motivo ? { motivo, sinGuardar: r.pendientes.length } : null);
      empezarSesionDeDatos(null);
    } else {
      setSalida(null);
    }
    if (session !== undefined) usuarioAnterior.current = id;
  }, [session?.user?.id]);

  useEffect(() => {
    if (!session) return;
    let cancelled = false;
    (async () => {
      const uidUser = session.user.id;
      /* 🚨 MS F16 — la cuenta de lo que se carga y se guarda es de ESTE usuario. Al reintentar el
         arranque con el mismo, no se vacía (lo pendiente sigue siendo suyo). */
      if (usuarioDeLaSesion() !== uidUser) empezarSesionDeDatos(uidUser);
      const cargas = [
        loadData(uidUser, 'ajustes', { accent: ACCENTS[0].value, pin: null, apariencia: DEFAULT_APARIENCIA, seguridad: DEFAULT_SEGURIDAD }),
        loadData(uidUser, 'perfil', DEFAULT_PERFIL),
        loadData(uidUser, 'sueno', []),
        loadData(uidUser, 'calistenia', DEFAULT_CALISTENIA),
        loadData(uidUser, 'futbol', []),
        loadData(uidUser, 'economia', DEFAULT_ECONOMIA),
        loadData(uidUser, 'salud', DEFAULT_SALUD),
        loadData(uidUser, 'saludFotos', []),
        loadData(uidUser, 'nutricion', DEFAULT_NUTRICION),
        loadData(uidUser, 'estudios', DEFAULT_ESTUDIOS),
        loadData(uidUser, 'negocio', DEFAULT_NEGOCIO),
        loadData(uidUser, 'productividad', DEFAULT_PRODUCTIVIDAD),
        loadData(uidUser, 'objetivos', DEFAULT_OBJETIVOS),
        loadData(uidUser, 'calendario', DEFAULT_CALENDARIO),
        loadData(uidUser, 'diario', DEFAULT_DIARIO),
        loadData(uidUser, 'biblioteca', DEFAULT_BIBLIOTECA),
        loadData(uidUser, 'bibliotecaArchivos', []),
        loadData(uidUser, 'relacion', DEFAULT_RELACION),
        loadData(uidUser, 'fe', DEFAULT_FE),
        loadData(uidUser, 'bienestar', DEFAULT_BIENESTAR),
        loadData(uidUser, 'personalizacion', DEFAULT_PERSONALIZACION),
        loadData(uidUser, 'notificaciones', DEFAULT_NOTIFICACIONES),
        loadData(uidUser, 'historialColor', DEFAULT_HISTORIAL_COLOR),
        loadData(uidUser, 'temaPersonalizado', DEFAULT_TEMA_PERSONALIZADO),
        loadData(uidUser, 'temasGuardados', DEFAULT_TEMAS_GUARDADOS),
        loadData(uidUser, 'historial', []),
        loadData(uidUser, 'papelera', DEFAULT_PAPELERA),
        loadData(uidUser, 'armario', DEFAULT_ARMARIO),
        // RA Fase 2 — las rachas viven en `app_data`, la misma tabla por usuario que
        // todo lo demás. Sin tabla nueva y sin SQL que Josué tenga que ejecutar: las
        // políticas RLS de `app_data` ya garantizan el aislamiento del apartado 5.
        loadData(uidUser, 'rachas', ESTADO_INICIAL),
        loadData(uidUser, 'gamificacionRachas', GAMIFICACION_INICIAL),
        loadData(uidUser, 'audio', DEFAULT_AUDIO),
        loadData(uidUser, 'horarioTop', DEFAULT_HORARIO_TOP),
        loadData(uidUser, 'estiloHombre', DEFAULT_ESTILO_HOMBRE),
        loadData(uidUser, 'fitness', DEFAULT_FITNESS),
        loadData(uidUser, 'cumpleanos', DEFAULT_CUMPLEANOS),
      ];
      const [a, p, s, c, f, e, sal, sf, nut, est, neg, prod, obj, cal, dia, bib, bibArch, rel, feData, bien, pers, notif, hcol, tp, temGuard, h, pap, arm, rach, gam, aud, hor, eh, fit, cumple] = await Promise.all(cargas);
      if (cancelled) return;
      /* 🚨 MS F16, apartados 5 y 20 — si no se pudo cargar NADA, no se enseña una cuenta vacía que
         no es la suya: se dice, y se vuelve a intentar. Si solo falla una parte, la aplicación
         arranca, esa parte no se guarda (`sincronizacion.js`) y el indicador de arriba lo dice. */
      if (arranqueSinDatos(clavesSinCargar(), cargas.length)) { setArranque('sin_datos'); return; }
      setAccent(a.accent || ACCENTS[0].value);
      // Fase de Seguridad Centralizada — migración desde el sistema antiguo (apartado 11 de la
      // especificación, obligatorio y en este orden): (1) partimos de lo que ya hubiera en
      // `seguridad` (bloqueoAutomatico/biometría, sin tocar); (2) si existía un PIN en texto
      // plano (`a.pin`, Fase A5 y anteriores) y todavía no hay `pinHash`, se hashea una sola vez
      // — el texto plano se descarta en el guardado de abajo y no vuelve a escribirse nunca más;
      // (3) si `personalizacion.pinExtra` (Fase 19) tenía secciones protegidas y esta cuenta
      // todavía no pasó por esta migración, se vuelcan en `protectedAreas` (unión, 'relacion'
      // sigue aparte, siempre protegida, igual que antes); (4) 'fotos_privadas' se activa sola en
      // `protectedActions` la primera vez, porque HealthView ya protegía esa pestaña siempre, sin
      // opción, desde antes de esta fase — así nadie pierde protección que ya tenía. Las banderas
      // `migradoAreas`/`migradoAcciones` aseguran que esto pase una única vez: si más adelante
      // Josué desprotege algo a mano, un recargado no debe "resucitarlo" releyendo `pinExtra`.
      let seguridadCargada = { ...DEFAULT_SEGURIDAD, ...(a.seguridad || {}) };
      let migracionPendiente = false;
      if (!seguridadCargada.pinHash && a.pin) {
        const { pinHash, pinSalt } = await crearPinHash(a.pin);
        seguridadCargada = { ...seguridadCargada, pinHash, pinSalt };
        migracionPendiente = true;
      }
      if (!seguridadCargada.migradoAreas) {
        const pinExtraAntiguo = Array.isArray(pers?.pinExtra) ? pers.pinExtra : [];
        const areasIniciales = Array.from(new Set([...(seguridadCargada.protectedAreas || []), ...pinExtraAntiguo.filter((id) => id !== 'relacion')]));
        seguridadCargada = { ...seguridadCargada, protectedAreas: areasIniciales, migradoAreas: true };
        migracionPendiente = true;
      }
      if (!seguridadCargada.migradoAcciones) {
        seguridadCargada = {
          ...seguridadCargada,
          protectedActions: Array.from(new Set([...(seguridadCargada.protectedActions || []), 'fotos_privadas'])),
          migradoAcciones: true,
        };
        migracionPendiente = true;
      }
      setSeguridad(seguridadCargada);
      if (migracionPendiente) {
        // Persiste la migración y descarta el PIN en texto plano de una vez por todas (`pin:
        // null`) — de aquí en adelante `ajustes.pin` no vuelve a usarse en ningún guardado.
        saveData(uidUser, 'ajustes', {
          accent: a.accent || ACCENTS[0].value, pin: null,
          apariencia: { ...DEFAULT_APARIENCIA, ...(a.apariencia || {}) },
          seguridad: seguridadCargada,
        });
      }
      // Fase A3: merge con DEFAULT_APARIENCIA, mismo motivo que el merge de perfil de la Fase A2 —
      // un registro `ajustes` guardado antes de esta fase no tiene la clave `apariencia` todavía.
      //
      // FO Fase 1 — el merge de arriba es SUPERFICIAL, así que un `fondo` guardado por una versión
      // anterior sustituiría al valor por defecto entero y llegaría sin los campos nuevos. Por eso
      // pasa además por `normalizarFondo`, que repone lo que falte sin pisar lo que sí había y
      // acota los números al rango en que significan algo.
      setApariencia(conFondoNormalizado({ ...DEFAULT_APARIENCIA, ...(a.apariencia || {}) }));
      // Fase A2: merge con DEFAULT_PERFIL para que un perfil guardado antes de esta fase
      // (sin los campos nuevos: apellidos, sexo, deportesPracticados, idioma, unidades...)
      // no se quede con esos campos en `undefined` — mismo patrón que ya se usaba en
      // Calistenia (Fase 5) para no romper datos antiguos al añadir campos nuevos.
      // Y `normalizarPerfilFoto` encima del merge: el merge repone el campo `foto`
      // que falte, pero no mira si lo guardado se puede pintar. Una foto corrupta o
      // que se pasa del tope se descarta AL CARGAR, antes de que ninguna pantalla
      // intente dibujarla (EH F46: se normaliza lo crudo, no después).
      setPerfil(normalizarPerfilFoto({ ...DEFAULT_PERFIL, ...p }));
      setSueno(normalizarSueno(s));
      setCalistenia(c);
      setFutbol(f);
      /* ⚠️ Entrega 3 · F4 — `normalizarEconomiaHucha` rellena los DOS campos nuevos de
         la hucha (`objetivoHucha` y `aportaciones`). Sin esto, lo guardado antes de esta
         fase llega sin ellos y el siguiente guardado se los lleva (regla 5): es el fallo
         del normalizador que este proyecto lleva dieciocho veces cazando. */
      setEconomia(normalizarEconomiaHucha(e));
      setSalud(sal);
      /* 🚨 FIT F26 — `saludFotos` ESTRENA NORMALIZADOR, y hacía falta: se
         cargaba tal cual desde la Fase 3, así que los cinco campos que añade
         esa fase —`createdAt`, `tags`, `createdFromWorkoutId`, `visibility` y
         `actualizadaEn`— se los habría llevado el siguiente guardado (regla 5,
         el fallo del normalizador por enésima vez). ⚠️ Lo subido antes no
         pierde nada: conserva su id, su camino, su fecha y su nota. */
      setSaludFotos(normalizarFotosProgreso(sf));
      setNutricion(normalizarMisAlimentosDe(normalizarNutricionF4(normalizarNutricionObjetivos(normalizarNutricionDe(nut)))));
      /* 🚨 E3 F41 (ES F1) — LAS APPS DE ESTUDIOS SON LOS PROGRAMAS DE SIEMPRE. El
         normalizador les añade `icono`, `categoria`, `orden` y `oculto` y corre
         AQUÍ, al cargar y antes de que nada los lea (regla 5, EH F46): sin esto,
         el primer guardado se llevaría los cuatro campos. Devuelve el módulo
         ENTERO, así que asignaturas, exámenes y horas siguen intactos. */
      /* 🛡 R3 — la misma puerta que usa la operación protegida para comparar lo guardado con lo que se ve. */
      setEstudios(normalizarEstudiosCargados(est));
      setNegocio(neg);
      /* 🚨 E3 F26 (PR F4) — LA MIGRACIÓN DE LA FECHA DE LAS TAREAS. Se hace aquí,
         al cargar y ANTES de que nada las lea, porque las cuatro pantallas que
         enseñan una tarea con fecha —Hoy, la Agenda, el Calendario y la vista
         semanal— filtran por `t.fecha`, y la pantalla de Productividad guardaba
         `fechaLimite`. Es el mismo reparto que `migrarEstiloHombre` (EH F46):
         se migra lo crudo, no lo normalizado. */
      setProductividad(normalizarRutinasDe(normalizarMetasDe(normalizarTareasDe(prod))));
      /* 🚨 E3 F27 — los objetivos llegan con los campos de la PR F5 (`estado`,
         `prioridad`, `categoria`, `principal`, `fechaObjetivo`) y **conservan
         los cinco de siempre**, que leen otros veinticuatro archivos. */
      setObjetivos(normalizarObjetivosDe(obj));
      // Fase 1 del Calendario Universal: solo nos aseguramos de que `eventos` sea de verdad un
      // array (mismo criterio que `temasGuardados`), por si `calendario` no existe todavía en
      // Supabase para un usuario que ya tenía cuenta antes de esta fase.
      setCalendario({ ...DEFAULT_CALENDARIO, ...cal, eventos: Array.isArray(cal?.eventos) ? cal.eventos : [] });
      setDiario(dia);
      /* 🚨 E3 F16 (BL F1) — DECIMONOVENA vez del mismo fallo, y por eso ya no se
         escribe `setBiblioteca(bib)` a pelo: `loadData` NO fusiona con el valor
         por defecto (regla 5), así que la biblioteca de alguien que ya tenía
         cuenta llegaría **sin `libros`, sin `ideas` y sin `colecciones`**
         —`undefined`, no `[]`— y el lanzador reventaría al contarlas.
         `normalizarBiblioteca` deja `apuntes` y `enlaces` intactos: son datos de
         Josué desde la Fase 11 y esta fase no los toca. */
      setBiblioteca(normalizarBiblioteca(bib));
      setBibliotecaArchivos(bibArch);
      /* NAV F3 — ⚠️ **Esto era `setRelacion(rel)` a pelo**, y es el fallo del
         normalizador por vigésima vez en este proyecto: quien ya tiene cuenta
         no tiene `album` en lo guardado, así que se quedaba en `undefined` y la
         pantalla reventaría al recorrerlo. `normalizarRelacion` devuelve el
         objeto ENTERO —nombre, fechas y álbum—, porque `saveData` sobrescribe
         y perder una clave aquí la borraría en el siguiente guardado (regla 5). */
      setRelacion(normalizarRelacion(rel));
      setFe(feData);
      setBienestar(bien);
      // Ampliación del Dashboard — Centro de Control: `personalizacion` nunca se fusionaba con su
      // valor por defecto (a diferencia de notificaciones/historialColor/temaPersonalizado, que sí
      // lo hacen) — un registro guardado antes de esta fase se habría quedado con
      // `dashboardOcultos` en `undefined`. Corrección de compatibilidad hacia atrás hecha a la vez,
      // mismo criterio que el resto de fases: merge con el default, nunca sobrescribir sin más.
      setPersonalizacion({ ...DEFAULT_PERSONALIZACION, ...pers });
      // Fase A4: merge con DEFAULT_NOTIFICACIONES, mismo motivo que perfil/apariencia — un
      // registro guardado antes de esta fase (o inexistente) no debe dejar `categorias` a medias.
      setNotificaciones({ ...DEFAULT_NOTIFICACIONES, ...notif, categorias: { ...DEFAULT_NOTIFICACIONES.categorias, ...(notif.categorias || {}) } });
      // Fase 2 del Sistema de Personalización Visual Extrema: merge con DEFAULT_HISTORIAL_COLOR,
      // mismo motivo que notificaciones — un registro inexistente o guardado antes de esta fase
      // no debe dejar `recientes`/`favoritos` en `undefined`.
      setHistorialColor({ ...DEFAULT_HISTORIAL_COLOR, ...hcol });
      // Fase 3: merge con DEFAULT_TEMA_PERSONALIZADO, mismo motivo que notificaciones/historialColor
      // — un registro inexistente o guardado antes de esta fase no debe dejar `estados` a medias.
      setTemaPersonalizado({ ...DEFAULT_TEMA_PERSONALIZADO, ...tp, estados: { ...DEFAULT_TEMA_PERSONALIZADO.estados, ...(tp.estados || {}) } });
      // Fase 4: sin merge de objeto (es una lista, no un objeto de campos) — solo nos aseguramos
      // de que sea de verdad un array, por si `temasGuardados` no existe todavía en Supabase.
      setTemasGuardados(Array.isArray(temGuard) ? temGuard : DEFAULT_TEMAS_GUARDADOS);
      setHistory(h);
      historyRef.current = Array.isArray(h) ? h : [];
      // Entrega 2 · ME Fase 3 — la retención se aplica al abrir la app: lo que haya vencido se
      // borra definitivamente aquí, una sola vez, y solo se escribe si de verdad cambió algo.
      const papeleraCargada = purgarCaducados(normalizarPapeleraCargada(pap), new Date().toISOString());
      setPapelera(papeleraCargada);
      if (pap && papeleraCargada.elementos.length !== (pap.elementos || []).length) {
        saveData(uidUser, 'papelera', papeleraCargada);
      }
      // Entrega 2 · AR Fase 1 — fusión con el valor por defecto obligatoria (regla 5): `loadData`
      // no fusiona, así que sin esto un armario guardado antes de que existieran `outfits` y
      // `usos` llegaría con esos campos en `undefined` y las fases 2 y 3 reventarían al leerlos.
      setArmario({ ...DEFAULT_ARMARIO, ...(arm || {}) });
      // RA Fase 2 — `normalizarEstado` hace de fusión con el default (regla 5) y a la
      // vez de saneado: un estado restaurado de una copia vieja con contadores
      // pegados o cumplimientos huérfanos entra limpio.
      setRachas(normalizarEstado(rach));
      setGamificacion(normalizarGamificacion(gam));
      /* 🚨 Una cuenta que ya existía tiene el sonido guardado como apagado, de
         cuando no había ni un archivo. Cambiar el valor de fábrica no la toca:
         `loadData` devuelve lo guardado. Se enciende UNA vez y queda marcado —
         a partir de ahí manda lo que él decida. */
      const migracionSonido = migrarSonidoEncendido(aud);
      setAudio(migracionSonido.prefs);
      if (migracionSonido.migrada) saveData(uidUser, 'audio', migracionSonido.prefs);
      {
        const horarioNormal = normalizarHorarioTop(hor);
        setHorarioTop(horarioNormal);
      }
      /* 🛡 A-bis — la guardia del horario de esta sesión. Nace en E0 («Comprobando tu horario»): solo
         Horarios queda en solo lectura hasta que termine la comprobación, que empieza al terminar la carga. */
      let guardiaNueva = null;
      let entradaGuardia = null;
      {
        const guardiaHor = guardiaDeVersionHorario(hor);
        horarioMotivoARef.current = guardiaHor.soloLectura ? guardiaHor.motivo : false;
        if (guardiaHorarioRef.current) guardiaHorarioRef.current.cerrar();
        guardiaNueva = crearGuardiaDeHorario({ transporte: transporteDeGuardia, usuario: uidUser, versionApp: VERSION_APP });
        guardiaHorarioRef.current = guardiaNueva;
        const g = guardiaNueva;
        g.suscribir(() => {
          if (guardiaHorarioRef.current !== g) return;
          aplicarSoloLecturaHorario();
          setGuardiaHorario(g.vista());
        });
        entradaGuardia = { guardiaA: guardiaHor, cargaFallida: cargaFallida('horarioTop') };
        // El motivo (o `false`): lo leen los guardados y el error que devuelven. El de la A tiene prioridad.
        horarioSoloLecturaRef.current = guardiaHor.soloLectura ? guardiaHor.motivo : (g.motivoBloqueo() || false);
        setHorarioSoloLectura(horarioSoloLecturaRef.current || null);
        setGuardiaHorario(g.vista());
        setHorarioCrudo(hor);
        /* 🛡 E1 (TP-15 A) — el escritor protegido de esta sesión. Parte de LO QUE SE CARGÓ (lo que ve la pantalla):
           la base de cada guardado es la revisión de eso, nunca una lectura posterior que la pantalla no ha visto.
           `loadData` devuelve el mismo objeto por defecto cuando la fila no existe. */
        if (escritorHorarioRef.current) escritorHorarioRef.current.cerrar();
        bloqueadasRef.current = new Map();
        pasosAntesDeAjenoRef.current = new WeakSet();
        {
          const ultimoAparato = hor && typeof hor === 'object' && hor.testigo && typeof hor.testigo === 'object' ? hor.testigo.aparato : null;
          if (!ultimoAparato || ultimoAparato !== g.vista().aparato) for (const paso of historyRef.current) pasosAntesDeAjenoRef.current.add(paso);
        }
        /* 🛡 E1-R · R3 — el escritor de operaciones protegidas: cada guardado del horario es una operación que el
           servidor (`protegido_aplicar`) guarda entera o no guarda; un cambio tuyo que choca lo aparta el SERVIDOR en
           la misma transacción (ya no hace falta el historial de versiones para eso). Espera a los guardados de
           `estudios` y `papelera` que este aparato ya mandó (`cola`) y, al aplicarse, se lleva a los que quedan. */
        const w = crearEscritorDeOperaciones({
          transporte: transporteProtegido, usuario: uidUser, guardia: g,
          /* R4 — la puerta de carga del horario: el cambio por elementos de cada operación se calcula con ella. */
          normalizarHorario: normalizarHorarioTop,
          aparato: g.vista().aparato || null, versionApp: VERSION_APP,
          inicial: { valor: hor, existe: hor !== DEFAULT_HORARIO_TOP && !cargaFallida('horarioTop') },
          cola: { reservar: (claves) => reservarClavesParaOperacion(claves), aplicarAPendientes: llevarOperacionAPendientes },
          /* Lo de la cuenta pasa a la pantalla (un guardado automático que se recalcula, la recarga al volver, o
             «Ver lo que hay ahora»). Con la guardia de versión de la A: si llega una versión que esta copia no
             entiende, se queda en solo lectura en vez de normalizarla y guardarla encima. */
          alAdoptar: (valor) => {
            if (escritorHorarioRef.current !== w) return;
            for (const paso of historyRef.current) pasosAntesDeAjenoRef.current.add(paso);
            const gv = guardiaDeVersionHorario(valor);
            if (gv.soloLectura) horarioMotivoARef.current = gv.motivo;
            setHorarioTop(normalizarHorarioTop(valor));
            aplicarSoloLecturaHorario();
          },
          /* Una operación con Estudios o la papelera, ya guardada: sus cambios pasan a la pantalla (hasta ahora no se
             veían: H-12 B) y su paso de Deshacer, con los cambios que SE APLICARON, entra en la pila. */
          alAplicar: (op, { contexto } = {}) => {
            if (escritorHorarioRef.current !== w) return;
            for (const c of op.claves || []) {
              const llevar = (prev) => aplicarCambios(prev, c.cambios, c.clave, { sinCondiciones: true }).nuevo;
              /* Por su puerta de carga: lo que vuelve con Deshacer es lo guardado tal cual (como al cargar). */
              if (c.clave === 'estudios') setEstudios((prev) => normalizarEstudiosCargados(llevar(prev)));
              if (c.clave === 'papelera') setPapelera((prev) => normalizarPapeleraCargada(llevar(prev)));
            }
            if (contexto && contexto.paso) {
              const paso = { ...contexto.paso, operacion: { ...contexto.paso.operacion, claves: (op.claves || []).map((c) => ({ clave: c.clave, cambios: c.cambios })) } };
              const pilaDeshacer = historyRef.current;
              const nextHist = [...pilaDeshacer, paso].slice(-10);
              historyRef.current = nextHist;
              setHistory(nextHist);
              saveData(uidUser, 'historial', nextHist);
            }
          },
        });
        escritorHorarioRef.current = w;
        let habiaConflicto = false;
        w.suscribir(() => {
          if (escritorHorarioRef.current !== w) return;
          const v = w.vista();
          /* D2 — «informa claramente del conflicto»: si se abre fuera de Horarios (borrar una asignatura desde
             Estudios, Deshacer sin conexión desde Ajustes), se dice allí mismo; el aviso con sus dos salidas está en
             Horarios, que se queda en solo lectura hasta que elija. */
          if (v.conflicto && !habiaConflicto && tabRef.current !== 'horario') setAvisoApp('conflicto_horario');
          habiaConflicto = !!v.conflicto;
          bloqueadasRef.current = bloqueosDeEstudios(v.asuntos);
          setEscritorHorario(v);
          apuntarExterno('horarioTop', { pendiente: v.estado === 'pendiente', guardando: v.guardando, motivo: v.motivo, reintentar: () => w.reintentar() });
          aplicarSoloLecturaHorario();
        });
        setEscritorHorario(w.vista());
        /* 🛡 C-1 — ¿tiene la cuenta la protección de los cambios del horario? Se pregunta ya (una lectura), no al
           primer guardado: sin ella, Horarios entra en solo lectura con su aviso desde el principio (lo pinta la
           suscripción de arriba). */
        w.comprobarProtocolo();
      }
      /* ⚠️ **EH F46** — la migración va **sobre lo que devuelve `loadData`**, no
         sobre lo normalizado: el normalizador ya habría tapado lo que hay que
         arreglar (la lección de la F41 y la F45, por cuarta vez). Y solo se
         guarda **si de verdad ha cambiado algo**, con la copia por delante
         (apartado 5) — mismo criterio que la migración de Seguridad de arriba.

         Si falla, `migrarEstiloHombre` devuelve la copia intacta y su error:
         nunca a medias (apartado 16). */
      const migracionEH = migrarEstiloHombre(eh);
      setEstiloHombre(normalizarEstiloHombre(migracionEH.estado));
      if (migracionEH.migrada && !migracionEH.error) {
        saveData(uidUser, 'estiloHombre', normalizarEstiloHombre(migracionEH.estado));
      }
      /* FIT F1 — regla 5: `loadData` no fusiona con el valor por defecto, así que
         lo guardado antes de esta fase entra por su normalizador, que devuelve el
         objeto entero con todas sus claves. */
      /* 🚨 FIT F41 — la misma puerta, con dos pasos alrededor. **Antes**, la
         versión: se migra lo CRUDO, con copia y sin tocarlo si algo falla o si
         viene de una versión más nueva (apartados 26-28, 57). **Después**, lo
         que la puerta no entendió —una sesión sin id, un objetivo sin
         ejercicio, dos copias distintas de la misma sesión— **se aparta** en
         `fitness.cuarentena` con su original, en vez de perderse en el
         siguiente guardado (apartados 28, 32, 35 y 36). No se pinta en ninguna
         parte y no se guarda solo: viaja con el siguiente guardado de verdad. */
      let migracionFit = migrarFitness(fit);
      if (migracionFit.error) console.warn('[Fitness]', migracionFit.error);
      /* 🔓 Fitness 4/8 — la M1 (versión 1 → 2) con su copia de seguridad ANTES del
         primer guardado en la versión 2 (ARQUITECTURA_TECNICA.md §14.5): el objeto
         de la versión 1, tal y como llegó, en `fitness_respaldo_v1` (misma tabla y
         mismas políticas, sin SQL nuevo), y solo si esa clave no existe: nunca se
         pisa una copia anterior. Si la copia no se puede guardar, NO se migra: se
         sigue con lo de antes y se reintenta en la próxima carga. */
      let migradaConCopia = false;
      if (migracionFit.migrada && migracionFit.desde === 1 && !migracionFit.futura) {
        const respaldo = await loadData(uidUser, CLAVE_RESPALDO_V1, null);
        let copiaOk = !!respaldo;
        if (!respaldo) {
          const r = await saveData(uidUser, CLAVE_RESPALDO_V1, fit);
          copiaOk = !!(r && r.ok);
        }
        if (cancelled) return;
        if (copiaOk) migradaConCopia = true;
        else {
          console.warn('[Fitness] No se ha podido guardar la copia de seguridad: la migración se aplaza a la próxima carga.');
          migracionFit = { ...migracionFit, fitness: fit, migrada: false };
        }
      }
      /* 🔓 Fitness 5/8 — la M2 (versión 2 → 3) no toca ninguna sesión, así que no
         necesita copia: se guarda ya, para que la versión 3 esté puesta antes de
         escribir unas medias repeticiones (una aplicación de la Fase 4 deja de
         guardar en cuanto la ve). */
      if (migracionFit.migrada && migracionFit.desde >= 2 && !migracionFit.futura) migradaConCopia = true;
      fitnessSoloLecturaRef.current = !!migracionFit.futura;
      setFitnessSoloLectura(!!migracionFit.futura);
      const cargaFit = apartarLoQueNoCarga(migracionFit.fitness, normalizarFitnessConSesiones(migracionFit.fitness));
      if (cargaFit.nuevos.length && import.meta.env?.DEV) {
        console.warn(`[Fitness] ${cargaFit.nuevos.length} registro(s) apartados en la cuarentena al cargar.`);
      }
      /* 🔓 Fitness 4/8 — una cuenta nueva nace en la versión 2 sin migrar: su
         cumplimiento empieza hoy (`conEntradaEnVigor`). */
      const fitnessCargado = migracionFit.futura ? cargaFit.fitness : conEntradaEnVigor(cargaFit.fitness, todayISO());
      setFitness(fitnessCargado);
      /* Y lo migrado se guarda ya (con la copia hecha): así la fecha de entrada en
         vigor queda fijada el día de la migración y no se mueve en cada carga. */
      if (migradaConCopia) saveData(uidUser, 'fitness', fitnessCargado);
      /* 🎂 Regla 5: `loadData` no fusiona. Lo que no se entiende se aparta (no se pierde al guardar). */
      setCumpleanos(normalizarCumpleanos(cumple));
      setLoaded(true);
      /* 🛡 A-bis (§6) — la comprobación: primero todas las filas de la guardia y después la lectura propia de
         `horarioTop`. No se espera: solo Horarios depende de ella. */
      if (guardiaNueva && guardiaHorarioRef.current === guardiaNueva) guardiaNueva.comprobar(entradaGuardia);
      /* SO — los datos ya estan en pantalla. Es el unico momento del ciclo en que
         'sincronizado' significa algo: antes de esto no hay nada que sincronizar,
         y despues los guardados son de uno en uno. */
      emitir('SYNC_COMPLETED', {});

      /* SO — y si alguna racha viva se queda sin cumplir a estas horas, se avisa.
         Al abrir la aplicacion y no cada segundo: un aviso repetido deja de ser
         un aviso. El cooldown de 3 s del propio evento hace el resto. */
      const enPeligro = panelRachas(proyectarRachasDeEntrenamiento(normalizarEstado(rach), diasDeActividadDeEntrenamiento(fitnessCargado, { hoy: todayISO() }))).rachas
        .filter((r) => enRiesgo(r.estado, new Date().getHours()));
      if (enPeligro.length) emitir('STREAK_AT_RISK', { cuantas: enPeligro.length });
    })();
    return () => { cancelled = true; };
  }, [session, intentoCarga]);

  // Fase A3: tema realmente aplicado (resuelve "automático" contra el sistema operativo) y
  // aplicado de forma síncrona aquí mismo, antes de generar el JSX de esta misma pasada de
  // render — así los componentes hijos (renderizados justo después, en el mismo render) ya
  // leen los colores correctos de `COLORS`, sin esperar a un efecto ni a un re-render extra.
  // Se calcula y aplica ANTES de los `return` condicionales de más abajo para que la pantalla
  // de carga y la de login también respeten el tema, y para no romper el orden de los Hooks
  // (los `useEffect` de aquí abajo tienen que ejecutarse siempre, nunca solo a veces).
  const temaResuelto = apariencia.tema === 'automatico' ? (temaSistemaOscuro ? 'oscuro' : 'claro') : apariencia.tema;
  // Fase 1 del Sistema de Personalización Visual Extrema: `aplicarTema` ahora recibe también el
  // acento activo, para calcular los roles derivados (ver tokens.js/colorEngine.js). De paso se
  // corrige una inconsistencia que llevaba desde la Fase A7 (Accesibilidad): `altoContraste` no
  // se estaba pasando nunca a `aplicarTema`, así que el interruptor de alto contraste guardaba
  // la preferencia pero no llegaba a aplicarse — con esta línea sí tiene efecto real.
  // Fase 3: cuarto parámetro, `temaPersonalizado` — overrides de Secundario/Terciario/Fondo/
  // Superficie/Texto/Bordes/Estados (ver tokens.js). `null`/vacío en cada campo = automático.
  aplicarTema(temaResuelto, apariencia.altoContraste, accent, temaPersonalizado);

  // FO Fase 1 — el fondo se resuelve AQUÍ, en el mismo sitio y el mismo momento que el tema, y
  // justo DESPUÉS de `aplicarTema`: los fondos incluidos se pintan con los tokens ya resueltos,
  // así que tienen que leer `COLORS` con el tema y el acento de este render, no los del anterior.
  //
  // Es el "componente centralizado" del apartado 11: una sola resolución para toda la app, y
  // ninguna pantalla gestiona su propio fondo. Va antes de los `return` condicionales por la
  // regla 4 del proyecto (ya se produjo aquí el error "Rendered more hooks than during the
  // previous render"), aunque esto no sea un Hook: mantener junto todo lo que decide la
  // apariencia evita que la pantalla de carga y la de login queden fuera del sistema.
  //
  // FO Fase 2 — la URL firmada de la fotografía. Mientras se está firmando es null, y
  // `resolverFondo` ya sabe qué hacer con eso: baja al fondo incluido en vez de dejar un
  // hueco (apartado 6). Eso además da la transición suave que pide el apartado 16 — nunca
  // se ve la pantalla sin fondo mientras carga la imagen.
  const fondoResuelto = resolverFondo(apariencia.fondo, { urlFoto: urlFotoFondo });
  const estiloFondo = estilosDeFondo(fondoResuelto, COLORS);
  // FO Fase 3 — tres capas, en este orden: la foto, la luz (oscurecer/aclarar) y el
  // overlay de color. Ninguna se mezcla con otra: "oscurecer la foto" no debe
  // oscurecer el overlay, y el overlay no debe desenfocarse con la foto.
  const estiloLuz = estilosDeLuminosidad(fondoResuelto);
  const estiloVelo = estilosDeVelo(fondoResuelto, COLORS);

  // Firma la foto de fondo cuando cambia la ruta, y solo entonces. La URL dura una hora,
  // igual que las de Salud y Armario. `cancelado` evita escribir el resultado de una firma
  // que ya no interesa si Josué cambia de foto mientras la anterior seguía en vuelo — sin
  // eso, la respuesta lenta de la foto vieja pisaría a la nueva.
  const rutaFotoFondo = apariencia.fondo?.foto?.path || '';
  useEffect(() => {
    if (!rutaFotoFondo) { setUrlFotoFondo(null); return undefined; }
    // FO Fase 11 — si ya hay una firma válida en caché se usa SIN esperar: así al
    // volver a Ajustes el fondo aparece al instante en vez de parpadear mientras se
    // pide otra firma para la misma foto. Las firmas duran una hora.
    const yaFirmada = urlEnCache(rutaFotoFondo);
    if (yaFirmada) { setUrlFotoFondo(yaFirmada); return undefined; }
    let cancelado = false;
    firmarFotoFondo(rutaFotoFondo).then((url) => { if (!cancelado) setUrlFotoFondo(url); });
    return () => { cancelado = true; };
  }, [rutaFotoFondo]);

  /* SO Fase 1 — el motor de audio. Se arranca una vez y se suelta al desmontar:
     el enganche del primer gesto (iOS) dejaría oyentes pegados al documento si
     nadie los quitara. Aquí NO se crea el contexto de audio: eso espera al primer
     toque, que es lo que exige Safari, y por eso el motor es el único que lo toca.
     (La regla invariante 10 falla si esta palabra aparece fuera de él, aunque sea
     en un comentario: así no se puede colar por descuido.) */
  useEffect(() => {
    const soltar = iniciarAudio({ prefs: audio });
    const desconectar = conectarAlBus();
    /* SO — los toques de la interfaz. Un oyente para toda la aplicacion, dentro
       del motor: meter un reproducir() en cada onClick habria sido justo lo que
       la cabecera de SO F1 prohibe, y garantiza que el boton numero veintiuno se
       quede mudo sin que nadie se entere. */
    const soltarToques = conectarLosToques();
    const soltarRed = vigilarLaConexion();
    return () => { soltar?.(); desconectar?.(); soltarToques?.(); soltarRed?.(); detenerAudio(); };
    // Solo al montar: cambiar el volumen no puede reiniciar el motor ni volver a
    // pedir permiso. Las preferencias entran por el efecto de abajo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { actualizarAudio(audio); }, [audio]);

  /* 🛡 Horarios A-bis (§5) — al volver la conexión, la guardia reintenta lo que no se confirmó (con sus mismos
     identificadores) o vuelve a comprobar si no pudo. Desde memoria: no hay nada pendiente en el aparato. */
  useEffect(() => {
    if (typeof window === 'undefined' || !window.addEventListener) return undefined;
    /* 🛡 E1 (TP-15 C) — y el horario: al recuperar la conexión, lo pendiente sale con su condición y, si no hay
       nada tuyo pendiente, se vuelve a leer la cuenta. Lo mismo al volver a primer plano. */
    const releerHorario = () => { const w = escritorHorarioRef.current; if (w) w.releer(); };
    const alVolver = () => { const g = guardiaHorarioRef.current; if (g) g.reintentar(); releerHorario(); };
    const alMostrarse = () => { if (typeof document !== 'undefined' && document.visibilityState === 'visible') releerHorario(); };
    window.addEventListener('online', alVolver);
    if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('visibilitychange', alMostrarse);
    return () => {
      window.removeEventListener('online', alVolver);
      if (typeof document !== 'undefined' && document.removeEventListener) document.removeEventListener('visibilitychange', alMostrarse);
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e) => setTemaSistemaOscuro(e.matches);
    if (mq.addEventListener) mq.addEventListener('change', handler); else mq.addListener(handler);
    return () => { if (mq.removeEventListener) mq.removeEventListener('change', handler); else mq.removeListener(handler); };
  }, []);

  useEffect(() => {
    const tam = TAMANOS_TEXTO.find((t) => t.value === apariencia.tamanoTexto) || TAMANOS_TEXTO[1];
    document.documentElement.style.fontSize = `${tam.px}px`;
    document.documentElement.dataset.radio = apariencia.radioBorde;
    document.documentElement.dataset.densidad = apariencia.densidad;
    /* MS F1 — el modo de movimiento y la velocidad, en un solo punto: el CSS los lee de aquí
       (`html[data-motion]`, `html[data-velocidad]`) y el motor también (`contextoDelDocumento`).
       `data-motion` ya lleva dentro el interruptor de «Reducir movimiento»; el del sistema operativo
       lo aplica el propio CSS con su `@media`.
       🧹 MS F20 — y SOLO ellos: `data-animaciones` repetía `data-motion='off'` y `data-reducir-movimiento`
       no lo leía nadie desde la F1. */
    document.documentElement.dataset.motion = atributoMotion(apariencia);
    document.documentElement.dataset.velocidad = velocidadMotion(apariencia.velocidadMovimiento).id;
    avisarCambioDeMotion();
  }, [apariencia.tamanoTexto, apariencia.radioBorde, apariencia.densidad, apariencia.animaciones, apariencia.reducirMovimiento, apariencia.velocidadMovimiento]);

  /* MS F9 — el acento y el color de error, también en el documento. Las variables del tema viven en el
     contenedor de la aplicación (más abajo), y las hojas, las ventanas y los avisos son portales sobre el
     `body`: fuera de él. Sin esto, el anillo de foco de la F3 y el borde de un campo enfocado (F9) caían
     en su color de respaldo justo dentro de una hoja, que es donde más se escribe. */
  useEffect(() => {
    document.documentElement.style.setProperty('--accent', accent);
    document.documentElement.style.setProperty('--color-negativo', COLORS.negative);
  }, [accent, COLORS.negative]);

  // Fase A5 — Bloqueo automático (apartado 146): sin PIN no hay nada que auto-bloquear; con
  // "nunca" (por defecto) tampoco se arma ningún temporizador. Reinicia el temporizador con
  // cualquier interacción — mismo criterio que un móvil real. Fase de Seguridad Centralizada:
  // ahora se arma con `seguridad.pinHash` (nunca hubo PIN en claro que consultar) — mismo criterio
  // exacto que antes, ni un comportamiento nuevo, solo la fuente de verdad correcta (apartado 7:
  // "si ya existe bloqueo automático, intégralo, no dupliques sistemas").
  useEffect(() => {
    const opcion = OPCIONES_BLOQUEO_AUTOMATICO.find((o) => o.value === seguridad.bloqueoAutomatico);
    if (!seguridad.pinHash || !opcion || opcion.ms === null) return;
    const reiniciar = () => {
      if (inactivityTimer.current) clearTimeout(inactivityTimer.current);
      inactivityTimer.current = setTimeout(() => setBloqueado(true), opcion.ms);
    };
    const eventos = ['mousedown', 'keydown', 'touchstart', 'scroll'];
    eventos.forEach((ev) => window.addEventListener(ev, reiniciar));
    reiniciar();
    return () => {
      eventos.forEach((ev) => window.removeEventListener(ev, reiniciar));
      if (inactivityTimer.current) clearTimeout(inactivityTimer.current);
    };
  }, [seguridad.pinHash, seguridad.bloqueoAutomatico]);

  // "Inmediatamente" además bloquea en cuanto la pestaña/app pasa a segundo plano, no solo tras
  // el margen corto de inactividad de arriba — más fiel al apartado 146 ("Inmediatamente").
  useEffect(() => {
    if (!seguridad.pinHash || seguridad.bloqueoAutomatico !== 'inmediato') return;
    const onVisibility = () => { if (document.hidden) setBloqueado(true); };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [seguridad.pinHash, seguridad.bloqueoAutomatico]);

  // Fase de Seguridad Centralizada (apartado 7 — integrar con el bloqueo existente, no duplicar):
  // en cuanto el bloqueo automático de arriba salta, se limpian también todas las sesiones
  // temporales de sección/función (apartado 6) — volver a entrar en cualquier zona protegida tras
  // un bloqueo pide el PIN de nuevo, sin excepción.
  useEffect(() => {
    if (bloqueado) setDesbloqueosPin({});
  }, [bloqueado]);

  // Recuperación de PIN — escucha el evento 'PASSWORD_RECOVERY' que Supabase dispara al abrir,
  // desde este dispositivo, el enlace del correo de recuperación (ver sendPasswordReset más abajo
  // y RecuperarPinModal). Solo entonces se deja crear un PIN nuevo: la identidad ya quedó
  // verificada por el propio mecanismo de Supabase, no por haber escrito un correo cualquiera.
  useEffect(() => {
    const unsub = onAuthEvent((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        setRecuperandoPin(false);
        setFlujoNuevoPin('recuperacion');
      }
    });
    return unsub;
  }, []);

  /* =========================================================================
     ⚠️ REGLA 4 — TODOS LOS HOOKS, ANTES DE LOS `return` CONDICIONALES
     =========================================================================
     Estos cinco hooks estaban MÁS ABAJO, después de los tres `return` de aquí
     debajo. El efecto: en el primer render `session` es `undefined`, se salía
     por `<LoadingScreen />` y esos hooks NO se ejecutaban; en cuanto llegaba la
     sesión, React encontraba cinco hooks más que la vez anterior y lanzaba
     **"Rendered more hooks than during the previous render"**, que TUMBA LA
     APLICACIÓN ENTERA.

     Es literalmente la regla 4 del proyecto —*"en App.jsx, todos los useEffect
     van ANTES de los return condicionales"*—, que ya se había roto una vez y
     volvió a romperse. Lo encontró abrir la aplicación en un navegador de
     verdad: ni el build ni las pruebas de renderizado podían verlo, porque
     `App.jsx` no se renderizaba en ninguna prueba.

     Las funciones auxiliares que los usan (`irAResultado`, `recordarBusqueda`,
     `focoPara`…) siguen abajo: no son hooks y da igual dónde estén. */

  /* 🔓 NAVO F1 — AQUÍ HABÍA UN EFECTO QUE YA NO HACE FALTA, Y ES BUENA SEÑAL.
     La BI F4 guardaba un rastro —`vueltaBusqueda`— para que al volver de un resultado del buscador
     no te dejara en el hub del área, y necesitaba este efecto para borrarlo en cuanto navegaras a
     otra parte, porque un rastro suelto caduca mal. Con la pila eso **no hay que programarlo**: el
     origen no es un dato aparte que pueda quedarse viejo, es la propia posición anterior del
     recorrido. Se va el estado, se va el efecto y se va la forma de que se desincronicen. */

  // BI Fase 2 — el índice del buscador se construye a partir de MORE_NAV, así que un
  // módulo que una fase futura añada ahí aparece solo (apartado 17). Se recalcula cuando
  // cambia lo que Josué ha apagado: lo desactivado no debe poder encontrarse (D2-07).
  const indiceBusqueda = useMemo(
    () => construirIndice(MORE_NAV, { modulosDesactivados: personalizacion.ocultos }),
    [personalizacion.ocultos],
  );

  // BI Fase 3 · apartado 16 — accesos recientes del buscador. Se guardan los IDS de las
  // funciones abiertas, nunca el texto que escribió; y en `localStorage`, no en
  // `app_data`, porque el apartado lo pide y porque no merece sincronizarse.
  const [recientesBusqueda, setRecientesBusqueda] = useState(() => {
    try {
      const guardado = JSON.parse(localStorage.getItem('josstyle:busquedas-recientes') || '[]');
      return Array.isArray(guardado) ? guardado.slice(0, MAX_RECIENTES_BUSQUEDA) : [];
    } catch { return []; }
  });

  // Se resuelven contra el índice ACTUAL, así que un reciente cuyo módulo se haya
  // desactivado después desaparece solo, sin necesidad de limpiar nada.
  const entradasRecientes = useMemo(
    () => recientesBusqueda.map((id) => indiceBusqueda.find((e) => e.id === id)).filter(Boolean),
    [recientesBusqueda, indiceBusqueda],
  );

  // RA Fase 4 · apartado 31 — el resumen de Rachas recorre historiales día a día, así que
  // esto va memoizado. El resto son sumas baratas sobre datos que ya están en memoria.
  /* 🐛 Fase 1C — el día de hoy, que cambia a medianoche y al volver a la aplicación. Los
     resúmenes iban memorizados solo por los datos: con la app abierta de un día para otro, la
     tarjeta seguía diciendo «Último entrenamiento hoy» hasta que cambiara algo. Es el mismo
     hook que ya usa la jarra de agua (P2): un solo aviso a la medianoche siguiente y una
     comprobación al volver, sin intervalos. */
  const diaDeHoy = useHoyISO();
  /* 🔓 Fitness 8/8 — las rachas que se LEEN: las de entrenamiento con el criterio de
     Fitness (una sola fuente: `diasDeActividadDeEntrenamiento`). Es una vista y nunca
     se guarda; crear, marcar, deshacer y eliminar siguen escribiendo sobre `rachas`. */
  const rachasVistas = useMemo(
    () => proyectarRachasDeEntrenamiento(rachas, diasDeActividadDeEntrenamiento(fitness, { hoy: diaDeHoy })),
    [rachas, fitness, diaDeHoy],
  );
  /* v3.161.3 — abrir el asistente de un módulo con una primera pregunta ya hecha («Analizar mi sueño»): se
     contesta con SUS datos, igual que si la hubiera escrito en la hoja, y la conversación sigue desde ahí.
     No es una función de IA: es el mismo núcleo determinista (DA-09). */
  const abrirAsistenteCon = (modulo, texto) => {
    const asistente = asistenteDeModulo(modulo);
    if (!asistente) return;
    const usuario = session?.user?.id || null;
    setConversaciones((x) => ({
      ...x,
      [asistente.id]: conversarCon(asistente, x[asistente.id], texto, {
        usuario, hoy: diaDeHoy, sinCargar: clavesSinCargar(), ajenos: DOMINIOS_AJENOS,
        datos: datosParaAsistente(asistente, { sueno, fitness, nutricion, estudios, productividad, objetivos }),
      }),
    }));
    setAsistenteAbierto(modulo);
  };
  const resumenesTodos = useMemo(() => Object.fromEntries(
    MORE_NAV.map((m) => [m.id, calcularResumenModulo(m.id, { sueno, calistenia, futbol, fitness, economia, salud, nutricion, estudios, negocio, productividad, objetivos, calendario, diario, biblioteca, bibliotecaArchivos, relacion, fe, bienestar, rachas: rachasVistas, horarioTop }, diaDeHoy)])
  ), [sueno, calistenia, futbol, fitness, economia, salud, nutricion, estudios, negocio, productividad, objetivos, calendario, diario, biblioteca, bibliotecaArchivos, relacion, fe, bienestar, rachasVistas, horarioTop, diaDeHoy]);

  // FIT F16 — el peso corporal que usan los rangos de Fitness. Vive en Salud (sus medidas), no
  // en Fitness: duplicarlo daría dos pesos distintos, y el de los rangos sería el viejo. Se manda
  // el ÚLTIMO por fecha —no el último apuntado—, que es el criterio que ya usa prediccionPeso().
  // Sin ninguna medida con peso va `null`, y la F15 mide entonces en carga absoluta: no se
  // inventa un peso "medio" para poder dar un número.
  const perfilFitness = useMemo(() => {
    const conPeso = (salud.medidas || []).filter((m) => m && m.peso).sort((a, b) => (a.fecha < b.fecha ? -1 : 1));
    const ultima = conPeso[conPeso.length - 1];
    return ultima ? { peso: Number(ultima.peso) } : null;
  }, [salud.medidas]);

  /* MS F10, apartado 6 — las fuentes se piden MIENTRAS se cargan los datos y la
     aplicación no se pinta hasta que están (o hasta un tope). Si no, la pantalla de
     carga no tiene texto, nadie las pide, y el primer Hoy cambia de ancho al llegar
     Manrope. Es un hook: va antes de los `return` (regla 4). */
  const fuentesListas = useFuentesListas();

  /* 🛡 E1-R · R4 — el servicio de Cambios apartados: lo que la pantalla puede pedir al servidor. Estable por usuario (si
     cambiara en cada pintado, la lista se volvería a leer sin parar); recuperar llama a la función de ESTE pintado por
     su referencia. Eliminar es SIEMPRE una acción suya: nadie más llama a `copiaEliminar` desde aquí. Es un hook: va
     antes de los `return` (regla 4). */
  const recuperarCopiaRef = useRef(null);
  /* ⚠️ `uidUser` se declara DESPUÉS de los `return` (con la sesión ya comprobada): aquí, la de la sesión. */
  const idUsuarioCambiosApartados = session && session.user ? session.user.id : null;
  const servicioCambiosApartados = useMemo(() => (idUsuarioCambiosApartados ? {
    get aparato() { const g = guardiaHorarioRef.current; return g ? g.vista().aparato : null; },
    listar: () => transporteProtegido.copias(),
    espacio: () => transporteProtegido.espacio(),
    copia: (id) => transporteProtegido.copia(id),
    actual: () => transporteProtegido.leer(CLAVES_RECUPERACION),
    marcarVista: (id) => transporteProtegido.copiaVista(id),
    eliminar: (id) => transporteProtegido.copiaEliminar(id),
    /* 🛟 R5 (H-23) — lo que una versión anterior intentó guardar y no se aplicó, sin ver: se avisa sin abrir la pantalla. */
    nuevasDeVersionAntigua: () => transporteProtegido.copiasNuevasDeVersionAntigua(),
    recuperar: (fila, vistaPrevia) => (recuperarCopiaRef.current ? recuperarCopiaRef.current(fila, vistaPrevia) : Promise.resolve({ ok: false, motivo: 'errorAccion' })),
  } : null), [idUsuarioCambiosApartados]);

  if (session === undefined) return <LoadingScreen />;
  if (!session) return <Auth salida={salida} />;
  if (arranque === 'sin_datos') return <ErrorDeArranque onReintentar={reintentarArranque} accent={accent} />;
  if (!loaded || !fuentesListas) return <LoadingScreen />;

  const uidUser = session.user.id;
  /* 🕰 Paso 8 — el escritor del historial (el mismo objeto mientras sea el mismo usuario). */
  const historialDeVersiones = () => {
    const h = historialVersionesRef.current;
    if (h && h.usuario === uidUser) return h.escritor;
    const escritor = crearEscritorDeVersiones({ transporte: transporteDeVersiones, usuario: uidUser });
    historialVersionesRef.current = { usuario: uidUser, escritor };
    return escritor;
  };

  // Fase A3/A5: `saveData` sobrescribe el valor entero de la clave 'ajustes' (upsert, no fusiona)
  // — las funciones deben mandar siempre el paquete completo (accent + apariencia + seguridad) o
  // se perderían entre sí. `pin: null` se manda siempre a partir de ahora — el campo en claro
  // queda descartado para siempre desde la migración de carga, más arriba.
  const updateAccent = async (color) => { setAccent(color); await saveData(uidUser, 'ajustes', { accent: color, pin: null, apariencia, seguridad }); };
  const updateApariencia = async (next) => { setApariencia(next); await saveData(uidUser, 'ajustes', { accent, pin: null, apariencia: next, seguridad }); };
  const updateSeguridad = async (next) => { setSeguridad(next); await saveData(uidUser, 'ajustes', { accent, pin: null, apariencia, seguridad: next }); };
  const updatePerfil = async (next) => { setPerfil(next); await saveData(uidUser, 'perfil', next); };

  /* FIT F3 — la PRIMERA escritura de la clave `fitness`. La F1 la creó y solo
     la leía, porque no había todavía nada que guardar; el constructor es lo
     primero que escribe ahí.
     ⚠️ Se manda el objeto ENTERO, como en todo el proyecto: `saveData`
     sobrescribe, no fusiona, así que guardar solo `planes` se llevaría por
     delante los ejercicios propios, las plantillas, las sesiones y los rangos
     (regla 5). */
  /* 🔓 FIT F37, apartados 18, 25 y 28 — devuelve lo que dice `saveData`
     (`{ ok, error }`, EH F52) en vez de tragárselo: sin esto, Fitness no
     puede saber si un entrenamiento ha llegado a la cuenta de Josué. */
  /* 🚨 Fitness 3/8 (G0) — con datos de una versión más nueva no se guarda ni se
     cambia nada en pantalla: lo que se ve es lo que hay en la cuenta. */
  const NO_GUARDA_FITNESS = { ok: false, bloqueado: true, error: { code: 'version_futura', message: 'Tus datos de Fitness son de una versión más nueva de la aplicación.' } };
  /* 🔎 Horarios · Fase 4, entrega A — lo que devuelve un guardado del horario bloqueado
     por la guardia de versión. Se bloquea la llamada ENTERA: si un cambio toca el
     horario y otro módulo a la vez (borrar una asignatura limpia sus clases), guardar
     solo la mitad dejaría los dos almacenes contándose cosas distintas. */
  const NO_GUARDA_HORARIO = () => ({
    ok: false, bloqueado: true,
    error: { code: horarioSoloLecturaRef.current || 'solo_lectura', message: 'Tu horario está en solo lectura en esta aplicación: no se ha guardado nada.' },
  });
  /* 🛡 B-1 (2026-11-30) — LA RED DE N-1. Todo lo que escribe `horarioTop` desde una pantalla pasa por `snapshotAndSave`
     o por `guardarOperacionProtegida`, y los dos lo comprueban aquí ANTES de tocar nada: si el horario propuesto mete
     una coincidencia nueva o alarga una (`comprobarCambio`, la misma regla que al activar), no se escribe NADA de esa
     llamada (tampoco las otras claves del mismo paso: guardar media operación dejaría los módulos contándose cosas
     distintas). Horario ya lo comprueba antes y lo dice donde se pidió; esto es lo que impide que otra pantalla, un
     parámetro o un camino nuevo se lo salte. No pasan por aquí, y no se comprueban: Deshacer (devuelve un estado que ya
     existió, paso a paso) y lo que llega de la cuenta (lo ha escrito otro aparato). */
  const NO_GUARDA_COINCIDE = (c) => ({
    ok: false, bloqueado: true, coincidencia: c,
    error: { code: 'coincide', message: c ? c.mensaje : TEXTOS_CAMBIO.sin_comprobar },
  });
  const rechazoDeN1 = (antes, despues) => {
    const c = comprobarCambio(antes || {}, despues, { hoy: todayISO(), asignaturas: estudios.asignaturas || [] });
    return c && c.puedeGuardar ? null : NO_GUARDA_COINCIDE(c);
  };

  /* 🛡 E1-R · R3 · H-12 — lo que devuelve un cambio de Estudios bloqueado, y su aviso (con «Ir a Horario» si lo
     retiene un conflicto). */
  const NO_GUARDA_ESTUDIOS = { ok: false, bloqueado: true, error: { code: 'estudios_bloqueado', message: 'Esa asignatura tiene un cambio que todavía no ha llegado a tu cuenta.' } };
  const avisarBloqueoDeEstudios = (id) => {
    const b = bloqueadasRef.current.get(id);
    setAvisoApp(b && b.motivo === 'conflicto' ? 'estudios_bloqueado_conflicto' : 'estudios_bloqueado_pendiente');
  };

  /* 🛡 Horarios E1 — lo que se guarda de `horarioTop` lo prepara el escritor protegido AL SALIR (la `version`, el
     testigo de la A-bis y la condición sobre la revisión confirmada): `escritorHorario.js`. */
  const guardarHorario = (nuevo, { automatico = false } = {}) => {
    const w = escritorHorarioRef.current;
    if (!w) return Promise.resolve({ ok: false, error: { code: 'sin_escritor', message: 'El horario todavía no se puede guardar.' } });
    return w.guardar(nuevo, { automatico });
  };

  const guardarFitness = async (next) => {
    if (fitnessSoloLecturaRef.current) return NO_GUARDA_FITNESS;
    setFitness(next);
    return saveData(uidUser, 'fitness', next);
  };

  // ---------- Ampliación del Dashboard — Centro de Control ----------
  // Única función de navegación con deep-link de toda la app (apartado 5: "utiliza la
  // arquitectura existente... no quiero un sistema de routing paralelo") — por dentro es
  // `setTab`, ni más ni menos; `foco` es opcional y solo lo usan los módulos que ya saben
  // interpretarlo (ver cada vista). Sin segundo argumento se comporta exactamente igual que
  // pulsar la pestaña correspondiente en la barra inferior.
  const navegarDesdeHoy = (modulo, foco) => {
    setDashboardFoco(foco ? { modulo, ...foco } : null);
    setTab(modulo);
  };
  const consumirFoco = () => setDashboardFoco(null);

  // BI Fase 4 · apartado 11 — el rastro de "vuelve a donde estabas" solo vale para el
  // módulo al que llevó el buscador. En cuanto Josué navega a cualquier otro sitio se
  // borra, para que no reaparezca días después si vuelve a ese módulo por la barra de
  // abajo. Un único efecto cubre TODAS las formas de navegar; ponerlo en cada botón
  // habría dejado fuera la que se añada mañana.

  // ---------- Entrega 2 · BI Fase 2 — buscador de funciones ----------
  // El índice se construye a partir de MORE_NAV, así que un módulo que una fase futura añada
  // ahí aparece solo en el buscador (apartado 17). Se recalcula cuando cambia la lista de
  // módulos desactivados: lo que Josué ha apagado no debe poder encontrarse (decisión D2-07 —
  // Inicio, Buscador y Módulos son un solo sistema, no tres).
  // Apartado 12: pulsar un resultado abre el sitio exacto, no la lista de Ajustes para que lo
  // busque él. Reutiliza el mismo `navegarDesdeHoy` del deep-link del Dashboard — ni un sistema
  // de navegación nuevo (apartado 16 y regla 10).
  //
  // BI Fase 3 · apartado 11 — tres tipos de destino, un solo camino: una pantalla no lleva foco,
  // un ajuste lleva su categoría, y una acción lleva el foco que abre el formulario. El `foco` de
  // las acciones sale del propio índice, que copia el de las acciones rápidas del Dashboard.
  const irAResultado = (entrada) => {
    if (!entrada) return;
    const foco = entrada.foco || (entrada.ajuste ? { categoria: entrada.ajuste } : undefined);
    /* BI Fase 4 · apartado 11 — "al volver, regresar al punto lógico anterior". Sin eso, buscar
       "colores" desde Inicio y pulsar atrás dejaba a Josué en el hub de "Más", que no es de donde
       venía.
       🔓 NAVO F1 — y eso **ya no necesita nada especial aquí**: abrir un resultado es abrir algo
       desde donde estás, exactamente igual que tocar una tarjeta, así que la pila lo recuerda sola.
       Lo que había —un rastro guardado a mano solo para este camino— era media solución. */
    navegarDesdeHoy(entrada.tab, foco);
  };

  // BI Fase 3 · apartado 16 — accesos recientes del buscador.
  //
  // Se guardan los IDS de las funciones abiertas, nunca el texto que Josué escribió: un
  // historial de búsquedas podría acabar guardando una pregunta personal ("por qué me
  // encuentro mal"), y eso no tiene por qué quedarse en ninguna parte.
  //
  // Y viven en `localStorage`, NO en `app_data`: el apartado lo pide explícitamente
  // ("guardarlo localmente si corresponde, no enviarlo innecesariamente al servidor"), y
  // además no es un dato de Josué que merezca sincronizarse entre dispositivos ni entrar
  // en la copia de seguridad. Si el navegador lo borra, no se pierde nada que importe.
  const guardarRecientes = (ids) => {
    setRecientesBusqueda(ids);
    try { localStorage.setItem('josstyle:busquedas-recientes', JSON.stringify(ids)); } catch { /* modo privado */ }
  };
  const recordarBusqueda = (entrada) => {
    if (!entrada) return;
    guardarRecientes([entrada.id, ...recientesBusqueda.filter((x) => x !== entrada.id)].slice(0, MAX_RECIENTES_BUSQUEDA));
  };
  // Se resuelven contra el índice ACTUAL, así que un reciente cuyo módulo se haya
  // desactivado después desaparece solo, sin necesidad de limpiar nada.
  // Cada vista de destino solo necesita saber si el foco pendiente es "el suyo" — así ninguna
  // vista tiene que conocer la forma de `dashboardFoco` de las demás.
  const focoPara = (modulo) => (dashboardFoco && dashboardFoco.modulo === modulo ? dashboardFoco : null);

  // ---------- Fase de Seguridad Centralizada ----------
  // Único sistema de autenticación que controla todas las zonas protegidas (apartado 8/9 de la
  // especificación) — todo lo demás (PinGate por sección, HealthView por acción, Personalización,
  // Seguridad) llama a estas mismas funciones, nunca reimplementa su propia comprobación.

  // "Pide el PIN actual antes de..." — el único punto por el que pasan las tres acciones críticas
  // del apartado 3: cambiar el PIN, desactivarlo, o quitar protección a una sección/función. Si
  // todavía no hay PIN configurado no hay nada que verificar — `onExito` se llama directo (p. ej.
  // proteger una sección por primera vez nunca necesita el PIN, solo quitarle protección).
  const pedirVerificacionPin = (motivo, onExito) => {
    if (!seguridad.pinHash) { onExito(); return; }
    setVerificacion({ motivo, onSuccess: () => { setVerificacion(null); onExito(); } });
  };

  // Crea el hash+salt nuevos (src/lib/pin.js) y los guarda — nunca el PIN en claro. Se llama tras
  // el paso de verificación (cambio) o directamente (primera vez / recuperación por correo).
  const cambiarPin = async (nuevoPin) => {
    const { pinHash, pinSalt } = await crearPinHash(nuevoPin);
    const next = { ...seguridad, pinHash, pinSalt };
    setSeguridad(next);
    await saveData(uidUser, 'ajustes', { accent, pin: null, apariencia, seguridad: next });
    setFlujoNuevoPin(null);
  };

  // Apartado 145 (ya existente): el PIN es el respaldo obligatorio de la biometría, así que
  // desactivar el PIN desactiva también la biometría en el mismo guardado. Al no quedar PIN,
  // tampoco tiene sentido mantener zonas/funciones "protegidas" sin nada que las proteja — se
  // limpian también `protectedAreas`/`protectedActions` (apartado 4: sin esto, la app se quedaría
  // con secciones marcadas como protegidas mostrando el aviso de "crea un PIN" para siempre).
  const desactivarPin = async () => {
    const next = { ...seguridad, pinHash: null, pinSalt: null, protectedAreas: [], protectedActions: [], biometriaActiva: false, biometriaCredencialId: null };
    setSeguridad(next);
    setDesbloqueosPin({});
    await saveData(uidUser, 'ajustes', { accent, pin: null, apariencia, seguridad: next });
  };

  const iniciarCreacionPin = () => setFlujoNuevoPin('primero');
  const iniciarCambioPin = () => pedirVerificacionPin('Confirma tu PIN actual para cambiarlo.', () => setFlujoNuevoPin('cambio'));
  const iniciarDesactivarPin = () => pedirVerificacionPin('Confirma tu PIN para desactivarlo. Se perderá la protección de todas las secciones y funciones.', desactivarPin);

  // Apartado 1/2/3/9 — añadir protección nunca pide PIN (subir la seguridad no es una acción de
  // riesgo); quitarla siempre pasa por `pedirVerificacionPin`, "especialmente cuando la
  // modificación reduzca la protección". Estas dos funciones son el único sitio que toca
  // `protectedAreas`/`protectedActions` — tanto la nueva sección de Seguridad como el toggle ya
  // existente en Personalización llaman aquí (ver App.jsx más abajo y SettingsView.jsx).
  const toggleAreaProtegida = (id) => {
    const protegidaAhora = seguridad.protectedAreas.includes(id);
    if (protegidaAhora) {
      pedirVerificacionPin(`Vas a quitar la protección PIN de "${(AREAS_PROTEGIBLES.find((a) => a.id === id) || {}).label || id}".`, () => {
        updateSeguridad({ ...seguridad, protectedAreas: seguridad.protectedAreas.filter((x) => x !== id) });
      });
    } else {
      updateSeguridad({ ...seguridad, protectedAreas: [...seguridad.protectedAreas, id] });
    }
  };
  const toggleAccionProtegida = (id) => {
    const protegidaAhora = seguridad.protectedActions.includes(id);
    if (protegidaAhora) {
      pedirVerificacionPin(`Vas a quitar la protección PIN de "${(ACCIONES_PROTEGIBLES.find((a) => a.id === id) || {}).label || id}".`, () => {
        updateSeguridad({ ...seguridad, protectedActions: seguridad.protectedActions.filter((x) => x !== id) });
      });
    } else {
      updateSeguridad({ ...seguridad, protectedActions: [...seguridad.protectedActions, id] });
    }
  };

  // Sesión temporal de desbloqueo (apartado 6): tras acertar el PIN una vez, la sección/función
  // queda desbloqueada `seguridad.sessionTimeoutMin` minutos, en memoria — nunca en Supabase, para
  // que cerrar/reabrir la app la vuelva a pedir sola (apartado 7/8 de las comprobaciones). Con
  // sessionTimeoutMin=0 ("pedir siempre") no se registra nada: el PinGate se queda desbloqueado
  // mientras la pantalla siga montada (no re-pregunta a media visita) pero vuelve a pedirlo la
  // siguiente vez que se entre en la sección.
  const registrarDesbloqueo = (key) => {
    const minutos = seguridad.sessionTimeoutMin ?? 5;
    if (minutos <= 0) return;
    setDesbloqueosPin((prev) => ({ ...prev, [key]: Date.now() + minutos * 60000 }));
  };
  const estaDesbloqueado = (key) => !!desbloqueosPin[key] && desbloqueosPin[key] > Date.now();

  /* 🚨 FIT F26 (C-35) — LA MISMA PUERTA PARA LAS DOS PANTALLAS. Las fotos de
     progreso las protege `fotos_privadas` desde la fase de Seguridad
     Centralizada, y el diario visual de Fitness es **la misma lista**: si la
     protección está puesta y la sesión no está desbloqueada, allí tampoco se
     gestionan. Escribir aquí un segundo criterio habría dejado dos decisiones
     de seguridad que el día que una cambie dirían cosas distintas. */
  const fotosDesbloqueadas = !seguridad.protectedActions.includes('fotos_privadas')
    || estaDesbloqueado('accion:fotos_privadas');

  // Recuperación de PIN (apartado añadido a la especificación) — nunca se pide ni se guarda la
  // contraseña del correo: `sendPasswordReset` usa el flujo propio de Supabase, y solo tras el
  // evento 'PASSWORD_RECOVERY' (ver el useEffect de arriba) se deja crear un PIN nuevo.
  const enviarRecuperacionPin = (email) => sendPasswordReset(email, window.location.origin);
  const guardarPinTrasFlujo = async (nuevoPin) => {
    await cambiarPin(nuevoPin);
    // Tras cambiar el PIN (creación, cambio normal o recuperación) no tiene sentido dejar la app
    // bloqueada pidiendo el PIN que se acaba de teclear un segundo antes.
    setBloqueado(false);
  };

  // Fase 2 del Sistema de Personalización Visual Extrema — historial del ColorPicker (recientes/
  // favoritos). Guardado directo, sin snapshotAndSave/deshacer, mismo criterio que notificaciones/
  // personalizacion: es una preferencia de la app, no un dato de módulo con sentido de "deshacer".
  const registrarColorReciente = (hexColor) => {
    setHistorialColor((prev) => {
      const siguiente = { ...prev, recientes: [hexColor, ...prev.recientes.filter((c) => c !== hexColor)].slice(0, MAX_COLORES_RECIENTES) };
      saveData(uidUser, 'historialColor', siguiente);
      return siguiente;
    });
  };
  const toggleFavoritoColor = (hexColor) => {
    setHistorialColor((prev) => {
      const yaEsta = prev.favoritos.includes(hexColor);
      const favoritosSiguientes = yaEsta
        ? prev.favoritos.filter((c) => c !== hexColor)
        : [hexColor, ...prev.favoritos].slice(0, MAX_COLORES_FAVORITOS);
      const siguiente = { ...prev, favoritos: favoritosSiguientes };
      saveData(uidUser, 'historialColor', siguiente);
      return siguiente;
    });
  };
  // Fase 3 — Constructor de temas. `setTemaPersonalizado` sirve también de vista previa (llamado
  // desde el ColorPicker anidado en cada fila del constructor, sin escribir en Supabase todavía);
  // `updateTemaPersonalizado` es el guardado real, mismo patrón preview/commit que el acento.
  const updateTemaPersonalizado = async (next) => { setTemaPersonalizado(next); await saveData(uidUser, 'temaPersonalizado', next); };

  // Fase 4 del Sistema de Personalización Visual Extrema — Presets + gestión de temas.
  //
  // `aplicarConjuntoTema` es la única función que cambia tema+accent+temaPersonalizado A LA VEZ
  // (al tocar un preset o un tema guardado). Construye el payload de 'ajustes' con el accent y el
  // tema NUEVOS explícitos en vez de encadenar `updateAccent`+`updateApariencia` (que existen para
  // cambios sueltos, cada una desde su propia tarjeta): cada una guarda el paquete 'ajustes'
  // completo leyendo el resto de campos del closure de React, y dos llamadas seguidas en la misma
  // función no ven todavía el `setState` de la anterior (React no re-renderiza a mitad de una
  // función) — la segunda pisaría a la primera con un valor desactualizado. Construyendo el
  // payload a mano con los valores nuevos explícitos, ese problema no puede pasar.
  const aplicarConjuntoTema = async ({ tema: temaNombre, accent: accentHex, temaPersonalizado: tp }) => {
    const tpFinal = tp || DEFAULT_TEMA_PERSONALIZADO;
    const aparienciaSiguiente = { ...apariencia, tema: temaNombre };
    setAccent(accentHex);
    setApariencia(aparienciaSiguiente);
    setTemaPersonalizado(tpFinal);
    await saveData(uidUser, 'ajustes', { accent: accentHex, pin: null, apariencia: aparienciaSiguiente, seguridad });
    await saveData(uidUser, 'temaPersonalizado', tpFinal);
  };

  // Aplica la paleta predefinida marcada `esOficial` (el azul metálico original de la app) —
  // sirve como "Restablecer al tema oficial" desde la gestión de temas.
  const restablecerTemaOficial = () => {
    const oficial = PALETAS_PREDEFINIDAS.find((p) => p.esOficial) || PALETAS_PREDEFINIDAS[0];
    aplicarConjuntoTema(oficial);
  };

  // ---------- FO Fase 8 — presets de apariencia ----------
  // Se reutiliza `temasGuardados` (fase V4) tal cual: misma clave de Supabase, mismo
  // estado, mismo límite. Lo único que cambia es QUÉ se guarda dentro — ahora también
  // el fondo (apartado 2). Crear un segundo almacén de presets al lado habría dejado
  // dos listas de apariencias guardadas en Ajustes, que es exactamente lo que la regla
  // de "no duplicar sistemas" evita.
  const guardarPreset = (preset) => {
    if (!preset || temasGuardados.length >= MAX_TEMAS_GUARDADOS) return;
    const siguiente = [...temasGuardados, preset];
    setTemasGuardados(siguiente);
    saveData(uidUser, 'temasGuardados', siguiente);
  };
  const cambiarPresets = (lista) => {
    setTemasGuardados(lista);
    saveData(uidUser, 'temasGuardados', lista);
  };
  // FO Fase 12 — borrar una apariencia guardada va por la papelera, no se pierde.
  // Antes se filtraba la lista directamente y desaparecía para siempre: una
  // apariencia que costó configurar es exactamente lo que la filosofía del apartado
  // 1 quiere proteger ("nada importante debería desaparecer accidentalmente").
  const eliminarPreset = (id) => eliminarConPapelera('temasGuardados', null, id);
  // Aplicar toca CUATRO cosas a la vez: tema, acento, colores y fondo.
  //
  // Y por eso NO se encadenan `updateAccent` + `updateTemaPersonalizado` +
  // `updateApariencia`: es exactamente el fallo que documenta `aplicarConjuntoTema`
  // justo aquí arriba. Cada una guarda el paquete 'ajustes' entero leyendo el resto
  // de campos del closure, y dos llamadas seguidas en la misma función no ven el
  // `setState` de la anterior (React no re-renderiza a mitad de una función), así
  // que la segunda pisaría a la primera con un valor viejo. Al aplicar un preset se
  // habrían perdido el fondo o el tema sin dar ningún error.
  //
  // Se construye el payload a mano con los valores nuevos explícitos, igual que
  // hace `aplicarConjuntoTema`.
  const aplicarPresetCompleto = async (cambios) => {
    if (!cambios) return;
    const accentFinal = cambios.accent || accent;
    const aparienciaSiguiente = { ...apariencia, tema: cambios.tema, fondo: cambios.fondo };
    setAccent(accentFinal);
    setApariencia(aparienciaSiguiente);
    setTemaPersonalizado(cambios.temaPersonalizado);
    await saveData(uidUser, 'ajustes', { accent: accentFinal, pin: null, apariencia: aparienciaSiguiente, seguridad });
    await saveData(uidUser, 'temaPersonalizado', cambios.temaPersonalizado);
  };

  const guardarTemaComoNuevo = (nombre) => {
    if (temasGuardados.length >= MAX_TEMAS_GUARDADOS) return false;
    const nuevo = {
      id: uid(), nombre: nombre.trim() || 'Tema sin nombre',
      tema: apariencia.tema === 'automatico' ? temaResuelto : apariencia.tema,
      accent, temaPersonalizado, creadoEn: new Date().toISOString(),
    };
    const siguiente = [...temasGuardados, nuevo];
    setTemasGuardados(siguiente);
    saveData(uidUser, 'temasGuardados', siguiente);
    return true;
  };

  const renombrarTemaGuardado = (id, nombre) => {
    const siguiente = temasGuardados.map((t) => (t.id === id ? { ...t, nombre: nombre.trim() || t.nombre } : t));
    setTemasGuardados(siguiente);
    saveData(uidUser, 'temasGuardados', siguiente);
  };

  const duplicarTemaGuardado = (id) => {
    if (temasGuardados.length >= MAX_TEMAS_GUARDADOS) return false;
    const original = temasGuardados.find((t) => t.id === id);
    if (!original) return false;
    const copia = { ...original, id: uid(), nombre: `${original.nombre} (copia)`, creadoEn: new Date().toISOString() };
    const siguiente = [...temasGuardados, copia];
    setTemasGuardados(siguiente);
    saveData(uidUser, 'temasGuardados', siguiente);
    return true;
  };

  /* 🧯 F-3 (auditoría de E1-P) — Gestión de temas borraba la apariencia PARA SIEMPRE, mientras «Apariencias guardadas»
     (la misma lista) la manda a Eliminados recientemente. Dos borrados que se contradicen: ahora los dos van por la
     papelera, de donde se recupera, y se puede deshacer. */
  const eliminarTemaGuardado = (id) => eliminarConPapelera('temasGuardados', null, id);

  // El archivo ya viene validado (hex válidos, campos esperados) por quien llama — ver
  // GestionTemas.jsx. Un tema importado se añade a la lista, nunca se aplica solo: Josué decide
  // si lo activa después de verlo, mismo criterio que "Importar apariencia" (Fase A3), que pide
  // confirmación explícita antes de aplicar nada.
  const importarTemaGuardado = (temaImportado) => {
    if (temasGuardados.length >= MAX_TEMAS_GUARDADOS) return false;
    const nuevo = { ...temaImportado, id: uid(), creadoEn: new Date().toISOString() };
    const siguiente = [...temasGuardados, nuevo];
    setTemasGuardados(siguiente);
    saveData(uidUser, 'temasGuardados', siguiente);
    return true;
  };

  // Fase A6 — Privacidad (apartado 195: "Eliminación de datos específicos", categorías concretas
  // sin afectar al resto). Perfil queda fuera de este mapa a propósito — ya tiene su propio
  // "Restablecer perfil" en la categoría Perfil desde la Fase A2, no se duplica aquí. Los tres
  // módulos con archivos en Supabase Storage (saludFotos, calisteniaVideos, bibliotecaArchivos)
  // también quedan fuera a propósito: borrar solo el registro dejaría los archivos huérfanos en
  // Storage — habría que borrar cada archivo uno a uno primero, fuera de alcance de esta fase.
  const RESET_MODULOS = {
    sueno: { label: 'Sueño', default: [], setter: setSueno },
    calistenia: { label: 'Calistenia (habilidades)', default: DEFAULT_CALISTENIA, setter: setCalistenia },
    /* FIT F1 — lo que Fitness guarda de nuevo se puede borrar como todo lo demás.
       Va aparte de `calistenia` a propósito: son dos listas distintas del mismo
       módulo, y borrar los planes no puede llevarse las habilidades. */
    fitness: { label: 'Fitness (planes, sesiones y rangos)', default: DEFAULT_FITNESS, setter: setFitness },
    futbol: { label: 'Fútbol', default: [], setter: setFutbol },
    economia: { label: 'Economía', default: DEFAULT_ECONOMIA, setter: setEconomia },
    salud: { label: 'Salud (medidas e historial médico)', default: DEFAULT_SALUD, setter: setSalud },
    nutricion: { label: 'Nutrición', default: DEFAULT_NUTRICION, setter: setNutricion },
    estudios: { label: 'Estudios', default: DEFAULT_ESTUDIOS, setter: setEstudios },
    negocio: { label: 'Negocio', default: DEFAULT_NEGOCIO, setter: setNegocio },
    productividad: { label: 'Productividad', default: DEFAULT_PRODUCTIVIDAD, setter: setProductividad },
    objetivos: { label: 'Objetivos', default: DEFAULT_OBJETIVOS, setter: setObjetivos },
    calendario: { label: 'Calendario', default: DEFAULT_CALENDARIO, setter: setCalendario },
    diario: { label: 'Diario', default: DEFAULT_DIARIO, setter: setDiario },
    biblioteca: { label: 'Biblioteca (notas, guardados, libros, ideas y colecciones)', default: DEFAULT_BIBLIOTECA, setter: setBiblioteca },
    relacion: { label: 'Relación', default: DEFAULT_RELACION, setter: setRelacion },
    fe: { label: 'Fe', default: DEFAULT_FE, setter: setFe },
    bienestar: { label: 'Bienestar digital', default: DEFAULT_BIENESTAR, setter: setBienestar },
    cumpleanos: { label: 'Cumpleaños', default: DEFAULT_CUMPLEANOS, setter: setCumpleanos },
  };
  const borrarDatosModulo = async (id) => {
    const cfg = RESET_MODULOS[id];
    if (!cfg) return;
    /* 🛡 R3 · H-12 — restablecer Estudios lo reescribe entero: no mientras se guarda una operación de una asignatura. */
    if (id === 'estudios' && bloqueadasRef.current.size) { setAvisoApp('restablecer_bloqueado'); return; }
    cfg.setter(cfg.default);
    await saveData(uidUser, id, cfg.default);
  };

  // Fase 19 — Personalización total: igual que `ajustes` (accent/pin), es configuración de cómo
  // se ve/organiza la app, no "datos" — se guarda directo, sin pasar por snapshotAndSave/deshacer.
  const updatePersonalizacion = (next) => { setPersonalizacion(next); saveData(uidUser, 'personalizacion', next); };
  // Fase A4 — Notificaciones reales: mismo criterio que personalización (configuración, no un
  // dato de módulo), clave propia en Supabase, sin pasar por snapshotAndSave/deshacer.
  const updateNotificaciones = (next) => { setNotificaciones(next); saveData(uidUser, 'notificaciones', next); };
  const moverModuloNav = (id, dir) => {
    const orden = personalizacion.orden.length ? personalizacion.orden : moreNavPersonalizables.map((m) => m.id);
    const idx = orden.indexOf(id);
    const nuevoIdx = idx + dir;
    if (idx === -1 || nuevoIdx < 0 || nuevoIdx >= orden.length) return;
    const next = [...orden];
    [next[idx], next[nuevoIdx]] = [next[nuevoIdx], next[idx]];
    updatePersonalizacion({ ...personalizacion, orden: next });
  };
  const toggleOcultoModulo = (id) => {
    const ocultos = personalizacion.ocultos.includes(id)
      ? personalizacion.ocultos.filter((x) => x !== id)
      : [...personalizacion.ocultos, id];
    updatePersonalizacion({ ...personalizacion, ocultos });
    if (tab === id && !personalizacion.ocultos.includes(id)) irAPestana('hoy'); // se acaba de ocultar la pestaña activa
  };
  // Entrega 2 · ME Fase 2 — "Mi pantalla de inicio". `dashboardOcultos` responde a una pregunta
  // distinta de `ocultos`: "sí uso este apartado, pero no quiero verlo nada más abrir la app"
  // (la especificación es explícita: "Módulo activado ≠ necesariamente visible en Dashboard").
  const toggleDashboardModulo = (id) => {
    const actual = personalizacion.dashboardOcultos || [];
    const dashboardOcultos = actual.includes(id) ? actual.filter((x) => x !== id) : [...actual, id];
    updatePersonalizacion({ ...personalizacion, dashboardOcultos });
  };

  // Entrega 2 · ME Fase 2 — Perfiles rápidos. Un punto de partida, nunca una jaula: aplica el
  // conjunto de activos del perfil y ya está. No se guarda "qué perfil tienes puesto" porque en
  // cuanto Josué cambie un interruptor esa etiqueta sería mentira.
  //
  // Solo toca `ocultos`: el orden, los iconos, el PIN y las métricas favoritas se respetan tal y
  // como los tuviera. Un perfil decide QUÉ usas, no cómo lo tienes colocado.
  const aplicarPerfilModulos = (perfilId) => {
    const perfil = PERFILES_MODULOS.find((p) => p.id === perfilId);
    if (!perfil) return;
    const personalizables = MORE_NAV.filter((m) => m.id !== 'ajustes').map((m) => m.id);
    /* 🎂 Un perfil decide qué MÓDULOS usas: una sección apagada de dentro de una agrupadora
       (Cumpleaños) se queda como él la dejó. */
    const deSecciones = personalizacion.ocultos.filter((id) => !personalizables.includes(id));
    const ocultos = [...(perfil.activos === null
      ? []
      : personalizables.filter((id) => !perfil.activos.includes(id))), ...deSecciones];
    updatePersonalizacion({ ...personalizacion, ocultos });
    // Si el perfil acaba de desactivar la pestaña abierta, volver a "Hoy" para no dejar a Josué
    // mirando una pantalla de un módulo que ya no está activo.
    if (ocultos.includes(tab)) irAPestana('hoy');
  };

  // ---------------------------------------------------------------------------
  // Entrega 2 · ME Fase 3 — Papelera global.
  //
  // `eliminarConPapelera` sustituye al `snapshotAndSave({ X: { ...X, lista: lista.filter(...) } })`
  // que repetían los 22 handlers de borrado. Es una sola función porque todos seguían
  // exactamente el mismo patrón: módulo + colección + id. Añadir un módulo futuro a la
  // papelera es añadirlo a CATALOGO_PAPELERA — aquí no hay que tocar nada.
  // ---------------------------------------------------------------------------
  const MODULOS_PAPELERA = {
    sueno: [sueno, setSueno], futbol: [futbol, setFutbol], economia: [economia, setEconomia],
    salud: [salud, setSalud], nutricion: [nutricion, setNutricion], estudios: [estudios, setEstudios],
    negocio: [negocio, setNegocio], productividad: [productividad, setProductividad],
    objetivos: [objetivos, setObjetivos], calendario: [calendario, setCalendario],
    diario: [diario, setDiario], biblioteca: [biblioteca, setBiblioteca],
    relacion: [relacion, setRelacion], fe: [fe, setFe], bienestar: [bienestar, setBienestar],
    armario: [armario, setArmario],
    // 🎂 Cumpleaños (Mente) — su lista se borra a Eliminados recientemente, como todas (EH F45).
    cumpleanos: [cumpleanos, setCumpleanos],
    /* FIT F4 — las plantillas de entrenamiento entran en la papelera universal.
       Es una lista dentro de `fitness`, como `comidas` dentro de `nutricion`:
       el motor de ME F3 ya lo soportaba. */
    fitness: [fitness, setFitness],
    // FO Fase 12 — las apariencias guardadas entran en la papelera universal. Es una
    // lista plana, como `sueno` o `futbol`; el motor de ME F3 ya lo soportaba.
    temasGuardados: [temasGuardados, setTemasGuardados],
  };

  /* EH F15, apartado 13 — *"si JC Fitness ya tiene Eliminados recientemente,
     utilizar ese sistema en lugar de crear otro"*. Los registros de piel viven
     dentro de la `config` de Skincare, así que su lista no está en el primer
     nivel de un módulo y `MODULOS_PAPELERA` no los alcanza. Lo que se hace es
     pedirle al propio módulo el estado ya sin el registro **y la entrada de
     papelera**, y guardarlos juntos: ⚠️ la papelera sigue siendo UNA, con su
     retención, su recuperación y su pantalla. */
  const eliminarRegistroDePiel = (id) => {
    const r = eliminarRegistroPiel(estiloHombre, id);
    if (r.error) return;
    snapshotAndSave({
      estiloHombre: r.estado,
      papelera: { ...papelera, elementos: [...papelera.elementos, r.entrada] },
    });
  };

  /* ⚠️ EH F21, apartado 19 — igual que los de piel: las rutinas y los registros
     de barba viven dentro de la `config` de su módulo, así que `MODULOS_PAPELERA`
     no los alcanza. Se le pide al módulo el estado ya sin el elemento **y la
     entrada de papelera**, y se guardan juntos. La papelera sigue siendo UNA. */
  const eliminarDeBarba = (coleccion, id) => {
    const r = coleccion === 'rutinas'
      ? eliminarRutinaConPapelera(estiloHombre, id)
      : eliminarRegistroBarba(estiloHombre, id);
    if (r.error) return;
    snapshotAndSave({
      estiloHombre: r.estado,
      papelera: { ...papelera, elementos: [...papelera.elementos, r.entrada] },
    });
  };

  /* ⚠️ EH F23, apartado 16 — igual que barba y piel: viven dentro de la
     `config` de su módulo, así que van por su puerta y acaban en LA MISMA
     papelera, con su retención y su recuperación. */
  const eliminarDeSonrisa = (coleccion, id) => {
    const fn = { rutinas: eliminarRutinaSonrisa, revisiones: eliminarRevision, registros: eliminarRegistroSonrisa }[coleccion];
    if (!fn) return;
    const r = fn(estiloHombre, id);
    if (r.error) return;
    snapshotAndSave({
      estiloHombre: r.estado,
      papelera: { ...papelera, elementos: [...papelera.elementos, r.entrada] },
    });
  };

  const eliminarDePerfumes = (coleccion, id) => {
    const r = coleccion === 'perfumes' ? eliminarPerfume(estiloHombre, id) : eliminarUso(estiloHombre, id);
    if (r.error) return;
    snapshotAndSave({
      estiloHombre: r.estado,
      papelera: { ...papelera, elementos: [...papelera.elementos, r.entrada] },
    });
  };

  /* EH F26 — Accesorios. ⚠️ Borrar aquí quita el ENVOLTORIO de estilo: la
     prenda sigue en el Armario, y por eso esto no toca `armario`. */
  const eliminarDeAccesorios = (coleccion, id) => {
    const r = coleccion === 'accesorios'
      ? eliminarAccesorio(estiloHombre, id)
      : eliminarDeseoAccesorio(estiloHombre, id);
    if (r.error) return;
    snapshotAndSave({
      estiloHombre: r.estado,
      papelera: { ...papelera, elementos: [...papelera.elementos, r.entrada] },
    });
  };

  /* EH F27 — Mis gustos. ⚠️ Borrar saca el nombre TAMBIÉN del registro de la
     Fase 4, para que el perfil de estilo no siga diciendo que le gusta. */
  const eliminarDeGustos = (id) => {
    const r = eliminarGusto(estiloHombre, id);
    if (r.error) return;
    snapshotAndSave({
      estiloHombre: r.estado,
      papelera: { ...papelera, elementos: [...papelera.elementos, r.entrada] },
    });
  };

  /* ⚠️ EH F19, apartado 18 — las rutinas de Higiene y de Cuidado corporal viven
     dentro de la `config` de su módulo, como las de barba, así que entran por
     esta puerta y acaban en LA MISMA papelera. Son dos módulos (C-25), y por eso
     el módulo viaja como argumento en vez de estar escrito dentro. */
  const eliminarDeCuerpo = (modulo, id) => {
    const r = eliminarRutinaCuerpo(estiloHombre, modulo, id);
    if (r.error) return;
    snapshotAndSave({
      estiloHombre: r.estado,
      papelera: { ...papelera, elementos: [...papelera.elementos, r.entrada] },
    });
  };

  /* ⚠️ EH F22, apartado 16 — las dos listas de manos, uñas y pies. Viven dentro
     de `higiene`, como las rutinas de la F19, pero con su propio nombre. */
  const eliminarDeManosPies = (coleccion, id) => {
    const r = coleccion === 'rutinasManosPies'
      ? eliminarRutinaMP(estiloHombre, id)
      : eliminarRegistroMP(estiloHombre, id);
    if (r.error) return;
    snapshotAndSave({
      estiloHombre: r.estado,
      papelera: { ...papelera, elementos: [...papelera.elementos, r.entrada] },
    });
  };

  /* 🐛 EH F45, apartado 8 — las tres que faltaban, cada una por su puerta y a
     LA MISMA papelera. Viven dentro de la `config` de su módulo, como las de
     barba, así que `MODULOS_PAPELERA` no las alcanza. */
  const eliminarRutinaDePiel = (id) => {
    const r = eliminarRutinaPielConPapelera(estiloHombre, id);
    if (r.error) return;
    snapshotAndSave({
      estiloHombre: r.estado,
      papelera: { ...papelera, elementos: [...papelera.elementos, r.entrada] },
    });
  };

  const eliminarRutinaDePelo = (id) => {
    const r = eliminarRutinaConPapeleraPelo(estiloHombre, id);
    if (r.error) return;
    snapshotAndSave({
      estiloHombre: r.estado,
      papelera: { ...papelera, elementos: [...papelera.elementos, r.entrada] },
    });
  };

  const eliminarPorProbarDePerfumes = (id) => {
    const r = quitarPorProbarConPapelera(estiloHombre, id);
    if (r.error) return;
    snapshotAndSave({
      estiloHombre: r.estado,
      papelera: { ...papelera, elementos: [...papelera.elementos, r.entrada] },
    });
  };

  const eliminarConPapelera = (modulo, coleccion, id) => {
    // Los registros de piel no son una lista de primer nivel: van por su puerta.
    if (modulo === 'skincare' && coleccion === 'registros') return eliminarRegistroDePiel(id);
    if (modulo === 'skincare' && coleccion === 'rutinas') return eliminarRutinaDePiel(id);
    if (modulo === 'pelo' && coleccion === 'rutinas') return eliminarRutinaDePelo(id);
    if (modulo === 'perfumes' && coleccion === 'porProbar') return eliminarPorProbarDePerfumes(id);
    if (modulo === 'barba') return eliminarDeBarba(coleccion, id);
    if (modulo === 'higiene' && coleccion !== 'rutinas') return eliminarDeManosPies(coleccion, id);
    if (modulo === 'higiene' || modulo === 'cuerpo') return eliminarDeCuerpo(modulo, id);
    if (modulo === 'sonrisa') return eliminarDeSonrisa(coleccion, id);
    if (modulo === 'perfumes') return eliminarDePerfumes(coleccion, id);
    if (modulo === 'accesorios') return eliminarDeAccesorios(coleccion, id);
    if (modulo === 'gustos') return eliminarDeGustos(id);
    /* 🚨 Fitness 3/8 (G0) — en solo lectura no se borra nada de Fitness: la
       papelera se quedaría con algo que la cuenta todavía tiene. */
    if (modulo === 'fitness' && fitnessSoloLecturaRef.current) return;
    /* 🔓 Fitness 3/8 — las rutinas y las plantillas tienen su puerta: antes de
       mandarlas a la papelera, una predeterminada guarda su copia (mismo id) y se
       retira, y si la usaba la rutina activa, sus días pasan a descanso
       (`rutinasCiclicas.js`). Después, la papelera de siempre. */
    if (modulo === 'fitness' && (coleccion === 'rutinas' || coleccion === 'plantillas')) {
      const prep = coleccion === 'rutinas' ? prepararEliminarRutina(fitness, id) : prepararEliminarPlantilla(fitness, id);
      if (!prep.ok) return;
      const r = prepararEliminacion(prep.fitness, 'fitness', coleccion, id, new Date().toISOString());
      if (!r) return;
      snapshotAndSave({ fitness: r.moduloActualizado, papelera: { ...papelera, elementos: [...papelera.elementos, r.entrada] } });
      return;
    }
    const entradaModulo = MODULOS_PAPELERA[modulo];
    if (!entradaModulo) return;
    const resultado = prepararEliminacion(entradaModulo[0], modulo, coleccion, id, new Date().toISOString());
    if (!resultado) return;
    // Un único snapshotAndSave con las dos cosas: el módulo sin el elemento y la papelera con él.
    // Así el deshacer de 10 pasos revierte ambas a la vez y nunca quedan desincronizadas.
    snapshotAndSave({
      [modulo]: resultado.moduloActualizado,
      papelera: { ...papelera, elementos: [...papelera.elementos, resultado.entrada] },
    });
  };

  const restaurarDePapelera = (entradaId) => {
    const entrada = papelera.elementos.find((e) => e.id === entradaId);
    if (!entrada) return;
    /* Fitness 3/8 (G0) — en solo lectura tampoco se restaura nada de Fitness. */
    if (entrada.modulo === 'fitness' && fitnessSoloLecturaRef.current) return;
    // EH F15 — y vuelven por la misma puerta, con el motor de ME F3 intacto.
    if (entrada.modulo === 'skincare' && entrada.coleccion === 'registros') {
      const r = restaurarRegistroPiel(estiloHombre, entrada);
      if (r.error) return;
      snapshotAndSave({
        estiloHombre: r.estado,
        papelera: { ...papelera, elementos: papelera.elementos.filter((e) => e.id !== entradaId) },
      });
      return;
    }
    // EH F45 — las rutinas de Skincare y de Pelo vuelven por su puerta.
    if (entrada.modulo === 'skincare' && entrada.coleccion === 'rutinas') {
      const r = restaurarRutinaPiel(estiloHombre, entrada);
      if (r.error) return;
      snapshotAndSave({
        estiloHombre: r.estado,
        papelera: { ...papelera, elementos: papelera.elementos.filter((e) => e.id !== entradaId) },
      });
      return;
    }
    if (entrada.modulo === 'pelo' && entrada.coleccion === 'rutinas') {
      const r = restaurarRutinaPelo(estiloHombre, entrada);
      if (r.error) return;
      snapshotAndSave({
        estiloHombre: r.estado,
        papelera: { ...papelera, elementos: papelera.elementos.filter((e) => e.id !== entradaId) },
      });
      return;
    }
    // EH F24 — y Perfumes. ⚠️ Con los "por probar" desde la F45.
    if (entrada.modulo === 'perfumes') {
      const r = entrada.coleccion === 'perfumes'
        ? restaurarPerfume(estiloHombre, entrada)
        : (entrada.coleccion === 'porProbar'
          ? restaurarPorProbar(estiloHombre, entrada)
          : restaurarUso(estiloHombre, entrada));
      if (r.error) return;
      snapshotAndSave({
        estiloHombre: r.estado,
        papelera: { ...papelera, elementos: papelera.elementos.filter((e) => e.id !== entradaId) },
      });
      return;
    }
    // EH F27 — y Mis gustos.
    if (entrada.modulo === 'gustos') {
      const r = restaurarGusto(estiloHombre, entrada);
      if (r.error) return;
      snapshotAndSave({
        estiloHombre: r.estado,
        papelera: { ...papelera, elementos: papelera.elementos.filter((e) => e.id !== entradaId) },
      });
      return;
    }
    // EH F26 — y Accesorios.
    if (entrada.modulo === 'accesorios') {
      const r = entrada.coleccion === 'accesorios'
        ? restaurarAccesorio(estiloHombre, entrada)
        : restaurarDeseoAccesorio(estiloHombre, entrada);
      if (r.error) return;
      snapshotAndSave({
        estiloHombre: r.estado,
        papelera: { ...papelera, elementos: papelera.elementos.filter((e) => e.id !== entradaId) },
      });
      return;
    }
    // EH F23 — y Sonrisa, por la misma puerta.
    if (entrada.modulo === 'sonrisa') {
      const fn = { rutinas: restaurarRutinaSonrisa, revisiones: restaurarRevision, registros: restaurarRegistroSonrisa }[entrada.coleccion];
      const r = fn ? fn(estiloHombre, entrada) : null;
      if (!r || r.error) return;
      snapshotAndSave({
        estiloHombre: r.estado,
        papelera: { ...papelera, elementos: papelera.elementos.filter((e) => e.id !== entradaId) },
      });
      return;
    }
    // EH F22 — las de manos, uñas y pies vuelven a su propia lista.
    if (entrada.modulo === 'higiene' && entrada.coleccion !== 'rutinas') {
      const r = restaurarEnMP(estiloHombre, entrada);
      if (r.error) return;
      snapshotAndSave({
        estiloHombre: r.estado,
        papelera: { ...papelera, elementos: papelera.elementos.filter((e) => e.id !== entradaId) },
      });
      return;
    }
    // EH F19 — y las de Higiene y Cuidado corporal, con su módulo por delante.
    if (entrada.modulo === 'higiene' || entrada.modulo === 'cuerpo') {
      const r = restaurarRutinaCuerpo(estiloHombre, entrada.modulo, entrada);
      if (r.error) return;
      snapshotAndSave({
        estiloHombre: r.estado,
        papelera: { ...papelera, elementos: papelera.elementos.filter((e) => e.id !== entradaId) },
      });
      return;
    }
    // EH F21 — y lo mismo para barba, por la misma puerta.
    if (entrada.modulo === 'barba') {
      const r = entrada.coleccion === 'rutinas'
        ? restaurarRutinaBarba(estiloHombre, entrada)
        : restaurarRegistroBarba(estiloHombre, entrada);
      if (r.error) return;
      snapshotAndSave({
        estiloHombre: r.estado,
        papelera: { ...papelera, elementos: papelera.elementos.filter((e) => e.id !== entradaId) },
      });
      return;
    }
    const entradaModulo = MODULOS_PAPELERA[entrada.modulo];
    if (!entradaModulo) return;
    const resultado = prepararRestauracion(entradaModulo[0], entrada);
    if (!resultado) return;
    // La entrada sale de la papelera tanto si se ha insertado como si el elemento ya había
    // vuelto por otra vía (un deshacer): en ambos casos deja de tener sentido tenerla ahí.
    snapshotAndSave({
      [entrada.modulo]: resultado.moduloActualizado,
      papelera: { ...papelera, elementos: papelera.elementos.filter((e) => e.id !== entradaId) },
    });
  };

  // Borrado definitivo y vaciado NO pasan por snapshotAndSave: meter en el histórico de deshacer
  // una acción cuyo sentido es "esto ya no se puede recuperar" sería contradictorio.
  const eliminarDefinitivo = (entradaId) => {
    const siguiente = { ...papelera, elementos: papelera.elementos.filter((e) => e.id !== entradaId) };
    setPapelera(siguiente);
    saveData(uidUser, 'papelera', siguiente);
    /* SO — un borrado sin vuelta atras es el unico aviso real que hay hoy en la
       aplicacion: no es un error (ha salido bien) ni un acierto (no hay nada que
       celebrar). Es exactamente lo que la biblioteca llama 'warning'. */
    emitir('ACTION_WARNING', { de: 'borrado_definitivo' });
  };

  const vaciarPapelera = () => {
    const siguiente = { ...papelera, elementos: [] };
    setPapelera(siguiente);
    saveData(uidUser, 'papelera', siguiente);
    emitir('ACTION_WARNING', { de: 'vaciar_papelera', cuantos: papelera.elementos.length });
  };

  const setRetencionPapelera = (dias) => {
    // Al acortar la retención puede haber elementos que ya estén fuera de plazo: se purgan en el
    // momento, para que la lista que ve Josué coincida con la regla que acaba de elegir.
    const siguiente = purgarCaducados({ ...papelera, retencionDias: dias }, new Date().toISOString());
    setPapelera(siguiente);
    saveData(uidUser, 'papelera', siguiente);
  };

  // Entrega 2 · ME Fase 4 — borrados que faltaban. La auditoría de esta fase encontró seis
  // colecciones donde el usuario podía crear pero no borrar: registros de sueño, movimientos de
  // economía, medidas y entradas médicas de Salud, comidas, partidos de fútbol y horas de
  // estudio. Todos entran por la papelera, como el resto.
  const deleteRegistroSueno = (id) => eliminarConPapelera('sueno', null, id);
  const deleteMovimiento = (id) => eliminarConPapelera('economia', 'movimientos', id);
  /* FIT F4 — y por la misma puerta que todo lo demás (ME F3): la plantilla va a
     Eliminados recientes y vuelve entera, con sus ejercicios y su orden. */
  const deletePlantillaFitness = (id) => eliminarConPapelera('fitness', 'plantillas', id);
  // Fitness 3/8 — una rutina, por la misma puerta (y su copia, si es predeterminada).
  const deleteRutinaFitness = (id) => eliminarConPapelera('fitness', 'rutinas', id);
  // FIT F10 — un entrenamiento del historial, por la papelera como todo lo demás.
  const deleteSesionFitness = (id) => eliminarConPapelera('fitness', 'sesiones', id);
  // FIT F14 — un objetivo de rendimiento, también por la papelera.
  const deleteObjetivoFitness = (id) => eliminarConPapelera('fitness', 'objetivos', id);
  const deleteMedida = (id) => eliminarConPapelera('salud', 'medidas', id);
  const deleteHistorialMedico = (id) => eliminarConPapelera('salud', 'historial', id);
  const deleteComida = (id) => eliminarConPapelera('nutricion', 'comidas', id);
  const deleteHorasEstudio = (id) => eliminarConPapelera('estudios', 'horas', id);

  // ---------- Entrega 2 · AR Fase 1 — Armario ----------
  // `crearPrenda` y `actualizarPrenda` viven en lib/armario.js, no aquí: son puras y por
  // eso se pueden probar con Node sin montar React.
  const addPrenda = (datos) => snapshotAndSave({ armario: { ...armario, prendas: [...armario.prendas, crearPrenda(datos)] } });
  const updatePrenda = (id, cambios) => snapshotAndSave({
    armario: { ...armario, prendas: armario.prendas.map((p) => (p.id === id ? actualizarPrenda(p, cambios) : p)) },
  });
  // Va por la papelera como todo lo demás (ME Fase 3), pero con un matiz: la fotografía
  // vive en Storage y NO vuelve al restaurar, igual que las fotos de Salud y los vídeos de
  // Calistenia. Por eso se borra el fichero aquí y la vista pide confirmación cuando hay
  // foto — la única parte irreversible del borrado.
  const deletePrenda = (id) => {
    const prenda = armario.prendas.find((p) => p.id === id);
    if (prenda && prenda.fotoPath) deletePrendaFoto(prenda.fotoPath);
    eliminarConPapelera('armario', 'prendas', id);
  };
  const subirFotoPrenda = (file) => uploadPrendaFoto(uidUser, file);
  // FO Fase 2 — la foto de fondo, al bucket 'fondos'. Mismo patrón que todo lo demás.
  const subirFotoFondo = (file) => uploadFondoFoto(uidUser, file);

  // ---------- AR Fase 2 — Outfits ----------
  // Un outfit REFERENCIA prendas (`prendaIds`), nunca las copia: si Josué le cambia el
  // nombre o la foto a una prenda, el outfit se entera solo. Por eso aquí no hay ni una
  // línea que sincronice nada entre las dos listas.
  const addOutfit = (datos) => snapshotAndSave({ armario: { ...armario, outfits: [...armario.outfits, crearOutfit(datos)] } });
  const updateOutfit = (id, cambios) => snapshotAndSave({
    armario: { ...armario, outfits: armario.outfits.map((o) => (o.id === id ? actualizarOutfit(o, cambios) : o)) },
  });
  const duplicarUnOutfit = (id) => {
    const original = armario.outfits.find((o) => o.id === id);
    if (!original) return;
    snapshotAndSave({ armario: { ...armario, outfits: [...armario.outfits, duplicarOutfit(original)] } });
  };
  // Borrar un outfit NO toca ninguna prenda (apartado 15): las prendas son del armario,
  // los outfits solo las referencian. Tampoco borra su foto de portada aquí, porque va
  // a la papelera y podría restaurarse — el fichero se queda, igual que en el resto de
  // la app con lo recuperable.
  const deleteOutfit = (id) => eliminarConPapelera('armario', 'outfits', id);

  // ---------- AR Fase 3 — Historial de uso ----------
  // Un uso es un HECHO fechado: "el día 20 me puse el Casual Gris". Todo lo demás —cuántas
  // veces se ha usado una prenda, cuándo fue la última— se DEDUCE de esta lista, nunca se
  // guarda aparte (apartado 17). Por eso aquí solo hay las tres operaciones básicas: no
  // existe ningún contador que mantener sincronizado.
  const addUso = (datos) => snapshotAndSave({ armario: { ...armario, usos: [...armario.usos, crearUso(datos)] } });
  const updateUso = (id, cambios) => snapshotAndSave({
    armario: { ...armario, usos: armario.usos.map((u) => (u.id === id ? actualizarUso(u, cambios) : u)) },
  });
  const deleteUso = (id) => eliminarConPapelera('armario', 'usos', id);

  /* ---------------------------------------------------------------------------
     RA Fase 4 — las cuatro operaciones del Centro de Rachas.

     Todas pasan por `rachasServicio.js` (RA F2): esta pantalla no escribe
     rachas por su cuenta ni recalcula nada, igual que ninguna otra. Y todas
     entran por `snapshotAndSave`, así que "Deshacer" funciona con las rachas
     como con todo lo demás.
     --------------------------------------------------------------------------- */
  const crearNuevaRacha = (datos) => {
    const { estado: nuevo, error } = crearRachaServicio(rachas, datos);
    if (!error) snapshotAndSave({ rachas: nuevo });
    return { error };
  };
  const completarDiaRacha = (rachaId) => {
    const { estado: nuevo, error } = completarDiaServicio(rachas, { rachaId });
    if (!error) snapshotAndSave({ rachas: nuevo });
  };
  const deshacerDiaRacha = (rachaId) => snapshotAndSave({ rachas: deshacerDiaServicio(rachas, rachaId) });
  // Borrar la racha se lleva su historial (RA F2) y también sus logros e hitos
  // (RA F3): si no, quedarían apuntando a algo que ya no existe.
  const borrarRacha = (rachaId) => snapshotAndSave({
    rachas: eliminarRachaServicio(rachas, rachaId),
    gamificacion: olvidarRachaGamificacion(gamificacion, rachaId),
  });

  /* Evalúa hitos y logros y devuelve SOLO lo nuevo, para que la pantalla lo
     celebre una vez. No entra en el historial de deshacer: un logro conseguido
     no es una edición que Josué quisiera revertir con el botón de atrás. */
  const evaluarGamificacion = () => {
    const { gamificacion: nuevo, eventos } = evaluarRachas(rachasVistas, gamificacion);
    if (eventos.length) { setGamificacion(nuevo); saveData(uidUser, 'gamificacionRachas', nuevo); }
    // SO Fase 1 · apartados 30 y 31 — se emiten al bus, y quien quiera reacciona.
    // Rachas NO sabe que existe el audio, y el audio no sabe qué es una racha:
    // los eventos llegan con SUS nombres y el motor los traduce.
    for (const ev of eventos) emitir(ev.tipo, ev);
    return eventos;
  };

  const updateAudio = async (next) => {
    const limpio = normalizarAudio(next);
    setAudio(limpio);
    await saveData(uidUser, 'audio', limpio);
  };

  const setIconoModulo = (id, iconKey) => {
    const iconos = { ...personalizacion.iconos };
    if (iconKey) iconos[id] = iconKey; else delete iconos[id];
    updatePersonalizacion({ ...personalizacion, iconos });
  };
  // Fase de Seguridad Centralizada: el candado de Personalización (Fase 19) ya no escribe en
  // `personalizacion.pinExtra` — llama a la misma `toggleAreaProtegida` que la nueva lista de
  // Seguridad, así hay un único sitio que decide qué está protegido (apartado 8/9) y quitar
  // protección desde aquí también pide el PIN actual (apartado 3). `personalizacion.pinExtra` se
  // conserva en el estado tal cual quedó por compatibilidad de datos antiguos, pero ya no se lee
  // ni se escribe — la migración de carga, más arriba, la volcó una única vez en `protectedAreas`.
  const toggleFavoritaMetrica = (id) => {
    const favoritas = personalizacion.favoritas.includes(id)
      ? personalizacion.favoritas.filter((x) => x !== id)
      : personalizacion.favoritas.length < MAX_METRICAS_FAVORITAS
        ? [...personalizacion.favoritas, id]
        : personalizacion.favoritas;
    updatePersonalizacion({ ...personalizacion, favoritas });
  };
  const moverFavoritaMetrica = (id, dir) => {
    const idx = personalizacion.favoritas.indexOf(id);
    const nuevoIdx = idx + dir;
    if (idx === -1 || nuevoIdx < 0 || nuevoIdx >= personalizacion.favoritas.length) return;
    const next = [...personalizacion.favoritas];
    [next[idx], next[nuevoIdx]] = [next[nuevoIdx], next[idx]];
    updatePersonalizacion({ ...personalizacion, favoritas: next });
  };
  // Fase 20 — modos "viaje/vacaciones/exámenes": activar el mismo modo que ya está activo lo
  // desactiva (toggle), igual de sencillo que ocultar un módulo. Guardado directo, sin deshacer,
  // mismo criterio que el resto de personalizacion (es "cómo se comporta la app", no un dato).
  const setModoApp = (modoId) => {
    const modo = personalizacion.modo === modoId ? null : modoId;
    updatePersonalizacion({ ...personalizacion, modo });
  };

  // `papelera` entra en el snapshot desde la Entrega 2 · ME Fase 3. Sin esto, deshacer un borrado
  // devolvería el elemento a su módulo pero dejaría su entrada en la papelera: un fantasma que
  // al restaurarse duplicaría el elemento. Con la papelera dentro del snapshot, deshacer revierte
  // las dos cosas a la vez y los dos sistemas de recuperación no se pisan.
  /* La foto de todos los módulos que guarda un paso de Deshacer (la de siempre, ahora con nombre: la usan también las
     operaciones protegidas de R3). */
  /* 🧯 F-1 (auditoría de E1-P) — `estiloHombre` NO estaba en la foto y `undo` escribía `last.estiloHombre ||
     DEFAULT_ESTILO_HOMBRE`: CUALQUIER Deshacer dejaba Imagen personal con los valores de fábrica. Ahora va en la foto,
     y `undo` solo la reescribe si ese paso la cambió (todas sus escrituras son pasos de Deshacer). */
  const fotoDelEstado = () => ({ sueno, calistenia, futbol, economia, salud, nutricion, estudios, negocio, productividad, objetivos, calendario, diario, biblioteca, relacion, fe, bienestar, papelera, armario, rachas, gamificacion, horarioTop, fitness, estiloHombre, cumpleanos });

  /* 🛡 E1-R · R3 — un cambio que toca el horario Y Estudios o la papelera va en UNA operación protegida: el servidor lo
     guarda entero o no guarda nada. El horario se ve cambiado enseguida (como cualquier cambio del horario, D2); lo de
     Estudios y la papelera, cuando se guarda (H-12 B: hasta entonces lo que se guarde de Estudios parte de un valor
     sin él, y la cola se lo aplica al salir). Si choca, lo aparta el servidor entero. Su paso de Deshacer entra en la
     pila cuando se aplica, con los cambios que SE APLICARON (`alAplicar`). */
  const guardarOperacionProtegida = ({ tipo, horario, estudiosDespues = null, papeleraDespues = null, asunto = null, claves: clavesDadas = null, base = null }) => {
    const w = escritorHorarioRef.current;
    if (!w) return Promise.resolve({ ok: false, error: { code: 'sin_escritor', message: 'El horario todavía no se puede guardar.' } });
    if (horarioSoloLecturaRef.current) return Promise.resolve(NO_GUARDA_HORARIO());
    /* B-1 — la red de N-1 también aquí (editar con una asignatura nueva, borrar una asignatura, recuperar una copia
       apartada): contra la agenda que hay ahora en este aparato. */
    { const no = rechazoDeN1(horarioTop, horario); if (no) return Promise.resolve(no); }
    const claves = Array.isArray(clavesDadas) ? clavesDadas.map((c) => ({ ...c })) : [];
    if (!clavesDadas && estudiosDespues) claves.push({ clave: 'estudios', antes: estudios, despues: estudiosDespues, normalizar: normalizarEstudiosCargados });
    if (!clavesDadas && papeleraDespues) claves.push({ clave: 'papelera', antes: papelera, despues: papeleraDespues, normalizar: normalizarPapeleraCargada });
    /* R4 — con `base` (recuperar una copia), lo de antes es lo que había en la cuenta al prepararla, no la pantalla. */
    const horarioAntes = base ? (base.existe ? base.valor : null) : horarioTop;
    const paso = { ...fotoDelEstado(), tocaHorario: true, claves: ['horarioTop', ...claves.map((c) => c.clave)], operacion: { tipo, asunto, horarioAntes } };
    setHorarioTop(base ? normalizarHorarioTop(horario) : horario);
    return w.guardarOperacion({ tipo, manual: true, horario, claves, asunto, contexto: { paso }, ...(base ? { base } : {}) });
  };

  /* 🛡 E1-R · R4 — RECUPERAR UNA COPIA APARTADA como un cambio NUEVO y protegido. Se vuelve a leer la cuenta y se vuelve
     a preparar: si no sale lo mismo que él revisó, no se recupera (se le enseña otra vez). Solo con el escritor en
     reposo —nada suyo esperando, ningún conflicto abierto, Horarios editable y nada de Estudios retenido—, para que la
     recuperación no se una a otro cambio ni se calcule sobre algo a medio guardar. La manda el escritor de R2 con la
     revisión LEÍDA como condición: si otro aparato escribe entretanto, el servidor no la aplica. La copia NO se borra. */
  const recuperarCopiaApartada = async (fila, vistaPrevia) => {
    const libre = () => {
      const w = escritorHorarioRef.current;
      if (!w) return 'recuperarNoAhora';
      if (horarioSoloLecturaRef.current || w.motivoBloqueo()) return w.motivoBloqueo() === MOTIVO_CONFLICTO_HORARIO ? 'recuperarConConflicto' : 'recuperarSoloLectura';
      const v = w.vista();
      if (v.conflicto) return 'recuperarConConflicto';
      if (v.enCola || v.guardando || v.estado !== 'en_orden' || bloqueadasRef.current.size) return 'recuperarNoAhora';
      return null;
    };
    const antes = libre();
    if (antes) return { ok: false, motivo: antes };
    const r = await transporteProtegido.leer(CLAVES_RECUPERACION);
    if (!r || !r.ok || !r.data || r.data.estado !== 'leidas') {
      return { ok: false, motivo: r && r.sesion ? 'sesion' : r && r.sinFunciones ? 'sinFunciones' : r && r.sinRespuesta ? 'sinConexion' : 'errorAccion' };
    }
    const actual = r.data.claves;
    /* 🛟 R5 — en una copia de rescate o de versión antigua se recupera SOLO lo que él eligió (y lo que él revisó). */
    const prep = prepararRecuperacion({ fila, actual, elegidas: vistaPrevia && Array.isArray(vistaPrevia.elegidas) ? vistaPrevia.elegidas : null });
    if (!mismaRecuperacion(prep, vistaPrevia)) return { ok: false, motivo: 'cambio', prep };
    const despues = libre();
    if (despues) return { ok: false, motivo: despues };
    return guardarOperacionProtegida({ tipo: 'recuperar_copia', horario: prep.horario, claves: prep.claves, asunto: prep.asunto, base: actual.horarioTop });
  };
  recuperarCopiaRef.current = recuperarCopiaApartada;

  /* 🗂 Horarios · Fase 4 — GUARDAR EL BORRADOR del constructor manual (`docs/21`). Lo llama `confirmarBorrador` después
     de la copia `confirmacion`. Sin asignaturas nuevas, el guardado de siempre (`snapshotAndSave`, con su N-1); con
     ellas, una sola operación protegida que escribe el horario y Estudios juntos (como `onCambiarConAsignatura`, pero
     con varias: un borrador puede crear más de una). El asunto lleva todas (`otras`), para que Estudios las bloquee
     mientras la operación vive (H-12). */
  const guardarBorradorDeHorario = (nuevo, { asignaturasNuevas = [] } = {}) => {
    const existentes = new Set((estudios.asignaturas || []).map((a) => a && a.id));
    const nuevas = (Array.isArray(asignaturasNuevas) ? asignaturasNuevas : []).filter((a) => a && a.id && !existentes.has(a.id));
    if (!nuevas.length) return snapshotAndSave({ horarioTop: nuevo });
    const [primera, ...resto] = nuevas;
    return guardarOperacionProtegida({
      tipo: 'editar_horario', horario: nuevo,
      estudiosDespues: { ...estudios, asignaturas: [...(estudios.asignaturas || []), ...nuevas] },
      asunto: {
        asignaturaId: primera.id, nombre: primera.nombre || null, accion: 'crear',
        ...(resto.length ? { otras: resto.map((a) => ({ asignaturaId: a.id, nombre: a.nombre || null })) } : {}),
      },
    });
  };

  const snapshotAndSave = (patch, { automatico = false } = {}) => {
    if (parcheTocaHorario(patch) && horarioSoloLecturaRef.current) return Promise.resolve(NO_GUARDA_HORARIO());
    if (patch.horarioTop) { const no = rechazoDeN1(horarioTop, patch.horarioTop); if (no) return Promise.resolve(no); }
    /* 🛡 E1-R · R3 · H-12 — mientras una operación sobre una asignatura X vive (pendiente o retenida por un conflicto),
       un cambio de Estudios que toca X o lo que cuelga de ella no se guarda, y se dice por qué. Lo demás pasa. Todas
       las pantallas que escriben Estudios llegan aquí, así que lo heredan sin código propio. */
    if (patch.estudios && bloqueadasRef.current.size) {
      const x = cambioTocaBloqueadas(estudios, patch.estudios, bloqueadasRef.current);
      if (x) { avisarBloqueoDeEstudios(x); return Promise.resolve(NO_GUARDA_ESTUDIOS); }
    }
    const snapshot = fotoDelEstado();
    /* 🔎 Entrega A — en solo lectura el paso de Deshacer NO lleva el horario: lo que hay en
       pantalla es la versión normalizada (una colección malformada sale vacía) y deshacer ese
       paso más tarde, ya editable, la escribiría encima de lo que hay en la cuenta. */
    if (horarioSoloLecturaRef.current) delete snapshot.horarioTop;
    /* 🛡 E1 — si este paso cambia el horario (Deshacer lo mira, y no lo deduce comparando con una pantalla que otro
       aparato ha podido cambiar después). */
    else snapshot.tocaHorario = !!patch.horarioTop;
    /* 🛡 R3 — qué claves cambió este paso: Deshacer no reescribe a la vez el horario y Estudios o la papelera a ciegas. */
    snapshot.claves = Object.keys(patch).filter((k) => patch[k] !== undefined && !(k === 'fitness' && fitnessSoloLecturaRef.current));
    /* 🧯 F-2, F-3 y C-89 — el paso apunta QUÉ cambió en CADA clave que toca (salvo el horario, que va por su escritor),
       elemento a elemento: Deshacer revierte solo eso, y lo que se guarde después fuera de los pasos (un pomodoro, una
       rutina hecha, la revisión de objetivos, un logro, un entrenamiento, una entrada eliminada para siempre) se queda. */
    const cambiosDelPaso = {};
    for (const k of snapshot.claves) {
      if (CLAVES_FUERA_DE_CAMBIOS.includes(k)) continue;
      cambiosDelPaso[k] = cambiosDeUnPaso(k === 'temasGuardados' ? temasGuardados : snapshot[k], patch[k]);
    }
    snapshot.cambios = cambiosDelPaso;
    /* La pila de Deshacer (diez pasos), de la ref y no del estado del pintado: dos guardados seguidos no se pisan. */
    const pilaDeshacer = historyRef.current;
    const nextHist = [...pilaDeshacer, snapshot].slice(-10);
    /* 🐛 2026-10-18 — devuelve el resultado de lo guardado (`{ ok, error }` de `saveData`), para que
       una pantalla que tenga algo que decir de SU guardado lo pueda leer (editar un examen). Nadie
       lo esperaba antes, así que quien no lo lea sigue igual. El historial de Deshacer no cuenta. */
    const guardados = [];
    setHistory(nextHist);
    historyRef.current = nextHist;
    saveData(uidUser, 'historial', nextHist);
    if (patch.sueno) { setSueno(patch.sueno); guardados.push(saveData(uidUser, 'sueno', patch.sueno)); }
    if (patch.calistenia) { setCalistenia(patch.calistenia); guardados.push(saveData(uidUser, 'calistenia', patch.calistenia)); }
    if (patch.futbol) { setFutbol(patch.futbol); guardados.push(saveData(uidUser, 'futbol', patch.futbol)); }
    if (patch.economia) { setEconomia(patch.economia); guardados.push(saveData(uidUser, 'economia', patch.economia)); }
    if (patch.salud) { setSalud(patch.salud); guardados.push(saveData(uidUser, 'salud', patch.salud)); }
    if (patch.nutricion) { setNutricion(patch.nutricion); guardados.push(saveData(uidUser, 'nutricion', patch.nutricion)); }
    if (patch.estudios) { setEstudios(patch.estudios); guardados.push(saveData(uidUser, 'estudios', patch.estudios)); }
    if (patch.negocio) { setNegocio(patch.negocio); guardados.push(saveData(uidUser, 'negocio', patch.negocio)); }
    if (patch.productividad) { setProductividad(patch.productividad); guardados.push(saveData(uidUser, 'productividad', patch.productividad)); }
    if (patch.objetivos) { setObjetivos(patch.objetivos); guardados.push(saveData(uidUser, 'objetivos', patch.objetivos)); }
    if (patch.calendario) { setCalendario(patch.calendario); guardados.push(saveData(uidUser, 'calendario', patch.calendario)); }
    if (patch.diario) { setDiario(patch.diario); guardados.push(saveData(uidUser, 'diario', patch.diario)); }
    if (patch.biblioteca) { setBiblioteca(patch.biblioteca); guardados.push(saveData(uidUser, 'biblioteca', patch.biblioteca)); }
    if (patch.relacion) { setRelacion(patch.relacion); guardados.push(saveData(uidUser, 'relacion', patch.relacion)); }
    if (patch.fe) { setFe(patch.fe); guardados.push(saveData(uidUser, 'fe', patch.fe)); }
    if (patch.bienestar) { setBienestar(patch.bienestar); guardados.push(saveData(uidUser, 'bienestar', patch.bienestar)); }
    if (patch.papelera) { setPapelera(patch.papelera); guardados.push(saveData(uidUser, 'papelera', patch.papelera)); }
    if (patch.armario) { setArmario(patch.armario); guardados.push(saveData(uidUser, 'armario', patch.armario)); }
    if (patch.rachas) { setRachas(patch.rachas); guardados.push(saveData(uidUser, 'rachas', patch.rachas)); }
    if (patch.gamificacion) { setGamificacion(patch.gamificacion); guardados.push(saveData(uidUser, 'gamificacionRachas', patch.gamificacion)); }
    /* 🛡 E1 (TP-15 A) — el horario va por su escritor protegido, nunca por `saveData`: escritura condicional sobre la
       revisión confirmada, y si otro aparato cambió algo, la política aprobada (recalcular lo automático; lo tuyo,
       conflicto con tu cambio apartado). Las demás claves del mismo parche salen como siempre (límite L-E1-2). */
    if (patch.horarioTop) { setHorarioTop(patch.horarioTop); guardados.push(guardarHorario(patch.horarioTop, { automatico })); }
    if (patch.estiloHombre) { setEstiloHombre(patch.estiloHombre); guardados.push(saveData(uidUser, 'estiloHombre', patch.estiloHombre)); }
    /* FIT F4 — sin esta línea, eliminar una plantilla no guardaría nada y la
       pantalla se pintaría perfecta: `snapshotAndSave` solo escribe lo que
       conoce. */
    if (patch.fitness && !fitnessSoloLecturaRef.current) { setFitness(patch.fitness); guardados.push(saveData(uidUser, 'fitness', patch.fitness)); }
    if (patch.cumpleanos) { setCumpleanos(patch.cumpleanos); guardados.push(saveData(uidUser, 'cumpleanos', patch.cumpleanos)); }
    /* 🧯 F-3 — sin esta línea, borrar una apariencia guardada la mandaba a la papelera SIN quitarla de la lista
       (`snapshotAndSave` solo escribe lo que conoce: el mismo fallo que FIT F4 con las plantillas). */
    if (patch.temasGuardados) { setTemasGuardados(patch.temasGuardados); guardados.push(saveData(uidUser, 'temasGuardados', patch.temasGuardados)); }
    return resultadoDeGuardados(guardados);
  };

  const addSueno = (entry) => {
    snapshotAndSave({ sueno: [...sueno, entry] });
    emitir('SLEEP_LOGGED', {});
  };
  const addMovimiento = (mov) => snapshotAndSave({ economia: { ...economia, movimientos: [...economia.movimientos, mov] } });
  // A3/A5 — la hucha solo suma: un total negativo, que no es un número, fuera de rango o que BAJA del actual no se
  // escribe (la pantalla ya lo dice), y el que vale se guarda en céntimos exactos.
  const updateHucha = (v) => { const euros = eurosDelTotal(v, economia?.hucha); if (euros !== null) snapshotAndSave({ economia: { ...economia, hucha: euros } }); };
  /* Entrega 3 · F4 — añadir ahorro y el objetivo tocan DOS campos a la vez (el total y
     el historial), así que la librería devuelve la `economia` entera y aquí solo se
     guarda. 🚨 Y no toca `objetivos`, `rachas` ni `productividad`: el apartado 8 dice
     que este objetivo de ahorro **no sale de Economía**. */
  const updateEconomia = (siguiente) => {
    /* SO — llegar al objetivo de la hucha suena, y solo la vez que se cruza.
       Se compara con lo que había, igual que en los hábitos y los objetivos:
       seguir ahorrando por encima de la meta ya no es alcanzarla.

       ⚠️ El comentario va DENTRO de la función a propósito, donde se lee. Que
       eso rompiera el limpiador de comentarios de test-hucha.mjs era un fallo
       del limpiador, y está arreglado allí. */
    /* A5 — la última barrera: sin retiradas, sin totales imposibles y sin aportaciones que no lo sean. */
    if (!economiaPermitida(economia, siguiente)) return;
    /* A5 — en céntimos, como el panel: con euros sueltos, un total de 999,999 € ya salía «alcanzado» en
       pantalla y aquí todavía no, y el sonido llegaba tarde. */
    const meta = centimosGuardados(siguiente?.objetivoHucha?.cantidad);
    const antes = centimosGuardados(economia?.hucha);
    const ahora = centimosGuardados(siguiente?.hucha);
    snapshotAndSave({ economia: siguiente });
    if (Number.isFinite(meta) && meta > 0 && antes < meta) {
      /* Llegar a la meta y acercarse a ella son dos cosas distintas, y la
         biblioteca las declara aparte. La hucha es el único sitio de la
         aplicación con progreso medible: un objetivo normal está cumplido o no,
         sin puntos intermedios que anunciar. */
      if (ahora >= meta) emitir('SAVING_COMPLETED', { meta: meta / 100 });
      else if (ahora > antes) emitir('GOAL_PROGRESS', { meta: meta / 100, actual: ahora / 100 });
    }
  };
  const addMedida = (entry) => snapshotAndSave({ salud: { ...salud, medidas: [...salud.medidas, entry] } });
  const addHistorialMedico = (entry) => snapshotAndSave({ salud: { ...salud, historial: [...salud.historial, entry] } });

  const addComida = (entry) => snapshotAndSave({ nutricion: { ...nutricion, comidas: [...nutricion.comidas, entry] } });
  const addFavorito = (entry) => snapshotAndSave({ nutricion: { ...nutricion, favoritos: [...nutricion.favoritos, { ...entry, id: uid() }] } });
  const registrarFavorito = (fav) => snapshotAndSave({ nutricion: { ...nutricion, comidas: [...nutricion.comidas, { ...fav, id: uid(), fecha: todayISO() }] } });
  const eliminarFavorito = (id) => snapshotAndSave({ nutricion: { ...nutricion, favoritos: nutricion.favoritos.filter((f) => f.id !== id) } });
  const setAgua = (fecha, ml) => snapshotAndSave({ nutricion: { ...nutricion, agua: { ...nutricion.agua, [fecha]: ml } } });
  /* 💧 P2 — el objetivo diario de agua: una preferencia, en la clave de siempre.
     `ml: null` vuelve a la propuesta calculada. Devuelve si ha llegado (`{ ok }`). */
  const guardarObjetivoAgua = (objetivoAgua) => snapshotAndSave({ nutricion: { ...nutricion, objetivoAgua } });
  /* E3 F35 (NU F3) — los objetivos ya vienen calculados y CONFIRMADOS por
     `planObjetivos`: aquí solo se guardan, dentro de la clave de siempre. */
  const guardarObjetivosNutricion = (objetivos) => snapshotAndSave({ nutricion: { ...nutricion, objetivos } });
  /* E3 F36 (NU F4), apartado 7 — *"no obligar al usuario a eliminar y volver a
     crear el alimento"*. La comida ya viene recalculada por `cambiarCantidad` o
     movida por `cambiarMomento`: aquí solo se sustituye **la misma**, por su id. */
  const actualizarComida = (comida) => snapshotAndSave({
    nutricion: { ...nutricion, comidas: nutricion.comidas.map((c) => (c.id === comida.id ? comida : c)) },
  });
  /* E3 F37 (NU F5) — crear o editar un alimento propio. `crearAlimentoPropio` y
     `editarAlimentoPropio` ya lo han validado; aquí solo se guarda, y **por su
     id**: editar uno no crea otro (apartado 6). */
  const guardarAlimentoPropio = (alimento) => {
    const lista = Array.isArray(nutricion.alimentosPropios) ? nutricion.alimentosPropios : [];
    const existe = lista.some((a) => a.id === alimento.id);
    snapshotAndSave({
      nutricion: {
        ...nutricion,
        alimentosPropios: existe ? lista.map((a) => (a.id === alimento.id ? alimento : a)) : [...lista, alimento],
      },
    });
  };
  /* ⚠️ Y eliminar pasa por la papelera, la única puerta (ME F3): un alimento
     propio se recupera desde Eliminados recientes, como todo lo demás. */
  const eliminarAlimentoPropio = (id) => eliminarConPapelera('nutricion', 'alimentosPropios', id);
  /* 🚨 El favorito es **un id**, no una copia del alimento (apartado 15). */
  const alternarFavoritoAlim = (id) => snapshotAndSave({
    nutricion: { ...nutricion, favoritosAlimentos: alternarFavoritoAlimento(nutricion.favoritosAlimentos, id) },
  });

  const addPrograma = (p) => snapshotAndSave({ estudios: { ...estudios, programas: [...estudios.programas, p] } });
  // E3 F41 (ES F1) — reordenar y ocultar un área. Recibe la lista ya calculada por `moverApp` /
  // `alternarOcultaApp`, que son quienes saben; aquí solo se guarda.
  const updateProgramas = (programas) => snapshotAndSave({ estudios: { ...estudios, programas } });
  // Segundo borrado en cascada, encontrado por la auditoría de ME Fase 4: un programa se podía
  // crear y no quitar, así que un "Idiomas" creado por probar se quedaba en la barra para siempre.
  // Arrastra sus asignaturas y, con ellas, los exámenes y las horas de cada una — todo en la misma
  // entrada de papelera, para que restaurar el programa devuelva el árbol entero.
  const deletePrograma = (id) => {
    const resultado = prepararEliminacion(estudios, 'estudios', 'programas', id, new Date().toISOString());
    if (!resultado) return;
    /* 🚨 **AS F2, apartado 10 — ELIMINAR UN PROGRAMA YA NO ELIMINA SUS
       ASIGNATURAS.** Josué: *"Si elimino Bachillerato científico NO quiero que
       se eliminen Matemáticas, Física, Química, Biología. Las asignaturas son
       entidades independientes y compartidas."* Hasta v3.75.0 se las llevaba a
       la papelera con él; ahora **solo se rompe la relación**, y con ella se van
       sus temas, exámenes y horas **solo si no las usa nadie más** — que no es
       el caso, porque la asignatura sigue viva.
       ⚠️ Así que aquí ya no se arrastra ninguna asignatura: lo único que cae con
       el programa es lo suyo propio (sus actividades de aprendizaje). */
    // E3 F45 — las actividades cuelgan del ÁREA, no de una asignatura, así que
    // éstas sí se van con ella: no las usa nadie más.
    const actividadesDelArea = (estudios.actividades || []).filter((a) => a.appId === id);
    /* 🚨 Lo que se saca del módulo tiene que ir en la MISMA entrada de papelera, o restaurar el área
       lo devolvería a medias (ES F5). ⚠️ Y en la entrada de papelera ya no van sus asignaturas ni el contenido de
       éstas: **siguen vivas**, así que meterlas ahí las habría borrado de
       `estudios` sin que Josué lo pidiera. Lo único que cae con el área es lo
       que solo era suyo. */
    const entrada = conArrastrados(resultado.entrada, [
      { coleccion: 'actividades', elementos: actividadesDelArea },
    ]);
    snapshotAndSave({
      estudios: {
        ...resultado.moduloActualizado,
        asignaturas: desligarPrograma(estudios.asignaturas, id),
        actividades: (estudios.actividades || []).filter((a) => a.appId !== id),
      },
      papelera: { ...papelera, elementos: [...papelera.elementos, entrada] },
    });
  };
  const addAsignatura = (a) => snapshotAndSave({ estudios: { ...estudios, asignaturas: [...estudios.asignaturas, a] } });
  // Único borrado en cascada de la app: quitar una asignatura se lleva por delante sus exámenes, horas, temas, entregas
  // y eventos, para no dejar registros huérfanos. `conArrastrados` mete en la MISMA entrada de la papelera lo que cayó
  // con ella, y restaurarla devuelve todo a la vez. Lo prepara `prepararBorradoAsignatura` (asignaturaProtegida.js).
  //
  // 🛡 E1-R · R3 — si la asignatura está en el horario (AS F2: sus clases se limpian a la vez), las TRES claves van en
  // UNA operación protegida: todo o nada, y si otro aparato cambió algo, se aparta entera sin pisar nada. Sin clases, el
  // borrado sigue como siempre (H-13). Y con Horarios en solo lectura, una asignatura con clases NO se borra (H-13): se
  // haría a medias (el «Caso 4»); se dice por qué, con el acceso a Horario. Ya no existe el camino de la entrega A que
  // la borraba dejando sus clases.
  const deleteAsignatura = (id) => {
    if (bloqueadasRef.current.has(id)) { avisarBloqueoDeEstudios(id); return Promise.resolve(NO_GUARDA_ESTUDIOS); }
    const plan = prepararBorradoAsignatura({ estudios, papelera, horarioTop, id });
    if (!plan) return Promise.resolve({ ok: false, error: { code: 'no_existe', message: 'Esa asignatura ya no existe.' } });
    if (!plan.enHorario) return snapshotAndSave({ estudios: plan.estudios, papelera: plan.papelera });
    const w = escritorHorarioRef.current;
    if (horarioSoloLecturaRef.current || !w || w.motivoBloqueo()) {
      setAvisoApp('asignatura_en_horario_solo_lectura');
      return Promise.resolve({ ok: false, bloqueado: true, error: { code: 'asignatura_en_horario', message: 'Esta asignatura tiene clases en tu horario. Primero resuelve el aviso de Horarios.' } });
    }
    return guardarOperacionProtegida({ tipo: 'borrar_asignatura', horario: plan.horario, estudiosDespues: plan.estudios, papeleraDespues: plan.papelera, asunto: plan.asunto });
  };
  // E3 F43 (ES F3) — editar y ocultar una asignatura, y su contenido por temas.
  const updateAsignaturas = (asignaturas) => snapshotAndSave({ estudios: { ...estudios, asignaturas } });
  const addTema = (t) => snapshotAndSave({ estudios: { ...estudios, temas: [...(estudios.temas || []), t] } });
  const updateTemas = (temas) => snapshotAndSave({ estudios: { ...estudios, temas } });
  const deleteTema = (id) => eliminarConPapelera('estudios', 'temas', id);

  // E3 F44 (ES F4) — las entregas y los eventos académicos. Los exámenes siguen con sus propios
  // manejadores de siempre: no se tocan.
  const addEntrega = (t) => snapshotAndSave({ estudios: { ...estudios, entregas: [...(estudios.entregas || []), t] } });
  const updateEntregas = (entregas) => snapshotAndSave({ estudios: { ...estudios, entregas } });
  const deleteEntrega = (id) => eliminarConPapelera('estudios', 'entregas', id);
  const addEventoEstudio = (v) => snapshotAndSave({ estudios: { ...estudios, eventos: [...(estudios.eventos || []), v] } });
  const updateEventosEstudio = (eventos) => snapshotAndSave({ estudios: { ...estudios, eventos } });
  const deleteEventoEstudio = (id) => eliminarConPapelera('estudios', 'eventos', id);
  // E3 F45 (ES F5) — las actividades de una app de aprendizaje.
  const addActividadEstudio = (a) => snapshotAndSave({ estudios: { ...estudios, actividades: [...(estudios.actividades || []), a] } });
  const deleteActividadEstudio = (id) => eliminarConPapelera('estudios', 'actividades', id);
  /* 🚨 ES F5, apartado 8 — crear un objetivo desde una app escribe en LOS DOS almacenes: el objetivo
     va a la clave `objetivos` de siempre y la app se queda solo con su id. Se hace en UNA llamada,
     porque dos escrituras seguidas en el mismo turno se pisan (E3 F26). */
  const crearObjetivoDeApp = (objetivo, programas) => snapshotAndSave({
    objetivos: { ...objetivos, lista: [...objetivos.lista, objetivo] },
    estudios: { ...estudios, programas },
  });
  const updateExamenes = (examenes) => snapshotAndSave({ estudios: { ...estudios, examenes } });

  const addExamen = (ex) => snapshotAndSave({ estudios: { ...estudios, examenes: [...estudios.examenes, ex] } });
  const updateExamen = (ex) => snapshotAndSave({ estudios: { ...estudios, examenes: estudios.examenes.map((e) => (e.id === ex.id ? ex : e)) } });
  const deleteExamen = (id) => eliminarConPapelera('estudios', 'examenes', id);
  const addHoras = (h) => snapshotAndSave({ estudios: { ...estudios, horas: [...estudios.horas, h] } });

  const addProyecto = (p) => snapshotAndSave({ negocio: { ...negocio, proyectos: [...negocio.proyectos, p] } });
  const updateProyecto = (p) => snapshotAndSave({ negocio: { ...negocio, proyectos: negocio.proyectos.map((x) => (x.id === p.id ? p : x)) } });
  const deleteProyecto = (id) => eliminarConPapelera('negocio', 'proyectos', id);
  const addHabito = (h) => snapshotAndSave({ productividad: { ...productividad, habitos: [...productividad.habitos, h] } });
  const updateHabito = (h) => {
    /* SO — marcar el hábito de hoy es completarlo; renombrarlo o editarlo no.
       Se compara con el que había: la vista sigue llamando a lo mismo de siempre
       y no sabe que existe el audio. Desmarcar tampoco suena — deshacer algo no
       es un logro. */
    const antes = productividad.habitos.find((x) => x.id === h.id);
    const hoyISO = todayISO();
    const seAcabaDeMarcar = !!h?.historial?.[hoyISO] && !antes?.historial?.[hoyISO];
    snapshotAndSave({ productividad: { ...productividad, habitos: productividad.habitos.map((x) => (x.id === h.id ? h : x)) } });
    if (seAcabaDeMarcar) emitir('HABIT_COMPLETED', { habitoId: h.id });
  };
  const deleteHabito = (id) => eliminarConPapelera('productividad', 'habitos', id);
  const addRutina = (r) => snapshotAndSave({ productividad: { ...productividad, rutinas: [...productividad.rutinas, r] } });
  const updateRutina = (r) => snapshotAndSave({ productividad: { ...productividad, rutinas: productividad.rutinas.map((x) => (x.id === r.id ? r : x)) } });
  const deleteRutina = (id) => eliminarConPapelera('productividad', 'rutinas', id);
  /* 🚨 E3 F28 (PR F6) — la ejecución de una rutina. Son DOS escrituras posibles
     y **una sola llamada cada una**, que es la lección de la E3 F26: dos
     `save` seguidos parten del mismo estado del cierre y se pisan.

     · `cambiarEjecucionRutina` guarda la que está corriendo (o la deja a medias
       y sale, que es *"Guardar progreso"*).
     · `registrarEjecucionRutina` la mete en el historial Y limpia la en curso,
       las dos cosas de una vez. */
  const cambiarEjecucionRutina = (ejecucion, { salir = false } = {}) =>
    guardarProductividadSinDeshacer({ ...productividad, rutinaEnCurso: salir ? null : (ejecucion || null) });
  const registrarEjecucionRutina = (ejecucion) => {
    if (!ejecucion) return;
    guardarProductividadSinDeshacer({
      ...productividad,
      rutinaEjecuciones: [...(productividad.rutinaEjecuciones || []), ejecucion],
      rutinaEnCurso: null,
    });
  };
  const addTarea = (t) => snapshotAndSave({ productividad: { ...productividad, tareas: [...productividad.tareas, t] } });
  /* 🚨 E3 F26 (PR F4) — completar pasa por `completarTarea`, no por un `!x.hecha`
     a pelo: es quien apunta **cuándo** se completó (`completadaEn`) y quien
     sabe que una tarea que se repite marca **su día**, no la serie entera
     (E3 F10, apartado 24). Sin la marca de tiempo, *"2 completadas hoy"* y las
     estadísticas de la semana dirían siempre cero. */
  const toggleTarea = (id) =>
    snapshotAndSave({
      productividad: {
        ...productividad,
        tareas: productividad.tareas.map((x) => (x.id === id ? (completarTarea(x) || x) : x)),
      },
    });
  /* E3 F26 (PR F4) — editar y reprogramar una tarea. La vista devuelve **la
     tarea entera**, ya normalizada; aquí solo se guarda, como con hábitos y
     rutinas. */
  const updateTarea = (t) =>
    snapshotAndSave({ productividad: { ...productividad, tareas: productividad.tareas.map((x) => (x.id === t.id ? t : x)) } });
  const deleteTarea = (id) => eliminarConPapelera('productividad', 'tareas', id);
  const addMeta = (m) => snapshotAndSave({ productividad: { ...productividad, metas: [...productividad.metas, m] } });
  const updateMeta = (m) => snapshotAndSave({ productividad: { ...productividad, metas: productividad.metas.map((x) => (x.id === m.id ? m : x)) } });
  const deleteMeta = (id) => eliminarConPapelera('productividad', 'metas', id);
  /* E3 F6 (HC F1, apartado 17) — los apuntes de hoy. `anadirApunte` devuelve la
     `productividad` entera, así que aquí solo se guarda; y el borrado va por
     `eliminarConPapelera`, la única puerta (ME F3). */
  /* ⚠️ `addApunteDelDia`, no `addApunte`: **la Biblioteca ya tiene sus apuntes**
     (`biblioteca.apuntes`) y `addApunte`/`deleteApunte` son suyos desde la Fase
     11. Dos cosas distintas con el mismo nombre no compilan, y aquí lo cazó el
     build — pero el fondo es el de siempre: antes de llamar a algo, mirar si ese
     nombre ya significa otra cosa. */
  const addApunteDelDia = (texto) => snapshotAndSave({ productividad: anadirApunte(productividad, texto) });
  const deleteApunteDelDia = (id) => eliminarConPapelera('productividad', 'apuntes', id);
  // El contador de pomodoros no pasa por snapshotAndSave (no tiene sentido "deshacer" un
  // pomodoro completado) — se guarda directo, igual de ligero que un simple contador diario.
  const completarPomodoro = () => {
    const hoy = todayISO();
    const next = { ...productividad, pomodoros: { ...productividad.pomodoros, [hoy]: (productividad.pomodoros[hoy] || 0) + 1 } };
    setProductividad(next);
    saveData(uidUser, 'productividad', next);
    /* SO — un pomodoro terminado es una tarea completada. Se emite al bus y
       quien quiera reacciona: Productividad no sabe que existe el audio. */
    emitir('TASK_COMPLETED', { de: 'pomodoro' });
  };

  /* ── E3 F25 (PR F3) — Pomodoro ──────────────────────────────────────────

     🚨 Ninguna de las tres pasa por `snapshotAndSave`: un temporizador no es algo
     que tenga sentido deshacer, y meterlo en el histórico de diez pasos lo
     llenaría de estados de un reloj. Es el mismo criterio que ya tenía el
     contador de pomodoros.

     ⚠️ Y `pomodoros` **se recalcula desde las sesiones**, no se incrementa a
     mano: así el contador que leen `avisosPlanificacion` y `estadisticasPlan` no
     puede desviarse de la lista. Una sola fuente de verdad. */
  const guardarProductividadSinDeshacer = (next) => {
    setProductividad(next);
    saveData(uidUser, 'productividad', next);
  };

  const guardarConfigPomodoro = (config) =>
    guardarProductividadSinDeshacer({ ...productividad, pomodoroConfig: normalizarConfigPomodoro(config) });

  const cambiarSesionPomodoro = (sesion) =>
    guardarProductividadSinDeshacer({ ...productividad, pomodoroEnCurso: sesion || null });

  /* 🚨 DIST F1 — «Concentrarme» desde Organización → Tareas.
     Al sacar Tareas de Productividad, este botón se habría quedado sin el
     `concentrarseEnTarea` que vivía dentro de `ProductivityView`. Quitarlo
     habría sido perder una función que Josué ya tiene (regla 8: *"no elimines
     funcionalidades existentes; reorganízalas"*), y escribir un temporizador
     aquí habría sido el segundo motor que la E3 F25 prohíbe.
     Así que hace **exactamente lo mismo que hacía**: arranca la sesión con el
     `iniciarSesion` de siempre y lleva al Pomodoro que ya existe, ahora con un
     `foco` porque está en otra pantalla. Una sola escritura (E3 F26). */
  const concentrarseDesdeOrganizacion = (tarea) => {
    const plan = planConcentrarse(tarea);
    if (!plan) return;
    const cfg = normalizarConfigPomodoro(productividad.pomodoroConfig);
    cambiarSesionPomodoro(iniciarSesionPomodoro('focus', cfg, { tareaId: plan.tareaId }));
    navegarDesdeHoy('productividad', { app: plan.miniApp });
  };

  /* 🚨 E3 F26 — REGISTRAR LA SESIÓN Y CAMBIAR LA QUE ESTÁ EN CURSO SON **UNA
     SOLA ESCRITURA**, y esto era un fallo de verdad de la E3 F25 que solo cazó
     el recorrido en Chromium.

     La pantalla llamaba a `onRegistrar(...)` y justo después a
     `onCambiarSesion(...)`. Las dos parten del **mismo `productividad` del
     cierre** —React no ha vuelto a pintar entre medias—, así que la segunda
     escribía encima de la lista que acababa de guardar la primera (regla 5:
     `saveData` sobrescribe, no fusiona). Resultado: **cancelar o completar un
     pomodoro no guardaba la sesión**, y con ella se perdía el contador por día
     que leen `avisosPlanificacion` y `estadisticasPlan` desde la Fase 6.

     ⚠️ Dos escrituras seguidas en el mismo turno son siempre este fallo. Si una
     acción tiene que tocar dos campos, se tocan en la misma llamada. */
  const finalizarSesionPomodoro = (sesion, siguiente = null) => {
    const previas = productividad.pomodoroSesiones || [];
    const sesiones = sesion ? [...previas, sesion] : previas;
    guardarProductividadSinDeshacer({
      ...productividad,
      pomodoroSesiones: sesiones,
      pomodoros: contadorDesdeSesiones(sesiones),
      pomodoroEnCurso: siguiente || null,
    });
  };

  /* E3 F27 (PR F5) — ⭐ marcar el objetivo principal toca TODA la lista, porque
     solo hay uno: `marcarPrincipal` devuelve la lista con el anterior
     desmarcado. Por eso hay un manejador que guarda la lista entera. */
  const guardarListaObjetivos = (lista) => snapshotAndSave({ objetivos: { ...objetivos, lista } });
  const addObjetivo = (o) => snapshotAndSave({ objetivos: { ...objetivos, lista: [...objetivos.lista, o] } });
  /* 🚨 Los objetivos SÍ tienen tamaño: `PLAZOS_OBJETIVO` va de "30 días" a "10
     años". Cumplir uno a diez años vista no es lo mismo que cumplir uno a
     treinta días, y la biblioteca de sonido declara `grand_achievement` aparte
     desde la SO F4 sin que nadie lo emitiera. La frontera no se inventa aquí:
     son los dos plazos que la propia lista pone por encima del año. */
  const PLAZOS_GRANDES = ['5 años', '10 años'];

  const updateObjetivo = (o) => {
    /* SO — cumplir un objetivo suena; editarlo no. Y descumplirlo tampoco: se
       compara con el que habia, igual que en los habitos. */
    const antes = objetivos.lista.find((x) => x.id === o.id);
    snapshotAndSave({ objetivos: { ...objetivos, lista: objetivos.lista.map((x) => (x.id === o.id ? o : x)) } });
    if (o?.cumplido && !antes?.cumplido) {
      /* Los dos `emitir` van escritos enteros y no dentro de un ternario: la
         prueba que comprueba quién emite cada evento busca el nombre literal, y
         un evento escondido en una expresión le parecería un evento sin emisor.
         Que el código sea legible para esa prueba es parte de que funcione. */
      if (PLAZOS_GRANDES.includes(o.plazo)) emitir('MAJOR_GOAL_COMPLETED', { objetivoId: o.id, plazo: o.plazo });
      else emitir('GOAL_COMPLETED', { objetivoId: o.id, plazo: o.plazo });
    }
  };
  const deleteObjetivo = (id) => eliminarConPapelera('objetivos', 'lista', id);
  // La fecha de la última revisión tampoco pasa por el snapshot — es un dato de "seguimiento",
  // no algo que tenga sentido deshacer, igual que el contador de pomodoros.
  const marcarRevisionHecha = () => {
    const next = { ...objetivos, ultimaRevision: todayISO() };
    setObjetivos(next);
    saveData(uidUser, 'objetivos', next);
  };

  // Fase 1 del Calendario Universal — texto puro, sin PIN, así que pasa por snapshotAndSave/
  // deshacer como el resto de módulos de datos de la app (mismo criterio que Objetivos/Diario).
  const addEvento = (ev) => snapshotAndSave({ calendario: { ...calendario, eventos: [...calendario.eventos, ev] } });
  const updateEvento = (ev) => snapshotAndSave({ calendario: { ...calendario, eventos: calendario.eventos.map((x) => (x.id === ev.id ? ev : x)) } });
  const deleteEvento = (id) => eliminarConPapelera('calendario', 'eventos', id);
  const addEntradaDiario = (e) => snapshotAndSave({ diario: { ...diario, entradas: [...diario.entradas, e] } });
  const updateEntradaDiario = (e) => snapshotAndSave({ diario: { ...diario, entradas: diario.entradas.map((x) => (x.id === e.id ? e : x)) } });
  const deleteEntradaDiario = (id) => eliminarConPapelera('diario', 'entradas', id);
  // Fase 11 — Biblioteca. Apuntes y enlaces son texto puro, así que sí pasan por
  // snapshotAndSave/deshacer, igual que el resto de módulos de datos de la app.
  const addApunte = (a) => snapshotAndSave({ biblioteca: { ...biblioteca, apuntes: [...biblioteca.apuntes, a] } });
  const deleteApunte = (id) => eliminarConPapelera('biblioteca', 'apuntes', id);
  /* 🎂 Cumpleaños (Mente) — escribir es `snapshotAndSave` (con Deshacer, y devuelve el `{ ok }` del
     guardado para que el formulario no diga «guardado» si no ha llegado); borrar, la papelera. */
  const addCumpleanos = (c) => (c ? snapshotAndSave({ cumpleanos: { ...cumpleanos, lista: [...(cumpleanos.lista || []).filter((x) => x.id !== c.id), c] } }) : null);
  const updateCumpleanos = (c) => (c ? snapshotAndSave({ cumpleanos: { ...cumpleanos, lista: (cumpleanos.lista || []).map((x) => (x.id === c.id ? c : x)) } }) : null);
  const deleteCumpleanos = (id) => eliminarConPapelera('cumpleanos', 'lista', id);
  /* v3.151.0 — editar una nota (Josué: *"tenemos que solucionar lo de editar las
     notas"*). La vista devuelve la nota ya calculada por `notas.js` —mismo id,
     misma fecha— y aquí solo se sustituye, como `updateEnlace` y `updateIdea`.
     Pasa por `snapshotAndSave`, así que Deshacer la devuelve como estaba. */
  const updateApunte = (a) => a && snapshotAndSave({
    biblioteca: { ...biblioteca, apuntes: biblioteca.apuntes.map((x) => (x.id === a.id ? a : x)) },
  });
  const addEnlace = (e) => snapshotAndSave({ biblioteca: { ...biblioteca, enlaces: [...biblioteca.enlaces, e] } });
  const deleteEnlace = (id) => eliminarConPapelera('biblioteca', 'enlaces', id);
  /* E3 F18 (BL F4) — marcar favorito, archivar, sacar del archivo y editar son
     **la misma escritura**: la vista devuelve el guardado ya calculado por
     `guardados.js`. Una función por acción serían cuatro sitios donde arreglar
     el mismo fallo, como en Libros. */
  const updateEnlace = (g) => g && snapshotAndSave({
    biblioteca: { ...biblioteca, enlaces: biblioteca.enlaces.map((e) => (e.id === g.id ? g : e)) },
  });
  /* E3 F16 (BL F1) — las tres listas que estrena el lanzador. Mismo patrón que los
     apuntes y los enlaces: texto puro en la clave `biblioteca`, así que pasan por
     `snapshotAndSave` (y por tanto por Deshacer) y se borran por la papelera. */
  const addLibro = (l) => l && snapshotAndSave({ biblioteca: { ...biblioteca, libros: [...biblioteca.libros, l] } });
  const deleteLibro = (id) => eliminarConPapelera('biblioteca', 'libros', id);
  /* E3 F17 (BL F2) — editar un libro, cambiarle el estado, actualizar su página y
     marcarlo terminado son **la misma escritura**: la vista devuelve el libro ya
     calculado por `libros.js` y aquí solo se sustituye. Una función por acción
     habría sido cuatro sitios donde arreglar el mismo fallo. */
  const updateLibro = (libro) => libro && snapshotAndSave({
    biblioteca: { ...biblioteca, libros: biblioteca.libros.map((l) => (l.id === libro.id ? libro : l)) },
  });
  /* ⚠️ La portada usa el bucket `biblioteca`, el de la Fase 11: mismo modelo de
     acceso y **ni un bloque de SQL nuevo** que Josué tenga que ejecutar. */
  const subirPortadaLibro = async (file) => {
    if (!uidUser || !file) return null;
    try { return await uploadBibliotecaArchivo(uidUser, file); } catch (e) { console.error(e); return null; }
  };
  const borrarPortadaLibro = (path) => { if (path) deleteBibliotecaArchivo(path); };
  const addIdea = (i) => i && snapshotAndSave({ biblioteca: { ...biblioteca, ideas: [...biblioteca.ideas, i] } });
  const deleteIdea = (id) => eliminarConPapelera('biblioteca', 'ideas', id);
  const updateIdea = (i) => i && snapshotAndSave({
    biblioteca: { ...biblioteca, ideas: biblioteca.ideas.map((x) => (x.id === i.id ? i : x)) },
  });
  /* 🚨 E3 F19 (BL F5) — convertir una idea escribe en DOS almacenes a la vez: el
     elemento nuevo en su módulo de siempre —`productividad.tareas`,
     `productividad.metas` u `objetivos.lista`— y la idea con el id de lo que
     generó. Por eso guarda `App.jsx`, que es el dueño de los tres; el módulo
     solo devuelve el plan. Mismo reparto que `gestionModulos.js` / EH F1.

     ⚠️ Y **la idea no desaparece ni cambia de estado**: *"la idea original no
     debe desaparecer automáticamente"*. Lo único que se le añade es el id. */
  const convertirIdeaEn = (idea, tipo, opciones) => {
    const r = convertirIdea(idea, tipo, opciones, true);
    if (!r || r.error || !r.elemento) return;
    const ideasNuevas = biblioteca.ideas.map((x) => (x.id === r.idea.id ? r.idea : x));
    if (tipo === 'tarea') {
      snapshotAndSave({
        biblioteca: { ...biblioteca, ideas: ideasNuevas },
        productividad: { ...productividad, tareas: [...productividad.tareas, r.elemento] },
      });
    } else if (tipo === 'meta') {
      snapshotAndSave({
        biblioteca: { ...biblioteca, ideas: ideasNuevas },
        productividad: { ...productividad, metas: [...productividad.metas, r.elemento] },
      });
    } else if (tipo === 'objetivo') {
      snapshotAndSave({
        biblioteca: { ...biblioteca, ideas: ideasNuevas },
        objetivos: { ...objetivos, lista: [...objetivos.lista, r.elemento] },
      });
    }
  };
  /* E3 F20 (BL F6) — los documentos de TEXTO. Los archivos que Josué subió desde
     la Fase 11 siguen en su clave, `bibliotecaArchivos`: esta lista no se los
     lleva, conviven bajo la misma mini-app. */
  const addDocumento = (d) => d && snapshotAndSave({ biblioteca: { ...biblioteca, documentos: [...(biblioteca.documentos || []), d] } });
  const deleteDocumento = (id) => eliminarConPapelera('biblioteca', 'documentos', id);
  const updateDocumento = (d) => d && snapshotAndSave({
    biblioteca: { ...biblioteca, documentos: (biblioteca.documentos || []).map((x) => (x.id === d.id ? d : x)) },
  });
  /* E3 F21 (BL F7) — las colecciones. Una colección **no guarda contenido**:
     guarda referencias `{ tipo, id }` a lo que ya vive en su mini-app. Por eso
     `updateColeccion` y `setColecciones` escriben en `biblioteca.colecciones` y
     **no tocan ninguna otra lista** — quitar un elemento de una colección no
     puede borrarlo porque desde aquí no hay forma de hacerlo. */
  const addColeccion = (c) => c && snapshotAndSave({ biblioteca: { ...biblioteca, colecciones: [...biblioteca.colecciones, c] } });
  const deleteColeccion = (id) => eliminarConPapelera('biblioteca', 'colecciones', id);
  const updateColeccion = (c) => c && snapshotAndSave({
    biblioteca: { ...biblioteca, colecciones: (biblioteca.colecciones || []).map((x) => (x.id === c.id ? c : x)) },
  });
  /* El sistema único de *"Añadir a colección"*: `alternarEnColeccion` devuelve la
     lista entera, así que la puerta también recibe la lista entera. Una sola,
     para las cinco mini-apps. */
  const setColecciones = (lista) => Array.isArray(lista) && snapshotAndSave({ biblioteca: { ...biblioteca, colecciones: lista } });
  // Fase 12 — Relación: módulo privado (PinGate en el render, ver renderTab). Nombre y fechas
  // importantes son texto puro, sin archivos, así que pasan por snapshotAndSave/deshacer igual
  // que el resto de módulos de datos (mismo criterio que Diario y los apuntes de Biblioteca).
  const updateNombrePareja = (nombre) => snapshotAndSave({ relacion: { ...relacion, nombre } });
  const addFechaImportante = (f) => snapshotAndSave({ relacion: { ...relacion, fechas: [...relacion.fechas, f] } });
  const updateFechaImportante = (f) => snapshotAndSave({ relacion: { ...relacion, fechas: relacion.fechas.map((x) => (x.id === f.id ? f : x)) } });
  const deleteFechaImportante = (id) => eliminarConPapelera('relacion', 'fechas', id);

  /* NAV F3 — el Álbum. Mismo reparto que el Armario y los Fondos: **la vista
     elige el archivo, `App.jsx` es quien sube y quien guarda**, porque es el
     dueño de los dos almacenes (Storage y `app_data`).

     🚨 Y las dos cosas van en **una sola llamada** a `snapshotAndSave`: dos
     escrituras seguidas en el mismo turno se pisan, porque parten del mismo
     estado del cierre — es el fallo que costó la sesión de Pomodoro en la
     E3 F26. */
  const subirFotoAlbum = async (file, nota) => {
    const path = await uploadFotoRelacion(uidUser, file);
    snapshotAndSave({ relacion: anadirFotoAlAlbum(relacion, crearFotoAlbum(path, { nota })) });
    return path;
  };
  const firmarFotoAlbum = (path) => getSignedFotoRelacionUrl(path);
  /* ⚠️ Borra **el archivo y la ficha**, en ese orden. Y NO va a la papelera: la
     papelera guarda elementos de una lista, no archivos de Storage — por eso su
     aviso dice que no se puede deshacer, y es verdad (`BORRADO_ALBUM`). */
  const borrarFotoAlbum = async (id) => {
    const path = pathDeFoto(relacion, id);
    if (path) await deleteFotoRelacion(path);
    snapshotAndSave({ relacion: quitarFotoDelAlbum(relacion, id) });
  };
  // Fase 14 — Fe: cuatro sub-áreas de texto puro, todas sin PIN (Josué no pidió privacidad
  // extra aquí), así que las cuatro pasan por snapshotAndSave/deshacer como el resto de módulos
  // de datos de la app.
  const addServicioFe = (s) => snapshotAndSave({ fe: { ...fe, servicio: [...fe.servicio, s] } });
  const deleteServicioFe = (id) => eliminarConPapelera('fe', 'servicio', id);
  const addEventoFe = (ev) => snapshotAndSave({ fe: { ...fe, eventos: [...fe.eventos, ev] } });
  const deleteEventoFe = (id) => eliminarConPapelera('fe', 'eventos', id);
  const addDiarioFe = (d) => snapshotAndSave({ fe: { ...fe, diario: [...fe.diario, d] } });
  const deleteDiarioFe = (id) => eliminarConPapelera('fe', 'diario', id);
  const addObjetivoFe = (o) => snapshotAndSave({ fe: { ...fe, objetivos: [...fe.objetivos, o] } });
  const updateObjetivoFe = (o) => {
    const antes = fe.objetivos.find((x) => x.id === o.id);
    snapshotAndSave({ fe: { ...fe, objetivos: fe.objetivos.map((x) => (x.id === o.id ? o : x)) } });
    if (o?.cumplido && !antes?.cumplido) emitir('GOAL_COMPLETED', { objetivoId: o.id, de: 'fe' });
  };
  const deleteObjetivoFe = (id) => eliminarConPapelera('fe', 'objetivos', id);
  // Fase 15 — Bienestar digital: las tres sub-áreas son texto puro (sin archivos, sin PIN), así
  // que pasan por snapshotAndSave/deshacer como el resto de módulos de datos de la app — mismo
  // criterio que Fe o los apuntes/enlaces de Biblioteca.
  const addRegistroTiempoUso = (r) => snapshotAndSave({ bienestar: { ...bienestar, registros: [...bienestar.registros, r] } });
  const deleteRegistroTiempoUso = (id) => eliminarConPapelera('bienestar', 'registros', id);
  const addReflexionBienestar = (r) => snapshotAndSave({ bienestar: { ...bienestar, reflexiones: [...bienestar.reflexiones, r] } });
  const deleteReflexionBienestar = (id) => eliminarConPapelera('bienestar', 'reflexiones', id);
  const completarSesionConcentracion = (minutos) => {
    snapshotAndSave({ bienestar: { ...bienestar, sesiones: [...bienestar.sesiones, { id: uid(), minutos, fecha: todayISO() }] } });
    emitir('STUDY_COMPLETED', { minutos });
  };

  // Las fotos de progreso viven fuera del sistema de deshacer: implican un archivo real
  // subido a Supabase Storage, y "deshacer" no debería dejar un archivo huérfano sin referencia.
  /* 🔓 FIT F26 — el segundo argumento admite las DOS formas, y es a propósito.
     El bloque de Salud lleva desde la Fase 3 llamando `onAddFoto(file, nota)`
     con una **cadena**; la galería de Fitness necesita además fecha, etiquetas
     y la sesión asociada. Cambiar la firma a secas habría roto Salud en
     silencio —«antes de llamar a la cuarta hermana, mirar su firma», E3 F29—,
     así que una cadena sigue siendo la nota y un objeto trae lo demás.
     ⚠️ Y la foto la construye `crearFotoProgreso`, que es su fábrica: los cinco
     campos nuevos no pueden quedarse fuera del guardado (regla 5). */
  const addFoto = async (file, notaODatos) => {
    const datos = typeof notaODatos === 'string' || notaODatos == null
      ? { nota: notaODatos || '' }
      : (notaODatos || {});
    const path = await uploadProgressPhoto(uidUser, file);
    const entry = crearFotoProgreso({ ...datos, path });
    const next = [...saludFotos, entry];
    setSaludFotos(next);
    /* 📎 P1 — subir no es guardar: quien lo pida puede leer si el registro ha
       llegado a la cuenta (`guardado.ok`) antes de decir «guardada». */
    const guardado = await saveData(uidUser, 'saludFotos', next);
    return { ...entry, guardado: guardado || { ok: true, error: null } };
  };
  /* FIT F26, apartados 3 y 18 — la fecha, la nota y las etiquetas se editan;
     el camino, el id y cuándo la subió, no. */
  const editarFoto = async (id, cambios) => {
    const next = editarFotoProgreso(saludFotos, id, cambios);
    setSaludFotos(next);
    await saveData(uidUser, 'saludFotos', next);
  };
  const deleteFoto = async (id, path) => {
    const next = saludFotos.filter((f) => f.id !== id);
    setSaludFotos(next);
    await saveData(uidUser, 'saludFotos', next);
    await deleteProgressPhoto(path);
  };

  // (Los vídeos de calistenia —subir, borrar y su análisis— se gestionaban aquí para el bloque
  // de calistenia de Fitness, que se quitó el 2026-10-19. Lo guardado se queda donde está: la
  // clave `calisteniaVideos` en `app_data` y los archivos en su bucket de Supabase Storage.)

  // Fase 11 — Biblioteca: archivos (pdf/vídeo/foto) fuera del sistema de deshacer, mismo motivo
  // exacto que las fotos de progreso y los vídeos de calistenia — implican un archivo real en
  // Supabase Storage y "deshacer" dejaría un archivo huérfano sin ninguna fila que lo referencie.
  // El texto del PDF se extrae en el propio navegador antes de guardar el registro.
  const addArchivoBiblioteca = async (tipo, file, titulo) => {
    const path = await uploadBibliotecaArchivo(uidUser, file);
    const textoExtraido = tipo === 'pdf' ? await extractPdfText(file) : '';
    const entry = { id: uid(), tipo, path, titulo, fecha: todayISO(), textoExtraido };
    const next = [...bibliotecaArchivos, entry];
    setBibliotecaArchivos(next);
    await saveData(uidUser, 'bibliotecaArchivos', next);
  };
  const deleteArchivoBiblioteca = async (id, path) => {
    const next = bibliotecaArchivos.filter((x) => x.id !== id);
    setBibliotecaArchivos(next);
    await saveData(uidUser, 'bibliotecaArchivos', next);
    await deleteBibliotecaArchivo(path);
  };

  /* 🛡 E1-R · R3 — Deshacer un paso que fue una operación protegida (borrar una asignatura que estaba en el horario,
     crear una desde Horario): su INVERSA, otra operación protegida calculada de los cambios que se aplicaron. Lo que
     quitó vuelve si no existe; lo que añadió se quita si sigue igual; el horario vuelve con su condición. Todo o nada:
     si otro aparato cambió algo, el servidor la aparta entera y no se pisa nada. Las mismas comprobaciones que Deshacer
     del horario (E1): sin cambios de otro aparato después, y el paso sigue siendo el último. */
  const deshacerOperacion = async (paso) => {
    const w = escritorHorarioRef.current;
    if (!w || w.motivoBloqueo() || horarioSoloLecturaRef.current) { setAvisoApp('deshacer_bloqueado_horario'); return; }
    if (pasosAntesDeAjenoRef.current.has(paso)) { setAvisoApp('deshacer_bloqueado_horario'); return; }
    const libre = await w.sinCambiosAjenos();
    if (libre === false) { setAvisoApp('deshacer_bloqueado_horario'); return; }
    if (historyRef.current[historyRef.current.length - 1] !== paso) { setAvisoApp('deshacer_cambiado'); return; }
    const plan = prepararDeshacerOperacion(paso, { estudios, papelera });
    if (!plan.ok) { setAvisoApp('deshacer_cambiado'); return; }
    /* 🛡 Deshacer con N-1 (2026-11-30) — deshacer una operación protegida también pasa N-1, contra la agenda de ahora.
       Es UNA unidad: el horario y Estudios (o la papelera) van juntos en la misma operación del servidor, y su inversa
       (`prepararDeshacerOperacion`) se calcula entera; partirla dejaría clases apuntando a una asignatura que no está, o
       al revés. Si coincidiría con algo, no se toca nada, se dice y el paso SIGUE en Deshacer. */
    {
      const c = comprobarCambio(horarioTop, plan.horario, { hoy: todayISO(), asignaturas: estudios.asignaturas || [] });
      if (!c || !c.puedeGuardar) { setAvisoApp(avisoDeOperacionNoDeshecha(c)); return; }
    }
    const rest = historyRef.current.slice(0, -1);
    setHistory(rest); historyRef.current = rest; saveData(uidUser, 'historial', rest);
    const asunto = paso.operacion.asunto ? { ...paso.operacion.asunto, accion: paso.operacion.asunto.accion === 'borrar' ? 'restaurar' : paso.operacion.asunto.accion } : null;
    setHorarioTop(plan.horario);
    w.guardarOperacion({
      tipo: 'deshacer', manual: true, horario: plan.horario, asunto,
      claves: plan.claves.map((c) => ({ ...c, normalizar: c.clave === 'estudios' ? normalizarEstudiosCargados : normalizarPapeleraCargada })),
    });
  };

  const undo = async () => {
    const pila = historyRef.current;
    if (!pila.length) return;
    const ultimoPaso = pila[pila.length - 1];
    /* 🛡 E1-R · R3 · H-12 — mientras una operación protegida vive (se guarda, o está retenida por un conflicto), Deshacer
       no salta a un paso de antes: el de esa operación todavía no está en la pila (entra al aplicarse), y su salida es
       «Descartar mi cambio» en Horarios. */
    if (bloqueadasRef.current.size) { setAvisoApp('deshacer_operacion_viva'); return; }
    if (pasoDeOperacion(ultimoPaso)) { await deshacerOperacion(ultimoPaso); return; }
    /* 🧯 C-89 — un paso guardado por una versión anterior (sin `claves` ni lo que cambió) no se deshace: reescribir su foto
       pisaría lo guardado después, y no hay forma de saber qué fue de ese paso. Se dice y no se toca nada. */
    if (!Array.isArray(ultimoPaso.claves) || !ultimoPaso.cambios || typeof ultimoPaso.cambios !== 'object') { setAvisoApp('deshacer_paso_antiguo'); return; }
    /* 🛡 E1 (TP-15, política aprobada: «Deshacer se bloquea si hay cambios de otro aparato posteriores»). El paso
       lleva una foto de TODOS los módulos; el horario solo se reescribe si ESE paso lo cambió (si no, deshacer algo
       de Fitness no puede chocar con el horario de otro aparato). Si lo cambió, antes se mira la cuenta: si otro
       aparato escribió después, no se deshace NADA y se dice. Sin conexión no se puede saber, y entonces decide la
       escritura condicional (un choque es un conflicto, con tu cambio apartado: nunca se pisa lo suyo). */
    /* Un paso de antes de E1 no dice si tocó el horario: se compara con la pantalla. */
    const tocaHorario = !horarioSoloLecturaRef.current && !!ultimoPaso.horarioTop
      && (ultimoPaso.tocaHorario === true || (ultimoPaso.tocaHorario === undefined && !mismoContenido(ultimoPaso.horarioTop, horarioTop, { sinSello: true })));
    if (tocaHorario) {
      const w = escritorHorarioRef.current;
      if (!w || w.motivoBloqueo()) { setAvisoApp('deshacer_bloqueado_horario'); return; }
      /* 🛡 R3 — un paso que cambió el horario Y Estudios o la papelera sin ser una operación (los de antes de R3) no se
         deshace: serían dos escrituras sueltas, una protegida y otra a ciegas. Lo dice y no toca nada. */
      const mixto = Array.isArray(ultimoPaso.claves)
        ? ultimoPaso.claves.some((k) => k === 'estudios' || k === 'papelera')
        : !igualJson(ultimoPaso.estudios ?? null, estudios) || !igualJson(ultimoPaso.papelera ?? null, papelera);
      if (mixto) { setAvisoApp('deshacer_mixto'); return; }
      /* Un paso de antes de que llegara lo de otro aparato: deshacerlo pisaría lo suyo. */
      if (pasosAntesDeAjenoRef.current.has(ultimoPaso)) { setAvisoApp('deshacer_bloqueado_horario'); return; }
      const libre = await w.sinCambiosAjenos();
      if (libre === false) { setAvisoApp('deshacer_bloqueado_horario'); return; }
      /* Mientras se miraba la cuenta pudo guardarse otro cambio: ese paso ya no es el último. */
      if (historyRef.current[historyRef.current.length - 1] !== ultimoPaso) { setAvisoApp('deshacer_cambiado'); return; }
    }
    /* 🛡 Deshacer con N-1 (2026-11-30, Josué) — volver a la foto del paso TAMBIÉN pasa N-1 (`planDeshacerHorario`, la
       misma comprobación de cualquier cambio): que ese horario existiera antes no es una excepción, porque lo de ahora
       ha podido cambiar. Entero si se puede (caso A, lo de siempre); si no, solo las partes (un horario con sus clases y
       excepciones) que no meten coincidencias nuevas ni agravadas, y el paso SE QUEDA en Deshacer con lo que falta
       (caso B); si ninguna, no se toca nada y el paso sigue (caso C). Se calcula ANTES de escribir nada. */
    const planHorario = tocaHorario
      ? planDeshacerHorario(horarioTop, ultimoPaso.horarioTop, { hoy: todayISO(), asignaturas: estudios.asignaturas || [] })
      : null;
    if (planHorario && (planHorario.tipo === 'nada' || planHorario.tipo === 'sin_comprobar')) { setAvisoApp(avisoDeDeshacer(planHorario)); return; }
    const parcial = !!planHorario && planHorario.tipo === 'parcial';
    const last = ultimoPaso;
    /* 🧯 F-1, F-2, F-3 y C-89 — Deshacer revierte SOLO lo que cambió este paso: en cada clave que tocó (salvo el horario,
       abajo, por su escritor), la inversa de lo apuntado, sobre lo de ahora y con condiciones. Las claves que el paso no
       tocó no se escriben, y lo guardado después fuera de los pasos (un pomodoro, una rutina hecha, la revisión, un
       logro, un entrenamiento, una entrada eliminada para siempre de la papelera) se queda. Si algo de lo que cambió el
       paso se modificó después, NO se deshace nada y se dice. Todo se calcula ANTES de escribir. */
    const ACTUAL = { ...fotoDelEstado(), temasGuardados };
    const GUARDAR = {
      sueno: [setSueno], calistenia: [setCalistenia], futbol: [setFutbol], economia: [setEconomia], salud: [setSalud],
      nutricion: [setNutricion], estudios: [setEstudios], negocio: [setNegocio], productividad: [setProductividad],
      objetivos: [setObjetivos], calendario: [setCalendario], diario: [setDiario], biblioteca: [setBiblioteca],
      relacion: [setRelacion], fe: [setFe], bienestar: [setBienestar], papelera: [setPapelera], armario: [setArmario],
      rachas: [setRachas], gamificacion: [setGamificacion, 'gamificacionRachas'], estiloHombre: [setEstiloHombre],
      fitness: [setFitness], cumpleanos: [setCumpleanos], temasGuardados: [setTemasGuardados],
    };
    const deshechos = [];
    for (const k of last.claves) {
      if (CLAVES_FUERA_DE_CAMBIOS.includes(k)) continue;
      const guardar = GUARDAR[k];
      const registro = last.cambios[k];
      if (!guardar || !registro) { setAvisoApp('deshacer_paso_antiguo'); return; }
      if (k === 'fitness' && fitnessSoloLecturaRef.current) { setAvisoApp('deshacer_fitness_solo_lectura'); return; }
      const clave = guardar[1] || k;
      if (cargaFallida(clave)) { setAvisoApp('deshacer_no_seguro'); return; }
      const r = deshacerConCambios(ACTUAL[k], registro, { antes: last[k] });
      if (!r.ok) { setAvisoApp('deshacer_no_seguro'); return; }
      deshechos.push([guardar[0], clave, r.valor]);
    }
    /* Caso B — el paso NO desaparece: se queda (arriba) con lo que no se ha podido deshacer. Su foto del horario es la
       misma (lo ya deshecho ya es igual que ella, así que la próxima vez solo queda lo rechazado), y ya no lleva las
       otras claves, que sí se han deshecho (deshacerlas otra vez pisaría lo de después). */
    const pendiente = parcial ? { ...last, claves: ['horarioTop'], cambios: {}, tocaHorario: true, deshacerPendiente: true } : null;
    const rest = parcial ? [...historyRef.current.slice(0, -1), pendiente] : historyRef.current.slice(0, -1);
    for (const [set, clave, valor] of deshechos) { set(valor); saveData(uidUser, clave, valor); }
    /* 🔎 Horarios · Fase 4, entrega A — en solo lectura, deshacer no vuelve a escribir el horario. */
    /* Y un paso que no lleva el horario (uno guardado en solo lectura) no lo toca: antes lo
       restauraba como vacío. */
    /* 🛡 E1 — y por su escritor protegido, como un cambio tuyo. */
    /* Caso A: `planHorario.estado` ES la foto del paso (`last.horarioTop`), como siempre. Caso B: lo de ahora con las
       partes que sí se han podido deshacer. */
    if (tocaHorario) { const h = planHorario.estado; setHorarioTop(h); guardarHorario(h); }
    if (parcial) setAvisoApp(avisoDeDeshacer(planHorario));
    setHistory(rest); historyRef.current = rest; saveData(uidUser, 'historial', rest);
  };

  // relacion queda fuera de currentState/export: es el único módulo protegido por PIN de
  // principio a fin, y exportar a CSV/Excel no pide el PIN — igual que las fotos de Salud o
  // los vídeos de Calistenia no se incluyen en el export por ser sensibles/binarios. fe y
  // bienestar sí se incluyen: ninguno lleva PIN ni archivos, mismo criterio que diario o
  // biblioteca (texto puro, sin protección).
  const currentState = { sueno, calistenia, futbol, economia, salud, nutricion, estudios, negocio, productividad, objetivos, calendario, diario, biblioteca, fe, bienestar };

  // Fase 19 — Personalización total: MORE_NAV es la lista canónica (id/label/icono por defecto);
  // "ajustes" queda siempre fuera de la personalización (ver motivo en tokens.js). El orden
  // guardado es una lista de ids — cualquier módulo nuevo que una fase futura añada a MORE_NAV y
  // que Josué no haya reordenado todavía aparece al final, en su posición original.
  const moreNavPersonalizables = MORE_NAV.filter((m) => m.id !== 'ajustes');
  const ordenIds = personalizacion.orden.length
    ? [...personalizacion.orden.filter((id) => moreNavPersonalizables.some((m) => m.id === id)),
       ...moreNavPersonalizables.filter((m) => !personalizacion.orden.includes(m.id)).map((m) => m.id)]
    : moreNavPersonalizables.map((m) => m.id);
  const moreNavOrdenadoConIconos = ordenIds
    .map((id) => moreNavPersonalizables.find((m) => m.id === id))
    .filter(Boolean)
    .map((m) => ({ ...m, icon: ICONOS_PERSONALIZABLES_MAP[personalizacion.iconos[m.id]] || m.icon }));

  // Fase N1 — catálogo con iconos ya resueltos (igual que moreNavOrdenadoConIconos, pero indexado
  // por id) para que HubView pinte el icono personalizado de cada tarjeta sin recalcularlo.
  const catalogoConIconos = Object.fromEntries(
    MORE_NAV.map((m) => [m.id, { ...m, icon: ICONOS_PERSONALIZABLES_MAP[personalizacion.iconos[m.id]] || m.icon }])
  );
  // A qué área pertenece un módulo (para el botón "volver" y para resaltar el icono correcto de
  // la barra inferior mientras se está dentro de un módulo, no solo en el propio hub).
  /* 🚨 DIST F1 — **UN MÓDULO AGRUPADO SIGUE TENIENDO ÁREA, LA DE QUIEN LO
     CONTIENE.** Fe, Relación, Bienestar digital, Tareas, Calendario, Horario y
     Rachas ya no están en ningún `modulos` de `AREAS_NAV`, así que sin esto un
     enlace directo del buscador o de Hoy los abriría **sin barra de volver y sin
     pestaña resaltada**: el callejón sin salida que Josué prohíbe con esas
     palabras. Se resuelve por su padre —la agrupadora, o Productividad en el
     caso de Rachas— y de ahí sale el área. */
  const PADRE_DE_MODULO = { rachas: 'productividad' };
  const padreDeModulo = (id) => agrupadorDeApp(id) || PADRE_DE_MODULO[id] || null;
  const areaDeModulo = (id) => {
    const propia = AREAS_NAV.find((a) => a.modulos.includes(id));
    if (propia) return propia;
    const padre = padreDeModulo(id);
    return padre ? AREAS_NAV.find((a) => a.modulos.includes(padre)) : undefined;
  };
  const areaActual = tab.startsWith('area-') ? AREAS_NAV.find((a) => a.id === tab) : areaDeModulo(tab);
  /* MS F2 — qué pestaña de abajo está encendida, con el mismo criterio que su color: Inicio y
     Ajustes por su id, y un área también mientras se está dentro de uno de sus módulos. */
  const pestanaActivaIndice = indiceDePestana(PESTANAS_PRINCIPALES,
    tab === 'hoy' || tab === 'ajustes' ? tab : (areaActual ? areaActual.id : null));
  // Resúmenes de todas las tarjetas, recalculados en cada render — son cálculos baratos (sumas,
  // últimas fechas) sobre datos que ya están en memoria, mismo criterio que calcularMetricas().
  // RA Fase 4 — el resumen de Rachas SÍ es caro (recorre historiales día a día), así que a
  // partir de aquí esto va memoizado. Es el apartado 31: *"evita cálculos repetidos"*.

  // Fase 19 — métricas favoritas del panel "Hoy": se calculan aquí (no en DashboardView) porque
  // combinan datos de varios módulos, mismo criterio que ya usan Estadísticas/Predicciones —
  // ninguna vista de solo-lectura debería tener que conocer la forma interna de otro módulo.
  const calcularMetricas = () => {
    const valores = {};
    const ultimaMedida = salud.medidas[salud.medidas.length - 1];
    valores.peso = ultimaMedida?.peso ? `${ultimaMedida.peso} kg` : 'Sin datos';
    valores.hucha = `${economia.hucha || 0} €`;
    // RA Fase 1 — derivada del historial, no de un contador guardado.
    const mejorRacha = productividad.habitos.reduce((max, h) => Math.max(max, resumenHabito(h).actual), 0);
    valores.racha_habito = productividad.habitos.length ? `${mejorRacha} días` : 'Sin hábitos';
    const pendientesConPlazo = objetivos.lista
      .filter((o) => !o.cumplido)
      .map((o) => ({ o, p: prediccionObjetivo(o) }))
      .filter((x) => x.p.suficientesDatos)
      .sort((a, b) => a.p.diasRestantes - b.p.diasRestantes);
    valores.proximo_objetivo = pendientesConPlazo.length
      ? `${pendientesConPlazo[0].o.texto} (${pendientesConPlazo[0].p.diasRestantes}d)`
      : 'Sin objetivos pendientes';
    const cutoff7 = new Date(); cutoff7.setDate(cutoff7.getDate() - 6);
    /* 🐛 Igual que en el calendario: las entradas del diario llevan fecha LOCAL,
       y `toISOString` da la de UTC. La media de ánimo de "los últimos 7 días"
       cogía una ventana corrida un día durante las dos primeras horas. */
    const cutoff7ISO = fechaLocalISO(cutoff7);
    const entradasRecientes = diario.entradas.filter((e) => e.fecha >= cutoff7ISO);
    valores.animo_medio = entradasRecientes.length
      ? `${Math.round((entradasRecientes.reduce((s, e) => s + Number(e.animo), 0) / entradasRecientes.length) * 10) / 10}/5`
      : 'Sin datos';
    valores.sesiones_concentracion = `${bienestar.sesiones.filter((s) => s.fecha >= cutoff7ISO).length}`;
    return valores;
  };
  const metricasCalculadas = calcularMetricas();
  const favoritasResueltas = personalizacion.favoritas
    .map((id) => METRICAS_FAVORITAS_DISPONIBLES.find((m) => m.id === id))
    .filter(Boolean)
    .map((m) => ({ id: m.id, label: m.label, valor: metricasCalculadas[m.id] }));

  // Fase 18 — panel de sugerencias y buscador universal reutilizan currentState como contexto:
  // es exactamente el mismo objeto ya auditado para la exportación CSV/Excel (sin `relacion`, el
  // único módulo protegido por PIN de principio a fin, y sin archivos binarios) — mismo criterio
  // de privacidad, sin tener que mantener una segunda lista de "qué puede ver la IA".
  const buildSuggestionsPrompt = () =>
    `Resumen reciente de varios módulos de la app personal de Josué (JSON, últimos registros de cada uno): ${JSON.stringify({
      sueno: sueno.slice(-7),
      calistenia,
      futbol: futbol.slice(-5),
      economia: { ...economia, movimientos: economia.movimientos.slice(-10) },
      salud,
      nutricion: { ...nutricion, comidas: nutricion.comidas.slice(-10) },
      estudios,
      productividad,
      objetivos,
      fe: { ...fe, diario: fe.diario.slice(-3) },
      bienestar,
    })}. Da como máximo 2 sugerencias breves y concretas de algo a lo que Josué podría prestar atención hoy o esta semana, basadas solo en estos datos. Si no ves nada claro que sugerir, dilo abiertamente en vez de forzar una.`;

  // Fase 2 del Calendario Universal — eventos de solo lectura calculados en cada render a partir
  // de Objetivos/Estudios/Entrenamiento/Productividad/Relación (ver calendarioIntegracion.js).
  // Mismo criterio de cálculo barato que `resumenesTodos`/`metricasCalculadas`: nunca se guarda,
  // se recalcula solo.
  //
  // Finalización del Calendario — Relación es el único módulo protegido de principio a fin en
  // toda la app, y el Calendario (igual que el Dashboard) no pide PIN para abrirse. Para que sus
  // fechas puedan aparecer en el Calendario sin ser una regresión de privacidad, solo se le pasan
  // los datos reales de Relación a `eventosDerivados` cuando el propio PIN de Relación ya está
  // desbloqueado en esta sesión (`estaDesbloqueado('area:relacion')`, el mismo comprobado más
  // abajo para abrir la pestaña) o cuando no existe ningún PIN configurado (en ese caso Relación
  // tampoco pide PIN para abrirse, así que no hay nada que proteger). Sin desbloquear, se pasa
  // `null` y ni un solo indicador de esas fechas llega al Calendario o al Dashboard.
  const relacionDesbloqueadaParaCalendario = !seguridad.pinHash || estaDesbloqueado('area:relacion');
  const derivadosCalendario = eventosDerivados({
    objetivos, estudios, calistenia, futbol, productividad, armario,
    relacion: relacionDesbloqueadaParaCalendario ? relacion : null,
    // EH F8, apartado 17 — las rutinas de pelo entran por el calendario que ya
    // existe. ⚠️ Necesitan un rango porque una rutina "cada 3 días" no tiene un
    // número finito de ocurrencias: se calcula una ventana de un año a cada
    // lado y no se materializa ninguna (regla 11).
    estiloHombre,
    desde: addDays(todayISO(), -365),
    hasta: addDays(todayISO(), 365),
    /* 🎂 Los cumpleaños, como las fechas de Relación: anclados en su fecha y repetidos cada año
       por `expandirRecurrentes`. Desactivado (o con Mente apagada), ninguno. */
    cumpleanos: cumpleanosActivo(personalizacion.ocultos) ? cumpleanos : null,
  });

  /* 🚨 DIST F1 — **ESTO ERA `renderContent()` Y AHORA RECIBE EL ID.**
     Mente y Organización tienen que pintar Fe, Relación, Bienestar digital,
     Tareas, Calendario y Horario **sin volver a escribir sus props**. Con dos
     sitios donde se construye la misma pantalla acabarían recibiendo cosas
     distintas —es el fallo que `test-borrados` existe para cazar: un manejador
     que se pasa en un camino y no en el otro—, así que hay **una sola
     definición** y dos llamadas: la pestaña y la agrupadora.
     ⚠️ Y por eso los `case` de los seis módulos agrupados **se quedan**: ya no
     tienen pestaña, pero un enlace directo del buscador o de Hoy sigue llegando
     y tiene que resolver. Quitarlos habría dejado esos enlaces en blanco. */
  /* 🗂 Horarios · Fase 3 — UNA definición de la pantalla de Horario (y de su editor) para «Horario» y para «Editar» de
     Mis horarios: si hubiera dos copias de estas props, un día una guardaría por un camino y la otra por otro.
     `extra` solo añade lo de Mis horarios (`editarHorarioId`, `onIrAMisHorarios`); `clave` remonta el editor al
     cambiar de horario. */
  const vistaHorario = (extra = {}, clave = undefined) => (
    <HorarioView
      key={clave}
      horarioTop={horarioTop}
      soloLectura={horarioSoloLectura}
      horarioCrudo={horarioCrudo}
      cargaFallida={cargaFallida('horarioTop')}
      guardia={guardiaHorario}
      onReintentarGuardia={() => { const g = guardiaHorarioRef.current; if (g) g.reintentar(); }}
      onEvaluarGuardia={(params) => { const g = guardiaHorarioRef.current; return g ? g.evaluar(params) : Promise.resolve(null); }}
      asignaturas={estudios.asignaturas || []}
      estudios={estudios} productividad={productividad} calendario={calendario}
      notificaciones={notificaciones}
      onCompletarTarea={toggleTarea}
      onReprogramarTarea={(id, fecha) => snapshotAndSave({
        productividad: { ...productividad, tareas: productividad.tareas.map((t) => (t.id === id ? { ...t, fecha } : t)) },
      })}
      accent={accent}
      onCambiar={(nuevo, opciones) => snapshotAndSave({ horarioTop: nuevo }, opciones)}
      onCrearHorario={(nuevo) => snapshotAndSave({ horarioTop: nuevo })}
      /* 🛡 E1 — el conflicto de edición (D2) y la entrega corta (D1). */
      escritor={escritorHorario}
      cambiosApartados={servicioCambiosApartados}
      onVerLoDeAhora={() => { const w = escritorHorarioRef.current; if (w) w.verLoDeAhora(); }}
      onDescartarMiCambio={() => { const w = escritorHorarioRef.current; return w ? w.descartarMiCambio({ confirmado: true }) : Promise.resolve({ ok: false }); }}
      onRetirarAparato={(aparato, motivo) => { const g = guardiaHorarioRef.current; return g ? g.retirarAparato(aparato, motivo) : Promise.resolve({ ok: false, motivo: 'sin_guardia' }); }}
      onResolverIncidencias={(ids, decision) => { const g = guardiaHorarioRef.current; return g ? g.resolverIncidencias(ids, decision) : Promise.resolve({ ok: false, motivo: 'sin_guardia' }); }}
      onReabrirResolucion={(id) => { const g = guardiaHorarioRef.current; return g ? g.reabrirResolucion(id) : Promise.resolve({ ok: false, motivo: 'sin_guardia' }); }}
      /* 🚨 AS F1 — escribir una clase puede tocar DOS almacenes: el horario
         y el catálogo compartido de asignaturas, cuando Josué escribe una
         que todavía no existía. Se guardan en **la misma llamada**: dos
         `snapshotAndSave` seguidos parten del mismo estado del cierre y el
         segundo borra lo que acaba de escribir el primero (E3 F26). */
      /* 🛡 E1-R · R3 — y con una asignatura nueva, en UNA operación protegida: sin ella, una clase podía
         guardarse apuntando a una asignatura que no llegó (el «Caso 4»). */
      onCambiarConAsignatura={(nuevo, asignaturaNueva) => (asignaturaNueva
        ? guardarOperacionProtegida({
          tipo: 'editar_horario', horario: nuevo,
          estudiosDespues: { ...estudios, asignaturas: [...(estudios.asignaturas || []), asignaturaNueva] },
          asunto: { asignaturaId: asignaturaNueva.id, nombre: asignaturaNueva.nombre || null, accion: 'crear' },
        })
        : snapshotAndSave({ horarioTop: nuevo }))}
      {...extra}
    />
  );

  const renderModulo = (id, nav = null) => {
    switch (id) {
      case 'hoy':
        return (
          <DashboardView
            perfil={perfil} sueno={sueno} calistenia={calistenia} futbol={futbol} fitness={fitness} economia={economia}
            relacion={relacion} favoritas={favoritasResueltas}
            productividad={productividad} estudios={estudios}
            /* ⚠️ Con los nombres escritos: la auditoría de ME F4 los busca literales. */
            /* ⚠️ EH F45 — tres colecciones, no dos: los "por probar" también van
               a la papelera desde esta fase. ⚠️ Y **con los tres nombres
               escritos**: la auditoría de ME F4 lee este archivo buscando el par
               módulo/colección, y con la variable no veía ninguno. */
            onEliminarPerfume={(coleccion, id) => {
              if (coleccion === 'perfumes') return eliminarConPapelera('perfumes', 'perfumes', id);
              if (coleccion === 'porProbar') return eliminarConPapelera('perfumes', 'porProbar', id);
              return eliminarConPapelera('perfumes', 'historial', id);
            }}
            rachas={rachasVistas}
            /* E3 F6 (HC F1, apartados 2, 17 y 20) — el resumen y el progreso del día se
               DERIVAN aquí de las entidades de siempre: ni una copia (apartados 24 y 25).
               Los apuntes son lo único nuevo que se guarda, porque no existía en ningún sitio. */
            resumenHoy={resumenDelDia(horarioTop, { productividad, calendario, salud, nutricion, calistenia, armario, estiloHombre, futbol })}
            progresoHoy={progresoDelDia(productividad)}
            apuntesHoy={apuntesDe(productividad)}
            onAddApunte={addApunteDelDia} onDeleteApunte={deleteApunteDelDia}
            /* Entrega 3 · F9 (HC F4) — el ＋ de Hoy escribe en las entidades de
               siempre (apartados 17, 18 y 28): `addTarea` y `addEvento`. Por eso
               lo creado aparece a la vez en Hoy, en la Agenda y en el Calendario
               sin nada que sincronizar (apartado 29). */
            onAddTarea={(t) => addTarea(nuevaTareaDeCalendario(t.texto, t.fecha, t.hora))}
            onAddEvento={(ev) => addEvento(eventoDesdeQuickAdd(ev))}
            // BI Fase 1 — el desplegable de situación de "Hoy" cambia el modo desde ahí mismo.
            // Es el MISMO interruptor que Personalización, no un segundo sistema (decisión D2-07).
            modo={personalizacion.modo} onSetModo={setModoApp}
            notificaciones={notificaciones}
            calendario={calendario} derivadosCalendario={derivadosCalendario}
            // Ampliación del Dashboard — Centro de Control: datos adicionales que el Dashboard
            // anterior no necesitaba (Salud, Objetivos, Nutrición) más los módulos de Nivel 3
            // (Diario, Negocio, Biblioteca, Fe, Bienestar — Relación ya se pasaba, solo para el
            // recordatorio discreto de siempre, nunca sus datos completos). `resumenes` reutiliza
            // el mismo cálculo ya hecho para los hubs (HubView), sin duplicar lógica ninguna.
            salud={salud} objetivos={objetivos} nutricion={nutricion}
            negocio={negocio} diario={diario} biblioteca={biblioteca} fe={fe} bienestar={bienestar}
            resumenes={resumenesTodos}
            dashboardOcultos={personalizacion.dashboardOcultos}
            modulosDesactivados={personalizacion.ocultos}
            onNavegar={navegarDesdeHoy}
            accent={accent}
          />
        );
      case 'sueno':
        return <SleepView sueno={sueno} onAdd={addSueno} onDelete={deleteRegistroSueno} accent={accent} foco={focoPara('sueno')} onFocoConsumido={consumirFoco} onAnalizar={asistenteDeModulo('sueno') ? () => abrirAsistenteCon('sueno', TEXTO_ANALIZAR_SUENO) : null} />;
      case 'entreno':
        /* FIT F1 — la misma entrada de siempre, con Fitness por fuera. (Las props de
           calistenia, fútbol y vídeos se quitaron el 2026-10-19 con su bloque.)
           🔓 **FIT F26 — y ya NO es de solo lectura.** El área de Progreso pasa a ser el
           diario visual entero: añadir varias, fecharlas, agruparlas por día, abrirlas,
           compararlas y borrarlas. ⚠️ **Siguen siendo las MISMAS** (`saludFotos`, el
           bucket `progreso`, las mismas funciones): no hay una segunda lista, y el bloque
           de Salud se queda donde está.
           🚨 **Y con la MISMA protección** (C-35): las fotos están detrás de
           `fotos_privadas` porque lo eligió Josué, así que la galería de Fitness recibe
           `onAddFoto`/`onDeleteFoto` **solo si está desbloqueada**. Una segunda puerta sin
           PIN sería saltarse su propia seguridad por la espalda. */
        return (
          <FitnessView
            fitness={fitness}
            /* 🔓 Fitness 4/8 — el día de hoy, que cambia a medianoche (§3.1). */
            hoy={diaDeHoy}
            fotos={saludFotos} rachas={rachasVistas}
            /* 🚨 FIT F26 (C-35), CORREGIDO EN LA F27 — **la misma puerta que
               Salud, y eso incluye poder abrirla**. Antes se pasaba `null` con
               el PIN puesto, así que la galería no se pintaba **y no había
               forma de desbloquearla desde aquí**: una pantalla a la que no se
               puede llegar nunca es exactamente lo que prohíbe la regla 8, y
               por eso el recorrido llevaba tres pasadas en rojo sin que se
               viera. Ahora Fitness recibe **las mismas cinco props que
               `HealthView`** y enseña su `PinGate`: una sola decisión de
               seguridad, leída de un solo sitio, y con salida. */
            onAddFoto={addFoto} onDeleteFoto={deleteFoto}
            protegidoFotos={seguridad.protectedActions.includes('fotos_privadas')}
            pinHash={seguridad.pinHash} pinSalt={seguridad.pinSalt}
            desbloqueadoFotos={estaDesbloqueado('accion:fotos_privadas')}
            onDesbloquearFotos={() => registrarDesbloqueo('accion:fotos_privadas')}
            onOlvidoPin={() => setRecuperandoPin(true)}
            onGuardarFitness={guardarFitness}
            onEliminarPlantilla={deletePlantillaFitness}
            onEliminarRutina={deleteRutinaFitness}
            soloLectura={fitnessSoloLectura}
            onEliminarSesion={deleteSesionFitness}
            onEliminarObjetivo={deleteObjetivoFitness}
            accent={accent} onIr={setTab}
            perfil={perfilFitness}
          />
        );
      case 'salud':
        // Fase de Seguridad Centralizada — "Ver fotos privadas de Salud" es la primera protección
        // de FUNCIÓN real (apartado 2), no de pantalla entera: antes HealthView protegía la
        // pestaña de fotos siempre, sin opción; ahora depende de `protectedActions`, con la
        // migración de carga activándola sola para no cambiar nada a quien ya tenía PIN.
        //
        // Entrega 3 · F30 (BN) — `perfil` llega para dos cosas, y ninguna es un dato nuevo: el
        // IMC (que ya salía del perfil en Hoy y en Ajustes, con la fórmula escrita a mano en las
        // dos) y las lesiones relevantes, que se ENSEÑAN dentro del Historial y se siguen
        // editando donde siempre, en Ajustes → Perfil. Ni una copia.
        return (
          <HealthView
            salud={salud} fotos={saludFotos} perfil={perfil}
            onAddMedida={addMedida} onAddHistorial={addHistorialMedico}
            onDeleteMedida={deleteMedida} onDeleteHistorial={deleteHistorialMedico}
            onAddFoto={addFoto} onDeleteFoto={deleteFoto}
            protegidoFotos={seguridad.protectedActions.includes('fotos_privadas')}
            pinHash={seguridad.pinHash} pinSalt={seguridad.pinSalt}
            desbloqueadoFotos={estaDesbloqueado('accion:fotos_privadas')}
            onDesbloquearFotos={() => registrarDesbloqueo('accion:fotos_privadas')}
            onOlvidoPin={() => setRecuperandoPin(true)}
            accent={accent}
          />
        );
      case 'nutricion':
        return (
          <NutritionView
            nutricion={nutricion} perfil={perfil} onAddComida={addComida} onDeleteComida={deleteComida}
            onActualizarComida={actualizarComida} onAddFavorito={addFavorito}
            onGuardarObjetivos={guardarObjetivosNutricion}
            onGuardarAlimentoPropio={guardarAlimentoPropio}
            onEliminarAlimentoPropio={eliminarAlimentoPropio}
            onAlternarFavoritoAlimento={alternarFavoritoAlim}
            onRegistrarFavorito={registrarFavorito} onEliminarFavorito={eliminarFavorito}
            onSetAgua={setAgua} onGuardarObjetivoAgua={guardarObjetivoAgua} accent={accent}
          />
        );
      case 'estudios':
        return (
          <EstudiosView
            estudios={estudios} sueno={sueno}
            /* 🚨 AS F2 — el horario se LEE para saber en cuántas clases se usa
               una asignatura antes de eliminarla. Nunca se escribe desde aquí:
               quien lo hace es `deleteAsignatura`, en una sola llamada. 🔓 R3 · H-13 — se le pasa
               también en solo lectura: una asignatura con clases ya no se borra a medias, y la
               pantalla tiene que saberlo para decir por qué y llevar a Horario. */
            horarioTop={horarioTop}
            horarioSoloLectura={!!horarioSoloLectura}
            /* 🛡 R3 · H-12 — las asignaturas con una operación viva llevan su marca. */
            asignaturasBloqueadas={bloqueosDeEstudios(escritorHorario ? escritorHorario.asuntos : null)}
            onIrAHorario={() => navegarDesdeHoy('horario')}
            onAddPrograma={addPrograma} onUpdateProgramas={updateProgramas} onDeletePrograma={deletePrograma}
            onAddAsignatura={addAsignatura} onUpdateAsignaturas={updateAsignaturas} onDeleteAsignatura={deleteAsignatura}
            onAddTema={addTema} onUpdateTemas={updateTemas} onDeleteTema={deleteTema}
            onAddEntrega={addEntrega} onUpdateEntregas={updateEntregas} onDeleteEntrega={deleteEntrega}
            onAddEvento={addEventoEstudio} onUpdateEventos={updateEventosEstudio} onDeleteEvento={deleteEventoEstudio}
            onUpdateExamenes={updateExamenes}
            onAddActividad={addActividadEstudio} onDeleteActividad={deleteActividadEstudio}
            objetivos={objetivos} onCrearObjetivoApp={crearObjetivoDeApp}
            onAddExamen={addExamen} onUpdateExamen={updateExamen} onDeleteExamen={deleteExamen}
            onAddHoras={addHoras} onDeleteHoras={deleteHorasEstudio} accent={accent}
            foco={focoPara('estudios')} onFocoConsumido={consumirFoco}
          />
        );
      case 'armario':
        return (
          <ArmarioView
            armario={armario}
            onAddPrenda={addPrenda} onUpdatePrenda={updatePrenda} onDeletePrenda={deletePrenda}
            onSubirFoto={subirFotoPrenda}
            onAddOutfit={addOutfit} onUpdateOutfit={updateOutfit}
            onDeleteOutfit={deleteOutfit} onDuplicarOutfit={duplicarUnOutfit}
            onAddUso={addUso} onUpdateUso={updateUso} onDeleteUso={deleteUso}
            accent={accent}
          />
        );
      // RA Fase 4 — el Centro de Rachas. Un módulo más, en el área Vida, junto a
      // Productividad, que es donde viven los hábitos. Nada de navegación paralela
      // (apartado 33): mismo hub, mismo botón de volver, mismas 5 pestañas.
      case 'rachas':
        return (
          <RachasView
            /* ⚠️ Con los nombres escritos: la auditoría de ME F4 los busca literales. */
            /* ⚠️ EH F45 — tres colecciones, no dos: los "por probar" también van
               a la papelera desde esta fase. ⚠️ Y **con los tres nombres
               escritos**: la auditoría de ME F4 lee este archivo buscando el par
               módulo/colección, y con la variable no veía ninguno. */
            onEliminarPerfume={(coleccion, id) => {
              if (coleccion === 'perfumes') return eliminarConPapelera('perfumes', 'perfumes', id);
              if (coleccion === 'porProbar') return eliminarConPapelera('perfumes', 'porProbar', id);
              return eliminarConPapelera('perfumes', 'historial', id);
            }}
            rachas={rachasVistas} gamificacion={gamificacion} habitos={productividad.habitos}
            accent={accent}
            onCrearRacha={crearNuevaRacha}
            onCompletarDia={completarDiaRacha}
            onDeshacerDia={deshacerDiaRacha}
            onEliminarRacha={borrarRacha}
            onEvaluar={evaluarGamificacion}
          />
        );
      // HT Fase 3 — el editor de horarios. Cada operación entra por
      // `snapshotAndSave`, así que guarda sola y el "Deshacer" global la cubre:
      // el editor no monta ni autoguardado ni historial propios.
      // EH Fase 1 — el espacio de Estilo de Hombre. Todavía SIN contenido en
      // los apartados: el enunciado lo prohíbe expresamente en esta fase, y la
      // pantalla lo dice en vez de abrir plaquitas vacías (regla 8).
      case 'estilo-hombre':
        return (
          <EstiloHombreView
            estiloHombre={estiloHombre}
            accent={accent}
            /* EH F3, apartado 7 — *"No preguntar información que JC Fitness ya
               conoce."* Se le PASA lo que ya existe para que el asistente lo lea
               y no lo pregunte. ⚠️ Nada de esto se copia dentro de
               `estiloHombre`: se mira y se olvida (F1, apartado 10). */
            /* 🔓 Fase 1C — y `fitness`: «Tu entrenamiento» lee los entrenamientos completados
               de Fitness (antes solo la calistenia, que ya no se puede registrar). Se lee y se
               olvida, como el resto: no entra en `estiloHombre` ni en su contexto de IA. */
            datosGlobales={{ perfil, salud, objetivos, calistenia, sueno, fitness }}
            /* EH F5, apartado 1 — la plaquita de Estilo y armario abre EL
               ARMARIO QUE YA EXISTE. ⚠️ Se pasa en solo lectura: aquí no se
               guarda ni una prenda (*"no crear un segundo sistema de ropa"*). */
            armario={armario}
            /* ⚠️ EH F28 — Objetivos llega en SOLO LECTURA. Aquí no se guarda ni
               un objetivo: el módulo devuelve un plan y guarda App.jsx. */
            objetivos={objetivos}
            /* ⚠️ EH F28, apartado 2 — *"se abrirá el sistema global de
               objetivos. No crear una pantalla paralela."* Se usa la ÚNICA
               navegación con deep-link de la app, la misma del Centro de
               Control: `ObjectivesView` ya sabe destacar el `foco.id`. */
            onIr={(destino, foco) => navegarDesdeHoy(destino, foco)}
            onCambiar={(nuevo) => snapshotAndSave({ estiloHombre: nuevo })}
            /* ⚠️ **EH F36, apartados 5 y 6** — *"utilizar 🗑️ Eliminados
               recientemente para poder recuperarlos"*. La pantalla devuelve el
               PLAN —qué elementos se van—, y aquí se ejecuta por la ÚNICA puerta
               de borrado de la app (ME F3), uno a uno, para que cada uno se
               pueda recuperar por separado. Mismo reparto que la F26. */
            onEliminarDatosEH={(elementos) => {
              (elementos || []).forEach((x) => eliminarConPapelera(x.modulo, x.coleccion, x.id));
            }}
            /* EH F15, apartado 13 — borrar un registro de piel va a "Eliminados
               recientemente", la papelera que ya existe. Por eso lo maneja
               App.jsx, que es quien la tiene, y no la pantalla. */
            /* ⚠️ Por `eliminarConPapelera`, la ÚNICA puerta de borrado de la
               app (ME F3), no por un atajo: así la auditoría de ME F4 ve el
               borrado y lo empareja con su entrada del catálogo. */
            onEliminarRegistro={(id) => eliminarConPapelera('skincare', 'registros', id)}
            /* 🐛 EH F45, apartado 8 — las dos rutinas que se borraban sin papelera.
               Los "por probar" entran por `onEliminarPerfume`, que ya recibe la
               colección. */
            onEliminarRutinaPiel={(id) => eliminarConPapelera('skincare', 'rutinas', id)}
            onEliminarRutinaPelo={(id) => eliminarConPapelera('pelo', 'rutinas', id)}
            onEliminarRegistroBarba={(id) => eliminarConPapelera('barba', 'registros', id)}
            onEliminarRutinaBarba={(id) => eliminarConPapelera('barba', 'rutinas', id)}
            /* ⚠️ EH F19 — las dos de Higiene y Cuidado corporal, **con su nombre
               escrito**, no con el módulo como variable: la auditoría de ME F4
               lee este archivo buscando el par módulo/colección, y con una
               variable no habría visto ninguna de las dos. */
            onEliminarRutinaCuerpo={(modulo, id) => (modulo === 'higiene'
              ? eliminarConPapelera('higiene', 'rutinas', id)
              : eliminarConPapelera('cuerpo', 'rutinas', id))}
            /* ⚠️ EH F22 — las dos suyas, también con su nombre escrito: la
               auditoría de ME F4 lee este archivo buscando el par. */
            onEliminarRutinaMP={(id) => eliminarConPapelera('higiene', 'rutinasManosPies', id)}
            onEliminarRegistroMP={(id) => eliminarConPapelera('higiene', 'registrosManosPies', id)}
            /* ⚠️ Las tres, con su nombre escrito: la auditoría de ME F4 comprueba
               sobre el código que toda colección del catálogo tenga un borrado
               de verdad, y una colección pasada como variable no se ve. */
            onEliminarSonrisa={(coleccion, id) => {
              if (coleccion === 'rutinas') return eliminarConPapelera('sonrisa', 'rutinas', id);
              if (coleccion === 'revisiones') return eliminarConPapelera('sonrisa', 'revisiones', id);
              return eliminarConPapelera('sonrisa', 'registros', id);
            }}
            /* ⚠️ Con los nombres escritos: la auditoría de ME F4 los busca literales. */
            /* ⚠️ EH F45 — tres colecciones, no dos: los "por probar" también van
               a la papelera desde esta fase. ⚠️ Y **con los tres nombres
               escritos**: la auditoría de ME F4 lee este archivo buscando el par
               módulo/colección, y con la variable no veía ninguno. */
            onEliminarPerfume={(coleccion, id) => {
              if (coleccion === 'perfumes') return eliminarConPapelera('perfumes', 'perfumes', id);
              if (coleccion === 'porProbar') return eliminarConPapelera('perfumes', 'porProbar', id);
              return eliminarConPapelera('perfumes', 'historial', id);
            }}
            /* ⚠️ EH F26 — los dos, con su nombre escrito, por lo mismo. */
            onEliminarAccesorio={(coleccion, id) => (coleccion === 'accesorios'
              ? eliminarConPapelera('accesorios', 'accesorios', id)
              : eliminarConPapelera('accesorios', 'deseos', id))}
            /* ⚠️ EH F26 — el ÚNICO sitio que escribe la prenda de un accesorio, y
               lo hace en el ARMARIO: el módulo decide, App.jsx —que es el dueño
               de los dos almacenes— guarda. Mismo reparto que `gestionModulos`
               con `estiloDeHombre`. */
            /* ⚠️ EH F27 — con el nombre escrito: la auditoría de ME F4 los busca
               literales sobre el código de App.jsx. */
            onEliminarGusto={(id) => eliminarConPapelera('gustos', 'entradas', id)}
            onGuardarAccesorio={({ estado: nuevo, armario: nuevoArmario }) => snapshotAndSave({
              ...(nuevo ? { estiloHombre: nuevo } : {}),
              ...(nuevoArmario ? { armario: nuevoArmario } : {}),
            })}
            /* ⚠️ EH F28 — el objetivo va a OBJETIVOS y aquí solo queda su id.
               Los dos almacenes en un solo guardado, como los accesorios. */
            onGuardarObjetivo={({ estado: nuevo, objetivos: nuevosObjetivos }) => snapshotAndSave({
              ...(nuevo ? { estiloHombre: nuevo } : {}),
              ...(nuevosObjetivos ? { objetivos: nuevosObjetivos } : {}),
            })}
            /* ⚠️ **EH F39, apartado 3** — el único sistema global que Estilo de
               hombre no había tocado nunca. La tarea vive en Productividad y
               aquí solo queda su id; los dos almacenes, en un solo guardado. */
            productividad={productividad}
            onGuardarTarea={(plan) => {
              const r = aplicarTarea(estiloHombre, productividad, plan, { confirmado: true });
              if (r) snapshotAndSave({ estiloHombre: r.estiloHombre, productividad: r.productividad });
            }}
            rachas={rachasVistas}
          />
        );

      case 'horario':
        /* 🗂 Horarios · Fase 3 — el acceso directo a Mis horarios (`docs/20` §2.2). Dentro de Organización, por la
           agrupadora (`nav.abrir`); desde un enlace directo, por la pila de siempre. */
        return vistaHorario({ onIrAMisHorarios: () => (nav ? nav.abrir('mis_horarios') : setTab('mis_horarios')) });
      case 'mis_horarios':
        /* 🗂 Horarios · Fase 3 — «Mis horarios» (`docs/20` §7). «Editar» abre `vistaHorario`, o sea el MISMO editor
           con las MISMAS props que «Horario» (una sola definición), sobre ese horario.
           🛡 Paso 4 — Activar, Desactivar, Archivar, Recuperar y Duplicar se guardan por el MISMO camino que cada cambio
           del editor (`onCambiar` de `vistaHorario`): `snapshotAndSave({ horarioTop })` → el escritor protegido (DEP-35),
           con su paso de Deshacer y su rechazo en solo lectura. Ningún camino nuevo de escritura. */
        return (
          <MisHorariosView
            horarioTop={horarioTop} hoy={todayISO()} accent={accent} soloLectura={horarioSoloLectura}
            editor={(horarioId) => vistaHorario({ editarHorarioId: horarioId }, horarioId)}
            onIrAAgenda={() => (nav ? nav.abrir('horario') : setTab('horario'))}
            onCambiar={(nuevo) => snapshotAndSave({ horarioTop: nuevo })}
            asignaturas={estudios.asignaturas || []}
            escritor={escritorHorario}
            /* 🕰 Paso 8 — las versiones: el historial que ya existía; el horario recuperado, por el mismo `onCambiar`. */
            historial={historialDeVersiones()}
            /* 🗂 Fase 4 — guardar el borrador: el horario y sus asignaturas nuevas en UNA operación (E3 F26, DEP-35). */
            onGuardarBorrador={guardarBorradorDeHorario}
          />
        );
      case 'negocio':
        return <BusinessView negocio={negocio} onAddProyecto={addProyecto} onUpdateProyecto={updateProyecto} onDeleteProyecto={deleteProyecto} accent={accent} />;
      case 'productividad':
        return (
          <ProductivityView
            productividad={productividad}
            onAddHabito={addHabito} onUpdateHabito={updateHabito} onDeleteHabito={deleteHabito}
            onAddRutina={addRutina} onUpdateRutina={updateRutina} onDeleteRutina={deleteRutina}
            onCambiarEjecucionRutina={cambiarEjecucionRutina} onRegistrarEjecucionRutina={registrarEjecucionRutina}
            onAddTarea={addTarea} onUpdateTarea={updateTarea} onToggleTarea={toggleTarea} onDeleteTarea={deleteTarea}
            onAddMeta={addMeta} onUpdateMeta={updateMeta} onDeleteMeta={deleteMeta}
            onCompletarPomodoro={completarPomodoro}
            onGuardarConfigPomodoro={guardarConfigPomodoro}
            onCambiarSesionPomodoro={cambiarSesionPomodoro}
            onFinalizarSesionPomodoro={finalizarSesionPomodoro}
            /* 🚨 E3 F23 (PR F1) — Objetivos entra en Productividad. Sus datos
               siguen en la clave `objetivos` de siempre y sus manejadores son
               los mismos que tenía su `case`: lo que cambia es dónde se abre. */
            objetivos={objetivos}
            onAddObjetivo={addObjetivo} onUpdateObjetivo={updateObjetivo} onDeleteObjetivo={deleteObjetivo}
            onRevisionHecha={marcarRevisionHecha}
            onGuardarListaObjetivos={guardarListaObjetivos}
            /* 🚨 DIST F1 — Rachas entra en Productividad y sale por la misma
               puerta que los paneles de Mente y Organización: `renderModulo`.
               Una sola definición de sus props, no una copia aquí. */
            renderRachas={() => renderModulo('rachas')}
            /* ⚠️ Y las rachas también como DATO: el contador de la plaquita lee
               `datos[app.de]`, así que sin esto se pintaría sin decir cuántas hay. */
            rachas={rachasVistas}
            /* Y lo que ya no vive aquí (Tareas) se manda a su sitio en vez de
               abrirse en blanco. `setTab` basta: `areaDeModulo` sabe que Tareas
               cuelga de Organización, así que la barra de volver aparece. */
            onIrAModulo={setTab}
            accent={accent}
            foco={focoPara('productividad')} onFocoConsumido={consumirFoco}
          />
        );
      /* 🚨 DIST F1 — **TAREAS SALE DE PRODUCTIVIDAD Y ENTRA EN ORGANIZACIÓN**
         (Josué: *"Tareas debe quedar dentro de Organización, no dentro de
         Productividad"*), y 🔓 **eso cierra la C-31**, que llevaba abierta desde
         el 2026-09-12 justo por no saber cómo partir ese lanzador sin romperlo.
         ⚠️ **`TareasTab` NO se ha reescrito: se ha exportado.** Es la misma
         pantalla de la E3 F26, con sus mismos manejadores, y sigue leyendo
         `productividad.tareas` — la única fuente que miran Hoy, la Agenda, el
         Calendario y la vista semanal. Lo que se mueve es por dónde se entra.
         ⚠️ Y «Concentrarme» sigue existiendo: arranca **el Pomodoro que ya hay**
         y lleva allí con un `foco`, en vez de un segundo temporizador (regla 8 —
         quitar el botón habría sido perder una función que él tiene). */
      case 'tareas':
        return (
          <TareasTab
            tareas={productividad.tareas}
            onAdd={addTarea} onUpdate={(t) => snapshotAndSave({
              productividad: { ...productividad, tareas: productividad.tareas.map((x) => (x.id === t.id ? t : x)) },
            })}
            onToggle={toggleTarea} onDelete={deleteTarea}
            onConcentrarse={concentrarseDesdeOrganizacion}
            accent={accent}
            foco={focoPara('tareas')} onFocoConsumido={consumirFoco}
          />
        );
      case 'calendario':
        return (
          <CalendarView
            calendario={calendario} derivados={derivadosCalendario}
            onAdd={addEvento} onUpdate={updateEvento} onDelete={deleteEvento}
            onAbrirModulo={setTab}
            accent={accent}
            /* E3 F7 (HC F2) — la agenda de un día se arma de las fuentes originales, y
               completar desde ahí marca LA MISMA tarea que Hoy y Productividad
               (apartados 14 y 25): `toggleTarea`, no una copia. */
            horarioTop={horarioTop} productividad={productividad}
            salud={salud} nutricion={nutricion} calistenia={calistenia} futbol={futbol}
            onCompletarTarea={toggleTarea}
            /* E3 F8 (HC F3) — crear una tarea desde el Calendario es crear UNA TAREA DE
               PRODUCTIVIDAD (apartados 18, 30 y 31): la misma `addTarea` de siempre, así
               que aparece a la vez en el Calendario, en la Agenda y en Hoy. */
            onAddTarea={addTarea}
            /* E3 F9 (HC F4) — cambiar fecha/hora (11 y 12), eliminar (13) y
               deshacer (14). ⚠️ `eliminarConPapelera` es la ÚNICA puerta de
               borrado (ME F3) y `undo` el histórico de diez pasos que ya
               existía: ni una segunda pila, ni un segundo borrado. */
            onUpdateTarea={(t) => snapshotAndSave({
              productividad: { ...productividad, tareas: productividad.tareas.map((x) => (x.id === t.id ? t : x)) },
            })}
            onDeleteTarea={deleteTarea}
            onDeshacer={undo}
            foco={focoPara('calendario')} onFocoConsumido={consumirFoco}
          />
        );
      case 'diario':
        return (
          <DiaryView
            diario={diario} onAdd={addEntradaDiario} onUpdate={updateEntradaDiario} onDelete={deleteEntradaDiario}
            accent={accent}
          />
        );
      case 'fe':
        return (
          <FaithView
            fe={fe}
            onAddServicio={addServicioFe} onDeleteServicio={deleteServicioFe}
            onAddEvento={addEventoFe} onDeleteEvento={deleteEventoFe}
            onAddDiarioFe={addDiarioFe} onDeleteDiarioFe={deleteDiarioFe}
            onAddObjetivoFe={addObjetivoFe} onUpdateObjetivoFe={updateObjetivoFe} onDeleteObjetivoFe={deleteObjetivoFe}
            accent={accent}
          />
        );
      case 'biblioteca':
        return (
          <LibraryView
            biblioteca={biblioteca} archivos={bibliotecaArchivos}
            onAddArchivo={addArchivoBiblioteca} onDeleteArchivo={deleteArchivoBiblioteca}
            /* 🚨 **`addApunte`, no `addApunteDelDia`** (corregido en E3 F16).
               Desde la E3 F6 esta línea pasaba los apuntes de **Productividad**,
               así que guardar una nota en la Biblioteca escribía el objeto entero
               en `productividad.apuntes` —donde se espera un texto— y su botón de
               eliminar buscaba el id en la lista equivocada, sin borrar nada y sin
               un solo error por pantalla.

               Y del otro lado, `addApunte` y `deleteApunte` **llevaban desde
               entonces sin que nadie los llamara**: la firma del proyecto — *"una
               función que nadie llama no falla nunca"*. No lo vieron ni el build,
               ni el renderizado, ni las pruebas de Node. */
            onAddApunte={addApunte} onDeleteApunte={deleteApunte} onUpdateApunte={updateApunte}
            onAddEnlace={addEnlace} onDeleteEnlace={deleteEnlace} onUpdateEnlace={updateEnlace}
            /* E3 F16 (BL F1) — las tres listas nuevas del lanzador. Escriben en la
               misma clave `biblioteca` y se borran por la única puerta que hay,
               `eliminarConPapelera` (ME F3): vuelven de Eliminados recientemente. */
            onAddLibro={addLibro} onDeleteLibro={deleteLibro} onUpdateLibro={updateLibro}
            onSubirPortada={subirPortadaLibro} onBorrarPortada={borrarPortadaLibro}
            onAddIdea={addIdea} onDeleteIdea={deleteIdea} onUpdateIdea={updateIdea} onConvertirIdea={convertirIdeaEn}
            onAddDocumento={addDocumento} onDeleteDocumento={deleteDocumento} onUpdateDocumento={updateDocumento}
            onAddColeccion={addColeccion} onDeleteColeccion={deleteColeccion}
            onUpdateColeccion={updateColeccion} onSetColecciones={setColecciones}
            accent={accent}
          />
        );
      case 'relacion':
        return (
          <RelationView
            relacion={relacion}
            onUpdateNombre={updateNombrePareja}
            onAddFecha={addFechaImportante}
            onUpdateFecha={updateFechaImportante}
            onDeleteFecha={deleteFechaImportante}
            /* NAV F3 — el Álbum. ⚠️ Si una de estas tres no se pasara, la
               pantalla se pintaría perfecta y el botón no haría nada: es el
               fallo de `onDeleteMovimiento` en Economía, que `test-borrados`
               existe para cazar. */
            onSubirFotoAlbum={subirFotoAlbum}
            onFirmarFotoAlbum={firmarFotoAlbum}
            onBorrarFotoAlbum={borrarFotoAlbum}
            accent={accent}
          />
        );
      /* 🎂 2026-10-18 — la cuarta sección de Mente. Su `case` es el que pide la agrupadora y el que
         abre «Abrir en Cumpleaños» desde el Calendario. Desactivada, lo dice y no se pinta. */
      case 'cumpleanos':
        return (
          <CumpleanosView
            cumpleanos={cumpleanos} desactivado={!cumpleanosActivo(personalizacion.ocultos)}
            onAdd={addCumpleanos} onUpdate={updateCumpleanos} onDelete={deleteCumpleanos}
            accent={accent}
          />
        );
      case 'bienestar':
        return (
          <WellbeingView
            bienestar={bienestar}
            onAddRegistro={addRegistroTiempoUso} onDeleteRegistro={deleteRegistroTiempoUso}
            onAddReflexion={addReflexionBienestar} onDeleteReflexion={deleteReflexionBienestar}
            onCompletarSesion={completarSesionConcentracion}
            accent={accent}
          />
        );
      /* NAV F1 — 🚨 **un solo `case` donde había tres.** Estadísticas,
         Predicciones y Logros se abren desde dentro de Números, y `NumbersView`
         **renderiza las tres vistas de siempre tal cual**: no se ha copiado ni
         una línea de su contenido (E3 F23 con Productividad, E3 F16 con la
         Biblioteca).
         ⚠️ Recibe el estado que necesitan las tres juntas, y ni un campo más:
         lo que llega aquí es exactamente lo que llegaba a cada una por separado. */
      case 'numeros':
        return (
          <NumbersView
            sueno={sueno} estudios={estudios} diario={diario} calistenia={calistenia} fitness={fitness}
            objetivos={objetivos} productividad={productividad} salud={salud}
            economia={economia} bienestar={bienestar} fe={fe} nutricion={nutricion}
            accent={accent}
          />
        );
      case 'economia':
        return (
          /* 🚨 Entrega 3 · F1, apartado 2 — `onDeleteMovimiento` FALTABA aquí, y ese era el
             fallo entero: `FinanceView` la declara en su firma y la llama en el `onClick` de
             la papelera, así que sin esta línea el botón lanzaba un
             `TypeError: onDeleteMovimiento is not a function` y en pantalla no pasaba nada.
             `deleteMovimiento` existía desde ME F3 y va por `eliminarConPapelera`, la única
             puerta: recalcula el saldo, persiste y deja el movimiento recuperable.
             `scripts/test-borrados.mjs` revisa ahora los 129 botones de eliminar de la app
             para que esto no pueda volver a pasar en silencio. */
          <FinanceView
            economia={economia} onAddMovimiento={addMovimiento} onDeleteMovimiento={deleteMovimiento}
            onUpdateHucha={updateHucha} onUpdateEconomia={updateEconomia} accent={accent}
            foco={focoPara('economia')} onFocoConsumido={consumirFoco}
          />
        );
      case 'ajustes': {
        // Fase A1 — Ajustes pasa a ser un único centro de categorías (ver SettingsView.jsx):
        // ya no se apilan SettingsView + PersonalizationView, SettingsView reenvía las props
        // de personalización a la categoría interna "Pantalla principal" que envuelve
        // PersonalizationView sin tocarla.
        // Fase de Seguridad Centralizada — 'exportar_datos' y 'eliminar_datos' son las otras dos
        // acciones protegibles ya cableadas de verdad (apartado 2): si Josué las activa en
        // Seguridad, exportar o borrar datos por categoría pide primero el PIN actual, igual que
        // cualquier otra acción sensible — mismo `pedirVerificacionPin` que usa todo lo demás.
        const exportarProtegido = seguridad.protectedActions.includes('exportar_datos');
        const eliminarProtegido = seguridad.protectedActions.includes('eliminar_datos');
        /* ⚠️ **EH F34, apartado 14** — *"Estilo de hombre debe incluir sus datos
           dentro de esa exportación"*. Se pasa **aparte de `currentState`**, no
           dentro: ese objeto es también el contexto que se le manda a la IA, y
           el perfil de piel tiene escrito que **no viaja a la IA** (EH F13,
           apartado 17). Meterlo en `currentState` habría sido más corto y habría
           filtrado a la IA todo Estilo de hombre de una vez. */
        /* FIT F41, apartado 29 — Fitness entra igual, aparte. Las fotos de
           progreso solo como referencia y **solo si no están detrás del PIN**
           (C-35): con `fotos_privadas` puesto, la exportación no las nombra. */
        const fotosExportables = seguridad.protectedActions.includes('fotos_privadas') ? null : saludFotos;
        const paraExportar = { ...currentState, estiloHombre, fitness, fotosFitness: fotosExportables, cumpleanos };
        const exportarCSVProtegido = () => {
          const ejecutar = () => exportCSV(paraExportar);
          if (exportarProtegido) pedirVerificacionPin('Confirma tu PIN para exportar tus datos.', ejecutar); else ejecutar();
        };
        const exportarXLSXProtegido = () => {
          const ejecutar = () => exportXLSX(paraExportar);
          if (exportarProtegido) pedirVerificacionPin('Confirma tu PIN para exportar tus datos.', ejecutar); else ejecutar();
        };
        const borrarDatosModuloProtegido = (id) => {
          const ejecutar = () => borrarDatosModulo(id);
          if (eliminarProtegido) pedirVerificacionPin('Confirma tu PIN para eliminar estos datos.', ejecutar); else ejecutar();
        };
        return (
          <SettingsView
            /* Entrega 3 · F12 (HC F7) — añadir un calendario desde su archivo.
               ⚠️ Los eventos entran en `calendario.eventos`, la lista de siempre:
               ni una tabla nueva ni una copia (apartados 13, 22 y 23). */
            calendario={calendario}
            onImportarEventos={(evs) => snapshotAndSave({
              calendario: { ...calendario, eventos: [...calendario.eventos, ...evs] },
            })}
            foco={focoPara('ajustes')} onFocoConsumido={consumirFoco}
            perfil={perfil} onUpdatePerfil={updatePerfil} accent={accent} onUpdateAccent={updateAccent}
            onPreviewAccent={setAccent}
            historialColor={historialColor} onRegistrarColorReciente={registrarColorReciente} onToggleFavoritoColor={toggleFavoritoColor}
            temaPersonalizado={temaPersonalizado} onUpdateTemaPersonalizado={updateTemaPersonalizado}
            onPreviewTemaPersonalizado={setTemaPersonalizado}
            temasGuardados={temasGuardados}
            onAplicarConjuntoTema={aplicarConjuntoTema}
            onRestablecerTemaOficial={restablecerTemaOficial}
            onGuardarTemaComoNuevo={guardarTemaComoNuevo}
            onRenombrarTemaGuardado={renombrarTemaGuardado}
            onDuplicarTemaGuardado={duplicarTemaGuardado}
            onEliminarTemaGuardado={eliminarTemaGuardado}
            onImportarTemaGuardado={importarTemaGuardado}
            apariencia={apariencia} onUpdateApariencia={updateApariencia}
            onSubirFotoFondo={subirFotoFondo} urlFotoFondo={urlFotoFondo}
            onFirmarFotoFondo={firmarFotoFondo}
            onGuardarPreset={guardarPreset} onCambiarPresets={cambiarPresets} onAplicarPreset={aplicarPresetCompleto}
            onEliminarPreset={eliminarPreset}
            notificaciones={notificaciones} onUpdateNotificaciones={updateNotificaciones}
            audio={audio} onUpdateAudio={updateAudio}
            seguridad={seguridad} onUpdateSeguridad={updateSeguridad} userId={uidUser}
            areasProtegibles={AREAS_PROTEGIBLES}
            onToggleAreaProtegida={toggleAreaProtegida}
            onToggleAccionProtegida={toggleAccionProtegida}
            onIniciarCrearPin={iniciarCreacionPin}
            onIniciarCambioPin={iniciarCambioPin}
            onIniciarDesactivarPin={iniciarDesactivarPin}
            modulosBorrables={Object.entries(RESET_MODULOS).map(([id, cfg]) => ({ id, label: cfg.label }))}
            onBorrarDatosModulo={borrarDatosModuloProtegido}
            onExportCSV={exportarCSVProtegido} onExportXLSX={exportarXLSXProtegido}
            onUndo={undo} canUndo={history.length > 0}
            cambiosApartados={servicioCambiosApartados} escritorHorario={escritorHorario} horarioSoloLectura={!!horarioSoloLectura}
            onSignOut={signOut}
            areas={AREAS_NAV}
            modulos={moreNavOrdenadoConIconos}
            personalizacion={personalizacion}
            onMove={moverModuloNav}
            onToggleOculto={toggleOcultoModulo}
            papelera={papelera}
            relacionDesbloqueada={!seguridad.pinHash || estaDesbloqueado('area:relacion')}
            onRestaurarPapelera={restaurarDePapelera}
            onEliminarDefinitivo={eliminarDefinitivo}
            onVaciarPapelera={vaciarPapelera}
            onSetRetencionPapelera={setRetencionPapelera}
            onToggleDashboard={toggleDashboardModulo}
            onAplicarPerfil={aplicarPerfilModulos}
            onSetIcono={setIconoModulo}
            onTogglePinExtra={toggleAreaProtegida}
            onToggleFavorita={toggleFavoritaMetrica}
            onMoveFavorita={moverFavoritaMetrica}
            modo={personalizacion.modo}
            onSetModo={setModoApp}
          />
        );
      }
      default:
        return null;
    }
  };

  /* 🚨 DIST F1 — **EL PIN DE RELACIÓN, AHORA QUE RELACIÓN NO TIENE PESTAÑA.**
     Hasta esta fase lo ponía `areaProtegida` mirando `tab === 'relacion'` (ver
     unas líneas más abajo). Al meterla dentro de Mente la pestaña pasa a ser
     `mente`, así que **esa comprobación habría dejado de disparar y el módulo
     privado de Josué se habría abierto solo**, sin que fallara nada visible:
     la regla 6 rota en silencio, que es la peor forma de romperla.
     Así que la protección se aplica **al panel**, con la misma clave de sesión
     (`area:relacion`) y el mismo `PinGate` de siempre — ni un segundo sistema de
     PIN, ni una segunda lista de desbloqueos. Y quien decide si hace falta es
     `appProtegida()`, el catálogo: nadie lo deduce mirando el id. */
  const protegerPanel = (appId, nodo) => {
    if (!appProtegida(appId)) return nodo;
    const clave = `area:${appId}`;
    if (!seguridad.pinHash || estaDesbloqueado(clave)) return nodo;
    return (
      <PinGate
        pinHash={seguridad.pinHash} pinSalt={seguridad.pinSalt} accent={accent}
        desbloqueado={estaDesbloqueado(clave)}
        onDesbloquear={() => registrarDesbloqueo(clave)}
        onOlvidoPin={() => setRecuperandoPin(true)}
      >
        {nodo}
      </PinGate>
    );
  };

  const renderContent = () => {
    // Fase N1 — hubs de área: al pulsar Bienestar/Vida/Gestión en la barra inferior se llega
    // aquí primero, nunca directo a un módulo (ver AREAS_NAV arriba). Las tarjetas llaman a
    // setTab(id) con el id del módulo real, que sigue resolviendo exactamente igual que siempre
    // en `renderModulo`, sin tocar ninguna vista existente.
    if (tab.startsWith('area-')) {
      const area = AREAS_NAV.find((a) => a.id === tab);
      return (
        <HubView
          area={area} modulos={catalogoConIconos} personalizacion={personalizacion}
          resumenes={resumenesTodos} accent={accent} onOpenModulo={setTab} vieneDe={vieneDe}
        />
      );
    }
    /* 🚨 DIST F1 — Mente y Organización. **`panelDe` es `renderModulo`**, o sea
       exactamente la misma definición que usa la pestaña: no hay una segunda
       copia de las props de ninguna de las seis pantallas. */
    const grupo = agrupador(tab);
    if (grupo) {
      return (
        <AgrupadorView
          grupo={grupo}
          panelDe={renderModulo}
          protegerPanel={protegerPanel}
          /* 🗂 Horarios · Fase 3 — la línea de «Mis horarios» en Organización («2 activos», `docs/20` §2.1). Las
             demás plaquitas siguen con su descripción. */
          lineas={grupo.id === 'organizacion' ? { mis_horarios: lineaDeMisHorarios(horarioTop, todayISO()) } : {}}
          ocultos={personalizacion.ocultos}
          accent={accent}
        />
      );
    }
    return renderModulo(tab);
  };

  // Fase de Seguridad Centralizada — sustituye a "Fase 19: Relación siempre + personalizacion.
  // pinExtra" por la lista única `seguridad.protectedAreas` (más 'relacion', que sigue especial,
  // siempre protegida, sin poder quitarla — ni siquiera pasa por `toggleAreaProtegida`). La clave
  // `area:<tab>` del mapa de sesiones temporales identifica esta sección en `desbloqueosPin`
  // (apartado 6); sin PIN configurado nada se pide, exactamente igual que con el sistema anterior.
  const areaProtegida = tab === 'relacion' || seguridad.protectedAreas.includes(tab);
  const necesitaPin = !!seguridad.pinHash && areaProtegida && !estaDesbloqueado(`area:${tab}`);
  // Fase N1/N2 — si `tab` es un módulo (no "hoy" ni un hub), se llegó ahí desde un hub de área:
  // se añade una barra "volver a {Área}" arriba y una entrada con deslizamiento suave. `key={tab}`
  // fuerza que la animación se repita cada vez que cambias de módulo (si no, React reutiliza el
  // mismo nodo del DOM y la animación CSS solo se ve la primera vez). Fase N2: la barra "volver"
  // lleva además su propia animación más corta (`back-bar`) por encima de la del contenedor
  // (`module-enter`) — ambas se combinan porque son transforms independientes de padre e hijo —
  // para que se sienta como una capa que ya estaba fija ahí, no como si arrastrara con el resto.
  const esHub = tab.startsWith('area-');
  const enModulo = tab !== 'hoy' && !esHub;
  const renderTab = () => {
    const contenido = necesitaPin ? (
      <PinGate
        pinHash={seguridad.pinHash} pinSalt={seguridad.pinSalt} accent={accent}
        desbloqueado={estaDesbloqueado(`area:${tab}`)}
        onDesbloquear={() => registrarDesbloqueo(`area:${tab}`)}
        onOlvidoPin={() => setRecuperandoPin(true)}
      >
        {renderContent()}
      </PinGate>
    ) : renderContent();
    /* 🎬 MS F2 — TODAS LAS PANTALLAS VAN EN EL MISMO CONTENEDOR, NO SOLO LOS MÓDULOS. Hasta la F2
       solo un módulo con a dónde volver llevaba `module-enter`; Inicio y los hubs aparecían de golpe,
       y volver deslizaba desde la derecha como si se entrara otra vez. Ahora el contenedor lleva la
       clase de SU tipo de navegación (`claseDeNavegacion`), `key={tab}` para que cada pantalla
       nueva sea un nodo nuevo (si no, React reutiliza el mismo y la animación solo se vería la
       primera vez), y el `ref` con el que `useNavegacionEnLaPagina` le pone el scroll y el foco.
       `tabIndex={-1}` es solo para poder recibir el foco al navegar, nunca con el tabulador.
       🐛 Y un LÍMITE DE ERROR por pantalla (apartado 18): fuera de Fitness, un fallo al pintar
       dejaba la aplicación en blanco y sin barra de abajo para salir. `AreaSegura` (FIT F36) es
       el mismo, con su «Reintentar», y se limpia al cambiar de pantalla (`clave`). */
    /* MS F7 — si la pantalla crece desde su tarjeta, el contenedor NO lleva además la entrada desde la
       derecha (`module-enter`): serían dos movimientos para la misma llegada. Solo se pregunta (sin
       gastar el origen): lo gasta `useContenedorDesdeOrigen` al animar. En Reducido no hay recorte, y
       entonces sí la entrada de siempre, que ya es un fundido. */
    const claveContinuidad = `${tab}|${claveDeScroll(pilaNav)}|${tipoNav}`;
    if (continuidadDeLaPantalla.current.clave !== claveContinuidad) {
      continuidadDeLaPantalla.current = { clave: claveContinuidad, desde: tipoNav === 'entrar' && hayOrigen(`pantalla:${tab}`) && !contextoDelDocumento().reducido && contextoDelDocumento().espacial };
    }
    const desdeTarjeta = continuidadDeLaPantalla.current.desde;
    const nombrePantalla = tab === RAIZ_NAV ? 'Inicio'
      : (AREAS_NAV.find((a) => a.id === tab)?.label || MORE_NAV.find((m) => m.id === tab)?.label || 'esta pantalla');
    const protegido = (
      <AreaSegura clave={tab} nombre={nombrePantalla} accent={accent} texto="Las demás pantallas y la barra de abajo siguen funcionando, y tus datos no se han tocado.">
        {contenido}
      </AreaSegura>
    );
    /* MS F12 (apartados 9 y 26) — la pantalla tiene nombre (`role="region"` y `aria-label`: es lo que lee
       VoiceOver cuando la navegación le pone el foco, F2) y un aviso educado dice a dónde se ha llegado.
       El aviso va FUERA del contenedor con `key`: así sobrevive al cambio de pantalla. */
    const contenedor = (hijos) => (
      <>
        <AnuncioDeNavegacion nombre={nombrePantalla} clave={claveDeScroll(pilaNav)} />
        <div key={tab} ref={pantallaRef} tabIndex={-1} role="region" aria-label={nombrePantalla} data-navegacion={tipoNav} data-continuidad={desdeTarjeta ? 'desde-tarjeta' : undefined} className={`outline-none ${desdeTarjeta ? '' : claseDeNavegacion(tipoNav)}`.trim()}>
          {hijos}
        </div>
      </>
    );
    /* Fase 2 · Chatbots — el botón del asistente va en la fila de «← Volver», solo en los módulos que
       tienen uno (categoría 1) y nunca con la pantalla tras el PIN sin desbloquear. Los demás módulos se
       quedan exactamente como estaban. */
    const asistenteDelModulo = enModulo && !necesitaPin ? asistenteDeModulo(tab) : null;
    const botonAsistente = asistenteDelModulo
      ? <BotonAsistente asistente={asistenteDelModulo} accent={accent} onAbrir={() => setAsistenteAbierto(tab)} />
      : null;
    if (!enModulo || !puedeVolverNav(pilaNav)) {
      return contenedor(botonAsistente ? <><div className="flex justify-end">{botonAsistente}</div>{protegido}</> : protegido);
    }
    /* 🚨 NAVO F1 — AQUÍ ESTABA EL FALLO QUE REPORTÓ JOSUÉ, Y ERA UNA LÍNEA:

           const destinoVuelta = vueltaValida ? vueltaValida.desde : areaActual.id;
           const etiquetaVuelta = … : areaActual.label;

       O sea que atrás **no sabía de dónde venías**: salvo que hubieras llegado por el buscador,
       preguntaba a qué ÁREA pertenece el módulo y te mandaba ahí. Productividad pertenece a Vida y
       Tareas a Gestión, así que abrirlas desde Inicio y pulsar atrás te dejaba en un sitio por el
       que no habías pasado. No era un fallo de esos dos módulos: era de todos a la vez, porque la
       regla estaba escrita una sola vez y era la equivocada.

       Ahora el destino es **el de verdad**: el anterior de la pila. Y fíjate en lo que desaparece
       —`vueltaBusqueda`, el rastro que la BI F4 guardaba solo para el buscador—: era esta misma
       idea a medias (un nivel y un solo camino). Se absorbe, no convive; dos memorias del origen
       acabarían diciendo cosas distintas.

       ⚠️ Y la etiqueta sale del catálogo, no de una lista escrita a mano: si mañana se añade un
       módulo a `MORE_NAV` o un área a `AREAS_NAV`, su nombre aparece en el botón de atrás sin tocar
       esto — que es el criterio 6 de su lista de aceptación. */
    const desde = origenNav(pilaNav);
    const etiquetaVuelta = desde.id === RAIZ_NAV
      ? 'Inicio'
      : (AREAS_NAV.find((a) => a.id === desde.id)?.label
        || MORE_NAV.find((m) => m.id === desde.id)?.label
        || 'Atrás');
    /* Fase N4 — pasa de texto suelto a una píldora "glass" (fondo tenue + borde apenas
       visible), coherente con el resto del lenguaje visual del hub del que viene. */
    const botonVolver = (
      <button
        onClick={volverAtras}
        className="back-bar inline-flex items-center gap-1.5 mb-4 pl-2.5 pr-3.5 py-1.5 rounded-full text-sm font-semibold active:opacity-60"
        style={{ color: COLORS.textMuted, background: hexToRgba(COLORS.border, 0.35) }}
      >
        <ArrowLeft size={16} /> {etiquetaVuelta}
      </button>
    );
    return contenedor(
      <>
        {botonAsistente ? <div className="flex items-start justify-between gap-2">{botonVolver}{botonAsistente}</div> : botonVolver}
        {protegido}
      </>
    );
  };

  // Modales globales de Seguridad (recuperación de PIN y creación/cambio) — pueden dispararse
  // tanto desde la pantalla de bloqueo automático (más abajo) como desde cualquier PinGate o desde
  // Seguridad, así que se declaran una sola vez y se reutilizan en ambos `return` de este
  // componente (apartado 8: un único sistema, nunca una pantalla distinta según de dónde se venga).
  const modalesRecuperacion = (
    <>
      {recuperandoPin && (
        <RecuperarPinModal
          accent={accent} emailCuenta={session.user.email}
          onEnviar={enviarRecuperacionPin} onCancel={() => setRecuperandoPin(false)}
        />
      )}
      {flujoNuevoPin && (
        <CrearPinModal
          accent={accent}
          titulo={flujoNuevoPin === 'recuperacion' ? 'Crea tu PIN nuevo' : flujoNuevoPin === 'cambio' ? 'Cambia tu PIN' : 'Crea tu PIN'}
          onGuardar={guardarPinTrasFlujo}
          onCancel={() => setFlujoNuevoPin(null)}
          permitirCancelar={flujoNuevoPin !== 'recuperacion'}
        />
      )}
    </>
  );

  // Fase A5: bloqueo automático por inactividad, por encima de todo lo demás (incluida la propia
  // navegación) — solo puede ocurrir si hay PIN configurado (ver el useEffect de arriba).
  if (bloqueado && seguridad.pinHash) {
    return (
      <>
        <BloqueoAutomaticoGate
          seguridad={seguridad} accent={accent}
          onUnlock={() => setBloqueado(false)}
          onOlvidoPin={() => setRecuperandoPin(true)}
        />
        {modalesRecuperacion}
      </>
    );
  }

  return (
    <div
      className="alto-visible"
      style={{
        '--accent': accent,
        // Fase 1 del Sistema de Personalización Visual Extrema — variables CSS que reflejan los
        // tokens ya resueltos de `COLORS` (que solo viven como objeto JS) para que `index.css`
        // también pueda consumir tokens en vez de colores sueltos (apartado 15 de la
        // especificación: "los componentes deben consumir tokens semánticos", incluido CSS puro,
        // no solo `style={{}}` en línea). Se recalculan en cada render junto con `COLORS`, así
        // que siguen el tema/acento activos igual de en vivo que el resto de la app.
        '--color-bg': COLORS.bg,
        '--color-surface': COLORS.surface,
        '--color-border': COLORS.border,
        '--color-text': COLORS.text,
        '--color-text-muted': COLORS.textMuted,
        background: COLORS.bg,
        /* 🚨 SF F1 — EL ALTO MÍNIMO SE MUDA A `index.css` (clase `alto-visible`), Y NO ES UN CAPRICHO.
           `100vh` no es la altura visible en Safari de iOS: incluye la franja que tapan la barra de
           direcciones y la de herramientas, así que este contenedor medía MÁS que la pantalla y la
           página se podía arrastrar hacia abajo dejando una banda vacía. La solución es `100dvh`
           **con `100vh` delante como respaldo** — y eso aquí no se puede escribir: en un objeto de
           estilo de React dos claves iguales no son un respaldo, la segunda borra a la primera.
           Solo en CSS conviven las dos declaraciones. */
        fontFamily: "'Inter', sans-serif",
        // FO Fase 1 — `isolation: isolate` convierte este contenedor en un contexto de
        // apilamiento propio. Hace falta para que las capas de fondo puedan ir con
        // `z-index: -1` y queden ENTRE el `background` de aquí arriba y el contenido de la
        // app, en vez de escaparse al contexto raíz y esconderse detrás del `<body>`.
        //
        // No afecta a los overlays `fixed` de la app: `isolation` crea contexto de
        // apilamiento, pero NO un bloque contenedor para `position: fixed` (eso solo lo
        // hacen transform/filter/will-change). Y los modales van por `createPortal` a
        // `document.body`, así que están fuera de este contenedor y siguen encima de todo.
        isolation: 'isolate',
      }}
    >
      {/* 🐛 P4 (2026-10-18) — EL RECTÁNGULO DEL PERÍMETRO AL ABRIR LA APLICACIÓN. Al navegar (y al
          arrancar), si el foco se ha perdido se lleva al contenedor de la pantalla (`tabIndex={-1}`,
          MS F2/F12) para que el lector de pantalla no se quede en el vacío. Ese foco lo pone el
          código, sin un toque, y Safari (y Chromium) lo cuentan como `:focus-visible`: esta regla le
          dibujaba un contorno de 2 px con el acento alrededor de TODA la pantalla —el rectángulo
          vertical—, y la clase `outline-none` del contenedor no ganaba (misma especificidad, y esta
          regla va después). Desaparecía al tocar cualquier botón porque el foco se iba a él. Un
          elemento con `tabIndex={-1}` no se alcanza con el tabulador: el anillo es para lo que sí.
          Los controles siguen con su anillo con el teclado. */}
      <style>{`*:focus-visible:not([tabindex='-1']) { outline: 2px solid ${accent}; outline-offset: 2px; }`}</style>

      {/* FO Fase 1 — el fondo, en DOS capas fijas detrás de todo (z-index 0; el contenido de la
          app vive por encima porque `position: relative` lo saca del flujo de apilamiento base).

          `background: COLORS.bg` sigue estando arriba, en el contenedor, y eso es a propósito:
          es la última red de seguridad del apartado 6. Si estas capas no pintaran nada —porque
          el fondo está apagado, o roto, o el navegador no entiende `color-mix`— debajo sigue
          habiendo el fondo normal de JosStyle, nunca un hueco.

          Son dos capas y no una porque el velo NO debe desenfocarse con la fotografía: si
          compartieran capa, subir el desenfoque difuminaría también el velo y dejaría de
          proteger la lectura, que es justo para lo que existe. */}
      {estiloFondo && (
        <div aria-hidden="true" className="fixed inset-0 pointer-events-none" style={{ ...estiloFondo, zIndex: 'var(--z-fondo)' }} />
      )}
      {estiloLuz && (
        <div aria-hidden="true" className="fixed inset-0 pointer-events-none" style={{ ...estiloLuz, zIndex: 'var(--z-fondo)' }} />
      )}
      {estiloVelo && (
        <div aria-hidden="true" className="fixed inset-0 pointer-events-none" style={{ ...estiloVelo, zIndex: 'var(--z-fondo)' }} />
      )}

      {/* Fase 18 + BI Fase 2 — dos accesos fijos, ninguno de los dos se dispara solo.
          La lupa pasa a la IZQUIERDA en esta fase porque el apartado 1 la sitúa ahí, y el panel
          de sugerencias se va a la derecha. Se intercambian de sitio en vez de quitar uno: son
          cosas distintas (buscar/preguntar vs. sugerencias del día) y la especificación prohíbe
          expresamente eliminar funcionalidad existente. */}
      {/* Entrega 3 · F1, apartado 1 — `accion-superior` y `toque-44` (index.css): la posición
          sale de `env(safe-area-inset-top)`, no de un número a ojo, y el área táctil llega a
          44 px sin agrandar el círculo. Ojo al tocar esto: un `top` en el `style` de aquí
          GANARÍA a la clase (los estilos en línea tienen más prioridad) y volvería a meter el
          botón debajo de la hora del iPhone. */}
      <button
        onClick={() => setShowSearch(true)}
        className="accion-superior toque-44 fixed z-flotante accion-izquierda w-9 h-9 rounded-full flex items-center justify-center transition-transform active:scale-90"
        style={{ background: hexToRgba(accent, 0.15), border: `1px solid ${hexToRgba(accent, 0.3)}`, backdropFilter: desenfoque('medium'), WebkitBackdropFilter: desenfoque('medium') }}
        aria-label="Buscar funciones o preguntar a la IA"
      >
        <Search size={16} style={{ color: accent }} />
      </button>
      <SuggestionsButton accent={accent} buildPrompt={buildSuggestionsPrompt} lado="derecha" />
      {/* MS F16 — cómo va lo guardado, arriba y en medio; vacío casi siempre. */}
      <IndicadorDeSincronizacion />
      {/* 🛡 E1 — un aviso suelto de la aplicación (Deshacer bloqueado por un cambio de otro aparato). */}
      <AvisoAccion accion={avisoApp} accent={accent} onCerrar={() => setAvisoApp(null)} onIr={(d) => navegarDesdeHoy(d)} />
      {showSearch && (
        <UniversalSearchModal
          accent={accent} onClose={() => setShowSearch(false)} buildContext={() => currentState}
          indice={indiceBusqueda} onIr={irAResultado}
          recientes={entradasRecientes} onRecordar={recordarBusqueda}
          onLimpiarRecientes={() => guardarRecientes([])}
        />
      )}

      {/* Fase 2 · Chatbots — la hoja del asistente del módulo abierto. Solo recibe SUS claves, en el
          momento de preguntar (`datosParaAsistente`), y la conversación vive aquí, en memoria. */}
      {asistenteAbierto && asistenteAbierto === tab && asistenteDeModulo(tab) && (
        <HojaAsistente
          abierto
          asistente={asistenteDeModulo(tab)}
          conversacion={conversaciones[asistenteDeModulo(tab).id]}
          usuario={session?.user?.id || null}
          onCambiar={(c) => setConversaciones((x) => ({ ...x, [asistenteDeModulo(tab).id]: c }))}
          leerDatos={() => datosParaAsistente(asistenteDeModulo(tab), { sueno, fitness, nutricion, estudios, productividad, objetivos })}
          leerSinCargar={clavesSinCargar}
          hoy={diaDeHoy}
          ajenos={DOMINIOS_AJENOS}
          onCerrar={() => setAsistenteAbierto(null)}
          onNavegar={(modulo) => { setAsistenteAbierto(null); navegarDesdeHoy(modulo); }}
          accent={accent}
        />
      )}

      {/* Fase de Seguridad Centralizada — el modal de "confirma tu PIN" (cambiar/desactivar PIN,
          quitar protección de una sección o función) flota por encima de cualquier pantalla desde
          la que se dispare, Seguridad incluida. */}
      {verificacion && (
        <VerificacionPinModal
          seguridad={seguridad} accent={accent} motivo={verificacion.motivo}
          onSuccess={verificacion.onSuccess} onCancel={() => setVerificacion(null)}
          onOlvidoPin={() => { setVerificacion(null); setRecuperandoPin(true); }}
        />
      )}
      {modalesRecuperacion}

      {/* `pantalla-segura` sustituye a `pt-16`: son los mismos 4rem más lo que reserve iOS
          arriba. Y el hueco de abajo suma el del indicador de inicio, para que la última
          tarjeta no quede tapada por la barra en un iPhone sin botón. */}
      <div className="max-w-md mx-auto px-4 pantalla-segura" style={{ paddingBottom: 'calc(100px + var(--safe-bottom))' }}>
        {renderTab()}
      </div>

      {/* Fase N1 — barra inferior fija de 5 pestañas (Inicio + 4 áreas). Pulsar un área siempre
          lleva a su hub (nunca directo a un módulo); el icono se resalta también mientras se está
          dentro de un módulo de esa área (areaActual), no solo en el propio hub. Nunca añadir una
          sexta pestaña — los módulos nuevos van dentro de un área existente (AREAS_NAV arriba). */}
      <nav
        className="nav-segura fixed bottom-0 left-0 right-0 flex justify-center"
        // FO Fase 4, apartado 10 — la barra sale del sistema de colores en vez de llevar
        // un rgba fijo, que además ignoraba el tema claro: en modo claro la barra era
        // negra igual. `navBgAlpha` respeta el tema y la transparencia elegida.
        style={{ background: COLORS.navBgAlpha || COLORS.surface, backdropFilter: desenfoque('strong'), WebkitBackdropFilter: desenfoque('strong'), borderTop: `1px solid ${COLORS.border}` }}
      >
        <div className="max-w-md w-full px-2 py-2">
        {/* 🎬 MS F2 — la fila de pestañas es `relative` para que el indicador viaje por debajo de
            ellas: una sola pastilla que se desliza hasta la activa (apartado 3), con su sitio
            calculado por `indiceDePestana` con el MISMO criterio que el color de cada pestaña. Sin
            pestaña activa se apaga en su sitio. `aria-current` dice a VoiceOver cuál es. */}
        <div className="relative flex">
          <span
            aria-hidden="true"
            className="nav-indicador"
            style={{ ...estiloDelIndicador(pestanaActivaIndice, PESTANAS_PRINCIPALES.length), background: hexToRgba(accent, 0.12) }}
          />
          <button onClick={() => irAPestana('hoy')} aria-current={tab === 'hoy' ? 'page' : undefined} className="nav-tab relative flex-1 flex flex-col items-center gap-1 py-1.5 rounded-xl">
            <Home size={20} strokeWidth={tab === 'hoy' ? 2.4 : 1.8} className="nav-tab-icon" style={{ color: tab === 'hoy' ? accent : COLORS.textMuted }} />
            <span className="nav-tab-label" style={{ fontSize: 10, fontWeight: 500, color: tab === 'hoy' ? accent : COLORS.textMuted }}>Inicio</span>
          </button>
          {AREAS_NAV.map((area) => {
            const Icon = area.icon;
            const active = areaActual?.id === area.id;
            return (
              <button key={area.id} onClick={() => irAPestana(area.id)} aria-current={active ? 'page' : undefined} className="nav-tab relative flex-1 flex flex-col items-center gap-1 py-1.5 rounded-xl">
                <Icon size={20} strokeWidth={active ? 2.4 : 1.8} className="nav-tab-icon" style={{ color: active ? accent : COLORS.textMuted }} />
                <span className="nav-tab-label" style={{ fontSize: 10, fontWeight: 500, color: active ? accent : COLORS.textMuted }}>{area.label}</span>
              </button>
            );
          })}
          {/* 🚨 DIST F1 — **LA QUINTA PESTAÑA ES AJUSTES, Y NO ES UN ÁREA.**
              Josué: *"La pestaña actual «Más» debe desaparecer como categoría
              principal y pasar a llamarse directamente «Ajustes»."* Así que no
              abre un hub de tarjetas: **abre Ajustes directamente**, que es lo
              que él espera de ese botón. Por eso se pinta aquí y no dentro del
              `map` de `AREAS_NAV` — un área agrupa módulos, y Ajustes es uno.
              ⚠️ Siguen siendo cinco pestañas exactas (regla 10). */}
          <button onClick={() => irAPestana('ajustes')} aria-current={tab === 'ajustes' ? 'page' : undefined} className="nav-tab relative flex-1 flex flex-col items-center gap-1 py-1.5 rounded-xl">
            <Settings size={20} strokeWidth={tab === 'ajustes' ? 2.4 : 1.8} className="nav-tab-icon" style={{ color: tab === 'ajustes' ? accent : COLORS.textMuted }} />
            <span className="nav-tab-label" style={{ fontSize: 10, fontWeight: 500, color: tab === 'ajustes' ? accent : COLORS.textMuted }}>Ajustes</span>
          </button>
        </div>
        </div>
      </nav>
    </div>
  );
}
