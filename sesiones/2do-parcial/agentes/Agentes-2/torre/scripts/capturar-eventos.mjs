// F0: captura cruda de eventos de hooks. Solo escucha en 127.0.0.1.
// Uso: node scripts/capturar-eventos.mjs   (y en otra terminal: claude --settings scripts/hooks-captura.json)
import { createServer } from 'node:http';
import { appendFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const PUERTO = Number(process.env.TORRE_PUERTO ?? 4317);
const SALIDA = join(dirname(fileURLToPath(import.meta.url)), '..', 'fixtures', 'eventos-crudos.jsonl');
mkdirSync(dirname(SALIDA), { recursive: true });

createServer((req, res) => {
  if (req.method !== 'POST') return res.writeHead(405).end();
  let cuerpo = '';
  req.setEncoding('utf8');
  req.on('data', (c) => (cuerpo += c));
  req.on('end', () => {
    let evento;
    try { evento = JSON.parse(cuerpo); } catch { evento = { _no_json: cuerpo }; }
    // Los eventos no traen hora: la ponemos al recibirlos.
    appendFileSync(SALIDA, JSON.stringify({ recibido_en: new Date().toISOString(), ruta: req.url, evento }) + '\n');
    console.log(new Date().toLocaleTimeString(), evento.hook_event_name ?? '?', evento.agent_type ?? '', evento.tool_name ?? evento.notification_type ?? '');
    res.writeHead(200).end(); // 200 sin cuerpo = el hook no decide nada
  });
}).listen(PUERTO, '127.0.0.1', () => console.log(`Capturando en http://127.0.0.1:${PUERTO} -> ${SALIDA}`));
