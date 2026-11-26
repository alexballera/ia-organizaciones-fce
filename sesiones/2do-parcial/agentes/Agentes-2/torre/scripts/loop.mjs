// Ralph loop: relanza `claude -p` con PROMPT.md (= /siguiente) hasta que no queden tareas de la fase.
//   node scripts/loop.mjs --fase F2 [--vueltas 10] [--max-turns 80] [--max-usd 3]
// Corta por: fase terminada, tope de vueltas, o 2 vueltas seguidas sin avance.
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createInterface } from 'node:readline';

const arg = (n, def) => {
  const i = process.argv.indexOf(`--${n}`);
  return i > 0 ? process.argv[i + 1] : def;
};
const fase = arg('fase');
if (!fase) {
  console.error('uso: node scripts/loop.mjs --fase F2 [--vueltas 10] [--max-turns 80] [--max-usd 3]');
  process.exit(1);
}
const VUELTAS = Number(arg('vueltas', 10));
const tareas = () => JSON.parse(readFileSync('features.json', 'utf8')).tareas.filter((t) => t.fase === fase);
const pendientes = () => tareas().filter((t) => t.estado === 'falla' || t.estado === 'en_curso');
const prompt = readFileSync('PROMPT.md', 'utf8').replaceAll('{{FASE}}', fase);
// Se lanza desde adentro de una sesión de Claude Code: cada vuelta tiene que ser una sesión nueva e independiente,
// no una hija de la sesión que lanzó el loop.
const env = { ...process.env };
for (const k of ['CLAUDECODE', 'CLAUDE_PID', 'CLAUDE_AGENT_SDK_VERSION']) delete env[k];
for (const k of Object.keys(env)) if (/^CLAUDE_CODE_(SESSION|CHILD|MESSAGING|ENTRYPOINT)/.test(k)) delete env[k];

function vuelta() {
  const args = ['-p', prompt, '--output-format', 'stream-json', '--verbose', '--permission-mode', 'acceptEdits', '--max-turns', arg('max-turns', '80'), '--max-budget-usd', arg('max-usd', '3')];
  return new Promise((listo) => {
    const p = spawn('claude', args, { env, stdio: ['ignore', 'pipe', 'inherit'] });
    let costo = 0;
    createInterface({ input: p.stdout }).on('line', (l) => {
      let m;
      try {
        m = JSON.parse(l);
      } catch {
        return;
      }
      for (const c of m.message?.content ?? []) {
        if (m.type === 'assistant' && c.type === 'tool_use') console.log(`   · ${c.name} ${String(c.input?.command ?? c.input?.file_path ?? c.input?.description ?? '').slice(0, 90)}`);
        if (m.type === 'assistant' && c.type === 'text' && c.text.trim()) console.log(`   » ${c.text.trim().split('\n')[0].slice(0, 120)}`);
      }
      if (m.type === 'result') costo = m.total_cost_usd ?? 0;
    });
    p.on('close', (code) => listo({ code, costo }));
  });
}

const inicial = new Map(tareas().map((t) => [t.id, t.estado]));
let n = 0;
let sinAvance = 0;
let costo = 0;
let motivo = 'tope de vueltas';
while (n < VUELTAS) {
  if (!pendientes().length) {
    motivo = 'fase terminada';
    break;
  }
  n++;
  const antes = JSON.stringify(tareas());
  console.log(`\n━━ vuelta ${n}/${VUELTAS} · ${fase} · pendientes: ${pendientes().map((t) => t.id).join(' ')}`);
  const r = await vuelta();
  costo += r.costo;
  sinAvance = JSON.stringify(tareas()) === antes ? sinAvance + 1 : 0;
  if (sinAvance >= 2) {
    motivo = '2 vueltas seguidas sin avance';
    break;
  }
}
if (!pendientes().length) motivo = 'fase terminada';

const final = tareas();
console.log(`\n━━ Resumen ${fase}: ${motivo}`);
// Con suscripción (login de claude.ai) no se cobra: es una estimación y consume la cuota de uso del plan.
console.log(`vueltas: ${n} · costo estimado: US$ ${costo.toFixed(2)} (con suscripción no se cobra)`);
console.log(`pasaron: ${final.filter((t) => t.estado === 'pasa' && inicial.get(t.id) !== 'pasa').map((t) => t.id).join(' ') || '—'}`);
console.log(`bloqueadas: ${final.filter((t) => t.estado === 'bloqueada').map((t) => t.id).join(' ') || '—'}`);
console.log(`quedan: ${pendientes().map((t) => t.id).join(' ') || '—'}`);
