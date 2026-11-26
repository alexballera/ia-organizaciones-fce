# SPEC — Torre

> Estado: **BORRADOR para G1**. Lo aprueba Ori. Toda regla tiene un número (`R#`) y al menos un test.
> Los datos de eventos salen de `docs/eventos.md` y `fixtures/eventos-crudos.jsonl` (capturas reales de F0).

## 0. Producto

Un servidor local en `127.0.0.1:4317` que recibe los eventos de los hooks de Claude Code, los guarda y muestra un tablero que se actualiza en vivo: qué agentes están volando, cuáles esperan, cuáles necesitan al humano, cuáles se trabaron y cuáles aterrizaron.

**Alcance:** v1 (F2–F3) **observa**. F4 **aprueba**. F5 **lanza**.
**Fuera de alcance:** usuarios y login, acceso desde la red, mandar datos afuera, borrar datos o worktrees solo, editar archivos desde la Torre.

## 1. Stack

- **Node 22+** (probado en 24) y **TypeScript** corrido directo por Node (type stripping, sin compilar ni `tsx`). Imports con extensión `.ts`.
- Servidor **Hono** sobre `@hono/node-server`. Al navegador, **SSE**.
- Interfaz **React + Vite**.
- Base **`node:sqlite`** (viene con Node; nada que compilar en Windows).
- Tests **Vitest**; punta a punta **Playwright** usando el **Chrome instalado** (`channel: "chrome"`, sin descargar navegadores).
- Lint **Biome** (un solo binario, rápido para lintear un archivo en el hook `PostToolUse`).
- `npm run check` = lint + tipos (`tsc --noEmit`) + tests. Un solo comando, un solo veredicto.

## 2. Entidades

- **Sesión:** `session_id`, `cwd`, hora de inicio (primer evento recibido).
- **Agente:** el par (`session_id`, `agente`). `agente` es el `agent_id` del evento, o `"principal"` si no trae. Tipo: `agent_type`, o `"principal"`.
- **Evento:** el JSON crudo más los campos normalizados (R3) y su número de llegada `seq`.

## 3. Reglas

### Recepción y datos (F2)

- **R1 — Solo local.** El servidor escucha únicamente en `127.0.0.1` (puerto `TORRE_PUERTO`, por defecto 4317). Nunca manda eventos a ningún otro lado.
- **R2 — Receptor.** `POST /eventos` recibe un objeto JSON con `hook_event_name` y `session_id` (strings) y responde **200 sin cuerpo** (la Torre observa: no decide nada). Cualquier otra cosa → **400** con el motivo. Un cuerpo malo nunca produce 5xx ni tira el servidor. Se acepta query string (`?via=command`).
- **R3 — Normalización** (función pura). De `(crudo, recibido_en, seq)` sale:
  `{ seq, recibido_en, session_id, agente, tipo_agente, evento, herramienta, archivo, comando, notificacion, prompt_id, cwd, crudo }`
  con `agente = agent_id ?? "principal"`, `herramienta = tool_name`, `archivo = tool_input.file_path`, `comando = tool_input.command`, `notificacion = notification_type` (`null` si no vienen).
  La hora la pone la Torre al recibir: **los eventos no traen hora**.
- **R4 — Persistencia.** SQLite en `data/torre.db` (`TORRE_DB`; `:memory:` en tests). Se guarda cada evento, crudo incluido. Si la Torre se reinicia, el tablero se reconstruye desde la base.
- **R5 — Identidad.** Cada (`session_id`, `agente`) es una tarjeta. Dos sesiones en el mismo `cwd` son dos tarjetas distintas. Los agentes con `agent_type: ""` (el compactador interno) **no** se muestran.
- **R6 — Seguridad local.** Toda petición con header `Host` distinto de `127.0.0.1:<puerto>` o `localhost:<puerto>` → 403 (evita DNS rebinding). `POST /eventos` rechaza peticiones con header `Origin` (los hooks no lo mandan; un navegador sí). No hay CORS.

### Máquina de estados (F2)

Función pura `estadoDe(eventos, ahora, umbrales)`: recibe los eventos **de un agente** en orden de llegada (`seq`) y devuelve el estado. Umbrales configurables con estos valores por defecto: `{ fallosCheck: 3, edicionesMismoArchivo: 5, minutosSinSenal: 10, comandoCheck: /npm run check/ }`.

| Estado | Columna |
|---|---|
| `en_vuelo` | 🟢 En vuelo |
| `en_espera` | ⏸️ En espera |
| `te_necesita` | 🙋 Te necesita |
| `trabado` | ⚠️ Trabado (también muestra `sin_senal`, con etiqueta gris "sin señal") |
| `aterrizo` | ✅ Aterrizó |

