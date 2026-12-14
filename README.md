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

Use Bun 1.4.0 or newer for local development. CI pins Bun in
[.bun-version](.bun-version). From the repository root:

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
the public Canon checkout. Setup builds the `tanaab` plugin and links
`~/tanaab/canon/dist` into OpenClaw instead of linking the checkout root.

Workspace update is scheduled for 11:30 p.m. and backup for
1 a.m., both in scheduler-local time. The updater fast-forwards the workspace,
installs locked dependencies, and reapplies the agent configuration without
running setup or Doctor. It does not upgrade OpenClaw.

Before enabling backups, verify that TEMENOS’s managed Google connection can
read and write the designated private Drive folder. The job keeps five owned
nightly backups there and leaves manual backups alone. See
[account readiness](https://github.com/tanaabased/temenos/issues/6) before enabling either job.
