// Buscador universal — CATÁLOGO DE CAPACIDADES (Entorno 3). Solo datos.
//
// Una capacidad es lo que un proyecto tiene que SABER HACER para resolver una
// necesidad. Cada una trae:
//
// categoria   a qué área pertenece (CATEGORIAS)
// si          frases en español, normalizadas (sin tildes, minúsculas), que la
//             activan en una petición. Se busca la MÁS LARGA primero: «lista de
//             la compra» gana a «lista».
// consultas   búsquedas cortas en inglés para GitHub y GitLab
// topics      topics de GitHub que la prueban (evidencia fuerte)
// fuertes     frases que, en la descripción o el README, la prueban
// debiles     palabras que solo apuntan a ella (suman poco)
// relacionadas ids de capacidades cercanas: se proponen, no se exigen
// hf          qué buscar en Hugging Face: 'spaces', 'models', 'ambos' o nada
//
// ⚠️ Una capacidad nueva es UNA entrada aquí, nunca un `if` del motor. Las que
// falten las apunta `buscar.mjs` en capacidades-pendientes.json cada vez que
// una búsqueda tiene que ir en modo provisional.

export const CATEGORIAS = {
  ia: 'Inteligencia artificial',
  productividad: 'Productividad y gestión personal',
  salud: 'Salud, deporte y alimentación',
  cocina: 'Cocina y recetas',
  educacion: 'Educación y aprendizaje',
  documentos: 'Documentos y conocimiento',
  multimedia: 'Multimedia (imagen, audio y vídeo)',
  automatizacion: 'Automatización',
  comunicacion: 'Comunicación',
  busqueda: 'Búsqueda',
  datos: 'Análisis de datos',
  finanzas: 'Finanzas y negocio',
  tecnica: 'Infraestructura de aplicaciones',
  ocio: 'Ocio, lectura y viajes',
}