- **R7 — Estado base por último evento.**
  - `en_vuelo`: `SubagentStart`, `UserPromptSubmit`, `PreToolUse`, `PostToolUse`, `PostToolUseFailure`, `PreCompact`, `SessionStart` con `source: "compact"`.
  - `en_espera`: `Stop` (del principal), `Notification` `idle_prompt`, `SessionStart` (`startup`, `resume`, `clear`).
  - `te_necesita`: `PermissionRequest`, `Notification` `permission_prompt` o `elicitation_dialog`.
  - Otros tipos de `Notification` no cambian el estado.
  - Se sale de `te_necesita` con el próximo evento que no sea `Notification`.
- **R8 — Trabado.**
  - **Fallo del check:** `PostToolUseFailure` de `Bash` cuyo `comando` matchea `comandoCheck`, o un `Stop` con `stop_hook_active: true` (el check-gate bloqueó el cierre anterior).
  - **Check que pasa:** `PostToolUse` de `Bash` cuyo `comando` matchea `comandoCheck`. Pone en cero los dos contadores.
  - **Trabado** si hay `fallosCheck` fallos seguidos, o `edicionesMismoArchivo` `PostToolUse` de `Edit|Write|MultiEdit|NotebookEdit` sobre el mismo `archivo`, sin un check que pase en el medio.
- **R9 — Aterrizó.** `SubagentStop` aterriza a ese subagente. `SessionEnd` aterriza al principal **y a todos los subagentes de la sesión** que no habían aterrizado. Un subagente aterrizado no vuelve a moverse aunque lleguen eventos tardíos. El principal solo revive con un `SessionStart` nuevo (por ejemplo `--resume`).
- **R10 — Sin señal.** Un agente en `en_vuelo` sin eventos durante `minutosSinSenal` pasa a `sin_senal`. `en_espera` sin eventos es normal (espera al humano) y no cambia.
- **R11 — Prioridad.** `aterrizo` > `te_necesita` > `trabado` > `sin_senal` > estado base.

#### Casos borde (todos son tests; se arman con los fixtures reales)

| # | Llegan… | Resultado |
|---|---|---|
| E1 | `PreToolUse {session_id:"S1", tool_name:"Read"}` sin `agent_id` | tarjeta **principal · S1**, 🟢 |
| E2 | `PreToolUse {agent_id:"A"}` **antes** que `SubagentStart {agent_id:"A"}` | una sola tarjeta A, 🟢 |
| E3 | `SubagentStop A` y después un `PostToolUse A` tardío | A sigue ✅ |
| E4 | `SubagentStop` de A y **después** `PostToolUse(Agent)` del principal (orden real capturado) | A ✅, principal 🟢 |
| E5 | `SubagentStart A` a las 10:00 y nada más | a las 10:10, A en ⚠️ "sin señal" |
| E6 | el caso E5 y después `SessionEnd` de la sesión | A ✅ |
| E7 | dos `SessionStart` con distinto `session_id` y el mismo `cwd` | dos tarjetas; se distinguen por los 8 primeros caracteres del `session_id` |
| E8 | `SubagentStop {agent_type:""}` sin `SubagentStart` (compactación) | no aparece ninguna tarjeta |
| E9 | `UserPromptSubmit` con `prompt` que empieza con `<agent-message` (regreso de un subagente) | principal 🟢 (no lo escribió un humano) |
| E10 | `SessionEnd` S1 → `SessionStart {source:"resume"}` S1 | principal ✅ → ⏸️ |
| E11 | `PreToolUse Write` → `PermissionRequest Write` → `Stop` (permiso denegado en `-p`) | 🟢 → 🙋 → ⏸️ |
| E12 | 3 `PostToolUseFailure` de `npm run check` seguidos | ⚠️; un `PostToolUse` de `npm run check` → vuelve a 🟢 |
| E13 | 5 `PostToolUse Edit` sobre `src/a.ts` sin check en el medio | ⚠️ |
| E14 | La Torre apagada | Claude Code sigue igual: el hook `http` falla sin bloquear (verificado en F0) y `enviar-evento.mjs` sale con 0, sin imprimir nada, en menos de 2 s |

### En vivo e interfaz (F2)

