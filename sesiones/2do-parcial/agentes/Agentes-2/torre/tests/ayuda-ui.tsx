import type { ReactNode } from 'react';
import { act } from 'react';
import { createRoot } from 'react-dom/client';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

export function montar(elemento: ReactNode) {
  const contenedor = document.createElement('div');
  document.body.appendChild(contenedor);
  const raiz = createRoot(contenedor);
  act(() => raiz.render(elemento));
  return contenedor;
}

export const boton = (c: HTMLElement, texto: string) => [...c.querySelectorAll('button')].find((b) => b.textContent?.includes(texto));

export function clic(el: Element | undefined | null) {
  if (!el) throw new Error('no encontré el elemento');
  act(() => (el as HTMLElement).click());
}
