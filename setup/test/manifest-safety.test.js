import assert from 'node:assert/strict';
import { accessSync, readFileSync } from 'node:fs';
import { test } from 'bun:test';
import { Glob, YAML } from 'bun';

const root = new URL('../../', import.meta.url);
const manifestFile = new URL('.agent-system/agent.yaml', root);
const readYaml = (url) => YAML.parse(readFileSync(url, 'utf8'));
const manifest = readYaml(manifestFile);

test('production configuration declares only disabled OpenClaw maintenance jobs', () => {
  const { automations, defaults } = readYaml(new URL(manifest.automations.file, manifestFile));
  assert.deepEqual(automations.map(({ id }) => id).sort(), ['backup-agent', 'update-agent']);
  for (const job of automations) {
    assert.equal(job.enabled ?? defaults.enabled, false);
    assert.deepEqual(job.runtimes ?? defaults.runtimes, ['openclaw']);
    accessSync(new URL(job.run[1], root));
  }
});

test('checked-in setup resolves task files', () => {
  assert.equal(manifest.agent.id, 'temenos');
  for (const key of ['setup-host', 'setup-agent']) {
    const { steps } = readYaml(new URL(manifest[key].file, manifestFile));
    for (const { check, apply } of steps) {
      accessSync(new URL(check.command, root));
      accessSync(new URL(apply.command, root));
    }
  }
});

test('review guidance resolves from the agent workspace', () => {
  const { guidance } = manifest.github['review-request'].review;
  assert.ok(readFileSync(new URL(guidance.file, root), 'utf8').trim());
});

test('backup policy requires OpenClaw state and respects Git ignores', () => {
  assert.equal(manifest.backup['openclaw-state'], 'required');
  assert.equal(manifest.backup['git-ignore'], true);
});

test('backup policy includes private continuity without overriding scratch exclusions', () => {
  const includes = manifest.backup.include.map((pattern) => new Glob(pattern));
  const isIncluded = (path) => includes.some((glob) => glob.match(path));

  for (const path of [
    'MEMORY.md',
    'DREAMS.md',
    'BOOTSTRAP.md',
    'memory/daily/entry.md',
    '.private/notes/entry.md',
  ]) {
    assert.ok(isIncluded(path), `Missing backup inclusion for ${path}`);
  }

  for (const path of [
    '.scratch/probe',
    '.temp/probe',
    'node_modules/package/index.js',
    `${manifest.backup.output ?? '.agent-system/backups'}/old.tar.gz`,
  ]) {
    assert.ok(!isIncluded(path), `Unexpected backup inclusion for ${path}`);
  }
});
