# Testing a workspace change

Run the [development checks](../../README.md#development) first. Keep
`<stem>.spec.js` beside the module and `<stem>.component.spec.js` beside the
entry point. Reserve `test/` for shared fixtures and checks that span capabilities.

Use [Leia](../../examples/AGENTS.md) for one operator goal per example, such as
[registration](../../examples/workspace/README.md)
or [cold install](../../examples/setup/README.md). Only run installation on a
disposable host with isolated accounts and disabled scheduling.

On each push to a PR with `ci:discovery-done`, discovery reruns the selected groups.
To run both examples without discovery, open **Actions → Example Tests**.
Choose **Run workflow** and select the trusted branch you reviewed. The setup
example uses the test account. Verify that the run’s commit matches the intended
revision and both examples passed.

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
