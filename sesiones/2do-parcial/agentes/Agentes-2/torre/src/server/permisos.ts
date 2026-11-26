import { Hono } from 'hono';

export interface OpcionesPermisos {
  /** Si nadie mira la Torre, no se retiene nada: decide la terminal. */
  hayQuienMire: () => boolean;
  /** TORRE_ESPERA_PERMISO_S en ms. Vencido, responde vacío y la terminal pregunta como siempre. */
  esperaMs: number;
  publicar?: (tipo: string, datos: unknown) => void;
}

interface Pendiente {
  id: string;
  session_id: string;
  agente: string;
  herramienta: string;
  detalle: string;
  resolver: (cuerpo: object | null) => void;
}

/** R22: un hook http de PermissionRequest apunta a POST /permisos y espera la decisión de Ori. */
export function rutasPermisos({ hayQuienMire, esperaMs, publicar }: OpcionesPermisos) {
  const app = new Hono();
  const pendientes = new Map<string, Pendiente>();
  const vista = ({ resolver: _, ...p }: Pendiente) => p;

  app.post('/permisos', async (c) => {
    if (c.req.header('origin')) return c.text('los hooks no mandan Origin', 403); // R6: un navegador no puede crear pedidos
    const e = await c.req.json().catch(() => null);
    if (!e || typeof e !== 'object' || !hayQuienMire()) return c.body(null, 200);
    const input = (e.tool_input ?? {}) as Record<string, unknown>;
    // Completo, sin truncar: Ori tiene que ver exactamente lo que aprueba.
    const detalle = typeof input.command === 'string' ? input.command : JSON.stringify(input, null, 1);
    const id = crypto.randomUUID();
    const decision = await new Promise<object | null>((resolver) => {
      const timer = setTimeout(() => resolver(null), esperaMs);
      const resolverYLimpiar = (d: object | null) => {
        clearTimeout(timer);
        resolver(d);
      };
      const p: Pendiente = { id, session_id: String(e.session_id), agente: e.agent_id ?? 'principal', herramienta: String(e.tool_name), detalle, resolver: resolverYLimpiar };
      pendientes.set(id, p);
      publicar?.('permiso', vista(p));
    });
    pendientes.delete(id); // decidido o vencido: ya no está pendiente
    publicar?.('permiso', { id, resuelto: true });
    return decision ? c.json(decision) : c.body(null, 200);
  });

  app.get('/permisos/pendientes', (c) => c.json([...pendientes.values()].map(vista)));

  app.post('/permisos/:id/decision', async (c) => {
    const origen = c.req.header('origin');
    if (origen && origen !== new URL(c.req.url).origin) return c.text('origen no permitido', 403);
    if (!c.req.header('content-type')?.includes('application/json')) return c.text('se espera JSON', 415);
    const p = pendientes.get(c.req.param('id'));
    if (!p) return c.text('no existe ese permiso', 404);
    const { behavior, message } = await c.req.json().catch(() => ({}));
    if (behavior !== 'allow' && behavior !== 'deny') return c.text('behavior tiene que ser allow o deny', 400);
    pendientes.delete(p.id);
    const decision = behavior === 'allow' ? { behavior } : { behavior, message: message ?? 'Denegado desde la Torre' };
    p.resolver({ hookSpecificOutput: { hookEventName: 'PermissionRequest', decision } });
    return c.body(null, 200);
  });

  return app;
}
