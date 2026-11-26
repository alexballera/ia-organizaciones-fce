# PROGRESS

## Hecho

- 2026-10-22 · **F0**: eventos reales capturados (`fixtures/eventos-crudos.jsonl`, 38 eventos de 4 sesiones `-p`) y `docs/eventos.md`.
- 2026-10-22 · **G1**: Ori aprobó la SPEC con las 5 decisiones del §5.
- 2026-10-22 · **F1**: harness completo (CLAUDE.md, features.json, PROMPT.md, loop, check, check-gate, lint por archivo, agentes, comandos, settings).
- 2026-10-22 · **F2** (R1–R18): Torre funcionando. Por el límite de 40 minutos de la sesión, F2 lo implementó el orquestador directo contra los tests de la SPEC (no por el loop). Las 18 tareas están en `pasa` con `npm run check` VERDE y e2e VERDE.
- 2026-10-22 · **F3** (R19–R21): hooks del repo hacia la Torre, Torre apagada verificada, `docs/demo-en-vivo.md`.
- 2026-10-22 · **F6**: deck, guion, guía para alumnos y `docs/clase/en-vivo-F4-F5.md`.
- 2026-10-22 · **R34**: `tituloDe()` en `web/src/titulo.ts` y `useEffect` en `App.tsx` que pone `document.title` en `Torre (🙋 N)`. Revisión: 1 ronda, APROBADO.
- 2026-10-22 · **R35**: casilla "Ocultar aterrizados" en la columna ✅ de `web/src/Tablero.tsx` (estado local, destildada por defecto) que vacía esa columna. Revisión: 1 ronda, APROBADO.
- 2026-10-22 · **Aprobar permisos desde la Torre** (cherry-pick de `f4-f5-resuelto`: 1604f67 y 28acf40): R22 (permiso retenido), R23 (botones) y R26 (estado por revisión) en `pasa`, más la parte de permisos de R28 (rutas en `app.ts`, hook `PermissionRequest` → `/permisos`, botones en `App.tsx`). R28 sigue en `falla` hasta que estén R24, R25 y R27. Check VERDE con 26 tareas.

## Decisiones

- "Sin señal" va dentro de ⚠️ Trabado con etiqueta gris.
- Vuelta = cada `Stop` del principal; tarea = sesión.
- El `Stop` bloqueado por el check-gate (`stop_hook_active: true`) cuenta como fallo del check.
- Biome (lint) y Playwright con el Chrome instalado. `@modelcontextprotocol/sdk` ya instalado para F4.
- **Alcance del check** = tareas `pasa` + `en_curso` (si no pasó ninguna, la SPEC entera). Sin esto, el Ralph loop nunca podría cerrar una tarea con las demás todavía en rojo.
- `features.json` con una tarea por línea y `PROGRESS.md` con `merge=union`: dos worktrees pueden avanzar en paralelo sin conflictos.
- R6 chequea el *hostname* (127.0.0.1 o localhost), no el puerto: alcanza contra DNS rebinding y permite el puerto 0 en tests.
- Aprobar desde la Torre protege contra navegadores (R6 y `Origin`), **no contra procesos locales del mismo usuario**: cualquiera puede pegarle a `POST /permisos/:id/decision` con `curl`. Es un límite conocido; cerrarlo pediría un secreto que el agente no pueda leer. Para que un agente no corra código propio sin permiso, `Edit(./tests/**)` está en `ask` (si no, escribe un test y lo corre con `npm run check`).

## Sigue

- **F4 y F5 se construyen en vivo en la clase** (ver `docs/clase/en-vivo-F4-F5.md`). R22, R23 y R26 ya están en `main` y en verde. Los de R24, R25, R27, R28 y F5 todavía no: para esas tareas, el primer paso en clase es escribir el test a partir de la SPEC y que Ori lo apruebe. Recién ahí corre el programador.
- Seguridad: las ediciones a `scripts/`, `tests/`, `package.json` y `.claude/` piden permiso (si no, un agente podría escribir un script y correrlo con el `node scripts/*` permitido). R28 toca `.claude/settings.json`, así que en clase va a pedir permiso: es una compuerta humana a propósito.
- **Clase (cambio de plan, 2026-10-22):** Ori maneja todo desde Claude Code en VS Code, sin terminales. En vivo se construyen R34 (con `/siguiente CLASE`) y R35–R36 (con el loop). F4 y F5 quedan como "lo que sigue". El guion está en `docs/clase/guion-ori.md`.
- Rama `f4-f5-resuelto` (plan B, **sin mergear**): tiene R36 resuelto (en `main` sigue en `falla`). R22, R23, R26 y la parte de permisos de R28 ya están en `main`.
- **Falta ensayar** una vuelta real de `/siguiente CLASE` y del loop desde Claude Code antes de la clase.
- Captura interactiva de `Notification` (`permission_prompt`, `idle_prompt`): pasos en `docs/eventos.md` §8.
- Antes de pasarles `fixtures/` a los alumnos: anonimizar rutas con el usuario de Windows.

## Bloqueadas

- (ninguna)
