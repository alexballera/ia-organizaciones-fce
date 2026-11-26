// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Permiso } from '../../web/src/Permiso.tsx';
import { boton, clic, montar } from '../ayuda-ui.tsx';

afterEach(() => vi.restoreAllMocks());

describe('R23 — botones de permiso', () => {
  it('muestra la herramienta y el detalle; Permitir y Denegar mandan la decisión', () => {
    const fetchFalso = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 200 }));
    const c = montar(<Permiso pendiente={{ id: 'p1', herramienta: 'Bash', detalle: 'git push' }} />);
    expect(c.textContent).toContain('Bash');
    expect(c.textContent).toContain('git push');

    clic(boton(c, 'Permitir'));
    clic(boton(c, 'Denegar'));
    const llamadas = fetchFalso.mock.calls.map(([url, init]) => [url, JSON.parse(String((init as RequestInit).body))]);
    expect(llamadas).toContainEqual(['/permisos/p1/decision', { behavior: 'allow' }]);
    expect(llamadas).toContainEqual(['/permisos/p1/decision', expect.objectContaining({ behavior: 'deny' })]);
    expect((fetchFalso.mock.calls[0][1] as RequestInit).method).toBe('POST');
  });
});
