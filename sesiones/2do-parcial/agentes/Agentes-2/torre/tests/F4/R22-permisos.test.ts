import { describe, expect, it } from 'vitest';
import { rutasPermisos } from '../../src/server/permisos.ts';

const BASE = 'http://127.0.0.1:4317';
const pedido = { hook_event_name: 'PermissionRequest', session_id: 'S1', tool_name: 'Bash', tool_input: { command: 'git push' } };
const post = (cuerpo: unknown, headers: Record<string, string> = {}) => ({ method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(cuerpo) });

async function pendientes(app: ReturnType<typeof rutasPermisos>) {
  for (let i = 0; i < 50; i++) {
    const ps = await (await app.request(`${BASE}/permisos/pendientes`)).json();
    if (ps.length) return ps;
    await new Promise((r) => setTimeout(r, 20));
  }
  return [];
}

describe('R22 — permiso retenido', () => {
  it('si nadie mira la Torre responde vacío enseguida (decide la terminal)', async () => {
    const app = rutasPermisos({ hayQuienMire: () => false, esperaMs: 5000 });
    const r = await app.request(`${BASE}/permisos`, post(pedido));
    expect(r.status).toBe(200);
    expect(await r.text()).toBe('');
  });

  it('con alguien mirando, retiene hasta que Ori permite', async () => {
    const app = rutasPermisos({ hayQuienMire: () => true, esperaMs: 5000 });
    const retenido = app.request(`${BASE}/permisos`, post(pedido));
    const [p] = await pendientes(app);
    expect(p).toMatchObject({ herramienta: 'Bash', detalle: 'git push' });
    expect((await app.request(`${BASE}/permisos/${p.id}/decision`, post({ behavior: 'allow' }))).status).toBe(200);
    expect(await (await retenido).json()).toEqual({ hookSpecificOutput: { hookEventName: 'PermissionRequest', decision: { behavior: 'allow' } } });
  });

  it('deny vuelve con mensaje', async () => {
    const app = rutasPermisos({ hayQuienMire: () => true, esperaMs: 5000 });
    const retenido = app.request(`${BASE}/permisos`, post(pedido));
    const [p] = await pendientes(app);
    await app.request(`${BASE}/permisos/${p.id}/decision`, post({ behavior: 'deny', message: 'nada de push' }));
    const r = await (await retenido).json();
    expect(r.hookSpecificOutput.decision).toEqual({ behavior: 'deny', message: 'nada de push' });
  });

  it('si vence el tiempo responde vacío (la terminal pregunta como siempre)', async () => {
    const app = rutasPermisos({ hayQuienMire: () => true, esperaMs: 50 });
    const r = await app.request(`${BASE}/permisos`, post(pedido));
    expect(await r.text()).toBe('');
  });

  it('una página ajena no puede decidir; behavior inválido → 400; id desconocido → 404', async () => {
    const app = rutasPermisos({ hayQuienMire: () => true, esperaMs: 5000 });
    const retenido = app.request(`${BASE}/permisos`, post(pedido));
    const [p] = await pendientes(app);
    expect((await app.request(`${BASE}/permisos/${p.id}/decision`, post({ behavior: 'allow' }, { origin: 'https://malo.example' }))).status).toBe(403);
    expect((await app.request(`${BASE}/permisos/${p.id}/decision`, post({ behavior: 'quizas' }))).status).toBe(400);
    expect((await app.request(`${BASE}/permisos/nope/decision`, post({ behavior: 'allow' }))).status).toBe(404);
    await app.request(`${BASE}/permisos/${p.id}/decision`, post({ behavior: 'allow' }));
    await retenido;
  });
});
