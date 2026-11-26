import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('R21 — guion de demo', () => {
  it('docs/demo-en-vivo.md tiene los pasos exactos', () => {
    const doc = readFileSync('docs/demo-en-vivo.md', 'utf8');
    for (const paso of ['npm run torre', '/siguiente', 'http://127.0.0.1:4317']) expect(doc).toContain(paso);
  });
});
