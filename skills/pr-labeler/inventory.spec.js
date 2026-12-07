import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { describe, test } from 'node:test';

import { inspectInventory, previewTests } from './inventory.js';

const workflow = (patterns, extraJobs = '', strategy = '') => `on:
  pull_request:
    types: [labeled, synchronize]
jobs:
  discover:
    ${strategy}
    steps:
      - uses: tanaabased/actions/test-discovery@pilot
        with:
          patterns: '${patterns}'
${extraJobs}
`;

async function fixture(t, extra = {}) {
  const root = await mkdtemp(join(tmpdir(), 'test-discovery-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const files = {
    '.github/workflows/primary.yml': workflow('test/**/*.spec.js'),
    '.github/workflows/secondary.yml': workflow('test/api/*.spec.js'),
    'test/api/auth.spec.js': '',
    'test/ui/menu.spec.js': '',
    ...extra,
  };
  for (const [path, text] of Object.entries(files)) {
    const file = join(root, path);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, text);
  }
  return root;
}

const assessment = { breadth: 'isolated', risk: 'low', rationale: 'isolated auth change' };
const scores = [
  { label: 'CI:API', score: 1, reason: 'auth spec covers changed behavior' },
  { label: 'ci:ui', score: 0.5, reason: 'UI indirectly exercises authentication' },
];

describe('skills/pr-labeler/inventory', () => {
  test('should show all workflows affected by a narrow group choice', async (t) => {
    const root = await fixture(t);
    const catalog = await inspectInventory(root);
    const result = previewTests(catalog, {
      assessment,
      scores,
      evidenceComplete: true,
    });
    assert.deepEqual(result.labels, ['ci:api']);
    assert.deepEqual(
      result.workflows.map(({ workflow, selection }) => [
        workflow,
        ...selection.flatMap(({ groups }) => groups.flatMap(({ files }) => files)),
      ]),
      [
        ['.github/workflows/primary.yml', 'test/api/auth.spec.js'],
        ['.github/workflows/secondary.yml', 'test/api/auth.spec.js'],
      ],
    );
    assert.equal(result.ready, true);
    assert.equal('verdict' in result, false);
  });

  test('should include a boundary score for shared changes and permit verified docs-only empties', async (t) => {
    const root = await fixture(t);
    const catalog = await inspectInventory(root);
    const broad = previewTests(catalog, {
      assessment: { breadth: 'shared', risk: 'low', rationale: 'shared install path changed' },
      scores,
      evidenceComplete: true,
    });
    assert.deepEqual(broad.labels, ['ci:api', 'ci:ui']);
    assert.equal(broad.threshold, 0.5);
    const choice = { assessment, scores: [], evidenceComplete: true };
    const empty = previewTests(catalog, { ...choice, docsOnlyVerified: true });
    assert.deepEqual(empty.labels, []);
    assert.equal(empty.ready, true);
    assert.equal(previewTests(catalog, choice).ready, false);
  });

  test('should block incomplete scoring and reject invalid, unknown, or duplicate scores', async (t) => {
    const root = await fixture(t);
    const catalog = await inspectInventory(root);
    const choice = { assessment, scores, evidenceComplete: true };
    assert.equal(previewTests(catalog, { ...choice, scores: scores.slice(0, 1) }).ready, false);
    for (const entry of [
      { ...scores[0], score: 1.1 },
      { ...scores[0], label: 'ci:unknown' },
      { ...scores[0], label: 'ci:api' },
    ]) {
      assert.throws(
        () => previewTests(catalog, { ...choice, scores: [...scores, entry] }),
        /anchored score/,
      );
    }
    const below = scores.map((entry) => ({ ...entry, score: 0.75 }));
    assert.equal(previewTests(catalog, { ...choice, scores: below }).ready, false);
    const moderate = { ...assessment, risk: 'moderate' };
    assert.equal(
      previewTests(catalog, { ...choice, assessment: moderate, scores: below }).threshold,
      0.7,
    );
  });

  test('should preview an override with a below-threshold group and an uncataloged label', async (t) => {
    const root = await fixture(t, {
      '.github/workflows/primary.yml': workflow('test/**/*.spec.js').replace(
        'patterns:',
        "color: '00c88a'\n          patterns:",
      ),
    });
    const catalog = await inspectInventory(root);
    const result = previewTests(
      catalog,
      {
        assessment,
        scores,
        labels: ['CI:UI', 'manual-review'],
        evidenceComplete: true,
      },
      ['ci:ui'],
    );
    assert.deepEqual(result.recommended, ['ci:api']);
    assert.deepEqual(result.labels, ['CI:UI', 'manual-review']);
    assert.deepEqual(result.missing, ['manual-review', 'ci:discovery-done']);
    assert.equal(result.ready, true);
    assert.equal(result.workflows[0].selection[0].groups[0].color, '00c88a');
    assert.deepEqual(result.workflows[1].selection[0].groups, []);
  });

  test('should reject apply readiness for unsupported and incomplete evidence', async (t) => {
    const root = await fixture(t, {
      '.github/workflows/dynamic.yml': workflow(
        '${{ matrix.patterns }}',
        '  indirect:\n    uses: example/repo/.github/workflows/suite.yml@main',
        'strategy: {matrix: {patterns: ["test/**"]}}',
      ),
    });
    const catalog = await inspectInventory(root);
    const result = previewTests(catalog, {
      assessment: { breadth: 'shared', risk: 'low', rationale: 'shared install path changed' },
      scores,
      evidenceComplete: false,
    });
    assert.equal(result.ready, false);
    assert.deepEqual(catalog.diagnostics, [
      { workflow: '.github/workflows/dynamic.yml', job: 'discover', reason: 'matrix' },
      {
        workflow: '.github/workflows/dynamic.yml',
        job: 'indirect',
        reason: 'reusable-workflow',
        uses: 'example/repo/.github/workflows/suite.yml@main',
      },
    ]);
    for (const concern of ['matrix', 'reusable workflow', 'dynamic patterns', 'diff']) {
      assert.ok(
        result.issues.some((issue) => issue.includes(concern)),
        concern,
      );
    }
  });
});
