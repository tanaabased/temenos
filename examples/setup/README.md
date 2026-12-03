# Setup

## What this example does

Install TEMENOS once in an isolated OpenClaw profile. Verify the agent
configuration, Canon skill availability, and disabled cron.

## What it doesn't do

The example temporarily omits live account bindings from the manifest.
No repeat installation, live credentials, or model turns. The
[backup example](../backup/README.md) covers recovery from synthetic state.

## Testing

```bash
# should install the checked-in manifest without credentials
set -euo pipefail
cd "$GITHUB_WORKSPACE"
manifest=.agent-system/agent.yaml
cp "$manifest" "$TMPDIR/setup-agent.yaml"
trap 'cp "$TMPDIR/setup-agent.yaml" "$manifest"' EXIT
bun -e '
  const file = Bun.file(process.argv[1]);
  const manifest = Bun.YAML.parse(await file.text());
  manifest.agent.email = "temenos@example.invalid";
  for (const key of ["environment", "github", "google", "memory"]) delete manifest[key];
  delete manifest.git.ssh;
  delete manifest.git.signing;
  await Bun.write(file, JSON.stringify(manifest));
' "$manifest"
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
cp "$TMPDIR/setup-agent.yaml" "$manifest"
trap - EXIT
test -z "$(git status --short --untracked-files=all)"
```
