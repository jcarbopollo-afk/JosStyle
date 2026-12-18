## Contexto operativo de Josué

- **No tiene ordenador**: todo desde el iPhone. Comandos simples, uno a la vez.
- **Despliega vía Vercel, desde la rama `main`.** 🚨 **Ya se sabe cómo subía el código, y era el
  problema:** extraía el zip en el iPhone y lo subía por la web de GitHub (`Add files via upload`),
  que **se lleva los archivos sueltos de la raíz pero NO las carpetas**. Resultado: `main` tenía la
  documentación al día y `src/` del 11 de agosto, y la web no cambiaba nunca. **Desde v1.90.0 el
  trabajo se lleva a `main` desde la sesión** y la web se actualiza sola; el zip es una copia de
  seguridad. Si vuelve a decir *"la web sigue igual"*, **mirar en qué versión está `main`**.
- **Rota entre varias cuentas de Claude**, pasando `HANDOFF.md` + zip. Puede haber resuelto en otra
  conversación algo que aquí parece pendiente.
- 🔓 **YA NO ES «UNA FASE POR TURNO»: ES ENCADENAR SIN PARAR** (2026-09-13, y lo dijo él con estas
  palabras: *"no pares de currar… no pares hasta el límite… la cosa está en que literal puedas
  continuar sin que yo te diga nada"*). Se va a ir de casa y va a pasar **45 fases de una vez**. Así
  que se construye una, se verifica, se sube a `main` y **se encadena la siguiente sola**, sin
  esperarle. ⚠️ **Lo que NO cambia es el listón:** cada fase se sube con `bash scripts/verificar.sh`
  **en verde**. Subirle una fase rota mientras no está mirando es peor que ir más lento.
  ⚠️ **Y la forma de no pararse** es programarse el turno siguiente con `send_later` (la herramienta
  que mete un mensaje en esta misma sesión): al cerrar una fase, se deja programado el aviso de
  seguir. Lo único que puede detenerlo de verdad es **el límite de uso de su cuenta**, y eso se le
  dice, no se disimula.
  🔓 **Y NO SE LE PREGUNTA NADA** (2026-09-13, con sus palabras): *"Tienes permiso para eso que me
  has preguntado. Siempre: no me preguntes, porque si no paras el flujo."* Lo que se haría con una
  pregunta se hace así: **se elige la lectura que respeta lo que él ya ha decidido, se anota en
  `docs/03` con el motivo, y se sigue** — se lo cuentas al cerrar, no antes. Eso incluye **subir a
  `main`**: si la verificación está en verde, se sube; no hay que pedir permiso para entregar.
  ⚠️ **Esta línea decía lo contrario hasta hoy** —*"una fase por turno, y se para"*—, y era cierto
  entonces: él lo pidió así en su día. Manda lo último que ha dicho.
  🏁 **Y la cadena terminó en la FIT F45 (v3.127.0).** No hay una fase 46, y el apartado 63 de la
  última pide no inventarla (C-49): lo siguiente lo abre él, como un ciclo nuevo.
  🎬 **Y LO ABRIÓ EL 2026-10-04: EL MOTION SYSTEM, 21 FASES**, con la misma orden de encadenar sin
  parar y de seguir cuando se restablezca el límite. Se construye de la F0 a la F20
  (`docs/13_MOTION_SYSTEM_ORDEN.md`), una a una, cada una con `verificar.sh` en verde y a `main`.
- 🤖 **AUTONOMÍA EN LA NUBE (2026-10-05, la pidió él para dejar la sesión trabajando mientras
  duerme).** `.claude/settings.json` permite Bash, leer y editar archivos, las tareas, `send_later`,
  `update_trigger` y leer GitHub, y **prohíbe** los empujes forzados, borrar ramas remotas o `main`,
  `.git` y los borrados masivos. **Lo que ese archivo permite se ejecuta directamente, sin pedirle
  confirmación**; lo que prohíbe **no se intenta por otro camino**. **Al cerrar cada fase o tarea se
  deja programada la continuación** con `send_later`, y además hay una Routine que salta cada dos
  horas en esta sesión como red de seguridad —si no queda nada pendiente, se desactiva con
  `update_trigger`—. Lo que **no** se puede automatizar: el modo de la sesión (lo elige él en el
  selector; lo mejor es **Auto**), el límite de uso de su cuenta, y lo que solo puede hacer él (SQL,
  cuentas y, al final y por decisión suya, DEP-29, DEP-30 y lo que queda de la IA —el límite de uso guardado en el
  servidor y AXION—). ⚠️ **El listón no cambia**: a
  `main` solo con `bash scripts/verificar.sh` en verde.
- **Al terminar, decirle siempre dos cosas:** qué se ha hecho y hasta dónde se ha llegado.
- 🔔 **AVISO AL MÓVIL AL TERMINAR CADA TAREA O BLOQUE (regla permanente de Josué, 2026-11-22).** No quiere estar
  pendiente de la pantalla. El mecanismo es la herramienta **`PushNotification`** (cárgala con
  `ToolSearch` `select:PushNotification` si no está; `status: "proactive"`), que manda un aviso al móvil de la app de
  Claude. **Un mensaje en la conversación no es un aviso** y no basta.
  - Se manda **al terminar cada tarea encargada** y **al terminar cada bloque con entidad propia** de una tarea larga
    (una fase, una pasada de `verificar.sh`, un informe), sin esperar al final de la sesión.
  - Se manda también **en cuanto aparece un problema que impide seguir** o una decisión que solo puede tomar él.
  - **Nunca** por un comando, una lectura o un paso interno, y **nunca dos veces** por la misma finalización.
  - El texto, una línea de menos de 200 caracteres, empieza por «JosStyle ·» y dice **qué ha terminado** y su
    resultado (p. ej. «JosStyle · verificar.sh completo: verde, 0 fallos. Veredicto: APTO»). Si se sigue con otro
    bloque, se dice («… sigo con la auditoría»), para que no se lea como el final de todo.
  - Se manda justo antes del mensaje final del turno. Si la herramienta contesta que no se ha enviado (porque él está
    mirando la conversación o tiene los avisos apagados), no se reintenta.
- **Lo que más le importa es recibir la entrega actualizada cuanto antes.** Priorizarlo sobre
  explicaciones largas; nunca dejar un turno a medias sin entregarla.

### 🔗 El enlace de cada Preview (regla permanente de Josué, 2026-12-05)

Josué prueba desde el iPhone las Previews de Vercel de cada rama. **No tiene que pedir el enlace**: cada vez que se termina
una fase, bloque o tarea que genere una Preview nueva (todo push a una rama distinta de `main` la genera), el informe final
incluye:

1. **La URL real del despliegue**, la de ese commit (`https://jos-style-<id>-jcarbopollo-afks-projects.vercel.app`), sacada
   de los despliegues que Vercel registra en GitHub: `gh api repos/jcarbopollo-afk/JosStyle/deployments` (campo `sha`) y
   `…/deployments/<id>/statuses` (`state` y `environment_url`). No se escribe a mano ni se deduce el alias de la rama.
2. **Que pertenece a la rama correcta** (el `sha` del despliegue es la punta de la rama en `origin`).
3. **El commit desplegado** (SHA corto).
4. **Que el despliegue terminó bien** (`state: success`; si sigue en `pending` o falló, se dice).
5. **Qué fase y versión contiene** (`package.json` de ese commit; ojo: dentro de una fase la versión no sube hasta el
   cierre, así que se dice también el bloque).
6. **Lo que no se pudo comprobar, expresamente**: desde la sesión las Previews piden inicio de sesión en Vercel (no se
   puede abrir la página ni leer su código), y las variables de entorno de Vercel (a qué Supabase apunta Preview) no se
   ven sin acceso a Vercel. No se da por supuesto que una Preview use el Supabase de pruebas.

Una URL antigua **no vale** por seguir funcionando: cada despliegue de Vercel es fijo a su commit. Se aplica a todas las
fases siguientes.
