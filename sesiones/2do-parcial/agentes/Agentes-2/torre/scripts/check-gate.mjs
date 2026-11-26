// Hook Stop: la definición de "terminado". Si npm run check falla, bloquea el cierre con el error como motivo.
// stop_hook_active = ya estamos continuando por un bloqueo anterior: dejamos cerrar para no entrar en bucle
// (el Ralph loop le da otra vuelta). Sin cambios sin commitear no hay nada que verificar.
import { spawnSync } from 'node:child_process';

let crudo = '';
process.stdin.setEncoding('utf8');
for await (const c of process.stdin) crudo += c;
const entrada = crudo ? JSON.parse(crudo) : {};
if (entrada.stop_hook_active) process.exit(0);

const cambios = spawnSync('git', ['status', '--porcelain'], { encoding: 'utf8' }).stdout?.trim();
if (!cambios) process.exit(0);

const r = spawnSync(process.execPath, ['scripts/check.mjs'], { encoding: 'utf8' });
if (r.status === 0) process.exit(0);

const salida = `${r.stdout}${r.stderr}`.split('\n').slice(-60).join('\n');
console.log(JSON.stringify({ decision: 'block', reason: `npm run check está en rojo. Arreglalo antes de terminar (los tests no se tocan):\n${salida}` }));
