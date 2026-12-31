import assert from 'node:assert/strict';
import { describe, it } from 'bun:test';

import {
  applyOpenClawConfig,
  buildOpenClawConfigPatch,
  configPatchSatisfied,
  loadOpenClawConfigFragment,
  sqliteVectorExtensionPath,
  withoutCanonSkillDir,
} from '../openclaw-config.js';

const home = '/Users/temenos';
const canonPath = `${home}/tanaab/canon`;
const vectorExtensionPath = '/opt/homebrew/lib/node_modules/sqlite-vec-darwin-arm64/vec0.dylib';

function buildPatch(current = {}) {
  return buildOpenClawConfigPatch(loadOpenClawConfigFragment(), current, {
    canonPath,
    home,
    vectorExtensionPath,
  });
}

describe('setup/openclaw-config', () => {
  it('should leave existing channel defaults, accounts, unrelated plugins, and routes untouched', () => {
    const current = {
      channels: {
        imessage: {
          defaultAccount: 'emori',
          dmPolicy: 'allowlist',
          accounts: { emori: { enabled: true, dbPath: '/fixture/emori/chat.db' } },
        },
      },
      bindings: [
        { type: 'route', agentId: 'emori', match: { channel: 'imessage', accountId: 'emori' } },
      ],
      plugins: { entries: { imessage: { enabled: true } } },
    };
    const original = structuredClone(current);
    const patch = buildPatch(current);
    assert.equal(patch.channels, undefined);
    assert.equal(patch.bindings, undefined);
    assert.deepEqual(patch.plugins, {
      entries: { 'active-memory': { enabled: true, config: { enabled: true } } },
    });
    assert.deepEqual(current, original);
  });

  it('should unpause an already loaded plugin once and preserve unrelated options', () => {
    const current = buildPatch();
    const plugin = current.plugins.entries['active-memory'];
    plugin.config = { enabled: false, logging: true };
    const commands = [];
    function apply() {
      applyOpenClawConfig({ current, patch: buildPatch(current) }, (tool, args, { input }) => {
        commands.push([tool, ...args]);
        if (!args.includes('--dry-run')) {
          const patch = JSON.parse(input);
          Object.assign(plugin.config, patch.plugins.entries['active-memory'].config);
        }
      });
    }
    apply();
    assert.deepEqual(plugin.config, { enabled: true, logging: true });
    apply();
    assert.deepEqual(commands, [
      ['openclaw', 'config', 'patch', '--stdin', '--dry-run', '--json'],
      ['openclaw', 'config', 'patch', '--stdin'],
    ]);
  });

  it('should enable recall on the first install or alongside another agent and converge', () => {
    for (const current of [
      {},
      {
        agents: { entries: { other: { memory: { search: { enabled: false } } } } },
        memory: { search: { enabled: false, rememberAcrossConversations: false } },
        plugins: { entries: { 'active-memory': { enabled: false } } },
      },
    ]) {
      const original = structuredClone(current);
      const patch = buildPatch(current);
      assert.equal(configPatchSatisfied(current, patch), false);
      assert.deepEqual(patch.memory.search, { enabled: true, rememberAcrossConversations: true });
      assert.equal(patch.plugins.entries['active-memory'].enabled, true);
      assert.equal(patch.agents.entries.temenos.memory.search.rememberAcrossConversations, true);
      assert.equal(patch.agents.entries.other, undefined);
      assert.deepEqual(current, original);
      assert.equal(configPatchSatisfied(patch, buildPatch(patch)), true);
    }
  });

  it('should resolve the Intel extension independently of the current host', () => {
    assert.equal(
      sqliteVectorExtensionPath('/usr/local/lib/node_modules', 'darwin', 'x64'),
      '/usr/local/lib/node_modules/sqlite-vec-darwin-x64/vec0.dylib',
    );
  });

  it('should derive the installed platform-specific vector extension path', () => {
    assert.equal(
      sqliteVectorExtensionPath('/opt/homebrew/lib/node_modules\n', 'darwin', 'arm64'),
      vectorExtensionPath,
    );
  });

  it('should preserve managed tool grants', () => {
    const patch = buildPatch({
      agents: {
        entries: {
          temenos: {
            tools: { alsoAllow: ['agent_system_git', 'agent_system_github'] },
          },
        },
      },
    });
    assert.deepEqual(patch.agents.entries.temenos.tools.alsoAllow, [
      'agent_system_git',
      'agent_system_github',
    ]);
  });

  it('should remove only Canon skill discovery', () => {
    const patch = buildPatch({
      skills: {
        load: { extraDirs: ['~/tanaab/canon/skills', '/opt/shared-skills'] },
      },
    });

    assert.deepEqual(patch.skills.load.extraDirs, ['/opt/shared-skills']);
    assert.deepEqual(withoutCanonSkillDir(['~/tanaab/canon/skills'], canonPath, home), []);
  });

  it('should inject the installed vector path without claiming shared config', () => {
    const patch = buildPatch({ tools: { sessions: { visibility: 'all' } } });
    assert.equal(patch.agents.entries.temenos.tools.message, undefined);
    assert.equal(
      patch.agents.entries.temenos.memory.search.store.vector.extensionPath,
      vectorExtensionPath,
    );
    assert.equal(patch.hooks, undefined);
    assert.equal(patch.skills, undefined);
    assert.equal(patch.tools, undefined);
  });

  it('should converge without changing shared hook and Workshop preferences', () => {
    for (const [enabled, mode] of [
      [false, 'off'],
      [true, 'auto'],
    ]) {
      const current = buildPatch();
      current.hooks = { internal: { entries: { 'session-memory': { enabled } } } };
      current.skills = {
        workshop: { autonomous: { mode } },
        load: { extraDirs: ['~/tanaab/canon/skills', '/opt/shared-skills'] },
      };
      const original = structuredClone(current);
      const patch = buildPatch(current);
      assert.equal(patch.hooks, undefined);
      assert.equal(patch.skills.workshop, undefined);
      assert.deepEqual(patch.skills.load.extraDirs, ['/opt/shared-skills']);
      assert.deepEqual(current, original);
      current.skills.load.extraDirs = ['/opt/shared-skills'];
      assert.equal(configPatchSatisfied(current, buildPatch(current)), true);
    }
  });

  it('should preserve existing tool and selection settings', () => {
    const current = buildPatch();
    current.tools = { sessions: { visibility: 'all' } };
    const agent = current.agents.entries.temenos;
    agent.model = { primary: 'openai/gpt-6.1-sol', fallbacks: ['openai/gpt-6-luna'] };
    agent.thinkingDefault = 'high';
    agent.modelPolicy = { allow: ['openai/gpt-6.1-sol', 'openai/gpt-6-luna'] };
    agent.models = {};
    agent.models['openai/gpt-6-luna'] = {
      alias: 'Luna',
      agentRuntime: { id: 'codex' },
      params: { temperature: 0.2 },
    };
    agent.models['openai/gpt-6.1-sol'] = {
      agentRuntime: { id: 'codex' },
      params: { reasoningEffort: 'medium' },
    };
    const before = structuredClone(current);
    const patch = buildPatch(current);

    assert.equal(configPatchSatisfied(current, patch), true);
    assert.equal(patch.agents.entries.temenos.models, undefined);
    assert.equal(patch.agents.entries.temenos.model, undefined);
    assert.equal(patch.agents.entries.temenos.thinkingDefault, undefined);
    assert.equal(patch.agents.entries.temenos.modelPolicy, undefined);
    assert.equal(patch.tools, undefined);
    assert.deepEqual(current, before);
  });

  it('should recognize a converged patch including deletions and exact arrays', () => {
    const patch = buildPatch();
    const current = structuredClone(patch);
    patch.skills = { load: { extraDirs: null } };
    current.skills = { load: {} };
    assert.equal(configPatchSatisfied(current, patch), true);

    current.agents.entries.temenos.memory.search.sources = ['sessions', 'memory'];
    assert.equal(configPatchSatisfied(current, patch), false);
  });

  it('should reject drift in desired vector configuration', () => {
    const patch = buildPatch();
    for (const vector of [
      { enabled: false, extensionPath: vectorExtensionPath },
      { enabled: true, extensionPath: '/wrong/vec0.dylib' },
    ]) {
      const current = structuredClone(patch);
      current.agents.entries.temenos.memory.search.store.vector = vector;
      assert.equal(configPatchSatisfied(current, patch), false);
    }
  });

  it('should reject malformed shared arrays before replacing them', () => {
    assert.throws(
      () => buildPatch({ agents: { entries: { temenos: { tools: { alsoAllow: 'message' } } } } }),
      /additional tool grants must be an array of strings/u,
    );
    assert.throws(
      () => buildPatch({ skills: { load: { extraDirs: [42] } } }),
      /extra skill directories must be an array of strings/u,
    );
  });
});
