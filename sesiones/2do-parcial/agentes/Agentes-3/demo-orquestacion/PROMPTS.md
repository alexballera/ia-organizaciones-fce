# Prompts de la demo · Orquestación II

Misma carpeta y mismo agente del 24/09 (`analista-datos`), con dos cosas nuevas:
el subagente **`critico`** y las reglas **8 (paralelo)** y **9 (mejora por rondas)** en `CLAUDE.md`.

## Antes de la clase (5 min)

1. **Una sola vez:** copiá los dos archivos de `agentes-nuevos/` (`critico.md` y `graficador.md`) a `.claude/agents/`, reemplazando el `graficador.md` que está. Si preferís, pedíselo a Claude Code: `Copiá agentes-nuevos/critico.md y agentes-nuevos/graficador.md a .claude/agents/ (reemplazá el graficador).`
2. Vaciá `salidas/` (dejá solo `LEEME.txt`). Borrá la carpeta `_borrar/` (son dos archivos de prueba vacíos).
3. Abrí Claude Code **en esta carpeta** (sesión nueva, para que lea los agentes) y escribí `/agents`: tienen que aparecer 8, incluido `critico`.
4. Abrí en Chrome o Edge dos pestañas: `tablero.html` y `versiones.html` (doble clic). Van a estar "esperando".
5. Si tu plan no incluye Opus, en `analista-profundo.md` cambiá `model: opus` por `model: sonnet` (hoy no se usa, pero que no moleste).

---

## A · Paralelo (abanico)

Pestaña `tablero.html` a la vista. Apretá **▶ Largar el reloj** cuando mandás el pedido.

```
Armame el tablero 2025 con tres gráficos: inflación mensual, dólar oficial y ventas por sucursal. Los datos están en datos/ (mirá datos/LEEME.txt). Que lo hagan tres graficadores en paralelo y guardalos como salidas/grafico_ipc_2025.html, salidas/grafico_dolar_2025.html y salidas/grafico_ventas_2025.html.
```

- **Plan esperado:** `🧭 Plan: [graficador ∥ graficador ∥ graficador] → auditor`
- **Qué mirar:** en Claude Code aparecen los tres subagentes corriendo a la vez. En el tablero, los gráficos llegan casi juntos y abajo aparece **paralelo vs. uno detrás del otro**.
- **Pregunta al aula:** "¿Los tres gráficos combinan entre sí?" Lo más probable es que no del todo: colores, títulos o formato de meses distintos. **Cada uno decidió solo, porque no ve a los otros.**

### A2 · El arreglo (si hay tiempo, 3 min)

```
Rehacé los tres en paralelo, pero pasales a los tres la guía datos/estilo.md.
```
Después apretá **↻ Recargar** en el tablero (los archivos se sobrescriben y la página no se entera sola).
**Qué señalar:** no cambiamos a ningún agente: cambiamos **qué contexto comparten**.

---

## B · Evaluador ↔ optimizador

`/clear` y pestaña `versiones.html` a la vista.

```
Mejorá por rondas el gráfico de inflación mensual 2025 (datos/ipc_mensual_2025.csv) hasta dejarlo listo para presentar. Guardá cada versión como salidas/grafico_ipc_v1.html, v2 y v3, y cada crítica como salidas/critica_v1.txt, v2 y v3.
```

- **Plan esperado:** `🧭 Plan: graficador (borrador) → critico → graficador → critico → … (máx. v3)`
- **Qué mirar:** las tres columnas se llenan de a una y el puntaje sube (algo como `1/6 → 4/6 → 6/6`).
- **Qué señalar:** el crítico tiene **criterios escritos** (6 puntos), cambia **de a poco** (máx. 3 cambios por ronda) y hay **corte** (6/6 o v3). Sin esas tres cosas, el loop no mejora o no termina.
- Si termina en v2 con 6/6: ¡mejor! Cortó solo. La v3 queda esperando.

---

## Bonus · Votar (paralelo para decidir)

```
Pedile a tres auditores, en paralelo y sin que se vean entre ellos, que revisen datos/ventas_sucursales_2025.csv (el sucio). Después compará los tres veredictos: ¿en qué coinciden y en qué no?
```
**Qué señalar:** mismo pedido, tres miradas independientes. Si los tres ven lo mismo, más confianza. Si no, ahí hay que mirar.

---

## Si algo falla

| Pasa esto | Hacé esto |
|---|---|
| Lanza los graficadores de a uno | "Recordá la regla 8: lanzalos los tres en el mismo mensaje." Y si igual va de a uno, mostralo: **el orquestador decide**, y por eso las reglas importan. |
| El tablero no muestra nada | ¿Abriste `tablero.html` de **esta** carpeta? ¿El archivo se llama exactamente como pide el prompt? Apretá ↻. |
| Un gráfico sale en blanco | El `.html` usa Chart.js desde internet: chequeá la conexión. |
| Tarda mucho o se traba | Abrí `plan-b/tablero.html` y `plan-b/versiones.html`: ya están resueltos. |
| El crítico da 6/6 de entrada | Pedile "sé más exigente con el criterio 4 (contexto)" o mostrá el plan B. |
