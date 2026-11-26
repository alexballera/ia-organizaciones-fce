import type { AgenteVista } from '../../src/core/tipos.ts';

export function tituloDe(agentes: AgenteVista[]): string {
  const n = agentes.filter((a) => a.estado === 'te_necesita').length;
  return n === 0 ? 'Torre' : `Torre (🙋 ${n})`;
}
