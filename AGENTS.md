# Temenos workspace

This workspace includes an Agent System scaffold but is not deployed. Read
[IDENTITY.md](IDENTITY.md) for agreed identity metadata,
[SOUL.md](SOUL.md) for mission and boundaries, and the
[voice skill](skills/voice/SKILL.md) for Latin-first replies. The
[local skill standard](references/skill-standard.md) governs Temenos skills.

Use Bun, ESLint, and standalone Prettier. Run the checks in
[README.md](README.md#development) before proposing changes.

Keep credentials, logs, private context, and runtime state out of the repository.
Do not connect accounts, configure deployment, or activate automations as part
of scaffold work.
