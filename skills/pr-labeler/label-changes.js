const normalize = (labels) => {
  if (
    !Array.isArray(labels) ||
    labels.some((label) => typeof label !== 'string' || !label.trim())
  ) {
    throw new Error('Expected nonempty label names');
  }
  return [...new Set(labels.map((label) => label.toLowerCase()))].sort();
};

const sameLabels = (a, b) => JSON.stringify(normalize(a)) === JSON.stringify(normalize(b));

function labelPlan(policy, current, selected) {
  const prefixes = normalize(policy.prefixes);
  const ownedGroups = normalize(policy.groups);
  const markers = prefixes.map((prefix) => `${prefix}discovery-done`);
  const prefixOf = (group) => prefixes.find((prefix) => group.startsWith(prefix));
  if (
    prefixes.some((prefix, i) =>
      prefixes.some((other, j) => j !== i && prefix.startsWith(other)),
    ) ||
    ownedGroups.some((group) => !prefixOf(group) || markers.includes(group))
  ) {
    throw new Error('Invalid or overlapping label ownership');
  }
  const wanted = normalize(selected);
  if (wanted.some((label) => !ownedGroups.includes(label))) {
    throw new Error('Selection includes a group outside trusted label ownership');
  }
  const unowned = normalize(current).filter(
    (label) => prefixOf(label) && !ownedGroups.includes(label) && !markers.includes(label),
  );
  if (unowned.length)
    throw new Error('Unowned labels in discovery namespaces; stop before writing');

  const removeMarkers = [];
  const removeGroups = [];
  const addGroups = [];
  const addMarkers = [];
  for (const prefix of prefixes) {
    const marker = `${prefix}discovery-done`;
    const live = normalize(current).filter(
      (label) => prefixOf(label) === prefix && ownedGroups.includes(label),
    );
    const desired = wanted.filter((label) => prefixOf(label) === prefix);
    const hasMarker = normalize(current).includes(marker);
    const changed = !sameLabels(live, desired);
    if (hasMarker && (changed || !desired.length)) removeMarkers.push(marker);
    if (desired.length && (changed || !hasMarker)) addMarkers.push(marker);
    removeGroups.push(...live.filter((label) => !desired.includes(label)));
    addGroups.push(...desired.filter((label) => !live.includes(label)));
  }
  const steps = [
    ...removeMarkers.map((label) => ({ action: 'remove', label })),
    ...removeGroups.map((label) => ({ action: 'remove', label })),
    ...addGroups.map((label) => ({ action: 'add', label })),
    ...addMarkers.map((label) => ({ action: 'add', label })),
  ];
  const relevant = normalize(current).filter(prefixOf);
  return { steps, relevant };
}

function sameTarget(a, b) {
  return a?.repository === b.repository && a?.number === b.number && a?.head === b.head;
}

export function planLabelChanges({ target, policy, labels, preview }) {
  if (preview.ready !== true) throw new Error('Cannot apply an incomplete preview');
  if (!sameTarget(preview.target, target)) throw new Error('Preview targets a different PR head');
  if (
    !/^[\w.-]+\/[\w.-]+$/.test(target.repository) ||
    !Number.isSafeInteger(target.number) ||
    target.number < 1 ||
    !/^[a-f0-9]{40}$/.test(target.head)
  ) {
    throw new Error('Expected a repository, PR number and exact head SHA');
  }
  for (const { selection } of preview.workflows) {
    for (const { prefix, groups } of selection) {
      if (groups.length && !normalize(policy.prefixes).includes(prefix.toLowerCase())) {
        throw new Error('Selected workflow uses a prefix outside trusted label ownership');
      }
    }
  }
  const { steps, relevant } = labelPlan(policy, labels, preview.labels);
  return { target, policy, selected: preview.labels, initial: relevant, steps };
}

export function nextLabelChange({ approvedPlan, applied, target, labels }) {
  if (!sameTarget(target, approvedPlan.target)) {
    throw new Error('PR head or target changed; request a fresh preview');
  }
  if (!Number.isSafeInteger(applied) || applied < 0 || applied > approvedPlan.steps.length) {
    throw new Error('Invalid write progress');
  }
  const expected = new Set(approvedPlan.initial);
  for (const { action, label } of approvedPlan.steps.slice(0, applied)) {
    if (action === 'remove') expected.delete(label);
    else expected.add(label);
  }
  const { relevant } = labelPlan(approvedPlan.policy, labels, approvedPlan.selected);
  if (!sameLabels([...expected], relevant)) {
    throw new Error('Discovery labels changed; stop and reconcile before reapplying');
  }
  return {
    verified: applied === approvedPlan.steps.length,
    next: approvedPlan.steps[applied] ?? null,
  };
}
