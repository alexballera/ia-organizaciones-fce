import { execSync, spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('R18 — un comando', () => {
  it('npm run torre construye la interfaz y la sirve en 127.0.0.1', async () => {
    expect(JSON.parse(readFileSync('package.json', 'utf8')).scripts.torre).toBeTruthy();
    const proc = spawn('npm run torre', { shell: true, env: { ...process.env, TORRE_PUERTO: '4319', TORRE_DB: ':memory:' }, stdio: 'ignore' });
    try {
      let html = '';
      for (let i = 0; i < 120 && !html.includes('id="root"'); i++) {
        await new Promise((r) => setTimeout(r, 500));
        html = await fetch('http://127.0.0.1:4319/')
          .then((r) => r.text())
          .catch(() => '');
      }
      expect(html).toContain('id="root"');
    } finally {
      if (process.platform === 'win32') execSync(`taskkill /pid ${proc.pid} /T /F`, { stdio: 'ignore' });
      else proc.kill();
    }
  }, 90_000);
});
