import type { Server } from 'node:http';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { crearApp } from './app.ts';
import { abrirDb } from './db.ts';

export interface Opciones {
  puerto?: number;
  rutaDb?: string;
}

/** R1: escucha SOLO en 127.0.0.1. R18: sirve la interfaz construida en dist/web. */
export function iniciar({ puerto = Number(process.env.TORRE_PUERTO ?? 4317), rutaDb = process.env.TORRE_DB ?? 'data/torre.db' }: Opciones = {}) {
  const db = abrirDb(rutaDb);
  const app = crearApp({ db });
  app.use('/*', serveStatic({ root: 'dist/web' }));
  return new Promise<{ servidor: Server; puerto: number; cerrar: () => void }>((listo) => {
    const servidor = serve({ fetch: app.fetch, port: puerto, hostname: '127.0.0.1' }, (info) =>
      listo({
        servidor: servidor as Server,
        puerto: info.port,
        cerrar: () => {
          servidor.close();
          db.cerrar();
        },
      }),
    );
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  iniciar().then(({ puerto }) => console.log(`Torre en http://127.0.0.1:${puerto}`));
}
