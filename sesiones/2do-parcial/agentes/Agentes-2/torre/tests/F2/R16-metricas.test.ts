import { describe, expect, it } from 'vitest';
import { metricas } from '../../src/core/metricas.ts';
import { ev } from '../ayuda.ts';

describe('R16 — métricas del harness', () => {
  it('vueltas por tarea = Stops del principal por sesión (promedio)', () => {
    const evs = [ev('Stop', { session_id: 'A' }), ev('Stop', { session_id: 'A', stop_hook_active: true }), ev('Stop', { session_id: 'B' })];
    const m = metricas(evs, Date.parse(evs[2].recibido_en));
    expect(m.vueltas_promedio).toBe(1.5);
    expect(m.sesiones.find((s) => s.sesion === 'A')).toMatchObject({ vueltas: 2, fallos_check: 1 });
  });

  it('fallos del check por sesión', () => {
    const f = () => ev('PostToolUseFailure', { tool_name: 'Bash', tool_input: { command: 'npm run check' } });
    const m = metricas([f(), f()], Date.now());
    expect(m.sesiones[0].fallos_check).toBe(2);
  });

  it('minutos en te_necesita y tiempo total por agente', () => {
    const evs = [ev('UserPromptSubmit', {}, 0), ev('PermissionRequest', {}, 60), ev('PostToolUse', {}, 240), ev('SessionEnd', {}, 300)];
    const [a] = metricas(evs, Date.parse(evs[3].recibido_en) + 3_600_000).agentes;
    expect(a.minutos_te_necesita).toBe(3);
    expect(a.minutos_total).toBe(5);
  });

  it('si no aterrizó, el tiempo total corre hasta ahora', () => {
    const e = ev('UserPromptSubmit', {}, 0);
    const [a] = metricas([e], Date.parse(e.recibido_en) + 120_000).agentes;
    expect(a.minutos_total).toBe(2);
  });
});
