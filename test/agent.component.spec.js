import assert from 'node:assert/strict';
import { accessSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { test } from 'bun:test';
import { Glob, YAML } from 'bun';

const root = new URL('../', import.meta.url);
const manifestFile = new URL('.agent-system/agent.yaml', root);
const readYaml = (url) => YAML.parse(readFileSync(url, 'utf8'));
const manifest = readYaml(manifestFile);

test('should declare only disabled OPENCLAW maintenance jobs', () => {
  const { automations, defaults } = readYaml(new URL(manifest.automations.file, manifestFile));
  assert.deepEqual(automations.map(({ id }) => id).sort(), ['backup-agent', 'update-agent']);
  for (const job of automations) {
    assert.equal(job.enabled ?? defaults.enabled, false);
    assert.deepEqual(job.runtimes ?? defaults.runtimes, ['openclaw']);
    accessSync(new URL(job.run[1], root));
  }
});

test('should resolve the checked-in setup tasks', () => {
  assert.equal(manifest.agent.id, 'temenos');
  for (const key of ['setup-host', 'setup-agent']) {
    const { steps } = readYaml(new URL(manifest[key].file, manifestFile));
    for (const { check, apply } of steps) {
      accessSync(new URL(check.command, root));
      accessSync(new URL(apply.command, root));
    }
  }
});

test('should keep every setup task entrypoint executable', () => {
  const scripts = readdirSync(new URL('scripts/', root)).filter((name) =>
    /^setup-.+-task\.js$/u.test(name),
  );
  assert.notEqual(scripts.length, 0);
  for (const script of scripts) {
    assert.notEqual(statSync(new URL(`scripts/${script}`, root)).mode & 0o111, 0);
  }
});

test('should resolve review guidance from the agent workspace', () => {
  const { guidance } = manifest.github['review-request'].review;
  assert.ok(readFileSync(new URL(guidance.file, root), 'utf8').trim());
});

test('should require OPENCLAW state and respect GIT ignores in backups', () => {
  assert.equal(manifest.backup['openclaw-state'], 'required');
  assert.equal(manifest.backup['git-ignore'], true);
});

test('should back up private continuity without overriding scratch exclusions', () => {
  const includes = manifest.backup.include.map((pattern) => new Glob(pattern));
  const isIncluded = (path) => includes.some((glob) => glob.match(path));

  for (const path of [
    'MEMORY.md',
    'DREAMS.md',
    'BOOTSTRAP.md',
    'memory/daily/entry.md',
    '.private/notes/entry.md',
  ]) {
    assert.ok(isIncluded(path), `missing backup inclusion for ${path}`);
  }

  for (const path of [
    '.scratch/probe',
    '.temp/probe',
    'node_modules/package/index.js',
    `${manifest.backup.output ?? '.agent-system/backups'}/old.tar.gz`,
  ]) {
    assert.ok(!isIncluded(path), `unexpected backup inclusion for ${path}`);
  }
});
