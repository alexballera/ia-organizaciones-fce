import { defineConfig } from '@playwright/test';

// Puerto 4318 para no chocar con una Torre real en 4317. Usa el Chrome instalado: no descarga navegadores.
export default defineConfig({
  testDir: 'e2e',
  use: { baseURL: 'http://127.0.0.1:4318', channel: 'chrome', screenshot: 'only-on-failure' },
  webServer: {
    command: 'npm run build && node src/server/index.ts',
    url: 'http://127.0.0.1:4318/api/agentes',
    env: { TORRE_PUERTO: '4318', TORRE_DB: ':memory:' },
    reuseExistingServer: false,
    timeout: 120000,
  },
});
