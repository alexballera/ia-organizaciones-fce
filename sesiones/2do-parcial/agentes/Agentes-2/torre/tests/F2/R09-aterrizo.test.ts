import { describe, expect, it } from 'vitest';
import { estadoDe } from '../../src/core/estado.ts';
import { tablero } from '../../src/core/tablero.ts';
import { despuesDe, ev, fixtures } from '../ayuda.ts';

describe('R9 — aterrizó', () => {
  it('E3 — SubagentStop y un evento tardío: sigue aterrizado', () => {
    const evs = [ev('SubagentStart', { agent_id: 'A' }), ev('SubagentStop', { agent_id: 'A' }), ev('PostToolUse', { agent_id: 'A' })];
    expect(estadoDe(evs, despuesDe(evs[2]))).toBe('aterrizo');
  });

  it('SessionEnd aterriza al principal y no revive sin SessionStart', () => {
    const evs = [ev('UserPromptSubmit'), ev('SessionEnd', { reason: 'other' }), ev('PreToolUse')];
    expect(estadoDe(evs, despuesDe(evs[2]))).toBe('aterrizo');
  });

  it('E10 — --resume: SessionEnd y después SessionStart resume → en espera', () => {
    const evs = [ev('SessionEnd'), ev('SessionStart', { source: 'resume' })];
    expect(estadoDe(evs, despuesDe(evs[1]))).toBe('en_espera');
  });

  it('E6 — SessionEnd aterriza a los subagentes que no mandaron SubagentStop', () => {
    const evs = [ev('SubagentStart', { agent_id: 'A', agent_type: 'Explore' }), ev('SessionEnd')];
    const a = tablero(evs, despuesDe(evs[1])).find((t) => t.agente === 'A');
    expect(a?.estado).toBe('aterrizo');
  });

  it('E4 — orden real: SubagentStop del hijo antes que PostToolUse(Agent) del padre (fixture)', () => {
    const evs = fixtures();
    const i = evs.findIndex((e) => e.evento === 'SubagentStop' && e.tipo_agente === 'Explore');
    const hasta = evs.slice(0, i + 2);
    expect(hasta[i + 1]).toMatchObject({ evento: 'PostToolUse', herramienta: 'Agent', agente: 'principal' });
    const ts = tablero(hasta, despuesDe(hasta[i + 1]));
    expect(ts.find((t) => t.tipo === 'Explore')?.estado).toBe('aterrizo');
    expect(ts.find((t) => t.agente === 'principal' && t.sesion === hasta[i + 1].session_id)?.estado).toBe('en_vuelo');
  });
});
