import type { EventoNormalizado } from './tipos.ts';

const texto = (v: unknown) => (typeof v === 'string' ? v : null);

/** Devuelve el motivo por el que el cuerpo no es un evento válido, o null si sirve. */
export function validar(crudo: unknown): string | null {
  if (typeof crudo !== 'object' || crudo === null || Array.isArray(crudo)) return 'el cuerpo tiene que ser un objeto JSON';
  const c = crudo as Record<string, unknown>;
  if (typeof c.hook_event_name !== 'string') return 'falta hook_event_name';
  if (typeof c.session_id !== 'string') return 'falta session_id';
  return null;
}

export function normalizar(crudo: Record<string, unknown>, recibido_en: string, seq: number): EventoNormalizado {
  const input = typeof crudo.tool_input === 'object' && crudo.tool_input !== null ? (crudo.tool_input as Record<string, unknown>) : {};
  return {
    seq,
    recibido_en,
    session_id: String(crudo.session_id),
    agente: texto(crudo.agent_id) ?? 'principal',
    tipo_agente: texto(crudo.agent_type) ?? 'principal',
    evento: String(crudo.hook_event_name),
    herramienta: texto(crudo.tool_name),
    archivo: texto(input.file_path),
    comando: texto(input.command),
    notificacion: texto(crudo.notification_type),
    prompt_id: texto(crudo.prompt_id),
    cwd: texto(crudo.cwd),
    crudo,
  };
}
