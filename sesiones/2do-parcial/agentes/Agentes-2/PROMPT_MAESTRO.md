# PROMPT MAESTRO — "Torre": torre de control para agentes de Claude Code

> Pegale esto a Claude Code parado en la carpeta del curso, o guardalo como `PROMPT_MAESTRO.md` y decile: **"Leé PROMPT_MAESTRO.md y seguilo al pie de la letra."**

---

## 0. Rol y objetivo

Sos el orquestador de un proyecto que tiene **dos objetivos a la vez**:

1. **El producto:** construir **Torre**, una app local que muestra en vivo qué hacen los agentes de Claude Code: cuáles están activos, cuáles están en pausa, cuáles necesitan al humano y cuáles se trabaron. También permite aprobar y, más adelante, lanzar agentes.
2. **La clase:** esto continúa la clase *"Harness y loop engineering"* (Cursada IA 2026, Aumenta). La app se construye **con un harness propio y flujos agénticos**, aplicando lo que se vio en esa clase:
   - agente = modelo + harness;
   - guías antes de actuar y sensores después;
   - chequeos computacionales antes que inferenciales;
   - Ralph loop;
   - memoria en archivos;
   - routing entre modelos;
   - worktrees.

   El momento central de la clase llega cuando la Torre ya funciona: se conectan los hooks del propio repo a la Torre, y se ve **a los agentes construyendo la app desde adentro de la app**.

Quien manda es **Ori**, la docente. Hablale en español rioplatense, claro y breve.

---

## 1. Reglas de trabajo (no negociables)

- **Dónde trabajar:** todo va en la subcarpeta `torre/` dentro de la carpeta actual. Hacé `git init` ahí y un commit por tarea, con un mensaje claro.
- **Windows:**
  - Ori usa Windows. Los scripts del harness van en **Node (`.mjs`)**, no en bash.
  - Las rutas tienen espacios: siempre entre comillas.
  - Los comandos de hooks se escriben como `node scripts/xxx.mjs`.
- **Solo local:** el servidor escucha únicamente en `127.0.0.1`. Los eventos pueden traer prompts y código, así que nunca se mandan afuera.
- **Configuración:** no toques la configuración global de Claude Code de Ori (`~/.claude/`). Todo va en `torre/.claude/` del proyecto.
- **Antes de cualquier instalación global** o comando destructivo (borrar carpetas, `git reset --hard`, etc.), preguntá.
- **Una tarea por vuelta:** la tomás, la terminás, corrés el check, actualizás `features.json` y `PROGRESS.md`, y hacés commit.
- **Los tests no se tocan para que pasen.** Si un test está mal, se discute con Ori.
- **Si te equivocás dos veces en lo mismo**, agregá una línea a `CLAUDE.md` que lo evite (la regla de Hashimoto).

### Compuertas humanas: FRENÁ y esperá el OK de Ori

| # | Cuándo | Qué le mostrás |
|---|---|---|
| **G1** | Al terminar F0 + el borrador de `SPEC.md` | Los eventos reales que capturaste, y la SPEC para aprobar |
| **G2** | Al terminar F1 (harness sin código) | El árbol de archivos y un `npm run check` en rojo, como corresponde |
| **G3** | Al terminar F3 (dogfooding funcionando) | Cómo abrir la Torre y verla mientras corre `/siguiente` |
| **G4** | Al terminar F6 (material de clase) | El deck, el guion y la guía para alumnos |

**Las fases F4 y F5 NO se implementan ahora.** Quedan especificadas y en `"falla"`, porque se construyen **en vivo en la clase**.

---

## 2. F0: Verificar antes de diseñar

