import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Glob, YAML } from 'bun';
import { test } from 'bun:test';
import { discoverTests } from '@tanaab/actions/test-discovery';

const workflow = YAML.parse(readFileSync('.github/workflows/pr-examples-tests.yml', 'utf8'));
const { select, examples, full } = workflow.jobs;

test('should keep the examples matrix tied to discovery on pushes', async () => {
  const discovery = select.steps.find((step) =>
    step.uses?.startsWith('tanaabased/actions/test-discovery@'),
  );
  assert.ok(workflow.on.pull_request.types.includes('synchronize'));
  assert.ok(workflow.on.pull_request.types.includes('labeled'));
  assert.equal(select.if, "github.event_name == 'pull_request'");
  assert.equal(discovery.if, undefined);
  assert.equal(select.outputs.files, '${{ steps.' + discovery.id + '.outputs.files }}');
  assert.equal(examples.needs, 'select');
  assert.equal(examples.if, "needs.select.outputs.files != '[]'");
  assert.equal(examples.strategy.matrix.scenario, '${{ fromJSON(needs.select.outputs.files) }}');
  const runner = examples.steps.find((step) => step.run?.includes('leia "$SCENARIO"'));
  assert.equal(runner.env.SCENARIO, '${{ matrix.scenario }}');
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

test('should run every example on manual branch dispatch without discovery', () => {
  assert.ok('workflow_dispatch' in workflow.on);
  assert.equal(full.if, "github.event_name == 'workflow_dispatch' && github.ref_type == 'branch'");
  assert.equal(full.needs, undefined);
  const paths = [...new Glob('examples/*/README.md').scanSync('.')].sort();
  assert.deepEqual(full.strategy.matrix.scenario.toSorted(), paths);
  assert.deepEqual(full.steps, examples.steps);
});
