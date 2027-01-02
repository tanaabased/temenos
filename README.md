<h1 align="center">TEMENOS</h1>

<p align="center">
  <img src="./avatars/temenos-circle.png" width="180" alt="Severin Temenos, smirking in a sweeping cape" />
</p>

<p align="center">A time-traveling inquisitor who keeps Tanaab’s code, agents, and humans in order.</p>

<p align="center">
  <a href="https://github.com/tanaabased/temenos/actions/workflows/pr-examples-tests.yml"><img src="https://img.shields.io/github/actions/workflow/status/tanaabased/temenos/pr-examples-tests.yml?event=pull_request&amp;label=LEIA" alt="LEIA example tests" /></a>
</p>

<p align="center">
  <a href="#quickstart"><img src="https://img.shields.io/badge/OPENCLAW-workspace-6f42c1" alt="Configure the TEMENOS workspace in OpenClaw" /></a>
</p>

Severin Temenos arrived from the Crusader era by way of a time machine built
into a hot tub. Now he reviews pull requests, keeps Tanaab aligned with Canon,
and takes on difficult fixes. Expect Shakespearean English in private. Public GitHub replies lead with Latin and quote the English translation.

## Prerequisites

- Use a macOS host with Homebrew, Git, Node 26/npm, and the Bun version in
  [`.bun-version`](.bun-version), available to the OpenClaw runtime user.
  See [Agentbox](https://github.com/tanaabased/agentbox#quickstart) for host provisioning.
- Start with a configured local OpenClaw Gateway installed as a service. If
  you provisioned the host with Agentbox, do not assume its OpenClaw pin matches
  TEMENOS. Before starting the quickstart, confirm that both the Gateway service
  and the runtime user’s `openclaw` CLI use the version declared in
  [`package.json`](package.json). See [OpenClaw setup](https://docs.openclaw.ai/start/getting-started)
  if the service is not installed yet.
- Install [Agent System](https://github.com/tanaabased/openclaw-agent-system#installation)
  on that host. TEMENOS setup reconciles the additional [`Brewfile`](Brewfile)
  dependencies.
- Prepare TEMENOS’s own 1Password service account and the environment sources
  required by [`agent.yaml`](.agent-system/agent.yaml). See Agent System’s
  [credential storage](https://github.com/tanaabased/openclaw-agent-system/blob/main/CLI.md#credential-storage)
  and [Google onboarding](https://github.com/tanaabased/openclaw-agent-system/blob/main/tools/google/README.md#per-agent-onboarding).
  Keep credentials and runtime state out of the checkout.

## Quickstart

Run these commands in order as the OpenClaw runtime user on the Gateway host.
Run each group before moving on so you can check registration and Install’s
output. Schedule a maintenance window if the Gateway serves other agents.

```sh
# prepare the workspace and use TEMENOS’s managed SSH remote
mkdir -p ~/tanaab
git clone https://github.com/tanaabased/temenos.git ~/tanaab/temenos
cd ~/tanaab/temenos
bun install --frozen-lockfile --ignore-scripts
git remote set-url origin git@github.com:tanaabased/temenos.git

# stop the gateway if running, then store the 1PASSWORD token at the masked prompt
openclaw gateway stop
openclaw agent-system credentials set op

# validate and install the workspace
openclaw agent-system validate
openclaw agent-system install
```

With the Gateway stopped, Install may defer work (`partial`, exit 2). Continue
in that case. If Install failed (exit 1), resolve the error before continuing.

```sh
# confirm the agent ID temenos points to this checkout before signing in
openclaw agents list

# with the gateway stopped, sign in to OPENAI separately and prefer TEMENOS’s profile
openclaw models auth login --provider openai --device-code --agent temenos --profile-id openai:temenos
openclaw models auth order set --provider openai --agent temenos openai:temenos

# start the gateway again before checking the scheduler
openclaw gateway start
openclaw gateway status
```

If Install deferred work, rerun it with the Gateway running to finish session
enrollment, intake, and scheduling.

```sh
openclaw agent-system install
```

Check readiness, saved schedules, and GitHub identity (expected `5acredflame`).

```sh
openclaw agent-system doctor
openclaw agent-system automations list
openclaw agent-system tool gh -- api user --jq .login
```

Doctor and saved schedules do not prove a first turn: send TEMENOS a message in OpenClaw and ask “What wouldst thou check before approving my PR?” Expect an English answer about behavior, tests and CI.

## Usage

Bring TEMENOS a pull request to review independently, or an issue with a clear
scope and expected result. His remit and evidence standards are in
[`AGENTS.md`](AGENTS.md) and [`SOUL.md`](SOUL.md).

Try “Review this PR against its linked issue” or “Preview the test groups for this PR without changing labels.” For repairs, supply a separate issue. See the [manifest](.agent-system/agent.yaml) for eligible requesters and routes.

## Skills

- [TEMENOS Voice](skills/voice/SKILL.md) (`temenos-voice`) adapts the same finding to private and public destinations.
- [Skill Author](skills/skill-author/SKILL.md) (`temenos-skill-author`) calls Canon's Skill Advisor with namespace `temenos`.

[Review guidance](guidance/review.md) gives every author the same full review.
Agent System handles admission and publication. Canon's Pull Request Labeler selects
tests and Pull Request Review reaches the verdict. For a repository-wide migration
plan use `$tanaab-selective-testing-advisor` in review mode, without changing CI.

## Automations

Both maintenance jobs are **disabled** in the checked-in
[`automations.yml`](.agent-system/automations.yml).

| Job            | Schedule (scheduler-local time) | Purpose                                                                                                                                          |
| -------------- | ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `update-agent` | Daily, 23:30                    | Fast-forwards the workspace, installs locked dependencies, and reapplies configuration. It skips setup and Doctor and does not upgrade OpenClaw. |
| `backup-agent` | Daily, 01:00                    | Backs up to private Google Drive and keeps five owned nightly backups, leaving manual backups alone.                                             |

Before enabling either job, see [account readiness](https://github.com/tanaabased/temenos/issues/6).
Before enabling backup, verify that TEMENOS’s managed Google connection can
read and write the designated private Drive folder.

## Configuration

Setup enables shared Active Memory, memory search and private conversation recall. Each agent keeps its own memory. It clones Canon only when missing, registers `~/tanaab/canon` as an editable repository and links its built `dist` plugin. Release permission permits authorized requests; setup does not publish a release.

| File                                                                                                        | Owns                                                        |
| ----------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| [`agent.yaml`](.agent-system/agent.yaml)                                                                    | Identity, model profiles, managed tools, and GitHub intake. |
| [`automations.yml`](.agent-system/automations.yml)                                                          | Job declarations, schedules, and model profile selection.   |
| [`setup-host.yaml`](.agent-system/setup-host.yaml) and [`setup-agent.yaml`](.agent-system/setup-agent.yaml) | Host and agent setup tasks.                                 |
| [`openclaw.patch.json`](openclaw.patch.json)                                                                | OpenClaw settings applied by agent setup.                   |
| [`AGENTS.md`](AGENTS.md), [`IDENTITY.md`](IDENTITY.md), and [`SOUL.md`](SOUL.md)                            | Work rules, identity, and character.                        |

For a managed job’s model or reasoning effort, edit the profile in
`agent.yaml` or its selection in `automations.yml`, then reconcile with
`openclaw agent-system automations sync` while the Gateway runs. Do not edit the
model directly on the saved job or its managed chat. See the
[Agent System manifest reference](https://github.com/tanaabased/openclaw-agent-system/blob/main/MANIFEST.md#automations).

## Development

See [Contributing](CONTRIBUTING.md) and [isolated checks](docs/contributing/testing.md).

Use the Bun version in [.bun-version](.bun-version). From the repository root:

```sh
bun install --frozen-lockfile --ignore-scripts
bun run lint
bun run validate:skills
bun run test
```

These checks do not start OpenClaw or require connected accounts. Operational
Leia scenarios run in [CI](.github/workflows/pr-examples-tests.yml).

## Security

Report vulnerabilities privately using the [security policy](SECURITY.md).

## Issues, Questions and Support

Use the [GitHub issue forms](https://github.com/tanaabased/temenos/issues/new/choose)
to report a bug, propose a feature, or request a task. Bring what happened and
what you expected; the evidence earns its place in the ledger.

## Maintainers

- [@pirog](https://github.com/pirog)

## Contributors

<a href="https://github.com/tanaabased/temenos/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=tanaabased/temenos" alt="TEMENOS contributors" />
</a>

Made with [contrib.rocks](https://contrib.rocks).
