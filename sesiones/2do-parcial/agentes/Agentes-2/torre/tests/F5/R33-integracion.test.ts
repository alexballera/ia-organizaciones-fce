// @vitest-environment jsdom
import { act, createElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { crearApp } from '../../src/server/app.ts';
import { abrirDb } from '../../src/server/db.ts';
import { App } from '../../web/src/App.tsx';
import { boton, montar } from '../ayuda-ui.tsx';
import { BASE, post } from './ayuda-f5.ts';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('R33 — integración F5', () => {
  it('crearApp registra las rutas del lanzador sobre el repo de la Torre', async () => {
    const app = crearApp({ db: abrirDb(':memory:') });
    expect(await (await app.request(`${BASE}/api/tipos-agente`)).json()).toEqual(expect.arrayContaining(['arquitecto', 'programador', 'revisor', 'tester-ui']));
    expect(await (await app.request(`${BASE}/agentes`)).json()).toEqual([]);
    // Ninguno de estos lanza nada: prompt vacío.
    expect((await app.request(`${BASE}/agentes`, post({ prompt: '', tipo: 'arquitecto', rama: 'r33' }, { origin: 'https://malo.example' }))).status).toBe(403);
    expect((await app.request(`${BASE}/agentes`, post({ prompt: '', tipo: 'arquitecto', rama: 'r33' }))).status).toBe(400);
    expect((await app.request(`${BASE}/agentes/nope/detener`, post({}))).status).toBe(404);
  });

  it('la interfaz monta el formulario y una tarjeta con la salida de cada lanzamiento', async () => {
    const oyentes = new Map<string, (m: { data: string }) => void>();
    vi.stubGlobal(
      'EventSource',
      class {
        addEventListener(tipo: string, f: (m: { data: string }) => void) {
          oyentes.set(tipo, f);
        }
        close() {}
      },
    );
    const respuestas: Record<string, unknown> = { '/api/tipos-agente': ['arquitecto'], '/agentes': [], '/permisos/pendientes': [] };
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => Response.json(respuestas[String(url)] ?? null));
    const emitir = (tipo: string, datos: unknown) => act(() => oyentes.get(tipo)?.({ data: JSON.stringify(datos) }));

    const c = montar(createElement(App));
    await act(() => new Promise<void>((r) => setTimeout(r, 0)));
    expect(c.querySelector('textarea[name="prompt"]')).not.toBeNull();
    expect(c.querySelector('select[name="tipo"] option[value="arquitecto"]')).not.toBeNull();

    const l1 = { id: 'L1', rama: 'demo-lanzar', tipo: 'arquitecto', worktree: 'C:\\torre-wt\\demo-lanzar', vivo: true, borrar: ['cmd /c rmdir "x"', 'git worktree remove "x"'] };
    emitir('lanzamiento', l1);
    emitir('salida', { lanzamiento_id: 'L1', tipo: 'texto', texto: 'hola desde L1' });
    expect(c.textContent).toContain('hola desde L1');
    expect(boton(c, 'Detener')).toBeDefined();

    emitir('lanzamiento', { ...l1, vivo: false });
    expect(boton(c, 'Detener')).toBeUndefined();
    expect(c.textContent).toContain('git worktree remove');
  });
});
