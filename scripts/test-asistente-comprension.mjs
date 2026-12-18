import { readFileSync } from 'node:fs';
// C-112 · Comprensión del lenguaje natural en el Asistente de Horarios (`docs/26`).
//
// ESCRITA ANTES DE TOCAR EL MOTOR. Cada INTENCIÓN se prueba con muchas formulaciones distintas (coloquiales, con
// sinónimos, con erratas, incompletas, con el verbo al final…) y todas tienen que dar el MISMO resultado sobre el
// borrador: las mismas líneas de propuesta, o una pregunta del tipo esperado. Lo que se compara es el resultado (lo que
// cambiaría en el horario), no la frase.
//
// Dos grupos por intención:
//   · DESARROLLO: las frases que se pueden mirar mientras se construye el motor.
//   · RESERVADAS: escritas a la vez, NO se ejecutan durante el desarrollo (solo con `--reservados`). Miden si el motor
//     generaliza a frases que nunca ha visto quien lo programa. Su resultado se informa tal cual, también si falla.
//   · CIEGAS (`--ciegas`): un tercer grupo escrito cuando el grupo de desarrollo ya pasaba y ANTES de ejecutar las
//     reservadas contra el motor nuevo. Se ejecuta una sola vez, al final: si al mirar los fallos de las reservadas se
//     corrige algo, las reservadas dejan de ser «no vistas», y las ciegas siguen siéndolo.
//   · CIEGAS 2 (`--ciegas2`): un cuarto grupo escrito después de corregir lo que las ciegas destaparon, también
//     ejecutado una sola vez antes de tocar nada: es la segunda medida limpia de generalización.
//
//   node --import ./scripts/resolver-vite.mjs scripts/test-asistente-comprension.mjs [--reservados] [--detalle] [--sin-fallar]
import { dialogoAsistente, sesionVacia, anadirPropuestaAlBorrador } from '../src/lib/asistenteHorario.js';
import { abrirBorrador, guardarHojaEnBorrador } from '../src/lib/borradorHorario.js';

const RESERVADOS = process.argv.includes('--reservados');
const CIEGAS = process.argv.includes('--ciegas');
const CIEGAS2 = process.argv.includes('--ciegas2');
const DETALLE = process.argv.includes('--detalle');
const SIN_FALLAR = process.argv.includes('--sin-fallar');
const HOY = '2026-11-30';
const col = (p) => [1, 2, 3, 4, 5, 6, 7].map((dia) => ({ id: `${p}${dia}`, dia, posicion: dia - 1 }));

/* ── El horario de prueba ────────────────────────────────────────────────
   «Clases»: Matemáticas lu/mi/vi 08–09 (Ana Ruiz) · Física ma 10–11 (Luis) · Recreo ma 11:00–11:30 · Lengua ma
   11:30–12:30 · Inglés ma/mi 18–19 (aula 2.3) · Historia ju 18–19 · Música vi 18–19 · Fútbol lu/sa/do 18–19. */
function horario() {
  let e = { version: 1, testigo: { revision: 'r-1', base: 'r-0' }, horarios: [{ id: 'h', nombre: 'Clases', activo: true, archivado: false, columnas: col('hc'), filas: [] }], actividades: [], bloques: [], excepciones: [], completadas: [] };
  for (const [t, d, i, f, mas] of [
    ['Matemáticas', [1, 3, 5], '08:00', '09:00', { profesor: 'Ana Ruiz' }], ['Física', [2], '10:00', '11:00', { profesor: 'Luis' }],
    ['Recreo', [2], '11:00', '11:30'], ['Lengua', [2], '11:30', '12:30'],
    ['Inglés', [2, 3], '18:00', '19:00', { aula: '2.3' }], ['Historia', [4], '18:00', '19:00'], ['Música', [5], '18:00', '19:00'], ['Fútbol', [1, 6, 7], '18:00', '19:00'],
  ]) {
    const r = guardarHojaEnBorrador(e, { horarioId: 'h', nombre: t, dias: d, inicio: i, fin: f, mas, hoy: HOY });
    if (r.error) throw new Error(`${t}: ${r.error}`);
    e = r.estado;
  }
  return e;
}
const H = horario();

