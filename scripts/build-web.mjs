// Builds the shared web bundle: one self-contained, double-clickable, offline HTML file.
// The same file is the content of the Windows (Electron) and Android (Capacitor) apps.
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, 'web', 'src');
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const read = p => readFileSync(p, 'utf8');
const list = d => readdirSync(join(src, d)).filter(f => f.endsWith('.js')).sort().map(f => join(src, d, f));
const data = [...list('data'), join(src, 'i18n.js'), join(src, 'i18n-2.js')].map(read).join('\n');
const app = list('app').map(f => `/* ---- ${f.split(/[\\/]/).pop()} ---- */\n` + read(f)).join('\n');
const css = read(join(src, 'style.css'));
for (const [n, s] of [['data', data], ['app', app]]) if (/<\/script/i.test(s)) throw new Error(`</script> found in ${n}`);
const icon = read(join(root, 'assets', 'icon.svg')).replace(/\s+/g, ' ').trim();
const html = read(join(root, 'web', 'index.template.html'))
  .replace('__FAVICON__', () => encodeURIComponent(icon))
  .replace('__CSS__', () => css).replace('__VERSION__', () => pkg.version)
  .replace('__DATA__', () => data).replace('__APP__', () => app);
const out = join(root, 'dist', 'web');
mkdirSync(out, { recursive: true });
writeFileSync(join(out, 'index.html'), html);
console.log(`dist/web/index.html  ${(html.length / 1024).toFixed(0)} KB  v${pkg.version}`);
