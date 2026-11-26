# Eventos de Claude Code: lo que verificamos (F0)

Fecha: 2026-10-22 · Claude Code **2.1.291** · Node 24.14.1 · Windows 11.
Fuentes: doc oficial (`code.claude.com/docs/en/hooks`, `sub-agents`, `headless`, `cli-reference`, `permissions`) **y** eventos capturados en `fixtures/eventos-crudos.jsonl`.

Leyenda: ✅ capturado en esta máquina · 📄 solo confirmado en la doc · ⏳ pendiente de captura.

## 1. Eventos

| Evento | Estado | Campos propios (además de los comunes) |
|---|---|---|
| `SessionStart` | ✅ | `source` (`startup`, `resume`, `compact`; la doc suma `clear`, `fork`), a veces `model` |
| `SessionEnd` | ✅ | `reason` (capturado: `other`; la doc: `clear`, `resume`, `logout`, `prompt_input_exit`, `other`) |
| `UserPromptSubmit` | ✅ | `prompt` |
| `PreToolUse` | ✅ | `tool_name`, `tool_input`, `tool_use_id` |
| `PostToolUse` | ✅ | `tool_name`, `tool_input`, `tool_response`, `tool_use_id`, `duration_ms` |
| `PostToolUseFailure` | ✅ | `tool_name`, `tool_input`, `tool_use_id`, `error`, `is_interrupt`, `duration_ms` |
| `PermissionRequest` | ✅ | `tool_name`, `tool_input`, `permission_suggestions`. **Sin `tool_use_id`** |
| `Notification` | ⏳ | `message`, `title`, `notification_type` (📄) |
| `Stop` | ✅ | `stop_hook_active`, `last_assistant_message`, `background_tasks`, `session_crons` |
| `SubagentStart` | ✅ | `agent_id`, `agent_type` |
| `SubagentStop` | ✅ | `agent_id`, `agent_type`, `stop_hook_active`, `agent_transcript_path`, `last_assistant_message`, `background_tasks`, `session_crons` |
| `PreCompact` | ✅ | `trigger` (`manual` / `auto`), `custom_instructions` |

`Notification.notification_type` (📄): `permission_prompt`, `idle_prompt`, `elicitation_dialog`, y también `auth_success`, `elicitation_url_dialog`, `elicitation_complete`, `elicitation_response`, `agent_needs_input`, `agent_completed`, `quota_auto_resume_*`, `plugin_notification`. Notification no puede bloquear nada.

La doc lista más eventos (`PermissionDenied`, `StopFailure`, `PostCompact`, `PostToolBatch`, `TaskCreated`, etc.). No los usamos: en `-p` un archivo de settings con un evento que la versión no conoce **se ignora entero y en silencio** (lo dice `claude --help`).

## 2. Campos comunes (capturados)

`session_id`, `prompt_id`, `transcript_path`, `cwd`, `scratchpad_dir`, `hook_event_name`, y casi siempre `permission_mode` y `effort`.

- `permission_mode` **no viene** en `SessionStart`, `SessionEnd`, `SubagentStart` ni `PreCompact`.
- `prompt_id` **no viene** en el primer `SessionStart`. Todos los eventos de un mismo turno comparten `prompt_id`.
- `agent_id` y `agent_type` vienen en `SubagentStart`/`SubagentStop` **y en todo evento disparado adentro de un subagente** (capturado: `PreToolUse`/`PostToolUse` del subagente `Explore`). Un evento sin `agent_id` es del agente principal.
- **No hay hora en ningún evento.** La pone quien recibe (`recibido_en` en los fixtures).

## 3. El hook de tipo `http`

- Existe. Forma: `{ "type": "http", "url": "...", "timeout": 2, "headers": {...}, "allowedEnvVars": [...] }`. `timeout` en segundos (por defecto 600).
- Manda el JSON del evento por POST. Respuesta 2xx vacía = el hook no decide nada. 2xx con JSON = se interpreta igual que la salida de un hook `command`.
- Si falla la conexión, hay timeout o la respuesta no es 2xx: **error no bloqueante, Claude Code sigue**. ✅ Verificado con la Torre apagada: la sesión terminó bien (`ECONNREFUSED`, solo se ve un aviso en `SessionEnd`).
- `onFailure: "block"` existe recién desde 2.1.295. **No disponible en 2.1.291.** Mejor así: el comportamiento por defecto es el que queremos.
- **`SessionStart` no acepta `http`** (solo `command` y `mcp_tool`). Para ese evento usamos el plan B: `node scripts/enviar-evento.mjs` (lee stdin, POST con 1 s de timeout, no imprime nada porque en `SessionStart` lo impreso se suma al contexto). ✅ Funcionó (`ruta: /eventos?via=command` en los fixtures).

## 4. Decidir desde un hook

**`PermissionRequest`** (para F4). Exit 2 no sirve en este evento; hay que devolver el objeto `decision`:

```json
{ "hookSpecificOutput": { "hookEventName": "PermissionRequest",
  "decision": { "behavior": "allow" } } }
```

`behavior`: `"allow"` o `"deny"`. Con `deny` se puede sumar `message` e `interrupt: true`. Si el hook no devuelve `decision` (respuesta vacía, timeout, Torre apagada) sigue el flujo normal: en la terminal se le pregunta al humano; en `-p` se deniega.

**`PreToolUse`**: `hookSpecificOutput.permissionDecision` = `allow | deny | ask | defer`, con `permissionDecisionReason`.