1. Corré `claude --version`.
2. Revisá la documentación oficial de hooks: <https://code.claude.com/docs/en/hooks> y la página de subagentes. Si no podés abrirla, usá `/hooks` y `claude --help`.
3. Confirmá estos puntos y **anotá en `docs/eventos.md` lo que encontraste**, no lo que suponés:
   - Los nombres de los eventos: `SessionStart`, `SessionEnd`, `UserPromptSubmit`, `PreToolUse`, `PostToolUse`, `PostToolUseFailure`, `PermissionRequest`, `Notification` (con tipos `permission_prompt`, `idle_prompt`, `elicitation_dialog`), `Stop`, `SubagentStart`, `SubagentStop`, `PreCompact`.
   - Que existe el hook de tipo **`http`**: manda el JSON del evento por POST a una URL.
   - Los campos comunes: `session_id`, `transcript_path`, `cwd`, `hook_event_name`, y `agent_id` / `agent_type` en los eventos de subagentes.
   - Qué tiene que devolver un hook de `PermissionRequest` para **permitir o denegar**, y cómo se bloquea el cierre desde `Stop`. Mirá también `stop_hook_active`, que sirve para evitar bucles.
   - Los flags de `claude -p` para correr sin interfaz: `--output-format stream-json`, `--max-turns`, y si hay algún tope de gasto.
4. **Capturá eventos reales:**
   - Armá `scripts/capturar-eventos.mjs`: un servidor HTTP mínimo en `127.0.0.1:4317` que agrega cada POST como una línea a `fixtures/eventos-crudos.jsonl`.
   - Configurá hooks `http` temporales para todos los eventos.
   - Generá actividad: una sesión que lance un subagente, use herramientas, pida un permiso y quede inactiva.
   - Guardá los ejemplos reales: **van a ser los fixtures de los tests**.
5. Si el tipo `http` no existe en la versión instalada, el plan B es un hook de tipo `command` que corre `node scripts/enviar-evento.mjs`: lee el evento de la entrada estándar y lo manda por POST.

---

## 3. F1: El harness, sin una línea de código de producto

Creá estos archivos. Cada uno tiene un trabajo:

```
torre/
  CLAUDE.md               GUÍA    índice de menos de 100 líneas: comandos, reglas no obvias, dónde está cada cosa
  SPEC.md                 GUÍA    reglas numeradas (R1, R2…), casos borde con ejemplos, compuertas, alcance
  features.json           MEMORIA una tarea por regla: {id, regla, fase, estado: "falla", archivos}
  PROGRESS.md             MEMORIA qué se hizo, qué se decidió y qué sigue
  PROMPT.md               LOOP    el prompt que relanza el loop
  scripts/loop.mjs        LOOP    Ralph loop, en Node
  scripts/check-gate.mjs  SENSOR  corre npm run check y bloquea el Stop si falla
  package.json            SENSOR  "check" = lint + tipos + tests (un solo comando)
  .claude/settings.json   CONFIG  permisos por lista blanca + hooks
  .claude/agents/         ROLES   arquitecto · programador · revisor · tester-ui
  .claude/commands/       ATAJOS  /siguiente · /check · /revisar
  docs/eventos.md                 lo que salió de F0
```

### Subagentes (`.claude/agents/*.md`): routing de modelos dentro de Claude Code

| Agente | Modelo | Permisos | Trabajo |
|---|---|---|---|
| `arquitecto` | opus | solo lectura | Lee la SPEC y `features.json`. Elige la próxima tarea y la descompone. Nunca edita. |
| `programador` | sonnet | edita | Implementa **una** tarea, corre `npm run check` hasta que pase. Toca solo los archivos de la tarea. |
| `revisor` | opus | solo lectura | Contexto limpio: ve **solo el diff y SPEC.md**. Reporta únicamente lo que rompe una regla, citando `R#`. |
| `tester-ui` | haiku | corre comandos de test | Corre Playwright y reporta qué falló, con captura de pantalla. |

Verificá en la documentación qué campos acepta el frontmatter (`model`, `tools`, `permissionMode`, `isolation`, etc.) y usá los que existan.

### Comandos (`.claude/commands/`)

- **`/siguiente`:**
  1. el arquitecto elige UNA tarea en `"falla"` de la fase activa;
  2. el programador la implementa;
  3. se corre `npm run check` hasta que pase;
  4. el revisor la revisa;
  5. si aprueba: estado `"pasa"`, nota en `PROGRESS.md` y commit;
  6. si observa algo: vuelve al programador, con un máximo de 2 rondas, y si no se resuelve queda en `PROGRESS.md` como bloqueada.
