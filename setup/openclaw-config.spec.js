import assert from 'node:assert/strict';
import { describe, it } from 'bun:test';

import { sqliteVectorExtensionPath } from './openclaw-config.js';

describe('setup/openclaw-config', () => {
  it('should resolve the INTEL extension independently of the current host', () => {
    assert.equal(
      sqliteVectorExtensionPath('/usr/local/lib/node_modules', 'darwin', 'x64'),
      '/usr/local/lib/node_modules/sqlite-vec-darwin-x64/vec0.dylib',
    );
  });

  it('should derive the installed platform-specific vector extension path', () => {
    assert.equal(
      sqliteVectorExtensionPath('/opt/homebrew/lib/node_modules\n', 'darwin', 'arm64'),
      '/opt/homebrew/lib/node_modules/sqlite-vec-darwin-arm64/vec0.dylib',
    );
  });
});
