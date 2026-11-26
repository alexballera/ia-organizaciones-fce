import { describe, expect, it } from 'vitest';
import { estadoDe } from '../../src/core/estado.ts';
import { despuesDe, ev, fixtures, sesion } from '../ayuda.ts';

const estado = (...evs: ReturnType<typeof ev>[]) => estadoDe(evs, despuesDe(evs[evs.length - 1]));

describe('R7 — estado base por último evento', () => {
  it.each(['SubagentStart', 'UserPromptSubmit', 'PreToolUse', 'PostToolUse', 'PostToolUseFailure', 'PreCompact'])('%s → en_vuelo', (nombre) => {
    expect(estado(ev(nombre))).toBe('en_vuelo');
  });

  it('SessionStart → en_espera; con source compact → en_vuelo', () => {
    expect(estado(ev('SessionStart', { source: 'startup' }))).toBe('en_espera');
    expect(estado(ev('PreToolUse'), ev('SessionStart', { source: 'compact' }))).toBe('en_vuelo');
  });

  it('Stop o idle_prompt → en_espera', () => {
    expect(estado(ev('PreToolUse'), ev('Stop'))).toBe('en_espera');
    expect(estado(ev('PreToolUse'), ev('Notification', { notification_type: 'idle_prompt' }))).toBe('en_espera');
  });

  it.each(['permission_prompt', 'elicitation_dialog'])('Notification %s → te_necesita', (tipo) => {
    expect(estado(ev('PreToolUse'), ev('Notification', { notification_type: tipo }))).toBe('te_necesita');
  });

  it('otras notificaciones no cambian el estado', () => {
    expect(estado(ev('PermissionRequest'), ev('Notification', { notification_type: 'auth_success' }))).toBe('te_necesita');
  });

  it('se sale de te_necesita con el próximo evento que no es Notification', () => {
    expect(estado(ev('PermissionRequest'), ev('PostToolUse', { tool_name: 'Write' }))).toBe('en_vuelo');
  });

  it('E9 — el regreso de un subagente (agent-message) deja al principal en vuelo', () => {
    const evs = sesion(fixtures(), '2d504390').filter((e) => e.agente === 'principal');
    const i = evs.findIndex((e) => e.evento === 'UserPromptSubmit' && String(e.crudo.prompt).startsWith('<agent-message'));
    expect(i).toBeGreaterThan(0);
    expect(estadoDe(evs.slice(0, i + 1), despuesDe(evs[i]))).toBe('en_vuelo');
  });

  it('E11 — permiso denegado en -p: 🟢 → 🙋 → ⏸️ (fixture real)', () => {
    const evs = sesion(fixtures(), '3f0e6491');
    const hasta = (nombre: string) => {
      const i = evs.findIndex((e) => e.evento === nombre);
      return estadoDe(evs.slice(0, i + 1), despuesDe(evs[i]));
    };
    expect(hasta('PreToolUse')).toBe('en_vuelo');
    expect(hasta('PermissionRequest')).toBe('te_necesita');
    expect(hasta('Stop')).toBe('en_espera');
  });
});
