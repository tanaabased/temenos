# Setup

## What this example does

Install the checked-out TEMENOS workspace once in an isolated OpenClaw profile.
Resolve its required environment from 1Password and verify the GitHub identity
binding, agent configuration, Canon skills, and disabled cron.

## What it doesn't do

No repeat installation, model turns, or calls to the embeddings API.

## Testing

```bash
# should install the unmodified workspace with its stored 1Password credential
set -euo pipefail
cd "$GITHUB_WORKSPACE"
umask 077
test ! -e .agent-system/agent.local.yaml
test -n "${OP_SERVICE_ACCOUNT_TOKEN:-}"
openclaw agent-system credentials set op --from-env
unset OP_SERVICE_ACCOUNT_TOKEN
openclaw config set cron.enabled false --strict-json
openclaw-gateway start
openclaw agent-system validate
openclaw agent-system install --yes --json > "$TMPDIR/install.json"
jq -e '
  .agentId == "temenos" and .blocked == null and
  any(.outcomes[]; .component == "github" and
    (.code == "set-openclaw-github-profile" or .code == "openclaw-github-binding-unchanged")) and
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
