import { type ChildProcess, execFileSync, type SpawnOptions, spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export const BASE = 'http://127.0.0.1:4317';
export const post = (cuerpo: unknown, headers: Record<string, string> = {}) => ({
  method: 'POST',
  headers: { 'content-type': 'application/json', ...headers },
  body: JSON.stringify(cuerpo),
});

/** Repo git de juguete en una carpeta temporal (dos tipos de agente, node_modules y la rama `ya-existe`).
 *  Los worktrees caen en `<tmp>/torre-wt/<rama>`: nunca se toca el repo de verdad. */
export function repoDePrueba() {
  const tmp = mkdtempSync(join(tmpdir(), 'torre-f5-'));
  const repo = join(tmp, 'repo');
  mkdirSync(join(repo, '.claude', 'agents'), { recursive: true });
  mkdirSync(join(repo, 'node_modules'));
  for (const a of ['arquitecto', 'programador']) writeFileSync(join(repo, '.claude', 'agents', `${a}.md`), `---\nname: ${a}\n---\n`);
  writeFileSync(join(repo, 'node_modules', 'marca.txt'), 'soy el node_modules del repo');
  writeFileSync(join(repo, '.gitignore'), 'node_modules/\n');
  const git = (cwd: string, ...args: string[]) =>
    execFileSync('git', ['-c', 'user.name=torre', '-c', 'user.email=torre@local', '-c', 'commit.gpgsign=false', ...args], { cwd, encoding: 'utf8', stdio: 'pipe' }).trim();
  git(repo, 'init', '-q');
  git(repo, 'add', '.');
  git(repo, 'commit', '-qm', 'inicio');
  git(repo, 'branch', 'ya-existe');
  const wt = (rama: string) => join(tmp, 'torre-wt', rama);
  // Primero los junctions (si no, el borrado recursivo los sigue) y después la carpeta temporal entera.
  const limpiar = () => {
    if (existsSync(join(tmp, 'torre-wt'))) for (const r of readdirSync(join(tmp, 'torre-wt'))) rmSync(join(wt(r), 'node_modules'), { force: true });
    rmSync(tmp, { recursive: true, force: true });
  };
  return { repo, wt, git, limpiar };
}

/** En lugar de `claude`, corre `node -e <script>` con las mismas opciones, y anota cómo lo llamaron. */
export function lanzarFalso(script: string) {
  const llamadas: { cmd: string; args: readonly string[]; opciones: SpawnOptions; proceso: ChildProcess }[] = [];
  const lanzar = (cmd: string, args: readonly string[], opciones: SpawnOptions) => {
    const proceso = spawn(process.execPath, ['-e', script], opciones);
    llamadas.push({ cmd, args, opciones, proceso });
    return proceso;
  };
  return { lanzar, llamadas };
}

/** Un `claude` falso que imprime estas líneas de stream-json y termina. */
export const imprimir = (...lineas: unknown[]) => `console.log(${JSON.stringify(lineas.map((l) => (typeof l === 'string' ? l : JSON.stringify(l))).join('\n'))})`;

/** Un `claude` falso que no termina nunca. */
export const COLGADO = 'setInterval(() => {}, 1000)';

export const vive = (pid: number | undefined) => {
  try {
    return pid !== undefined && process.kill(pid, 0);
  } catch {
    return false;
  }
};

/** Reintenta hasta que `f` devuelva algo truthy (o vence y devuelve lo último). */
export async function hasta<T>(f: () => T | Promise<T>, ms = 5000): Promise<T> {
  const fin = Date.now() + ms;
  for (;;) {
    const v = await f();
    if (v || Date.now() > fin) return v;
    await new Promise((r) => setTimeout(r, 25));
  }
}
