// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { type Lanzamiento, Salida } from '../../web/src/Salida.tsx';
import { boton, clic, montar } from '../ayuda-ui.tsx';

afterEach(() => vi.restoreAllMocks());

const lanzamiento = (x: Partial<Lanzamiento> = {}): Lanzamiento => ({
  id: 'L1',
  rama: 'demo-lanzar',
  tipo: 'arquitecto',
  worktree: 'C:\\torre-wt\\demo-lanzar',
  vivo: true,
  borrar: ['cmd /c rmdir "C:\\torre-wt\\demo-lanzar\\node_modules"', 'git worktree remove "C:\\torre-wt\\demo-lanzar"'],
  ...x,
});

describe('R32 — salida en la tarjeta', () => {
  it('muestra tipo, rama y solo las últimas 20 líneas', () => {
    const salida = Array.from({ length: 25 }, (_, i) => ({ tipo: 'texto' as const, texto: `línea ${String(i + 1).padStart(2, '0')}` }));
    const c = montar(<Salida lanzamiento={lanzamiento()} salida={salida} />);
    expect(c.textContent).toContain('arquitecto');
    expect(c.textContent).toContain('demo-lanzar');
    expect(c.textContent).not.toContain('línea 05');
    expect(c.textContent).toContain('línea 06');
    expect(c.textContent).toContain('línea 25');
  });

  it('Detener manda POST /agentes/:id/detener como JSON', () => {
    const f = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 200 }));
    const c = montar(<Salida lanzamiento={lanzamiento()} salida={[]} />);
    clic(boton(c, 'Detener'));
    const [url, init] = f.mock.calls[0];
    expect(url).toBe('/agentes/L1/detener');
    expect(init?.method).toBe('POST');
    expect(new Headers(init?.headers).get('content-type')).toBe('application/json');
  });

  it('terminado: sin Detener y con los comandos para borrar el worktree, el junction primero', () => {
    const c = montar(<Salida lanzamiento={lanzamiento({ vivo: false })} salida={[]} />);
    expect(boton(c, 'Detener')).toBeUndefined();
    const texto = c.textContent ?? '';
    expect(texto).toContain('cmd /c rmdir "C:\\torre-wt\\demo-lanzar\\node_modules"');
    expect(texto.indexOf('rmdir')).toBeLessThan(texto.indexOf('git worktree remove'));
  });
});
