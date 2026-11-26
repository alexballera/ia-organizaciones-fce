import type { Metricas as M } from '../../src/core/tipos.ts';

export function Metricas({ metricas: m }: { metricas: M }) {
  const fallos = m.sesiones.reduce((a, s) => a + s.fallos_check, 0);
  const necesita = m.agentes.reduce((a, x) => a + x.minutos_te_necesita, 0);
  return (
    <dl className="metricas" data-testid="metricas">
      <div>
        <dt>Vueltas por tarea</dt>
        <dd data-testid="m-vueltas">{m.vueltas_promedio}</dd>
      </div>
      <div>
        <dt>Fallos del check</dt>
        <dd data-testid="m-fallos">{fallos}</dd>
      </div>
      <div>
        <dt>Minutos en 🙋</dt>
        <dd data-testid="m-necesita">{Math.round(necesita * 10) / 10}</dd>
      </div>
      <div>
        <dt>Tiempo por agente</dt>
        <dd data-testid="m-agentes">
          {m.agentes.slice(0, 4).map((a) => (
            <span key={`${a.sesion}|${a.agente}`}>
              {a.tipo} {a.minutos_total} min
            </span>
          ))}
        </dd>
      </div>
    </dl>
  );
}
