import { useEffect, useState } from 'react';
import type { AgenteVista, ItemLinea, Metricas as M } from '../../src/core/tipos.ts';
import { LineaDeTiempo } from './LineaDeTiempo.tsx';
import { Metricas } from './Metricas.tsx';
import { Permiso, type PermisoPendiente } from './Permiso.tsx';
import { Tablero } from './Tablero.tsx';
import { tituloDe } from './titulo.ts';

const clave = (a: { sesion: string; agente: string }) => `${a.sesion}|${a.agente}`;

export function App() {
  const [agentes, setAgentes] = useState<AgenteVista[]>([]);
  const [elegido, setElegido] = useState<AgenteVista | null>(null);
  const [linea, setLinea] = useState<ItemLinea[]>([]);
  const [metricas, setMetricas] = useState<M | null>(null);
  const [ahora, setAhora] = useState(Date.now());
  const [version, setVersion] = useState(0);
  const [permisos, setPermisos] = useState<PermisoPendiente[]>([]);

  useEffect(() => {
    const fuente = new EventSource('/stream');
    fuente.addEventListener('snapshot', (m) => {
      setAgentes(JSON.parse(m.data));
      setVersion((v) => v + 1);
    });
    fuente.addEventListener('permiso', () => setVersion((v) => v + 1));
    fuente.addEventListener('agente', (m) => {
      const a: AgenteVista = JSON.parse(m.data);
      setAgentes((xs) => [a, ...xs.filter((x) => clave(x) !== clave(a))]);
      setVersion((v) => v + 1);
    });
    const reloj = setInterval(() => setAhora(Date.now()), 5000);
    return () => {
      fuente.close();
      clearInterval(reloj);
    };
  }, []);

  useEffect(() => {
    document.title = tituloDe(agentes);
  }, [agentes]);

  // ponytail: refresca métricas y línea de tiempo con cada novedad; throttling si molesta con mucho tráfico.
  useEffect(() => {
    if (version === 0) return;
    fetch('/api/metricas')
      .then((r) => r.json())
      .then(setMetricas)
      .catch(() => {});
    fetch('/permisos/pendientes')
      .then((r) => r.json())
      .then(setPermisos)
      .catch(() => {});
    if (elegido)
      fetch(`/api/agentes/${encodeURIComponent(elegido.sesion)}/${encodeURIComponent(elegido.agente)}/eventos`)
        .then((r) => r.json())
        .then(setLinea)
        .catch(() => {});
  }, [version, elegido]);

  return (
    <main>
      <header>
        <h1>Torre</h1>
        {metricas && <Metricas metricas={metricas} />}
      </header>
      {permisos.length > 0 && (
        <section className="permisos">
          {permisos.map((p) => (
            <Permiso key={p.id} pendiente={p} />
          ))}
        </section>
      )}
      <Tablero agentes={agentes} ahora={ahora} onElegir={setElegido} />
      {elegido && (
        <aside>
          <button type="button" onClick={() => setElegido(null)}>
            Cerrar
          </button>
          <h2>
            {elegido.tipo} · {elegido.sesion.slice(0, 8)}
          </h2>
          <LineaDeTiempo eventos={linea} />
        </aside>
      )}
    </main>
  );
}