**`Stop`** (el check-gate de F1). Dos formas de bloquear el cierre:
- JSON `{ "decision": "block", "reason": "..." }` (con `reason` obligatorio), o
- exit code 2 con el motivo por stderr.

`stop_hook_active: true` significa "ya estoy continuando porque un Stop hook me bloqueó antes". Además Claude Code corta solo después de **8 bloqueos seguidos** (variable `CLAUDE_CODE_STOP_HOOK_BLOCK_CAP`); el contador se reinicia cada vez que Claude usa una herramienta.

**Exit codes de hooks `command`**: 0 = ok (si stdout es JSON, se aplica); 2 = bloquea (stderr es el motivo); cualquier otro = error no bloqueante.

## 5. Correr sin interfaz (`claude -p`)

- `--output-format stream-json` **exige `--verbose`** (✅ sin él: `Error: When using --print, --output-format=stream-json requires --verbose`).
- `--max-turns N`: existe y funciona aunque no aparece en `claude --help`.
- `--max-budget-usd <monto>`: **sí hay tope de gasto** (solo con `-p`).
- `--settings <archivo|json>`: suma settings. Así cargamos los hooks de captura sin tocar ninguna config.
- `--permission-mode default|acceptEdits|plan|auto|dontAsk|bypassPermissions`, `--allowedTools "Read,Bash(node *)"`, `--model sonnet|opus|haiku|fable`.
- En `-p` se saltea el diálogo de confianza de la carpeta.
- Tipos de mensaje en stream-json (✅ `fixtures/stream-json-ejemplo.jsonl`): `system` (`init`, `hook_started`, `hook_response`, `task_started`, `task_progress`, `task_notification`…), `assistant`, `user`, `rate_limit_event` y un `result` final con `num_turns`, `result`, `is_error`, `permission_denials`, costo y `subagent_stats`. Sirve para F5.

## 6. Subagentes y comandos (para F1)

- Frontmatter de `.claude/agents/*.md`: `name`, `description` (obligatorios), `tools`, `disallowedTools`, `model` (`sonnet`, `opus`, `haiku`, `fable`, ID completo o `inherit`), `permissionMode`, `maxTurns`, `skills`, `mcpServers`, `hooks`, `memory`, `background`, `effort`, `isolation: worktree`, `color`, `omitClaudeMd` (desde 2.1.271). Campos desconocidos se ignoran sin aviso.
- `.claude/commands/*.md` sigue funcionando (ahora es lo mismo que una skill). Acepta `description`, `argument-hint`, `allowed-tools`, `model`; `$ARGUMENTS`; y `` !`comando` `` inyecta la salida real del comando en el prompt.
- Permisos: `"Bash(npm run *)"` (con espacio antes del `*`), `"Read(./.env)"`. Orden de evaluación: deny → ask → allow; gana el primero que matchea.

## 7. Sorpresas que la SPEC tiene que cubrir

1. **El regreso de un subagente parece un prompt.** Al terminar el `Explore` llegaron `PreToolUse`/`PostToolUse` de una herramienta interna `SubagentHandback` (dentro del subagente) y un `UserPromptSubmit` del principal con `prompt` que empieza con `<agent-message`. No todo `UserPromptSubmit` lo escribió un humano.
2. **Orden real**: `SubagentStop` del hijo llega **antes** que el `PostToolUse` de `Agent` del padre.
3. **Permiso**: llega `PreToolUse` y recién después `PermissionRequest` (sin `tool_use_id`). En `-p` se dispara igual (con `--permission-mode default`) y se deniega solo; lo siguiente es `Stop`.
4. **Compactar**: `PreCompact` → un `SubagentStop` **con `agent_type: ""` y sin `SubagentStart`** (es el compactador interno) → `SessionStart` con `source: "compact"`, mismo `session_id`.
5. **`--resume` reusa el `session_id`**: llega otro `SessionStart` (`source: "resume"`) después de un `SessionEnd`.
6. **Fallos**: `Bash` con exit ≠ 0 → `PostToolUseFailure` con `error: "Exit code 3"`. Leer un archivo inexistente → `PostToolUseFailure`.
7. **Modo de permisos de Ori**: por defecto es `auto`, así que un `Write` no pidió permiso. Para la demo de permisos hay que forzar `--permission-mode default`.
8. **Ventana interactiva en carpeta nueva**: el diálogo de confianza frena todo; no llega ni el `SessionStart` hasta que alguien lo acepta.
9. **Torre apagada**: Claude Code sigue igual (ver §3).
10. **Privacidad**: los eventos traen rutas con el usuario de Windows, prompts y contenido de archivos. Antes de pasarles `fixtures/` a los alumnos, anonimizar.

## 8. Pendiente (⏳)

`Notification` (`permission_prompt`, `idle_prompt`) solo sale en modo interactivo y no se dispara en `-p`. Para capturarlo (2 minutos):

```powershell
# Terminal 1, en torre/
node scripts/capturar-eventos.mjs
# Terminal 2, en torre/
claude --settings scripts/hooks-captura.json --permission-mode default
#   1) aceptar la confianza de la carpeta
#   2) pedirle: "Creá prueba-permiso.txt con el texto hola"
#   3) esperar 10 s en el diálogo de permiso y aprobar
#   4) no escribir nada durante 70 s (idle_prompt)
#   5) /exit
```

`elicitation_dialog` necesita un servidor MCP que pida datos; queda solo con la forma de la doc.
