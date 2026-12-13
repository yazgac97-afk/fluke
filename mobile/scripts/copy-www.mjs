// Copies the shared offline web bundle into the Capacitor web directory.
import { mkdirSync, copyFileSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url)); const root = join(here, '..', '..');
const www = join(here, '..', 'www'); mkdirSync(www, { recursive: true });
copyFileSync(join(root, 'dist', 'web', 'index.html'), join(www, 'index.html'));
console.log('mobile/www ready', JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version);
