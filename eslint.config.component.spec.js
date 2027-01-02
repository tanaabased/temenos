import { expect, test } from 'bun:test';
import { ESLint } from 'eslint';

test('should exclude workspace pilots without hiding source files', async () => {
  const lint = new ESLint();
  for (const dir of ['.temp', '.tmp', '.scratch']) {
    expect(await lint.isPathIgnored(dir + '/probe.js')).toBe(true);
  }
  expect(await lint.isPathIgnored('src/probe.js')).toBe(false);
});
