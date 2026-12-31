# Testing a workspace change

Run the [development checks](../../README.md#development) first. Add failure modes to
the owning capability’s `test/` directory. Use [Leia](../../examples/AGENTS.md) for
one operator goal per example: [registration](../../examples/workspace/README.md)
or [cold install](../../examples/setup/README.md). Only run installation on a
disposable host with isolated accounts and disabled scheduling.

To check recall, install TEMENOS alone, then repeat with another fixture agent.
In one private conversation save a unique, non-sensitive marker. In a new private
conversation ask for the marker without supplying it. Confirm TEMENOS recalls it
and the other agent cannot. Check explicit agent settings and unrelated keys
before and after setup; a second pass should make no changes. Do not copy real memory.

For voice changes, compare a fresh reply without a skill lookup, a resumed chat
and an offline GitHub draft using the [same finding](../../skills/voice/SKILL.md).
Only the draft should have Latin followed by quoted English. Never post the fixture.
