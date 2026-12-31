import canon from '@tanaab/canon/lint/eslint';
import { defineConfig, globalIgnores } from 'eslint/config';

export default defineConfig([
  canon,
  globalIgnores(['**/.tmp/**', '**/.scratch/**', '**/temp/**', '**/cache/**']),
  { files: ['**/*.{js,mjs}'], languageOptions: { globals: { Bun: 'readonly' } } },
]);
