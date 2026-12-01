# Setup

## What this example does

Install TEMENOS once in an isolated OpenClaw profile. Verify the agent
configuration, Canon skill availability, and disabled cron.

## What it doesn't do

No repeat installation, live credentials, or model turns. The
[backup example](../backup/README.md) covers recovery from synthetic state.

## Testing

```bash
# should install the checked-in manifest without credentials
set -euo pipefail
cd "$GITHUB_WORKSPACE"
openclaw config set cron.enabled false --strict-json
openclaw agent-system validate
openclaw agent-system install --yes --json > "$TMPDIR/install.json"
jq -e '
  .agentId == "temenos" and .blocked == null and
  ((.unattempted // []) | length == 0) and
  ([.outcomes[] | select(.component == "setup") | .stepId] | unique) ==
    ["brew-dependencies", "canon-checkout", "canon-plugin", "openclaw-config", "workspace-memory"]
' "$TMPDIR/install.json"
test -d memory
test -f MEMORY.md
openclaw config validate --json | jq -e '.valid == true'
openclaw config get agents.entries.temenos --json | jq -e '
  .name == "TEMENOS" and .model.primary == "openai/gpt-6.2-sol" and
  .tools.profile == "coding" and .memory.search.rememberAcrossConversations
'
openclaw plugins inspect tanaab --runtime --json | jq -e '
  .plugin.id == "tanaab" and .plugin.enabled and
  (.install.acceptedSurface.skills | length) > 0
'
openclaw config get cron.enabled --json | jq -e '. == false'
test -z "$(git status --short --untracked-files=all)"
```
