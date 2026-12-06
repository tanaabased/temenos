import { expect, test } from 'bun:test';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { buildTestCatalog, discoverTests } from '@tanaab/actions/test-discovery';

const workflow = `on:
  pull_request:
    types: [labeled, synchronize]
jobs:
  discover:
    steps:
      - uses: tanaabased/actions/test-discovery@fixture
        with:
          patterns: examples/*/README.md
          prefix: 'ci:'
`;

test('capability directories select only their runnable examples', async () => {
  const root = await mkdtemp(join(tmpdir(), 'labeling-plan-'));
  const paths = [
    'examples/import/README.md',
    'examples/export/README.md',
    'examples/round-trip/README.md',
  ];
  try {
    const files = {
      '.github/workflows/selected.yml': workflow,
      'examples/import/README.md': '',
      'examples/export/README.md': '',
      'examples/round-trip/README.md': '',
      'examples/export/fixtures/README.md': '',
      'test/fast.spec.js': '',
    };
    for (const [path, content] of Object.entries(files)) {
      const file = join(root, path);
      await mkdir(dirname(file), { recursive: true });
      await writeFile(file, content);
    }
    const catalog = await buildTestCatalog({ root });
    expect(catalog.complete).toBe(true);
    expect(catalog.labels.toSorted()).toEqual(['ci:export', 'ci:import', 'ci:round-trip']);
    const [lane] = catalog.workflows;
    expect(lane.rerunsOnPush).toBe(true);
    const [{ patterns, prefix }] = lane.steps;
    const select = async (labels) =>
      (await discoverTests({ root, patterns, prefix, labels })).files.toSorted();
    expect(await select(['ci:export'])).toEqual([paths[1]]);
    expect(await select(['ci:export', 'ci:import', 'ci:round-trip'])).toEqual(paths.toSorted());
    expect(await select(['unrelated'])).toEqual([]);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
