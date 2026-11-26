// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { lineaDeTiempo } from '../../src/core/tablero.ts';
import { LineaDeTiempo } from '../../web/src/LineaDeTiempo.tsx';
import { ev } from '../ayuda.ts';
import { montar } from '../ayuda-ui.tsx';

describe('R15 — línea de tiempo', () => {
  it('lista los eventos en orden con herramienta y resumen', () => {
    const evs = [
      ev('UserPromptSubmit', { prompt: 'arreglá el test' }),
      ev('PreToolUse', { tool_name: 'Bash', tool_input: { command: 'npm run check' } }),
      ev('PostToolUseFailure', { tool_name: 'Read', tool_input: { file_path: 'no-existe.txt' }, error: 'File does not exist' }),
    ];
    const c = montar(<LineaDeTiempo eventos={lineaDeTiempo(evs)} />);
    const items = [...c.querySelectorAll('[data-testid="linea-de-tiempo"] li')].map((li) => li.textContent ?? '');
    expect(items).toHaveLength(3);
    expect(items[0]).toContain('UserPromptSubmit');
    expect(items[0]).toContain('arreglá el test');
    expect(items[1]).toContain('Bash');
    expect(items[1]).toContain('npm run check');
    expect(items[2]).toContain('no-existe.txt');
  });
});
