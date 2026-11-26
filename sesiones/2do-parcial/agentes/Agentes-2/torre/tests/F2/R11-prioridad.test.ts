import { describe, expect, it } from 'vitest';
import { estadoDe } from '../../src/core/estado.ts';
import { ev } from '../ayuda.ts';

const falla = () => ev('PostToolUseFailure', { tool_name: 'Bash', tool_input: { command: 'npm run check' } }, 0);
const HORA = 3_600_000;

describe('R11 — prioridad: aterrizo > te_necesita > trabado > sin_senal > base', () => {
  it('te_necesita le gana a trabado', () => {
    expect(estadoDe([falla(), falla(), falla(), ev('PermissionRequest', {}, 0)], Date.parse('2026-10-22T10:00:01Z'))).toBe('te_necesita');
  });

  it('aterrizo le gana a trabado', () => {
    expect(estadoDe([falla(), falla(), falla(), ev('SessionEnd', {}, 0)], Date.parse('2026-10-22T10:00:01Z'))).toBe('aterrizo');
  });

  it('trabado le gana a sin_senal', () => {
    expect(estadoDe([falla(), falla(), falla()], Date.parse('2026-10-22T10:00:00Z') + HORA)).toBe('trabado');
  });

  it('te_necesita no pasa a sin_senal aunque pase el tiempo', () => {
    expect(estadoDe([ev('PermissionRequest', {}, 0)], Date.parse('2026-10-22T10:00:00Z') + HORA)).toBe('te_necesita');
  });
});
