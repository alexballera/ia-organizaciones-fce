// Hook PostToolUse (Edit|Write): lint rápido SOLO del archivo editado. Exit 2 = Claude ve el error.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';

let crudo = '';
process.stdin.setEncoding('utf8');
for await (const c of process.stdin) crudo += c;
const archivo = JSON.parse(crudo || '{}').tool_input?.file_path;
const BIOME = 'node_modules/@biomejs/biome/bin/biome';
if (!archivo || !/\.(m?[jt]sx?|json)$/.test(archivo) || /node_modules|[\\/]dist[\\/]|fixtures/.test(archivo) || !existsSync(BIOME)) process.exit(0);

const r = spawnSync(process.execPath, [BIOME, 'lint', '--colors=off', '--no-errors-on-unmatched', archivo], { encoding: 'utf8' });
if (r.status !== 0) {
  process.stderr.write(`Lint falló en ${archivo}:\n${r.stdout}${r.stderr}`);
  process.exit(2);
}
