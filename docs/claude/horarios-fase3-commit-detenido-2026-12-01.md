# Horarios · Fase 3 — Commit y push detenidos por un fallo de verificación (2026-12-01)

**Encargo:** commit y push solo a `claude/horarios-fase3-compacto`, con `bash scripts/verificar.sh` en verde. Si algo fallaba,
había que detenerse sin commit.

**Resultado:** detenido. **No hay commit ni push.** La rama local y la remota siguen en
`908801c8a6d44f0ed5e2ef8a55936a9e0be3ea7b`, y `origin/main` en `dcb649e`, sin tocar.

## Comprobaciones previas: correctas

- **Rama y base:**
  - estoy en `claude/horarios-fase3-compacto`;
  - HEAD local = remoto = `908801c`.
- **70 entradas sin commit**, todas del trabajo de la Fase 3:
  - pasos 0–9, B-1 a B-4, Deshacer con N-1, funciones finales y diagnóstico de fechas;
  - la corrección `flow-end` de Chromium del 2026-11-29;
  - los informes de `docs/claude/`, incluido `horarios-fase3-cierre-riesgos-R1-R3-2026-12-01.md`;
  - y el propio SQL de diagnóstico con su explicación.

  Los cambios que no son de Horarios (`quickAdd.jsx`, `accionesHoyAgenda.js`, `agrupadores.js`, `auditoriaDist.js`,
  `iconosAgrupadores.jsx`, `AgrupadorView.jsx`, `profundidad.js`, `estadosAsincronos.js`, `test-motion-f6.mjs`) son
  piezas de esa misma Fase 3 o de la corrección `flow-end`. Lo he comprobado leyendo sus diferencias.
- **Sin secretos ni credenciales:**
  - ni claves, ni tokens, ni `service_role`, ni claves privadas, ni el correo;
  - el único UUID es el de ejemplo, `123e4567-…`;
  - sin archivos grandes ni temporales: el más grande ocupa 48 KB.

## Lo que ha fallado

`verificar.sh`: **todo en verde menos 1 comprobación del recorrido en Chromium** (`scripts/test-app-real.mjs`):

```
✗ FIT 7/8 — ayer, pendiente de recuperar (aún no es rojo)
```

**Causa:**
- Es una comprobación de **Fitness**, no de Horarios. Viene del commit `f639df8` («Fitness: rediseño completo»), y el
  trabajo de la Fase 3 no la toca: no aparece en el diff.
- La línea 14371 busca en el calendario del historial la celda de **ayer**, sin llevar antes el calendario al mes de esa
  fecha.
- Las demás celdas sí lo hacen, con `alMesDe_f7r(n)`, cuyo comentario dice «puede ser el anterior: depende del día de hoy».
- **Hoy es 1 de diciembre**: ayer, el 30 de noviembre, está en el mes anterior y no aparece en la vista de diciembre.

**Fallo de la prueba según la fecha, no de la aplicación ni de la Fase 3.** Fallará cada día 1 de mes.

## Opciones (las decide Josué)

1. **Esperar a mañana** (2 de diciembre), repetir `verificar.sh` y, si sale verde, hacer el commit y el push autorizados. No
   cambia nada.
2. **Corregir la prueba**, con autorización expresa: añadir `await alMesDe_f7r(1);` antes de esa línea, como ya hacen las
   demás. Es arreglar la causa, no aflojar la comprobación. Pero toca una prueba de Fitness desde la rama de Horarios.
3. **Hacer el commit con este fallo explicado.** No lo recomiendo: va contra «terminado es `verificar.sh` en verde».

**Recomendación:** la 2, si se autoriza, porque deja la prueba bien para todos los días 1. Si no, la 1.

## Confirmación

- **Sin commit, push, PR, merge ni despliegue.**
- **Sin tocar `main`.**
- **Sin acceso** a Supabase ni a Vercel.
- **Sin corregir** R-1, R-2 ni R-3.
- **Sin cambios de código** en este encargo: solo este informe.
