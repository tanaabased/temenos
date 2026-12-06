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

describe('skills/test-discovery-labeler/inventory', () => {
  test('should show all workflows affected by a narrow group choice', async (t) => {
    const root = await fixture(t);
    const catalog = await inspectInventory(root);
    const result = await previewTests(root, catalog, {
      scope: 'narrow',
      rationale: 'isolated auth change',
      groups: [{ label: 'CI:API', reason: 'auth spec owns the changed behavior' }],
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

  test('should include all groups for shared changes and permit verified docs-only empties', async (t) => {
    const root = await fixture(t);
    const catalog = await inspectInventory(root);
    const broad = await previewTests(root, catalog, {
      scope: 'broad',
      rationale: 'shared install path changed',
      evidenceComplete: true,
    });
    assert.deepEqual(broad.labels, ['ci:api', 'ci:ui']);
    const choice = { scope: 'none', rationale: 'changelog text only', evidenceComplete: true };
    const empty = await previewTests(root, catalog, { ...choice, docsOnlyVerified: true });
    assert.deepEqual(empty.labels, []);
    assert.equal(empty.ready, true);
    assert.equal((await previewTests(root, catalog, choice)).ready, false);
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
    const result = await previewTests(root, catalog, {
      scope: 'broad',
      rationale: 'shared install path changed',
      evidenceComplete: false,
    });
    assert.equal(result.ready, false);
    for (const concern of ['matrix', 'reusable workflow', 'dynamic patterns', 'diff']) {
      assert.ok(
        result.issues.some((issue) => issue.includes(concern)),
        concern,
      );
    }
  });
});
