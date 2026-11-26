# Construcción en vivo: F4 (aprobar) y F5 (lanzar)

Fuente del bloque "Construcción en vivo" del deck (slides 13a–13e) y del guion.
Todo se corre desde `torre/` salvo que diga otra cosa. Ruta completa:
`C:\Users\estre\Documents\AUMENTA AI\CURSO INTRO IA\Tecnicatura DATOS IA\Agentes 2\torre`

---

## 0. Antes de la clase (10 min, en casa)

| Chequeo | Comando | Tiene que dar |
|---|---|---|
| Dependencias | `npm install` | sin errores |
| Check en verde | `npm run check` | todo ✓ (F2 y F3 en "pasa") |
| Tareas listas | `node scripts/tarea.mjs resumen F4` y `... F5` | todas en `falla` |
| Torre arriba | `npm run torre` → abrir http://127.0.0.1:4317 | tablero con 5 columnas |
| Plan B existe | `git branch --list f4-f5-resuelto` | la rama aparece (si no, ver §6) |
| Sin worktrees viejos | `git worktree list` | solo `torre` |

Dejá abiertas: **terminal 1** con `npm run torre`, el **navegador** en la Torre al costado y **dos terminales más** para los programadores.

---

## 1. El plan (slide 13a)

| Fase | Carril A (worktree `f4-a` / `f5-a`) | Carril B (worktree `f4-b` / `f5-b`) | Después, en `main` |
|---|---|---|---|
| **F4** | **R22** permiso retenido (`src/server/permisos.ts`) → **R23** botones (`web/src/Permiso.tsx`) | **R24** `torre-mcp` (`src/mcp/torre-mcp.ts`) → **R25** revisiones en el servidor (`src/server/revisiones.ts`) → **R26** estado por revisión (`src/core/estado.ts`) → **R27** panel (`web/src/Revision.tsx`) | **R28** integración (rutas, `.mcp.json`, hook, componentes) |
| **F5** | **R29** lanzador → **R30** topes y Detener (los dos en `src/server/lanzador.ts`) | **R31** formulario (`web/src/NuevoAgente.tsx`) → **R32** salida (`web/src/Salida.tsx`) | **R33** integración |

**Por qué van en paralelo:** los dos carriles no comparten ningún archivo. Lo único compartido es la memoria (`features.json` y `PROGRESS.md`):
- `PROGRESS.md` mergea con `merge=union` (está en `.gitattributes`);
- en `features.json` las tareas del carril A y las del B están separadas por la línea de la tarea de integración. Por eso git no ve conflicto.

---

## 2. F4 paso a paso

### Paso 1 · Crear los dos worktrees (3 min)

```powershell
git worktree add ../torre-wt/f4-a -b f4-a
git worktree add ../torre-wt/f4-b -b f4-b
cmd /c mklink /J "..\torre-wt\f4-a\node_modules" "C:\Users\estre\Documents\AUMENTA AI\CURSO INTRO IA\Tecnicatura DATOS IA\Agentes 2\torre\node_modules"
cmd /c mklink /J "..\torre-wt\f4-b\node_modules" "C:\Users\estre\Documents\AUMENTA AI\CURSO INTRO IA\Tecnicatura DATOS IA\Agentes 2\torre\node_modules"
```

**En la Torre:** todavía nada. Explicá que el worktree es otra carpeta con otra rama del mismo repo, y que el junction evita 775 MB de `node_modules` por copia.
**Plan B:** si `mklink` falla, `npm install` adentro del worktree (tarda ~1 min).

> **Tests primero.** Ya existen los tests de R22, R23 y R26 (en rojo). Para R24, R25, R27, R28 y F5 todavía no: antes de lanzar ese carril, pedile a Claude: `Escribí tests/F4/R25-revisiones.test.ts a partir de R25 de SPEC.md, siguiendo el estilo de tests/F4/R22-permisos.test.ts. No implementes nada.` Lo leés en pantalla y lo aprobás (compuerta humana). Recién ahí corre el programador.

### Paso 2 · Lanzar los dos programadores (1 min) → corren ~20 min

Terminal 2:

```powershell
cd ..\torre-wt\f4-a
claude --permission-mode default
```

Prompt del **programador A**:

```
Sos el carril A de F4. Corré /siguiente F4 tomando SOLO las tareas R22 y después R23, en ese orden.
No toques archivos que no estén en el campo "archivos" de esas tareas en features.json.
Cuando R23 quede en "pasa" y commiteada, frená y avisame.
```

Terminal 3:

