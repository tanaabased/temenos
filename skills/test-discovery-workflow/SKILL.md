---
name: temenos-test-discovery-workflow
description: Draft pilot skill for auditing test coverage and drafting selective GitHub Actions workflows. Use explicitly to propose a migration without changing live CI.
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
    homepage: https://github.com/tanaabased/temenos/tree/main/skills/test-discovery-workflow
---

# Test discovery workflow (draft)

Use this pilot skill to turn a test inventory into a selective CI proposal. It
joins Canon's [Testing Review](https://github.com/tanaabased/canon/tree/main/skills/testing-review)
and [GitHub Workflow Author](https://github.com/tanaabased/canon/tree/main/skills/github-workflow-author).
Read their applicable guidance: they own test value and workflow design,
respectively. This skill owns the coverage handoff between them, not label writes
or activation.

1. Pin the audited revision. Find runnable tests and examples from commands, test
   roots, workflow YAML, and example guides. Classify the actual behavior boundary
   (unit, component, installed journey, or static validation), not the extension.
   For each suite, record triggers, runner/runtime, setup, credentials, elapsed
   setup and test time separately, and the check names. Compare like revisions.
   Mark missing timing, policies, and unrun surfaces explicitly.
2. Keep cheap suites bundled and always on. Name the small set of critical
   behaviors that baseline protects. Don't fragment a fast suite to gain
   theoretical selectivity. Group costly tests by user capability and partition
   workflows by runtime and trust: OpenClaw, Codex, and runtime-independent
   suites only where they exist. Use a matrix only when lanes can share the same
   unconditional preparation.
3. Draft YAML outside `.github/workflows`. Use literal discovery patterns and
   prefixes the catalog can read. Check the matched files and cross-workflow
   fanout; distinguish an empty selection from incomplete evidence. Plan for
   group labels alone, the separate done label, and a subsequent push. Keep
   label selection separate from authority to run credentialed code. Pin the
   hosted action to a verified ref containing Test Discovery, separate from
   the package install and its lockfile resolution.
4. Deliver the draft workflows, a before/after coverage map with a destination
   and trigger for every current suite, and a migration checklist. Identify
   current and proposed check names and who can verify which are required. Do not
   replace a required gate with a skippable selection or remove installed safety
   coverage before its replacement is proven. Document pilot and rollback proof.
   Don't activate workflows, mutate check rules, apply labels, or run hosted
   credentialed tests under this skill alone.

[Temenos pilot artifacts](references/temenos-pilot.md) show the handoff. Use the
pilot to decide whether to propose this skill or its checklist for Canon; do not
publish there as part of the audit.