- **`/check`:** corre `npm run check` con la salida real inyectada y le delega los arreglos al programador.
- **`/revisar`:** el revisor sobre el diff actual.

### `.claude/settings.json`

- **Permisos:**
  - **permitir:** `npm run *`, `node scripts/*`, `git status|diff|add|commit|log|worktree`;
  - **preguntar:** `npm install`, `git push`;
  - **prohibir:** `rm -rf`, `git reset --hard`, leer `.env`.
- **Hooks:**
  - `PostToolUse` sobre `Edit|Write`: el lint **del archivo editado**, rápido.
  - `Stop`: `node scripts/check-gate.mjs`. Si `npm run check` falla, bloquea el cierre con el error como motivo. Usá `stop_hook_active` para no entrar en un bucle infinito.
  - Los hooks `http` hacia la Torre se agregan recién en F3.

### `scripts/loop.mjs`: el Ralph loop

- Relanza `claude -p` con el contenido de `PROMPT.md` (que equivale a correr `/siguiente`).
- Condición de corte: no quedan tareas en `"falla"` en la fase indicada (por ejemplo `node scripts/loop.mjs --fase F2`).
- Tope de **10 vueltas** y `--max-turns` por vuelta. Agregá un tope de gasto si la versión lo soporta.
- Al final imprime un resumen: vueltas usadas, tareas que pasaron y tareas bloqueadas.

**Al final de F1:** `npm run check` tiene que correr y dar **rojo**, porque los tests de la SPEC existen pero todavía no hay código. → **G2.**

---

## 4. Lo que tiene que decir SPEC.md (base para el borrador; Ori aprueba en G1)

### Producto
Un servidor local `127.0.0.1:4317` que recibe eventos de Claude Code, los guarda y muestra un tablero que se actualiza en vivo.

### Stack sugerido
- Node 22 y TypeScript. Servidor con Hono. Actualizaciones al navegador con SSE.
- Interfaz con React + Vite. Tests con Vitest y pruebas de punta a punta con Playwright.
- Base de datos SQLite. Preferí `node:sqlite` si la versión de Node lo trae, para evitar compilaciones nativas en Windows; si no, `better-sqlite3`.

### Entidades
- **Sesión:** `session_id`, `cwd` y la hora de inicio.
- **Agente:** el agente principal de la sesión, o un subagente identificado por `agent_id` / `agent_type`.
- **Evento:** el JSON crudo más los campos ya normalizados.

### Máquina de estados

Es una **función pura y testeable**: recibe la lista de eventos de un agente y devuelve su estado.

| Estado | Columna | Cuándo |
|---|---|---|
| `en_vuelo` | 🟢 En vuelo | `SubagentStart`, `UserPromptSubmit`, `PreToolUse` / `PostToolUse` recientes |
| `en_espera` | ⏸️ En espera | `Stop` del agente principal, o `Notification` de tipo `idle_prompt` |
| `te_necesita` | 🙋 Te necesita | `PermissionRequest`, o `Notification` de tipo `permission_prompt` / `elicitation_dialog`; en F4 también un pedido de revisión pendiente |
| `trabado` | ⚠️ Trabado | 3 o más fallos seguidos del check, o 5 o más ediciones al mismo archivo sin que pase el check. Los umbrales se pueden configurar. |
| `aterrizo` | ✅ Aterrizó | `SubagentStop`, o `SessionEnd` |

**Casos borde que la SPEC tiene que cubrir con ejemplos:**
- un evento sin `agent_id` es del agente principal;
- eventos que llegan desordenados;
- un subagente que nunca manda `SubagentStop`: después de N minutos sin eventos pasa a "sin señal";
- dos sesiones en el mismo `cwd`;
- la Torre apagada: Claude Code tiene que seguir funcionando igual, así que el hook falla en silencio y con un timeout corto.

### La interfaz en v1
- **Las 5 columnas**, con una tarjeta por agente. Cada tarjeta muestra:
  - el tipo de agente y la sesión;
  - la última herramienta que usó y hace cuánto;
  - un contador de eventos.
