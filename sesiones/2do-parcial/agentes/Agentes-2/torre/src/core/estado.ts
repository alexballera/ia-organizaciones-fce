import type { Estado, EventoNormalizado, Umbrales } from './tipos.ts';

export const UMBRALES: Umbrales = { fallosCheck: 3, edicionesMismoArchivo: 5, minutosSinSenal: 10, comandoCheck: /npm run check/ };

const EN_VUELO = new Set(['SubagentStart', 'UserPromptSubmit', 'PreToolUse', 'PostToolUse', 'PostToolUseFailure', 'PreCompact']);
const EDICIONES = new Set(['Edit', 'Write', 'MultiEdit', 'NotebookEdit']);

// R7: estado base según el último evento.
function base(e: EventoNormalizado, previo: Estado): Estado {
  switch (e.evento) {
    case 'SessionStart':
      return e.crudo.source === 'compact' ? 'en_vuelo' : 'en_espera';
    case 'Stop':
      return 'en_espera';
    case 'PermissionRequest':
      return 'te_necesita';
    case 'Notification':
      if (e.notificacion === 'idle_prompt') return 'en_espera';
      if (e.notificacion === 'permission_prompt' || e.notificacion === 'elicitation_dialog') return 'te_necesita';
      return previo;
    case 'SubagentStop':
    case 'SessionEnd':
      return 'aterrizo';
    case 'PreToolUse':
      // R26: un pedido de revisión espera a Ori hasta que vuelve su PostToolUse.
      return e.herramienta === 'mcp__torre__pedir_revision' ? 'te_necesita' : 'en_vuelo';
    default:
      return EN_VUELO.has(e.evento) ? 'en_vuelo' : previo;
  }
}

const esCheck = (e: EventoNormalizado, comandoCheck: RegExp) => e.herramienta === 'Bash' && e.comando !== null && comandoCheck.test(e.comando);

/** R8: un fallo del check es un check que falla o un Stop que el check-gate bloqueó antes. */
export function esFalloDeCheck(e: EventoNormalizado, comandoCheck = UMBRALES.comandoCheck): boolean {
  return (e.evento === 'PostToolUseFailure' && esCheck(e, comandoCheck)) || (e.evento === 'Stop' && e.crudo.stop_hook_active === true);
}

/** Estado de UN agente a partir de sus eventos en orden de llegada (seq). Función pura. */
export function estadoDe(eventos: EventoNormalizado[], ahora: number, umbrales: Partial<Umbrales> = {}): Estado {
  const u = { ...UMBRALES, ...umbrales };
  let estado: Estado = 'en_espera';
  let fallos = 0;
  const ediciones = new Map<string, number>();
  let ultimo: EventoNormalizado | undefined;

  for (const e of eventos) {
    // R9: aterrizado no se mueve; solo un SessionStart nuevo revive al principal.
    if (estado === 'aterrizo' && e.evento !== 'SessionStart') continue;
    estado = base(e, estado);
    ultimo = e;

    if (e.evento === 'PostToolUse' && esCheck(e, u.comandoCheck)) {
      fallos = 0;
      ediciones.clear();
    } else if (esFalloDeCheck(e, u.comandoCheck)) {
      fallos++;
    } else if (e.evento === 'PostToolUse' && e.herramienta && EDICIONES.has(e.herramienta) && e.archivo) {
      ediciones.set(e.archivo, (ediciones.get(e.archivo) ?? 0) + 1);
    }
  }

  // R11: aterrizo > te_necesita > trabado > sin_senal > base.
  if (estado === 'aterrizo' || estado === 'te_necesita') return estado;
  if (fallos >= u.fallosCheck || [...ediciones.values()].some((n) => n >= u.edicionesMismoArchivo)) return 'trabado';
  if (estado === 'en_vuelo' && ultimo && ahora - Date.parse(ultimo.recibido_en) >= u.minutosSinSenal * 60_000) return 'sin_senal';
  return estado;
}
