import { estadoDe } from './estado.ts';
import type { AgenteVista, EventoNormalizado, ItemLinea, Umbrales } from './tipos.ts';

export interface Grupo {
  sesion: string;
  agente: string;
  propios: EventoNormalizado[];
  /** Propios más los SessionEnd de la sesión (R9: el fin de sesión aterriza a los subagentes). */
  conFin: EventoNormalizado[];
}

/** R5: una tarjeta por (session_id, agente). Ignora al compactador interno (agent_type ""). */
export function agrupar(eventos: EventoNormalizado[]): Grupo[] {
  const grupos = new Map<string, Grupo>();
  const finales = new Map<string, EventoNormalizado[]>();
  for (const e of [...eventos].sort((a, b) => a.seq - b.seq)) {
    if (e.tipo_agente === '') continue;
    if (e.evento === 'SessionEnd') finales.set(e.session_id, [...(finales.get(e.session_id) ?? []), e]);
    const k = `${e.session_id}|${e.agente}`;
    let g = grupos.get(k);
    if (!g) {
      g = { sesion: e.session_id, agente: e.agente, propios: [], conFin: [] };
      grupos.set(k, g);
    }
    g.propios.push(e);
  }
  for (const g of grupos.values()) {
    const fin = g.agente === 'principal' ? [] : (finales.get(g.sesion) ?? []).filter((f) => f.seq > g.propios[0].seq);
    g.conFin = [...g.propios, ...fin].sort((a, b) => a.seq - b.seq);
  }
  return [...grupos.values()];
}

export function tablero(eventos: EventoNormalizado[], ahora: number, umbrales: Partial<Umbrales> = {}): AgenteVista[] {
  return agrupar(eventos)
    .map((g) => {
      const ultimaH = g.propios.filter((e) => e.herramienta).at(-1);
      const tipos = g.propios.map((e) => e.tipo_agente).filter((t) => t !== 'principal');
      return {
        sesion: g.sesion,
        agente: g.agente,
        tipo: g.agente === 'principal' ? 'principal' : (tipos.at(-1) ?? 'subagente'),
        cwd: g.propios.find((e) => e.cwd)?.cwd ?? null,
        estado: estadoDe(g.conFin, ahora, umbrales),
        ultima_herramienta: ultimaH?.herramienta ?? null,
        ultima_herramienta_en: ultimaH?.recibido_en ?? null,
        ultimo_evento_en: g.propios[g.propios.length - 1].recibido_en,
        eventos: g.propios.length,
      };
    })
    .sort((a, b) => b.ultimo_evento_en.localeCompare(a.ultimo_evento_en));
}

/** R15: una línea legible por evento. R37: sin el `cd "…" &&` del comando ni los bloques que agregan las extensiones al prompt. */
export function resumir(e: EventoNormalizado): string {
  const c = e.crudo;
  const corto = (v: unknown) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, 120) : '');
  const sinCd = (v: string | null) => v?.replace(/^cd\s+("[^"]*"|\S+)\s*&&\s*/, '');
  // Solo etiquetas con _ o - (browser_instruction, system-reminder): un <b> del usuario queda.
  const sinBloques = (v: unknown) => (typeof v === 'string' ? v.replace(/<([a-z]+[-_][\w-]*)[^>]*>[\s\S]*?<\/\1>/gi, '') : v);
  return (
    corto(sinCd(e.comando)) ||
    corto(e.archivo) ||
    corto(e.notificacion) ||
    corto(c.error) ||
    corto(sinBloques(c.prompt)) ||
    corto(c.prompt) ||
    corto(c.reason) ||
    corto(c.source) ||
    corto(c.last_assistant_message)
  );
}

export function lineaDeTiempo(eventos: EventoNormalizado[]): ItemLinea[] {
  return eventos.map((e) => ({ seq: e.seq, recibido_en: e.recibido_en, evento: e.evento, herramienta: e.herramienta, resumen: resumir(e) }));
}
