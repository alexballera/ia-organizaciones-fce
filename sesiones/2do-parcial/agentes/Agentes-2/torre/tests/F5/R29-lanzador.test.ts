import { spawn } from 'node:child_process';
import { existsSync, lstatSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { rutasLanzador } from '../../src/server/lanzador.ts';
import { BASE, hasta, imprimir, lanzarFalso, post, repoDePrueba } from './ayuda-f5.ts';

type Publicado = [string, Record<string, unknown>];
const r = repoDePrueba();
afterAll(r.limpiar);

function lanzador(script = imprimir()) {
  const publicados: Publicado[] = [];
  const falso = lanzarFalso(script);
  const app = rutasLanzador({ repo: r.repo, lanzar: falso.lanzar, publicar: (tipo, datos) => publicados.push([tipo, datos as Record<string, unknown>]) });
  return { app, publicados, llamadas: falso.llamadas };
}

describe('R29 — lanzador', () => {
  it('GET /api/tipos-agente lista los .claude/agents/*.md', async () => {
    const { app } = lanzador();
    expect(await (await app.request(`${BASE}/api/tipos-agente`)).json()).toEqual(['arquitecto', 'programador']);
  });

  it.each([
    ['rama con mayúsculas', { rama: 'Demo' }],
    ['rama que empieza con guion (sería una opción de git)', { rama: '-b' }],
    ['rama con espacios', { rama: 'a b' }],
    ['rama que se escapa de torre-wt', { rama: 'a/../../afuera' }],
    ['rama de más de 60 caracteres', { rama: 'a'.repeat(61) }],
    ['rama que ya existe', { rama: 'ya-existe' }],
    ['tipo que no está en .claude/agents', { tipo: 'inexistente' }],
    ['tipo con ruta', { tipo: '../agents/arquitecto' }],
    ['prompt vacío', { prompt: '' }],
    ['prompt de más de 4000 caracteres', { prompt: 'x'.repeat(4001) }],
    ['prompt que empieza con guion (sería una opción de claude)', { prompt: '--dangerously-skip-permissions' }],
    ['prompt que no es texto', { prompt: 42 }],
  ])('%s → 400 y no lanza nada', async (_, cambio) => {
    const { app, llamadas } = lanzador();
    const cuerpo = { prompt: 'Decí hola', tipo: 'arquitecto', rama: 'valida', ...cambio };
    expect((await app.request(`${BASE}/agentes`, post(cuerpo))).status).toBe(400);
    expect(llamadas).toHaveLength(0);
    if (cuerpo.rama !== 'ya-existe') expect(existsSync(r.wt(String(cuerpo.rama)))).toBe(false);
  });

  it('solo JSON y del mismo origen (R6): una página ajena no puede lanzar', async () => {
    const { app, llamadas } = lanzador();
    const cuerpo = { prompt: 'Decí hola', tipo: 'arquitecto', rama: 'ajena' };
    expect((await app.request(`${BASE}/agentes`, post(cuerpo, { origin: 'https://malo.example' }))).status).toBe(403);
    expect((await app.request(`${BASE}/agentes`, { ...post(cuerpo), headers: { 'content-type': 'text/plain' } })).status).toBe(415);
    expect((await app.request(`${BASE}/agentes`, post(cuerpo, { origin: BASE }))).status).toBe(201);
    expect(llamadas).toHaveLength(1);
  });

  it('crea el worktree afuera del repo, engancha node_modules y lanza claude sin shell', async () => {
    const { app, llamadas } = lanzador();
    const padre = { CLAUDECODE: '1', CLAUDE_PID: '123', CLAUDE_CODE_ENTRYPOINT: 'cli', CLAUDE_CODE_SESSION_ID: 'padre', TORRE_PRUEBA: 'queda' };
    const antes = Object.fromEntries(Object.keys(padre).map((k) => [k, process.env[k]]));
    Object.assign(process.env, padre);
    try {
      const res = await app.request(`${BASE}/agentes`, post({ prompt: 'Leé SPEC.md y resumí R29', tipo: 'arquitecto', rama: 'demo' }));
      expect(res.status).toBe(201);
      expect(await res.json()).toMatchObject({ id: expect.any(String), rama: 'demo', tipo: 'arquitecto', worktree: r.wt('demo'), vivo: true });
    } finally {
      for (const [k, v] of Object.entries(antes)) {
        if (v === undefined) delete process.env[k];
        else process.env[k] = v;
      }
    }

    // Worktree en <repo>/../torre-wt/demo, en la rama nueva.
    expect(r.git(r.wt('demo'), 'rev-parse', '--abbrev-ref', 'HEAD')).toBe('demo');
    // node_modules es un enlace (junction en Windows) al del repo, no una copia.
    expect(lstatSync(join(r.wt('demo'), 'node_modules')).isSymbolicLink()).toBe(true);
    expect(readFileSync(join(r.wt('demo'), 'node_modules', 'marca.txt'), 'utf8')).toBe('soy el node_modules del repo');

    // claude -p con lista de argumentos y los topes de scripts/loop.mjs (80 vueltas, US$ 3).
    const [{ cmd, args, opciones }] = llamadas;
    expect(cmd).toBe('claude');
    expect(args).toEqual([
      '-p',
      'Leé SPEC.md y resumí R29',
      '--agent',
      'arquitecto',
      '--output-format',
      'stream-json',
      '--verbose',
      '--permission-mode',
      'acceptEdits',
      '--max-turns',
      '80',
      '--max-budget-usd',
      '3',
    ]);
    expect(opciones.shell).toBeFalsy();
    expect(opciones.cwd).toBe(r.wt('demo'));
    // Sesión nueva e independiente: sin las variables de la sesión padre (igual que scripts/loop.mjs).
    for (const k of ['CLAUDECODE', 'CLAUDE_PID', 'CLAUDE_CODE_ENTRYPOINT', 'CLAUDE_CODE_SESSION_ID']) expect(opciones.env?.[k]).toBeUndefined();
    expect(opciones.env?.TORRE_PRUEBA).toBe('queda');
  });

  it('publica cada línea de stream-json como "salida" (texto, herramienta, resultado) y avisa cuando termina', async () => {
    const { app, publicados } = lanzador(
      imprimir(
        { type: 'system', subtype: 'init', session_id: 'S1' },
        { type: 'assistant', message: { content: [{ type: 'text', text: 'Leo la SPEC' }] } },
        { type: 'assistant', message: { content: [{ type: 'tool_use', name: 'Bash', input: { command: 'npm run check' } }] } },
        { type: 'user', message: { content: [{ type: 'tool_result', content: 'ok' }] } },
        { type: 'result', subtype: 'success', result: 'Listo: R29 en tres líneas' },
        'esto no es JSON',
      ),
    );
    const { id } = await (await app.request(`${BASE}/agentes`, post({ prompt: 'Resumí R29', tipo: 'arquitecto', rama: 'salida' }))).json();
    const fin = await hasta(() => publicados.find(([t, d]) => t === 'lanzamiento' && d.vivo === false));
    expect(fin?.[1]).toMatchObject({ id, rama: 'salida' });

    const salida = publicados.filter(([t]) => t === 'salida').map(([, d]) => d);
    expect(salida).toEqual([
      { lanzamiento_id: id, tipo: 'texto', texto: 'Leo la SPEC' },
      { lanzamiento_id: id, tipo: 'herramienta', texto: expect.stringMatching(/Bash.*npm run check/) },
      { lanzamiento_id: id, tipo: 'resultado', texto: expect.stringContaining('Listo: R29 en tres líneas') },
    ]);
    expect(await (await app.request(`${BASE}/agentes`)).json()).toEqual([expect.objectContaining({ id, vivo: false })]);
  });

  it('si claude no se puede lanzar, avisa por la salida y el servidor sigue de pie', async () => {
    const publicados: Publicado[] = [];
    const app = rutasLanzador({
      repo: r.repo,
      lanzar: (_cmd, args, opciones) => spawn('torre-este-binario-no-existe', args, opciones),
      publicar: (tipo, datos) => publicados.push([tipo, datos as Record<string, unknown>]),
    });
    expect((await app.request(`${BASE}/agentes`, post({ prompt: 'Decí hola', tipo: 'arquitecto', rama: 'sin-claude' }))).status).toBe(201);
    expect(await hasta(() => publicados.some(([t, d]) => t === 'lanzamiento' && d.vivo === false))).toBe(true);
    expect(publicados.some(([t, d]) => t === 'salida' && d.tipo === 'resultado')).toBe(true);
    expect((await app.request(`${BASE}/api/tipos-agente`)).status).toBe(200);
  });
});