/* Una conversación: textos, '#anadir' (añadir la propuesta al borrador), '#b:etiqueta' (tocar el botón que empieza así). */
function conversar(turnos) {
  let ctx = { estadoAhora: H, borrador: abrirBorrador(H, 'h', { hoy: HOY }).borrador, hoy: HOY, asignaturas: [] };
  let s = sesionVacia(); let r = null; const traza = [];
  for (const t of turnos) {
    if (t === '#anadir') { const a = anadirPropuestaAlBorrador(s, ctx); ctx = { ...ctx, borrador: a.borrador }; s = a.sesion; traza.push('[añadir]'); continue; }
    let entrada = { texto: t };
    if (t.startsWith('#b:')) {
      const b = ((r && r.botones) || []).find((x) => x.etiqueta.toLowerCase().startsWith(t.slice(3).toLowerCase()));
      if (!b) { traza.push(`[sin botón ${t}]`); return { r: { texto: `(no hay botón ${t})`, botones: [], propuesta: null }, traza, roto: true }; }
      entrada = { boton: b };
    }
    let x;
    try { x = dialogoAsistente(s, entrada, ctx); } catch (err) { return { r: { texto: `excepción: ${err.message}`, botones: [], propuesta: null }, traza, roto: true }; }
    s = x.sesion; r = x.respuesta;
    traza.push(`> ${t} → ${r.texto.split('\n').join(' / ')}${r.botones.length ? ` [${r.botones.map((b) => b.etiqueta).join(' | ')}]` : ''}${r.propuesta ? ` {${r.propuesta.lineas.map((l) => l.texto).join(' ; ')}}` : ''}`);
  }
  return { r, traza };
}
const lineas = (r) => (r && r.propuesta ? r.propuesta.lineas.map((l) => l.texto) : []);
const mismo = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
const esPregunta = (r) => Boolean(r) && !r.propuesta && ((r.botones || []).length > 0 || r.escribir === true || /\?\s*$/.test(r.texto || ''));

/* ── Lo esperado ─────────────────────────────────────────────────────────
   { lineas: [...] }               exactamente estas líneas de propuesta (el estado —coincide, etc.— no cuenta).
   { pregunta: /texto/, botones }  una pregunta (sin propuesta) cuyo texto encaja y, si se dice, con botones que encajan.
   { noEntiende: true }            no propone nada ni finge: dice que no lo entiende o pregunta qué quiere hacer. */
function cumple(esp, res) {
  const { r } = res;
  if (res.roto) return r.texto;
  if (esp.lineas) return mismo(lineas(r), esp.lineas) ? true : `propone ${JSON.stringify(lineas(r))} · «${(r.texto || '').split('\n')[0]}»${(r.botones || []).length ? ` [${r.botones.map((b) => b.etiqueta).join(' | ')}]` : ''}`;
  if (esp.lineasRe) {
    const ls = lineas(r);
    return ls.length === esp.lineasRe.length && esp.lineasRe.every((re, k) => re.test(ls[k])) ? true : `propone ${JSON.stringify(ls)} · «${(r.texto || '').split('\n')[0]}»`;
  }
  if (esp.pregunta) {
    if (!esPregunta(r)) return `no pregunta: ${JSON.stringify(lineas(r))} «${(r.texto || '').split('\n')[0]}»`;
    if (!esp.pregunta.test(r.texto || '')) return `pregunta otra cosa: «${r.texto}» [${(r.botones || []).map((b) => b.etiqueta).join(' | ')}]`;
    if (esp.botones) for (const re of esp.botones) if (!(r.botones || []).some((b) => re.test(b.etiqueta))) return `le falta el botón ${re}: [${(r.botones || []).map((b) => b.etiqueta).join(' | ')}]`;
    return true;
  }
  if (esp.noEntiende) return r && !r.propuesta ? true : `finge entender: ${JSON.stringify(lineas(r))}`;
  return 'caso sin expectativa';
}

