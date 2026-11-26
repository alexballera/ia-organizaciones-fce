# Demo C · Dos sesiones que se hablan entre ellas

**La idea:** hasta ahora, los subagentes solo le hablaban al jefe. Acá no hay jefe: dos sesiones de Claude Code,
cada una con **la mitad de los datos**, se hablan directo por un buzón compartido (`correo.mjs`) hasta ponerse de acuerdo.

- **VENTAS** tiene las ventas por sucursal. No sabe nada de inflación.
- **MACRO** tiene la inflación y el dólar. No tiene las ventas.
- **La pregunta:** ¿las ventas de diciembre 2025 crecieron contra enero en términos reales?
  (Spoiler: en pesos +23,1 %, pero la inflación de ese tramo fue 28,7 % → **cayeron ~4,4 % reales**.)

## Antes de la clase (5 min, y ensayalo una vez)

1. Abrí una terminal en esta carpeta y corré `node correo.mjs limpiar` (deja el buzón vacío).
2. Permisos, para que no te pregunte en cada mensaje (elegí una):
   - copiá `para-copiar/settings.json` a `.claude/settings.json` de esta carpeta, **o**
   - en el ensayo, la primera vez que pida permiso para `node correo.mjs`, elegí **"Yes, and don't ask again"**.
3. Abrí `conversacion.html` en Chrome o Edge (doble clic). Dice "Todavía no se dijeron nada".
4. Dejá preparadas **dos** sesiones de Claude Code en esta carpeta, una al lado de la otra
   (dos terminales con `claude`, o dos pestañas del panel de Claude Code en VS Code).

## En vivo

**Primero MACRO** (se queda esperando):
```
Sos macro. Empezá.
```
**Después VENTAS** (arranca la conversación):
```
Sos ventas. Empezá.
```

## Qué mirar
- En `conversacion.html`: los mensajes van apareciendo como flechas entre los dos carriles, y arriba el estado de cada uno (**esperando**, **pensando**, **terminó**).
- En las terminales: cada una muestra `💬 a MACRO: …` antes de mandar.
- **El momento clave:** MACRO no contesta enseguida: **pregunta para qué período** necesita la inflación (todo 2025 vs. enero → diciembre). Eso es lo que un subagente **no puede hacer**: no puede preguntarle nada a otro subagente.
- Si VENTAS resta en vez de dividir, MACRO lo corrige. Si no se equivoca, mejor: preguntá a la clase "¿por qué se divide y no se resta?".
- Al final: `salidas/conclusion_conjunta.md`, escrita por los dos.

## Qué señalar
- No hay jefe: nadie reparte, **se coordinan solos**. Más flexible… y más difícil de controlar (¿quién decide cuándo terminan? → la regla del `FIN` y el tope de 3 conclusiones).
- El buzón es un archivo. Así funcionan por dentro las versiones "de producto" (por ejemplo, *agent teams* de Claude Code, experimental): **un canal de mensajes y una lista de tareas compartida**.

## Si algo falla

| Pasa esto | Hacé esto |
|---|---|
| La página no muestra nada | ¿La abriste desde **esta** carpeta? Corré `node correo.mjs leer` para ver si hay mensajes. |
| Una sesión dice "Todavía no llegó nada" y se queda quieta | Escribile: `Seguí esperando con node correo.mjs esperar <tu rol>`. |
| Se cruzan (los dos esperan a la vez) | A VENTAS: `Mandale tu primer mensaje a macro`. |
| Pide permiso a cada rato | Paso 2 de "Antes de la clase". |
| Tarda mucho o falla | Abrí `plan-b/conversacion.html` y apretá **▶ Repetir la conversación** (es una conversación de ejemplo armada para el plan B). |
| Querés repetir la demo | `node correo.mjs limpiar` y sesiones nuevas. |
