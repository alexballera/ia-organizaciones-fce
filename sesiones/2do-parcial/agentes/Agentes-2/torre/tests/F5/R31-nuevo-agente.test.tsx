// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { NuevoAgente } from '../../web/src/NuevoAgente.tsx';
import { boton, clic, montar } from '../ayuda-ui.tsx';

afterEach(() => vi.restoreAllMocks());

/** Deja correr los fetch pendientes. */
const tic = () => act(() => new Promise<void>((r) => setTimeout(r, 0)));

/** Escribe en un campo controlado de React (en jsdom hay que pasar por el setter nativo). */
function escribir(el: Element | null, valor: string) {
  if (!el) throw new Error('no encontré el campo');
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value')?.set?.call(el, valor);
  act(() => {
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  });
}

function fetchFalso(respuesta: Response) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => (url === '/api/tipos-agente' ? Response.json(['arquitecto', 'programador']) : respuesta));
}

const pedidoA = (f: ReturnType<typeof fetchFalso>, url: string) => f.mock.calls.find(([u]) => u === url)?.[1];

describe('R31 — formulario Nuevo agente', () => {
  it('ofrece los tipos de /api/tipos-agente y manda {prompt, tipo, rama} como JSON a POST /agentes', async () => {
    const f = fetchFalso(Response.json({ id: 'L1' }, { status: 201 }));
    const c = montar(<NuevoAgente />);
    await tic();
    expect([...c.querySelectorAll<HTMLOptionElement>('select[name="tipo"] option')].map((o) => o.value)).toEqual(['arquitecto', 'programador']);

    escribir(c.querySelector('textarea[name="prompt"]'), 'Leé SPEC.md y resumí R29 en tres líneas');
    escribir(c.querySelector('select[name="tipo"]'), 'programador');
    escribir(c.querySelector('input[name="rama"]'), 'demo-lanzar');
    clic(boton(c, 'Lanzar'));
    await tic();

    const init = pedidoA(f, '/agentes');
    expect(init?.method).toBe('POST');
    expect(new Headers(init?.headers).get('content-type')).toBe('application/json');
    expect(JSON.parse(String(init?.body))).toEqual({ prompt: 'Leé SPEC.md y resumí R29 en tres líneas', tipo: 'programador', rama: 'demo-lanzar' });
  });

  it('el tipo arranca en el primero de la lista; si el servidor rechaza, muestra el motivo', async () => {
    const f = fetchFalso(new Response('ya hay 2 agentes lanzados', { status: 429 }));
    const c = montar(<NuevoAgente />);
    await tic();
    escribir(c.querySelector('textarea[name="prompt"]'), 'Decí hola');
    escribir(c.querySelector('input[name="rama"]'), 'otra');
    clic(boton(c, 'Lanzar'));
    await tic();

    expect(JSON.parse(String(pedidoA(f, '/agentes')?.body)).tipo).toBe('arquitecto');
    expect(c.textContent).toContain('ya hay 2 agentes lanzados');
  });
});
