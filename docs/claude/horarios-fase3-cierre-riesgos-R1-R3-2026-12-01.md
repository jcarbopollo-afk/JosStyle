# Horarios · Fase 3 — Cierre documental de R-1, R-2 y R-3 (2026-12-01)

**Fuentes:**
- `horarios-fase3-auditoria-definitiva-2026-11-30.md` (conclusión B, §5 y §11);
- `horarios-diagnostico-riesgos-R1-R3-2026-11-30.md`;
- `diagnostico-fechas-horarios-solo-lectura-2026-11-30.sql` (versión con 38/38 comprobaciones; SHA-256 `33188993…ab07`);
- **el resultado que Josué obtuvo al ejecutarla en producción**, tal como me lo ha transmitido.

No he vuelto a ejecutar SQL, no he accedido a Supabase ni a Vercel y no he cambiado código.

---

## 1. Resultado del diagnóstico en producción

| Dato | Resultado |
|---|---|
| Filas `horarioTop` de la cuenta | **1** |
| Último guardado (`updated_at`) | 28/11/2026, 20:01 |
| Horarios guardados | **5**, todos activos y no archivados |
| Fechas de inicio y fin | Las **10**, vacías: `sin fecha (normal)` |
| Excepciones guardadas | **0** |
| Fechas mal formadas, nulas, de otro tipo o imposibles | **Ninguna** |
| Rangos invertidos, partes no legibles | Ninguno |

**La consulta fue de solo lectura:**
- una única instrucción `WITH … SELECT`, sin escrituras, DDL, funciones propias ni RPC;
- filtrada por el UUID de la cuenta;
- **no modificó Supabase**;
- un `SELECT` tampoco dispara los disparadores de `app_data`.

---

## 2. Estado de cada riesgo

**Lo que se distingue en cada riesgo:**
- **Riesgo en el código:** lo que el código hace hoy si llega un dato así. No cambia por que los datos estén limpios.
- **Hallazgo en producción:** lo que hay guardado hoy en la cuenta real.

Los normalizadores de R-1 y R-3 están **igual en `origin/main`** (v3.162.0, lo publicado): `horario.js`, líneas 539 y 870.
El formulario de R-2 solo existe en la rama de la Fase 3, que no está publicada.

| | Riesgo en el código | Hallazgo en producción | Estado |
|---|---|---|---|
| **R-1** · excepción con fecha mal formada o vacía → pasa a hoy (P12) | **Sigue existiendo**, en `main` y en la rama. Corregido: **no**. | **Ninguno.** Hay 0 excepciones. Tampoco puede haber ninguna ya mudada a hoy y oculta como válida, que era la limitación §3.3 del diagnóstico. | **Riesgo latente, sin datos afectados.** No bloquea. |
| **R-2** · «Cambiar nombre y fechas» vacía una fecha imposible guardada | **Sigue existiendo** en la rama de la Fase 3, que no está publicada. Corregido: **no**. | **Ninguno.** 0 fechas imposibles: hoy no hay ningún horario en el que pueda darse. | **Riesgo latente, sin datos afectados.** No bloquea. |
| **R-3** · `desde`/`hasta` mal formado → sin límite, y se pierde al guardar | **Sigue existiendo**, en `main` y en la rama. Corregido: **no**. | **Ninguno visible.** Las 10 fechas están vacías, que es el estado normal. | **Riesgo latente, sin datos afectados visibles.** No bloquea. |

**Lo que los datos no pueden demostrar en R-3:** si alguna vez hubo una fecha mal formada y un guardado posterior la
convirtió en vacía, hoy sería indistinguible de una vacía legítima. No hay ningún indicio de que haya pasado:
- ninguna pantalla puede crear una fecha así;
- los cinco horarios sin fechas son coherentes con cómo se crean.

Pero los datos no lo descartan del todo.

**Lo que cambia respecto de la auditoría definitiva:**
- La probabilidad de los tres pasa de **«baja»** a **«sin datos afectados en la cuenta real a 28/11/2026, 20:01»**.
- La gravedad y el estado técnico **no cambian**: los tres defectos siguen en el código y siguen sin corregir.

---

## 3. ¿Queda algún bloqueo real para cerrar la Fase 3?

**No.** Se mantiene la **conclusión B de la auditoría definitiva: Fase 3 terminada con limitaciones documentadas.** El
diagnóstico la refuerza: los tres riesgos nuevos no afectan a los datos actuales.

**Lo que sigue abierto no es un bloqueo, pero queda constancia:**
- **Sin probar:** PostgREST (omitido), Supabase real con esta rama, Safari y el iPhone (R1). Falta la revisión en el aparato.
- **R-1 a R-3:** riesgos latentes en el código, registrados y sin datos afectados.
- **R-4 a R-7** de la auditoría, sin cambios.
- **Pendiente de autorización:** el trabajo de la Fase 3 **sigue sin commit** en `claude/horarios-fase3-compacto`.
  - La sesión corre en un contenedor temporal: si se recicla, ese trabajo se pierde.
  - No bloquea el cierre funcional, pero **es lo más urgente que falta**.
- **Para integrar en `main`, lo de siempre:**
  - la instalación en producción con `supabase/horarios-instalacion.sql`, que ejecuta Josué;
  - la autorización de merge.

---

## 4. Siguiente paso recomendado

1. **Asegurar el trabajo, ahora:** autorizar commit y push del trabajo de la Fase 3 a su rama de trabajo,
   `claude/horarios-fase3-compacto`.
   - **Sin** `main`, merge ni despliegue.
   - Antes, una pasada de `bash scripts/verificar.sh` en verde.
   - No mezcla fases: solo guarda lo ya hecho y auditado.
2. **Después, la revisión en el iPhone** (R1 y R-7) de Mis horarios, la agenda y las versiones, con la aplicación de esa rama.
3. **Más adelante, R-1 a R-3, en un encargo aparte de endurecimiento.**
   - Sin urgencia: no hay datos afectados.
   - No es requisito de la Fase 3 ni parte de la Fase 4.
   - Orden ya propuesto: R-1 primero, cuya regla ya está aprobada (P12, `docs/19` §2.7). R-3 necesita antes que Josué
     elija la regla de vigencia; la mínima es la (a). R-2 al final.

No se recomienda empezar la Fase 4 hasta cerrar los pasos 1 y 2.

---

## 5. Confirmación

- **Ningún SQL ejecutado** por mí en este encargo ni en los anteriores.
- **Sin acceso** a Supabase ni a Vercel.
- **Sin cambios** de código ni de datos.
- **Sin commit, push, PR, merge ni despliegue.**
- **Se conservan:** las decisiones aprobadas (P12, `docs/19` §2.7 y §12.4, C-91, C-92) y las limitaciones documentadas.
- **Este encargo solo añade este informe.**
