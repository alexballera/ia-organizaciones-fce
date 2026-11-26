export type Estado = 'en_vuelo' | 'en_espera' | 'te_necesita' | 'trabado' | 'sin_senal' | 'aterrizo';

export interface EventoNormalizado {
  seq: number;
  recibido_en: string;
  session_id: string;
  agente: string;
  tipo_agente: string;
  evento: string;
  herramienta: string | null;
  archivo: string | null;
  comando: string | null;
  notificacion: string | null;
  prompt_id: string | null;
  cwd: string | null;
  crudo: Record<string, unknown>;
}

export interface Umbrales {
  fallosCheck: number;
  edicionesMismoArchivo: number;
  minutosSinSenal: number;
  comandoCheck: RegExp;
}

export interface AgenteVista {
  sesion: string;
  agente: string;
  tipo: string;
  cwd: string | null;
  estado: Estado;
  ultima_herramienta: string | null;
  ultima_herramienta_en: string | null;
  ultimo_evento_en: string;
  eventos: number;
}

export interface ItemLinea {
  seq: number;
  recibido_en: string;
  evento: string;
  herramienta: string | null;
  resumen: string;
}

export interface Metricas {
  vueltas_promedio: number;
  sesiones: { sesion: string; vueltas: number; fallos_check: number }[];
  agentes: { sesion: string; agente: string; tipo: string; minutos_te_necesita: number; minutos_total: number }[];
}
