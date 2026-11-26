import type { AddressInfo } from 'node:net';
import { describe, expect, it } from 'vitest';
import { iniciar } from '../../src/server/index.ts';

describe('R1 — solo local', () => {
  it('escucha únicamente en 127.0.0.1', async () => {
    const { servidor, puerto, cerrar } = await iniciar({ puerto: 0, rutaDb: ':memory:' });
    try {
      expect((servidor.address() as AddressInfo).address).toBe('127.0.0.1');
      const r = await fetch(`http://127.0.0.1:${puerto}/api/agentes`);
      expect(r.status).toBe(200);
    } finally {
      cerrar();
    }
  });
});
