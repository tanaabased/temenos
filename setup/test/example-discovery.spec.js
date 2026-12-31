import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { YAML } from 'bun';
import { test } from 'bun:test';
import { discoverTests } from '@tanaab/actions/test-discovery';

test('should keep the examples matrix tied to discovery on pushes', async () => {
  const workflow = YAML.parse(readFileSync('.github/workflows/pr-examples-tests.yml', 'utf8'));
  const select = workflow.jobs.select;
  const discovery = select.steps.find((step) =>
    step.uses?.startsWith('tanaabased/actions/test-discovery@'),
  );
  assert.ok(workflow.on.pull_request.types.includes('synchronize'));
  assert.ok(workflow.on.pull_request.types.includes('labeled'));
  assert.equal(discovery.if, undefined);
  assert.equal(select.outputs.files, '${{ steps.' + discovery.id + '.outputs.files }}');
  const setup = 'examples/setup/README.md';
  const workspace = 'examples/workspace/README.md';
  for (const [labels, expected] of [
    [[], []],
    [['ci:workspace', 'ci:discovery-done'], [workspace]],
    [
      ['ci:setup', 'ci:workspace', 'ci:discovery-done'],
      [setup, workspace],
    ],
  ]) {
    const { files } = await discoverTests({
      root: process.cwd(),
      patterns: discovery.with.patterns,
      labels,
    });
    assert.deepEqual(files.sort(), expected);
  }
});
