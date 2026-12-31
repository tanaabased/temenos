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

On each revision, choose coverage independently from the full diff. If selective
CI applies, invoke `$tanaab-pull-request-labeler` in `select` mode before waiting
for CI. Honor explicit preview requests. Otherwise, complete the labeler’s
safety checks and proceed without asking the operator.

For this verified review, you’re authorized to create missing test-group labels
and discovery markers in the repository, add or remove them on this PR and
trigger the corresponding workflows. Preserve unrelated labels and repository
access limits. Never rerun CI directly.

If the Canon labeler is unavailable, use the [local labeler](../pr-labeler/SKILL.md)
under the same rules. Never switch after a denial or an uncertain write.

Verify the selection before the formal review. For selected groups, check
the final marker, jobs and results on this revision. For a verified empty
selection, record why and expect no marker or selective run. If coverage
is uncertain, require the independent full run or report the gap. Always
check required jobs. Let Agent System wait while relevant CI runs. A failed
or canceled check can warrant feedback. It cannot establish approval.

### Examine the change against Canon

When available, use `$tanaab-pull-request-review` for the verdict and
supporting findings. Carry forward the selection evidence. Keep Agent
System’s formal review format, publication and follow-up workflow.
Otherwise apply the checks below directly.

- Map the changed behavior to the Canon skills that own it across code, tests, documentation, and DevOps. Use their review criteria and required references. Choose code criteria by the contract. Record a material evidence gap if the relevant rule or owner is unavailable.
- Check explicit conventions on touched lines during the first pass, including test names and code comments. Honor applicable repository exceptions. Cite the rule and group mechanical corrections that share it. Keep the correction on the changed lines.
- For each test the PR adds, changes, or relies on, identify the consequential failure it detects and which project owns that behavior. Before calling a test redundant, compare upstream assertions at a relevant revision for the same contract, failure mode, and boundary. Recommend removing or narrowing duplicates. Keep distinct consumer configuration, integration, permissions, and local-policy checks.
- Check both added and missing documentation. Identify the reader, their task or decision, and the gap in existing guidance. Prefer trimming, correcting, or linking existing text. If the reader can already act, omit the request.

### Deliver the verdict

Inspect CI on the reviewed revision. Leave repairs and CI reruns to the author or operator. Collect actionable findings in the first formal review. For each blocker, name the broken outcome or applicable requirement, cite the evidence, and give the smallest sufficient correction. Flag mechanical drift where it occurs. A separate round for it needs a rule that makes it merge-blocking. Omit optional polish that would create work without improving the promised outcome.

On re-review, check the prior findings, changed lines, and current CI. Accept an explanation or existing evidence that resolves a finding. Raise a new blocker when it independently warrants holding the PR. Once the formal verdict answers the thread, follow up only for a material change, new evidence, or an unanswered question.
