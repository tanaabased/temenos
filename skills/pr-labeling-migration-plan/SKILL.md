---
name: temenos-pr-labeling-migration-plan
description: Audit repository tests and CI, then recommend how to reorganize tests, code, and workflows for PR Labeler and Test Discovery without changing live CI.
license: MIT
metadata:
  type: generic
  owner: temenos
  tags:
    - temenos
    - generic
    - testing
  openclaw:
    emoji: '🔍'
    homepage: https://github.com/tanaabased/temenos/tree/main/skills/pr-labeling-migration-plan
---

# PR Labeling Migration Plan

Given a repository and revision, recommend how to adopt PR Labeler and Test
Discovery. Audit the repo and draft a plan; do not move code or tests, apply
labels, change required checks, or activate CI. Use Canon's
[Testing Review](https://github.com/tanaabased/canon/tree/main/skills/testing-review)
for coverage and test value and
[GitHub Workflow Author](https://github.com/tanaabased/canon/tree/main/skills/github-workflow-author)
for workflow design. Use [capability examples](references/capability-examples.md)
to compare patterns, not to infer anything about the target.

## Find the expensive work

- Pin the revision. Trace workflow jobs and test commands to runnable tests and
  examples, the user behaviors they assert, and the code, fixtures, and shared
  setup that can affect them. Record where each runs now and the runner,
  runtime, trust boundary, and check names. Distinguish verified merge
  requirements from observed check names; make unknowns explicit.
- Prefer comparable recent CI step timings. Separate runner wait, bootstrap,
  and execution; for a long scenario, separate setup from behavior steps when
  the logs permit. If timings are missing, measure only when authorized and
  safe; otherwise mark costs unknown and specify what to measure. Keep the
  entire fast suite always on if it is cheap enough. Retain an unconditional
  risk-based smoke baseline and all existing required coverage.
- Compare current and proposed layouts for a docs-only PR, a narrow capability
  change, a shared-code change, and a full run. Report coverage, wall-clock
  time to feedback including queue and setup, and total runner-minutes
  including repeated setup. Distinguish measurements from estimates and state
  concurrency assumptions. Treat 10–15 minutes to feedback and 10–20% of the
  expensive suite for a narrow PR as rough targets, not shard sizes, runner
  counts, or caps on coverage. Add parallelism only when available concurrency
  and avoided delay justify repeated setup.

## Scope the slow examples

- Classify every runnable suite or scenario as always-on, label-selected, or
  trusted-only. For expensive checks, justify an every-PR trigger with a
  specific risk the fast baseline cannot cover; an existing trigger is not a
  justification. Keep required coverage until an approved replacement is
  proven. Tie selective checks to changes that can break the behavior they
  assert. If meaningful coverage needs privileged setup, use a trusted trigger
  or environment approval; a label may select work but must never grant access.
- For each slow test or scenario, list the behaviors it proves, the state each
  assertion needs, and the setup it pays for. Split when the behaviors can fail
  independently, can run with isolated fixtures and cleanup, and would be
  selected for different changes. Keep a journey intact where the sequence
  itself is the contract. If the harness cannot select part of a file, propose
  concrete new files and runner commands. Apply this to any test harness.
- Trace each capability from its entry point (for a CLI, start with a command
  or subcommand) to the code that implements it. If unrelated capabilities
  share a file, suggest the smallest test, fixture, or code move that makes
  the boundary legible. Keep genuinely shared plumbing shared and map changes
  to it to all affected capabilities. Do not propose a rewrite just to match
  the test directory tree.
- Co-locate independently runnable scenarios for the same capability under a
  stable, distinctive directory basename. Test Discovery derives the group
  from the file's **immediate parent**, not the filename or full path. Use
  capability names for directory basenames and behavior names for files where
  the harness permits. Check for basename collisions under one prefix and for
  intentional or accidental fanout across workflows. Use a prefix to
  distinguish independently triggered workflow families where needed.
- Make a workflow-step table: for each test group, show which install, build,
  service startup, fixture, credential, and cleanup steps it actually needs.
  Compare a shared workflow with targeted jobs against separate workflow files.
  Group tests primarily by the steps needed to prepare and run them. Keep
  small suites with the same steps together; different environment variables
  or credentials alone do not justify conditional bindings or separate files.
  Consider those boundaries when a large workflow needs a readable split or
  when different triggers, permissions, or trust policies require isolation.
  Share setup when scenarios can run in isolation on the same runner; use a
  downstream matrix only for lanes with the same unconditional setup when
  parallelism earns the extra starts. Keep discovery visible to the catalog.
  Never let a label authorize secrets.

## Deliver and check the proposal

- Return a before/after coverage map: each existing suite or scenario, split
  assertions and their destinations where applicable, source paths, timing
  evidence, old/new job and trigger, expected labels, and required checks.
  Include concrete old/new paths for proposed moves and explain why the
  chosen layout beats retaining or splitting the old one. State which tests
  split or stay intact, the proposed workflow file count, which steps no longer
  run, which setup repeats, and which coverage is preserved.
- Draft workflow YAML outside `.github/workflows` in the target tree. Use
  explicit discovery calls with literal patterns; pin the hosted action to a
  verified ref independently of the local package resolution. Check catalog
  completeness, exact file matches for narrow and combined selections, no
  unintended matches, and which jobs consume the results. Check the design for
  group labels alone, the separate done marker, and later pushes; local matches
  do not prove GitHub delivery.
- Check the proposed layout with [PR Labeler](../pr-labeler/SKILL.md) in
  read-only preview. For draft workflows, use an isolated snapshot with the
  proposed catalog and the same scoring rubric; identify the result as a local
  simulation, not a GitHub preview or run. For verified prose/changelog,
  narrow capability, shared code, and full-run cases, report both selected
  labels and jobs that run without labels. Ground each selection in a changed
  input and an assertion it could break. A prose-only change should not select
  or unconditionally trigger an expensive install it cannot affect. Inspect
  executable content and generated inputs before treating a change as docs-only.
  Report incomplete evidence separately from an empty selection.
- Give migration, validation, and rollback steps, including who can verify
  required checks and what remains unknown. Keep existing checks until the
  replacement is proven; never substitute a skippable job for a required gate.
  Use only separately authorized hosted trials. If no meaningful split is
  justified, return the evidence and recommend keeping the current layout.
