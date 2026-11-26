import { Hono } from 'hono';
import { streamSSE } from 'hono/streaming';
import { metricas } from '../core/metricas.ts';
import { validar } from '../core/normalizar.ts';
import { lineaDeTiempo, tablero } from '../core/tablero.ts';
import type { Umbrales } from '../core/tipos.ts';
import type { Db } from './db.ts';
import { rutasPermisos } from './permisos.ts';

export interface OpcionesApp {
  db: Db;
  ahora?: () => number;
  umbrales?: Partial<Umbrales>;
  /** R12: cada cuánto se recalculan los estados aunque no lleguen eventos. */
  intervaloMs?: number;
}

type Enviar = (tipo: string, datos: unknown) => Promise<void>;

export function crearApp({ db, ahora = Date.now, umbrales = {}, intervaloMs = 30_000 }: OpcionesApp) {
  const app = new Hono();
  const clientes = new Set<Enviar>();
  const vistas = () => tablero(db.eventos(), ahora(), umbrales);
  const publicar = (tipo: string, datos: unknown) => {
    for (const enviar of clientes) enviar(tipo, datos).catch(() => clientes.delete(enviar));
  };

  // R6: solo 127.0.0.1 / localhost (evita DNS rebinding).
  app.use('*', async (c, next) => {
    const { hostname } = new URL(c.req.url);
    if (hostname !== '127.0.0.1' && hostname !== 'localhost') return c.text('host no permitido', 403);
    await next();
  });

  // R2: recibe, guarda y responde 200 vacío. La Torre observa: no decide nada.
  app.post('/eventos', async (c) => {
    if (c.req.header('origin')) return c.text('los hooks no mandan Origin', 403);
    let crudo: unknown;
    try {
      crudo = await c.req.json();
    } catch {
      return c.text('JSON inválido', 400);
    }
    const motivo = validar(crudo);
    if (motivo) return c.text(motivo, 400);
    const e = db.guardar(crudo as Record<string, unknown>);
    if (clientes.size) for (const v of vistas().filter((v) => v.sesion === e.session_id)) publicar('agente', v);
    return c.body(null, 200);
  });

  // R12: snapshot al conectarse, "agente" en cada cambio y snapshot periódico.
  app.get('/stream', (c) =>
    streamSSE(c, async (s) => {
      const enviar: Enviar = (tipo, datos) => s.writeSSE({ event: tipo, data: JSON.stringify(datos) });
      clientes.add(enviar);
      await enviar('snapshot', vistas());
      const tick = setInterval(() => enviar('snapshot', vistas()).catch(() => {}), intervaloMs);
      await new Promise<void>((fin) =>
        s.onAbort(() => {
          clearInterval(tick);
          clientes.delete(enviar);
          fin();
        }),
      );
    }),
  );

  // R13: API.
  app.get('/api/agentes', (c) => c.json(vistas()));
  app.get('/api/agentes/:sesion/:agente/eventos', (c) => c.json(lineaDeTiempo(db.eventosDe(c.req.param('sesion'), c.req.param('agente')))));
  app.get('/api/metricas', (c) => c.json(metricas(db.eventos(), ahora(), umbrales)));

  // R28 (parte permisos): F4 enganchado.
  const hayQuienMire = () => clientes.size > 0;
  app.route('/', rutasPermisos({ hayQuienMire, esperaMs: Number(process.env.TORRE_ESPERA_PERMISO_S ?? 60) * 1000, publicar }));

  return Object.assign(app, { publicar, hayQuienMire });
}
