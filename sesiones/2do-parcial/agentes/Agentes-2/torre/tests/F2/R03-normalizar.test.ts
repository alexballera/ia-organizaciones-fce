import { describe, expect, it } from 'vitest';
import { normalizar, validar } from '../../src/core/normalizar.ts';
import { fixtures } from '../ayuda.ts';

describe('R3 — normalización', () => {
  it('valida el cuerpo', () => {
    expect(validar({ hook_event_name: 'Stop', session_id: 'S' })).toBeNull();
    expect(validar({ session_id: 'S' })).toMatch(/hook_event_name/);
    expect(validar({ hook_event_name: 'Stop' })).toMatch(/session_id/);
    expect(validar([])).not.toBeNull();
    expect(validar(null)).not.toBeNull();
    expect(validar('hola')).not.toBeNull();
  });

  it('sin agent_id es el principal (E1)', () => {
    const e = normalizar({ hook_event_name: 'PreToolUse', session_id: 'S1', tool_name: 'Read', tool_input: { file_path: 'a.ts' } }, '2026-10-22T10:00:00.000Z', 7);
    expect(e).toMatchObject({ seq: 7, agente: 'principal', tipo_agente: 'principal', herramienta: 'Read', archivo: 'a.ts', comando: null });
  });

  it('normaliza los eventos reales de un subagente', () => {
    const sub = fixtures().find((e) => e.evento === 'PreToolUse' && e.crudo.agent_id);
    expect(sub?.tipo_agente).toBe('Explore');
    expect(sub?.agente).toBe(sub?.crudo.agent_id);
    expect(sub?.herramienta).toBe('Bash');
    expect(typeof sub?.comando).toBe('string');
  });

  it('conserva el crudo y no rompe con tool_input raro', () => {
    const crudo = { hook_event_name: 'PreToolUse', session_id: 'S', tool_input: 'texto' };
    const e = normalizar(crudo, '2026-10-22T10:00:00.000Z', 1);
    expect(e.crudo).toBe(crudo);
    expect(e.archivo).toBeNull();
  });
});