```powershell
cd ..\torre-wt\f4-b
claude --permission-mode default
```

Prompt del **programador B**:

```
Sos el carril B de F4. Corré /siguiente F4 tomando SOLO las tareas R24, R25, R26 y R27, en ese orden.
No toques archivos que no estén en el campo "archivos" de esas tareas en features.json.
Cuando R27 quede en "pasa" y commiteada, frená y avisame.
```

**En la Torre:**
- aparecen **dos sesiones nuevas**, con carpetas `f4-a` y `f4-b`, en 🟢;
- adentro de cada sesión aparecen las tarjetas de los subagentes: `arquitecto` (opus), `programador` (sonnet) y `revisor` (opus). Pasan a ✅ cuando terminan;
- **acá el programador A pasa a 🙋 porque pidió permiso** (con `--permission-mode default`, el primer `npm run check` o el primer `git commit` pide permiso). **Aprobalo desde la terminal.** Remarcá que todavía no se puede aprobar desde la Torre: eso es justo lo que estamos construyendo;
- si un programador falla el check 3 veces seguidas, su tarjeta pasa a ⚠️. Es el sensor de atascos funcionando.

**Mientras corren (10–15 min de teoría):** slides 13b y 13c, la franja de métricas de la Torre (vueltas, fallos del check) y `PROGRESS.md` creciendo.

**Plan B:**
- si un carril se atrasa más de 25 min: `git switch f4-f5-resuelto` en `torre/` (sin merge) y seguí desde el paso 5;
- si un carril se traba en una tarea: `node scripts/tarea.mjs estado R2x bloqueada` y avanzá con el otro.

### Paso 3 · Revisión (2 min por carril)

En cada terminal, cuando avisa que terminó:

```
/revisar
```

Si no querés usar el comando, el **prompt de revisión** es:

```
Usá el subagente revisor. Pasale SOLO el diff de esta rama contra main (git diff main...HEAD) y SPEC.md.
Que reporte únicamente lo que rompe una regla, citando R#. Si no rompe nada, que diga "aprobado".
```

**En la Torre:** aparece la tarjeta `revisor`, en 🟢 y después ✅.

### Paso 4 · Merge, compuerta humana (3 min)

En `torre/` (terminal 1 o una nueva):

```powershell
git merge f4-a
git merge f4-b
npm run check
```

Remarcá que **el merge lo decide el humano** (SPEC §4). Si `features.json` da conflicto, el resolver es quedarse con los dos lados: cada carril cambió sus propias líneas.
**Plan B:** si el merge se complica, `git merge --abort` y `git switch f4-f5-resuelto`.

### Paso 5 · Integración R28 (8 min)

En `torre/`:

```powershell
claude --permission-mode default
```

```
/siguiente F4
```

(Toma R28: es la única que queda en "falla".)

Si preferís mostrar el Ralph loop: `node scripts/loop.mjs --fase F4`, que corta solo cuando no quedan tareas en "falla".

**En la Torre:** una sesión, sus tres subagentes, y al final ✅.

Después: **reiniciá la Torre** (Ctrl+C y `npm run torre`), porque cambiaron rutas. **Reiniciá también las sesiones de Claude**, porque los hooks y `.mcp.json` se leen al arrancar.

### Paso 6 · Probar F4 (10 min) → slide 13e

**Chequeo 1: permiso desde la Torre.**

```powershell
claude --permission-mode default
```

```
Creá el archivo prueba-permiso.txt con el texto hola.
```

**En la Torre:** la tarjeta pasa a 🙋 con la herramienta `Write`, el archivo y los botones **Permitir / Denegar**. Clic en **Permitir**: el archivo se crea y la tarjeta vuelve a 🟢 y después a ⏸️.

Probá **Denegar** con otro archivo: Claude recibe el motivo.

Mostrá también el contraejemplo: con el navegador cerrado, el mismo pedido se pregunta en la terminal como siempre (nadie mira la Torre → no se retiene nada).

**Chequeo 2: `pedir_revision` con comentario.** La primera vez, Claude pregunta si habilitar el servidor MCP de `.mcp.json`: aceptalo.

```
Usá la herramienta pedir_revision de torre con resumen "Prueba de revisión en clase" y archivos ["SPEC.md"]. Después hacé exactamente lo que diga la respuesta.
```

**En la Torre:** 🙋 con el panel de revisión. Escribí `Agregá al final de PROGRESS.md la línea: revisado en clase` y apretá **Comentar**. El agente vuelve a 🟢 y lo hace.

