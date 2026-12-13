// Copies the shared web bundle and icon into the Electron app folder and keeps the version in sync.
const fs = require('node:fs'); const path = require('node:path');
const root = path.join(__dirname, '..', '..'); const out = path.join(__dirname, '..', 'app');
fs.mkdirSync(out, { recursive: true });
fs.copyFileSync(path.join(root, 'dist', 'web', 'index.html'), path.join(out, 'index.html'));
fs.copyFileSync(path.join(root, 'assets', 'icon-512.png'), path.join(out, 'icon.png'));
const rootPkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const pkgFile = path.join(__dirname, '..', 'package.json'); const pkg = JSON.parse(fs.readFileSync(pkgFile, 'utf8'));
if (pkg.version !== rootPkg.version) { pkg.version = rootPkg.version; fs.writeFileSync(pkgFile, JSON.stringify(pkg, null, 2) + '\n'); }
console.log('desktop/app ready, version', pkg.version);
