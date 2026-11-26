import { describe, expect, it } from 'vitest';
import { crearApp } from '../../src/server/app.ts';
import { abrirDb } from '../../src/server/db.ts';

const URL_BASE = 'http://127.0.0.1:4317';
const json = (cuerpo: unknown) => ({ method: 'POST', headers: { 'content-type': 'application/json' }, body: typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo) });

describe('R2 — receptor POST /eventos', () => {
  it('guarda y responde 200 sin cuerpo', async () => {
    const db = abrirDb(':memory:');
    const app = crearApp({ db });
    const r = await app.request(`${URL_BASE}/eventos`, json({ hook_event_name: 'PreToolUse', session_id: 'S1', tool_name: 'Read' }));
    expect(r.status).toBe(200);
    expect(await r.text()).toBe('');
    expect(db.eventos()).toHaveLength(1);
  });

  it('acepta query string (?via=command)', async () => {
    const app = crearApp({ db: abrirDb(':memory:') });
    const r = await app.request(`${URL_BASE}/eventos?via=command`, json({ hook_event_name: 'SessionStart', session_id: 'S1' }));
    expect(r.status).toBe(200);
  });

  it.each([['{no es json'], [JSON.stringify([1, 2])], [JSON.stringify({ session_id: 'S' })], [JSON.stringify({ hook_event_name: 'Stop' })]])('cuerpo malo → 400 (%s)', async (cuerpo) => {
    const db = abrirDb(':memory:');
    const r = await crearApp({ db }).request(`${URL_BASE}/eventos`, json(cuerpo));
    expect(r.status).toBe(400);
    expect(db.eventos()).toHaveLength(0);
  });
});
