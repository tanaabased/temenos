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
- Compare the current suite with a few representative changes, including a
  narrow change and a change to shared code. Estimate the selected work and
  duplicate setup compared with a full run. A small fraction of expensive work
  on a narrow PR is a goal, not a label-count quota or a reason to miss coverage.

## Scope the slow examples

- Start with a user-visible capability and independently verifiable outcome,
  not a runner, file count, or internal helper. Find assertions bolted onto a
  long scenario merely to reuse its setup. Split where each new scenario can
  stand alone, own its fixtures and cleanup, and be selected for a different
  change. Keep a journey intact where the sequence itself is the contract.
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
- Group jobs or workflows by compatible runner, runtime, setup, and trust, not
  one workflow per label by default. Share setup when selected scenarios can
  run in isolation on the same runner; use a downstream matrix only for lanes
  with the same unconditional setup when parallelism earns the extra starts.
  Keep discovery visible to the catalog. Never let a label authorize secrets.

## Deliver and check the proposal

- Return a before/after coverage map: each existing suite or scenario, split
  assertions and their destinations where applicable, source paths, timing
  evidence, old/new job and trigger, expected labels, and required checks.
  Include concrete old/new paths for proposed moves and explain why the
  chosen layout beats retaining or splitting the old one.
- Draft workflow YAML outside `.github/workflows` in the target tree. Use
  explicit discovery calls with literal patterns; pin the hosted action to a
  verified ref independently of the local package resolution. Check catalog
  completeness, exact file matches for narrow and combined selections, no
  unintended matches, and which jobs consume the results. Check the design for
  group labels alone, the separate done marker, and later pushes; local matches
  do not prove GitHub delivery.
- Give migration, validation, and rollback steps, including who can verify
  required checks and what remains unknown. Keep existing checks until the
  replacement is proven; never substitute a skippable job for a required gate.
  Use only separately authorized hosted trials. If no meaningful split is
  justified, return the evidence and recommend keeping the current layout.
