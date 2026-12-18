# Búsqueda universal: revisar código y seguridad

_2026-12-18 · Entorno 3 — Buscador universal · tipos: Skill, Servidor MCP, Plugin de Claude Code, Librería_

**Entendido como:** code review, security, security audit

## Skill — instrucciones y guiones para Claude Code (no entran en la aplicación)

_6 encontrados en skills.sh; 3 relevantes._

| # | Nombre | Editor | Rel. | Total | Seguridad | Licencia | Señales |
|---|---|---|---|---|---|---|---|
| 1 | [receiving-code-review](https://skills.sh/obra/superpowers/receiving-code-review) | obra | 0.5 | 7.8 | 4 | si | — |
| 2 | [code-review-and-quality](https://skills.sh/addyosmani/agent-skills/code-review-and-quality) | addyosmani | 0.5 | 7.1 | 4 | si | ejecuta_comandos, inyeccion_indirecta |
| 3 | [firebase-security-rules-auditor](https://skills.sh/firebase/agent-skills/firebase-security-rules-auditor) | firebase | 0.5 | 6.7 | 7 | si | exfiltracion, inyeccion_indirecta |

### receiving-code-review

Use when receiving code review feedback, before implementing suggestions, especially if feedback seems unclear or technically questionable - requires technical rigor and verification, not performative agreement or blind implementation

- adopcion: 9/10 — 274128 instalaciones (skills.sh)
- actividad: —/10 — Sin fecha de actividad (skills.sh no la publica).
- madurez: —/10 — No medible para una skill.
- seguridad: 4/10 — 5 auditoría(s), peor riesgo medio — Gen Agent Trust Hub: pass (SAFE) · Socket: pass · Snyk: warn (MEDIUM) · Runlayer: pass (NONE) · ZeroLeaks: pass (NONE)
- licencia: 10/10 — MIT (la del repositorio) — Permisiva: uso comercial permitido; conservar el aviso de copyright.
- procedencia: 4/10 — Editor «obra» sin verificar: leer el contenido entero.
- compatibilidad: 10/10 — Formato Agent Skills, válido en Claude Code. Sin señales en contra.
- Instalación (manual, NO ejecutada): `npx skills add obra/superpowers --skill receiving-code-review` — Orden manual: el buscador no instala nada. Leer el contenido antes de ejecutarla.

### code-review-and-quality

Conducts multi-axis code review. Use before merging any change. Use when reviewing code written by yourself, another agent, or a human. Use when you need to assess code quality across multiple dimensions before it enters the main branch. Use when asked to review a diff or a pull request, even when the diff is pasted inline and the review looks quick to do from reading it.

- adopcion: 9/10 — 109050 instalaciones (skills.sh)
- actividad: —/10 — Sin fecha de actividad (skills.sh no la publica).
- madurez: —/10 — No medible para una skill.
- seguridad: 4/10 — 5 auditoría(s), peor riesgo medio — Gen Agent Trust Hub: pass (SAFE) · Socket: pass · Snyk: warn (MEDIUM) · Runlayer: warn (MEDIUM) · ZeroLeaks: pass (NONE)
- licencia: 10/10 — MIT (la del repositorio) — Permisiva: uso comercial permitido; conservar el aviso de copyright.
- procedencia: 4/10 — Editor «addyosmani» sin verificar: leer el contenido entero.
- compatibilidad: 7/10 — ejecuta_comandos, inyeccion_indirecta
- ⚠️ Ejecuta órdenes o guiones en la máquina: revisar cuáles antes de activarla.
- ⚠️ Lee contenido de fuera (webs, archivos) que podría traer instrucciones escondidas.
- Instalación (manual, NO ejecutada): `npx skills add addyosmani/agent-skills --skill code-review-and-quality` — Orden manual: el buscador no instala nada. Leer el contenido antes de ejecutarla.

### firebase-security-rules-auditor

>-

- adopcion: 9/10 — 163787 instalaciones (skills.sh)
- actividad: —/10 — Sin fecha de actividad (skills.sh no la publica).
- madurez: —/10 — No medible para una skill.
- seguridad: 7/10 — 3 auditoría(s), peor riesgo bajo — Gen Agent Trust Hub: pass (SAFE) · Socket: pass · Snyk: pass (LOW)
- licencia: 10/10 — Apache-2.0 (la del repositorio) — Permisiva: uso comercial permitido; conservar el aviso de copyright.
- procedencia: 4/10 — Editor «firebase» sin verificar: leer el contenido entero.
- compatibilidad: 3/10 — exfiltracion, inyeccion_indirecta
- ⚠️ La auditoría detecta posible envío de datos fuera: no usar sin revisión a fondo.
- ⚠️ Lee contenido de fuera (webs, archivos) que podría traer instrucciones escondidas.
- Instalación (manual, NO ejecutada): `npx skills add firebase/agent-skills --skill firebase-security-rules-auditor` — Orden manual: el buscador no instala nada. Leer el contenido antes de ejecutarla.

## Servidor MCP — herramientas externas que Claude Code puede llamar (no entran en la aplicación)

_6 encontrados en registro MCP; 3 relevantes._

| # | Nombre | Editor | Rel. | Total | Seguridad | Licencia | Señales |
|---|---|---|---|---|---|---|---|
| 1 | [Website Security Audit](https://eazetech.co/tools/website-security-audit) | eazetech-co | 0.5 | 6.1 | — | revisar | — |
| 2 | [Homo Universalis — A2A-MCP Symbiotic Bridge, Macaroons, PQ C2PA, MPC & Agentic Office Governance](https://homouniversalis.ai/oracle/pont) | david-porto-baraldes | 0.5 | 5.4 | — | revisar | servicio_externo |
| 3 | [Selectd](https://selectd.ai/docs/ai-assistants) | desconocido | 0.5 | 5.4 | — | revisar | servicio_externo |

### Website Security Audit

Passive security audit of a public website: HTTPS, headers, cookies, TLS, DNS, email, security.txt

- adopcion: —/10 — Sin datos de adopción (el registro MCP no los publica).
- actividad: 10/10 — Última versión en el registro hace 32 días.
- madurez: 2/10 — En el registro desde hace 1 meses.
- seguridad: —/10 — Sin OpenSSF Scorecard: revisar el código del servidor.
- licencia: 2/10 — ninguna — Sin licencia declarada. No entra en la aplicación, pero sin licencia no hay permiso de copia: aclararla antes de adoptarla.
- procedencia: 4/10 — Editor «eazetech-co» sin verificar: leer el contenido entero.
- compatibilidad: 10/10 — Servidor local por npm, sin señales en contra.
- Instalación (manual, NO ejecutada): `claude mcp add website-security-audit -- npx -y @eazetech/website-security-audit-mcp` — Orden manual: el buscador no instala nada. Leer el contenido antes de ejecutarla.

### Homo Universalis — A2A-MCP Symbiotic Bridge, Macaroons, PQ C2PA, MPC & Agentic Office Governance

Zero-auth A2A-MCP Bridge: ES256+Macaroon, rug-pull gate, PQ C2PA, BGW MPC, Justice & Scholar.

- adopcion: —/10 — Sin datos de adopción (el registro MCP no los publica).
- actividad: 10/10 — Última versión en el registro hace 16 días.
- madurez: 2/10 — En el registro desde hace 1 meses.
- seguridad: —/10 — Sin OpenSSF Scorecard: revisar el código del servidor.
- licencia: 2/10 — ninguna — Sin licencia declarada. No entra en la aplicación, pero sin licencia no hay permiso de copia: aclararla antes de adoptarla.
- procedencia: 4/10 — Editor «david-porto-baraldes» sin verificar: leer el contenido entero.
- compatibilidad: 7/10 — servicio_externo
- ⚠️ Servidor remoto: lo que Claude le pase sale a un tercero. Nunca con datos de Josué.
- Instalación (manual, NO ejecutada): `claude mcp add --transport http homo-universalis-a2a-mcp-symbiotic-bridge-macaroons-pq-c2pa-mpc-agentic-office-governance https://homouniversalis.ai/mcp/diamond?pillar=a2a-mcp-symbiotic-bridge` — Orden manual: el buscador no instala nada. Leer el contenido antes de ejecutarla.

### Selectd

Security Brain for AI agents: check CVEs against your company and read its security context.

- adopcion: —/10 — Sin datos de adopción (el registro MCP no los publica).
- actividad: 10/10 — Última versión en el registro hace 24 días.
- madurez: 2/10 — En el registro desde hace 1 meses.
- seguridad: —/10 — Sin OpenSSF Scorecard: revisar el código del servidor.
- licencia: 2/10 — ninguna — Sin licencia declarada. No entra en la aplicación, pero sin licencia no hay permiso de copia: aclararla antes de adoptarla.
- procedencia: 4/10 — Editor «desconocido» sin verificar: leer el contenido entero.
- compatibilidad: 7/10 — servicio_externo
- ⚠️ Servidor remoto: lo que Claude le pase sale a un tercero. Nunca con datos de Josué.
- Instalación (manual, NO ejecutada): `claude mcp add --transport http selectd https://selectd.ai/mcp` — Orden manual: el buscador no instala nada. Leer el contenido antes de ejecutarla.

## Plugin de Claude Code — paquetes de skills, órdenes, ganchos y MCP para Claude Code

_6 encontrados en directorio oficial de plugins; 3 relevantes._

| # | Nombre | Editor | Rel. | Total | Seguridad | Licencia | Señales |
|---|---|---|---|---|---|---|---|
| 1 | [claude-security](https://github.com/anthropics/claude-plugins-official/tree/main/plugins/claude-security) | ✓ Anthropic | 1 | 8.7 | 6 | si | paquete_completo |
| 2 | [security-guidance](https://github.com/anthropics/claude-plugins-official/tree/main/plugins/security-guidance) | ✓ Anthropic | 1 | 8.7 | 6 | si | paquete_completo |
| 3 | [aws-agents-for-devsecops](https://github.com/aws/agent-toolkit-for-aws) | aws | 1 | 7.5 | 6 | si | paquete_completo, repositorio_externo |

### claude-security

Find and fix vulnerabilities before attackers exploit them. A team of agents maps your code, hunts for exploitable flaws and challenges every finding, so you spend your time on real bugs. Get patches analyzed by a panel of agents, and apply them when you choose. Triage other scanners' results, build a threat model, review pull requests with a GitHub Action, and see your hosted Claude Security find

- adopcion: 10/10 — 49606 estrellas del repositorio
- actividad: —/10 — Sin fecha en el directorio.
- madurez: —/10 — Sin fecha en el directorio.
- seguridad: 6/10 — Versión fijada a un commit concreto en el directorio oficial (lo que se instala no cambia por detrás). Sin auditoría pública.
- licencia: 10/10 — Apache-2.0 — Permisiva: uso comercial permitido; conservar el aviso de copyright.
- procedencia: 9/10 — Publicado por Anthropic (directorio curado). Procedencia conocida, no garantía.
- compatibilidad: 8/10 — paquete_completo
- ⚠️ Un plugin puede traer órdenes, ganchos (hooks) y servidores MCP: revisar cada pieza, no solo la descripción.
- Instalación (manual, NO ejecutada): `/plugin install claude-security@claude-plugins-official` — Orden manual: el buscador no instala nada. Leer el contenido antes de ejecutarla.

### security-guidance

Security review for Claude-generated code. Pattern-based warnings on edits, LLM-powered diff review on Stop, and an agentic commit reviewer that catches injection, XSS, SSRF, hardcoded secrets, and 25+ other vulnerability classes.

- adopcion: 10/10 — 49606 estrellas del repositorio
- actividad: —/10 — Sin fecha en el directorio.
- madurez: —/10 — Sin fecha en el directorio.
- seguridad: 6/10 — Versión fijada a un commit concreto en el directorio oficial (lo que se instala no cambia por detrás). Sin auditoría pública.
- licencia: 10/10 — Apache-2.0 — Permisiva: uso comercial permitido; conservar el aviso de copyright.
- procedencia: 9/10 — Publicado por Anthropic (directorio curado). Procedencia conocida, no garantía.
- compatibilidad: 8/10 — paquete_completo
- ⚠️ Un plugin puede traer órdenes, ganchos (hooks) y servidores MCP: revisar cada pieza, no solo la descripción.
- Instalación (manual, NO ejecutada): `/plugin install security-guidance@claude-plugins-official` — Orden manual: el buscador no instala nada. Leer el contenido antes de ejecutarla.

### aws-agents-for-devsecops

Investigate incidents, review code and execute UAT for release readiness, scan code for vulnerabilities, and run penetration tests with AWS DevOps Agent and AWS Security Agent.

- adopcion: 7/10 — 3810 estrellas del repositorio
- actividad: —/10 — Sin fecha en el directorio.
- madurez: —/10 — Sin fecha en el directorio.
- seguridad: 6/10 — Versión fijada a un commit concreto en el directorio oficial (lo que se instala no cambia por detrás). Sin auditoría pública.
- licencia: 10/10 — Apache-2.0 — Permisiva: uso comercial permitido; conservar el aviso de copyright.
- procedencia: 7/10 — Listado en un directorio curado; editor «Amazon Web Services».
- compatibilidad: 7/10 — paquete_completo, repositorio_externo
- ⚠️ Un plugin puede traer órdenes, ganchos (hooks) y servidores MCP: revisar cada pieza, no solo la descripción.
- ⚠️ El código vive en un repositorio externo al directorio oficial.
- Instalación (manual, NO ejecutada): `/plugin install aws-agents-for-devsecops@claude-plugins-official` — Orden manual: el buscador no instala nada. Leer el contenido antes de ejecutarla.

## Librería — código que se importa en JosStyle (afecta a la aplicación)

_6 encontrados en npm, github; 3 relevantes._

| # | Nombre | Editor | Rel. | Total | Seguridad | Licencia | Señales |
|---|---|---|---|---|---|---|---|
| 1 | [Hack-with-Github/Awesome-Hacking](https://github.com/Hack-with-Github/Awesome-Hacking) | hack-with-github | 0.5 | 10 | — | si | — |
| 2 | [eslint-plugin-security](git+https://github.com/eslint-community/eslint-plugin-security.git) | eslint-community | 0.5 | 9.3 | 5 | si | — |
| 3 | [cloudflare/security-audit-skill](https://github.com/cloudflare/security-audit-skill) | ✓ Cloudflare | 0.5 | 9.3 | — | si | — |

### Hack-with-Github/Awesome-Hacking

A collection of various awesome lists for hackers, pentesters and security researchers

- adopcion: 10/10 — 128559 estrellas
- actividad: 10/10 — Última actividad hace 52 días.
- madurez: 10/10 — Existe desde hace 10.7 años.
- seguridad: —/10 — Sin OpenSSF Scorecard ni datos de avisos.
- licencia: 10/10 — CC0-1.0 — Permisiva: uso comercial permitido; conservar el aviso de copyright.
- compatibilidad: 10/10 — Sin señales en contra (heurística: confirmar a mano).

### eslint-plugin-security

Security rules for eslint

- adopcion: 10/10 — 2381 estrellas · 6065438 descargas/semana
- actividad: 10/10 — Última actividad hace 49 días.
- madurez: 10/10 — Existe desde hace 11.1 años.
- seguridad: 5/10 — 0 aviso(s)
- licencia: 10/10 — Apache-2.0 — Permisiva: uso comercial permitido; conservar el aviso de copyright.
- compatibilidad: 10/10 — Sin señales en contra (heurística: confirmar a mano).
- Instalación (manual, NO ejecutada): `npm install eslint-plugin-security` — Para la APLICACIÓN: no se añade sin el diagnóstico de Entorno 3 y la autorización de Entorno 1 (docs/28).

### cloudflare/security-audit-skill

A coding-agent skill for multi-phase security audits with independently verified, machine-readable findings

- adopcion: 10/10 — 88764 estrellas
- actividad: 10/10 — Última actividad hace 1 días.
- madurez: 4/10 — Existe desde hace 0.5 años.
- seguridad: —/10 — Sin OpenSSF Scorecard ni datos de avisos.
- licencia: 10/10 — MIT — Permisiva: uso comercial permitido; conservar el aviso de copyright.
- compatibilidad: 10/10 — Sin señales en contra (heurística: confirmar a mano).

---
_Los números solo ordenan. Nada se instala: cada orden de instalación es manual y se revisa antes. Ningún resultado se declara seguro._
