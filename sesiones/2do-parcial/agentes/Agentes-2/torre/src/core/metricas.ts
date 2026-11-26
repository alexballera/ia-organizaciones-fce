import { esFalloDeCheck, estadoDe, UMBRALES } from './estado.ts';
import { agrupar } from './tablero.ts';
import type { EventoNormalizado, Metricas, Umbrales } from './tipos.ts';

const t = (e: EventoNormalizado) => Date.parse(e.recibido_en);
const minutos = (ms: number) => Math.round((ms / 60_000) * 10) / 10;

/** R16: métricas del harness. Una tarea = una sesión; una vuelta = un Stop del principal. */
export function metricas(eventos: EventoNormalizado[], ahora: number, umbrales: Partial<Umbrales> = {}): Metricas {
  const u = { ...UMBRALES, ...umbrales };
  const porSesion = new Map<string, { vueltas: number; fallos_check: number }>();
  for (const e of eventos) {
    const s = porSesion.get(e.session_id) ?? { vueltas: 0, fallos_check: 0 };
    if (e.evento === 'Stop' && e.agente === 'principal') s.vueltas++;
    if (esFalloDeCheck(e, u.comandoCheck)) s.fallos_check++;
    porSesion.set(e.session_id, s);
  }
  const conVueltas = [...porSesion.values()].filter((s) => s.vueltas > 0);
  const total = conVueltas.reduce((a, s) => a + s.vueltas, 0);
  const vueltas_promedio = conVueltas.length ? Math.round((total / conVueltas.length) * 10) / 10 : 0;

  const agentes = agrupar(eventos).map((g) => {
    const evs = g.conFin;
    const fin = estadoDe(evs, ahora, u) === 'aterrizo' ? t(evs[evs.length - 1]) : ahora;
    // ponytail: recalcula el estado por prefijo (O(n²)); alcanza para cientos de eventos por agente.
    let enNecesita = 0;
    for (let i = 0; i < evs.length; i++) {
      if (estadoDe(evs.slice(0, i + 1), t(evs[i]), u) !== 'te_necesita') continue;
      enNecesita += (i + 1 < evs.length ? t(evs[i + 1]) : fin) - t(evs[i]);
    }
    const tipo = g.agente === 'principal' ? 'principal' : (g.propios.at(-1)?.tipo_agente ?? 'subagente');
    return { sesion: g.sesion, agente: g.agente, tipo, minutos_te_necesita: minutos(enNecesita), minutos_total: minutos(fin - t(evs[0])) };
  });

  return { vueltas_promedio, sesiones: [...porSesion].map(([sesion, s]) => ({ sesion, ...s })), agentes };
}
