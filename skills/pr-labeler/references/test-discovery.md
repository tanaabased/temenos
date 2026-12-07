# Test selection runbook

Use Node.js 24.8+ and install the trusted Temenos dependencies with
`bun install --frozen-lockfile --ignore-scripts`. The Bun lockfile records the
resolved `github:tanaabased/actions#main` commit. The skill does not install or change workflows.

## Read and choose

Use a fresh, read-only data snapshot, not the writer's checkout. Resolve the
head in GitHub, fetch the PR ref with your trusted Git tooling, and verify it
resolves to the observed head. Materialize regular tracked files from that
commit only; verify the inventory against the commit tree, including path
completeness. Do not use filtered exports that omit tracked paths. Do not
follow links, materialize submodules, run checkout hooks or filters, or run
PR scripts. If unsupported entries could change discovery, mark the snapshot
incomplete. Keep the skill code, Node process working directory, and installed
packages in the trusted Temenos checkout; use no GitHub credentials in the
inventory process.

From that trusted checkout run
`node skills/pr-labeler/scripts/labeler.js <command> <json-file>`.
Use temporary input files outside the PR tree.

| Command     | JSON fields                                                                                                                                                |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `inventory` | `root`: absolute verified snapshot path                                                                                                                    |
| `preview`   | `root`, `target`, `choice` (below), and `repositoryLabels` (repository label names)                                                                        |
| `plan`      | `target` (`{repository, number, head}`), live PR `labels`, live `repositoryLabels`, the `preview` result, and optional `retire` (exact old PR label names) |
| `next`      | `approvedPlan`, `applied` (plan cursor, initially zero), fresh `target`, fresh PR `labels`, and fresh `repositoryLabels`                                   |

For `preview`, pass `choice.assessment` with `breadth` (isolated, cross-area, or
shared), `risk` (low, moderate, or high), and a nonempty `rationale`. Set it before
scoring. Shared breadth or high risk sets the recommendation threshold to 0.5;
otherwise cross-area breadth or moderate risk sets it to 0.7; isolated low risk
sets it to 0.9. These are rubric values, not probabilities.

For the default recommendation, score each catalog label as
`{label, score, reason}`: 1 for direct coverage, 0.75 for a clear dependency or
integration path, 0.5 for credible indirect coverage, and 0 for no demonstrated
connection. A score at or above the threshold is recommended. Override those
recommendations with `choice.labels`, the exact names to apply, including
task-relevant names outside the catalog. An uncataloged name can be applied as
a PR label; do not claim that it selects a test group. For a verified docs-only
change with no tests to select, pass `docsOnlyVerified: true` and omit scores.

Set `choice.evidenceComplete: true` only once the snapshot, diff, and workflow
applicability have been reviewed. Report incomplete evidence without applying
the preview. Use the same immutable snapshot for inventory and preview.
`@tanaab/actions/test-discovery` supplies the catalog; use its `complete` flag,
workflow diagnostics, and unresolved inputs to identify gaps. The helper
does not authenticate PR evidence or supply risk judgment.

## Select and write

Read all repository labels separately from the labels attached to the PR.
Preview reports recommendations, chosen labels, missing definitions, and
matched groups without writes. For authorized selection, no pre-created labels
or separately approved catalog are required. Before writing, inspect the
workflows that the label changes could trigger and verify their permissions
and credential isolation against the trusted base and exact PR head. Do not
write if trigger safety or authorization is unknown. Discovery supplies
suggestions, not authority to run a workflow.

Pass the unchanged preview to `plan` with the live labels. To replace a previous
test selection, include the exact old group labels in `retire`, including old
markers when a prefix changes. Confirm from the trusted base, an earlier
verified selection, or operator direction that each name belongs to that
selection. A shared prefix or a name found only in the PR is not a reason to
remove a label. Report any retained labels that also select test groups. Keep
the plan in trusted context, not in PR files.

Use the managed GitHub integration as the writer. Before **each** write, read
the open PR's current head and both complete label lists, then run `next`.
Execute only its returned operation:

- For `create`, use `POST /repos/{owner}/{repo}/labels` with the returned name
  and color. Use a catalog color when available (first supplied color in
  catalog order if they disagree), otherwise `ededed`. Never edit or delete
  an existing definition.
- For `add`, add one name using `POST /repos/{owner}/{repo}/issues/{number}/labels`
  with a one-element `labels` array. For `remove`, use
  `DELETE /repos/{owner}/{repo}/issues/{number}/labels/{encoded_label}`.
  Resolve live spelling case-insensitively; do not replace the full set.
  The plan provisions definitions first, clears stale markers, reconciles
  groups, and adds applicable done markers last, one at a time.

After a confirmed write, use the returned cursor plus one for the next call.
If a create fails or its result is uncertain, reread the repository labels and
head and rerun `next` at the same cursor. A now-existing name is reused even
if another writer used different casing or color. If the failed create is still
pending, stop and report it; do not retry blindly. For an uncertain PR label
write, reread and confirm the original effect before advancing the cursor;
do not replay a marker. Run `next` after the last write to verify completion.
An unchanged finalized selection does not toggle its marker or rerun jobs.

GitHub does not atomically bind writes to a PR SHA. Avoid concurrent PR label
writers and pushes during apply. On a detected head or tracked label change,
stop and report any confirmed partial mutations; do not restore markers
automatically.

## Verify the result

Report the exact PR, its head SHA, and the final owned labels independently
of workflow runs. For each added done marker, look for the expected workflow's
`pull_request` run after the write and match the PR number and its actual head
revision (not an assumed equivalence to the merge SHA). Record the run URL and
status, and correlate the triggering label/event with the run's evidence when
available. A workflow run alone does not prove it came from the expected label,
or that its selected jobs ran. If correlation is missing or ambiguous, report
the run receipt as unverified. For a no-op or empty selection, no new
discovery run is expected from this apply.
