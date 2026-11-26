// Memoria del loop: cambia features.json de forma determinista (computacional, no inferencial).
//   node scripts/tarea.mjs resumen [F2]            estado de las tareas y la próxima
//   node scripts/tarea.mjs estado <id> <estado>    falla | en_curso | pasa | bloqueada
//   node scripts/tarea.mjs alcance <id>            ¿el diff toca solo los archivos de la tarea?
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const RUTA = 'features.json';
const ESTADOS = ['falla', 'en_curso', 'pasa', 'bloqueada'];
const ICONO = { falla: '✗', en_curso: '▶', pasa: '✓', bloqueada: '⛔' };
const datos = JSON.parse(readFileSync(RUTA, 'utf8'));
// Una tarea por línea: así dos worktrees que tocan tareas distintas no chocan al mergear.
const guardar = () => writeFileSync(RUTA, `{\n  "tareas": [\n${datos.tareas.map((t) => `    ${JSON.stringify(t)}`).join(',\n')}\n  ]\n}\n`);
const buscar = (id) => datos.tareas.find((t) => t.id === id) ?? salir(`no existe la tarea ${id}`);
function salir(msg) {
  console.error(msg);
  process.exit(1);
}

const [cmd, a, b] = process.argv.slice(2);
if (cmd === 'resumen') {
  const ts = datos.tareas.filter((t) => !a || t.fase === a);
  for (const t of ts) console.log(`${ICONO[t.estado]} ${t.id.padEnd(4)} ${t.fase}  ${t.regla}`);
  const proxima = ts.find((t) => t.estado === 'en_curso') ?? ts.find((t) => t.estado === 'falla');
  console.log(`\npróxima: ${proxima ? `${proxima.id} — ${proxima.regla}\narchivos: ${proxima.archivos.join(', ')}\ntests: ${proxima.tests.join(', ')}` : 'ninguna'}`);
} else if (cmd === 'estado') {
  if (!ESTADOS.includes(b)) salir(`estado inválido: ${b} (${ESTADOS.join(' | ')})`);
  const t = buscar(a);
  const otra = datos.tareas.find((x) => x.estado === 'en_curso' && x.id !== a);
  if (b === 'en_curso' && otra) salir(`ya hay una tarea en curso: ${otra.id}`);
  t.estado = b;
  guardar();
  console.log(`${a} → ${b}`);
} else if (cmd === 'alcance') {
  const t = buscar(a);
  const permitidos = new Set([...t.archivos, ...t.tests, 'features.json', 'PROGRESS.md']);
  const cambiados = spawnSync('git', ['status', '--porcelain', '--untracked-files=all'], { encoding: 'utf8' })
    .stdout.split('\n')
    .filter(Boolean)
    .map((l) => l.slice(3).trim().replace(/^"|"$/g, ''));
  const fuera = cambiados.filter((f) => !permitidos.has(f));
  if (fuera.length) salir(`fuera del alcance de ${a}:\n${fuera.join('\n')}`);
  console.log(`${a}: el diff toca solo sus archivos`);
} else {
  salir('uso: node scripts/tarea.mjs resumen [fase] | estado <id> <estado> | alcance <id>');
}
