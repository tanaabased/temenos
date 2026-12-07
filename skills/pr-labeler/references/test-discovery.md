# Test selection runbook

Use Node.js 24.8+ and install the trusted Temenos dependencies with
`bun install --frozen-lockfile --ignore-scripts`. The Bun lockfile records the
resolved `github:tanaabased/actions#main` commit. The skill does not install or change workflows.

## Read and choose

Reuse the review worktree if its Git HEAD matches the PR head reported by
GitHub and its files are clean, including untracked files that could affect
discovery. Use Agent System Git to verify the checkout. If none is suitable,
use the managed Git and worktree tools to prepare one at that exact commit,
only when they can run unattended. Do not make a second copy of the tree.

Use the review tree only as input data. Run the helper and its installed
dependencies from the trusted TEMENOS checkout without GitHub credentials.
Do not execute PR code or scan a tree with links or submodules that could
affect discovery.

If the managed worktree or helper is unavailable unattended, use
`agent_system_github` to read the workflow YAML and the complete tracked
path list at the exact PR head. For straightforward workflows with direct
discovery calls and unambiguous literal patterns, match the patterns to
those paths and derive each group from its immediate parent directory.
Verify which events and jobs consume the results, and use the same scoring
guidance below. Do not guess at dynamic patterns, reusable workflows, or
incomplete trees. If the selection cannot be resolved, leave labels alone,
report why, and continue the review without prompting.

From that trusted checkout run
`node skills/pr-labeler/scripts/labeler.js <command> <json-file>`.
Use temporary input files outside the PR tree.

- `inventory`: supply `root`, the absolute path to the verified review worktree.
- `preview`: supply `root`, `target` (`{repository, number, head}`), `choice`
  (below), and `repositoryLabels` (names only).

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

Set `choice.evidenceComplete: true` only once the exact-head inputs, diff, and workflow
applicability have been reviewed. Report incomplete evidence without applying
the preview. Use the same verified revision for inventory and preview.
`@tanaab/actions/test-discovery` supplies the catalog; use its `complete` flag,
workflow diagnostics, and unresolved inputs to identify gaps. The helper
does not authenticate PR evidence or supply risk judgment.

## Select and write

Use `agent_system_github` directly. Use the verified base repository and PR
number in every request. Read all pages of the repository label definitions
and the labels attached to the PR separately. Before writing, verify that
the selection is complete and targets this open PR and exact head. Inspect the
workflows each label change could trigger, including on intermediate writes;
verify permissions and credential isolation against the trusted base and
exact head. Do not write if authorization or trigger safety is unknown.

Apply the selection in this order:

1. Create missing definitions for chosen labels and for each applicable
   `<prefix>discovery-done` marker (one per prefix with a selected catalog
   group). Do not accept a readiness marker as a group choice. Compare names
   case-insensitively and reuse the live spelling. Use
   `POST /repos/{owner}/{repo}/labels` with `name` and `color`. Use the first
   valid catalog color for a group, otherwise `ededed`.

   For an existing selected test-group label, use the verified base revision
   to establish that the workflow owns that exact group and explicitly sets
   its color. If the valid six-digit color differs from GitHub's current
   color (ignoring case), use
   `PATCH /repos/{owner}/{repo}/labels/{encoded_label}` with only `color`.
   Do not use PR-head values, defaults, or inferred ownership to recolor an
   existing label. Leave it alone if the base has no explicit color, the
   evidence is incomplete, or applicable base workflows disagree. Never
   recolor readiness markers or unrelated labels; never rename or delete
   definitions.

2. When changing a previously finalized selection, remove an affected
   readiness marker before changing the groups it gates. Remove only
   explicitly retired group labels and stale markers whose ownership is
   verified from the trusted base, previous verified selection, or operator
   direction. A shared prefix alone is not ownership evidence. Use
   `DELETE /repos/{owner}/{repo}/issues/{number}/labels/{encoded_label}`
   with the URL-encoded live name. Leave unrelated labels alone and report
   retained labels that also select tests.
3. Add missing chosen labels with
   `POST /repos/{owner}/{repo}/issues/{number}/labels` and a one-element
   `labels` array. Do not replace the PR's full label set.
4. Confirm all intended additions and removals, then use the same additive
   request for each missing applicable done marker, one at a time. Do not
   add a marker for an empty selection or a label that matches no catalog
   group. If the finalized selection is unchanged, leave its PR labels and
   readiness marker in place, even if a repository color was corrected.

Before each write, recheck the open PR's exact head, current labels, and
repository definitions. Stop if discovery labels changed unexpectedly or a
required definition disappeared. If a definition was created concurrently,
reuse it as-is. After an uncertain response, read back the original effect;
do not replay a write you cannot confirm, especially a marker. If any
operation requires interactive approval, stop at that operation and report
it and any confirmed writes. Do not switch to shell commands or another
credential to finish.

GitHub cannot bind label writes atomically to a PR head. Avoid concurrent
pushes and label writers during apply. On detected drift, report confirmed
partial changes; do not restore markers automatically. Read back final
labels before checking workflow runs.

## Report cards

Return these two quoted Markdown cards in order, separately from any review
verdict. In the assessment card put strictness first. Use the recommendation
threshold from the assessment, not a threshold inferred from the final choices.

Write **Why** for a reader who has not opened the diff. Explain what limits
or broadens the scope, then explain what could break or why the risk is low.
Do not just summarize the patch or infer low risk from the number of files.
For example: “Only one Workspace test file changed. The change makes a
failure easier to understand without changing what passes or fails.”

> ## 🎚️ SELECTION ASSESSMENT
>
> - **Strictness:** `0.50` minimum relevance score
> - **PR:** PR link and exact head SHA
> - **Scope:** Shared · **Risk:** Moderate
> - **Why:** Both examples use the changed workflow. A mistake could stop either example from running, but it would not change the product.
> - **Override:** Workspace only, to verify independent selection.

> ## 🧪 TEST SELECTION
>
> | Test            | Label          |  Score | Selected   | Reason                                                                    |
> | --------------- | -------------- | -----: | ---------- | ------------------------------------------------------------------------- |
> | **Workspace**   | `ci:workspace` | `1.00` | ✅ **Yes** | Uses the changed workflow and is the example requested in the override.   |
> | **Setup Agent** | `ci:setup`     | `1.00` | ⬜ **No**  | Also uses the changed workflow, but the override requests Workspace only. |
>
> **Labels applied:** `ci:workspace`, then `ci:discovery-done`
>
> **GitHub Actions:** Link the verified run and report the observed job status.

Use one row per discovered test group, with the test name in bold and the
label and numeric score in backticks. In **Reason**, explain in plain language
how the change relates to what the test covers. If the test itself changed,
say so. If there is no demonstrated connection, say that no changed files
are covered by the test and no affected dependency was found, when the
evidence supports both. If a threshold or override drives the decision,
say so without misrepresenting coverage.
Omit the override field when none applies. If scoring was skipped or blocked,
say why and use a dash for unavailable scores rather than inventing them.
Always-on checks and readiness markers are not scored test groups.

For preview, use **Labels to apply**, note removals and missing definitions
when applicable, and omit the Actions result. Report proposed color corrections
in preview and confirmed color corrections in live results, separately from
PR label changes. Distinguish observed jobs from unverified or pending results.
If no PR labels changed, say so.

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
