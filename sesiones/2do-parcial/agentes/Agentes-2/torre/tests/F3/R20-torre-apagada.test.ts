import { spawnSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';

describe('R20 / E14 — la Torre apagada no molesta', () => {
  it('enviar-evento.mjs sale con 0, sin imprimir nada y en menos de 2 s', () => {
    const t = Date.now();
    const r = spawnSync(process.execPath, ['scripts/enviar-evento.mjs'], {
      input: JSON.stringify({ hook_event_name: 'SessionStart', session_id: 'S1' }),
      env: { ...process.env, TORRE_URL: 'http://127.0.0.1:4399/eventos' },
      encoding: 'utf8',
    });
    expect(r.status).toBe(0);
    expect(r.stdout).toBe('');
    expect(Date.now() - t).toBeLessThan(2000);
  });
});
