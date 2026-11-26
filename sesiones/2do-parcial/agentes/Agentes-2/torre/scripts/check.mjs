// npm run check = lint + tipos + tests, con UN solo veredicto (exit 0 / 1).
// Alcance de los tests: las tareas "pasa" + "en_curso" de features.json (así el Ralph loop puede
// cerrar una tarea sin que las pendientes lo dejen en rojo). Si todavía no pasó ninguna, o con
// --todo, corre la SPEC entera.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const bin = (ruta, ...args) => [process.execPath, [ruta, ...args]];
const { tareas } = JSON.parse(readFileSync('features.json', 'utf8'));
let alcance = tareas.filter((t) => t.estado === 'pasa' || t.estado === 'en_curso');
if (process.argv.includes('--todo') || alcance.length === 0) alcance = tareas;

const tests = [...new Set(alcance.flatMap((t) => t.tests))];
const faltan = tests.filter((f) => !existsSync(f));
const unit = tests.filter((f) => existsSync(f) && !f.startsWith('e2e/'));
const e2e = tests.filter((f) => existsSync(f) && f.startsWith('e2e/'));

mkdirSync('node_modules/.torre', { recursive: true });
writeFileSync(
  'node_modules/.torre/tsconfig.check.json',
  JSON.stringify({ extends: '../../tsconfig.json', include: ['../../src', '../../web/src', ...unit.concat(e2e).map((f) => `../../${f}`)] }),
);

const pasos = [
  ['lint', ...bin('node_modules/@biomejs/biome/bin/biome', 'lint', '--colors=off')],
  ['tipos', ...bin('node_modules/typescript/bin/tsc', '-p', 'node_modules/.torre/tsconfig.check.json')],
  ['tests', ...bin('node_modules/vitest/vitest.mjs', 'run', ...unit)],
];
if (e2e.length) pasos.push(['e2e', ...bin('node_modules/@playwright/test/cli.js', 'test', ...e2e)]);

const veredicto = [];
for (const [nombre, cmd, args] of pasos) {
  console.log(`\n▶ ${nombre}`);
  const ok = spawnSync(cmd, args, { stdio: 'inherit' }).status === 0;
  veredicto.push(`${nombre} ${ok ? '✓' : '✗'}`);
}
if (faltan.length) veredicto.push(`tests faltantes ✗ (${faltan.join(', ')})`);

const ok = veredicto.every((v) => !v.includes('✗'));
console.log(`\ncheck (${alcance.length} tareas en alcance): ${veredicto.join(' · ')} → ${ok ? 'VERDE' : 'ROJO'}`);
process.exit(ok ? 0 : 1);
