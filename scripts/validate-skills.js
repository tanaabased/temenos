import { readdirSync } from 'node:fs';

for (const entry of readdirSync('skills', { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;
  const result = Bun.spawnSync(
    [
      'bun',
      'node_modules/@tanaab/canon/skills/skill-advisor/scripts/validate-skill.js',
      '--org',
      'tanaab',
      '--namespace',
      'temenos',
      '--skill-dir',
      'skills/' + entry.name,
    ],
    { stdout: 'inherit', stderr: 'inherit' },
  );
  if (!result.success) process.exitCode = 1;
}
