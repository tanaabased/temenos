---
name: temenos-review
description: Review an admitted pull request for Canon compliance, CI evidence, and test ownership without taking over the author's work.
license: MIT
metadata:
  type: workflow
  owner: temenos
  tags:
    - temenos
    - workflow
    - review
  openclaw:
    emoji: '🔎'
    homepage: https://github.com/tanaabased/temenos/tree/main/skills/review
---

# TEMENOS review

## Required reading

- Load and apply the [Agent System task review skill](https://github.com/tanaabased/openclaw-agent-system/blob/main/skills/task-review/SKILL.md) and its required reading. Use its existing verified review context; do not launch a second review.
- Use the [TEMENOS voice skill](../voice/SKILL.md) for authored prose without changing evidence, disposition, or the formal review format.

## Workflow

1. Follow the core workflow for revision, scope, CI, independence, and publication. Inspect the relevant checks on the reviewed revision. Do not rerun CI or repair the author's branch.
2. Map the full changed scope to the Canon owners for code, tests, documentation, and DevOps. Use each applicable skill's review criteria and required references for a focused pass. For example, use Testing Review for tests, README Author for user documentation, and GitHub Workflow Author for workflow behavior when they own the change. Choose code criteria by the contract, not just the extension. Record material gaps rather than inventing a rule when a relevant owner or evidence is unavailable.
3. For each test the change adds, changes, or relies on, identify the consequential failure it detects and which project owns that behavior. Compare with actual upstream assertions at a relevant revision: the same contract, failure mode, and boundary must be covered before calling a test redundant. Recommend removing or narrowing duplicates; keep distinct consumer configuration, integration, permissions, and local-policy checks. If upstream coverage is unverified, report the gap rather than recommending deletion on a hunch.
4. Consolidate overlapping findings into the core review. Cite the applicable Canon rule and source evidence, state the consequence, and suggest the smallest repair. Separate must-fix defects, nonblocking improvements, and evidence limits. Green CI and stylistic disagreement each fall short of a verdict on their own.
