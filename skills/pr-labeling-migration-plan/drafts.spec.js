import { expect, test } from 'bun:test';
import { fileURLToPath } from 'node:url';

import { buildTestCatalog, discoverTests } from '@tanaab/actions/test-discovery';

const root = fileURLToPath(new URL('../../', import.meta.url));
const path = 'skills/pr-labeling-migration-plan/references';

test('inactive drafts select each Leia journey under a distinct prefix', async () => {
  const catalog = await buildTestCatalog({ root, path });
  expect(catalog.complete).toBe(true);
  expect(catalog.labels.toSorted()).toEqual(['ci-openclaw:workspace', 'ci-setup:setup']);
  expect(catalog.workflows.map(({ rerunsOnPush }) => rerunsOnPush)).toEqual([true, true]);

  const labels = ['ci-openclaw:workspace', 'ci-setup:setup'];
  for (const { steps } of catalog.workflows) {
    for (const { patterns, prefix } of steps) {
      const id = prefix === 'ci-openclaw:' ? 'workspace' : 'setup';
      const matching = labels.find((label) => label === prefix + id);
      const other = labels.filter((label) => label !== matching);
      expect((await discoverTests({ root, patterns, prefix, labels: [matching] })).files).toEqual([
        `examples/${id}/README.md`,
      ]);
      expect((await discoverTests({ root, patterns, prefix, labels: other })).files).toEqual([]);
    }
  }
});
