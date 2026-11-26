// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import type { AgenteVista, Estado } from '../../src/core/tipos.ts';
import { Tarjeta } from '../../web/src/Tarjeta.tsx';
import { montar } from '../ayuda-ui.tsx';

const AHORA = Date.parse('2026-10-22T10:10:00Z');
const tarjeta = (estado: Estado, segundos: number) => {
  const a: AgenteVista = {
    sesion: 'S1',
    agente: 'principal',
    tipo: 'principal',
    cwd: null,
    estado,
    ultima_herramienta: null,
    ultima_herramienta_en: null,
    ultimo_evento_en: new Date(AHORA - segundos * 1000).toISOString(),
    eventos: 1,
  };
  return montar(<Tarjeta agente={a} ahora={AHORA} />).querySelector('[data-testid="tarjeta"]');
};

describe('R36 — tarjeta urgente', () => {
  it('en 🙋 hace más de 1 minuto → clase "urgente"', () => {
    expect(tarjeta('te_necesita', 90)?.classList.contains('urgente')).toBe(true);
  });

  it('en 🙋 hace menos de 1 minuto, o en otro estado → no', () => {
    expect(tarjeta('te_necesita', 30)?.classList.contains('urgente')).toBe(false);
    expect(tarjeta('en_vuelo', 300)?.classList.contains('urgente')).toBe(false);
    expect(tarjeta('trabado', 300)?.classList.contains('urgente')).toBe(false);
  });
});
