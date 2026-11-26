# Equipo de pares: dos sesiones que se hablan

En esta carpeta **no hay jefe**. Corren dos sesiones de Claude Code al mismo tiempo, cada una con un rol,
y se hablan **directamente** por un buzón compartido. Nadie hace de intermediario.

Al empezar, te dicen tu rol (`ventas` o `macro`). **Leé `equipo/<tu-rol>.md` y seguilo.**

## El buzón (la única forma de hablar con el otro)

```
node correo.mjs enviar <yo> <otro> "<mensaje>"     # mandar
node correo.mjs esperar <yo>                        # quedarte esperando la respuesta (hasta 100 s)
```

- Después de **cada** mensaje que mandás, corré `esperar`. Si dice "Todavía no llegó nada", volvé a correrlo (hasta 4 veces).
- **No leas `chat/` a mano** ni escribas ahí: solo con `correo.mjs`.
- El mensaje va entre comillas dobles: **no uses comillas dobles adentro** del texto.
- Mensajes **cortos**: 1 a 3 oraciones. Si das un número, decí de qué período es y de qué archivo sale.
- **No supongas** lo que sabe el otro: preguntale.
- La conversación termina cuando alguno manda un mensaje que empieza con `FIN`.

## En tu terminal

Antes de cada mensaje, mostrá una línea así, para que la clase siga la conversación:
`💬 a MACRO: <lo que vas a mandar, resumido>`

Al final, mostrá `🗺️ Conversación` con la lista de mensajes que mandaste y recibiste (una línea cada uno).
