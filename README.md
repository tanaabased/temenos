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
and takes on difficult fixes. The verdict comes in Latin; the evidence comes
from the diff.

## Prerequisites

- Use a macOS host with Homebrew, Git, Node/npm, and the Bun version in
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

Run these commands as the OpenClaw runtime user, on the Gateway host. Keep
Agent System commands in the TEMENOS checkout so they discover its manifest.

### 1. Bootstrap and register TEMENOS

Schedule a maintenance window if the Gateway serves other agents. Stop it
through its service owner before the account commands below and leave it stopped
through model sign-in and profile ordering.

```sh
mkdir -p ~/tanaab
git clone https://github.com/tanaabased/temenos.git ~/tanaab/temenos
cd ~/tanaab/temenos
bun install --frozen-lockfile --ignore-scripts

# Use TEMENOS’s managed SSH identity for later repository work.
git remote set-url origin git@github.com:tanaabased/temenos.git

# Store the 1Password service account token at the masked prompt.
openclaw agent-system credentials set op
openclaw agent-system validate
openclaw agent-system install

# Confirm that Install registered temenos with this workspace.
openclaw agents list
```

On a fresh host, Install registers `temenos`. If the agent is absent from
`openclaw agents list` or points at another workspace, resolve the Install issue
before running commands that target `--agent temenos`.

### 2. Sign in to the model provider

Keep the Gateway stopped. The 1Password token lets Agent System load workspace
credentials; it does not sign TEMENOS in to its model provider. For the
manifest’s OpenAI models, use a TEMENOS-specific OpenClaw profile. The profile
order selects an account for this agent; it does not change its model.

```sh
openclaw models auth login --provider openai --device-code --agent temenos --profile-id openai:temenos
openclaw models auth order set --provider openai --agent temenos openai:temenos
```

### 3. Start the Gateway and check the first turn

Start the Gateway through its service owner. Scheduler reconciliation requires
the Gateway to be running. If Install reported `automation-sync-deferred`,
it did not verify or change saved jobs. Run only the scheduler sync; there is
no need to repeat setup for that warning.

```sh
openclaw agent-system automations sync
```

With the Gateway running, check the installed state and saved jobs:

```sh
openclaw agent-system doctor
openclaw agent-system automations list
openclaw agent-system tool gh -- api user --jq .login
```

The GitHub login should be `5acredflame`. Doctor checks installed readiness;
the automation list compares declared jobs with saved schedules. Neither proves
TEMENOS can answer. Open a chat with TEMENOS in OpenClaw, send a simple message,
and confirm that TEMENOS replies. No maintenance job needs to be enabled for
this check.

## Usage

Bring TEMENOS a pull request to review independently, or an issue with a clear
scope and expected result. His remit and evidence standards are in
[`AGENTS.md`](AGENTS.md) and [`SOUL.md`](SOUL.md).

When GitHub intake is active, an eligible assignment to `@5acredflame` from
`@5acredflame`, `@pirog`, or `@emoriwan` can enter Agent System on the
configured routes: `tanaabased/*`, `pirog/me`, and `lando/*`. The manifest names
`@pirog` and `@emoriwan` as issue-work reviewers. It separately lists who can
request independent PR review. See [`agent.yaml`](.agent-system/agent.yaml) for the
current eligibility and review settings.

## Skills

| Skill                                                  | Purpose                                                 |
| ------------------------------------------------------ | ------------------------------------------------------- |
| [`temenos-review`](skills/review/SKILL.md)             | Reviews PR behavior, CI, Canon, and test ownership.     |
| [`temenos-skill-author`](skills/skill-author/SKILL.md) | Drafts and validates TEMENOS-local skills.              |
| [`temenos-voice`](skills/voice/SKILL.md)               | Guides Latin-first replies and their English rendering. |

Agent setup also prepares the Canon checkout and installs and enables its
`tanaab` OpenClaw plugin. See the [Canon skills](https://github.com/tanaabased/canon#skills).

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

Use the Bun version in [.bun-version](.bun-version). From the repository root:

```sh
bun install --frozen-lockfile --ignore-scripts
bun run lint
bun run validate:skills
bun run test
```

These checks do not start OpenClaw or require connected accounts. Operational
Leia scenarios run in [CI](.github/workflows/pr-examples-tests.yml).