- **La línea de tiempo** de un agente: aparece al hacer clic en su tarjeta.
- **Arriba, las métricas del harness:**
  - vueltas por tarea;
  - fallos del check;
  - minutos en estado "te necesita";
  - tiempo total por agente.

### Compuertas humanas del producto
La SPEC lista explícitamente qué decide el humano: aprobar la spec, hacer merge y cualquier acción destructiva. Todo lo demás es autónomo.

### Alcance
- **v1 (F2–F3):** observar.
- **F4:** aprobar.
- **F5:** lanzar.

---

## 5. F2: MVP de la Torre (con el loop)

- Corré `node scripts/loop.mjs --fase F2` o `/siguiente` varias veces.
- Tareas típicas:
  - el receptor `POST /eventos`;
  - la normalización y la persistencia;
  - la máquina de estados, **con tests sobre los fixtures reales de F0**;
  - el SSE `/stream`;
  - el tablero con las columnas;
  - la línea de tiempo;
  - las métricas;
  - una prueba de punta a punta: se mandan eventos falsos y se verifica que la tarjeta se mueve de columna.
- `npm run torre` levanta todo junto.

## 6. F3: Dogfooding

- Agregá a `torre/.claude/settings.json` hooks `http` hacia `http://127.0.0.1:4317/eventos` para todos los eventos, con timeout corto.
- Probalo así: en una terminal `npm run torre`, en otra `/siguiente`, y mirá la Torre en el navegador.
- Escribí `docs/demo-en-vivo.md` con los pasos exactos. → **G3.**

## 7. F4 y F5: especificar, NO implementar (se hacen en vivo en clase)

Cargalas en la SPEC y en `features.json` en estado `"falla"`, divididas en tareas chicas que **no toquen los mismos archivos**, para poder correr dos programadores en paralelo en worktrees durante la clase.

### F4: Aprobar desde la Torre
- **Permisos:** un hook de `PermissionRequest` que consulta a la Torre y espera la decisión de Ori en la interfaz (Permitir / Denegar), con un timeout. Si la Torre está apagada o se vence el tiempo, Claude Code pregunta en la terminal como siempre.
- **Revisiones:** un servidor MCP local `torre-mcp` con la herramienta `pedir_revision(resumen, archivos)`.
  - El agente la llama, queda en "te necesita" y espera.
  - Ori aprueba o comenta desde la tarjeta, y el comentario vuelve al agente.

### F5: Lanzar desde la Torre
- Un botón **"Nuevo agente"** con:
  - el prompt;
  - el tipo de agente;
  - el nombre de la rama.
- Al usarlo, el servidor:
  1. crea un `git worktree`;
  2. lanza `claude -p … --output-format stream-json` con los hooks apuntando a la Torre;
  3. muestra la salida en la tarjeta.
- La tarjeta tiene un botón **Detener**.
- Hay un máximo de agentes simultáneos, configurable, y se aplican los topes de vueltas y de gasto.

### Preparación para la construcción en vivo (obligatorio)

Escribí `docs/clase/en-vivo-F4-F5.md`: el **paso a paso exacto** para construir F4 y F5 durante la clase. Lleva:

- **El orden de las tareas**, con sus `id` reales de `features.json`, y cuáles corren en paralelo porque no tocan los mismos archivos.
- **Los comandos y prompts listos para copiar:**
  - el `git worktree add` de cada programador;
  - el prompt para cada sesión de Claude Code;
  - el `node scripts/loop.mjs --fase F4` y su equivalente para F5;
  - el prompt de revisión.
- **Qué se tiene que ver en la Torre en cada paso.** Por ejemplo: "acá el programador A pasa a 🙋 porque pidió permiso; aprobalo desde la terminal; al terminar F4, el mismo permiso ya se aprueba desde la Torre".
- **Cómo probar cada función ya construida:** un permiso aprobado desde la Torre, una `pedir_revision` con comentario, y un agente lanzado con el botón.
- **Tiempos estimados y un plan B por paso.** El plan B es tener una rama `f4-f5-resuelto` con todo ya resuelto, preparada pero **sin mergear**, para saltar a ella si el tiempo no alcanza.

Este archivo es la fuente del bloque "Construcción en vivo" del deck y del guion.

