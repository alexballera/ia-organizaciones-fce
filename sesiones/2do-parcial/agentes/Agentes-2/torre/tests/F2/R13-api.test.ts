import { describe, expect, it } from 'vitest';
import { crearApp } from '../../src/server/app.ts';
import { abrirDb } from '../../src/server/db.ts';

const BASE = 'http://127.0.0.1:4317';

describe('R13 — API', () => {
  it('agentes, línea de tiempo y métricas', async () => {
    const app = crearApp({ db: abrirDb(':memory:') });
    const mandar = (e: object) => app.request(`${BASE}/eventos`, { method: 'POST', body: JSON.stringify({ session_id: 'S1', ...e }) });
    await mandar({ hook_event_name: 'UserPromptSubmit', prompt: 'hacé algo' });
    await mandar({ hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command: 'npm run check' } });
    await mandar({ hook_event_name: 'Stop' });

    const agentes = await (await app.request(`${BASE}/api/agentes`)).json();
    expect(agentes).toEqual([expect.objectContaining({ sesion: 'S1', agente: 'principal', estado: 'en_espera', eventos: 3 })]);

    const linea = await (await app.request(`${BASE}/api/agentes/S1/principal/eventos`)).json();
    expect(linea.map((e: { evento: string }) => e.evento)).toEqual(['UserPromptSubmit', 'PreToolUse', 'Stop']);
    expect(linea[1]).toMatchObject({ herramienta: 'Bash', resumen: 'npm run check' });

    const m = await (await app.request(`${BASE}/api/metricas`)).json();
    expect(m.vueltas_promedio).toBe(1);
  });
});
