import { useState } from 'react';
import type { AgenteVista, Estado } from '../../src/core/tipos.ts';
import { Tarjeta } from './Tarjeta.tsx';

export const COLUMNAS: { estado: Estado; titulo: string }[] = [
  { estado: 'en_vuelo', titulo: '🟢 En vuelo' },
  { estado: 'en_espera', titulo: '⏸️ En espera' },
  { estado: 'te_necesita', titulo: '🙋 Te necesita' },
  { estado: 'trabado', titulo: '⚠️ Trabado' },
  { estado: 'aterrizo', titulo: '✅ Aterrizó' },
];

// "sin señal" se muestra dentro de Trabado (decisión G1).
const columnaDe = (e: Estado): Estado => (e === 'sin_senal' ? 'trabado' : e);

export function Tablero({ agentes, ahora, onElegir }: { agentes: AgenteVista[]; ahora: number; onElegir?: (a: AgenteVista) => void }) {
  const [ocultar, setOcultar] = useState(false);
  return (
    <section className="tablero">
      {COLUMNAS.map((col) => {
        const deCol = ocultar && col.estado === 'aterrizo' ? [] : agentes.filter((a) => columnaDe(a.estado) === col.estado);
        return (
          <div key={col.estado} className="columna" data-testid={`columna-${col.estado}`}>
            <h2>
              {col.titulo} <span className="cuenta">{deCol.length}</span>
            </h2>
            {col.estado === 'aterrizo' && (
              <label>
                <input type="checkbox" checked={ocultar} onChange={(e) => setOcultar(e.target.checked)} /> Ocultar aterrizados
              </label>
            )}
            {deCol.map((a) => (
              <Tarjeta key={`${a.sesion}|${a.agente}`} agente={a} ahora={ahora} onElegir={onElegir} />
            ))}
          </div>
        );
      })}
    </section>
  );
}
