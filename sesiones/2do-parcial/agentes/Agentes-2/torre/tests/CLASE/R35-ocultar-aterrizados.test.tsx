// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import type { AgenteVista, Estado } from '../../src/core/tipos.ts';
import { Tablero } from '../../web/src/Tablero.tsx';
import { clic, montar } from '../ayuda-ui.tsx';

const agente = (estado: Estado, id: string): AgenteVista => ({
  sesion: 'S1',
  agente: id,
  tipo: 'principal',
  cwd: null,
  estado,
  ultima_herramienta: null,
  ultima_herramienta_en: null,
  ultimo_evento_en: '2026-10-22T10:00:00Z',
  eventos: 1,
});

describe('R35 — ocultar aterrizados', () => {
  it('una casilla "Ocultar aterrizados" vacía la columna ✅ y deja las demás', () => {
    const c = montar(<Tablero agentes={[agente('aterrizo', 'viejo'), agente('en_vuelo', 'nuevo')]} ahora={Date.parse('2026-10-22T10:01:00Z')} />);
    const casilla = [...c.querySelectorAll('label')].find((l) => l.textContent?.includes('Ocultar aterrizados'))?.querySelector('input[type="checkbox"]');
    expect(casilla).toBeTruthy();
    expect(c.querySelector('[data-testid="columna-aterrizo"] [data-agente="viejo"]')).not.toBeNull();

    clic(casilla);
    expect(c.querySelector('[data-testid="columna-aterrizo"] [data-agente="viejo"]')).toBeNull();
    expect(c.querySelector('[data-testid="columna-en_vuelo"] [data-agente="nuevo"]')).not.toBeNull();

    clic(casilla);
    expect(c.querySelector('[data-testid="columna-aterrizo"] [data-agente="viejo"]')).not.toBeNull();
  });
});
