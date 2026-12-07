import { lstat, readdir } from 'node:fs/promises';
import { join } from 'node:path';

import { buildTestCatalog } from '@tanaab/actions/test-discovery';

const fold = (label) => label.toLowerCase();

async function verifyWorkflowPaths(root) {
  const github = join(root, '.github');
  const directory = join(github, 'workflows');
  for (const path of [github, directory]) {
    const info = await lstat(path).catch((error) => {
      if (error.code === 'ENOENT') return null;
      throw error;
    });
    if (!info) return;
    if (!info.isDirectory()) throw new Error('Workflow path is not a regular directory');
  }
  const entries = await readdir(directory, { withFileTypes: true });
  for (const entry of entries) {
    if (/\.ya?ml$/i.test(entry.name) && !entry.isFile()) {
      throw new Error(`Non-regular workflow: ${entry.name}`);
    }
  }
}

export async function inspectInventory(root) {
  await verifyWorkflowPaths(root);
  const catalog = await buildTestCatalog({ root });
  const issues = catalog.diagnostics.map(
    ({ workflow, job, reason, uses }) =>
      `${workflow}/${job}: ${reason === 'reusable-workflow' ? 'reusable workflow' : reason} not expanded${uses ? ` (${uses})` : ''}`,
  );
  for (const { workflow, steps } of catalog.workflows) {
    for (const { job, index, unresolved } of steps) {
      if (unresolved.length) {
        issues.push(`${workflow}/${job}/${index + 1}: dynamic ${unresolved.join(', ')}`);
      }
    }
  }
  return { ...catalog, issues };
}

export function previewTests(catalog, choice, repositoryLabels) {
  const { assessment, scores = [], labels, evidenceComplete, docsOnlyVerified } = choice;
  const { breadth, risk, rationale } = assessment ?? {};
  const hasReason = (value) => typeof value === 'string' && value.trim().length > 0;
  if (
    !['isolated', 'cross-area', 'shared'].includes(breadth) ||
    !['low', 'moderate', 'high'].includes(risk) ||
    !hasReason(rationale)
  ) {
    throw new Error('Expected a PR breadth and risk assessment with a rationale');
  }
  const threshold =
    breadth === 'shared' || risk === 'high'
      ? 0.5
      : breadth === 'cross-area' || risk === 'moderate'
        ? 0.7
        : 0.9;
  const known = new Set(catalog.labels.map(fold));
  const byLabel = new Map();
  if (!Array.isArray(scores)) throw new Error('Expected label scores');
  for (const { label, score, reason } of scores) {
    if (
      typeof label !== 'string' ||
      !known.has(fold(label)) ||
      byLabel.has(fold(label)) ||
      ![0, 0.5, 0.75, 1].includes(score) ||
      !hasReason(reason)
    ) {
      throw new Error('Expected one anchored score and reason per known label');
    }
    byLabel.set(fold(label), { score, reason });
  }
  const issues = [...catalog.issues];
  if (evidenceComplete !== true) issues.push('Changed files or diff not fully assessed');
  if (docsOnlyVerified === true && scores.length) {
    throw new Error('Verified docs-only selections must not supply scores');
  }
  if (
    labels !== undefined &&
    (!Array.isArray(labels) ||
      labels.some((label) => typeof label !== 'string' || !label.trim() || label !== label.trim()))
  ) {
    throw new Error('Expected explicit label names');
  }
  const recommended = catalog.labels.filter(
    (label) => (byLabel.get(fold(label))?.score ?? 0) >= threshold,
  );
  const selected = labels ?? recommended;
  if (!labels && docsOnlyVerified !== true && byLabel.size !== known.size) {
    issues.push('Not every catalog label was scored');
  }
  if (docsOnlyVerified !== true && selected.length === 0) {
    issues.push('No labels selected');
  }
  const selectedNames = new Set(selected.map(fold));
  const workflows = [];
  for (const { workflow, steps, rerunsOnPush } of catalog.workflows) {
    const selection = [];
    for (const { job, index, inventory, prefix } of steps) {
      if (!inventory) continue;
      const groups = inventory.filter(({ label }) => selectedNames.has(fold(label)));
      selection.push({
        job,
        step: index + 1,
        prefix,
        groups: groups.map((group) => ({
          ...group,
          ...byLabel.get(fold(group.label)),
        })),
      });
    }
    workflows.push({ workflow, rerunsOnPush, selection });
  }
  const markers = workflows.flatMap(({ selection }) =>
    selection.filter(({ groups }) => groups.length).map(({ prefix }) => `${prefix}discovery-done`),
  );
  const existing = new Set(repositoryLabels?.map(fold));
  const missing = new Map(
    [...selected, ...markers]
      .filter((label) => !existing.has(fold(label)))
      .map((label) => [fold(label), label]),
  );
  return {
    assessment,
    recommended,
    catalogLabels: catalog.labels,
    missing: repositoryLabels === undefined ? null : [...missing.values()],
    threshold,
    scores: catalog.labels.flatMap((label) => {
      const entry = byLabel.get(fold(label));
      return entry ? [{ label, ...entry }] : [];
    }),
    labels: selected,
    workflows,
    issues,
    ready: catalog.complete && issues.length === 0,
  };
}
