---
description: El revisor (contexto limpio) sobre el diff actual, contra SPEC.md
allowed-tools: Bash(git diff *), Bash(git status *)
---

Diff actual:

!`git diff HEAD`

Archivos nuevos o sin trackear:

!`git status --short`

Pasale al subagente `revisor` SOLO este diff y la lista de archivos (con el contenido de los archivos nuevos que aparezcan con `??`). Que lea `SPEC.md` y reporte lo que rompe una regla citando `R#`.

Mostrá su respuesta tal cual.
