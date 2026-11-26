export interface PermisoPendiente {
  id: string;
  herramienta: string;
  detalle: string;
}

const decidir = (id: string, behavior: 'allow' | 'deny') =>
  fetch(`/permisos/${id}/decision`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(behavior === 'allow' ? { behavior } : { behavior, message: 'Denegado desde la Torre' }),
  });

/** R23: Permitir / Denegar desde la tarjeta 🙋. */
export function Permiso({ pendiente: p }: { pendiente: PermisoPendiente }) {
  return (
    <div className="permiso">
      <strong>{p.herramienta}</strong> <code>{p.detalle}</code>
      <div>
        <button type="button" onClick={() => decidir(p.id, 'allow')}>
          Permitir
        </button>
        <button type="button" onClick={() => decidir(p.id, 'deny')}>
          Denegar
        </button>
      </div>
    </div>
  );
}