Si queda tiempo, pedí otra revisión y apretá **Aprobar**: el agente recibe `aprobado`.

**Plan B general de F4:** si algo no anda en vivo, `git switch f4-f5-resuelto`, `npm run torre` y repetí los chequeos ahí.

---

## 3. F5 paso a paso (solo si quedan ≥ 30 min)

Es el mismo patrón que F4:

```powershell
git worktree add ../torre-wt/f5-a -b f5-a
git worktree add ../torre-wt/f5-b -b f5-b
cmd /c mklink /J "..\torre-wt\f5-a\node_modules" "C:\Users\estre\Documents\AUMENTA AI\CURSO INTRO IA\Tecnicatura DATOS IA\Agentes 2\torre\node_modules"
cmd /c mklink /J "..\torre-wt\f5-b\node_modules" "C:\Users\estre\Documents\AUMENTA AI\CURSO INTRO IA\Tecnicatura DATOS IA\Agentes 2\torre\node_modules"
```

**Programador A** (`..\torre-wt\f5-a`):

```
Sos el carril A de F5. Corré /siguiente F5 tomando SOLO R29 y después R30. No toques archivos fuera de los de esas tareas en features.json. Cuando R30 quede en "pasa" y commiteada, frená y avisame.
```

**Programador B** (`..\torre-wt\f5-b`):

```
Sos el carril B de F5. Corré /siguiente F5 tomando SOLO R31 y después R32. No toques archivos fuera de los de esas tareas en features.json. Cuando R32 quede en "pasa" y commiteada, frená y avisame.
```

Después, en `torre/`: `git merge f5-a`, `git merge f5-b` y `node scripts/loop.mjs --fase F5` (toma R33).

**Chequeo 3: lanzar un agente con el botón.** En la Torre: **Nuevo agente**, con:
- prompt `Leé SPEC.md y resumí R29 en tres líneas`;
- tipo `arquitecto`;
- rama `demo-lanzar`.

**En la Torre:** aparece la tarjeta nueva, con la salida en vivo y el botón **Detener**. La sesión nace en `..\torre-wt\demo-lanzar`, y sus hooks también llegan a la Torre porque el worktree trae `.claude/settings.json`.

Probá **Detener** con otro agente: el proceso muere y **el worktree queda** (borrarlo es una decisión humana).

**Plan B:** `git switch f4-f5-resuelto`. Si no existe, contá F5 con el slide 13d y el diagrama.

---

## 4. Limpieza al final (decisión humana: borra cosas)

Siempre **primero el junction** y recién después el worktree:

```powershell
cmd /c rmdir "..\torre-wt\f4-a\node_modules"
git worktree remove ../torre-wt/f4-a
cmd /c rmdir "..\torre-wt\f4-b\node_modules"
git worktree remove ../torre-wt/f4-b
git worktree prune
```

Hacé lo mismo con `f5-a`, `f5-b` y `demo-lanzar`. Si no, el borrado recursivo sigue el junction y se lleva el `node_modules` real.

---

## 5. Tiempos estimados

| Paso | Tiempo | Acumulado |
|---|---|---|
| 1. Worktrees | 3 min | 3 |
| 2. Programadores en paralelo (con teoría 13b/13c encima) | 20–25 min | 28 |
| 3. Revisión | 4 min | 32 |
| 4. Merge + check | 3 min | 35 |
| 5. R28 integración | 8 min | 43 |
| 6. Probar F4 | 10 min | 53 |
| F5 completo (opcional) | 30 min | 83 |

Regla de corte: si en el minuto 30 los carriles no terminaron, **plan B**.

---

## 6. Plan B

- **Rama `f4-f5-resuelto`:** tiene F4 y F5 ya hechos. Está **preparada pero sin mergear**. Para saltar: `git switch f4-f5-resuelto`, reiniciar `npm run torre`, hacer los chequeos del paso 6 y del §3. Para volver: `git switch main`.
- **Si la rama no existe:** mostrá la Torre con eventos grabados, sin agentes reales:

  ```powershell
  npm run torre
  node scripts/reproducir.mjs fixtures/eventos-crudos.jsonl
  ```

  Y construí en vivo **solo el carril A de F4** (R22 → R23) en una sola terminal, con `/siguiente F4`.
- **Si no hay red o el modelo está lento:** `reproducir.mjs` y explicar con el deck.
- **Si las tarjetas no aparecen:** fijate que `npm run torre` esté corriendo, usá `/hooks` en la sesión y reiniciá Claude (los hooks se leen al arrancar).
