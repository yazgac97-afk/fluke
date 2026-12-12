// Loads the browser data files (plain scripts with top-level consts) into Node for validation and tests.
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
export const root = join(dirname(fileURLToPath(import.meta.url)), '..');
export function loadContent() {
  const src = join(root, 'web', 'src');
  const files = [...readdirSync(join(src, 'data')).filter(f => f.endsWith('.js')).sort().map(f => join(src, 'data', f)), join(src, 'i18n.js'), join(src, 'i18n-2.js')];
  const code = files.map(f => readFileSync(f, 'utf8')).join('\n') + '\nreturn { BOOK, CHAPTERS, SOURCES, CASES, UI, SCAN_METHOD };';
  return new Function('window', code)({});
}
export function appSource() {
  const d = join(root, 'web', 'src', 'app');
  return readdirSync(d).filter(f => f.endsWith('.js')).sort().map(f => readFileSync(join(d, f), 'utf8')).join('\n');
}
