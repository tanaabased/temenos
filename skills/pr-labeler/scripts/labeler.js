import { readFile } from 'node:fs/promises';

import { inspectInventory, previewTests } from '../inventory.js';
import { nextLabelChange, planLabelChanges } from '../label-changes.js';

const [, , command, source] = process.argv;
const input = JSON.parse(await readFile(source, 'utf8'));

let result;
if (command === 'inventory') result = await inspectInventory(input.root);
else if (command === 'preview') {
  const catalog = await inspectInventory(input.root);
  result = { ...previewTests(catalog, input.choice, input.repositoryLabels), target: input.target };
} else if (command === 'plan') result = planLabelChanges(input);
else if (command === 'next') result = nextLabelChange(input);
else throw new Error('Expected inventory, preview, plan, or next');

process.stdout.write(JSON.stringify(result, null, 2) + '\n');
