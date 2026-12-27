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
/* v0.3: Roboto Flex (SIL OFL, web/src/fonts) is embedded so the single offline file keeps the Trader Math type */
const RANGES = { latin: 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD', 'latin-ext': 'U+0100-0130,U+0132-0151,U+0154-02BA,U+1E00-1E9F,U+1EF2-1EFF,U+20A0-20AB,U+20AD-20C0' };
const fonts = Object.entries(RANGES).map(([k, r]) => `@font-face{font-family:"Roboto Flex";src:url(data:font/woff2;base64,${readFileSync(join(src, 'fonts', `roboto-flex-${k}-wdth-normal.woff2`)).toString('base64')}) format("woff2");font-weight:100 1000;font-stretch:25% 151%;font-display:swap;unicode-range:${r}}`).join('\n');
const css = fonts + '\n' + read(join(src, 'style.css')) + '\n' + read(join(src, 'tm.css'));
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
