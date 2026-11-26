# Torre — índice para agentes

Torre de control local para agentes de Claude Code: recibe los eventos de los hooks y muestra quién vuela, espera, te necesita, se trabó o aterrizó. Hablá en español rioplatense.

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run torre` | Construye la interfaz y levanta la Torre en http://127.0.0.1:4317 |
| `npm run check` | Lint (Biome) + tipos (tsc) + tests del alcance. **Un solo veredicto: VERDE o ROJO** |
| `npm run check:todo` | Lo mismo pero con la SPEC entera (todas las fases) |
| `npm run e2e` | Playwright con el Chrome instalado, en el puerto 4318 |
| `node scripts/tarea.mjs resumen [F2]` | Estado de las tareas y la próxima |
| `node scripts/tarea.mjs estado <id> <estado>` | `falla` · `en_curso` · `pasa` · `bloqueada` |
| `node scripts/tarea.mjs alcance <id>` | ¿El diff toca solo los archivos de la tarea? |
| `node scripts/loop.mjs --fase F4` | Ralph loop: relanza `claude -p` con PROMPT.md hasta terminar la fase |
| `node scripts/reproducir.mjs` | Plan B: reproduce eventos grabados contra la Torre |
| `/siguiente [fase]` · `/check` · `/revisar` | Una vuelta del harness · check con salida real · revisión contra la SPEC |

## Dónde está cada cosa

- `SPEC.md`: reglas `R#` y casos borde `E#`. **Es la fuente de verdad.**
- `features.json`: una tarea por regla, con sus `archivos` y `tests`. Se cambia solo con `scripts/tarea.mjs`.
- `PROGRESS.md`: qué se hizo, qué se decidió y qué sigue (merge=union: dos ramas pueden anotar a la vez).
- `docs/eventos.md`: lo que verificamos de los hooks. `fixtures/`: eventos reales capturados.
- `src/core/`: lógica pura (normalizar, estado, tablero, métricas). `src/server/`: Hono + SQLite + SSE. `web/src/`: React.
- `tests/F#/R##-*.test.ts(x)`: un archivo por regla. `e2e/`: Playwright.
- `.claude/agents/`: arquitecto (opus, lee) · programador (sonnet, edita) · revisor (opus, solo diff + SPEC) · tester-ui (haiku, e2e) · disenador (opus, mejoras de UI en `web/src`).

## Reglas no obvias

- **Los tests no se tocan para que pasen.** Si un test está mal, se discute con Ori.
- **El alcance del check** son las tareas `pasa` + `en_curso`. Una tarea nueva entra al check cuando la marcás `en_curso`.
- **Una tarea por vuelta**: se toma, se termina, check VERDE, revisor APROBADO, `features.json` y `PROGRESS.md` al día, commit.
- **TypeScript lo corre Node directo** (type stripping): imports relativos **con extensión `.ts`/`.tsx`**, sin `enum` ni `namespace`, `import type` para tipos.
- **Windows**: los scripts del harness son `.mjs` y se lanzan con `node`. Rutas con espacios: siempre entre comillas. Correr `claude` **desde `torre/`** (los hooks usan rutas relativas).
- **Solo local**: el servidor escucha en `127.0.0.1`. Nunca mandes eventos afuera.
- **Los eventos no traen hora**: la pone la Torre al recibir (`recibido_en`).
- **No hay dependencias nuevas** sin preguntar (`npm install` está en "preguntar").
- **Worktrees afuera del repo** (`../torre-wt/<rama>`), con `node_modules` enganchado por junction. Al borrar: primero `cmd /c rmdir` del junction.
- **Compuertas humanas**: aprobar la SPEC, merge a `main`, y toda acción destructiva (borrar worktrees o ramas, `reset`, `push`).
- **Regla de Hashimoto**: si un agente se equivoca dos veces en lo mismo, se agrega acá una línea que lo evite.

## Aprendido (Hashimoto)

- En `-p`, un archivo de settings con un evento de hook que la versión no conoce se ignora entero y en silencio.
- Ori tiene modo de permisos `auto` por defecto: para ver pedidos de permiso, `--permission-mode default`.