export const CAPACIDADES = [
  // ───────────── Inteligencia artificial ─────────────
  { id: 'memoria_ia', categoria: 'ia', nombre: 'Memoria para una IA', si: ['memoria para una ia', 'memoria para ia', 'memoria de la ia', 'memoria a largo plazo', 'memoria persistente', 'memoria de agentes', 'sistema de memoria', 'memoria'],
    consultas: ['long-term memory llm agents', 'ai memory layer'], topics: ['agent-memory', 'long-term-memory', 'agentic-memory', 'llm-memory', 'ai-memory', 'memory-layer'],
    fuertes: ['long-term memory', 'long term memory', 'memory layer', 'persistent memory', 'agent memory', 'memory for ai', 'memory for llm', 'memory for agents', 'episodic memory', 'semantic memory', 'memory management for', 'remembers'], debiles: ['memory', 'context', 'recall', 'knowledge graph', 'vector store'], relacionadas: ['busqueda_semantica', 'asistente_conversacional'] },
  { id: 'agente_automatizacion', categoria: 'ia', nombre: 'Agente que automatiza tareas', si: ['agente que pueda automatizar tareas', 'agente que automatice tareas', 'agente que automatice', 'agente que pueda automatizar', 'automatizar tareas', 'automatice tareas', 'automatizacion de tareas', 'agente autonomo', 'agentes autonomos', 'agente', 'agentes'],
    consultas: ['autonomous ai agent automate tasks', 'agent framework'], topics: ['ai-agents', 'autonomous-agents', 'llm-agent', 'agent-framework', 'workflow-automation', 'agents', 'multi-agent'],
    fuertes: ['autonomous agent', 'ai agent', 'ai agents', 'agent framework', 'automate tasks', 'task automation', 'workflow automation', 'automates', 'tool calling', 'tool use', 'multi-agent', 'browser agent', 'computer use'], debiles: ['agent', 'automation', 'workflow', 'llm', 'tools'], relacionadas: ['flujos_trabajo', 'automatizacion_navegador', 'memoria_ia'] },
  { id: 'asistente_conversacional', categoria: 'ia', nombre: 'Asistente conversacional', si: ['asistente conversacional', 'chatbot', 'chat bot', 'conversacional', 'asistente'],
    consultas: ['open source chatbot assistant', 'conversational assistant'], topics: ['chatbot', 'conversational-ai', 'chat-assistant', 'ai-assistant', 'assistant'],
    fuertes: ['chatbot', 'conversational ai', 'conversational assistant', 'chat assistant', 'ai assistant', 'chat interface'], debiles: ['chat', 'assistant', 'conversation', 'llm'], relacionadas: ['asistente_voz', 'memoria_ia'] },
  { id: 'busqueda_semantica', categoria: 'busqueda', nombre: 'Búsqueda semántica', si: ['busqueda semantica', 'buscador semantico', 'busqueda por significado', 'busqueda vectorial', 'semantica', 'semantico', 'embeddings', 'similitud'],
    consultas: ['semantic search', 'vector search embeddings'], topics: ['semantic-search', 'vector-search', 'embeddings', 'vector-database', 'similarity-search', 'neural-search', 'rag'],
    fuertes: ['semantic search', 'vector search', 'similarity search', 'vector database', 'neural search', 'embedding search', 'search by meaning', 'nearest neighbor'], debiles: ['embeddings', 'vectors', 'retrieval', 'rag', 'search'], hf: 'models', relacionadas: ['busqueda_texto', 'memoria_ia'] },
  { id: 'vision_imagen', categoria: 'ia', nombre: 'Reconocimiento de imágenes', si: ['reconocimiento de imagenes', 'analizar fotos', 'analizar imagenes', 'vision artificial', 'detectar objetos', 'reconocer objetos'],
    consultas: ['image recognition', 'object detection'], topics: ['image-recognition', 'object-detection', 'computer-vision', 'image-classification'],
    fuertes: ['image recognition', 'object detection', 'image classification', 'computer vision'], debiles: ['image', 'vision', 'detection'], hf: 'ambos', relacionadas: ['ocr', 'edicion_imagen'] },
  { id: 'traduccion', categoria: 'ia', nombre: 'Traducción', si: ['traduccion automatica', 'traducir textos', 'traductor', 'traducir', 'traduccion', 'idiomas'],
    consultas: ['machine translation', 'translation app'], topics: ['translation', 'machine-translation', 'translator', 'i18n'],
    fuertes: ['machine translation', 'translate text', 'translation api', 'neural machine translation', 'translator'], debiles: ['translate', 'translation', 'languages', 'multilingual'], hf: 'models', relacionadas: ['aprendizaje_idiomas'] },

  // ───────────── Productividad y gestión personal ─────────────
  { id: 'gestion_personal', categoria: 'productividad', nombre: 'Gestión personal', si: ['gestion personal', 'organizacion personal', 'sistema operativo personal', 'gestor personal', 'vida personal', 'productividad personal', 'gestion de la vida', 'life os', 'planificador personal'],
    consultas: ['personal life management app', 'self-hosted personal dashboard'], topics: ['personal-dashboard', 'life-management', 'productivity', 'self-hosted', 'personal-knowledge-management', 'habit-tracker', 'todo-app', 'planner', 'life-os', 'quantified-self'],
    fuertes: ['personal management', 'life management', 'personal dashboard', 'life os', 'personal os', 'productivity app', 'habit tracker', 'task manager', 'personal planner', 'track your habits', 'quantified self', 'all-in-one'], debiles: ['productivity', 'todo', 'tasks', 'habits', 'journal', 'notes', 'goals', 'self-hosted'], relacionadas: ['tareas', 'habitos', 'calendario', 'diario', 'objetivos'] },
  { id: 'tareas', categoria: 'productividad', nombre: 'Tareas y listas de pendientes', si: ['gestor de tareas', 'lista de tareas', 'listas de tareas', 'tareas pendientes', 'to do', 'todo list', 'kanban', 'tareas'],
    consultas: ['todo app task manager', 'kanban board'], topics: ['todo-app', 'todo', 'task-manager', 'kanban', 'todolist', 'task-management', 'gtd'],
    fuertes: ['task manager', 'todo app', 'to-do list', 'todo list', 'kanban board', 'task management', 'getting things done', 'manage tasks'], debiles: ['tasks', 'todo', 'projects', 'reminders'], relacionadas: ['calendario', 'gestion_personal', 'pomodoro'] },
  { id: 'habitos', categoria: 'productividad', nombre: 'Hábitos y rachas', si: ['seguimiento de habitos', 'habitos', 'rachas'],
    consultas: ['habit tracker', 'habit tracking streaks'], topics: ['habit-tracker', 'habit-tracking', 'habits', 'streaks'],
    fuertes: ['habit tracker', 'habit tracking', 'track habits', 'streaks', 'build habits'], debiles: ['habits', 'routine', 'goals'], relacionadas: ['objetivos', 'gestion_personal'] },
  { id: 'objetivos', categoria: 'productividad', nombre: 'Objetivos y metas', si: ['seguimiento de objetivos', 'objetivos', 'metas', 'okr', 'okrs'],
    consultas: ['goal tracker app', 'okr tracking'], topics: ['goals', 'goal-tracker', 'okr', 'goal-setting'],
    fuertes: ['goal tracker', 'goal tracking', 'track goals', 'goal setting', 'okrs', 'key results'], debiles: ['goals', 'milestones', 'progress'], relacionadas: ['habitos', 'tareas'] },
  { id: 'pomodoro', categoria: 'productividad', nombre: 'Temporizador y concentración', si: ['temporizador pomodoro', 'pomodoro', 'concentracion', 'modo foco', 'temporizador'],
    consultas: ['pomodoro timer', 'focus timer'], topics: ['pomodoro', 'pomodoro-timer', 'focus', 'timer', 'time-tracking'],
    fuertes: ['pomodoro timer', 'pomodoro technique', 'focus timer', 'focus sessions', 'time tracking', 'time tracker'], debiles: ['timer', 'focus', 'pomodoro'], relacionadas: ['tareas', 'bienestar_digital'] },
  { id: 'calendario', categoria: 'productividad', nombre: 'Calendario y agenda', si: ['calendario', 'agenda', 'horario', 'horarios', 'citas', 'reservas'],
    consultas: ['calendar app', 'scheduling calendar'], topics: ['calendar', 'scheduler', 'scheduling', 'agenda', 'caldav', 'booking'],
    fuertes: ['calendar app', 'event scheduling', 'scheduling', 'recurring events', 'caldav', 'ical', 'appointment booking'], debiles: ['calendar', 'events', 'schedule'], relacionadas: ['tareas', 'notificaciones'] },
  { id: 'diario', categoria: 'productividad', nombre: 'Diario personal', si: ['diario personal', 'diario', 'journaling', 'bitacora'],
    consultas: ['journal app', 'private diary journaling'], topics: ['journal', 'journaling', 'diary', 'journal-app'],
    fuertes: ['journaling app', 'journal app', 'private journal', 'daily journal', 'diary app', 'mood tracker', 'journal entries'], debiles: ['journal', 'diary', 'mood', 'entries'], relacionadas: ['notas_conocimiento', 'salud_bienestar'] },
  { id: 'bienestar_digital', categoria: 'productividad', nombre: 'Bienestar digital y tiempo de pantalla', si: ['bienestar digital', 'tiempo de pantalla', 'uso del movil', 'adiccion al movil', 'bloquear distracciones'],
    consultas: ['screen time tracker', 'digital wellbeing app'], topics: ['digital-wellbeing', 'screen-time', 'distraction-blocker', 'focus'],
    fuertes: ['screen time', 'digital wellbeing', 'block distractions', 'distraction blocker', 'app usage'], debiles: ['focus', 'usage', 'distraction'], relacionadas: ['pomodoro', 'habitos'] },

  // ───────────── Salud, deporte y alimentación ─────────────
  { id: 'nutricion', categoria: 'salud', nombre: 'Nutrición y calorías', si: ['contador de calorias', 'seguimiento nutricional', 'nutricion', 'calorias', 'alimentos', 'dieta', 'macros'],
    consultas: ['nutrition tracker', 'calorie counter food database'], topics: ['nutrition', 'calorie-counter', 'food-tracker', 'diet', 'macros', 'food-database'],
    fuertes: ['nutrition tracking', 'calorie counter', 'calorie tracking', 'food diary', 'macros', 'food database', 'macro tracking'], debiles: ['nutrition', 'calories', 'food', 'diet'], relacionadas: ['recetas', 'planificacion_comidas', 'entrenamiento'] },
  { id: 'entrenamiento', categoria: 'salud', nombre: 'Entrenamiento', si: ['rutinas de ejercicio', 'entrenamiento', 'gimnasio', 'ejercicios', 'fitness', 'calistenia'],
    consultas: ['workout tracker', 'fitness app exercise database'], topics: ['workout-tracker', 'fitness', 'fitness-app', 'gym', 'exercise', 'workout'],
    fuertes: ['workout tracker', 'workout logging', 'fitness tracker', 'exercise database', 'track workouts', 'training log', 'progressive overload'], debiles: ['workout', 'fitness', 'exercise', 'gym'], relacionadas: ['nutricion', 'salud_bienestar'] },
  { id: 'sueno', categoria: 'salud', nombre: 'Sueño', si: ['seguimiento del sueno', 'registro de sueno', 'sueno', 'dormir'],
    consultas: ['sleep tracker app', 'sleep tracking'], topics: ['sleep', 'sleep-tracker', 'sleep-tracking'],
    fuertes: ['sleep tracker', 'sleep tracking', 'track your sleep', 'sleep log', 'sleep quality'], debiles: ['sleep', 'bedtime', 'insomnia'], relacionadas: ['salud_bienestar', 'habitos'] },
  { id: 'salud_bienestar', categoria: 'salud', nombre: 'Salud y bienestar', si: ['registro de salud', 'historial medico', 'medicamentos', 'salud', 'bienestar', 'estado de animo'],
    consultas: ['personal health tracker', 'health records app'], topics: ['health', 'healthcare', 'health-tracker', 'mental-health', 'wellbeing', 'medication-reminder'],
    fuertes: ['health tracker', 'health records', 'medication reminder', 'mood tracking', 'mental health', 'symptom tracker', 'personal health'], debiles: ['health', 'wellness', 'mood', 'medication'], relacionadas: ['sueno', 'diario', 'entrenamiento'] },

  // ───────────── Cocina y recetas ─────────────
  { id: 'recetas', categoria: 'cocina', nombre: 'Recetas de cocina', si: ['gestor de recetas', 'recetario', 'recetas de cocina', 'recetas', 'cocina', 'cocinar'],
    consultas: ['recipe manager', 'self-hosted recipe app'], topics: ['recipes', 'recipe-manager', 'cooking', 'recipe', 'recipe-app', 'food'],
    fuertes: ['recipe manager', 'recipe management', 'recipe app', 'manage your recipes', 'import recipes', 'cookbook', 'recipe scraper', 'cooking recipes'], debiles: ['recipes', 'recipe', 'cooking', 'ingredients', 'kitchen'], relacionadas: ['planificacion_comidas', 'lista_compra', 'nutricion'] },
  { id: 'planificacion_comidas', categoria: 'cocina', nombre: 'Planificación de comidas', si: ['planificador de comidas', 'planificacion de comidas', 'planificar comidas', 'menu semanal', 'menus semanales', 'plan de comidas'],
    consultas: ['meal planner', 'weekly meal planning'], topics: ['meal-planner', 'meal-planning', 'meal-prep'],
    fuertes: ['meal planner', 'meal planning', 'plan your meals', 'weekly menu', 'meal plan', 'meal prep'], debiles: ['meals', 'menu', 'weekly'], relacionadas: ['recetas', 'lista_compra', 'nutricion'] },
  { id: 'lista_compra', categoria: 'cocina', nombre: 'Lista de la compra y despensa', si: ['lista de la compra', 'listas de la compra', 'lista de compras', 'despensa', 'inventario de cocina', 'nevera'],
    consultas: ['shopping list app', 'pantry inventory'], topics: ['shopping-list', 'grocery', 'grocery-list', 'pantry', 'pantry-management'],
    fuertes: ['shopping list', 'grocery list', 'pantry management', 'pantry inventory', 'shared shopping list'], debiles: ['groceries', 'shopping', 'pantry', 'ingredients'], relacionadas: ['recetas', 'planificacion_comidas', 'inventario'] },

  // ───────────── Educación y aprendizaje ─────────────
  { id: 'tarjetas_estudio', categoria: 'educacion', nombre: 'Tarjetas y repaso espaciado', si: ['repeticion espaciada', 'repaso espaciado', 'tarjetas de estudio', 'flashcards', 'fichas de estudio', 'memorizar'],
    consultas: ['spaced repetition flashcards', 'flashcard app'], topics: ['spaced-repetition', 'flashcards', 'anki', 'srs', 'learning'],
    fuertes: ['spaced repetition', 'flashcards', 'flashcard app', 'srs algorithm', 'anki', 'fsrs', 'sm-2'], debiles: ['cards', 'review', 'memorize', 'learning'], relacionadas: ['plataforma_aprendizaje', 'aprendizaje_idiomas'] },
  { id: 'plataforma_aprendizaje', categoria: 'educacion', nombre: 'Plataforma de aprendizaje y cursos', si: ['plataforma de aprendizaje', 'plataforma educativa', 'cursos online', 'lms', 'aula virtual', 'educacion', 'aprendizaje', 'estudiar', 'estudios'],
    consultas: ['learning management system', 'open source lms courses'], topics: ['lms', 'e-learning', 'elearning', 'education', 'learning-management-system', 'online-courses'],
    fuertes: ['learning management system', 'online courses', 'e-learning platform', 'elearning', 'course builder', 'quizzes'], debiles: ['courses', 'students', 'lessons', 'education'], relacionadas: ['tarjetas_estudio', 'examenes'] },
  { id: 'examenes', categoria: 'educacion', nombre: 'Cuestionarios y exámenes', si: ['generador de examenes', 'cuestionarios', 'examenes', 'tests de estudio', 'quiz'],
    consultas: ['quiz app', 'exam generator'], topics: ['quiz', 'quiz-app', 'exam', 'assessment'],
    fuertes: ['quiz app', 'quiz maker', 'exam generator', 'online quiz', 'multiple choice'], debiles: ['quiz', 'questions', 'exam'], relacionadas: ['plataforma_aprendizaje', 'tarjetas_estudio'] },
  { id: 'aprendizaje_idiomas', categoria: 'educacion', nombre: 'Aprender idiomas', si: ['aprender idiomas', 'aprendizaje de idiomas', 'aprender ingles', 'clases de idiomas', 'vocabulario'],
    consultas: ['language learning app', 'vocabulary trainer'], topics: ['language-learning', 'vocabulary', 'learn-languages'],
    fuertes: ['language learning', 'learn languages', 'vocabulary trainer', 'vocabulary builder'], debiles: ['language', 'vocabulary', 'grammar'], relacionadas: ['tarjetas_estudio', 'traduccion'] },

  // ───────────── Documentos y conocimiento ─────────────
  { id: 'notas_conocimiento', categoria: 'documentos', nombre: 'Notas y conocimiento personal', si: ['segundo cerebro', 'gestor de notas', 'base de conocimiento', 'wiki personal', 'notas', 'apuntes'],
    consultas: ['personal knowledge management', 'note taking app'], topics: ['note-taking', 'personal-knowledge-management', 'second-brain', 'pkm', 'knowledge-base', 'markdown-editor'],
    fuertes: ['note taking', 'note-taking', 'personal knowledge', 'second brain', 'knowledge base', 'backlinks', 'zettelkasten'], debiles: ['notes', 'markdown', 'wiki'], relacionadas: ['editor_documentos', 'busqueda_texto', 'diario'] },
  { id: 'editor_documentos', categoria: 'documentos', nombre: 'Editor de documentos', si: ['editor de texto enriquecido', 'editor de documentos', 'procesador de textos', 'editor markdown', 'editor colaborativo'],
    consultas: ['rich text editor', 'collaborative document editor'], topics: ['rich-text-editor', 'wysiwyg', 'markdown-editor', 'editor', 'collaborative-editing'],
    fuertes: ['rich text editor', 'wysiwyg', 'markdown editor', 'block editor', 'collaborative editing', 'document editor'], debiles: ['editor', 'documents', 'markdown'], relacionadas: ['notas_conocimiento', 'pdf'] },
  { id: 'pdf', categoria: 'documentos', nombre: 'PDF: leer, generar o editar', si: ['generar pdf', 'crear pdf', 'leer pdf', 'editar pdf', 'visor de pdf', 'documentos pdf', 'pdf', 'pdfs'],
    consultas: ['pdf generation', 'pdf viewer editor'], topics: ['pdf', 'pdf-generation', 'pdf-viewer', 'pdf-editor', 'pdf-parser'],
    fuertes: ['generate pdf', 'pdf generation', 'pdf viewer', 'pdf editor', 'parse pdf', 'pdf parser', 'merge pdf'], debiles: ['pdf', 'documents'], relacionadas: ['ocr', 'editor_documentos'] },
  { id: 'ocr', categoria: 'documentos', nombre: 'OCR: texto desde imágenes', si: ['reconocimiento de texto', 'escanear documentos', 'extraer texto de imagenes', 'escaner de documentos', 'ocr'],
    consultas: ['ocr text recognition', 'document scanner ocr'], topics: ['ocr', 'text-recognition', 'document-scanner', 'tesseract'],
    fuertes: ['optical character recognition', 'ocr', 'text recognition', 'extract text from images', 'document scanner'], debiles: ['scan', 'text extraction', 'tesseract'], hf: 'models', relacionadas: ['pdf', 'vision_imagen'] },
  { id: 'gestion_documental', categoria: 'documentos', nombre: 'Archivo de documentos', si: ['gestion documental', 'archivo de documentos', 'organizar documentos', 'digitalizar papeles', 'archivo digital'],
    consultas: ['document management system', 'paperless document archive'], topics: ['document-management', 'paperless', 'dms', 'document-management-system'],
    fuertes: ['document management', 'paperless', 'document archive', 'tag documents', 'dms'], debiles: ['documents', 'archive', 'tags'], relacionadas: ['ocr', 'pdf', 'busqueda_texto'] },

  // ───────────── Multimedia ─────────────
  { id: 'analisis_video', categoria: 'multimedia', nombre: 'Análisis de vídeo', si: ['analisis de video', 'analizar video', 'analizar videos', 'analisis de videos', 'video', 'videos'],
    consultas: ['video analysis', 'video understanding'], topics: ['video-analysis', 'video-understanding', 'video-analytics', 'video-processing', 'action-recognition', 'object-tracking', 'video-summarization'],
    fuertes: ['video analysis', 'video understanding', 'video analytics', 'analyze videos', 'analyze video', 'action recognition', 'object tracking', 'video summarization', 'video captioning', 'frame extraction', 'scene detection'], debiles: ['video', 'frames', 'object detection', 'computer vision', 'transcription'], hf: 'ambos', relacionadas: ['edicion_video', 'transcripcion'] },
  { id: 'edicion_video', categoria: 'multimedia', nombre: 'Edición de vídeo', si: ['editor de video', 'editar video', 'editar videos', 'edicion de video', 'montaje de video'],
    consultas: ['video editor', 'browser video editing'], topics: ['video-editor', 'video-editing', 'ffmpeg'],
    fuertes: ['video editor', 'video editing', 'trim video', 'timeline editor', 'ffmpeg'], debiles: ['video', 'clips', 'export'], relacionadas: ['analisis_video', 'audio'] },
  { id: 'edicion_imagen', categoria: 'multimedia', nombre: 'Edición de imágenes y fotos', si: ['editor de fotos', 'editar fotos', 'editar imagenes', 'edicion de imagenes', 'galeria de fotos', 'organizar fotos', 'fotos'],
    consultas: ['photo editor', 'self-hosted photo gallery'], topics: ['image-editor', 'photo-editor', 'photo-gallery', 'image-processing', 'photos'],
    fuertes: ['photo editor', 'image editor', 'photo gallery', 'photo management', 'crop images', 'image processing', 'resize images'], debiles: ['photos', 'images', 'gallery'], relacionadas: ['vision_imagen', 'ocr'] },
  { id: 'audio', categoria: 'multimedia', nombre: 'Audio y música', si: ['reproductor de musica', 'editor de audio', 'grabar audio', 'musica', 'audio', 'podcast', 'podcasts'],
    consultas: ['audio player music', 'audio editor'], topics: ['music-player', 'audio', 'audio-player', 'podcast', 'music', 'web-audio'],
    fuertes: ['music player', 'audio player', 'audio editor', 'record audio', 'podcast player', 'web audio'], debiles: ['audio', 'music', 'sound'], relacionadas: ['transcripcion', 'asistente_voz'] },
  { id: 'transcripcion', categoria: 'multimedia', nombre: 'Transcripción de audio', si: ['transcribir audio', 'transcripcion de audio', 'transcribir reuniones', 'transcribir', 'transcriba', 'transcripcion', 'subtitulos'],
    consultas: ['speech to text transcription', 'whisper transcription'], topics: ['transcription', 'speech-to-text', 'whisper', 'subtitles', 'asr'],
    fuertes: ['transcription', 'speech-to-text', 'speech to text', 'transcribe audio', 'generate subtitles', 'automatic speech recognition'], debiles: ['whisper', 'audio', 'subtitles'], hf: 'models', relacionadas: ['asistente_voz', 'audio'] },
  { id: 'asistente_voz', categoria: 'multimedia', nombre: 'Asistente de voz', si: ['asistente de voz', 'asistentes de voz', 'asistente por voz', 'control por voz', 'reconocimiento de voz', 'voz', 'dictado'],
    consultas: ['open source voice assistant', 'offline voice assistant'], topics: ['voice-assistant', 'speech-recognition', 'speech-to-text', 'text-to-speech', 'wake-word', 'voice-control', 'virtual-assistant'],
    fuertes: ['voice assistant', 'speech recognition', 'speech-to-text', 'speech to text', 'text-to-speech', 'text to speech', 'wake word', 'voice control', 'voice commands', 'virtual assistant'], debiles: ['voice', 'speech', 'audio', 'stt', 'tts', 'whisper'], hf: 'spaces', relacionadas: ['transcripcion', 'asistente_conversacional'] },

  // ───────────── Automatización ─────────────
  { id: 'flujos_trabajo', categoria: 'automatizacion', nombre: 'Flujos de trabajo e integraciones', si: ['flujos de trabajo', 'automatizar procesos', 'conectar aplicaciones', 'integraciones entre apps', 'automatizacion', 'automatizar'],
    consultas: ['workflow automation', 'zapier alternative open source'], topics: ['workflow-automation', 'automation', 'integrations', 'no-code', 'low-code', 'ifttt'],
    fuertes: ['workflow automation', 'automate workflows', 'zapier alternative', 'integrations', 'no-code automation', 'triggers and actions'], debiles: ['workflow', 'automation', 'triggers', 'integrations'], relacionadas: ['agente_automatizacion', 'tareas_programadas', 'notificaciones'] },
  { id: 'automatizacion_navegador', categoria: 'automatizacion', nombre: 'Automatizar el navegador y extraer datos web', si: ['automatizar el navegador', 'extraer datos de webs', 'scraping', 'web scraping', 'rastreador web'],
    consultas: ['web scraping', 'browser automation'], topics: ['web-scraping', 'scraper', 'browser-automation', 'crawler', 'playwright', 'puppeteer'],
    fuertes: ['web scraping', 'browser automation', 'scrape websites', 'web crawler', 'headless browser'], debiles: ['scraper', 'crawler', 'browser'], relacionadas: ['flujos_trabajo', 'agente_automatizacion'] },
  { id: 'tareas_programadas', categoria: 'automatizacion', nombre: 'Tareas programadas', si: ['tareas programadas', 'programar tareas', 'cron', 'trabajos en segundo plano', 'colas de trabajos'],
    consultas: ['job scheduler', 'background jobs queue'], topics: ['cron', 'scheduler', 'job-scheduler', 'job-queue', 'background-jobs'],
    fuertes: ['job scheduler', 'cron jobs', 'background jobs', 'job queue', 'scheduled tasks'], debiles: ['cron', 'jobs', 'queue', 'schedule'], relacionadas: ['flujos_trabajo', 'notificaciones'] },

  // ───────────── Comunicación ─────────────
  { id: 'notificaciones', categoria: 'comunicacion', nombre: 'Notificaciones y recordatorios', si: ['notificaciones push', 'notificaciones', 'recordatorios', 'avisos', 'alertas'],
    consultas: ['push notifications', 'reminder notifications app'], topics: ['push-notifications', 'notifications', 'web-push', 'reminders'],
    fuertes: ['push notifications', 'web push', 'notification service', 'send notifications', 'reminders'], debiles: ['notifications', 'alerts', 'reminder'], relacionadas: ['calendario', 'mensajeria'] },
  { id: 'mensajeria', categoria: 'comunicacion', nombre: 'Chat y mensajería', si: ['mensajeria instantanea', 'chat en tiempo real', 'mensajeria', 'mensajes', 'chat'],
    consultas: ['realtime chat app', 'messaging platform'], topics: ['chat', 'chat-application', 'messaging', 'realtime-chat', 'matrix'],
    fuertes: ['real-time chat', 'realtime chat', 'chat application', 'messaging app', 'instant messaging', 'end-to-end encrypted'], debiles: ['chat', 'messages', 'rooms'], relacionadas: ['notificaciones', 'correo'] },
  { id: 'correo', categoria: 'comunicacion', nombre: 'Correo electrónico', si: ['correo electronico', 'enviar correos', 'boletin', 'newsletter', 'correo', 'email', 'emails'],
    consultas: ['email client', 'transactional email newsletter'], topics: ['email', 'email-client', 'newsletter', 'smtp', 'email-marketing'],
    fuertes: ['email client', 'send emails', 'newsletter', 'transactional email', 'email marketing', 'smtp'], debiles: ['email', 'mail', 'inbox'], relacionadas: ['mensajeria', 'notificaciones'] },

  // ───────────── Búsqueda ─────────────
  { id: 'busqueda_texto', categoria: 'busqueda', nombre: 'Buscador de texto completo', si: ['busqueda de texto completo', 'motor de busqueda', 'buscador interno', 'busqueda instantanea', 'buscador'],
    consultas: ['full-text search engine', 'instant search'], topics: ['full-text-search', 'search-engine', 'search', 'fuzzy-search', 'instant-search'],
    fuertes: ['full-text search', 'search engine', 'fuzzy search', 'instant search', 'typo tolerance', 'inverted index'], debiles: ['search', 'index', 'query'], relacionadas: ['busqueda_semantica', 'notas_conocimiento'] },

  // ───────────── Análisis de datos ─────────────
  { id: 'visualizacion_datos', categoria: 'datos', nombre: 'Gráficas y paneles', si: ['visualizacion de datos', 'paneles de datos', 'cuadro de mando', 'dashboards', 'dashboard', 'graficas', 'graficos'],
    consultas: ['data visualization charts', 'analytics dashboard'], topics: ['data-visualization', 'charts', 'dashboard', 'analytics', 'business-intelligence', 'charting-library'],
    fuertes: ['data visualization', 'charting library', 'interactive charts', 'analytics dashboard', 'business intelligence'], debiles: ['charts', 'dashboard', 'graphs', 'visualization'], relacionadas: ['analisis_datos', 'estadisticas_personales'] },
  { id: 'analisis_datos', categoria: 'datos', nombre: 'Análisis de datos y hojas de cálculo', si: ['analisis de datos', 'analizar datos', 'hojas de calculo', 'hoja de calculo', 'tablas de datos', 'csv'],
    consultas: ['data analysis tool', 'spreadsheet app'], topics: ['data-analysis', 'spreadsheet', 'data-science', 'csv', 'dataframe', 'etl'],
    fuertes: ['data analysis', 'spreadsheet', 'dataframe', 'csv import', 'data pipeline', 'etl'], debiles: ['data', 'tables', 'csv'], relacionadas: ['visualizacion_datos', 'estadisticas_personales'] },
  { id: 'estadisticas_personales', categoria: 'datos', nombre: 'Estadísticas y cuantificación personal', si: ['estadisticas personales', 'cuantificacion personal', 'quantified self', 'registro de datos personales', 'estadisticas'],
    consultas: ['quantified self dashboard', 'personal analytics'], topics: ['quantified-self', 'personal-analytics', 'lifelogging', 'self-tracking'],
    fuertes: ['quantified self', 'personal analytics', 'self-tracking', 'lifelogging', 'track everything'], debiles: ['stats', 'tracking', 'metrics'], relacionadas: ['visualizacion_datos', 'gestion_personal'] },

  // ───────────── Finanzas y negocio ─────────────
  { id: 'finanzas_personales', categoria: 'finanzas', nombre: 'Finanzas personales', si: ['finanzas personales', 'control de gastos', 'economia personal', 'gastos', 'presupuesto', 'ahorro', 'finanzas'],
    consultas: ['personal finance app', 'budget tracker'], topics: ['personal-finance', 'budgeting', 'expense-tracker', 'finance-tracker', 'money-management'],
    fuertes: ['personal finance', 'budget', 'expense tracker', 'track expenses', 'money management', 'budgeting'], debiles: ['finance', 'expenses', 'income', 'savings'], relacionadas: ['facturacion', 'visualizacion_datos'] },
  { id: 'facturacion', categoria: 'finanzas', nombre: 'Facturas y contabilidad', si: ['facturacion', 'facturas', 'contabilidad', 'presupuestos para clientes'],
    consultas: ['invoicing app', 'open source accounting'], topics: ['invoice', 'invoicing', 'accounting', 'bookkeeping'],
    fuertes: ['invoicing', 'create invoices', 'accounting software', 'bookkeeping', 'invoice generator'], debiles: ['invoice', 'accounting', 'clients'], relacionadas: ['finanzas_personales', 'crm'] },
  { id: 'crm', categoria: 'finanzas', nombre: 'Clientes y negocio (CRM)', si: ['gestion de clientes', 'crm', 'clientes', 'ventas', 'negocio'],
    consultas: ['open source crm', 'small business crm'], topics: ['crm', 'customer-relationship-management', 'sales', 'erp'],
    fuertes: ['crm', 'customer relationship', 'sales pipeline', 'manage contacts', 'erp'], debiles: ['customers', 'contacts', 'deals', 'leads'], relacionadas: ['facturacion', 'tienda_online'] },
  { id: 'tienda_online', categoria: 'finanzas', nombre: 'Tienda online', si: ['tienda online', 'comercio electronico', 'ecommerce', 'e-commerce', 'carrito de compra', 'vender productos'],
    consultas: ['open source ecommerce', 'headless commerce'], topics: ['ecommerce', 'e-commerce', 'shop', 'headless-commerce', 'shopping-cart'],
    fuertes: ['e-commerce', 'ecommerce platform', 'online store', 'shopping cart', 'headless commerce', 'checkout'], debiles: ['shop', 'products', 'orders', 'cart'], relacionadas: ['inventario', 'crm'] },
  { id: 'inventario', categoria: 'finanzas', nombre: 'Inventario y colecciones', si: ['control de inventario', 'inventario', 'catalogar objetos', 'coleccion personal', 'armario', 'ropa'],
    consultas: ['inventory management', 'home inventory app'], topics: ['inventory', 'inventory-management', 'home-inventory', 'collection-manager', 'wardrobe'],
    fuertes: ['inventory management', 'home inventory', 'track items', 'collection manager', 'wardrobe', 'stock management'], debiles: ['inventory', 'items', 'stock', 'collection'], relacionadas: ['lista_compra', 'tienda_online'] },

  // ───────────── Infraestructura de aplicaciones ─────────────
  { id: 'sincronizacion_offline', categoria: 'tecnica', nombre: 'Sin conexión y sincronización', si: ['sin conexion', 'offline', 'sincronizacion', 'sincronizar', 'local first'],
    consultas: ['offline-first sync', 'local-first sync engine'], topics: ['offline-first', 'local-first', 'sync', 'crdt', 'pwa'],
    fuertes: ['offline-first', 'offline first', 'local-first', 'local first', 'sync engine', 'conflict resolution', 'crdt'], debiles: ['offline', 'sync', 'replication'], relacionadas: ['autenticacion'] },
  { id: 'autenticacion', categoria: 'tecnica', nombre: 'Autenticación y cuentas', si: ['inicio de sesion', 'autenticacion', 'login', 'cuentas de usuario', 'permisos de usuario'],
    consultas: ['authentication library', 'auth server oauth'], topics: ['authentication', 'auth', 'oauth2', 'oidc', 'passkeys', 'identity'],
    fuertes: ['authentication', 'oauth', 'single sign-on', 'passkeys', 'user management', 'identity provider'], debiles: ['auth', 'login', 'users', 'sessions'], relacionadas: ['sincronizacion_offline'] },
  { id: 'formularios', categoria: 'tecnica', nombre: 'Formularios y encuestas', si: ['constructor de formularios', 'formularios', 'encuestas', 'formulario'],
    consultas: ['form builder', 'open source survey'], topics: ['form-builder', 'forms', 'survey', 'typeform-alternative'],
    fuertes: ['form builder', 'survey tool', 'build forms', 'typeform alternative', 'form validation'], debiles: ['forms', 'survey', 'fields'], relacionadas: ['analisis_datos'] },

  // ───────────── Ocio, lectura y viajes ─────────────
  { id: 'lectura_libros', categoria: 'ocio', nombre: 'Libros y lectura', si: ['seguimiento de lectura', 'biblioteca personal', 'lector de libros', 'libros electronicos', 'ebooks', 'libros', 'lectura'],
    consultas: ['book tracker reading list', 'ebook reader'], topics: ['books', 'ebook-reader', 'reading-list', 'goodreads-alternative', 'epub', 'library-management'],
    fuertes: ['reading list', 'book tracker', 'ebook reader', 'epub reader', 'goodreads alternative', 'track books'], debiles: ['books', 'reading', 'epub'], relacionadas: ['notas_conocimiento'] },
  { id: 'viajes', categoria: 'ocio', nombre: 'Viajes y mapas', si: ['planificador de viajes', 'planificar viajes', 'viajes', 'mapas', 'rutas'],
    consultas: ['trip planner', 'travel itinerary app'], topics: ['travel', 'trip-planner', 'maps', 'itinerary', 'openstreetmap'],
    fuertes: ['trip planner', 'travel planner', 'itinerary', 'interactive map', 'route planning'], debiles: ['travel', 'trips', 'maps', 'places'], relacionadas: ['calendario', 'finanzas_personales'] },
  { id: 'gamificacion', categoria: 'ocio', nombre: 'Gamificación y juegos', si: ['gamificacion', 'logros y puntos', 'juego', 'juegos', 'videojuego'],
    consultas: ['gamification engine', 'browser game'], topics: ['gamification', 'game', 'achievements', 'html5-game'],
    fuertes: ['gamification', 'achievements', 'experience points', 'leaderboard', 'game engine'], debiles: ['game', 'points', 'levels', 'badges'], relacionadas: ['habitos', 'objetivos'] },
]

