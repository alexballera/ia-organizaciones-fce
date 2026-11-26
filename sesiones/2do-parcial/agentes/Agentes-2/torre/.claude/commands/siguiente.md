---
description: Una vuelta del harness — arquitecto elige, programador implementa, check, revisor, commit
argument-hint: "[fase, por ejemplo F2]"
---

Fase y notas: $ARGUMENTS (si no dice fase, usá la primera que tenga tareas en `falla`).

Estado actual:
!`node scripts/tarea.mjs resumen`

Hacé UNA vuelta, en este orden, sin saltear pasos:

1. **Arquitecto** (subagente `arquitecto`): que elija UNA tarea de la fase y la descomponga. Marcala en curso: `node scripts/tarea.mjs estado <id> en_curso`.
2. **Programador** (subagente `programador`): pasale el plan del arquitecto y el `id`. Implementa y corre `npm run check` hasta VERDE.
3. **Sensor computacional**: corré vos `npm run check` y `node scripts/tarea.mjs alcance <id>`. Si alguno falla, volvé al paso 2 con la salida real.
4. **Revisor** (subagente `revisor`): pasale SOLO la salida de `git diff` y `git status --short` (incluí el contenido de archivos nuevos) y pedile que lea `SPEC.md`.
5. Si responde `APROBADO`:
   - `node scripts/tarea.mjs estado <id> pasa`;
   - agregá una línea en `PROGRESS.md` (sección Hecho: fecha, id, qué se hizo, rondas de revisión);
   - `git add -A` y `git commit -m "<id>: <regla>"`.
6. Si observa algo: volvé al programador con las observaciones. **Máximo 2 rondas.** Si sigue sin resolverse: `node scripts/tarea.mjs estado <id> bloqueada`, anotá el motivo en `PROGRESS.md` (sección Bloqueadas) y commiteá.

Si algo necesita una decisión humana (compuerta), no la tomes: marcá la tarea `bloqueada` con el motivo y terminá.
Al final respondé en una línea: `<id> → pasa | bloqueada`.
