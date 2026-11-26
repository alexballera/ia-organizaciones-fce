import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, afterEach, describe, expect, it } from 'vitest';
import { rutasLanzador } from '../../src/server/lanzador.ts';
import { BASE, COLGADO, hasta, lanzarFalso, post, repoDePrueba, vive } from './ayuda-f5.ts';

type Publicado = [string, Record<string, unknown>];
const r = repoDePrueba();
const pids: (number | undefined)[] = [];
afterEach(() => {
  // Por si un test falla a mitad de camino: que no queden procesos colgados.
  for (const pid of pids.splice(0)) if (vive(pid)) process.kill(pid as number);
});
afterAll(r.limpiar);

function lanzador(script = COLGADO) {
  const publicados: Publicado[] = [];
  const falso = lanzarFalso(script);
  const app = rutasLanzador({
    repo: r.repo,
    lanzar: (cmd, args, opciones) => {
      const p = falso.lanzar(cmd, args, opciones);
      pids.push(p.pid);
      return p;
    },
    publicar: (tipo, datos) => publicados.push([tipo, datos as Record<string, unknown>]),
  });
  const lanzar = async (rama: string) => app.request(`${BASE}/agentes`, post({ prompt: 'Decí hola', tipo: 'arquitecto', rama }));
  const detener = (id: string, headers: Record<string, string> = {}) => app.request(`${BASE}/agentes/${id}/detener`, post({}, headers));
  const terminado = (id: string) => hasta(() => publicados.some(([t, d]) => t === 'lanzamiento' && d.id === id && d.vivo === false));
  return { app, publicados, llamadas: falso.llamadas, lanzar, detener, terminado };
}

describe('R30 — topes y Detener', () => {
  it('hasta 2 agentes a la vez: el tercero → 429 sin crear worktree; al detener uno, hay lugar', async () => {
    const l = lanzador();
    const uno = await (await l.lanzar('tope-1')).json();
    expect((await l.lanzar('tope-2')).status).toBe(201);
    expect((await l.lanzar('tope-3')).status).toBe(429);
    expect(existsSync(r.wt('tope-3'))).toBe(false);
    expect(l.llamadas).toHaveLength(2);

    expect((await l.detener(uno.id)).status).toBe(200);
    expect(await l.terminado(uno.id)).toBe(true);
    expect((await l.lanzar('tope-3')).status).toBe(201);
  });

  it('Detener mata el proceso y sus hijos', async () => {
    const nieto = `const n = require('node:child_process').spawn(process.execPath, ['-e', ${JSON.stringify(COLGADO)}], { stdio: 'ignore' });
      console.log(JSON.stringify({ type: 'assistant', message: { content: [{ type: 'text', text: 'nieto ' + n.pid }] } }));
      ${COLGADO}`;
    const l = lanzador(nieto);
    const { id } = await (await l.lanzar('arbol')).json();
    const linea = await hasta(() => l.publicados.find(([t, d]) => t === 'salida' && String(d.texto).startsWith('nieto ')));
    const pidNieto = Number(String(linea?.[1].texto).split(' ')[1]);
    pids.push(pidNieto);
    const pidPadre = l.llamadas[0].proceso.pid;
    expect(vive(pidPadre) && vive(pidNieto)).toBe(true);

    expect((await l.detener(id)).status).toBe(200);
    expect(await hasta(() => !vive(pidPadre) && !vive(pidNieto))).toBe(true);
    expect(await l.terminado(id)).toBe(true);
  });

  it('nunca borra el worktree y muestra cómo borrarlo: primero el junction', async () => {
    const l = lanzador();
    const { id } = await (await l.lanzar('queda')).json();
    await l.detener(id);
    await l.terminado(id);
    expect(existsSync(join(r.wt('queda'), '.git'))).toBe(true);
    expect(existsSync(join(r.wt('queda'), 'node_modules'))).toBe(true);

    const [vista] = await (await l.app.request(`${BASE}/agentes`)).json();
    expect(vista.borrar).toHaveLength(2);
    expect(vista.borrar[0]).toContain(join(r.wt('queda'), 'node_modules'));
    expect(vista.borrar[0]).toMatch(process.platform === 'win32' ? /^cmd \/c rmdir / : /^rm /);
    expect(vista.borrar[1]).toMatch(/^git worktree remove /);
    expect(vista.borrar[1]).toContain(r.wt('queda'));
  });

  it('Detener: solo JSON y del mismo origen (R6); id desconocido → 404', async () => {
    const l = lanzador();
    const { id } = await (await l.lanzar('ajeno')).json();
    expect((await l.detener(id, { origin: 'https://malo.example' })).status).toBe(403);
    expect((await l.app.request(`${BASE}/agentes/${id}/detener`, { method: 'POST' })).status).toBe(415);
    expect((await l.detener('nope')).status).toBe(404);
    expect(vive(l.llamadas[0].proceso.pid)).toBe(true);
    await l.detener(id);
    await l.terminado(id);
  });
});
