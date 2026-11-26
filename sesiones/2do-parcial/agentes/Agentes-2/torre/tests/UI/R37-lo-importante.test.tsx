// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { lineaDeTiempo } from '../../src/core/tablero.ts';
import { LineaDeTiempo } from '../../web/src/LineaDeTiempo.tsx';
import { ev } from '../ayuda.ts';
import { montar } from '../ayuda-ui.tsx';

const bash = { tool_name: 'Bash', tool_input: { command: 'cd "C:/Users/ori/AUMENTA AI/torre" && npm run check' } };

describe('R37 — lo importante primero', () => {
  const evs = [
    ev('UserPromptSubmit', { prompt: '<browser_instruction># Claude in Chrome\nusá las tools</browser_instruction>arreglá el test' }),
    ev('PreToolUse', bash),
    ev('PermissionRequest', bash),
    ev('PostToolUse', bash),
    ev('PostToolUseFailure', { tool_name: 'Read', tool_input: { file_path: 'no-existe.txt' }, error: 'File does not exist' }),
    ev('Stop', { last_assistant_message: 'Listo' }),
  ];
  const c = montar(<LineaDeTiempo eventos={lineaDeTiempo(evs)} />);
  const textos = (sel: string) => [...c.querySelectorAll(`${sel} li`)].map((li) => li.textContent ?? '');

  it('arriba muestra solo los hitos, con nombres humanos', () => {
    const hitos = textos('[data-testid="hitos"]');
    expect(hitos).toHaveLength(4);
    expect(hitos[0]).toContain('Pediste');
    expect(hitos[1]).toContain('Pide permiso');
    expect(hitos[2]).toContain('Falló');
    expect(hitos[3]).toContain('Terminó');
  });

  it('el prompt sin los bloques que agregan las extensiones y el comando sin el cd', () => {
    const [prompt, permiso] = textos('[data-testid="hitos"]');
    expect(prompt).toContain('arreglá el test');
    expect(prompt).not.toContain('browser_instruction');
    expect(permiso).toContain('npm run check');
    expect(permiso).not.toContain('cd ');
  });

  it('todos los eventos quedan plegados', () => {
    const plegado = c.querySelector('details');
    expect(plegado?.open).toBe(false);
    expect(plegado?.querySelectorAll('[data-testid="linea-de-tiempo"] li')).toHaveLength(6);
  });
});
