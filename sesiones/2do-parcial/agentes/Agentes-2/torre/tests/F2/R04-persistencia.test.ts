import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { abrirDb } from '../../src/server/db.ts';

describe('R4 — persistencia', () => {
  it('guarda en orden y sobrevive a un reinicio', () => {
    const ruta = join(mkdtempSync(join(tmpdir(), 'torre-')), 'data', 'torre.db');
    const db = abrirDb(ruta);
    db.guardar({ hook_event_name: 'SessionStart', session_id: 'S1', source: 'startup' });
    db.guardar({ hook_event_name: 'SubagentStart', session_id: 'S1', agent_id: 'A', agent_type: 'Explore' });
    db.cerrar();

    const otra = abrirDb(ruta);
    const evs = otra.eventos();
    expect(evs.map((e) => e.evento)).toEqual(['SessionStart', 'SubagentStart']);
    expect(evs[0].seq).toBeLessThan(evs[1].seq);
    expect(evs[0].crudo).toEqual({ hook_event_name: 'SessionStart', session_id: 'S1', source: 'startup' });
    expect(otra.eventosDe('S1', 'A').map((e) => e.evento)).toEqual(['SubagentStart']);
    otra.cerrar();
  });

  it('acepta :memory: para tests', () => {
    const db = abrirDb(':memory:');
    expect(db.guardar({ hook_event_name: 'Stop', session_id: 'S' }).seq).toBe(1);
  });
});