const DIAS7 = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
/* La pregunta «¿qué quieres cambiarle?»: se sabe la actividad, no qué cambiarle. */
const QUE_CAMBIAR = { pregunta: /qu[eé] (?:quieres|le) cambi|qu[eé] cambio|qu[eé] quieres (?:hacer|cambiar)/i, botones: [/hora|d[ií]a/i, /profesor/i, /aula/i, /nombre/i, /quitar/i] };

/* ══ Las intenciones ═══════════════════════════════════════════════════
   Cada una: { id, que, espera, dev: [frases o conversaciones], res: [reservadas] }. Una conversación es un array. */
const INTENCIONES = [
  {
    id: 'crear-diaria', que: 'Crear «Entrene» todos los días a las 17:00, hora y media',
    espera: { lineas: DIAS7.map((d) => `+ Entrene · ${d} 17:00–18:30`) },
    dev: [
      'Pon una actividad repita todos los días a las 17 horas que dura una hora y media que se llame entrene',
      'Añade una actividad que se llame entrene que se haga todos los días a las 17 horas durante una hora y media',
      'crea entrene todos los dias a las 5 de la tarde, hora y media',
      'quiero una actividad nueva llamada Entrene, todos los días de 17:00 a 18:30',
      'entrene cada día de 5 a 6 y media de la tarde',
      'apúntame entrene a diario a las 17h que dure 90 minutos',
      'Mete Entrene de lunes a domingo a las 17:00 una hora y media',
      'pon entrene todos los dias a las 17 que dure hora y media',
    ],
    ciegas: ["oye, hazme un hueco para entrene todos los días a las 17:00, hora y media", "quiero añadir entrene: cada día, de 17 a 18:30", "programa entrene a diario a las 17 horas durante 90 minutos", "mete una actividad que se llame Entrene todos los días de las 17 a las 18:30", "entrene, todos los días, a las 17, una hora y media, añádelo"],
    ciegas2: ["necesito meter entrene cada día a las 5 de la tarde, una hora y media", "crea una actividad llamada entrene, diaria, de 17:00 a 18:30", "todos los días a las 17 entrene durante hora y media", "ponme entrene diariamente a las 17:00 que dure 90 minutos"],
    res: [
      'necesito una actividad que se llame entrene, todos los días a las cinco de la tarde y que dure una hora y media',
      'añádeme entrene diariamente a las 17:00 con duración de hora y media',
      'quiero entrenar todos los días... bueno, ponme una actividad entrene a las 17 de hora y media',
      'nueva actividad entrene: todos los días, 17:00-18:30',
      'agrega una actividad llamada entrene para todos los días desde las 17 hasta las 18:30',
      'añade entrene, que se repita cada día a las 17 horas, una hora y media',
    ],
  },
  {
    id: 'crear-una', que: 'Crear «Ajedrez» el lunes de 17:00 a 18:00',
    espera: { lineas: ['+ Ajedrez · lunes 17:00–18:00'] },
    dev: [
      'añade ajedrez el lunes de 5 a 6',
      'apúntame a ajedrez el lunes a las 5 una hora',
      'quiero hacer ajedrez el lunes de cinco a seis de la tarde',
      'mete una clase de ajedrez el lunes a las 17 durante una hora',
      'crea una actividad llamada ajedrez el lunes de 17 a 18',
      'el lunes de 5 a 6 ajedrez',
      'añde ajedrez el lunes de 17:00 a 18:00',
    ],
    ciegas: ["ajedrez los lunes de cinco a seis", "pon ajedrez, lunes, 17:00-18:00", "agrégame ajedrez el lunes de 17 a 18", "me apunto a ajedrez el lunes de 5 a 6 de la tarde", "ajedrez lunes 17-18"],
    ciegas2: ["el lunes a las cinco de la tarde quiero ajedrez una hora", "nueva actividad ajedrez el lunes de 17 a 18", "añade la clase de ajedrez el lunes de 17:00 a 18:00", "mete ajedrez lunes de 5 a 6"],
    res: [
      'el lunes a las cinco tengo ajedrez, una hora',
      'necesito añadir ajedrez el lunes de 17 a 18',
      'pon una nueva: ajedrez, lunes, de 17:00 a 18:00',
      'añádeme una actividad que se llama ajedrez el lunes de 5 a 6 de la tarde',
      'incluye ajedrez los lunes de 17h a 18h',
    ],
  },
  {
    id: 'quitar', que: 'Quitar Música (viernes 18–19)',
    espera: { lineas: ['− Música · viernes 18:00–19:00'] },
    dev: [
      'quita música', 'borra la música', 'elimina música del horario', 'fuera música', 'ya no voy a música',
      'no quiero música', 'me sobra la música', 'quitame la musica', 'sácame música', 'música ya no la hago',
      'qita musica', 'borrar música', 'la de música quítala',
    ],
    ciegas: ["ya no hago música", "quítame lo de música", "eliminar música", "música no la quiero", "borrame la musica", "suprímeme música", "música, quítala", "elimna música"],
    ciegas2: ["fuera música", "música sobra", "ya no voy a música", "deshazte de música", "quita la música"],
    res: [
      'música fuera', 'cárgate música', 'elimíname la clase de música', 'olvídate de música, ya no voy',
      'deja de poner música', 'música sobra', 'suprime música', 'quiero quitar la música', 'boora musica',
    ],
  },
  {
    id: 'mover', que: 'Mover Historia (jueves 18–19) al viernes a las 17:00',
    espera: { lineas: ['~ Historia · jueves 18:00–19:00 → viernes 17:00–18:00'] },
    dev: [
      'mueve historia al viernes a las 5', 'pasa historia al viernes a las 17', 'llévame historia al viernes a las cinco',
      'historia mejor el viernes a las 5', 'cambia historia al viernes a las 17:00', 'historia el viernes a las 5 en vez del jueves',
      'pon historia el viernes a las 5 en lugar del jueves', 'muebe historia al viernes a las 5',
    ],
    ciegas: ["mueveme historia al viernes a las 17", "historia el viernes a las cinco mejor", "historia pasa al viernes a las 5", "pasa la clase de historia al viernes a las 17:00", "historia, al viernes a las cinco"],
    ciegas2: ["traslada historia al viernes a las 17", "historia al viernes a las 17", "cambia historia al viernes a las cinco de la tarde", "ponme historia el viernes a las 17 en vez del jueves"],
    res: [
      'traslada historia al viernes a las cinco', 'quiero historia el viernes a las 5 y no el jueves',
      'historia pásala al viernes a las 17', 'la de historia ponla el viernes a las 5',
      'historia del jueves al viernes a las 17', 'prefiero historia el viernes a las 17:00',
    ],
  },
  {
    id: 'mover-misma-hora', que: 'Mover Historia al viernes sin decir la hora (se conserva 18–19)',
    espera: { lineas: ['~ Historia · jueves 18:00–19:00 → viernes 18:00–19:00'] },
    dev: ['historia mejor el viernes', 'pasa historia al viernes', 'historia el viernes', 'cambia historia de día, al viernes', 'historia al viernes'],
    ciegas: ["historia pásala al viernes", "historia mejor los viernes", "lleva historia al viernes", "historia cámbiala al viernes"],
    ciegas2: ["historia mejor el viernes", "pasa historia al viernes", "historia del jueves al viernes"],
    res: ['historia ahora el viernes', 'muéveme historia al viernes', 'historia que sea el viernes', 'la de historia el viernes mejor'],
  },
  {
    id: 'hora', que: 'Cambiar la hora de Física (martes 10–11) a las 12 (mismo día)',
    espera: { lineas: ['~ Física · martes 10:00–11:00 → martes 12:00–13:00'] },
    dev: ['física a las 12', 'mueve física a las 12', 'física mejor a las 12', 'cambia la hora de física a las 12', 'pon física a las doce'],
    ciegas: ["física mejor a las doce", "física a las 12 en vez de a las 10", "muéveme física a las 12", "física ponla a las 12"],
    ciegas2: ["física a las 12", "pon física a las doce", "cambia física a las 12", "física al mediodía"],
    res: ['física que empiece a las 12', 'pásame física a las 12', 'quiero física a las doce del mediodía', 'física ahora a las 12'],
  },
  {
    id: 'profesor', que: 'Cambiar el profesor de Física a Pedro',
    espera: { lineas: ['~ Física · profesor: Luis → Pedro'] },
    dev: [
      'cambia el profesor de física a pedro', 'el profe de física es pedro', 'física la da pedro ahora', 'física ahora con pedro',
      'pon a pedro de profesor de física', 'el profesor de fisica ahora es Pedro', 'cambia el profe de fisica, ahora es pedro',
    ],
    ciegas: ["el profe de física ahora es pedro", "física con pedro", "pedro es el nuevo profe de física", "pon de profesor de física a pedro", "física, profe: pedro"],
    ciegas2: ["física la da pedro", "ponle a pedro en física", "cambia el profe de física por pedro", "el profesor de física es pedro"],
    res: ['física me la da pedro', 'el nuevo profesor de física es pedro', 'en física el profesor es pedro', 'física: profesor pedro', 'ahora física la imparte pedro', 'cambiale el profesor a física, pon a pedro'],
  },
  {
    id: 'aula', que: 'Cambiar el aula de Historia a la 3.1',
    espera: { lineas: ['~ Historia · jueves 18:00–19:00 · aula: — → 3.1'] },
    dev: ['historia en el aula 3.1', 'cambia el aula de historia a la 3.1', 'historia es en la 3.1', 'pon historia en el aula 3.1', 'el aula de historia es la 3.1'],
    ciegas: ["historia en la 3.1", "historia, aula 3.1", "historia se da en el aula 3.1", "cambia historia al aula 3.1"],
    ciegas2: ["historia aula 3.1", "historia pásala al aula 3.1", "el aula de historia es la 3.1", "cambia el aula de historia por la 3.1"],
    res: ['historia ahora es en el aula 3.1', 'historia la dan en la 3.1', 'muda historia al aula 3.1', 'aula de historia: 3.1'],
  },
  {
    id: 'duracion', que: 'Física (martes 10–11) pasa a durar hora y media',
    espera: { lineas: ['~ Física · martes 10:00–11:00 → martes 10:00–11:30'] },
    dev: ['alarga física media hora', 'física que dure hora y media', 'física hasta las 11:30', 'dale media hora más a física', 'física media hora más larga'],
    ciegas: ["física que dure 90 minutos", "física hasta las once y media", "alárgame física media hora", "física media hora más"],
    ciegas2: ["física que dure hora y media", "física 30 minutos más", "alarga física hasta las 11:30", "haz que física dure 90 minutos"],
    res: ['amplía física media hora', 'física que acabe a las 11 y media', 'quiero que física dure una hora y media', 'estira física media hora', 'física 30 minutos más'],
  },
  {
    id: 'renombrar', que: 'Música pasa a llamarse Coro',
    espera: { lineas: ['~ Música · viernes 18:00–19:00 → se llama Coro'] },
    dev: ['cambia el nombre de música a coro', 'música ahora se llama coro', 'renombra música a coro', 'llama coro a música', 'música ya no es música, es coro'],
    ciegas: ["música se llama coro ahora", "renombra música como coro", "música ahora es coro", "a música llámala coro"],
    ciegas2: ["música pasa a llamarse coro", "cambia el nombre de música por coro", "llama coro a música", "música ahora se llama coro"],
    res: ['ponle de nombre coro a música', 'música pasa a llamarse coro', 'quiero que música se llame coro', 'música → coro, cámbiale el nombre'],
  },
  {
    id: 'cambiar-sin-dato', que: 'Cambiar Historia sin decir qué: se pregunta qué cambiarle',
    espera: QUE_CAMBIAR,
    dev: ['cámbiame historia', 'quiero modificar la clase de historia', 'la de historia ya no está bien', 'historia hay que cambiarla', 'modifica historia', 'quiero cambiar historia'],
    ciegas: ["algo de historia hay que cambiar", "modifícame historia", "historia está mal", "quiero tocar historia", "cambia la clase de historia"],
    ciegas2: ["historia hay que cambiarla", "quiero cambiar historia", "tócame historia", "historia no me cuadra"],
    res: ['edita historia', 'hay algo mal en historia', 'retoca historia', 'necesito cambiar lo de historia', 'historia no me cuadra, cámbiala'],
  },
  {
    id: 'otra-hora', que: 'Historia «a otra hora» sin decir cuál: se pregunta la hora',
    espera: { pregunta: /hora/i },
    dev: ['ponme historia a otra hora', 'historia a otra hora', 'cambia la hora de historia'],
    ciegas: ["historia a otra hora mejor", "pon historia a otra hora", "cámbiale la hora a historia"],
    ciegas2: ["historia cámbiala de hora", "pon historia en otro horario", "mueve historia a otra hora"],
    res: ['muéveme historia de hora', 'historia en otro horario de ese día', 'quiero historia a otra hora'],
  },
  {
    id: 'posicion', que: 'La última clase del martes (Inglés 18–19) se quita',
    espera: { lineas: ['− Inglés · martes 18:00–19:00'] },
    dev: ['quita la última clase del martes', 'borra la última del martes', 'la última del martes quítala', 'elimina la clase que acaba más tarde el martes'],
    ciegas: ["quita la última del martes", "la última clase del martes, bórrala", "borra la clase del final del martes"],
    ciegas2: ["elimina la última clase del martes", "quita la que acaba más tarde el martes", "la del final del martes fuera"],
    res: ['el martes, la última clase fuera', 'quítame la del final del martes', 'la última que tengo el martes bórrala'],
  },
  {
    id: 'relacion', que: 'La que va después del recreo (Lengua martes 11:30) se quita',
    espera: { lineas: ['− Lengua · martes 11:30–12:30'] },
    dev: ['quita la que tengo después del recreo', 'borra la clase de después del recreo', 'elimina la siguiente al recreo'],
    ciegas: ["quita la de después del recreo", "elimina la clase que va después del recreo", "borra la que sigue al recreo"],
    ciegas2: ["quita la que va justo después del recreo", "elimina la siguiente al recreo", "borra la que viene después del recreo"],
    res: ['la de después del recreo fuera', 'quítame la clase que va tras el recreo', 'lo que hay justo después del recreo, bórralo'],
  },
  {
    id: 'varias', que: 'Varias acciones: quitar Música y mover Historia al viernes a las 17',
    espera: { lineas: ['− Música · viernes 18:00–19:00', '~ Historia · jueves 18:00–19:00 → viernes 17:00–18:00'] },
    dev: ['quita música y pasa historia al viernes a las 5', 'borra música, y historia al viernes a las 17', 'elimina música; mueve historia al viernes a las 5'],
    ciegas: ["quita música y mueve historia al viernes a las 17", "música fuera, historia al viernes a las 5", "borra música e historia pásala al viernes a las 5"],
    ciegas2: ["elimina música y pasa historia al viernes a las 17", "quita música, y historia al viernes a las 5", "música fuera y mueve historia al viernes a las 17:00"],
    res: ['fuera música y historia el viernes a las cinco', 'quítame música y también lleva historia al viernes a las 17', 'música ya no, e historia mejor el viernes a las 5'],
  },
  {
    id: 'ambigua', que: 'Una de varias sin decir cuál: se pregunta cuál (Matemáticas tiene tres clases)',
    espera: { pregunta: /cu[aá]l/i },
    dev: ['quita la clase de matemáticas', 'mueve la de matemáticas al jueves', 'la de matemáticas pásala a las 10'],
    ciegas: ["mueve una de matemáticas al sábado", "quita la de mates", "borra la clase de matemáticas"],
    ciegas2: ["quita una de matemáticas", "mueve matemáticas al sábado", "borra una de mates"],
    res: ['borra una de matemáticas', 'cambia una matemáticas al sábado', 'elimina la clase de mates'],
  },
  {
    id: 'contexto-correccion', que: 'Corregir la orden anterior: «no, mejor el martes»',
    espera: { lineas: ['+ Ajedrez · martes 17:00–18:00'] },
    dev: [['añade ajedrez el lunes de 5 a 6', 'no, mejor el martes'], ['pon ajedrez el lunes de 17 a 18', 'perdona, el martes'], ['mete ajedrez el lunes de 5 a 6', 'me he equivocado, era el martes']],
    ciegas: [["añade ajedrez el lunes de 5 a 6", "no, el martes"], ["pon ajedrez el lunes de 5 a 6", "uy, mejor el martes"]],
    ciegas2: [["mete ajedrez el lunes de 5 a 6", "perdona, el martes"], ["añade ajedrez el lunes de 17 a 18", "no, que sea el martes"]],
    res: [['añade ajedrez el lunes de 5 a 6', 'no, que sea el martes'], ['crea ajedrez el lunes de 17 a 18', 'mejor el martes, no el lunes']],
  },
  {
    id: 'contexto-referencia', que: 'Seguir hablando de la misma actividad: «y ponle el aula 3.1»',
    /* Si antes se movió (al viernes), la línea es la de su sitio nuevo: lo que cuenta es que el aula va a ESA clase. */
    espera: { lineasRe: [/^~ Historia · (?:jueves 18:00–19:00|viernes 1[78]:00–1[89]:00) · aula: — → 3\.1$/] },
    dev: [['mueve historia al viernes a las 5', '#anadir', 'y ponle el aula 3.1'], ['cambia el profesor de historia a pedro', '#anadir', 'y el aula, la 3.1']],
    ciegas: [["historia la da pedro", "#anadir", "y ponla en el aula 3.1"], ["cambia el profesor de historia a pedro", "#anadir", "y el aula ahora es la 3.1"]],
    ciegas2: [["historia con pedro", "#anadir", "y en el aula 3.1"], ["cambia el profesor de historia a pedro", "#anadir", "el aula de esa, la 3.1"]],
    res: [['pasa historia al viernes', '#anadir', 'ahora ponla en el aula 3.1'], ['historia la da pedro', '#anadir', 'también cámbiale el aula a la 3.1']],
  },
  {
    id: 'contexto-largo', que: 'Tras muchos turnos, «esa» sigue siendo la última de la que se habló',
    espera: { lineas: ['− Música · viernes 18:00–19:00'] },
    dev: [['qué tengo el viernes', 'y el jueves', 'y el martes', 'qué hay el lunes', 'y el sábado', 'y el domingo', 'cámbiale el profesor a música, pon a Eva', '#anadir', 'qué tengo el miércoles', 'y el jueves', 'y el martes', 'y el lunes', 'y el sábado', 'quita esa']],
    ciegas: [["cambia el aula de música a la 1.1", "#anadir", "qué tengo el lunes", "y el martes", "y el miércoles", "y el jueves", "y el viernes", "y el sábado", "y el domingo", "qué tengo el lunes", "quítala"]],
    ciegas2: [["cambia el aula de música a la 1.1", "#anadir", "qué tengo el lunes", "y el martes", "y el miércoles", "y el jueves", "y el viernes", "qué tengo el sábado", "y el domingo", "y el lunes", "bórrala"]],
    res: [['cambia el aula de música a la 1.1', '#anadir', 'qué hay el lunes', 'y el martes', 'y el miércoles', 'y el jueves', 'y el sábado', 'y el domingo', 'y el viernes', 'bórrala']],
  },
  {
    id: 'no-entiende', que: 'Lo que no es una orden del horario: no se finge',
    espera: { noEntiende: true },
    dev: ['hola qué tal', 'cuéntame un chiste', 'asdfgh'],
    ciegas: ["buenas", "gracias", "pfff"],
    ciegas2: ["hola", "jaja", "qué tal"],
    res: ['qué tiempo hace mañana', 'me aburro', 'jajaja'],
  },
];

