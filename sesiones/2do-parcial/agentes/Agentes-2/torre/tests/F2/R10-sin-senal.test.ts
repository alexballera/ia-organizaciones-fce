import { describe, expect, it } from 'vitest';
import { estadoDe } from '../../src/core/estado.ts';
import { ev } from '../ayuda.ts';

const MIN = 60;

describe('R10 — sin señal', () => {
  it('E5 — en vuelo sin eventos 10 minutos → sin_senal', () => {
    const a = ev('SubagentStart', { agent_id: 'A' }, 0);
    expect(estadoDe([a], Date.parse(a.recibido_en) + 9 * MIN * 1000)).toBe('en_vuelo');
    expect(estadoDe([a], Date.parse(a.recibido_en) + 10 * MIN * 1000)).toBe('sin_senal');
  });

  it('en espera sin eventos es normal', () => {
    const s = ev('Stop', {}, 0);
    expect(estadoDe([s], Date.parse(s.recibido_en) + 60 * MIN * 1000)).toBe('en_espera');
  });

  it('el umbral se configura', () => {
    const a = ev('PreToolUse', {}, 0);
    expect(estadoDe([a], Date.parse(a.recibido_en) + 61_000, { minutosSinSenal: 1 })).toBe('sin_senal');
  });
});
