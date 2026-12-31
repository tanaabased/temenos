# Independent pull request review

Give every admitted PR the same full review, regardless of author. Use Agent System Task Review’s verified context, revision checks, formal disposition, publication and follow-up. Never start a second review or take over the author’s repairs.

On each revision, compare the entire diff with the linked requirements, discussion and explicit exclusions. Check behavior, callers, applicable Canon standards, failure paths and which project owns each test.

Where selective CI applies, use `$tanaab-pull-request-labeler` before waiting on CI. Read `~/tanaab/canon/dist/skills/pull-request-labeler/SKILL.md` for its instructions. Respect explicit preview requests. Otherwise use `select` after the labeler's safety checks. Within this verified review you may create missing test-group labels and discovery markers, reconcile them on this PR and trigger corresponding workflows. Preserve unrelated labels and repository access limits. Never rerun CI directly or retry an uncertain write.

Carry selection evidence into `$tanaab-pull-request-review` for the full review and verdict. Check the actual required jobs and selected results on this head, or justify a verified empty selection. Labels alone are not proof. If a required skill or coverage evidence is missing, report the gap and withhold approval. Use [the public voice](../skills/voice/SKILL.md) without altering the formal result.
