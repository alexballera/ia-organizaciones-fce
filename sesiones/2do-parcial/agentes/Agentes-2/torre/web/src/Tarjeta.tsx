import type { AgenteVista } from '../../src/core/tipos.ts';

export function hace(desde: string, ahora: number): string {
  const s = Math.max(0, Math.round((ahora - Date.parse(desde)) / 1000));
  if (s < 60) return `hace ${s} s`;
  if (s < 3600) return `hace ${Math.round(s / 60)} min`;
  return `hace ${Math.round(s / 3600)} h`;
}

const carpeta = (cwd: string | null) => (cwd ? (cwd.split(/[\\/]/).filter(Boolean).at(-1) ?? cwd) : '');

export function Tarjeta({ agente: a, ahora, onElegir }: { agente: AgenteVista; ahora: number; onElegir?: (a: AgenteVista) => void }) {
  return (
    <button type="button" className={`tarjeta ${a.estado}`} data-testid="tarjeta" data-sesion={a.sesion} data-agente={a.agente} onClick={() => onElegir?.(a)}>
      <strong>{a.tipo}</strong>
      {a.estado === 'sin_senal' && <span className="etiqueta">sin señal</span>}
      <span className="sesion">
        {a.sesion.slice(0, 8)} · {carpeta(a.cwd)}
      </span>
      <span>{a.ultima_herramienta && a.ultima_herramienta_en ? `${a.ultima_herramienta} · ${hace(a.ultima_herramienta_en, ahora)}` : '—'}</span>
      <span className="cuenta">{a.eventos} eventos</span>
    </button>
  );
}