const RESERVADAS_TXT = () => (RESERVADOS ? 'RESERVADAS: frases no vistas al programar' : 'desarrollo');
/* ── Ejecución ───────────────────────────────────────────────────────── */
let n = 0; let fallos = 0;
const porIntencion = [];
const grupo = CIEGAS2 ? 'ciegas2' : CIEGAS ? 'ciegas' : RESERVADOS ? 'res' : 'dev';
console.log(`\n── Comprensión del Asistente (${CIEGAS2 ? 'CIEGAS 2: escritas tras corregir las ciegas, ejecutadas una sola vez' : CIEGAS ? 'CIEGAS: escritas tras la línea base, ejecutadas una sola vez al final' : RESERVADAS_TXT()}) ──`);
for (const it of INTENCIONES) {
  let bien = 0; const frases = it[grupo] || [];
  console.log(`\n  ${it.id} · ${it.que}`);
  for (const f of frases) {
    const conv = Array.isArray(f) ? f : [f];
    const res = conversar(conv);
    let v; try { v = cumple(it.espera, res); } catch (err) { v = `excepción: ${err.message}`; }
    n += 1;
    const etiqueta = conv.filter((x) => !x.startsWith('#')).join(' ‖ ');
    if (v === true) { bien += 1; console.log(`    ✓ ${etiqueta}`); } else {
      fallos += 1;
      console.log(`    ✗ ${etiqueta} — ${v}${DETALLE ? `\n        ${res.traza.join('\n        ')}` : ''}`);
    }
  }
  porIntencion.push([it.id, bien, frases.length]);
}
console.log('\n── Por intención ──');
for (const [id, b, t] of porIntencion) console.log(`  ${String(b).padStart(2)}/${String(t).padEnd(2)} ${id}`);
const total = porIntencion.reduce((a, [, , t]) => a + t, 0);
const bienes = porIntencion.reduce((a, [, b]) => a + b, 0);
console.log(`\n  ${bienes}/${total} formulaciones (${Math.round((100 * bienes) / Math.max(1, total))} %) · ${porIntencion.filter(([, b, t]) => b === t).length}/${porIntencion.length} intenciones enteras`);
/* DA-09: la capa de comprensión es local y determinista (ni red, ni modelos, ni claves, ni guardado, ni voz). */
{
  const src = readFileSync(new URL('../src/lib/asistenteComprension.js', import.meta.url), 'utf8');
  const limpio = !/fetch\(|XMLHttpRequest|anthropic|openai|\/api\/ask-ai|localStorage|sessionStorage|indexedDB|SpeechRecognition|Math\.random/i.test(src);
  console.log(`  ${limpio ? '✓' : '✗'} src/lib/asistenteComprension.js: ni red, ni modelos, ni guardado, ni voz, ni azar`);
  if (!limpio) process.exit(1);
}
if (fallos && !SIN_FALLAR) process.exit(1);
