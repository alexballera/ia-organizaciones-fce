# Guía para alumnos: la Torre de control

Una app local que muestra en vivo qué hacen tus agentes de Claude Code: cuáles están en vuelo, cuáles esperan, cuáles te necesitan, cuáles se trabaron y cuáles aterrizaron.

## 1. Requisitos

- **Node 22.18 o más nuevo:** `node --version`.
- **Git:** `git --version`.
- **Claude Code:** `claude --version`.
- Opcional, para las pruebas de punta a punta: Google Chrome instalado.

## 2. Copiar `torre/` e instalar

Copiá la carpeta `torre/` que te pasamos, **sin** `node_modules/` ni `data/`. Después:

```powershell
cd torre
npm install
npm run check
```

`npm run check` corre lint, tipos y tests en un solo comando. Tiene que dar verde.

## 3. Levantar la Torre

```powershell
npm run torre
```

Abrí http://127.0.0.1:4317. Vas a ver 5 columnas vacías: 🟢 En vuelo · ⏸️ En espera · 🙋 Te necesita · ⚠️ Trabado · ✅ Aterrizó.

La Torre escucha **solo en tu máquina** (`127.0.0.1`): los eventos traen tus prompts y tu código, y no salen de tu computadora.

¿Querés verla funcionando sin agentes? En otra terminal:

```powershell
node scripts/reproducir.mjs fixtures/eventos-crudos.jsonl
```

## 4. Conectar los hooks a un proyecto tuyo

1. Copiá `torre/scripts/enviar-evento.mjs` a `scripts/enviar-evento.mjs` **de tu proyecto**.
2. Abrí `torre/.claude/settings.json`. Copiá **solo** el bloque `"hooks"` y pegalo en `.claude/settings.json` de tu proyecto (si no existe, crealo con `{ }`). Quedate con lo de la Torre:
   - las entradas `"type": "http"` que apuntan a `http://127.0.0.1:4317/eventos`;
   - la de `SessionStart` con `node scripts/enviar-evento.mjs`.

   Los hooks de `check-gate` y de lint son de la Torre: no los copies, salvo que tu proyecto tenga `npm run check`.

   Debería quedar así (recortado):

   ```json
   {
     "hooks": {
       "SessionStart": [{ "hooks": [{ "type": "command", "command": "node scripts/enviar-evento.mjs", "timeout": 5 }] }],
       "PreToolUse":   [{ "hooks": [{ "type": "http", "url": "http://127.0.0.1:4317/eventos", "timeout": 2 }] }],
       "PostToolUse":  [{ "hooks": [{ "type": "http", "url": "http://127.0.0.1:4317/eventos", "timeout": 2 }] }]
     }
   }
   ```

   Y lo mismo para `UserPromptSubmit`, `PostToolUseFailure`, `PermissionRequest`, `Notification`, `Stop`, `SubagentStart`, `SubagentStop`, `PreCompact` y `SessionEnd`.
3. Con la Torre corriendo, abrí `claude` **desde la carpeta de tu proyecto** y pedile algo. Tu sesión aparece en 🟢.
4. Si la Torre está apagada no pasa nada: el hook falla en silencio y Claude Code sigue igual.

> Si no aparece nada: los hooks se leen al arrancar la sesión, así que cerrá y volvé a abrir `claude`. Con `/hooks` ves cuáles cargó.

## 5. Ejercicios

### a) Un sensor nuevo en el check

**Objetivo:** que `npm run check` falle si queda un `console.log` en `src/`.

1. Creá `scripts/sin-console-log.mjs`. Tiene que recorrer `src/`, buscar `console.log` y terminar con `process.exit(1)` y el archivo y la línea si encuentra uno.
2. Abrí `scripts/check.mjs` (es lo que corre `npm run check`) y sumá tu sensor como un paso más del arreglo `pasos`: `['console.log', process.execPath, ['scripts/sin-console-log.mjs']]`.
3. Probalo: agregá un `console.log` en cualquier archivo de `src/` y corré `npm run check` (rojo); sacalo (verde).
4. **Bonus:** pedile a Claude una tarea que lo tiente a dejar un `console.log`. El hook `Stop` no lo deja terminar hasta que lo saca, y en la Torre se ve el fallo del check.

### b) Un subagente con su propio modelo y permisos

**Objetivo:** un `documentador` barato que solo puede leer y escribir en `docs/`.

1. Creá `.claude/agents/documentador.md`:

   ```markdown
   ---
   name: documentador
   description: Actualiza la documentación de docs/ a partir del código. Usalo cuando cambie una funcionalidad.
   model: haiku
   tools: Read, Grep, Glob, Write
   ---
   Leé el código que te indiquen y actualizá SOLO archivos dentro de docs/. Nunca toques src/ ni tests/.
   Respondé con la lista de archivos que cambiaste.
   ```

2. En `claude`: `Usá el subagente documentador para documentar qué hace src/core/estado.ts en docs/estados.md`.
3. En la Torre aparece una tarjeta **documentador** adentro de tu sesión: 🟢 y después ✅.
4. **Pregunta:** ¿por qué `haiku` y no `opus`? ¿Qué pasaría si le sacás `Write` de `tools`?

### c) Una compuerta humana que aparezca en la Torre

**Objetivo:** que todo `git commit` necesite tu OK, y verlo como 🙋.

1. En `.claude/settings.json` de tu proyecto agregá:

   ```json
   { "permissions": { "ask": ["Bash(git commit *)"] } }
   ```

2. Abrí `claude --permission-mode default` y pedile: `Hacé un commit con los cambios actuales`.
3. En la Torre, tu sesión pasa a **🙋 Te necesita** con la herramienta `Bash` y el comando. Aprobalo en la terminal y mirá cómo vuelve a 🟢.
4. **Bonus** (si tu Torre ya tiene F4): aprobalo con el botón **Permitir** desde la Torre.
