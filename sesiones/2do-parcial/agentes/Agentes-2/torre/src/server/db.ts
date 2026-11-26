import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { normalizar } from '../core/normalizar.ts';
import type { EventoNormalizado } from '../core/tipos.ts';

export interface Db {
  guardar(crudo: Record<string, unknown>, recibido_en?: string): EventoNormalizado;
  eventos(): EventoNormalizado[];
  eventosDe(sesion: string, agente: string): EventoNormalizado[];
  cerrar(): void;
}

/** R4: guarda cada evento crudo; lo normalizado se recalcula al leer. */
export function abrirDb(ruta: string): Db {
  if (ruta !== ':memory:') mkdirSync(dirname(ruta), { recursive: true });
  const db = new DatabaseSync(ruta);
  db.exec('CREATE TABLE IF NOT EXISTS eventos (seq INTEGER PRIMARY KEY AUTOINCREMENT, recibido_en TEXT NOT NULL, crudo TEXT NOT NULL)');
  const insertar = db.prepare('INSERT INTO eventos (recibido_en, crudo) VALUES (?, ?)');
  const todos = db.prepare('SELECT seq, recibido_en, crudo FROM eventos ORDER BY seq');
  const leer = () => todos.all().map((f) => normalizar(JSON.parse(String(f.crudo)), String(f.recibido_en), Number(f.seq)));
  return {
    guardar(crudo, recibido_en = new Date().toISOString()) {
      const r = insertar.run(recibido_en, JSON.stringify(crudo));
      return normalizar(crudo, recibido_en, Number(r.lastInsertRowid));
    },
    eventos: leer,
    // ponytail: filtra en memoria; un índice por (sesión, agente) si la base crece a cientos de miles.
    eventosDe: (sesion, agente) => leer().filter((e) => e.session_id === sesion && e.agente === agente),
    cerrar: () => db.close(),
  };
}
