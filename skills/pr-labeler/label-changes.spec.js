import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { nextLabelChange, planLabelChanges } from './label-changes.js';

const target = { repository: 'owner/repo', number: 42, head: 'a'.repeat(40) };
const makePlan = ({ labels = [], repositoryLabels = [], selected = ['ci:api'], retire } = {}) =>
  planLabelChanges({
    target,
    labels,
    repositoryLabels,
    retire,
    preview: {
      target,
      ready: true,
      labels: selected,
      workflows: [
        {
          selection: [{ prefix: 'ci:', groups: [{ label: 'ci:api', color: '00c88a' }] }],
        },
      ],
    },
  });

describe('skills/pr-labeler/label-changes', () => {
  test('should provision missing definitions and reconcile labels before adding readiness last', () => {
    const input = {
      labels: ['QA:OLD', 'qa:discovery-done', 'ci:keep', 'keep me'],
      repositoryLabels: ['qa:old', 'QA:discovery-done', 'CI:DISCOVERY-DONE', 'ci:keep', 'keep me'],
      selected: ['ci:api', 'Needs Review'],
      retire: ['qa:old', 'qa:discovery-done'],
    };
    const plan = makePlan(input);
    const expected = [
      { action: 'create', label: 'ci:api', color: '00c88a' },
      { action: 'create', label: 'Needs Review', color: 'ededed' },
      { action: 'remove', label: 'qa:discovery-done' },
      { action: 'remove', label: 'qa:old' },
      { action: 'add', label: 'ci:api' },
      { action: 'add', label: 'needs review' },
      { action: 'add', label: 'ci:discovery-done' },
    ];
    const labels = new Set(input.labels.map((label) => label.toLowerCase()));
    const repositoryLabels = new Set(input.repositoryLabels);
    const readNext = (applied) =>
      nextLabelChange({
        approvedPlan: plan,
        applied,
        target,
        labels: [...labels],
        repositoryLabels: [...repositoryLabels],
      });
    for (const [index, operation] of expected.entries()) {
      assert.deepEqual(readNext(index).next, operation);
      if (operation.action === 'create') repositoryLabels.add(operation.label);
      else if (operation.action === 'add') labels.add(operation.label);
      else labels.delete(operation.label);
    }
    assert.equal(readNext(expected.length).verified, true);
    assert.ok(labels.has('ci:keep') && labels.has('keep me'));
    assert.ok(repositoryLabels.has('qa:old'));
    assert.deepEqual(
      makePlan({ ...input, labels: [...labels], repositoryLabels: [...repositoryLabels] }).steps,
      [],
    );
  });

  test('should reuse a concurrently created definition without changing its spelling or color', () => {
    const plan = makePlan();
    assert.deepEqual(plan.steps.slice(0, 2), [
      { action: 'create', label: 'ci:api', color: '00c88a' },
      { action: 'create', label: 'ci:discovery-done', color: 'ededed' },
    ]);
    const input = { approvedPlan: plan, applied: 0, target, labels: [] };
    const concurrent = nextLabelChange({
      ...input,
      repositoryLabels: ['CI:API', 'ci:discovery-done'],
    });
    assert.deepEqual(concurrent, {
      applied: 2,
      verified: false,
      next: { action: 'add', label: 'ci:api' },
    });
    assert.throws(
      () =>
        nextLabelChange({ ...input, applied: concurrent.applied, repositoryLabels: ['ci:api'] }),
      /definition disappeared/,
    );
  });

  test('should reset a live marker when a group changes within its prefix', () => {
    const plan = makePlan({
      labels: ['ci:discovery-done', 'ci:old'],
      repositoryLabels: ['ci:api', 'ci:discovery-done', 'ci:old'],
      retire: ['ci:old'],
    });
    assert.deepEqual(plan.steps, [
      { action: 'remove', label: 'ci:discovery-done' },
      { action: 'remove', label: 'ci:old' },
      { action: 'add', label: 'ci:api' },
      { action: 'add', label: 'ci:discovery-done' },
    ]);
  });

  test('should clear old readiness and groups without marking an empty selection ready', () => {
    assert.deepEqual(
      makePlan({
        labels: ['ci:discovery-done', 'ci:old'],
        selected: [],
        retire: ['ci:old'],
      }).steps,
      [
        { action: 'remove', label: 'ci:discovery-done' },
        { action: 'remove', label: 'ci:old' },
      ],
    );
  });

  test('should not add readiness for an uncataloged label or accept a marker as a group', () => {
    assert.deepEqual(
      makePlan({ selected: ['ci:not-a-group'], repositoryLabels: ['CI:NOT-A-GROUP'] }).steps,
      [{ action: 'add', label: 'ci:not-a-group' }],
    );
    assert.throws(() => makePlan({ selected: ['ci:Discovery-Done'] }), /readiness markers/);
  });

  test('should stop before the next write when the head or tracked PR labels change', () => {
    const repositoryLabels = ['ci:api', 'ci:discovery-done'];
    const plan = makePlan({ repositoryLabels });
    const input = { approvedPlan: plan, applied: 1, target, labels: ['ci:api'], repositoryLabels };
    assert.throws(
      () => nextLabelChange({ ...input, target: { ...target, head: 'b'.repeat(40) } }),
      /head or target changed/,
    );
    assert.throws(
      () => nextLabelChange({ ...input, labels: ['ci:api', 'ci:discovery-done'] }),
      /labels changed/,
    );
  });

  test('should refuse to plan writes for an old or incomplete preview', () => {
    const input = { target, labels: [], repositoryLabels: [] };
    assert.throws(
      () =>
        planLabelChanges({
          ...input,
          preview: { ready: true, target: { ...target, head: 'b'.repeat(40) } },
        }),
      /different PR head/,
    );
    assert.throws(
      () => planLabelChanges({ ...input, preview: { ready: false } }),
      /incomplete preview/,
    );
  });
});
