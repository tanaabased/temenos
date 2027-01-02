import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, realpath, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'bun:test';

import openBackupStorage from './storage.js';

test('should exclude other backups until the last inherited descriptor closes', async () => {
  const workspace = await realpath(await mkdtemp(join(tmpdir(), 'temenos-backup-')));
  try {
    const storage = await openBackupStorage(workspace);
    try {
      await assert.rejects(openBackupStorage(workspace), /backup-run-locked/);
      const child = spawn(process.execPath, ['-e', 'process.stdin.resume()'], {
        stdio: ['pipe', 'ignore', 'inherit', storage.lockFd],
      });
      const exited = once(child, 'exit');
      try {
        await storage.close();
        await assert.rejects(openBackupStorage(workspace), /backup-run-locked/);
      } finally {
        child.stdin.end();
        assert.deepEqual(await exited, [0, null]);
      }
    } finally {
      await storage.close();
    }
    const next = await openBackupStorage(workspace);
    await next.close();
  } finally {
    await rm(workspace, { recursive: true, force: true });
  }
});
