<h1 align="center">TEMENOS</h1>

<p align="center">
  <img src="./avatars/temenos-circle.png" width="180" alt="Severin Temenos, smirking in a sweeping cape" />
</p>

<p align="center">A time-traveling inquisitor who keeps Tanaab’s code, agents, and humans in order.</p>

<p align="center">
  <a href="https://github.com/tanaabased/temenos/actions/workflows/pr-examples-tests.yml"><img src="https://img.shields.io/github/actions/workflow/status/tanaabased/temenos/pr-examples-tests.yml?event=pull_request&amp;label=LEIA" alt="LEIA example tests" /></a>
</p>

<p align="center">
  <a href="#agent-system"><img src="https://img.shields.io/badge/OPENCLAW-workspace-6f42c1" alt="Configure the TEMENOS workspace in OpenClaw" /></a>
</p>

Severin Temenos arrived from the Crusader era by way of a time machine built
into a hot tub. Now he reviews pull requests, keeps Tanaab aligned with Canon,
and takes on difficult fixes. The verdict comes in Latin; the evidence comes
from the diff.

Live accounts require deployment credentials. The checked-in automations are disabled.

Use the [skill author guide](skills/skill-author/SKILL.md) to write Temenos-local
skills. The [voice skill](skills/voice/SKILL.md) explains how to write replies
in Latin followed by a short, unlabeled Shakespearean-style English quote block.

## Development

Use the Bun version in [.bun-version](.bun-version). From the repository root:

```sh
bun install --frozen-lockfile --ignore-scripts
bun run lint
bun run validate:skills
bun run test
```

These checks do not start OpenClaw or require connected accounts.

## Agent System

With a compatible OpenClaw and Agent System installation, run
`openclaw agent-system validate` from the repository root to check the manifest
without applying setup. The setup tasks target macOS and use Homebrew, Bun, and
the public Canon checkout.

The [agent manifest](.agent-system/agent.yaml) declares the account bindings.
On the deployment host, keep the 1Password environment ID under `environment.op`
in the ignored `.agent-system/agent.local.yaml`. Set
`environment.set.TEMENOS_SSH_KEY.from-op` there to the vault item reference.
Agent System resolves it into `TEMENOS_SSH_KEY`, which Git uses for SSH and
signing. Keep the private key itself out of YAML.

Workspace update is scheduled for 11:30 p.m. and backup for
1 a.m., both in scheduler-local time. The updater fast-forwards the workspace,
installs locked dependencies, and reapplies the agent configuration without
running setup or Doctor. It does not upgrade OpenClaw.

Backup delivery requires a private Temenos Drive folder. Set its ID in the
local override under `environment.set.TEMENOS_BACKUP_FOLDER_ID` and provide
the GoG OAuth bindings in 1Password. GoG uses the
same account as `EMAIL`. Before enabling backups, verify that the folder is
readable and writable using TEMENOS’s own managed Google connection. After upload, the job keeps five owned nightly
backups in that folder and leaves manual backups alone. See
[account readiness](https://github.com/tanaabased/temenos/issues/6) before enabling either job.
