const fold = (label) => label.toLowerCase();

function labelNames(labels) {
  if (
    !Array.isArray(labels) ||
    labels.some((label) => typeof label !== 'string' || !label.trim())
  ) {
    throw new Error('Expected nonempty label names');
  }
  return new Set(labels.map(fold));
}

function sameTarget(a, b) {
  return a?.repository === b.repository && a?.number === b.number && a?.head === b.head;
}

function discoveryLabels(workflows, selected) {
  const markers = new Map();
  const colors = new Map();
  for (const { selection } of workflows) {
    for (const { prefix, groups } of selection) {
      const marker = `${fold(prefix)}discovery-done`;
      if (!markers.has(marker)) markers.set(marker, { prefix: fold(prefix), selected: new Set() });
      for (const { label, color } of groups) {
        if (!selected.has(fold(label))) continue;
        markers.get(marker).selected.add(fold(label));
        if (color && /^[a-f\d]{6}$/i.test(color) && !colors.has(fold(label))) {
          colors.set(fold(label), color);
        }
      }
    }
  }
  return { markers, colors };
}

export function planLabelChanges({ target, labels, repositoryLabels, preview, retire = [] }) {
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
  const current = labelNames(labels);
  const existing = labelNames(repositoryLabels);
  const selected = labelNames(preview.labels);
  const retired = labelNames(retire);
  const { markers, colors } = discoveryLabels(preview.workflows, selected);
  if ([...selected].some((label) => label.endsWith('discovery-done'))) {
    throw new Error('Select groups or ordinary labels, not discovery readiness markers');
  }

  const retiredOnPr = [...retired].filter((label) => current.has(label) && !selected.has(label));
  const removeGroups = retiredOnPr.filter((label) => !label.endsWith('discovery-done'));
  const addGroups = [...selected].filter((label) => !current.has(label));
  const removeMarkers = new Set(retiredOnPr.filter((label) => label.endsWith('discovery-done')));
  const addMarkers = [];
  const wantedMarkers = [...markers]
    .filter(([, state]) => state.selected.size)
    .map(([marker]) => marker);
  for (const [marker, state] of markers) {
    const wanted = state.selected.size > 0;
    const changed =
      removeGroups.some((label) => label.startsWith(state.prefix)) ||
      addGroups.some((label) => state.selected.has(label));
    if (current.has(marker) && (changed || (!wanted && (!selected.size || wantedMarkers.length)))) {
      removeMarkers.add(marker);
    }
    if (wanted && (!current.has(marker) || removeMarkers.has(marker))) addMarkers.push(marker);
  }

  const required = [...selected, ...wantedMarkers];
  const spellings = new Map(preview.labels.map((label) => [fold(label), label]));
  const creates = required
    .filter((label) => !existing.has(label))
    .map((label) => ({
      action: 'create',
      label: spellings.get(label) ?? label,
      color: colors.get(label) ?? 'ededed',
    }));
  const steps = [
    ...creates,
    ...[...removeMarkers].map((label) => ({ action: 'remove', label })),
    ...removeGroups.map((label) => ({ action: 'remove', label })),
    ...addGroups.map((label) => ({ action: 'add', label })),
    ...addMarkers.map((label) => ({ action: 'add', label })),
  ];
  const catalog = labelNames(preview.catalogLabels ?? []);
  const tracked = [...new Set([...selected, ...retired, ...catalog, ...markers.keys()])];
  return {
    target,
    required,
    tracked,
    initial: tracked.filter((label) => current.has(label)),
    steps,
  };
}

export function nextLabelChange({ approvedPlan, applied, target, labels, repositoryLabels }) {
  if (!sameTarget(target, approvedPlan.target)) {
    throw new Error('PR head or target changed; request a fresh preview');
  }
  if (!Number.isSafeInteger(applied) || applied < 0 || applied > approvedPlan.steps.length) {
    throw new Error('Invalid write progress');
  }
  const existing = labelNames(repositoryLabels);
  const current = labelNames(labels);
  const expected = new Set(approvedPlan.initial);
  for (const { action, label } of approvedPlan.steps.slice(0, applied)) {
    if (action === 'remove') expected.delete(label);
    else if (action === 'add') expected.add(label);
    else if (!existing.has(fold(label))) throw new Error('Required label definition disappeared');
  }
  if (approvedPlan.tracked.some((label) => expected.has(label) !== current.has(label))) {
    throw new Error('Discovery labels changed; stop and reconcile before reapplying');
  }

  const pendingCreate = approvedPlan.steps.findIndex(
    ({ action, label }, index) =>
      index >= applied && action === 'create' && !existing.has(fold(label)),
  );
  if (pendingCreate !== -1) {
    return { applied: pendingCreate, verified: false, next: approvedPlan.steps[pendingCreate] };
  }
  if (approvedPlan.required.some((label) => !existing.has(label))) {
    throw new Error('Required label definition disappeared');
  }
  const cursor = Math.max(
    applied,
    approvedPlan.steps.findLastIndex(({ action }) => action === 'create') + 1,
  );
  return {
    applied: cursor,
    verified: cursor === approvedPlan.steps.length,
    next: approvedPlan.steps[cursor] ?? null,
  };
}
