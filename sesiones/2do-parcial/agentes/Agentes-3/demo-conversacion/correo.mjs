// Buzón compartido para que dos (o más) sesiones de Claude Code se hablen entre ellas.
// Todo queda en chat/canal.jsonl (una línea por mensaje) y en chat/canal.js (lo lee conversacion.html).
//
//   node correo.mjs enviar <de> <para> "<texto>"     manda un mensaje (para: un nombre o "todos")
//   node correo.mjs esperar <yo>                      espera hasta que llegue algo para <yo> (máx. 100 s)
//   node correo.mjs leer                              muestra toda la conversación
//   node correo.mjs limpiar                           deja el canal vacío (antes de la clase)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "chat");
const LOG = path.join(DIR, "canal.jsonl");
const EST = path.join(DIR, "estado.json");
const JS = path.join(DIR, "canal.js");
fs.mkdirSync(DIR, { recursive: true });

const hora = () => new Date().toTimeString().slice(0, 8);
const leer = () => (fs.existsSync(LOG) ? fs.readFileSync(LOG, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)) : []);
const estado = () => { try { return JSON.parse(fs.readFileSync(EST, "utf8")); } catch { return {}; } };
function guardarEstado(quien, que) {
  const e = estado(); e[quien] = { que, hora: hora() };
  fs.writeFileSync(EST, JSON.stringify(e)); publicar();
}
function publicar() {
  const datos = { msgs: leer(), estado: estado() };
  const tmp = JS + "." + process.pid + ".tmp";
  fs.writeFileSync(tmp, "window.CANAL = " + JSON.stringify(datos) + ";\n");
  fs.renameSync(tmp, JS);
}
const cursorFile = (yo) => path.join(DIR, ".leidos_" + yo);
const nombre = (s) => String(s || "").trim().toLowerCase();

const [cmd, a, b, ...resto] = process.argv.slice(2);

if (cmd === "enviar") {
  const de = nombre(a), para = nombre(b), texto = resto.join(" ").trim();
  if (!de || !para || !texto) { console.log('Uso: node correo.mjs enviar <de> <para> "<texto>"'); process.exit(1); }
  const n = leer().length + 1;
  fs.appendFileSync(LOG, JSON.stringify({ n, hora: hora(), de, para, texto }) + "\n");
  guardarEstado(de, texto.toUpperCase().startsWith("FIN") ? "terminó" : "envió un mensaje");
  console.log(`✉️  #${n} enviado a ${para}.`);
} else if (cmd === "esperar") {
  const yo = nombre(a);
  if (!yo) { console.log("Uso: node correo.mjs esperar <yo>"); process.exit(1); }
  guardarEstado(yo, "esperando");
  const desde = fs.existsSync(cursorFile(yo)) ? Number(fs.readFileSync(cursorFile(yo), "utf8")) || 0 : 0;
  const limite = Date.now() + 100_000;
  const tick = () => {
    const nuevos = leer().filter((m) => m.n > desde && m.de !== yo && (m.para === yo || m.para === "todos"));
    if (nuevos.length) {
      fs.writeFileSync(cursorFile(yo), String(nuevos[nuevos.length - 1].n));
      guardarEstado(yo, "pensando");
      for (const m of nuevos) console.log(`📨 #${m.n} [${m.hora}] de ${m.de.toUpperCase()}:\n${m.texto}\n`);
      process.exit(0);
    }
    if (Date.now() > limite) { console.log("⏳ Todavía no llegó nada. Volvé a correr: node correo.mjs esperar " + yo); process.exit(0); }
    setTimeout(tick, 1000);
  };
  tick();
} else if (cmd === "leer") {
  for (const m of leer()) console.log(`#${m.n} [${m.hora}] ${m.de.toUpperCase()} → ${m.para.toUpperCase()}: ${m.texto}`);
} else if (cmd === "limpiar") {
  fs.writeFileSync(LOG, ""); fs.writeFileSync(EST, "{}"); publicar();
  for (const f of fs.readdirSync(DIR)) if (f.startsWith(".leidos_")) fs.writeFileSync(path.join(DIR, f), "0");
  console.log("Canal vacío.");
} else {
  console.log('Comandos: enviar <de> <para> "<texto>" · esperar <yo> · leer · limpiar');
}
