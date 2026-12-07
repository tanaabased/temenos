import { readFile } from 'node:fs/promises';

import { inspectInventory, previewTests } from '../inventory.js';

const [, , command, source] = process.argv;
if (command !== 'inventory' && command !== 'preview') {
  throw new Error('Expected inventory or preview');
}
const input = JSON.parse(await readFile(source, 'utf8'));

let result;
if (command === 'inventory') result = await inspectInventory(input.root);
else {
  const catalog = await inspectInventory(input.root);
  result = { ...previewTests(catalog, input.choice, input.repositoryLabels), target: input.target };
}

process.stdout.write(JSON.stringify(result, null, 2) + '\n');
