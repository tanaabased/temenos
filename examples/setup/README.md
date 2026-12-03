# Setup

## What this example does

Install the checked-out TEMENOS workspace once on a fresh runner using the
default OpenClaw configuration and state paths.
Resolve its required environment from 1Password and verify the GitHub identity
binding, agent configuration, Canon skills, and disabled cron.

## What it doesn't do

No repeat installation, model turns, or calls to the embeddings API.

## Setup

```bash
# should keep automatic cron execution disabled during setup
set -euo pipefail
test -z "${OPENCLAW_PROFILE:-}${OPENCLAW_STATE_DIR:-}${OPENCLAW_CONFIG_PATH:-}"
test -f "$HOME/.openclaw/openclaw.json"
openclaw config get cron.enabled --json | jq -e '. == false'

# should validate and store the 1PASSWORD service account credential
set -eu
cd "$GITHUB_WORKSPACE"
test ! -e .agent-system/agent.local.yaml
test -n "${OP_SERVICE_ACCOUNT_TOKEN:-}" || {
  printf 'OP_SERVICE_ACCOUNT_TOKEN is missing; check the TEMENOSKEY Actions secret.\n' >&2
  exit 1
}
openclaw agent-system credentials set op --from-env

# should start the default OPENCLAW gateway
set -eu
unset OP_SERVICE_ACCOUNT_TOKEN
deadline=$((SECONDS + 90))
until openclaw gateway call agents.list --json --timeout 3000 >/dev/null 2>&1; do
  if ! kill -0 "$TEMENOS_GATEWAY_PID" 2>/dev/null || (( SECONDS >= deadline )); then
    printf 'The default OpenClaw Gateway exited or did not become ready.\n' >&2
    exit 1
  fi
  sleep 1
done
touch "$TMPDIR/gateway-ready"

# should validate the checked-in agent manifest
set -eu
cd "$GITHUB_WORKSPACE"
unset OP_SERVICE_ACCOUNT_TOKEN
openclaw agent-system validate
```

## Testing

```bash
# should complete one cold install using the stored credential
set -eu
cd "$GITHUB_WORKSPACE"
test ! -e .agent-system/agent.local.yaml
unset OP_SERVICE_ACCOUNT_TOKEN
umask 077
test -f "$TMPDIR/gateway-ready" || {
  printf 'Cold install blocked: the Gateway readiness check did not pass.\n' >&2
  exit 1
}
openclaw agent-system install --yes --json > "$TMPDIR/install.json"
jq -e '
  .agentId == "temenos" and .blocked == null and
  ((.unattempted // []) | length == 0)
' "$TMPDIR/install.json"

# should bind the verified GITHUB identity
jq -e '
  any(.outcomes[]; .component == "github" and
    (.code == "set-openclaw-github-profile" or .code == "openclaw-github-binding-unchanged"))
' "$TMPDIR/install.json"

# should report every expected setup step
jq -e '
  ([.outcomes[] | select(.component == "setup") | .stepId] | unique) ==
    ["brew-dependencies", "canon-checkout", "canon-plugin", "openclaw-config", "workspace-memory"]
' "$TMPDIR/install.json"

# should create the workspace memory files
set -eu
cd "$GITHUB_WORKSPACE"
test -d memory
test -f MEMORY.md

# should leave a valid OPENCLAW configuration
set -euo pipefail
openclaw config validate --json | jq -e '.valid == true'

# should configure TEMENOS's identity, model, tool profile, and recall
set -euo pipefail
openclaw config get agents.entries.temenos --json | jq -e '
  .name == "TEMENOS" and .model.primary == "openai/gpt-6.2-sol" and
  .tools.profile == "coding" and .memory.search.rememberAcrossConversations
'

# should expose CANON skills through the loaded plugin
set -euo pipefail
openclaw plugins inspect tanaab --runtime --json | jq -e '
  .plugin.id == "tanaab" and .plugin.enabled and
  (.install.acceptedSurface.skills | length) > 0
'

# should keep cron disabled after installation
set -euo pipefail
openclaw config get cron.enabled --json | jq -e '. == false'

# should preserve the clean checkout
set -eu
cd "$GITHUB_WORKSPACE"
status=$(git status --short --untracked-files=all)
test -z "$status"
```
