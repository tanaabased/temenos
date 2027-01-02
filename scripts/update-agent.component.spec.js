import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { YAML } from 'bun';

const root = fileURLToPath(new URL('../', import.meta.url));
const { automations } = YAML.parse(
  readFileSync(join(root, '.agent-system/automations.yml'), 'utf8'),
);
const [command, ...args] = automations.find(({ id }) => id === 'update-agent').run;

describe('scripts/update-agent', () => {
  let workspace;
  let trace;

  beforeEach(() => {
    workspace = mkdtempSync(join(tmpdir(), 'temenos-update-'));
    trace = join(workspace, 'commands');
    for (const name of ['managed-git', 'bun', 'openclaw']) {
      writeFileSync(
        join(workspace, name),
        `#!/bin/bash
printf '%s %s\\n' "${name}" "$*" >> "$UPDATE_TEST_TRACE"
if [[ ${name} == managed-git && $1 == rev-parse ]]; then
  echo abc1234
elif [[ ${name} == managed-git && $UPDATE_TEST_FAIL_PULL == 1 ]]; then
  exit 17
fi
`,
        { mode: 0o755 },
      );
    }
  });

  afterEach(() => rmSync(workspace, { recursive: true, force: true }));

  const run = (failPull = false) =>
    spawnSync(command, args, {
      cwd: root,
      encoding: 'utf8',
      timeout: 5000,
      env: {
        PATH: `${workspace}:${process.env.PATH}`,
        AGENT_SYSTEM_GIT: join(workspace, 'managed-git'),
        UPDATE_TEST_TRACE: trace,
        UPDATE_TEST_FAIL_PULL: failPull ? '1' : '0',
      },
    });

  it('should fast-forward, install locked dependencies and reapply configuration without DOCTOR', () => {
    const result = run();
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(readFileSync(trace, 'utf8').trim().split('\n'), [
      'managed-git pull --ff-only',
      'managed-git rev-parse --short HEAD',
      'bun install --frozen-lockfile --ignore-scripts',
      'openclaw agent-system install --skip-setup',
    ]);
    const report = JSON.parse(result.stdout);
    assert.equal(report.schema, 'agent-system.report');
    assert.equal(report.cards[0].id, 'update-agent');
    assert.match(report.cards[0].body, /abc1234/);
  });

  it('should preserve pull failure and skip later steps', () => {
    const result = run(true);
    assert.equal(result.status, 17, result.stderr);
    assert.equal(readFileSync(trace, 'utf8').trim(), 'managed-git pull --ff-only');
    const { cards } = JSON.parse(result.stdout);
    assert.match(cards[0].body, /RUN FAILED/);
    assert.match(cards[0].body, /exit 17/);
  });
});
