import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { nextLabelChange, planLabelChanges } from './label-changes.js';

const target = { repository: 'owner/repo', number: 42, head: 'a'.repeat(40) };
const policy = { prefixes: ['ci:', 'qa:'], groups: ['ci:old', 'ci:new', 'qa:api'] };
const makePlan = (labels, selected) =>
  planLabelChanges({
    target,
    policy,
    labels,
    preview: { target, ready: true, labels: selected, workflows: [] },
  });

describe('skills/test-discovery-labeler/label-changes', () => {
  test('should clear stale readiness and add each new marker after group reconciliation', () => {
    const live = ['CI:OLD', 'ci:discovery-done', 'keep me'];
    const plan = makePlan(live, ['ci:new', 'qa:api']);
    const expected = [
      { action: 'remove', label: 'ci:discovery-done' },
      { action: 'remove', label: 'ci:old' },
      { action: 'add', label: 'ci:new' },
      { action: 'add', label: 'qa:api' },
      { action: 'add', label: 'ci:discovery-done' },
      { action: 'add', label: 'qa:discovery-done' },
    ];
    const labels = new Set(live.map((label) => label.toLowerCase()));
    for (const [applied, operation] of expected.entries()) {
      assert.deepEqual(
        nextLabelChange({ approvedPlan: plan, applied, target, labels: [...labels] }).next,
        operation,
      );
      if (operation.action === 'add') labels.add(operation.label);
      else labels.delete(operation.label);
    }
    const final = nextLabelChange({
      approvedPlan: plan,
      applied: expected.length,
      target,
      labels: [...labels],
    });
    assert.deepEqual(final, { verified: true, next: null });
    assert.ok(labels.has('keep me'));
    assert.deepEqual(makePlan([...labels], ['ci:new', 'qa:api']).steps, []);
  });

  test('should clear old labels without marking an empty selection ready', () => {
    assert.deepEqual(makePlan(['ci:discovery-done', 'ci:old'], []).steps, [
      { action: 'remove', label: 'ci:discovery-done' },
      { action: 'remove', label: 'ci:old' },
    ]);
  });

  test('should stop before the next write when the head or discovery labels change', () => {
    const plan = makePlan([], ['ci:new']);
    const input = { approvedPlan: plan, applied: 1, target, labels: ['ci:new'] };
    assert.throws(
      () => nextLabelChange({ ...input, target: { ...target, head: 'b'.repeat(40) } }),
      /head or target changed/,
    );
    assert.throws(
      () => nextLabelChange({ ...input, labels: ['ci:new', 'ci:old'] }),
      /labels changed/,
    );
    assert.throws(() => makePlan(['ci:foreign'], ['ci:new']), /Unowned labels/);
  });

  test('should refuse to plan writes for an old preview', () => {
    assert.throws(
      () =>
        planLabelChanges({
          target,
          policy,
          labels: [],
          preview: { ready: true, target: { ...target, head: 'b'.repeat(40) } },
        }),
      /different PR head/,
    );
  });

  test('should refuse an incomplete preview instead of preparing writes', () => {
    assert.throws(
      () => planLabelChanges({ target, policy, labels: [], preview: { ready: false } }),
      /incomplete preview/,
    );
  });
});
