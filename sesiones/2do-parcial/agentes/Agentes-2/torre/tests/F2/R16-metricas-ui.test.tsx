// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { Metricas } from '../../web/src/Metricas.tsx';
import { montar } from '../ayuda-ui.tsx';

describe('R16 — franja de métricas', () => {
  it('muestra vueltas, fallos, minutos en 🙋 y tiempo por agente', () => {
    const c = montar(
      <Metricas
        metricas={{
          vueltas_promedio: 1.5,
          sesiones: [{ sesion: 'S1', vueltas: 2, fallos_check: 3 }],
          agentes: [{ sesion: 'S1', agente: 'principal', tipo: 'principal', minutos_te_necesita: 2.5, minutos_total: 7 }],
        }}
      />,
    );
    expect(c.querySelector('[data-testid="m-vueltas"]')?.textContent).toBe('1.5');
    expect(c.querySelector('[data-testid="m-fallos"]')?.textContent).toBe('3');
    expect(c.querySelector('[data-testid="m-necesita"]')?.textContent).toBe('2.5');
    expect(c.querySelector('[data-testid="m-agentes"]')?.textContent).toContain('principal 7 min');
  });
});
