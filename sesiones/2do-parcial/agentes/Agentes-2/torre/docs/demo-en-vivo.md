# Demo en vivo: la Torre mirando a los agentes que la construyen

Todo desde Claude Code en VS Code (sin terminales), con **la carpeta `torre/` abierta**.

## 1. Sesión 1 · Torre (antes de clase; no la cierres)

```
Levantá la Torre con npm run torre en segundo plano y abrí http://127.0.0.1:4317 en el navegador.
```

Vas a ver las 5 columnas vacías y la franja de métricas arriba.

## 2. Sesión 2 · Constructor

Conversación nueva. Modo de permisos: **"preguntar antes de editar"**.

```
/siguiente CLASE
```

Construye una tarea: **R34**, la pestaña del navegador muestra cuántos agentes te necesitan ("Torre (🙋 2)").

## 3. Qué se ve en la Torre

| Momento | Columna |
|---|---|
| Abrís la conversación | ⏸️ `principal` |
| Escribís `/siguiente CLASE` | 🟢 `principal` |
| El arquitecto elige la tarea | 🟢 aparece `arquitecto`; al terminar, ✅ |
| El programador edita y corre `npm run check` | 🟢 `programador`; cambia la última herramienta (Edit, Bash…) |
| Pide un permiso | 🙋 hasta que lo aprobás en el panel de Claude Code |
| El check falla 3 veces seguidas | ⚠️ Trabado |
| El revisor aprueba y se hace el commit | ✅ los subagentes · ⏸️ `principal` |

Hacé clic en una tarjeta para ver su línea de tiempo.

## 4. Ver el resultado

En la Sesión 1: `Corré npm run build`. Recargá la pestaña de la Torre.

En la Sesión 2: `Creá el archivo prueba-permiso.txt con el texto hola.` La tarjeta pasa a 🙋 y la pestaña dice "Torre (🙋 1)". Aprobá en el panel.

## 5. Sesión 3 · Loop

```
Corré node scripts/loop.mjs --fase CLASE --vueltas 2 en segundo plano y avisame el resumen cuando termine.
```

Construye solo R35 y R36. En la Torre aparece una tarjeta `principal` nueva por vuelta. Al final, `Corré npm run build` en la Sesión 1 y recargá.

## 6. Plan B

- Sin agentes reales, en la Sesión 1: `Corré node scripts/reproducir.mjs para mostrar eventos grabados`.
- Si se traba, en la Sesión 1: `Pasá a la rama f4-f5-resuelto, reiniciá la Torre y abrila`. Volver: `Volvé a la rama main y reiniciá la Torre`.
