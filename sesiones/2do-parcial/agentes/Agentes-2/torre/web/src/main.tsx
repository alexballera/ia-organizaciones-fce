import { createRoot } from 'react-dom/client';
import { App } from './App.tsx';
import './estilos.css';

const raiz = document.getElementById('root');
if (raiz) createRoot(raiz).render(<App />);
