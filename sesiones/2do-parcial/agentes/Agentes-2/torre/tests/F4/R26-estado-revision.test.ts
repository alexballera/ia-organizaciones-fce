import { describe, expect, it } from 'vitest';
import { estadoDe } from '../../src/core/estado.ts';
import { despuesDe, ev } from '../ayuda.ts';

const pide = () => ev('PreToolUse', { tool_name: 'mcp__torre__pedir_revision', tool_input: { resumen: 'R22 listo', archivos: ['src/server/permisos.ts'] } });

describe('R26 — estado por revisión pendiente', () => {
  it('pedir_revision sin respuesta → te_necesita', () => {
    const evs = [ev('UserPromptSubmit'), pide()];
    expect(estadoDe(evs, despuesDe(evs[1]))).toBe('te_necesita');
  });

  it('cuando vuelve la respuesta (PostToolUse) → en_vuelo', () => {
    const evs = [pide(), ev('PostToolUse', { tool_name: 'mcp__torre__pedir_revision' })];
    expect(estadoDe(evs, despuesDe(evs[1]))).toBe('en_vuelo');
  });

  it('una revisión pendiente no pasa a sin_senal aunque tarde', () => {
    const p = pide();
    expect(estadoDe([p], despuesDe(p, 3600))).toBe('te_necesita');
  });
});