- **R12 — SSE.** `GET /stream`. Al conectarse manda un `snapshot` con todos los agentes y su estado. Después manda `agente` cada vez que un agente cambia. Cada 30 s recalcula los estados (para que aparezca "sin señal" aunque no lleguen eventos).
- **R13 — API.** `GET /api/agentes` (lo mismo que el snapshot), `GET /api/agentes/:sesion/:agente/eventos` (línea de tiempo) y `GET /api/metricas`.
- **R14 — Tablero.** Las 5 columnas. Una tarjeta por agente con: tipo de agente, sesión (8 caracteres) y carpeta (`cwd`), la última herramienta y hace cuánto, y un contador de eventos. La tarjeta cambia de columna sin recargar la página.
- **R15 — Línea de tiempo.** Al hacer clic en una tarjeta se ven sus eventos en orden: hora, evento, herramienta y un resumen corto (comando, archivo o motivo).
- **R16 — Métricas del harness** (función pura `metricas(eventos, ahora)` y una franja arriba del tablero):
  - **vueltas por tarea**: una tarea es una sesión; cada `Stop` del principal es una vuelta (los bloqueados por el check también cuentan). Promedio y por sesión;
  - **fallos del check**: según R8, por sesión;
  - **minutos en 🙋**: suma, por agente, del tiempo pasado en `te_necesita`;
  - **tiempo total por agente**: del primer al último evento (o hasta ahora, si no aterrizó).
- **R17 — Punta a punta.** Un test de Playwright manda eventos falsos por `POST /eventos` y verifica que la tarjeta pasa de 🟢 a 🙋 a ✅ sin recargar.
- **R18 — Un comando.** `npm run torre` levanta el servidor con la interfaz ya construida en `http://127.0.0.1:4317`.

### Dogfooding (F3)

- **R19 — Hooks del repo.** `.claude/settings.json` manda **todos** los eventos de la tabla de `docs/eventos.md` a `http://127.0.0.1:4317/eventos` con hooks `http` y `timeout: 2`. `SessionStart` (que no acepta `http`) usa `node scripts/enviar-evento.mjs`.
- **R20 — Torre apagada no molesta.** Verificado por test (E14).
- **R21 — Guion de demo.** `docs/demo-en-vivo.md` con los pasos exactos: terminal 1 `npm run torre`, terminal 2 `/siguiente`, navegador en la Torre.

### CLASE — Tres funciones chicas para construir en vivo (quedan en `"falla"`)

Son chicas y se ven enseguida en la Torre. La primera se construye con `/siguiente CLASE` y las otras dos con el loop.

- **R34 — Título de la pestaña** (`web/src/titulo.ts`, `web/src/App.tsx`). `tituloDe(agentes)` devuelve `"Torre"`, o `"Torre (🙋 N)"` si N agentes están en `te_necesita`. La app actualiza `document.title` con cada novedad de `/stream`.
- **R35 — Ocultar aterrizados** (`web/src/Tablero.tsx`). Una casilla "Ocultar aterrizados" vacía la columna ✅. Al destildarla, las tarjetas vuelven.
- **R36 — Tarjeta urgente** (`web/src/Tarjeta.tsx`, `web/src/estilos.css`). Si el agente está en `te_necesita` y su último evento es de hace más de 1 minuto, la tarjeta lleva la clase `urgente`, que titila.

### UI — Mejoras de la interfaz

- **R37 — Lo importante primero** (`web/src/LineaDeTiempo.tsx`, `src/core/tablero.ts`). El panel de R15 muestra arriba solo los hitos, con nombre humano: `UserPromptSubmit` → "Pediste", `PermissionRequest` → "🙋 Pide permiso", `PostToolUseFailure` → "✗ Falló", `Stop`/`SubagentStop` → "Terminó", `SessionEnd` → "Sesión cerrada". Todos los eventos de R15 quedan plegados en "Ver todos los eventos (N)". En el resumen, el prompt va sin los bloques `<etiqueta_con-guion>…</etiqueta_con-guion>` que agregan las extensiones, y el comando va sin el `cd "…" &&` del principio.

### F4 — Aprobar desde la Torre (se construye en vivo; queda en `"falla"`)

Contrato común: R6 vale para todas las rutas. Las rutas que **deciden** exigen `Content-Type: application/json` y rechazan `Origin` distinto del de la Torre: una página web cualquiera no puede aprobar nada.

- **R22 — Permiso retenido** (`src/server/permisos.ts`). Un segundo hook `http` de `PermissionRequest` apunta a `POST /permisos`.
  - Si hay al menos un navegador conectado a `/stream`, la Torre **retiene la respuesta** hasta que Ori decide o pasan `TORRE_ESPERA_PERMISO_S` (60 s).
  - La decisión vuelve como `{"hookSpecificOutput":{"hookEventName":"PermissionRequest","decision":{"behavior":"allow"}}}` (o `"deny"` con `message`).
  - Si nadie mira la Torre o vence el tiempo: 200 vacío, y Claude Code pregunta en la terminal como siempre.
  - `GET /permisos/pendientes` y `POST /permisos/:id/decision {behavior}`.
