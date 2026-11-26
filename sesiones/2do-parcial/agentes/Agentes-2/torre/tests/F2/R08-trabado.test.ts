import { describe, expect, it } from 'vitest';
import { estadoDe } from '../../src/core/estado.ts';
import { despuesDe, ev } from '../ayuda.ts';

const falla = (cmd = 'npm run check') => ev('PostToolUseFailure', { tool_name: 'Bash', tool_input: { command: cmd } });
const pasa = () => ev('PostToolUse', { tool_name: 'Bash', tool_input: { command: 'npm run check' } });
const edita = (archivo = 'src/a.ts') => ev('PostToolUse', { tool_name: 'Edit', tool_input: { file_path: archivo } });
const estado = (evs: ReturnType<typeof ev>[], umbrales = {}) => estadoDe(evs, despuesDe(evs[evs.length - 1]), umbrales);

describe('R8 — trabado', () => {
  it('E12 — 3 fallos seguidos del check → trabado; uno que pasa lo destraba', () => {
    expect(estado([falla(), falla()])).toBe('en_vuelo');
    expect(estado([falla(), falla(), falla()])).toBe('trabado');
    expect(estado([falla(), falla(), falla(), pasa()])).toBe('en_vuelo');
  });

  it('un check que pasa en el medio reinicia la cuenta', () => {
    expect(estado([falla(), falla(), pasa(), falla()])).toBe('en_vuelo');
  });

  it('un Stop bloqueado por el check-gate (stop_hook_active) cuenta como fallo', () => {
    expect(estado([falla(), falla(), ev('Stop', { stop_hook_active: true })])).toBe('trabado');
  });

  it('otros comandos que fallan no cuentan', () => {
    expect(estado([falla('npm run lint'), falla('ls'), falla('git push')])).toBe('en_vuelo');
  });

  it('E13 — 5 ediciones al mismo archivo sin check → trabado', () => {
    expect(estado([edita(), edita(), edita(), edita()])).toBe('en_vuelo');
    expect(estado([edita(), edita(), edita(), edita(), edita()])).toBe('trabado');
    expect(estado(['a', 'b', 'c', 'd', 'e'].map((f) => edita(f)))).toBe('en_vuelo');
    expect(estado([edita(), edita(), edita(), edita(), pasa(), edita()])).toBe('en_vuelo');
  });

  it('los umbrales se configuran', () => {
    expect(estado([falla(), falla()], { fallosCheck: 2 })).toBe('trabado');
    expect(estado([falla('pytest'), falla('pytest'), falla('pytest')], { comandoCheck: /pytest/ })).toBe('trabado');
  });
});
