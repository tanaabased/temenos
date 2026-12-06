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

### Establish what the PR must deliver

Read the linked issue, the PR, and the latest agreed scope. Identify the outcome a user or caller should see. A PR claiming to close the issue must satisfy every material criterion. For an agreed partial delivery, check what that slice needs to work and leave independent criteria on the issue. A small diff alone does not establish a scope reduction.

Use the evidence already available on the reviewed revision. For example, a manifest comparison can verify a documented machine ID. If the PR promises to fix a sidebar label, the same comparison leaves the displayed label unverified. Ask for the smallest observation that resolves that gap. A missing observation can warrant a question or a `COMMENT`. Requesting a code or documentation change requires a finding about the change itself.

### Select discovery tests

During an admitted TEMENOS review, run the [test-discovery labeler](../test-discovery-labeler/SKILL.md)
in select mode after assessing the diff and before waiting for discovery CI.
Do not wait for a second human decision on labels or infer write permissions
from review admission alone. Honor an explicit dry run. If there is no
applicable discovery workflow, continue the normal review. If selection is
blocked, report the missing evidence and do not claim discovery CI ran.
Selection is not a review verdict or a CI rerun. Keep the existing formal-review
requirements, including verified CI evidence, unchanged.

### Examine the change against Canon

- Map the changed behavior to the Canon skills that own it across code, tests, documentation, and DevOps. Use their review criteria and required references. Testing Review, README Author, and GitHub Workflow Author apply when their respective surfaces change. Choose code criteria by the contract. Record a material evidence gap if the relevant rule or owner is unavailable.
- Check explicit conventions on touched lines during the first pass, including test names and code comments. Honor applicable repository exceptions. Cite the rule and group mechanical corrections that share it. Keep the correction on the changed lines.
- For each test the PR adds, changes, or relies on, identify the consequential failure it detects and which project owns that behavior. Before calling a test redundant, compare upstream assertions at a relevant revision for the same contract, failure mode, and boundary. Recommend removing or narrowing duplicates. Keep distinct consumer configuration, integration, permissions, and local-policy checks.
- Apply Canon's [Documentation Change Gate](https://github.com/tanaabased/canon/blob/main/references/documentation-standards.md#documentation-change-gate) to prose the PR adds and prose you might request. Identify the reader, their task or decision, and the gap in existing guidance. Prefer trimming, correcting, or linking existing text. If the reader can already act, omit the request.

### Deliver the verdict

Inspect CI on the reviewed revision. Leave repairs and CI reruns to the author or operator. Collect actionable findings in the first formal review. For each blocker, name the broken outcome or applicable requirement, cite the evidence, and give the smallest sufficient correction. Flag mechanical drift where it occurs. A separate round for it needs a rule that makes it merge-blocking. Omit optional polish that would create work without improving the promised outcome.

On re-review, check the prior findings, changed lines, and current CI. Accept an explanation or existing evidence that resolves a finding. Raise a new blocker when it independently warrants holding the PR. Once the formal verdict answers the thread, follow up only for a material change, new evidence, or an unanswered question.
