import { describe, expect, it } from 'vitest';
import { tablero } from '../../src/core/tablero.ts';
import { despuesDe, ev, fixtures } from '../ayuda.ts';

describe('R5 — identidad: una tarjeta por (sesión, agente)', () => {
  it('E1 — sin agent_id es el principal de la sesión', () => {
    const e = ev('PreToolUse', { tool_name: 'Read' });
    const [t] = tablero([e], despuesDe(e));
    expect(t).toMatchObject({ sesion: 'S1', agente: 'principal', tipo: 'principal', estado: 'en_vuelo', ultima_herramienta: 'Read', eventos: 1 });
  });

  it('E2 — un evento del subagente antes que su SubagentStart: una sola tarjeta', () => {
    const a = ev('PreToolUse', { agent_id: 'A', agent_type: 'Explore', tool_name: 'Bash' });
    const b = ev('SubagentStart', { agent_id: 'A', agent_type: 'Explore' });
    const ts = tablero([a, b], despuesDe(b));
    expect(ts).toHaveLength(1);
    expect(ts[0]).toMatchObject({ agente: 'A', tipo: 'Explore', estado: 'en_vuelo', eventos: 2 });
  });

  it('E7 — dos sesiones en el mismo cwd son dos tarjetas', () => {
    const a = ev('SessionStart', { session_id: 'aaaaaaaa-1', source: 'startup' });
    const b = ev('SessionStart', { session_id: 'bbbbbbbb-2', source: 'startup' });
    expect(tablero([a, b], despuesDe(b)).map((t) => t.sesion).sort()).toEqual(['aaaaaaaa-1', 'bbbbbbbb-2']);
  });

  it('E8 — el compactador interno (agent_type "") no aparece (fixture real)', () => {
    const evs = fixtures();
    expect(evs.some((e) => e.evento === 'SubagentStop' && e.tipo_agente === '')).toBe(true);
    const ts = tablero(evs, despuesDe(evs[evs.length - 1]));
    expect(ts.every((t) => t.tipo !== '')).toBe(true);
    expect(ts.filter((t) => t.tipo === 'Explore')).toHaveLength(1);
  });
});
