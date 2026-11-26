import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

type Hook = { type: string; url?: string; command?: string; timeout?: number };
const settings = () => JSON.parse(readFileSync('.claude/settings.json', 'utf8')) as { hooks: Record<string, { matcher?: string; hooks: Hook[] }[]> };
const hooksDe = (evento: string) => (settings().hooks[evento] ?? []).flatMap((m) => m.hooks);

const HTTP = ['UserPromptSubmit', 'PreToolUse', 'PostToolUse', 'PostToolUseFailure', 'PermissionRequest', 'Notification', 'Stop', 'SubagentStart', 'SubagentStop', 'PreCompact', 'SessionEnd'];

describe('R19 — hooks del repo hacia la Torre', () => {
  it.each(HTTP)('%s manda a /eventos por http con timeout corto', (evento) => {
    const h = hooksDe(evento).find((x) => x.type === 'http' && x.url === 'http://127.0.0.1:4317/eventos');
    expect(h).toBeTruthy();
    expect(h?.timeout).toBeLessThanOrEqual(2);
  });

  it('SessionStart (no acepta http) usa enviar-evento.mjs', () => {
    expect(hooksDe('SessionStart').some((h) => h.type === 'command' && h.command === 'node scripts/enviar-evento.mjs')).toBe(true);
  });

  it('siguen los sensores de F1: lint al editar y check-gate al cerrar', () => {
    expect(hooksDe('Stop').some((h) => h.command === 'node scripts/check-gate.mjs')).toBe(true);
    expect(hooksDe('PostToolUse').some((h) => h.command === 'node scripts/lint-archivo.mjs')).toBe(true);
  });
});
