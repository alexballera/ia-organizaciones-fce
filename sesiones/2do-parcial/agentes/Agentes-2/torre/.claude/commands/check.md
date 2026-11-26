---
description: Corre npm run check con la salida real y delega los arreglos al programador
allowed-tools: Bash(npm run check), Bash(node scripts/*)
---

Salida real de `npm run check` (últimas líneas):

!`node scripts/check.mjs 2>&1 | tail -80`

Si la última línea dice VERDE, respondé "check VERDE" y nada más.

Si dice ROJO: identificá qué paso falló (lint, tipos, tests, e2e) y la tarea `en_curso` (`node scripts/tarea.mjs resumen`). Delegá el arreglo al subagente `programador` pasándole esta salida tal cual. Los tests no se tocan.
