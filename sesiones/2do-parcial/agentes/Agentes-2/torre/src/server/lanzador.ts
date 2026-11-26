import { type ChildProcess, execFileSync, type SpawnOptions, spawn } from 'node:child_process';
import { readdirSync, symlinkSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { Hono, type MiddlewareHandler } from 'hono';

export interface OpcionesLanzador {
  /** Raíz del repo: de acá salen `.claude/agents` y `node_modules`. Los worktrees van a `../torre-wt`. */
  repo: string;
  /** Por defecto `spawn`; en tests, un claude falso. */
  lanzar?: (cmd: string, args: readonly string[], opciones: SpawnOptions) => ChildProcess;
  publicar?: (tipo: string, datos: unknown) => void;
}

export interface Lanzamiento {
  id: string;
  rama: string;
  tipo: string;
  worktree: string;
  vivo: boolean;
}

type Salida = { tipo: 'texto' | 'herramienta' | 'resultado'; texto: string };
type Bloque = { type?: string; text?: string; name?: string; input?: Record<string, unknown> };

const RAMA = /^[a-z0-9][a-z0-9._/-]{0,59}$/;

function motivoInvalido(prompt: unknown, tipo: unknown, rama: unknown, tipos: string[]) {
  // `..` pasa el regex de la SPEC y sacaría el worktree de torre-wt.
  if (typeof rama !== 'string' || !RAMA.test(rama) || rama.includes('..')) return `rama inválida: tiene que matchear ${RAMA.source} y no llevar ".."`;
  if (typeof tipo !== 'string' || !tipos.includes(tipo)) return `tipo inválido: tiene que ser uno de ${tipos.join(', ')}`;
  if (typeof prompt !== 'string' || prompt.length < 1 || prompt.length > 4000) return 'el prompt tiene que tener entre 1 y 4000 caracteres';
  // El prompt de `claude -p` es un argumento suelto: si empieza con "-", claude lo leería como una opción.
  if (prompt.startsWith('-')) return 'el prompt no puede empezar con "-"';
  return null;
}

/** Sesión nueva e independiente, no hija de la que levantó la Torre (igual que scripts/loop.mjs). */
function entornoLimpio() {
  const env = { ...process.env };
  for (const k of ['CLAUDECODE', 'CLAUDE_PID', 'CLAUDE_AGENT_SDK_VERSION']) delete env[k];
  for (const k of Object.keys(env)) if (/^CLAUDE_CODE_(SESSION|CHILD|MESSAGING|ENTRYPOINT)/.test(k)) delete env[k];
  return env;
}

/** Una línea de stream-json → lo que muestra la tarjeta (los mismos campos que imprime scripts/loop.mjs). */
function aSalida(linea: string): Salida[] {
  let m: { type?: string; subtype?: string; result?: unknown; message?: { content?: Bloque[] } } | null;
  try {
    m = JSON.parse(linea);
  } catch {
    return [];
  }
  if (m?.type === 'result') return [{ tipo: 'resultado', texto: String(m.result ?? m.subtype ?? '') }];
  if (m?.type !== 'assistant') return [];
  return (m.message?.content ?? []).flatMap((c): Salida[] => {
    if (c.type === 'text' && c.text?.trim()) return [{ tipo: 'texto', texto: c.text.trim() }];
    if (c.type === 'tool_use') return [{ tipo: 'herramienta', texto: `${c.name} ${c.input?.command ?? c.input?.file_path ?? c.input?.description ?? ''}`.trim() }];
    return [];
  });
}

// R6: las rutas que lanzan aceptan solo JSON y del mismo origen (una página web cualquiera no puede lanzar nada).
const soloJsonMismoOrigen: MiddlewareHandler = async (c, next) => {
  const origen = c.req.header('origin');
  if (origen && origen !== new URL(c.req.url).origin) return c.text('origen no permitido', 403);
  if (!c.req.header('content-type')?.includes('application/json')) return c.text('se espera JSON', 415);
  await next();
};

/** R29: POST /agentes crea un worktree en ../torre-wt/<rama> y lanza `claude -p` adentro. */
export function rutasLanzador({ repo, lanzar = spawn, publicar = () => {} }: OpcionesLanzador) {
  const app = new Hono();
  const lanzamientos = new Map<string, Lanzamiento>();
  const tipos = () =>
    readdirSync(join(repo, '.claude', 'agents'))
      .filter((f) => f.endsWith('.md'))
      .map((f) => f.slice(0, -3))
      .sort();

  app.get('/api/tipos-agente', (c) => c.json(tipos()));
  app.get('/agentes', (c) => c.json([...lanzamientos.values()]));

  app.post('/agentes', soloJsonMismoOrigen, async (c) => {
    const { prompt, tipo, rama } = (await c.req.json().catch(() => null)) ?? {};
    const motivo = motivoInvalido(prompt, tipo, rama, tipos());
    if (motivo) return c.text(motivo, 400);

    const worktree = resolve(repo, '..', 'torre-wt', rama);
    // ponytail: git y el junction son sincrónicos (frenan el servidor ~1 s); alcanza para un humano lanzando de a uno.
    try {
      execFileSync('git', ['worktree', 'add', worktree, '-b', rama], { cwd: repo, stdio: 'pipe' });
    } catch (e) {
      return c.text(`git worktree add falló (¿la rama ya existe?): ${(e as { stderr?: Buffer }).stderr?.toString().trim() ?? e}`, 400);
    }
    // Un junction en Windows (no pide admin) y un symlink en el resto: node_modules no se copia.
    symlinkSync(join(repo, 'node_modules'), join(worktree, 'node_modules'), 'junction');

    const l: Lanzamiento = { id: crypto.randomUUID(), rama, tipo, worktree, vivo: true };
    // Los mismos topes de vueltas y de gasto que scripts/loop.mjs.
    const topes = ['--max-turns', process.env.TORRE_MAX_TURNOS ?? '80', '--max-budget-usd', process.env.TORRE_MAX_USD ?? '3'];
    // Sin shell y con lista de argumentos: el prompt nunca pasa por un intérprete.
    const p = lanzar('claude', ['-p', prompt, '--agent', tipo, '--output-format', 'stream-json', '--verbose', '--permission-mode', 'acceptEdits', ...topes], {
      cwd: worktree,
      env: entornoLimpio(),
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    });
    const salida = (s: Salida) => publicar('salida', { lanzamiento_id: l.id, ...s });
    if (p.stdout) createInterface({ input: p.stdout }).on('line', (linea) => aSalida(linea).forEach(salida));
    if (p.stderr) createInterface({ input: p.stderr }).on('line', (texto) => salida({ tipo: 'texto', texto }));
    const terminar = (motivo?: string) => {
      if (!l.vivo) return;
      if (motivo) salida({ tipo: 'resultado', texto: motivo });
      l.vivo = false;
      publicar('lanzamiento', l);
    };
    p.on('error', (e) => terminar(`no se pudo lanzar claude: ${e.message}`));
    p.on('close', () => terminar());

    lanzamientos.set(l.id, l);
    publicar('lanzamiento', l);
    return c.json(l, 201);
  });

  return app;
}
