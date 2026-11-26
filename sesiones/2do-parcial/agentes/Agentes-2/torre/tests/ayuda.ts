import { readFileSync } from 'node:fs';
import { normalizar } from '../src/core/normalizar.ts';
import type { EventoNormalizado } from '../src/core/tipos.ts';

export const T0 = Date.parse('2026-10-22T10:00:00Z');
let seq = 0;

/** Evento normalizado de prueba. `seg` = segundos desde T0 (por defecto, uno por evento). */
export function ev(evento: string, extra: Record<string, unknown> = {}, seg?: number): EventoNormalizado {
  seq++;
  const crudo = { hook_event_name: evento, session_id: 'S1', cwd: 'C:\\proyectos\\torre', ...extra };
  return normalizar(crudo, new Date(T0 + (seg ?? seq) * 1000).toISOString(), seq);
}

export const despuesDe = (e: EventoNormalizado, seg = 1) => Date.parse(e.recibido_en) + seg * 1000;

/** Los eventos reales capturados en F0. */
export function fixtures(): EventoNormalizado[] {
  return readFileSync('fixtures/eventos-crudos.jsonl', 'utf8')
    .trim()
    .split('\n')
    .map((l, i) => {
      const { recibido_en, evento } = JSON.parse(l);
      return normalizar(evento, recibido_en, i + 1);
    });
}

export const sesion = (evs: EventoNormalizado[], prefijo: string) => evs.filter((e) => e.session_id.startsWith(prefijo));
