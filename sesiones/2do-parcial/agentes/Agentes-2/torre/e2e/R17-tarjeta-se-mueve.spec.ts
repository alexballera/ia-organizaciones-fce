import { expect, test } from '@playwright/test';

test('R17 — la tarjeta se mueve de columna sin recargar', async ({ page, request }) => {
  const sesion = `e2e-${Date.now()}`;
  const mandar = (e: object) => request.post('/eventos', { data: { session_id: sesion, cwd: 'C:\\demo\\torre', ...e } });
  await page.goto('/');
  const tarjeta = (col: string) => page.locator(`[data-testid="columna-${col}"] [data-sesion="${sesion}"]`);

  await mandar({ hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command: 'npm run check' } });
  await expect(tarjeta('en_vuelo')).toBeVisible();

  await mandar({ hook_event_name: 'PermissionRequest', tool_name: 'Write', tool_input: { file_path: 'a.txt' } });
  await expect(tarjeta('te_necesita')).toBeVisible();

  await mandar({ hook_event_name: 'SessionEnd', reason: 'other' });
  await expect(tarjeta('aterrizo')).toBeVisible();

  await tarjeta('aterrizo').click();
  await expect(page.getByTestId('linea-de-tiempo').locator('li')).toHaveCount(3);
});
