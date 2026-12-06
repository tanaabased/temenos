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
  const { scope, rationale, groups = [], evidenceComplete, docsOnlyVerified } = choice;
  if (!['narrow', 'broad', 'none'].includes(scope)) throw new Error('Unknown risk scope');
  if (typeof rationale !== 'string' || !rationale.trim()) throw new Error('Missing rationale');
  if (!Array.isArray(groups)) throw new Error('Expected group choices');
  const known = new Map(catalog.labels.map((label) => [fold(label), label]));
  const reasons = new Map();
  if (scope !== 'narrow' && groups.length) throw new Error('Only narrow accepts explicit groups');
  for (const { label, reason } of groups) {
    if (!known.has(fold(label)) || typeof reason !== 'string' || !reason.trim()) {
      throw new Error('Every narrow group needs a known label and a reason');
    }
    reasons.set(fold(label), reason);
  }
  const selected =
    scope === 'broad'
      ? catalog.labels
      : scope === 'narrow'
        ? catalog.labels.filter((label) => reasons.has(fold(label)))
        : [];
  const issues = [...catalog.issues];
  if (evidenceComplete !== true) issues.push('Changed files or diff not fully assessed');
  if (scope === 'none' && docsOnlyVerified !== true) issues.push('Empty selection not justified');
  if (scope !== 'none' && selected.length === 0) issues.push('No selectable groups');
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
          rationale: reasons.get(fold(group.label)) ?? rationale,
        })),
      });
    }
    workflows.push({ workflow, rerunsOnPush, selection });
  }
  return {
    scope,
    rationale,
    labels: selected,
    workflows,
    issues,
    ready: catalog.complete && issues.length === 0,
  };
}
