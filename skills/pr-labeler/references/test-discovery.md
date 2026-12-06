# Test selection runbook

Use Node.js 24.8+ and install the trusted Temenos dependencies with
`bun install --frozen-lockfile --ignore-scripts`. The Bun lockfile records the
resolved `github:tanaabased/actions#main` commit. The hosted workflow action ref
is separate; verify that nested action references resolve on GitHub before
selecting a source SHA for the hosted pilot.
This skill does not install or change workflows. Temenos's own hosted pilot is
tracked in [#23](https://github.com/tanaabased/temenos/issues/23).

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

| Command     | JSON fields                                                                                                               |
| ----------- | ------------------------------------------------------------------------------------------------------------------------- |
| `inventory` | `root`: absolute verified snapshot path                                                                                   |
| `preview`   | `root`, `target`, and `choice` as described below                                                                         |
| `plan`      | `target` (`{repository, number, head}`), `policy` (`{prefixes, groups}`), live `labels` (names), and the `preview` result |
| `next`      | `approvedPlan`, `applied` (number of its writes confirmed), fresh `target`, and fresh `labels`                            |

For `preview`, pass `choice.assessment` with `breadth` (isolated, cross-area, or
shared), `risk` (low, moderate, or high), and a nonempty `rationale`. Set it before
scoring labels. Shared breadth or high risk sets the threshold to 0.5; otherwise
cross-area breadth or moderate risk sets it to 0.7; isolated low risk sets it to
0.9. The numbers are rubric values, not probabilities.

Pass `choice.scores` as one `{label, score, reason}` per catalog label. Use 1 for
direct coverage of changed behavior, 0.75 for a clear dependency or integration
path, 0.5 for credible indirect coverage, and 0 for no demonstrated connection.
A score at or above the threshold is included. A missing score or no qualifying
labels blocks a write. For verified docs-only changes, pass
`docsOnlyVerified: true` and an empty scores array. Required CI is not scored.

Use `choice.evidenceComplete: true` only when the PR snapshot, diff, and
workflow applicability have been reviewed. If the recommendation or inventory
cannot be read in full, return a partial preview and do not plan an apply.
Use the same immutable snapshot for inventory and preview. The helper does
not authenticate PR evidence or supply human risk judgment on its own.

`@tanaab/actions/test-discovery` provides the test catalog and resolves selected
labels to files. The catalog only reports direct discovery steps. The helper
also parses the workflow YAML to detect discovery jobs with strategy matrices
and reusable jobs in `pull_request.labeled` workflows, which could otherwise
leave an incomplete catalog looking complete. This local check imports `yaml`
directly, so Temenos declares it rather than relying on a transitive dependency.

## Select and write

Use an operator-approved policy for the specific repository: list the reserved
prefixes and exact owned group labels, including retired labels to remove.
Neither the PR nor a label's prefix establishes ownership. Confirm selected
labels are defined in the repository; if any are missing, ask a maintainer to
provision them separately. Do not create/delete repository label definitions.

Inspect the applicable workflows and permissions from a trusted base before
allowing labeled events. Do not proceed if changes to workflow code, the base,
or credential isolation invalidate that decision. For an explicit dry run,
report the selection without writing. Otherwise, run `plan` with the unchanged
selection evidence (the helper's `preview` output) and current labels. Keep
that exact plan in trusted context, not in PR files. A verified review or an
explicit select request may proceed without per-selection confirmation only
within the repository's approved policy. A missing policy blocks writes.

Use the GitHub integration as the writer. Before **each** write, read the
open PR's current head and complete labels and run `next` (start at zero).
Use only the operation it returns. For GitHub REST, add exactly one label with
`POST /repos/{owner}/{repo}/issues/{number}/labels`, or remove exactly one with
`DELETE /repos/{owner}/{repo}/issues/{number}/labels/{encoded_label}`. Resolve
the existing label's spelling case-insensitively; never replace the full set.
Remove necessary done markers first, then reconcile groups, then add each
applicable done marker by itself. No marker is added for an empty selection;
if already finalized and unchanged, do not toggle it to force a rerun.

Advance only after a confirmed write. After a failed or uncertain response,
read the source again, check head and labels, and reconcile the original
effect before considering any new operation. Do not retry blindly or replay
a ready marker. Run `next` again after the last write to verify the final state.
GitHub does not atomically bind label writes to a PR SHA; avoid concurrent
writers and pushes during apply. On a detected race, stop and report any
confirmed partial mutations; do not automatically restore markers.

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