// Glosario español → inglés para el modo PROVISIONAL: cuando la petición no
// coincide con ninguna capacidad, sus palabras se traducen con esto para que
// la consulta a GitHub no salga en español. No es un traductor: lo que no está
// aquí se busca tal cual y se dice.
export const GLOSARIO = {
  aplicacion: 'app', gestor: 'manager', gestion: 'management', organizador: 'organizer', registro: 'tracker', seguimiento: 'tracker',
  planificador: 'planner', control: 'tracker', editor: 'editor', generador: 'generator', visor: 'viewer', lector: 'reader', creador: 'maker',
  plantas: 'plants', jardin: 'garden', jardineria: 'gardening', riego: 'watering', huerto: 'vegetable garden', mascotas: 'pets', perro: 'dog', gato: 'cat',
  coche: 'car', vehiculo: 'vehicle', mantenimiento: 'maintenance', casa: 'home', hogar: 'home', limpieza: 'cleaning', mudanza: 'moving',
  bebe: 'baby', familia: 'family', cumpleanos: 'birthdays', regalos: 'gifts', boda: 'wedding', eventos: 'events', invitados: 'guests',
  peliculas: 'movies', series: 'tv shows', cine: 'movies', juegos: 'games', ajedrez: 'chess', futbol: 'football', deporte: 'sports', deportes: 'sports',
  correr: 'running', ciclismo: 'cycling', natacion: 'swimming', yoga: 'yoga', meditacion: 'meditation', respiracion: 'breathing',
  agua: 'water intake', hidratacion: 'hydration', peso: 'weight', medidas: 'body measurements', pasos: 'steps', ciclo: 'cycle', menstrual: 'period tracker',
  ropa: 'clothing', armario: 'wardrobe', estilo: 'style', moda: 'fashion', maquillaje: 'makeup', piel: 'skincare', pelo: 'hair',
  musica: 'music', guitarra: 'guitar', piano: 'piano', partituras: 'sheet music', dibujo: 'drawing', pintura: 'painting',
  oracion: 'prayer', biblia: 'bible', fe: 'faith', iglesia: 'church', gratitud: 'gratitude', afirmaciones: 'affirmations',
  contrasenas: 'passwords', secretos: 'secrets', copias: 'backup', seguridad: 'security', privacidad: 'privacy',
  codigos: 'codes', barras: 'barcode', qr: 'qr code', escaner: 'scanner', facturas: 'invoices', recibos: 'receipts', tickets: 'receipts',
  suscripciones: 'subscriptions', deudas: 'debts', prestamos: 'loans', inversiones: 'investments', criptomonedas: 'crypto', acciones: 'stocks',
  trabajo: 'work', empleo: 'jobs', curriculum: 'resume', entrevistas: 'interviews', horas: 'hours', fichaje: 'time clock',
  clima: 'weather', tiempo: 'weather', noticias: 'news', rss: 'rss reader', marcadores: 'bookmarks', enlaces: 'links',
  contactos: 'contacts', amigos: 'friends', pareja: 'couple', relacion: 'relationship', citas: 'dating',
  receta: 'recipe', recetas: 'recipes', cocina: 'cooking', comida: 'food', compra: 'shopping',
}

// Palabras que no dicen nada de la capacidad (se quitan en modo provisional).
export const RELLENO_PROVISIONAL = new Set(['busca', 'buscar', 'encuentra', 'encontrar', 'proyecto', 'proyectos', 'sistema', 'sistemas', 'algo', 'alguna', 'alguno', 'quiero', 'necesito', 'podamos', 'integrar', 'adaptar', 'style', 'josstyle', 'codigo', 'abierto', 'libre', 'gratis', 'gratuito', 'gratuita', 'local', 'completa', 'completo', 'buena', 'bueno', 'mejor', 'mejores', 'para', 'con', 'que', 'una', 'uno', 'unos', 'unas', 'los', 'las', 'del', 'por', 'mis', 'mi'])