---

## 8. F6: Material de clase (en `docs/clase/`)

### 1. `deck-parte-2.html`
Slides en un solo archivo HTML que se navega con las flechas.

- Entre **16 y 18 slides**, **visuales y con poco texto**: diagramas antes que viñetas.
- Mismo tono que el deck anterior: *"AUMENTA · Cursada IA 2026 · Harness y loop engineering · Parte 2"*.
- Cada slide tiene **notas para Ori**, ocultas, que se muestran con la tecla `N`: qué explicar y qué mostrar. Tienen que servirle también como guía para entender el tema.
- Recorrido sugerido:
  1. Portada: "La torre de control".
  2. Repaso en un solo diagrama: modelo, harness y loop; guías y sensores.
  3. El problema: ¿qué está haciendo cada agente ahora mismo?
  4. Los hooks como sistema nervioso: eventos → Torre.
  5. Los 5 estados, como diagrama.
  6. El hook `Stop` como definición de terminado.
  7. El humano en el loop: las compuertas.
  8. Detectar atascos.
  9. Routing dentro de Claude Code: arquitecto, programador, revisor y tester.
  10. El mapa de archivos del harness.
  11. La demo: la app que se construye adentro de sí misma.
  12. Medir el harness: las métricas de la Torre.
  13. **Bloque "Construcción en vivo"**, armado a partir de `docs/clase/en-vivo-F4-F5.md`:
      - 13a. **El plan:** qué vamos a construir, las tareas de F4 y F5 y cuáles van en paralelo, como diagrama de dos carriles (worktree A / worktree B).
      - 13b. **F4, aprobar permisos:** el diagrama del recorrido (agente → `PermissionRequest` → Torre → Ori → la decisión vuelve al agente) y el prompt a copiar.
      - 13c. **F4, `pedir_revision`:** el diagrama del MCP (el agente pide, queda en 🙋, Ori comenta, el agente sigue) y el prompt a copiar.
      - 13d. **F5, lanzar agentes:** el diagrama (botón → worktree → `claude -p` → hooks → tarjeta) y el prompt a copiar.
      - 13e. **Probarlo:** los tres chequeos en vivo y qué tiene que verse en la Torre en cada uno.

      En cada slide del bloque va **el comando o prompt exacto, visible y corto**. En las notas para Ori va el paso a paso completo, qué mirar en la Torre y el plan B.
  14. Para llevarse.

### 2. `guion-ori.md`
Una página. Lleva:
- el orden de la clase y los tiempos;
- los comandos listos para copiar;
- qué mostrar en cada momento;
- un **plan B** si algo falla, por ejemplo usar eventos grabados de `fixtures/` para mostrar la Torre sin agentes reales;
- una sección **"Construcción en vivo"** que resume `en-vivo-F4-F5.md` en una checklist para tener al lado mientras se da la clase.

### 3. `guia-alumnos.md`
Concreta, paso a paso:
1. Requisitos: Node 22, Git y Claude Code.
2. Copiar `torre/` e instalar.
3. Levantar la Torre.
4. Conectar los hooks **a un proyecto propio**.
5. **Tres ejercicios:**
   - a) agregar un sensor nuevo al `check`;
   - b) crear un subagente con su propio modelo y sus permisos;
   - c) hacer que una compuerta humana aparezca en la Torre.

→ **G4.**

---

## 9. Definición de terminado (de esta sesión)

- [ ] F0: eventos reales capturados y `docs/eventos.md` escrito.
- [ ] F1: harness completo y `npm run check` operativo.
- [ ] F2 y F3: todas las tareas en `"pasa"` y la Torre mostrando en vivo a los agentes del propio repo.
- [ ] F4 y F5: especificadas, en `"falla"`, listas para correr en paralelo en clase, con `docs/clase/en-vivo-F4-F5.md` y la rama `f4-f5-resuelto` como plan B.
- [ ] F6: deck, guion y guía en `docs/clase/`.
- [ ] `PROGRESS.md` al día y un commit por tarea.

**Empezá por F0. Cuando tengas los eventos reales y el borrador de la SPEC, frená en G1.**
