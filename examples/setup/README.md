# Setup

## What this example does

Install the checked-out TEMENOS workspace once in an isolated OpenClaw profile.
Resolve its required environment from 1Password and verify the GitHub identity
binding, agent configuration, Canon skills, and disabled cron.

## What it doesn't do

No repeat installation, model turns, or calls to the embeddings API.

## Setup

```bash
# should disable automatic cron execution in the isolated profile
set -euo pipefail
openclaw config set cron.enabled false --strict-json
openclaw config get cron.enabled --json | jq -e '. == false'

# should validate and store the 1PASSWORD service account credential
set -eu
cd "$GITHUB_WORKSPACE"
test ! -e .agent-system/agent.local.yaml
test -n "${OP_SERVICE_ACCOUNT_TOKEN:-}" || {
  printf 'OP_SERVICE_ACCOUNT_TOKEN is missing; check the TEMENOSKEY GITHUB ACTIONS secret.\n' >&2
  exit 1
}
openclaw agent-system credentials set op --from-env

# should start the isolated OPENCLAW gateway
set -eu
unset OP_SERVICE_ACCOUNT_TOKEN
openclaw-gateway start --debug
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
  printf 'cold install blocked: the gateway readiness check did not pass.\n' >&2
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
cd "$GITHUB_WORKSPACE"
expected_model=$(bun -e '
  const manifest = Bun.YAML.parse(await Bun.file(".agent-system/agent.yaml").text());
  console.log(manifest.models.default.model);
')
openclaw config get agents.entries.temenos --json | jq -e --arg model "$expected_model" '
  .name == "TEMENOS" and .model.primary == $model and
  .tools.profile == "coding" and .memory.search.rememberAcrossConversations
'

# should enable shared recall without another agent and load the installed vector extension
set -euo pipefail
openclaw config get plugins.entries.active-memory --json | jq -e '.enabled and .config.enabled'
openclaw config get memory.search --json | jq -e '.enabled and .rememberAcrossConversations'
shellcheck --version
extension=$(openclaw config get agents.entries.temenos.memory.search.store.vector.extensionPath --json | jq -er '.')
node --experimental-sqlite --input-type=module -e '
  import {DatabaseSync} from "node:sqlite";
  const db = new DatabaseSync(":memory:", {allowExtension:true});
  db.loadExtension(process.argv[1]);
  if (!db.prepare("select vec_version() AS version").get().version) process.exit(1);
' "$extension"

# should expose CANON skills through the loaded plugin
set -euo pipefail
for skill in pull-request-review pull-request-labeler selective-testing-advisor skill-advisor; do
  test -s "$HOME/tanaab/canon/dist/skills/$skill/SKILL.md"
done
openclaw plugins inspect tanaab --runtime --json | jq -e --arg dist "$HOME/tanaab/canon/dist" '
  .plugin.id == "tanaab" and .plugin.enabled == true and .plugin.status == "loaded" and
  .plugin.rootDir == $dist and .install.source == "path" and .install.sourcePath == $dist and
  (.install.acceptedSurface.skills | type == "array" and length > 0)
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
