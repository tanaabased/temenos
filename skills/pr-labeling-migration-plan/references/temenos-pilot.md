# Temenos test-discovery pilot

These drafts are not active workflows. The existing PR checks remain the source
of evidence. The separate [#23 pilot](https://github.com/tanaabased/temenos/issues/23)
is the place to prove labeled-event behavior on a disposable PR.

## Baseline and cost

Inventory at `d97c388cd2167d72a73e382d4d8e13787808bbe4`. The [Lint](https://github.com/tanaabased/temenos/actions/runs/47687293191),
[Unit Tests](https://github.com/tanaabased/temenos/actions/runs/47687293267), and
[Example Tests](https://github.com/tanaabased/temenos/actions/runs/47687293179)
jobs all succeeded at PR head `63e2ec7cbf58b4e61428156f763b6d4728005369`;
the audited workflows, specs, examples, checked repository configuration, and
Bun lockfile are unchanged between those heads. This is one hosted sample,
not a distribution or a measure of local time. Use job/step timestamps,
not elapsed PR wait time:

- **Lint**: 10 s job; Bun setup 1 s, install 2 s, lint 2 s.
  Lint includes ESLint, Prettier, and compiling both Leia scenarios without
  running them.
- **Unit Tests**: 18 s job; Bun setup 5 s, install 2 s, skill validation
  under the timestamp resolution, Bun tests 1 s. Keep all 19 specs together:
  splitting by file would repeat setup for about one second of observed work.
- **Workspace**: 4m56s job; OpenClaw setup 3m40s; Bun setup, install and
  Homebrew refresh 28 s; Leia 28 s. Tests real workspace registration,
  identity import, valid configuration, and no tracked or unignored changes.
- **Setup**: 19m49s job; OpenClaw setup 3m59s; Bun setup, install and Homebrew
  refresh 22 s; Leia 14m54s. Tests installation in an isolated profile with
  1Password, GitHub identity, installed Canon skills, workspace memory,
  disabled cron and a clean checkout. The install cost is part of this Leia
  timing, not a second bootstrap measurement.

## Coverage map

**Always-run smoke baseline:** lint and compile the Leia inputs; keep full Bun
and skill validation bundled. These catch malformed executable examples,
broken skill links/metadata, changes to disabled automations and backup
boundaries, and regressions in setup, update, and label-selection decisions.
They do not replace the installed Workspace or cold Setup evidence.

- **`lint` (Lint):** every PR now and after the pilot; same job and command.
- **`unit-tests` (Unit Tests):** every PR now and after the pilot; same job
  and commands (`bun run validate:skills`, `bun run test`).
- **`workspace` (Example Tests):** every PR today and throughout the pilot.
  [Workspace draft](pr-select-openclaw-workspace.yml) adds
  `selected-workspace` on `ci-openclaw:workspace` and its done marker. No
  credentials, live account, or Gateway are needed by this scenario.
- **`setup` (Example Tests):** every PR today and throughout the pilot.
  [Setup draft](pr-select-openclaw-setup.yml) adds `selected-setup` on
  `ci-setup:setup` and its own done marker, with separate authorization for
  the exact credentialed run. If that authorization cannot be proven, the
  installed Setup gate stays as-is; no selected or skipped result replaces it.

Both drafts expose a non-required `discover` job. Group labels alone may
create an event/workflow record but must not queue either macOS suite. Adding
the matching `*:discovery-done` separately selects that prefix's matching
scenario; `synchronize` repeats the selection while the done marker remains.
An unrelated label never finalizes a selection. Keep existing check names,
app IDs and requirements in the first pilot; the observed job names above
are **not proof** of required-check settings. The active branch-rules response
listed no rules; the classic status-check protection endpoint returned 404
and did not establish whether protection exists.

Every Bun entry point below stays in `unit-tests` without labels. These are
file-level boundaries, not claims that every assertion in each file uses
the same verification layer:

| Bun entry point                                       | Coverage boundary                               |
| ----------------------------------------------------- | ----------------------------------------------- |
| `lib/setup/test/command.spec.js`                      | unit: command failure handling                  |
| `lib/update-agent/test/check-runtime.spec.js`         | unit: runtime evidence                          |
| `lib/update-agent/test/commands.spec.js`              | unit: update command selection                  |
| `lib/update-agent/test/format-update-report.spec.js`  | unit: update report                             |
| `lib/update-agent/test/read-lifecycle-result.spec.js` | unit: lifecycle result                          |
| `lib/update-agent/test/run.spec.js`                   | mixed: update orchestration                     |
| `lib/update-agent/test/storage.spec.js`               | component: filesystem and process               |
| `lib/update-agent/test/task.spec.js`                  | mixed: update task decisions and wiring         |
| `lib/update-agent/test/update-flow.spec.js`           | component: filesystem update and lifecycle      |
| `skills/pr-labeler/inventory.spec.js`                 | component: discovery against a fixture tree     |
| `skills/pr-labeler/label-changes.spec.js`             | unit: label selection and write plan            |
| `skills/skill-author/test/validate-skills.test.js`    | component: skill metadata and links             |
| `test/backup-nightly.spec.js`                         | component: backup behavior                      |
| `test/manifest-safety.test.js`                        | static: disabled jobs, task paths, backup scope |
| `test/openclaw-config.spec.js`                        | component: OpenClaw configuration               |
| `test/plugin-inspection.spec.js`                      | component: plugin inspection                    |
| `test/setup.spec.js`                                  | mixed: setup command and helper contracts       |
| `test/update-agent-automation.spec.js`                | mixed: scheduled update wiring                  |
| `test/workspace-memory.spec.js`                       | component: memory file setup                    |

The backup fixture is not an independent suite. The two example READMEs are
the only executable Leia journeys; other Markdown documentation is not a
suite. No runnable Codex lane or expensive runtime-independent suite was
found. Do not add an empty workflow for one. The original examples share
OpenClaw setup, but a single selective test matrix would mix the trust and
secret requirements, so the drafts keep the jobs separate.

## Migration checklist

- [ ] Verify effective rulesets and classic branch protection with a repository
      maintainer. Record exact required contexts and apps; keep the original
      workflow files, checks, and README badge during the pilot.
- [ ] Use the existing Bun dependency `github:tanaabased/actions#main` and
      frozen install from the repository root. The existing lockfile pins
      `75f7aac`, resolved to `75f7aac03e82dba25d3e0aecb935bc1cbda04652`
      on Actions (contains `test-discovery/action.yml`). The hosted reference is
      pinned independently in the drafts. GitHub resolution of its nested
      `$/setup-node` reference has not been proven here; verify in #23 before
      adopting that ref or choose a verified immutable alternative.
- [ ] Validate the two drafts as GitHub workflow YAML. In a temporary
      credential-free snapshot, stage both drafts under `.github/workflows`
      and run the PR labeler's inventory. Expect exactly the two prefixed groups
      above; confirm no matrix/reusable/dynamic discovery and a complete inventory.
      Exercise each prefix alone, both together, empty selection, and an unrelated
      label. Do not copy those files into this task's live workflows.
- [ ] Protect Setup before copying its draft anywhere live. Only trusted
      same-repository revisions qualify. Use an already protected GitHub
      environment with independent required reviewers, self-review and admin
      bypass disabled, and a least-privilege disposable secret only in that
      environment. Verify the exact event merge SHA, PR head, base, and all
      executable inputs (workflow, Leia, install/bootstrap, dependencies and
      action refs) before approval; a label, same-repo check, or previous approval
      is not trust. If protection cannot be enforced for the PR event, do not
      enable the draft. Keep the original cold-install proof. Never reuse the
      existing repository secret for the draft.
- [ ] In the authorized #23 pilot, provision only the approved labels and use
      the configured external writer. Observe group labels without a launched
      suite, then the done marker launching only the intended suite, then a push
      repeating the selected suite. Correlate run links, exact PR head and tested
      merge SHA, labels, job status, and retained safety assertions. Independently
      confirm that the unrelated lane and merge gates are unchanged. A skipped
      credentialed job is not install evidence.
- [ ] Review results and runner timings before proposing any required-check
      migration. Retain an unconditional gate for required coverage; do not make
      a selectable job the only proof. If the pilot regresses coverage, removes
      a check, or cannot safely run Setup, remove the pilot workflows/labels
      under separate authorization and keep the original checks. Decide whether
      the reusable coverage handoff belongs in Canon only after the pilot.