- **R23 — Botones de permiso** (`web/src/Permiso.tsx`). En una tarjeta 🙋 con permiso pendiente: herramienta, comando o archivo, y **Permitir / Denegar**.
- **R24 — `torre-mcp`** (`src/mcp/torre-mcp.ts`). Es un servidor MCP por stdio con la herramienta `pedir_revision(resumen: string, archivos: string[])`.
  - Hace `POST /revisiones` y espera la respuesta (hasta 10 min).
  - Devuelve `"aprobado"` o el comentario de Ori.
  - Si la Torre está apagada responde enseguida `"La Torre no está disponible: seguí y dejalo anotado en PROGRESS.md"`.
- **R25 — Revisiones en el servidor** (`src/server/revisiones.ts`). `POST /revisiones` (queda abierto hasta la respuesta), `GET /revisiones/pendientes`, `POST /revisiones/:id/respuesta {aprobado, comentario}`. La revisión se asocia a la tarjeta comparando `resumen` con el `tool_input` del `PreToolUse` de `mcp__torre__pedir_revision`.
- **R26 — Estado por revisión** (`src/core/estado.ts`). Un `PreToolUse` de `mcp__torre__pedir_revision` sin su `PostToolUse` → `te_necesita`.
- **R27 — Panel de revisión** (`web/src/Revision.tsx`). Resumen, archivos, **Aprobar** y **Comentar**.
- **R28 — Integración F4** (secuencial, al final). Registra las rutas, monta los componentes en la tarjeta, agrega `.mcp.json` y el hook de `PermissionRequest` → `/permisos`.

### F5 — Lanzar desde la Torre (se construye en vivo; queda en `"falla"`)

- **R29 — Lanzador** (`src/server/lanzador.ts`). `POST /agentes {prompt, tipo, rama}`:
  1. valida: `rama` matchea `^[a-z0-9][a-z0-9._/-]{0,59}$` y no existe; `tipo` es uno de `.claude/agents/*.md`; `prompt` tiene entre 1 y 4000 caracteres. Si algo falla → 400;
  2. `git worktree add "../torre-wt/<rama>" -b <rama>` (los worktrees van **afuera** del repo);
  3. engancha `node_modules` con un junction al del repo (Windows: `mklink /J`; resto: symlink);
  4. lanza `claude -p <prompt> --agent <tipo> --output-format stream-json --verbose --max-turns <TORRE_MAX_TURNOS> --max-budget-usd <TORRE_MAX_USD>` con `cwd` en el worktree, **con lista de argumentos y sin shell**. Los hooks ya apuntan a la Torre porque el worktree trae `.claude/settings.json`;
  5. publica cada línea de stream-json por SSE como evento `salida` `{lanzamiento_id, tipo: "texto"|"herramienta"|"resultado", texto}`.
- **R30 — Topes y Detener** (`src/server/lanzador.ts`). Hasta `TORRE_MAX_AGENTES` (2) lanzamientos simultáneos; uno más → 429. `POST /agentes/:id/detener` mata el proceso y sus hijos. **Nunca** borra el worktree: eso es una acción destructiva y la hace el humano. La tarjeta muestra el comando para borrarlo (primero `rmdir` del junction).
- **R31 — Formulario "Nuevo agente"** (`web/src/NuevoAgente.tsx`). Prompt, tipo (lista de `GET /api/tipos-agente`) y rama.
- **R32 — Salida en la tarjeta** (`web/src/Salida.tsx`). Muestra las últimas 20 líneas de `salida` y el botón **Detener**.
- **R33 — Integración F5** (secuencial, al final). Registra las rutas y monta los componentes.

**Carriles para la clase** (no comparten archivos):
- F4: A = R22 → R23 · B = R24 → R25 → R26 → R27 · luego R28.
- F5: A = R29 → R30 · B = R31 → R32 · luego R33.

## 4. Compuertas humanas

**Del producto.** Decide Ori: aprobar esta SPEC, hacer cualquier merge a `main`, y toda acción destructiva (borrar worktrees o ramas, `reset`, `push`). Todo lo demás es autónomo.

**De esta construcción.** G1: eventos reales + esta SPEC · G2: harness sin código, `npm run check` en rojo · G3: dogfooding andando · G4: material de clase.

## 5. Decisiones abiertas para G1

1. `sin_senal` se muestra dentro de ⚠️ Trabado con etiqueta gris (y no como sexta columna). ¿OK?
2. "Vuelta" = cada `Stop` del principal en una sesión, y "tarea" = sesión (cada vuelta del Ralph loop es una sesión nueva). ¿OK?
3. Fallo del check incluye el `Stop` bloqueado por el check-gate (`stop_hook_active: true`). ¿OK?
4. Stack: Biome en lugar de ESLint y Playwright con el Chrome instalado. ¿OK?
5. F4 usa `@modelcontextprotocol/sdk`: lo instalo en F1 para que la clase no dependa de la red. ¿OK?
