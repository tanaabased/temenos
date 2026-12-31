# Contributing to TEMENOS

Start with the [workspace rules](AGENTS.md) and [development checks](README.md#development).
Install with Bun and the frozen lockfile. Keep changes to setup, backup or update logic and their tests together. Preserve the task launchers used by Agent System.
Use [Canon](https://github.com/tanaabased/canon/tree/v1.1.0) for common standards;
keep only agent-specific differences here.

Run [isolated checks](docs/contributing/testing.md) for changed behavior. In the PR, link the issue, explain the user-visible outcome and list results and any gaps. Never include credentials, private memory or raw account output.
