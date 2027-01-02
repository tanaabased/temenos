import assert from 'node:assert/strict';
import { describe, it } from 'bun:test';

import { canonPluginInspectionHealthy } from './canon-plugin.js';

describe('setup/canon-plugin', () => {
  it('should require a loaded CANON build and a matching path receipt with skills', () => {
    const canon = '/fixture/canon';
    const dist = `${canon}/dist`;
    const plugin = { id: 'tanaab', enabled: true, status: 'loaded', rootDir: dist };
    const install = {
      source: 'path',
      sourcePath: dist,
      acceptedSurface: { skills: ['./renamed-skills'] },
    };

    assert.equal(canonPluginInspectionHealthy({ plugin, install }, canon), true);
    assert.equal(canonPluginInspectionHealthy(null, canon), false);
    assert.equal(canonPluginInspectionHealthy({ plugin }, canon), false);

    for (const change of [
      { id: 'other' },
      { enabled: false },
      { status: 'error' },
      { status: 'disabled' },
      { rootDir: canon },
    ]) {
      const inspection = { plugin: { ...plugin, ...change }, install };
      assert.equal(canonPluginInspectionHealthy(inspection, canon), false, JSON.stringify(change));
    }

    for (const change of [
      { source: 'npm' },
      { sourcePath: canon },
      { acceptedSurface: {} },
      { acceptedSurface: { skills: [] } },
      { acceptedSurface: { skills: './skills' } },
    ]) {
      const inspection = { plugin, install: { ...install, ...change } };
      assert.equal(canonPluginInspectionHealthy(inspection, canon), false, JSON.stringify(change));
    }
  });
});
