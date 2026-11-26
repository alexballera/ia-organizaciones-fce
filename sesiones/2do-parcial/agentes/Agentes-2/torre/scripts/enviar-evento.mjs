// Hook de tipo "command" para los eventos que no aceptan "http" (SessionStart, por ejemplo).
// Lee el evento por stdin y lo manda a la Torre. Si la Torre está apagada falla en silencio:
// no imprime nada (en SessionStart lo impreso se sumaría al contexto) y sale con 0.
let cuerpo = '';
process.stdin.setEncoding('utf8');
for await (const c of process.stdin) cuerpo += c;
try {
  await fetch(process.env.TORRE_URL ?? 'http://127.0.0.1:4317/eventos?via=command', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: cuerpo,
    signal: AbortSignal.timeout(1000),
  });
} catch {}
