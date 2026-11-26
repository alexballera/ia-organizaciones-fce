// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AgenteVista, Estado } from '../../src/core/tipos.ts';
import { App } from '../../web/src/App.tsx';
import { tituloDe } from '../../web/src/titulo.ts';
import { montar } from '../ayuda-ui.tsx';

const agente = (estado: Estado, id = 'a'): AgenteVista => ({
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

type Oyente = (m: { data: string }) => void;
const fuentes: FuenteFalsa[] = [];
class FuenteFalsa {
  oyentes = new Map<string, Oyente>();
  constructor() {
    fuentes.push(this);
  }
  addEventListener(tipo: string, oyente: Oyente) {
    this.oyentes.set(tipo, oyente);
  }
  close() {}
  emitir(tipo: string, datos: unknown) {
    act(() => this.oyentes.get(tipo)?.({ data: JSON.stringify(datos) }));
  }
}

afterEach(() => vi.unstubAllGlobals());

describe('R34 — título de la pestaña', () => {
  it('cuenta los agentes que te necesitan', () => {
    expect(tituloDe([])).toBe('Torre');
    expect(tituloDe([agente('en_vuelo')])).toBe('Torre');
    expect(tituloDe([agente('te_necesita', 'a'), agente('te_necesita', 'b'), agente('aterrizo', 'c')])).toBe('Torre (🙋 2)');
  });

  it('la app actualiza el título con lo que llega por /stream', () => {
    vi.stubGlobal('EventSource', FuenteFalsa);
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify({ vueltas_promedio: 0, sesiones: [], agentes: [] }))),
    );
    montar(<App />);
    const fuente = fuentes[fuentes.length - 1];
    fuente.emitir('snapshot', [agente('te_necesita')]);
    expect(document.title).toBe('Torre (🙋 1)');
    fuente.emitir('snapshot', [agente('en_vuelo')]);
    expect(document.title).toBe('Torre');
  });
});
