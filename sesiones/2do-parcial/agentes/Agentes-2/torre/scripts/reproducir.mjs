// Plan B de la clase: reproduce eventos grabados contra la Torre, sin agentes reales.
//   node scripts/reproducir.mjs fixtures/eventos-crudos.jsonl [--ms 400]
// Cada corrida usa session_id nuevos, así las tarjetas aparecen frescas.
import { readFileSync } from 'node:fs';

const archivo = process.argv[2] ?? 'fixtures/eventos-crudos.jsonl';
const i = process.argv.indexOf('--ms');
const ms = i > 0 ? Number(process.argv[i + 1]) : 400;
const url = process.env.TORRE_URL ?? 'http://127.0.0.1:4317/eventos';
const sufijo = Date.now().toString(36);

const lineas = readFileSync(archivo, 'utf8').trim().split('\n');
for (const l of lineas) {
  const { evento } = JSON.parse(l);
  const cuerpo = { ...evento, session_id: `${evento.session_id}-${sufijo}` };
  const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(cuerpo) }).catch(() => null);
  if (!r) {
    console.error(`La Torre no responde en ${url}. ¿Corriste npm run torre?`);
    process.exit(1);
  }
  console.log(evento.hook_event_name, evento.agent_type ?? '', evento.tool_name ?? evento.notification_type ?? '');
  await new Promise((fin) => setTimeout(fin, ms));
}
