import { lstat, readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';

import { buildTestCatalog, discoverTests } from '@tanaab/actions/test-discovery';
import { parse } from 'yaml';

const fold = (label) => label.toLowerCase();

async function unsupportedWorkflows(root) {
  const github = join(root, '.github');
  const directory = join(github, 'workflows');
  for (const path of [github, directory]) {
    const info = await lstat(path).catch((error) => {
      if (error.code === 'ENOENT') return null;
      throw error;
    });
    if (!info) return [];
    if (!info.isDirectory()) throw new Error('Workflow path is not a regular directory');
  }
  const issues = [];
  const entries = await readdir(directory, { withFileTypes: true });
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name, 'en'))) {
    if (!/\.ya?ml$/i.test(entry.name)) continue;
    if (!entry.isFile()) throw new Error(`Non-regular workflow: ${entry.name}`);
    const workflow = parse(await readFile(join(directory, entry.name), 'utf8'), {
      schema: 'failsafe',
    });
    if (!workflow?.on?.pull_request?.types?.includes?.('labeled')) continue;
    for (const [job, definition] of Object.entries(workflow.jobs ?? {})) {
      if (definition.uses) issues.push(`${entry.name}/${job}: reusable workflow not expanded`);
      const discovery = definition.steps?.some((step) =>
        /^(?:tanaabased\/actions\/test-discovery@.+|\.\/test-discovery)$/i.test(step.uses),
      );
      if (discovery && definition.strategy?.matrix) {
        issues.push(`${entry.name}/${job}: matrix not expanded`);
      }
    }
  }
  return issues;
}

export async function inspectInventory(root) {
  const issues = await unsupportedWorkflows(root);
  const catalog = await buildTestCatalog({ root });
  for (const { workflow, steps } of catalog.workflows) {
    for (const { job, index, unresolved } of steps) {
      if (unresolved.length) {
        issues.push(`${workflow}/${job}/${index + 1}: dynamic ${unresolved.join(', ')}`);
      }
    }
  }
  return { ...catalog, complete: catalog.complete && issues.length === 0, issues };
}

export async function previewTests(root, catalog, choice) {
  const { assessment, scores, evidenceComplete, docsOnlyVerified } = choice;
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
  if (docsOnlyVerified !== true && byLabel.size !== known.size) {
    issues.push('Not every catalog label was scored');
  }
  const selected = catalog.labels.filter(
    (label) => (byLabel.get(fold(label))?.score ?? 0) >= threshold,
  );
  if (docsOnlyVerified !== true && selected.length === 0)
    issues.push('No label meets the inclusion threshold');
  const workflows = [];
  for (const { workflow, steps, rerunsOnPush } of catalog.workflows) {
    const selection = [];
    for (const { job, index, inventory, patterns, prefix } of steps) {
      if (!inventory) continue;
      const { groups } = await discoverTests({ root, patterns, prefix, labels: selected });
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
  return {
    assessment,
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
