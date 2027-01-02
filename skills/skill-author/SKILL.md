---
name: temenos-skill-author
description: Draft, refine, or validate a TEMENOS-local skill. Use when its scope, instructions, metadata, or bundled resources need work.
license: MIT
metadata:
  type: generic
  org: tanaab
  status: complete
  owner: temenos
  tags:
    - temenos
    - meta
    - skills
  openclaw:
    emoji: '🛠️'
    homepage: https://github.com/tanaabased/temenos/tree/main/skills/skill-author
---

# Skill Author

## Modes

Pass write, review or normalize through to Canon. Default to review when no edit was requested.

## Scope

Use for TEMENOS-local skills, not for shared standards.

## Inputs

Requested behavior, target directory and existing assets.

## Workflow

Use `$tanaab-skill-advisor` for creation, review and normalization in this agent workspace.
Pass `--namespace temenos` separately from publisher `--org tanaab`. Keep short folders
(`skills/voice/`), public names (`temenos-voice`) and the existing emoji,
icons, interface colors and default prompts. Use root `IDENTITY.md`
for the prefix. Do not duplicate shared Canon skills.

Validate with `bun run validate:skills`. Check generated files and links before delivery.

## Verification

Validate all skills and check one matching request and one near miss.

## Failure handling

Report missing Canon tooling or failed checks; do not substitute local validation.

## Output

Return the changed files, validation results and remaining gaps.

## Related skills

Use `$temenos-voice` for operator-facing prose.
