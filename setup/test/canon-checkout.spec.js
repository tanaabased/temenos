import { test, expect } from 'bun:test';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ensureCanonCheckout } from '../canon-checkout.js';

test('should clone only on first setup and preserve a dirty Canon checkout', () => {
  mkdirSync('.scratch', { recursive: true });
  const home = mkdtempSync('.scratch/checkout-');
  try {
    const path = join(home, 'tanaab', 'canon');
    let calls = 0;
    const clone = (tool, args) => {
      expect(tool).toBe('git');
      expect(args).toEqual(['clone', 'https://github.com/tanaabased/canon.git', path]);
      calls++;
      mkdirSync(join(path, '.git'), { recursive: true });
    };
    ensureCanonCheckout(path, clone);
    const file = join(path, 'README.md');
    writeFileSync(file, 'unsaved work');
    ensureCanonCheckout(path, clone);
    expect(calls).toBe(1);
    expect(readFileSync(file, 'utf8')).toBe('unsaved work');
  } finally {
    rmSync(home, { recursive: true, force: true });
  }
});
