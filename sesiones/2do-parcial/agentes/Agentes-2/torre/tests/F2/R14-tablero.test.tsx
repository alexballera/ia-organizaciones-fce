// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import type { AgenteVista } from '../../src/core/tipos.ts';
import { Tablero } from '../../web/src/Tablero.tsx';
import { clic, montar } from '../ayuda-ui.tsx';

const AHORA = Date.parse('2026-10-22T10:05:00Z');
const agente = (x: Partial<AgenteVista>): AgenteVista => ({
  sesion: '2d504390-1831-4d1e',
  agente: 'principal',
  tipo: 'principal',
  cwd: 'C:\\Users\\ori\\torre',
  estado: 'en_vuelo',
  ultima_herramienta: 'Bash',
  ultima_herramienta_en: '2026-10-22T10:04:30Z',
  ultimo_evento_en: '2026-10-22T10:04:30Z',
  eventos: 12,
  ...x,
});

describe('R14 — tablero', () => {
  it('tiene las 5 columnas', () => {
    const c = montar(<Tablero agentes={[]} ahora={AHORA} />);
    for (const col of ['en_vuelo', 'en_espera', 'te_necesita', 'trabado', 'aterrizo']) expect(c.querySelector(`[data-testid="columna-${col}"]`)).not.toBeNull();
  });

  it('la tarjeta muestra tipo, sesión, carpeta, última herramienta, hace cuánto y eventos', () => {
    const c = montar(<Tablero agentes={[agente({})]} ahora={AHORA} />);
    const t = c.querySelector('[data-testid="columna-en_vuelo"] [data-testid="tarjeta"]');
    expect(t?.textContent).toContain('principal');
    expect(t?.textContent).toContain('2d504390');
    expect(t?.textContent).toContain('torre');
    expect(t?.textContent).toContain('Bash');
    expect(t?.textContent).toContain('hace 30 s');
    expect(t?.textContent).toContain('12 eventos');
  });

  it('cada estado va a su columna; sin señal va a Trabado con etiqueta', () => {
    const c = montar(
      <Tablero
        agentes={[agente({ agente: 'a', estado: 'te_necesita' }), agente({ agente: 'b', estado: 'sin_senal' }), agente({ agente: 'c', estado: 'aterrizo' })]}
        ahora={AHORA}
      />,
    );
    expect(c.querySelector('[data-testid="columna-te_necesita"] [data-agente="a"]')).not.toBeNull();
    expect(c.querySelector('[data-testid="columna-trabado"] [data-agente="b"]')?.textContent).toContain('sin señal');
    expect(c.querySelector('[data-testid="columna-aterrizo"] [data-agente="c"]')).not.toBeNull();
  });

  it('hacer clic en una tarjeta la elige', () => {
    const elegir = vi.fn();
    const c = montar(<Tablero agentes={[agente({})]} ahora={AHORA} onElegir={elegir} />);
    clic(c.querySelector('[data-testid="tarjeta"]'));
    expect(elegir).toHaveBeenCalledWith(expect.objectContaining({ agente: 'principal' }));
  });
});
