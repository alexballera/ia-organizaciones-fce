import { describe, expect, it } from 'vitest';
import { crearApp } from '../../src/server/app.ts';
import { abrirDb } from '../../src/server/db.ts';

const evento = JSON.stringify({ hook_event_name: 'Stop', session_id: 'S1' });

describe('R6 — seguridad local', () => {
  it('rechaza Host ajeno (DNS rebinding)', async () => {
    const app = crearApp({ db: abrirDb(':memory:') });
    expect((await app.request('http://malo.example:4317/api/agentes')).status).toBe(403);
    expect((await app.request('http://localhost:4317/api/agentes')).status).toBe(200);
    expect((await app.request('http://127.0.0.1:4317/api/agentes')).status).toBe(200);
  });

  it('POST /eventos con Origin (un navegador) → 403', async () => {
    const db = abrirDb(':memory:');
    const r = await crearApp({ db }).request('http://127.0.0.1:4317/eventos', {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: 'https://malo.example' },
      body: evento,
    });
    expect(r.status).toBe(403);
    expect(db.eventos()).toHaveLength(0);
  });
});
