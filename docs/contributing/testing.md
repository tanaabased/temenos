# Testing a workspace change

Run the [development checks](../../README.md#development) first. Add failure modes to
the owning capability’s `test/` directory. Use [Leia](../../examples/AGENTS.md) for
one operator goal per example: [registration](../../examples/workspace/README.md)
or [cold install](../../examples/setup/README.md). Only run installation on a
disposable host with isolated accounts and disabled scheduling.

On pushes, discovery runs only the groups selected by the current labels. For a
full fallback select both `ci:setup` and `ci:workspace` before adding
`ci:discovery-done`. Verify the actual jobs on the new commit.

To check recall, install TEMENOS alone, then repeat with another fixture agent.
In one private conversation save a unique, non-sensitive marker. In a new private
conversation ask for the marker without supplying it. Confirm TEMENOS recalls it
and the other agent cannot. Check explicit agent settings and unrelated keys
before and after setup; a second pass should make no changes. Include a loaded
plugin with `plugins.entries.active-memory.config.enabled` set to `false`.
Confirm setup turns this switch on without replacing other plugin options.
Record the pass or failure for each private conversation and agent, not the marker. Do not copy real memory.

For voice changes, compare a fresh reply without a skill lookup, a resumed chat
and an offline GitHub draft using the [same finding](../../skills/voice/SKILL.md).
Only the draft should have Latin followed by quoted English. Never post the fixture.
