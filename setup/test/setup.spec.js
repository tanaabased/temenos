import assert from 'node:assert/strict';
import { describe, it } from 'bun:test';

import { readdirSync, statSync } from 'node:fs';

import { homebrewEnvironment, sqliteVectorPackage } from '../brew-dependencies.js';
import { canonPluginInspectionHealthy, configPathUnset } from '../canon-plugin.js';
import { pluginInspectionHealthy } from '../plugin.js';

describe('setup helper', () => {
  it('should keep every setup task entrypoint executable', () => {
    const scripts = readdirSync(new URL('../../scripts/', import.meta.url)).filter((name) =>
      /^setup-.+-task\.js$/u.test(name),
    );
    assert.notEqual(scripts.length, 0);
    for (const script of scripts) {
      assert.notEqual(
        statSync(new URL(`../../scripts/${script}`, import.meta.url)).mode & 0o111,
        0,
      );
    }
  });

  it('should preserve Agent System routing for Homebrew child commands', () => {
    const result = homebrewEnvironment({
      AGENT_SYSTEM_EXEC_AUTHORITY: 'authority',
      AGENT_SYSTEM_EXEC_CAPABILITY: 'capability',
      PATH: '/managed/launchers:/host/bin',
      PRESERVE: 'yes',
    });
    assert.equal(result.PATH, '/managed/launchers:/host/bin');
    assert.equal(result.AGENT_SYSTEM_EXEC_AUTHORITY, 'authority');
    assert.equal(result.AGENT_SYSTEM_EXEC_CAPABILITY, 'capability');
    assert.equal(result.HOMEBREW_NO_AUTO_UPDATE, '1');
    assert.equal(result.PRESERVE, 'yes');
  });

  it('should select platform-specific SQLite vector packages', () => {
    assert.equal(sqliteVectorPackage('darwin', 'arm64'), 'sqlite-vec-darwin-arm64');
    assert.equal(sqliteVectorPackage('darwin', 'x64'), 'sqlite-vec-darwin-x64');
    assert.throws(() => sqliteVectorPackage('linux', 'x64'), /unavailable for linux-x64/u);
  });

  it('should accept only the enabled healthy requested plugin', () => {
    assert.equal(
      pluginInspectionHealthy(
        { plugin: { id: 'tanaab', enabled: true, status: 'loaded' } },
        'tanaab',
      ),
      true,
    );
    assert.equal(
      pluginInspectionHealthy(
        { plugin: { id: 'tanaab', enabled: false, status: 'disabled' } },
        'tanaab',
      ),
      false,
    );
    assert.equal(
      pluginInspectionHealthy(
        { plugin: { id: 'other', enabled: true, status: 'loaded' } },
        'tanaab',
      ),
      false,
    );
  });

  it('should require a loaded Canon build and a matching path receipt with skills', () => {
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

  it('should recognize only an explicitly unset config path', () => {
    assert.equal(
      configPathUnset(
        {
          status: 1,
          stdout: JSON.stringify({
            ok: false,
            error: {
              message:
                'Config path is valid but unset: skills.load.extraDirs. The runtime default applies.',
            },
          }),
        },
        'skills.load.extraDirs',
      ),
      true,
    );
    assert.equal(
      configPathUnset({ status: 1, stdout: '{"ok":false}' }, 'skills.load.extraDirs'),
      false,
    );
  });
});
