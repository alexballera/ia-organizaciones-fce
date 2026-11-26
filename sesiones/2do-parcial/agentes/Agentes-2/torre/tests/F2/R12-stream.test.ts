import { describe, expect, it } from 'vitest';
import { crearApp } from '../../src/server/app.ts';
import { abrirDb } from '../../src/server/db.ts';

const BASE = 'http://127.0.0.1:4317';

async function leerHasta(lector: ReadableStreamDefaultReader<Uint8Array>, buscado: string) {
  const dec = new TextDecoder();
  let todo = '';
  while (!todo.includes(buscado)) {
    const { value, done } = await lector.read();
    if (done) break;
    todo += dec.decode(value);
  }
  return todo;
}

describe('R12 — SSE /stream', () => {
  it('manda snapshot al conectarse y "agente" cuando llega un evento', async () => {
    const app = crearApp({ db: abrirDb(':memory:') });
    const r = await app.request(`${BASE}/stream`);
    const lector = (r.body as ReadableStream<Uint8Array>).getReader();
    expect(await leerHasta(lector, 'event: snapshot')).toContain('event: snapshot');
    await app.request(`${BASE}/eventos`, { method: 'POST', body: JSON.stringify({ hook_event_name: 'PreToolUse', session_id: 'S1', tool_name: 'Bash' }) });
    const llegado = await leerHasta(lector, 'en_vuelo');
    expect(llegado).toContain('event: agente');
    expect(llegado).toContain('"estado":"en_vuelo"');
    await lector.cancel();
  });

  it('recalcula solo: aparece "sin señal" sin que lleguen eventos', async () => {
    let ahora = Date.now();
    const app = crearApp({ db: abrirDb(':memory:'), ahora: () => ahora, intervaloMs: 50 });
    await app.request(`${BASE}/eventos`, { method: 'POST', body: JSON.stringify({ hook_event_name: 'PreToolUse', session_id: 'S1' }) });
    const lector = ((await app.request(`${BASE}/stream`)).body as ReadableStream<Uint8Array>).getReader();
    await leerHasta(lector, 'en_vuelo');
    ahora += 11 * 60_000;
    expect(await leerHasta(lector, 'sin_senal')).toContain('sin_senal');
    await lector.cancel();
  });
});
