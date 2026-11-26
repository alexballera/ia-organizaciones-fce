import type { ItemLinea } from '../../src/core/tipos.ts';

// R37: los hitos que se ven sin desplegar, con su nombre humano.
const HITOS = new Map([
  ['UserPromptSubmit', 'Pediste'],
  ['PermissionRequest', '🙋 Pide permiso'],
  ['PostToolUseFailure', '✗ Falló'],
  ['Stop', 'Terminó'],
  ['SubagentStop', 'Terminó'],
  ['SessionEnd', 'Sesión cerrada'],
]);

const item = (e: ItemLinea, nombre: string) => (
  <li key={e.seq}>
    <time>{new Date(e.recibido_en).toLocaleTimeString()}</time> <strong>{nombre}</strong>
    {e.herramienta && <span className="herramienta"> {e.herramienta}</span>}
    {e.resumen && <span className="resumen"> {e.resumen}</span>}
  </li>
);

export function LineaDeTiempo({ eventos }: { eventos: ItemLinea[] }) {
  return (
    <>
      <ol className="linea" data-testid="hitos">
        {eventos.filter((e) => HITOS[e.evento]).map((e) => item(e, HITOS[e.evento]))}
      </ol>
      <details>
        <summary>Ver todos los eventos ({eventos.length})</summary>
        <ol className="linea" data-testid="linea-de-tiempo">
          {eventos.map((e) => item(e, e.evento))}
        </ol>
      </details>
    </>
  );
}
